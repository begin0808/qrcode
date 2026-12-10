// Checks that the outside services the site depends on still work:
//   - URL shorteners (is.gd, v.gd, spoo.me) used by "一鍵縮短網址"
//   - tmpfiles.org, the image host used by "圖片轉 QR"
//
//   npm run check:services                 checks the live site
//   SITE_URL=https://... npm run check:services
//   npm run check:services -- --local      checks this working copy (served locally)
//
// The calls run inside headless Chrome on the site itself, through the site's own
// functions (URL_SHORTENERS, uploadImageToTmpfiles), so CORS and the page's CSP apply
// exactly as they do for visitors. The results are then followed from Node like a phone
// would: each short URL must lead back (v.gd shows a preview page with the link first),
// and the uploaded image's page must show the same image.
//
// Exit code 0 = every service works, 1 = at least one failed. With REPORT_FILE set,
// a Markdown report is written there (the scheduled workflow puts it in an issue).

import fs from 'node:fs';
import { launchBrowser, startServer } from '../tests/lib.mjs';

const LIVE_URL = 'https://begin0808.github.io/qrcode/';
const local = process.argv.includes('--local');
const TARGET = 'https://begin0808.github.io/qrcode/'; // what we shorten: always the same URL, so no new links pile up
const UPLOAD_EXPIRE_SECONDS = 60; // the shortest tmpfiles.org allows

const results = [];
function record(service, ok, detail) {
    results.push({ service, ok, detail });
    console.log(`  ${ok ? '✓' : '✗'} ${service}: ${detail}`);
}

async function fetchFollow(url, init = {}, ms = 20000) {
    return fetch(url, { ...init, signal: AbortSignal.timeout(ms), headers: { 'User-Agent': 'qrcode-service-check', ...(init.headers || {}) } });
}

let server = null;
let siteUrl = process.env.SITE_URL || LIVE_URL;
if (local) {
    server = await startServer();
    siteUrl = server.url + '/';
}
console.log(`檢查外部服務（網站：${siteUrl}）`);

const browser = await launchBrowser();
try {
    const context = await browser.createBrowserContext();
    const page = await context.newPage();
    const cspViolations = [];
    await page.exposeFunction('__reportCspViolation', (msg) => cspViolations.push(msg));
    await page.evaluateOnNewDocument(() => {
        document.addEventListener('securitypolicyviolation', (e) => {
            window.__reportCspViolation(`${e.violatedDirective} blocked ${e.blockedURI}`);
        });
    });
    // Bypass the service worker so the check always runs the newest deployed code.
    await page.setBypassServiceWorker(true);
    await page.goto(siteUrl, { waitUntil: 'load', timeout: 60000 });
    await page.waitForFunction(() => typeof URL_SHORTENERS !== 'undefined' && typeof uploadImageToTmpfiles === 'function', { timeout: 30000 });
    const version = await page.$eval('[data-app-version]', (el) => el.textContent.trim()).catch(() => '?');
    console.log(`網站版本：${version}\n`);

    // --- URL shorteners -------------------------------------------------------
    const names = await page.evaluate(() => URL_SHORTENERS.map((s) => s.name));
    for (const [i, name] of names.entries()) {
        const res = await page.evaluate(async (index, target) => {
            try {
                return { shortUrl: await URL_SHORTENERS[index].shorten(target) };
            } catch (e) {
                return { error: String(e && e.message || e) };
            }
        }, i, TARGET);
        if (res.error || !res.shortUrl || !/^https:\/\//.test(res.shortUrl)) {
            record(name, false, `建立短網址失敗：${res.error || `回傳值不正確（${JSON.stringify(res.shortUrl)}）`}`);
            continue;
        }
        try {
            const r = await fetchFollow(res.shortUrl, { redirect: 'manual' });
            const location = r.headers.get('location') || '';
            const body = r.status === 200 ? await r.text() : '';
            if (r.status >= 300 && r.status < 400 && location.startsWith(TARGET)) {
                record(name, true, `${res.shortUrl} → ${location}`);
            } else if (r.status === 200 && body.includes(`href="${TARGET}`)) {
                record(name, true, `${res.shortUrl} → 預覽頁（含原網址連結）`);
            } else {
                record(name, false, `${res.shortUrl} 沒有轉址回原網址（HTTP ${r.status}，location：${location || '無'}）`);
            }
        } catch (e) {
            record(name, false, `${res.shortUrl} 無法開啟：${e.message}`);
        }
    }

    // --- tmpfiles.org ---------------------------------------------------------
    const upload = await page.evaluate(async (expire) => {
        try {
            const canvas = document.createElement('canvas');
            canvas.width = 8;
            canvas.height = 8;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#10b981';
            ctx.fillRect(0, 0, 8, 8);
            const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
            const file = new File([blob], 'service-check.png', { type: 'image/png' });
            const url = await uploadImageToTmpfiles(file, expire);
            const bytes = Array.from(new Uint8Array(await blob.arrayBuffer()));
            return { url, bytes };
        } catch (e) {
            return { error: String(e && e.message || e) };
        }
    }, UPLOAD_EXPIRE_SECONDS);
    if (upload.error) {
        record('tmpfiles.org', false, `上傳失敗：${upload.error}`);
    } else {
        try {
            // The QR holds the file's page; it must show the uploaded image.
            const pageRes = await fetchFollow(upload.url);
            const html = await pageRes.text();
            const img = html.match(/<img[^>]+id="img_preview"[^>]+src="([^"]+)"/) || html.match(/<img[^>]+src="(https:\/\/tmpfiles\.org\/dl\/[^"]+)"/);
            if (!pageRes.ok || !img) {
                record('tmpfiles.org', false, `${upload.url} 的頁面沒有顯示圖片（HTTP ${pageRes.status}），網站可能改版了`);
            } else {
                const r = await fetchFollow(new URL(img[1].replace(/&amp;/g, '&'), upload.url));
                const got = Buffer.from(await r.arrayBuffer());
                const expected = Buffer.from(upload.bytes);
                if (r.ok && got.equals(expected)) {
                    record('tmpfiles.org', true, `上傳成功，頁面可檢視圖片（${upload.url}）`);
                } else {
                    record('tmpfiles.org', false, `${upload.url} 頁面上的圖片與上傳的不同（HTTP ${r.status}，${got.length} / ${expected.length} bytes，content-type：${r.headers.get('content-type')}）`);
                }
            }
        } catch (e) {
            record('tmpfiles.org', false, `${upload.url} 無法下載：${e.message}`);
        }
    }

    if (cspViolations.length) {
        record('CSP', false, `頁面的內容安全政策擋下了請求：${[...new Set(cspViolations)].join('；')}`);
    }
    await context.close();
} catch (e) {
    record('檢查程式', false, String(e && e.stack || e));
} finally {
    await browser.close();
    if (server) await server.close();
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${failed.length ? `有 ${failed.length} 項服務異常` : '所有外部服務正常'}`);

if (process.env.REPORT_FILE) {
    const lines = [
        `外部服務檢查（${new Date().toISOString()}，網站 ${siteUrl}）`,
        '',
        '| 服務 | 結果 | 說明 |',
        '| --- | --- | --- |',
        ...results.map((r) => `| ${r.service} | ${r.ok ? '✅ 正常' : '❌ 異常'} | ${r.detail.replace(/\|/g, '\\|').replace(/\n/g, ' ')} |`),
    ];
    fs.writeFileSync(process.env.REPORT_FILE, lines.join('\n') + '\n');
}
process.exit(failed.length ? 1 : 0);
