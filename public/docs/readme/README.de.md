<div align="center">
  <img src="../../brand/logo.png" alt="Mochy Skin Studio" width="96" height="96" />

  <h1>Mochy Skin Studio</h1>

  <p><strong>Visueller Ebenen-Editor zum Entwerfen, Übersetzen, Validieren und Exportieren von Skins, Leisten, Menüs, Übergängen, Startscreens, AGSL-Shadern und <code>.mochyymodule.zip</code>-Modulen für Mochy Music.</strong></p>

  <p>
    <a href="https://github.com/Gh0zd/Mochy-Skin-Studio"><img src="https://img.shields.io/github/last-commit/Gh0zd/Mochy-Skin-Studio?style=for-the-badge&label=Letzter%20Commit" alt="Letzter Commit"/></a>
    <img src="https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19"/>
    <img src="https://img.shields.io/badge/TypeScript-7-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 7"/>
    <img src="https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 8"/>
    <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4"/>
    <img src="https://img.shields.io/badge/Vitest-5-6E9F18?style=for-the-badge&logo=vitest&logoColor=white" alt="Vitest 5"/>
    <img src="https://img.shields.io/badge/Sprachen-30-0EA5E9?style=for-the-badge" alt="30 Sprachen"/>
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
    <strong>Deutsch</strong> ·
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
> Der Editor läuft vollständig clientseitig (Vite SPA) und speichert Entwürfe in `localStorage`. Keine Datenbank, kein Server und keine externen API-Schlüssel erforderlich.

> [!WARNING]
> AGSL-Shader (`theme.screen`, `glass.agsl`, `boot.agsl`, `bar.shader`) benötigen **Android 13 oder höher** in Mochy Music. Teste die exportierte `.mochyymodule.zip` immer auf einem echten Gerät.

> [!TIP]
> Das lokale automatische Speichern überspringt Dateien über **3,5 MB**, um das `localStorage`-Limit einzuhalten. Exportiere regelmäßig Backups.

## Screenshots

<table>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/01.png" alt="Visueller Ebenen-Editor (Player)" width="100%" /><br />
      <sub><b>Visueller Ebenen-Editor (Player)</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/02.png" alt="Live-Übergänge und Effekte" width="100%" /><br />
      <sub><b>Live-Übergänge und Effekte</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/03.png" alt="Animierte Player-Hintergründe" width="100%" /><br />
      <sub><b>Animierte Player-Hintergründe</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/04.png" alt="Startbildschirm (boot.agsl)" width="100%" /><br />
      <sub><b>Startbildschirm (boot.agsl)</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/05.png" alt="Skin-Identität und Modulkarte" width="100%" /><br />
      <sub><b>Skin-Identität und Modulkarte</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/06.png" alt="Exportpanel (.mochyymodule.zip)" width="100%" /><br />
      <sub><b>Exportpanel (.mochyymodule.zip)</b></sub>
    </td>
  </tr>
</table>

## Funktionen

* **Visueller Ebenen-Editor:** Interaktive Zeichenfläche mit Mehrfachauswahl, Transformation, Ausrichtung, Snap, Raster, Rückgängig/Wiederholen sowie Player-, Liedtext- und Warteschlangen-Seiten.
* **Einheitliche Buttons & Mini/Leiste:** Mochy-Icons, Bilder (`image`/`imageOn`) und SVG sowie ein eigener Bereich für MiniPlayer (`mini`), Leiste (`bar`) und `bar.shader`.
* **Menüs, Übergänge & AGSL:** Bubble-Menüs, offizielle Schalter, ebenenbasierte Startscreens und ein AGSL-Editor mit Syntax- und 64-KB-Prüfung.
* **9 Projektvorlagen & 30 Ebenenstile:** Geprüft gegen die echten Compiler-Fähigkeiten.
* **Vollständig mehrsprachig:** **30 Sprachen** (Spanisch Standard + Englisch + 28 eigene Wörterbücher) mit je **1.109 Schlüsseln**.

## Unterstützte Sprachen

**Spanisch** ist die Standardsprache. Die übrigen **29 Sprachen** liegen in `src/i18n/locales/` mit je **1.109 Schlüsseln**:

| Code | Sprache (nativ) | Datei | README |
| --- | --- | --- | --- |
| `es` | Español *(Standard)* | Basis-UI-Text | [README.md](../../../README.md) |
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

## Voraussetzungen

* **Node.js:** Version 20 oder höher.
* **npm:** Im Lieferumfang von Node.js.
* **Moderner Browser:** Mit Canvas 2D und `localStorage`.
* **Android-Gerät (optional):** Mochy Music zum Testen von `.mochyymodule.zip`.

## Installation & Schnellstart

```bash
git clone https://github.com/Gh0zd/Mochy-Skin-Studio.git
cd Mochy-Skin-Studio
npm install
npm run dev
```
Öffne anschließend `http://localhost:3000` im Browser.

## Verfügbare Befehle

| Befehl | Beschreibung |
| --- | --- |
| `npm run dev` | Startet Vite auf Port `3000`. |
| `npm run build` | Erstellt das Produktions-Build in `dist/`. |
| `npm run preview` | Liefert `dist/` lokal aus. |
| `npm run lint` | Typprüfung mit `tsc --noEmit`. |
| `npm test` | Führt Vitest aus (`5` Dateien, `112` Tests). |
| `npm run clean` | Löscht `dist/`. |
| `npm run generate:rules` | Erstellt Regeldateien neu. |
| `npm run validate:rules` | Prüft Kompatibilitätsregeln. |

## Export-Ablauf

1. Gestalte **Player**, **Liedtext**, **Warteschlange**, **Mini & Leiste**, **Hintergründe**, **Menüs**, **Übergänge**, **Startscreen**, **Identität** und **Shader**.
2. Nutze eine geprüfte Vorlage als Ausgangspunkt.
3. Klicke auf **ZIP exportieren** (`Ctrl/Cmd + S`).
4. Stelle sichtbare Leisten ein und prüfe `manifest.json`.
5. Lade `.mochyymodule.zip` herunter und installiere es in Mochy Music.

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

## Qualität & Tests

```bash
npm run lint
npm test
npm run build
```

Automatisierte Tests prüfen Compiler, AGSL→GLSL-Transpiler, Backups, Vorlagen und Schlüsselparität über alle 29 Sprachdateien.

## Mitwirken

Forke das Repository, füge Übersetzungen in alle 29 Dateien unter `src/i18n/locales/` ein, führe `npm run lint`, `npm test` und `npm run build` aus und öffne einen Pull Request.

## Danke

<div align="center">
  <img src="../../brand/taco.svg" alt="Taco" width="56" height="56" />

  <p>Mochy Skin Studio wurde mit viel Liebe für die Community erstellt. Wenn es dir hilft, kannst du mir auf Ko-fi einen Taco ausgeben.</p>

  <a href="https://ko-fi.com/ghozd">
    <img src="https://img.shields.io/badge/Buy_me_a_taco-FF0000?style=for-the-badge&logo=ko-fi&logoColor=white" alt="Buy me a taco on Ko-fi" />
  </a>
</div>
