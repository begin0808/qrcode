// Whole app: start-up, tabs, toast, history, redirect, manifest and version label
import assert from 'node:assert/strict';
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
