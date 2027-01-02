// Doodle style (塗鴉風): third_party/doodle-qr drawings that must still scan
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { captureDownloads, decodeFileInPage, openApp, test, waitForFiles } from './lib.mjs';

/** Wait until the doodle being drawn is finished (or failed) and return the scan-check result */
async function waitForDoodle(page, timeout = 60000) {
    await page.waitForFunction(() => {
        const state = document.getElementById('scan-check-status').dataset.state;
        const box = document.getElementById('doodle-canvas');
        return state === 'fail' || (state === 'ok' && !box.classList.contains('opacity-40'));
    }, { timeout });
    return page.evaluate(() => ({
        state: document.getElementById('scan-check-status').dataset.state,
        text: document.getElementById('scan-check-text').textContent,
    }));
}

/** Decode the doodle shown in the preview, rendered the way a download would be */
const decodeShownDoodle = (page) => page.evaluate(async () => __t.decodeBlob(await doodleBlob('png', 800)));

test('塗鴉風：手繪線條與可愛圖示都能掃描，換墨水後仍能掃描', async ({ browser, server }) => {
    const app = await openApp(browser, server.url);
    const { page } = app;
    try {
        assert.equal(await page.evaluate(() => typeof DoodleQR), 'undefined', '開頁時就載入了塗鴉引擎');
        await page.evaluate(() => {
            switchTab('generator');
            document.getElementById('field-url').value = 'https://begin0808.github.io/qrcode/';
        });
        await page.click('#style-mode-doodle');
        let r = await waitForDoodle(page);
        assert.equal(r.state, 'ok', r.text);
        // The engine writes scheme and host in capitals; phones open the same link
        assert.equal((await decodeShownDoodle(page)).toLowerCase(), 'https://begin0808.github.io/qrcode/');
        assert.ok(await page.$eval('#doodle-canvas svg', (svg) => svg.querySelectorAll('path').length > 3));

        await page.click('.doodle-look-btn[data-arg="icons"]');
        r = await waitForDoodle(page);
        assert.equal(r.state, 'ok', r.text);
        assert.equal(await page.evaluate(() => doodleState.shown.art.style), 'icons');
        assert.equal((await decodeShownDoodle(page)).toLowerCase(), 'https://begin0808.github.io/qrcode/');

        await page.click('[data-click="setDoodleInk"][data-arg="#a81c14"]');
        r = await waitForDoodle(page);
        assert.equal(r.state, 'ok', r.text);
        assert.ok((await page.$eval('#doodle-canvas svg', (svg) => svg.outerHTML)).includes('#a81c14'), '墨水顏色沒有換');
        assert.equal((await decodeShownDoodle(page)).toLowerCase(), 'https://begin0808.github.io/qrcode/');

        // Back to the standard style: qr-code-styling preview and its scan check again
        await page.click('#style-mode-standard');
        assert.equal(await page.evaluate(() => document.getElementById('qr-code-canvas').classList.contains('hidden')), false);
        assert.equal((await page.evaluate(() => __t.scanCheckResult())).state, 'ok');
        assert.deepEqual(app.errors, []);
    } finally {
        await app.close();
    }
}, { timeout: 120000 });

test('塗鴉風：臺灣圖示畫的是臺灣主題，切回可愛圖示會換回原本的圖示', async ({ browser, server }) => {
    const app = await openApp(browser, server.url);
    const { page } = app;
    try {
        await page.evaluate(() => {
            switchTab('generator');
            document.getElementById('field-url').value = 'https://is.gd/abc123';
        });
        await page.click('#style-mode-doodle');
        await waitForDoodle(page);
        await page.click('.doodle-look-btn[data-arg="taiwan"]');
        let r = await waitForDoodle(page);
        assert.equal(r.state, 'ok', r.text);
        assert.equal(await page.$eval('.doodle-look-btn[data-arg="taiwan"]', (b) => b.getAttribute('aria-pressed')), 'true');
        assert.equal((await decodeShownDoodle(page)).toLowerCase(), 'https://is.gd/abc123');
        const sets = await page.evaluate(() => {
            const { THEMES } = DoodleQR.require('icon-art.js');
            const names = (theme) => Object.values(THEMES[theme]).flatMap((set) => Object.keys(set));
            return { taiwan: names('taiwan'), classic: names('classic'), drawn: doodleState.shown.art.doodles.map((d) => d.name) };
        });
        assert.ok(sets.drawn.length > 5, `圖示太少：${sets.drawn}`);
        assert.ok(sets.drawn.every((n) => sets.taiwan.includes(n)), `出現臺灣主題以外的圖示：${sets.drawn}`);
        assert.ok(sets.drawn.some((n) => !sets.classic.includes(n)), `沒有任何臺灣圖示：${sets.drawn}`);

        await page.click('.doodle-look-btn[data-arg="icons"]');
        r = await waitForDoodle(page);
        assert.equal(r.state, 'ok', r.text);
        const drawn = await page.evaluate(() => doodleState.shown.art.doodles.map((d) => d.name));
        assert.ok(drawn.every((n) => sets.classic.includes(n)), `可愛圖示混入臺灣圖示：${drawn}`);
        assert.deepEqual(app.errors, []);
    } finally {
        await app.close();
    }
}, { timeout: 120000 });

