<!-- Player propio completo -->

# Índice de este archivo

- Your own player (`#modules-player`)
- Blocks (`#modules-player-blocks`)
- Panels, shapes & blur (`#modules-player-panels`)
- Backgrounds (`#modules-player-backgrounds`)
- Covers that move (`#modules-player-covers`)
- Animation basics (`#modules-player-motion`)
- Keyframes (`#modules-player-keyframes`)
- States & events (`#modules-player-states`)
- Style sheets (`#modules-player-styles`)
- Customise, buttons & menu (`#modules-player-custom`)
- Shader code (`#modules-player-shaders`)
- Live surfaces (`#modules-player-surface`)
- Several players & sub-styles (`#modules-players-many`)
- Your own editor (`#modules-player-editor`)
- Player info (`#modules-player-info`)
- Lyrics your way (`#modules-player-lyrics`)
- Fitting every screen (`#modules-scaling`)
- Sheets & pages (`#modules-player-sheets`)
- Example: Neon Night (`#modules-player-example`)

---

<a id="modules-player"></a>

# Your own player

design the now playing screen

a `player` in your manifest describes a whole now playing screen. while your look is on, it's the first style in the style picker (hold the player to open it) under the name you give it. mochy switches to it when your look turns on, and back to the person's own style when it goes off.

i made this part really deep on purpose. you can keep it simple (a cover, a title and controls) or go wild: frosted panels, your own svg icons, blurred layers, keyframe animations driven by the bass, states that switch the whole layout when you pause, a shader background. the next pages go through all of it, one thing at a time.

## What you get for free

