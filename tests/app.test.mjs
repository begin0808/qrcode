// Whole app: start-up, tabs, toast, history, redirect, manifest and version label
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { readPackageVersion, versionLabel } from '../scripts/version.mjs';
import { openApp, ROOT, test } from './lib.mjs';

test('開啟網頁時不下載 ZXing JS 與 JSZip（需要時才載入）', async ({ browser, server }) => {
    const app = await openApp(browser, server.url);
    try {
        const libs = await app.page.evaluate(() => ({ qr: typeof QRCodeStyling, zxing: typeof ZXing, zip: typeof JSZip }));
        assert.deepEqual(libs, { qr: 'function', zxing: 'undefined', zip: 'undefined' });
    } finally {
        await app.close();
    }
});

test('每個分頁在淺色與深色模式下都能開啟，沒有程式錯誤', async ({ browser, server }) => {
    for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844, isMobile: true }]) {
        const app = await openApp(browser, server.url, { viewport });
        try {
            for (const dark of [false, true]) {
                await app.page.evaluate((dark) => {
                    if (document.documentElement.classList.contains('dark') !== dark) toggleTheme();
                }, dark);
                for (const tab of ['scanner', 'generator', 'image-qr', 'batch', 'history', 'guide']) {
                    const visible = await app.page.evaluate((tab) => {
                        switchTab(tab);
                        const section = document.getElementById('tab-' + tab);
                        return !!section && section.offsetHeight > 0;
                    }, tab);
                    assert.ok(visible, `${tab} 分頁沒有顯示（${dark ? '深色' : '淺色'}，寬 ${viewport.width}）`);
                }
            }
            assert.deepEqual(app.errors, []);
        } finally {
            await app.close();
        }
    }
});

test('提示訊息：連續跳出時，新訊息會完整顯示 2.5 秒', async ({ browser, server }) => {
    const app = await openApp(browser, server.url);
    try {
        const visible = () => app.page.evaluate(() => document.getElementById('toast-msg').classList.contains('opacity-100'));
        await app.page.evaluate(() => showToast('第一則'));
        await new Promise((resolve) => setTimeout(resolve, 2000));
        await app.page.evaluate(() => showToast('第二則'));
        await new Promise((resolve) => setTimeout(resolve, 1000));
        assert.equal(await visible(), true, '第二則訊息被前一則的計時器提早關掉了');
        await new Promise((resolve) => setTimeout(resolve, 1800));
        assert.equal(await visible(), false, '第二則訊息沒有在 2.5 秒後關閉');
    } finally {
        await app.close();
    }
});

test('歷史紀錄：Wi-Fi 密碼遮住，複製與載入仍是完整內容', async ({ browser, server }) => {
    const app = await openApp(browser, server.url);
    try {
        const wifi = 'WIFI:S:Cafe\\;P:x;T:WPA;P:se\\;cr:et;;';
        await app.page.evaluate((wifi) => {
            saveToHistory('掃描', wifi);
            saveToHistory('掃描', 'https://example.com/P:abc');
            switchTab('history');
        }, wifi);
        const shown = await app.page.$$eval('#history-list [data-role="content"]', (els) => els.map((e) => e.textContent));
        assert.deepEqual(shown, ['https://example.com/P:abc', 'WIFI:S:Cafe\\;P:x;T:WPA;P:••••••;;']);
        const row = (await app.page.$$('#history-list > div'))[1];
        await (await row.$('[data-role="copy"]')).click();
        assert.equal(await app.page.evaluate(() => window.__clipboard.text), wifi);
        await (await row.$('[data-role="load"]')).click();
        assert.equal(await app.page.evaluate(() => document.getElementById('field-text').value), wifi);
    } finally {
        await app.close();
    }
});

test('舊網址 qr_code.html 轉到 index.html，並保留網址參數', async ({ browser, server }) => {
    const app = await openApp(browser, server.url, { path: '/qr_code.html?from=menu#scan' });
    try {
        assert.equal(app.page.url(), `${server.url}/index.html?from=menu#scan`);
        assert.equal(await app.page.evaluate(() => typeof AppState), 'object');
    } finally {
        await app.close();
    }
});

