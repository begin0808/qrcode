// Generator: payload formats, Chinese text, styles, exports, batch ZIP and the scan check
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import JSZip from 'jszip';
import { captureDownloads, decodeFileInPage, openApp, test, waitForFiles } from './lib.mjs';

// Fill the generator form, render it, and decode the real generator output
async function generateAndDecode(page, fill) {
    await page.evaluate(() => switchTab('generator'));
    await page.evaluate(fill);
    return page.evaluate(async () => {
        updateQR();
        await __t.wait(200);
        return { content: getQRContentString(), decoded: await __t.decodeOptions() };
    });
}

test('Wi-Fi：特殊字元正確跳脫，產生後解碼再解析可完整還原', async ({ browser, server }) => {
    const app = await openApp(browser, server.url);
    try {
        const r = await generateAndDecode(app.page, () => {
            setQRType('wifi');
            document.getElementById('wifi-ssid').value = 'My;Cafe,"5G":\\Guest';
            document.getElementById('wifi-password').value = 'p@ss;wo,rd:"x"\\9';
            document.getElementById('wifi-encryption').value = 'WPA';
            document.getElementById('wifi-hidden').checked = true;
        });
        assert.equal(r.content, 'WIFI:S:My\\;Cafe\\,\\"5G\\"\\:\\\\Guest;T:WPA;P:p@ss\\;wo\\,rd\\:\\"x\\"\\\\9;H:true;;');
        assert.equal(r.decoded, r.content, 'QR Code 解碼結果與內容不同');
        const wifi = await app.page.evaluate((t) => parseScannedContent(t).wifi, r.decoded);
        assert.equal(wifi.ssid, 'My;Cafe,"5G":\\Guest');
        assert.equal(wifi.password, 'p@ss;wo,rd:"x"\\9');
        assert.equal(wifi.hidden, true);
        assert.deepEqual(app.errors, []);
    } finally {
        await app.close();
    }
});

test('Wi-Fi：開放網路不輸出密碼欄位，也不輸出 H:false', async ({ browser, server }) => {
    const app = await openApp(browser, server.url);
    try {
        const content = await app.page.evaluate(() => {
            switchTab('generator');
            setQRType('wifi');
            document.getElementById('wifi-ssid').value = 'Open Net';
            document.getElementById('wifi-encryption').value = 'nopass';
            document.getElementById('wifi-hidden').checked = false;
            return getQRContentString();
        });
        assert.equal(content, 'WIFI:S:Open Net;T:nopass;;');
    } finally {
        await app.close();
    }
});

test('名片 vCard：跳脫特殊字元、省略空白欄位、使用 CRLF，解碼後欄位可還原', async ({ browser, server }) => {
    const app = await openApp(browser, server.url);
    try {
        const v = {
            'vcard-name': '李佳恩, Jr.; 測試',
            'vcard-title': 'Owner\\Chef',
            'vcard-org': 'Studio0808;Lab\n二館',
            'vcard-phone': '+886 912-345-678',
            'vcard-email': 'chef@example.com',
            'vcard-url': 'https://example.com/a,b;c',
        };
        const r = await app.page.evaluate(async (v) => {
            switchTab('generator');
            setQRType('vcard');
            for (const id in v) document.getElementById(id).value = v[id];
            updateQR();
            const content = getQRContentString();
            const decoded = await __t.decodeOptions();
            const contact = parseScannedContent(decoded || '').contact;
            for (const id of ['vcard-title', 'vcard-org', 'vcard-email', 'vcard-url']) document.getElementById(id).value = '';
            return { content, decoded, contact, minimal: getQRContentString() };
        }, v);
        assert.equal(r.decoded, r.content, 'QR Code 解碼結果與內容不同');
        assert.equal(r.contact.name, v['vcard-name']);
        assert.equal(r.contact.title, v['vcard-title']);
        assert.equal(r.contact.org, 'Studio0808;Lab二館');
        assert.equal(r.contact.phones[0], v['vcard-phone']);
        assert.equal(r.contact.emails[0], v['vcard-email']);
        assert.equal(r.contact.urls[0], v['vcard-url']);
        assert.ok(r.minimal.includes('\r\n'), '應使用 CRLF 換行');
        assert.doesNotMatch(r.minimal, /(ORG|TITLE|EMAIL|URL)[^\r\n]*:(\r\n|$)/, '空白欄位應省略');
    } finally {
        await app.close();
    }
});

