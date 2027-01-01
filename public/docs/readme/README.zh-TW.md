<div align="center">
  <img src="../../brand/logo.png" alt="Mochy Skin Studio" width="96" height="96" />

  <h1>Mochy Skin Studio</h1>

  <p><strong>視覺化圖層編輯器，用於設計、翻譯、驗證並匯出相容 Mochy Music 的外觀、底欄、選單、轉場效果、啟動畫面、AGSL 著色器與 <code>.mochyymodule.zip</code> 模組。</strong></p>

  <p>
    <a href="https://github.com/Gh0zd/Mochy-Skin-Studio"><img src="https://img.shields.io/github/last-commit/Gh0zd/Mochy-Skin-Studio?style=for-the-badge&label=%E6%9C%80%E8%BF%91%E6%8F%90%E4%BA%A4" alt="最近提交"/></a>
    <img src="https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19"/>
    <img src="https://img.shields.io/badge/TypeScript-7-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 7"/>
    <img src="https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 8"/>
    <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4"/>
    <img src="https://img.shields.io/badge/Vitest-5-6E9F18?style=for-the-badge&logo=vitest&logoColor=white" alt="Vitest 5"/>
    <img src="https://img.shields.io/badge/%E8%AA%9E%E8%A8%80-30-0EA5E9?style=for-the-badge" alt="30 語言"/>
  </p>

  <p>
    <a href="../../../README.md">Español</a> ·
    <a href="./README.en.md">English</a> ·
    <a href="./README.nl.md">Nederlands</a> ·
    <a href="./README.ko.md">한국어</a> ·
    <a href="./README.ms.md">Bahasa Melayu</a> ·
    <a href="./README.ca.md">Català</a> ·
    <a href="./README.ar.md">العربية</a> ·
    <a href="./README.lb.md">Lëtzebuergesch</a> ·
    <a href="./README.tl.md">Filipino</a> ·
    <a href="./README.pt.md">Português</a> ·
    <a href="./README.de.md">Deutsch</a> ·
    <a href="./README.hi.md">हिन्दी</a> ·
    <a href="./README.ur.md">اردو</a> ·
    <a href="./README.zh.md">简体中文</a> ·
    <strong>繁體中文</strong> ·
    <a href="./README.tr.md">Türkçe</a> ·
    <a href="./README.ja.md">日本語</a> ·
    <a href="./README.ru.md">Русский</a> ·
    <a href="./README.uk.md">Українська</a> ·
    <a href="./README.el.md">Ελληνικά</a> ·
    <a href="./README.hy.md">Հայերեն</a> ·
    <a href="./README.az.md">Azərbaycan</a> ·
    <a href="./README.vi.md">Tiếng Việt</a> ·
    <a href="./README.id.md">Bahasa Indonesia</a> ·
    <a href="./README.fr.md">Français</a> ·
    <a href="./README.it.md">Italiano</a> ·
    <a href="./README.is.md">Íslenska</a> ·
    <a href="./README.da.md">Dansk</a> ·
    <a href="./README.no.md">Norsk</a> ·
    <a href="./README.bn.md">বাংলা</a>
  </p>
</div>

---

> [!NOTE]
> 編輯器完全於瀏覽器端（Vite SPA）執行，草稿儲存在 `localStorage`。不需資料庫、後端伺服器或外部 API 金鑰。

> [!WARNING]
> AGSL 著色器（`theme.screen`、`glass.agsl`、`boot.agsl`、`bar.shader`）在 Mochy Music 需要 **Android 13 或以上版本**。匯出後請務必於實機測試 `.mochyymodule.zip`。

> [!TIP]
> 為避免超過 `localStorage` 容量限制，大於 **3.5 MB** 的自動儲存將被略過。使用大型素材時請定期匯出備份。

## 介面截圖