test('App 圖示：一般與可裁切圖示分開、尺寸正確，iPhone 圖示不透明', async ({ browser, server }) => {
    const app = await openApp(browser, server.url);
    try {
        const r = await app.page.evaluate(async () => {
            const manifest = await (await fetch('manifest.json')).json();
            const icons = [];
            for (const icon of manifest.icons) {
                const img = new Image();
                img.src = icon.src;
                await img.decode();
                icons.push({ purpose: icon.purpose, sizeOk: `${img.naturalWidth}x${img.naturalHeight}` === icon.sizes });
            }
            const apple = new Image();
            apple.src = document.querySelector('link[rel=apple-touch-icon]').href;
            await apple.decode();
            const c = document.createElement('canvas');
            c.width = apple.width;
            c.height = apple.height;
            const ctx = c.getContext('2d');
            ctx.drawImage(apple, 0, 0);
            return { icons, appleCornerAlpha: ctx.getImageData(0, 0, 1, 1).data[3] };
        });
        assert.ok(r.icons.every((i) => i.sizeOk), '圖示尺寸與 manifest 不符');
        assert.equal(r.icons.filter((i) => i.purpose === 'any').length, 2);
        assert.equal(r.icons.filter((i) => i.purpose === 'maskable').length, 2);
        assert.equal(r.appleCornerAlpha, 255, 'iPhone 圖示的角落是透明的');
    } finally {
        await app.close();
    }
});

test('使用手冊顯示的版本號與 package.json 一致', async ({ browser, server }) => {
    const app = await openApp(browser, server.url);
    try {
        const expected = versionLabel(readPackageVersion(path.join(ROOT, 'package.json')));
        const shown = await app.page.evaluate(() => [...document.querySelectorAll('[data-app-version]')].map((e) => e.textContent.trim()));
        assert.ok(shown.length > 0, '頁面上沒有版本號');
        assert.ok(shown.every((v) => v === expected), `頁面顯示 ${shown.join(', ')}，package.json 是 ${expected}（請執行 npm run build）`);
    } finally {
        await app.close();
    }
});

test('安全政策（CSP）生效：被注入的 HTML 程式碼不會執行', async ({ browser, server }) => {
    const app = await openApp(browser, server.url);
    try {
        const executed = await app.page.evaluate(async () => {
            const div = document.createElement('div');
            div.innerHTML = '<img src="data:," onerror="window.__injected = 1">';
            document.body.appendChild(div);
            await __t.wait(300);
            div.remove();
            return window.__injected === 1;
        });
        assert.equal(executed, false, '注入的 onerror 程式碼被執行了');
        assert.ok(app.errors.some((e) => e.startsWith('CSP 阻擋')), '應該回報 CSP 阻擋');
    } finally {
        await app.close();
    }
});

test('按鈕與選單：實際點擊分頁、配色、點樣式、色彩模式都有反應', async ({ browser, server }) => {
    const app = await openApp(browser, server.url);
    try {
        const { page } = app;
        await page.click('#nav-btn-generator');
        assert.equal(await page.evaluate(() => AppState.currentTab), 'generator');
        await page.click('[data-click="setQRType"][data-arg="wifi"]');
        assert.equal(await page.evaluate(() => AppState.currentType), 'wifi');
        await page.click('[data-click="applyPreset"][data-arg="emerald"]');
        assert.equal(await page.evaluate(() => AppState.qrOptions.dotsOptions.gradient.colorStops[0].color), '#10b981');
        await page.click('[data-click="setDotsType"][data-arg="classy"]');
        assert.equal(await page.evaluate(() => AppState.qrOptions.dotsOptions.type), 'classy');
        await page.select('#color-mode', 'single');
        const after = await page.evaluate(() => ({ mode: AppState.colorMode, gradient: AppState.qrOptions.dotsOptions.gradient ?? null }));
        assert.deepEqual(after, { mode: 'single', gradient: null }, '改回單色後漸層應清除');
        // There is one theme button for wide screens and one for phones; click the visible one
        const theme = await page.evaluate(() => document.documentElement.classList.contains('dark'));
        const themeButton = await page.evaluateHandle(() => [...document.querySelectorAll('[data-click="toggleTheme"]')].find((b) => b.offsetParent));
        await themeButton.click();
        assert.notEqual(await page.evaluate(() => document.documentElement.classList.contains('dark')), theme, '切換深淺色沒有反應');
        assert.deepEqual(app.errors, []);
    } finally {
        await app.close();
    }
});

