const QR_PREVIEW_SIZE = 300;

// Global Application State
const AppState = {
    currentTab: 'scanner', // Default to Scanner as requested by user
    qrContent: '', // content of the QR code currently shown in the generator (for the scan check)
    currentType: 'url',
    qrInstance: null,
    qrOptions: null, // full options of the QR code shown in the generator (see buildQrOptions)
    imgQRInstance: null,
    customLogoData: null,
    activeDotsType: 'square',
    colorMode: 'single',
    cameraStream: null,
    codeReader: null,
    isCameraRunning: false,
    batchItems: [],
    uploadedImageUrl: null,
    // Scanner & Mobile enhancements
    soundEnabled: localStorage.getItem('qr_sound_enabled') !== 'false',
    autoOpenUrl: localStorage.getItem('qr_auto_open') === 'true',
    currentFacingMode: 'environment',
    selectedDeviceId: null,
    isTorchOn: false,
    zoomLevel: 1,
    barcodeDetector: null,
    detectorKind: null, // 'native' | 'wasm' | null (fallback to ZXing JS)
    scanLoopToken: 0,
    lastScannedText: '',
    lastScannedTime: 0,
    parsedWifiPass: '',
    decodedBlobUrl: null,
    wasCameraRunningBeforeHide: false,
    styleMode: 'standard', // 'standard' (qr-code-styling) | 'doodle' (third_party/doodle-qr)
    doodle: null // { look, ink, art, text, svg } of the doodle shown, see renderDoodle()
};

// Built-in SVG Logos for Social / Brands
const BuiltinLogos = {
    line: "data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 512 512'%3E%3Cpath fill='%2306C755' d='M256 0C114.6 0 0 93.4 0 208.6c0 103.2 91.8 189.6 215.8 205.1 8.4 1.8 19.8 5.5 22.7 12.7 2.6 6.4 1.7 16.4.8 22.9 0 0-3.1 18.7-3.8 22.7-1.2 6.9-4.8 26.9 23.5 14.7 28.3-12.2 152.7-89.9 208.5-154C506.6 287.4 512 249 512 208.6 512 93.4 397.4 0 256 0z'/%3E%3Cg fill='%23ffffff'%3E%3Cpath d='M79 150h28v120h52v24H79z'/%3E%3Cpath d='M179 150h28v144h-28z'/%3E%3Cpath d='M229 150h28l48 88v-88h28v144h-28l-48-88v88h-28z'/%3E%3Cpath d='M354 150h80v24h-52v36h44v24h-44v36h52v24h-80z'/%3E%3C/g%3E%3C/svg%3E",
    facebook: "data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48'%3E%3Cpath fill='%231877F2' d='M48 24a24 24 0 10-27.75 23.7v-16.76h-6.1V24h6.1v-5.27c0-6 3.58-9.33 9.06-9.33 2.62 0 5.37.47 5.37.47v5.9h-3.03c-2.98 0-3.9 1.85-3.9 3.75V24h6.66l-1.07 6.94h-5.6v16.76A24 24 0 0048 24z'/%3E%3Cpath fill='%23fff' d='M33.34 30.94l1.07-6.94h-6.66v-4.48c0-1.9.92-3.75 3.9-3.75h3.03v-5.9s-2.75-.47-5.37-.47c-5.48 0-9.06 3.33-9.06 9.33V24h-6.1v6.94h6.1v16.76a24.36 24.36 0 007.5 0V30.94h5.6z'/%3E%3C/svg%3E",
    instagram: "data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48'%3E%3CradialGradient id='a' cx='19.38' cy='42.035' r='44.899' gradientUnits='userSpaceOnUse'%3E%3Cstop offset='0' stop-color='%23fd5'/%3E%3Cstop offset='.1' stop-color='%23fd5'/%3E%3Cstop offset='.5' stop-color='%23ff543e'/%3E%3Cstop offset='1' stop-color='%23c837ab'/%3E%3C/radialGradient%3E%3Cpath fill='url(%23a)' d='M34 6H14A8 8 0 006 14v20a8 8 0 008 8h20a8 8 0 008-8V14a8 8 0 00-8-8z'/%3E%3Cpath fill='%23fff' d='M24 14a10 10 0 1010 10 10 10 0 00-10-10zm0 16.5A6.5 6.5 0 1130.5 24 6.51 6.51 0 0124 30.5zm10.75-17.1a2.35 2.35 0 11-2.35-2.35 2.35 2.35 0 012.35 2.35z'/%3E%3C/svg%3E",
    youtube: "data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48'%3E%3Cpath fill='%23FF0000' d='M43.2 13.6a5.5 5.5 0 00-3.9-3.9C35.8 8.6 24 8.6 24 8.6s-11.8 0-15.3 1.1A5.5 5.5 0 004.8 13.6 57.6 57.6 0 003.8 24c0 3.5.3 7 1 10.4a5.5 5.5 0 003.9 3.9c3.5 1.1 15.3 1.1 15.3 1.1s11.8 0 15.3-1.1a5.5 5.5 0 003.9-3.9c.7-3.4 1-6.9 1-10.4 0-3.5-.3-7-1-10.4z'/%3E%3Cpath fill='%23fff' d='M19.5 30.5l11-6.5-11-6.5v13z'/%3E%3C/svg%3E",
    github: "data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48'%3E%3Cpath fill='%2324292e' d='M24 4C12.95 4 4 12.95 4 24c0 8.84 5.73 16.34 13.68 18.99 1 .18 1.36-.43 1.36-.96 0-.47-.02-1.73-.03-3.39-5.56 1.21-6.74-2.68-6.74-2.68-.91-2.31-2.22-2.93-2.22-2.93-1.81-1.24.14-1.22.14-1.22 2 .14 3.06 2.06 3.06 2.06 1.78 3.05 4.67 2.17 5.81 1.66.18-1.29.7-2.17 1.27-2.67-4.44-.5-9.11-2.22-9.11-9.88 0-2.18.78-3.97 2.06-5.37-.21-.51-.89-2.54.2-5.3 0 0 1.68-.54 5.5 2.05A19.14 19.14 0 0124 16.3c1.7.01 3.42.23 5.02.68 3.82-2.59 5.49-2.05 5.49-2.05 1.1 2.76.42 4.79.21 5.3 1.29 1.4 2.05 3.19 2.05 5.37 0 7.68-4.68 9.37-9.14 9.86.72.62 1.37 1.84 1.37 3.71 0 2.68-.02 4.84-.02 5.5 0 .54.36 1.16 1.37.96C38.28 40.33 44 32.83 44 24c0-11.05-8.95-20-20-20z'/%3E%3C/svg%3E"
};

// Pictures for the middle of a standard QR code ("中間圖案"), all drawn for this site.
// draw(colour) returns the body of a 100 x 100 SVG; the ones with a `colour` can be recoloured.
const INK = '#2a1f17';
const OUTLINE = `stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;
const CENTER_ART = {
    heart: { name: '愛心', colour: '#e5322d', draw: (c) => `<path d="M50 90C18 64 6 48 6 31 6 17 17 8 29 8c9 0 17 5 21 13C54 13 62 8 71 8c12 0 23 9 23 23 0 17-12 33-44 59z" fill="${c}"/>` },
    dino: { name: '小恐龍', draw: () => `<path d="M44 12h34c8 0 12 5 12 12v10c0 6-4 9-10 9H66v8h10v8H66v14c0 7-4 11-9 12v9H46v-8H36v8H25V79C14 74 8 62 8 44c7 9 15 12 22 10 6-2 8-7 8-14V20c0-5 2-8 6-8z" fill="#6cc27a" ${OUTLINE}/><circle cx="58" cy="25" r="4.5" fill="${INK}"/><path d="M74 34h12" ${OUTLINE}/>` },
    star: { name: '星星', colour: '#ffc24d', draw: (c) => `<path d="M50 6l13 29 31 3-23 21 7 31-28-16-28 16 7-31L6 38l31-3z" fill="${c}" ${OUTLINE}/>` },
    smile: { name: '笑臉', draw: () => `<circle cx="50" cy="50" r="43" fill="#ffd45e" ${OUTLINE}/><ellipse cx="35" cy="42" rx="5" ry="7" fill="${INK}"/><ellipse cx="65" cy="42" rx="5" ry="7" fill="${INK}"/><path d="M29 60c7 17 35 17 42 0" fill="none" ${OUTLINE}/><circle cx="22" cy="57" r="5" fill="#ff9d8a"/><circle cx="78" cy="57" r="5" fill="#ff9d8a"/>` },
    paw: { name: '貓掌', colour: '#8a5a3c', draw: (c) => `<g fill="${c}"><ellipse cx="17" cy="46" rx="10" ry="13" transform="rotate(-22 17 46)"/><ellipse cx="38" cy="24" rx="10.5" ry="14.5" transform="rotate(-7 38 24)"/><ellipse cx="62" cy="24" rx="10.5" ry="14.5" transform="rotate(7 62 24)"/><ellipse cx="83" cy="46" rx="10" ry="13" transform="rotate(22 83 46)"/><path d="M50 47c16 0 29 18 29 31 0 10-8 13-15 12-5-1-9-2-14-2s-9 1-14 2c-7 1-15-2-15-12 0-13 13-31 29-31z"/></g>` },
    sakura: { name: '櫻花', colour: '#ffb7cc', draw: (c) => `${[0, 72, 144, 216, 288].map((a) => `<path d="M50 52C33 42 31 20 42 7l8 7 8-7c11 13 9 35-8 45z" fill="${c}" ${OUTLINE} transform="rotate(${a} 50 52)"/>`).join('')}<circle cx="50" cy="52" r="8" fill="#ffd45e" ${OUTLINE}/>` },
    boba: { name: '珍珠奶茶', draw: () => `<path d="M57 30L67 4" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M57 30L67 4" stroke="#ff8fa8" stroke-width="6" stroke-linecap="round"/><path d="M24 36h52l-8 58H32z" fill="#dfa873" ${OUTLINE}/><path d="M19 36c3-13 15-18 31-18s28 5 31 18z" fill="#fffdf7" ${OUTLINE}/><g fill="${INK}"><circle cx="39" cy="84" r="5"/><circle cx="51" cy="85" r="5"/><circle cx="62" cy="83" r="5"/><circle cx="45" cy="73" r="5"/><circle cx="57" cy="72" r="5"/></g>` },
    bear: { name: '臺灣黑熊', draw: () => `<g fill="#3a302b"><circle cx="21" cy="19" r="13"/><circle cx="79" cy="19" r="13"/><ellipse cx="50" cy="38" rx="38" ry="32"/><path d="M14 97c0-22 12-32 36-32s36 10 36 32z"/></g><circle cx="21" cy="19" r="6" fill="#a98467"/><circle cx="79" cy="19" r="6" fill="#a98467"/><path d="M27 74l23 15 23-15" fill="none" stroke="#fff3d6" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="50" cy="48" rx="16" ry="12" fill="#ecd3ae"/><ellipse cx="50" cy="43" rx="6" ry="4.5" fill="${INK}"/><path d="M43 52c3 4 11 4 14 0" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><circle cx="33" cy="33" r="5" fill="#fff"/><circle cx="67" cy="33" r="5" fill="#fff"/><circle cx="34" cy="34" r="2.6" fill="${INK}"/><circle cx="66" cy="34" r="2.6" fill="${INK}"/>` },
    coffee: { name: '咖啡', draw: () => `<path d="M70 48h7c17 0 17 27-2 27h-7" fill="none" ${OUTLINE}/><path d="M14 40h58v32c0 12-8 20-20 20H34c-12 0-20-8-20-20z" fill="#7cc4ea" ${OUTLINE}/><path d="M22 48h42" stroke="#6b4226" stroke-width="7" stroke-linecap="round"/><path d="M31 29c-6-7 6-11 0-20M50 29c-6-7 6-11 0-20" fill="none" ${OUTLINE}/>` },
    gift: { name: '禮物', draw: () => `<path d="M50 30C34 31 22 22 29 12s21 2 21 18c0-16 14-28 21-18s-5 19-21 18z" fill="#ffc24d" ${OUTLINE}/><path d="M15 48h70v44H15z" fill="#e5483f" ${OUTLINE}/><path d="M8 30h84v18H8z" fill="#f2665c" ${OUTLINE}/><path d="M42 30h16v62H42z" fill="#ffc24d" ${OUTLINE}/>` },
    note: { name: '音符', colour: '#2f6fd0', draw: (c) => `<g fill="${c}"><path d="M33 20L87 8v17L33 37z"/><path d="M33 22h8v56h-8zM79 12h8v56h-8z"/><ellipse cx="27" cy="79" rx="15" ry="11.5" transform="rotate(-15 27 79)"/><ellipse cx="73" cy="69" rx="15" ry="11.5" transform="rotate(-15 73 69)"/></g>` },
    house: { name: '房子', draw: () => `<path d="M68 14h11v22H68z" fill="#c98f5a" ${OUTLINE}/><path d="M18 46h64v46H18z" fill="#fff3d6" ${OUTLINE}/><path d="M6 50L50 10l44 40z" fill="#f2665c" ${OUTLINE}/><path d="M42 92V68h17v24z" fill="#c98f5a" ${OUTLINE}/><path d="M26 60h10v10H26zM66 60h10v10H66z" fill="#7cc4ea" ${OUTLINE}/>` }
};

// What is in the middle: { kind: 'art' | 'logo' | 'char' | 'upload' | null, name }, and the colours chosen so far
const centerState = { kind: null, name: null, colours: {} };
const CENTER_CHAR_COLOUR = '#e5322d';

function centerArtImage(name) {
    const { draw, colour } = CENTER_ART[name];
    const body = draw(centerState.colours[name] || colour);
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="400" height="400">${body}</svg>`)}`;
}

// ===== UI actions =====
// Elements declare what they do with data-click / data-change / data-input="<action>"
// (plus an optional data-arg). One delegated listener per event type replaces the old
// inline onclick="" attributes, so the page can run under a Content-Security-Policy
// that forbids inline script. Only the innermost element with the attribute runs.
const UI_ACTIONS = {
    // navigation & theme
    switchTab: (tab) => switchTab(tab),
    toggleTheme: () => toggleTheme(),
    // generator
    setQRType: (type) => setQRType(type),
    updateQR: () => updateQR(),
    clearUrlField: () => {
        document.getElementById('field-url').value = '';
        updateQR();
    },
    updateSocialHelper: () => updateSocialHelper(),
    handleShortenUrl: () => handleShortenUrl(),
    copyShortUrl: () => copyShortUrl(),
    applyPreset: (preset) => applyPreset(preset),
    setDotsType: (type) => setStyleOption('dotsType', type),
    toggleColorMode: () => toggleColorMode(),
    toggleCustomCorners: () => toggleCustomCorners(),
    setPresetLogo: (name) => setPresetLogo(name),
    setCenterArt: (name) => setCenterArt(name),
    setCenterChar: (arg, event) => setCenterChar(event),
    setCenterColour: (arg, event) => setCenterColour(event.target.value),
    openCenterArt: () => openCenterArt(),
    handleLogoUpload: (arg, event) => handleLogoUpload(event),
    removeLogo: () => removeLogo(),
    setStyleMode: (mode) => { styleSource = 'user'; setStyleMode(mode); },
    setDoodleLook: (look) => setDoodleLook(look),
    setDoodleInk: (ink) => setDoodleInk(ink),
    shuffleDoodle: () => renderDoodle(),
    openIconLegend: () => openIconLegend(),
    setIconLegendTheme: (theme) => setIconLegendTheme(theme),
    closeIconLegend: () => closeIconLegend(),
    scheduleDoodle: () => scheduleDoodle(),
    openPrintCards: () => openPrintCards(),
    closePrintCards: () => closePrintCards(),
    setCardTemplate: (template) => setCardTemplate(template),
    updateCard: () => updateCard(),
    printCards: () => printCards(),
    downloadCard: () => downloadCard(),
    downloadCurrentQR: () => downloadCurrentQR(),
    copyQRImageToClipboard: () => copyQRImageToClipboard(),
    // image → QR
    handleImageToQRFile: (arg, event) => handleImageToQRFile(event),
    uploadImageToCloudAndGenerateQR: () => uploadImageToCloudAndGenerateQR(),
    copyImgUrl: () => copyImgUrl(),
    downloadImgQR: () => downloadImgQR(),
    sendImageUrlToGenerator: () => sendToGenerator(document.getElementById('img-direct-url').value),
    // scanner
    setScannerMode: (mode) => setScannerMode(mode),
    handleViewportClick: (arg, event) => handleViewportClick(event),
    startCameraScanning: () => startCameraScanning(),
    toggleCameraScanning: () => toggleCameraScanning(),
    flipCamera: () => flipCamera(),
    toggleTorch: () => toggleTorch(),
    toggleZoom: () => toggleZoom(),
    toggleSound: () => toggleSound(),
    switchCameraDevice: () => switchCameraDevice(),
    toggleAutoOpenPref: (arg, event) => toggleAutoOpenPref(event),
    handleDecodeFile: (arg, event) => handleDecodeFile(event),
    copyWifiPassword: () => copyWifiPassword(),
    copyDecodedText: () => copyDecodedText(),
    sendDecodedToGenerator: () => sendToGenerator(document.getElementById('decoded-content-text').textContent),
    resumeScanningAfterResult: () => resumeScanningAfterResult(),
    // batch & history
    loadBatchSample: () => loadBatchSample(),
    generateBatchQRCodes: () => generateBatchQRCodes(),
    downloadBatchZip: () => downloadBatchZip(),
    clearHistory: () => clearHistory()
};

['click', 'change', 'input'].forEach((type) => {
    document.addEventListener(type, (event) => {
        const el = event.target instanceof Element ? event.target.closest(`[data-${type}]`) : null;
        if (!el) return;
        const name = el.getAttribute(`data-${type}`);
        const action = UI_ACTIONS[name];
        if (!action) {
            console.warn('Unknown UI action:', name);
            return;
        }
        action(el.dataset.arg, event, el);
    });
});

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
    initQRGenerator();
    initCenterArt();
    setupLiveInputListeners();
    setupClipboardPasteListener();
    renderHistoryList();
    initScannerSettings();

    // Auto-start camera since default tab is scanner!
    if (AppState.currentTab === 'scanner') {
        autoStartCamera();
    }
});

// ===== Visit counter (GoatCounter: no cookies, no personal data) =====
// Runs only on the live site. Sends what a page view needs and nothing typed or scanned here:
// the query string is left out, and of the referrer only the site it came from.
const VISIT_COUNTER = 'https://studio0808-qr.goatcounter.com';
const LIVE_SITE = { host: 'begin0808.github.io', path: '/qrcode/' };

function countVisit() {
    if (navigator.webdriver || window.top !== window.self) return; // automated checks, embedded copies
    let referrer = '';
    try { referrer = new URL(document.referrer).origin; } catch (e) { /* opened directly */ }
    const query = new URLSearchParams({ p: LIVE_SITE.path, t: 'Studio0808 QR Code', r: referrer, s: String(screen.width), rnd: Math.random().toString(36).slice(2, 7) });
    if (navigator.sendBeacon) navigator.sendBeacon(`${VISIT_COUNTER}/count?${query}`);
}

/** Shows the total in the footer; it stays hidden when offline, blocked or still zero. */
async function showVisitCount() {
    try {
        // GoatCounter keeps an answer for hours (a 0 from launch was still served 6 hours later), one per
        // date range. An end date that moves every day gets a new total at least daily. The end day itself
        // is not counted, so it lies two days ahead, which covers today in every time zone.
        const end = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
        const response = await fetch(`${VISIT_COUNTER}/counter/TOTAL.json?start=2027-01-01&end=${end}`, { cache: 'no-store' });
        if (!response.ok) return;
        const total = Number(String((await response.json()).count).replace(/\D/g, '')); // "1 884"
        if (!total) return;
        document.getElementById('visit-count-number').textContent = total.toLocaleString('en-US');
        document.getElementById('visit-count').classList.remove('hidden');
    } catch (e) { /* offline or blocked by an ad blocker */ }
}

