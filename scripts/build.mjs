// Build the static site: Tailwind CSS, vendored libraries, cache-busting
// ?v=<hash> query strings, service-worker precache list, and the
// qr_code.html copy of index.html.
//
// Usage: npm install && npm run build   (run again after editing index.html)

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const r = (p) => path.join(root, p);

// [source in node_modules, served path]
const VENDOR = [
    ['node_modules/qr-code-styling/lib/qr-code-styling.js', 'vendor/qr-code-styling.js'],
    ['node_modules/@zxing/library/umd/index.min.js', 'vendor/zxing-library.min.js'],
    ['node_modules/barcode-detector/dist/iife/ponyfill.js', 'vendor/barcode-detector-ponyfill.js'],
    ['node_modules/zxing-wasm/dist/reader/zxing_reader.wasm', 'vendor/zxing_reader.wasm'],
    ['node_modules/jszip/dist/jszip.min.js', 'vendor/jszip.min.js'],
];
const CSS_OUT = 'assets/tailwind.css';
const STATIC_FILES = ['manifest.json', 'icon-192.png', 'icon-512.png'];

const hash = (buf, len = 10) => createHash('sha256').update(buf).digest('hex').slice(0, len);
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// 1. Vendored libraries
fs.mkdirSync(r('vendor'), { recursive: true });
for (const [src, dest] of VENDOR) {
    if (!fs.existsSync(r(src))) {
        throw new Error(`Missing ${src} – run "npm install" first.`);
    }
    fs.copyFileSync(r(src), r(dest));
}

// 2. Tailwind CSS (scans index.html, including class names inside its JS)
fs.mkdirSync(r('assets'), { recursive: true });
execFileSync(process.execPath, [
    r('node_modules/tailwindcss/lib/cli.js'),
    '-c', r('tailwind.config.js'),
    '-i', r('src/tailwind.input.css'),
    '-o', r(CSS_OUT),
    '--minify',
], { stdio: 'inherit', cwd: root });

// 3. ?v=<hash> on every versioned asset referenced from index.html
const versioned = [CSS_OUT, ...VENDOR.map(([, dest]) => dest)];
let html = fs.readFileSync(r('index.html'), 'utf8');
const versionedUrls = [];
for (const asset of versioned) {
    const url = `${asset}?v=${hash(fs.readFileSync(r(asset)))}`;
    const re = new RegExp(`(["'])${escapeRe(asset)}(\\?v=[0-9a-f]+)?(["'])`, 'g');
    const matches = html.match(re);
    if (!matches) {
        throw new Error(`index.html does not reference ${asset}`);
    }
    html = html.replace(re, `$1${url}$3`);
    versionedUrls.push(`./${url}`);
}
fs.writeFileSync(r('index.html'), html);

// 4. qr_code.html stays an exact copy of index.html (older links point to it)
fs.writeFileSync(r('qr_code.html'), html);

// 5. Service worker: precache list + cache version derived from all contents
const precache = ['./', './index.html', ...STATIC_FILES.map((f) => `./${f}`), ...versionedUrls];
const versionHash = createHash('sha256');
for (const file of ['index.html', ...STATIC_FILES, ...versioned]) {
    versionHash.update(fs.readFileSync(r(file)));
}
const cacheVersion = versionHash.digest('hex').slice(0, 12);

let sw = fs.readFileSync(r('sw.js'), 'utf8');
sw = sw.replace(/const CACHE_VERSION = '[^']*';/, `const CACHE_VERSION = '${cacheVersion}';`);
sw = sw.replace(
    /\/\/ @precache-start[\s\S]*?\/\/ @precache-end/,
    `// @precache-start\nconst PRECACHE_URLS = [\n${precache.map((u) => `    '${u}'`).join(',\n')}\n];\n// @precache-end`
);
fs.writeFileSync(r('sw.js'), sw);

const kb = (f) => (fs.statSync(r(f)).size / 1024).toFixed(1);
console.log(`\nBuilt ${CSS_OUT} (${kb(CSS_OUT)} KB), ${VENDOR.length} vendor files, sw.js cache ${cacheVersion}`);
