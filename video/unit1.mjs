// node video/unit1.mjs <work dir>: films unit 1 (doodle QR codes) along with its narration
import { openStudio } from './studio.mjs';

const SITE = 'https://begin0808.github.io/qrcode/';
const REPO = 'https://github.com/begin0808/qrcode';
const s = await openStudio(process.argv[2]);
const { page } = s;

// Pictures for the title and end cards come from the site itself
const art = await page.evaluate(async (site, repo) => {
    switchTab('generator');
    document.getElementById('field-url').value = site;
    await renderDoodle();
    const doodle = document.querySelector('#doodle-canvas svg').outerHTML;
    setStyleMode('standard');
    document.getElementById('field-url').value = repo;
    setCenterArt('star');
    const blob = await new QRCodeStyling({ ...AppState.qrOptions, width: 600, height: 600 }).getRawData('png');
    const code = await (await getBarcodeDetector()).detect(await createImageBitmap(blob));
    const star = await new Promise((done) => { const r = new FileReader(); r.onload = () => done(r.result); r.readAsDataURL(blob); });
    return { doodle, star, reads: code[0] && code[0].rawValue };
}, SITE, REPO);
if (art.reads !== REPO) throw new Error(`The code on the end card reads "${art.reads}"`);
await page.reload({ waitUntil: 'networkidle0' });
await s.install();
await s.sleep(1200);

const frame = (inner, size) => `<div style="width:${size}px;height:${size}px;background:#fff;border:4px solid #2a1f17;border-radius:24px;box-shadow:9px 9px 0 #2a1f17;padding:14px;box-sizing:border-box;flex:none">${inner}</div>`;
const tag = (text) => `<span style="display:inline-block;background:#ffc24d;border:3px solid #2a1f17;border-radius:99px;padding:4px 20px;font-weight:800;font-size:24px">${text}</span>`;
const row = 'style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:64px"';
const { voice } = s;
const titleCard = `<div ${row}>${frame(art.doodle.replace('<svg', '<svg style="width:100%;height:100%"'), 400)}<div>${tag(`使用教學 ${voice.number}`)}<h1 style="font-size:58px;line-height:1.3;font-weight:900;margin:22px 0 14px">${voice.title.replace('，', '，<br>')}</h1><p style="font-size:36px;font-weight:800;margin:0">Studio0808 QR Code</p></div></div>`;
const endCard = `<div ${row}>${frame(`<img src="${art.star}" style="width:100%;height:100%">`, 360)}<div><p style="font-size:34px;font-weight:800;margin:0 0 14px">Studio0808 QR Code</p>${tag('免費・開源')}<h1 style="font-size:50px;line-height:1.3;font-weight:900;margin:16px 0 10px">到 GitHub<br>按一顆星星</h1><p style="font-size:25px;font-weight:700;margin:0">github.com/begin0808/qrcode</p><p id="st-next" style="font-size:25px;font-weight:600;margin:26px 0 0;opacity:0;transition:opacity .4s">下一支：${voice.next}</p></div></div>`;

const drawn = (test) => page.waitForFunction(new Function(`const d = doodleState; return document.getElementById('scan-check-status').dataset.state === 'ok' && d.shown && !document.getElementById('btn-doodle-shuffle').disabled && (${test});`), { timeout: 20000, polling: 50 });
const WORK = [1.32, '#qr-preview-wrapper', 210, 40]; // preview and style panel together

await s.stage('cursorShown', false);
await s.stage('card', titleCard);
await s.sleep(700);
await s.start();
await s.sleep(500);

await s.line('hello');
await s.stage('card', '');
await s.stage('cursor', 640, 430);
await s.stage('cursorShown', true);

await s.line('open', async ({ at }) => {
    await s.click('[data-click="switchTab"][data-arg="generator"]', at('產生與美化'));
});

await s.line('types', async ({ at, until }) => {
    await until(at('左邊') + 0.1);
    await s.zoom(1.5, '[data-click="setQRType"][data-arg="wifi"]', 0, 60);
    await until(at('選擇'));
    await s.sleep(700);
    await s.point('[data-click="setQRType"][data-arg="url"]', at('網址') + 0.1);
    await s.point('[data-click="setQRType"][data-arg="wifi"]', at('Wi-Fi') + 0.25);
    await s.point('[data-click="setQRType"][data-arg="vcard"]', at('名片') + 0.25);
    await s.click('[data-click="setQRType"][data-arg="url"]', at('網址', 1));
});

await s.line('paste', async ({ at, until }) => {
    await s.click('#field-url', at('這個') );
    await page.evaluate(() => document.getElementById('field-url').select());
    await until(at('欄位'));
    await page.evaluate((url) => { const f = document.getElementById('field-url'); f.value = url; f.dispatchEvent(new Event('input', { bubbles: true })); }, SITE);
    await until(at('自動'));
    await s.zoom(1.5, '#qr-preview-wrapper', 0, 20);
    await s.sleep(850);
    await s.point('#qr-preview-wrapper', at('幾秒鐘'), 255, 90);
    await drawn(`d.shown.text === '${SITE}'`);
});

