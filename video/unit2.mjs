// node video/unit2.mjs <work dir>: films unit 2 (a picture or logo in the middle of a QR code)
import { fileURLToPath } from 'node:url';
import { endCard, openStudio, titleCard } from './studio.mjs';

const SITE = 'https://begin0808.github.io/qrcode/';
const REPO = 'https://github.com/begin0808/qrcode';
const LOGO = fileURLToPath(new URL('../icon-512.png', import.meta.url)); // our own logo, for the upload
const s = await openStudio(process.argv[2], { width: 1600 }); // tall enough for the preview to stay in view
const { page, voice } = s;

// Pictures for the title and end cards come from the site itself
const art = await page.evaluate(async (site, repo) => {
    switchTab('generator');
    setStyleMode('standard');
    const picture = async (text, name) => {
        document.getElementById('field-url').value = text;
        setCenterArt(name);
        const blob = await new QRCodeStyling({ ...AppState.qrOptions, width: 600, height: 600 }).getRawData('png');
        const code = await (await getBarcodeDetector()).detect(await createImageBitmap(blob));
        if (!code[0] || code[0].rawValue !== text) throw new Error(`The code with "${name}" does not read "${text}"`);
        return new Promise((done) => { const r = new FileReader(); r.onload = () => done(r.result); r.readAsDataURL(blob); });
    };
    return { heart: await picture(site, 'heart'), star: await picture(repo, 'star') };
}, SITE, REPO);
await page.reload({ waitUntil: 'networkidle0' });
// The doodle of this address is drawn before the film starts: the search takes seconds and slows the camera down
await page.evaluate((site) => { document.getElementById('field-url').value = site; switchTab('generator'); }, SITE);
await page.waitForFunction((site) => doodleState.shown && doodleState.shown.text === site, { timeout: 40000 }, SITE);
await page.evaluate(() => { document.getElementById('field-url').value = ''; switchTab('scanner'); });
await s.install();
await s.sleep(1200);

const setValue = (id, value) => page.evaluate((i, v) => { const f = document.getElementById(i); f.value = v; f.dispatchEvent(new Event('input', { bubbles: true })); }, id, value);
const checked = () => page.waitForFunction(() => document.getElementById('scan-check-status').dataset.state === 'ok', { timeout: 15000, polling: 50 });
const pick = (name) => `.center-art-btn[data-arg="${name}"]`;
const brand = (name) => `[data-click="setPresetLogo"][data-arg="${name}"]`;
const WORK = [1.4, '#center-art-grid', -208, 62]; // the preview and the pictures side by side
/** Moves a slider's handle with the pointer, in small steps. */
async function slide(id, from, to, step, t, seconds) {
    const place = (value) => page.$eval(`#${id}`, (el, v) => { const r = el.getBoundingClientRect(), knob = r.height; return [r.left + knob / 2 + (r.width - knob) * (v - el.min) / (el.max - el.min), r.top + r.height / 2]; }, value);
    const [x0, y0] = await place(from);
    await s.until(t - 0.6);
    await s.stage('cursor', x0, y0);
    await s.until(t);
    await s.stage('ring', x0, y0);
    const count = Math.round(Math.abs(to - from) / step);
    for (let n = 1; n <= count; n++) {
        const value = from + (to - from) * n / count;
        const [x, y] = await place(value);
        await s.stage('cursor', x, y);
        await setValue(id, String(+value.toFixed(2)));
        await s.until(t + seconds * n / count);
    }
}

await s.stage('cursorShown', false);
await s.stage('card', titleCard(voice, `<img src="${art.heart}">`));
await s.sleep(700);
await s.start();
await s.sleep(500);

await s.line('hello');
await s.stage('card', '');
await s.stage('cursor', 830, 560);
await s.stage('cursorShown', true);

await s.line('open', async ({ at, until }) => {
    await s.click('[data-click="switchTab"][data-arg="generator"]', at('產生與美化'));
    await s.click('#field-url', at('網址'));
    await until(at('左邊'));
    await page.evaluate((site) => { document.getElementById('field-url').value = site; }, SITE);
});

await s.line('jump', async ({ at, until }) => {
    await until(at('想在'));
    await s.zoom(1.4, '#btn-open-center-art', -210, -70);
    await s.sleep(850);
    await s.click('#btn-open-center-art', at('愛心按鈕') + 0.1, { press: false });
});

await s.line('section', async ({ at, until }) => {
    await s.zoom(1); // the whole window, to see it scroll
    await s.sleep(850);
    await page.evaluate(() => document.getElementById('btn-open-center-art').click());
    await until(at('直接'));
    await s.zoom(...WORK);
    await s.sleep(850);
    await s.point('#center-section h3', at('中間圖案'), -70, 10);
});

