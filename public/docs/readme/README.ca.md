<div align="center">
  <img src="../../brand/logo.png" alt="Mochy Skin Studio" width="96" height="96" />

  <h1>Mochy Skin Studio</h1>

  <p><strong>Editor visual per capes per dissenyar, traduir, validar i exportar skins, barres, menús, transicions, pantalles d’arrencada, shaders AGSL i mòduls <code>.mochyymodule.zip</code> compatibles amb Mochy Music.</strong></p>

  <p>
    <a href="https://github.com/Gh0zd/Mochy-Skin-Studio"><img src="https://img.shields.io/github/last-commit/Gh0zd/Mochy-Skin-Studio?style=for-the-badge&label=%C3%9Altim%20Commit" alt="Últim Commit"/></a>
    <img src="https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19"/>
    <img src="https://img.shields.io/badge/TypeScript-7-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 7"/>
    <img src="https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 8"/>
    <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4"/>
    <img src="https://img.shields.io/badge/Vitest-5-6E9F18?style=for-the-badge&logo=vitest&logoColor=white" alt="Vitest 5"/>
    <img src="https://img.shields.io/badge/Idiomes-30-0EA5E9?style=for-the-badge" alt="30 Idiomes"/>
  </p>

  <p>
    <a href="../../../README.md">Español</a> ·
    <a href="./README.en.md">English</a> ·
    <a href="./README.nl.md">Nederlands</a> ·
    <a href="./README.ko.md">한국어</a> ·
    <a href="./README.ms.md">Bahasa Melayu</a> ·
    <strong>Català</strong> ·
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
> L’editor funciona totalment al client (SPA amb Vite) i desa els esborranys a `localStorage`. No requereix base de dades, servidor ni claus API externes.

> [!WARNING]
> Els shaders AGSL (`theme.screen`, `glass.agsl`, `boot.agsl`, `bar.shader`) requereixen **Android 13 o superior** a Mochy Music. Prova sempre el `.mochyymodule.zip` en un dispositiu real.

> [!TIP]
> L’autodesat local omet fitxers superiors a **3,5 MB** per no superar la quota de `localStorage`. Exporta còpies de seguretat sovint.

## Captures de pantalla

<table>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/01.png" alt="Editor visual per capes (Reproductor)" width="100%" /><br />
      <sub><b>Editor visual per capes (Reproductor)</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/02.png" alt="Transicions i efectes en viu" width="100%" /><br />
      <sub><b>Transicions i efectes en viu</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/03.png" alt="Fons animats del reproductor" width="100%" /><br />
      <sub><b>Fons animats del reproductor</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/04.png" alt="Pantalla d’arrencada (boot.agsl)" width="100%" /><br />
      <sub><b>Pantalla d’arrencada (boot.agsl)</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/05.png" alt="Identitat i fitxa de la skin" width="100%" /><br />
      <sub><b>Identitat i fitxa de la skin</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/06.png" alt="Tauler d’exportació (.mochyymodule.zip)" width="100%" /><br />
      <sub><b>Tauler d’exportació (.mochyymodule.zip)</b></sub>
    </td>
  </tr>
</table>

## Característiques

* **Editor visual per capes:** Llenç interactiu amb selecció múltiple, transformació, alineació, snap, graella, desfer/refer i suport per a Reproductor, Lletres i Cua.
* **Botons i Mini/Barra unificats:** Icones Mochy, Imatge (`image`/`imageOn`) i SVG, més edició dedicada per a MiniPlayer (`mini`), barra (`bar`) i `bar.shader`.
* **Menús, transicions i AGSL:** Menús bombolla, interruptors oficials, arrencada per capes i editor AGSL amb validació de sintaxi i límit de 64 KB.
* **9 plantilles de projecte i 30 estils de capa:** Validats contra les capacitats reals del compilador.
* **Interfície multilingüe:** **30 idiomes** (espanyol per defecte + anglès + 28 diccionaris) amb **1.109 claus** cadascun.

## Idiomes suportats

**Espanyol** és l’idioma per defecte. Els altres **29 idiomes** es troben a `src/i18n/locales/` amb **1.109 claus** cadascun verificades amb Vitest:

| Codi | Idioma (natiu) | Fitxer | README |
| --- | --- | --- | --- |
| `es` | Español *(per defecte)* | Text base de la interfície | [README.md](../../../README.md) |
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

## Requisits

* **Node.js:** Versió 20 o superior.
* **npm:** Inclòs amb Node.js.
* **Navegador modern:** Amb Canvas 2D i `localStorage`.
* **Dispositiu Android (opcional):** Mochy Music per provar `.mochyymodule.zip`.

## Instal·lació i inici ràpid

```bash
git clone https://github.com/Gh0zd/Mochy-Skin-Studio.git
cd Mochy-Skin-Studio
npm install
npm run dev
```
Obre `http://localhost:3000` al navegador.

## Ordres disponibles

| Ordre | Descripció |
| --- | --- |
| `npm run dev` | Inicia Vite al port `3000`. |
| `npm run build` | Genera la compilació a `dist/`. |
| `npm run preview` | Serveix `dist/` localment. |
| `npm run lint` | Verificació de tipus amb `tsc --noEmit`. |
| `npm test` | Executa Vitest (`5` fitxers, `112` proves). |
| `npm run clean` | Elimina `dist/`. |
| `npm run generate:rules` | Regenera les regles internes. |
| `npm run validate:rules` | Valida les regles de compatibilitat. |

## Flux d’exportació

1. Dissenya **Reproductor**, **Lletres**, **Cua**, **Mini i Barra**, **Fons**, **Menús**, **Transicions**, **Arrencada**, **Identitat** i **Shaders**.
2. Parteix d’una plantilla validada.
3. Prem **Exportar ZIP** (`Ctrl/Cmd + S`).
4. Ajusta les barres visibles i revisa `manifest.json`.
5. Descarrega `.mochyymodule.zip` i instal·la’l a Mochy Music.

## Estructura del projecte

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

## Qualitat i proves

```bash
npm run lint
npm test
npm run build
```

Les proves comproven el compilador, el transpilador AGSL→GLSL, les còpies de seguretat, les plantilles i la paritat de claus als 29 fitxers d’idioma.

## Contribuir

Fes un fork, afegeix traduccions als 29 fitxers de `src/i18n/locales/`, executa `npm run lint`, `npm test` i `npm run build` i obre un Pull Request.

## Gràcies

<div align="center">
  <img src="../../brand/taco.svg" alt="Taco" width="56" height="56" />

  <p>Mochy Skin Studio està fet amb molt d’amor per a la comunitat. Si t’ajuda, em pots convidar a un taco a Ko-fi.</p>

  <a href="https://ko-fi.com/ghozd">
    <img src="https://img.shields.io/badge/Buy_me_a_taco-FF0000?style=for-the-badge&logo=ko-fi&logoColor=white" alt="Buy me a taco on Ko-fi" />
  </a>
</div>