test('中文與表情符號：產生器與批次產生的 QR Code 都能正確解碼', async ({ browser, server }) => {
    const app = await openApp(browser, server.url);
    try {
        const r = await app.page.evaluate(async () => {
            switchTab('generator');
            setQRType('text');
            document.getElementById('field-text').value = '臺北101 牛肉麵 🍜 好吃！';
            updateQR();
            const text = await __t.decodeOptions();
            document.getElementById('batch-input-text').value = '王小明 VIP-001\nhttps://example.com/選單';
            await generateBatchQRCodes();
            await __t.wait(300);
            const batch = [];
            for (const item of AppState.batchItems) batch.push(await __t.decodeBlob(await item.instance.getRawData('png')));
            return { text, batch };
        });
        assert.equal(r.text, '臺北101 牛肉麵 🍜 好吃！');
        assert.deepEqual(r.batch, ['王小明 VIP-001', 'https://example.com/選單']);
    } finally {
        await app.close();
    }
});

test('所有點樣式、定位角樣式、漸層與 Logo 組合都能掃描', async ({ browser, server }) => {
    const app = await openApp(browser, server.url);
    try {
        const failures = await app.page.evaluate(async () => {
            const base = { type: 'svg', data: toQrData('https://example.com/menu?table=12'), margin: 10, backgroundOptions: { color: '#ffffff' } };
            const combos = [];
            for (const dots of ['square', 'dots', 'rounded', 'classy', 'classy-rounded', 'extra-rounded']) {
                for (const corner of ['square', 'dot', 'extra-rounded']) {
                    for (const cornerDot of ['square', 'dot']) {
                        combos.push([`${dots}/${corner}/${cornerDot}`, {
                            dotsOptions: { type: dots, color: '#111827' },
                            cornersSquareOptions: { type: corner, color: '#111827' },
                            cornersDotOptions: { type: cornerDot, color: '#111827' },
                        }]);
                    }
                }
            }
            combos.push(['linear gradient', { dotsOptions: { type: 'rounded', gradient: { type: 'linear', rotation: Math.PI / 4, colorStops: [{ offset: 0, color: '#10b981' }, { offset: 1, color: '#4f46e5' }] } } }]);
            combos.push(['LINE logo, H', { qrOptions: { errorCorrectionLevel: 'H' }, image: BuiltinLogos.line, imageOptions: { crossOrigin: 'anonymous', margin: 6, imageSize: 0.35, hideBackgroundDots: true } }]);
            const bad = [];
            for (const [name, o] of combos) {
                if (await __t.decodeOptions({ ...base, ...o }) !== 'https://example.com/menu?table=12') bad.push(name);
            }
            return bad;
        });
        assert.deepEqual(failures, [], '這些組合掃不出來');
    } finally {
        await app.close();
    }
});

test('立即下載：PNG、SVG、JPEG、WebP 四種格式都能解碼', async ({ browser, server }) => {
    const app = await openApp(browser, server.url);
    try {
        const dir = await captureDownloads(app.page);
        await app.page.evaluate(() => {
            switchTab('generator');
            setQRType('text');
            document.getElementById('field-text').value = '臺北101 菜單 https://example.com/menu';
            applyPreset('indigo');
            setPresetLogo('line');
            updateQR();
        });
        const formats = ['png', 'svg', 'jpeg', 'webp'];
        for (const [i, format] of formats.entries()) {
            await app.page.evaluate((f) => {
                document.getElementById('export-format').value = f;
                document.getElementById('export-size').value = '800';
                downloadCurrentQR();
            }, format);
            await waitForFiles(dir, i + 1);
        }
        const files = fs.readdirSync(dir).sort();
        const mime = { png: 'image/png', svg: 'image/svg+xml', jpeg: 'image/jpeg', webp: 'image/webp' };
        for (const format of formats) {
            const file = files.find((f) => f.endsWith('.' + format));
            assert.ok(file, `沒有下載到 ${format} 檔`);
            const decoded = await decodeFileInPage(app.page, fs.readFileSync(path.join(dir, file)), mime[format]);
            assert.equal(decoded, '臺北101 菜單 https://example.com/menu', `${format} 檔解碼結果不對`);
        }
        fs.rmSync(dir, { recursive: true, force: true });
    } finally {
        await app.close();
    }
});