await s.line('heart', async ({ at, until }) => {
    await until(at('十二') - 0.1);
    await s.point(pick('smile'), at('十二') + 0.5);
    await s.point(pick('coffee'), at('圖案') + 0.6);
    await s.click(pick('heart'), at('愛心'));
});

await s.line('colour', async ({ at, until }) => {
    await s.click('#center-colour', at('圖案顏色'), { press: false }); // the system's colour window cannot be filmed
    await until(at('選一個'));
    for (const colour of ['#2f6fd0', '#1f8a5b', '#e0559a']) { await setValue('center-colour', colour); await s.sleep(650); }
});

await s.line('others', async ({ at }) => {
    await s.click(pick('dino'), at('小恐龍') + 0.1);
    await s.click(pick('boba'), at('珍珠') + 0.15);
    await s.click(pick('bear'), at('黑熊'));
});

await s.line('again', async ({ at }) => {
    await s.click(pick('bear'), at('再點'));
});

await s.line('emoji', async ({ at, until }) => {
    await s.click('#center-char', at('這一格'));
    await until(at('生日'));
    await setValue('center-char', '🎂');
});

await s.line('char', async ({ at, until }) => {
    await until(at('福') - 0.1);
    await setValue('center-char', '福');
});

await s.line('brands', async ({ at }) => {
    await s.click(brand('line'), at('LINE'));
    await s.point(brand('line'), at('LINE') + 0.65); // the colour row above has gone, so the button moved
    await s.click(brand('youtube'), at('YouTube'));
});

await s.line('upload', async ({ at, until }) => {
    await s.click('#center-section label:has(#logo-file-input)', at('上傳'), { press: false });
    await until(at('選好') + 0.2);
    await (await page.$('#logo-file-input')).uploadFile(LOGO);
    await until(at('圖片', 1));
    await s.stage('note', '圖片不會離開你的裝置', 560, 700);
});
await s.stage('note', '');

await s.line('size', async ({ at }) => {
    await slide('logo-size', 0.35, 0.2, 0.05, at('大小') + 0.1, 0.8);
    await slide('logo-margin', 6, 14, 2, at('周圍') + 0.2, 0.8);
    await slide('logo-margin', 14, 6, 2, at('滑桿') - 0.2, 0.5);
});

await s.line('why', async ({ at, until }) => {
    await s.zoom(2, '#qr-preview-wrapper', 0, 20);
    await s.stage('cursorShown', false);
    await until(at('容錯') - 0.1);
    await s.stage('note', '容錯：少量被遮住也能補回', 1130, 330);
});
await s.stage('note', '');

await s.line('check', async ({ at, until }) => {
    await s.stage('cursorShown', true);
    await s.zoom(...WORK);
    await s.sleep(820);
    await slide('logo-size', 0.2, 0.35, 0.05, at('越不') - 0.3, 0.6);
    await until(at('調整完'));
    await s.zoom(1.7, '#scan-check-status', 0, -110);
    await s.sleep(820);
    await checked();
    await s.point('#scan-check-status', at('這行字'), -60, 26);
});

await s.line('download', async ({ at, until }) => {
    await s.zoom(1.5, '#export-format', -60, -120);
    await s.sleep(820);
    await s.click('#export-format', at('格式'), { press: false });
    await page.select('#export-format', 'svg');
    await s.click('[data-click="downloadCurrentQR"]', at('立即下載'));
    await until(at('印出來') - 0.2);
    await s.zoom(1.6, '#qr-preview-wrapper', 0, 20);
    await s.stage('cursorShown', false);
    await until(at('先用'));
    await s.stage('note', '先用手機掃掃看', 1060, 330);
});
await s.stage('note', '');

await s.line('star', async ({ at, until }) => {
    await s.zoom(1);
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'smooth' }));
    await s.stage('cursorShown', true);
    await until(at('覺得'));
    await s.zoom(1.7, '#header-star', -150, 120);
    await s.sleep(820);
    await s.click('#header-star', at('右上角'), { press: false }); // the real link opens GitHub in a new tab
    await until(at('GitHub') - 0.1);
    await s.stage('cursorShown', false);
    await s.stage('card', endCard(voice, art.star));
});

await s.line('bye', async ({ at, until }) => {
    await until(at('下一支'));
    await page.evaluate(() => { document.getElementById('st-next').style.opacity = 1; });
});
await s.finish();