if (location.hostname === LIVE_SITE.host) {
    window.addEventListener('load', () => {
        countVisit();
        showVisitCount();
    });
}

// Offline support: cache the app shell, libraries and the WASM decoder (see sw.js)
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').then((registration) => {
            // Browsers may postpone their own update check; ask explicitly so a new
            // deploy is picked up (and old caches cleared) on this visit, and again
            // whenever an installed PWA comes back to the foreground. Skipped while a
            // worker is still installing (first visit): it is already the newest one.
            const checkForUpdate = () => {
                if (registration.installing || registration.waiting) return;
                registration.update().catch(() => {});
            };
            checkForUpdate();
            document.addEventListener('visibilitychange', () => {
                if (!document.hidden) checkForUpdate();
            });
        }).catch(err => console.warn('Service worker registration failed:', err));
    });
}

// Handle page visibility change (pause camera when tab is hidden to save power/privacy)
document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
        if (AppState.isCameraRunning) {
            stopCameraScanning();
            AppState.wasCameraRunningBeforeHide = true;
        }
    } else {
        if (AppState.currentTab === 'scanner' && AppState.wasCameraRunningBeforeHide) {
            AppState.wasCameraRunningBeforeHide = false;
            startCameraScanning();
        }
    }
});

// Tab Switching
function switchTab(tabId) {
    AppState.currentTab = tabId;
    document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.nav-tab').forEach(el => {
        el.classList.remove('nav-tab-active', 'dark:bg-stone-800', 'bg-white', 'text-stone-900', 'dark:text-white');
        el.classList.add('nav-tab-inactive', 'dark:text-stone-400', 'text-stone-600');
    });

    const activeContent = document.getElementById(`tab-${tabId}`);
    const activeBtn = document.getElementById(`nav-btn-${tabId}`);

    if (activeContent) activeContent.classList.add('active');
    if (activeBtn) {
        activeBtn.classList.remove('nav-tab-inactive', 'dark:text-stone-400', 'text-stone-600');
        activeBtn.classList.add('nav-tab-active', 'dark:bg-stone-800', 'bg-white', 'text-stone-900', 'dark:text-white');
        // Scroll into view on mobile so the selected tab is always visible
        activeBtn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }

    if (tabId === 'generator') applyDefaultStyle();

    // Camera control on tab switch: automatically turn camera on when entering scanner!
    if (tabId === 'scanner') {
        if (!AppState.isCameraRunning) {
            startCameraScanning();
        }
    } else if (AppState.isCameraRunning) {
        stopCameraScanning();
    }
}

// Theme Toggle (Dark / Light)
function toggleTheme() {
    const html = document.documentElement;
    const moonIcons = document.querySelectorAll('.theme-icon-moon');
    const sunIcons = document.querySelectorAll('.theme-icon-sun');

    if (html.classList.contains('light')) {
        html.classList.remove('light');
        html.classList.add('dark');
        moonIcons.forEach(i => i.classList.add('hidden'));
        sunIcons.forEach(i => i.classList.remove('hidden'));
        showToast('已切換為深色模式');
    } else {
        html.classList.remove('dark');
        html.classList.add('light');
        sunIcons.forEach(i => i.classList.add('hidden'));
        moonIcons.forEach(i => i.classList.remove('hidden'));
        showToast('已切換為淺色模式');
    }
}

// =========================================================================
// QR GENERATOR LOGIC
// =========================================================================
function initQRGenerator() {
    const container = document.getElementById('qr-code-canvas');
    container.innerHTML = '';

    AppState.qrInstance = new QRCodeStyling({
        width: 300,
        height: 300,
        type: "svg",
        data: "https://example.com",
        image: "",
        dotsOptions: {
            color: "#000000",
            type: "square"
        },
        backgroundOptions: {
            color: "#ffffff"
        },
        imageOptions: {
            crossOrigin: "anonymous",
            margin: 6,
            imageSize: 0.35,
            hideBackgroundDots: true
        },
        cornersSquareOptions: {
            color: "#000000",
            type: "square"
        },
        cornersDotOptions: {
            color: "#000000",
            type: "square"
        },
        qrOptions: {
            errorCorrectionLevel: "H"
        }
    });

    AppState.qrInstance.append(container);
    updateQR();
}

function setQRType(type) {
    AppState.currentType = type;
    document.querySelectorAll('.qr-type-btn').forEach(btn => {
        btn.classList.remove('active', 'border-brand-500', 'text-brand-700', 'dark:text-brand-400', 'shadow-sm');
        btn.classList.add('type-btn-inactive', 'dark:border-stone-800', 'border-stone-200');
    });

    const activeBtn = document.querySelector(`.qr-type-btn[data-type="${type}"]`);
    if (activeBtn) {
        activeBtn.classList.remove('type-btn-inactive', 'dark:border-stone-800', 'border-stone-200');
        activeBtn.classList.add('active', 'border-brand-500', 'text-brand-700', 'dark:text-brand-400', 'shadow-sm');
    }

    document.querySelectorAll('.type-input-form').forEach(f => f.classList.add('hidden'));
    const activeForm = document.getElementById(`input-form-${type}`);
    if (activeForm) activeForm.classList.remove('hidden');

    updateQR();
}

function getQRContentString() {
    switch (AppState.currentType) {
        case 'url':
            const url = document.getElementById('field-url').value.trim();
            return url || 'https://example.com';
        case 'text':
            const txt = document.getElementById('field-text').value.trim();
            return txt || 'QR Code Text';
        case 'wifi':
            const ssid = document.getElementById('wifi-ssid').value.trim() || 'My_WiFi';
            const pass = document.getElementById('wifi-password').value;
            const enc = document.getElementById('wifi-encryption').value;
            const hidden = document.getElementById('wifi-hidden').checked;
            return buildWifiPayload({ ssid, password: pass, encryption: enc, hidden });
        case 'vcard':
            const name = document.getElementById('vcard-name').value.trim() || '王小明';
            const title = document.getElementById('vcard-title').value.trim();
            const org = document.getElementById('vcard-org').value.trim();
            const phone = document.getElementById('vcard-phone').value.trim();
            const email = document.getElementById('vcard-email').value.trim();
            const web = document.getElementById('vcard-url').value.trim();
            return buildVCard({ name, title, org, phone, email, url: web });
        case 'email':
            const to = document.getElementById('email-to').value.trim();
            const subject = encodeURIComponent(document.getElementById('email-subject').value.trim());
            const body = encodeURIComponent(document.getElementById('email-body').value.trim());
            return `mailto:${to}?subject=${subject}&body=${body}`;
        case 'phone':
            const tel = document.getElementById('phone-number').value.trim();
            const sms = document.getElementById('sms-body').value.trim();
            if (sms) {
                return `smsto:${tel}:${sms}`;
            }
            return `tel:${tel}`;
        case 'social':
            const platform = document.getElementById('social-platform').value;
            const id = document.getElementById('social-id').value.trim();
            if (!id) return 'https://line.me';
            if (id.startsWith('http')) return id;
            if (platform === 'line') return `https://line.me/ti/p/~${id.replace('@','')}`;
            if (platform === 'instagram') return `https://instagram.com/${id.replace('@','')}`;
            if (platform === 'facebook') return `https://facebook.com/${id}`;
            if (platform === 'youtube') return `https://youtube.com/@${id.replace('@','')}`;
            if (platform === 'github') return `https://github.com/${id}`;
            return `https://${id}`;
        case 'maps':
            const query = encodeURIComponent(document.getElementById('maps-query').value.trim() || '台北101');
            return `https://www.google.com/maps/search/?api=1&query=${query}`;
        default:
            return 'https://example.com';
    }
}

// Complete qr-code-styling options for the current form. Exports, clipboard copies,
// batch items and the scan check all start from these (AppState.qrOptions), so the
// app never reads the library's private _options.
function buildQrOptions(content) {
    const fgColor = document.getElementById('fg-color').value;
    const bgColor = document.getElementById('bg-color').value;
    const margin = parseInt(document.getElementById('qr-margin').value, 10);
    const errorLevel = document.getElementById('qr-error-level').value;
    const cornerSquareType = document.getElementById('style-corner-square').value;
    const cornerDotType = document.getElementById('style-corner-dot').value;

    // Dots: `gradient: undefined` (not just leaving it out) clears a previous
    // gradient when the options are merged into the existing preview instance.
    const dotsOptions = {
        type: AppState.activeDotsType,
        color: fgColor,
        gradient: undefined
    };

    if (AppState.colorMode !== 'single') {
        const c1 = document.getElementById('grad-color-1').value;
        const c2 = document.getElementById('grad-color-2').value;
        const rotation = (parseInt(document.getElementById('grad-rotation').value, 10) * Math.PI) / 180;
        dotsOptions.gradient = {
            type: AppState.colorMode === 'radial' ? 'radial' : 'linear',
            rotation: rotation,
            colorStops: [
                { offset: 0, color: c1 },
                { offset: 1, color: c2 }
            ]
        };
    }

    // Corners Setup
    const isCustomCorners = document.getElementById('custom-corner-colors').checked;
    const cornerSquareColor = isCustomCorners ? document.getElementById('corner-square-color').value : fgColor;
    const cornerDotColor = isCustomCorners ? document.getElementById('corner-dot-color').value : fgColor;

    // Logo Setup
    const logoSize = parseFloat(document.getElementById('logo-size').value);
    const logoMargin = parseInt(document.getElementById('logo-margin').value, 10);

    return {
        width: QR_PREVIEW_SIZE,
        height: QR_PREVIEW_SIZE,
        type: 'svg',
        data: toQrData(content),
        margin: margin,
        qrOptions: {
            errorCorrectionLevel: errorLevel
        },
        dotsOptions: dotsOptions,
        backgroundOptions: {
            color: bgColor
        },
        cornersSquareOptions: {
            type: cornerSquareType,
            color: cornerSquareColor
        },
        cornersDotOptions: {
            type: cornerDotType,
            color: cornerDotColor
        },
        image: AppState.customLogoData || '',
        imageOptions: {
            crossOrigin: 'anonymous',
            margin: logoMargin,
            imageSize: logoSize,
            hideBackgroundDots: true
        }
    };
}

function updateQR() {
    if (!AppState.qrInstance) return;
    updateLongNotice();
    if (AppState.styleMode === 'doodle') return scheduleDoodle();

    const content = getQRContentString();
    const options = buildQrOptions(content);
    try {
        AppState.qrInstance.update(options);
    } catch (e) {
        // qrcode-generator throws when the content does not fit in any QR version
        console.warn('QR update failed:', e);
        clearTimeout(scanCheck.timer);
        scanCheck.token++;
        setScanCheckStatus('fail', /overflow/i.test(String(e))
            ? '內容太長，超過 QR Code 的容量。請縮短內容、改用短網址，或把容錯等級調低。'
            : '無法產生 QR Code，請檢查輸入內容。');
        return;
    }
    AppState.qrContent = content;
    AppState.qrOptions = options;
    scheduleScanCheck();
}

// ===== Scan check: decode every generated QR code so unreadable styles are caught before printing =====
const SCAN_CHECK_DELAY_MS = 450;
const SCAN_CHECK_SIZE = 400;
// "Symbol contrast" (background minus darkest-module luminance), as in barcode print grading.
// Below ~40 % phones start to struggle in dim restaurants or on glossy print.
const SCAN_CHECK_MIN_CONTRAST = 0.4;
const scanCheck = { timer: null, token: 0, state: 'idle' };

const SCAN_CHECK_STYLES = {
    idle: { icon: '', cls: 'dark:text-stone-400 text-stone-500' },
    ok: { icon: '✓', cls: 'text-brand-700 dark:text-brand-400' },
    caution: { icon: '⚠', cls: 'text-amber-700 dark:text-amber-400' },
    fail: { icon: '✕', cls: 'text-rose-700 dark:text-rose-400 font-semibold' }
};
const SCAN_CHECK_DEFAULT_TEXT = {
    idle: '隨時使用手機相機對準此處進行即時測試',
    ok: '已通過掃描檢查，也可以用手機相機對準此處實測'
};

function setScanCheckStatus(state, message) {
    const box = document.getElementById('scan-check-status');
    if (!box) return;
    const text = document.getElementById('scan-check-text');
    const icon = document.getElementById('scan-check-icon');
    const svg = box.querySelector('svg');
    const wrapper = document.getElementById('qr-preview-wrapper');

    if (state === 'checking') {
        // Keep the previous result on screen (dimmed) so typing does not make it flicker
        box.classList.add('opacity-60');
        box.dataset.state = 'checking';
        if (scanCheck.state === 'idle') text.textContent = '掃描檢查中…';
        return;
    }
    scanCheck.state = state;
    box.classList.remove('opacity-60');
    Object.values(SCAN_CHECK_STYLES).forEach(st => box.classList.remove(...st.cls.split(' ')));
    box.classList.add(...SCAN_CHECK_STYLES[state].cls.split(' '));
    box.dataset.state = state;
    icon.textContent = SCAN_CHECK_STYLES[state].icon;
    icon.classList.toggle('hidden', !SCAN_CHECK_STYLES[state].icon);
    if (svg) svg.classList.toggle('hidden', !!SCAN_CHECK_STYLES[state].icon);
    text.textContent = message || SCAN_CHECK_DEFAULT_TEXT[state] || '';
    if (wrapper) {
        wrapper.classList.toggle('ring-4', state === 'fail');
        wrapper.classList.toggle('ring-rose-500', state === 'fail');
    }
}

function scheduleScanCheck() {
    clearTimeout(scanCheck.timer);
    const token = ++scanCheck.token;
    setScanCheckStatus('checking');
    scanCheck.timer = setTimeout(() => runScanCheck(token), SCAN_CHECK_DELAY_MS);
}

async function runScanCheck(token) {
    const options = AppState.qrOptions;
    const expected = AppState.qrContent;
    if (!options || !expected) return setScanCheckStatus('idle');

    let detector = null;
    try {
        detector = await getBarcodeDetector();
    } catch (e) {
        console.warn('Scan check: no detector', e);
    }
    if (token !== scanCheck.token) return;
    if (!detector) return setScanCheckStatus('idle'); // cannot check on this browser

    let decoded = null;
    try {
        const blob = await new QRCodeStyling({
            ...options,
            type: 'canvas',
            width: SCAN_CHECK_SIZE,
            height: SCAN_CHECK_SIZE
        }).getRawData('png');
        const bitmap = await createImageBitmap(blob);
        const codes = await detector.detect(bitmap);
        if (bitmap.close) bitmap.close();
        decoded = codes && codes.length ? codes[0].rawValue : null;
    } catch (e) {
        console.warn('Scan check failed to run:', e);
        if (token === scanCheck.token) setScanCheckStatus('idle');
        return;
    }
    if (token !== scanCheck.token) return;

    const colours = assessQrColours(options);
    if (decoded !== expected) {
        setScanCheckStatus('fail', '這個樣式掃不出來，印出前請調整：' + scanFixTips(options, colours) + '。');
    } else if (colours.inverted) {
        setScanCheckStatus('caution', '可以掃描，但淺色點陣配深色背景時，部分手機相機與掃描 App 讀不到，建議改成深色點陣、淺色背景。');
    } else if (colours.contrast !== null && colours.contrast < SCAN_CHECK_MIN_CONTRAST) {
        setScanCheckStatus('caution', '可以掃描，但點陣顏色偏淡，光線不足或印在亮面紙上時可能不好掃，建議改用較深的顏色。');
    } else {
        setScanCheckStatus('ok');
    }
}