test('圖示說明：列出可愛圖示與臺灣圖示的每個圖示，都有中文名稱，按 Esc 關閉', async ({ browser, server }) => {
    const app = await openApp(browser, server.url);
    const { page } = app;
    const legend = () => page.evaluate(() => ({
        open: document.getElementById('icon-legend').open,
        tab: document.querySelector('.icon-legend-tab[aria-pressed="true"]').dataset.arg,
        icons: [...document.querySelectorAll('#icon-legend-body .icon-legend-item')].map((li) => ({
            id: li.dataset.icon,
            label: li.querySelector('span').textContent,
            drawn: li.querySelectorAll('svg path[d]:not([d=""])').length,
        })),
    }));
    try {
        await page.evaluate(() => switchTab('generator'));
        await page.click('#style-mode-doodle');
        await page.click('#btn-icon-legend');
        await page.waitForSelector('#icon-legend-body .icon-legend-item');
        const expected = await page.evaluate(() => {
            const { THEMES } = DoodleQR.require('icon-art.js');
            const names = (theme, kinds) => kinds.flatMap((kind) => Object.keys(THEMES[theme][kind]));
            return {
                classic: names('classic', ['ICONS', 'SMALL', 'HOSTS', 'WIDE', 'TALL']),
                // the Taiwan page lists its own icons and the classic ones it mixes in, not the shared fillers
                taiwan: names('taiwan', ['ICONS', 'HOSTS', 'WIDE', 'TALL']),
            };
        });
        const check = (r, theme) => {
            assert.equal(r.open, true);
            assert.equal(r.tab, theme);
            assert.deepEqual(r.icons.map((i) => i.id).sort(), [...expected[theme]].sort(), `${theme} 的圖示不完整`);
            const unnamed = r.icons.filter((i) => !/[\u4e00-\u9fff]/.test(i.label)).map((i) => i.id);
            assert.deepEqual(unnamed, [], '沒有中文名稱的圖示');
            assert.deepEqual(r.icons.filter((i) => i.drawn === 0).map((i) => i.id), [], '沒有畫出來的圖示');
        };
        check(await legend(), 'classic'); // 手繪線條 is chosen: the legend opens on 可愛圖示

        await page.click('.icon-legend-tab[data-arg="taiwan"]');
        await page.waitForSelector('#icon-legend-body [data-icon="boba"]');
        const taiwan = await legend();
        check(taiwan, 'taiwan');
        assert.ok(taiwan.icons.some((i) => i.label === '珍珠奶茶'));

        await page.keyboard.press('Escape');
        assert.equal(await page.evaluate(() => document.getElementById('icon-legend').open), false);
        assert.equal(await page.evaluate(() => document.activeElement.id), 'btn-icon-legend', '關閉後焦點要回到「圖示說明」按鈕');

        // With 臺灣圖示 chosen, the legend opens on the Taiwan set
        await page.click('.doodle-look-btn[data-arg="taiwan"]');
        await page.click('#btn-icon-legend');
        await page.waitForSelector('#icon-legend-body [data-icon="boba"]');
        assert.equal((await legend()).tab, 'taiwan');
        await page.click('[data-click="closeIconLegend"]');
        assert.equal(await page.evaluate(() => document.getElementById('icon-legend').open), false);
        await waitForDoodle(page);
        assert.deepEqual(app.errors, []);
    } finally {
        await app.close();
    }
}, { timeout: 120000 });

