<div align="center">
  <img src="../../brand/logo.png" alt="Mochy Skin Studio" width="96" height="96" />

  <h1>Mochy Skin Studio</h1>

  <p><strong>Mochy Music 対応のスキン、バー、メニュー、トランジション、起動画面、AGSL シェーダー、<code>.mochyymodule.zip</code> モジュールを設計・翻訳・検証・書き出しできるビジュアルレイヤーエディターです。</strong></p>

  <p>
    <a href="https://github.com/Gh0zd/Mochy-Skin-Studio"><img src="https://img.shields.io/github/last-commit/Gh0zd/Mochy-Skin-Studio?style=for-the-badge&label=%E6%9C%80%E6%96%B0%E3%82%B3%E3%83%9F%E3%83%83%E3%83%88" alt="最新コミット"/></a>
    <img src="https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19"/>
    <img src="https://img.shields.io/badge/TypeScript-7-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 7"/>
    <img src="https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 8"/>
    <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4"/>
    <img src="https://img.shields.io/badge/Vitest-5-6E9F18?style=for-the-badge&logo=vitest&logoColor=white" alt="Vitest 5"/>
    <img src="https://img.shields.io/badge/%E8%A8%80%E8%AA%9E-30-0EA5E9?style=for-the-badge" alt="30 言語"/>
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
    <strong>日本語</strong> ·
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
> 本エディターは完全にクライアント側（Vite SPA）で動作し、下書きは `localStorage` に保存されます。データベース、サーバー、外部 API キーは不要です。

> [!WARNING]
> AGSL シェーダー（`theme.screen`、`glass.agsl`、`boot.agsl`、`bar.shader`）は Mochy Music で **Android 13 以上**が必要です。書き出した `.mochyymodule.zip` は実機で必ず確認してください。

> [!TIP]
> `localStorage` の容量超過を防ぐため、**3.5 MB** を超える自動保存はスキップされます。大きな素材を使う場合は定期的にバックアップを書き出してください。

## スクリーンショット

<table>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/01.png" alt="ビジュアルレイヤーエディター（プレイヤー）" width="100%" /><br />
      <sub><b>ビジュアルレイヤーエディター（プレイヤー）</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/02.png" alt="ライブトランジションとエフェクト" width="100%" /><br />
      <sub><b>ライブトランジションとエフェクト</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/03.png" alt="アニメーションプレイヤー背景" width="100%" /><br />
      <sub><b>アニメーションプレイヤー背景</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/04.png" alt="起動画面（boot.agsl）" width="100%" /><br />
      <sub><b>起動画面（boot.agsl）</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/05.png" alt="スキン情報とモジュールカード" width="100%" /><br />
      <sub><b>スキン情報とモジュールカード</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/06.png" alt="エクスポートパネル（.mochyymodule.zip）" width="100%" /><br />
      <sub><b>エクスポートパネル（.mochyymodule.zip）</b></sub>
    </td>
  </tr>
</table>

## 主な機能

* **ビジュアルレイヤーエディター：** 複数選択、変形、整列、スナップ、グリッド、元に戻す/やり直し、プレーヤー・歌詞・キューページに対応。
* **統一ボタン & ミニ/バー：** Mochy アイコン、画像（`image`/`imageOn`）、SVG に対応し、MiniPlayer（`mini`）・ナビバー（`bar`）・`bar.shader` を専用編集。
* **メニュー・トランジション・AGSL：** バブルメニュー、ワンクリック切替、レイヤー起動画面、構文と 64 KB 制限を検証する AGSL エディターを搭載。
* **9 種のプロジェクトテンプレート & 30 種のレイヤースタイル：** 実際のコンパイラと整合済み。
* **完全多言語対応：** **30 言語**（スペイン語既定 + 英語 + 28 独立辞書）、各 **1,109 キー**。

## 対応言語

**スペイン語**が既定言語です。その他の **29 言語**は `src/i18n/locales/` に各 **1,109 キー**で収録され、Vitest で検証されています：

| コード | 言語（現地語） | ファイル | README |
| --- | --- | --- | --- |
| `es` | Español *(既定)* | ベース UI テキスト | [README.md](../../../README.md) |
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

## 動作要件

* **Node.js：** 20 以上。
* **npm：** Node.js 同梱。
* **モダンブラウザ：** Canvas 2D・`localStorage` 対応。
* **Android 端末（任意）：** `.mochyymodule.zip` をテストするための Mochy Music。

## インストールとクイックスタート

```bash
git clone https://github.com/Gh0zd/Mochy-Skin-Studio.git
cd Mochy-Skin-Studio
npm install
npm run dev
```
ブラウザで `http://localhost:3000` を開いてください。

## 利用可能なコマンド

| コマンド | 説明 |
| --- | --- |
| `npm run dev` | ポート `3000` で Vite 開発サーバーを起動します。 |
| `npm run build` | `dist/` に本番ビルドを生成します。 |
| `npm run preview` | `dist/` をローカルで確認します。 |
| `npm run lint` | `tsc --noEmit` で型チェックを行います。 |
| `npm test` | Vitest を実行します（`5` ファイル、`112` テスト）。 |
| `npm run clean` | `dist/` を削除します。 |
| `npm run generate:rules` | 内部ルールデータを再生成します。 |
| `npm run validate:rules` | 互換性ルールを検証します。 |

## 書き出し手順

1. **プレーヤー**、**歌詞**、**キュー**、**ミニ・バー**、**背景**、**メニュー**、**トランジション**、**起動画面**、**ID・情報**、**シェーダー**を設計します。
2. テンプレートから素早く始められます。
3. **ZIPを書き出す**（`Ctrl/Cmd + S`）をクリックします。
4. 表示バーを調整し、`manifest.json` を確認します。
5. `.mochyymodule.zip` をダウンロードし Mochy Music にインストールします。

## プロジェクト構成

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

## 品質とテスト

```bash
npm run lint
npm test
npm run build
```

自動テストではコンパイラ、AGSL→GLSL 変換、バックアップ、テンプレート、29 言語すべてのキー整合性を検証します。

## コントリビューション

フォーク後、追加した UI テキストを `src/i18n/locales/` の全 29 ファイルに翻訳し、`npm run lint`・`npm test`・`npm run build` を通して Pull Request を送ってください。

## ありがとうございます

<div align="center">
  <img src="../../brand/taco.svg" alt="Taco" width="56" height="56" />

  <p>Mochy Skin Studio はコミュニティのために愛を込めて作られました。役に立ったら Ko-fi でタコスをご馳走してくれると嬉しいです。</p>

  <a href="https://ko-fi.com/ghozd">
    <img src="https://img.shields.io/badge/Buy_me_a_taco-FF0000?style=for-the-badge&logo=ko-fi&logoColor=white" alt="Buy me a taco on Ko-fi" />
  </a>
</div>
