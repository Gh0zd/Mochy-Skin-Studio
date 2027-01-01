<!-- Glass, nav bar, mini player, páginas, takeovers, callers, floating, menús, tema completo, ejemplos -->

# Índice de este archivo

- Your own glass (`#modules-glass`)
- Your own nav bar (`#modules-navbar`)
- Your own mini player (`#modules-mini`)
- Your own pages (`#modules-pages`)
- Media & live blocks (`#modules-page-blocks`)
- Custom Settings pages (`#modules-custom-settings`)
- Taking over pages (`#modules-takeover`)
- Every caller (`#modules-callers`)
- Floating lyrics & backgrounds (`#modules-floating`)
- Bubble menu & native sheets (`#modules-bubble-and-sheets`)
- Recreate the whole app (`#modules-recreate-app`)
- Whole-app theme (`#modules-theme`)
- Example: RetroCRT (`#modules-theme-example`)
- Example: Liquid Glass (`#modules-interface-example`)

---

<a id="modules-glass"></a>

# Your own glass

an agsl shader for the nav bar, the wide bar and the mini player

mochy's floating bars are glass: what's under them, blurred. a module can swap mochy's frost for a glass of its own, written as an **agsl shader** in your zip. mochy captures what's under each bar (with some room around it), blurs it, runs your shader over it and clips the result to the bar. your shader decides the rest: how it bends, tints, shines and lights its rim. compare them here:

Mochy's frostLiquidClear

what's under the bar

*→*

blurglass.blur

*→*

your shaderglass.agsl

*→*

clipped to the bar

```
"glass": {
  "shader": "glass.agsl",
  "blur": 7,
  "margin": 22,
  "uniforms": { "tintAlpha": 0.42, "bevel": 18, "strength": 14 }
}
```

| field | what it's for | default |
| --- | --- | --- |
| `shader` | the `.agsl` (or `.sksl`) file in your zip, up to 64 KB |  |
| `blur` | how much mochy blurs what's under the bar before your shader sees it, in dp, 0–40. low blur quality takes 30% off | 6 |
| `margin` | how far past the bar your shader may read, in dp, 0–64. mochy adds room for the blur on top | 16 |
| `uniforms` | your shader's own float uniforms by name, up to 24. [settings](#modules-settings) can change them |  |
| `outline`, `shadow` | whether mochy still draws its hairline border and drop shadow round the bars. set both to `false` if your shader draws its own rim | true, true |
| `fallback` | optional zero-overhead look for android 7–9 (or when gpu glass isn't available): a colour string, `"frosted"`, or `{ "tint": "#CC12141A", "rim": "#40FFFFFF", "sheen": 0.14 }` ([android versions](#modules-compat)) | mochy's frost |

while your look is on, mochy switches `bottomBar` to `MODULE` for you. a setting can hand the bars back to the frost with `"look": { "bottomBar": "FROSTED" }`.

## What your shader gets

| uniform | what it is |
| --- | --- |
| `uniform shader content;` | what's under the bar, already blurred. `content.eval(p)` reads it |
| `uniform float2 size;` | the whole picture in pixels: the bar plus `margin` on every side, the bar centred in it |
| `uniform float margin;` | that margin, in pixels |
| `uniform float radius;` | the bar's corner radius in pixels (half its height, the bars are stadiums) |
| `uniform float density;` | pixels per dp |
| `uniform float quality;` | 1 on high blur quality, 0 on low: skip your extras on low |
| `uniform float kind;` | which bar this is: `0` the nav bar, `1` the mini player, `2` the wide bar (tablets and sideways) |
| `uniform float4 pill;` | the lit nav tab's pill box: left, top, right, bottom in pixels (all zero on bars without one). **declaring `pill` tells mochy your glass draws the tab highlight itself**, so mochy leaves its own pill out |
| `uniform float pillShown;`, `pillLift;` | how visible the pill is (0–1) and how lifted by a finger dragging across the bar (0–1) |
| `layout(color) uniform half4 chrome;` | mochy's bar colour: #131313, or black with pure black on |
| `layout(color) uniform half4 accent;` | the app's accent colour |

declare the ones you use. a uniform you don't declare is skipped, and so is one of yours the shader doesn't have.

## A glass to start from

a tinted pane with a lit edge, where the mini player gets a thin accent line at the bottom so it stands apart from the nav bar:

```
// glass.agsl: a tinted pane with a lit rim
uniform shader content;
uniform float2 size;
uniform float margin;
uniform float radius;
uniform float density;
uniform float kind;
layout(color) uniform half4 chrome;
layout(color) uniform half4 accent;
uniform float tintAlpha;

// how far a point is from the bar's edge: negative inside, positive outside
float roundedBox(float2 p, float2 b, float r) {
    float2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

half4 main(float2 p) {
    float2 c = size * 0.5;
    float d = roundedBox(p - c, c - margin, radius);
    float4 color = float4(content.eval(p));
    // mochy's own bar colour as a tint
    color.rgb = mix(color.rgb, float4(chrome).rgb * color.a, tintAlpha);
    // a thin bright rim just inside the edge
    float edge = 1.0 - smoothstep(0.0, 1.2 * density, -d);
    color.rgb = mix(color.rgb, float3(color.a), edge * 0.4);
    // the mini player only: an accent line along its bottom
    if (kind > 0.5 && kind < 1.5) {
        float bottom = smoothstep(2.0 * density, 0.0, abs(p.y - (size.y - margin - 3.0 * density)));
        color.rgb = mix(color.rgb, float4(accent).rgb * color.a, bottom * 0.8);
    }
    return half4(color);
}
```

keep it light! it runs for every pixel of every bar, every frame what's under the bar moves, on phones with weak gpus. no loops over the picture, a few reads of `content` per pixel at most. android 13+ runs native agsl; **android 10–12 (including android 11)** automatically transpiles your agsl to opengl es 3.0 with a built-in gpu dual-kawase pre-blur and zero-copy hardware buffers, doing zero work while idle. android 7–9 uses your optional `fallback` tint/rim/sheen (or mochy's frost). keep blur switched on, and stick to standard agsl syntax (`float2..4`, `half..half4`, `content.eval(...)`, `layout(color)`) so the android 10–12 fallback compiles cleanly too. a shader that doesn't compile leaves the frost in place and your module's page says why. there's no `time` here on purpose: a glass that animated on its own would redraw the whole bottom of the app every frame, all day. a bar that moves by itself is a [nav bar shader](#modules-navbar), which repaints only itself.

## Binding glass uniforms to settings

both `blur` and any entry inside `uniforms` can point at a module setting with `"$settingKey"`. toggles resolve to `1.0` / `0.0`, and sliders pass their numeric value straight into the shader live (clamped to `0–40` dp for blur). to smoothly morph between frosted blur and crystal-clear liquid glass with a single `0–1` slider, pair `blurRange: [blurAt0, blurAt1]` with `blurBy: "$settingKey"`:

```
"glass": {
  "shader": "shaders/glass.agsl",
  "blurRange": [18, 4],
  "blurBy": "$clarity",
  "margin": 20,
  "uniforms": {
    "clarity": "$clarity"
  }
}
```

