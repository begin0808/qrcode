// npm run icons
// Draws the logo (dark-brown "QR" on a sunny yellow square with an ink outline) from one SVG design and writes:
//   icon-192.png, icon-512.png                     rounded square ("any")
//   icon-maskable-192.png, icon-maskable-512.png   full-bleed square, letters inside the
//                                                  maskable safe zone (also the iPhone icon)
//   the favicon data URL and the header logo (<svg data-logo>) in index.html
// The letters are drawn as strokes, not text, so they look the same without any font.
// Renders with headless Chrome (same as the tests). Run `npm run build` afterwards.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from '../tests/lib.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BRAND = '#ffc24d'; // brand-300 in tailwind.config.js (--sun in css/app.css)
const INK = '#2a1f17'; // stone-900: the ink of outlines and text
const OUTLINE = 28; // ink border of the rounded icon; the full-bleed one has none (its edge is cropped)
const SIZE = 512;

// "QR" in a box with cap height 200 (y 0..200), drawn with strokes of width S.
const S = 46;
const Q_R = 100 - S / 2;          // Q: ring of outer diameter 200
const STEM = 236 + S / 2;         // R: stem centre line
const BOWL_TOP = S / 2;
const BOWL_BOTTOM = 112;
const BOWL_R = (BOWL_BOTTOM - BOWL_TOP) / 2;
const BOWL_X = STEM + 44;
const WIDTH = BOWL_X + BOWL_R + S / 2 + 22;
const LETTERS = [
    `<circle cx="100" cy="100" r="${Q_R}"/>`,
    '<path d="M120 124L188 204"/>',
    `<path d="M${STEM} 0V200"/>`,
    `<path d="M${STEM - S / 2} ${BOWL_TOP}H${BOWL_X}A${BOWL_R} ${BOWL_R} 0 0 1 ${BOWL_X} ${BOWL_BOTTOM}H${STEM}"/>`,
    `<path d="M${BOWL_X - 6} ${BOWL_BOTTOM}L${BOWL_X + BOWL_R + 20} 200"/>`,
].join('');

/** The logo: background square (corner radius rx, outlined when rounded) with the letters `letterWidth` px wide. */
function logoSvg(rx, letterWidth) {
    const k = letterWidth / WIDTH;
    const round = (n) => Math.round(n * 1000) / 1000;
    const tx = round((SIZE - WIDTH * k) / 2);
    const ty = round((SIZE - 200 * k) / 2);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}">`
        + (rx
            ? `<rect x="${OUTLINE / 2}" y="${OUTLINE / 2}" width="${SIZE - OUTLINE}" height="${SIZE - OUTLINE}" rx="${rx - OUTLINE / 2}" fill="${BRAND}" stroke="${INK}" stroke-width="${OUTLINE}"/>`
            : `<rect width="${SIZE}" height="${SIZE}" fill="${BRAND}"/>`)
        + `<g transform="translate(${tx} ${ty}) scale(${round(k)})" fill="none" stroke="${INK}" stroke-width="${S}">${LETTERS}</g></svg>`;
}

const anySvg = logoSvg(112, 340);
const maskableSvg = logoSvg(0, 290); // corners of the letters stay inside the 80 % safe-zone circle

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

// index.html: favicon (inline SVG data URL) and the header logo
const indexPath = path.join(ROOT, 'index.html');
let html = fs.readFileSync(indexPath, 'utf8');
const dataUrl = 'data:image/svg+xml,' + encodeURIComponent(anySvg)
    .replace(/%20/g, ' ').replace(/%3D/g, '=').replace(/%22/g, "'").replace(/%2F/g, '/').replace(/%3A/g, ':');
const favicon = /(<link rel="icon" type="image\/svg\+xml" href=")[^"]*(">)/;
const header = /<svg data-logo class="([^"]*)" aria-hidden="true"[^>]*>[\s\S]*?<\/svg>/;
if (!favicon.test(html)) throw new Error('favicon <link> not found in index.html');
if (!header.test(html)) throw new Error('<svg data-logo> not found in index.html');
html = html.replace(favicon, (_, a, b) => a + dataUrl + b);
html = html.replace(header, (_, cls) => anySvg.replace('<svg ', `<svg data-logo class="${cls}" aria-hidden="true" `).replace(' xmlns="http://www.w3.org/2000/svg"', ''));
fs.writeFileSync(indexPath, html);
console.log('updated favicon and header logo in index.html');
