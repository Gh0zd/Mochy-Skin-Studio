<div align="center">
  <img src="../../brand/logo.png" alt="Mochy Skin Studio" width="96" height="96" />

  <h1>Mochy Skin Studio</h1>

  <p><strong>Mochy Music uyumlu skin, çubuk, menü, geçiş, açılış ekranı, AGSL shader ve <code>.mochyymodule.zip</code> modüllerini tasarlamak, çevirmek, doğrulamak ve dışa aktarmak için görsel katman editörü.</strong></p>

  <p>
    <a href="https://github.com/Gh0zd/Mochy-Skin-Studio"><img src="https://img.shields.io/github/last-commit/Gh0zd/Mochy-Skin-Studio?style=for-the-badge&label=Son%20Commit" alt="Son Commit"/></a>
    <img src="https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19"/>
    <img src="https://img.shields.io/badge/TypeScript-7-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 7"/>
    <img src="https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 8"/>
    <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4"/>
    <img src="https://img.shields.io/badge/Vitest-5-6E9F18?style=for-the-badge&logo=vitest&logoColor=white" alt="Vitest 5"/>
    <img src="https://img.shields.io/badge/Dil-30-0EA5E9?style=for-the-badge" alt="30 Dil"/>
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
    <strong>Türkçe</strong> ·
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
> Editör tamamen tarayıcıda (Vite SPA) çalışır ve taslakları `localStorage` içinde saklar. Veritabanı, sunucu veya harici API anahtarı gerekmez.

> [!WARNING]
> AGSL shader’ları (`theme.screen`, `glass.agsl`, `boot.agsl`, `bar.shader`) Mochy Music’te **Android 13 veya üstünü** gerektirir. Dışa aktarılan `.mochyymodule.zip` dosyasını gerçek cihazda test edin.

> [!TIP]
> `localStorage` kotasını korumak için **3,5 MB** üzeri otomatik kayıtlar atlanır. Düzenli yedek almayı unutmayın.

## Ekran Görüntüleri

<table>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/01.png" alt="Görsel katman düzenleyici (Oynatıcı)" width="100%" /><br />
      <sub><b>Görsel katman düzenleyici (Oynatıcı)</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/02.png" alt="Canlı geçişler ve efektler" width="100%" /><br />
      <sub><b>Canlı geçişler ve efektler</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/03.png" alt="Animasyonlu oynatıcı arka planları" width="100%" /><br />
      <sub><b>Animasyonlu oynatıcı arka planları</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/04.png" alt="Başlangıç ekranı (boot.agsl)" width="100%" /><br />
      <sub><b>Başlangıç ekranı (boot.agsl)</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/05.png" alt="Skin kimliği ve modül kartı" width="100%" /><br />
      <sub><b>Skin kimliği ve modül kartı</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/06.png" alt="Dışa aktarma paneli (.mochyymodule.zip)" width="100%" /><br />
      <sub><b>Dışa aktarma paneli (.mochyymodule.zip)</b></sub>
    </td>
  </tr>
</table>

## Özellikler

* **Görsel katman editörü:** Çoklu seçim, dönüştürme, hizalama, snap, ızgara, geri al/yinele ile Oynatıcı, Şarkı Sözleri ve Sıra sayfaları.
* **Birleşik düğmeler & Mini/Çubuk:** Mochy ikonu, görsel (`image`/`imageOn`) ve SVG desteği; MiniPlayer (`mini`), gezinme çubuğu (`bar`) ve `bar.shader` editörü.
* **Menüler, geçişler & AGSL:** Balon menüler, tek tık anahtarlar, katmanlı açılış ekranları ve 64 KB kontrollü AGSL editörü.
* **9 proje şablonu & 30 katman stili:** Gerçek derleyici ile doğrulanmıştır.
* **Tam çok dilli arayüz:** Her biri **1.109 anahtara** sahip **30 dil** (İspanyolca varsayılan + İngilizce + 28 bağımsız sözlük).

## Desteklenen diller

**İspanyolca** varsayılan dildir. Diğer **29 dil** `src/i18n/locales/` altında her biri **1.109 anahtarla** yer alır:

| Kod | Dil (yerel) | Dosya | README |
| --- | --- | --- | --- |
| `es` | Español *(varsayılan)* | Temel arayüz metni | [README.md](../../../README.md) |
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

## Gereksinimler

* **Node.js:** Sürüm 20 veya üzeri.
* **npm:** Node.js ile birlikte gelir.
* **Modern tarayıcı:** Canvas 2D ve `localStorage` destekli.
* **Android cihaz (isteğe bağlı):** `.mochyymodule.zip` testi için Mochy Music.

## Kurulum ve hızlı başlangıç

```bash
git clone https://github.com/Gh0zd/Mochy-Skin-Studio.git
cd Mochy-Skin-Studio
npm install
npm run dev
```
Ardından tarayıcıda `http://localhost:3000` adresini açın.

## Kullanılabilir komutlar

| Komut | Açıklama |
| --- | --- |
| `npm run dev` | `3000` portunda Vite başlatır. |
| `npm run build` | `dist/` klasörüne üretim derlemesi yapar. |
| `npm run preview` | `dist/` içeriğini yerelde sunar. |
| `npm run lint` | `tsc --noEmit` ile tip denetimi yapar. |
| `npm test` | Vitest çalıştırır (`5` dosya, `112` test). |
| `npm run clean` | `dist/` klasörünü siler. |
| `npm run generate:rules` | Kural verilerini yeniden oluşturur. |
| `npm run validate:rules` | Uyumluluk kurallarını doğrular. |

## Dışa aktarma akışı

1. **Oynatıcı**, **Sözler**, **Sıra**, **Mini ve Çubuk**, **Arka Planlar**, **Menüler**, **Geçişler**, **Açılış**, **Kimlik** ve **Shader’ları** tasarlayın.
2. Hızlı başlamak için bir şablon seçin.
3. **ZIP Dışa Aktar** (`Ctrl/Cmd + S`) düğmesine tıklayın.
4. Görünür çubukları ayarlayıp `manifest.json` dosyasını inceleyin.
5. `.mochyymodule.zip` dosyasını indirip Mochy Music’e kurun.

## Proje yapısı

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

## Kalite ve testler

```bash
npm run lint
npm test
npm run build
```

Otomatik testler derleyiciyi, AGSL→GLSL dönüştürücüyü, yedeklemeyi, şablonları ve 29 dil dosyasındaki anahtar eşitliğini doğrular.

## Katkıda bulunma

Depoyu çatallayın, yeni metinleri `src/i18n/locales/` içindeki 29 dosyanın tamamına ekleyin, `npm run lint`, `npm test` ve `npm run build` komutlarını çalıştırıp Pull Request açın.

## Teşekkürler

<div align="center">
  <img src="../../brand/taco.svg" alt="Taco" width="56" height="56" />

  <p>Mochy Skin Studio topluluk için sevgiyle hazırlandı. İşinize yaradıysa Ko-fi üzerinden bana bir taco ısmarlayabilirsiniz.</p>

  <a href="https://ko-fi.com/ghozd">
    <img src="https://img.shields.io/badge/Buy_me_a_taco-FF0000?style=for-the-badge&logo=ko-fi&logoColor=white" alt="Buy me a taco on Ko-fi" />
  </a>
</div>