the full real one, liquid glass, is on [example: liquid glass](#modules-interface-example).

---

<a id="modules-navbar"></a>

# Your own nav bar

your tabs, your pictures, your marker, your shader and your animations

[your own glass](#modules-glass) changes what the bars are made of. `bar` goes further and makes the nav bar yours: which tabs it has (your own pages can be tabs), their pictures and words, what marks the lit one, colours and an agsl layer of your own over the glass, and keyframes for pressing and lighting a tab.

```
"bar": {
  "tabs": [
    "home",
    { "tab": "search", "icon": "icons/search.png", "iconOn": "icons/search-lit.png" },
    { "page": "mixes", "icon": "icons/mixes.png", "label": "Mixes" },
    "library",
    "settings"
  ],
  "height": 60, "side": 20, "corner": 22,
  "glass": true, "colors": ["#40150A2E", "#4007101F"],
  "shader": "shaders/bar.agsl", "uniforms": { "speed": 0.6 },
  "labels": "selected", "iconSize": 24, "color": "#B3FFFFFF", "active": "accent",
  "indicator": { "type": "line", "color": "accent" },
  "keyframes": {
    "squish": { "50%": { "scaleX": 1.2, "scaleY": 0.8 } },
    "hop": { "40%": { "y": -6 } },
    "breathe": { "50%": { "scale": 1.08 } }
  },
  "press": { "keyframes": "squish", "duration": 260 },
  "select": { "keyframes": "hop", "duration": 420, "easing": "back" },
  "idle": { "keyframes": "breathe", "duration": 2400 }
}
```

## Tabs

each tab is one of mochy's by name (`home`, `search`, `library`, `settings`), one of your [pages](#modules-pages) with `page`, or any allowlisted safe app screen with `route` (like `history`, `stats`, `audio_lab`, `auto_playlist/liked`, `mochy_settings`). up to 6. leave `tabs` out to keep mochy's four.

| field | what it's for |
| --- | --- |
| `tab`, `page` or `route` | what it opens. a plain name like `"home"` or `"history"` works too. unsafe routes (login, backup, proxy) are silently dropped |
| `icon`, `iconOn` | your picture, and the one while it's lit (the same one without it). without an icon, mochy's own |
| `label` | its word, for `labels`. mochy's tabs have their own |

settings always stays: a bar without it gets it put back at the end, so nobody can lose the way to turn your module off. a page tab keeps the bar on screen while it's open, and lights its tab.

## The bar itself

| field | what it's for | default |
| --- | --- | --- |
| `height` | 40–72 dp, kept within the room mochy leaves for the bar | 64 |
| `side` | room to the screen's sides, 0–48 | 24 |
| `corner` | 0–40, left out for a stadium |  |
| `glass` | mochy's frost (or your look's [glass](#modules-glass)) behind everything. false for none | true |
| `fill` or `colors` | a fill over the glass, or instead of it: one colour or a gradient |  |
| `gradient` | horizontal, vertical, diagonal or radial | horizontal |
| `labels` | `never`, `selected` (the lit tab's) or `always` | never |
| `iconSize` | 14–40 | 24 |
| `color`, `active` on the tabs | the pictures' and words' colour, unlit and lit. your own pictures are only tinted when you give one of these | white |
| `indicator` | `pill` (mochy's), `dot`, `line`, `glow` or `none`, or `{ "type", "color", "corner" }`. it stretches from tab to tab on the same springs as mochy's | pill |
| `drag` | a finger can drag the marker across the tabs and pick the one it's let go on | true |
| `outline`, `shadow` | mochy's hairline and shadow round the bar | true |
| `designWidth`, `scale` | [fitting every screen](#modules-scaling) |  |

## Animations

the bar has its own `keyframes` library, written like a [player's](#modules-player-keyframes). `press` plays on a tab when it's tapped, `select` when it lights up, `idle` loops on the lit tab for as long as it's lit.

## The bar's shader

`shader` is an agsl file drawn over the glass and the fill, under the tabs. it has its own clock, so a bar can move by itself. mochy gives it:

| uniform | what it is |
| --- | --- |
| `uniform float2 size;` | the bar in pixels |
| `uniform float time;` | seconds the bar has been showing. it rests while the player is open and while the app is in the background |
| `uniform float density;` | pixels per dp |
| `uniform float tabs;`, `selected;` | how many tabs, and where the marker is, in tabs (2.5 is halfway between the third and fourth) |
| `uniform float4 pill;` | the marker's box: left, top, right, bottom in pixels |
| `uniform float pillShown;`, `pillLift;`, `pressed;` | how shown the marker is, and how lifted by a finger (pressed is the same) |
| `layout(color) uniform half4 accent;`, `chrome;` | the app's accent, and mochy's bar colour |

```
// shaders/bar.agsl: a soft light that follows the lit tab and drifts
uniform float2 size;
uniform float time;
uniform float4 pill;
uniform float pillShown;
uniform float speed;
layout(color) uniform half4 accent;

half4 main(float2 p) {
    float2 c = float2((pill.x + pill.z) * 0.5 + sin(time * speed) * 6.0, size.y * 0.5);
    float glow = (1.0 - smoothstep(0.0, size.y * 1.4, distance(p, c))) * pillShown;
    return half4(half3(accent.rgb) * glow * 0.35, glow * 0.35);
}
```

the bar's shader runs for every pixel of the bar, every frame, while it shows and your shader declares `time`. mochy keeps the repaint to the bar's own rectangle so the app under it isn't redrawn, but keep it light. it needs a zip; android 13+ runs native agsl and android 7–12 runs it through the opengl es 3.0 fallback (without a zip or if it doesn't compile, the bar draws without it). on a tablet or a phone on its side, mochy's wide bar stays as it is.

## Scroll-reactive collapse & detached pill

add `collapse` to `bar` so scrolling down folds the tab bar into a compact inline glass row: a circular active-tab orb on the left (tap to expand), an inline mini-player capsule in the middle (tap to open the player, swipe to skip), and an optional detached circular tab button (such as `search`) on the right. scrolling back up or switching tabs smoothly expands the bar again.

```
"bar": {
  "tabs": ["home", { "route": "explore", "label": "Explore" }, "library", "settings", "search"],
  "collapse": {
    "onScroll": true,
    "when": "collapseBar",
    "threshold": 50,
    "standalone": "search",
    "mergeWhenExpanded": false,
    "mergeMini": true,
    "height": 48,
    "gap": 12
  }
}
```

| field | what it does | default |
| --- | --- | --- |
| `onScroll` | fold the bar when scrolling down and expand on scroll up | true |
| `when` | optional setting condition guarding collapse behavior |  |
| `threshold` | scroll distance in dp before folding (16–160) | 50 |
| `standalone` | tab target separated into its own circular glass orb (e.g. `"search"`) |  |
| `mergeWhenExpanded` | `true` folds the standalone tab back into the main pill while expanded; `false` keeps it detached as a circular orb at all times | true |
| `mergeMini` | folds a compact inline mini-player capsule into the collapsed row while hiding the stacked mini-player | true |
| `height` | collapsed orb & inline mini-player height in dp (40–58) | 48 |
| `gap` | spacing between collapsed orbs and capsule in dp (6–24) | 12 |
| `pillOverflow` (on `bar`) | lets a glass shader's lifted selection lens bulge past the bar's pill edges when tapped or dragged | false |
| `settingsInHeader` (on `bar`) | omits forcing a dedicated Settings tab into the bar (Settings remains reachable via a header `profile` button and Home long-press) | false |

---

<a id="modules-mini"></a>

# Your own mini player

your row in the pill, under the nav bar

the mini player is the pill over the nav bar while the player is closed. `mini` fills it with blocks of your own, laid out in a row beside the cover, with a ground of your own over mochy's glass. mochy keeps the cover itself, so it still grows into your player as it opens. your row fades out by the time the player is halfway open, the way mochy's own does.

```
"mini": {
  "background": { "type": "gradient", "colors": ["#33FF5CA8", "#335CC8FF"] },
  "align": "start",
  "keyframes": { "pop": { "40%": { "scale": 1.3 } } },
  "blocks": [
    { "type": "column", "gap": 0, "blocks": [
      { "type": "title", "size": 14 },
      { "type": "text", "text": "{line}", "size": 11, "color": "inkSoft" }
    ] },
    { "type": "button", "action": "like", "size": 34, "fill": "#00000000", "color": "accent",
      "on": { "like": { "keyframes": "pop", "duration": 400 } } },
    { "type": "button", "action": "playPause", "size": 36, "fill": "#26FFFFFF" },
    { "type": "button", "action": "next", "size": 34, "fill": "#00000000" }
  ]
}
```

it's written like a [player](#modules-player), and almost everything a player has works here: every [block](#modules-player-blocks), [keyframes](#modules-player-keyframes), [states and events](#modules-player-states), [style sheets](#modules-player-styles), [player info](#modules-player-info), your shaders, `scale`. the blocks sit in one row; words, columns and bars share the room left by the buttons and pictures.

| field | what it's for | default |
| --- | --- | --- |
| `blocks` | what's in the row |  |
| `background` | a player background, drawn inside the pill over mochy's glass. left out, the glass shows as it is |  |
| `padding` | room at the row's ends, 0–32 | 0 |
| `height`, `side` | the pill's own height (44–72) and its gap from each side of the screen (8–40), for a slimmer or roomier pill; the cover and everything that leaves room for the mini player follow it | 64, 24 |
| `align` | how its words line up | center |

it shows on phones; a tablet or a phone on its side keeps mochy's wide bar and its mini player. a tap on the pill outside your buttons opens the player, as always. keep it small: the pill is 64 dp tall, so 36 dp buttons and 14 sp words fit best. anything that moves (a visualizer, a loop) runs while the mini player shows, so use them gently.

---

<a id="modules-pages"></a>

# Your own pages

pages with layered backgrounds, frosted cards, touch shaders, settings and menu rows

a module can bring up to **20 pages**: an about screen, curated playlists, a settings screen sitting right inside mochy's own settings, an interactive shader playground, or a full replacement for home, library, artist or settings. pages show up on your module's page while it's on, and any page can also pop open inside a modal bottom sheet using `"sheetPage": "<id>"`.

```
"pages": [
  { "id": "about", "title": "Neon Night", "subtitle": "Made for late nights",
    "background": { "type": "shader", "shader": "shaders/page.agsl", "fallback": ["#1A0B2E", "#05020A"] },
    "blocks": [
      { "type": "shader", "shader": "shaders/orb.agsl", "height": 220 },
      { "type": "card", "glass": true, "blocks": [
        { "type": "heading", "text": "Welcome" },
        { "type": "text", "text": "Poke the orb. It follows your finger." }
      ] },
      { "type": "card", "glass": 20, "blocks": [
        { "type": "setting", "key": "glow" },
        { "type": "setting", "key": "panel" }
      ] },
      { "type": "playlist", "id": "PLxxxxxxxx", "title": "Late night picks", "subtitle": "40 songs" },
      { "type": "actionButton", "text": "Join us on Discord", "link": "https://discord.gg/NTmqVphbRY" }
    ] }
]
```

## The page's own fields

| field | what it's for |
| --- | --- |
| `id` | `a–z`, `0–9`, `-` and `_`, up to 40 chars. buttons, menu rows, nav tabs and `sheetPage` open it by this |
| `title`, `subtitle` | its name (up to 60 chars, fills placeholders like `{title}` or `{nowTitle}`) and subtitle (up to 80 chars) |
| `icon` | shown beside it in settings (your module's icon otherwise) |
| `inSettings` | `true` gives it its own row on mochy's main settings screen, under modules, while your module is on |
| `background`, `layers` | what sits behind the page: one background object, or a list / `layers` array stacking up to 4 extra layers on top |
| `blocks` | what's on the page, top to bottom. up to **120 blocks** |
| `replaces`, `when` | open it in place of one of mochy's own screens ([taking over pages](#modules-takeover)) |
| `header` | `false` hides mochy's top title bar so your page can draw its own top area |
| `designWidth`, `scale` | [fitting every screen](#modules-scaling) |

a page only opens while its module is switched on.

## Backgrounds & stacked layers

| type | what it is | fields |
| --- | --- | --- |
| `color` | one colour | `color` |
| `gradient` | 2 to 6 colours in any direction | `colors` · `gradient`: `vertical`, `horizontal`, `diagonal`, `radial` |
| `image` | your picture, cropped to fill | `image` · `blur` 0–60 dp (native on android 12+, cached box blur below 12) · `dim` 0–0.9 (0.35) |
| `subjectCover` | the playlist's, album's or artist's cover blurred behind the page | `blur` 0–60 dp (36) · `dim` 0–0.9 (0.45) |
| `playingCover` | the currently playing song's cover blurred live behind the page | `blur` 0–60 dp (36) · `dim` 0–0.9 (0.45) |
| `ambient` | ambient tint wash following the current artwork | `dim` 0–0.9 (0.3) |
| `shader` | your agsl, zip only (native on android 13+, gpu fallback on android 7–12) | `shader` · `uniforms` · `fallback`: one colour or a list if the shader can't run or compile |

add `"layers": [ { "type": "gradient", "colors": ["#33FF5CA8", "#00000000"], "opacity": 0.6 } ]` (up to 4 layers, opacity 0.05–1) - or pass a list directly to `background` - to stack grain, colour washes or shaders over your base. colours on pages accept `"#RRGGBB"` / `"#AARRGGBB"`, `"accent"`, or `"$settingKey|#fallback"`.

## Core layout & UI blocks

every block on a page accepts an optional `when` condition (`"tab=songs"`, `"!compact"`, `"showStats"`) tied to your module's settings so you can build multi-tab pages and hide sections cleanly.

| type | what it shows | fields |
| --- | --- | --- |
| `heading`, `text` | big title (up to 120 chars) or body paragraph (up to 2000 chars); fills all [page placeholders](#modules-page-blocks) | `text` |
| `image` | a picture, full width | `image` · `height` 40–400 (160) · `corner` 0–80 (16) |
| `card` (`box`, `panel`) | blocks grouped on frosted/progressive glass or coloured fill; optionally tappable. cards can't nest inside other cards | `blocks` · `glass` (`true` or 0–60) · `progressive` (`topToBottom`/`bottomToTop`/`radial`) · `color`/`colors` · `stroke` 0.5–6 · `strokeColor` · `corner` 0–80 (22) · `padding` 0–60 (16) · any [caller](#modules-callers) |
| `row`, `column`, `stack` | layout containers (up to 3 levels deep; up to 6 equal-width children in a `row`) | `blocks` · `gap` 0–40 (10) · `align` & `height` 40–600 (for `stack`) |
| `blur` | standalone frosted, progressive or radial backdrop blur strip | `radius` 1–60 (24) · `direction` (`topToBottom`/`bottomToTop`/`radial`) · `ramp` 0.1–1 · `colors` · `height` 16–400 (80) · `corner` 0–80 (20) · `steps` 2–8 (5) |
| `shader` | your agsl in a box that follows a finger | `shader` · `height` 24–800 (180) · `corner` 0–120 (22) · `uniforms` · `fallback` |
| `actionButton` (or `button`) | rich button invoking [any caller](#modules-callers): native sheets, modal `sheetPage`, safe routes, playback/app controls, settings toggles, search or https links | `text` (up to 60 chars) · `icon` · `filled` (true) · `colors` · `glass` · `corner` 0–50 (24) · any caller |
| `setting` | one of your own module's [settings](#modules-settings), changed right there | `key` |
| `song`, `playlist`, `album`, `artist`, `search` | static deep-link rows for curated picks (use YouTube Music ids from `watch?v=`, `playlist?list=`, `browse/`, `channel/`) | `id` or `query` · `title` · `artist` or `subtitle` |
| `divider`, `space` | a thin hairline or vertical gap | `size` 0–120 (16) |
| `player`, `styles`, `use` | live preview of your player, its sub-style chips, and a "use this player" button ([editor pages](#modules-player-editor)) | `height` 160–720 (420) · `corner` 0–60 (28) |
| `cover`, `play`, `shuffle`, `original` | subject cover art and quick takeover controls ([taking over pages](#modules-takeover)) | `height` · `corner` · `text` · `filled` |

want live songs, playlists, artist banners, flowing lyrics, speed dial, stats, multi-tab switchers or interactive mochy settings? we gave them their own pages so everything stays easy to read:

[**🎧 Media & live blocks**`artistBanner`, `bio`, `songs`, `playlists`, `albums`, `artists`, `nowPlaying`, `lyrics`, `searchBar`, `speedDial`, `stats`, `tabs` & placeholders](#modules-page-blocks)
[**⚙️ Custom Settings pages**`settingsSearch`, `settingsCategories`, `appSetting`, `settingsLink`, `moduleSettingsPages` & all 70+ safe preference keys](#modules-custom-settings)

## Page shaders

a page's shaders (the background and every `shader` block) get these uniforms. box shaders track your finger without blocking page scroll:

| uniform | what it is |
| --- | --- |
| `uniform float2 size;` | the box (or screen) in pixels |
| `uniform float time;` | seconds the page has been showing. rests automatically while something covers the page |
| `uniform float density;` | pixels per dp |
| `uniform float2 touch;` | where the finger is or last was, in pixels. `(-1, -1)` before the first touch |
| `uniform float pressed;` | 1 while a finger is down on it, 0 after |
| `layout(color) uniform half4 accent;` | the app's accent colour |

an orb that drifts and leans toward your finger:

```
// shaders/orb.agsl: a glowing orb that follows a finger
uniform float2 size;
uniform float time;
uniform float2 touch;
uniform float pressed;
layout(color) uniform half4 accent;

half4 main(float2 p) {
    float2 c = size * 0.5 + float2(sin(time * 0.7), cos(time * 0.5)) * size.y * 0.12;
    // lean toward the finger while it's there
    if (touch.x >= 0.0) c = mix(c, touch, 0.35 + 0.4 * pressed);
    float r = size.y * (0.28 + 0.04 * sin(time * 2.0) + 0.06 * pressed);
    float glow = smoothstep(r, 0.0, distance(p, c));
    float3 base = float3(0.04, 0.02, 0.08);
    float3 col = mix(base, float4(accent).rgb, glow * glow);
    return half4(col + glow * 0.15, 1.0);
}
```

how it stays smooth: page shaders compile off the main thread the first time the page opens and are cached after that, each box only repaints itself, and the clock stops when the page isn't showing. a frosted card blurs the page's background behind it, so over a moving shader keep frosted cards to a few. works natively on android 13+ and via gles 3.0 on android 7–12 ([android versions](#modules-compat)).

## A page in settings

add `"inSettings": true` and the page gets its own row on mochy's main settings screen, right under modules, while your module is on. fill it with `setting` blocks and it's your module's own settings page:

```
{ "id": "glass", "title": "Liquid Glass", "subtitle": "How your glass looks", "inSettings": true, "blocks": [
  { "type": "heading", "text": "Your glass" },
  { "type": "setting", "key": "style" },
  { "type": "setting", "key": "fringe" }
]}
```

## Menu rows (`actions`)

top-level `actions` adds up to **12 rows** to the player's ••• other menu, right under edit player, while your module is on. each row can use [any caller](#modules-callers) - an https link, one of your pages, a modal `sheetPage`, your own player sheet (`openSheet`), a native `sheet`, a safe `route`, a search, a playback control, or a setting toggle:

```
"actions": [
  { "title": "Find the lyrics on Genius", "icon": "images/genius.png", "link": "https://genius.com/search?q={artist}%20{title}" },
  { "title": "Sound mixer sheet", "openSheet": "sound" },
  { "title": "Quick hub", "sheetPage": "quick-hub" },
  { "title": "Find live versions", "search": "{title} {artist} live" }
]
```

| field | what it's for |
| --- | --- |
| `title` | the row's words, up to 40 characters |
| `icon` | a small picture beside it. without one, mochy picks a fitting icon (or the puzzle piece) |
| target | any one [caller](#modules-callers): `link`, `page`, `search`, `sheet`, `sheetPage`, `openSheet`, `route`, `action`, `toggle`/`set`, `toggleSetting`/`setSetting` |

`{title}`, `{artist}` (every artist joined with commas), `{album}` and `{id}` (its youtube music video id) are filled into `link` and `search`. in a link they're url-encoded automatically, so write spaces between them as `%20`.

---

<a id="modules-page-blocks"></a>

# Media & live blocks

artist banners, live songs & playlists, now playing cards, flowing lyrics, speed dial, stats and tabs

these blocks pull live data straight from mochy's database, the current playback queue, or whatever playlist/album/artist your [takeover page](#modules-takeover) replaced - complete with tap-to-play, long-press context menus, and glass support.

## Editorial artist banner & bio

`artistBanner` drops mochy's full editorial artist header onto any page: apple music animated motion cover over the youtube photo, progressive edge blur, avatar, wordmark logo, subscriber/monthly listener stats, and play/like/subscribe buttons. leave `artistId` out on an `artist` takeover to follow that artist automatically, or pass a specific YouTube channel id to feature any artist on a custom page.

```
{ "type": "artistBanner", "height": 340, "corner": 24,
  "edgeBlur": true, "motion": true, "scrim": 0.25,
  "showAvatar": true, "showLogo": true, "showStats": true, "showActions": true },
{ "type": "bio", "title": "About", "maxLines": 4, "expandable": true }
```

| block | field | values & default |
| --- | --- | --- |
| `artistBanner` | `artistId` (or `id`) | optional YouTube channel id; defaults to takeover artist. tapping an explicit artist card opens their page |
| `height`, `corner` | 160–520 dp (320), 0–48 dp (24) |
| `edgeBlur`, `motion` | progressive top/bottom blur (true), animated editorial video cover (true) |
| `showAvatar`, `showLogo`, `showStats`, `showActions` | toggle each overlay element (all default `true`; short names `avatar`/`logo`/`stats`/`actions` work too) |
| `scrim` | dark readability veil over the banner, 0–0.85 (0.25) |
| `bio` (`about`) | `maxLines`, `expandable`, `title` | collapsed lines 1–20 (4), tap to expand/collapse (true), optional heading (up to 60 chars) |

## Live songs, playlists, albums & artists

every list block supports four layouts: `list` (vertical rows), `compact` (dense rows), `grid` (multi-column cards) and `row` (horizontal scrollable carousel). tapping a song plays from that track onward; tapping ••• or long-pressing opens mochy's real native context menu sheet.

```
// filterable library song list with glass rows and native SongMenu
{ "type": "songs", "source": "library", "layout": "list",
  "searchable": true, "numbers": false, "showMenu": true, "glass": 18, "limit": 200 }

// 2-column grid of all smart + user playlists
{ "type": "playlists", "source": "all", "layout": "grid", "columns": 2, "showCount": true }

// horizontal shelves on an artist takeover
{ "type": "albums", "source": "subject", "layout": "row", "limit": 12 },
{ "type": "artists", "source": "subject", "layout": "row", "limit": 12 }
```

| block | `source` options | extra fields & defaults |
| --- | --- | --- |
| `songs` (`tracks`) | `subject` (default), `library`, `liked`, `downloaded`, `recent`, `queue`, `top` | `layout` (`list`) · `limit` 1–500 (500; shows 30 first + "show more") · `searchable` (false) · `showMenu` (true) · `numbers` (false) · `covers` (true) · `corner` 0–30 (8) · `glass` · `cleanDividers` (false; transparent rows with inset hairlines, linked to `floatingBar` search & sort) · `empty` |
| `playlists` | `library` (default), `subject` (artist playlists), `auto` (Liked/Downloaded/Top 50/Cached), `all` (auto + library) | `layout` (`list`) · `columns` 2–4 (2) · `limit` 1–100 (30) · `covers` (true) · `corner` 0–32 (14) · `showCount` (true) · `showMenu` (true) · `empty` |
| `albums` | `subject` (default), `library`, `liked` | `layout` (`row`) · `columns` 2–4 (2) · `limit` 1–100 (20) · `corner` 0–32 (14) · `showMenu` (true) · `empty` · `cards` (true; false lays the covers flat with their words under them) |
| `artists` | `subject` (default), `library`, `liked` | `layout` (`row`) · `columns` 2–4 (3) · `limit` 1–100 (20) · `empty` |

## Now playing, flowing lyrics, search, speed dial & stats

```
{ "type": "searchBar", "placeholder": "Search songs, artists, albums", "glass": 20 },
{ "type": "nowPlaying", "glass": 24, "showControls": true, "showLyrics": true },
{ "type": "lyrics", "height": 200, "size": 16, "blur": 2.5, "sweep": true, "seek": true, "translation": true },
{ "type": "speedDial", "layout": "grid", "columns": 3, "limit": 9 },
{ "type": "stats", "glass": 18, "showLibrary": true }
```

| block | what it shows | fields & defaults |
| --- | --- | --- |
| `nowPlaying` | live card with cover, title, artist, play/pause/next/like and optional sung lyric line; tap opens the full player | `glass` · `corner` 0–40 (22) · `showControls` (true) · `showLyrics` (false) |
| `lyrics` | live synced flowing lyrics right inside a page (tap a line to seek!) | `height` 60–520 (200) · `size` 10–36 (15) · `color` (ink) · `active` · `blur` 0–20 (0) · `sweep` (true) · `seek` (true) · `style` (`flow` or `expressive`) · `translation` (false) |
| `searchBar` | interactive search bar that submits straight to mochy's search screen | `placeholder` (up to 60 chars) · `glass` · `corner` 0–40 (24) |
| `speedDial` (`pinned`, `quickPicks`) | user's pinned speed dial tiles (songs, albums, artists, playlists) | `layout` (`grid`) · `columns` 2–4 (3) · `limit` 1–24 (9) · `corner` 0–32 (14) · `empty` |
| `stats` (`listeningStats`) | live listening summary card (plays, songs, liked, playlists) | `glass` · `corner` 0–40 (22) · `showLibrary` (true) |

## Live catalog feeds, search & editorial detail blocks

album and playlist covers in these blocks open their page by growing it out of the cover, the way mochy's own cards do, and your player's big `cover` is where the mini player's cover flies to as the player opens.

build full home, explore, search, album, playlist and artist experiences on custom pages using live viewmodel-backed blocks and dynamic cover-palette backgrounds (`"background": { "type": "palette", "wash": 0.85 }`):

| block | what it shows | fields & defaults |
| --- | --- | --- |
| `homeFeed` (`feed`) | live online home feed: filter chips, 3:4 portrait hero carousel, multi-row quick-picks columns, mood tiles, standard catalog shelves, refresh & load-more with native item menus | `heroFirst` (true) · `quickPicksRows` 2–6 (4) · `showChips` (true) · `showMoods` (true) · `cardWidth` 110–220 (150) · `cardCorner` 0–32 (12) · `hideTopPicks` / `hideRecents` / `hideMoods` / `hideVideos` (optional `"$settingKey"`) |
| `exploreGrid` (`moodGrid`) | live 2–4 column duotone mood & genre sleeves plus New Releases shelf from the active catalog provider | `columns` 2–4 (2) · `corner` 0–32 (18) · `aspect` 1–2.5 (1.72) · `showNewReleases` (true) · `cardWidth` 110–220 (150) |
| `searchLive` (`liveSearch`) | unified live search bar, Online/Library segmented switcher, category filter pills, recent history, autocomplete + playable typeahead, promoted Top Result card & paginated categorized results | `placeholder` · `corner` 8–32 (22) · `glass` (true) · `showSourceSwitcher` (true) · `showFilters` (true) · `showHistory` (true) |
| `floatingBar` (`topBar`) | transparent floating top chrome with optional circular glass back button, large title, circular user `profile` avatar, and right glass action pill (`settings`, `history`, `search`, `sort`, `share`, `more`, `createPlaylist`); on pages with `"edgeToEdge": true`, a leading `floatingBar` floats cleanly over full-bleed hero artwork | `title` (supports `{title}`) · `showBack` (false) · `actions` array (up to 5) |
| `detailHeader` (`releaseHeader`) | editorial album/playlist header: automatically plays live animated cover art full-bleed when available, or renders a framed sleeve / optional full-bleed cover, centered title, tappable artist link, year/count/duration, Shuffle/Play/Bookmark-or-Download bar, expandable track filter & inline About blurb | `fullBleed` (optional `"$settingKey"`) · `showAbout` (true) · `showBookmark` (true) · `showDownload` (true) · `showSearchFilter` (true) |
| `artistShowcase` (`artistDetail`) | editorial artist page: full-bleed hero/motion banner, wordmark/title, Shuffle/Play/Subscribe row, Latest Release glass card, 4-row paged Top Songs, all separated catalog sections with See All, collapsible bio & stat chips | `motion` (true) · `showLatestRelease` (true) · `showBio` (true) · `showStats` (true) |
| `libraryLinks` (`libraryMenu`) | clean grouped Library navigation rows (`playlists`, `artists`, `albums`, `songs`, `downloaded`, `liked`, `history`) with icons, chevrons & inset hairlines | `items` array (up to 10) |
| `setting` | embeds one of your module's own settings inline; supports segmented pill style buttons and grouped toggle rows | `key` · `style`: `default`, `segmented` (2–5 select options), `grouped` (clean inline switch row) |

each of these blocks also takes `labels`, your own words for its headings, so your look can name its shelves its own way: `homeFeed` `topPicks`, `madeForYou`, `recentlyPlayed`, `quickPicks`, `moods` · `exploreGrid` `newReleases` · `searchLive` `recent` · `artistShowcase` `latestRelease` · `libraryLinks` `playlists`, `artists`, `albums`, `songs`, `downloaded`, `liked`, `history`. plain text up to 60 characters; anything left out shows mochy's own words.

```
{ "type": "homeFeed", "labels": { "topPicks": "Picked for tonight", "recentlyPlayed": "Back again" } }
```

## Multi-tab pages with `tabs` + `when`

bind a `tabs` (or `segmented`) block to one of your module's settings, then show or hide sections below it with `when`:

```
// in top-level "settings":
{ "key": "libTab", "label": "Library tab", "default": "playlists", "options": ["playlists", "songs", "albums"] }

// inside your page's "blocks":
{ "type": "tabs", "setting": "libTab", "glass": 20, "items": [
  { "value": "playlists", "label": "Playlists" },
  { "value": "songs", "label": "Songs" },
  { "value": "albums", "label": "Albums" }
]},
{ "type": "playlists", "source": "all", "layout": "grid", "when": "libTab=playlists" },
{ "type": "songs", "source": "library", "searchable": true, "when": "libTab=songs" },
{ "type": "albums", "source": "library", "layout": "grid", "when": "libTab=albums" }
```

`items` (or `tabs`) takes 2 to 8 entries - either plain strings or `{ "value", "label" }` objects. `setting` (or `key`) names the module setting to read and update.

## Placeholders on pages

use these in any page's `title`, `heading`, `text`, `actionButton` text, `bio` title, `settingsLink` title/subtitle, or `link`/`search` template:

| placeholder | becomes |
| --- | --- |
| `{title}`, `{subtitle}`, `{count}` | the takeover playlist, album, artist or library's name, subtitle, and song count |
| `{bio}`, `{listeners}`, `{subscribers}` | the takeover artist's description, monthly listeners, and subscriber count |
| `{nowTitle}`, `{nowArtist}`, `{nowAlbum}` | the song playing right now (updates live) |
| `{playlistId}`, `{albumId}`, `{artistId}`, `{query}`… | any named route argument from the screen that was taken over |
| `{$key}` | the current value of one of your module's own settings (secret-looking names are automatically scrubbed) |

---

<a id="modules-custom-settings"></a>

# Custom Settings pages

restyle mochy's Settings hub and embed interactive safe toggles, sliders and pickers

any module page can replace mochy's main Settings screen with `"replaces": ["mochy_settings"]` (or `"settings_hub"`) - or embed real interactive mochy settings anywhere on a regular module page or quick-control modal sheet.

**always safe to escape:** whenever a page takes over `mochy_settings`, mochy pins a small un-hideable native bar at the very top with one-tap **Modules** and **Original** buttons. `settingsCategories` also automatically keeps **Modules** in its list so a user can never get locked out.

## Settings blocks

```
{
  "id": "settings-ui",
  "title": "Settings",
  "replaces": ["mochy_settings"],
  "header": false,
  "background": { "type": "ambient", "dim": 0.4 },
  "blocks": [
    { "type": "heading", "text": "Settings" },
    { "type": "settingsSearch", "glass": 20, "placeholder": "Search settings…" },
    { "type": "heading", "text": "Quick toggles" },
    { "type": "appSetting", "key": "blur", "glass": 18 },
    { "type": "appSetting", "key": "pureBlack", "glass": 18 },
    { "type": "appSetting", "key": "floatingLyrics", "glass": 18 },
    { "type": "heading", "text": "Categories" },
    { "type": "settingsCategories", "layout": "grid", "columns": 2, "glass": 18 },
    { "type": "heading", "text": "Blur & glass" },
    { "type": "appSetting", "category": "blur", "glass": 18 },
    { "type": "settingsLink", "target": "audio_lab", "title": "Audio Lab", "subtitle": "EQ, mixer & output", "glass": 18 },
    { "type": "heading", "text": "Module pages" },
    { "type": "moduleSettingsPages" }
  ]
}
```

| block | what it draws | fields & defaults |
| --- | --- | --- |
| `settingsSearch` | live search box across all of mochy's settings; tapping a hit jumps straight there and highlights it | `placeholder` · `glass` · `corner` 0–40 (22) |
| `settingsCategories` | mochy's built-in settings categories (always guarantees **Modules** stays present) | `layout`: `list`, `compact`, `grid`, `row` (`list`) · `categories` optional filter list (up to 16) · `columns` 2–3 (2) · `glass` · `colors` · `corner` 0–40 (22) |
| `appSetting` (`appSettings`) | renders one safe preference (`key`) or an entire category (`category`) as real working switches, sliders and choice pills | `key` (or `setting`) **or** `category` · `glass` · `corner` 0–40 (20) |
| `settingsLink` | styled navigation row to any allowlisted safe settings destination | `target` (or `route`) · `title` · `subtitle` · `icon` · `glass` · `corner` 0–40 (22) |
| `moduleSettingsPages` (`modulePages`) | embeds every active module's `inSettings: true` page rows | `glass` · `corner` 0–40 (22) |

## All safe preference keys

the exact same allowlist powers `appSetting` blocks on pages and `toggleSetting` / `setSetting` callers on buttons and menus. key names ignore case, dashes and underscores (`pureBlack`, `pure_black` and `pureblack` all work). accounts, cookies, tokens, proxy, backups, screenshot flags and dev tools are strictly unreachable.

| category | keys (type & values) |
| --- | --- |
| `blur` | `blur` (toggle, alias `disableBlur`) · `progressiveBlur` (toggle) · `blurQuality` (choice: `LOW`, `HIGH`) · `blurStrength` (slider 10–50 px, alias `blurStrengthPx`) · `elementBlur` (toggle) · `bottomBar` (choice: `FROSTED`, `MODULE`) |
| `customisation` (includes `blur` when used as a category) | `pureBlack` (toggle) · `dynamicTheme` (toggle) · `playerStyle` (choice: `FLAGSHIP`, `TURNTABLE`, `POSTER`, `TIMELINE`, `LYRICS`, `IPOD`, `BEDSIDE_TILES`, `MODULE`) · `homeStyle` (choice: `MOCHYY`, `LISTEN_NOW`, `HOP_IN`) · `playlistStyle` (choice: `FLOW`, `CLASSIC`, `MINIMAL`) · `coverRounding` (slider 0–45 dp, alias `thumbnailCornerRadius`) · `playerBackground` & `flagshipBackground` (choice: `AMBIENT`, `APPLE_MUSIC`, `COVER_GRADIENT`, `DARK_GRADIENT`, `SOLID`) · `animations` (toggle) · `animationSpeed` (slider 0.5–2×) · `slimNavBar` (toggle) · `playerStatusBar` (toggle) · `playerNavBar` (toggle) · `swipeDownAnywhere` (toggle) · `swipeUpFollows` (toggle) · `highRefreshRate` (toggle) |
| `lyrics` | `lyricsMotion` (choice: `MOTION`, `LEGACY`, `BORING`, `PLAIN`) · `lyricsBloom` (toggle) · `lyricsSoftLight` (toggle) · `lyricsGlow` (toggle) · `lyricsTextSize` (slider 14–44 sp) · `lyricsLineSpacing` (slider 0.8–2×) · `floatingLyrics` (toggle - requires overlay permission) · `carLyrics` (toggle) · `romanizeAsMain` (toggle) · `translateLyrics` (toggle) · `youtubeCaptionTranslation` (toggle) · `syncLyricsToVideo` (toggle) |
| `now_playing` (includes `lyrics`, `canvas`, `video` as a category) | `formatBadge` (toggle, alias `showFormatBadge`) · `formatSampleRate` (toggle) |
| `canvas` | `animatedCanvas` (toggle, alias `canvas`) · `canvasWifiOnly` (toggle) · `canvasBestQuality` (toggle) |
| `video` | `youtubeBackground` (toggle, alias `playVideoBackground`) · `disableVideoAutoplay` (toggle) · `studioForVideos` (toggle) · `videoQuality` (choice: `AUTO`, `Q2160`, `Q1440`, `Q1080`, `Q720`, `Q480`, `Q360`) |
| `playback` | `skipSilence` (toggle) · `audioNormalization` (toggle, alias `normalization`) · `persistentQueue` (toggle) · `persistentShuffle` (toggle) · `autoLoadMore` (toggle) · `mixWithOtherApps` (toggle) · `resumeOnBluetooth` (toggle) · `pauseOnMute` (toggle) · `keepPlayingWhenClosed` (toggle) · `dontSkipOnFailure` (toggle) · `keepScreenOn` (toggle) · `crossmixMode` (choice: `CROSSMIX`, `AUTO_CROSSFADE`, `MANUAL_CROSSFADE`, `OFF`) · `skipBlend` (toggle) |
| `behaviour` (aliases: `behavior`, `general`) | `offlineMode` (toggle) · `dataSaver` (toggle) · `dataSaverMobileOnly` (toggle) · `hideExplicit` (toggle) · `hideVideoSongs` (toggle) · `albumsFromLikedSongs` (toggle) · `localAutoMetadata` (toggle) · `hideUpdateNotice` (toggle) · `pauseSearchHistory` (toggle) · `pauseListenHistory` (toggle) · `lyricsOrderOverride` (toggle) · `showArtistDescription` (toggle) · `showArtistSubscribers` (toggle) · `showMonthlyListeners` (toggle) · `showArtistVideo` (toggle) |
| `audio_lab` (alias: `audio`) | `audioQuality` (choice: `AUTO`, `LOW`, `MEDIUM`, `HIGH`, `LOSSLESS`, `HI_RES_LOSSLESS`, `DOLBY_ATMOS`) · `downloadQuality` (choice) · `preferUsbDac` (toggle) · `hiResOutput` (toggle) · `hiFiResampler` (toggle) · `spatialAudio` (toggle) · `musicHaptics` (toggle) |

tip: calling `"toggleSetting": "playerStyle"` on a **choice** preference cycles neatly to its next option; use `"setSetting": { "key": "blurStrength", "value": "32" }` for sliders or specific choices.

---

<a id="modules-takeover"></a>

# Taking over pages

your page opens wherever mochy would open its own

any of your [pages](#modules-pages) can stand in for one of mochy's. give it `replaces` and, while your module is on, mochy opens your page every time it would open that one: a playlist, an album, an artist, home, the library, anything. your page gets what mochy's had: the playlist's name and picture, its songs, and buttons to play them.

```
"settings": [ { "key": "myPlaylists", "label": "Use my playlist page", "type": "toggle", "default": "true" } ],
"pages": [
  { "id": "playlist", "title": "{title}", "replaces": ["playlist", "album"], "when": "myPlaylists",
    "header": false, "designWidth": 390,
    "background": { "type": "shader", "shader": "shaders/page.agsl", "fallback": ["#140A24", "#000000"] },
    "blocks": [
      { "type": "cover", "height": 260, "corner": 28 },
      { "type": "heading", "text": "{title}" },
      { "type": "text", "text": "{subtitle} · {count} songs" },
      { "type": "play" },
      { "type": "shuffle" },
      { "type": "songs", "numbers": true },
      { "type": "original", "text": "Open Mochy's page" }
    ] }
]
```

## Which pages

a page goes by its route without the parts that change: `album/{albumId}` is `album`, `library/songs` stays `library/songs`.

| name | the page | what your page gets |
| --- | --- | --- |
| `playlist` | family shorthand for every playlist route (`local_playlist`, `online_playlist`, `auto_playlist`, `top_playlist`, `cache_playlist`) | as each one below |
| `local_playlist` | your own playlists | name, cover, song count, live songs & `playlistMenu` |
| `online_playlist` | youtube music playlists | title, author, count, cover, songs |
| `auto_playlist`, `top_playlist`, `cache_playlist` | Liked, Downloaded, Top 50 and Cached playlists | title, count, first cover & live songs |
| `album` | an album | title, artists & year, cover, songs |
| `artist` | an artist | full editorial banner/motion/logo, avatar, bio, monthly listeners, subscribers, top songs, albums, playlists, similar artists, like & subscribe |
| `search` | family shorthand for search results and `search_input` | the query as `{query}` on results |
| `mochy_settings` (or `settings_hub`) | mochy's main Settings hub ([custom settings pages](#modules-custom-settings)) | interactive settings search, categories, safe toggles/sliders - always pinned under an un-hideable native safety bar (**Modules** + **Original**) |
| `home`, `library`, `library/songs`, `history`, `stats` | core tabs & activity screens | `library`, `library/songs` and `history` carry live songs/title/count; pair with [media & live blocks](#modules-page-blocks) |
| `explore`, `mood_and_genres`, `new_release`, `library/playlists`, `library/added`, `library/albums`, `library/artists`, `library/local/*`, `library/cached/*`, `library/imported/*`, `local_genre`, `section_detail` | browse & library sub-pages | route arguments as placeholders + all live blocks |

sensitive pages can **never** be taken over: `modules`, `module/{id}`, `module_browser`, login, YouTube sync, backup, proxy, cipher, Discord, scrobble, experimental & setup. and taking over `mochy_settings` always pins a native safety strip above your page so nobody can ever be locked out of Modules.

## The page's fields

| field | what it's for |
| --- | --- |
| `replaces` | one name or a list, up to 8. where two modules take the same page, the higher one on the modules page wins |
| `when` | only while one of your settings says so (`"key"`, `"!key"`, `"key=value"`), so people can switch it off. without it, it's on whenever your module is |
| `header` | false leaves mochy's title bar out, for a page that draws its own top |
| `designWidth`, `scale` | [fitting every screen](#modules-scaling) |

in your page's `heading` and `text` blocks, and its `title`, `{title}`, `{subtitle}` and `{count}` are filled in, and so is every part of the route by its name.

## Blocks for what you took over

| type | what it shows | fields |
| --- | --- | --- |
| `cover` | the playlist's, album's or artist's picture | `height` 40–600 (240) · `corner` 0–300 (20) · `shape`: circle |
| `songs` | its songs. a tap plays from that song on. the playing one is lit | `limit` 1–500 (500) · `numbers` (false) · `covers` (true) · `corner` (8). 30 show first, "show more" adds 50 |
| `play`, `shuffle` | play all of it, in order or shuffled | `text` · `filled` |
| `original` | opens mochy's own page in your page's place | `text` · `filled` |

a button only shows when it has something to do: no songs, no play button. `{ "type": "control", "action": "play" }` works too. every other page block works here as well.

your page reads the same data mochy's own page would, the same way, so it's as quick to open. a long playlist turns into rows off the main thread, and the rows come a screenful at a time.

---

<a id="modules-callers"></a>

# Every caller

buttons, boxes, bubble menu items, player menu rows & custom pages - all wired to Mochy

anywhere a module can react to a tap - a player `button`, a tappable `box`, a `menu` bubble item, a top-level `actions` menu row, a page `actionButton`, or a clickable page `card` - you can use **any** of Mochy's sandboxed callers. give one target field per item:

## 1. Playback & app controls (`"action": "…"`)

| category | action names |
| --- | --- |
| **Playback** | `playPause`, `play`, `pause`, `previous` (`prev`), `next`, `shuffle`, `repeat`, `forward` (`forward10`, `seekForward`), `rewind` (`back10`, `seekBack`), `forward30`, `rewind30`, `restart` |
| **Library & song** | `like`, `library` (`addToLibrary`), `download` (`offline`), `pin` (`speedDial`), `radio` (`startRadio`), `share` |
| **Audio & volume** | `volumeUp` (`volUp`), `volumeDown` (`volDown`), `mute`, `equalizer` (`eq`), `audioLab`, `floatingLyrics` (`floating`) |
| **Player views** | `lyrics`, `queue`, `openPlayer` (`expandPlayer`), `close` (`dismiss`), `menu`, `otherMenu` (`more`), `customise` (`customize`), `editor`, `editPlayer`, `rotate`, `fullVideo` (`video`) |
| **Quick navigation** | `artist`, `album`, `home`, `search`, `settings`, `back` |
| **Sheet shortcuts** | `sleepTimer`, `output`, `speed`, `songDetails`, `streamInfo`, `addToPlaylist`, `createPlaylist`, `lyricsProvider`, `lyricsOffset`, `lyricsTranslation`, `lyricsEditor`, `songEdit`, `videoQuality`, `canvasQuality`, `videoPicker`, `devices` |

## 2. Native sheets & modal module pages (`"sheet"` / `"sheetPage"`)

open any native Mochy bottom sheet - or pop open one of your own module pages inside Mochy's native `PopupSheet` (capped at 2 sheets deep):

```
{ "type": "actionButton", "text": "Sleep timer", "sheet": "sleepTimer" }
{ "type": "actionButton", "text": "Quick studio", "sheetPage": "quick-controls" }
{ "type": "button", "sheet": "page:quick-controls" }
```

| sheet name | opens |
| --- | --- |
| `playerMenu` (`more`) | Mochy's full player ••• action menu |
| `sleepTimer` (`sleep`) | Sleep timer sheet |
| `output` (`audioOutput`) | Audio output / Bluetooth / USB DAC switcher |
| `speed` (`tempo`, `pitch`) | Playback speed & pitch sheet |
| `songDetails` (`details`, `about`) | Song details & credits sheet |
| `streamInfo` (`stats`, `codec`) | Live codec, sample rate & stream diagnostics sheet |
| `share` | Rich song share sheet |
| `addToPlaylist` (`playlist`) | Add current song to a playlist |
| `createPlaylist` (`newPlaylist`) | Create a new playlist dialog |
| `lyricsProvider`, `lyricsOffset`, `lyricsTranslation`, `lyricsEditor` | All four lyrics sheets |
| `songEdit` (`editMetadata`) | Edit song metadata sheet |
| `videoQuality`, `canvasQuality`, `videoPicker` | Video resolution, animated cover quality & video picker sheets |
| `devices` (`link`) | Device integration / TV remote sheet |
| `customise`, `editPlayer` | Module customise sheet or Mochy's player style selector |
| `songMenu`, `playlistMenu`, `artistMenu` | Context menu sheet for the current song / subject playlist / subject artist |
| `sheetPage: "<pageId>"` (or `sheet: "page:<pageId>"`) | Renders your own module page inside a native modal bottom sheet |

## 3. Safe app routes (`"route": "…"`)

jump straight to any non-sensitive screen in Mochy (also works in custom `bar` tabs):

| group | allowed routes |
| --- | --- |
| **Browse & library** | `home`, `search_input` (`search`), `library`, `library/songs` (`songs`), `library/playlists` (`playlists`), `library/added`, `library/albums`, `library/artists`, `library/local/added`, `library/local/albums`, `library/local/artists`, `library/local/playlists`, `library/cached/added`, `library/cached/albums`, `library/cached/artists`, `library/cached/playlists`, `library/imported`, `history`, `stats`, `explore`, `mood_and_genres`, `new_release` |
| **Smart playlists** | `auto_playlist/liked` (`liked`), `auto_playlist/downloaded` (`downloaded`), `auto_playlist/uploaded`, `top_playlist/50` (10–500), `cache_playlist/cached` |
| **Entities** | `album/{id}`, `artist/{id}`, `local_playlist/{id}`, `online_playlist/{id}` |
| **Safe settings** | `mochy_settings` (`settings`), `audio_lab`, `equalizer`, `audio_fx`, `audio_stage`, `audio_quality`, `audio_pass`, `crossmix_settings`, `playback_settings`, `now_playing_settings`, `general_settings`, `customisation_settings`, `gesture_settings`, `storage_settings`, `integrations`, `modules`, `module_browser` |

sensitive routes (`youtube_login`, `backup`, `proxy_settings`, `cipher_settings`, `discord`, `scrobble_service`, `experimental_settings`) are always blocked.

## 4. Toggling module fields & safe mochy settings

```
// toggle one of your own module settings ("true" <-> "false")
{ "type": "button", "toggle": "compactMode" }
// or set it to a specific value
{ "type": "actionButton", "text": "Dark preset", "set": { "key": "preset", "value": "dark" } }

// toggle or set any allowlisted safe mochy app setting (cycles choices automatically if value is omitted!)
{ "type": "button", "toggleSetting": "blur" }
{ "type": "actionButton", "text": "Pure black", "toggleSetting": "pureBlack" }
{ "type": "actionButton", "text": "High quality blur", "setSetting": { "key": "blurQuality", "value": "HIGH" } }
```

over 70 allowlisted preference keys across 9 categories (`blur`, `customisation`, `now_playing`, `lyrics`, `canvas`, `video`, `playback`, `behaviour`, `audio_lab`) work here - see the full key-by-key table on [custom Settings pages](#modules-custom-settings). secrets, cookies, proxy, backup and developer flags are strictly unreachable.

## 5. Pages, searches & links

`"page": "my-page"` opens your module page; `"search": "{artist} live"` searches in mochy; `"link": "https://…"` opens an external https URL (checked against SSRF and secret exfiltration before launch).

## 6. Your own sheets (`"openSheet"`)

`"openSheet": "eq"` opens the sheet with that id from your top-level `sheets` over the player, from a button, a tappable box, a header block, a chevron item, or a row your module adds to the ••• other menu. see [sheets, lyrics & queue pages](#modules-player-sheets). a sheet is made of player blocks, so it only opens over the player, not from a page.

---

<a id="modules-floating"></a>

# Floating lyrics & backgrounds

skin the floating lyrics pill over other apps, and paint custom backgrounds behind mochy

both of these sit right at the top level of your `manifest.json` and follow the [stacked looks order](#modules-how) (the highest active look that sets one wins).

## Floating lyrics bubble (`floating`)

restyle mochy's system-overlay floating lyrics pill - its colours, gradient, corners, speech-bubble tail, cover shape, progress bar and real android 12+ window blur. try toggling a few of its fields below:

Gradient pill
Dark solid
Sharp card

Circle cover
Rounded
Square

Tail

**I've been walking down this road**
with the radio on

```
"floating": {
  "bubble": ["#CC161024", "#CC241538"],
  "gradient": "diagonal",
  "ink": "#FFFFFF",
  "waiting": "#99FFFFFF",
  "soft": "#AAFFFFFF",
  "progressColor": "accent",
  "trackColor": "#33FFFFFF",
  "corner": 24,
  "tail": false,
  "border": 1,
  "borderColor": "#33FFFFFF",
  "coverShape": "rounded",
  "coverCorner": 10,
  "opacity": 0.94,
  "blur": 24,
  "fontSize": 15,
  "weight": "semibold",
  "shadow": true,
  "widthScale": 1.1
}
```

| field | what it's for | range & default |
| --- | --- | --- |
| `bubble` (`colors`, `background`, `color`) | one colour or a 2–6 colour gradient; leave out to follow the playing cover | cover art |
| `gradient` | `horizontal`, `vertical`, `diagonal` or `radial` | horizontal |
| `ink` (`textColor`, `active`) | the active lyric line's colour | auto contrast |
| `waiting` (`inactive`), `soft` (`translationColor`) | upcoming/unsung text colour and translation/secondary text colour | auto contrast |
| `progressColor`, `trackColor` | mini progress bar fill and track colours inside the expanded pill | auto |
| `corner` | bubble corner rounding in dp | 0–36 (18) |
| `tail` | speech-bubble tail notch underneath | true |
| `border` (`stroke`), `borderColor` (`strokeColor`) | crisp outline around the bubble | 0.5–4 dp (none) |
| `coverShape`, `coverCorner` | `circle`, `rounded` (`squircle`) or `square`; rounding in dp | circle, 0–32 (14) |
| `opacity` | overall bubble opacity (clamped so it never turns invisible) | 0.45–1 (1) |
| `blur` | real android 12+ system blur behind the floating window (respects mochy's blur setting) | 0–40 dp (0) |
| `fontSize`, `weight` | lyric text size in sp and weight (thin to black) | 11–20 sp, default |
| `shadow`, `widthScale` | elevation shadow toggle; horizontal width multiplier | true, 0.8–1.35 (1) |

## App-wide custom background (`appBackground`)

paint a live background behind mochy's screens (also accepted as top-level `background`). mochy's frosted nav bar, mini player and custom glass automatically capture and blur whatever you draw here!

```
"appBackground": {
  "type": "playingCover",
  "blur": 46,
  "dim": 0.45,
  "opacity": 1,
  "screens": ["home", "library", "mochy_settings"],
  "layers": [
    { "type": "gradient", "colors": ["#33FF5CA8", "#00000000"], "opacity": 0.5 }
  ]
}
```

| field | what it's for | range & default |
| --- | --- | --- |
| `type` (or nested `background`) | any [page background](#modules-pages): `playingCover`, `ambient`, `gradient`, `color`, `image` (with `blur`), or zip `shader` | required |
| `layers` | up to 4 extra background layers stacked on top, each with `opacity` 0.05–1 | none |
| `dim` | black readability veil over everything so text and rows always stay crisp | 0.15–0.92 (0.35) |
| `opacity` | overall opacity of the whole background stack | 0.1–1 (1) |
| `screens` | optional list of up to 24 route names (e.g. `["home", "library", "artist"]`). leave empty to cover every safe screen | all safe screens |

**automatic privacy shield:** app-wide module backgrounds are always switched off on login, youtube sync, backup, proxy, cipher, discord, scrobble, experimental and Modules screens, even if you name them in `screens`.

---

<a id="modules-bubble-and-sheets"></a>

# Bubble menu & native sheets

redesign the player's chevron popup menu and restyle mochy's native bottom sheets

## Custom bubble menu (`menuStyle` / `menu`)

put `menuStyle` (aliases: `menuLook`, `bubbleMenu`) inside a `player` - or top-level `menu` to set a default for all players - to turn the player's chevron popup into a classic stack, wide pills, a frosted card, or a control-center tile grid. tap the buttons below to see each layout:

stack
pill
card
grid

*🌙*Sleep timer

*🔊*Output

*⚡*Speed

*🎛️*Equalizer

*⋯*Other menu

*🎨*Edit player

```
"menuStyle": {
  "layout": "grid",
  "columns": 3,
  "dim": 0.65,
  "backdropBlur": 16,
  "glass": 22,
  "fill": ["#D91C1B24"],
  "activeFill": "accent",
  "ink": "#FFFFFF",
  "labelColor": "#EEFFFFFF",
  "labelFill": "#99121218",
  "corner": 20,
  "stroke": 1,
  "strokeColor": "#2EFFFFFF",
  "size": 48,
  "gap": 12,
  "atBottom": false,
  "showDefaults": true,
  "triggerIcon": "icons/more.png"
}
```

| field | what it's for | range & default |
| --- | --- | --- |
| `layout` (`style`) | `stack` (bubbles beside labels), `pill` (wide rounded rows), `card` (frosted full card), or `grid` (control-center tiles) | `stack` |
| `columns` | columns when `layout` is `grid` | 2–3 (2) |
| `dim`, `backdropBlur` (`blur`) | veil behind the open menu (0–0.92), plus live blur over the player backdrop (0–60 dp; android 10+) | 0.72, 0 |
| `glass` | frosted glass on the menu items themselves (`true` = 24 dp, or 0–60 dp) | none |
| `fill` (`color`), `activeFill` (`active`) | item background colour(s) and highlight colour while a toggle is on | theme default |
| `ink` (`iconColor`), `labelColor`, `labelFill` | icon colour, label text colour, and label pill fill | player ink |
| `corner`, `stroke`, `strokeColor` | item corner rounding (0–60 dp) and optional border (0.5–6 dp) | default, none |
| `size`, `gap` | icon button size (28–64 dp) and spacing between items (4–28 dp) | default, 10 |
| `atBottom` (or `"position": "bottom"`) | anchor the trigger and menu at the bottom corner instead of the top | false |
| `showDefaults` (`defaults`) | hide mochy's built-in lyrics/shuffle/repeat items so only yours show. **safety rule:** **Other menu** and **Edit player** always stay reachable so nobody can get stuck in a broken player | true |
| `triggerIcon` (`icon`) | custom trigger button picture (a player's `menuButton.image` wins if both are set) | mochy's arrow |

## Restyling native bottom sheets (`sheet`)

put top-level `sheet` in your manifest to restyle mochy's native bottom sheets globally (song menus, sleep timer, output switcher, speed, stream info, player action menu, and any `"look": "mochy"` custom sheet):

```
"sheet": {
  "surface": "#EB15151C",
  "rowSurface": "#1FFFFFFF",
  "ink": "#FFFFFF",
  "accent": "accent",
  "corner": 28,
  "rowCorner": 16,
  "dim": 0.62,
  "glass": 20,
  "stroke": 1,
  "strokeColor": "#26FFFFFF"
}
```

| field | what it's for | range & default |
| --- | --- | --- |
| `surface` (`background`) | main sheet panel colour (alpha clamped to ≥ 86% so text always stays legible) | theme default |
| `rowSurface` (`row`, `card`) | fill behind option rows and cards inside the sheet | theme default |
| `ink` (`textColor`), `accent` | text/icon colour and active highlight colour | theme default |
| `corner`, `rowCorner` | top sheet rounding (0–48 dp) and inner row rounding (0–32 dp) | default |
| `dim`, `glass` | scrim darkness behind the sheet (0.2–0.85) and optional blur radius (0–48 dp) | default, none |
| `stroke`, `strokeColor` | optional crisp border around the sheet surface (0.5–4 dp) | none |

## Quick cheat sheet: the three "sheet" features

"sheet"**Restyle native sheets**

top-level style object on this page. recolours mochy's built-in bottom sheets globally.

"sheets" + "openSheet"**Build your own player sheets**

top-level map of player-block sheets popped over any player ([sheets, lyrics & queue pages](#modules-player-sheets)).

"sheetPage"**Open a page as a sheet**

caller that shows any of your [custom pages](#modules-pages) inside mochy's modal sheet (up to 2 deep).

---

<a id="modules-recreate-app"></a>

# Recreate the whole app

step-by-step guide to rebuilding Home, Library, Artist, Playlist, Settings, Nav Bar, Player, Floating Lyrics & Sheets as one module

with custom takeovers, live media blocks, interactive settings blocks, and [every caller](#modules-callers), a single `.mochyymodule.zip` can replace virtually the entire mochy interface while staying 100% [sandboxed](#modules-sandbox) and safe to switch off anytime.

[**Media & live blocks**nowPlaying, songs, albums, artists, speedDial, artistBanner, lyrics](#modules-page-blocks)
[**Custom Settings pages**settingsSearch, settingsCategories, and 70+ safe appSetting keys](#modules-custom-settings)
[**Floating lyrics & backgrounds**bubble gradients, cover shapes, and app-wide backdrops](#modules-floating)
[**Bubble menu & native sheets**stack, pill, card or grid player menus + global sheet styling](#modules-bubble-and-sheets)
[**Sheets, lyrics & queue pages**custom `openSheet` modals and full-screen lyrics/queue views](#modules-player-sheets)
[**Taking over pages**replace Home, Search, Library, Artist, Album, Playlist or Settings](#modules-takeover)

## Folder layout

```
my-app-theme/
├── manifest.json
├── icon.png
├── banner.webp
├── fonts/
│   └── Display.ttf
├── icons/
│   ├── home.png
│   ├── library.png
│   ├── settings.png
│   └── more.png
└── shaders/
    └── bg.agsl
```

## Complete blueprint (`manifest.json`)

copy this template, swap in your colours/assets, zip the folder as `my-app-theme.mochyymodule.zip`, and add it under **Settings → Modules → Add from a file**:

```
{
  "id": "studio-os",
  "name": "Studio OS",
  "version": "1.0.0",
  "author": "You",
  "description": "Complete custom interface for Mochy Music",
  "look": {
    "accentColor": "#FF6B9D",
    "blur": "true",
    "enableProgressiveBlur": "true",
    "blurStrengthPx": "28",
    "thumbnailCornerRadius": "18"
  },
  "appBackground": {
    "type": "playingCover",
    "blur": 50,
    "dim": 0.55
  },
  "floating": {
    "bubble": ["#CC161420", "#CC261830"],
    "gradient": "diagonal",
    "corner": 24,
    "tail": false,
    "blur": 24,
    "coverShape": "rounded",
    "coverCorner": 10
  },
  "sheet": {
    "surface": "#EB14141B",
    "rowSurface": "#1CFFFFFF",
    "corner": 28,
    "rowCorner": 16,
    "stroke": 1,
    "strokeColor": "#22FFFFFF"
  },
  "bar": {
    "tabs": [
      { "tab": "home", "label": "Home" },
      { "tab": "search", "label": "Search" },
      { "tab": "library", "label": "Library" },
      { "route": "history", "label": "History" },
      { "tab": "settings", "label": "Settings" }
    ],
    "labels": "selected",
    "indicator": { "type": "pill", "color": "#2AFFFFFF" },
    "glass": true
  },
  "settings": [
    { "key": "libTab", "label": "Library tab", "default": "playlists",
      "options": [
        { "value": "playlists", "label": "Playlists" },
        { "value": "songs", "label": "Songs" },
        { "value": "albums", "label": "Albums" },
        { "value": "artists", "label": "Artists" }
      ] }
  ],
  "player": {
    "name": "Studio Player",
    "background": { "type": "coverBlur", "blur": 48, "dim": 0.35 },
    "menuStyle": { "layout": "grid", "columns": 3, "backdropBlur": 18, "glass": 22 },
    "menu": [
      { "title": "Sleep timer", "sheet": "sleepTimer" },
      { "title": "Output", "sheet": "output" },
      { "title": "Speed", "sheet": "speed" },
      { "title": "Add to playlist", "sheet": "addToPlaylist" },
      { "title": "Quick sheet", "sheetPage": "quick-hub", "accent": "accent" },
      { "title": "Equalizer", "route": "equalizer" }
    ],
    "blocks": [
      { "type": "space", "grow": true },
      { "type": "cover", "size": 0.78, "corner": 28, "shadow": true, "media": ["auto"] },
      { "type": "space", "size": 16 },
      { "type": "title", "size": 24, "weight": "bold" },
      { "type": "artist", "size": 15, "color": "inkSoft" },
      { "type": "space", "size": 14 },
      { "type": "lyrics", "style": "flow", "height": 150, "size": 17, "blur": 3,
        "edgeFade": true, "sweep": true, "translation": true, "seek": true },
      { "type": "space", "size": 12 },
      { "type": "progress", "style": "pill" },
      { "type": "controls", "size": 56 },
      { "type": "row", "gap": 14, "blocks": [
        { "type": "space", "grow": true },
        { "type": "button", "action": "like" },
        { "type": "button", "sheet": "output" },
        { "type": "button", "action": "queue" },
        { "type": "button", "sheetPage": "quick-hub" },
        { "type": "space", "grow": true }
      ] },
      { "type": "space", "grow": true }
    ]
  },
  "pages": [
    {
      "id": "home-ui",
      "title": "Home",
      "replaces": ["home"],
      "header": false,
      "background": { "type": "playingCover", "blur": 52, "dim": 0.55 },
      "blocks": [
        { "type": "heading", "text": "Listen Now" },
        { "type": "searchBar", "glass": 20, "placeholder": "Search songs, artists, albums" },
        { "type": "nowPlaying", "glass": 24, "showControls": true, "showLyrics": true },
        { "type": "stats", "glass": 18 },
        { "type": "heading", "text": "Speed Dial" },
        { "type": "speedDial", "layout": "grid", "columns": 3, "limit": 9 },
        { "type": "heading", "text": "Jump back in" },
        { "type": "songs", "source": "recent", "layout": "row", "limit": 12 },
        { "type": "heading", "text": "Your playlists" },
        { "type": "playlists", "source": "all", "layout": "row", "limit": 12 },
        { "type": "row", "gap": 10, "blocks": [
          { "type": "actionButton", "text": "Audio Lab", "route": "audio_lab", "glass": 18 },
          { "type": "actionButton", "text": "Quick Hub", "sheetPage": "quick-hub", "glass": 18 }
        ] }
      ]
    },
    {
      "id": "library-ui",
      "title": "Library",
      "replaces": ["library"],
      "header": false,
      "background": { "type": "ambient", "dim": 0.35 },
      "blocks": [
        { "type": "heading", "text": "Library" },
        { "type": "tabs", "setting": "libTab", "glass": 20, "items": [
          { "value": "playlists", "label": "Playlists" },
          { "value": "songs", "label": "Songs" },
          { "value": "albums", "label": "Albums" },
          { "value": "artists", "label": "Artists" }
        ] },
        { "type": "actionButton", "text": "New playlist", "sheet": "createPlaylist", "when": "libTab=playlists" },
        { "type": "playlists", "source": "all", "layout": "grid", "columns": 2, "when": "libTab=playlists" },
        { "type": "songs", "source": "library", "searchable": true, "showMenu": true, "when": "libTab=songs" },
        { "type": "albums", "source": "library", "layout": "grid", "columns": 2, "when": "libTab=albums" },
        { "type": "artists", "source": "library", "layout": "grid", "columns": 3, "when": "libTab=artists" }
      ]
    },
    {
      "id": "artist-ui",
      "title": "{title}",
      "replaces": ["artist"],
      "header": false,
      "background": { "type": "subjectCover", "blur": 50, "dim": 0.55 },
      "blocks": [
        { "type": "artistBanner", "height": 340, "edgeBlur": true, "motion": true, "showAvatar": true, "showLogo": true, "showStats": true, "showActions": true },
        { "type": "bio", "maxLines": 4, "expandable": true },
        { "type": "heading", "text": "Top songs" },
        { "type": "songs", "source": "subject", "numbers": true, "showMenu": true },
        { "type": "heading", "text": "Albums" },
        { "type": "albums", "source": "subject", "layout": "row" },
        { "type": "heading", "text": "Playlists" },
        { "type": "playlists", "source": "subject", "layout": "row" },
        { "type": "heading", "text": "Similar artists" },
        { "type": "artists", "source": "subject", "layout": "row" },
        { "type": "original", "text": "Open Mochy's artist page", "filled": false }
      ]
    },
    {
      "id": "playlist-ui",
      "title": "{title}",
      "replaces": ["playlist", "album"],
      "header": false,
      "background": { "type": "subjectCover", "blur": 44, "dim": 0.5 },
      "blocks": [
        { "type": "cover", "height": 250, "corner": 24 },
        { "type": "heading", "text": "{title}" },
        { "type": "text", "text": "{subtitle}" },
        { "type": "row", "gap": 10, "blocks": [
          { "type": "play" },
          { "type": "shuffle", "filled": false }
        ] },
        { "type": "songs", "source": "subject", "searchable": true, "numbers": true, "showMenu": true },
        { "type": "original", "text": "Open Mochy's page", "filled": false }
      ]
    },
    {
      "id": "settings-ui",
      "title": "Settings",
      "replaces": ["mochy_settings"],
      "header": false,
      "background": { "type": "ambient", "dim": 0.4 },
      "blocks": [
        { "type": "heading", "text": "Settings" },
        { "type": "settingsSearch", "glass": 20 },
        { "type": "heading", "text": "Quick toggles" },
        { "type": "appSetting", "key": "blur", "glass": 18 },
        { "type": "appSetting", "key": "pureBlack", "glass": 18 },
        { "type": "appSetting", "key": "floatingLyrics", "glass": 18 },
        { "type": "appSetting", "key": "skipSilence", "glass": 18 },
        { "type": "heading", "text": "All settings" },
        { "type": "settingsCategories", "layout": "grid", "columns": 2, "glass": 18 },
        { "type": "heading", "text": "Blur & glass" },
        { "type": "appSetting", "category": "blur", "glass": 18 },
        { "type": "heading", "text": "Playback" },
        { "type": "appSetting", "category": "playback", "glass": 18 },
        { "type": "heading", "text": "Module pages" },
        { "type": "moduleSettingsPages" }
      ]
    },
    {
      "id": "quick-hub",
      "title": "Quick Hub",
      "blocks": [
        { "type": "nowPlaying", "showControls": true, "showLyrics": true },
        { "type": "lyrics", "height": 180, "blur": 2.5, "sweep": true, "seek": true },
        { "type": "row", "gap": 10, "blocks": [
          { "type": "actionButton", "text": "Sleep timer", "sheet": "sleepTimer" },
          { "type": "actionButton", "text": "Output", "sheet": "output" }
        ] },
        { "type": "row", "gap": 10, "blocks": [
          { "type": "actionButton", "text": "Speed", "sheet": "speed", "filled": false },
          { "type": "actionButton", "text": "Stream info", "sheet": "streamInfo", "filled": false }
        ] },
        { "type": "appSetting", "key": "floatingLyrics" },
        { "type": "appSetting", "key": "blur" }
      ]
    }
  ]
}
```

**packaging tip:** zip the contents so `manifest.json` sits at the root of the archive (or one folder deep), and name the file `something.mochyymodule.zip` so both manual imports and GitHub release auto-updates recognize it immediately.

---

<a id="modules-theme"></a>

# Whole-app theme

corners, colours, outlines, taps, motion, covers, the whole screen and the startup, from one block

a player, a nav bar or a page restyles one part of mochy. `theme` restyles all the rest: every screen mochy draws itself, the settings, search, library, the menus, the mini player and the style picker. it doesn't touch mochy's other player styles: someone who picks the flagship under your theme still gets the flagship as it is.

```
"theme": {
  "corners": "square",
  "outline": 2,
  "colors": {
    "background": "#000000", "surface": "#000000",
    "ink": "#7ADFA0", "muted": "#3C7A55",
    "accent": "#7ADFA0", "line": "#7ADFA0", "press": "#DFF7E8"
  },
  "press": "flicker",
  "motion": { "style": "flicker", "when": "flicker" },
  "cover": { "shader": "shaders/cover.agsl", "uniforms": { "pitch": "$lineGap", "fill": 0.62 } },
  "screen": [ { "shader": "shaders/screen.agsl", "when": "screen", "uniforms": { "curve": "$curve" } } ],
  "startup": {
    "when": "boot", "shader": "shaders/boot.agsl",
    "power": 900, "type": 22, "hold": 650, "cursor": true,
    "lines": ["MOCHY 128K", "(C)2026 MOCHY MUSIC", "", "Ready"]
  }
}
```

| field | what it does | default |
| --- | --- | --- |
| `corners` | `"square"` turns every corner in mochy's own screens square, circles included: buttons, cards, chips, switches, covers, the nav bar, the mini player and the player sheet as it opens. `"mochy"` keeps them | mochy |
| `colors` | laid over mochy's dark colours. `background` the paper behind everything, `surface` cards and sheets, `ink` words and icons, `muted` the quieter words, `accent` what's lit, `line` outlines, `press` a tap's flash. each one is `"#RRGGBB"` or `"$key|#fallback"` from a setting; any you leave out stays mochy's |  |
| `outline` | 0–4 dp. above 0, switches, chips, the settings cards, the nav bar's lit tab, the bars' edges and the style picker's buttons are drawn as a line in `line` instead of filled | 0 |
| `press` | `"flicker"`: a tap flashes a square in `press` that catches, drops and flickers out like an old screen. `"mochy"` keeps the soft highlight | mochy |
| `motion` | `"flicker"` or `"glitch"` (or `{ "style": "glitch", "fps": 12, "when": "key" }`): zero-scroll low-fps stepped transitions with broken-tube dropouts, horizontal sync tears and glitch bands on navigation, player overlays, menus and sheets. `"mochy"` keeps the slides and springs | mochy |
| `topBar` | `"hidden"` (or `"hideTopBar": true`) hides mochy's top app bar and screen title bars | mochy |
| `blur` | `false` disables frosted glass, progressive blur, element blur, cover blur and backdrop blur everywhere so pure outlines stay crisp | true |
| `coverTint` | `false` (or `"tint": false`) turns off cover-extracted background gradients on playlists, albums, artists, home cards and home glow | true |
| `lyrics` | `"terminal"` (or `{ "style": "terminal", "header": "LYRICS://TTY0", "prompt": "> ", "timestamps": true, "cursor": true, "transport": true, "when": "key" }`) renders the lyrics page as a pure-outline terminal readout with tap-to-seek; player `lyrics` blocks also support `"style": "terminal"` | mochy |
| `queue` | `"tree"` (or `{ "style": "tree", "header": "QUEUE://TREE", "collapsible": true, "reorder": true, "remove": true, "when": "key" }`) renders the queue as a functional ASCII tree; player `queue` blocks also support `"style": "tree"` | mochy |
| `detailLayout` | `"terminal"` (framed side-by-side header box + pure-outline actions) or `"compact"` for playlist and album screens | mochy |
| `dropdown` | `"outlined"` (or `{ "style": "outlined", "chevron": "[v]", "chevronOpen": "[^]", "when": "key" }`; also active whenever `outline > 0`) styles dropdown menus and chevrons across all pages with pure outlines and zero grey | mochy |
| `cover` | a shader over every cover mochy draws: lists, home, the hero, library, search, playlists, albums, artist pages and their moving covers, and the mini player while another style draws the open player |  |
| `screen` | a shader over the whole screen, the player included |  |
| `startup` | what plays on a cold start in place of mochy's flying logo, below |  |

`press` and `motion` take a word, or `{ "style": "flicker", "when": "key" }` so one of your [settings](#modules-settings) can switch them off. `cover` and `screen` take one shader, or a list where the first whose `when` holds is used. only one theme is on at a time: the highest look on the modules page that has one, like the font and the glass ([stacking several looks](#modules-how)).

the theme doesn't turn blur off by itself. if your theme has no glass, put `"blur": "false"` and `"elementBlur": "false"` in your [look](#modules-look), and the user's own blur comes back when your module goes off.

## The cover and screen shaders

both are [agsl](#modules-player-shaders) files from your zip that read what's under them as `content`. mochy fills these in; anything else is yours, from `uniforms`:

| uniform | what it holds |
| --- | --- |
| `uniform shader content` | the cover (video and all), or the whole app |
| `float2 size`, `float density` | its size in pixels, and pixels per dp |
| `layout(color) half4 ink`, `paper` | your `ink` and `background` colours |
| `float time` | screen only: seconds, about 30 steps a second, only while the app is on screen. leave it out and the screen shader only runs when something changes |

a uniform can follow one of your settings: `"curve": "$curve"` reads the setting as a number, a toggle as 1 or 0. so a slider on your module's page bends the screen straight away.

```
// every cover as thin lines in the ink colour, brighter parts drawn wider
uniform shader content;
uniform float2 size;
uniform float density;
layout(color) uniform half4 ink;
layout(color) uniform half4 paper;
uniform float pitch;

half4 main(float2 p) {
    half4 c = content.eval(p);
    float lum = dot(float3(c.rgb), float3(0.2126, 0.7152, 0.0722));
    float gap = max(2.0, pitch * density);
    float d = abs(fract(p.y / gap) - 0.5) * 2.0;
    float line = 1.0 - smoothstep(0.5, 0.6, d);
    return half4(mix(paper.rgb, ink.rgb, half(lum * line)) * c.a, c.a);
}
```

keep the screen shader light: it runs over every pixel of the phone each time anything on screen changes. a few reads of `content` per pixel is fine. your words still land where the user taps, so keep any bend small. both need android 13; older phones keep plain covers and a plain screen, and everything else in the theme still works.

## The startup

once your theme has been on, the next cold start from the launcher holds the splash's black until your theme has loaded, so mochy's own look never flashes first. with a `startup`, it then plays:

1. your `shader` for `power` ms (0–2500), with `progress` going 0 to 1, plus `time`, `size`, `density`, `ink` and `paper`. it keeps drawing behind the words after that.
2. your `lines` (up to 12, 48 letters each) typed one letter every `type` ms (4–120) in your font and ink, with a block cursor when `cursor` is on. an empty line is a gap.
3. a pause of `hold` ms, then it flickers out to the app.

a tap skips to the end, and `when` lets a setting turn it off. it's never longer than about 5 seconds, and the app loads underneath while it plays.

## Where the theme reaches

- **everywhere mochy draws:** corners, colours, taps, page motion, settings cards, chips and switches.
- **your own parts** (a [nav bar](#modules-navbar), a [mini player](#modules-mini), a [player](#modules-player)) are yours: they keep what you give them. a nav bar's lit tab can be an outline with `"indicator": { "type": "pill", "corner": 0, "stroke": 2 }`, and a player's `cover` block can run your cover shader too with `"effect": { "shader": "shaders/cover.agsl" }`, its video included.
- **not reached:** mochy's other player styles, recap and share cards, the tv screens, and android's own popups. pictures inside your blocks stay as you drew them.

---

<a id="modules-theme-example"></a>

# Example: RetroCRT

the whole app on an old green phosphor screen

RetroCRT is the first module built on the [whole-app theme](#modules-theme). it lives in its own project next to mochy (`custommodule/retrocrt`), and `./build.sh` packs it as `retrocrt.mochyymodule.zip`. add it under **Settings → Modules → Add from a file**.

```
retrocrt/
├── build.sh          draws the art, zips module/
├── make_font.py      vt323 redrawn as scanlines
├── make_art.py       pixel icons, icon and banner
└── module/
    ├── manifest.json
    ├── fonts/        RetroScanline.ttf, RetroScanlineBold.ttf, OFL.txt
    ├── images/       tab-*.png, play, pause, next, previous, heart
    └── shaders/      cover.agsl, screen.agsl, boot.agsl
```

## What each part uses

| you see | it comes from |
| --- | --- |
| square everything, black paper, soft mint-green words | `theme.corners` and `theme.colors` |
| green outlines instead of pills | `theme.outline: 2` |
| no blur anywhere | `look`: `blur`, `elementBlur` and `enableProgressiveBlur` set to false |
| covers as green lines, moving ones too | `theme.cover` with `shaders/cover.agsl` |
| green phosphor, scanlines, curve, fringe, rolling bar | `theme.screen` with `shaders/screen.agsl`, its uniforms following the Screen effect settings |
| taps flash, pages and the player flicker on | `theme.press` and `theme.motion`, both behind the Flicker setting |
| the tube warming up and typing its boot lines | `theme.startup` with `shaders/boot.agsl`, behind the Boot screen setting |
| letters made of thin bars, everywhere | [`font`](#modules-fonts) with `"scope": "app"` |
| the framed cover, square PLAY / previous / next, the blinking cursor | its [player](#modules-player): `box` blocks with `stroke` and `corner: 0`, a `cover` with `effect`, [keyframes](#modules-player-keyframes) for the flicker and blink |
| pixel tabs with a square round the lit one | its [nav bar](#modules-navbar) with an outlined `indicator` |
| its own row in the mini player | [`mini`](#modules-mini) with pixel play, pause and next |

## Its settings

| setting | what it changes |
| --- | --- |
| Screen effect | the whole screen shader on or off |
| Green phosphor screen | the `phosphor` uniform: everything green, or the app's own colours behind the scanlines |
| Tube curve, Colour fringe | sliders feeding `curve` and `fringe` |
| Rolling bar | the `roll` uniform; the shader declares `time`, so the screen keeps ticking about 30 times a second |
| Flicker | the `when` on `press` and `motion` |
| Boot screen | the `when` on `startup` |
| Cover line spacing | `"pitch": "$lineGap"` on the cover shader |

## The font

`make_font.py` takes [VT323](https://fonts.google.com/specimen/VT323), samples each row of its pixel grid, and draws every row as one thin bar with a dark gap under it, so the letters look like a crt seen up close. VT323 is under the SIL Open Font License, so the scanline cut is too, renamed RetroCRT Scanline, with the licence in the zip.

the shaders need android 13. older phones still get the square corners, the colours, the outlines, the flicker, the font, the player and the typed boot lines.

---

<a id="modules-interface-example"></a>

# Example: Liquid Glass

a real bar and a settings page, start to finish

**Liquid Glass** is the bar i made for mochy, and it's a module like any other: it lives in its own project (`mochy-liquid-glass`), not in the app. it uses an icon, a banner, a glass with settings that change it, a page in settings and a menu row. here's all of it.

## The project

```
mochy-liquid-glass/
├── module/                    // exactly what goes in the zip
│   ├── manifest.json
│   ├── glass.agsl             // the bar's shader
│   ├── icon.png
│   └── banner.webp
├── tools/
│   └── draw_art.py            // draws the icon and banner (optional)
├── build.sh                   // checks the manifest and zips module/
└── README.md
```

```
#!/bin/sh
# build.sh: packs module/ into build/liquid-glass.zip
set -e
cd "$(dirname "$0")"
python3 -c "import json; json.load(open('module/manifest.json'))"
rm -rf build && mkdir -p build
cd module
zip -q -X -r ../build/liquid-glass.zip manifest.json glass.agsl icon.png banner.webp
echo "built build/liquid-glass.zip"
```

to publish it so people get updates, rename the zip to `liquid-glass.mochyymodule.zip` and attach it to a github release ([publishing](#modules-github)).

## manifest.json

```
{
  "id": "liquid-glass",
  "name": "Liquid Glass",
  "version": "1.0",
  "description": "Turns the nav bar and the mini player into glass that bends what's under it",
  "author": "Mochy",
  "icon": "icon.png",
  "banner": "banner.webp",
  "glass": {
    "shader": "glass.agsl", "blur": 7, "margin": 22,
    "uniforms": { "tintAlpha": 0.42, "bevel": 18, "strength": 14, "spread": 0, "saturation": 1.35, "rimAlpha": 0.55, "sheen": 0.1 }
  },
  "settings": [
    { "key": "style", "label": "Glass", "type": "select", "default": "liquid", "options": [
      { "value": "liquid", "label": "Liquid glass", "description": "A light tint, with a lens along the edges.",
        "glass": { "blur": 7, "uniforms": { "tintAlpha": 0.42, "bevel": 18, "strength": 14, "saturation": 1.35, "rimAlpha": 0.55 } } },
      { "value": "clear", "label": "Clear glass", "description": "Almost no tint, lovely over bright covers.",
        "glass": { "blur": 2.5, "uniforms": { "tintAlpha": 0.16, "bevel": 22, "strength": 18, "saturation": 1.2, "rimAlpha": 0.7 } } },
      { "value": "frost", "label": "Mochy's frost", "description": "The usual frosted bars, keeping the rest of this look.",
        "look": { "bottomBar": "FROSTED" } }
    ] },
    { "key": "fringe", "label": "Colour fringe", "type": "toggle", "default": "true",
      "description": "A thin rainbow where the rim bends light. Left out on Low blur quality.", "glass": { "uniforms": { "spread": 0.06 } } },
    { "key": "softCovers", "label": "Softer covers", "type": "toggle", "default": "false",
      "description": "Rounder cover corners, to match the glass.", "look": { "thumbnailCornerRadius": "22" } }
  ],
  "pages": [
    { "id": "glass", "title": "Liquid Glass", "subtitle": "How your glass looks", "inSettings": true, "blocks": [
      { "type": "image", "image": "banner.webp", "height": 150 },
      { "type": "heading", "text": "Your glass" },
      { "type": "text", "text": "Pick how the nav bar and the mini player look. Turn the module off and your frosted glass comes back." },
      { "type": "setting", "key": "style" },
      { "type": "setting", "key": "fringe" },
      { "type": "setting", "key": "softCovers" }
    ] }
  ],
  "actions": [
    { "title": "Find the lyrics on Genius", "link": "https://genius.com/search?q={artist}%20{title}" }
  ]
}
```

## glass.agsl, explained

the whole trick of liquid glass is a **lens at the rim**: in the middle of the bar the glass is flat and you see straight through, but near the edge it reads from a little further out, the way a rounded pane bends light. then a tint, a lit rim and a soft sheen.

```
uniform shader content;
uniform float2 size;
uniform float margin;
uniform float radius;
uniform float density;
uniform float quality;
layout(color) uniform half4 chrome;

uniform float tintAlpha;
uniform float bevel;
uniform float strength;
uniform float spread;
uniform float saturation;
uniform float rimAlpha;
uniform float sheen;

float roundedBox(float2 p, float2 b, float r) {
    float2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

half4 main(float2 p) {
    float2 c = size * 0.5;
    float2 box = c - margin;
    float r = min(radius, min(box.x, box.y));
    float2 local = p - c;
    float d = roundedBox(local, box, r);
    // past the bar's edge: mochy clips it away, it only had to be there to be read
    if (d > 0.0) { return content.eval(p); }

    // 1. the lens: flat in the middle, bending more toward the rim
    float bev = max(bevel * density, 1.0);
    float t = clamp(1.0 + d / bev, 0.0, 1.0);
    float bend = 1.0 - sqrt(1.0 - t * t);
    float2 n = float2(
        roundedBox(local + float2(1.0, 0.0), box, r) - roundedBox(local - float2(1.0, 0.0), box, r),
        roundedBox(local + float2(0.0, 1.0), box, r) - roundedBox(local - float2(0.0, 1.0), box, r));
    n = n / max(length(n), 0.0001);
    float2 offset = n * bend * strength * density;

    // 2. a thin colour fringe where it bends, only on high quality since it reads three times
    float4 color;
    if (quality > 0.5 && spread > 0.0 && bend > 0.001) {
        float4 red = float4(content.eval(p + offset * (1.0 + spread)));
        float4 mid = float4(content.eval(p + offset));
        float4 blue = float4(content.eval(p + offset * (1.0 - spread)));
        color = float4(red.r, mid.g, blue.b, mid.a);
    } else {
        color = float4(content.eval(p + offset));
    }

    // 3. a little richer, the way light through glass looks
    float luma = dot(color.rgb, float3(0.2126, 0.7152, 0.0722));
    color.rgb = mix(float3(luma), color.rgb, saturation);

    // 4. mochy's bar colour as the tint, a bit deeper with pure black on
    float4 tint = float4(chrome);
    float deeper = (tint.r + tint.g + tint.b) < 0.01 ? 0.15 : 0.0;
    color.rgb = mix(color.rgb, tint.rgb * color.a, clamp(tintAlpha + deeper, 0.0, 0.95));

    // 5. the lit rim, brightest facing the top left, and a soft sheen from the top
    float edge = 1.0 - smoothstep(0.0, 1.4 * density, -d);
    float facing = clamp(dot(n, normalize(float2(-1.0, -1.2))) * 0.5 + 0.5, 0.0, 1.0);
    float lit = clamp(edge * rimAlpha * mix(0.3, 1.0, facing), 0.0, 1.0);
    float down = (local.y + box.y) / max(box.y * 2.0, 1.0);
    float glow = sheen * (1.0 - smoothstep(0.0, 0.45, down));
    color.rgb = mix(color.rgb, float3(color.a), lit) + glow * color.a;
    return half4(color);
}
```

## How the settings drive it

- **glass** picks a set of uniforms (and a blur): liquid, clear, or `"bottomBar": "FROSTED"` to give the bars back to mochy's frost while keeping the rest of the look.
- **colour fringe** is a toggle that sets `spread` while it's on. the shader skips it on low blur quality.
- **softer covers** is a plain look setting riding along.
- the **page** sits in mochy's settings with those three on it, so people never have to find the module's page.

## Trying a change

edit `glass.agsl`, run `./build.sh` and add the zip again: adding a zip with the same id updates the module and keeps its switch and settings. liquid glass runs natively on android 13+ and automatically runs on **android 10–12 (including android 11)** through mochy's opengl es 3.0 + dual-kawase fallback with no changes needed to `glass.agsl`; add an optional `"fallback": { "tint": "#B812141A", "rim": "#44FFFFFF", "sheen": 0.12 }` inside `"glass"` if you also want a custom static look on android 7–9. if the shader doesn't compile, the bars stay frosted and the module's page says why under **module info**. want each bar different? declare `uniform float kind;` and branch on it ([your own glass](#modules-glass)).

---