test('塗鴉風：中文文字內容、手寫文字略過中文、下載 SVG 與 PNG 都能解碼', async ({ browser, server }) => {
    const app = await openApp(browser, server.url);
    const { page } = app;
    try {
        const dir = await captureDownloads(page);
        await page.evaluate(() => {
            switchTab('generator');
            setQRType('text');
            document.getElementById('field-text').value = '臺北 101 見';
            document.getElementById('doodle-message').value = 'hi 你好 taipei';
        });
        await page.click('#style-mode-doodle');
        const r = await waitForDoodle(page);
        assert.equal(r.state, 'ok', r.text);
        assert.match(await page.$eval('#doodle-message-note', (el) => el.textContent), /已略過/);
        assert.equal(await decodeShownDoodle(page), '臺北 101 見');

        for (const [i, format] of ['svg', 'png'].entries()) {
            await page.select('#export-format', format);
            await page.click('[data-click="downloadCurrentQR"]');
            await waitForFiles(dir, i + 1);
        }
        const files = fs.readdirSync(dir).sort();
        for (const [ext, mime] of [['svg', 'image/svg+xml'], ['png', 'image/png']]) {
            const file = files.find((f) => f.endsWith('.' + ext));
            assert.ok(file && file.startsWith('qrcode_doodle_'), `沒有下載到 ${ext}：${files.join(', ')}`);
            assert.equal(await decodeFileInPage(page, fs.readFileSync(path.join(dir, file)), mime), '臺北 101 見', `${ext} 掃不出來`);
        }
        await page.click('[data-click="copyQRImageToClipboard"]');
        await page.waitForFunction(() => window.__clipboard.blob !== null);
        assert.equal(await page.evaluate(() => __t.decodeBlob(window.__clipboard.blob)), '臺北 101 見');
        assert.deepEqual(app.errors, []);
    } finally {
        await app.close();
    }
}, { timeout: 120000 });

test('塗鴉風：內容太長時說明原因，不會顯示掃不出來的圖', async ({ browser, server }) => {
    const app = await openApp(browser, server.url);
    const { page } = app;
    try {
        await page.evaluate(() => {
            switchTab('generator');
            document.getElementById('field-url').value = 'https://example.com/' + 'a'.repeat(140);
        });
        await page.click('#style-mode-doodle');
        let r = await waitForDoodle(page);
        assert.equal(r.state, 'fail');
        assert.match(r.text, /可愛圖示/, '應建議改用可愛圖示');
        const notice = () => page.$$eval('#doodle-long-notice:not(.hidden) button:not(.hidden)', (els) => els.map((b) => b.id.replace('doodle-long-', '')));
        assert.deepEqual(await notice(), ['shorten', 'icons', 'standard']);

        await page.evaluate(() => {
            document.getElementById('field-url').value = 'https://example.com/' + 'a'.repeat(600);
            updateQR();
        });
        await page.waitForFunction(() => document.getElementById('scan-check-text').textContent.includes('縮短'), { timeout: 30000 });
        r = await waitForDoodle(page);
        assert.equal(r.state, 'fail');
        assert.equal(await page.$eval('#doodle-canvas', (el) => el.innerHTML), '');
        assert.deepEqual(await notice(), ['shorten', 'standard']); // too long for the icons as well
        await page.click('#doodle-long-standard');
        assert.deepEqual(await notice(), []);
        assert.equal(await page.evaluate(() => AppState.styleMode), 'standard');
        assert.deepEqual(app.errors, []);
    } finally {
        await app.close();
    }
}, { timeout: 90000 });

