// Build the static site: Tailwind CSS, vendored libraries, cache-busting
// ?v=<hash> query strings, the service-worker precache list and the version
// label shown in the page (from package.json, see scripts/version.mjs).
//
// Sources you edit: index.html (markup), js/app.js (app code), css/app.css
// (custom styles). Everything else this script touches is generated.
//
// Usage: npm install && npm run build   (run again after editing any source)

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readPackageVersion, versionLabel } from './version.mjs';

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
const APP_JS = 'js/app.js';
const APP_CSS = 'css/app.css';
// Served as-is (no ?v=): precached so the app and old links work offline.
// qr_code.html is a small hand-written redirect to index.html for old links.
const STATIC_FILES = [
    'qr_code.html',
    'manifest.json',
    'icon-192.png',
    'icon-512.png',
    'icon-maskable-192.png',
    'icon-maskable-512.png',
];

const hash = (buf, len = 10) => createHash('sha256').update(buf).digest('hex').slice(0, len);
// Hash text files with LF line endings so a Windows checkout (CRLF) and CI
// (LF) produce the same ?v= hashes and cache version.
const TEXT_EXT = new Set(['.html', '.js', '.mjs', '.css', '.json', '.svg', '.txt', '.md']);
const readForHash = (file) => {
    const buf = fs.readFileSync(r(file));
    return TEXT_EXT.has(path.extname(file)) ? Buffer.from(buf.toString('utf8').replace(/\r\n/g, '\n')) : buf;
};
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// 1. Vendored libraries
fs.mkdirSync(r('vendor'), { recursive: true });
for (const [src, dest] of VENDOR) {
    if (!fs.existsSync(r(src))) {
        throw new Error(`Missing ${src} – run "npm install" first.`);
    }
    fs.copyFileSync(r(src), r(dest));
}

// 2. Tailwind CSS (scans index.html and js/, including class names built in JS)
fs.mkdirSync(r('assets'), { recursive: true });
execFileSync(process.execPath, [
    r('node_modules/tailwindcss/lib/cli.js'),
    '-c', r('tailwind.config.js'),
    '-i', r('src/tailwind.input.css'),
    '-o', r(CSS_OUT),
    '--minify',
], { stdio: 'inherit', cwd: root });

// 3. ?v=<hash> on every versioned asset. Each asset must be referenced from at
//    least one of the given files (lazy-loaded libraries only from app.js).
function versionReferences(assets, files) {
    const contents = Object.fromEntries(files.map((f) => [f, fs.readFileSync(r(f), 'utf8')]));
    const urls = [];
    for (const asset of assets) {
        const url = `${asset}?v=${hash(readForHash(asset))}`;
        const re = new RegExp(`(["'])${escapeRe(asset)}(\\?v=[0-9a-f]+)?(["'])`, 'g');
        let found = false;
        for (const f of files) {
            const next = contents[f].replace(re, `$1${url}$3`);
            if (next !== contents[f] || re.test(contents[f])) found = true;
            re.lastIndex = 0;
            contents[f] = next;
        }
        if (!found) {
            throw new Error(`${files.join(' / ')} do not reference ${asset}`);
        }
        urls.push(`./${url}`);
    }
    for (const f of files) {
        fs.writeFileSync(r(f), contents[f]);
    }
    return urls;
}

// 3a. Version label (e.g. v20261210) in index.html and the README badge
const appVersion = versionLabel(readPackageVersion(r('package.json')));
function writeVersion(file, re, replacement) {
    const text = fs.readFileSync(r(file), 'utf8');
    if (!re.test(text)) {
        throw new Error(`${file}: version placeholder not found (${re})`);
    }
    re.lastIndex = 0;
    const next = text.replace(re, replacement);
    if (next !== text) fs.writeFileSync(r(file), next);
}
writeVersion('index.html', /(<span data-app-version[^>]*>)[^<]*(<\/span>)/g, `$1${appVersion}$2`);
// shields.io badge text: a literal "-" is written as "--"
writeVersion('README.md', /(img\.shields\.io\/badge\/Version-).*?(-emerald\?)/, `$1${appVersion.replace(/-/g, '--')}$2`);

const libAssets = [CSS_OUT, ...VENDOR.map(([, dest]) => dest)];
// Libraries first: app.js embeds their URLs, so its own hash is taken afterwards.
const versionedUrls = [
    ...versionReferences(libAssets, ['index.html', APP_JS]),
    ...versionReferences([APP_CSS, APP_JS], ['index.html']),
];

// 4. Service worker: precache list + cache version derived from all contents
const precache = ['./', './index.html', ...STATIC_FILES.map((f) => `./${f}`), ...versionedUrls];
const versionHash = createHash('sha256');
for (const file of ['index.html', ...STATIC_FILES, ...libAssets, APP_CSS, APP_JS]) {
    versionHash.update(readForHash(file));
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
console.log(`\n${appVersion}: built ${CSS_OUT} (${kb(CSS_OUT)} KB), ${VENDOR.length} vendor files, ${APP_JS} (${kb(APP_JS)} KB), sw.js cache ${cacheVersion}`);
