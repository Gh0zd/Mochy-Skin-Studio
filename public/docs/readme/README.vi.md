<div align="center">
  <img src="../../brand/logo.png" alt="Mochy Skin Studio" width="96" height="96" />

  <h1>Mochy Skin Studio</h1>

  <p><strong>Trình chỉnh sửa lớp trực quan để thiết kế, dịch, kiểm tra và xuất skin, thanh điều hướng, menu, chuyển cảnh, màn hình khởi động, shader AGSL và gói <code>.mochyymodule.zip</code> cho Mochy Music.</strong></p>

  <p>
    <a href="https://github.com/Gh0zd/Mochy-Skin-Studio"><img src="https://img.shields.io/github/last-commit/Gh0zd/Mochy-Skin-Studio?style=for-the-badge&label=Commit%20g%E1%BA%A7n%20nh%E1%BA%A5t" alt="Commit gần nhất"/></a>
    <img src="https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19"/>
    <img src="https://img.shields.io/badge/TypeScript-7-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 7"/>
    <img src="https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 8"/>
    <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4"/>
    <img src="https://img.shields.io/badge/Vitest-5-6E9F18?style=for-the-badge&logo=vitest&logoColor=white" alt="Vitest 5"/>
    <img src="https://img.shields.io/badge/Ng%C3%B4n%20ng%E1%BB%AF-30-0EA5E9?style=for-the-badge" alt="30 Ngôn ngữ"/>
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
    <strong>Tiếng Việt</strong> ·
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
> Trình chỉnh sửa chạy hoàn toàn phía trình duyệt (Vite SPA) và lưu bản nháp trong `localStorage`. Không cần cơ sở dữ liệu, máy chủ hay khóa API bên ngoài.

> [!WARNING]
> Các shader AGSL (`theme.screen`, `glass.agsl`, `boot.agsl`, `bar.shader`) yêu cầu **Android 13 trở lên** trong Mochy Music. Hãy luôn thử `.mochyymodule.zip` trên thiết bị thật.

> [!TIP]
> Tự động lưu bỏ qua dữ liệu lớn hơn **3,5 MB** để tránh vượt hạn mức `localStorage`. Hãy xuất bản sao lưu thường xuyên.

## Ảnh chụp màn hình

<table>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/01.png" alt="Trình chỉnh sửa lớp trực quan (Trình phát)" width="100%" /><br />
      <sub><b>Trình chỉnh sửa lớp trực quan (Trình phát)</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/02.png" alt="Hiệu ứng và chuyển cảnh trực tiếp" width="100%" /><br />
      <sub><b>Hiệu ứng và chuyển cảnh trực tiếp</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/03.png" alt="Nền động cho trình phát" width="100%" /><br />
      <sub><b>Nền động cho trình phát</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/04.png" alt="Màn hình khởi động (boot.agsl)" width="100%" /><br />
      <sub><b>Màn hình khởi động (boot.agsl)</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/05.png" alt="Thông tin và thẻ skin" width="100%" /><br />
      <sub><b>Thông tin và thẻ skin</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/06.png" alt="Bảng xuất tệp (.mochyymodule.zip)" width="100%" /><br />
      <sub><b>Bảng xuất tệp (.mochyymodule.zip)</b></sub>
    </td>
  </tr>
</table>

## Tính năng

* **Trình chỉnh sửa lớp trực quan:** Chọn nhiều lớp, biến đổi, căn chỉnh, bắt dính, lưới, hoàn tác/làm lại cùng trang Trình phát, Lời bài hát và Hàng đợi.
* **Nút và Mini/Thanh thống nhất:** Biểu tượng Mochy, Hình ảnh (`image`/`imageOn`) và SVG; trình chỉnh sửa riêng cho MiniPlayer (`mini`), thanh (`bar`) và `bar.shader`.
* **Menu, chuyển cảnh & AGSL:** Menu bong bóng, công tắc nhanh, màn hình khởi động theo lớp và trình sửa AGSL kiểm tra cú pháp & giới hạn 64 KB.
* **9 mẫu dự án & 30 kiểu lớp:** Được kiểm chứng với trình biên dịch thực tế.
* **Đa ngôn ngữ đầy đủ:** **30 ngôn ngữ** (Tây Ban Nha mặc định + Tiếng Anh + 28 từ điển) với **1.109 khóa** mỗi ngôn ngữ.

