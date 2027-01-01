<div align="center">
  <img src="../../brand/logo.png" alt="Mochy Skin Studio" width="96" height="96" />

  <h1>Mochy Skin Studio</h1>

  <p><strong>Visual layer-based editor for designing, translating, validating, and exporting skins, bars, menus, transitions, startup screens, AGSL shaders, and <code>.mochyymodule.zip</code> modules compatible with Mochy Music.</strong></p>

  <p>
    <a href="https://github.com/Gh0zd/Mochy-Skin-Studio"><img src="https://img.shields.io/github/last-commit/Gh0zd/Mochy-Skin-Studio?style=for-the-badge&label=Last%20Commit" alt="Last Commit"/></a>
    <img src="https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19"/>
    <img src="https://img.shields.io/badge/TypeScript-7-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 7"/>
    <img src="https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 8"/>
    <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4"/>
    <img src="https://img.shields.io/badge/Vitest-5-6E9F18?style=for-the-badge&logo=vitest&logoColor=white" alt="Vitest 5"/>
    <img src="https://img.shields.io/badge/Languages-30-0EA5E9?style=for-the-badge" alt="30 Languages"/>
  </p>

  <p>
    <a href="../../../README.md">Español</a> ·
    <strong>English</strong> ·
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
    <a href="./README.zh-TW.md">繁體中文</a> ·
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

  <p>
    <a href="#screenshots">Screenshots</a> ·
    <a href="#features">Features</a> ·
    <a href="#supported-languages">Languages</a> ·
    <a href="#installation-and-quick-start">Installation</a> ·
    <a href="#available-commands">Commands</a> ·
    <a href="#project-structure">Structure</a> ·
    <a href="#export-workflow">Export</a> ·
    <a href="#thanks">Thanks</a>
  </p>
</div>

---

> [!NOTE]
> The editor runs completely client-side (Vite SPA) and stores drafts in your browser's `localStorage`. It requires no database, backend server, or external API keys.

> [!WARNING]
> Screen (`theme.screen`), glass (`glass.agsl`), startup (`boot.agsl`), and bar (`bar.shader`) shaders written in AGSL require **Android 13 or higher** in Mochy Music. Older versions use the fallback defined in the module, so always test the exported `.mochyymodule.zip` on a real device.

> [!TIP]
> Local autosave skips writes larger than **3.5 MB** to avoid exceeding the `localStorage` quota when embedding large images or loops. Export your project or a backup regularly when working with heavy assets.

## Screenshots

<table>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/01.png" alt="Visual layer-based editor (Player)" width="100%" /><br />
      <sub><b>Visual layer-based editor (Player)</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/02.png" alt="Live transitions and effects" width="100%" /><br />
      <sub><b>Live transitions and effects</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/03.png" alt="Animated player backgrounds" width="100%" /><br />
      <sub><b>Animated player backgrounds</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/04.png" alt="Startup screen (boot.agsl)" width="100%" /><br />
      <sub><b>Startup screen (boot.agsl)</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/05.png" alt="Skin identity and store card" width="100%" /><br />
      <sub><b>Skin identity and store card</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/06.png" alt="Export panel (.mochyymodule.zip)" width="100%" /><br />
      <sub><b>Export panel (.mochyymodule.zip)</b></sub>
    </td>
  </tr>
</table>

## Features

* **Visual layer-based editor:** Interactive canvas with multi-selection, transform, alignment, snap, grid, undo/redo history, and support for the main Player, Lyrics Page, Queue Page, and custom sheets.
* **Unified buttons across the studio:** In Player, Lyrics/Queue, and Mini Player (`mini`), every button shares the same appearance options: **Mochy Icon**, **Image** (separate **Active (`image`)** and **Pressed (`imageOn`)** slots), **SVG**, icon tint, and optional label.
* **Unified Mini & Bar editor:** Dedicated workspace to edit the Mini Player (`mini`), its blocks and quick styles, bottom navigation bar (`bar`), reactive GPU effect (`bar.shader`), tab animations, and global look (`look`).
* **Menus & skin options:** Configure dropdown/bubble menus (`grid`, `pill`, `stack`, `card`), one-click official toggles (Appearance, Performance & effects, Player & app), and custom options with conditions (`when`).
* **Transitions, startup & AGSL shaders:** Live generators and previews for transitions, layered animated startup screens, and an AGSL editor with syntax validation, loop/uniform checks, and 64 KB limit enforcement.
* **Custom color picker:** Consistent dark modal across the entire studio with HSB, RGB, CMYK, and Hex modes, quick swatches, eyedropper, opacity, and cancel-with-restore behavior.
* **Direct export panel:** Clicking **Export ZIP** always opens the Export view where you can toggle **Visible bars**, inspect compiler warnings, review `manifest.json`, and download the `.mochyymodule.zip` package.
* **Validated templates:** Includes **9 project templates** and **30 quick layer style presets** aligned with real inspector capabilities and compiler output (defaulting to *Clean Canvas*).
* **Full multilingual UI:** **30 languages** (Spanish default + English + 28 independent locale dictionaries) with automatic browser detection, native autonyms, and automated Vitest key-parity verification.
* **Compile, import & verify:** Compiler/sanitizer matching the official Mochy Music specification, documentation verifier, and `.mochyymodule.zip` importer/exporter with quota safety and `ErrorBoundary`.

## Supported languages

**Spanish** is the default base language (and fallback when the browser locale is unsupported). The other **29 languages** live in independent files under `src/i18n/locales/` with **1,109 keys** each and strict parity verified by Vitest:

