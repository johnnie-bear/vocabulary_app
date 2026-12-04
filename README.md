# VocabDeck

個人專屬的英文單字學習與複習 Progressive Web App（PWA）。輸入閱讀原文書或聽力練習時遇到的生字與原句，透過 Google Gemini API 自動整理繁中釋義、英英定義、語境提醒與例句，並結合間隔重複（SRS）翻卡機制進行離線複習。

> **線上使用（Demo）：** `https://你的專案網址.vercel.app`

## 功能特色

- **AI 語境自動整理**：輸入英文單字與書中／文章原句，呼叫 Gemini API 結構化生成 IPA 音標、詞性、繁體中文釋義、簡明英英定義、易誤讀／特殊語境提醒與雙語例句，儲存前皆可手動微調。
- **3D 翻卡與間隔重複（SRS）**：支援「今日待複習」、「全部單字」或「特定標籤」抽考，可切換顯示原句提示，並依「忘記／模糊／熟了」自動排程下次複習時間。
- **單字庫管理**：提供關鍵字搜尋（英文、中文、原句）、標籤篩選、熟練度篩選，以及點擊展開詳情、編輯與刪除功能。
- **語音朗讀**：整合瀏覽器原生 Web Speech API，免費朗讀單字與例句，支援美式（`en-US`）／英式（`en-GB`）口音與語速調整（`0.8x` / `1.0x`）。
- **PWA 離線使用與備份**：支援加入 iOS / Android 手機主畫面全螢幕操作與離線複習；資料與 API Key 皆儲存於本機 `localStorage`，內建 JSON 匯出備份與合併匯入功能。
- **雙色主題**：提供暖紙感淺色與護眼深色模式切換。

## 技術棧

- **前端框架**：React 19 + TypeScript + Vite
- **介面與圖示**：Tailwind CSS v4 + `lucide-react`
- **PWA 支援**：`vite-plugin-pwa`（Workbox 離線快取與 Web App Manifest）
- **AI 模型**：Google Gemini REST API（預設 `gemini-3.5-flash-lite`，採 `responseMimeType: "application/json"` 與 `responseSchema` 結構化輸出）
- **資料儲存**：Browser `localStorage` + JSON 匯出／匯入

## 專案結構

```text
src/
├── components/   # AddPage, LibraryPage, ReviewPage, SettingsPage, Layout, EditWordModal
├── data/         # seedData.ts（預設《老人與海》閱讀單字範例）
├── hooks/        # useVocabStore.ts, useSettings.ts
├── services/     # gemini.ts, srs.ts, speech.ts, storage.ts
└── types/        # vocab.ts
```

## 本機開發

```bash
git clone [https://github.com/johnnie-bear/vocabulary_app.git](https://github.com/johnnie-bear/vocabulary_app.git)
cd vocabulary_app
npm install
npm run dev
```

建置與預覽正式版 PWA：

```bash
npm run build
npm run preview
```

## 使用前設定

本專案為純前端架構，無需設定後端伺服器或環境變數：

1. 前往 [Google AI Studio](https://aistudio.google.com/) 取得免費的 Gemini API Key。
2. 開啟 VocabDeck 進入「**設定（Settings）**」頁面，貼上 API Key（僅儲存在本機瀏覽器 `localStorage`）。
3. 確認模型名稱為 `gemini-3.5-flash-lite`，點擊「**測試連線**」通過後即可使用。
