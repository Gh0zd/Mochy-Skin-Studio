<div align="center">
  <img src="../../brand/logo.png" alt="Mochy Skin Studio" width="96" height="96" />

  <h1>Mochy Skin Studio</h1>

  <p><strong>Визуальный редактор слоёв для создания, перевода, проверки и экспорта скинов, панелей, меню, переходов, экранов запуска, AGSL-шейдеров и модулей <code>.mochyymodule.zip</code> для Mochy Music.</strong></p>

  <p>
    <a href="https://github.com/Gh0zd/Mochy-Skin-Studio"><img src="https://img.shields.io/github/last-commit/Gh0zd/Mochy-Skin-Studio?style=for-the-badge&label=%D0%9F%D0%BE%D1%81%D0%BB%D0%B5%D0%B4%D0%BD%D0%B8%D0%B9%20%D0%BA%D0%BE%D0%BC%D0%BC%D0%B8%D1%82" alt="Последний коммит"/></a>
    <img src="https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19"/>
    <img src="https://img.shields.io/badge/TypeScript-7-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 7"/>
    <img src="https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 8"/>
    <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4"/>
    <img src="https://img.shields.io/badge/Vitest-5-6E9F18?style=for-the-badge&logo=vitest&logoColor=white" alt="Vitest 5"/>
    <img src="https://img.shields.io/badge/%D0%AF%D0%B7%D1%8B%D0%BA%D0%B8-30-0EA5E9?style=for-the-badge" alt="30 Языки"/>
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
    <strong>Русский</strong> ·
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
> Редактор полностью работает в браузере (Vite SPA) и сохраняет черновики в `localStorage`. База данных, сервер и внешние API-ключи не требуются.

> [!WARNING]
> AGSL-шейдеры (`theme.screen`, `glass.agsl`, `boot.agsl`, `bar.shader`) требуют **Android 13 и выше** в Mochy Music. Всегда проверяйте `.mochyymodule.zip` на реальном устройстве.

> [!TIP]
> Локальное автосохранение пропускает записи больше **3,5 МБ**, чтобы не превысить квоту `localStorage`. Регулярно экспортируйте резервные копии.

## Скриншоты

<table>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/01.png" alt="Визуальный редактор слоёв (Плеер)" width="100%" /><br />
      <sub><b>Визуальный редактор слоёв (Плеер)</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/02.png" alt="Переходы и эффекты в реальном времени" width="100%" /><br />
      <sub><b>Переходы и эффекты в реальном времени</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/03.png" alt="Анимированные фоны плеера" width="100%" /><br />
      <sub><b>Анимированные фоны плеера</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/04.png" alt="Экран запуска (boot.agsl)" width="100%" /><br />
      <sub><b>Экран запуска (boot.agsl)</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/05.png" alt="Профиль и карточка скина" width="100%" /><br />
      <sub><b>Профиль и карточка скина</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/06.png" alt="Панель экспорта (.mochyymodule.zip)" width="100%" /><br />
      <sub><b>Панель экспорта (.mochyymodule.zip)</b></sub>
    </td>
  </tr>
</table>

## Возможности

* **Визуальный редактор слоёв:** Множественный выбор, трансформация, выравнивание, привязка, сетка, отмена/повтор и поддержка Плеера, Текста и Очереди.
* **Единые кнопки и Мини/Панель:** Иконки Mochy, изображения (`image`/`imageOn`) и SVG, а также редактор MiniPlayer (`mini`), панели навигации (`bar`) и `bar.shader`.
* **Меню, переходы и AGSL:** Пузырьковые меню, быстрые переключатели, многослойный экран запуска и AGSL-редактор с проверкой синтаксиса и лимита 64 КБ.
* **9 шаблонов проектов и 30 стилей слоёв:** Проверены реальным компилятором.
* **Полная мультиязычность:** **30 языков** (испанский по умолчанию + английский + 28 отдельных словарей) по **1 109 ключей** в каждом.

## Поддерживаемые языки

**Испанский** — язык по умолчанию. Остальные **29 языков** находятся в `src/i18n/locales/` по **1 109 ключей** в каждом:

| Код | Язык | Файл | README |
| --- | --- | --- | --- |
| `es` | Español *(по умолчанию)* | Базовый текст интерфейса | [README.md](../../../README.md) |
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

## Требования

* **Node.js:** Версия 20 или выше.
* **npm:** Входит в комплект Node.js.
* **Современный браузер:** Поддержка Canvas 2D и `localStorage`.
* **Android-устройство (необязательно):** Mochy Music для проверки `.mochyymodule.zip`.

## Установка и быстрый старт

```bash
git clone https://github.com/Gh0zd/Mochy-Skin-Studio.git
cd Mochy-Skin-Studio
npm install
npm run dev
```
Откройте `http://localhost:3000` в браузере.

## Доступные команды

| Команда | Описание |
| --- | --- |
| `npm run dev` | Запускает Vite на порту `3000`. |
| `npm run build` | Собирает продакшн-версию в `dist/`. |
| `npm run preview` | Локальный предпросмотр `dist/`. |
| `npm run lint` | Проверка типов `tsc --noEmit`. |
| `npm test` | Запуск Vitest (`5` файлов, `112` тестов). |
| `npm run clean` | Удаляет папку `dist/`. |
| `npm run generate:rules` | Перегенерирует правила. |
| `npm run validate:rules` | Проверяет правила совместимости. |

## Процесс экспорта

1. Настройте **Плеер**, **Текст**, **Очередь**, **Мини и панель**, **Фоны**, **Меню**, **Переходы**, **Запуск**, **Профиль** и **Шейдеры**.
2. Используйте готовые шаблоны для быстрого старта.
3. Нажмите **Экспорт ZIP** (`Ctrl/Cmd + S`).
4. Настройте видимые панели и проверьте `manifest.json`.
5. Скачайте `.mochyymodule.zip` и установите в Mochy Music.

## Структура проекта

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

## Качество и тесты

```bash
npm run lint
npm test
npm run build
```

Автотесты проверяют компилятор, транспилятор AGSL→GLSL, резервные копии, шаблоны и совпадение ключей во всех 29 языковых файлах.

## Как помочь

Сделайте форк, добавьте переводы во все 29 файлов в `src/i18n/locales/`, запустите `npm run lint`, `npm test` и `npm run build`, затем откройте Pull Request.

## Спасибо

<div align="center">
  <img src="../../brand/taco.svg" alt="Taco" width="56" height="56" />

  <p>Mochy Skin Studio создан с любовью для сообщества. Если он вам помог, можете угостить меня тако на Ko-fi.</p>

  <a href="https://ko-fi.com/ghozd">
    <img src="https://img.shields.io/badge/Buy_me_a_taco-FF0000?style=for-the-badge&logo=ko-fi&logoColor=white" alt="Buy me a taco on Ko-fi" />
  </a>
</div>