// Accessibility audit with axe-core (WCAG 2.1 A/AA rules) on every tab and the main
// interactive states, in light and dark mode, on desktop and phone widths.
const AXE_SOURCE = fs.readFileSync(path.join(ROOT, 'node_modules', 'axe-core', 'axe.min.js'), 'utf8');

async function axeViolations(page) {
    return page.evaluate(async () => {
        const result = await axe.run(document, {
            runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] },
            resultTypes: ['violations'],
        });
        return result.violations.map((v) => `[${v.impact}] ${v.id}：${v.help}\n        ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join('\n        ')}`);
    });
}

for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844, isMobile: true }]) test(`無障礙檢查（axe-core，寬 ${viewport.width}）：所有分頁與主要狀態，淺色與深色`, async ({ browser, server }) => {
    const problems = [];
    const app = await openApp(browser, server.url, { viewport });
    try {
        await app.page.evaluate(AXE_SOURCE); // evaluate is not subject to the page's CSP
        const states = [
            ['掃描分頁', () => switchTab('scanner')],
            ['掃描結果：網址', () => { AppState.lastScannedTime = 0; handleScanSuccess('https://example.com/menu'); }],
            ['掃描結果：Wi-Fi', () => { AppState.lastScannedTime = 0; handleScanSuccess('WIFI:S:Cafe;T:WPA;P:12345678;;'); }],
            ['掃描結果：名片', () => { AppState.lastScannedTime = 0; handleScanSuccess('MECARD:N:王,小明;TEL:0912345678;;'); }],
            ['圖片解碼模式', () => setScannerMode('file')],
            ...['url', 'text', 'wifi', 'vcard', 'email', 'phone', 'social', 'maps'].map((type) => [`產生器：${type}`, new Function(`switchTab('generator'); setQRType('${type}');`)]),
            ['產生器：漸層、自訂角色、Logo', () => { applyPreset('indigo'); document.getElementById('custom-corner-colors').checked = true; toggleCustomCorners(); setPresetLogo('line'); }],
            ['產生器：中間圖案（愛心）', () => { applyPreset('classic'); setCenterArt('heart'); }],
            ['產生器：中間圖案（單字）', () => { const box = document.getElementById('center-char'); box.value = '福'; box.dispatchEvent(new Event('input', { bubbles: true })); }],
            ['產生器：掃描檢查失敗', () => { applyPreset('classic'); document.getElementById('fg-color').value = '#eeeeee'; updateQR(); }],
            ['產生器：塗鴉風', () => { setQRType('url'); setStyleMode('doodle'); }],
            ['產生器：塗鴉風（可愛圖示）', () => setDoodleLook('icons')],
            ['產生器：塗鴉風（臺灣圖示）', () => setDoodleLook('taiwan')],
            ['產生器：圖示說明（臺灣圖示）', () => openIconLegend()],
            ['產生器：圖示說明（可愛圖示）', () => setIconLegendTheme('classic')],
            ['產生器：內容太長，畫不成塗鴉', async () => { closeIconLegend(); document.getElementById('field-url').value = 'https://example.com/' + 'a'.repeat(400); await renderDoodle(); }],
            ['產生器：塗鴉風（短網址）', () => { document.getElementById('field-url').value = 'https://example.com'; return renderDoodle(); }],
            ['列印模板：點餐桌卡', async () => { await openPrintCards(); await setCardTemplate('table'); }],
            ['列印模板：Wi-Fi 小卡', () => setCardTemplate('wifi')],
            ['列印模板：貼紙', () => setCardTemplate('sticker')],
            ['產生器：回到標準樣式', () => { closePrintCards(); setStyleMode('standard'); }],
            ['圖片轉 QR', () => switchTab('image-qr')],
            ['批次產生結果', () => { switchTab('batch'); document.getElementById('batch-input-text').value = 'https://a.example\nB-002'; generateBatchQRCodes(); }],
            ['歷史紀錄', () => { saveToHistory('掃描', 'https://example.com'); switchTab('history'); }],
            ['使用手冊（含頁尾人次）', () => { switchTab('guide'); document.getElementById('visit-count-number').textContent = '1,884'; document.getElementById('visit-count').classList.remove('hidden'); document.querySelectorAll('#tab-guide details').forEach((d) => { d.open = true; }); }],
        ];
        for (const dark of [false, true]) {
            await app.page.evaluate((dark) => {
                if (document.documentElement.classList.contains('dark') !== dark) toggleTheme();
            }, dark);
            for (const [name, fn] of states) {
                await app.page.evaluate(fn);
                await app.page.evaluate(() => __t.scanCheckResult());
                await new Promise((resolve) => setTimeout(resolve, 350)); // let transitions settle
                for (const v of await axeViolations(app.page)) {
                    problems.push(`${name}（${dark ? '深色' : '淺色'}，寬 ${viewport.width}）${v}`);
                }
            }
        }
    } finally {
        await app.close();
    }
    assert.deepEqual(problems, [], `發現 ${problems.length} 個無障礙問題`);
}, { timeout: 420000 });

