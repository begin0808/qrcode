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

        await page.click('[data-click="setDoodleLook"][data-arg="icons"]');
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
        await page.click('[data-click="setDoodleLook"][data-arg="taiwan"]');
        let r = await waitForDoodle(page);
        assert.equal(r.state, 'ok', r.text);
        assert.equal(await page.$eval('[data-click="setDoodleLook"][data-arg="taiwan"]', (b) => b.getAttribute('aria-pressed')), 'true');
        assert.equal((await decodeShownDoodle(page)).toLowerCase(), 'https://is.gd/abc123');
        const sets = await page.evaluate(() => {
            const { THEMES } = DoodleQR.require('icon-art.js');
            const names = (theme) => Object.values(THEMES[theme]).flatMap((set) => Object.keys(set));
            return { taiwan: names('taiwan'), classic: names('classic'), drawn: doodleState.shown.art.doodles.map((d) => d.name) };
        });
        assert.ok(sets.drawn.length > 5, `圖示太少：${sets.drawn}`);
        assert.ok(sets.drawn.every((n) => sets.taiwan.includes(n)), `出現臺灣主題以外的圖示：${sets.drawn}`);
        assert.ok(sets.drawn.some((n) => !sets.classic.includes(n)), `沒有任何臺灣圖示：${sets.drawn}`);

        await page.click('[data-click="setDoodleLook"][data-arg="icons"]');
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
        await page.click('[data-click="setDoodleLook"][data-arg="taiwan"]');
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

        await page.evaluate(() => {
            document.getElementById('field-url').value = 'https://example.com/' + 'a'.repeat(600);
            updateQR();
        });
        await page.waitForFunction(() => document.getElementById('scan-check-text').textContent.includes('縮短'), { timeout: 30000 });
        r = await waitForDoodle(page);
        assert.equal(r.state, 'fail');
        assert.equal(await page.$eval('#doodle-canvas', (el) => el.innerHTML), '');
        assert.deepEqual(app.errors, []);
    } finally {
        await app.close();
    }
}, { timeout: 90000 });
