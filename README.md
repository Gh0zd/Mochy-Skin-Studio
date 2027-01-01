<div align="center">
  <img src="public/brand/logo.png" alt="Mochy Skin Studio" width="96" height="96" />

  <h1>Mochy Skin Studio</h1>

  <p><strong>Editor visual por capas para diseñar, traducir, validar y exportar skins, barras, menús, transiciones, pantallas de arranque, shaders AGSL y módulos <code>.mochyymodule.zip</code> compatibles con Mochy Music.</strong></p>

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
    <strong>Español</strong> ·
    <a href="public/docs/readme/README.en.md">English</a> ·
    <a href="public/docs/readme/README.nl.md">Nederlands</a> ·
    <a href="public/docs/readme/README.ko.md">한국어</a> ·
    <a href="public/docs/readme/README.ms.md">Bahasa Melayu</a> ·
    <a href="public/docs/readme/README.ca.md">Català</a> ·
    <a href="public/docs/readme/README.ar.md">العربية</a> ·
    <a href="public/docs/readme/README.lb.md">Lëtzebuergesch</a> ·
    <a href="public/docs/readme/README.tl.md">Filipino</a> ·
    <a href="public/docs/readme/README.pt.md">Português</a> ·
    <a href="public/docs/readme/README.de.md">Deutsch</a> ·
    <a href="public/docs/readme/README.hi.md">हिन्दी</a> ·
    <a href="public/docs/readme/README.ur.md">اردو</a> ·
    <a href="public/docs/readme/README.zh.md">简体中文</a> ·
    <a href="public/docs/readme/README.zh-TW.md">繁體中文</a> ·
    <a href="public/docs/readme/README.tr.md">Türkçe</a> ·
    <a href="public/docs/readme/README.ja.md">日本語</a> ·
    <a href="public/docs/readme/README.ru.md">Русский</a> ·
    <a href="public/docs/readme/README.uk.md">Українська</a> ·
    <a href="public/docs/readme/README.el.md">Ελληνικά</a> ·
    <a href="public/docs/readme/README.hy.md">Հայերեն</a> ·
    <a href="public/docs/readme/README.az.md">Azərbaycan</a> ·
    <a href="public/docs/readme/README.vi.md">Tiếng Việt</a> ·
    <a href="public/docs/readme/README.id.md">Bahasa Indonesia</a> ·
    <a href="public/docs/readme/README.fr.md">Français</a> ·
    <a href="public/docs/readme/README.it.md">Italiano</a> ·
    <a href="public/docs/readme/README.is.md">Íslenska</a> ·
    <a href="public/docs/readme/README.da.md">Dansk</a> ·
    <a href="public/docs/readme/README.no.md">Norsk</a> ·
    <a href="public/docs/readme/README.bn.md">বাংলা</a>
  </p>

  <p>
    <a href="#capturas-de-pantalla">Capturas</a> ·
    <a href="#características">Características</a> ·
    <a href="#idiomas-soportados">Idiomas</a> ·
    <a href="#instalación-e-inicio-rápido">Instalación</a> ·
    <a href="#comandos-disponibles">Comandos</a> ·
    <a href="#estructura-del-proyecto">Estructura</a> ·
    <a href="#flujo-de-exportación">Exportación</a> ·
    <a href="#gracias">Gracias</a>
  </p>
</div>

---

> [!NOTE]
> El editor funciona completamente en el cliente (SPA con Vite) y guarda borradores en `localStorage` del navegador. No requiere base de datos, servidor ni claves de API externas.

> [!WARNING]
> Los shaders de pantalla (`theme.screen`), cristal (`glass.agsl`), arranque (`boot.agsl`) y barra (`bar.shader`) escritos en AGSL requieren **Android 13 o superior** en Mochy Music. En versiones anteriores se aplica la alternativa de respaldo definida en el módulo, por lo que conviene probar siempre el `.mochyymodule.zip` exportado en un dispositivo real.

> [!TIP]
> El autoguardado local omite escrituras mayores a **3.5 MB** para evitar superar la cuota de `localStorage` al incrustar imágenes o loops pesados. Exporta tu proyecto o copia de respaldo periódicamente si trabajas con recursos grandes.

## Capturas de pantalla