test('預設樣式：第一次進產生器就是塗鴉風臺灣圖示（櫻花粉），內容太長時改用標準樣式，不覆蓋使用者的選擇', async ({ browser, server }) => {
    const app = await openApp(browser, server.url, { defaultStyle: true });
    const { page } = app;
    const style = () => page.evaluate(() => [AppState.styleMode, doodleState.look]);
    try {
        assert.equal(await page.evaluate(() => typeof DoodleQR), 'undefined', '還沒進產生器就載入了塗鴉引擎');
        await page.click('#nav-btn-generator');
        assert.deepEqual(await style(), ['doodle', 'taiwan']);
        assert.equal(await page.$eval('.doodle-look-btn[data-arg="taiwan"]', (b) => b.getAttribute('aria-pressed')), 'true');
        const r = await waitForDoodle(page);
        assert.equal(r.state, 'ok', r.text);
        const svg = await page.$eval('#doodle-canvas', (el) => el.innerHTML);
        assert.ok(svg.includes('#ffd3df') && !svg.includes('#ffd65c'), '預設填色不是櫻花粉');

        const long = `https://example.com/${'a'.repeat(400)}`;
        await page.evaluate((url) => { document.getElementById('field-url').value = url; updateQR(); }, long);
        await page.waitForFunction(() => AppState.styleMode === 'standard', { timeout: 20000 });
        assert.equal((await page.evaluate(() => __t.scanCheckResult())).state, 'ok');
        assert.equal(await page.evaluate(() => __t.decodeOptions()), long);
        // The reason stays on the page, and shortening the link (stubbed here) brings the doodle back
        assert.match(await page.$eval('#doodle-long-notice:not(.hidden)', (el) => el.textContent), /內容太長.*已先改用標準樣式/s);
        await page.evaluate(() => { URL_SHORTENERS.forEach((s) => { s.shorten = async () => 'https://is.gd/abc123'; }); });
        await page.click('#doodle-long-shorten');
        await page.waitForFunction(() => AppState.styleMode === 'doodle', { timeout: 10000 });
        const back = await waitForDoodle(page);
        assert.equal(back.state, 'ok', back.text);
        assert.equal((await decodeShownDoodle(page)).toLowerCase(), 'https://is.gd/abc123');
        assert.equal(await page.$eval('#doodle-long-notice', (el) => el.classList.contains('hidden')), true);

        // A style the visitor picked stays, also after visiting another tab
        await page.evaluate(() => { document.getElementById('field-url').value = 'https://example.com'; });
        await page.click('#style-mode-standard');
        await page.click('#nav-btn-guide');
        await page.click('#nav-btn-generator');
        assert.equal((await style())[0], 'standard');
        assert.deepEqual(app.errors, []);
    } finally {
        await app.close();
    }
}, { timeout: 120000 });

test('列印模板：四種模板都掃得出來，A4 剛好一頁，文字照原樣顯示，PNG 可下載', async ({ browser, server }) => {
    const app = await openApp(browser, server.url);
    const { page } = app;
    try {
        await page.evaluate(() => {
            switchTab('generator');
            setQRType('wifi');
            document.getElementById('wifi-ssid').value = 'Cafe <5G> & "友"';
            document.getElementById('wifi-password').value = 'p@ss;word';
            updateQR();
        });
        await page.evaluate(() => __t.scanCheckResult());
        const content = await page.evaluate(() => getQRContentString());
        await page.click('#btn-print-cards');
        await page.waitForSelector('#print-cards[open]');
        // A Wi-Fi code opens the Wi-Fi card with its name and password filled in
        assert.equal(await page.$eval('.card-template-tab[aria-pressed="true"]', (b) => b.dataset.arg), 'wifi');
        assert.equal(await page.$eval('#card-wifi-hint', (el) => el.classList.contains('hidden')), true);
        const text = await page.$eval('#card-preview', (el) => el.textContent);
        assert.ok(text.includes('Cafe <5G> & "友"') && text.includes('p@ss;word'), text);

        for (const [template, copies] of [['table', 4], ['wifi', 4], ['badge', 10], ['sticker', 20]]) {
            await page.evaluate((t) => setCardTemplate(t), template);
            assert.equal(await page.$eval('#card-status', (el) => el.dataset.state), 'ok', template);
            const decoded = await page.evaluate(async () => __t.decodeBlob(await new Promise((done) => { cardCanvas().then((c) => c.toBlob(done)); })));
            assert.equal(decoded, content, template);
            await page.evaluate(() => prepareCardPrint());
            assert.equal(await page.$$eval('#print-sheet use', (els) => els.length), copies, template);
            const pdf = Buffer.from(await page.pdf({ preferCSSPageSize: true })).toString('latin1');
            assert.equal((pdf.match(/\/Type\s*\/Page\b(?!s)/g) || []).length, 1, `${template} 不是剛好一頁`);
        }

        const dir = await captureDownloads(page);
        await page.click('#btn-card-download');
        const [file] = await waitForFiles(dir, 1);
        const png = fs.readFileSync(path.join(dir, path.basename(file)));
        assert.equal(await decodeFileInPage(page, png, 'image/png'), content);

        await page.click('[data-click="closePrintCards"]');
        // The dialog's close event, which clears the print page, comes a moment after the click
        await page.waitForFunction(() => !document.documentElement.classList.contains('printing-cards') && !document.querySelector('#print-sheet svg'), { timeout: 5000 });
        assert.deepEqual(app.errors, []);
    } finally {
        await app.close();
    }
}, { timeout: 120000 });
