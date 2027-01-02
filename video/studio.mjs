// Records the real site in headless Chrome while following the narration's word times.
// Every frame keeps its own time stamp, so picture, voice and captions share one clock.
import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser, startServer } from '../tests/lib.mjs';

// The page is 1280 x 648 unless a unit needs a larger window of the same shape; captions get their
// own strip below it (1920 x 1080 in all). Cards, pointer and notes grow with the window.
const WIDTH = 1280, HEIGHT = 648;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** In the page: a pointer, click rings, title cards and a zooming camera. All of it lies above dialogs. */
function installStage() {
    const stage = document.createElement('div');
    stage.popover = 'manual';
    stage.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;max-width:none;max-height:none;margin:0;padding:0;border:0;background:none;overflow:hidden;pointer-events:none;color:#2a1f17;font-family:Outfit,"Noto Sans TC",sans-serif';
    stage.innerHTML = '<div id="st-note" style="position:absolute;opacity:0;transition:opacity .3s;background:#ffc24d;border:3px solid #2a1f17;border-radius:14px;box-shadow:4px 4px 0 #2a1f17;padding:8px 18px;font-weight:800;font-size:22px"></div><div id="st-card" style="position:absolute;inset:0;opacity:0;transition:opacity .45s;background:#fff8e9 radial-gradient(#ecd9b4 1.4px,transparent 1.5px) 0 0/22px 22px"></div><svg id="st-cursor" width="36" height="36" viewBox="0 0 24 24" style="position:absolute;left:0;top:0;transition:transform .55s cubic-bezier(.4,0,.2,1);filter:drop-shadow(1px 2px 1px #0005)"><path d="M4 2l15 11-7 1-4 7z" fill="#fff" stroke="#2a1f17" stroke-width="1.8" stroke-linejoin="round"/></svg>';
    document.documentElement.append(stage);
    const k = innerWidth / 1280;
    stage.querySelector('#st-card').style.zoom = stage.querySelector('#st-note').style.zoom = k;
    for (const side of ['width', 'height']) stage.querySelector('#st-cursor').setAttribute(side, 36 * k);
    stage.showPopover();
    document.documentElement.style.overflow = 'hidden';
    document.body.style.transformOrigin = '0 0';
    document.body.style.transition = 'transform .8s cubic-bezier(.45,0,.2,1)';
    const $ = (id) => stage.querySelector(id);
    window.stage = {
        raise() { stage.hidePopover(); stage.showPopover(); }, // above a dialog that has just opened
        cursor(x, y) { $('#st-cursor').style.transform = `translate(${x - 5 * k}px,${y - 3 * k}px)`; },
        cursorShown(on) { $('#st-cursor').style.opacity = on ? 1 : 0; },
        ring(x, y) {
            const r = document.createElement('div');
            r.style.cssText = `position:absolute;left:${x - 26 * k}px;top:${y - 26 * k}px;width:${52 * k}px;height:${52 * k}px;border-radius:50%;border:${5 * k}px solid #e5322d`;
            stage.append(r);
            r.animate([{ transform: 'scale(.3)', opacity: 1 }, { transform: 'scale(1.3)', opacity: 0 }], { duration: 600 }).onfinish = () => r.remove();
        },
        card(html) { if (html) $('#st-card').innerHTML = html; $('#st-card').style.opacity = html ? 1 : 0; },
        note(text, x, y) { const n = $('#st-note'); if (text) { n.textContent = text; n.style.left = `${x / k}px`; n.style.top = `${y / k}px`; } n.style.opacity = text ? 1 : 0; },
        /** Zooms so that the page point (x, y) is in the middle; scale 1 shows the whole window. */
        zoom(scale, x = 0, y = 0) {
            const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
            const tx = clamp(innerWidth / 2 - scale * x, innerWidth * (1 - scale), 0);
            const ty = Math.min(innerHeight / 2 - scale * y + scrollY, scrollY);
            document.body.style.transform = scale === 1 ? 'none' : `translate(${tx}px,${ty}px) scale(${scale})`;
        },
        /** Page coordinates of an element's middle, whatever the zoom. */
        middle(selector) {
            const m = new DOMMatrix(getComputedStyle(document.body).transform), r = document.querySelector(selector).getBoundingClientRect();
            return [(r.left + r.width / 2 - m.e) / m.a, (r.top + r.height / 2 + scrollY - m.f) / m.a];
        },
    };
}

