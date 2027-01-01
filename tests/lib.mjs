// Shared helpers for the browser tests (see tests/run.mjs).
//
// Each test opens the real site in headless Chrome through a tiny static
// server, in its own browser context (so service workers, storage and
// permissions never leak between tests).

import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const FIXTURES = path.join(ROOT, 'tests', 'fixtures');
export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ---------------------------------------------------------------- registry

const registry = [];

/** Register a test. fn receives the shared context { server, browser }. */
export function test(name, fn, { timeout = 60000 } = {}) {
    registry.push({ name, fn, timeout });
}

export function takeRegisteredTests() {
    return registry.splice(0, registry.length);
}

// ------------------------------------------------------------- web server

const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.mjs': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.wasm': 'application/wasm',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
    '.jpeg': 'image/jpeg',
};

/**
 * Serve the repository root. transform(urlPath, buffer) may rewrite a
 * response (used to simulate a new deploy).
 */
export function startServer({ transform } = {}) {
    const server = http.createServer((req, res) => {
        let urlPath;
        try {
            urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname);
        } catch {
            res.writeHead(400);
            return res.end();
        }
        if (urlPath.endsWith('/')) urlPath += 'index.html';
        const file = path.join(ROOT, urlPath);
        if (!file.startsWith(ROOT) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
            res.writeHead(404);
            return res.end();
        }
        let body = fs.readFileSync(file);
        if (transform) body = transform(urlPath, body);
        res.writeHead(200, {
            'content-type': MIME[path.extname(file)] || 'application/octet-stream',
            'cache-control': 'no-cache',
        });
        res.end(body);
    });
    return new Promise((resolve) => {
        server.listen(0, '127.0.0.1', () => {
            resolve({
                url: `http://127.0.0.1:${server.address().port}`,
                close: () => new Promise((done) => {
                    server.closeAllConnections?.();
                    server.close(() => done());
                }),
            });
        });
    });
}

// ---------------------------------------------------------------- browser

export function findChrome() {
    const candidates = [
        process.env.CHROME_PATH,
        'C:/Program Files/Google/Chrome/Application/chrome.exe',
        'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
        process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Google/Chrome/Application/chrome.exe'),
        '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
        '/usr/bin/google-chrome',
        '/usr/bin/google-chrome-stable',
        '/usr/bin/chromium',
        '/usr/bin/chromium-browser',
    ].filter(Boolean);
    const found = candidates.find((p) => fs.existsSync(p));
    if (!found) {
        throw new Error('找不到 Chrome：請安裝 Google Chrome，或用環境變數 CHROME_PATH 指定 chrome 執行檔的路徑。');
    }
    return found;
}