<table>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/01.png" alt="視覺化圖層編輯器（播放器）" width="100%" /><br />
      <sub><b>視覺化圖層編輯器（播放器）</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/02.png" alt="即時轉場與特效" width="100%" /><br />
      <sub><b>即時轉場與特效</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/03.png" alt="播放器動態背景" width="100%" /><br />
      <sub><b>播放器動態背景</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/04.png" alt="啟動畫面（boot.agsl）" width="100%" /><br />
      <sub><b>啟動畫面（boot.agsl）</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/05.png" alt="主題資訊與模組卡片" width="100%" /><br />
      <sub><b>主題資訊與模組卡片</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/06.png" alt="匯出面板（.mochyymodule.zip）" width="100%" /><br />
      <sub><b>匯出面板（.mochyymodule.zip）</b></sub>
    </td>
  </tr>
</table>

## 核心功能

* **視覺化圖層編輯器：** 支援多選、變形、對齊、吸附、格線、復原/重做，以及播放器、歌詞頁、佇列頁與自訂頁面。
* **統一按鈕與迷你/底欄：** 支援 Mochy 圖示、圖片（`image`/`imageOn`）與 SVG，並提供 MiniPlayer（`mini`）、導覽列（`bar`）與 `bar.shader` 編輯區。
* **選單、轉場與 AGSL：** 氣泡選單、一鍵開關、分層啟動動畫及支援語法與 64 KB 檢查的 AGSL 編輯器。
* **9 組專案範本與 30 組圖層預設：** 皆與實際編譯器驗證一致。
* **完整多語言介面：** **30 種語言**（西班牙語預設 + 英語 + 28 個獨立字典），每套包含 **1,109 個鍵**。

## 支援的語言

**西班牙語**為預設語言，其餘 **29 種語言**位於 `src/i18n/locales/`，每套均包含 **1,109 個鍵**並由 Vitest 驗證：

| 代碼 | 語言（原生） | 檔案 | README |
| --- | --- | --- | --- |
| `es` | Español *(預設)* | 基礎介面文字 | [README.md](../../../README.md) |
| `en` | English | `src/i18n/locales/en.ts` | [README.en.md](./README.en.md) |
| `nl` | Nederlands | `src/i18n/locales/nl.ts` | [README.nl.md](./README.nl.md) |
| `ko` | 한국어 | `src/i18n/locales/ko.ts` | [README.ko.md](./README.ko.md) |
| `ms` | Bahasa Melayu | `src/i18n/locales/ms.ts` | [README.ms.md](./README.ms.md) |
| `ca` | Català | `src/i18n/locales/ca.ts` | [README.ca.md](./README.ca.md) |
| `ar` | العربية | `src/i18n/locales/ar.ts` | [README.ar.md](./README.ar.md) |
| `lb` | Lëtzebuergesch | `src/i18n/locales/lb.ts` | [README.lb.md](./README.lb.md) |
| `tl` | Filipino | `src/i18n/locales/tl.ts` | [README.tl.md](./README.tl.md) |
| `pt` | Português | `src/i18n/locales/pt.ts` | [README.pt.md](./README.pt.md) |
| `de` | Deutsch | `src/i18n/locales/de.ts` | [README.de.md](./README.de.md) |
| `hi` | हिन्दी | `src/i18n/locales/hi.ts` | [README.hi.md](./README.hi.md) |
| `ur` | اردو | `src/i18n/locales/ur.ts` | [README.ur.md](./README.ur.md) |
| `zh` | 简体中文 | `src/i18n/locales/zh.ts` | [README.zh.md](./README.zh.md) |
| `zh-TW` | 繁體中文 | `src/i18n/locales/zh-TW.ts` | [README.zh-TW.md](./README.zh-TW.md) |
| `tr` | Türkçe | `src/i18n/locales/tr.ts` | [README.tr.md](./README.tr.md) |
| `ja` | 日本語 | `src/i18n/locales/ja.ts` | [README.ja.md](./README.ja.md) |
| `ru` | Русский | `src/i18n/locales/ru.ts` | [README.ru.md](./README.ru.md) |
| `uk` | Українська | `src/i18n/locales/uk.ts` | [README.uk.md](./README.uk.md) |
| `el` | Ελληνικά | `src/i18n/locales/el.ts` | [README.el.md](./README.el.md) |
| `hy` | Հայերեն | `src/i18n/locales/hy.ts` | [README.hy.md](./README.hy.md) |
| `az` | Azərbaycan | `src/i18n/locales/az.ts` | [README.az.md](./README.az.md) |
| `vi` | Tiếng Việt | `src/i18n/locales/vi.ts` | [README.vi.md](./README.vi.md) |
| `id` | Bahasa Indonesia | `src/i18n/locales/id.ts` | [README.id.md](./README.id.md) |
| `fr` | Français | `src/i18n/locales/fr.ts` | [README.fr.md](./README.fr.md) |
| `it` | Italiano | `src/i18n/locales/it.ts` | [README.it.md](./README.it.md) |
| `is` | Íslenska | `src/i18n/locales/is.ts` | [README.is.md](./README.is.md) |
| `da` | Dansk | `src/i18n/locales/da.ts` | [README.da.md](./README.da.md) |
| `no` | Norsk | `src/i18n/locales/no.ts` | [README.no.md](./README.no.md) |
| `bn` | বাংলা | `src/i18n/locales/bn.ts` | [README.bn.md](./README.bn.md) |