/** A calm picture for the scanner tab, in place of a real camera; the real ones may carry their owner's name. */
function installFakeCamera() {
    navigator.mediaDevices.enumerateDevices = async () => [{ kind: 'videoinput', deviceId: 'demo', groupId: 'demo', label: '示範鏡頭' }];
    navigator.mediaDevices.getUserMedia = async () => {
        const c = Object.assign(document.createElement('canvas'), { width: 960, height: 720 }), ctx = c.getContext('2d'), img = new Image();
        const draw = () => {
            ctx.fillStyle = '#e9c894'; ctx.fillRect(0, 0, 960, 720);
            ctx.fillStyle = '#d9b47c'; for (let y = 90; y < 720; y += 120) ctx.fillRect(0, y, 960, 5);
            if (!img.src && typeof centerArtImage === 'function') img.src = centerArtImage('boba');
            if (img.complete && img.naturalWidth) ctx.drawImage(img, 330, 210, 300, 300);
        };
        draw(); setInterval(draw, 100);
        return c.captureStream(10);
    };
}

const frame = (inner, size) => `<div style="width:${size}px;height:${size}px;background:#fff;border:4px solid #2a1f17;border-radius:24px;box-shadow:9px 9px 0 #2a1f17;padding:14px;box-sizing:border-box;flex:none">${inner}</div>`;
const tag = (text) => `<span style="display:inline-block;background:#ffc24d;border:3px solid #2a1f17;border-radius:99px;padding:4px 20px;font-weight:800;font-size:24px">${text}</span>`;
const row = 'style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:64px"';
const fill = 'style="width:100%;height:100%"';

/** Title card: a picture (svg or img markup without a style), the number and the title of the unit. */
export const titleCard = (voice, picture) => `<div ${row}>${frame(picture.replace(/^<(svg|img)/, `<$1 ${fill}`), 400)}<div>${tag(`使用教學 ${voice.number}`)}<h1 style="font-size:58px;line-height:1.3;font-weight:900;margin:22px 0 14px">${voice.title.replace('，', '，<br>')}</h1><p style="font-size:36px;font-weight:800;margin:0">Studio0808 QR Code</p></div></div>`;

/** End card: asks for a star; the line about the next video (#st-next) appears later. */
export const endCard = (voice, code) => `<div ${row}>${frame(`<img src="${code}" ${fill}>`, 360)}<div><p style="font-size:34px;font-weight:800;margin:0 0 14px">Studio0808 QR Code</p>${tag('免費・開源')}<h1 style="font-size:50px;line-height:1.3;font-weight:900;margin:16px 0 10px">到 GitHub<br>按一顆星星</h1><p style="font-size:25px;font-weight:700;margin:0">github.com/begin0808/qrcode</p><p id="st-next" style="font-size:25px;font-weight:600;margin:26px 0 0;opacity:0;transition:opacity .4s">下一支：${voice.next}</p></div></div>`;