test('圖片轉 QR：上傳到 tmpfiles.org 後，QR Code 指向檔案頁面（模擬回應，不連線）', async ({ browser, server }) => {
    const app = await openApp(browser, server.url);
    const { page } = app;
    const PAGE_URL = 'https://tmpfiles.org/abc123XYZ/photo.png';
    const uploads = [];
    try {
        await page.setRequestInterception(true);
        page.on('request', (req) => {
            if (req.url() === 'https://tmpfiles.org/api/v1/upload') {
                uploads.push(req.method());
                return req.respond({
                    status: 200,
                    contentType: 'application/json',
                    headers: { 'Access-Control-Allow-Origin': '*' },
                    body: JSON.stringify({ status: 'success', data: { url: PAGE_URL } }),
                });
            }
            return req.continue();
        });
        await page.evaluate(() => switchTab('image-qr'));
        const file = path.join(ROOT, 'icon-192.png');
        const input = await page.$('#image-to-qr-file');
        await input.uploadFile(file);
        await page.waitForFunction(() => !document.getElementById('img-selected-preview').classList.contains('hidden'));
        // Puppeteer cannot see multipart bodies that contain a file, so log the form fields in the page
        await page.evaluate(() => {
            window.__formFields = [];
            const append = FormData.prototype.append;
            FormData.prototype.append = function (name, value) {
                window.__formFields.push([name, typeof value === 'string' ? value : value.name]);
                return append.apply(this, arguments);
            };
        });
        await page.click('#btn-upload-to-cloud');
        await page.waitForFunction(() => document.getElementById('img-direct-url').value !== '', { timeout: 15000 });

        assert.deepEqual(uploads, ['POST']);
        assert.deepEqual(await page.evaluate(() => window.__formFields), [['file', 'icon-192.png'], ['expire', '172800']]);
        const shown = await page.evaluate(() => ({
            field: document.getElementById('img-direct-url').value,
            link: document.getElementById('img-open-link').href,
            note: document.getElementById('img-expire-note').textContent,
        }));
        assert.equal(shown.field, PAGE_URL);
        assert.equal(shown.link, PAGE_URL);
        assert.match(shown.note, /48 小時/);
        const decoded = await page.evaluate(async () => __t.decodeBlob(await AppState.imgQRInstance.getRawData('png')));
        assert.equal(decoded, PAGE_URL);
        assert.deepEqual(app.errors, []);
    } finally {
        await app.close();
    }
});

