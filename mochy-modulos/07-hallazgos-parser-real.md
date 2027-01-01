# Hallazgos verificados en el código real de Mochy (Kotlin)

Fuente: repositorio https://github.com/realidkroo/Mochy-Music, `app/src/main/kotlin/com/mochyy/mochymusic/modules/skin/` (`SkinPlayerParser.kt`, `SkinAnimation.kt`, `SkinParser.kt`) y `ui/player/styles/SkinAnimator.kt`. Estos datos complementan la wiki (archivos 01 a 06) y, si hay contradicción, **mandan sobre cualquier editor o suposición**.

## 1. Todo bloque acepta movimiento (incluido 3D)
- `SkinPlayerParser.styled()` envuelve **cada bloque, de cualquier tipo**, con: `animate`, `enter`, `when`, `states`, `transition`, `on`, `part`, `opacity`, `x`, `y`, `rotate`, `scale`, `blur`, `origin`. No hay lista de tipos excluidos.
- Por tanto `rotateX` / `rotateY` se pueden usar en **cover, button, box, shape, path, progress, controls, title, artist, volume, visualizer, lyrics, queue, image, text…**, siempre dentro de keyframes, `states` o eventos `on`.
- Rango de `rotateX` y `rotateY` en una pose: **−360 a 360** .

## 2. No existen `rotateX` / `rotateY` / `perspective` como campos fijos de un bloque
- Los campos directos de un bloque son solo: `x`, `y` (−400–400), `rotate` (−180–180), `scale` (0–5), `opacity`, `blur`, `origin`/`originX`/`originY`.
- Para una **inclinación 3D estática** hay que exportar una pose: `animate` con keyframes de dos poses iguales y `"repeat": "once"` (Mochy mantiene el último frame), o un `state` siempre activo. Ejemplo:
```json
"keyframes": { "persp_rx20_ryn25": { "0%": { "rotateX": 20, "rotateY": -25 }, "100%": { "rotateX": 20, "rotateY": -25 } } },
"blocks": [ { "type": "button", "action": "playPause", "animate": { "keyframes": "persp_rx20_ryn25", "duration": 100, "repeat": "once" } } ]
```
- **`perspective` no es un parámetro de Mochy.** En `SkinAnimator.kt`, cuando `rotateX` o `rotateY` ≠ 0, Mochy fija `cameraDistance = 14f * density`. No se puede cambiar desde un módulo. Una perspectiva configurable solo podría afectar a una imagen horneada o a una vista previa, nunca al módulo en la app.

## 3. Repetición de animaciones (`SkinRepeat`)
- `loop`, `pingpong`, `once`. Con `once` la pose final se **mantiene**. Los loops avanzan con el reloj del reproductor (se detienen en pausa o con el player cerrado).

## 4. Mini player: campos reales
- `mini` se parsea como un player (`SkinPlayerParser.mini`): acepta casi todo lo de un player (`blocks`, keyframes, states, style sheets, shaders, `scale`).
- Campos propios: `padding` (0–32, default 0), `align` (start/center/end), `background` (si no se da, se usa `tones` y se ve el glass de Mochy).
- **`height` (44–72, default 64) y `side` (8–40, default 24)** definen la píldora (`SkinMiniPill`). La altura por defecto es 64 dp, pero se puede cambiar con estos dos campos.
- Solo se muestra en móvil en vertical; en tablets o en horizontal se mantiene el mini player de Mochy.

## 5. Nombres de animación y campos desconocidos
- Un nombre de animación que no esté en los presets oficiales (`float, sway, breathe, pulse, spin, beat, shake, drift, zoom`; entradas `fade, rise, drop, zoom, slideStart, slideEnd`) **debe compilarse a keyframes** antes de exportar: un preset con nombre propio exportado tal cual sería ignorado por Mochy.
- Los campos desconocidos en el manifest se **ignoran en silencio**: comprueba siempre que cada campo usado exista en la documentación.