// Relative luminance (0–1) of a #rgb / #rrggbb colour, or null if it is not one
function colourLuminance(colour) {
    const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(colour || '').trim());
    if (!m) return null;
    let hex = m[1];
    if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
    const [r, g, b] = [0, 2, 4].map(i => {
        const c = parseInt(hex.slice(i, i + 2), 16) / 255;
        return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// Worst-case contrast between the background and every colour used for modules
function assessQrColours(options) {
    const bg = colourLuminance(options.backgroundOptions && options.backgroundOptions.color);
    const dots = options.dotsOptions || {};
    const fgColours = dots.gradient && dots.gradient.colorStops
        ? dots.gradient.colorStops.map(s => s.color)
        : [dots.color];
    if (options.cornersSquareOptions) fgColours.push(options.cornersSquareOptions.color);
    if (options.cornersDotOptions) fgColours.push(options.cornersDotOptions.color);
    const fg = fgColours.map(colourLuminance).filter(l => l !== null);
    if (bg === null || !fg.length) return { contrast: null, inverted: false };
    const inverted = fg.some(l => l > bg);
    const contrast = inverted
        ? Math.min(...fg.map(l => l - bg))
        : Math.min(...fg.map(l => bg - l));
    return { contrast, inverted };
}

function scanFixTips(options, colours) {
    const tips = [];
    const lowContrast = colours.contrast !== null && colours.contrast < SCAN_CHECK_MIN_CONTRAST;
    if (colours.inverted) tips.push('改成深色點陣、淺色背景');
    else if (lowContrast) tips.push('改用較深的點陣顏色');
    if (options.dotsOptions && options.dotsOptions.gradient && !lowContrast) tips.push('漸層改用兩個都夠深的顏色');
    if (options.image) {
        const level = options.qrOptions && options.qrOptions.errorCorrectionLevel;
        if (level !== 'H') tips.push('容錯等級調高到 H');
        tips.push('縮小 Logo 或中間圖案');
    }
    if (!tips.length) tips.push('換一種點樣式或調高容錯等級');
    return tips.join('、');
}

function confirmScanCheckBeforeExport() {
    if (scanCheck.state !== 'fail') return true;
    return confirm('目前的樣式沒有通過掃描檢查，印出後很可能掃不出來。仍要繼續嗎？');
}

// =========================================================================
// Doodle style ("塗鴉風"): hand-drawn QR codes by the doodle-qr engine
// (third_party/doodle-qr, MIT, by Arman Khan). The engine hides the drawing in the
// code's padding and error correction (the QArt idea); vendor/doodle-qr.js is loaded
// only when this style is chosen and also runs as the workers that search for drawings.
// Every drawing is decoded here (sharp, small and blurred) before it is shown.
// =========================================================================
// The flat colour that goes with each ink, in place of the engine's own yellows (icon-svg.js FILLS).
// All are light enough to count as paper when scanned.
const DOODLE_FILLS = { '#000000': '#ffd3df', '#1c3aa9': '#bfe0ff', '#a81c14': '#ffd3c9', '#0d5a36': '#c6efcf', '#5a2391': '#e0d0ff' };
const DOODLE_INKS = ['#000000', '#1c3aa9', '#a81c14', '#0d5a36', '#5a2391'];
// Looks offered on the page: the engine's two styles, and its Icons style with our Taiwan icon set.
const DOODLE_LOOKS = { doodle: { style: 'doodle', theme: 'classic' }, icons: { style: 'icons', theme: 'classic' }, taiwan: { style: 'icons', theme: 'taiwan' } };
const DOODLE_SEARCH_MS = { doodle: 4500, icons: 2200 }; // as in the original page
const DOODLE_RUSH_MS = { doodle: 4000, icons: 1500 };
const DOODLE_ROUNDS = 3; // searches before giving up on a drawing that scans
const DOODLE_TYPING_DELAY_MS = 600;
const doodleState = {
    look: 'taiwan',
    ink: DOODLE_INKS[0],
    job: 0,
    timer: null,
    shown: null, // { art, text, look }
    workers: null,
    errand: 0
};

async function getDoodleEngine() {
    if (!window.DoodleQR) await loadScriptOnce(LAZY_SCRIPTS.doodle);
    const { require } = window.DoodleQR;
    Object.assign(require('icon-svg.js').FILLS, DOODLE_FILLS);
    return require;
}

// Who chose the style: 'default' (nobody yet), 'auto' (the doodle default was applied),
// 'fallback' (the content did not fit a doodle, so the page went back to the standard style)
// or 'user'. The default never overrides a choice.
let styleSource = 'default';

/** The generator opens on the doodle style with Taiwan icons; called when its tab is shown. */
function applyDefaultStyle() {
    if (styleSource !== 'default') return;
    styleSource = 'auto';
    setStyleMode('doodle');
}

/** Leaves the doodle style when it was only the default and cannot draw this content. */
function leaveDefaultDoodle(reason) {
    if (styleSource !== 'auto') return false;
    styleSource = 'fallback';
    setStyleMode('standard');
    showToast(`${reason}，已改用標準樣式`);
    return true;
}

// About the longest content each doodle style can draw: [letters and digits, Chinese characters]
const DOODLE_LIMITS = { icons: [260, 85], doodle: [110, 35] };

/** Says, for as long as it is true, that the content is too long for a doodle, and what to do about it. */
function updateLongNotice() {
    const box = document.getElementById('doodle-long-notice');
    const require = window.DoodleQR && window.DoodleQR.require;
    const doodle = AppState.styleMode === 'doodle';
    const text = getQRContentString();
    const { style } = DOODLE_LOOKS[doodleState.look];
    const iconsFit = !!require && require('icon-page.js').versionFor(text) !== null;
    const fitting = style === 'icons' ? iconsFit : !!require && require('qr.js').fits(text, 5);
    const show = !!require && (doodle || styleSource === 'fallback') && !fitting;
    box.classList.toggle('hidden', !show);
    if (!show) return;
    const [letters, chinese] = DOODLE_LIMITS[style];
    const link = AppState.currentType === 'url' && /^https?:\/\//i.test(text);
    document.getElementById('doodle-long-text').textContent = `目前 ${[...text].length} 個字，這個塗鴉樣式最多約 ${letters} 個英數字或 ${chinese} 個中文字。`
        + (doodle ? '' : '已先改用標準樣式。')
        + (link ? '縮短網址後就能畫成塗鴉。' : '刪減一些文字後就能畫成塗鴉。');
    document.getElementById('doodle-long-shorten').classList.toggle('hidden', !link);
    document.getElementById('doodle-long-icons').classList.toggle('hidden', !(doodle && style === 'doodle' && iconsFit));
    document.getElementById('doodle-long-standard').classList.toggle('hidden', !doodle);
}

function setStyleMode(mode) {
    if (mode !== 'doodle') mode = 'standard';
    AppState.styleMode = mode;
    const doodle = mode === 'doodle';
    document.querySelectorAll('.style-mode-btn').forEach((btn) => {
        const on = btn.dataset.arg === mode;
        btn.setAttribute('aria-pressed', String(on));
        btn.classList.toggle('bg-white', on);
        btn.classList.toggle('dark:bg-stone-800', on);
        btn.classList.toggle('shadow-sm', on);
        btn.classList.toggle('text-stone-900', on);
        btn.classList.toggle('dark:text-white', on);
        btn.classList.toggle('text-stone-600', !on);
        btn.classList.toggle('dark:text-stone-400', !on);
    });
    document.getElementById('doodle-style-options').classList.toggle('hidden', !doodle);
    document.getElementById('standard-style-options').classList.toggle('hidden', doodle);
    document.getElementById('style-presets-card').classList.toggle('hidden', doodle);
    document.getElementById('qr-code-canvas').classList.toggle('hidden', doodle);
    document.getElementById('doodle-canvas').classList.toggle('hidden', !doodle);
    document.getElementById('qr-preview-wrapper').classList.toggle('p-4', !doodle);
    if (doodle) {
        clearTimeout(scanCheck.timer); // a check of the standard code must not report on the doodle
        scanCheck.token++;
        renderDoodle();
    } else {
        doodleState.job++; // drop a drawing still being searched for
        clearTimeout(doodleState.timer);
        updateQR();
    }
}

function setDoodleLook(look) {
    doodleState.look = DOODLE_LOOKS[look] ? look : 'doodle';
    document.querySelectorAll('.doodle-look-btn').forEach((btn) => {
        const on = btn.dataset.arg === doodleState.look;
        btn.setAttribute('aria-pressed', String(on));
        btn.classList.toggle('border-brand-500', on);
        btn.classList.toggle('text-brand-700', on);
        btn.classList.toggle('dark:text-brand-400', on);
        btn.classList.toggle('bg-white', on);
        btn.classList.toggle('dark:border-stone-800', !on);
        btn.classList.toggle('border-stone-200', !on);
        btn.classList.toggle('text-stone-600', !on);
        btn.classList.toggle('dark:text-stone-400', !on);
        btn.classList.toggle('bg-stone-50', !on);
    });
    document.getElementById('doodle-message').placeholder = DOODLE_LOOKS[doodleState.look].style === 'icons' ? 'Hi!' : 'hi! scan me';
    renderDoodle();
}

function setDoodleInk(ink) {
    if (!DOODLE_INKS.includes(ink)) return;
    doodleState.ink = ink;
    document.querySelectorAll('.doodle-ink').forEach((btn) => {
        const on = btn.dataset.arg === ink;
        btn.setAttribute('aria-pressed', String(on));
        btn.classList.toggle('border-stone-900', on);
        btn.classList.toggle('dark:border-white', on);
        btn.classList.toggle('border-transparent', !on);
    });
    recolourDoodle();
}

// ----- Icon legend ("圖示說明") -----
// Shows every icon the 可愛圖示 / 臺灣圖示 looks can draw, with its Chinese name. The icons
// come from the engine's own set (icon-art.js THEMES), so the legend follows any change to it.
const DOODLE_ICON_NAMES = {
    // classic (doodle-qr)
    mug: '馬克杯', envelope: '信封', bulb: '燈泡', key: '鑰匙', heart: '愛心', star: '星星', moon: '月亮',
    umbrella: '雨傘', house: '房子', cactus: '仙人掌', mushroom: '蘑菇', flag: '旗子', bolt: '閃電',
    clock: '時鐘', fish: '魚', anchor: '船錨', icecream: '甜筒', cherry: '櫻桃', apple: '蘋果', bell: '鈴鐺',
    leaf: '葉子', raincloud: '雨雲', crown: '皇冠', gem: '寶石', dice: '骰子', ghost: '小幽靈', plane: '紙飛機',
    sailboat: '帆船', balloon: '氣球', cupcake: '杯子蛋糕', pencil: '鉛筆', headphones: '耳機', note: '音符',
    sun: '太陽', magnet: '磁鐵', melon: '西瓜', smile: '笑臉', cat: '貓咪', donut: '甜甜圈', planet: '行星',
    bubble: '對話框', trophy: '獎盃', hourglass: '沙漏', flask: '燒瓶', tent: '帳篷', lollipop: '棒棒糖',
    mitten: '手套', shirt: 'T 恤', lock: '鎖頭', toast: '吐司', chick: '小雞',
    sparkle: '星芒', little_heart: '小愛心', ring: '圓圈', plus: '十字', blossom: '小花', drop: '水滴',
    arrow: '箭頭', pill: '膠囊', smallmoon: '小月亮',
    bicycle: '腳踏車', whale: '鯨魚', bus: '公車', dachshund: '臘腸狗', boat: '輪船',
    lighthouse: '燈塔', rocket: '火箭', sundae: '聖代', pineapple: '鳳梨',
    television: '電視', camera: '相機', robot: '機器人', gift: '禮物', picture: '畫框', flower: '花朵',
    bigsun: '大太陽', cottage: '小屋', snail: '蝸牛', bag: '提袋', alarm: '鬧鐘', washer: '洗衣機',
    // Taiwan (src/doodle/taiwan-art.js)
    boba: '珍珠奶茶', xiaolongbao: '小籠包', pineapplecake: '鳳梨酥', skylantern: '天燈', mangoice: '芒果冰',
    teaegg: '茶葉蛋', sausage: '烤香腸', waxapple: '蓮霧', bear: '臺灣黑熊', leopardcat: '石虎',
    beefnoodle: '牛肉麵', temple: '廟宇', redenvelope: '紅包', mountain: '玉山', island: '臺灣島', plum: '梅花',
    typhoon: '颱風', teacup: '熱茶', envelopehost: '紅包袋', lanternhost: '燈籠', bobahost: '手搖杯',
    templehost: '廟門', steamerhost: '蒸籠', scooter: '機車', hsr: '高鐵', magpie: '臺灣藍鵲',
    taipei101: '臺北 101', tanghulu: '糖葫蘆'
};
// Drawing box of each kind of icon, in QR modules, centred on 0 (as icon-page.js places them;
// SMALL gets a roomier box so its few modules do not look oversized next to the others).
const DOODLE_ICON_BOX = { ICONS: [12, 12], SMALL: [9, 9], HOSTS: [16, 16], WIDE: [24, 12], TALL: [12, 24] };
const DOODLE_ICON_PEN = 0.84; // icon-page.js PEN / POINT
const DOODLE_ICON_POINT = 1.1;
const DOODLE_ICON_SLIP = '0.3 0.26'; // icon-svg.js: the colour is printed a little off its outline
const iconLegend = { theme: 'classic', drawn: new Map() }; // drawn: "theme|ink" → HTML

/** One icon as SVG, painted like icon-svg.js paints it in a code; a host gets the QR corner it frames. */
function iconLegendSVG(parse, src, kind, ink, fill) {
    const [w, h] = DOODLE_ICON_BOX[kind];
    const trace = ({ pts, closed }) => (pts.length === 1
        ? `M${pts[0][0]} ${pts[0][1]}h.01`
        : `M${pts.map(([x, y]) => `${x} ${y}`).join('L')}${closed ? 'Z' : ''}`);
    const strokes = src.split('/').map((part) => part.trim()).filter(Boolean).map((s) => {
        const mark = '#*~'.includes(s[0]) ? s[0] : '';
        const [stroke] = parse(mark ? s.slice(1) : s);
        return { ...stroke, mark };
    });
    const colour = strokes.filter((s) => s.mark === '#' || s.mark === '~').map((s) => trace({ ...s, closed: true })).join('');
    const solid = strokes.filter((s) => s.mark === '*').map(trace).join('');
    const lines = strokes.filter((s) => s.mark !== '~' && s.pts.length > 1).map(trace).join('');
    const dots = strokes.filter((s) => s.mark !== '~' && s.pts.length === 1).map(trace).join('');
    const corner = kind === 'HOSTS'
        ? `<path fill="#fff" d="M-3.5 -3.5h7v7h-7z"/><path fill="${ink}" fill-rule="evenodd" d="M-3.5 -3.5h7v7h-7zM-2.5 -2.5v5h5v-5zM-1.5 -1.5h3v3h-3z"/>`
        : '';
    const pad = 0.8;
    return `<svg viewBox="${-w / 2 - pad} ${-h / 2 - pad} ${w + 2 * pad} ${h + 2 * pad}" aria-hidden="true" focusable="false">`
        + `<path fill="${fill}" fill-rule="evenodd" transform="translate(${DOODLE_ICON_SLIP})" d="${colour}"/>`
        + `<path fill="${ink}" d="${solid}"/>`
        + `<g fill="none" stroke="${ink}" stroke-linecap="round" stroke-linejoin="round"><path stroke-width="${DOODLE_ICON_PEN}" d="${lines}"/><path stroke-width="${DOODLE_ICON_POINT}" d="${dots}"/></g>`
        + corner + '</svg>';
}

/** The legend's sections for a theme: what it draws itself, then (Taiwan) the classic icons it mixes in. */
function iconLegendSections(themes, theme) {
    const set = themes[theme];
    const classic = themes.classic;
    const own = (kind) => Object.keys(set[kind]).filter((name) => theme === 'classic' || !(name in classic[kind])).map((name) => ({ name, kind }));
    const lent = (kind) => (theme === 'classic' ? [] : Object.keys(set[kind]).filter((name) => name in classic[kind]).map((name) => ({ name, kind })));
    const sections = [
        { title: '一般圖示', note: '散布在 QR Code 裡的主要圖案。', items: own('ICONS') },
        { title: '大圖示', note: '會框住 QR Code 角落的定位方塊（圖中的黑色方框）。', items: own('HOSTS') },
        { title: '橫向與直向圖示', note: 'QR Code 有足夠空間時才會出現。', items: [...own('WIDE'), ...own('TALL')] }
    ];
    if (theme === 'classic') {
        sections.push({ title: '點綴小圖', note: '用來填補小空隙。', items: own('SMALL') });
    } else {
        sections.push({
            title: '也會穿插的可愛圖示',
            note: '臺灣圖示會搭配這幾個可愛圖示，以及「可愛圖示」裡的點綴小圖。',
            items: [...lent('ICONS'), ...lent('HOSTS'), ...lent('WIDE'), ...lent('TALL')]
        });
    }
    return sections.filter((section) => section.items.length);
}

async function renderIconLegend() {
    const body = document.getElementById('icon-legend-body');
    const theme = iconLegend.theme;
    document.querySelectorAll('.icon-legend-tab').forEach((btn) => {
        btn.setAttribute('aria-pressed', String(btn.dataset.arg === theme));
    });
    const key = `${theme}|${doodleState.ink}`;
    if (!iconLegend.drawn.has(key)) {
        let require;
        try {
            require = await getDoodleEngine();
        } catch (err) {
            console.warn('Icon legend: engine failed to load', err);
            body.innerHTML = '<p class="text-sm font-semibold text-red-700 dark:text-red-300">圖示載入失敗，請檢查網路連線後再試一次。</p>';
            return;
        }
        const { THEMES } = require('icon-art.js');
        const { parse } = require('ink.js');
        const fill = require('icon-svg.js').FILLS[doodleState.ink] ?? DOODLE_FILLS['#000000'];
        const html = iconLegendSections(THEMES, theme).map((section) => {
            const items = section.items.map(({ name, kind }) => {
                const src = THEMES[theme][kind][name];
                return `<li class="icon-legend-item" data-icon="${name}">${iconLegendSVG(parse, src, kind, doodleState.ink, fill)}<span>${DOODLE_ICON_NAMES[name] ?? name}</span></li>`;
            }).join('');
            return `<section><h3 class="text-sm font-bold">${section.title}<span class="ml-1.5 text-xs font-semibold dark:text-stone-300 text-stone-700">${section.items.length} 個</span></h3>`
                + `<p class="text-xs dark:text-stone-300 text-stone-700 mt-0.5 mb-2.5">${section.note}</p><ul class="icon-legend-grid" role="list">${items}</ul></section>`;
        }).join('');
        iconLegend.drawn.set(key, html);
    }
    if (iconLegend.theme !== theme) return; // switched again while the engine loaded
    body.innerHTML = iconLegend.drawn.get(key);
    body.scrollTop = 0;
}

function openIconLegend() {
    const dialog = document.getElementById('icon-legend');
    iconLegend.theme = DOODLE_LOOKS[doodleState.look].theme === 'taiwan' ? 'taiwan' : 'classic';
    if (!dialog.open) dialog.showModal();
    return renderIconLegend();
}

function setIconLegendTheme(theme) {
    iconLegend.theme = theme === 'taiwan' ? 'taiwan' : 'classic';
    return renderIconLegend();
}

function closeIconLegend() {
    document.getElementById('icon-legend').close();
}

// Clicking the dim backdrop (outside the card) closes the legend; Esc closes it natively.
document.getElementById('icon-legend')?.addEventListener('click', (event) => {
    if (event.target === event.currentTarget) closeIconLegend();
});

function scheduleDoodle() {
    if (AppState.styleMode !== 'doodle') return;
    clearTimeout(doodleState.timer);
    doodleState.job++; // the text changed: whatever is being drawn is out of date
    setScanCheckStatus('checking');
    doodleState.timer = setTimeout(renderDoodle, DOODLE_TYPING_DELAY_MS);
}

/** What to write on the page: the typed words the pen knows, or a default. */
function doodleMessage(require, text) {
    const { writable } = require('words.js');
    const typed = writable(document.getElementById('doodle-message').value.trim());
    const raw = document.getElementById('doodle-message').value.trim();
    const note = document.getElementById('doodle-message-note');
    if (note) {
        note.textContent = raw && writable(raw).replace(/ /g, '') !== raw.replace(/\s/g, '')
            ? '部分文字無法手寫（只支援英文字母、數字與常見標點），已略過。'
            : '只能寫英文字母、數字與常見標點，中文會略過；QR Code 的內容不受影響。';
    }
    if (typed) return typed;
    if (DOODLE_LOOKS[doodleState.look].style === 'icons') return 'Hi!';
    let host = '';
    try { host = new URL(text).hostname.replace(/^www\./, ''); } catch (e) { /* not a link */ }
    return host && writable(host) === host && host.length <= 30 ? `hi! visit ${host}` : 'hi! scan me';
}

// ---- Workers (as crew.js in the original): each searches, the best page wins ----
function doodleWorkers() {
    if (!doodleState.workers) {
        try {
            const count = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 4) - 1));
            doodleState.workers = Array.from({ length: count }, () => new Worker(LAZY_SCRIPTS.doodle));
        } catch (e) {
            console.warn('Doodle workers unavailable, drawing on the page instead', e);
            doodleState.workers = [];
        }
    }
    return doodleState.workers;
}

async function findDoodlePages(require, job) {
    const id = ++doodleState.errand;
    const workers = doodleWorkers();
    if (!workers.length) {
        require('icon-art.js').useTheme(job.theme); // the workers do this themselves
        return require('search.js').search(job, () => doodleState.errand === id, () => false);
    }
    const lists = await Promise.all(workers.map((worker) => new Promise((done) => {
        const hear = ({ data }) => {
            if (data.id === id) {
                worker.removeEventListener('message', hear);
                done(data.pages);
            }
        };
        worker.addEventListener('message', hear);
        worker.addEventListener('error', () => {
            doodleState.workers = doodleState.workers.filter((w) => w !== worker);
            done([]);
        }, { once: true });
        worker.postMessage({ id, job });
    })));
    return lists.flat().sort((a, b) => a.score - b.score);
}

