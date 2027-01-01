<div align="center">
  <img src="../../brand/logo.png" alt="Mochy Skin Studio" width="96" height="96" />

  <h1>Mochy Skin Studio</h1>

  <p><strong>Visuel lageditor til at designe, oversætte, validere og eksportere skins, bjælker, menuer, overgange, opstartsskærme, AGSL-shadere og <code>.mochyymodule.zip</code>-moduler til Mochy Music.</strong></p>

  <p>
    <a href="https://github.com/Gh0zd/Mochy-Skin-Studio"><img src="https://img.shields.io/github/last-commit/Gh0zd/Mochy-Skin-Studio?style=for-the-badge&label=Seneste%20Commit" alt="Seneste Commit"/></a>
    <img src="https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19"/>
    <img src="https://img.shields.io/badge/TypeScript-7-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 7"/>
    <img src="https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 8"/>
    <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4"/>
    <img src="https://img.shields.io/badge/Vitest-5-6E9F18?style=for-the-badge&logo=vitest&logoColor=white" alt="Vitest 5"/>
    <img src="https://img.shields.io/badge/Sprog-30-0EA5E9?style=for-the-badge" alt="30 Sprog"/>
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
    <strong>Dansk</strong> ·
    <a href="./README.no.md">Norsk</a> ·
    <a href="./README.bn.md">বাংলা</a>
  </p>
</div>

---

> [!NOTE]
> Editoren kører fuldt ud i browseren (Vite SPA) og gemmer kladder i `localStorage`. Ingen database, server eller ekstern API-nøgle er nødvendig.

> [!WARNING]
> AGSL-shadere (`theme.screen`, `glass.agsl`, `boot.agsl`, `bar.shader`) kræver **Android 13 eller nyere** i Mochy Music. Test altid `.mochyymodule.zip` på en rigtig enhed.

> [!TIP]
> Lokal automatisk lagring springer filer over **3,5 MB** over for at beskytte `localStorage`. Eksporter jævnligt en sikkerhedskopi.

## Skærmbilleder

<table>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/01.png" alt="Visuel lageditor (Afspiller)" width="100%" /><br />
      <sub><b>Visuel lageditor (Afspiller)</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/02.png" alt="Live-overgange og effekter" width="100%" /><br />
      <sub><b>Live-overgange og effekter</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/03.png" alt="Animerede afspillerbaggrunde" width="100%" /><br />
      <sub><b>Animerede afspillerbaggrunde</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/04.png" alt="Startskærm (boot.agsl)" width="100%" /><br />
      <sub><b>Startskærm (boot.agsl)</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/05.png" alt="Skin-identitet og modulkort" width="100%" /><br />
      <sub><b>Skin-identitet og modulkort</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/06.png" alt="Eksportpanel (.mochyymodule.zip)" width="100%" /><br />
      <sub><b>Eksportpanel (.mochyymodule.zip)</b></sub>
    </td>
  </tr>
</table>

## Funktioner

* **Visuel lageditor:** Multivalg, transformation, justering, snap, gitter, fortryd/gentag samt Afspiller-, Sangtekst- og Kø-sider.
* **Ensartede knapper & Mini/Bjælke:** Mochy-ikoner, billeder (`image`/`imageOn`) og SVG samt editor til MiniPlayer (`mini`), navigationsbjælke (`bar`) og `bar.shader`.
* **Menuer, overgange & AGSL:** Boblemenuer, hurtigkontakter, lagdelt opstart og AGSL-editor med 64 KB-kontrol.
* **9 projektskabeloner & 30 lagstile:** Valideret mod den rigtige compiler.
* **Fuld flersprogethed:** **30 sprog** (spansk standard + engelsk + 28 ordbøger) med **1.109 nøgler** hver.

## Understøttede sprog

**Spansk** er standardsproget. De øvrige **29 sprog** ligger i `src/i18n/locales/` med **1.109 nøgler** hver:

| Kode | Sprog | Fil | README |
| --- | --- | --- | --- |
| `es` | Español *(standard)* | Grundlæggende UI-tekst | [README.md](../../../README.md) |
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

## Krav

* **Node.js:** Version 20 eller nyere.
* **npm:** Følger med Node.js.
* **Moderne browser:** Med Canvas 2D og `localStorage`.
* **Android-enhed (valgfri):** Mochy Music til test af `.mochyymodule.zip`.

## Installation & hurtig start

```bash
git clone https://github.com/Gh0zd/Mochy-Skin-Studio.git
cd Mochy-Skin-Studio
npm install
npm run dev
```
Åbn derefter `http://localhost:3000`.

## Tilgængelige kommandoer

| Kommando | Beskrivelse |
| --- | --- |
| `npm run dev` | Starter Vite på port `3000`. |
| `npm run build` | Bygger produktionsudgave i `dist/`. |
| `npm run preview` | Forhåndsviser `dist/` lokalt. |
| `npm run lint` | Typetjek med `tsc --noEmit`. |
| `npm test` | Kører Vitest (`5` filer, `112` tests). |
| `npm run clean` | Sletter `dist/`. |
| `npm run generate:rules` | Gendanner regeldata. |
| `npm run validate:rules` | Validerer kompatibilitetsregler. |

## Eksportforløb

1. Design **Afspiller**, **Sangtekst**, **Kø**, **Mini & Bjælke**, **Baggrunde**, **Menuer**, **Overgange**, **Opstart**, **Identitet** og **Shadere**.
2. Brug en skabelon til hurtig start.
3. Klik **Eksporter ZIP** (`Ctrl/Cmd + S`).
4. Vælg synlige bjælker og tjek `manifest.json`.
5. Hent `.mochyymodule.zip` og installer i Mochy Music.

## Projektstruktur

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

## Kvalitet & tests

```bash
npm run lint
npm test
npm run build
```

Automatiske tests verificerer compiler, AGSL→GLSL-transpiler, sikkerhedskopier, skabeloner og nøgleparitet på tværs af alle 29 sprogfiler.

## Bidrag

Lav en fork, tilføj oversættelser i alle 29 filer i `src/i18n/locales/`, kør `npm run lint`, `npm test` og `npm run build`, og åbn en Pull Request.

## Tak

<div align="center">
  <img src="../../brand/taco.svg" alt="Taco" width="56" height="56" />

  <p>Mochy Skin Studio er skabt med kærlighed til fællesskabet. Hvis det hjælper dig, kan du give mig en taco på Ko-fi.</p>

  <a href="https://ko-fi.com/ghozd">
    <img src="https://img.shields.io/badge/Buy_me_a_taco-FF0000?style=for-the-badge&logo=ko-fi&logoColor=white" alt="Buy me a taco on Ko-fi" />
  </a>
</div>
