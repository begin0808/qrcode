# Studio0808 QR Code

<p align="center">
  <a href="CHANGELOG.md"><img src="https://img.shields.io/badge/Version-v20270102--9-emerald?style=for-the-badge" alt="Version"></a>
  <a href="https://github.com/begin0808/qrcode/actions/workflows/test.yml"><img src="https://img.shields.io/github/actions/workflow/status/begin0808/qrcode/test.yml?branch=main&label=Tests&style=for-the-badge" alt="Tests"></a>
  <img src="https://img.shields.io/badge/License-MIT-blue?style=for-the-badge" alt="License">
  <img src="https://img.shields.io/badge/Platform-Web%20%7C%20Mobile%20%7C%20Tablet-indigo?style=for-the-badge" alt="Platform">
  <img src="https://img.shields.io/badge/Offline-PWA%20Ready-green?style=for-the-badge" alt="Offline Ready">
</p>

<p align="center">
  ⭐ <b>覺得好用嗎？歡迎在右上角按一顆 Star，讓更多人找到這個免費工具！</b><br>
  <i>If this toolbox helps you, please give it a star.</i>
</p>

<p align="center">
  <b>現代化、全功能、極致美學的 QR Code 產生、美化、短網址、圖片轉換、解碼與批次處理工作台。</b><br>
  <i>A modern, aesthetic, all-in-one QR Code workstation for generation, styling, URL shortening, image hosting, decoding, and batch processing.</i>
</p>

<p align="center">
  🌐 <b>線上體驗 (Live Demo)</b>：<a href="https://begin0808.github.io/qrcode/">https://begin0808.github.io/qrcode/</a>
</p>

---