test('複製圖檔：每次都複製目前內容，不會複製到舊圖', async ({ browser, server }) => {
    const app = await openApp(browser, server.url);
    try {
        const r = await app.page.evaluate(async () => {
            switchTab('generator');
            setQRType('url');
            const out = [];
            for (const url of ['https://example.com/first', 'https://example.com/second']) {
                document.getElementById('field-url').value = url;
                updateQR();
                await __t.wait(300);
                await copyQRImageToClipboard();
                out.push(await __t.decodeBlob(window.__clipboard.blob));
            }
            return out;
        });
        assert.deepEqual(r, ['https://example.com/first', 'https://example.com/second']);
    } finally {
        await app.close();
    }
});

test('批次 ZIP：需要時才載入 JSZip，壓縮檔內每個 QR Code 都能解碼', async ({ browser, server }) => {
    const app = await openApp(browser, server.url);
    try {
        const dir = await captureDownloads(app.page);
        assert.equal(await app.page.evaluate(() => typeof JSZip), 'undefined', '開頁時就載入了 JSZip');
        await app.page.evaluate(async () => {
            switchTab('batch');
            document.getElementById('batch-input-text').value = 'https://a.example\n王小明';
            await generateBatchQRCodes();
            await __t.wait(300);
            await downloadBatchZip();
        });
        const [zipName] = await waitForFiles(dir, 1);
        const zip = await JSZip.loadAsync(fs.readFileSync(path.join(dir, zipName)));
        const pngs = Object.keys(zip.files).filter((f) => f.endsWith('.png')).sort();
        assert.equal(pngs.length, 2, `ZIP 內容：${Object.keys(zip.files).join(', ')}`);
        const decoded = [];
        for (const f of pngs) decoded.push(await decodeFileInPage(app.page, await zip.file(f).async('nodebuffer'), 'image/png'));
        assert.deepEqual(decoded, ['https://a.example', '王小明']);
        fs.rmSync(dir, { recursive: true, force: true });
    } finally {
        await app.close();
    }
});

test('掃描檢查：預設與內建配色都通過（暗黑螢光提醒深底淺點）', async ({ browser, server }) => {
    const app = await openApp(browser, server.url);
    try {
        const results = await app.page.evaluate(async () => {
            switchTab('generator');
            const out = { default: (await __t.scanCheckResult()).state };
            for (const preset of ['classic', 'emerald', 'indigo', 'sunset', 'cyan', 'gold', 'dark-neon', 'bubblegum']) {
                applyPreset(preset);
                out[preset] = (await __t.scanCheckResult()).state;
            }
            return out;
        });
        assert.deepEqual(results, {
            default: 'ok', classic: 'ok', emerald: 'ok', indigo: 'ok', sunset: 'ok',
            cyan: 'ok', gold: 'ok', 'dark-neon': 'caution', bubblegum: 'ok',
        });
    } finally {
        await app.close();
    }
});

