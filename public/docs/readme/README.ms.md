<div align="center">
  <img src="../../brand/logo.png" alt="Mochy Skin Studio" width="96" height="96" />

  <h1>Mochy Skin Studio</h1>

  <p><strong>Editor visual berasaskan lapisan untuk mereka, menterjemah, mengesahkan dan mengeksport skin, bar, menu, peralihan, skrin permulaan, shader AGSL dan modul <code>.mochyymodule.zip</code> bagi Mochy Music.</strong></p>

  <p>
    <a href="https://github.com/Gh0zd/Mochy-Skin-Studio"><img src="https://img.shields.io/github/last-commit/Gh0zd/Mochy-Skin-Studio?style=for-the-badge&label=Komit%20Terakhir" alt="Komit Terakhir"/></a>
    <img src="https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19"/>
    <img src="https://img.shields.io/badge/TypeScript-7-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 7"/>
    <img src="https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 8"/>
    <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4"/>
    <img src="https://img.shields.io/badge/Vitest-5-6E9F18?style=for-the-badge&logo=vitest&logoColor=white" alt="Vitest 5"/>
    <img src="https://img.shields.io/badge/Bahasa-30-0EA5E9?style=for-the-badge" alt="30 Bahasa"/>
  </p>

  <p>
    <a href="../../../README.md">Español</a> ·
    <a href="./README.en.md">English</a> ·
    <a href="./README.nl.md">Nederlands</a> ·
    <a href="./README.ko.md">한국어</a> ·
    <strong>Bahasa Melayu</strong> ·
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
> Editor ini berjalan sepenuhnya di sisi klien (Vite SPA) dan menyimpan draf dalam `localStorage`. Tiada pangkalan data, pelayan atau kunci API luaran diperlukan.

> [!WARNING]
> Shader AGSL (`theme.screen`, `glass.agsl`, `boot.agsl`, `bar.shader`) memerlukan **Android 13 atau lebih baharu** dalam Mochy Music. Uji fail `.mochyymodule.zip` pada peranti sebenar.

> [!TIP]
> Autosimpan tempatan melangkau penulisan melebihi **3.5 MB** bagi mengelakkan kuota `localStorage` penuh. Eksport sandaran secara berkala.

## Tangkapan Skrin

<table>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/01.png" alt="Editor lapisan visual (Pemain)" width="100%" /><br />
      <sub><b>Editor lapisan visual (Pemain)</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/02.png" alt="Peralihan dan kesan langsung" width="100%" /><br />
      <sub><b>Peralihan dan kesan langsung</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/03.png" alt="Latar belakang pemain beranimasi" width="100%" /><br />
      <sub><b>Latar belakang pemain beranimasi</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/04.png" alt="Skrin permulaan (boot.agsl)" width="100%" /><br />
      <sub><b>Skrin permulaan (boot.agsl)</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/05.png" alt="Identiti kulit dan kad modul" width="100%" /><br />
      <sub><b>Identiti kulit dan kad modul</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/06.png" alt="Panel eksport (.mochyymodule.zip)" width="100%" /><br />
      <sub><b>Panel eksport (.mochyymodule.zip)</b></sub>
    </td>
  </tr>
</table>

## Ciri-ciri

* **Editor lapisan visual:** Kanvas interaktif dengan pelbagai pilihan, transformasi, penjajaran, snap, grid, buat asal/semula serta halaman Pemain, Lirik dan Giliran.
* **Butang & Mini/Bar seragam:** Menyokong **Ikon Mochy**, **Imej** (`image`/`imageOn`) dan **SVG**, selain editor khas MiniPlayer (`mini`), bar navigasi (`bar`) dan `bar.shader`.
* **Menu, peralihan & AGSL:** Menu buih, suis pilihan rasmi, skrin permulaan berlapis serta editor AGSL dengan semakan sintaks dan had 64 KB.
* **9 templat projek & 30 gaya lapisan:** Disahkan terus dengan pengkompil sebenar.
* **Antara muka pelbagai bahasa:** **30 bahasa** (Sepanyol lalai + Inggeris + 28 kamus bebas) dengan **1,109 kunci** setiap satu.

## Bahasa yang disokong

**Sepanyol** ialah bahasa lalai. **29 bahasa** lain disimpan dalam `src/i18n/locales/` dengan **1,109 kunci** setiap satu dan disemak oleh Vitest:

| Kod | Bahasa (asli) | Fail | README |
| --- | --- | --- | --- |
| `es` | Español *(lalai)* | Teks UI asas | [README.md](../../../README.md) |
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

## Keperluan

* **Node.js:** Versi 20 atau lebih tinggi.
* **npm:** Disertakan bersama Node.js.
* **Pelayar moden:** Menyokong Canvas 2D dan `localStorage`.
* **Peranti Android (pilihan):** Mochy Music untuk menguji `.mochyymodule.zip`.

## Pemasangan & mula pantas

```bash
git clone https://github.com/Gh0zd/Mochy-Skin-Studio.git
cd Mochy-Skin-Studio
npm install
npm run dev
```
Buka `http://localhost:3000` dalam pelayar anda.

## Arahan tersedia

| Arahan | Penerangan |
| --- | --- |
| `npm run dev` | Mulakan pelayan Vite pada port `3000`. |
| `npm run build` | Hasilkan binaan produksi dalam `dist/`. |
| `npm run preview` | Pratonton `dist/` secara tempatan. |
| `npm run lint` | Semakan jenis dengan `tsc --noEmit`. |
| `npm test` | Jalankan ujian Vitest (`5` fail, `112` ujian). |
| `npm run clean` | Padam folder `dist/`. |
| `npm run generate:rules` | Jana semula data peraturan. |
| `npm run validate:rules` | Sahkan peraturan keserasian Mochy. |

## Aliran eksport

1. Reka **Pemain**, **Lirik**, **Giliran**, **Mini & Bar**, **Latar**, **Menu**, **Peralihan**, **Permulaan**, **Identiti** dan **Shader**.
2. Gunakan templat atau gaya pantas untuk bermula.
3. Klik **Eksport ZIP** (`Ctrl/Cmd + S`).
4. Laraskan bar kelihatan dan semak `manifest.json`.
5. Muat turun `.mochyymodule.zip` dan pasang dalam Mochy Music.

## Struktur projek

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

## Kualiti & ujian

```bash
npm run lint
npm test
npm run build
```

Ujian automatik mengesahkan pengkompil, transpiler AGSL→GLSL, sandaran, templat dan kesamaan kunci bagi 29 fail bahasa.

## Menyumbang

Fork repositori ini, tambah terjemahan ke dalam kesemua 29 fail `src/i18n/locales/`, jalankan `npm run lint`, `npm test` dan `npm run build`, kemudian buka Pull Request.

## Terima kasih

<div align="center">
  <img src="../../brand/taco.svg" alt="Taco" width="56" height="56" />

  <p>Mochy Skin Studio dibina dengan penuh kasih sayang untuk komuniti. Jika ia membantu, belanjalah saya taco di Ko-fi.</p>

  <a href="https://ko-fi.com/ghozd">
    <img src="https://img.shields.io/badge/Buy_me_a_taco-FF0000?style=for-the-badge&logo=ko-fi&logoColor=white" alt="Buy me a taco on Ko-fi" />
  </a>
</div>
