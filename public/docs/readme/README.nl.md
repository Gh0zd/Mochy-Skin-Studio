<div align="center">
  <img src="../../brand/logo.png" alt="Mochy Skin Studio" width="96" height="96" />

  <h1>Mochy Skin Studio</h1>

  <p><strong>Visuele laageditor om skins, balken, menu’s, overgangen, opstartschermen, AGSL-shaders en <code>.mochyymodule.zip</code>-modules voor Mochy Music te ontwerpen, vertalen, valideren en exporteren.</strong></p>

  <p>
    <a href="https://github.com/Gh0zd/Mochy-Skin-Studio"><img src="https://img.shields.io/github/last-commit/Gh0zd/Mochy-Skin-Studio?style=for-the-badge&label=Laatste%20Commit" alt="Laatste Commit"/></a>
    <img src="https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19"/>
    <img src="https://img.shields.io/badge/TypeScript-7-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 7"/>
    <img src="https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 8"/>
    <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4"/>
    <img src="https://img.shields.io/badge/Vitest-5-6E9F18?style=for-the-badge&logo=vitest&logoColor=white" alt="Vitest 5"/>
    <img src="https://img.shields.io/badge/Talen-30-0EA5E9?style=for-the-badge" alt="30 Talen"/>
  </p>

  <p>
    <a href="../../../README.md">Español</a> ·
    <a href="./README.en.md">English</a> ·
    <strong>Nederlands</strong> ·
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
</div>

---

> [!NOTE]
> De editor draait volledig in de browser (Vite SPA) en slaat concepten op in `localStorage`. Er is geen database, server of externe API-sleutel nodig.

> [!WARNING]
> AGSL-shaders (`theme.screen`, `glass.agsl`, `boot.agsl`, `bar.shader`) vereisen **Android 13 of hoger** in Mochy Music. Test de geëxporteerde `.mochyymodule.zip` altijd op een echt toestel.

> [!TIP]
> Lokaal automatisch opslaan slaat bestanden groter dan **3,5 MB** over om de `localStorage`-limiet te beschermen. Exporteer regelmatig een back-up.

## Schermafbeeldingen

<table>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/01.png" alt="Visuele laageditor (Speler)" width="100%" /><br />
      <sub><b>Visuele laageditor (Speler)</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/02.png" alt="Live overgangen en effecten" width="100%" /><br />
      <sub><b>Live overgangen en effecten</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/03.png" alt="Geanimeerde spelerachtergronden" width="100%" /><br />
      <sub><b>Geanimeerde spelerachtergronden</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/04.png" alt="Opstartscherm (boot.agsl)" width="100%" /><br />
      <sub><b>Opstartscherm (boot.agsl)</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/05.png" alt="Skin-identiteit en modulekaart" width="100%" /><br />
      <sub><b>Skin-identiteit en modulekaart</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/06.png" alt="Exportpaneel (.mochyymodule.zip)" width="100%" /><br />
      <sub><b>Exportpaneel (.mochyymodule.zip)</b></sub>
    </td>
  </tr>
</table>

## Functies

* **Visuele laageditor:** Interactief canvas met meervoudige selectie, transformatie, uitlijning, snap, raster, ongedaan maken/opnieuw en ondersteuning voor Speler, Songtekst, Wachtrij en eigen bladen.
* **Uniforme knoppen & Mini/Balk:** Gedeelde opmaak voor knoppen (**Mochy-icoon**, **Afbeelding** met `image`/`imageOn`, **SVG**) en een aparte sectie voor MiniPlayer (`mini`), navigatiebalk (`bar`) en `bar.shader`.
* **Menu’s, overgangen & AGSL:** Bubbelmenu’s, optieschakelaars, geanimeerde opstartschermen en een AGSL-editor met syntaxis- en 64 KB-controle.
* **9 projectsjablonen & 30 laagstijlen:** Direct klaar en gevalideerd met de echte compiler.
* **Volledig meertalig:** **30 talen** (Spaans standaard + Engels + 28 eigen vertalingen) met **1.109 sleutels** per taal en automatische detectie.

## Ondersteunde talen

**Spaans** is de standaardtaal. De overige **29 talen** staan in `src/i18n/locales/` met elk **1.109 sleutels**, gecontroleerd door Vitest:

| Code | Taal (eigen naam) | Bestand | README |
| --- | --- | --- | --- |
| `es` | Español *(standaard)* | Basisinterface | [README.md](../../../README.md) |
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

## Vereisten

* **Node.js:** versie 20 of hoger.
* **npm:** meegeleverd met Node.js.
* **Moderne browser:** met Canvas 2D en `localStorage`.
* **Android-toestel (optioneel):** Mochy Music om `.mochyymodule.zip` te testen.

## Installatie & snelstart

```bash
git clone https://github.com/Gh0zd/Mochy-Skin-Studio.git
cd Mochy-Skin-Studio
npm install
npm run dev
```
Open daarna `http://localhost:3000`.

## Beschikbare commando’s

| Commando | Beschrijving |
| --- | --- |
| `npm run dev` | Start Vite op poort `3000`. |
| `npm run build` | Maakt de productiebuild in `dist/`. |
| `npm run preview` | Serveert `dist/` lokaal. |
| `npm run lint` | Typecontrole met `tsc --noEmit`. |
| `npm test` | Voert Vitest uit (`5` bestanden, `112` tests). |
| `npm run clean` | Verwijdert `dist/`. |
| `npm run generate:rules` | Genereert regelbestanden opnieuw. |
| `npm run validate:rules` | Controleert compatibiliteitsregels. |

## Exportproces

1. Ontwerp **Speler**, **Songtekst**, **Wachtrij**, **Mini & Balk**, **Achtergronden**, **Menu’s**, **Overgangen**, **Opstarten**, **Identiteit** en **Shaders**.
2. Gebruik een sjabloon of laagstijl voor een snelle start.
3. Klik op **ZIP exporteren** (`Ctrl/Cmd + S`).
4. Stel zichtbare balken in en controleer `manifest.json`.
5. Download `.mochyymodule.zip` en installeer in Mochy Music.

## Projectstructuur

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

## Kwaliteit & tests

```bash
npm run lint
npm test
npm run build
```

De tests controleren de compiler, AGSL→GLSL-transpiler, back-ups, sjablonen en volledige sleutelpariteit in alle 29 taalbestanden.

## Bijdragen

Maak een fork, voeg nieuwe vertalingen toe aan alle 29 bestanden in `src/i18n/locales/`, draai `npm run lint`, `npm test` en `npm run build` en open een Pull Request.

## Bedankt

<div align="center">
  <img src="../../brand/taco.svg" alt="Taco" width="56" height="56" />

  <p>Mochy Skin Studio is met liefde gemaakt voor de community. Als het je helpt, mag je me een taco trakteren op Ko-fi.</p>

  <a href="https://ko-fi.com/ghozd">
    <img src="https://img.shields.io/badge/Buy_me_a_taco-FF0000?style=for-the-badge&logo=ko-fi&logoColor=white" alt="Buy me a taco on Ko-fi" />
  </a>
</div>