## Ngôn ngữ được hỗ trợ

**Tiếng Tây Ban Nha** là mặc định. **29 ngôn ngữ** còn lại nằm trong `src/i18n/locales/` với **1.109 khóa** mỗi tệp:

| Mã | Ngôn ngữ | Tệp | README |
| --- | --- | --- | --- |
| `es` | Español *(mặc định)* | Văn bản UI gốc | [README.md](../../../README.md) |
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

## Yêu cầu

* **Node.js:** Phiên bản 20 trở lên.
* **npm:** Đi kèm với Node.js.
* **Trình duyệt hiện đại:** Hỗ trợ Canvas 2D và `localStorage`.
* **Thiết bị Android (tùy chọn):** Mochy Music để kiểm thử `.mochyymodule.zip`.

## Cài đặt & bắt đầu nhanh

```bash
git clone https://github.com/Gh0zd/Mochy-Skin-Studio.git
cd Mochy-Skin-Studio
npm install
npm run dev
```
Mở `http://localhost:3000` trên trình duyệt.

## Lệnh có sẵn

| Lệnh | Mô tả |
| --- | --- |
| `npm run dev` | Chạy Vite trên cổng `3000`. |
| `npm run build` | Tạo bản build sản xuất trong `dist/`. |
| `npm run preview` | Xem trước `dist/` cục bộ. |
| `npm run lint` | Kiểm tra kiểu với `tsc --noEmit`. |
| `npm test` | Chạy Vitest (`5` tệp, `112` kiểm thử). |
| `npm run clean` | Xóa thư mục `dist/`. |
| `npm run generate:rules` | Tạo lại dữ liệu quy tắc. |
| `npm run validate:rules` | Kiểm tra quy tắc tương thích. |

## Quy trình xuất

1. Thiết kế **Trình phát**, **Lời**, **Hàng đợi**, **Mini & Thanh**, **Nền**, **Menu**, **Chuyển cảnh**, **Khởi động**, **Thông tin** và **Shader**.
2. Dùng mẫu có sẵn để bắt đầu nhanh.
3. Nhấn **Xuất ZIP** (`Ctrl/Cmd + S`).
4. Chỉnh các thanh hiển thị và xem `manifest.json`.
5. Tải `.mochyymodule.zip` và cài vào Mochy Music.

## Cấu trúc dự án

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

## Chất lượng & kiểm thử

```bash
npm run lint
npm test
npm run build
```

Kiểm thử tự động xác minh trình biên dịch, bộ chuyển đổi AGSL→GLSL, sao lưu, mẫu và tính đồng nhất khóa trên cả 29 tệp ngôn ngữ.

## Đóng góp

Fork dự án, bổ sung bản dịch cho đủ 29 tệp trong `src/i18n/locales/`, chạy `npm run lint`, `npm test` và `npm run build`, rồi mở Pull Request.

## Cảm ơn

<div align="center">
  <img src="../../brand/taco.svg" alt="Taco" width="56" height="56" />

  <p>Mochy Skin Studio được tạo ra với tình yêu dành cho cộng đồng. Nếu thấy hữu ích, bạn có thể mời mình một chiếc taco trên Ko-fi.</p>

  <a href="https://ko-fi.com/ghozd">
    <img src="https://img.shields.io/badge/Buy_me_a_taco-FF0000?style=for-the-badge&logo=ko-fi&logoColor=white" alt="Buy me a taco on Ko-fi" />
  </a>
</div>