| Code | Language (native) | File | README |
| --- | --- | --- | --- |
| `es` | Español *(default)* | Base UI text | [README.md](../../../README.md) |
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

## Requirements

* **Node.js:** Version 20 or higher.
* **npm:** Included with Node.js.
* **Modern browser:** With Canvas 2D and `localStorage` support.
* **Android device (optional):** Mochy Music to install and test exported `.mochyymodule.zip` files.

## Installation and quick start

1. Clone the repository:
   ```bash
   git clone https://github.com/Gh0zd/Mochy-Skin-Studio.git
   cd Mochy-Skin-Studio
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

4. Open `http://localhost:3000` in your browser.

5. Build and preview for production:
   ```bash
   npm run build
   npm run preview
   ```

## Available commands

| Command | Description |
| --- | --- |
| `npm run dev` | Starts the Vite dev server on port `3000` (`0.0.0.0`). |
| `npm run build` | Creates the optimized production build in `dist/`. |
| `npm run preview` | Serves the production build locally from `dist/`. |
| `npm run lint` | Runs strict TypeScript type-checking with `tsc --noEmit`. |
| `npm test` | Runs automated tests with Vitest (`5` files, `112` tests). |
| `npm run clean` | Removes build artifacts (`dist/`). |
| `npm run generate:rules` | Regenerates internal rules from the module specification. |
| `npm run validate:rules` | Validates consistency of Mochy compatibility rules. |

## Export workflow

1. Design layers for **Player**, **Lyrics Page**, and **Queue Page**, along with **Mini & Bar**, **Backgrounds**, **Menus**, **Transitions**, **Startup**, **Identity**, and **Shaders**.
2. Use project or layer style presets as a fast starting point; all are validated against real inspector and compiler capabilities.
3. Click **Export ZIP** (or press `Ctrl/Cmd + S`) to open the **Export** tab.
4. Configure **Visible bars** toggles, check warnings or errors, and review `manifest.json`.
5. Download the `.mochyymodule.zip` file and install it in Mochy Music.

## Project structure

```text
Mochy-Skin-Studio/
├── index.html                           # HTML entry, title, and metadata
├── package.json                         # Dependencies and scripts (mochy-skin-studio)
├── tsconfig.json                        # TypeScript configuration
├── vite.config.ts                       # Vite config and chunk splitting
├── public/
│   ├── brand/
│   │   ├── logo.png                     # Main logo and icon
│   │   ├── bandera.png                  # Spanish language flag
│   │   ├── taco.svg                     # Thanks button and modal SVG icon
│   │   └── kofi.svg                     # Buy me a taco button SVG icon
│   └── docs/
│       └── readme/                      # 29 translated README files (README.<lang>.md)
├── mochy-modulos/                       # Mochy format reference documentation
├── mochy-rules/                         # Validated rules and specifications
├── scripts/
│   ├── generate-mochy-rules.ts          # Internal rules generator
│   └── validate-mochy-rules.mjs         # Rules consistency validator
└── src/
    ├── main.tsx                         # React entry wrapped in ErrorBoundary
    ├── index.css                        # Global Tailwind CSS styles
    ├── App.tsx                          # Main state, history, autosave, and navigation
    ├── components/                      # Canvas, inspector, Mini Player, menus, shaders, export
    ├── data/                            # Templates, fonts, capabilities, and Mochy rules
    ├── i18n/                            # Language detection, DOM translator, flags, and locales
    │   ├── languages.ts                 # Ordered list of 30 languages and auto-detection
    │   ├── translations.ts              # Core shell strings
    │   ├── fullSitePhrases.ts           # Dynamic phrase lookup and rules engine
    │   ├── domTranslator.ts             # Reactive DOM translator (skips <code> and inputs)
    │   ├── locales/                     # 29 independent locale files (excluding es.ts)
    │   └── __tests__/i18n.test.ts       # Key-parity, detection, and translation tests
    ├── types/                           # MochyProject TypeScript definitions
    └── utils/                           # Compiler, sanitizer, ZIP importer, and verifier
```

## Quality and tests

Before opening a Pull Request or publishing changes, run:

```bash
npm run lint
npm test
npm run build
```

Automated tests verify:
* **Compiler & sanitizer** (`mochyCompiler.test.ts`): Android/Mochy limits, AGSL shaders, images, and per-block capabilities.
* **End-to-end audit** (`auditSixTasks.test.ts`): consistency of options, views, and templates.
* **Backup & restore** (`mochyBackup.test.ts`): project serialization and recovery.
* **AGSL → GLSL transpiler** (`agslToGlsl.test.ts`): shader compatibility and `smoothstep` handling.
* **Internationalization** (`i18n.test.ts`): exact key parity across all 29 locale files, browser detection, and dynamic rules.

## Contributing

1. Fork the repository and create a branch (`git checkout -b feature/my-improvement`).
2. If you add new UI strings, include matching translations in all 29 files under `src/i18n/locales/`.
3. Run `npm run lint`, `npm test`, and `npm run build` to make sure everything passes.
4. Open a Pull Request clearly describing your changes.

## Thanks

<div align="center">
  <img src="../../brand/taco.svg" alt="Taco" width="56" height="56" />

  <p>Mochy Skin Studio was created for the community to make designing skins effortless. It is made with lots of love; if you find it useful and want to say thanks, you can buy me a taco.</p>

  <a href="https://ko-fi.com/ghozd">
    <img src="https://img.shields.io/badge/Buy_me_a_taco-FF0000?style=for-the-badge&logo=ko-fi&logoColor=white" alt="Buy me a taco on Ko-fi" />
  </a>
</div>