export async function openStudio(dir, { width = WIDTH } = {}) {
    const [browser, server] = [await launchBrowser(), await startServer()];
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setViewport({ width, height: Math.round(width * HEIGHT / WIDTH), deviceScaleFactor: 1920 / width });
    await page.evaluateOnNewDocument(installFakeCamera);
    const cdp = await page.createCDPSession();
    await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: path.join(path.resolve(dir), 'downloads') }).catch(() => {});
    await page.goto(server.url + '/', { waitUntil: 'networkidle0' });

    const voice = JSON.parse(fs.readFileSync(path.join(dir, 'voice.json'), 'utf8'));
    const frameDir = path.join(dir, 'frames');
    fs.rmSync(frameDir, { recursive: true, force: true });
    fs.mkdirSync(frameDir, { recursive: true });
    const frames = [], starts = {}, log = [];
    let t0 = 0;
    const now = () => Date.now() / 1000 - t0;
    const until = (t) => sleep(Math.max(0, (t - now()) * 1000));
    cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
        const file = `${String(frames.length).padStart(5, '0')}.jpg`;
        fs.writeFileSync(path.join(frameDir, file), Buffer.from(data, 'base64'));
        frames.push([file, metadata.timestamp]);
        setTimeout(() => cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {}), 25); // about 30 a second is enough
    });

    const studio = {
        page, voice, errors, log,
        stage: (method, ...args) => page.evaluate((m, a) => window.stage[m](...a), method, args),
        install: () => page.evaluate(installStage),
        async start() {
            await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 1920, maxHeight: 972 });
            await sleep(500);
            t0 = Date.now() / 1000;
        },
        /** Speaks a line: act({ at, until, click... }) runs alongside; the next line waits for both. */
        async line(id, act = async () => {}, { gap = 0.35 } = {}) {
            const line = voice.lines.find((l) => l.id === id);
            const start = starts[id] = now() + 0.05;
            /** When the words containing `text` are spoken, on the film's clock. */
            const at = (text, nth = 0) => {
                let i = -1;
                for (let n = 0; n <= nth; n++) i = line.say.indexOf(text, i + 1);
                const word = line.words.find((w) => w.at + w.text.length > i);
                if (i < 0 || !word) throw new Error(`「${text}」不在 ${id} 的旁白裡`);
                return start + word.start;
            };
            await act({ at, until, line });
            const waited = now() - (start + line.end);
            if (waited > 0.3) log.push(`${id}: ${waited.toFixed(1)} s of silence`);
            await until(start + line.end + gap);
        },
        async point(selector, t, dx = 0, dy = 0) {
            await until(t - 0.6);
            const [x, y] = await page.$eval(selector, (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
            await studio.stage('cursor', x + dx, y + dy);
            await until(t);
            return [x + dx, y + dy];
        },
        /** The pointer arrives and clicks exactly at t; press: false only shows the click. */
        async click(selector, t, { press = true } = {}) {
            const [x, y] = await studio.point(selector, t);
            await studio.stage('ring', x, y);
            if (press) await page.mouse.click(x, y);
            log.push(`${selector} ${(now() - t).toFixed(2)} s late`);
        },
        async zoom(scale, selector, dx = 0, dy = 0) {
            if (scale === 1) return studio.stage('zoom', 1);
            const [x, y] = await studio.stage('middle', selector);
            return studio.stage('zoom', scale, x + dx, y + dy);
        },
        sleep, until,
        async finish(hold = 1.5) {
            const end = now() + hold;
            await until(end);
            await cdp.send('Page.stopScreencast');
            const first = frames.findLastIndex(([, t]) => t <= t0);
            const used = frames.slice(Math.max(first, 0));
            const list = used.map(([file, t], i) => `file 'frames/${file}'\nduration ${Math.max((used[i + 1] ? used[i + 1][1] : t0 + end) - (i ? t : t0), 0.001).toFixed(4)}\n`).join('');
            fs.writeFileSync(path.join(dir, 'frames.txt'), `${list}file 'frames/${used.at(-1)[0]}'\n`);
            fs.writeFileSync(path.join(dir, 'film.json'), JSON.stringify({ end, starts }, null, 1));
            await browser.close();
            await server.close();
            const still = Math.max(...used.map(([, t], i) => (used[i + 1] ? used[i + 1][1] - t : 0)));
            console.log(`longest time without a new frame: ${still.toFixed(1)} s`);
            console.log(`film ${end.toFixed(1)} s, ${used.length} frames, page errors: ${errors.length ? errors.join('; ') : 'none'}`);
            console.log(log.join('\n'));
        },
    };
    return studio;
}
