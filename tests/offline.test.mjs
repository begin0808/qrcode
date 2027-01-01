// Offline support and updates (service worker)
import assert from 'node:assert/strict';
import { installPageHelpers, openApp, sleep, startServer, test } from './lib.mjs';

test('離線：造訪過一次後，斷網也能開啟、產生與解碼 QR Code', async ({ browser }) => {
    const server = await startServer(); // own server, so it can be shut down below
    const app = await openApp(browser, server.url);
    try {
        const online = await app.page.evaluate(async () => {
            await navigator.serviceWorker.ready;
            const keys = await caches.keys();
            const cache = await caches.open(keys.find((k) => k.startsWith('qr-precache-')));
            return { cached: (await cache.keys()).length };
        });
        assert.ok(online.cached >= 16, `只快取了 ${online.cached} 個檔案`);

        await server.close();
        await app.page.setOfflineMode(true);
        await app.page.reload({ waitUntil: 'load' });
        await installPageHelpers(app.page);
        const offline = await app.page.evaluate(async () => {
            switchTab('generator'); // opens on the doodle style: its engine must come from the cache too
            await __t.wait(300);
            const doodle = { check: (await __t.scanCheckResult()).state, drawn: !!doodleState.shown, mode: AppState.styleMode };
            setStyleMode('standard');
            setQRType('text');
            document.getElementById('field-text').value = '離線測試 臺北';
            updateQR();
            const decoded = await __t.decodeOptions();
            const check = await __t.scanCheckResult();
            await getZXingReader(); // lazily loaded library must also come from the cache
            return { doodle, decoded, check: check.state, zxing: typeof ZXing, styled: getComputedStyle(document.body).fontFamily };
        });
        assert.deepEqual(offline.doodle, { check: 'ok', drawn: true, mode: 'doodle' }, '離線時畫不出塗鴉');
        assert.equal(offline.decoded, '離線測試 臺北');
        assert.equal(offline.check, 'ok');
        assert.equal(offline.zxing, 'object', '離線時無法載入 ZXing JS');
        assert.match(offline.styled, /Inter/, '離線時樣式沒有載入');
        assert.deepEqual(app.errors, []);
    } finally {
        await app.close();
        await server.close();
    }
}, { timeout: 90000 });

test('發布新版後，下次開啟網站會換成新快取並刪除舊快取', async ({ browser }) => {
    let deploy = 1;
    const server = await startServer({
        transform: (urlPath, body) => (deploy === 2 && urlPath === '/sw.js'
            ? Buffer.from(body.toString().replace(/CACHE_VERSION = '[^']+'/, "CACHE_VERSION = 'deploy2'"))
            : body),
    });
    const app = await openApp(browser, server.url);
    try {
        await app.page.evaluate(() => navigator.serviceWorker.ready);
        await sleep(1000);
        await app.page.close();

        deploy = 2;
        const page = await app.context.newPage();
        await page.evaluateOnNewDocument(() => {
            navigator.mediaDevices.getUserMedia = () => Promise.reject(Object.assign(new Error('no camera'), { name: 'NotFoundError' }));
        });
        await page.goto(server.url + '/', { waitUntil: 'networkidle0' });
        let keys = [];
        for (let i = 0; i < 40; i++) {
            keys = await page.evaluate(() => caches.keys());
            const precaches = keys.filter((k) => k.startsWith('qr-precache-'));
            if (precaches.length === 1 && precaches[0] === 'qr-precache-deploy2') break;
            await sleep(500);
        }
        assert.deepEqual(keys.filter((k) => k.startsWith('qr-precache-')), ['qr-precache-deploy2'], `快取：${keys.join(', ')}`);
    } finally {
        await app.close();
        await server.close();
    }
}, { timeout: 90000 });
