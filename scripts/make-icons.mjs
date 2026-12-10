// npm run icons
// Draws the app icons from one SVG design and writes:
//   icon-192.png, icon-512.png                     rounded square ("any")
//   icon-maskable-192.png, icon-maskable-512.png   full-bleed square, artwork inside the
//                                                  maskable safe zone (also the iPhone icon)
//   the favicon data URL in index.html
// Renders with headless Chrome (same as the tests). Run `npm run build` afterwards.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from '../tests/lib.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BRAND = '#335846'; // brand-700 in tailwind.config.js
const INK = '#ffffff';

// QR-style mark on a 17-module grid: three finder patterns and a small "X" of data cells.
function mark(x0, y0, m) {
    const parts = [];
    const finder = (fx, fy) => {
        const X = x0 + fx * m, Y = y0 + fy * m;
        // 7x7 ring (1 module thick) with a 3x3 centre, drawn as a path with an even-odd hole
        parts.push(`<path fill-rule="evenodd" d="M${X} ${Y}h${7 * m}v${7 * m}h${-7 * m}z M${X + m} ${Y + m}v${5 * m}h${5 * m}v${-5 * m}z"/>`);
        parts.push(`<rect x="${X + 2 * m}" y="${Y + 2 * m}" width="${3 * m}" height="${3 * m}"/>`);
    };
    finder(0, 0);
    finder(10, 0);
    finder(0, 10);
    const cell = (7 * m) / 3;
    for (const [cx, cy] of [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]]) {
        parts.push(`<rect x="${x0 + 10 * m + cx * cell}" y="${y0 + 10 * m + cy * cell}" width="${cell}" height="${cell}"/>`);
    }
    return `<g fill="${INK}">${parts.join('')}</g>`;
}

const SIZE = 512;
const anySvg = (() => {
    const m = 20; // 17 * 20 = 340 px of artwork
    const off = (SIZE - 17 * m) / 2;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}"><rect width="${SIZE}" height="${SIZE}" rx="112" fill="${BRAND}"/>${mark(off, off, m)}</svg>`;
})();
const maskableSvg = (() => {
    const m = 16; // 272 px: its corners stay inside the 80 % safe-zone circle
    const off = (SIZE - 17 * m) / 2;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}"><rect width="${SIZE}" height="${SIZE}" fill="${BRAND}"/>${mark(off, off, m)}</svg>`;
})();

const browser = await launchBrowser();
try {
    const page = await browser.newPage();
    for (const [svg, prefix] of [[anySvg, 'icon'], [maskableSvg, 'icon-maskable']]) {
        for (const size of [192, 512]) {
            await page.setViewport({ width: size, height: size });
            await page.setContent(`<html><body style="margin:0">${svg.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`);
            const file = path.join(ROOT, `${prefix}-${size}.png`);
            await page.screenshot({ path: file, omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
            console.log(`wrote ${path.basename(file)}`);
        }
    }
} finally {
    await browser.close();
}

// Favicon: the rounded icon as an inline SVG data URL
const indexPath = path.join(ROOT, 'index.html');
const html = fs.readFileSync(indexPath, 'utf8');
const dataUrl = 'data:image/svg+xml,' + encodeURIComponent(anySvg).replace(/%20/g, ' ').replace(/%3D/g, '=').replace(/%22/g, "'").replace(/%2F/g, '/').replace(/%3A/g, ':');
const next = html.replace(/(<link rel="icon" type="image\/svg\+xml" href=")[^"]*(">)/, `$1${dataUrl}$2`);
if (next === html && !html.includes(dataUrl)) throw new Error('favicon <link> not found in index.html');
fs.writeFileSync(indexPath, next);
console.log('updated favicon in index.html');
