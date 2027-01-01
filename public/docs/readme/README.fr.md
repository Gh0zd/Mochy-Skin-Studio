<div align="center">
  <img src="../../brand/logo.png" alt="Mochy Skin Studio" width="96" height="96" />

  <h1>Mochy Skin Studio</h1>

  <p><strong>Éditeur visuel par calques pour concevoir, traduire, valider et exporter des skins, barres, menus, transitions, écrans de démarrage, shaders AGSL et modules <code>.mochyymodule.zip</code> compatibles avec Mochy Music.</strong></p>

  <p>
    <a href="https://github.com/Gh0zd/Mochy-Skin-Studio"><img src="https://img.shields.io/github/last-commit/Gh0zd/Mochy-Skin-Studio?style=for-the-badge&label=Dernier%20Commit" alt="Dernier Commit"/></a>
    <img src="https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19"/>
    <img src="https://img.shields.io/badge/TypeScript-7-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 7"/>
    <img src="https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 8"/>
    <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4"/>
    <img src="https://img.shields.io/badge/Vitest-5-6E9F18?style=for-the-badge&logo=vitest&logoColor=white" alt="Vitest 5"/>
    <img src="https://img.shields.io/badge/Langues-30-0EA5E9?style=for-the-badge" alt="30 Langues"/>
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
    <a href="./README.id.md">Bahasa Indonesia</a> ·
    <strong>Français</strong> ·
    <a href="./README.it.md">Italiano</a> ·
    <a href="./README.is.md">Íslenska</a> ·
    <a href="./README.da.md">Dansk</a> ·
    <a href="./README.no.md">Norsk</a> ·
    <a href="./README.bn.md">বাংলা</a>
  </p>
</div>

---

> [!NOTE]
> L’éditeur fonctionne entièrement côté client (SPA Vite) et sauvegarde les brouillons dans `localStorage`. Aucune base de données, aucun serveur ni clé API externe n’est requis.

> [!WARNING]
> Les shaders AGSL (`theme.screen`, `glass.agsl`, `boot.agsl`, `bar.shader`) nécessitent **Android 13 ou supérieur** dans Mochy Music. Testez toujours le `.mochyymodule.zip` sur un appareil réel.

> [!TIP]
> La sauvegarde automatique locale ignore les écritures de plus de **3,5 Mo** afin de préserver le quota `localStorage`. Exportez des sauvegardes régulièrement.

## Captures d’écran

<table>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/01.png" alt="Éditeur visuel par calques (Lecteur)" width="100%" /><br />
      <sub><b>Éditeur visuel par calques (Lecteur)</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/02.png" alt="Transitions et effets en direct" width="100%" /><br />
      <sub><b>Transitions et effets en direct</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/03.png" alt="Arrière-plans animés du lecteur" width="100%" /><br />
      <sub><b>Arrière-plans animés du lecteur</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/04.png" alt="Écran de démarrage (boot.agsl)" width="100%" /><br />
      <sub><b>Écran de démarrage (boot.agsl)</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="../screenshots/05.png" alt="Identité et fiche du skin" width="100%" /><br />
      <sub><b>Identité et fiche du skin</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="../screenshots/06.png" alt="Panneau d’export (.mochyymodule.zip)" width="100%" /><br />
      <sub><b>Panneau d’export (.mochyymodule.zip)</b></sub>
    </td>
  </tr>
</table>

## Fonctionnalités

* **Éditeur visuel par calques :** Sélection multiple, transformation, alignement, magnétisme, grille, annuler/rétablir, Lecteur, Paroles et File.
* **Boutons et Mini/Barre unifiés :** Icônes Mochy, images (`image`/`imageOn`) et SVG, plus un espace dédié au MiniPlayer (`mini`), à la barre (`bar`) et à `bar.shader`.
* **Menus, transitions & AGSL :** Menus bulles, interrupteurs officiels, démarrage par calques et éditeur AGSL avec vérification syntaxique et limite de 64 Ko.
* **9 modèles de projet & 30 styles de calque :** Validés avec le vrai compilateur.
* **Interface multilingue complète :** **30 langues** (espagnol par défaut + anglais + 28 dictionnaires) avec **1 109 clés** chacune.

## Langues prises en charge

**L’espagnol** est la langue par défaut. Les **29 autres langues** sont dans `src/i18n/locales/` avec **1 109 clés** chacune :

| Code | Langue | Fichier | README |
| --- | --- | --- | --- |
| `es` | Español *(par défaut)* | Texte UI de base | [README.md](../../../README.md) |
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

## Prérequis

* **Node.js :** Version 20 ou supérieure.
* **npm :** Inclus avec Node.js.
* **Navigateur moderne :** Supportant Canvas 2D et `localStorage`.
* **Appareil Android (optionnel) :** Mochy Music pour tester `.mochyymodule.zip`.

## Installation et démarrage rapide

```bash
git clone https://github.com/Gh0zd/Mochy-Skin-Studio.git
cd Mochy-Skin-Studio
npm install
npm run dev
```
Ouvrez ensuite `http://localhost:3000`.

## Commandes disponibles

| Commande | Description |
| --- | --- |
| `npm run dev` | Démarre Vite sur le port `3000`. |
| `npm run build` | Génère la version de production dans `dist/`. |
| `npm run preview` | Prévisualise `dist/` en local. |
| `npm run lint` | Vérification des types via `tsc --noEmit`. |
| `npm test` | Lance Vitest (`5` fichiers, `112` tests). |
| `npm run clean` | Supprime `dist/`. |
| `npm run generate:rules` | Régénère les règles. |
| `npm run validate:rules` | Valide les règles de compatibilité. |

## Flux d’exportation

1. Concevez **Lecteur**, **Paroles**, **File**, **Mini & Barre**, **Fonds**, **Menus**, **Transitions**, **Démarrage**, **Identité** et **Shaders**.
2. Partez d’un modèle validé.
3. Cliquez sur **Exporter ZIP** (`Ctrl/Cmd + S`).
4. Réglez les barres visibles et vérifiez `manifest.json`.
5. Téléchargez `.mochyymodule.zip` et installez-le dans Mochy Music.

## Structure du projet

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

## Qualité et tests

```bash
npm run lint
npm test
npm run build
```

Les tests automatisés vérifient le compilateur, le transpileur AGSL→GLSL, les sauvegardes, les modèles et la parité des clés sur les 29 fichiers de langue.

## Contribuer

Forkez le dépôt, ajoutez les traductions dans les 29 fichiers de `src/i18n/locales/`, exécutez `npm run lint`, `npm test` et `npm run build`, puis ouvrez une Pull Request.

## Merci

<div align="center">
  <img src="../../brand/taco.svg" alt="Taco" width="56" height="56" />

  <p>Mochy Skin Studio a été créé avec amour pour la communauté. S’il vous est utile, vous pouvez m’offrir un taco sur Ko-fi.</p>

  <a href="https://ko-fi.com/ghozd">
    <img src="https://img.shields.io/badge/Buy_me_a_taco-FF0000?style=for-the-badge&logo=ko-fi&logoColor=white" alt="Buy me a taco on Ko-fi" />
  </a>
</div>