## 環境需求

* **Node.js：** 20 以上版本。
* **npm：** 隨 Node.js 內建。
* **現代瀏覽器：** 支援 Canvas 2D 與 `localStorage`。
* **Android 裝置（選用）：** 安裝 Mochy Music 測試 `.mochyymodule.zip`。

## 安裝與快速開始

```bash
git clone https://github.com/Gh0zd/Mochy-Skin-Studio.git
cd Mochy-Skin-Studio
npm install
npm run dev
```
接著於瀏覽器開啟 `http://localhost:3000`。

## 可用指令

| 指令 | 說明 |
| --- | --- |
| `npm run dev` | 於連接埠 `3000` 啟動 Vite。 |
| `npm run build` | 建置正式版至 `dist/`。 |
| `npm run preview` | 本地預覽 `dist/` 建置成果。 |
| `npm run lint` | 以 `tsc --noEmit` 執行型別檢查。 |
| `npm test` | 執行 Vitest 測試（`5` 個檔案，`112` 項測試）。 |
| `npm run clean` | 移除 `dist/` 目錄。 |
| `npm run generate:rules` | 重新產生內部規則資料。 |
| `npm run validate:rules` | 驗證 Mochy 相容性規則。 |

## 匯出流程

1. 設計**播放器**、**歌詞頁**、**佇列頁**、**迷你與底欄**、**背景**、**選單**、**轉場**、**啟動畫面**、**識別**與**著色器**。
2. 可使用已驗證範本快速起步。
3. 點擊**匯出 ZIP**（`Ctrl/Cmd + S`）。
4. 調整可見列位並檢查 `manifest.json`。
5. 下載 `.mochyymodule.zip` 並匯入 Mochy Music。

## 專案結構

```text
Mochy-Skin-Studio/
├── index.html
├── package.json             # mochy-skin-studio
├── tsconfig.json
├── vite.config.ts
├── public/
│   ├── brand/               # logo.png, bandera.png, taco.svg, kofi.svg
│   └── docs/readme/         # 29 README.<lang>.md
├── mochy-modulos/
├── mochy-rules/
├── scripts/
└── src/
    ├── main.tsx
    ├── index.css
    ├── App.tsx
    ├── components/
    ├── data/
    ├── i18n/                # 30 languages (es + 29 locales)
    ├── types/
    └── utils/
```

## 品質與測試

```bash
npm run lint
npm test
npm run build
```

自動化測試涵蓋編譯器、AGSL→GLSL 轉譯器、備份還原、範本一致性與全部 29 個語言檔的鍵完整性。

## 參與貢獻

Fork 本專案，將新增文字同步加入 `src/i18n/locales/` 全部 29 個檔案，執行 `npm run lint`、`npm test` 與 `npm run build` 後開啟 Pull Request。

## 致謝

<div align="center">
  <img src="../../brand/taco.svg" alt="Taco" width="56" height="56" />

  <p>Mochy Skin Studio 是為社群用心打造的工具。如果對你有幫助，歡迎在 Ko-fi 請我吃個塔可。</p>

  <a href="https://ko-fi.com/ghozd">
    <img src="https://img.shields.io/badge/Buy_me_a_taco-FF0000?style=for-the-badge&logo=ko-fi&logoColor=white" alt="Buy me a taco on Ko-fi" />
  </a>
</div>
