<div align="center">
  <img src="../../brand/logo.png" alt="Mochy Skin Studio" width="96" height="96" />

  <h1>Mochy Skin Studio</h1>

  <p><strong>可视化的图层编辑器，用于设计、翻译、校验并导出兼容 Mochy Music 的皮肤、底栏、菜单、过渡效果、启动画面、AGSL 着色器及 <code>.mochyymodule.zip</code> 模块。</strong></p>

  <p>
    <a href="https://github.com/Gh0zd/Mochy-Skin-Studio"><img src="https://img.shields.io/github/last-commit/Gh0zd/Mochy-Skin-Studio?style=for-the-badge&label=%E6%9C%80%E8%BF%91%E6%8F%90%E4%BA%A4" alt="最近提交"/></a>
    <img src="https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19"/>
    <img src="https://img.shields.io/badge/TypeScript-7-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 7"/>
    <img src="https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 8"/>
    <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4"/>
    <img src="https://img.shields.io/badge/Vitest-5-6E9F18?style=for-the-badge&logo=vitest&logoColor=white" alt="Vitest 5"/>
    <img src="https://img.shields.io/badge/%E8%AF%AD%E8%A8%80-30-0EA5E9?style=for-the-badge" alt="30 语言"/>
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
    <strong>简体中文</strong> ·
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
> 编辑器完全在客户端浏览器（Vite SPA）中运行，草稿保存在 `localStorage`。无需数据库、后端服务器或外部 API 密钥。

> [!WARNING]
> AGSL 着色器（`theme.screen`、`glass.agsl`、`boot.agsl`、`bar.shader`）在 Mochy Music 中需要 **Android 13 或更高版本**。导出后请务必在真机测试 `.mochyymodule.zip`。

> [!TIP]
> 为防止超出 `localStorage` 配额，大于 **3.5 MB** 的自动保存会被跳过。使用大型素材时请定期导出备份。

## 界面截图

<table>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/01.png" alt="可视化图层编辑器（播放器）" width="100%" /><br />
      <sub><b>可视化图层编辑器（播放器）</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/02.png" alt="实时转场与特效" width="100%" /><br />
      <sub><b>实时转场与特效</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/03.png" alt="播放器动态背景" width="100%" /><br />
      <sub><b>播放器动态背景</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/04.png" alt="启动画面（boot.agsl）" width="100%" /><br />
      <sub><b>启动画面（boot.agsl）</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/05.png" alt="皮肤信息与模块卡片" width="100%" /><br />
      <sub><b>皮肤信息与模块卡片</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/06.png" alt="导出面板（.mochyymodule.zip）" width="100%" /><br />
      <sub><b>导出面板（.mochyymodule.zip）</b></sub>
    </td>
  </tr>
</table>

## 核心功能

* **可视化图层编辑器：** 支持多选、变换、对齐、吸附、网格、撤销/重做，以及播放器、歌词页、队列页与自定义面板。
* **统一按钮与迷你/底栏：** 支持 Mochy 图标、图片（`image`/`imageOn`）与 SVG，并提供 MiniPlayer（`mini`）、导航栏（`bar`）和 `bar.shader` 专享编辑区。
* **菜单、过渡与 AGSL：** 气泡菜单、一键开关、分层启动动画以及支持语法与 64 KB 校验的 AGSL 编辑器。
* **9 套项目模板与 30 套图层预设：** 均已与实际编译器校验一致。
* **完整多语言界面：** **30 种语言**（西班牙语默认 + 英语 + 28 个独立词典），每套包含 **1,109 个键**。

## 支持的语言

**西班牙语**为默认语言，其余 **29 种语言**位于 `src/i18n/locales/`，每套均包含 **1,109 个键**并由 Vitest 验证：

| 代码 | 语言（原生） | 文件 | README |
| --- | --- | --- | --- |
| `es` | Español *(默认)* | 基础界面文本 | [README.md](../../../README.md) |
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

## 环境要求

* **Node.js：** 20 及以上版本。
* **npm：** 随 Node.js 提供。
* **现代浏览器：** 支持 Canvas 2D 与 `localStorage`。
* **Android 设备（可选）：** 安装 Mochy Music 测试 `.mochyymodule.zip`。

## 安装与快速开始

```bash
git clone https://github.com/Gh0zd/Mochy-Skin-Studio.git
cd Mochy-Skin-Studio
npm install
npm run dev
```
随后在浏览器打开 `http://localhost:3000`。

## 可用命令

| 命令 | 说明 |
| --- | --- |
| `npm run dev` | 在端口 `3000` 启动 Vite 开发服务器。 |
| `npm run build` | 构建生产版本到 `dist/`。 |
| `npm run preview` | 本地预览 `dist/` 构建产物。 |
| `npm run lint` | 使用 `tsc --noEmit` 检查类型。 |
| `npm test` | 运行 Vitest 测试（`5` 个文件，`112` 项测试）。 |
| `npm run clean` | 删除 `dist/` 目录。 |
| `npm run generate:rules` | 重新生成内部规则数据。 |
| `npm run validate:rules` | 校验 Mochy 兼容性规则。 |

## 导出流程

1. 设计**播放器**、**歌词页**、**队列页**、**迷你与底栏**、**背景**、**菜单**、**过渡**、**启动画面**、**标识**与**着色器**。
2. 可使用已校验模板快速起步。
3. 点击**导出 ZIP**（`Ctrl/Cmd + S`）。
4. 配置可见栏位并检查 `manifest.json`。
5. 下载 `.mochyymodule.zip` 并导入 Mochy Music。

## 项目结构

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

## 质量与测试

```bash
npm run lint
npm test
npm run build
```

自动化测试覆盖编译器、AGSL→GLSL 转译器、备份恢复、模板一致性以及全部 29 个语言文件的键完整性。

## 参与贡献

Fork 本仓库，将新增界面文案同步添加到 `src/i18n/locales/` 下的全部 29 个文件，运行 `npm run lint`、`npm test` 和 `npm run build` 后提交 Pull Request。

## 致谢

<div align="center">
  <img src="../../brand/taco.svg" alt="Taco" width="56" height="56" />

  <p>Mochy Skin Studio 为社区倾注热爱打造。如果对你有帮助，欢迎在 Ko-fi 请我吃个塔可。</p>

  <a href="https://ko-fi.com/ghozd">
    <img src="https://img.shields.io/badge/Buy_me_a_taco-FF0000?style=for-the-badge&logo=ko-fi&logoColor=white" alt="Buy me a taco on Ko-fi" />
  </a>
</div>
