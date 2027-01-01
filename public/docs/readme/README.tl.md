<div align="center">
  <img src="../../brand/logo.png" alt="Mochy Skin Studio" width="96" height="96" />

  <h1>Mochy Skin Studio</h1>

  <p><strong>Visual na editor na may layer upang magdisenyo, magsalin, mag-validate, at mag-export ng mga skin, bar, menu, transition, startup screen, AGSL shader, at <code>.mochyymodule.zip</code> module para sa Mochy Music.</strong></p>

  <p>
    <a href="https://github.com/Gh0zd/Mochy-Skin-Studio"><img src="https://img.shields.io/github/last-commit/Gh0zd/Mochy-Skin-Studio?style=for-the-badge&label=Huling%20Commit" alt="Huling Commit"/></a>
    <img src="https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19"/>
    <img src="https://img.shields.io/badge/TypeScript-7-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 7"/>
    <img src="https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 8"/>
    <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4"/>
    <img src="https://img.shields.io/badge/Vitest-5-6E9F18?style=for-the-badge&logo=vitest&logoColor=white" alt="Vitest 5"/>
    <img src="https://img.shields.io/badge/Wika-30-0EA5E9?style=for-the-badge" alt="30 Wika"/>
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
    <strong>Filipino</strong> ·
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
</div>

---

> [!NOTE]
> Tumatakbo ang editor nang buo sa browser (Vite SPA) at nagse-save ng draft sa `localStorage`. Hindi kailangan ng database, server, o external API key.

> [!WARNING]
> Ang mga AGSL shader (`theme.screen`, `glass.agsl`, `boot.agsl`, `bar.shader`) ay nangangailangan ng **Android 13 o mas bago** sa Mochy Music. Subukan ang `.mochyymodule.zip` sa totoong device.

> [!TIP]
> Nilalaktawan ng lokal na autosave ang lagpas **3.5 MB** upang hindi mapuno ang `localStorage`. Mag-export ng backup nang regular.

## Mga Screenshot

<table>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/01.png" alt="Biswal na editor ng layer (Player)" width="100%" /><br />
      <sub><b>Biswal na editor ng layer (Player)</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/02.png" alt="Mga live na transition at effect" width="100%" /><br />
      <sub><b>Mga live na transition at effect</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/03.png" alt="Mga animated na background ng player" width="100%" /><br />
      <sub><b>Mga animated na background ng player</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/04.png" alt="Startup screen (boot.agsl)" width="100%" /><br />
      <sub><b>Startup screen (boot.agsl)</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/05.png" alt="Pagkakakilanlan at card ng skin" width="100%" /><br />
      <sub><b>Pagkakakilanlan at card ng skin</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/06.png" alt="Panel ng pag-export (.mochyymodule.zip)" width="100%" /><br />
      <sub><b>Panel ng pag-export (.mochyymodule.zip)</b></sub>
    </td>
  </tr>
</table>

## Mga Tampok

* **Visual na layer editor:** Interactive canvas na may multi-select, transform, align, snap, grid, undo/redo, at suporta sa Player, Lyrics, at Queue.
* **Pinag-isang button at Mini/Bar:** Suporta sa Mochy Icon, Larawan (`image`/`imageOn`), at SVG pati na rin sa MiniPlayer (`mini`), bar (`bar`), at `bar.shader`.
* **Mga menu, transition, at AGSL:** Bubble menu, one-click toggle, layered startup screen, at AGSL editor na may 64 KB check.
* **9 project template at 30 layer style:** Validated laban sa totoong compiler.
* **Buong multilingual UI:** **30 wika** (Espanyol default + English + 28 diksyunaryo) na may **1,109 key** bawat isa.

## Mga sinusuportahang wika

**Espanyol** ang default na wika. Ang iba pang **29 wika** ay nasa `src/i18n/locales/` na may **1,109 key** bawat isa:

| Code | Wika (native) | File | README |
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

## Mga Kinakailangan

* **Node.js:** Bersyon 20 o mas mataas.
* **npm:** Kasama sa Node.js.
* **Modernong browser:** May Canvas 2D at `localStorage`.
* **Android device (opsyonal):** Mochy Music upang subukan ang `.mochyymodule.zip`.

## Pag-install at mabilis na simula

```bash
git clone https://github.com/Gh0zd/Mochy-Skin-Studio.git
cd Mochy-Skin-Studio
npm install
npm run dev
```
Buksan ang `http://localhost:3000` sa iyong browser.

## Mga command

| Command | Paglalarawan |
| --- | --- |
| `npm run dev` | Simulan ang Vite sa port `3000`. |
| `npm run build` | Gumawa ng production build sa `dist/`. |
| `npm run preview` | I-preview ang `dist/` sa lokal. |
| `npm run lint` | Type check gamit ang `tsc --noEmit`. |
| `npm test` | Patakbuhin ang Vitest (`5` file, `112` test). |
| `npm run clean` | Burahin ang `dist/`. |
| `npm run generate:rules` | Buuin muli ang rules data. |
| `npm run validate:rules` | Suriin ang mga compatibility rule. |

## Daloy ng pag-export

1. Idisenyo ang **Player**, **Lyrics**, **Queue**, **Mini at Bar**, **Background**, **Menu**, **Transition**, **Startup**, **Identity**, at **Shaders**.
2. Gumamit ng template para mas mabilis.
3. I-click ang **Export ZIP** (`Ctrl/Cmd + S`).
4. Ayusin ang mga nakikitang bar at suriin ang `manifest.json`.
5. I-download ang `.mochyymodule.zip` at i-install sa Mochy Music.

## Istruktura ng proyekto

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

## Kalidad at mga test

```bash
npm run lint
npm test
npm run build
```

Sinusuri ng automated tests ang compiler, AGSL→GLSL transpiler, backup, template, at key parity sa lahat ng 29 locale file.

## Mag-ambag

I-fork ang repository, idagdag ang salin sa lahat ng 29 file sa `src/i18n/locales/`, patakbuhin ang `npm run lint`, `npm test`, at `npm run build`, at magbukas ng Pull Request.

## Salamat

<div align="center">
  <img src="../../brand/taco.svg" alt="Taco" width="56" height="56" />

  <p>Ginawa ang Mochy Skin Studio nang may pagmamahal para sa komunidad. Kung nakatulong ito, maaari mo akong ilibre ng taco sa Ko-fi.</p>

  <a href="https://ko-fi.com/ghozd">
    <img src="https://img.shields.io/badge/Buy_me_a_taco-FF0000?style=for-the-badge&logo=ko-fi&logoColor=white" alt="Buy me a taco on Ko-fi" />
  </a>
</div>
