<div align="center">
  <img src="../../brand/logo.png" alt="Mochy Skin Studio" width="96" height="96" />

  <h1>Mochy Skin Studio</h1>

  <p><strong>Visuell lagredigerer for å designe, oversette, validere og eksportere skins, linjer, menyer, overganger, oppstartsskjermer, AGSL-shadere og <code>.mochyymodule.zip</code>-moduler for Mochy Music.</strong></p>

  <p>
    <a href="https://github.com/Gh0zd/Mochy-Skin-Studio"><img src="https://img.shields.io/github/last-commit/Gh0zd/Mochy-Skin-Studio?style=for-the-badge&label=Siste%20Commit" alt="Siste Commit"/></a>
    <img src="https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19"/>
    <img src="https://img.shields.io/badge/TypeScript-7-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 7"/>
    <img src="https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 8"/>
    <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4"/>
    <img src="https://img.shields.io/badge/Vitest-5-6E9F18?style=for-the-badge&logo=vitest&logoColor=white" alt="Vitest 5"/>
    <img src="https://img.shields.io/badge/Spr%C3%A5k-30-0EA5E9?style=for-the-badge" alt="30 Språk"/>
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
    <a href="./README.da.md">Dansk</a> ·
    <strong>Norsk</strong> ·
    <a href="./README.bn.md">বাংলা</a>
  </p>
</div>

---

> [!NOTE]
> Redigereren kjører helt i nettleseren (Vite SPA) og lagrer utkast i `localStorage`. Ingen database, server eller ekstern API-nøkkel kreves.

> [!WARNING]
> AGSL-shadere (`theme.screen`, `glass.agsl`, `boot.agsl`, `bar.shader`) krever **Android 13 eller nyere** i Mochy Music. Test alltid `.mochyymodule.zip` på en ekte enhet.

> [!TIP]
> Lokal autolagring hopper over skrivinger større enn **3,5 MB** for å beskytte `localStorage`. Eksporter sikkerhetskopi jevnlig.

## Skjermbilder

<table>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/01.png" alt="Visuell lagredigering (Spiller)" width="100%" /><br />
      <sub><b>Visuell lagredigering (Spiller)</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/02.png" alt="Overganger og effekter i sanntid" width="100%" /><br />
      <sub><b>Overganger og effekter i sanntid</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/03.png" alt="Animerte spillerbakgrunner" width="100%" /><br />
      <sub><b>Animerte spillerbakgrunner</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/04.png" alt="Oppstartsskjerm (boot.agsl)" width="100%" /><br />
      <sub><b>Oppstartsskjerm (boot.agsl)</b></sub>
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

## Funksjoner

* **Visuell lagredigerer:** Flervalg, transformering, justering, snap, rutenett, angre/gjør om samt Spiller-, Tekst- og Kø-sider.
* **Enhetlige knapper & Mini/Linje:** Mochy-ikoner, bilder (`image`/`imageOn`) og SVG pluss egen editor for MiniPlayer (`mini`), navigasjonslinje (`bar`) og `bar.shader`.
* **Menyer, overganger & AGSL:** Boblemenyer, hurtigbrytere, lagdelt oppstart og AGSL-editor med 64 KB-sjekk.
* **9 prosjektmaler & 30 lagstiler:** Validert mot den ekte kompilatoren.
* **Full flerspråklighet:** **30 språk** (spansk standard + engelsk + 28 ordbøker) med **1 109 nøkler** hver.

## Støttede språk

**Spansk** er standardspråket. De andre **29 språkene** ligger i `src/i18n/locales/` med **1 109 nøkler** hver:

| Kode | Språk | Fil | README |
| --- | --- | --- | --- |
| `es` | Español *(standard)* | Basis UI-tekst | [README.md](../../../README.md) |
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

* **Node.js:** Versjon 20 eller nyere.
* **npm:** Inkludert med Node.js.
* **Moderne nettleser:** Med Canvas 2D og `localStorage`.
* **Android-enhet (valgfritt):** Mochy Music for å teste `.mochyymodule.zip`.

## Installasjon & rask start

```bash
git clone https://github.com/Gh0zd/Mochy-Skin-Studio.git
cd Mochy-Skin-Studio
npm install
npm run dev
```
Åpne `http://localhost:3000` i nettleseren.

## Tilgjengelige kommandoer

| Kommando | Beskrivelse |
| --- | --- |
| `npm run dev` | Starter Vite på port `3000`. |
| `npm run build` | Bygger produksjonsversjon i `dist/`. |
| `npm run preview` | Forhåndsviser `dist/` lokalt. |
| `npm run lint` | Typesjekk med `tsc --noEmit`. |
| `npm test` | Kjører Vitest (`5` filer, `112` tester). |
| `npm run clean` | Fjerner `dist/`. |
| `npm run generate:rules` | Genererer regeldata på nytt. |
| `npm run validate:rules` | Validerer kompatibilitetsregler. |

## Eksportflyt

1. Design **Spiller**, **Tekst**, **Kø**, **Mini & Linje**, **Bakgrunner**, **Menyer**, **Overganger**, **Oppstart**, **Identitet** og **Shadere**.
2. Bruk en mal for å komme raskt i gang.
3. Klikk **Eksporter ZIP** (`Ctrl/Cmd + S`).
4. Velg synlige linjer og sjekk `manifest.json`.
5. Last ned `.mochyymodule.zip` og installer i Mochy Music.

## Prosjektstruktur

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

## Kvalitet & tester

```bash
npm run lint
npm test
npm run build
```

Automatiske tester sjekker kompilator, AGSL→GLSL-transpiler, sikkerhetskopier, maler og nøkkellikhet i alle 29 språkfiler.

## Bidra

Fork repoet, legg til oversettelser i alle 29 filene i `src/i18n/locales/`, kjør `npm run lint`, `npm test` og `npm run build`, og åpne en Pull Request.

## Takk

<div align="center">
  <img src="../../brand/taco.svg" alt="Taco" width="56" height="56" />

  <p>Mochy Skin Studio er laget med kjærlighet for fellesskapet. Hvis det er nyttig, kan du spandere en taco på meg på Ko-fi.</p>

  <a href="https://ko-fi.com/ghozd">
    <img src="https://img.shields.io/badge/Buy_me_a_taco-FF0000?style=for-the-badge&logo=ko-fi&logoColor=white" alt="Buy me a taco on Ko-fi" />
  </a>
</div>