// ---- Drawing to SVG / canvas and reading it back ----
function doodleSvg(require, art, ink) {
    return (art.style === 'icons' ? require('icon-svg.js') : require('doodle-svg.js')).toSVG(art, ink);
}
function doodleModules(require, art) {
    return art.size + 2 * (art.quiet ?? require('doodle-svg.js').QUIET);
}
async function rasterizeSvg(svg, side, background) {
    const url = URL.createObjectURL(new Blob([svg.replace('<svg ', `<svg width="${side}" height="${side}" `)], { type: 'image/svg+xml' }));
    try {
        const img = new Image();
        img.src = url;
        await img.decode();
        const canvas = Object.assign(document.createElement('canvas'), { width: side, height: side });
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (background) {
            ctx.fillStyle = background;
            ctx.fillRect(0, 0, side, side);
        }
        ctx.drawImage(img, 0, 0, side, side);
        return canvas;
    } finally {
        URL.revokeObjectURL(url);
    }
}
function scaledCanvas(source, side) {
    const canvas = Object.assign(document.createElement('canvas'), { width: side, height: side });
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, 0, 0, side, side);
    return canvas;
}
/** Out of focus: each pixel averaged with its neighbours a fifth of a module away. */
function blurredCanvas(source, modules) {
    const side = source.width;
    const canvas = Object.assign(document.createElement('canvas'), { width: side, height: side });
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const d = side / modules / 5;
    [[0, 0], [d, 0], [-d, 0], [0, d], [0, -d], [d, d], [-d, d], [d, -d], [-d, -d]].forEach(([x, y], i) => {
        ctx.globalAlpha = 1 / (i + 1);
        ctx.drawImage(source, x, y);
    });
    return canvas;
}
// The engine writes scheme and host in capitals (denser to encode); both mean the same link.
const canonicalLink = (t) => String(t).replace(/^https?:\/\/[^/?#]*/i, (m) => m.toLowerCase());

/** Whether a drawing reads back as `text` sharp, small and blurred. */
async function doodleScans(require, art, ink, text) {
    const detector = await getBarcodeDetector();
    if (!detector) return true; // cannot check on this browser
    const modules = doodleModules(require, art);
    const sharp = await rasterizeSvg(doodleSvg(require, art, ink), modules * 10);
    const views = [() => sharp, () => scaledCanvas(sharp, Math.round(modules * 3.5)), () => blurredCanvas(sharp, modules)];
    for (const view of views) {
        const codes = await detector.detect(view());
        const got = codes && codes.length ? codes[0].rawValue : null;
        if (got === null || canonicalLink(got) !== canonicalLink(text)) return false;
    }
    return true;
}

/** Searches for a drawing of the current content, checks that it scans and shows it. */
async function renderDoodle() {
    if (AppState.styleMode !== 'doodle') return;
    clearTimeout(doodleState.timer);
    const job = ++doodleState.job;
    const current = () => job === doodleState.job && AppState.styleMode === 'doodle';
    const text = getQRContentString();
    const look = doodleState.look;
    const { style, theme } = DOODLE_LOOKS[look];
    const shuffle = document.getElementById('btn-doodle-shuffle');
    const box = document.getElementById('doodle-canvas');
    const fail = (message) => {
        doodleState.shown = null;
        box.innerHTML = '';
        box.classList.remove('opacity-40');
        setScanCheckStatus('fail', message);
    };

    shuffle.disabled = true;
    box.classList.add('opacity-40'); // the old drawing stays, faded, while a new one is drawn
    setScanCheckStatus('checking');
    document.getElementById('scan-check-text').textContent = '正在畫塗鴉 QR Code，約需 5 秒…';
    // Shown for seconds, not a flicker: keep it readable instead of dimmed like a pending check
    document.getElementById('scan-check-status').classList.remove('opacity-60');
    try {
        const require = await getDoodleEngine();
        if (!current()) return;
        const { fits } = require('qr.js');
        const { versionFor } = require('icon-page.js');
        const fitting = style === 'icons' ? versionFor(text) !== null : fits(text, 5);
        updateLongNotice();
        if (!fitting) {
            if (leaveDefaultDoodle('內容較長，畫不成塗鴉')) return;
            return fail(style === 'doodle' && versionFor(text) !== null
                ? '內容太長，畫不成手繪線條。請改用「可愛圖示」，或先用「一鍵縮短網址」縮短。'
                : '內容太長，畫不成塗鴉 QR Code。請縮短內容或先用「一鍵縮短網址」，或改用標準樣式。');
        }
        const message = doodleMessage(require, text);
        for (let round = 0; round < DOODLE_ROUNDS && current(); round++) {
            const pages = await findDoodlePages(require, { text, message, look: style, theme, ms: DOODLE_SEARCH_MS[style], rush: DOODLE_RUSH_MS[style] });
            for (const art of pages) {
                if (!current()) return;
                if (await doodleScans(require, art, doodleState.ink, text)) {
                    if (!current()) return;
                    doodleState.shown = { art, text, look };
                    AppState.qrContent = text;
                    box.innerHTML = doodleSvg(require, art, doodleState.ink);
                    box.querySelector('svg').setAttribute('aria-hidden', 'true');
                    box.classList.remove('opacity-40');
                    setScanCheckStatus('ok', '已通過掃描檢查（清晰、縮小、模糊都能讀）。印出前請用手機實際掃過，並印大一點。');
                    return;
                }
            }
        }
        if (current()) fail('這次畫不出可以掃描的塗鴉，請按「換一張」再試，或縮短手寫文字與內容。');
    } catch (e) {
        console.error('Doodle failed:', e);
        if (current() && leaveDefaultDoodle('塗鴉引擎無法載入')) return;
        if (current()) fail('塗鴉 QR Code 產生失敗：' + (e && e.message ? e.message : e));
    } finally {
        if (job === doodleState.job) shuffle.disabled = false;
    }
}

/** Same drawing in another ink, checked again before it can be saved. */
async function recolourDoodle() {
    const shown = doodleState.shown;
    if (!shown || AppState.styleMode !== 'doodle') return;
    const job = ++doodleState.job;
    const require = await getDoodleEngine();
    const box = document.getElementById('doodle-canvas');
    box.innerHTML = doodleSvg(require, shown.art, doodleState.ink);
    box.querySelector('svg').setAttribute('aria-hidden', 'true');
    setScanCheckStatus('checking');
    const ok = await doodleScans(require, shown.art, doodleState.ink, shown.text);
    if (job !== doodleState.job) return;
    if (ok) setScanCheckStatus('ok', '已通過掃描檢查（清晰、縮小、模糊都能讀）。印出前請用手機實際掃過，並印大一點。');
    else setScanCheckStatus('fail', '這個墨水顏色掃不出來，請換一種顏色或按「換一張」。');
}

async function doodleBlob(format, size) {
    const shown = doodleState.shown;
    const require = await getDoodleEngine();
    const svg = doodleSvg(require, shown.art, doodleState.ink);
    if (format === 'svg') return new Blob([svg], { type: 'image/svg+xml' });
    const canvas = await rasterizeSvg(svg, size, '#ffffff');
    return new Promise((resolve) => canvas.toBlob(resolve, `image/${format}`, 0.95));
}

function doodleReady() {
    if (!doodleState.shown) {
        showToast('塗鴉 QR Code 還在畫，請稍候');
        return false;
    }
    return confirmScanCheckBeforeExport();
}

async function downloadDoodle() {
    if (!doodleReady()) return;
    const size = parseInt(document.getElementById('export-size').value, 10);
    const format = document.getElementById('export-format').value;
    const blob = await doodleBlob(format, size);
    const a = Object.assign(document.createElement('a'), {
        href: URL.createObjectURL(blob),
        download: `qrcode_doodle_${Date.now()}.${format === 'jpeg' ? 'jpg' : format}`
    });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    saveToHistory('塗鴉 QR 碼', doodleState.shown.text);
    showToast(format === 'svg' ? '已下載塗鴉 QR Code（SVG）' : `已下載 ${size}x${size} ${format.toUpperCase()} 塗鴉 QR Code`);
}

async function copyDoodleToClipboard() {
    if (!doodleReady()) return;
    try {
        if (!(navigator.clipboard && navigator.clipboard.write)) {
            showToast('您的瀏覽器不支援直接複製圖片，請使用下載按鈕');
            return;
        }
        const blob = await doodleBlob('png', 1200);
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        showToast('已將塗鴉 QR Code 複製到剪貼簿！');
    } catch (e) {
        console.error(e);
        showToast('複製失敗，請使用下載按鈕');
    }
}

// =========================================================================
// Print templates ("列印模板"): puts the generator's current QR code on a table card,
// Wi-Fi card, name badge or sticker. A card is one SVG in millimetres, so the preview,
// the A4 print page and the PNG download all show the same drawing.
// =========================================================================
const CARD_INK = '#2a1f17';
const CARD_FONT = "'PingFang TC','Microsoft JhengHei','Noto Sans TC',sans-serif";
const CARD_PNG_PX_PER_MM = 12; // about 300 dpi
const CARD_THEMES = { sakura: '#ffd9e3', sun: '#ffe9ae', mint: '#d5f1df', sky: '#d6ebfb', plain: '#ffffff' };
const CARD_PAGE = { w: 210, h: 296 }; // A4, 1 mm short so rounding never spills onto a second page
const sticker = (qr, cols, rows) => ({ w: qr + 6, h: qr + 13, cols, rows, qr: { x: 3, y: 3, side: qr } });
// Sizes in mm. cols × rows is how many fit on an A4 page; `qr` is where the code goes.
const CARD_SIZES = {
    table: { w: 105, h: 148, cols: 2, rows: 2, qr: { x: 17.5, y: 42, side: 70 } },
    wifi: { w: 105, h: 148, cols: 2, rows: 2, qr: { x: 22.5, y: 35, side: 60 } },
    badge: { w: 90, h: 55, cols: 2, rows: 5, qr: { x: 42.5, y: 7.5, side: 40 } },
    sticker40: sticker(40, 4, 5),
    sticker50: sticker(50, 3, 4),
    sticker60: sticker(60, 3, 3)
};
// Text fields of each template: [label, default text, longest text]
const CARD_TEMPLATES = {
    table: { title: ['標題', '掃我點餐', 16], subtitle: ['副標題', 'Scan to order', 30], footer: ['底部文字', '歡迎光臨', 30] },
    wifi: { title: ['標題', '免費 Wi-Fi', 16], subtitle: ['網路名稱', '', 32], footer: ['密碼（留空就不印）', '', 63] },
    badge: { title: ['姓名', '王小明', 20], subtitle: ['職稱或單位', '', 30], footer: ['底部文字', '掃我看更多', 24] },
    sticker: { title: ['貼紙文字', '掃我看看', 16] }
};
const CARD_FIELDS = ['title', 'subtitle', 'footer'];
const CARD_DECOR = ['boba', 'xiaolongbao', 'bear', 'pineapplecake', 'plum']; // our own Taiwan icons
const printCard = { template: 'table', texts: {}, qr: null, decor: [], content: '', token: 0 };

const escapeXml = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const cardTextWidth = (() => {
    let ctx;
    return (text, size, weight) => {
        ctx = ctx || document.createElement('canvas').getContext('2d');
        ctx.font = `${weight} 100px ${CARD_FONT}`;
        return ctx.measureText(text).width * size / 100;
    };
})();

/** Text centred on (x, y), shrunk to fit `max` mm; very long text goes on two lines instead. */
function cardText(text, x, y, size, max, weight = 700) {
    const chars = [...text];
    const fitted = (t) => Math.min(size, size * max / Math.max(cardTextWidth(t, size, weight), 0.01)) * 0.98;
    let lines = [text];
    if (fitted(text) < size * 0.55) {
        const half = Math.ceil(chars.length / 2);
        const space = chars.reduce((best, c, i) => (c === ' ' && Math.abs(i - half) < Math.abs(best - half) ? i : best), -Infinity);
        const cut = Math.abs(space - half) <= chars.length / 5 ? space : half;
        lines = [chars.slice(0, cut).join(''), chars.slice(cut).join('')];
    }
    const s = Math.min(...lines.map(fitted));
    return lines.map((line, i) => {
        const dy = (i - (lines.length - 1) / 2) * s * 1.2 + s * 0.35;
        return `<text x="${x}" y="${(y + dy).toFixed(2)}" font-size="${s.toFixed(2)}" font-weight="${weight}" text-anchor="middle" xml:space="preserve">${escapeXml(line)}</text>`;
    }).join('');
}

function cardSize() {
    return CARD_SIZES[printCard.template === 'sticker' ? document.getElementById('card-sticker-size').value : printCard.template];
}

/** The inside of one card's SVG, in mm from its top left corner. */
function cardMarkup() {
    const size = cardSize();
    const { w, h, qr } = size;
    const fill = CARD_THEMES[document.getElementById('card-theme').value] || CARD_THEMES.sakura;
    const [title, subtitle, footer] = CARD_FIELDS.map((f) => (CARD_TEMPLATES[printCard.template][f] ? document.getElementById(`card-${f}`).value.trim() : ''));
    const inset = { table: 6, wifi: 6, badge: 2.5, sticker: 1 }[printCard.template];
    const frame = `<rect x="${inset}" y="${inset}" width="${w - 2 * inset}" height="${h - 2 * inset}" rx="${inset > 3 ? 6 : 3}" fill="${fill}" stroke="${CARD_INK}" stroke-width="${inset > 3 ? 0.9 : 0.5}"/>`;
    const pad = printCard.template === 'sticker' ? 0 : 2;
    const paper = `<rect x="${qr.x - pad}" y="${qr.y - pad}" width="${qr.side + 2 * pad}" height="${qr.side + 2 * pad}" rx="2.5" fill="#fff"${pad ? ` stroke="${CARD_INK}" stroke-width=".6"` : ''}/>`;
    const code = `<image x="${qr.x}" y="${qr.y}" width="${qr.side}" height="${qr.side}" href="${printCard.qr}"/>`;
    const icons = (y, side) => (document.getElementById('card-decor').checked
        ? printCard.decor.map((svg, i) => svg.replace('<svg ', `<svg x="${(w / 2 + (i - (printCard.decor.length - 1) / 2) * (side + 3) - side / 2).toFixed(2)}" y="${y}" width="${side}" height="${side}" `)).join('')
        : '');
    let body = '';
    if (printCard.template === 'table') {
        body = cardText(title, w / 2, 19, 12, 85, 900) + cardText(subtitle, w / 2, 32, 5, 82, 500) + icons(117, 12) + cardText(footer, w / 2, 135.5, 4.6, 82, 500);
    } else if (printCard.template === 'wifi') {
        const row = (label, value, y) => (value
            ? `<rect x="14" y="${y}" width="77" height="16" rx="3" fill="#fff" stroke="${CARD_INK}" stroke-width=".5"/>` + cardText(label, w / 2, y + 4, 3, 70, 500) + cardText(value, w / 2, y + 10.6, 5.6, 71, 700)
            : '');
        body = cardText(title, w / 2, 20, 11, 85, 900) + row('網路名稱', subtitle, 103) + row('密碼', footer, 121.5);
    } else if (printCard.template === 'badge') {
        body = cardText(title, 21.8, subtitle ? 21 : 26, 8.5, 31, 900) + cardText(subtitle, 21.8, 31.5, 3.8, 31, 500) + cardText(footer, 21.8, 44, 3, 31, 500);
    } else {
        body = cardText(title, w / 2, h - 5.6, 5, w - 6, 700);
    }
    return `<g font-family="${CARD_FONT}" fill="${CARD_INK}">${frame}${body}</g>${paper}${code}`;
}

function cardSvg() {
    const { w, h } = cardSize();
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${cardMarkup()}</svg>`;
}

/** One A4 page: as many copies as fit (or one), with dashed lines to cut along. */
function cardPageSvg() {
    const { w, h, cols, rows } = cardSize();
    const one = document.getElementById('card-copies').value === 'one';
    const [nx, ny] = one ? [1, 1] : [cols, rows];
    const x0 = (CARD_PAGE.w - nx * w) / 2;
    const y0 = (CARD_PAGE.h - ny * h) / 2;
    let uses = '';
    let cuts = '';
    for (let r = 0; r < ny; r++) for (let c = 0; c < nx; c++) uses += `<use href="#print-card" x="${x0 + c * w}" y="${y0 + r * h}"/>`;
    for (let c = 0; c <= nx; c++) cuts += `M${x0 + c * w} ${y0}v${ny * h}`;
    for (let r = 0; r <= ny; r++) cuts += `M${x0} ${y0 + r * h}h${nx * w}`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${CARD_PAGE.w} ${CARD_PAGE.h}"><defs><g id="print-card">${cardMarkup()}</g></defs>${uses}`
        + `<path d="${cuts}" fill="none" stroke="#999" stroke-width=".2" stroke-dasharray="2 1.5"/></svg>`;
}

const loadedImage = async (src) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    return img;
};

async function cardCanvas(pxPerMm = CARD_PNG_PX_PER_MM) {
    const { w, h, qr } = cardSize();
    const k = pxPerMm;
    const url = URL.createObjectURL(new Blob([cardSvg().replace('<svg ', `<svg width="${w * k}" height="${h * k}" `)], { type: 'image/svg+xml' }));
    try {
        const canvas = Object.assign(document.createElement('canvas'), { width: w * k, height: h * k });
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(await loadedImage(url), 0, 0, canvas.width, canvas.height);
        // Again on its own: Safari may skip an image nested in an SVG image
        ctx.drawImage(await loadedImage(printCard.qr), qr.x * k, qr.y * k, qr.side * k, qr.side * k);
        return canvas;
    } finally {
        URL.revokeObjectURL(url);
    }
}

function setCardStatus(state, message) {
    const box = document.getElementById('card-status');
    box.dataset.state = state;
    box.textContent = message;
    box.classList.toggle('text-rose-700', state === 'fail');
    box.classList.toggle('dark:text-rose-300', state === 'fail');
}

/** Redraws the preview and reads the finished card back, as the generator does with its codes. */
async function renderCard() {
    const token = ++printCard.token;
    const { w, h, cols, rows, qr } = cardSize();
    document.getElementById('card-preview').innerHTML = cardSvg();
    document.getElementById('card-size-note').textContent = `${w / 10} × ${h / 10} 公分，QR Code ${qr.side / 10} 公分，一張 A4 可排 ${cols * rows} 份`;
    setCardStatus('checking', '掃描檢查中…');
    try {
        const detector = await getBarcodeDetector();
        if (!detector) return setCardStatus('idle', '這個瀏覽器無法自動檢查，印出後請先用手機試掃。');
        const codes = await detector.detect(await cardCanvas(8));
        if (token !== printCard.token) return;
        const ok = codes.some((c) => canonicalLink(c.rawValue) === canonicalLink(printCard.content));
        if (ok) setCardStatus('ok', '✓ 整張卡片已通過掃描檢查。大量列印前，請先印一張用手機試掃。');
        else setCardStatus('fail', '✕ 這張卡片掃不出來，請換一張塗鴉或調整 QR Code 樣式。');
    } catch (e) {
        console.warn('Card scan check failed:', e);
        if (token === printCard.token) setCardStatus('idle', '無法自動檢查，印出後請先用手機試掃。');
    }
}

function setCardTemplate(template) {
    printCard.template = CARD_TEMPLATES[template] ? template : 'table';
    const fields = CARD_TEMPLATES[printCard.template];
    const saved = printCard.texts[printCard.template] || {};
    document.querySelectorAll('.card-template-tab').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.arg === printCard.template)));
    CARD_FIELDS.forEach((f) => {
        document.getElementById(`card-${f}-row`).classList.toggle('hidden', !fields[f]);
        if (!fields[f]) return;
        const [label, value, max] = fields[f];
        document.getElementById(`card-${f}-label`).textContent = label;
        const input = document.getElementById(`card-${f}`);
        input.maxLength = max;
        input.value = saved[f] ?? value;
    });
    document.getElementById('card-sticker-row').classList.toggle('hidden', printCard.template !== 'sticker');
    document.getElementById('card-decor-row').classList.toggle('hidden', printCard.template !== 'table');
    document.getElementById('card-wifi-hint').classList.toggle('hidden', printCard.template !== 'wifi' || printCard.content.startsWith('WIFI:'));
    return renderCard();
}

function updateCard() {
    const texts = {};
    CARD_FIELDS.forEach((f) => { texts[f] = document.getElementById(`card-${f}`).value; });
    printCard.texts[printCard.template] = texts;
    return renderCard();
}

const blobToDataUrl = (blob) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
});

