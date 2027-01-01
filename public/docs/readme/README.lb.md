<div align="center">
  <img src="../../brand/logo.png" alt="Mochy Skin Studio" width="96" height="96" />

  <h1>Mochy Skin Studio</h1>

  <p><strong>Visuelle Schichten-Editor fir Skins, Läischten, Menüen, Iwwergäng, Startschiermer, AGSL-Shaderen a <code>.mochyymodule.zip</code>-Moduler fir Mochy Music ze designen, iwwersetzen, validéieren an exportéieren.</strong></p>

  <p>
    <a href="https://github.com/Gh0zd/Mochy-Skin-Studio"><img src="https://img.shields.io/github/last-commit/Gh0zd/Mochy-Skin-Studio?style=for-the-badge&label=Leschte%20Commit" alt="Leschte Commit"/></a>
    <img src="https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19"/>
    <img src="https://img.shields.io/badge/TypeScript-7-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 7"/>
    <img src="https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 8"/>
    <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4"/>
    <img src="https://img.shields.io/badge/Vitest-5-6E9F18?style=for-the-badge&logo=vitest&logoColor=white" alt="Vitest 5"/>
    <img src="https://img.shields.io/badge/Sproochen-30-0EA5E9?style=for-the-badge" alt="30 Sproochen"/>
  </p>

  <p>
    <a href="../../../README.md">Español</a> ·
    <a href="./README.en.md">English</a> ·
    <a href="./README.nl.md">Nederlands</a> ·
    <a href="./README.ko.md">한국어</a> ·
    <a href="./README.ms.md">Bahasa Melayu</a> ·
    <a href="./README.ca.md">Català</a> ·
    <a href="./README.ar.md">العربية</a> ·
    <strong>Lëtzebuergesch</strong> ·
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
</div>

---

> [!NOTE]
> Den Editor leeft komplett am Browser (Vite SPA) a späichert Entwërf a `localStorage`. Et gëtt keng Datebank, kee Server a keen API-Schlëssel gebraucht.

> [!WARNING]
> AGSL-Shaderen (`theme.screen`, `glass.agsl`, `boot.agsl`, `bar.shader`) brauchen **Android 13 oder méi héich** a Mochy Music. Test de `.mochyymodule.zip` ëmmer op engem richtegen Apparat.

> [!TIP]
> Dat lokalt automatescht Späicheren iwwerspréngt Fichiere méi grouss wéi **3,5 MB** fir `localStorage` ze schützen. Exportéiert regelméisseg e Backup.

## Screenshots

<table>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/01.png" alt="Visuelle Schichten-Editor (Spiller)" width="100%" /><br />
      <sub><b>Visuelle Schichten-Editor (Spiller)</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/02.png" alt="Live-Iwwergäng an Effekter" width="100%" /><br />
      <sub><b>Live-Iwwergäng an Effekter</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/03.png" alt="Animéiert Spiller-Hannergrënn" width="100%" /><br />
      <sub><b>Animéiert Spiller-Hannergrënn</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/04.png" alt="Startbildschirm (boot.agsl)" width="100%" /><br />
      <sub><b>Startbildschirm (boot.agsl)</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/05.png" alt="Skin-Identitéit a Modulkaart" width="100%" /><br />
      <sub><b>Skin-Identitéit a Modulkaart</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/06.png" alt="Exportpanel (.mochyymodule.zip)" width="100%" /><br />
      <sub><b>Exportpanel (.mochyymodule.zip)</b></sub>
    </td>
  </tr>
</table>

## Funktiounen

* **Visuelle Schichten-Editor:** Interaktivt Leinwand mat Méifachauswiel, Transformatioun, Ausriichtung, Snap, Raster an Historique.
* **Eenheetlech Knäppercher & Mini/Läischt:** Mochy-Ikonen, Biller (`image`/`imageOn`) an SVG plus eegene MiniPlayer- a Navigatiounsläischt-Editor.
* **Menüen, Iwwergäng & AGSL:** Bubble-Menüen, séier Optiounen, Startschierm-Schichten an AGSL-Editor mat 64 KB Kontroll.
* **9 Projet-Virlagen & 30 Schichtestiler:** Direkt mam richtege Compiler validéiert.
* **Méisproocheg:** **30 Sproochen** (Spuenesch Standard + Englesch + 28 Dictionnairen) mat **1.109 Schlësselen** pro Sprooch.

## Ënnerstëtzt Sproochen

**Spuenesch** ass d’Standardsprooch. Déi aner **29 Sproochen** leien a `src/i18n/locales/` mat jee **1.109 Schlësselen**:

| Code | Sprooch | Fichier | README |
| --- | --- | --- | --- |
| `es` | Español *(Standard)* | Basis-Interface | [README.md](../../../README.md) |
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

## Viraussetzungen

* **Node.js:** Versioun 20 oder méi héich.
* **npm:** Bei Node.js dobäi.
* **Moderne Browser:** Mat Canvas 2D a `localStorage`.
* **Android-Apparat (optional):** Mochy Music fir `.mochyymodule.zip` ze testen.

## Installatioun & séiere Start

```bash
git clone https://github.com/Gh0zd/Mochy-Skin-Studio.git
cd Mochy-Skin-Studio
npm install
npm run dev
```
Maacht duerno `http://localhost:3000` am Browser op.

## Verfügbar Befehler

| Befehl | Beschreiwung |
| --- | --- |
| `npm run dev` | Start Vite op Port `3000`. |
| `npm run build` | Baut d’Produktiounsversioun a `dist/`. |
| `npm run preview` | Weist `dist/` lokal un. |
| `npm run lint` | Typprüfung mat `tsc --noEmit`. |
| `npm test` | Léist Vitest lafen (`5` Fichieren, `112` Tester). |
| `npm run clean` | Läscht `dist/`. |
| `npm run generate:rules` | Generéiert Reegelen nei. |
| `npm run validate:rules` | Validéiert Kompatibilitéitsreegelen. |

## Export-Oflaf

1. Design **Spiller**, **Liddtext**, **Waardeschlaang**, **Mini & Läischt**, **Hannergrënn**, **Menüen**, **Iwwergäng**, **Startschierm**, **Identitéit** a **Shaderen**.
2. Benotzt eng Virlag fir séier unzefänken.
3. Klickt **ZIP exportéieren** (`Ctrl/Cmd + S`).
4. Stellt siichtbar Läischten an a kontrolléiert `manifest.json`.
5. Lued `.mochyymodule.zip` erof an installéiert et a Mochy Music.

## Projetstruktur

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

## Qualitéit & Tester

```bash
npm run lint
npm test
npm run build
```

D’Tester prüfen de Compiler, den AGSL→GLSL-Transpiler, Backups, Virlagen an d’Schlësselgläichheet vun alle 29 Sproochfichieren.

## Bäidroen

Fork de Projet, setzt nei Iwwersetzungen an all 29 Fichieren a `src/i18n/locales/`, loosst `npm run lint`, `npm test` an `npm run build` lafen a maacht e Pull Request op.

## Merci

<div align="center">
  <img src="../../brand/taco.svg" alt="Taco" width="56" height="56" />

  <p>Mochy Skin Studio gouf mat vill Léift fir d’Communautéit gemaach. Wann et hëlleft, invitéier mech op en Taco op Ko-fi.</p>

  <a href="https://ko-fi.com/ghozd">
    <img src="https://img.shields.io/badge/Buy_me_a_taco-FF0000?style=for-the-badge&logo=ko-fi&logoColor=white" alt="Buy me a taco on Ko-fi" />
  </a>
</div>
