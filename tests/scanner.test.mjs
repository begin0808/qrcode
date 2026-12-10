// Scanner: content recognition, XSS safety, camera engines and image decoding
import assert from 'node:assert/strict';
import path from 'node:path';
import { FIXTURES, openApp, test, waitForScanResult, withBrowser } from './lib.mjs';

const MENU_URL = 'https://order.example-restaurant.tw/menu?table=12&store=0808&lang=zh-TW&utm=qr';

// Show a scan result as if the camera had read `text`
function scanText(page, text) {
    return page.evaluate(async (text) => {
        AppState.lastScannedTime = 0;
        handleScanSuccess(text);
        const a = document.getElementById('btn-open-decoded-url');
        return {
            label: document.getElementById('decode-type-tag').textContent,
            button: a.classList.contains('hidden') ? null : document.getElementById('btn-open-decoded-label').textContent,
            href: a.getAttribute('href'),
            target: a.getAttribute('target'),
            download: a.getAttribute('download'),
            details: [...document.querySelectorAll('#decoded-kv-list dt')].map((dt, i) => `${dt.textContent}=${document.querySelectorAll('#decoded-kv-list dd')[i].textContent}`),
        };
    }, text);
}

test('辨識掃描內容：電話、簡訊、Email、地圖、網址、Wi-Fi、文字', async ({ browser, server }) => {
    const app = await openApp(browser, server.url);
    try {
        const cases = [
            ['TEL:+886912345678', '電話', '撥打電話', 'tel:+886912345678', null],
            ['tel:0223456789', '電話', '撥打電話', 'tel:0223456789', null],
            ['SMSTO:0912345678:今晚 7 點訂位 2 人', '簡訊', '傳送簡訊', 'sms:0912345678?body=%E4%BB%8A%E6%99%9A%207%20%E9%BB%9E%E8%A8%82%E4%BD%8D%202%20%E4%BA%BA', null],
            ['sms:0912345678?body=Hi%20there', '簡訊', '傳送簡訊', 'sms:0912345678?body=Hi%20there', null],
            ['mailto:shop@example.com?subject=%E8%A8%82%E4%BD%8D&body=Hello%2BWorld', 'Email', '寫信', 'mailto:shop@example.com?subject=%E8%A8%82%E4%BD%8D&body=Hello%2BWorld', null],
            ['MATMSG:TO:shop@example.com;SUB:Booking\\; table 5;BODY:2 people;;', 'Email', '寫信', 'mailto:shop@example.com?subject=Booking%3B%20table%205&body=2%20people', null],
            ['geo:25.033964,121.564468', '地圖位置', '開啟地圖', 'https://www.google.com/maps/search/?api=1&query=25.033964%2C121.564468', '_blank'],
            ['geo:0,0?q=%E5%8F%B0%E5%8C%97101', '地圖位置', '開啟地圖', 'https://www.google.com/maps/search/?api=1&query=%E5%8F%B0%E5%8C%97101', '_blank'],
            ['https://example.com/menu', '網址 URL', '前往網址', 'https://example.com/menu', '_blank'],
            ['WIFI:T:WPA;S:"Cafe";P:"12345678";;', 'WI-FI', null, null, null],
            ['Just some text: 123', '文字/條碼', null, null, null],
        ];
        for (const [input, label, button, href, target] of cases) {
            const r = await scanText(app.page, input);
            assert.equal(r.label, label, `${input} 的類型`);
            assert.equal(r.button, button, `${input} 的按鈕`);
            if (button) {
                assert.equal(r.href, href, `${input} 的連結`);
                assert.equal(r.target, target, `${input} 的開啟方式`);
            }
        }
        const wifi = await app.page.evaluate(() => [...['wifi-parsed-ssid', 'wifi-parsed-pass', 'wifi-parsed-type']].map((id) => document.getElementById(id).textContent));
        assert.deepEqual(wifi, ['Cafe', '12345678', 'WPA / WPA2 / WPA3']);
        assert.equal(await app.page.evaluate(() => buildSmsHref('0912', 'hi')), 'sms:0912?body=hi', 'iOS 以外的簡訊連結應使用 ?body=');
        assert.deepEqual(app.errors, []);
    } finally {
        await app.close();
    }
});

test('名片（vCard 3.0／2.1、MECARD）可下載加入聯絡人，且不執行內含的 HTML', async ({ browser, server }) => {
    const app = await openApp(browser, server.url);
    try {
        const cards = [
            ['BEGIN:VCARD\r\nVERSION:3.0\r\nN:Lee;Chia-En;;;\r\nFN:<img src=x onerror="window.__pwned=1">Chia-En Lee\r\nORG:Studio0808;Kitchen\r\nTEL;TYPE=CELL:+886 912 345 678\r\nEMAIL:chef@exam\r\n ple.com\r\nEND:VCARD',
                '<img src=x onerror="window.__pwned=1">Chia-En Lee'],
            ['BEGIN:VCARD\r\nVERSION:2.1\r\nN;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:=E6=9D=8E;=E4=BD=B3=E6=81=A9;;;\r\nTEL;CELL:0912345678\r\nEND:VCARD', '李佳恩'],
            ['MECARD:N:王,小明;TEL:0912345678;EMAIL:ming@example.com;ORG:小明咖啡;;', '王小明'],
        ];
        for (const [input, name] of cards) {
            const r = await scanText(app.page, input);
            assert.equal(r.label, '聯絡人');
            assert.equal(r.button, '加入聯絡人');
            assert.match(r.download, /\.vcf$/);
            assert.equal(r.target, null);
            assert.equal(r.details[0], `姓名=${name}`);
            const reparsed = await app.page.evaluate(async () => parseVCard(await (await fetch(document.getElementById('btn-open-decoded-url').href)).text()));
            assert.equal(reparsed.name, name, '下載的 .vcf 內容不對');
        }
        await new Promise((resolve) => setTimeout(resolve, 300));
        assert.equal(await app.page.evaluate(() => window.__pwned), undefined, '名片內的 HTML 被執行了');
        assert.equal(await app.page.evaluate(() => document.querySelectorAll('#decoded-kv-list img').length), 0);
    } finally {
        await app.close();
    }
});