async function openPrintCards() {
    if (document.getElementById('scan-check-status').dataset.state === 'checking') return showToast('QR Code 還在產生，請稍候再按一次');
    const doodle = AppState.styleMode === 'doodle';
    if (doodle ? !doodleReady() : !confirmScanCheckBeforeExport()) return;
    try {
        const blob = doodle
            ? await doodleBlob('png', 1200)
            : await new QRCodeStyling({ ...AppState.qrOptions, width: 1200, height: 1200 }).getRawData('png');
        printCard.qr = await blobToDataUrl(blob);
        printCard.content = doodle ? doodleState.shown.text : AppState.qrContent;
        if (!printCard.decor.length) {
            const require = await getDoodleEngine();
            const { ICONS } = require('icon-art.js').THEMES.taiwan;
            const { parse } = require('ink.js');
            printCard.decor = CARD_DECOR.map((name) => iconLegendSVG(parse, ICONS[name], 'ICONS', CARD_INK, '#ffffff'));
        }
    } catch (e) {
        console.error('Print templates:', e);
        return showToast('無法開啟列印模板，請檢查網路連線後再試一次');
    }
    // Fill in what the generator already knows
    const value = (id) => document.getElementById(id).value.trim();
    const type = AppState.currentType;
    if (type === 'wifi') printCard.texts.wifi = { ...printCard.texts.wifi, subtitle: value('wifi-ssid') || 'My_WiFi', footer: document.getElementById('wifi-encryption').value === 'nopass' ? '' : document.getElementById('wifi-password').value };
    if (type === 'vcard') printCard.texts.badge = { ...printCard.texts.badge, title: value('vcard-name') || '王小明', subtitle: value('vcard-title') || value('vcard-org'), footer: '掃我加聯絡人' };
    const dialog = document.getElementById('print-cards');
    if (!dialog.open) dialog.showModal();
    return setCardTemplate({ wifi: 'wifi', vcard: 'badge' }[type] || printCard.template);
}

function closePrintCards() {
    document.getElementById('print-cards').close();
}

/** Puts the A4 page where the print stylesheet (css/app.css) shows it alone. */
function prepareCardPrint() {
    document.getElementById('print-sheet').innerHTML = cardPageSvg();
    document.documentElement.classList.add('printing-cards');
}

const cardScanConfirmed = () => document.getElementById('card-status').dataset.state !== 'fail'
    || confirm('這張卡片沒有通過掃描檢查，印出後很可能掃不出來。仍要繼續嗎？');

async function printCards() {
    if (!cardScanConfirmed()) return;
    prepareCardPrint();
    await loadedImage(printCard.qr);
    saveToHistory('列印模板', printCard.content);
    window.print();
}

async function downloadCard() {
    if (!cardScanConfirmed()) return;
    const canvas = await cardCanvas();
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `qrcode_card_${printCard.template}_${Date.now()}.png` });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    saveToHistory('列印模板', printCard.content);
    showToast('已下載卡片圖檔（PNG，約 300 dpi）');
}

// The print page stays until the dialog closes: some phones report "printed" before they have read it
document.getElementById('print-cards')?.addEventListener('close', () => {
    document.documentElement.classList.remove('printing-cards');
    document.getElementById('print-sheet').innerHTML = '';
});
document.getElementById('print-cards')?.addEventListener('click', (event) => {
    if (event.target === event.currentTarget) closePrintCards();
});

function setStyleOption(key, val) {
    if (key === 'dotsType') {
        AppState.activeDotsType = val;
        document.querySelectorAll('.dots-btn').forEach(b => {
            b.classList.remove('active', 'border-brand-500', 'dark:text-white', 'text-brand-700', 'shadow-sm', 'bg-white');
            b.classList.add('dark:border-stone-800', 'border-stone-200', 'dark:text-stone-400', 'text-stone-600');
        });
        const activeBtn = document.querySelector(`.dots-btn[data-val="${val}"]`);
        if (activeBtn) {
            activeBtn.classList.remove('dark:border-stone-800', 'border-stone-200', 'dark:text-stone-400', 'text-stone-600');
            activeBtn.classList.add('active', 'border-brand-500', 'dark:text-white', 'text-brand-700', 'shadow-sm', 'bg-white');
        }
    }
    updateQR();
}

function toggleColorMode() {
    AppState.colorMode = document.getElementById('color-mode').value;
    if (AppState.colorMode === 'single') {
        document.getElementById('color-single-controls').classList.remove('hidden');
        document.getElementById('color-gradient-controls').classList.add('hidden');
    } else {
        document.getElementById('color-single-controls').classList.add('hidden');
        document.getElementById('color-gradient-controls').classList.remove('hidden');
    }
    updateQR();
}

function toggleCustomCorners() {
    const checked = document.getElementById('custom-corner-colors').checked;
    const box = document.getElementById('custom-corner-box');
    if (checked) {
        box.classList.remove('hidden');
    } else {
        box.classList.add('hidden');
    }
    updateQR();
}

// ===== The middle of a standard QR code: our pictures, one emoji or character, a brand logo or an upload =====
function initCenterArt() {
    document.getElementById('center-art-grid').innerHTML = Object.entries(CENTER_ART).map(([name, art]) =>
        `<button type="button" data-click="setCenterArt" data-arg="${name}" aria-pressed="false" class="center-btn center-art-btn"><img src="${centerArtImage(name)}" alt="" width="30" height="30"><span>${art.name}</span></button>`).join('');
    // Chinese input methods: the character is ready only when the composition ends
    document.getElementById('center-char').addEventListener('compositionend', setCenterChar);
}

/** Puts an image in the middle (null takes it away) and shows what is chosen. */
function setCenterImage(image, kind = null, name = null) {
    AppState.customLogoData = image;
    centerState.kind = image ? kind : null;
    centerState.name = image ? name : null;
    document.querySelectorAll('.center-btn').forEach((btn) => {
        const btnKind = btn.dataset.click === 'setCenterArt' ? 'art' : 'logo';
        btn.setAttribute('aria-pressed', String(btnKind === centerState.kind && btn.dataset.arg === name));
    });
    const removeBtn = document.getElementById('btn-remove-logo');
    if (!image && document.activeElement === removeBtn) document.querySelector('.center-art-btn').focus();
    removeBtn.classList.toggle('hidden', !image);
    document.getElementById('logo-settings-box').classList.toggle('hidden', !image);
    if (centerState.kind !== 'char') document.getElementById('center-char').value = '';
    if (centerState.kind !== 'upload') document.getElementById('logo-file-input').value = '';

    const colour = centerColour();
    document.getElementById('center-colour-row').classList.toggle('hidden', !colour);
    if (colour) document.getElementById('center-colour').value = colour;
    if (image) document.getElementById('qr-error-level').value = 'H';
    updateQR();
}

/** The colour of the chosen picture, or null when it has its own colours. */
function centerColour() {
    const { kind, name, colours } = centerState;
    if (kind === 'art') return CENTER_ART[name].colour ? colours[name] || CENTER_ART[name].colour : null;
    if (kind === 'char') return isEmoji(name) ? null : colours.char || CENTER_CHAR_COLOUR;
    return null;
}

function setCenterColour(colour) {
    const { kind, name } = centerState;
    if (kind === 'art') {
        centerState.colours[name] = colour;
        document.querySelector(`.center-art-btn[data-arg="${name}"] img`).src = centerArtImage(name);
        setCenterImage(centerArtImage(name), kind, name);
    } else if (kind === 'char') {
        centerState.colours.char = colour;
        setCenterImage(centerCharImage(name), kind, name);
    }
}

function setCenterArt(name) {
    if (centerState.kind === 'art' && centerState.name === name) return removeLogo(); // pressed again
    setCenterImage(centerArtImage(name), 'art', name);
    showToast(`中間圖案：${CENTER_ART[name].name}`);
}

const isEmoji = (text) => /\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(text);

function setCenterChar(event) {
    if (event.isComposing) return;
    const input = document.getElementById('center-char');
    const text = input.value.trim();
    if (!text) {
        input.value = '';
        if (centerState.kind === 'char') setCenterImage(null);
        return;
    }
    const parts = window.Intl && Intl.Segmenter
        ? Array.from(new Intl.Segmenter('zh-TW', { granularity: 'grapheme' }).segment(text), (part) => part.segment)
        : [...text];
    const char = parts[parts.length - 1]; // typing another one replaces the first
    if (input.value !== char) input.value = char;
    if (centerState.kind === 'char' && centerState.name === char) return;
    const image = centerCharImage(char, centerState.colours.char || CENTER_CHAR_COLOUR);
    if (image) setCenterImage(image, 'char', char);
}

/** Draws one emoji or character, cropped to its ink so that it sits exactly in the middle. */
function centerCharImage(char, colour = centerState.colours.char || CENTER_CHAR_COLOUR) {
    const size = 480;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.font = isEmoji(char)
        ? '300px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif'
        : '900 300px Outfit, "Noto Sans TC", "Microsoft JhengHei", "PingFang TC", sans-serif';
    ctx.fillStyle = colour;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // U+FE0F asks for the coloured version of symbols that also exist as plain text, such as ❤
    ctx.fillText(isEmoji(char) && [...char].length === 1 ? `${char}\uFE0F` : char, size / 2, size / 2);

    const { data } = ctx.getImageData(0, 0, size, size);
    let left = size, top = size, right = -1, bottom = -1;
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            if (data[(y * size + x) * 4 + 3] < 16) continue;
            if (x < left) left = x;
            if (x > right) right = x;
            if (y < top) top = y;
            if (y > bottom) bottom = y;
        }
    }
    if (right < 0) return null; // nothing visible
    const w = right - left + 1;
    const h = bottom - top + 1;
    const side = Math.max(w, h);
    const out = document.createElement('canvas');
    out.width = out.height = 400;
    const scale = 400 / side;
    out.getContext('2d').drawImage(canvas, left, top, w, h, (400 - w * scale) / 2, (400 - h * scale) / 2, w * scale, h * scale);
    return out.toDataURL('image/png');
}

function setPresetLogo(name) {
    if (name === 'none' || (centerState.kind === 'logo' && centerState.name === name)) return removeLogo();
    setCenterImage(BuiltinLogos[name], 'logo', name);
    showToast(`已嵌入 ${name.toUpperCase()} 圖示`);
}

function handleLogoUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(evt) {
        setCenterImage(evt.target.result, 'upload', file.name);
        showToast('Logo 上傳成功！');
    };
    reader.readAsDataURL(file);
}

function removeLogo() {
    setCenterImage(null);
    showToast('已移除中間圖案');
}

/** From the doodle panel: pictures in the middle belong to the standard style, so go there. */
function openCenterArt() {
    styleSource = 'user';
    setStyleMode('standard');
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById('center-section').scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'center' });
    (document.querySelector('.center-btn[aria-pressed="true"]') || document.querySelector('.center-art-btn')).focus({ preventScroll: true });
}

// Preset Themes
function applyPreset(preset) {
    const colorModeSelect = document.getElementById('color-mode');
    const fg = document.getElementById('fg-color');
    const bg = document.getElementById('bg-color');
    const c1 = document.getElementById('grad-color-1');
    const c2 = document.getElementById('grad-color-2');
    const customCorners = document.getElementById('custom-corner-colors');
    const sqCorner = document.getElementById('style-corner-square');
    const dotCorner = document.getElementById('style-corner-dot');

    customCorners.checked = false;
    document.getElementById('custom-corner-box').classList.add('hidden');
    bg.value = '#ffffff';
    // Gradient presets draw their corner frames in this (hidden) colour, so reset it:
    // otherwise e.g. bubblegum after dark-neon kept lime corners on a white background.
    fg.value = '#000000';

    switch (preset) {
        case 'classic':
            colorModeSelect.value = 'single';
            fg.value = '#000000';
            setStyleOption('dotsType', 'square');
            sqCorner.value = 'square';
            dotCorner.value = 'square';
            break;
        case 'emerald':
            colorModeSelect.value = 'linear';
            c1.value = '#10b981';
            c2.value = '#047857';
            setStyleOption('dotsType', 'rounded');
            sqCorner.value = 'extra-rounded';
            dotCorner.value = 'dot';
            break;
        case 'indigo':
            colorModeSelect.value = 'linear';
            c1.value = '#6366f1';
            c2.value = '#a855f7';
            setStyleOption('dotsType', 'classy-rounded');
            sqCorner.value = 'extra-rounded';
            dotCorner.value = 'dot';
            break;
        case 'sunset':
            colorModeSelect.value = 'linear';
            c1.value = '#f59e0b';
            c2.value = '#e11d48';
            setStyleOption('dotsType', 'dots');
            sqCorner.value = 'dot';
            dotCorner.value = 'dot';
            break;
        case 'cyan':
            colorModeSelect.value = 'linear';
            c1.value = '#06b6d4';
            c2.value = '#2563eb';
            setStyleOption('dotsType', 'classy');
            sqCorner.value = 'square';
            dotCorner.value = 'dot';
            break;
        case 'gold':
            colorModeSelect.value = 'linear';
            c1.value = '#eab308';
            c2.value = '#b45309';
            setStyleOption('dotsType', 'classy-rounded');
            sqCorner.value = 'extra-rounded';
            dotCorner.value = 'square';
            break;
        case 'dark-neon':
            colorModeSelect.value = 'single';
            fg.value = '#a3e635';
            bg.value = '#090d16';
            setStyleOption('dotsType', 'dots');
            sqCorner.value = 'dot';
            dotCorner.value = 'dot';
            break;
        case 'bubblegum':
            colorModeSelect.value = 'linear';
            c1.value = '#f472b6';
            c2.value = '#fb7185';
            setStyleOption('dotsType', 'extra-rounded');
            sqCorner.value = 'extra-rounded';
            dotCorner.value = 'dot';
            break;
    }

    toggleColorMode();
    showToast(`已套用「${preset}」風格`);
}

// Live input binding
function setupLiveInputListeners() {
    const inputs = document.querySelectorAll('#dynamic-inputs input, #dynamic-inputs textarea, #dynamic-inputs select');
    inputs.forEach(input => {
        input.addEventListener('input', updateQR);
        input.addEventListener('change', updateQR);
    });
}

function updateSocialHelper() {
    const platform = document.getElementById('social-platform').value;
    const label = document.getElementById('social-label');
    const input = document.getElementById('social-id');
    if (platform === 'line') {
        label.textContent = 'LINE 官方帳號 ID / 加好友連結';
        input.placeholder = '@mylineid 或 https://line.me/...';
    } else if (platform === 'instagram') {
        label.textContent = 'Instagram 使用者名稱';
        input.placeholder = 'my_instagram_id';
    } else if (platform === 'facebook') {
        label.textContent = 'Facebook 專頁名稱 / ID';
        input.placeholder = 'myfanpage';
    } else if (platform === 'youtube') {
        label.textContent = 'YouTube 頻道 handle / 連結';
        input.placeholder = '@MyChannel';
    } else if (platform === 'github') {
        label.textContent = 'GitHub 帳號或專案名稱';
        input.placeholder = 'myusername';
    }
    updateQR();
}

// Short URL Functionality
function fetchWithTimeout(url, options = {}, ms = 8000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), ms);
    return fetch(url, { ...options, signal: controller.signal }).finally(() => clearTimeout(timer));
}

// Only services that allow cross-origin calls from a browser (checked 2026-12):
// TinyURL's API rejects other origins and spoo.me's old /url endpoint is gone.
const URL_SHORTENERS = [
    {
        name: 'is.gd',
        shorten: async (u) => {
            const res = await fetchWithTimeout(`https://is.gd/create.php?format=json&url=${encodeURIComponent(u)}`);
            const d = await res.json();
            if (d.errormessage) throw new Error(d.errormessage);
            return d.shorturl;
        }
    },
    {
        name: 'v.gd',
        shorten: async (u) => {
            const res = await fetchWithTimeout(`https://v.gd/create.php?format=json&url=${encodeURIComponent(u)}`);
            const d = await res.json();
            if (d.errormessage) throw new Error(d.errormessage);
            return d.shorturl;
        }
    },
    {
        name: 'spoo.me',
        shorten: async (u) => {
            const res = await fetchWithTimeout('https://spoo.me/api/v1/shorten', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ long_url: u })
            });
            const d = await res.json();
            return d.short_url;
        }
    }
];

