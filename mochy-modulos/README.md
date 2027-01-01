# Mochy: guía para crear módulos y personalizar la app

**Mochy Music** es una app de música para Android (Android 8+ oficial) cuyo sistema de **módulos** permite cambiar casi toda la interfaz y añadir fuentes de canciones, letras, info y efectos de audio, sin código nativo. Esta documentación está **enfocada solo en crear módulos** y en personalizar la app a través de ellos.

Fuente: wiki oficial https://mochy.fun/wiki/ y repositorio https://github.com/realidkroo/Mochy-Music. Los archivos `01` a `06` son esa parte de la wiki convertida a Markdown **en inglés (idioma original)** para conservar exactos los campos, valores y JSON. Este README y `LIMITES.md` están en español.

## Instrucciones para la IA
1. Responde con nombres de campos, valores y rangos **exactos** tal como aparecen en los archivos. Si algo no aparece, dilo; no inventes campos de `manifest.json`, tipos de bloque ni claves de ajustes.
2. Antes de proponer algo, revisa `LIMITES.md` (qué es imposible, bloqueado o limitado por versión de Android).
3. Para empezar un módulo: `01` → "Your first module", "File structure" y "manifest.json".
4. Elige el tipo de módulo con la tabla "Which kind should i make?" (en "Modules", archivo `01`).
5. Si algo falla: tabla "Something's off" en `06` (sección "Rules & help").
6. Ejemplos completos y copiables: "Example: Neon Night" (`02`), "Example: Liquid Glass", "Example: RetroCRT" y "Recreate the whole app" (`03`).

## Qué archivo usar para cada objetivo
| Quiero… | Archivo y sección |
|---|---|
| Entender los tipos de módulo y su ciclo de vida | `01` Modules, How modules work |
| Cambiar ajustes de la app (color, esquinas, estilo de player, blur) | `01` Looks |
| Cambiar la fuente tipográfica | `01` Fonts |
| Hacer mi propia pantalla "now playing" | `02` (todo el archivo) |
| Liquid glass, barra de navegación o mini player propios | `03` Your own glass / nav bar / mini player |
| Páginas propias o reemplazar Home, Library, Artist, Settings… | `03` Your own pages, Taking over pages, Recreate the whole app |
| Tema de toda la app, fondos, burbuja flotante, menús, hojas | `03` Whole-app theme, Floating lyrics & backgrounds, Bubble menu & native sheets |
| Botones y acciones (callers) | `03` Every caller |
| Añadir canciones, letras o info de un servicio | `04` Song sources, Lyrics providers, Song info providers |
| Efectos de audio para el mezclador | `04` Audio effects |
| Hacerlo en JavaScript sin servidor | `04` Scripts |
| Catálogo completo en Kotlin | `05` (packs) |
| Publicar, actualizar, probar | `01` Adding & updating, Publishing on GitHub; `06` Sharing, Testing |

## Archivos
| Archivo | Contenido |
|---|---|
| `LIMITES.md` | Qué NO se puede hacer, límites numéricos, restricciones por Android |
| `01-fundamentos-de-modulos.md` | Tipos, ciclo de vida, primer módulo, estructura de archivos, manifest.json, shelves, icono/banner, settings, adding & updating, GitHub, looks, fuentes, versiones de Android |
| `02-player-propio.md` | Bloques, paneles/blur/path, fondos, portadas animadas, animación, keyframes, estados y eventos, style sheets, customise/menú, shaders, live surfaces, varios players, editor, player info, letras propias, escalado, sheets y páginas, ejemplo Neon Night |
| `03-interfaz-y-personalizacion-total.md` | Glass, nav bar, mini player, páginas, bloques en vivo, settings pages, takeovers, callers, floating, menús y sheets, recrear toda la app, tema completo, ejemplos |
| `04-fuentes-letras-audio-scripts.md` | Servidores de canciones, letras e info, efectos de audio, zips con código, scripts JS |
| `05-packs.md` | Packs `.mochypck` |
| `06-publicar-probar-reglas-seguridad.md` | Sharing, testing, reglas y solución de problemas, seguridad y sandbox |
| `07-hallazgos-parser-real.md` | Verificado en el código Kotlin real: 3D en cualquier bloque, sin `perspective`, mini `height`/`side`, `repeat: once`. Prevalece sobre la wiki si hay contradicción |
| `images/` | Capturas referenciadas en los `.md` (página de módulo, lista de módulos, etc.) |

No incluido a propósito: uso general de la app, FAQ, roadmap, compilar Mochy y la sección "For devs" (para cambiar el código de la propia app). Si el ajuste que quieres no existe en la lista de claves de look, solo se puede añadir modificando la app.