await s.line('look', async ({ at, until }) => {
    await until(at('這些圖案'));
    await s.zoom(1.85, '#qr-preview-wrapper');
});

await s.line('check', async ({ at, until }) => {
    await until(at('下面') - 0.1);
    await s.zoom(1.7, '#scan-check-status', 0, -110);
    await s.sleep(820);
    await s.point('#scan-check-status', at('代表'), -60, 26);
});

await s.line('icons', async ({ at, until }) => {
    await until(at('就看') - 0.3);
    await s.zoom(...WORK);
    await s.sleep(820);
    await s.point('#doodle-look-label', at('塗鴉樣式'), 30, 6);
    await s.click('.doodle-look-btn[data-arg="icons"]', at('可愛圖示'));
    await drawn(`d.shown.look === 'icons'`);
    await s.sleep(500);
});

await s.line('lines', async ({ at }) => {
    await s.click('.doodle-look-btn[data-arg="doodle"]', at('手繪線條') + 0.3);
    await drawn(`d.shown.look === 'doodle'`);
    await s.sleep(900);
});

await s.line('taiwan', async ({ at }) => {
    await s.click('.doodle-look-btn[data-arg="taiwan"]', at('臺灣圖示'));
});

await s.line('legend', async ({ at, until }) => {
    await s.click('#btn-icon-legend', at('按'));
    await page.waitForSelector('#icon-legend[open] [data-icon="xiaolongbao"] svg');
    await s.stage('raise');
    const show = async (icon, word) => {
        await until(at(word) - 0.55);
        const [x, y] = await page.$eval(`#icon-legend [data-icon="${icon}"]`, (el) => { el.scrollIntoView({ block: 'center' }); const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
        await s.stage('cursor', x + 18, y + 14);
        await until(at(word) + 0.05);
        await s.stage('ring', x, y);
    };
    await show('xiaolongbao', '小籠包');
    await show('skylantern', '天燈');
    await show('leopardcat', '石虎');
    await show('magpie', '臺灣藍鵲');
    await until(at('名稱') + 0.3);
});
await s.click('#icon-legend .dialog-close', 0);
await s.stage('raise');

await s.line('ink', async ({ at }) => {
    await drawn(`d.shown.look === 'taiwan'`);
    await s.click('.doodle-ink[data-arg="#1c3aa9"]', at('藍色'));
    await s.click('.doodle-ink[data-arg="#0d5a36"]', at('綠色'));
    await s.click('.doodle-ink[data-arg="#000000"]', at('黑色'));
});

await s.line('hand', async ({ at, until }) => {
    await s.click('#doodle-message', at('一句話'));
    await until(at('寫在'));
    await page.keyboard.type('Hello', { delay: 90 });
    await drawn(`d.shown.art && document.getElementById('doodle-message').value === 'Hello'`);
});

await s.line('shuffle', async ({ at }) => {
    await s.click('#btn-doodle-shuffle', at('按'));
    await drawn('true');
});

await s.line('export', async ({ at, until }) => {
    await until(at('滿意') + 0.1);
    await s.zoom(1.5, '#export-format', -90, -40);
    await s.sleep(820);
    const choose = async (id, value, t) => { await s.click(id, t, { press: false }); await page.select(id, value); };
    await choose('#export-size', '2048', at('尺寸') + 0.15);
    await choose('#export-format', 'svg', at('SVG'));
});

await s.line('download', async ({ at }) => {
    await s.click('[data-click="downloadCurrentQR"]', at('立即下載'));
    await s.sleep(300);
    await s.zoom(1); // the message about the download is in the corner of the window
});

await s.line('tip', async ({ at, until }) => {
    await s.zoom(1.5, '#qr-preview-wrapper', 0, 20);
    await s.stage('cursorShown', false);
    await until(at('列印'));
    await s.stage('note', '列印：4 公分以上', 905, 250);
    await until(at('印之前'));
    await s.stage('note', '印之前，先用手機掃掃看', 905, 250);
});
await s.stage('note', '');

await s.line('star', async ({ at, until }) => {
    await s.zoom(1);
    await s.stage('cursorShown', true);
    await until(at('覺得') );
    await s.zoom(1.7, '#header-star', -150, 120);
    await s.sleep(820);
    await s.click('#header-star', at('右上角'), { press: false }); // the real link opens GitHub in a new tab
    await until(at('GitHub') - 0.1);
    await s.stage('cursorShown', false);
    await s.stage('card', endCard);
});

await s.line('bye', async ({ at, until }) => {
    await until(at('下一支'));
    await page.evaluate(() => { document.getElementById('st-next').style.opacity = 1; });
});
await s.finish();