async function handleShortenUrl() {
    const urlInput = document.getElementById('field-url');
    const longUrl = urlInput.value.trim();
    const btn = document.getElementById('btn-shorten-url');
    if (btn.disabled) return; // also started from the "too long for a doodle" notice
    const noticeBtn = document.getElementById('doodle-long-shorten');
    const resultBox = document.getElementById('short-url-result');
    const textSpan = document.getElementById('short-url-text');

    if (!/^https?:\/\/[^\s]+\.[^\s]+/i.test(longUrl)) {
        showToast('請先輸入以 http:// 或 https:// 開頭的完整長網址！');
        return;
    }

    btn.disabled = noticeBtn.disabled = true;
    btn.innerHTML = '<span>正在縮短網址中...</span>';

    try {
        let shortUrl = null;
        for (const service of URL_SHORTENERS) {
            try {
                shortUrl = await service.shorten(longUrl);
                if (shortUrl && /^https:\/\//.test(shortUrl)) break;
                shortUrl = null;
            } catch (e) {
                console.warn(`Short URL via ${service.name} failed`, e);
            }
        }

        if (shortUrl) {
            urlInput.value = shortUrl;
            textSpan.textContent = shortUrl;
            resultBox.classList.remove('hidden');
            if (styleSource === 'fallback') { // short enough for a doodle now
                styleSource = 'auto';
                setStyleMode('doodle');
            } else {
                updateQR();
            }
            saveToHistory('短網址 QR', shortUrl);
            showToast('短網址縮短成功！QR Code 已更新');
        } else {
            showToast('短網址服務暫時忙碌，已為您保留原網址產生 QR Code');
        }
    } catch (err) {
        console.error(err);
        showToast('縮短網址發生異常，請確認網路連線');
    } finally {
        btn.disabled = noticeBtn.disabled = false;
        btn.innerHTML = '<span>一鍵縮短網址並產生 QR</span>';
    }
}

function copyShortUrl() {
    const shortUrl = document.getElementById('short-url-text').textContent;
    navigator.clipboard.writeText(shortUrl);
    showToast('已複製短網址至剪貼簿！');
}

// Export QR Downloads
function downloadCurrentQR() {
    if (AppState.styleMode === 'doodle') return downloadDoodle();
    if (!confirmScanCheckBeforeExport()) return;
    const size = parseInt(document.getElementById('export-size').value, 10);
    const format = document.getElementById('export-format').value;
    const content = getQRContentString();

    const tempQR = new QRCodeStyling({
        ...AppState.qrOptions,
        width: size,
        height: size
    });

    tempQR.download({
        name: `qrcode_${Date.now()}`,
        extension: format
    });

    saveToHistory('產生 QR 碼', content);
    showToast(`已成功下載 ${size}x${size} ${format.toUpperCase()} 檔案！`);
}

async function copyQRImageToClipboard() {
    if (AppState.styleMode === 'doodle') return copyDoodleToClipboard();
    if (!confirmScanCheckBeforeExport()) return;
    try {
        // qr-code-styling's getRawData() keeps returning the first image it rendered,
        // so render a fresh instance from the current options (same as downloadCurrentQR)
        const blob = await new QRCodeStyling({ ...AppState.qrOptions }).getRawData('png');
        if (blob && navigator.clipboard && navigator.clipboard.write) {
            await navigator.clipboard.write([
                new ClipboardItem({ 'image/png': blob })
            ]);
            showToast('已將 QR Code 圖片複製到剪貼簿！');
        } else {
            showToast('您的瀏覽器不支援直接複製圖片，請使用下載按鈕');
        }
    } catch (e) {
        console.error(e);
        showToast('複製失敗，請使用下載按鈕');
    }
}

// =========================================================================
// TAB 2: IMAGE TO QR CODE (Cloud Upload Service)
// =========================================================================
let selectedImageFile = null;

function handleImageToQRFile(e) {
    const file = e.target.files[0];
    if (!file) return;
    selectedImageFile = file;

    const reader = new FileReader();
    reader.onload = function(evt) {
        document.getElementById('img-upload-placeholder').classList.add('hidden');
        const previewTag = document.getElementById('img-preview-tag');
        previewTag.src = evt.target.result;
        document.getElementById('img-meta-info').textContent = `${file.name} (${(file.size / 1024).toFixed(1)} KB)`;
        document.getElementById('img-selected-preview').classList.remove('hidden');
    };
    reader.readAsDataURL(file);
}

const IMAGE_UPLOAD_MAX_BYTES = 10 * 1024 * 1024;
const IMAGE_UPLOAD_EXPIRE_SECONDS = 172800; // 48 hours (tmpfiles.org maximum)

// Uploads a file to tmpfiles.org and returns the link to share.
// tmpfiles.org is the only free, no-login host we found that browsers may call (CORS).
// Files are deleted after `expireSeconds`; 172800 (48 h) is the longest it allows.
// The returned URL is the file's page, which shows the image and a download button.
// (Since 2026-12 the old ".../dl/<id>/<name>" form only redirects to that page, and the
// real direct links on it are signed and expire within minutes, so they cannot go in a QR.)
// Also called by scripts/check-services.mjs, which watches that the service still works.
async function uploadImageToTmpfiles(file, expireSeconds = IMAGE_UPLOAD_EXPIRE_SECONDS) {
    let lastError = null;
    for (let attempt = 1; attempt <= 2; attempt++) {
        try {
            const formData = new FormData();
            formData.append('file', file);
            formData.append('expire', String(expireSeconds));
            const res = await fetchWithTimeout('https://tmpfiles.org/api/v1/upload', {
                method: 'POST',
                body: formData
            }, 30000);
            const json = await res.json();
            if (json.status === 'success' && json.data && json.data.url) {
                return json.data.url;
            }
            lastError = new Error(json.message || `HTTP ${res.status}`);
        } catch (e) {
            lastError = e;
            console.warn(`Tmpfiles upload attempt ${attempt} failed`, e);
        }
    }
    throw lastError || new Error('上傳失敗');
}

async function uploadImageToCloudAndGenerateQR() {
    if (!selectedImageFile) {
        showToast('請先選擇或拖曳一張圖片！');
        return;
    }

    const btn = document.getElementById('btn-upload-to-cloud');
    const status = document.getElementById('img-upload-status');
    const resultBox = document.getElementById('img-qr-result-box');

    btn.disabled = true;
    status.classList.remove('hidden');
    status.textContent = '正在上傳至雲端圖片空間，請稍候...';

    try {
        if (selectedImageFile.size > IMAGE_UPLOAD_MAX_BYTES) {
            throw new Error('圖片超過 10MB 上限，請壓縮後再上傳');
        }

        const uploadedUrl = await uploadImageToTmpfiles(selectedImageFile);

        const expiresAt = new Date(Date.now() + IMAGE_UPLOAD_EXPIRE_SECONDS * 1000);
        const expiresText = expiresAt.toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
        const expireNote = document.getElementById('img-expire-note');
        if (expireNote) {
            expireNote.textContent = `⏰ 此為臨時連結，將於 ${expiresText} 自動失效（約 48 小時）。請勿印製或長期張貼；需要長期使用請改用 Google 雲端硬碟分享連結。`;
        }

        AppState.uploadedImageUrl = uploadedUrl;
        document.getElementById('img-direct-url').value = uploadedUrl;
        document.getElementById('img-open-link').href = uploadedUrl;

        const qrWrapper = document.getElementById('img-qr-canvas-wrapper');
        qrWrapper.innerHTML = '';
        AppState.imgQRInstance = new QRCodeStyling({
            width: 220,
            height: 220,
            type: 'svg',
            data: toQrData(uploadedUrl),
            dotsOptions: {
                color: '#1c1917',
                type: 'rounded'
            },
            cornersSquareOptions: {
                color: '#1c1917',
                type: 'extra-rounded'
            },
            cornersDotOptions: {
                color: '#1c1917',
                type: 'dot'
            },
            backgroundOptions: {
                color: '#ffffff'
            }
        });
        AppState.imgQRInstance.append(qrWrapper);

        resultBox.classList.remove('hidden');
        status.textContent = '✅ 上傳成功！QR Code 已生成（連結 48 小時後失效）';
        saveToHistory('圖片轉 QR', uploadedUrl);
        showToast('圖片上傳成功！已產生專屬 QR Code');
    } catch (err) {
        console.error(err);
        const isNetworkError = !err || err.name === 'TypeError' || err.name === 'AbortError';
        status.textContent = '❌ 上傳失敗：' + (isNetworkError
            ? '網路連線失敗或圖片空間暫時無法使用，請稍後再試。'
            : err.message);
        showToast('圖片上傳失敗，未產生 QR Code');
    } finally {
        btn.disabled = false;
    }
}

function copyImgUrl() {
    const url = document.getElementById('img-direct-url').value;
    navigator.clipboard.writeText(url);
    showToast('已複製圖片網址！');
}

function downloadImgQR() {
    if (!AppState.imgQRInstance) return;
    AppState.imgQRInstance.download({
        name: `image_qr_${Date.now()}`,
        extension: 'png'
    });
    showToast('已下載圖片 QR Code');
}

// =========================================================================
// TAB 3: SCANNER & DECODER LOGIC
// =========================================================================
function initScannerSettings() {
    // Restore sound icon state
    updateSoundUI();
    
    // Restore auto open preference
    const autoOpenCheckbox = document.getElementById('pref-auto-open-url');
    if (autoOpenCheckbox) {
        autoOpenCheckbox.checked = AppState.autoOpenUrl;
    }
}

function setScannerMode(mode) {
    const cameraBox = document.getElementById('scanner-camera-box');
    const fileBox = document.getElementById('scanner-file-box');
    const btnCam = document.getElementById('btn-scan-camera');
    const btnFile = document.getElementById('btn-scan-file');

    if (mode === 'camera') {
        cameraBox.classList.remove('hidden');
        fileBox.classList.add('hidden');
        btnCam.className = 'btn-sun px-5 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center gap-2';
        btnFile.className = 'px-5 py-2.5 rounded-xl dark:bg-stone-900 bg-white border dark:border-stone-800 border-stone-200 hover:border-stone-400 dark:text-stone-300 text-stone-700 font-semibold text-sm shadow-sm transition-all flex items-center gap-2';
        if (!AppState.isCameraRunning) {
            startCameraScanning();
        }
    } else {
        cameraBox.classList.add('hidden');
        fileBox.classList.remove('hidden');
        btnFile.className = 'btn-sun px-5 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center gap-2';
        btnCam.className = 'px-5 py-2.5 rounded-xl dark:bg-stone-900 bg-white border dark:border-stone-800 border-stone-200 hover:border-stone-400 dark:text-stone-300 text-stone-700 font-semibold text-sm shadow-sm transition-all flex items-center gap-2';
        if (AppState.isCameraRunning) stopCameraScanning();
    }
}

async function autoStartCamera() {
    try {
        await startCameraScanning();
    } catch (err) {
        console.log('Auto-start camera requires user interaction or permission:', err);
        const subtitle = document.getElementById('camera-inactive-subtitle');
        if (subtitle) {
            subtitle.textContent = '首次使用請點擊按鈕開啟相機並允許存取權限';
        }
    }
}

async function toggleCameraScanning() {
    if (AppState.isCameraRunning) {
        stopCameraScanning();
    } else {
        await startCameraScanning();
    }
}

async function startCameraScanning() {
    const videoElem = document.getElementById('scanner-video');
    const btnToggle = document.getElementById('btn-toggle-camera');
    const inactiveView = document.getElementById('camera-inactive-view');
    const deviceSelect = document.getElementById('camera-device-select');
    const inactiveSubtitle = document.getElementById('camera-inactive-subtitle');

    try {
        // Explicit video element setup for mobile browsers
        videoElem.setAttribute('autoplay', 'true');
        videoElem.setAttribute('muted', 'true');
        videoElem.setAttribute('playsinline', 'true');
        videoElem.setAttribute('webkit-playsinline', 'true');
        videoElem.muted = true;

        // 1. Determine constraints (specific device ID or facingMode environment)
        let stream;
        let constraints;

        if (AppState.selectedDeviceId) {
            constraints = {
                audio: false,
                video: {
                    deviceId: { exact: AppState.selectedDeviceId },
                    width: { ideal: 1920 },
                    height: { ideal: 1080 }
                }
            };
        } else {
            constraints = {
                audio: false,
                video: {
                    facingMode: { ideal: AppState.currentFacingMode || "environment" },
                    width: { ideal: 1920 },
                    height: { ideal: 1080 }
                }
            };
        }

        try {
            stream = await navigator.mediaDevices.getUserMedia(constraints);
        } catch (errConstraint) {
            console.warn('Ideal constraints failed, fallback to basic video', errConstraint);
            stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        }

        AppState.cameraStream = stream;
        videoElem.srcObject = stream;
        
        try {
            await videoElem.play();
        } catch (e) {
            console.warn('Video play error:', e);
        }

        // 2. Continuous autofocus / exposure, then start the decode loop
        await tuneCameraTrack(stream.getVideoTracks()[0]);
        startDecoding(stream, videoElem); // not awaited: first run may download the WASM decoder

        inactiveView.classList.add('hidden');
        btnToggle.textContent = '暫停鏡頭';
        btnToggle.classList.replace('btn-sun', 'btn-ink');
        AppState.isCameraRunning = true;

        // 3. Inspect video track capabilities (torch / zoom buttons)
        updateCameraCapabilityButtons(stream.getVideoTracks()[0]);

        // 4. Populate device select with real device labels now that permission is active
        try {
            const devices = await navigator.mediaDevices.enumerateDevices();
            const videoDevices = devices.filter(d => d.kind === 'videoinput');
            const activeTrack = stream.getVideoTracks()[0];
            const activeSettings = activeTrack ? activeTrack.getSettings() : {};

            deviceSelect.innerHTML = '';
            videoDevices.forEach((device, index) => {
                const option = document.createElement('option');
                option.value = device.deviceId;
                let label = device.label;
                if (!label) {
                    label = index === 0 ? '後置主鏡頭' : `攝影鏡頭 ${index + 1}`;
                }
                option.text = label;
                if (activeSettings.deviceId && device.deviceId === activeSettings.deviceId) {
                    option.selected = true;
                    AppState.selectedDeviceId = device.deviceId;
                }
                deviceSelect.appendChild(option);
            });
        } catch(e) {
            console.warn('Enumerate devices error:', e);
        }

        showToast('相機已啟動，將 QR Code 對準框內即可自動掃描');
    } catch (err) {
        console.error('Camera scanning error:', err);
        if (inactiveSubtitle) {
            if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
                inactiveSubtitle.textContent = '⚠️ 相機權限未開啟。請在瀏覽器網址列設定允許相機權限後再試。';
            } else if (err.name === 'NotFoundError' || err.name === 'OverconstrainedError') {
                inactiveSubtitle.textContent = '找不到可用的相機裝置。若此裝置沒有鏡頭，請改用「圖片上傳 / 剪貼簿貼上」。';
            } else {
                inactiveSubtitle.textContent = '無法存取相機：' + (err.message || '請確認裝置相機運作正常');
            }
        }
        showToast('無法開啟相機：' + (err.message || '請確認授權相機權限'));
        stopCameraScanning();
    }
}

// ===== Scanner engine: native BarcodeDetector → zxing-cpp WASM → ZXing JS (last resort) =====
const ZXING_WASM_URL = 'vendor/zxing_reader.wasm?v=8451d7fe72';
const SCAN_FORMATS = ['qr_code', 'data_matrix', 'aztec', 'ean_13', 'ean_8', 'code_128'];

// Libraries that are only needed occasionally are loaded on first use
// (sw.js still precaches them, so they also work offline).
const LAZY_SCRIPTS = {
    zxing: 'vendor/zxing-library.min.js?v=3ede94153f',
    jszip: 'vendor/jszip.min.js?v=acc7e41455',
    doodle: 'vendor/doodle-qr.js?v=b321bce54e'
};
const lazyScriptPromises = {};

function loadScriptOnce(src) {
    if (!lazyScriptPromises[src]) {
        lazyScriptPromises[src] = new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = src;
            script.async = true;
            script.onload = () => resolve();
            script.onerror = () => {
                delete lazyScriptPromises[src]; // allow a retry once the network is back
                script.remove();
                reject(new Error('無法載入 ' + src.split('?')[0]));
            };
            document.head.appendChild(script);
        });
    }
    return lazyScriptPromises[src];
}

// 3. Last-resort decoder: ZXing JS, only when neither native BarcodeDetector nor WASM is usable
async function getZXingReader() {
    if (AppState.codeReader) return AppState.codeReader;
    await loadScriptOnce(LAZY_SCRIPTS.zxing);
    const hints = new Map();
    hints.set(ZXing.DecodeHintType.POSSIBLE_FORMATS, [
        ZXing.BarcodeFormat.QR_CODE,
        ZXing.BarcodeFormat.DATA_MATRIX,
        ZXing.BarcodeFormat.AZTEC,
        ZXing.BarcodeFormat.EAN_13,
        ZXing.BarcodeFormat.EAN_8,
        ZXing.BarcodeFormat.CODE_128
    ]);
    hints.set(ZXing.DecodeHintType.TRY_HARDER, true);
    AppState.codeReader = new ZXing.BrowserMultiFormatReader(hints);
    return AppState.codeReader;
}

async function getBarcodeDetector() {
    if (AppState.barcodeDetector) return AppState.barcodeDetector;

    // 1. Native BarcodeDetector (Android Chrome: Google ML Kit, same engine family as the system camera)
    if ('BarcodeDetector' in window) {
        try {
            const supported = await window.BarcodeDetector.getSupportedFormats();
            if (supported && supported.includes('qr_code')) {
                AppState.barcodeDetector = new window.BarcodeDetector({
                    formats: SCAN_FORMATS.filter(f => supported.includes(f))
                });
                AppState.detectorKind = 'native';
                return AppState.barcodeDetector;
            }
        } catch (e) {
            console.warn('Native BarcodeDetector unavailable:', e);
        }
    }

    // 2. zxing-cpp WebAssembly ponyfill (iOS Safari, Firefox, desktop Chrome on Windows)
    const api = window.BarcodeDetectionAPI;
    if (api && api.BarcodeDetector) {
        try {
            if (api.prepareZXingModule) {
                // Load the WASM decoder from this site (cached by sw.js for offline use)
                // instead of the jsDelivr CDN.
                await api.prepareZXingModule({
                    overrides: {
                        locateFile: (file, prefix) => file.endsWith('.wasm')
                            ? new URL(ZXING_WASM_URL, location.href).href
                            : prefix + file
                    },
                    fireImmediately: true
                });
            }
            AppState.barcodeDetector = new api.BarcodeDetector({ formats: SCAN_FORMATS });
            AppState.detectorKind = 'wasm';
            return AppState.barcodeDetector;
        } catch (e) {
            console.warn('WASM BarcodeDetector unavailable:', e);
        }
    }
    return null;
}

async function startDecoding(stream, videoElem) {
    const token = ++AppState.scanLoopToken;
    let detector = null;
    try {
        detector = await getBarcodeDetector();
    } catch (e) {
        console.warn('Detector init error:', e);
    }
    if (token !== AppState.scanLoopToken) return; // camera stopped / switched meanwhile

    if (!detector) {
        // 3. Last resort: ZXing JS (WASM unavailable / very old browser)
        AppState.detectorKind = null;
        let codeReader;
        try {
            codeReader = await getZXingReader();
        } catch (e) {
            console.warn('ZXing JS load error:', e);
            showToast('掃描引擎載入失敗，請檢查網路連線後重新開啟相機');
            return;
        }
        if (token !== AppState.scanLoopToken) return;
        Promise.resolve(codeReader.decodeFromStream(stream, videoElem, (result) => {
            if (result) onScanResult(result);
        })).catch(e => console.warn('ZXing stream decode error:', e));
        return;
    }
    runDetectorLoop(detector, videoElem, token);
}

function runDetectorLoop(detector, videoElem, token) {
    // Two canvases so we don't reallocate on every frame
    const fullCanvas = document.createElement('canvas');
    const cropCanvas = document.createElement('canvas');
    const fullCtx = fullCanvas.getContext('2d', { willReadFrequently: true });
    const cropCtx = cropCanvas.getContext('2d', { willReadFrequently: true });
    let pass = 0;

    const tick = async () => {
        if (token !== AppState.scanLoopToken) return;
        const vw = videoElem.videoWidth;
        const vh = videoElem.videoHeight;
        if (vw && vh && videoElem.readyState >= 2) {
            try {
                // Alternate between the whole frame and an enlarged centre crop
                // (the area inside the on-screen frame), so both large codes and
                // small / distant table stickers get a good chance.
                let canvas, ctx, sx = 0, sy = 0, sw = vw, sh = vh, scale = 1;
                if (pass % 2 === 1) {
                    const side = Math.round(Math.min(vw, vh) * 0.7);
                    sx = Math.round((vw - side) / 2);
                    sy = Math.round((vh - side) / 2);
                    sw = sh = side;
                    scale = side < 960 ? 960 / side : 1;
                    canvas = cropCanvas; ctx = cropCtx;
                } else {
                    const longSide = Math.max(vw, vh);
                    scale = longSide > 1920 ? 1920 / longSide : 1;
                    canvas = fullCanvas; ctx = fullCtx;
                }
                pass++;

                const dw = Math.round(sw * scale);
                const dh = Math.round(sh * scale);
                if (canvas.width !== dw || canvas.height !== dh) {
                    canvas.width = dw;
                    canvas.height = dh;
                }
                ctx.drawImage(videoElem, sx, sy, sw, sh, 0, 0, dw, dh);

                const codes = await detector.detect(canvas);
                if (token !== AppState.scanLoopToken) return;
                if (codes && codes.length && codes[0].rawValue) {
                    onScanResult(codes[0].rawValue);
                }
            } catch (e) {
                // A single failed frame is harmless; keep scanning
            }
        }
        setTimeout(tick, 60);
    };
    tick();
}

async function tuneCameraTrack(track) {
    if (!track || !track.getCapabilities) return;
    try {
        const caps = track.getCapabilities();
        const adv = {};
        if (Array.isArray(caps.focusMode) && caps.focusMode.includes('continuous')) adv.focusMode = 'continuous';
        if (Array.isArray(caps.exposureMode) && caps.exposureMode.includes('continuous')) adv.exposureMode = 'continuous';
        if (Array.isArray(caps.whiteBalanceMode) && caps.whiteBalanceMode.includes('continuous')) adv.whiteBalanceMode = 'continuous';
        if (Object.keys(adv).length) {
            await track.applyConstraints({ advanced: [adv] });
        }
    } catch (e) {
        console.warn('Camera tuning (focus/exposure) not applied:', e);
    }
}

function getZoomSteps(caps) {
    const min = caps.zoom.min || 1;
    const max = caps.zoom.max || 1;
    return [1, 2, 3]
        .map(z => Math.min(Math.max(z, min), max))
        .filter((z, i, arr) => arr.indexOf(z) === i);
}

function updateCameraCapabilityButtons(track) {
    let caps = {};
    try {
        caps = (track && track.getCapabilities) ? track.getCapabilities() : {};
    } catch (e) {}

    const torchBtn = document.getElementById('btn-torch-toggle');
    if (torchBtn) {
        AppState.isTorchOn = false;
        torchBtn.classList.remove('bg-amber-500', 'text-stone-950');
        torchBtn.classList.add('dark:bg-stone-800', 'bg-stone-100', 'text-stone-700', 'dark:text-stone-300');
        torchBtn.classList.toggle('hidden', !caps.torch);
        torchBtn.classList.toggle('flex', !!caps.torch);
    }

    const zoomBtn = document.getElementById('btn-zoom-toggle');
    const zoomLabel = document.getElementById('zoom-level-label');
    const canZoom = !!(caps.zoom && getZoomSteps(caps).length > 1);
    AppState.zoomLevel = 1;
    if (zoomLabel) zoomLabel.textContent = '1x';
    if (zoomBtn) {
        zoomBtn.classList.toggle('hidden', !canZoom);
        zoomBtn.classList.toggle('flex', canZoom);
    }
}

