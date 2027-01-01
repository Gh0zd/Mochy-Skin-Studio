<div align="center">
  <img src="../../brand/logo.png" alt="Mochy Skin Studio" width="96" height="96" />

  <h1>Mochy Skin Studio</h1>

  <p><strong>Editor visual por camadas para criar, traduzir, validar e exportar skins, barras, menus, transições, telas de inicialização, shaders AGSL e módulos <code>.mochyymodule.zip</code> compatíveis com o Mochy Music.</strong></p>

  <p>
    <a href="https://github.com/Gh0zd/Mochy-Skin-Studio"><img src="https://img.shields.io/github/last-commit/Gh0zd/Mochy-Skin-Studio?style=for-the-badge&label=%C3%9Altimo%20Commit" alt="Último Commit"/></a>
    <img src="https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19"/>
    <img src="https://img.shields.io/badge/TypeScript-7-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 7"/>
    <img src="https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 8"/>
    <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4"/>
    <img src="https://img.shields.io/badge/Vitest-5-6E9F18?style=for-the-badge&logo=vitest&logoColor=white" alt="Vitest 5"/>
    <img src="https://img.shields.io/badge/Idiomas-30-0EA5E9?style=for-the-badge" alt="30 Idiomas"/>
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
    <strong>Português</strong> ·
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
> O editor roda totalmente no cliente (SPA com Vite) e salva rascunhos no `localStorage`. Não precisa de banco de dados, servidor ou chaves de API externas.

> [!WARNING]
> Shaders AGSL (`theme.screen`, `glass.agsl`, `boot.agsl`, `bar.shader`) exigem **Android 13 ou superior** no Mochy Music. Teste sempre o `.mochyymodule.zip` em um aparelho real.

> [!TIP]
> O salvamento automático local ignora gravações acima de **3,5 MB** para não estourar a cota do `localStorage`. Exporte backups regularmente.

## Capturas de tela

<table>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/01.png" alt="Editor visual por camadas (Player)" width="100%" /><br />
      <sub><b>Editor visual por camadas (Player)</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/02.png" alt="Transições e efeitos ao vivo" width="100%" /><br />
      <sub><b>Transições e efeitos ao vivo</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/03.png" alt="Fundos animados do player" width="100%" /><br />
      <sub><b>Fundos animados do player</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/04.png" alt="Tela de inicialização (boot.agsl)" width="100%" /><br />
      <sub><b>Tela de inicialização (boot.agsl)</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/05.png" alt="Identidade e ficha da skin" width="100%" /><br />
      <sub><b>Identidade e ficha da skin</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/06.png" alt="Painel de exportação (.mochyymodule.zip)" width="100%" /><br />
      <sub><b>Painel de exportação (.mochyymodule.zip)</b></sub>
    </td>
  </tr>
</table>

## Recursos

* **Editor visual por camadas:** Canvas interativo com seleção múltipla, transformação, alinhamento, snap, grade, desfazer/refazer e suporte para Reprodutor, Letras e Fila.
* **Botões e Mini/Barra unificados:** Ícone Mochy, Imagem (`image`/`imageOn`) e SVG, além de seção dedicada ao MiniPlayer (`mini`), barra (`bar`) e `bar.shader`.
* **Menus, transições e AGSL:** Menus bolha, interruptores oficiais, inicialização por camadas e editor AGSL com validação de sintaxe e limite de 64 KB.
* **9 modelos de projeto e 30 estilos de camada:** Validados contra o compilador real.
* **Interface multilíngue:** **30 idiomas** (Espanhol padrão + Inglês + 28 dicionários independentes) com **1.109 chaves** cada.

## Idiomas suportados

**Espanhol** é o idioma padrão. Os outros **29 idiomas** ficam em `src/i18n/locales/` com **1.109 chaves** cada verificadas pelo Vitest:

| Código | Idioma (nativo) | Arquivo | README |
| --- | --- | --- | --- |
| `es` | Español *(padrão)* | Texto base da interface | [README.md](../../../README.md) |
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

## Requisitos

* **Node.js:** Versão 20 ou superior.
* **npm:** Incluído com o Node.js.
* **Navegador moderno:** Com suporte a Canvas 2D e `localStorage`.
* **Aparelho Android (opcional):** Mochy Music para testar `.mochyymodule.zip`.

## Instalação e início rápido

```bash
git clone https://github.com/Gh0zd/Mochy-Skin-Studio.git
cd Mochy-Skin-Studio
npm install
npm run dev
```
Abra `http://localhost:3000` no navegador.

## Comandos disponíveis

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia o Vite na porta `3000`. |
| `npm run build` | Gera a build de produção em `dist/`. |
| `npm run preview` | Serve `dist/` localmente. |
| `npm run lint` | Checagem de tipos com `tsc --noEmit`. |
| `npm test` | Executa os testes Vitest (`5` arquivos, `112` testes). |
| `npm run clean` | Remove `dist/`. |
| `npm run generate:rules` | Regenera os dados de regras. |
| `npm run validate:rules` | Valida regras de compatibilidade. |

## Fluxo de exportação

1. Projete **Reprodutor**, **Letras**, **Fila**, **Mini e Barra**, **Fundos**, **Menus**, **Transições**, **Inicialização**, **Identidade** e **Shaders**.
2. Use um modelo validado como ponto de partida.
3. Clique em **Exportar ZIP** (`Ctrl/Cmd + S`).
4. Ajuste as barras visíveis e revise `manifest.json`.
5. Baixe `.mochyymodule.zip` e instale no Mochy Music.

## Estrutura do projeto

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

## Qualidade e testes

```bash
npm run lint
npm test
npm run build
```

Os testes verificam compilador, transpilador AGSL→GLSL, backups, modelos e paridade exata de chaves nos 29 arquivos de idioma.

## Contribuir

Faça um fork, adicione traduções nos 29 arquivos em `src/i18n/locales/`, rode `npm run lint`, `npm test` e `npm run build` e abra um Pull Request.

## Obrigado

<div align="center">
  <img src="../../brand/taco.svg" alt="Taco" width="56" height="56" />

  <p>O Mochy Skin Studio foi criado com muito carinho para a comunidade. Se ele for útil, você pode me pagar um taco no Ko-fi.</p>

  <a href="https://ko-fi.com/ghozd">
    <img src="https://img.shields.io/badge/Buy_me_a_taco-FF0000?style=for-the-badge&logo=ko-fi&logoColor=white" alt="Buy me a taco on Ko-fi" />
  </a>
</div>