## 📖 目錄 / Table of Contents
- [繁體中文說明 (Traditional Chinese)](#-繁體中文說明)
  - [✨ 核心特色](#-核心特色)
  - [🚀 功能亮點](#-功能亮點)
  - [🔒 隱私與安全性](#-隱私與安全性)
  - [🛠️ 使用技術](#️-使用技術)
  - [📦 快速開始與部署](#-快速開始與部署)
- [English Documentation](#-english-documentation)
  - [✨ Features](#-features)
  - [🔒 Privacy & Offline Execution](#-privacy--offline-execution)
  - [🛠️ Tech Stack](#️-tech-stack)
  - [📦 Quick Start & Deployment](#-quick-start--deployment)
- [作者與版權 / Author & License](#-作者與版權--author--license)

---

## 🇹🇼 繁體中文說明

### ✨ 核心特色

**Studio0808 QR Code** 專為個人創作者、商家、行銷人員與開發者打造，提供免安裝、即開即用的全方位 QR Code 應用環境：

1. **🎨 頂級視覺美化與客製化**：
   - 支援 6 種點陣顆粒造型（經典方形、圓點、圓角、優雅古典、平滑圓弧、水滴超圓角）。
   - 3 種定位點邊框與內核造型。
   - 支援單色、線性漸層、徑向漸層與自訂漸層旋轉角度。
   - 獨立角落定位點調色。
   - **中間圖案**（標準樣式）：12 種本站自行繪製的圖案（愛心、小恐龍、星星、笑臉、貓掌、櫻花、珍珠奶茶、臺灣黑熊、咖啡、禮物、音符、房子），或輸入一個表情符號、一個字；單色圖案可以換顏色。也可使用社群 Logo（LINE、Facebook、Instagram、YouTube、GitHub）或上傳自己的圖片。
   - 8 款預設高質感風格範本（經典黑白、翡翠科技、星幻炫紫、日落暮光、極光冰藍、奢華金箔、賽博螢光、甜心粉彩）一鍵套用。
   - **塗鴉風**：手繪線條、可愛圖示或臺灣圖示（珍奶、小籠包、鳳梨酥、101、天燈、臺灣黑熊等，本站自行繪製）組成的 QR Code，圖案本身就是 QR Code 的一部分，仍然可以掃描；5 種墨水顏色、可加英文手寫字、「換一張」隨機重畫；「圖示說明」按鈕會列出每個圖示和中文名稱。每張圖顯示前都會自動試掃。塗鴉引擎來自 [doodle-qr](https://github.com/iarmankhan/doodle-qr)（Arman Khan，MIT 授權，見 `third_party/doodle-qr/`）。臺灣圖示放在 `src/doodle/taiwan-art.js`，打包時替換引擎的圖示組，原作者的檔案不做修改。
   - 第一次切到產生器時，預設就是塗鴉風的臺灣圖示（黑色墨水配櫻花粉）。內容太長畫不成塗鴉時（約超過 260 個英數字或 85 個中文字），會自動改用標準樣式，並在預覽圖下方說明原因、提供「縮短網址並畫成塗鴉」等按鈕。
   - **列印模板**：把目前的 QR Code 做成點餐桌卡、Wi-Fi 小卡、名牌或貼紙，自動排滿一張 A4 並附裁切虛線；可直接列印、另存 PDF，或下載單張 PNG（約 300 dpi）。整張卡片會再做一次掃描檢查。

2. **⚡ 8 大內容格式支援 & 智慧短網址**：
   - 支援：**網址 (URL)**、**純文字**、**Wi-Fi 連線分享**、**電子名片 (vCard)**、**Email 預設信件**、**電話/簡訊**、**社群個人頁面**、**Google 地圖導航**。
   - 整合**智慧短網址服務**，一鍵將落落長網址轉為超短連結，使 QR Code 點陣更稀疏、掃碼辨識更靈敏迅速。

3. **🖼️ 圖片一鍵轉 QR Code（免登入臨時圖片空間）**：
   - 拖曳或上傳活動照片、臨時公告（支援 PNG, JPG, WebP, GIF），自動取得圖片網址並轉換成專屬 QR Code。
   - 圖片存放於 tmpfiles.org，**連結 48 小時後失效**；需要印製或長期使用（如菜單、海報），請改用 Google 雲端硬碟分享連結搭配【網址】產生 QR Code。

4. **📷 相機即時掃描與圖片/截圖解碼**：
   - 調用筆電視訊鏡頭或手機前後鏡頭進行即時動態掃描。
   - 支援本機上傳圖片解碼，更支援直接按下 <kbd>Ctrl + V</kbd> 貼上剪貼簿截圖秒速解碼。
   - 自動辨識網址、Wi-Fi、電話、簡訊、Email（mailto / MATMSG）、地圖座標（geo）與聯絡人（vCard / MECARD），提供一鍵撥打、傳簡訊、寫信、開地圖或加入聯絡人。

5. **📦 批次大量產生與 ZIP 打包下載**：
   - 貼上多行文字或網址清單，一鍵瞬間批次產生數十至數百張 QR Code。
   - 支援自訂檔名前綴與一鍵打包為 ZIP 壓縮檔下載。

6. **🕒 本機歷史紀錄管理**：
   - 自動記錄操作歷史，隨時可一鍵複製或重新載入編輯，100% 存放於瀏覽器 LocalStorage，隱私不外洩。

7. **📖 內建完整使用手冊與常見問答 (FAQ)**：
   - 內建 6 大核心功能圖解、6 大常見問題排解指南（Wi-Fi、vCard、Logo 容錯率、離線與商用授權），以及實體列印最小尺寸與色彩對比建議。

8. **📱 完整響應式 (RWD) 與清新溫柔風主題**：
   - 手機、平板與電腦皆享有流暢操作體驗。
   - 「陽光手繪風」介面：奶油色點點底、深咖啡粗外框與實心陰影、陽光黃按鈕與多彩卡片；可一鍵切換深色的「夜晚版」。元件樣式集中在 `css/app.css`，色票在 `tailwind.config.js`。

---

### 🔒 隱私與安全性

* **100% 純前端本地端計算**：
  * QR Code 產生、美化渲染、解碼掃描、批次 ZIP 打包與歷史紀錄均在您個人的瀏覽器內部以 JavaScript 與 Canvas 運算完成。
  * 任何資料（包含 Wi-Fi 密碼、名片聯絡電話、文字備忘）絕不會上傳至任何後端資料庫，保障個人與企業隱私。
  * 頁面設有內容安全政策（CSP），只允許連線到下列服務。
  * 例外：只有在您主動使用「⚡ 智慧縮短網址」（is.gd / v.gd / spoo.me）或「圖片轉 QR Code」（tmpfiles.org，48 小時後刪除）時，才會把該網址或圖片送到對應的第三方服務。
  * 造訪統計：正式網站使用 [GoatCounter](https://www.goatcounter.com/)（開源、不使用 Cookie）計算頁尾的「累計人次」，只送出頁面路徑、來源網站與螢幕寬度，不含任何輸入或掃描的內容。計數程式在 `js/app.js` 的 `countVisit()`，不載入外部程式；若您複製本專案到其他網址，它不會執行。
* **離線可用 (PWA)**：
  * 首次開啟後，Service Worker 會快取整個網頁、函式庫與掃描用的 WASM 解碼器；之後在收訊不佳或完全沒有網路時，掃描、產生、批次與解碼功能仍可正常使用（短網址與圖片上傳需連網）。

---

### 🛠️ 使用技術

* **HTML5 / CSS3 / Vanilla JavaScript**（無龐大框架負擔，極致秒開速度）
* **Tailwind CSS v3**（預先建置為靜態 `assets/tailwind.css`，不再於瀏覽器即時編譯）
* **QRCodeStyling.js**（高自由度漸層與幾何形狀 QR Code 渲染引擎）
* **doodle-qr 引擎**（塗鴉風 QR Code，MIT 授權，只在選用塗鴉風時載入，並在背景執行緒運算）
* **BarcodeDetector API + zxing-cpp WebAssembly**（優先使用手機內建掃描引擎，否則改用 WASM 解碼器；ZXing-JS 作為最後備援，只在需要時才下載）
* **JSZip**（前端本地端無伺服器 ZIP 壓縮打包引擎）
* **Service Worker**（`sw.js`，離線快取與版本更新）
* 所有函式庫皆自行託管於 `vendor/`，不依賴外部 CDN。

---

### 📦 快速開始與部署

本專案為**純靜態單頁應用 (SPA)**，建置產物（`assets/`、`vendor/`、`sw.js`）已一併提交，部署不需要任何建置步驟：

1. **直接開啟**：
   - 下載專案後，直接使用任何瀏覽器（Chrome, Edge, Safari, Firefox）雙擊開啟 `index.html` 即可使用（以檔案方式開啟時沒有離線快取）。
2. **修改程式後重新建置**（需要 Node.js）：
   - 原始碼：`index.html`（頁面結構）、`js/app.js`（程式邏輯）、`css/app.css`（自訂樣式）。
   - `qr_code.html` 只是轉址到 `index.html` 的小頁面，保留給舊連結使用，不需要修改。
   - 執行 `npm install`（首次）與 `npm run build`，會重新產生 Tailwind CSS、更新 `vendor/` 函式庫、替資源加上版本雜湊並更新 `sw.js` 快取版本。修改任何原始碼後都要重新建置。
   - ⚠️ 新增或修改 Tailwind class 後**一定要重新建置**，否則新樣式不會出現；提交時請一併提交產生的檔案。
3. **自動測試**（需要安裝 Google Chrome）：
   - 執行 `npm test`，會用無介面的 Chrome 實際操作網站：產生並解碼各種 QR Code、相機掃描（以影片模擬鏡頭）、下載、離線使用、版本更新等，約 2–3 分鐘。
   - 只跑部分測試：`npm test -- 掃描檢查`（名稱含該文字的測試）。
   - 每次推送到 GitHub，[GitHub Actions](https://github.com/begin0808/qrcode/actions/workflows/test.yml) 也會自動執行，並檢查建置產物是否已更新。
   - Logo（App 圖示、瀏覽器小圖示與網頁左上角）由 `npm run icons`（`scripts/make-icons.mjs`）從同一個設計產生，要修改請改這個檔案後重新執行，再執行 `npm run build`。
   - 測試也包含無障礙檢查（axe-core，WCAG 2.1 AA）：每個分頁與主要狀態，在淺色、深色、電腦與手機寬度各檢查一次。
   - **外部服務檢查**：`npm run check:services` 會在正式網站上實際呼叫短網址（is.gd、v.gd、spoo.me）與圖片空間（tmpfiles.org），確認仍然可用（加上 `-- --local` 則檢查本機版本）。[GitHub Actions](https://github.com/begin0808/qrcode/actions/workflows/services.yml) 每週一自動執行一次，失敗時會開 issue 通知。若專案 60 天沒有任何 commit，GitHub 會暫停排程，需要到 Actions 頁面重新啟用。
4. **發布新版本**（版本號＝發布日期，例如 `v20261210`）：
   - 執行 `npm run version:today`，把版本設為今天（同一天第二次發布會變成 `v20261210-2`）。
   - 執行 `npm run build`（網站「使用手冊」頁底與 README 徽章的版本號會自動更新），並在 `CHANGELOG.md` 寫下這次的更新內容。
   - commit 後加上版本標籤並推送：`git tag -a v20261210 -m "v20261210"`、`git push origin main v20261210`。
5. **部署至 GitHub Pages**：
   - 前往 GitHub 專案儲存庫的 **Settings ➔ Pages**。
   - 在 **Build and deployment / Branch** 選擇 `main` 分支與 `/ (root)` 目錄，點擊 **Save** 即可發布！

---

## 🇺🇸 English Documentation

### ✨ Features

**Studio0808 QR Code Toolkit** is an ultra-fast, aesthetic, and feature-packed web application for all your QR Code creation, styling, and scanning needs:

* **🎨 Advanced Styling & Customization**:
  * 6 Dot styles (Square, Dots, Rounded, Classy, Classy Rounded, Extra Rounded).
  * 3 Corner frame & dot options.
  * Solid colors, linear & radial gradients with customizable rotation angles.
  * Independent corner finder color customization.
  * Pictures in the middle of the code: 12 of our own drawings (heart, dinosaur, bubble tea, Formosan black bear...), any single emoji or character, brand icons (LINE, Facebook, Instagram, YouTube, GitHub) or an uploaded logo, with size and margin controls.
  * 8 Curated one-click style presets.
  * **Doodle style**: QR codes made of hand-drawn lines or cute icons that still scan, using the engine of [doodle-qr](https://github.com/iarmankhan/doodle-qr) by Arman Khan (MIT, vendored in `third_party/doodle-qr/`). Every drawing is decoded before it is shown. The Taiwan icon set (bubble tea, xiaolongbao, Taipei 101, sky lanterns...) is our own, in `src/doodle/`, swapped in at build time without editing the vendored engine.
* **⚡ 8 Content Types & Smart URL Shortening**:
  * Supports URL, Plain Text, Wi-Fi Setup, vCard (Contact), Email, Phone/SMS, Social Links, and Google Maps location.
  * Built-in one-click URL shortener to reduce QR density for faster scanning.
* **🖼️ Image-to-QR Cloud Hosting**:
  * Upload posters, menus, or photos to get an instant shareable link and auto-generate QR codes.
* **📷 Real-time Camera Scanner & Clipboard Decoder**:
  * Live camera stream QR scanning with front/rear camera switching.
  * Image file decoding & instant clipboard (<kbd>Ctrl + V</kbd>) screenshot decoding powered by ZXing.
* **📦 Batch Generator & ZIP Exporter**:
  * Generate dozens of QR codes at once from multi-line text input.
  * Download all items bundled into a single ZIP archive.
* **🕒 Local History Management**:
  * Automatically saves recent generations with easy copy & reload actions.
* **📖 Built-in User Guide & FAQ Knowledge Base**:
  * In-depth feature walk-throughs, troubleshooting guides (Wi-Fi, vCard, Error Correction), and physical print checklist.
* **📱 Fully Responsive Design & Fresh Gentle Light/Dark Mode**:
  * Optimized for mobile phones, tablets, and desktop workstations.

---

### 🔒 Privacy & Offline Execution

* **100% Client-Side Architecture**:
  * All QR generations, gradient rendering, decoding, and ZIP archiving are calculated locally within the user's browser.
  * Zero tracking, zero telemetry, and zero data sent to external servers for core operations. Only the optional URL shortener (is.gd / v.gd / spoo.me) and image-to-QR upload (tmpfiles.org, deleted after 48 h) contact third-party services.
* **Works offline (PWA)**: after the first visit, a service worker caches the page, libraries and the WASM decoder, so scanning and generating work with poor or no signal.

---

### 🛠️ Tech Stack

* **Core**: HTML5, Vanilla JavaScript (ES6+)
* **Styling**: Tailwind CSS v3, pre-built to `assets/tailwind.css`
* **QR Engine**: QRCodeStyling.js; doodle style by the [doodle-qr](https://github.com/iarmankhan/doodle-qr) engine (MIT, loaded on demand, runs in Web Workers)
* **Decoder**: BarcodeDetector API → zxing-cpp WebAssembly (barcode-detector ponyfill) → @zxing/library fallback (loaded only when needed)
* **Archiver**: JSZip
* **Offline**: Service worker (`sw.js`); all libraries self-hosted in `vendor/`

---

### 📦 Quick Start & Deployment

1. **Local Usage**: Clone this repository and open `index.html` directly in any web browser.
2. **After editing**: the sources are `index.html` (markup), `js/app.js` (app code) and `css/app.css` (custom styles). Run `npm install` (once) and `npm run build` after any change: it rebuilds the Tailwind CSS, refreshes `vendor/`, adds cache-busting hashes and updates `sw.js`. Commit the generated files too. `qr_code.html` is only a redirect to `index.html` for old links.
3. **Tests**: `npm test` drives the real site in headless Chrome (generate and decode QR codes, fake-camera scanning, downloads, offline use, updates, an axe-core accessibility audit and the Content-Security-Policy). Needs Google Chrome (or `CHROME_PATH`). GitHub Actions runs it on every push and also checks that the build output is committed. `npm run check:services` checks that the outside services (is.gd, v.gd, spoo.me, tmpfiles.org) still work from the live site; a weekly workflow runs it and opens an issue on failure.
4. **Releases**: versions are release dates (`v20261210`, a second release that day is `v20261210-2`). Run `npm run version:today`, then `npm run build`, add a `CHANGELOG.md` entry, commit, and tag (`git tag -a v20261210 -m "v20261210"`).
5. **GitHub Pages**: Go to **Repository Settings ➔ Pages**, select the `main` branch with `/ (root)`, and click **Save**.

---

## 👨‍💻 作者與版權 / Author & License

* **Developer**: [Studio0808 智造實驗室](https://begin0808.github.io/studio0808/)
* **Contact & Feedback**: [✉ 寫信給我 (Email)](https://mail.google.com/mail/?view=cm&fs=1&to=begin0808@gmail.com&su=Studio0808%20QR%20Code%E8%90%AC%E7%94%A8%E5%B7%A5%E5%85%B7%E7%AE%B1%20%E2%80%94%20%E6%84%8F%E8%A6%8B%E5%9B%9E%E5%A0%B1)
* **License**: Released under the [MIT License](LICENSE).

© 2027 Studio0808 智造實驗室. All rights reserved.