async function toggleZoom() {
    if (!AppState.cameraStream) return;
    const track = AppState.cameraStream.getVideoTracks()[0];
    if (!track || !track.getCapabilities) return;
    const caps = track.getCapabilities();
    if (!caps.zoom) {
        showToast('此鏡頭不支援數位變焦');
        return;
    }
    const steps = getZoomSteps(caps);
    const idx = steps.indexOf(AppState.zoomLevel);
    const next = steps[(idx + 1) % steps.length];
    try {
        await track.applyConstraints({ advanced: [{ zoom: next }] });
        AppState.zoomLevel = next;
        const zoomLabel = document.getElementById('zoom-level-label');
        if (zoomLabel) zoomLabel.textContent = (Math.round(next * 10) / 10) + 'x';
        showToast(`變焦 ${Math.round(next * 10) / 10}x（QR Code 太小或太近對不到焦時使用）`);
    } catch (e) {
        console.warn('Zoom constraint error:', e);
        showToast('切換變焦失敗');
    }
}

async function switchCameraDevice() {
    if (!AppState.isCameraRunning) return;
    const videoElem = document.getElementById('scanner-video');
    const deviceSelect = document.getElementById('camera-device-select');
    const selectedDeviceId = deviceSelect.value;
    if (!selectedDeviceId) return;

    AppState.selectedDeviceId = selectedDeviceId;

    try {
        if (AppState.cameraStream) {
            AppState.cameraStream.getTracks().forEach(track => track.stop());
            AppState.cameraStream = null;
        }
        if (AppState.codeReader) {
            AppState.codeReader.reset();
        }

        videoElem.setAttribute('autoplay', 'true');
        videoElem.setAttribute('muted', 'true');
        videoElem.setAttribute('playsinline', 'true');
        videoElem.setAttribute('webkit-playsinline', 'true');
        videoElem.muted = true;

        AppState.scanLoopToken++;
        AppState.zoomLevel = 1;
        const stream = await navigator.mediaDevices.getUserMedia({
            audio: false,
            video: {
                deviceId: { exact: selectedDeviceId },
                width: { ideal: 1920 },
                height: { ideal: 1080 }
            }
        });

        AppState.cameraStream = stream;
        videoElem.srcObject = stream;
        try {
            await videoElem.play();
        } catch(e) {}

        await tuneCameraTrack(stream.getVideoTracks()[0]);
        startDecoding(stream, videoElem); // not awaited: first run may download the WASM decoder

        // Check torch / zoom for new camera
        updateCameraCapabilityButtons(stream.getVideoTracks()[0]);

        showToast('已切換攝影鏡頭');
    } catch (err) {
        console.error('Switch camera error:', err);
        showToast('切換鏡頭失敗：' + (err.message || ''));
    }
}

async function flipCamera() {
    const deviceSelect = document.getElementById('camera-device-select');
    if (deviceSelect && deviceSelect.options.length > 1) {
        let nextIndex = (deviceSelect.selectedIndex + 1) % deviceSelect.options.length;
        deviceSelect.selectedIndex = nextIndex;
        AppState.selectedDeviceId = deviceSelect.value;
        await switchCameraDevice();
    } else {
        AppState.currentFacingMode = (AppState.currentFacingMode === 'user') ? 'environment' : 'user';
        AppState.selectedDeviceId = null;
        if (AppState.isCameraRunning) {
            stopCameraScanning();
        }
        await startCameraScanning();
    }
}

async function toggleTorch() {
    if (!AppState.cameraStream) return;
    const track = AppState.cameraStream.getVideoTracks()[0];
    if (!track) return;
    const capabilities = (track.getCapabilities) ? track.getCapabilities() : {};
    if (!capabilities.torch) {
        showToast('此鏡頭不支援手電筒補光');
        return;
    }

    AppState.isTorchOn = !AppState.isTorchOn;
    try {
        await track.applyConstraints({
            advanced: [{ torch: AppState.isTorchOn }]
        });
        const torchBtn = document.getElementById('btn-torch-toggle');
        if (torchBtn) {
            if (AppState.isTorchOn) {
                torchBtn.classList.add('bg-amber-500', 'text-stone-950');
                torchBtn.classList.remove('dark:bg-stone-800', 'bg-stone-100', 'text-stone-700', 'dark:text-stone-300');
            } else {
                torchBtn.classList.remove('bg-amber-500', 'text-stone-950');
                torchBtn.classList.add('dark:bg-stone-800', 'bg-stone-100', 'text-stone-700', 'dark:text-stone-300');
            }
        }
        showToast(AppState.isTorchOn ? '補光燈已開啟' : '補光燈已關閉');
    } catch (e) {
        console.warn('Torch constraint error:', e);
        showToast('切換補光燈失敗');
    }
}

function toggleSound() {
    AppState.soundEnabled = !AppState.soundEnabled;
    localStorage.setItem('qr_sound_enabled', AppState.soundEnabled);
    updateSoundUI();
    if (AppState.soundEnabled) {
        playBeep();
        showToast('掃描提示音已開啟');
    } else {
        showToast('掃描提示音已靜音');
    }
}

function updateSoundUI() {
    const iconOn = document.getElementById('sound-icon-on');
    const iconOff = document.getElementById('sound-icon-off');
    if (iconOn && iconOff) {
        if (AppState.soundEnabled) {
            iconOn.classList.remove('hidden');
            iconOff.classList.add('hidden');
        } else {
            iconOn.classList.add('hidden');
            iconOff.classList.remove('hidden');
        }
    }
}

function playBeep() {
    if (!AppState.soundEnabled) return;
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1400, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1800, ctx.currentTime + 0.08);
        gain.gain.setValueAtTime(0.25, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.11);
    } catch(e) {
        console.warn('Audio beep error:', e);
    }
}

function triggerScanVisualEffect() {
    const frame = document.getElementById('scanner-frame-box');
    if (frame) {
        frame.classList.add('scan-success-anim');
        setTimeout(() => frame.classList.remove('scan-success-anim'), 700);
    }
}

function stopCameraScanning() {
    if (AppState.isTorchOn && AppState.cameraStream) {
        try {
            const track = AppState.cameraStream.getVideoTracks()[0];
            if (track) track.applyConstraints({ advanced: [{ torch: false }] });
        } catch(e) {}
        AppState.isTorchOn = false;
        const torchBtn = document.getElementById('btn-torch-toggle');
        if (torchBtn) {
            torchBtn.classList.remove('bg-amber-500', 'text-stone-950');
            torchBtn.classList.add('dark:bg-stone-800', 'bg-stone-100', 'text-stone-700', 'dark:text-stone-300');
        }
    }

    AppState.scanLoopToken++; // stops the BarcodeDetector loop
    AppState.zoomLevel = 1;
    const zoomBtn = document.getElementById('btn-zoom-toggle');
    if (zoomBtn) {
        zoomBtn.classList.add('hidden');
        zoomBtn.classList.remove('flex');
    }

    if (AppState.cameraStream) {
        AppState.cameraStream.getTracks().forEach(track => track.stop());
        AppState.cameraStream = null;
    }
    if (AppState.codeReader) {
        AppState.codeReader.reset();
    }
    const videoElem = document.getElementById('scanner-video');
    if (videoElem) {
        videoElem.srcObject = null;
    }
    AppState.isCameraRunning = false;
    document.getElementById('camera-inactive-view').classList.remove('hidden');
    const btnToggle = document.getElementById('btn-toggle-camera');
    btnToggle.textContent = '開啟鏡頭';
    btnToggle.classList.replace('btn-ink', 'btn-sun');
}

function onScanResult(result) {
    if (!result) return;
    const text = (typeof result === 'string') ? result : result.getText();
    if (!text) return;
    const now = Date.now();

    // Prevent spamming history and vibration on every single video frame
    if (text === AppState.lastScannedText && (now - AppState.lastScannedTime < 3500)) {
        return;
    }
    if (now - AppState.lastScannedTime < 1200) {
        return;
    }

    AppState.lastScannedText = text;
    AppState.lastScannedTime = now;
    handleScanSuccess(text);
}

function handleDecodeFile(e) {
    const file = e.target.files[0];
    if (!file) return;
    decodeImageFile(file);
}

function setupClipboardPasteListener() {
    window.addEventListener('paste', (e) => {
        const items = (e.clipboardData || e.originalEvent.clipboardData).items;
        for (let index in items) {
            const item = items[index];
            if (item.kind === 'file' && item.type.includes('image')) {
                const blob = item.getAsFile();
                switchTab('scanner');
                setScannerMode('file');
                decodeImageFile(blob);
                showToast('已接收到剪貼簿截圖，正在解碼...');
                break;
            }
        }
    });
}

function decodeImageFile(file) {
    const reader = new FileReader();
    reader.onload = function(event) {
        const img = new Image();
        img.onload = async function() {
            // Try the stronger detector first (native / zxing-cpp WASM)
            try {
                const detector = await getBarcodeDetector();
                if (detector) {
                    const codes = await detector.detect(img);
                    if (codes && codes.length && codes[0].rawValue) {
                        handleScanSuccess(codes[0].rawValue);
                        return;
                    }
                }
            } catch (e) {
                console.warn('BarcodeDetector image decode failed, falling back to ZXing JS:', e);
            }

            let codeReader;
            try {
                codeReader = await getZXingReader();
            } catch (e) {
                console.error('ZXing JS load error:', e);
                showToast('未在此圖片中辨識出 QR Code，請確認圖片清晰度');
                return;
            }

            codeReader.decodeFromImage(img)
                .then(result => {
                    handleScanSuccess(result.getText());
                })
                .catch(err => {
                    console.error('Decode failed', err);
                    showToast('未在此圖片中辨識出 QR Code，請確認圖片清晰度');
                });
        };
        img.src = event.target.result;
    };
    reader.readAsDataURL(file);
}

// Flags URL tricks commonly used in phishing QR codes
function inspectScannedUrl(text) {
    let url;
    try {
        url = new URL(text);
    } catch (e) {
        return { host: '', warning: '網址格式異常' };
    }
    const host = url.hostname;
    let warning = '';
    if (url.username || url.password) {
        warning = '網址含有帳號密碼（@）偽裝';
    } else if (/(^|\.)xn--/i.test(host)) {
        warning = '網域使用特殊字元（可能是相似字偽裝）';
    } else if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.startsWith('[')) {
        warning = '直接使用 IP 位址而非網域';
    } else if (url.protocol === 'http:') {
        warning = '未加密連線（http）';
    }
    return { host, warning };
}

function showDecodedUrlHost(check) {
    const box = document.getElementById('decoded-url-host-box');
    if (!box) return;
    if (!check || !check.host) {
        box.classList.add('hidden');
        box.classList.remove('flex');
        return;
    }
    document.getElementById('decoded-url-host').textContent = check.host;
    const warn = document.getElementById('decoded-url-warning');
    warn.textContent = check.warning ? `⚠️ ${check.warning}` : '';
    warn.classList.toggle('hidden', !check.warning);
    box.className = 'px-3.5 py-2.5 rounded-xl text-xs border flex flex-wrap items-center gap-2 ' + (check.warning
        ? 'bg-amber-500/10 border-amber-500/40 text-amber-700 dark:text-amber-300'
        : 'bg-brand-500/10 border-brand-500/30 text-brand-700 dark:text-brand-300');
}

// =========================================================================
// QR CONTENT FORMATS: escaping for the generator, parsing for the scanner
// =========================================================================

// qr-code-styling 1.6.0-rc.1 keeps only the low byte of each character
// (charCode & 0xff), so 中文 and other non-ASCII text produced unreadable QR codes.
// Hand it the UTF-8 bytes as a "binary string" instead; every decoder reads
// these as UTF-8. Re-check this if qr-code-styling is upgraded.
function toQrData(text) {
    const str = String(text);
    if (!/[^\x00-\x7f]/.test(str)) return str;
    let bytes = '';
    for (const byte of new TextEncoder().encode(str)) {
        bytes += String.fromCharCode(byte);
    }
    return bytes;
}

