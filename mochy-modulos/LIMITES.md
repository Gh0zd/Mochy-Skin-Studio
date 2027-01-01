# Qué NO se puede hacer / límites de los módulos de Mochy

Resumen en español, sacado de las secciones "Security & sandbox", "Rules & help", "FAQ", "Android versions", "manifest.json", "File structure" y "Zip modules" de la wiki (archivos 01, 04 y 06). Ante duda, consultar la sección original.

## Lo que un módulo NO puede hacer
- **No ejecuta código nativo propio.** Looks, players, páginas, menús, skins flotantes, sheets y fondos son solo JSON + assets + shaders AGSL validados. El código nativo (`.so` de audio, módulos con `code`) **solo funciona si está firmado con la clave de Mochy**, es decir, solo el autor de Mochy puede hacerlo. Los scripts JS corren en un sandbox sin acceso al móvil ni a la app, solo a internet a través de Mochy.
- **No toca cuentas ni datos sensibles.** Rutas bloqueadas (`route`, `settingsLink`, pestañas de `bar`): `youtube_login`, `youtube_sync`, `backup`, `proxy_settings`, `cipher_settings`, `discord`, `scrobble_service`, `account_import`, `experimental_settings`, `playback_diagnostics`, además de `..`, query strings y esquemas de URI externos.
- **Ajustes de la app: lista blanca.** `appSetting`, `toggleSetting` y `setSetting` solo tocan preferencias permitidas de UI, blur, letras, canvas, reproducción, comportamiento y audio lab. Nunca se exponen cookies, tokens, contraseñas, URLs de proxy, credenciales de backup, API keys, protección de capturas ni flags de desarrollador.
- **Pantallas protegidas:** `modules`, login, sync, backup, proxy, cipher, Discord, scrobble y experimentales **no se pueden reemplazar** (takeover) ni muestran fondos de módulo.
- **Salidas siempre accesibles:** al reemplazar `mochy_settings` siempre aparece una barra nativa fija con botones **Modules** y **Original**; `settingsCategories` conserva **Modules**; `bar` conserva la pestaña **Settings**; los menús burbuja custom conservan **Other menu** y **Edit player**.
- **Callers limitados:** máx. **6 acciones/segundo por módulo**; los `sheetPage` modales se anidan como máximo **2 niveles**; todo link expandido se comprueba contra SSRF (localhost/LAN/IPs de metadatos) y exfiltración de secretos.
- **Legibilidad forzada:** las hojas inferiores tienen opacidad mínima del **86%**; las burbujas flotantes limitan opacidad/escala/esquinas; todo tamaño, radio de blur y timeout está acotado.
- **No streams cifrados** (se saltan). **No imitar a otros servicios** (nombre o logo de otro servicio como icono/banner). **No poner secretos en un manifest compartido** (un link con clave personal equivale a una contraseña; una clave va en un setting de tipo text, que se queda en el móvil).
- **Un módulo no cambia ajustes fuera de la lista de claves de look.** Para un ajuste que no está, hay que añadirlo a Mochy (trabajo de desarrollador de la app).
- **Reportes sobre módulos de terceros se ignoran**: hay que dirigirse a quien lo hizo.
- **Liquid glass no está en la app base**: solo es posible como módulo.