<table>
  <tr>
    <td align="center" width="50%">
      <img src="public/docs/screenshots/01.png" alt="Editor visual por capas (Reproductor)" width="100%" /><br />
      <sub><b>Editor visual por capas (Reproductor)</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="public/docs/screenshots/02.png" alt="Transiciones y efectos en vivo" width="100%" /><br />
      <sub><b>Transiciones y efectos en vivo</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="public/docs/screenshots/03.png" alt="Fondos animados del reproductor" width="100%" /><br />
      <sub><b>Fondos animados del reproductor</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="public/docs/screenshots/04.png" alt="Pantalla de arranque (boot.agsl)" width="100%" /><br />
      <sub><b>Pantalla de arranque (boot.agsl)</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="public/docs/screenshots/05.png" alt="Identidad y ficha de la skin" width="100%" /><br />
      <sub><b>Identidad y ficha de la skin</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="public/docs/screenshots/06.png" alt="Panel de exportación (.mochyymodule.zip)" width="100%" /><br />
      <sub><b>Panel de exportación (.mochyymodule.zip)</b></sub>
    </td>
  </tr>
</table>

## Características

* **Editor visual por capas:** Lienzo interactivo con selección múltiple, transformación, alineación, snap, rejilla, historial de deshacer/rehacer y soporte para Reproductor principal, Página Letras, Página Cola y hojas personalizadas.
* **Botones unificados en todo el estudio:** Tanto en el Reproductor, Letras/Cola como en el Mini Reproductor (`mini`), todos los botones comparten las mismas opciones de apariencia: **Icono Mochy**, **Imagen** (con dos casillas separadas: **Activa (`image`)** y **Pulsada (`imageOn`)** en acciones directas, o estados reposo/activo en acciones con estado), **SVG**, tinte de icono y texto opcional.
* **Mini y Barra unificados:** Sección dedicada para editar el Mini Reproductor (`mini`), sus bloques y estilos rápidos, la barra de navegación inferior (`bar`), el efecto GPU reactivo (`bar.shader`), las animaciones de pestañas y la apariencia global (`look`).
* **Menús y opciones de skin:** Configuración de menús desplegables/burbujas (`grid`, `pill`, `stack`, `card`), interruptores oficiales de un clic (Apariencia, Rendimiento y efectos, Reproductor y app) y creación manual de opciones y condiciones (`when`).
* **Transiciones, arranque y shaders AGSL:** Generadores y vistas previas en tiempo real para transiciones, pantallas de arranque animadas por capas y editor AGSL con validación de sintaxis, límites de bucles/uniforms y tamaño máximo (64 KB).
* **Selector de color propio:** Modal oscuro consistente en todo el estudio con modos HSB, RGB, CMYK y Hex, muestras rápidas, cuentagotas, opacidad y cancelación con restauración del valor previo.
* **Panel de exportación directa:** El botón **Exportar ZIP** de la cabecera lleva siempre a la vista de Exportar (sin bloquearse por avisos), donde puedes activar o desactivar **Barras visibles**, revisar advertencias del compilador, inspeccionar `manifest.json` y descargar el paquete `.mochyymodule.zip`.
* **Plantillas coherentes y validadas:** Incluye **9 plantillas de proyecto** y **30 plantillas rápidas de estilo de capa** alineadas con las opciones reales que muestra el inspector y compila el exportador (iniciando por defecto en *Lienzo limpio*).
* **Interfaz multilingüe completa:** **30 idiomas** (Español por defecto + English + 28 diccionarios independientes) con detección automática del navegador, nombres nativos en el selector y cobertura verificada por pruebas automatizadas.
* **Compilación, importación y verificación:** Compilador/sanitizador compatible con la especificación oficial de Mochy Music, verificador documental e importador/exportador de `.mochyymodule.zip` con protección frente a desbordes de cuota y `ErrorBoundary`.

## Idiomas soportados

El idioma **Español** es la base por defecto (y respaldo cuando el navegador no coincide con ningún idioma disponible). Los otros **29 idiomas** viven en archivos independientes bajo `src/i18n/locales/` con **1,109 claves** cada uno y paridad estricta verificada con Vitest:

