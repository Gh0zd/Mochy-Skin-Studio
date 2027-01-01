<div align="center">
  <img src="../../brand/logo.png" alt="Mochy Skin Studio" width="96" height="96" />

  <h1>Mochy Skin Studio</h1>

  <p><strong>Візуальний редактор шарів для створення, перекладу, перевірки та експорту скінів, панелей, меню, переходів, екранів запуску, AGSL-шейдерів і модулів <code>.mochyymodule.zip</code> для Mochy Music.</strong></p>

  <p>
    <a href="https://github.com/Gh0zd/Mochy-Skin-Studio"><img src="https://img.shields.io/github/last-commit/Gh0zd/Mochy-Skin-Studio?style=for-the-badge&label=%D0%9E%D1%81%D1%82%D0%B0%D0%BD%D0%BD%D1%96%D0%B9%20%D0%BA%D0%BE%D0%BC%D1%96%D1%82" alt="Останній коміт"/></a>
    <img src="https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19"/>
    <img src="https://img.shields.io/badge/TypeScript-7-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 7"/>
    <img src="https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 8"/>
    <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4"/>
    <img src="https://img.shields.io/badge/Vitest-5-6E9F18?style=for-the-badge&logo=vitest&logoColor=white" alt="Vitest 5"/>
    <img src="https://img.shields.io/badge/%D0%9C%D0%BE%D0%B2%D0%B8-30-0EA5E9?style=for-the-badge" alt="30 Мови"/>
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
    <strong>Українська</strong> ·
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
> Редактор працює повністю на боці клієнта (Vite SPA) і зберігає чернетки в `localStorage`. База даних, сервер чи зовнішні API-ключі не потрібні.

> [!WARNING]
> AGSL-шейдери (`theme.screen`, `glass.agsl`, `boot.agsl`, `bar.shader`) потребують **Android 13 або новішої** у Mochy Music. Завжди тестуйте `.mochyymodule.zip` на реальному пристрої.

> [!TIP]
> Локальне автозбереження пропускає записи понад **3,5 МБ**, щоб не перевищити квоту `localStorage`. Регулярно експортуйте резервні копії.

## Знімки екрана

<table>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/01.png" alt="Візуальний редактор шарів (Плеєр)" width="100%" /><br />
      <sub><b>Візуальний редактор шарів (Плеєр)</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/02.png" alt="Переходи та ефекти наживо" width="100%" /><br />
      <sub><b>Переходи та ефекти наживо</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/03.png" alt="Анімовані фони плеєра" width="100%" /><br />
      <sub><b>Анімовані фони плеєра</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/04.png" alt="Екран запуску (boot.agsl)" width="100%" /><br />
      <sub><b>Екран запуску (boot.agsl)</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/05.png" alt="Ідентичність і картка скіна" width="100%" /><br />
      <sub><b>Ідентичність і картка скіна</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/06.png" alt="Панель експорту (.mochyymodule.zip)" width="100%" /><br />
      <sub><b>Панель експорту (.mochyymodule.zip)</b></sub>
    </td>
  </tr>
</table>

## Можливості

* **Візуальний редактор шарів:** Множинний вибір, трансформація, вирівнювання, прив’язка, сітка, скасування/повтор та підтримка Плеєра, Тексту й Черги.
* **Єдині кнопки та Міні/Панель:** Іконки Mochy, зображення (`image`/`imageOn`) та SVG, а також редактор MiniPlayer (`mini`), панелі навігації (`bar`) і `bar.shader`.
* **Меню, переходи та AGSL:** Бульбашкові меню, швидкі перемикачі, багатошаровий екран запуску й редактор AGSL із перевіркою синтаксису та ліміту 64 КБ.
* **9 шаблонів проєктів і 30 стилів шарів:** Перевірено реальним компілятором.
* **Повна багатомовність:** **30 мов** (іспанська за замовчуванням + англійська + 28 окремих словників) по **1 109 ключів** у кожному.

## Підтримувані мови

**Іспанська** — мова за замовчуванням. Інші **29 мов** зберігаються в `src/i18n/locales/` по **1 109 ключів** у кожному:

| Код | Мова | Файл | README |
| --- | --- | --- | --- |
| `es` | Español *(за замовчуванням)* | Базовий текст інтерфейсу | [README.md](../../../README.md) |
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

## Вимоги

* **Node.js:** Версія 20 або вище.
* **npm:** Входить до Node.js.
* **Сучасний браузер:** З підтримкою Canvas 2D і `localStorage`.
* **Android-пристрій (необов’язково):** Mochy Music для тестування `.mochyymodule.zip`.

## Встановлення та швидкий старт

```bash
git clone https://github.com/Gh0zd/Mochy-Skin-Studio.git
cd Mochy-Skin-Studio
npm install
npm run dev
```
Відкрийте `http://localhost:3000` у браузері.

## Доступні команди

| Команда | Опис |
| --- | --- |
| `npm run dev` | Запускає Vite на порту `3000`. |
| `npm run build` | Збирає продакшн-версію в `dist/`. |
| `npm run preview` | Локальний перегляд `dist/`. |
| `npm run lint` | Перевірка типів `tsc --noEmit`. |
| `npm test` | Запуск Vitest (`5` файлів, `112` тестів). |
| `npm run clean` | Видаляє `dist/`. |
| `npm run generate:rules` | Перегенеровує дані правил. |
| `npm run validate:rules` | Перевіряє правила сумісності. |

## Процес експорту

1. Налаштуйте **Плеєр**, **Текст**, **Чергу**, **Міні й панель**, **Фони**, **Меню**, **Переходи**, **Запуск**, **Профіль** і **Шейдери**.
2. Використовуйте готові шаблони.
3. Натисніть **Експорт ZIP** (`Ctrl/Cmd + S`).
4. Налаштуйте видимі панелі та перевірте `manifest.json`.
5. Завантажте `.mochyymodule.zip` і встановіть у Mochy Music.

## Структура проєкту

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

## Якість і тести

```bash
npm run lint
npm test
npm run build
```

Автоматичні тести перевіряють компілятор, транспілятор AGSL→GLSL, резервні копії, шаблони та збіг ключів у всіх 29 мовних файлах.

## Як допомогти

Зробіть форк, додайте переклади до всіх 29 файлів у `src/i18n/locales/`, виконайте `npm run lint`, `npm test` і `npm run build`, а потім відкрийте Pull Request.

## Дякую

<div align="center">
  <img src="../../brand/taco.svg" alt="Taco" width="56" height="56" />

  <p>Mochy Skin Studio створено з любов’ю для спільноти. Якщо він став вам у пригоді, пригостіть мене тако на Ko-fi.</p>

  <a href="https://ko-fi.com/ghozd">
    <img src="https://img.shields.io/badge/Buy_me_a_taco-FF0000?style=for-the-badge&logo=ko-fi&logoColor=white" alt="Buy me a taco on Ko-fi" />
  </a>
</div>