/** Launch headless Chrome. video: a fixture file name used as the fake camera. */
export function launchBrowser({ video } = {}) {
    const args = ['--no-first-run', '--use-fake-ui-for-media-stream'];
    if (process.platform === 'linux') args.push('--no-sandbox');
    if (video) {
        args.push('--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${path.join(FIXTURES, video)}`);
    }
    return puppeteer.launch({ executablePath: findChrome(), headless: true, args });
}

/** Launch a browser just for fn (e.g. with a different fake camera video). */
export async function withBrowser(options, fn) {
    const browser = await launchBrowser(options);
    try {
        return await fn(browser);
    } finally {
        await browser.close();
    }
}

/**
 * Open the app in a fresh browser context.
 * camera: false makes getUserMedia fail (no camera); true uses the browser's fake camera.
 * blockWasm: no native BarcodeDetector and no zxing-cpp WASM ponyfill (forces the ZXing JS fallback).
 */
export async function openApp(browser, baseUrl, { path: urlPath = '/', camera = false, blockWasm = false, viewport, defaultStyle = false } = {}) {
    const context = await browser.createBrowserContext();
    const page = await context.newPage();
    if (viewport) await page.setViewport(viewport);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    // Anything blocked by the Content-Security-Policy counts as an error too
    await page.exposeFunction('__reportCspViolation', (msg) => errors.push(`CSP 阻擋：${msg}`));
    await page.evaluateOnNewDocument(() => {
        document.addEventListener('securitypolicyviolation', (e) => {
            window.__reportCspViolation(`${e.violatedDirective} ${e.blockedURI}`);
        });
    });
    if (blockWasm) {
        await page.setRequestInterception(true);
        page.on('request', (req) => (req.url().includes('barcode-detector-ponyfill') ? req.abort() : req.continue()));
    }
    await page.evaluateOnNewDocument((camera, blockWasm) => {
        // Clipboard stub: headless Chrome has no real clipboard
        window.__clipboard = { text: null, blob: null };
        Object.defineProperty(navigator, 'clipboard', {
            configurable: true,
            value: {
                writeText: async (text) => { window.__clipboard.text = text; },
                readText: async () => window.__clipboard.text,
                write: async (items) => { window.__clipboard.blob = await items[0].getType('image/png'); },
            },
        });
        if (!camera) {
            navigator.mediaDevices.getUserMedia = () => Promise.reject(Object.assign(new Error('no camera'), { name: 'NotFoundError' }));
        }
        if (blockWasm) {
            Object.defineProperty(window, 'BarcodeDetector', { value: undefined, configurable: true });
        }
    }, camera, blockWasm);
    await page.goto(baseUrl + urlPath, { waitUntil: 'networkidle0' });
    await installPageHelpers(page);
    // Visitors get the doodle style when they first open the generator. Most tests are about the
    // standard style, so they start as if the visitor had already chosen it.
    if (!defaultStyle) await page.evaluate(() => { styleSource = 'user'; setDoodleLook('doodle'); });
    return { page, context, errors, close: () => context.close() };
}

/** In-page helpers, available as window.__t */
export async function installPageHelpers(page) {
    await page.evaluate(() => {
        window.__t = {
            wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
            async decodeBlob(blob) {
                const detector = await getBarcodeDetector();
                const img = new Image();
                img.src = URL.createObjectURL(blob);
                await img.decode();
                const codes = await detector.detect(img);
                return codes[0] ? codes[0].rawValue : null;
            },
            // Render the generator's current QR code (or given options) and decode it
            async decodeOptions(options, size = 600) {
                const opts = { ...(options || AppState.qrOptions), width: size, height: size };
                const blob = await new QRCodeStyling(opts).getRawData('png');
                return this.decodeBlob(blob);
            },
            async scanCheckResult() {
                const box = document.getElementById('scan-check-status');
                for (let i = 0; i < 300 && box.dataset.state === 'checking'; i++) {
                    await new Promise((resolve) => setTimeout(resolve, 50));
                }
                return { state: box.dataset.state, text: box.textContent.replace(/\s+/g, ' ').trim() };
            },
        };
    });
}

/** Decode an image file (Buffer) inside the page */
export async function decodeFileInPage(page, buffer, mime) {
    return page.evaluate(async (base64, mime) => {
        const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
        return window.__t.decodeBlob(new Blob([bytes], { type: mime }));
    }, buffer.toString('base64'), mime);
}

/** Let the page download into a new temp folder; returns the folder path */
export async function captureDownloads(page) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qr-test-'));
    const cdp = await page.createCDPSession();
    // Each test has its own browser context, so the download folder is set for that context
    await cdp.send('Browser.setDownloadBehavior', {
        behavior: 'allow',
        downloadPath: dir,
        browserContextId: page.browserContext().id,
    });
    return dir;
}

/** Wait until n finished files exist in dir (Chrome writes *.crdownload first) */
export async function waitForFiles(dir, n, timeout = 15000) {
    const start = Date.now();
    for (;;) {
        const files = fs.readdirSync(dir).filter((f) => !f.endsWith('.crdownload'));
        if (files.length >= n && files.every((f) => fs.statSync(path.join(dir, f)).size > 0)) {
            return files.sort();
        }
        if (Date.now() - start > timeout) {
            throw new Error(`下載逾時：預期 ${n} 個檔案，只有 ${files.join(', ') || '0 個'}`);
        }
        await sleep(200);
    }
}

/** Wait for the scan-result text in the scanner tab */
export async function waitForScanResult(page, timeout = 20000) {
    await page.waitForFunction(
        () => (document.getElementById('decoded-content-text')?.textContent || '').trim().length > 0,
        { timeout },
    );
    return page.evaluate(() => document.getElementById('decoded-content-text').textContent.trim());
}