test('掃到惡意 HTML 時不會執行，重新開啟歷史紀錄也不會', async ({ browser, server }) => {
    const app = await openApp(browser, server.url);
    try {
        const payload = '<img src=x onerror="window.__pwned=localStorage.length">';
        await scanText(app.page, payload);
        await new Promise((resolve) => setTimeout(resolve, 300));
        assert.equal(await app.page.evaluate(() => window.__pwned), undefined);
        await app.page.reload({ waitUntil: 'networkidle0' });
        await app.page.evaluate(() => switchTab('history'));
        await new Promise((resolve) => setTimeout(resolve, 300));
        assert.equal(await app.page.evaluate(() => window.__pwned), undefined, '從歷史紀錄載入時執行了');
        const shown = await app.page.$$eval('#history-list [data-role="content"]', (els) => els.map((e) => e.textContent));
        assert.ok(shown.includes(payload), '歷史紀錄應以純文字顯示原始內容');
    } finally {
        await app.close();
    }
});

test('可疑網址：不自動開啟，並顯示警告', async ({ browser, server }) => {
    const app = await openApp(browser, server.url);
    try {
        const r = await app.page.evaluate(async () => {
            AppState.autoOpenUrl = true;
            AppState.lastScannedTime = 0;
            handleScanSuccess('http://192.168.0.1/login');
            await __t.wait(1200);
            AppState.autoOpenUrl = false;
            return { stayed: location.pathname === '/' || location.pathname.endsWith('index.html'), warning: document.getElementById('decoded-url-warning').textContent };
        });
        assert.ok(r.stayed, '可疑網址被自動開啟了');
        assert.match(r.warning, /IP/);
        await scanText(app.page, 'TEL:123');
        assert.equal(await app.page.evaluate(() => document.getElementById('decoded-url-host-box').classList.contains('hidden')), true, '非網址內容不應顯示網域框');
    } finally {
        await app.close();
    }
});

test('相機掃描：一般距離的餐廳點餐 QR Code', async ({ server }) => {
    await withBrowser({ video: 'camera-menu.mjpeg' }, async (browser) => {
        const app = await openApp(browser, server.url, { camera: true });
        try {
            assert.equal(await waitForScanResult(app.page), MENU_URL);
            const info = await app.page.evaluate(() => ({ engine: AppState.detectorKind, zxing: typeof ZXing }));
            assert.notEqual(info.engine, null, '應使用 BarcodeDetector 或 WASM 引擎');
            assert.equal(info.zxing, 'undefined', '一般情況不應下載 ZXing JS');
            assert.deepEqual(app.errors, []);
        } finally {
            await app.close();
        }
    });
});

test('相機掃描：遠距離的小 QR Code', async ({ server }) => {
    await withBrowser({ video: 'camera-small-far.mjpeg' }, async (browser) => {
        const app = await openApp(browser, server.url, { camera: true });
        try {
            assert.match(await waitForScanResult(app.page), /table=12/);
        } finally {
            await app.close();
        }
    });
});

test('沒有 WASM 引擎時改用 ZXing JS：相機與圖片都能解碼', async ({ server }) => {
    await withBrowser({ video: 'camera-menu.mjpeg' }, async (browser) => {
        const app = await openApp(browser, server.url, { camera: true, blockWasm: true });
        try {
            assert.equal(await waitForScanResult(app.page, 30000), MENU_URL);
            assert.deepEqual(await app.page.evaluate(() => [AppState.detectorKind, typeof ZXing]), [null, 'object']);
            await app.page.evaluate(() => {
                stopCameraScanning();
                document.getElementById('decoded-content-text').textContent = '';
                setScannerMode('file');
            });
            const input = await app.page.$('#decode-file-input');
            await input.uploadFile(path.join(FIXTURES, 'zh-reference.png'));
            assert.equal(await waitForScanResult(app.page), '李佳恩 王小明 台北101');
            assert.deepEqual(app.errors, []);
        } finally {
            await app.close();
        }
    });
});

test('圖片解碼：其他工具產生的中文 QR Code', async ({ browser, server }) => {
    const app = await openApp(browser, server.url);
    try {
        await app.page.evaluate(() => setScannerMode('file'));
        const input = await app.page.$('#decode-file-input');
        await input.uploadFile(path.join(FIXTURES, 'zh-reference.png'));
        assert.equal(await waitForScanResult(app.page), '李佳恩 王小明 台北101');
    } finally {
        await app.close();
    }
});