| Código | Idioma (nativo) | Archivo | README |
| --- | --- | --- | --- |
| `es` | Español *(por defecto)* | Texto base de la interfaz | [README.md](README.md) |
| `en` | English | `src/i18n/locales/en.ts` | [README.en.md](public/docs/readme/README.en.md) |
| `nl` | Nederlands | `src/i18n/locales/nl.ts` | [README.nl.md](public/docs/readme/README.nl.md) |
| `ko` | 한국어 | `src/i18n/locales/ko.ts` | [README.ko.md](public/docs/readme/README.ko.md) |
| `ms` | Bahasa Melayu | `src/i18n/locales/ms.ts` | [README.ms.md](public/docs/readme/README.ms.md) |
| `ca` | Català | `src/i18n/locales/ca.ts` | [README.ca.md](public/docs/readme/README.ca.md) |
| `ar` | العربية | `src/i18n/locales/ar.ts` | [README.ar.md](public/docs/readme/README.ar.md) |
| `lb` | Lëtzebuergesch | `src/i18n/locales/lb.ts` | [README.lb.md](public/docs/readme/README.lb.md) |
| `tl` | Filipino | `src/i18n/locales/tl.ts` | [README.tl.md](public/docs/readme/README.tl.md) |
| `pt` | Português | `src/i18n/locales/pt.ts` | [README.pt.md](public/docs/readme/README.pt.md) |
| `de` | Deutsch | `src/i18n/locales/de.ts` | [README.de.md](public/docs/readme/README.de.md) |
| `hi` | हिन्दी | `src/i18n/locales/hi.ts` | [README.hi.md](public/docs/readme/README.hi.md) |
| `ur` | اردو | `src/i18n/locales/ur.ts` | [README.ur.md](public/docs/readme/README.ur.md) |
| `zh` | 简体中文 | `src/i18n/locales/zh.ts` | [README.zh.md](public/docs/readme/README.zh.md) |
| `zh-TW` | 繁體中文 | `src/i18n/locales/zh-TW.ts` | [README.zh-TW.md](public/docs/readme/README.zh-TW.md) |
| `tr` | Türkçe | `src/i18n/locales/tr.ts` | [README.tr.md](public/docs/readme/README.tr.md) |
| `ja` | 日本語 | `src/i18n/locales/ja.ts` | [README.ja.md](public/docs/readme/README.ja.md) |
| `ru` | Русский | `src/i18n/locales/ru.ts` | [README.ru.md](public/docs/readme/README.ru.md) |
| `uk` | Українська | `src/i18n/locales/uk.ts` | [README.uk.md](public/docs/readme/README.uk.md) |
| `el` | Ελληνικά | `src/i18n/locales/el.ts` | [README.el.md](public/docs/readme/README.el.md) |
| `hy` | Հայերեն | `src/i18n/locales/hy.ts` | [README.hy.md](public/docs/readme/README.hy.md) |
| `az` | Azərbaycan | `src/i18n/locales/az.ts` | [README.az.md](public/docs/readme/README.az.md) |
| `vi` | Tiếng Việt | `src/i18n/locales/vi.ts` | [README.vi.md](public/docs/readme/README.vi.md) |
| `id` | Bahasa Indonesia | `src/i18n/locales/id.ts` | [README.id.md](public/docs/readme/README.id.md) |
| `fr` | Français | `src/i18n/locales/fr.ts` | [README.fr.md](public/docs/readme/README.fr.md) |
| `it` | Italiano | `src/i18n/locales/it.ts` | [README.it.md](public/docs/readme/README.it.md) |
| `is` | Íslenska | `src/i18n/locales/is.ts` | [README.is.md](public/docs/readme/README.is.md) |
| `da` | Dansk | `src/i18n/locales/da.ts` | [README.da.md](public/docs/readme/README.da.md) |
| `no` | Norsk | `src/i18n/locales/no.ts` | [README.no.md](public/docs/readme/README.no.md) |
| `bn` | বাংলা | `src/i18n/locales/bn.ts` | [README.bn.md](public/docs/readme/README.bn.md) |

## Requisitos

* **Node.js:** Versión 20 o superior.
* **npm:** Incluido con Node.js.
* **Navegador moderno:** Con soporte para Canvas 2D y `localStorage`.
* **Dispositivo Android (opcional):** Mochy Music para instalar y probar los archivos `.mochyymodule.zip` exportados.

## Instalación e inicio rápido

1. Clona el repositorio:
   ```bash
   git clone https://github.com/Gh0zd/Mochy-Skin-Studio.git
   cd Mochy-Skin-Studio
   ```

2. Instala las dependencias:
   ```bash
   npm install
   ```

3. Inicia el servidor de desarrollo:
   ```bash
   npm run dev
   ```

4. Abre la aplicación en tu navegador en `http://localhost:3000`.

5. Para compilar y previsualizar la versión de producción:
   ```bash
   npm run build
   npm run preview
   ```

## Comandos disponibles

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Inicia el servidor Vite en el puerto `3000` (`0.0.0.0`). |
| `npm run build` | Genera la compilación de producción optimizada en `dist/`. |
| `npm run preview` | Sirve localmente la compilación generada en `dist/`. |
| `npm run lint` | Ejecuta verificación estricta de tipos con `tsc --noEmit`. |
| `npm test` | Ejecuta las pruebas automatizadas con Vitest (`5` archivos, `112` pruebas). |
| `npm run clean` | Elimina los artefactos de compilación (`dist/`). |
| `npm run generate:rules` | Regenera los datos de reglas desde la especificación del módulo. |
| `npm run validate:rules` | Valida la consistencia de las reglas de compatibilidad con Mochy. |

## Flujo de exportación