## Límites numéricos y técnicos
- **Zip:** máx. 200 archivos, 24 MB por archivo, 48 MB en total; ratio de descompresión >100× pasado 1 MB se bloquea; sin symlinks ni `..`. `manifest.json` <256 KB y en la raíz (o dentro de una sola carpeta). Zip de GitHub release: hasta 40 MB. Solo se desempaquetan: png/jpg/jpeg/webp/gif, ttf/otf, agsl/sksl, eel y los datos de surface (`.wad .pk3 .wl6 .wl1 .pak .rom .gb .gbc .gba .nes .sfc .smc .ch8 .dat .bin`). Imágenes hasta 8 MB.
- **Shaders (.agsl/.sksl):** sin `while`/`do`; máx. 6 bucles `for` acotados (≤128 iteraciones); máx. 32 `.eval()`; sin `#include/#pragma/#extension/#version`; sin caracteres de control ilegales; **<64 KB**. Entrada `half4 main(float2 p)`. Solo los `glass` de barra reciben `uniform shader content;`.
- **Audio liveprog (.eel):** hasta 512 KB cada uno, máx. 32 procesadores; sin acceso a archivos, carpetas, hilos ni sleep; salida NaN/Inf se silencia; scripts demasiado lentos para tiempo real se pausan con botón *resume*.
- **Cantidades:** `player.blocks` hasta 40 por lista y 4 niveles de anidación; `players` hasta 6 en total con 8 `variants` cada uno; `sheets` hasta 12; `pages` hasta 20; `actions` hasta 12; `bar` hasta 6 pestañas; `keyframes` hasta 24 conjuntos de 24 frames; `background` hasta 4 capas; `audio` hasta 32 scripts; `flairs` hasta 3.
- **Red de servidores de módulos:** Mochy espera **12 s** para conectar y **20 s** para respuesta; un módulo de canciones que no responde en 12 s se salta para esa canción y queda saltado **10 minutos** tras no responder. Todo link debe ser **https**. Responder JSON con `Content-Type: application/json` y estados de error reales (404, 503), nunca una página web con 200.
- **IDs estables:** el `id` del manifest, las `key` de settings y los ids de `search`→`/stream/{id}` nunca deben cambiar (cambiar el `id` crea otro módulo distinto).
- **Updates:** Mochy comprueba cada módulo como mucho cada 6 h. Un módulo añadido desde archivo no tiene botón update (añadir el zip de nuevo con el mismo `id`). El zip de GitHub debe llevar `mochyymodule` en el nombre y acabar en `.zip`, en una release publicada (no borrador ni pre-release).

## Limitaciones por versión de Android (oficialmente Android 8+; 7 no oficial)
- **Android 13+:** AGSL nativo, todo funciona. **Android 12:** blur nativo; glass y shaders vía GLES 3.0 + kawase. **Android 10–11:** glass y shaders vía GLES; cajas esmeriladas a cuarto de resolución; blur por bloque y de letras flotantes **no se ve** (nítido). **Android 7–9:** sin glass en vivo (usa `glass.fallback` o el frost de Mochy), cajas esmeriladas con tinte plano, shaders independientes sí por GLES 3.0.
- Shaders custom de letras (`fill`/`effect`): **solo Android 13+** (si no, letras custom planas).
- Blur por bloque y blur de ventana flotante: **Android 12+**.
- Letras flotantes requieren el permiso de Android "mostrar sobre otras apps".
- Fuentes y shaders **solo funcionan desde zip** (no desde link suelto).
- Un player no se ve en el selector si el look no está activo o no tiene al menos un bloque conocido. `openSheet` solo funciona desde pantallas del player (en páginas sueltas hay que usar `sheetPage`).
- La vista previa del selector de estilos nunca difumina.
- En TV solo funcionan algunos estilos de player (flagship, full video, poster, timeline y bedsides).

## Qué sí se puede hacer (resumen)
Cambiar looks y ajustes permitidos, crear players completos, barras de navegación, mini player, glass/liquid glass, páginas propias, reemplazar Home/Search/Library/Artist/Album/Playlist/Settings (salvo pantallas protegidas), skins de letras flotantes, menús burbuja, hojas nativas, fondos de toda la app, tema completo, efectos de audio liveprog, fuentes de canciones/letras/info por servidor o script JS, y packs `.mochypck`. Detalle en los archivos 01 a 05.

## 3D y animación (verificado en el código de Mochy)
- No existe `perspective` en módulos: la cámara es fija (`cameraDistance = 14 * density`).
- No existen `rotateX`/`rotateY` como campos directos del bloque; solo dentro de keyframes, `states` o eventos `on`/`enter`. Una inclinación estática es una pose de dos frames iguales con `repeat: once`.
- Cualquier tipo de bloque admite esas poses; las poses admiten −360–360.
- `mini.height` (44–72) y `mini.side` (8–40) existen; el mini solo se ve en móvil vertical.