test('掃描檢查：顏色太淡標示掃不出來，偏淡、深底淺點則提醒', async ({ browser, server }) => {
    const app = await openApp(browser, server.url);
    try {
        const check = (fg, bg) => app.page.evaluate(async (fg, bg) => {
            switchTab('generator');
            applyPreset('classic');
            document.getElementById('fg-color').value = fg;
            document.getElementById('bg-color').value = bg;
            updateQR();
            return __t.scanCheckResult();
        }, fg, bg);
        const nearWhite = await check('#eeeeee', '#ffffff');
        assert.equal(nearWhite.state, 'fail');
        assert.match(nearWhite.text, /掃不出來.*較深的點陣顏色/);
        assert.equal(await app.page.evaluate(() => document.getElementById('qr-preview-wrapper').classList.contains('ring-rose-500')), true, '掃不出來時預覽框應變紅');
        const yellow = await check('#fde047', '#ffffff');
        assert.equal(yellow.state, 'caution');
        assert.match(yellow.text, /偏淡/);
        const inverted = await check('#ffffff', '#000000');
        assert.equal(inverted.state, 'caution');
        assert.match(inverted.text, /淺色點陣配深色背景/);
        const black = await check('#000000', '#ffffff');
        assert.equal(black.state, 'ok');
        assert.equal(await app.page.evaluate(() => document.getElementById('qr-preview-wrapper').classList.contains('ring-rose-500')), false);
    } finally {
        await app.close();
    }
});

test('中間圖案：12 種圖案、表情符號與單字都掃得出來，可以換色與移除', async ({ browser, server }) => {
    const app = await openApp(browser, server.url);
    const { page } = app;
    try {
        const pressed = () => page.$$eval('.center-btn[aria-pressed="true"]', (els) => els.map((el) => el.dataset.arg));
        const hidden = (id) => page.$eval(id, (el) => el.classList.contains('hidden'));
        const type = (text) => page.evaluate((t) => {
            const box = document.getElementById('center-char');
            box.value += t;
            box.dispatchEvent(new Event('input', { bubbles: true }));
            return box.value;
        }, text);
        await page.evaluate(() => { switchTab('generator'); setQRType('wifi'); });
        const failures = await page.evaluate(async () => {
            document.getElementById('wifi-ssid').value = '臺北咖啡館';
            document.getElementById('wifi-password').value = 'coffee-2027-password';
            const failures = [];
            for (const name of Object.keys(CENTER_ART)) {
                const xml = new DOMParser().parseFromString(decodeURIComponent(centerArtImage(name).split(',')[1]), 'image/svg+xml');
                if (xml.querySelector('parsererror')) failures.push(`${name}：SVG 格式錯誤`);
                setCenterArt(name);
                const check = await __t.scanCheckResult();
                if (check.state !== 'ok') failures.push(`${name}：${check.text}`);
                if (await __t.decodeOptions() !== getQRContentString()) failures.push(`${name}：解碼結果不對`);
            }
            return failures;
        });
        assert.deepEqual(failures, []);
        assert.equal(await page.$$eval('.center-art-btn', (els) => els.length), 12);
        assert.equal(await page.$eval('#qr-error-level', (el) => el.value), 'H');
        assert.equal(await hidden('#center-colour-row'), true, '房子有自己的顏色，不該顯示換色');

        // A recoloured heart; pressing the chosen picture again takes it away
        await page.evaluate(() => { setCenterArt('heart'); const c = document.getElementById('center-colour'); c.value = '#1c3aa9'; c.dispatchEvent(new Event('input', { bubbles: true })); });
        assert.deepEqual(await pressed(), ['heart']);
        assert.ok((await page.evaluate(() => AppState.customLogoData)).includes(encodeURIComponent('#1c3aa9')));
        await page.evaluate(() => setCenterArt('heart'));
        assert.deepEqual(await pressed(), []);
        assert.equal(await page.evaluate(() => AppState.customLogoData), null);

        // One emoji (also when it is made of several characters) or one Chinese character
        for (const [text, colourable] of [['🎂', false], ['👨‍👩‍👧', false], ['福', true]]) {
            assert.equal(await type(text), text, '新輸入的字應取代前一個');
            assert.equal((await page.evaluate(() => __t.scanCheckResult())).state, 'ok', text);
            assert.equal(await page.evaluate(() => __t.decodeOptions()), await page.evaluate(() => getQRContentString()), text);
            assert.equal(await hidden('#center-colour-row'), !colourable, text);
        }
        // A brand logo replaces the character
        await page.evaluate(() => setPresetLogo('line'));
        assert.deepEqual(await pressed(), ['line']);
        assert.equal(await page.$eval('#center-char', (el) => el.value), '');
        await page.evaluate(() => { document.getElementById('btn-remove-logo').focus(); document.getElementById('btn-remove-logo').click(); });
        assert.equal(await hidden('#btn-remove-logo'), true);
        assert.equal(await page.evaluate(() => document.activeElement.dataset.arg), 'heart', '移除後焦點應回到圖案');

        // The button in the doodle panel leads here
        await page.evaluate(() => { setStyleMode('doodle'); document.getElementById('btn-open-center-art').click(); });
        assert.equal(await page.evaluate(() => AppState.styleMode), 'standard');
        assert.equal(await page.evaluate(() => document.activeElement.classList.contains('center-art-btn')), true);
        assert.deepEqual(app.errors, []);
    } finally {
        await app.close();
    }
});