your player gets everything the other styles have, without writing anything: swipe sideways to change song (your cover and words ride along), tap to play or pause, swipe down to close, the chevron menu (lyrics, shuffle, repeat, other menu, edit player, plus [your own items](#modules-player-custom)), turning sideways, and its clocks resting while it's hidden.

## How it's put together

a player is a **background** at the back and a list of **blocks** on top, laid out top to bottom in order. that's really it. everything else is more kinds of blocks and more ways to dress and move them.

```
"player": {
  "name": "Vinyl",
  "background": { "type": "blurredCover" },
  "dim": 0.35,
  "padding": 28,
  "align": "center",
  "blocks": [
    { "type": "space", "grow": true },
    { "type": "cover", "shape": "circle", "size": 0.78, "spin": true },
    { "type": "space", "size": 28 },
    { "type": "title", "size": 26, "weight": "bold" },
    { "type": "artist" },
    { "type": "space", "size": 20 },
    { "type": "progress", "style": "line" },
    { "type": "space", "size": 12 },
    { "type": "controls", "size": 56 },
    { "type": "space", "grow": true }
  ]
}
```

**My Song**Someone

↑ roughly what that turns into

## The player's own fields

| field | values | default |
| --- | --- | --- |
| `name` | shown in the style picker | your module's name |
| `background` | one background, or a list of up to 4 stacked ([backgrounds](#modules-player-backgrounds)) | `ambient` |
| `dim` | `0` to `0.9`, a black veil over the background so text stays readable | `0` |
| `padding` | space at the sides, `0` to `64` | `24` |
| `align` | `start`, `center`, `end`: where blocks and text sit | `center` |
| `blocks` | the blocks, top to bottom. at least one, up to 40 per list ([blocks](#modules-player-blocks)) |  |
| `keyframes` | your named animations ([keyframes](#modules-player-keyframes)) |  |
| `styles` | rules shared by many blocks, css style ([style sheets](#modules-player-styles)) |  |
| `customise` | the settings in your player's customise sheet ([customise & menu](#modules-player-custom)) |  |
| `menu` | up to 4 items of your own in the chevron menu |  |
| `menuButton` | where the chevron sits and how it looks ([customise & menu](#modules-player-custom)) | `end` |
| `header` | up to 8 blocks in a row level with the chevron, at the very top, taking no room from the rest |  |
| `scroll` | `true` lets the blocks scroll when they're taller than the screen. swiping down at the top still closes the player. grow spaces don't grow while it scrolls, they're just their `size` | `false` |
| `handle` | `false` takes away the white bar at the top of the player (and over your pages). swiping down still closes it, and a `close` button still works | `true` |
| `lyricsPage`, `queuePage` | your own lyrics page and queue page, opened instead of mochy's by the lyrics and queue buttons, the bottom bar and the chevron menu ([sheets & pages](#modules-player-sheets)) | mochy's |

## Laying things out

- **space** with `"grow": true` pushes things apart. two growing spaces around everything centre it on the screen.
- **row** puts its blocks side by side. words, bars, visualizers, columns and boxes share the width; covers, pictures, shapes and buttons keep their own size.
- **column** stacks its blocks, handy inside a row.
- **stack** lays its blocks on top of each other, the first at the back. that's how you put a ring visualizer around a cover, or a sticker over it.
- **box** is a column (or a row) on a panel: frosted glass, a colour or a gradient, round corners, a border. see [panels, shapes & blur](#modules-player-panels).
- groups can go four deep. a block mochy doesn't know is skipped, so a newer layout still opens on an older mochy.

```
{ "type": "row", "gap": 14, "blocks": [
  { "type": "cover", "size": 0.22, "corner": 10 },
  { "type": "column", "gap": 2, "blocks": [
    { "type": "title", "size": 18, "align": "start" },
    { "type": "artist", "size": 14, "align": "start" }
  ]}
]}
```

it stays smooth because nothing you write runs as code on the main thread. mochy draws every block with its own parts, everything that moves is worked out while drawing (so it never rebuilds the screen), and every loop, visualizer and shader stops the moment the player is closed. i test every feature here on a redmi note 11 pro, which has a pretty weak gpu.

---

<a id="modules-player-blocks"></a>

# Blocks

every piece you can put on the screen

each block is an object with a `type`. every number is kept in range, so a typo can't break the player. defaults are in brackets.

## The song

| type | what it shows | fields |
| --- | --- | --- |
| `cover` | the song's cover, riding the swipe between songs. it can play the song's video or animated cover too | `shape`: rounded, circle, square (rounded) · `corner` 0–80 (18) · `size` share of the width 0.1–1 (0.8) · `width` 16–600 and `height` 16–800 in dp, instead of `size` · `aspect` width over height, `"16:9"` or a number 0.25–4 (1) · `fit`: crop or fit (crop) · `media` what moves over it, see [covers that move](#modules-player-covers) · `spin` turns like a record while playing (false) · `spinSpeed` 0.1–4 (1) · `frame` a picture over it that stays still while it spins · `shadow` (false) · `bleed` (alias `fadeBottom`) dissolves the lower edge into the backdrop (false) |
| `title` | the song's title | [text fields](#modules-player-blocks) (24, bold, ink) |
| `artist` | every artist | text fields (16, medium, inkSoft) |
| `album` | the album | text fields (14, medium, inkSoft) |
| `lyrics` | the synced lyrics, sung through word by word. `"style": "flow"` is a few small lines rolling up instead, the sung one lit | `height` 60–600 (160) · `size` 14–60 (28) · `color` (ink). with `flow`: `height` 16–600 (72) · `size` 8–60 (14) · `active` the sung line's colour · `prefix` up to 8 characters before the sung line, like `"> "` · `align`. `"style": "custom"` is your own, see [lyrics your way](#modules-player-lyrics). `"style": "mochy"` is mochy's own lyrics page, flowing the way it does there: `height` 40–1200 (the room left) · `header` mochy's cover and title over them (false) |
| `time` | a time on its own | `show`: elapsed, remaining, length (elapsed) · text fields (13, semibold, inkSoft) |

## Controls

| type | what it does | fields |
| --- | --- | --- |
| `progress` | where the song is, tap or drag to seek | `style`: line, thick, pill, thin (line; `thin` expands smoothly while dragging) · `color` (ink) · `track` (chip) · `times` show the times (true) · `seek` (true) |
| `controls` | previous, play/pause and next together | `size` 28–96 (48) · `style`: circles or plain · `color` the circles' fill · `icon` the icons' colour |
| `bottomBar` | the bar under the controls that opens the lyrics and the queue: two cards (the sung line, and what's next with its cover), two pills, or mochy's own volume bar with its lyrics and queue buttons | `style`: cards, pills, volume (cards) · `height` 36–160 (76, pills 48) · `corner` 0–80 (22) · `glass` true, blur dp 0–60, or a rich glass object · `fill` or `colors` · `color` its words and icons (ink) · `gap` 0–40 (10). the volume style keeps mochy's own look |
| `queue` | the upcoming songs right inside your player, each row tapping to play that song or open the full queue | `limit` 1–20 (4) · `covers` (true) · `coverSize` 24–72 (40) · `corner` 0–36 (10) · `gap` 0–32 (10) · text fields (14, semibold, ink) · `artistColor` (inkSoft) · `times` show each length (false) · `numbers` (false) · `tap`: play, queue, none (play) · `height` 60–600 to scroll inside a fixed box · `empty` words when nothing is next. `"style": "mochy"` is mochy's whole queue instead, drag to reorder, swipe away and its menus included: `height` 40–1200 (the room left) · `header` (false) |
| `volume` | the phone's music volume as a draggable bar, following the volume keys too | `style`: line, thick, pill, thin (line; `thin` expands smoothly while dragging) · `color` (ink) · `track` (chip) · `icons` quiet and loud speakers (true) |
| `button` | one control, or any custom caller, in a circle | any [caller](#modules-callers) (`action`, `sheet`, `sheetPage`, `openSheet`, `route`, `toggle`, `set`, `toggleSetting`, `setSetting`, `link`, `page`, `search`) · `size` 24–96 (44) · `color` icon colour · `fill` circle colour · `image` your own icon · `imageOn` your icon while it's on |

## Decoration

| type | what it shows | fields |
| --- | --- | --- |
| `text` | your own words, with the song, lyrics, queue, about info and your settings filled in | `text` (up to 200 characters) · text fields (14, medium, inkSoft). see [player info](#modules-player-info) |
| `image` | your picture, or a song's cover (`"{cover}"`, `"{nextCover}"`…`"{next10Cover}"`, `"{prevCover}"`). a gif or animated webp of yours plays as a loop (android 9+) | `image` · `fallback` picture when a song has no cover · `height` 8–600 (120) · `width` (full width) · `corner` 0–80 (12) · `fit`: crop or fit (crop) · `tint` recolours it, for one-colour icons |
| `shape` | a box, a circle, a pill or a line | `shape`: rect, circle, pill, line · `width` (full) · `height` 1–600 (2) · `color`, or `colors` for a gradient · `corner` 0–300 · `stroke` 0.5–40 to only outline it |
| `path` | any shape you can write as svg path data | [panels, shapes & blur](#modules-player-panels) |
| `blur` | a standalone frosted, progressive or radial backdrop blur strip | [panels, shapes & blur](#modules-player-panels) |
| `visualizer` | bars, a wave, dots or a ring that follow the music | [animation basics](#modules-player-motion) |
| `shader` | your own gpu code in a box | [shader code](#modules-player-shaders) |
| `surface` | a live interactive canvas drawn frame by frame by a signed code module | [live surfaces](#modules-player-surface) |

## Layout

| type | what it does | fields |
| --- | --- | --- |
| `space` | empty space | `size` 0–300 (16) · `grow` take all the space left (false) |
| `row` | its blocks side by side | `blocks` · `gap` 0–80 (12) |
| `column` | its blocks stacked | `blocks` · `gap` 0–80 (12) |
| `stack` | its blocks on top of each other | `blocks` · `align`: center, top, bottom, start, end · `height` 8–800 (as tall as its biggest block) |
| `box` | its blocks on a panel | [panels, shapes & blur](#modules-player-panels) |
| `scroll` | its blocks in a box of their own that scrolls, while the rest of the player stays put | `blocks` · `height` 40–1200 (the room left) · `direction`: column or row (column) · `gap` 0–80 (12). in a row, give blocks a `width` and use plain spaces: there's no end for a growing one to push against |

## Fields every block takes

| field | what it does |
| --- | --- |
| `x`, `y` | nudge it by this many dp, −400–400. it moves after layout, so it never pushes other blocks |
| `rotate` | turn it, −180–180 degrees |
| `scale` | grow or shrink it, 0–5 (1) |
| `opacity` | 0–1 (1) |
| `blur` | blur the block itself, 0–60 dp. android 12+, older phones show it sharp |
| `origin` | the point it turns and grows around: `"center"`, `"top"`, `"bottom left"`… or `originX`/`originY` from 0 to 1 |
| `animate` | a loop while the song plays, a preset or your [keyframes](#modules-player-keyframes). one, or a list of up to 4 |
| `enter` | how it comes in when the player opens ([presets](#modules-player-motion) or keyframes) |
| `part` | which part of [your editor](#modules-player-editor) it belongs to |
| `when` | only show it while a setting or the player says so ([states & events](#modules-player-states)) |
| `states`, `transition` | poses it blends into while something holds, like paused or liked |
| `on` | a one-shot animation on an event: a new song, play, pause, like, a beat |
| `class` | style sheet rules it uses ([style sheets](#modules-player-styles)) |

## Text fields

for `title`, `artist`, `album`, `text` and `time`: `size` 8–72 · `weight`: thin, light, normal, medium, semibold, bold, black · `color` · `lines` 1–4, longer text ends in "…" · `upper` true for CAPITALS · `align`: start, center, end · `spacing` extra room between letters in em, −0.1–1 · `wrap` true to hug the words in a row instead of sharing its width.

`wrap` is how you put a label and its value side by side in two colours, with a growing space pushing the next pair to the edge:

```
{ "type": "row", "gap": 0, "blocks": [
  { "type": "text", "text": "fmt:", "color": "accent", "wrap": true },
  { "type": "space", "size": 8 },
  { "type": "text", "text": "{codec}", "color": "#FFFFFF", "wrap": true },
  { "type": "space", "grow": true },
  { "type": "text", "text": "VOL {volume}%", "color": "#FFFFFF", "wrap": true }
]}
```

a `text` block fills in placeholders. the song ones ride the swipe between songs like the title does:

```
{ "type": "text", "text": "now spinning · {artist}", "upper": true }
{ "type": "text", "text": "{title} - from {album}" }
{ "type": "text", "text": "mood: {$mood}" }
```

| you write | it becomes |
| --- | --- |
| `{title}`, `{artist}`, `{album}` | the song's |
| `{$key}` | whatever one of your [settings](#modules-settings) is set to right now |

and these follow what's actually playing and where it goes. they're numbers or short words, so you write the units yourself (`{kbps} kbps`, `{size}mb`). one mochy doesn't know yet shows as –.

| you write | it becomes |
| --- | --- |
| `{codec}` | MP3, AAC, OPUS, FLAC… |
| `{khz}` | the sample rate, 44.1 or 48 |
| `{kbps}` | the bitrate, 160. a lossless file works it out from its size |
| `{bits}` | the bit depth, 16 or 24 |
| `{size}` | the file size in mb, 7.4 |
| `{quality}` | Lossy or Lossless (add `"upper": true` for capitals) |
| `{device}` | where it plays: Speaker, Headphones, or your bluetooth or usb device's name |
| `{volume}` | the phone's media volume, 0–100 |
| `{cpu}` | how much of the phone's cpu mochy is using, 0–100 |

the volume and cpu are read once a second, only while the player is open. the rest only change with the song or the output.

the sung line, the time and what's next in the queue have placeholders too, on [player info](#modules-player-info).

## Colours

anywhere a colour goes you can write a fixed one, `"#FFFFFF"` or `"#80FFFFFF"` (with see-through), or one that follows the song:

| name | what it is |
| --- | --- |
| `ink` | the style's main text colour |
| `inkSoft` | softer text |
| `played`, `remaining` | the song's two tones, from its cover |
| `chip` | the faint fill behind buttons |
| `cover` | the cover's main colour |
| `accent` | the app's accent colour |
| `"$glow"` | whatever the person typed or picked in your setting called `glow`. `"$glow|#FFFFFF"` says what to use until it's a real colour |

---

<a id="modules-player-panels"></a>

# Panels, shapes & blur

frosted cards, your own vector icons, blurred layers

this page is where your player stops looking like a list and starts looking designed. three tools: **box** for panels, **path** for any vector shape, and **blur** on anything.

## box: a panel

a box holds blocks like a column (or a row) and draws something behind them: frosted glass, a colour or a gradient, with round corners and a border.

```
{ "type": "box", "glass": 28, "fill": "#22FFFFFF", "corner": 28, "padding": 18, "stroke": 1,
  "blocks": [
    { "type": "title", "align": "start" },
    { "type": "artist", "align": "start" },
    { "type": "progress" },
    { "type": "controls", "style": "plain" }
  ] }
```

| field | what it's for | default |
| --- | --- | --- |
| `blocks` | what's on the panel. can be empty, then it's just a shape with a `height` |  |
| `direction` | `column` or `row` | column |
| `gap` | space between its blocks, 0–80 | 8 |
| `padding` | space inside its edge, 0–80 | 16 |
| `corner` | 0–300 | 22 |
| `glass` | frosted glass: `true` (24 dp), a blur in dp 0–60, or a full object `{ "blur": 28, "progressive": "bottomToTop", "ramp": 0.8, "tint": "#26000000", "bleed": true, "outline": true, "shader": "shaders/frost.agsl", "uniforms": { … } }`. `progressive` can be `topToBottom`, `bottomToTop` or `radial`; `ramp` is 0.1–1 | none |
| `fill` | one colour. over glass it's the glass's tint, so keep it see-through | none |
| `colors` | 2 to 6 colours for a gradient |  |
| `gradient` | `vertical`, `horizontal`, `diagonal`, `radial` | vertical |
| `stroke`, `strokeColor` | a border, 0.5–20 dp, in any colour | white at 18% |
| `width`, `height` | 8–600 and 8–800. without a width it fills the row or the screen |  |
| `shadow` | a soft shadow under it | false |
| `action`, `sheet`, `sheetPage`, `openSheet`, `route`, `toggle`, `set`, `toggleSetting`, `setSetting`, `link`, `page`, `search` | makes the whole box tappable with [any caller](#modules-callers) | none |

how the glass works: mochy captures your player's background (everything under `background`, layers and shader included) and blurs the part behind each glass box, past its edges so nothing bright smears in. it doesn't blur other blocks, and with the `tones` background there's nothing to blur, so the box shows its tint. in the small preview in the style picker it's a soft panel. blur runs natively on android 12+, via a lightweight quarter-res gpu fallback on android 10–11, and falls back to the tint on android 7–9 ([android versions](#modules-compat)).

## blur: standalone progressive & frosted blur bands

use a `blur` block inside a `stack` or layout to paint a uniform, progressive or radial backdrop blur strip anywhere without wrapping children in a box:

```
{ "type": "blur", "radius": 32, "direction": "bottomToTop", "height": 140,
  "colors": ["#00000000", "#88000000"], "steps": 6, "corner": 24 }
```

| field | what it's for | default |
| --- | --- | --- |
| `radius` (or `blur`) | blur radius in dp, 1–60 | 24 |
| `direction` (or `progressive`) | `topToBottom`, `bottomToTop`, `radial`, or omit for uniform blur | uniform |
| `ramp` | share of the box over which the blur ramps up, 0.1–1 | 1 |
| `colors`, `tint` or `color` | optional tint or gradient laid over the blur | none |
| `width`, `height`, `corner` | box dimensions (width 8–600, height 8–800, corner 0–300) | full width, 96, 0 |
| `steps` | progressive blur band count, 2–8 | 5 |
| `bleed` | sample slightly beyond edges so nothing darkens at the rim | true |

## path: your own shapes

any icon, logo, squiggle or badge you can draw as an svg path. open your svg, copy the `d` of a path and its `viewBox`:

```
{ "type": "path", "size": 40, "viewBox": "0 0 24 24", "fill": "accent",
  "d": "M12 21s-7-4.4-9.5-9C.9 8.6 3 5 6.5 5c2 0 3.5 1.2 5.5 3.2C14 6.2 15.5 5 17.5 5 21 5 23.1 8.6 21.5 12 19 16.6 12 21 12 21z" }

{ "type": "path", "width": 300, "height": 40, "viewBox": "0 0 300 40", "fill": "none",
  "stroke": 3, "strokeColor": "#88FFFFFF", "d": "M0 20 Q 37 0 75 20 T 150 20 T 225 20 T 300 20" }
```

| field | what it's for | default |
| --- | --- | --- |
| `d` | svg path data: `M L H V C S Q T A Z` and numbers, up to 8000 characters |  |
| `viewBox` | the box the path was drawn in, `"0 0 24 24"` or just `"24 24"` | 24 × 24 |
| `size` or `height` | 4–600 | 48 |
| `width` | 4–600. without it the shape keeps its view box's proportions |  |
| `fill` | a colour, or `"none"` | ink, or none when there's a stroke |
| `colors` | a gradient fill, top to bottom |  |
| `stroke`, `strokeColor` | an outline, 0.5–40 dp (it stays that thick however you scale the shape) | ink |

a path is a block like any other, so it can spin, pulse with the bass, switch states, sit in a stack over the cover or in a row next to a button.

## blur on anything

every block takes `blur` (0–60 dp), and so does every keyframe and state. a blurred block fades out at its edges instead of smearing. it's how you do a soft glow behind a cover, or have the title blur away while paused:

```
{ "type": "stack", "blocks": [
  { "type": "cover", "size": 0.8, "blur": 40, "opacity": 0.7, "scale": 1.1 },
  { "type": "cover", "size": 0.7, "corner": 24, "shadow": true }
]}
```

## Images, layered

pictures stack in a `stack` just like anything else, and `tint` recolours a one-colour picture (a white icon becomes your accent):

```
{ "type": "stack", "height": 360, "blocks": [
  { "type": "image", "image": "images/halo.png", "height": 360, "fit": "fit", "tint": "cover", "animate": "spin" },
  { "type": "cover", "shape": "circle", "size": 0.62, "spin": true, "frame": "images/rim.png" },
  { "type": "image", "image": "icons/star.png", "width": 40, "height": 40, "fit": "fit", "x": 110, "y": -120, "rotate": 12 }
]}
```

---

<a id="modules-player-backgrounds"></a>

# Backgrounds

what sits behind everything

| type | what it is | extra fields |
| --- | --- | --- |
| `ambient` | the cover's colours drifting slowly, like the flagship |  |
| `blurredCover` | the cover, blurred across the screen |  |
| `coverBlur` | the playing cover blurred with your own radius and veil | `blur` 0–80 dp (40) · `dim` 0–0.9 (0.25) |
| `darkGradient` | a dark gradient |  |
| `solid` | plain dark |  |
| `tones` | the song's two tones, split where the song is (like timeline) |  |
| `color` | one colour | `color` |
| `gradient` | top to bottom | `colors`: 2 to 6 colours |
| `image` | your picture, cropped to fill. a gif or animated webp plays as a loop when it isn't blurred | `image` · `blur` 0–60 dp (native on android 12+, cached fallback blur below 12) · `edgeBlur`: true adds soft progressive top/bottom blur bands |
| `liveCover` | the song's video or animated cover across the whole screen ([covers that move](#modules-player-covers)) | `media` (auto) · `fallback`: what's under it until it starts and for songs with nothing moving (blurredCover) |
| `shader` | your own gpu code, zip only (native agsl on android 13+, gpu fallback on android 7–12) | `shader` · `uniforms` · `fallback`: another background if the shader can't run or doesn't compile ([shader code](#modules-player-shaders)) |

## Stacking backgrounds

give `background` a list instead of one object and they're drawn on top of each other, the first at the back. up to 4. every layer after the first takes `opacity` (0–1) and `animate` (a preset loop, like a slow drift or zoom).

```
"background": [
  { "type": "blurredCover" },
  { "type": "image", "image": "images/grain.png", "opacity": 0.25 },
  { "type": "image", "image": "images/light-leak.webp", "opacity": 0.5, "animate": { "type": "drift", "speed": 0.5 } }
],
"dim": 0.3
```

`dim` goes over all of them, so the blocks stay readable however busy the layers get. a layer that drifts or zooms is drawn a little bigger than the screen, so its edge never shows. a blurred picture is blurred once and kept, so it costs nothing while the song plays. and everything here is what a [glass box](#modules-player-panels) blurs behind it.

---

<a id="modules-player-covers"></a>

# Covers that move

the song's video, its animated cover, your own loops, any size

a `cover` block shows the still picture by default. give it `media` and it can play something over that picture instead: the song's youtube video, its animated cover (the looping art apple music, tidal and spotify have for some songs), or a loop you bring yourself. the picture stays underneath, so it shows while the video loads and for songs that have nothing moving.

```
{ "type": "cover", "corner": 24, "media": ["video", "animated"] }
```

`media` is one word or a list. mochy goes down the list and plays the first one the song has. while one higher up is still being looked for, nothing plays yet, so a lower one never flashes in first.

| value | what plays |
| --- | --- |
| `"video"` | the song's youtube music video, kept in time with the song (it pauses and seeks with it). a song that is a video plays its own. a video picked in "select video" wins, and "no video" turns it off for that song |
| `"animated"` | the song's animated cover, from the sources and order picked in mochy's settings. it loops while the player is open |
| `"auto"` | whatever the person turned on for mochy's own player: the video when video covers are on (or the song is a video), then the animated cover |
| `"loops/idle.mp4"` | a loop of your own, from your zip or a link, the same for every song. `.mp4`, `.webm` and `.m3u8` play as video; `.gif` and animated `.webp` as moving pictures (android 9+, older phones show the first frame). put it last as a fallback, or alone to always play it |

```
{ "type": "cover", "shape": "circle", "spin": true, "media": ["animated", "loops/vinyl.webp"] }
```

a turning cover turns its video with it, and the video slides with its song when you swipe, just like the picture.

## Any size

covers don't have to be square anymore. `size` is still the share of the width, and `aspect` sets the shape: `"16:9"` for a wide video, `"9:16"` or `"3:4"` for a tall one, or a plain number (width over height). or give it `width` and `height` in dp. with only one of them, the other comes from `aspect`.

```
{ "type": "cover", "aspect": "16:9", "size": 1, "corner": 18, "media": "video" },
{ "type": "cover", "width": 220, "height": 300, "corner": 28, "media": "auto" },
{ "type": "cover", "height": 120, "aspect": "1:1", "shape": "circle" }
```

`"fit": "fit"` shows all of the picture or video instead of cropping it to the cover's shape. a fitted video sits on black, so the picture doesn't peek round its edges. a circle that isn't square turns into a pill.

## A moving background

the `liveCover` background plays the same things across the whole screen, behind every block. put `dim` on the player so your words stay readable over it.

```
"background": { "type": "liveCover", "media": ["video", "animated"], "fallback": { "type": "blurredCover" } },
"dim": 0.35
```

it's cropped to fill the screen and isn't blurred. frosted boxes still blur it, like they blur any background.

## What the person decides

- **data saver** stops the video, the animated covers and loops from links. loops in your zip still play, they don't cost data.
- **"enable animated canvas"** off skips `"animated"`, and with **"canvas on wi-fi only"** it waits for wi-fi.
- `"video"` plays even when **"always enable youtube background"** is off, because your player asked for it. `"auto"` follows that setting.
- nothing is looked up or played in the style picker's preview, or while the player is closed.

play the video in one place per screen. a cover and a `liveCover` background can't both show the same youtube video; the second one just keeps its picture. the soft glow trick from [panels & blur](#modules-player-panels) works best with a still cover behind and the moving one on top.

---

<a id="modules-player-motion"></a>

# Animation basics

ready-made loops, entrances and a visualizer

start here. these are one word each. when you want full control, the next two pages ([keyframes](#modules-player-keyframes) and [states & events](#modules-player-states)) let you write your own.

## Loops

any block, or any background layer, can loop while the song plays. write the name, or an object for more control:

```
{ "type": "cover", "shape": "circle", "animate": "beat" }
{ "type": "title", "animate": { "type": "float", "speed": 0.6, "amount": 1.5 } }
{ "type": "path", "d": "…", "animate": [ "spin", "pulse" ] }
```

| animate | what it does |
| --- | --- |
| `float` | bobs gently up and down |
| `sway` | rocks a few degrees side to side |
| `breathe` | grows and shrinks a tiny bit |
| `pulse` | fades softly in and out |
| `spin` | turns round and round |
| `beat` | bumps bigger with the bass, as it's heard |
| `shake` | shivers sideways on loud bass |
| `drift` | pans slowly, made for background layers |
| `zoom` | pushes in and out very slowly, made for background layers |

`speed` goes 0.1–4 (1 is normal), `amount` 0–3 (1 is normal, 0 switches it off). a list runs up to 4 loops at once, presets and keyframes mixed. loops only move while the song plays and the player is open. paused or closed, they hold still and cost nothing.

## Entrances

an entrance plays when the player opens. with `"on": "song"` it plays again for every new song too.

```
{ "type": "title", "enter": "rise" }
{ "type": "artist", "enter": { "type": "fade", "delay": 120, "duration": 600, "on": "song" } }
```

| enter | it comes in… |
| --- | --- |
| `fade` | fading in where it is |
| `rise` | from a little below |
| `drop` | from a little above |
| `zoom` | growing in from smaller |
| `slideStart`, `slideEnd` | from the left or the right |

`delay` 0–3000 ms (0), `duration` 100–3000 ms (450). give each block a slightly bigger delay and they come in one after another. an entrance can also be your own keyframes, see the next page.

## Visualizer

a `visualizer` block follows the music **as it's heard**, after the equalizer and effects, lined up with what comes out of the speaker, not what was decoded half a second ago.

```
{ "type": "visualizer", "style": "bars", "count": 24, "height": 64, "color": "played", "fill": 0.6, "round": true }
```

| field | values | default |
| --- | --- | --- |
| `style` | `bars` from the bottom, `mirror` from the middle both ways, `wave` a smooth line, `dots` one dot riding each column, `ring` bars standing out from a circle | `bars` |
| `count` | 4–40 bars, low notes on the left | 24 |
| `height` | 16–400 | 64 |
| `color` | any [colour](#modules-player-blocks) | `ink` |
| `fill` | how much of each bar's slot it fills, 0.1–1 | 0.6 |
| `round` | rounded bar ends | true |

a ring looks best in a `stack` around a round cover:

```
{ "type": "stack", "blocks": [
  { "type": "visualizer", "style": "ring", "count": 40, "height": 340, "color": "#99FFFFFF" },
  { "type": "cover", "shape": "circle", "size": 0.62, "spin": true }
]}
```

the visualizer and everything that follows the music share one clock that reads the music once a frame, however many of them you use. it only runs while something on your player needs it. when the audio goes straight to a receiver (some passthrough outputs), there's nothing for mochy to read and the bars stay low.

---

<a id="modules-player-keyframes"></a>

# Keyframes

write your own animations, like css

if you've written css animations, you already know this. you name a set of keyframes once in `player.keyframes`, then any block uses it by name in `animate`, `enter` or `on`.

play "pop"

```
"player": {
  "keyframes": {
    "pop": {
      "0%":   { "scale": 0.6, "opacity": 0, "blur": 12 },
      "60%":  { "scale": 1.08, "easing": "easeOut" },
      "100%": { "scale": 1 }
    },
    "wobble": [
      { "at": 0,    "rotate": -4 },
      { "at": 0.5,  "rotate": 4, "y": -6 },
      { "at": 1,    "rotate": -4 }
    ]
  },
  "blocks": [
    { "type": "cover", "enter": { "keyframes": "pop", "duration": 700, "on": "song" } },
    { "type": "title", "animate": { "keyframes": "wobble", "duration": 2400 } }
  ]
}
```

## Writing keyframes

two ways, use whichever you like:

- **css style**: an object with `"from"`, `"to"` and percentages (`"35%"`) as keys.
- **a list**: frames with `"at"`, from `0` to `1` (a number over 1 is read as a percentage, so `50` is the middle).

like css, a frame only needs the properties that change. a property the first or last frame leaves out starts or ends at rest (no offset, full size, fully shown). up to 24 named sets, 24 frames each.

## What a frame can move

| property | what it is | range | at rest |
| --- | --- | --- | --- |
| `x`, `y` | moves it, in dp | −800–800 | 0 |
| `scale` | size | 0–5 | 1 |
| `scaleX`, `scaleY` | stretch one way | 0–5 | 1 |
| `rotate` | turn, in degrees (more than 360 spins more than once) | −3600–3600 | 0 |
| `rotateX`, `rotateY` | tilt in 3d, like a card flipping | −360–360 | 0 |
| `opacity` | see-through | 0–1 | 1 |
| `blur` | blur in dp (android 12+) | 0–60 | 0 |
| `easing` | how it moves from this frame to the next | see easings | |

## Using them

```
"animate": { "keyframes": "wobble", "duration": 2400, "delay": 0, "repeat": "pingpong", "easing": "easeInOut", "clock": "time" }
```

| field | what it does | default |
| --- | --- | --- |
| `keyframes` | a name from `player.keyframes`, or keyframes written right there |  |
| `duration` | one run, in ms, 50–120000 | 2000 (600 in `enter` and `on`) |
| `delay` | wait before it starts, in ms | 0 |
| `repeat` | `loop`, `pingpong` (there and back) or `once` | loop in `animate`, once in `on` |
| `easing` | for frames that don't say their own | `smooth` |
| `clock` | what moves it along, see below | `time` |
| `run` | `"always"` keeps a time loop going while the song is paused | only while playing |

## Clocks: animations driven by the music

this is the fun part. a keyframe animation doesn't have to follow time. give it a `clock` and it follows something else, from its first frame (0) to its last (1):

| clock | 0 is… | 1 is… |
| --- | --- | --- |
| `time` | the start of each run | the end of each run |
| `progress` | the start of the song | the end of the song |
| `level` | silence | the loudest |
| `bass`, `mid`, `treble` | nothing in that range | a lot, as it's heard right now |
| `line`, `word` | the sung line (or word) starts | it ends. see [player info](#modules-player-info) |

```
"keyframes": {
  "kick":   { "from": { "scale": 1, "blur": 0 }, "to": { "scale": 1.18, "blur": 6 } },
  "travel": { "from": { "x": -140 }, "to": { "x": 140 } },
  "turn":   { "from": { "rotate": 0 }, "to": { "rotate": 1440 } }
},
"blocks": [
  { "type": "cover", "animate": { "keyframes": "kick", "clock": "bass" } },
  { "type": "path", "d": "M12 2 L15 9 L22 9 L16 14 L18 21 L12 17 L6 21 L8 14 L2 9 L9 9 Z", "size": 24,
    "fill": "accent", "animate": { "keyframes": "travel", "clock": "progress" } },
  { "type": "image", "image": "images/vinyl.png", "height": 300, "fit": "fit",
    "animate": { "keyframes": "turn", "clock": "progress" } }
]
```

the cover kicks and blurs on every bass hit, a star slides across the screen as the song plays, and a record turns four times over the song (so seeking turns it too). music clocks go straight from 0 to 1 unless you give them an easing.

## Easings

| easing | feels like |
| --- | --- |
| `linear` | steady, a machine |
| `ease`, `easeIn`, `easeOut`, `easeInOut` | the css ones |
| `smooth` | android's own, quick out and gentle landing (the default) |
| `back` | goes a little past and settles back, bouncy and cute |
| `anticipate` | pulls back a little before it goes |
| `bounce` | a ball landing |
| `elastic` | a spring let go |
| `steps(4)` | jumps in 4 steps, like a clock hand or pixel art |
| `cubic-bezier(0.2, 0.8, 0.2, 1)` | your own curve, exactly like css |

## How things add up

a block can have its own `x`/`scale`/`rotate`, up to 4 loops, states and event animations all at once. they combine: moves and turns add up, sizes and see-through multiply. so a cover with `"scale": 0.9`, a bass kick to 1.18 and a paused state at 0.86 really is all three at once. nothing fights.

keyframes cost almost nothing: they're worked out while drawing the block's own layer, never by rebuilding the screen, and time loops rest while the song is paused (unless you ask for `"run": "always"`) and whenever the player is closed. blur is the only pricey one, so keep blurred moving things to a few.

---

<a id="modules-player-states"></a>

# States & events

animation switching: paused, liked, a new song, a beat

a real player doesn't just loop, it reacts. this page is about that: things that change **while something is true** (states) and things that happen **when something happens** (events). try it:

@playing
@paused
@liked
a new song

```
{ "type": "cover", "corner": 28,
  "states": {
    "@paused": { "scale": 0.86, "blur": 3, "opacity": 0.7 },
    "@liked":  { "scale": 1.08, "rotate": 8 }
  },
  "transition": { "duration": 450, "easing": "back" },
  "on": { "song": "pop" } }
```

## The built-in conditions

everywhere a condition goes (`when` and `states`) you can use your own [settings](#modules-settings), and these, which follow the player:

| condition | holds while… |
| --- | --- |
| `@playing`, `@paused` | the song plays, or doesn't |
| `@liked` | the song is liked |
| `@shuffle`, `@repeat`, `@repeatOne` | shuffle, repeat, or repeat-one is on |
| `@lyrics` | the song has synced lyrics |
| `@landscape` | the phone is sideways |
| `@singing` | a line is being sung right now, not a gap between lines |
| `@hasNext`, `@hasPrev` | there is a song coming up next, or one before this one in the queue (`@next` and `@prev` work too) |
| `@lossless` | the stream playing now is lossless |
| `@about` | the song has about text available so `{about}` isn't empty |

| you write | holds while… |
| --- | --- |
| `"rings"` or `"@liked"` | it's on (a setting: anything but empty, false or 0) |
| `"!rings"` or `"!@lyrics"` | it's off |
| `"layout=big"` | the setting is set to `big` |
| `"layout!=big"` | it's set to anything else |

## when: blocks that come and go

`when` shows a block only while its condition holds. a hidden block takes no room at all, so the rest of the layout closes up. a block that appears plays its `enter`, so switches can animate in:

```
{ "type": "cover", "size": 0.86, "when": "!@lyrics", "enter": "zoom" },
{ "type": "row", "when": "@lyrics", "gap": 14, "enter": "fade", "blocks": [
  { "type": "cover", "size": 0.2, "corner": 10 },
  { "type": "column", "blocks": [ { "type": "title", "align": "start" }, { "type": "artist", "align": "start" } ] }
] },
{ "type": "lyrics", "height": 320, "when": "@lyrics", "enter": { "type": "rise", "delay": 120 } },
{ "type": "text", "text": "sideways mode", "when": "@landscape" }
```

that's a whole layout switch: a big cover for songs without lyrics, a small one with the lyrics underneath for songs that have them.

## states: poses that blend in and out

a state doesn't add or remove the block, it moves it. each state is a condition and a pose (any [keyframe property](#modules-player-keyframes)). while the condition holds, the block blends into that pose; when it stops, it blends back. several states can hold at once and they add up.

```
"states": [
  { "when": "@paused", "scale": 0.9, "y": 20, "blur": 4 },
  { "when": "layout=small", "scale": 0.6, "y": -80 },
  { "when": "@landscape", "x": -160 }
],
"transition": "spring"
```

a list with `when` in each, or an object keyed by the condition, both work. up to 8 states per block.

| transition | moves between states… |
| --- | --- |
| `350` | over 350 ms, the default curve |
| `"spring"` | with a soft spring, a little overshoot |
| `{ "duration": 600, "easing": "back" }` | exactly how you say, any [easing](#modules-player-keyframes) |
| `0` | straight away, no animation |

left out, a block with states uses 350 ms. when the player opens, every block starts in the state it should be in, so nothing animates just because you opened it.

## on: events

`on` plays a keyframe animation once each time something happens. give a name from your keyframes, or the full thing:

```
"on": {
  "song":  "pop",
  "pause": { "keyframes": "sink", "duration": 500 },
  "play":  { "keyframes": "lift", "duration": 400, "easing": "back" },
  "like":  { "keyframes": "heartbeat", "duration": 700, "repeat": "pingpong" },
  "beat":  { "keyframes": "kick", "duration": 180 }
}
```

| event | happens when… |
| --- | --- |
| `song` | a new song starts |
| `play`, `pause` | someone presses play or pause |
| `like`, `unlike` | someone likes or unlikes the song (not when a liked song just comes up) |
| `open` | the player opens |
| `beat` | a kick in the bass, as it's heard. it waits for the bass to drop again before the next one counts |
| `line` | a new lyric line starts being sung |
| `queue` | the queue changes (a song is added, moved or skipped) |

an event animation should start and end at rest (leave the first and last frame's values out, or set them to rest), because it's added on top of everything else for its duration and then it's gone.

## Keyframe entrances

`enter` takes keyframes too: `{ "keyframes": "pop", "duration": 700, "delay": 100, "on": "song" }`. it plays when the player opens, and with `"on": "song"` for every new song.

## States, events or loops?

| you want… | use |
| --- | --- |
| something that keeps moving | `animate` |
| something that follows the music or the song's progress | `animate` with a `clock` |
| a different look while something is true | `states` |
| a different layout while something is true | `when` |
| a reaction when something happens | `on` |
| how it arrives | `enter` |

---

<a id="modules-player-styles"></a>

# Style sheets

like css, for your player

the player isn't a web page, so real css can't style it (a whole browser in the player would make it slow and let any module run web code). instead, `styles` gives you the useful part of css: rules you write once and use on many blocks.

```
"player": {
  "styles": {
    "title":  { "size": 30, "weight": "black", "enter": { "keyframes": "pop", "on": "song" } },
    "artist": { "color": "inkSoft", "enter": { "type": "rise", "delay": 80 } },
    ".glow":  { "color": "$glow|#FFE7B0", "animate": "pulse" },
    ".sink":  { "states": { "@paused": { "y": 16, "opacity": 0.6 } }, "transition": "spring" },
    ".tilt":  { "rotate": -4, "x": 6 }
  },
  "blocks": [
    { "type": "title", "class": "glow sink" },
    { "type": "artist", "class": "sink" },
    { "type": "text", "text": "now spinning", "class": "glow tilt", "upper": true }
  ]
}
```

| rule name | applies to |
| --- | --- |
| `"title"`, `"cover"`, any block type | every block of that type, like a css element selector |
| `".glow"`, starting with a dot | blocks that say `"class": "glow"`. a block can name several, split by spaces |

## Which one wins

the type's rule

*→*

each class, in order

*→*

the block's own fields

later ones win, just like css: a class beats the type's rule, and anything written on the block itself beats both. a rule can set any field a block takes (sizes, colours, `animate`, `enter`, `states`, `on`, `when`, `blur`, `x`…) except its `type`. up to 40 rules.

---

<a id="modules-player-custom"></a>

# Customise, buttons & menu

let people make your player theirs

your player can react to your module's settings. people change them on the module's page, or right over the player in your customise sheet, and the player updates straight away (with your [transitions](#modules-player-states), if you wrote any).

## The customise sheet

list the settings it should offer. the sheet opens from a **customise** item at the top of the chevron menu, a "customise …" row in the ••• other menu, or a button with `"action": "customise"`.

```
"settings": [
  { "key": "layout", "label": "Layout", "options": [
    { "value": "big", "label": "Big cover" }, { "value": "small", "label": "Small cover, lyrics" } ] },
  { "key": "rings", "label": "Visualizer ring", "type": "toggle", "default": "true" },
  { "key": "glow", "label": "Glow colour", "type": "text", "hint": "#FFE7B0" }
],
"player": {
  "customise": { "title": "Vinyl Night", "settings": ["layout", "rings", "glow"] },
  "blocks": [ ... ]
}
```

`customise` can also be just the list: `"customise": ["layout", "rings"]`. up to 12 settings, shown in your order.

## Buttons

a `button` is one control in a circle. give it an `action`:

| action | does |
| --- | --- |
| `playPause`, `previous`, `next` | what they say |
| `like` | likes the song, filled while liked |
| `shuffle`, `repeat` | toggle them, brighter while on |
| `lyrics` | opens the full lyrics |
| `queue` | opens the full queue |
| `forward`, `rewind` | jumps forward or back 10 seconds (`forward10` and `back10` work too) |
| `otherMenu` | opens mochy's full ••• song menu (`more` works too) |
| `artist`, `album` | opens the playing song's artist or album page |
| `menu` | opens the chevron menu |
| `customise` | opens your customise sheet |
| `close` | folds the player down to the mini player |
| `editor` | opens your player's [editor page](#modules-player-editor), or your customise sheet without one |

or give any button, box, menu item or page button [any caller](#modules-callers): 55+ built-in `action`s (download, pin, radio, share, volume, equalizer, floating lyrics…), 23 native `sheet`s (sleep timer, output, speed, details, stream info, add to playlist, lyrics offset/translation/editor, devices…), `openSheet` to pop open your own player-block sheet, `sheetPage` to open one of your pages inside a native bottom sheet, safe `route`s, `toggle`/`set` for your module's fields, `toggleSetting`/`setSetting` for safe mochy settings, plus `link`, `page` and `search`! see [every caller](#modules-callers) for the complete list.

```
{ "type": "row", "gap": 18, "blocks": [
  { "type": "space", "grow": true },
  { "type": "button", "action": "shuffle", "image": "icons/dice.png", "imageOn": "icons/dice-lit.png" },
  { "type": "button", "action": "like", "fill": "#00000000", "color": "accent",
    "on": { "like": { "keyframes": "heartbeat", "duration": 600 } } },
  { "type": "button", "sheet": "sleepTimer" },
  { "type": "button", "openSheet": "sound", "image": "icons/tune.png" },
  { "type": "button", "route": "equalizer" },
  { "type": "space", "grow": true }
]}
```

without an `image`, mochy picks a matching built-in icon automatically. `imageOn` swaps in while it's on: playing, liked, shuffling, repeating, downloaded, pinned, in library or floating lyrics active.

## The chevron / bubble menu

the chevron at the top right opens the bubble popup menu. `menu` adds up to **10 items** of your own, each with any [caller](#modules-callers) (including `openSheet` and `sheetPage`), optional `when` visibility condition (`@playing`, `@liked`, or your own setting) and optional `accent` colour. style the entire popup (`stack`, `pill`, `card` or `grid`, backdrop blur, glass items, bottom placement) with `menuStyle` - see [bubble menu & native sheets](#modules-bubble-and-sheets):

```
"menuStyle": { "layout": "pill", "backdropBlur": 18, "glass": 20, "atBottom": false },
"menu": [
  { "title": "Sleep timer", "sheet": "sleepTimer" },
  { "title": "Audio output", "sheet": "output" },
  { "title": "Quick controls", "sheetPage": "quick", "accent": "accent" },
  { "title": "Equalizer", "route": "equalizer", "when": "@playing" },
  { "title": "Floating lyrics", "toggleSetting": "floatingLyrics" }
]
```

titles are up to 30 characters. toggles (like, shuffle, repeat, play) keep the menu open so you see the change, everything else closes it.

## Moving the chevron

`menuButton` puts it on the other side, recolours it, or hides it:

```
"menuButton": { "side": "start", "color": "accent", "fill": "#00000000" }
"menuButton": "start"
"menuButton": "hidden"
```

`side` is `start` or `end` (the menu opens on the same side), `color` is the chevron's, `fill` its circle's (`#00000000` leaves just the chevron). hidden, put a [button](#modules-player-custom) with `"action": "menu"` wherever you like so people can still reach lyrics and the other menu.

## Your own chevron

swap mochy's arrow for art from your zip, and size and shape the button round it:

```
"menuButton": {
  "image": "images/chevron.png",
  "imageOpen": "images/chevron_open.png",
  "color": "$accent|#FFFFFF",
  "fill": "#1FFFFFFF",
  "size": 32,
  "corner": 10,
  "imageScale": 0.44,
  "stroke": 1,
  "strokeColor": "#33FFFFFF"
}
```

| field | what it's for | default |
| --- | --- | --- |
| `image` | your chevron, drawn the way it points at rest | mochy's arrow |
| `imageOpen` | shown instead while the menu is open | `image` |
| `color` | with an `image`, recolours it (draw it in white); leave out to keep its own colours | its own colours |
| `size` | the button in dp, 24–56; the menu and the `header` make room for it | 36 |
| `corner` | corner rounding in dp, 0–28, instead of a circle | round |
| `imageScale` | how much of the button the art fills, 0.2–1 | 0.5 |
| `turn` | whether the art flips round as the menu opens | `true` for mochy's arrow, `false` for an `image` |
| `stroke`, `strokeColor` | a ring round the button, 0–4 dp | none |

a [menu style](#modules-player-custom)'s `triggerIcon` still works; an `image` here wins over it.

words you want on the same line as the chevron go in `header`, a row that keeps clear of it:

```
"header": [
  { "type": "stack", "align": "end", "blocks": [
    { "type": "text", "text": "[LIKED]", "when": "@liked", "align": "end" },
    { "type": "text", "text": "[LIKE]", "when": "!@liked", "align": "end", "opacity": 0.5 },
    { "type": "button", "action": "like", "fill": "#00000000", "image": "images/blank.png", "size": 36 }
  ]}
]
```

---

<a id="modules-player-shaders"></a>

# Shader code

your own gpu code, safely

for anything the blocks can't draw, bring your own **agsl shader**: a tiny program the gpu runs for every pixel. use it as a background, or as a `shader` block in a box. it's the "custom code" of a player: it can paint anything, and nothing else, so it can't touch the app, your files or the network. agsl is android's version of glsl, if you've written a shadertoy you'll feel at home.

```
"background": {
  "type": "shader", "shader": "shaders/aurora.agsl",
  "uniforms": { "softness": 0.6 },
  "fallback": { "type": "blurredCover" }
}

{ "type": "shader", "shader": "shaders/meter.agsl", "height": 80, "corner": 20, "fallback": "chip" }
```

| field | what it's for |
| --- | --- |
| `shader` | the `.agsl` (or `.sksl`) file in your zip, up to 64 KB |
| `uniforms` | your own float uniforms by name, up to 24 |
| `fallback` | a background: another background object. a block: a colour. used if the phone's gpu can't run the shader or if it doesn't compile |
| `width`, `height`, `corner` | a block's box: `width` (full), `height` 8–800 (120), `corner` 0–300 (0) |

## What mochy gives your shader

declare the ones you use and mochy fills them in every frame. ones you don't declare are simply skipped.

| uniform | what it is |
| --- | --- |
| `uniform float2 size;` | the box in pixels |
| `uniform float time;` | seconds, only moving while the song plays and the player is open |
| `uniform float progress;` | how far into the song, 0 to 1 |
| `uniform float level;` | how loud it is right now, 0 to 1 |
| `uniform float bass;`, `mid;`, `treble;` | the low end, the middle and the top, 0 to 1, as heard |
| `uniform float playing;` | 1 while playing, 0 while paused |
| `uniform float density;` | pixels per dp |
| `layout(color) uniform half4 played;` | the song's played tone (also `remaining`) |
| `layout(color) uniform half4 cover;` | the cover's main colour (also `accent`) |

the lyrics and the position have uniforms too (`line`, `lineProgress`, `wordProgress`, `singing`, `position`…), on [player info](#modules-player-info).

a soft aurora that breathes with the bass, to start from:

```
// shaders/aurora.agsl
uniform float2 size;
uniform float time;
uniform float bass;
uniform float softness;
layout(color) uniform half4 played;
layout(color) uniform half4 cover;

half4 main(float2 p) {
    float2 uv = p / size;
    // two slow waves crossing, pushed a little by the bass
    float wave = sin(uv.x * 6.0 + time * 0.6) * 0.5 + sin(uv.y * 4.0 - time * 0.4) * 0.5;
    float glow = smoothstep(0.0, 1.0 - softness * 0.5, uv.y + wave * 0.15 + bass * 0.2);
    half4 a = half4(played);
    half4 b = half4(cover);
    return mix(a, b, glow) * (0.75 + 0.25 * bass);
}
```

keep it light. a background shader runs for every pixel of the screen, every frame the song plays, on slow phones too: no big loops, a handful of maths per pixel. it needs a zip: android 13+ runs native agsl, and android 7–12 automatically converts and runs standalone agsl shaders on opengl es 3.0 - see [android versions & gpu fallback](#modules-compat) for the portable agsl checklist. if it doesn't compile, the fallback shows and your module's page says why under module info.

---

<a id="modules-player-surface"></a>

# Live surfaces

a live interactive canvas inside your player

when a shader isn't enough and a signed [code module](#modules-zip) wants to draw its own pixels every frame, drop a `surface` block into its player. mochy hands it touch input, draws each frame straight into the box, and pauses it the moment the player closes, is covered by lyrics or goes to the background.

```
{
  "type": "surface",
  "asset": "data.bin",
  "title": "LIVE",
  "aspect": "4:3",
  "corner": 12,
  "controls": "below",
  "crisp": true,
  "accent": "$accent|#D92B2B"
}
```

| field | what it's for | default |
| --- | --- | --- |
| `asset` | an optional data file unpacked from your zip (up to 24 MB; allowed extensions: `.wad .pk3 .wl6 .wl1 .pak .rom .gb .gbc .gba .nes .sfc .smc .ch8 .dat .bin`) | none |
| `extras` (or `files`) | up to 4 more data files from your zip, handed over beside `asset` | none |
| `title` | short label shown on the static preview card in the style picker (up to 24 characters) | PLAY |
| `width`, `height` | fixed size in dp (120–800 and 80–800); leave out to fill the width at `aspect` | full width |
| `aspect` | the screen's shape: width over height like `"4:3"`, `"16x10"` or a number; `"frame"` for your frame's own shape (its width over height); `"fill"` for all the room left | 4:3 |
| `fit` | how your frame fills that screen: `stretch` to its shape, `contain` whole with black bars, `cover` filling it and cropping the edges, or `pixel` at the biggest whole-number scale so every pixel is the same size | `contain` with `"fill"`, `stretch` otherwise |
| `corner` | corner rounding in dp, 0–48 | 12 |
| `controls` | where the built-in multi-touch pad sits: `below`, `overlay` or `none` | below |
| `fullscreen` | `button` adds a fullscreen key to the pad and an item to the chevron menu, `start` also opens it fullscreen the first time the player shows it, `off` keeps it in your layout | button |
| `crisp` | keep sharp nearest-neighbour pixels instead of smoothing them | true |
| `accent` | colour for the main action button and active highlights | red |

## Letting people pick

`controls`, `aspect`, `fit` and `fullscreen` can each come from one of your [settings](#modules-settings) as `"$key|fallback"`, read again the moment the setting changes. a value the field doesn't know keeps the fallback, so a setting option like `auto` leaves mochy to choose.

```
"settings": [
  { "key": "screen", "type": "select", "default": "4:3", "options": [
    { "value": "4:3", "label": "Classic" }, { "value": "frame", "label": "Square pixels" }, { "value": "fill", "label": "Fill the space" } ] },
  { "key": "scale", "type": "select", "default": "auto", "options": [
    { "value": "auto", "label": "Automatic" }, { "value": "pixel", "label": "Pixel perfect" }, { "value": "cover", "label": "Zoom to fill" } ] }
],
…
{ "type": "surface", "aspect": "$screen|4:3", "fit": "$scale", "controls": "$pad|below", "fullscreen": "$full|button" }
```

mochy only changes how your frames are shown; the size you render at is still whatever your `surfaceSize()` reports. a screen set to `"fill"` is its column's one grower: it takes the room the blocks under it leave, and the column's `grow` spaces close up.

## Fullscreen

fullscreen covers the whole player: your background, header and other blocks go, the system bars hide, and the screen and pad sit on black edge to edge, with your chevron still over them. upright the screen sits over the pad; sideways the pad splits either side of it. the fullscreen key, the chevron menu's item or back brings your layout back, and the pad's latched keys stay as they were.

## How touch and pausing work

- swiping sideways on the canvas sends smooth horizontal deltas to your module, and a quick tap sends confirm. touches inside the canvas and controls stay there, so they won't accidentally skip songs or pull the player down.
- in the style picker and editor previews, mochy shows a light static card instead of starting your module, so browsing styles stays instant.
- when the player closes, gets covered, or the app backgrounds, mochy pauses the clock and releases any held buttons, then picks right back up when you return.

## Turned sideways

module players can be turned from the chevron menu. sideways, a `surface` grows to fill the height that's left under your header, keeping its `aspect`, and a `below` pad splits to either side of it: the stick on the left, the buttons on the right. an `overlay` pad stays over the screen. hide what you don't want taking height while turned with `"when": "!@landscape"`, and put anything that should still show above the surface rather than under it, since the surface takes the room that's left.

```
{ "type": "column", "when": "!@landscape", "blocks": [ { "type": "box", "part": "music", "blocks": [ … ] } ] }
```

a `designWidth` is fitted to the phone's short side, so turning the phone keeps your blocks their size.

## How it's kept contained

a `surface` block only works from a zip whose code is signed with mochy's own key and implements `SurfaceModule`. frame sizes are capped (64×64 to 640×480), data files can only come from that module's own unpacked folder, anything it saves stays inside its private folder, error text is scrubbed before it reaches the screen, and removing or updating the module shuts the surface down cleanly.

---

<a id="modules-players-many"></a>

# Several players & sub-styles

more than one player, and variants of each

a look isn't stuck with one player. `players` is a list of them, each its own card in the style picker (hold the player, or edit player). every look that's on brings all of its players, so two look modules can sit side by side and people pick between them. `player` still works: it's simply the first one.

each player can also have **sub-styles**: the same player with a few things changed, a different background, a few blocks swapped, or some of your settings held at other values. in the picker they stack under their player, a swipe down away, the way classic sits under the flagship.

```
"player": {
  "id": "neon", "name": "Neon Night",
  "background": { "type": "shader", "shader": "shaders/aurora.agsl" },
  "blocks": [ ... ],
  "variants": [
    { "id": "pink", "name": "Pink", "values": { "glow": "#FF5CA8" } },
    { "id": "still", "name": "Still", "background": { "type": "blurredCover" },
      "styles": { ".glow": { "animate": [] } } }
  ]
},
"players": [
  { "id": "tape", "name": "Cassette", "blocks": [ ... ] }
]
```

| field | what it's for |
| --- | --- |
| `id` | a–z, 0–9, `-` and `_`, up to 40. the pick is kept by it, so **keep it the same** across updates. without one the first player is `main` |
| `variants` | up to 8 sub-styles, also written `substyles` |
| a variant's `id`, `name` | its id (needed) and its name, shown as "Neon Night · Pink" |
| a variant's `values` | settings held at these values while it's picked: every `when`, state, `$colour` and `{$key}` reads them |
| anything else in a variant | laid over the player: `background`, `blocks`, `header`, `padding`, `menuButton`… whole. `styles` and `keyframes` are merged by name, so you only bring the rules you change |

up to 6 players per look. when someone turns your look on, its first player is picked; after that mochy keeps whatever they picked, even across restarts and updates.

a sub-style is a whole player, parsed once when the module loads, so switching between them is instant. the shaders of every player and sub-style compile together, off the main thread.

---

<a id="modules-player-editor"></a>

# Your own editor

the flagship's editor, on your player

hold the player, pick your card and press **edit**: your player gets the same editor the flagship has. mochy's top bar comes down, every part you marked gets a tile round it, and a tap opens that part: the rest of the player steps back, and a panel slides up with the part's choices side by side and its other settings. everything you change shows on the player behind it straight away. hold a part instead and drag up or down to resize it, with a tick at each end.

```
"player": {
  "edit": [
    { "part": "cover", "title": "Cover", "choose": "coverShape", "hold": "size" },
    { "part": "lyrics", "title": "Lyrics", "settings": ["wave", "lyricSize"], "hold": "lyricSize" },
    { "part": "bar", "title": "Bottom bar", "choose": "barLook" },
    { "part": "colours", "title": "Colours", "choose": "glow" }
  ],
  "blocks": [
    { "type": "cover", "shape": "rounded", "part": "cover", "when": "coverShape=rounded" },
    { "type": "cover", "shape": "circle", "spin": true, "part": "cover", "when": "coverShape=round" },
    { "type": "lyrics", "style": "custom", "part": "lyrics" },
    { "type": "bottomBar", "style": "cards", "part": "bar", "when": "barLook=cards" },
    { "type": "bottomBar", "style": "pills", "part": "bar", "when": "barLook=pills" }
  ]
}
```

## Parts

| field | what it's for |
| --- | --- |
| `part` | its id, a–z, 0–9, `-` and `_`. blocks with `"part": "cover"` (any block, any depth) are where its tile goes; several blocks share one tile round them all |
| `title` | its name in the top bar while it's open |
| `choose` | one of your `select` [settings](#modules-settings), its options shown side by side. the trick is to switch blocks with `when` on it, so each option is a different look |
| `settings` | more settings under the choices: toggles, sliders, colours, lists. up to 12 |
| `hold` | a [slider](#modules-scaling) setting that holding the part and dragging changes: up is more, down is less |

up to 8 parts. a part with no block on the player (a background, a colour scheme) shows as a round button along the bottom of the editor instead of a tile. a sub-style can pin a setting with its `values`; a part that changes a pinned setting won't show a difference while that sub-style is picked.

## An editor page instead

you can also make your editor a [page](#modules-pages) of your own: name it as the player's `editor`. edit opens it when the player has no `edit` parts. put a live preview of your player at the top, your settings under it:

```
"player": { "id": "tape", "name": "Tape", "editor": "tape-editor", "blocks": [ ... ] },
"pages": [
  { "id": "tape-editor", "title": "Edit Tape", "blocks": [
    { "type": "player", "height": 420 },
    { "type": "styles" },
    { "type": "card", "glass": true, "blocks": [ { "type": "setting", "key": "glow" } ] },
    { "type": "use" }
  ] }
]
```

| block | what it shows | fields |
| --- | --- | --- |
| `player` | your player as it looks right now, the real layout shrunk into a card. it follows your settings as people change them | `height` 160–720 (420) · `corner` 0–60 (28) |
| `styles` | your players and their sub-styles as chips, the one in use lit. tapping one makes it the player |  |
| `use` | a button that makes your player the one mochy uses | `text` (Use this player) · `filled` |

with neither, edit opens your [customise sheet](#modules-player-custom) over the player. a button with `"action": "editor"` opens whichever your player has, from inside it.

---

<a id="modules-player-info"></a>

# Player info

everything the player knows, for your words, shaders and animations

your player isn't limited to the song's name. it can read the sung line and word, how far through them the singer is, the time, and what's coming next in the queue. each thing is only followed when you use it, so a player that never names the lyrics never loads any.

## In your words

```
{ "type": "text", "text": "{line}", "size": 22, "lines": 2 }
{ "type": "text", "text": "next · {nextLine}", "opacity": 0.6 }
{ "type": "text", "text": "{elapsed} / {length}" }
{ "type": "text", "text": "up next: {next} by {nextArtist}" }
```

| you write | it becomes |
| --- | --- |
| `{line}` | the line being sung |
| `{prevLine}`, `{nextLine}` | the one before it and the one after |
| `{word}` | the word being sung, on lyrics with word timing |
| `{translation}` | the sung line's translation, when the song has one |
| `{elapsed}`, `{remaining}`, `{length}` | how far in, how long left (with a minus), how long it is: 1:23 |
| `{percent}` | how far in, 0–100 |
| `{next}`, `{nextArtist}`, `{nextLength}` | the next song in the queue: its title, artist and length. add a number up to 10 (`{next2}`, `{next2Artist}`, `{next3Length}`…) to look further ahead |
| `{prev}`, `{prevArtist}`, `{prevLength}` | the song before this one in the queue |
| `{queue}`, `{queuePosition}`, `{queueSize}` | "3 / 12", or the two numbers on their own |
| `{queueLeft}`, `{queueTitle}` | how many songs are left after this one, and the queue's name (the playlist or album it came from) |
| `{about}` | a few words about the song, from the same sources as mochy's about sheet (a module that's on, genius, wikipedia, musixmatch, then youtube) |
| `{genres}`, `{released}`, `{year}` | its genres, when it came out, and just the year |
| `{writers}`, `{producers}`, `{label}` | who wrote it, who produced it, and its label |

a text block only redraws when what it shows changes: a new line, a new second, a new song next. an `image` block can read covers the same way with `"{cover}"`, `"{prevCover}"` and `"{nextCover}"` through `"{next10Cover}"`, so you can build your own up-next card on a tappable `box`:

```
{ "type": "box", "glass": 24, "direction": "row", "action": "queue", "when": "@hasNext",
  "blocks": [
    { "type": "image", "image": "{nextCover}", "width": 44, "height": 44, "corner": 10 },
    { "type": "column", "gap": 2, "blocks": [
      { "type": "text", "text": "up next · {queue}", "size": 11, "upper": true, "align": "start" },
      { "type": "text", "text": "{next}", "size": 14, "weight": "semibold", "color": "ink", "align": "start" },
      { "type": "text", "text": "{nextArtist} · {nextLength}", "size": 12, "align": "start" }
    ]}
  ] }
```

## In your shaders

every player shader (backgrounds, shader blocks, lyrics shaders) can declare these on top of the [usual ones](#modules-player-shaders):

| uniform | what it is |
| --- | --- |
| `uniform float line;` | the sung line's number, from 0. -1 before the first |
| `uniform float lineCount;` | how many lines the song has |
| `uniform float lineProgress;` | 0 when the line starts, 1 when it ends |
| `uniform float wordProgress;` | the same for the sung word. lyrics without word timing give the line's |
| `uniform float singing;` | 1 while a line is sung, 0 in the gaps |
| `uniform float position;`, `duration;` | seconds into the song, and its length |

a shader that declares any of the lyric ones gets the lyrics loaded, even with no lyrics block on screen.

## In your animations

two more [clocks](#modules-player-keyframes), an event and a condition:

| what | name | it means |
| --- | --- | --- |
| clock | `"clock": "line"` | 0 to 1 across the sung line: a bar that fills as it's sung, a cover that leans over the line |
| clock | `"clock": "word"` | 0 to 1 across the sung word |
| event | `"on": { "line": ... }` | a new line starts being sung |
| condition | `"when": "@singing"` | a line is being sung, not a gap or an instrumental bit |
| condition | `"when": "@about"` | the song has a few words about it, so `{about}` won't be empty. the song's facts are only looked up for a player whose words or conditions name them |

```
{ "type": "cover", "on": { "line": { "keyframes": "nod", "duration": 260 } },
  "states": { "!@singing": { "scale": 0.94, "opacity": 0.8 } } }

{ "type": "box", "glass": 20, "when": "@about", "blocks": [
  { "type": "text", "text": "about · {genres} · {year}", "size": 11, "upper": true, "align": "start" },
  { "type": "text", "text": "{about}", "size": 13, "lines": 4, "align": "start" }
] }
```

---

<a id="modules-player-lyrics"></a>

# Lyrics your way

four ways to show lyrics in your player: expressive, flowing, custom keyframes & shaders, or mochy's own page

the `lyrics` block isn't one fixed widget anymore - pick whichever style fits your player:

"style": "flow"**Flowing lyrics**

apple-music-style rolling lines with inactive blur, edge fade, karaoke sweep, translations and tap-to-seek - zero keyframes needed. works on pages too.

"style": "custom"**Custom poses & shaders**

full control over `current`/`past`/`next` poses, `lineEnter`, per-word `wordEnter` pop animations, and agsl `fill` / `effect` shaders.

"style": "mochy"**Mochy's own lyrics**

drops mochy's full native lyrics screen right into your player or `lyricsPage` with its own animations and scroll.

leaving `style` out gives the classic big expressive sung-through block (`height` 60–800, `size` 14–60, `color`).

## Flowing lyrics (`"style": "flow"`)

flowing lyrics roll smoothly line by line with optional inactive-line blur, soft top/bottom edge fade, word-by-word karaoke sweep, translations and tap-to-seek - without writing keyframes or shaders. they also work inside [custom pages](#modules-page-blocks)!

```
{ "type": "lyrics", "style": "flow", "height": 260,
  "size": 19, "weight": "semibold", "color": "inkSoft", "active": "ink",
  "blur": 3, "pastBlur": 4.5, "nextBlur": 2,
  "edgeFade": true, "gap": 10, "activeScale": 1.08,
  "pastOpacity": 0.35, "nextOpacity": 0.65, "linesAbove": 1,
  "sweep": true, "translation": true, "seek": true }
```

| field | what it's for | default |
| --- | --- | --- |
| `height`, `size` | box height 16–800 dp, font size 8–60 sp | 72, 14 |
| `color`, `active` | unsung colour and lit active-line colour | ink, ink |
| `prefix`, `align` | up to 8 characters before the sung line (like `"> "`); start, center or end | none, player's |
| `blur` (or `lineBlur`) | inactive line blur in dp, 0–20 (android 12+, respects mochy's blur setting) | 0 |
| `pastBlur`, `nextBlur` | override blur separately for lines already sung vs upcoming, 0–20 | `blur` |
| `edgeFade` | soft alpha mask fading the top and bottom edges | true |
| `gap` | vertical space between lines, 0–32 dp | 6 |
| `weight` | thin, light, normal, medium, semibold, bold, black | player default |
| `activeScale` | scale boost for the currently sung line, 0.85–1.35 | 1.06 |
| `pastOpacity`, `nextOpacity` | opacity of past and upcoming lines, 0.05–1 | 0.35, 0.6 |
| `linesAbove` | how many past lines stay visible above the sung line, 0–4 | 1 |
| `sweep` | word-by-word karaoke highlight sweep when word timings exist | false |
| `translation` (or `readings`) | show translated or romanised reading under the sung line | false |
| `seek` | tap any line to seek playback straight to it | false |

## Custom pose & shader lyrics (`"style": "custom"`)

go even further with `"style": "custom"`: you say how the sung line, the lines before it and the lines after it look, how they move over to the next one, how a new line or each individual word pops in, and whether the sung colour sweeps across the words. then, if you like, paint the words or bend the whole block with your own shader.

```
"keyframes": {
  "rise": { "from": { "y": 18, "opacity": 0, "blur": 6 }, "to": {} },
  "wordPop": { "0%": { "scale": 1.24, "y": -4 }, "100%": { "scale": 1, "y": 0 } }
},
"blocks": [
  { "type": "lyrics", "style": "custom", "height": 320,
    "size": 28, "weight": "bold", "color": "inkSoft", "sung": "ink", "align": "start",
    "anchor": 0.3, "gap": 16, "lines": 3,
    "current": { "scale": 1 },
    "past": { "opacity": 0.25, "scale": 0.92, "blur": 3 },
    "next": { "opacity": 0.5, "scale": 0.94, "blur": 1 },
    "transition": "spring",
    "lineEnter": { "keyframes": "rise", "duration": 450 },
    "wordEnter": { "keyframes": "wordPop", "duration": 300 },
    "sweep": true,
    "textScale": "$lyricSize",
    "translation": true }
]
```

| field | what it's for | default |
| --- | --- | --- |
| `height` | the block's height, 60–800 | 260 |
| `size`, `weight` | the words: 10–72, thin to black | 26, bold |
| `color`, `sung` (or `active`) | the words not sung yet, and the ones sung. a [colour](#modules-player-blocks) each | inkSoft, ink |
| `align` | start, center or end. lines grow and shrink from that side too | the player's |
| `anchor` | where the sung line rests, 0 the top of the block to 1 the bottom | 0.3 |
| `gap`, `lines` | room between lines (0–80), and how many lines one lyric may wrap to (1–4) | 14, 3 |
| `current`, `past`, `next` | a pose each: `x`, `y`, `scale`, `scaleX`, `scaleY`, `rotate`, `rotateX`, `rotateY`, `opacity`, `blur`. a line between two places blends them, so they glide | past and next dimmed and a bit smaller |
| `transition` | how the lines move over: `"spring"`, a time in ms, or `{ "duration", "easing" }` | spring |
| `lineEnter` | keyframes the sung line plays as it starts, added on top of its pose | none |
| `wordEnter` | keyframes **each word** plays the moment it starts being sung, lit in the `sung` colour while it plays (default 320 ms). moves with `x`, `y`, `scale`, `scaleX`, `scaleY`, `rotate` and `opacity`. needs word-timed lyrics, and is skipped when a `fill` shader is used | none |
| `sweep` | the sung colour runs across the words in time (word by word when the lyrics have word timing). false lights the whole line at once | true |
| `textScale` | the words' size on top of the player's, 0.5–2, or `"$key"` for a [slider](#modules-settings) | 1 |
| `translation` | the line's translation under it, when there is one | false |
| `fill` | your shader painting the words (zip only, android 13+) | none |
| `effect` | your shader over the whole block (zip only, android 13+) | none |

the block's own `enter`, `animate`, `states` and `scale` still work on the block as a whole, like any other block. that's why a line's entrance is `lineEnter`, a word's is `wordEnter`, and the words' size is `textScale`.

## Mochy's own lyrics (`"style": "mochy"`)

want mochy's exact native lyrics view inside your own player or custom [`lyricsPage`](#modules-player-sheets)? drop it in with one line:

```
{ "type": "lyrics", "style": "mochy", "header": false }
```

leave `height` out to fill whatever vertical room is left in your column (or fix it between 40–1200 dp). set `"header": true` if you also want mochy's own cover & title bar above it. `"style": "page"` and `"style": "full"` work as aliases too.

## Painting the words (`fill`)

`fill` is an agsl shader used as the words' paint, run for every line. on top of the [player's uniforms](#modules-player-info) it gets the line's own place:

| uniform | what it is |
| --- | --- |
| `uniform float2 size;` | this line's box in pixels |
| `uniform float lineOffset;` | how far the line is from the sung one, smooth as they move: 0 sung, -1 just sung, 1 next. (not `distance`: that's agsl's own function) |
| `uniform float lineProgress;` | this line's progress: 1 for lines already sung, 0 for ones coming |

```
// shaders/lyrics.agsl: a warm sweep across the sung line, cool for the rest
uniform float2 size;
uniform float lineOffset;
uniform float lineProgress;
uniform float bass;
layout(color) uniform half4 accent;

half4 main(float2 p) {
    float sung = step(p.x / size.x, lineProgress);
    float near = 1.0 - clamp(abs(lineOffset), 0.0, 1.0);
    half3 cool = half3(0.55, 0.6, 0.75);
    half3 warm = mix(half3(1.0), half3(accent.rgb), 0.35 + 0.3 * bass);
    return half4(mix(cool, warm, sung * near), 1.0);
}
```

## Bending the whole block

`effect` runs your shader over the finished lyrics: `uniform shader content;` is what mochy drew, `content.eval(p)` reads it. a wave, a glow, a chromatic split, anything that works on a picture.

```
"effect": { "shader": "shaders/wave.agsl", "uniforms": { "amount": 6 } }
```

```
// shaders/wave.agsl: the words ripple with the bass
uniform shader content;
uniform float2 size;
uniform float time;
uniform float bass;
uniform float amount;

half4 main(float2 p) {
    float wave = sin(p.y * 0.04 + time * 3.0) * amount * (0.3 + bass);
    return content.eval(float2(p.x + wave, p.y));
}
```

both shaders need android 13 and a zip; older phones show the plain custom lyrics. an `effect` is rebuilt every frame the music moves, so keep it to a few reads of `content` per pixel. a block with a shader starts the player's clock, like a shader block does.

---

<a id="modules-scaling"></a>

# Fitting every screen

design once, look the same on every phone, and let people resize it

phones are different widths. a player laid out on a 390 dp wide phone looks cramped on a small one and lost on a tablet. tell mochy the width you made it on and it scales everything inside to fit: every size, gap, corner and word.

```
"player": { "designWidth": 390, "scale": "$size", "blocks": [ ... ] },
"bar": { "designWidth": 390, "scale": 1.1, ... },
"pages": [ { "id": "about", "designWidth": 390, "blocks": [ ... ] } ],
"settings": [
  { "key": "size", "label": "Player size", "type": "slider", "min": 0.8, "max": 1.3, "step": 0.05, "default": 1 }
]
```

| field | what it's for |
| --- | --- |
| `designWidth` | the screen width in dp you laid it out on, 200–1600. the part grows or shrinks by screen ÷ this, kept between 0.6 and 1.8 |
| `scale` | its own size on top, 0.5–2 (1). `"$key"` (or `{ "value": 1, "setting": "key" }`) follows one of your settings, so people can resize it |

it works on a **player** (and each sub-style), the **nav bar** and **pages**. on a player, `designWidth` fits to the phone's **short side** so turning the phone sideways doesn't blow your blocks up. the lyrics block has its own `textScale` for the words. what has to line up with mochy - the screen's edges, the room for the chevron and the status bar - stays where it is; only your blocks scale.

## Sliders

a setting with `"type": "slider"` is drawn as a slider on your module's page, in your customise sheet and on your pages. its value is a number, kept as text like any other setting, so `when`, `{$key}` and servers see it too.

| field | what it's for | default |
| --- | --- | --- |
| `min`, `max` | its ends | 0, 1 |
| `step` | one notch, left out for a smooth slider |  |
| `default` | where it starts | `min` |

---

<a id="modules-player-sheets"></a>

# Sheets & pages

your own sheets over the player, your own lyrics & queue pages, and scroll boxes

everything here is built from the exact same blocks as your player: covers, words, buttons, frosted boxes, visualizers, shaders, scroll boxes, and mochy's own lyrics and queue. each one takes `background`, `dim`, `padding`, `align`, `scroll`, `layers` and `blocks` just like a player does.

"sheets" + "openSheet"**Your own player sheets**

this page! built from **player blocks** (covers, volume, visualizers, shaders) and popped over any player.

"pages" + "sheetPage"**A module page in a sheet**

opens one of your [custom pages](#modules-pages) (settings, song lists, cards) inside mochy's modal sheet from anywhere.

"sheet" (singular)**Restyle native sheets**

changes the surface colour, corners & dim of mochy's built-in sheets ([bubble menu & native sheets](#modules-bubble-and-sheets)).

## Your own sheets (`sheets`)

put up to 12 sheets at the top level of your manifest under `sheets`, keyed by an id (`a–z`, `0–9`, `-` and `_`, up to 40 chars). open one with `"openSheet": "<id>"` from [any player caller](#modules-callers): a button, a tappable box, a header block, a chevron menu item, or a row in your top-level `actions`. any active module can bring sheets - it doesn't even need a player of its own - and they open over every player style.

```
"sheets": {
  "sound": {
    "look": "own",
    "height": 0.55,
    "corner": 32,
    "veil": 0.5,
    "background": { "type": "blurredCover", "blur": 60 },
    "blocks": [
      { "type": "title", "size": 20 },
      { "type": "volume", "style": "pill" },
      { "type": "row", "blocks": [
        { "type": "button", "action": "equalizer" },
        { "type": "button", "sheet": "output" },
        { "type": "button", "action": "close" }
      ]}
    ]
  },
  "about": {
    "blocks": [
      { "type": "text", "text": "{genres} · {year}", "upper": true },
      { "type": "text", "text": "{about}", "lines": 4, "when": "@about" }
    ]
  }
},
"actions": [ { "title": "Sound", "openSheet": "sound" } ]
```

| field | what it does | default |
| --- | --- | --- |
| `look` (or `style`) | `mochy` puts your blocks in mochy's own sheet, with its handle, its drag to close and your look's `sheet` colours. `own` is entirely yours: your background, corners, handle and veil, rising over the player | `mochy` |
| `height` | its share of the screen's height, 0.2–1. left out, it fits its blocks (up to 92% height on `own`) and scrolls once they're taller than the room | fits |
| `corner` | its top corners, 0–60 dp, an `own` sheet only | 28 |
| `veil` | how dark the player behind an `own` sheet goes, 0–0.9. a tap on it closes the sheet | 0.45 |
| `handle` | the little drag bar at the top of an `own` sheet | true |
| `padding` | space at the sides, 0–64 | 20 |

a `close` button inside a sheet closes the sheet, not the player. back and dragging it down (past a quarter of its height, or a quick flick) close it too. frosted boxes need `"look": "own"` because mochy's native sheet has no backdrop of yours for them to blur.

## Your own lyrics and queue pages

give a player `lyricsPage` or `queuePage` and the lyrics and queue buttons, the bottom bar and the chevron menu open yours instead of mochy's. a page automatically borrows its player's `styles` and `keyframes` by name (so you don't have to repeat them), and a `close` button in it goes back to the player. set `"handle": false` on your player if you also want to remove mochy's white top grab bar over the player and its pages.

```
"player": {
  "name": "Stage",
  "handle": false,
  "keyframes": { "pop": { "from": { "scale": 1.25, "y": -4 }, "to": {} } },
  "blocks": [ … ],
  "lyricsPage": {
    "background": { "type": "blurredCover", "blur": 70 },
    "dim": 0.4,
    "blocks": [
      { "type": "row", "blocks": [
        { "type": "cover", "width": 48, "height": 48, "corner": 10 },
        { "type": "column", "gap": 2, "blocks": [ { "type": "title", "size": 16, "align": "start" }, { "type": "artist", "size": 13, "align": "start" } ] },
        { "type": "button", "action": "close" }
      ]},
      { "type": "lyrics", "style": "custom", "size": 30, "sweep": true,
        "wordEnter": { "keyframes": "pop", "duration": 320 } }
    ]
  },
  "queuePage": {
    "blocks": [
      { "type": "text", "text": "up next · {queue}", "upper": true },
      { "type": "queue", "style": "mochy" }
    ]
  }
}
```

want mochy's real lyrics or full interactive queue inside your custom header and chrome? `{ "type": "lyrics", "style": "mochy" }` drops mochy's flowing lyrics screen straight in, and `{ "type": "queue", "style": "mochy" }` drops in the whole queue (drag to reorder, swipe away, menus). leave `height` out and they fill whatever space is left in your column. want the player behind your page to stay visible instead of being covered? give the page `"background": { "type": "tones" }`.

## Scrolling inside the player (`scroll`)

`"scroll": true` on a player scrolls the whole thing. if you want **one region** to scroll while your cover or controls stay put, wrap those blocks in a `scroll` block (alias `scroller`):

```
{ "type": "scroll", "height": 220, "gap": 10, "blocks": [
  { "type": "text", "text": "{about}", "lines": 4, "when": "@about" },
  { "type": "queue", "limit": 10 }
]}

// sideways carousel of upcoming covers (swipes inside won't skip the song!)
{ "type": "scroll", "direction": "row", "height": 110, "gap": 10, "blocks": [
  { "type": "image", "image": "{nextCover}", "width": 96, "height": 96, "corner": 14 },
  { "type": "image", "image": "{next2Cover}", "width": 96, "height": 96, "corner": 14 },
  { "type": "image", "image": "{next3Cover}", "width": 96, "height": 96, "corner": 14 }
]}
```

leave `height` out on a vertical scroll block and it automatically takes all the remaining room in its column. in a horizontal (`"direction": "row"`) scroll block, give children an explicit `width` and use fixed-size spaces (there's no end for a growing space to push against). sideways swipes inside a row scroll stay there so they never accidentally skip tracks.

---

<a id="modules-player-example"></a>

# Example: Neon Night

a full player that uses almost everything

here's a whole player you can copy and pull apart. a shader background under a grain layer, a cover with a soft blurred glow behind it that kicks with the bass, a frosted glass panel with the song and controls, your own heart icon drawn as an svg path, a layout that switches when the song has lyrics, states for pause and like, and animations on new songs, likes and beats.

```
neon-night.mochyymodule.zip
├── manifest.json
├── images/
│   ├── icon.png
│   ├── banner.webp
│   └── grain.png
├── fonts/
│   ├── Sora-Regular.ttf
│   └── Sora-Bold.ttf
└── shaders/
    └── aurora.agsl          // the one from the shader page
```

```
{
  "id": "neon-night",
  "name": "Neon Night",
  "version": "1.0",
  "description": "Neon glass that dances with the bass",
  "author": "you",
  "icon": "images/icon.png",
  "banner": "images/banner.webp",
  "look": { "accentColor": "#FF5FD2", "pureBlack": "true" },
  "font": { "regular": "fonts/Sora-Regular.ttf", "bold": "fonts/Sora-Bold.ttf" },
  "settings": [
    { "key": "glow", "label": "Glow colour", "type": "text", "hint": "#FF5FD2" },
    { "key": "kick", "label": "Cover kicks with the bass", "type": "toggle", "default": "true" },
    { "key": "panel", "label": "Panel", "default": "glass", "options": [
      { "value": "glass", "label": "Frosted glass" }, { "value": "solid", "label": "Solid" } ] }
  ],
  "player": {
    "name": "Neon Night",
    "background": [
      { "type": "shader", "shader": "shaders/aurora.agsl", "uniforms": { "softness": 0.5 },
        "fallback": { "type": "blurredCover" } },
      { "type": "image", "image": "images/grain.png", "opacity": 0.18, "animate": { "type": "drift", "speed": 0.3 } }
    ],
    "dim": 0.2,
    "padding": 22,

    "keyframes": {
      "pop":       { "0%": { "scale": 0.7, "opacity": 0, "blur": 16 }, "65%": { "scale": 1.05, "easing": "easeOut" } },
      "kick":      { "from": { "scale": 1 }, "to": { "scale": 1.12 } },
      "heartbeat": { "30%": { "scale": 1.35 }, "60%": { "scale": 0.9 } },
      "sink":      { "50%": { "y": 10 } },
      "shimmer":   [ { "at": 0, "opacity": 0.5 }, { "at": 0.5, "opacity": 1 }, { "at": 1, "opacity": 0.5 } ]
    },

    "styles": {
      "title":  { "size": 26, "weight": "bold", "align": "start", "enter": { "keyframes": "pop", "duration": 650, "on": "song" } },
      "artist": { "color": "inkSoft", "align": "start", "enter": { "keyframes": "pop", "duration": 650, "delay": 80, "on": "song" } },
      ".neon":  { "color": "$glow|#FF5FD2" }
    },

    "customise": { "title": "Neon Night", "settings": ["glow", "kick", "panel"] },
    "menu": [ { "title": "Find live versions", "search": "{title} {artist} live" } ],

    "blocks": [
      { "type": "space", "grow": true },

      { "type": "stack", "when": "!@lyrics", "height": 330, "blocks": [
        { "type": "cover", "size": 0.86, "corner": 40, "blur": 36, "opacity": 0.75, "scale": 1.08,
          "animate": { "keyframes": "kick", "clock": "bass" } },
        { "type": "cover", "size": 0.76, "corner": 32, "shadow": true,
          "animate": { "keyframes": "kick", "clock": "bass" }, "when": "kick",
          "states": { "@paused": { "scale": 0.88, "blur": 3 } }, "transition": "spring",
          "on": { "song": "pop" } },
        { "type": "cover", "size": 0.76, "corner": 32, "shadow": true, "when": "!kick",
          "states": { "@paused": { "scale": 0.88, "blur": 3 } }, "transition": "spring" }
      ]},

      { "type": "row", "when": "@lyrics", "gap": 14, "enter": "fade", "blocks": [
        { "type": "cover", "size": 0.2, "corner": 14 },
        { "type": "column", "gap": 2, "blocks": [ { "type": "title", "size": 18 }, { "type": "artist", "size": 14 } ] }
      ]},
      { "type": "lyrics", "when": "@lyrics", "height": 300, "color": "$glow|#FFFFFF" },

      { "type": "space", "size": 22 },

      { "type": "box", "when": "panel=glass", "glass": 30, "fill": "#26FFFFFF", "corner": 30, "padding": 20, "gap": 10,
        "stroke": 1, "strokeColor": "#33FFFFFF",
        "states": { "@paused": { "y": 8 } }, "on": { "pause": "sink" },
        "blocks": [
          { "type": "row", "gap": 10, "blocks": [
            { "type": "column", "when": "!@lyrics", "gap": 2, "blocks": [ { "type": "title" }, { "type": "artist" } ] },
            { "type": "path", "size": 28, "viewBox": "0 0 24 24", "fill": "$glow|#FF5FD2",
              "d": "M12 21s-7-4.4-9.5-9C.9 8.6 3 5 6.5 5c2 0 3.5 1.2 5.5 3.2C14 6.2 15.5 5 17.5 5 21 5 23.1 8.6 21.5 12 19 16.6 12 21 12 21z",
              "states": { "!@liked": { "opacity": 0.25, "scale": 0.85 } },
              "on": { "like": { "keyframes": "heartbeat", "duration": 600 } } }
          ]},
          { "type": "progress", "color": "$glow|#FF5FD2", "track": "#33FFFFFF" },
          { "type": "controls", "size": 54, "color": "#22FFFFFF" }
        ] },

      { "type": "box", "when": "panel=solid", "fill": "#E0120A1A", "corner": 30, "padding": 20, "gap": 10, "blocks": [
        { "type": "progress", "color": "$glow|#FF5FD2" },
        { "type": "controls", "size": 54 }
      ] },

      { "type": "space", "size": 12 },
      { "type": "text", "text": "now playing · {album}", "class": "neon", "upper": true, "size": 11,
        "animate": { "keyframes": "shimmer", "duration": 3000 } },
      { "type": "space", "grow": true }
    ]
  }
}
```

## What each part does

- **the stack** shows only for songs without lyrics. its back cover is blurred and bigger, so it reads as a glow behind the sharp one. both kick with the bass through the `bass` clock, and the `kick` setting swaps in a still cover for people who don't like it.
- **the lyrics row** takes over when the song has synced lyrics: a small cover with the song next to it, the lyrics under it.
- **the glass panel** frosts the aurora behind it, sinks a little while paused, and nods once on pause. the heart is an svg path that's faint until the song is liked, and beats when someone likes it.
- **the styles** give the title and artist a pop for every new song, so you don't repeat it on each block.
- **the settings** are in the customise sheet, so people change the glow, the kick and the panel right over the player.

---
