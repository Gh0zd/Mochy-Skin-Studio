<div align="center">
  <img src="../../brand/logo.png" alt="Mochy Skin Studio" width="96" height="96" />

  <h1>Mochy Skin Studio</h1>

  <p><strong>Editor lapisan visual untuk merancang, menerjemahkan, memvalidasi, dan mengekspor skin, bar, menu, transisi, layar awal, shader AGSL, dan modul <code>.mochyymodule.zip</code> untuk Mochy Music.</strong></p>

  <p>
    <a href="https://github.com/Gh0zd/Mochy-Skin-Studio"><img src="https://img.shields.io/github/last-commit/Gh0zd/Mochy-Skin-Studio?style=for-the-badge&label=Commit%20Terakhir" alt="Commit Terakhir"/></a>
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
    <strong>Bahasa Indonesia</strong> ·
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
> Editor berjalan sepenuhnya di sisi klien (Vite SPA) dan menyimpan draf di `localStorage`. Tidak memerlukan database, server, atau kunci API eksternal.

> [!WARNING]
> Shader AGSL (`theme.screen`, `glass.agsl`, `boot.agsl`, `bar.shader`) memerlukan **Android 13 atau lebih baru** di Mochy Music. Selalu uji `.mochyymodule.zip` di perangkat asli.

> [!TIP]
> Simpan otomatis lokal melewati penulisan lebih dari **3,5 MB** agar kuota `localStorage` tidak penuh. Ekspor cadangan secara berkala.

## Tangkapan Layar

<table>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/01.png" alt="Editor lapisan visual (Pemutar)" width="100%" /><br />
      <sub><b>Editor lapisan visual (Pemutar)</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/02.png" alt="Transisi dan efek langsung" width="100%" /><br />
      <sub><b>Transisi dan efek langsung</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/03.png" alt="Latar belakang pemutar animasi" width="100%" /><br />
      <sub><b>Latar belakang pemutar animasi</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/04.png" alt="Layar startup (boot.agsl)" width="100%" /><br />
      <sub><b>Layar startup (boot.agsl)</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/05.png" alt="Identitas dan kartu skin" width="100%" /><br />
      <sub><b>Identitas dan kartu skin</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/06.png" alt="Panel ekspor (.mochyymodule.zip)" width="100%" /><br />
      <sub><b>Panel ekspor (.mochyymodule.zip)</b></sub>
    </td>
  </tr>
</table>

## Fitur

* **Editor lapisan visual:** Kanvas interaktif dengan multi-pilih, transformasi, perataan, snap, grid, urungkan/ulangi serta halaman Pemutar, Lirik, dan Antrean.
* **Tombol & Mini/Bar terpadu:** Ikon Mochy, Gambar (`image`/`imageOn`), dan SVG serta editor khusus MiniPlayer (`mini`), bilah navigasi (`bar`), dan `bar.shader`.
* **Menu, transisi & AGSL:** Menu gelembung, sakelar cepat, layar awal berlapis, dan editor AGSL dengan validasi sintaks serta batas 64 KB.
* **9 templat proyek & 30 gaya lapisan:** Tervalidasi dengan kompiler asli.
* **Antarmuka multibahasa:** **30 bahasa** (Spanyol bawaan + Inggris + 28 kamus mandiri) dengan **1.109 kunci** per bahasa.

## Bahasa yang didukung

**Spanyol** adalah bahasa bawaan. **29 bahasa** lainnya ada di `src/i18n/locales/` dengan masing-masing **1.109 kunci**:

| Kode | Bahasa (asli) | Berkas | README |
| --- | --- | --- | --- |
| `es` | Español *(bawaan)* | Teks UI dasar | [README.md](../../../README.md) |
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

## Persyaratan

* **Node.js:** Versi 20 atau lebih tinggi.
* **npm:** Termasuk dalam Node.js.
* **Peramban modern:** Mendukung Canvas 2D dan `localStorage`.
* **Perangkat Android (opsional):** Mochy Music untuk menguji `.mochyymodule.zip`.

## Instalasi & mulai cepat

```bash
git clone https://github.com/Gh0zd/Mochy-Skin-Studio.git
cd Mochy-Skin-Studio
npm install
npm run dev
```
Lalu buka `http://localhost:3000` di peramban.

## Perintah yang tersedia

| Perintah | Deskripsi |
| --- | --- |
| `npm run dev` | Menjalankan Vite pada port `3000`. |
| `npm run build` | Membuat build produksi di `dist/`. |
| `npm run preview` | Pratinjau lokal `dist/`. |
| `npm run lint` | Cek tipe dengan `tsc --noEmit`. |
| `npm test` | Menjalankan Vitest (`5` berkas, `112` tes). |
| `npm run clean` | Menghapus folder `dist/`. |
| `npm run generate:rules` | Membuat ulang data aturan. |
| `npm run validate:rules` | Memvalidasi aturan kompatibilitas. |

## Alur ekspor

1. Rancang **Pemutar**, **Lirik**, **Antrean**, **Mini & Bar**, **Latar**, **Menu**, **Transisi**, **Mulai**, **Identitas**, dan **Shader**.
2. Gunakan templat untuk memulai lebih cepat.
3. Klik **Ekspor ZIP** (`Ctrl/Cmd + S`).
4. Atur bilah yang terlihat dan periksa `manifest.json`.
5. Unduh `.mochyymodule.zip` dan pasang di Mochy Music.

## Struktur proyek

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

## Kualitas & pengujian

```bash
npm run lint
npm test
npm run build
```

Tes otomatis memeriksa kompiler, transpiler AGSL→GLSL, cadangan, templat, dan kesamaan kunci di seluruh 29 berkas bahasa.

## Berkontribusi

Fork repositori ini, tambahkan terjemahan ke semua 29 berkas di `src/i18n/locales/`, jalankan `npm run lint`, `npm test`, dan `npm run build`, lalu buka Pull Request.

## Terima kasih

<div align="center">
  <img src="../../brand/taco.svg" alt="Taco" width="56" height="56" />

  <p>Mochy Skin Studio dibuat dengan penuh cinta untuk komunitas. Jika bermanfaat, kamu bisa mentraktirku taco di Ko-fi.</p>

  <a href="https://ko-fi.com/ghozd">
    <img src="https://img.shields.io/badge/Buy_me_a_taco-FF0000?style=for-the-badge&logo=ko-fi&logoColor=white" alt="Buy me a taco on Ko-fi" />
  </a>
</div>