/** Opens the page under its live address, served from this folder; GoatCounter's answers are faked */
async function openAsLiveSite(browser, { total, webdriver = false }) {
    const context = await browser.createBrowserContext();
    const page = await context.newPage();
    const calls = [];
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.exposeFunction('__csp', (msg) => errors.push(`CSP 阻擋：${msg}`));
    await page.evaluateOnNewDocument((webdriver) => {
        document.addEventListener('securitypolicyviolation', (e) => window.__csp(`${e.violatedDirective} ${e.blockedURI}`));
        Object.defineProperty(navigator, 'webdriver', { get: () => webdriver });
        navigator.serviceWorker.register = () => Promise.reject(new Error('off in this test'));
        navigator.mediaDevices.getUserMedia = () => Promise.reject(new Error('no camera'));
    }, webdriver);
    await page.setRequestInterception(true);
    page.on('request', (req) => {
        const url = new URL(req.url());
        if (url.protocol !== 'https:') return req.continue();
        if (url.hostname === 'studio0808-qr.goatcounter.com') {
            calls.push(url);
            if (url.pathname === '/count') return req.respond({ status: 204 });
            return total === null ? req.abort() : req.respond({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ count: total }) });
        }
        if (url.hostname !== 'begin0808.github.io') return req.abort();
        const file = path.join(ROOT, url.pathname.replace('/qrcode/', '') || 'index.html');
        const type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.wasm': 'application/wasm' }[path.extname(file)];
        return fs.existsSync(file) ? req.respond({ status: 200, contentType: type, body: fs.readFileSync(file) }) : req.respond({ status: 404 });
    });
    await page.goto('https://begin0808.github.io/qrcode/?secret=abc', { waitUntil: 'networkidle0' });
    const shown = () => page.$eval('#visit-count', (el) => (el.classList.contains('hidden') ? null : el.textContent.trim()));
    return { page, calls, errors, shown, close: () => context.close() };
}

test('造訪人次：只在正式網站計數，不送出網址參數與輸入內容，讀不到數字時隱藏', async ({ browser, server }) => {
    const live = await openAsLiveSite(browser, { total: '1\u202f884' });
    try {
        assert.equal(await live.shown(), '累計 1,884 人次使用');
        const counts = live.calls.filter((u) => u.pathname === '/count');
        assert.equal(counts.length, 1, '每次開啟應該只計一次');
        assert.deepEqual([...counts[0].searchParams.keys()].sort(), ['p', 'r', 'rnd', 's', 't']);
        assert.equal(counts[0].searchParams.get('p'), '/qrcode/');
        // The total is asked for up to a date after today, or GoatCounter would serve an old answer or leave out today
        const range = live.calls.find((u) => u.pathname === '/counter/TOTAL.json').searchParams;
        assert.equal(range.get('start'), '2027-01-01');
        const ahead = (Date.parse(range.get('end')) - Date.now()) / 86400000;
        assert.ok(ahead > 1 && ahead <= 2, `結束日期不對：${range.get('end')}`);
        await live.page.evaluate(() => { switchTab('generator'); setStyleMode('standard'); document.getElementById('field-url').value = 'https://example.com/private'; updateQR(); });
        await new Promise((resolve) => setTimeout(resolve, 800));
        assert.ok(!live.calls.some((u) => /secret|private/.test(u.href)), '送出了網址參數或輸入內容');
        assert.equal(live.calls.length, 2);
        assert.deepEqual(live.errors, []);
    } finally {
        await live.close();
    }
    for (const total of ['0', null]) {
        const quiet = await openAsLiveSite(browser, { total, webdriver: true });
        try {
            assert.equal(await quiet.shown(), null);
            assert.equal(quiet.calls.filter((u) => u.pathname === '/count').length, 0, '自動化瀏覽器不應計入');
            assert.deepEqual(quiet.errors, []);
        } finally {
            await quiet.close();
        }
    }
    const local = await openApp(browser, server.url);
    try {
        const used = await local.page.evaluate(() => performance.getEntriesByType('resource').some((r) => r.name.includes('goatcounter')));
        assert.equal(used, false, '不是正式網站卻連到計數服務');
    } finally {
        await local.close();
    }
}, { timeout: 90000 });
