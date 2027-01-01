<div align="center">
  <img src="../../brand/logo.png" alt="Mochy Skin Studio" width="96" height="96" />

  <h1>Mochy Skin Studio</h1>

  <p><strong>Mochy Music ilə uyğun skin, panel, menyu, keçid, açılış ekranı, AGSL shader və <code>.mochyymodule.zip</code> modullarını dizayn etmək, tərcümə etmək, yoxlamaq və ixrac etmək üçün vizual qat redaktoru.</strong></p>

  <p>
    <a href="https://github.com/Gh0zd/Mochy-Skin-Studio"><img src="https://img.shields.io/github/last-commit/Gh0zd/Mochy-Skin-Studio?style=for-the-badge&label=Son%20Commit" alt="Son Commit"/></a>
    <img src="https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19"/>
    <img src="https://img.shields.io/badge/TypeScript-7-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 7"/>
    <img src="https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 8"/>
    <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4"/>
    <img src="https://img.shields.io/badge/Vitest-5-6E9F18?style=for-the-badge&logo=vitest&logoColor=white" alt="Vitest 5"/>
    <img src="https://img.shields.io/badge/Dill%C9%99r-30-0EA5E9?style=for-the-badge" alt="30 Dillər"/>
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
    <strong>Azərbaycan</strong> ·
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
> Redaktor tamamilə brauzerdə (Vite SPA) işləyir və qaralamaları `localStorage`-də saxlayır. Verilənlər bazası, server və ya xarici API açarı tələb olunmur.

> [!WARNING]
> AGSL shader-ləri (`theme.screen`, `glass.agsl`, `boot.agsl`, `bar.shader`) Mochy Music-də **Android 13 və ya yuxarı** tələb edir. `.mochyymodule.zip` faylını real cihazda sınayın.

> [!TIP]
> `localStorage` kvotasını qorumaq üçün **3.5 MB**-dan böyük avtoyaddaş yazıları ötürülür. Müntəzəm ehtiyat nüsxə ixrac edin.

## Ekran görüntüləri

<table>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/01.png" alt="Vizual qat redaktoru (Pleyer)" width="100%" /><br />
      <sub><b>Vizual qat redaktoru (Pleyer)</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/02.png" alt="Canlı keçidlər və effektlər" width="100%" /><br />
      <sub><b>Canlı keçidlər və effektlər</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/03.png" alt="Animasiyalı pleyer fonları" width="100%" /><br />
      <sub><b>Animasiyalı pleyer fonları</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/04.png" alt="Başlanğıc ekranı (boot.agsl)" width="100%" /><br />
      <sub><b>Başlanğıc ekranı (boot.agsl)</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/05.png" alt="Skin kimliyi və modul kartı" width="100%" /><br />
      <sub><b>Skin kimliyi və modul kartı</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/06.png" alt="İxrac paneli (.mochyymodule.zip)" width="100%" /><br />
      <sub><b>İxrac paneli (.mochyymodule.zip)</b></sub>
    </td>
  </tr>
</table>

## Xüsusiyyətlər

* **Vizual qat redaktoru:** Çoxlu seçim, çevirmə, düzləndirmə, snap, tor, geri al/təkrarla və Pleyer, Sözlər və Növbə səhifələri.
* **Vahid düymələr və Mini/Panel:** Mochy ikonları, şəkillər (`image`/`imageOn`) və SVG; ayrıca MiniPlayer (`mini`), panel (`bar`) və `bar.shader` redaktoru.
* **Menyular, keçidlər və AGSL:** Qabarcıq menyular, bir kliklə seçimlər, qatlı açılış ekranı və 64 KB yoxlamalı AGSL redaktoru.
* **9 layihə şablonu və 30 qat stili:** Real kompilyatorla təsdiqlənib.
* **Çoxdilli interfeys:** Hər birində **1,109 açar** olan **30 dil** (İspan defolt + İngilis + 28 müstəqil lüğət).

## Dəstəklənən dillər

**İspan dili** defolt dildir. Digər **29 dil** `src/i18n/locales/` qovluğunda hər biri **1,109 açarla** saxlanılır:

| Kod | Dil | Fayl | README |
| --- | --- | --- | --- |
| `es` | Español *(defolt)* | Əsas UI mətni | [README.md](../../../README.md) |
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

## Tələblər

* **Node.js:** 20 və ya yuxarı versiya.
* **npm:** Node.js ilə gəlir.
* **Müasir brauzer:** Canvas 2D və `localStorage` dəstəyi ilə.
* **Android cihaz (istəyə bağlı):** `.mochyymodule.zip` sınamaq üçün Mochy Music.

## Quraşdırma və sürətli başlanğıc

```bash
git clone https://github.com/Gh0zd/Mochy-Skin-Studio.git
cd Mochy-Skin-Studio
npm install
npm run dev
```
Brauzerdə `http://localhost:3000` ünvanını açın.

## Mövcud əmrlər

| Əmr | Təsvir |
| --- | --- |
| `npm run dev` | Vite-i `3000` portunda başladır. |
| `npm run build` | `dist/` qovluğunda production build yaradır. |
| `npm run preview` | `dist/` fayllarını yerli olaraq göstərir. |
| `npm run lint` | `tsc --noEmit` ilə tip yoxlaması edir. |
| `npm test` | Vitest testlərini işə salır (`5` fayl, `112` test). |
| `npm run clean` | `dist/` qovluğunu silir. |
| `npm run generate:rules` | Qaydaları yenidən yaradır. |
| `npm run validate:rules` | Uyğunluq qaydalarını yoxlayır. |

## İxrac axını

1. **Pleyer**, **Sözlər**, **Növbə**, **Mini və Panel**, **Arxa fon**, **Menyular**, **Keçidlər**, **Açılış**, **Kimlik** və **Shader** bölmələrini hazırlayın.
2. Sürətli başlamaq üçün şablondan istifadə edin.
3. **ZIP İxrac et** (`Ctrl/Cmd + S`) düyməsini basın.
4. Görünən panelləri seçin və `manifest.json`-a baxın.
5. `.mochyymodule.zip` endirin və Mochy Music-də quraşdırın.

## Layihə strukturu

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

## Keyfiyyət və testlər

```bash
npm run lint
npm test
npm run build
```

Avtomatik testlər kompilyatoru, AGSL→GLSL çeviricisini, ehtiyat nüsxələri, şablonları və 29 dil faylındakı açar uyğunluğunu yoxlayır.

## Töhfə vermək

Repozitoriyanı fork edin, yeni mətnləri `src/i18n/locales/` altındakı 29 faylın hamısına əlavə edin, `npm run lint`, `npm test` və `npm run build` işə salıb Pull Request açın.

## Təşəkkürlər

<div align="center">
  <img src="../../brand/taco.svg" alt="Taco" width="56" height="56" />

  <p>Mochy Skin Studio icma üçün sevgi ilə hazırlanıb. Faydalı oldusa, Ko-fi-də mənə bir tako hədiyyə edə bilərsiniz.</p>

  <a href="https://ko-fi.com/ghozd">
    <img src="https://img.shields.io/badge/Buy_me_a_taco-FF0000?style=for-the-badge&logo=ko-fi&logoColor=white" alt="Buy me a taco on Ko-fi" />
  </a>
</div>