test('掃描檢查：內容太長、Logo 太大時說明原因', async ({ browser, server }) => {
    const app = await openApp(browser, server.url);
    try {
        const r = await app.page.evaluate(async () => {
            switchTab('generator');
            setQRType('text');
            document.getElementById('field-text').value = '很長'.repeat(1500);
            updateQR();
            const tooLong = await __t.scanCheckResult();
            document.getElementById('field-text').value = '臺北 101';
            updateQR();
            const back = await __t.scanCheckResult();
            setQRType('url');
            document.getElementById('field-url').value = 'https://example.com';
            setPresetLogo('line');
            document.getElementById('logo-size').value = '0.5';
            updateQR();
            const bigLogo = await __t.scanCheckResult();
            return { tooLong, back, bigLogo };
        });
        assert.equal(r.tooLong.state, 'fail');
        assert.match(r.tooLong.text, /內容太長/);
        assert.equal(r.back.state, 'ok', '改回短內容後應恢復正常');
        assert.equal(r.bigLogo.state, 'fail');
        assert.match(r.bigLogo.text, /縮小 Logo/);
        assert.deepEqual(app.errors, []);
    } finally {
        await app.close();
    }
});

test('掃描檢查沒通過時，下載前會先請使用者確認', async ({ browser, server }) => {
    const app = await openApp(browser, server.url);
    try {
        const dir = await captureDownloads(app.page);
        await app.page.evaluate(async () => {
            switchTab('generator');
            applyPreset('classic');
            document.getElementById('fg-color').value = '#eeeeee';
            updateQR();
            await __t.scanCheckResult();
        });
        const dialogs = [];
        let answer = false;
        app.page.on('dialog', (d) => { dialogs.push(d.message()); answer ? d.accept() : d.dismiss(); });
        await app.page.evaluate(() => downloadCurrentQR());
        await new Promise((resolve) => setTimeout(resolve, 1500));
        assert.equal(dialogs.length, 1, '應跳出確認視窗');
        assert.match(dialogs[0], /沒有通過掃描檢查/);
        assert.equal(fs.readdirSync(dir).length, 0, '按「取消」後不應下載');
        answer = true;
        await app.page.evaluate(() => downloadCurrentQR());
        await waitForFiles(dir, 1);
        fs.rmSync(dir, { recursive: true, force: true });
    } finally {
        await app.close();
    }
});

test('配色：先套「暗黑螢光」再套「泡泡糖」，定位角恢復黑色', async ({ browser, server }) => {
    const app = await openApp(browser, server.url);
    try {
        const corners = await app.page.evaluate(() => {
            switchTab('generator');
            applyPreset('dark-neon');
            applyPreset('bubblegum');
            const o = AppState.qrOptions;
            return [o.cornersSquareOptions.color, o.cornersDotOptions.color, o.backgroundOptions.color];
        });
        assert.deepEqual(corners, ['#000000', '#000000', '#ffffff']);
    } finally {
        await app.close();
    }
});
