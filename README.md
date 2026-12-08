# 🏫 AED 校園急救實驗室

「拆開一臺 AED」：以清爽的校園教材風格，從 3D 零件拆解、心律判讀與能量原理，到校園大廳成人急救演練，最後以測驗確認學習成果，學習紀錄自動保存在瀏覽器中。

> 🌐 線上展示：`https://<你的帳號>.github.io/aed-campus-lab/`（依下方步驟部署後即可使用）

## ✨ 功能特色

- **立體拆解**：6 大零件編號標記，拆解距離滑桿、俯視、縮放、鍵盤操作（方向鍵／＋－／Home）。
- **運作原理**：VF／pVT／心靜止三種心律波形，分步播放「分析 → 充電 → 放電」，充電量計量條。
- **校園演練**：案例 A（建議電擊）、案例 B（不建議電擊）兩條分支，3D 大廳場景逐步引導。
- **測驗與紀錄**：5 題測驗，探索進度與最高分以 `localStorage` 保存。
- **語音與音效**：預設關閉，開啟後以 Web Speech API 朗讀、Web Audio 提示音。
- **WebGL 不支援時**自動退回純文字教材，仍可完成演練與測驗。

**使用技術**：Three.js r160（已內含於專案，**完全不依賴 CDN**）· 原生 JavaScript · 原生 CSS

## 📁 檔案架構

```text
02-aed-campus-lab/
├── css/
│   └── style.css
├── icons/
│   ├── apple-touch-icon.png
│   ├── favicon-32.png
│   ├── icon-192.png
│   ├── icon-512.png
│   ├── icon.svg
│   └── maskable-512.png
├── js/
│   ├── vendor/
│   │   └── three.min.js
│   ├── app.js
│   └── pwa.js
├── .gitignore
├── .nojekyll
├── index.html
├── manifest.webmanifest
├── README.md
└── sw.js
```

| 檔案 | 說明 |
| --- | --- |
| `index.html` | 首頁（HTML 結構） |
| `css/style.css` | 樣式＋RWD 設定 |
| `js/vendor/three.min.js` | Three.js r160（自原檔抽出為獨立檔，保留 MIT 授權聲明） |
| `js/app.js` | 主程式：3D 場景、原理動畫、演練、測驗 |
| `js/pwa.js` | 註冊 Service Worker |
| `manifest.webmanifest` | PWA 設定（名稱、主題色、圖示） |
| `sw.js` | Service Worker（離線快取） |
| `icons/` | App 圖示：SVG、192／512 PNG、maskable、Apple Touch Icon |
| `.nojekyll` | 讓 GitHub Pages 直接提供靜態檔案，不經 Jekyll 處理 |

## 🛠️ 本次優化

- 原本 722 KB 的單一 HTML 內嵌了 660 KB 的 Three.js；現**抽出為獨立檔案**，可被瀏覽器長期快取，修改教材內容時使用者不必重新下載函式庫。
- HTML 降為約 8 KB，所有腳本 `defer` 載入，首屏文字立即顯示。
- 分頁隱藏或 **3D 區塊捲出畫面時暫停渲染**（`IntersectionObserver`），閱讀下方教材時不再耗電。
- 所有資源皆在本機，PWA 安裝後可 **100% 離線使用**。

## 📱 RWD 響應式設計

- 保留原有 820px／450px 斷點，另新增：手機橫式（3D 視窗填滿可視高度）、超寬螢幕（≥1600px 放寬版面）。
- 支援 iPhone 瀏海／底部安全區域、`viewport-fit=cover`、防止 iOS 橫向自動放大字體。
- 列印樣式：列印時隱藏 3D 與按鈕，只保留文字教材。
- 尊重「減少動態效果」系統設定。

## 🚀 上傳 GitHub 並發布為 GitHub Pages

### 方法 A：使用網頁介面（免安裝）
1. 登入 GitHub → 右上角 **＋ → New repository**，名稱建議填 `aed-campus-lab`，設為 **Public**，按 **Create repository**。
2. 在新倉庫頁面點 **uploading an existing file**，把本資料夾**內的所有檔案與子資料夾**拖曳上傳（不要連同外層資料夾）。
   > 小提醒：`.nojekyll`、`.gitignore` 是隱藏檔，Windows 檔案總管請先開啟「顯示隱藏的項目」再拖曳。
3. 按 **Commit changes**。
4. 進入 **Settings → Pages**，Source 選 **Deploy from a branch**，Branch 選 **main / (root)**，按 **Save**。
5. 約 1–2 分鐘後即可開啟：`https://<你的帳號>.github.io/aed-campus-lab/`

### 方法 B：使用 Git 指令
```bash
cd 02-aed-campus-lab
git init
git add .
git commit -m "first commit"
git branch -M main
git remote add origin https://github.com/<你的帳號>/aed-campus-lab.git
git push -u origin main
```
之後同樣到 **Settings → Pages** 啟用。

## 💻 本機預覽

Service Worker 與 ES Module 需要透過 HTTP 伺服器開啟（直接雙擊 `index.html` 部分功能無法運作）：

```bash
# 擇一即可
python -m http.server 8080
npx serve .
```
然後瀏覽 <http://localhost:8080/>。

## 📲 PWA（可安裝、可離線）

- `manifest.webmanifest`：App 名稱、主題色、圖示（含 maskable 自適應圖示）。
- `sw.js`：Service Worker
  - 安裝時預先快取 App Shell（HTML／CSS／JS／圖示）（本專案無外部 CDN，安裝後即可完全離線）。
  - 頁面導覽採「網路優先、離線回退」；其餘資源採「快取優先＋背景更新」。
  - 只清除本專案自己的舊快取，與同一個 `github.io` 網域下的其他專案互不干擾。
- 安裝方式：Chrome／Edge 網址列右側「安裝」圖示；iPhone Safari →「分享」→「加入主畫面」。
- **更新內容後**：請把 `sw.js` 最上方的 `CACHE` 版本號加 1（例如 `-v1.1.0` → `-v1.1.1`），使用者重新開啟兩次即會載入新版。

## 🌍 瀏覽器支援

需支援 WebGL 的現代瀏覽器：Chrome／Edge 90+、Firefox 90+、Safari 15+（iOS 15+）。

## ⚠️ 聲明

本網頁為**教學模擬**，心律波形、能量數值與操作畫面皆為概念示意，不能取代正式 CPR＋AED 訓練課程。
遇到真實緊急狀況請立即撥打 **119**，並依接線人員與 AED 語音指示操作。

## 📄 授權

- 教材內容與程式碼：請依您的需求自行選擇授權（例如 CC BY-NC-SA 4.0 或 MIT），並新增 `LICENSE` 檔案。
- 第三方函式庫：[three.js](https://threejs.org/)（MIT，授權全文保留於 `js/vendor/three.min.js` 開頭）。
