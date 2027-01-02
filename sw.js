/*
 * Studio0808 QR Code – service worker
 *
 * - App shell, libraries and the WASM decoder are precached, so the scanner
 *   opens with no signal once the site has been visited.
 * - Pages: network first (with a short timeout for weak restaurant signal),
 *   falling back to the cached copy.
 * - Same-origin assets: cache first. Their URLs carry ?v=<hash>, so a new
 *   build always fetches fresh copies.
 * - Google Fonts: stale-while-revalidate. Everything else (short-URL APIs,
 *   image upload…) is never intercepted.
 *
 * CACHE_VERSION and PRECACHE_URLS are rewritten by `npm run build`.
 */
const CACHE_VERSION = '5c9a398ddbbb';
// @precache-start
const PRECACHE_URLS = [
    './',
    './index.html',
    './qr_code.html',
    './manifest.json',
    './icon-192.png',
    './icon-512.png',
    './icon-maskable-192.png',
    './icon-maskable-512.png',
    './assets/tailwind.css?v=85fec32259',
    './vendor/qr-code-styling.js?v=429de523c7',
    './vendor/zxing-library.min.js?v=3ede94153f',
    './vendor/barcode-detector-ponyfill.js?v=0df035ef68',
    './vendor/zxing_reader.wasm?v=8451d7fe72',
    './vendor/jszip.min.js?v=acc7e41455',
    './vendor/doodle-qr.js?v=b321bce54e',
    './css/app.css?v=16a77b3acd',
    './js/app.js?v=88924e720c'
];
// @precache-end

const PRECACHE = `qr-precache-${CACHE_VERSION}`;
const FONT_CACHE = 'qr-fonts';
const FONT_CACHE_MAX_ENTRIES = 150;
const NAV_TIMEOUT_MS = 3500;

self.addEventListener('install', (event) => {
    event.waitUntil((async () => {
        const cache = await caches.open(PRECACHE);
        // cache: 'reload' bypasses the HTTP cache so a new version never stores stale files
        await cache.addAll(PRECACHE_URLS.map((url) => new Request(url, { cache: 'reload' })));
        await self.skipWaiting();
    })());
});

self.addEventListener('activate', (event) => {
    event.waitUntil((async () => {
        const keys = await caches.keys();
        await Promise.all(keys
            .filter((key) => key.startsWith('qr-precache-') && key !== PRECACHE)
            .map((key) => caches.delete(key)));
        await self.clients.claim();
    })());
});

self.addEventListener('fetch', (event) => {
    const request = event.request;
    if (request.method !== 'GET') return;
    const url = new URL(request.url);

    if (url.origin === self.location.origin) {
        if (request.mode === 'navigate') {
            event.respondWith(networkFirstPage(event, url));
        } else {
            event.respondWith(cacheFirst(request));
        }
        return;
    }

    if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
        event.respondWith(staleWhileRevalidate(event, request));
    }
    // Any other cross-origin request goes straight to the network.
});

async function networkFirstPage(event, url) {
    const cache = await caches.open(PRECACHE);
    // One cache entry per page, whatever the query string (?utm=… etc.)
    const key = new Request(url.origin + url.pathname);

    const network = fetch(event.request).then(async (response) => {
        if (response.ok) {
            await cache.put(key, response.clone());
        }
        return response;
    });
    // Keep the worker alive until the cache refresh finishes, even if we answer from cache first
    event.waitUntil(network.catch(() => {}));

    const cached = await cache.match(key) || await cache.match('./index.html');
    if (!cached) {
        return network;
    }

    const timeout = new Promise((resolve) => setTimeout(() => resolve(cached), NAV_TIMEOUT_MS));
    try {
        return await Promise.race([network, timeout]);
    } catch (err) {
        return cached; // offline
    }
}

async function cacheFirst(request) {
    const cached = await caches.match(request);
    if (cached) return cached;
    const response = await fetch(request);
    if (response.ok) {
        const cache = await caches.open(PRECACHE);
        await cache.put(request, response.clone());
    }
    return response;
}

async function staleWhileRevalidate(event, request) {
    const cache = await caches.open(FONT_CACHE);
    const cached = await cache.match(request);
    const network = fetch(request).then(async (response) => {
        if (response.ok || response.type === 'opaque') {
            await cache.put(request, response.clone());
            await trimCache(cache, FONT_CACHE_MAX_ENTRIES);
        }
        return response;
    }).catch(() => cached);

    if (cached) {
        event.waitUntil(network);
        return cached;
    }
    return network;
}

async function trimCache(cache, maxEntries) {
    const keys = await cache.keys();
    for (let i = 0; i < keys.length - maxEntries; i++) {
        await cache.delete(keys[i]);
    }
}