// WIFI: / MECARD: / MATMSG: field values must backslash-escape \ ; , " :
function escapeQrFieldValue(value) {
    return String(value).replace(/([\\;,":])/g, '\\$1');
}

// vCard 3.0 text values (RFC 2426 section 5): escape \ , ; and line breaks
function escapeVCardText(value) {
    return String(value)
        .replace(/\\/g, '\\\\')
        .replace(/\r\n|\r|\n/g, '\\n')
        .replace(/([,;])/g, '\\$1');
}

function singleLine(value) {
    return String(value || '').replace(/[\r\n]+/g, ' ').trim();
}

function buildWifiPayload({ ssid, password, encryption, hidden }) {
    let payload = `WIFI:S:${escapeQrFieldValue(ssid)};T:${encryption};`;
    if (encryption !== 'nopass') {
        payload += `P:${escapeQrFieldValue(password)};`;
    }
    if (hidden) {
        payload += 'H:true;';
    }
    return payload + ';';
}

function buildVCard({ name, title, org, phone, email, url, phones, emails, urls }) {
    const lines = ['BEGIN:VCARD', 'VERSION:3.0', `N:${escapeVCardText(name)};;;;`, `FN:${escapeVCardText(name)}`];
    if (org) lines.push(`ORG:${escapeVCardText(org)}`);
    if (title) lines.push(`TITLE:${escapeVCardText(title)}`);
    for (const tel of (phones || [phone])) if (singleLine(tel)) lines.push(`TEL;TYPE=CELL:${singleLine(tel)}`);
    for (const mail of (emails || [email])) if (singleLine(mail)) lines.push(`EMAIL;TYPE=INTERNET:${singleLine(mail)}`);
    for (const link of (urls || [url])) if (singleLine(link)) lines.push(`URL:${singleLine(link)}`);
    lines.push('END:VCARD');
    return lines.join('\r\n');
}

// Split on separators that are not backslash-escaped (escapes are kept)
function splitUnescaped(str, sep) {
    const parts = [];
    let current = '';
    for (let i = 0; i < str.length; i++) {
        const ch = str[i];
        if (ch === '\\' && i + 1 < str.length) {
            current += ch + str[i + 1];
            i++;
        } else if (ch === sep) {
            parts.push(current);
            current = '';
        } else {
            current += ch;
        }
    }
    parts.push(current);
    return parts;
}

function unescapeBackslashes(str) {
    return str.replace(/\\(.)/g, '$1');
}

// "KEY:value;KEY:value;;" bodies used by WIFI:, MECARD: and MATMSG:
function parseFieldList(body) {
    const fields = {};
    for (const part of splitUnescaped(body, ';')) {
        const idx = part.indexOf(':');
        if (idx <= 0) continue;
        const key = part.slice(0, idx).trim().toUpperCase();
        let raw = part.slice(idx + 1);
        // Values that could be mistaken for hex may be wrapped in double quotes
        if (raw.length >= 2 && raw.startsWith('"') && raw.endsWith('"') && !raw.endsWith('\\"')) {
            raw = raw.slice(1, -1);
        }
        (fields[key] = fields[key] || []).push(unescapeBackslashes(raw));
    }
    return fields;
}

function safeDecodeURIComponent(str) {
    try {
        return decodeURIComponent(str);
    } catch (e) {
        return str;
    }
}

// Query string without turning "+" into spaces (mailto:/sms: use %20)
function parseQueryString(query) {
    const params = {};
    for (const pair of query.split('&')) {
        if (!pair) continue;
        const idx = pair.indexOf('=');
        const key = safeDecodeURIComponent(idx >= 0 ? pair.slice(0, idx) : pair).toLowerCase();
        params[key] = safeDecodeURIComponent(idx >= 0 ? pair.slice(idx + 1) : '');
    }
    return params;
}

function decodeQuotedPrintable(str) {
    const bytes = [];
    const encoder = new TextEncoder();
    for (let i = 0; i < str.length; i++) {
        if (str[i] === '=' && /^[0-9A-Fa-f]{2}$/.test(str.substr(i + 1, 2))) {
            bytes.push(parseInt(str.substr(i + 1, 2), 16));
            i += 2;
        } else {
            const ch = String.fromCodePoint(str.codePointAt(i));
            bytes.push(...encoder.encode(ch));
            i += ch.length - 1;
        }
    }
    return new TextDecoder().decode(new Uint8Array(bytes));
}

function hasCjk(str) {
    return /[\u3400-\u9fff\uf900-\ufaff]/.test(str);
}

// vCard 2.1 / 3.0 / 4.0 → { name, org, title, phones, emails, urls }
function parseVCard(text) {
    const lines = [];
    for (const line of text.split(/\r\n|\r|\n/)) {
        const last = lines.length - 1;
        if (last >= 0 && /^[ \t]/.test(line)) {
            lines[last] += line.slice(1); // RFC line folding
        } else if (last >= 0 && /=$/.test(lines[last]) && /QUOTED-PRINTABLE/i.test(lines[last])) {
            lines[last] = lines[last].slice(0, -1) + line; // vCard 2.1 soft line break
        } else {
            lines.push(line);
        }
    }

    const props = {};
    for (const line of lines) {
        const idx = line.indexOf(':');
        if (idx <= 0) continue;
        const head = line.slice(0, idx).split(';');
        const name = head[0].replace(/^item\d+\./i, '').toUpperCase();
        let value = line.slice(idx + 1);
        if (head.some(p => /^(ENCODING=)?QUOTED-PRINTABLE$/i.test(p))) {
            value = decodeQuotedPrintable(value);
        }
        (props[name] = props[name] || []).push(value);
    }

    const textValue = (v) => (v == null ? '' : v.replace(/\\[nN]/g, '\n').replace(/\\(.)/g, '$1').trim());
    const components = (v) => splitUnescaped(v || '', ';').map(textValue);

    let name = textValue(props.FN && props.FN[0]);
    if (!name && props.N) {
        const [family = '', given = ''] = components(props.N[0]);
        name = hasCjk(family + given) ? family + given : [given, family].filter(Boolean).join(' ');
    }
    return {
        name,
        org: props.ORG ? components(props.ORG[0]).filter(Boolean).join(' ') : '',
        title: textValue(props.TITLE && props.TITLE[0]),
        phones: (props.TEL || []).map(textValue).filter(Boolean),
        emails: (props.EMAIL || []).map(textValue).filter(Boolean),
        urls: (props.URL || []).map(textValue).filter(Boolean)
    };
}

// MECARD:N:Doe,John;TEL:...;EMAIL:...;; → same shape as parseVCard
function parseMeCard(body) {
    const f = parseFieldList(body);
    const n = (f.N && f.N[0]) || '';
    const [family = '', given = ''] = n.split(',');
    const name = given ? (hasCjk(n) ? family + given : `${given} ${family}`) : n;
    return {
        name: name.trim(),
        org: (f.ORG && f.ORG[0]) || '',
        title: '',
        phones: f.TEL || [],
        emails: f.EMAIL || [],
        urls: f.URL || []
    };
}

const IS_IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

function buildSmsHref(number, body) {
    const num = number.trim();
    if (!body) return `sms:${num}`;
    return `sms:${num}${IS_IOS ? '&' : '?'}body=${encodeURIComponent(body)}`;
}

function buildMailtoHref(to, subject, body) {
    const query = [];
    if (subject) query.push(`subject=${encodeURIComponent(subject)}`);
    if (body) query.push(`body=${encodeURIComponent(body)}`);
    return `mailto:${to.trim()}${query.length ? '?' + query.join('&') : ''}`;
}

const WIFI_ENCRYPTION_LABELS = { WPA: 'WPA / WPA2 / WPA3', WPA2: 'WPA2', WPA3: 'WPA3', SAE: 'WPA3', WEP: 'WEP', NOPASS: '無密碼（開放網路）' };

// One quiet style for every kind: the label text already says what it is.
const DECODE_TAG_CLASS = 'bg-stone-500/15 text-stone-700 dark:text-stone-300';

// Classify a decoded QR string and work out what the result panel shows.
// Returns { kind, label, action?: { href, text, newTab }, details?: [[label, value]], wifi?, contact?, vcfText? }
function parseScannedContent(text) {
    const content = text.trim();
    const lower = content.toLowerCase();

    if (/^https?:\/\//i.test(content)) {
        return { kind: 'url', label: '網址 URL', action: { href: content, text: '前往網址', newTab: true } };
    }

    if (lower.startsWith('wifi:')) {
        const f = parseFieldList(content.slice(5));
        const type = ((f.T && f.T[0]) || '').trim().toUpperCase();
        const password = (f.P && f.P[0]) || '';
        const encryption = type || (password ? 'WPA' : 'NOPASS');
        return {
            kind: 'wifi',
            label: 'WI-FI',
            wifi: {
                ssid: (f.S && f.S[0]) || '',
                password: encryption === 'NOPASS' ? '' : password,
                encryption: WIFI_ENCRYPTION_LABELS[encryption] || encryption,
                hidden: /^true$/i.test((f.H && f.H[0]) || '')
            }
        };
    }

    if (lower.startsWith('tel:')) {
        const number = content.slice(4).trim();
        return { kind: 'tel', label: '電話', action: { href: `tel:${number}`, text: '撥打電話' }, details: [['電話號碼', number]] };
    }

    if (lower.startsWith('smsto:') || lower.startsWith('sms:')) {
        const isSmsTo = lower.startsWith('smsto:');
        const rest = content.slice(isSmsTo ? 6 : 4);
        let number = rest;
        let body = '';
        const query = !isSmsTo && rest.match(/^([^?&]*)[?&](.*)$/s);
        if (query) {
            number = query[1];
            body = parseQueryString(query[2]).body || '';
        } else {
            const idx = rest.indexOf(':');
            if (idx >= 0) {
                number = rest.slice(0, idx);
                body = rest.slice(idx + 1);
            }
        }
        number = safeDecodeURIComponent(number.trim());
        const details = [['電話號碼', number]];
        if (body) details.push(['簡訊內容', body]);
        return { kind: 'sms', label: '簡訊', action: { href: buildSmsHref(number, body), text: '傳送簡訊' }, details };
    }

    if (lower.startsWith('mailto:')) {
        const rest = content.slice(7);
        const q = rest.indexOf('?');
        const to = safeDecodeURIComponent(q >= 0 ? rest.slice(0, q) : rest);
        const params = q >= 0 ? parseQueryString(rest.slice(q + 1)) : {};
        const details = [['收件人', to]];
        if (params.subject) details.push(['主旨', params.subject]);
        if (params.body) details.push(['內容', params.body]);
        return { kind: 'email', label: 'Email', action: { href: buildMailtoHref(to, params.subject, params.body), text: '寫信' }, details };
    }

    if (lower.startsWith('matmsg:')) {
        const f = parseFieldList(content.slice(7));
        const to = (f.TO && f.TO[0]) || '';
        const subject = (f.SUB && f.SUB[0]) || '';
        const body = (f.BODY && f.BODY[0]) || '';
        const details = [['收件人', to]];
        if (subject) details.push(['主旨', subject]);
        if (body) details.push(['內容', body]);
        return { kind: 'email', label: 'Email', action: { href: buildMailtoHref(to, subject, body), text: '寫信' }, details };
    }

    if (lower.startsWith('geo:')) {
        const rest = content.slice(4);
        const coords = rest.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/);
        const q = rest.indexOf('?');
        const label = q >= 0 ? (parseQueryString(rest.slice(q + 1)).q || '') : '';
        const lat = coords ? parseFloat(coords[1]) : NaN;
        const lng = coords ? parseFloat(coords[2]) : NaN;
        const validCoords = coords && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && !(lat === 0 && lng === 0 && label);
        if (validCoords || label) {
            const query = label || `${coords[1]},${coords[2]}`;
            const details = [];
            if (validCoords) details.push(['座標', `${coords[1]}, ${coords[2]}`]);
            if (label) details.push(['地點', label]);
            return {
                kind: 'geo',
                label: '地圖位置',
                action: { href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`, text: '開啟地圖', newTab: true },
                details
            };
        }
    }

    const isVCard = lower.startsWith('begin:vcard');
    if (isVCard || lower.startsWith('mecard:')) {
        const contact = isVCard ? parseVCard(content) : parseMeCard(content.slice(7));
        const details = [];
        if (contact.name) details.push(['姓名', contact.name]);
        if (contact.org) details.push(['公司', contact.org]);
        if (contact.title) details.push(['職稱', contact.title]);
        contact.phones.forEach(v => details.push(['電話', v]));
        contact.emails.forEach(v => details.push(['Email', v]));
        contact.urls.forEach(v => details.push(['網站', v]));
        return {
            kind: 'contact',
            label: '聯絡人',
            contact,
            vcfText: isVCard ? content : buildVCard(contact),
            action: { text: '加入聯絡人' },
            details
        };
    }

    return { kind: 'text', label: '文字/條碼' };
}

function vcfFileName(name) {
    const safe = String(name || '').replace(/[\\/:*?"<>|\s]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40);
    return `${safe || 'contact'}.vcf`;
}

function setDecodedAction(parsed) {
    const btn = document.getElementById('btn-open-decoded-url');
    const label = document.getElementById('btn-open-decoded-label');
    if (AppState.decodedBlobUrl) {
        URL.revokeObjectURL(AppState.decodedBlobUrl);
        AppState.decodedBlobUrl = null;
    }
    btn.removeAttribute('download');

    const action = parsed.action;
    if (!action) {
        btn.classList.add('hidden');
        btn.classList.remove('flex');
        btn.href = '#';
        return;
    }

    let href = action.href;
    if (parsed.kind === 'contact') {
        AppState.decodedBlobUrl = URL.createObjectURL(new Blob([parsed.vcfText], { type: 'text/vcard;charset=utf-8' }));
        href = AppState.decodedBlobUrl;
        btn.setAttribute('download', vcfFileName(parsed.contact.name));
    }
    btn.href = href;
    if (action.newTab) {
        btn.target = '_blank';
    } else {
        btn.removeAttribute('target'); // tel:, sms:, mailto: and downloads stay in this tab
    }
    if (label) label.textContent = action.text;
    btn.classList.remove('hidden');
    btn.classList.add('flex');
}

function renderDecodedDetails(details) {
    const box = document.getElementById('decoded-kv-details');
    const list = document.getElementById('decoded-kv-list');
    if (!box || !list) return;
    list.textContent = '';
    if (!details || details.length === 0) {
        box.classList.add('hidden');
        return;
    }
    for (const [name, value] of details) {
        const dt = document.createElement('dt');
        dt.className = 'font-semibold whitespace-nowrap';
        dt.textContent = name;
        const dd = document.createElement('dd');
        dd.className = 'font-mono text-stone-900 dark:text-white break-all whitespace-pre-wrap';
        dd.textContent = value;
        list.append(dt, dd);
    }
    box.classList.remove('hidden');
}

function handleScanSuccess(text) {
    playBeep();
    if (navigator.vibrate) {
        try { navigator.vibrate([60, 40, 60]); } catch(e) {}
    }
    triggerScanVisualEffect();

    const resultBox = document.getElementById('decode-result-box');
    const contentText = document.getElementById('decoded-content-text');
    const timeBadge = document.getElementById('decode-time-badge');
    const openLinkBtn = document.getElementById('btn-open-decoded-url');
    const typeTag = document.getElementById('decode-type-tag');
    const wifiDetails = document.getElementById('decoded-wifi-details');

    contentText.textContent = text;
    timeBadge.textContent = new Date().toLocaleTimeString();
    resultBox.classList.remove('hidden');

    // Detect content type and fill the result panel
    const parsed = parseScannedContent(text);
    typeTag.textContent = parsed.label;
    typeTag.className = 'text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ' + DECODE_TAG_CLASS;
    setDecodedAction(parsed);
    renderDecodedDetails(parsed.details);

    if (parsed.kind === 'wifi' && wifiDetails) {
        const w = parsed.wifi;
        document.getElementById('wifi-parsed-ssid').textContent = w.ssid;
        document.getElementById('wifi-parsed-pass').textContent = w.password || '(無密碼)';
        document.getElementById('wifi-parsed-type').textContent = w.encryption + (w.hidden ? '（隱藏網路）' : '');
        AppState.parsedWifiPass = w.password;
        wifiDetails.classList.remove('hidden');
    } else if (wifiDetails) {
        wifiDetails.classList.add('hidden');
    }

    if (parsed.kind === 'url') {
        const urlCheck = inspectScannedUrl(text);
        showDecodedUrlHost(urlCheck);

        // Auto open URL if preference is on.
        // window.open() outside a tap is blocked as a popup on iOS/Android, so navigate
        // this page instead. Suspicious-looking links are never opened automatically.
        if (AppState.autoOpenUrl) {
            if (urlCheck.warning) {
                showToast('⚠️ 網址可疑，已取消自動前往，請確認網域後再手動開啟');
            } else {
                showToast(`正在前往 ${urlCheck.host} ...`);
                setTimeout(() => {
                    stopCameraScanning();
                    window.location.assign(text);
                }, 800);
            }
        }
    } else {
        showDecodedUrlHost(null);
    }

    saveToHistory('掃描解碼', text);
    showToast('成功解碼 QR Code！');
    resultBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function copyDecodedText() {
    const text = document.getElementById('decoded-content-text').textContent;
    navigator.clipboard.writeText(text);
    showToast('已複製解碼內容！');
}

function copyWifiPassword() {
    if (AppState.parsedWifiPass) {
        navigator.clipboard.writeText(AppState.parsedWifiPass);
        showToast('已複製 Wi-Fi 密碼！');
    } else {
        showToast('此 Wi-Fi 無密碼');
    }
}

function resumeScanningAfterResult() {
    AppState.lastScannedText = '';
    AppState.lastScannedTime = 0;
    const resultBox = document.getElementById('decode-result-box');
    if (resultBox) resultBox.classList.add('hidden');
    if (!AppState.isCameraRunning) {
        startCameraScanning();
    } else {
        showToast('繼續掃描中，請對準 QR Code...');
    }
}

function toggleAutoOpenPref(e) {
    AppState.autoOpenUrl = e.target.checked;
    localStorage.setItem('qr_auto_open', AppState.autoOpenUrl);
    showToast(AppState.autoOpenUrl ? '已開啟：掃描到網址自動前往' : '已關閉自動前往網址');
}

function handleViewportClick(e) {
    if (!AppState.isCameraRunning) {
        startCameraScanning();
    }
}

function sendToGenerator(content) {
    switchTab('generator');
    setQRType(content.startsWith('http') ? 'url' : 'text');
    if (content.startsWith('http')) {
        document.getElementById('field-url').value = content;
    } else {
        document.getElementById('field-text').value = content;
    }
    updateQR();
    showToast('已將內容載入產生器');
}

// =========================================================================
// TAB 4: BATCH GENERATOR LOGIC
// =========================================================================
function loadBatchSample() {
    document.getElementById('batch-input-text').value = 
`https://www.google.com
https://www.youtube.com
https://github.com
WIFI:S:Office_Guest;T:WPA;P:Welcome2026;;
TEL:+886912345678
MEMBER-VIP-888999`;
    showToast('已載入批次範例資料');
}

async function generateBatchQRCodes() {
    const text = document.getElementById('batch-input-text').value.trim();
    if (!text) {
        showToast('請輸入至少一筆資料！');
        return;
    }

    const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    const grid = document.getElementById('batch-results-grid');
    const countSpan = document.getElementById('batch-count');
    const btnZip = document.getElementById('btn-batch-download-zip');

    grid.innerHTML = '';
    AppState.batchItems = [];
    countSpan.textContent = lines.length;

    showToast(`正在批次產生 ${lines.length} 筆 QR Code...`);

    for (let i = 0; i < lines.length; i++) {
        const itemData = lines[i];
        const card = document.createElement('div');
        card.className = 'p-3 dark:bg-stone-900 bg-white rounded-xl border dark:border-stone-800 border-stone-200 flex flex-col items-center justify-between space-y-2 shadow-sm';

        const canvasDiv = document.createElement('div');
        canvasDiv.className = 'p-2 bg-white rounded-lg shadow-sm border border-stone-100';
        card.appendChild(canvasDiv);

        const label = document.createElement('span');
        label.className = 'text-[10px] dark:text-stone-400 text-stone-600 font-mono truncate w-full text-center';
        label.textContent = itemData;
        card.appendChild(label);

        const itemOptions = {
            ...AppState.qrOptions,
            width: 140,
            height: 140,
            data: toQrData(itemData)
        };
        const itemQR = new QRCodeStyling(itemOptions);

        itemQR.append(canvasDiv);

        const btnDownloadSingle = document.createElement('button');
        btnDownloadSingle.className = 'px-2 py-1 dark:bg-stone-800 bg-stone-100 hover:bg-stone-200 dark:hover:bg-stone-700 dark:text-stone-300 text-stone-700 text-[10px] font-medium rounded w-full';
        btnDownloadSingle.textContent = '下載 PNG';
        btnDownloadSingle.onclick = () => {
            itemQR.download({ name: `batch_qr_${i + 1}`, extension: 'png' });
        };
        card.appendChild(btnDownloadSingle);

        grid.appendChild(card);

        AppState.batchItems.push({
            data: itemData,
            options: itemOptions,
            instance: itemQR,
            index: i + 1
        });
    }

    btnZip.disabled = false;
    saveToHistory('批次產生', `${lines.length} 筆 QR Code`);
    showToast(`成功完成 ${lines.length} 筆 QR Code 批次產生！`);
}

async function downloadBatchZip() {
    if (!AppState.batchItems || AppState.batchItems.length === 0) return;
    const btn = document.getElementById('btn-batch-download-zip');
    const prefix = document.getElementById('batch-prefix').value.trim() || 'qrcode';
    const size = parseInt(document.getElementById('batch-size').value, 10);

    btn.disabled = true;
    btn.textContent = '打包中...';

    try {
        await loadScriptOnce(LAZY_SCRIPTS.jszip);
        const zip = new JSZip();
        const folder = zip.folder(prefix);

        for (let item of AppState.batchItems) {
            const tempQR = new QRCodeStyling({
                ...item.options,
                width: size,
                height: size
            });
            const blob = await tempQR.getRawData('png');
            folder.file(`${prefix}_${item.index}.png`, blob);
        }

        const content = await zip.generateAsync({ type: 'blob' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(content);
        a.download = `${prefix}_batch_${Date.now()}.zip`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);

        showToast('ZIP 壓縮包已開始下載！');
    } catch (e) {
        console.error(e);
        showToast('打包 ZIP 發生錯誤');
    } finally {
        btn.disabled = false;
        btn.textContent = '打包下載全部 (ZIP)';
    }
}

// =========================================================================
// TAB 5: HISTORY MANAGEMENT
// =========================================================================
function saveToHistory(action, content) {
    try {
        let list = JSON.parse(localStorage.getItem('qr_app_history') || '[]');
        list.unshift({
            id: Date.now(),
            action: action,
            content: content,
            time: new Date().toLocaleString()
        });
        if (list.length > 30) list = list.slice(0, 30);
        localStorage.setItem('qr_app_history', JSON.stringify(list));
        renderHistoryList();
    } catch (e) {
        console.warn('History localstorage failed', e);
    }
}

// Wi-Fi passwords are shown as dots in the history list so they are not exposed
// at a glance (e.g. when showing the screen to someone). Copy / load keep the original.
function maskSecretsForDisplay(content) {
    if (!/^WIFI:/i.test(content)) return content;
    const fields = splitUnescaped(content.slice(5), ';');
    const masked = fields.map((f) => (/^P:./i.test(f) ? f.slice(0, 2) + '••••••' : f));
    return content.slice(0, 5) + masked.join(';');
}

function renderHistoryList() {
    const container = document.getElementById('history-list');
    if (!container) return;
    let list = [];
    try {
        list = JSON.parse(localStorage.getItem('qr_app_history') || '[]');
        if (!Array.isArray(list)) list = [];
    } catch (e) {
        list = [];
    }

    if (list.length === 0) {
        container.innerHTML = '<div class="text-center py-12 text-stone-500 dark:text-stone-400 text-xs">尚無任何歷史紀錄</div>';
        return;
    }

    container.innerHTML = '';
    list.forEach(item => {
        const row = document.createElement('div');
        row.className = 'p-3.5 dark:bg-stone-900/80 bg-white rounded-2xl border dark:border-stone-800 border-stone-200 shadow-sm flex items-center justify-between gap-3 text-xs';
        // Static markup only: history content comes from scanned QR codes and
        // must never be parsed as HTML (stored XSS). Values are set via textContent.
        row.innerHTML = `
            <div class="flex-1 min-w-0">
                <div class="flex items-center gap-2 mb-1">
                    <span data-role="action" class="px-2 py-0.5 rounded bg-brand-500/20 text-brand-700 dark:text-brand-400 font-semibold text-[10px]"></span>
                    <span data-role="time" class="text-stone-500 dark:text-stone-400 text-[11px] font-mono"></span>
                </div>
                <p data-role="content" class="dark:text-stone-200 text-stone-800 font-mono truncate"></p>
            </div>
            <div class="flex items-center gap-2">
                <button type="button" data-role="copy" class="px-2.5 py-1.5 dark:bg-stone-800 bg-stone-100 hover:bg-stone-200 dark:hover:bg-stone-700 dark:text-stone-300 text-stone-700 rounded-lg">複製</button>
                <button type="button" data-role="load" class="btn-sun px-2.5 py-1.5 font-medium rounded-lg">載入</button>
            </div>
        `;
        const content = String(item && item.content != null ? item.content : '');
        row.querySelector('[data-role="action"]').textContent = String(item && item.action || '');
        row.querySelector('[data-role="time"]').textContent = String(item && item.time || '');
        row.querySelector('[data-role="content"]').textContent = maskSecretsForDisplay(content);
        row.querySelector('[data-role="copy"]').addEventListener('click', () => {
            navigator.clipboard.writeText(content);
            showToast('已複製內容！');
        });
        row.querySelector('[data-role="load"]').addEventListener('click', () => sendToGenerator(content));
        container.appendChild(row);
    });
}

function clearHistory() {
    if (confirm('確定要清空所有本機歷史紀錄嗎？')) {
        localStorage.removeItem('qr_app_history');
        renderHistoryList();
        showToast('已清空歷史紀錄');
    }
}

// Global Toast Notification Helper
let toastHideTimer = null;

function showToast(msg) {
    const toast = document.getElementById('toast-msg');
    const text = document.getElementById('toast-text');
    text.textContent = msg;
    toast.classList.remove('translate-y-20', 'opacity-0');
    toast.classList.add('translate-y-0', 'opacity-100');
    // Restart the countdown so an earlier toast's timer cannot hide this one early
    clearTimeout(toastHideTimer);
    toastHideTimer = setTimeout(() => {
        toastHideTimer = null;
        toast.classList.remove('translate-y-0', 'opacity-100');
        toast.classList.add('translate-y-20', 'opacity-0');
    }, 2500);
}
