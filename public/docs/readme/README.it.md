<div align="center">
  <img src="../../brand/logo.png" alt="Mochy Skin Studio" width="96" height="96" />

  <h1>Mochy Skin Studio</h1>

  <p><strong>Editor visivo a livelli per progettare, tradurre, validare ed esportare skin, barre, menu, transizioni, schermate di avvio, shader AGSL e moduli <code>.mochyymodule.zip</code> per Mochy Music.</strong></p>

  <p>
    <a href="https://github.com/Gh0zd/Mochy-Skin-Studio"><img src="https://img.shields.io/github/last-commit/Gh0zd/Mochy-Skin-Studio?style=for-the-badge&label=Ultimo%20Commit" alt="Ultimo Commit"/></a>
    <img src="https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19"/>
    <img src="https://img.shields.io/badge/TypeScript-7-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 7"/>
    <img src="https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 8"/>
    <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4"/>
    <img src="https://img.shields.io/badge/Vitest-5-6E9F18?style=for-the-badge&logo=vitest&logoColor=white" alt="Vitest 5"/>
    <img src="https://img.shields.io/badge/Lingue-30-0EA5E9?style=for-the-badge" alt="30 Lingue"/>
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
    <strong>Italiano</strong> ·
    <a href="./README.is.md">Íslenska</a> ·
    <a href="./README.da.md">Dansk</a> ·
    <a href="./README.no.md">Norsk</a> ·
    <a href="./README.bn.md">বাংলা</a>
  </p>
</div>

---

> [!NOTE]
> L’editor funziona interamente lato client (SPA Vite) e salva le bozze in `localStorage`. Non servono database, server o chiavi API esterne.

> [!WARNING]
> Gli shader AGSL (`theme.screen`, `glass.agsl`, `boot.agsl`, `bar.shader`) richiedono **Android 13 o superiore** in Mochy Music. Testa sempre il `.mochyymodule.zip` su un dispositivo reale.

> [!TIP]
> Il salvataggio automatico locale ignora i file oltre **3,5 MB** per non superare la quota di `localStorage`. Esporta backup regolarmente.

## Screenshot

<table>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/01.png" alt="Editor visivo a livelli (Lettore)" width="100%" /><br />
      <sub><b>Editor visivo a livelli (Lettore)</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/02.png" alt="Transizioni ed effetti dal vivo" width="100%" /><br />
      <sub><b>Transizioni ed effetti dal vivo</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/03.png" alt="Sfondi animati del lettore" width="100%" /><br />
      <sub><b>Sfondi animati del lettore</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/04.png" alt="Schermata di avvio (boot.agsl)" width="100%" /><br />
      <sub><b>Schermata di avvio (boot.agsl)</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/05.png" alt="Identità e scheda della skin" width="100%" /><br />
      <sub><b>Identità e scheda della skin</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/06.png" alt="Pannello di esportazione (.mochyymodule.zip)" width="100%" /><br />
      <sub><b>Pannello di esportazione (.mochyymodule.zip)</b></sub>
    </td>
  </tr>
</table>

## Funzionalità

* **Editor visivo a livelli:** Selezione multipla, trasformazione, allineamento, snap, griglia, annulla/ripeti, Lettore, Testi e Coda.
* **Pulsanti e Mini/Barra unificati:** Icone Mochy, immagini (`image`/`imageOn`) e SVG più editor dedicato a MiniPlayer (`mini`), barra (`bar`) e `bar.shader`.
* **Menu, transizioni & AGSL:** Menu a bolla, interruttori ufficiali, avvio a livelli ed editor AGSL con controllo sintassi e limite di 64 KB.
* **9 modelli di progetto & 30 stili di livello:** Validati con il compilatore reale.
* **Interfaccia multilingue:** **30 lingue** (spagnolo predefinito + inglese + 28 dizionari) con **1.109 chiavi** ciascuna.

## Lingue supportate

**Spagnolo** è la lingua predefinita. Le altre **29 lingue** sono in `src/i18n/locales/` con **1.109 chiavi** ciascuna:

| Codice | Lingua | File | README |
| --- | --- | --- | --- |
| `es` | Español *(predefinito)* | Testo UI base | [README.md](../../../README.md) |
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

## Requisiti

* **Node.js:** Versione 20 o superiore.
* **npm:** Incluso con Node.js.
* **Browser moderno:** Con Canvas 2D e `localStorage`.
* **Dispositivo Android (opzionale):** Mochy Music per testare `.mochyymodule.zip`.

## Installazione e avvio rapido

```bash
git clone https://github.com/Gh0zd/Mochy-Skin-Studio.git
cd Mochy-Skin-Studio
npm install
npm run dev
```
Apri `http://localhost:3000` nel browser.

## Comandi disponibili

| Comando | Descrizione |
| --- | --- |
| `npm run dev` | Avvia Vite sulla porta `3000`. |
| `npm run build` | Crea la build di produzione in `dist/`. |
| `npm run preview` | Serve `dist/` in locale. |
| `npm run lint` | Controllo tipi con `tsc --noEmit`. |
| `npm test` | Esegue Vitest (`5` file, `112` test). |
| `npm run clean` | Elimina `dist/`. |
| `npm run generate:rules` | Rigenera le regole. |
| `npm run validate:rules` | Valida le regole di compatibilità. |

## Flusso di esportazione

1. Progetta **Lettore**, **Testi**, **Coda**, **Mini & Barra**, **Sfondi**, **Menu**, **Transizioni**, **Avvio**, **Identità** e **Shader**.
2. Parti rapidamente da un modello validato.
3. Premi **Esporta ZIP** (`Ctrl/Cmd + S`).
4. Regola le barre visibili e controlla `manifest.json`.
5. Scarica `.mochyymodule.zip` e installalo in Mochy Music.

## Struttura del progetto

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

## Qualità e test

```bash
npm run lint
npm test
npm run build
```

I test automatici verificano compilatore, transpiler AGSL→GLSL, backup, modelli e parità delle chiavi in tutti i 29 file lingua.

## Contribuire

Fai un fork, aggiungi le traduzioni in tutti i 29 file in `src/i18n/locales/`, esegui `npm run lint`, `npm test` e `npm run build` e apri una Pull Request.

## Grazie

<div align="center">
  <img src="../../brand/taco.svg" alt="Taco" width="56" height="56" />

  <p>Mochy Skin Studio è stato creato con tanto amore per la community. Se ti è utile, puoi offrirmi un taco su Ko-fi.</p>

  <a href="https://ko-fi.com/ghozd">
    <img src="https://img.shields.io/badge/Buy_me_a_taco-FF0000?style=for-the-badge&logo=ko-fi&logoColor=white" alt="Buy me a taco on Ko-fi" />
  </a>
</div>