1. Diseña las capas del **Reproductor**, **Página Letras** y **Página Cola**, junto con **Mini y Barra**, **Fondos**, **Menús**, **Transiciones**, **Arranque**, **Identidad** y **Shaders**.
2. Usa las plantillas de proyecto o de estilo de capa como punto de partida rápido; todas están validadas contra las capacidades reales del inspector y el compilador.
3. Pulsa **Exportar ZIP** (o `Ctrl/Cmd + S`) para abrir la pestaña **Exportar**.
4. Ajusta los interruptores de **Barras visibles** (barra de navegación, botones Letras/Cola, tirador superior y botón de menú), revisa avisos o errores y confirma el contenido de `manifest.json`.
5. Descarga el archivo `.mochyymodule.zip` e instálalo en Mochy Music.

## Estructura del proyecto

```text
Mochy-Skin-Studio/
├── index.html                           # Entrada HTML, título y metadatos
├── package.json                         # Dependencias y scripts (mochy-skin-studio)
├── tsconfig.json                        # Configuración de TypeScript
├── vite.config.ts                       # Configuración de Vite y división de chunks
├── public/
│   ├── brand/
│   │   ├── logo.png                     # Logotipo e icono principal
│   │   ├── bandera.png                  # Bandera del idioma Español
│   │   ├── taco.svg                     # Icono SVG del botón y ventana de Gracias
│   │   └── kofi.svg                     # Icono SVG del botón Buy me a taco
│   └── docs/
│       └── readme/                      # 29 traducciones del README (README.<lang>.md)
├── mochy-modulos/                       # Documentación de referencia del formato Mochy
├── mochy-rules/                         # Reglas y especificaciones validadas
├── scripts/
│   ├── generate-mochy-rules.ts          # Generador de reglas internas
│   └── validate-mochy-rules.mjs         # Validador de consistencia de reglas
└── src/
    ├── main.tsx                         # Arranque React envuelto en ErrorBoundary
    ├── index.css                        # Estilos globales con Tailwind CSS
    ├── App.tsx                          # Estado principal, historial, autoguardado y navegación
    ├── components/                      # Lienzo, inspector, Mini Player, menús, shaders y exportación
    ├── data/                            # Plantillas, fuentes, capacidades y reglas de Mochy
    ├── i18n/                            # Detección de idioma, traductor DOM, banderas y locales
    │   ├── languages.ts                 # Lista ordenada de los 30 idiomas y autodetección
    │   ├── translations.ts              # Textos principales del shell
    │   ├── fullSitePhrases.ts           # Motor de reglas dinámicas y búsqueda de frases
    │   ├── domTranslator.ts             # Traducción reactiva del DOM (excluyendo <code> e inputs)
    │   ├── locales/                     # 29 archivos de idioma independientes (sin es.ts)
    │   └── __tests__/i18n.test.ts       # Validación de claves, detección y traducciones
    ├── types/                           # Definiciones TypeScript de MochyProject
    └── utils/                           # Compilador, sanitizador, importador ZIP y verificador
```

## Calidad y pruebas

Antes de abrir un *Pull Request* o publicar cambios en GitHub, ejecuta:

```bash
npm run lint
npm test
npm run build
```

Las pruebas automatizadas verifican:
* **Compilador y sanitizador** (`mochyCompiler.test.ts`): cumplimiento de límites Android/Mochy, shaders AGSL, imágenes y capacidades por bloque.
* **Auditoría integral** (`auditSixTasks.test.ts`): consistencia de opciones, vistas y plantillas.
* **Respaldo y restauración** (`mochyBackup.test.ts`): serialización y recuperación de proyectos.
* **Transpilador AGSL → GLSL** (`agslToGlsl.test.ts`): compatibilidad de funciones shader y `smoothstep`.
* **Internacionalización** (`i18n.test.ts`): paridad exacta de claves en los 29 archivos de idioma, autodetección del navegador y reglas dinámicas.

## Contribuir

1. Haz un *fork* del repositorio y crea una rama (`git checkout -b feature/mi-mejora`).
2. Si agregas textos nuevos en la interfaz, añade las traducciones correspondientes en los 29 archivos de `src/i18n/locales/`.
3. Ejecuta `npm run lint`, `npm test` y `npm run build` para confirmar que todo pasa sin errores.
4. Abre un *Pull Request* describiendo los cambios de forma clara.

## Gracias

<div align="center">
  <img src="public/brand/taco.svg" alt="Taco" width="56" height="56" />

  <p>Mochy Skin Studio fue creado para la comunidad, para facilitar la creación de skins sin complicarse. Está hecho con mucho amor; si te resulta útil y quieres agradecerme, puedes invitarme un taco para comer.</p>

  <a href="https://ko-fi.com/ghozd">
    <img src="https://img.shields.io/badge/Buy_me_a_taco-FF0000?style=for-the-badge&logo=ko-fi&logoColor=white" alt="Buy me a taco en Ko-fi" />
  </a>
</div>
