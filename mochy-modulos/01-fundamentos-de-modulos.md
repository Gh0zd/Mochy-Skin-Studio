<!-- Tipos, ciclo de vida, primer módulo, archivos, manifest, shelves, icono, settings, updates, GitHub, looks, fuentes, Android -->

# Índice de este archivo

- Modules (`#modules-types`)
- How modules work (`#modules-how`)
- Your first module (`#modules-first`)
- File structure (`#modules-files`)
- manifest.json (`#modules-manifest`)
- Shelves & rows (`#modules-shelves`)
- Icon & banner (`#modules-art`)
- Settings (`#modules-settings`)
- Adding & updating (`#modules-install`)
- Publishing on GitHub (`#modules-github`)
- Looks (`#modules-look`)
- Fonts (`#modules-fonts`)
- Android versions (`#modules-compat`)

---

<a id="modules-types"></a>

# Modules

what they are, and every kind you can make

ok so this is my favourite part of mochy. a **module** adds something to the app without you waiting for me to ship an update. most of the time it's just a folder with a `manifest.json` in it (a small text file that says what you want), zipped up. mochy reads it and builds everything with its own parts, so your thing looks and feels like it was always in the app.

there are a few kinds, and one module can be any mix of them. tap one to jump to its page, each has a full example you can copy:

[**🎨 A look**changes mochy's own settings: player style, accent colour, cover corners, pure black, blur and more. stack several looks at once.](#modules-look)
[**📱 A player**a whole now playing screen of your own: blocks, frosted panels, svg shapes, keyframes, states, custom lyrics, sheets, your own lyrics & queue pages, shaders.](#modules-player)
[**🫧 Glass, bar & mini**your own agsl glass shader (like liquid glass), custom nav bar tabs, and a custom mini player pill.](#modules-glass)
[**📄 Pages & takeovers**custom pages, live songs/playlists/artist banners, custom Settings screens, or replacing almost any screen in mochy.](#modules-pages)
[**✨ Floating, menus & sheets**skin the floating lyrics pill, paint app-wide backgrounds, restyle native bottom sheets, or turn the bubble menu into a grid or card.](#modules-floating)
[**🎛️ Audio effects**effects for the mixer: liveprog eel2 scripts with knobs and presets, or signed native code for heavy dsp.](#modules-audio)
[**🎵 Songs**a source mochy plays from. you answer search and stream, mochy plays it with every audio lab effect still on.](#modules-web)
[**💬 Lyrics**a lyrics provider: line by line, word by word, duets and background vocals.](#modules-lyrics)
[**ℹ️ Song info**a metadata provider: genre, release date, writers, producers, the label and what the song is about, shown in about song and module players.](#modules-metadata)
[**📜 Scripts**javascript for JS Modules: songs, lyrics or song info from a script, no server needed.](#modules-js)
[**📦 Packs**a `.mochypck` with kotlin code inside: a whole catalog, streams, lyrics, covers, canvas and song info in one file.](#packs)

every module can also have an [icon and a banner](#modules-art), [settings](#modules-settings) people change on its page, and an [update button](#modules-install) that shows up by itself when you publish a new version.

## Where you see them

![The modules page](images/app-modules2.webp)123

1. **look modules** are the ones that only change how mochy looks: looks, players, bars, pages.
2. **JS & source modules** bring songs, lyrics or song info.
3. **drag a row by its lines** to reorder, **swipe it left** to delete. the order is the order songs, lyrics and song info are asked in. tap a row to open the module's own page.

each row shows the icon, the name, a dot for how it's doing (green is on, grey is off, amber means it needs something), what it adds and its version. when a newer version is out, a white **update** pill shows up on the row too.

## Which kind should i make?

| you want to… | make a… | needs a server? | who can make it |
| --- | --- | --- | --- |
| change mochy's settings in one go | [**look**](#modules-look): a zip, or a link to a manifest.json | no | anyone |
| your own now playing screen, sheets, lyrics & queue pages | [**player**](#modules-player) & [**sheets**](#modules-player-sheets) in a zip | no | anyone |
| your own nav bar, mini player or liquid glass | [**glass**](#modules-glass), [**bar**](#modules-navbar) & [**mini**](#modules-mini) in a zip | no | anyone |
| skin floating lyrics, bubble menus, native sheets or app backgrounds | [**floating & backgrounds**](#modules-floating) / [**menus & sheets**](#modules-bubble-and-sheets) | no | anyone |
| custom pages, settings hubs, or replacing home/library/artist | [**pages**](#modules-pages), [**live blocks**](#modules-page-blocks) & [**takeovers**](#modules-takeover) | no | anyone |
| songs from a service | [**song source**](#modules-web): a small http service | yes | anyone |
| lyrics from a service | [**lyrics provider**](#modules-lyrics): the same, answering `/lyrics` | yes | anyone |
| song info from a service | [**song info provider**](#modules-metadata): answering `/metadata` | yes | anyone |
| effects in the mixer | [**audio effects**](#modules-audio): liveprog scripts in a zip | no | anyone (native code: only me) |
| any of those three from javascript | [**script**](#modules-js) for JS Modules | no | anyone |
| add another monochrome server | not a module: monochrome's page → servers | no | anyone |
| code that runs inside mochy | [**zip with its own code**](#modules-zip) | no | only me (it has to be signed with mochy's key) |
| a whole catalog, streams, lyrics or covers in kotlin | [**pack**](#packs): a `.mochypck` made with [mochypck](#packs-make) | no | anyone (mochy asks before adding a community pack) |

## Why it's safe

nothing from a look, a player, a page, a web module or a plain zip runs inside mochy as code. they only hand back json, stream links and look values, and mochy draws everything with its own parts. that's why anyone can make one and nobody has to trust it with the app.

the only exceptions: code modules (see [ZIP security and review](#modules-zip)), JS Modules scripts (sandboxed inside that module, no access to your phone or the app, only the internet through mochy), shaders, which run on the gpu and can only paint pixels, and [packs](#packs), which mochy checks byte by byte and only adds a community one after you say yes.

---

<a id="modules-how"></a>

# How modules work

what mochy does with yours, from adding it to removing it

before you build anything, here's the whole life of a module, so nothing surprises you later.

1. add ita link, a zip or github

*→*

2. mochy checks itshows what it adds

*→*

3. it sits there, off

*→*

4. you flip enable

*→*

5. it's live

*→*

6. updatewhen you publish

*→*

7. removegives everything back

## 1 and 2: adding and checking

whatever way it comes in, mochy reads the `manifest.json` first and shows a little sheet: the name, what it adds (songs, lyrics, song info, a look) and where it came from. nothing is installed until you tap add. a zip's pictures, fonts and shaders are unpacked into mochy's own files right then, so a look works offline after that.

## 3 and 4: the one switch

every new module starts **off**, so adding one never changes anything until you turn it on yourself. each module has exactly one switch. off means gone everywhere: from audio quality, the provider order, the download order, the lyrics sources, about song, settings, the player's menu and the look.

## 5: what "live" means for each kind

| it adds | while it's on, mochy… |
| --- | --- |
| a look | writes its values onto your settings and remembers what they were before. turn it off and your own come back, exactly how you had them. change something by hand while it's on and your change wins, even after it goes off. |
| a player (or players) | adds every player and sub-style to the style picker and switches to the first one. off, your own style comes back. |
| a bar or glass | draws the nav bar, the wide bar and the mini player with your shader or tabs (native agsl on android 13+, gpu fallback on android 10–12, optional static fallback on android 7–9 - see [android versions](#modules-compat)). |
| floating, sheets, menu, app background | applies your floating lyrics bubble skin, restyles native bottom sheets and bubble menus, opens your custom `sheets` over the player, and paints your app background behind non-sensitive screens. |
| pages & takeovers | lists your pages on the module's page, adds `inSettings` pages under settings, adds your `actions` to the player's menu, and opens any `replaces` page in place of mochy's own. |
| audio effects | lists each liveprog script (or signed native processor) under **audio fx → mixer → add effect** so people can drop it onto any bus with knobs and presets. |
| songs | asks it for every song in the **provider order** (audio lab → audio quality). the first one that has the song plays it. a module that doesn't answer in 12 seconds is skipped for that song. |
| lyrics | adds it to the lyrics sources, first in line when you turn it on. it's graded like every other source, so word synced beats line synced beats plain. |
| song info | asks it when about song opens (and for module players using `{about}` / `{genres}`), along with mochy's own sources. each fact comes from the first module on your list that knows it. |

## Stacking several looks

you can have **as many look modules on at once as you want** - for example, one module for liquid glass, another for a custom font, and a third for a player style. the order in the looks section on the modules page decides who wins whenever two looks touch the same thing:

- turning a look on raises it to the top of the looks list so what it brings shows up straight away.
- **the higher look wins** for each individual look setting, the app font, the glass shader, the custom nav bar, the mini player, the floating lyrics skin, the sheet style, the default bubble menu style and the app background.
- **players never cover each other:** every active look's players and sub-styles stay side by side in the style picker, so you can mix a player from one module with a bar from another.
- if a look sits underneath another one that brings the same part (like two glass modules), its page tells you so and gives you a one-tap button to move it back on top.
- **custom `sheets` and takeover `pages`** work from any active module, even one that isn't a look.

## The order

the order on the modules page is the order mochy asks modules in. drag a song module above youtube and it's asked first. lyrics and song info modules follow the same order.

## 6: updates

a module added from github or from a link remembers where it came from. a few times a day, when you open the modules page, mochy quietly asks there if anything new is out. if there is, an **update** button appears. tap it and the new version goes in place, switch and settings untouched. the whole story is on [adding & updating](#modules-install).

## 7: removing

swipe the row left, or tap **remove this module** on its page. its look gives your settings back, and its pictures, fonts, shaders, settings and anything you added to it are deleted with it.

## A module's page

![A module's page](images/app-module_page.webp)

top to bottom: the banner (the page takes its colour from it), the icon and name, **enable**, **module info** (added date, where from, version, author, status, and why a shader didn't load if one didn't), **updates** (for github and link modules), account buttons, the data saver card, **options** (your settings), servers or items, **pages**, **test the module**, and remove.

---

<a id="modules-first"></a>

# Your first module

two minutes, i promise

the easiest module is a look in a zip: one json file and an icon. this one turns mochy pure black with sharp corners and the turntable player.

1. a foldermidnight/

*→*

2. manifest.json+ icon.png

*→*

3. zip it

*→*

4. add from a file

*→*

5. turn it on

```
midnight/
├── manifest.json     // what the module is and what it changes
└── icon.png          // a square picture, 512×512 is plenty
```

```
{
  "id": "midnight",
  "name": "Midnight",
  "version": "1.0",
  "description": "Pure black, sharp corners, the turntable player",
  "author": "you",
  "icon": "icon.png",
  "look": {
    "playerStyle": "TURNTABLE",
    "pureBlack": "true",
    "thumbnailCornerRadius": "4"
  }
}
```

1. make a folder called `midnight`. put that `manifest.json` in it, plus a square `icon.png`.
2. zip it. **mac:** right click the folder → compress. **windows:** right click → send to → compressed (zipped) folder. **terminal:** `cd midnight && zip midnight.zip manifest.json icon.png`
3. send the zip to your phone. in mochy: **settings → modules → add a module → add from a file → choose a .zip**.
4. mochy shows what it adds. tap **add**, open its page and flip **enable**.

thats a whole module! turn it off and your own settings come back. from here every page in this wiki just adds one more thing to that same manifest. want to see where it ends up? [neon night](#modules-player-example) is a full player and [liquid glass](#modules-interface-example) is a full bar with a page.

tip: while you're making it, keep the zip on your phone and add it again after every change. adding a zip with the same `id` updates the module in place, its switch and settings stay.

---

<a id="modules-files"></a>

# File structure

what goes where, for every kind of module

here's every layout mochy understands. the rules first, then a tree for each kind.

## The rules for a zip

- `manifest.json` sits at the root of the zip, or inside **one** folder (that's how most zip tools pack a folder, so both work). mochy only looks through the first 200 entries for it, and it has to be under 256 KB.
- paths in the manifest are relative to the manifest, use `/`, and are **case sensitive**: `Images/Icon.PNG` is not `images/icon.png`.
- mochy unpacks pictures (`.png .jpg .jpeg .webp .gif`), fonts (`.ttf .otf`), shaders (`.agsl .sksl`), mixer audio scripts (`.eel`), and live surface data assets (`.wad .pk3 .wl6 .wl1 .pak .rom .gb .gbc .gba .nes .sfc .smc .ch8 .dat .bin`). up to **200 files**, **24 MB** per file, **48 MB** in all (images over 8 MB are still heavier than you need). everything else is ignored, and so are macos's hidden `__MACOSX` and `._` files.
- a path can't climb out of the module (`../` is dropped).
- folder names are up to you. i use `images/`, `fonts/` and `shaders/` so it's easy to read.

```
my-module.zip                    my-module.zip
└── manifest.json                └── my-module/
                                     └── manifest.json
// both of these work
```

## A look

```
midnight.zip
├── manifest.json        // "look": { ... }
├── icon.png
└── banner.webp          // optional, wide, about 2:1
```

a look made only of settings also works as a link to its manifest, like `https://raw.githubusercontent.com/you/midnight/main/manifest.json`. pictures then sit next to the manifest.

## A player

```
neon-night.zip
├── manifest.json        // "player": { "keyframes", "styles", "blocks", ... }
├── images/
│   ├── icon.png
│   ├── banner.webp
│   ├── grain.png        // a background layer
│   └── rim.png          // a frame drawn over the spinning cover
├── icons/
│   ├── heart.png        // your own button icons, white on transparent works best
│   └── heart-on.png
├── fonts/
│   ├── Sora-Regular.ttf
│   └── Sora-Bold.ttf
└── shaders/
    ├── aurora.agsl      // a background shader
    └── meter.agsl       // a shader block
```

a player can come from a link too, but fonts and shaders need the zip (a font has to be a file on the phone, and shaders are code for the gpu).

## A bar and pages

```
liquid-glass.zip
├── manifest.json        // "glass", "settings", "pages", "actions"
├── glass.agsl           // the bar's shader
├── orb.agsl             // a page's shader block
├── icon.png
└── banner.webp
```

## Audio effects for the mixer

```
warm-things.zip
├── manifest.json        // "audio": [ { "id": "tape", "script": "dsp/tape.eel", ... } ]
├── icon.png
└── dsp/
    ├── tape.eel         // liveprog eel2 script (up to 512 KB each)
    └── wide.eel
```

you can combine `audio` with a look, player or pages in the same zip.

## A song, lyrics or song info source

these live on a server, because the answer depends on the song. the server is the module:

```
https://my-flac.example/
├── manifest.json        // GET: what it is and what it answers
├── search?q=…           // GET: songs that match
├── stream/{id}          // GET: the stream of one of them
├── lyrics?title=…       // GET: lyrics, if it's a lyrics provider
├── metadata?title=…     // GET: song info, if it's a song info provider
└── icon.png             // optional, next to the manifest
```

people add it by pasting `https://my-flac.example`. want to hand it out as one file instead? put a `url` in the manifest and zip it:

```
my-flac.zip
├── manifest.json        // "url": "https://my-flac.example", "resources": [...]
└── icon.png             // the zip's pictures win over the server's
```

## Scripts for JS Modules

```
my-scripts.zip
├── index.json           // optional: names, icons, authors, versions
├── tidal.js             // songs: searchTracks + getTrackStreamUrl
├── lyrics.js            // lyrics: getTrackLyrics
└── info.js              // song info: getTrackMetadata
```

this zip isn't a module on its own, it's added on JS Modules' page. see [scripts](#modules-js).

## On GitHub

your repo holds the source, the release holds the zip people install:

```
github.com/you/neon-night
├── module/                          // what goes in the zip
│   ├── manifest.json
│   ├── images/ …
│   └── shaders/ …
├── build.sh                         // zips module/ (optional, see below)
└── README.md
releases/
└── v1.2
    └── neon-night.mochyymodule.zip  // the file mochy installs, "mochyymodule" in its name
```

```
#!/bin/sh
# a tiny build.sh: checks the manifest is valid json, then zips module/
set -e
python3 -c "import json; json.load(open('module/manifest.json'))"
mkdir -p build
cd module && zip -q -X -r ../build/neon-night.mochyymodule.zip . -x ".*" && cd ..
echo "built build/neon-night.mochyymodule.zip"
```

---

<a id="modules-manifest"></a>

# manifest.json

field by field

every module, link or zip, describes itself with one `manifest.json`. here's every top level field:

| field | needed? | what it's for |
| --- | --- | --- |
| `id` | id or name | short and stable, like `neon-night`. mochy turns it into `web.neon-night` (link) or `local.neon-night` (zip), so it can never replace a built-in module. **never change it**: adding the same id again is how a module updates |
| `name` | id or name | what people see |
| `version` | no | shown on its row and page, and on the update button. bump it every time |
| `description` | no | one line under its name |
| `category` | no | which shelf it sits on in Module Manager and the store: `looks`, `sources`, `integrations`, `audio_fx`, `minigames`, `lyrics`, `info` or `tools`. leave it out and mochy works it out from what your module adds |
| `subcategory` | no | the row inside its shelf, so people can narrow a shelf down: see [shelves & rows](#modules-shelves) |
| `flairs` | no | up to three short tags under its name, like `["hi-res", "must have"]` or one line `"hi-res, must have"`. hi-res, lossless, must have, paid, beta and minigame get their own colour |
| `author` | no | you! shown under module info |
| `icon`, `banner` | no | [pictures](#modules-art) for its row and page |
| `resources` | no | what a server answers: `search` + `stream` plays songs, `lyrics` makes it a lyrics provider, `metadata` a song info provider. plain names or `{ "name": "search" }` |
| `settings` | no | [options](#modules-settings) people change on its page |
| `look` | no | [look settings](#modules-look) |
| `player` | no | [a player of your own](#modules-player) (with optional `lyricsPage`, `queuePage`, `menuStyle` and `edit`) |
| `players` | no | [more players](#modules-players-many) (up to 6 total), each with up to 8 `variants` (sub-styles) |
| `sheets` | no | [your own sheets](#modules-player-sheets) (up to 12, keyed by id), built from player blocks and opened over any player with `openSheet` |
| `font` | zip only | [your own font](#modules-fonts) (`.ttf` or `.otf`, player-only or `"scope": "app"`) |
| `glass` | zip only | [a shader for the bars](#modules-glass) (with optional `outline`, `shadow` and android 7–9 `fallback`) |
| `bar` | no (its shader zip only) | [a nav bar of your own](#modules-navbar) (up to 6 tabs, safe routes, custom icons, indicator & shader) |
| `mini` | no | [a mini player of your own](#modules-mini) drawn over the pill beside the cover |
| `floating` | no | [skin for the floating lyrics bubble](#modules-floating) (colours, gradient, tail, blur, cover shape) |
| `appBackground` (or `background`) | no | [app-wide custom background](#modules-floating) behind non-sensitive screens (with up to 4 stacked layers) |
| `menu` | no | [default bubble popup menu style](#modules-bubble-and-sheets) for players (`stack`, `pill`, `card` or `grid`) |
| `sheet` | no | [custom native bottom sheet look](#modules-bubble-and-sheets) (legibility-clamped) |
| `theme` | no (its shaders zip only) | [the rest of the app](#modules-theme): square corners, colours, outlines, flicker taps and motion, a shader over every cover and the whole screen, a startup |
| `pages` | no | [pages](#modules-pages) (up to 20), [custom settings hubs](#modules-custom-settings), modal `sheetPage`s, and [full-app takeovers](#modules-takeover) |
| `actions` | no | [rows in the player's ••• menu](#modules-callers) (up to 12; links, sheets, `openSheet`, routes, controls, settings) |
| `audio` | zip only | [effects for the mixer](#modules-audio) (up to 32 liveprog `.eel` scripts, or signed native `.so` libraries) |
| `url` | zip only | the server a zip's songs, lyrics or song info come from |
| `code` | zip only, me | signed code inside the zip ([zips with code](#modules-zip)) |

fields mochy doesn't know are ignored, so a manifest written for a newer mochy still opens on an older one. the same goes for blocks and animations inside a player: an older mochy skips what it doesn't know.

## Two rules worth knowing

- a manifest with no `resources`, no `audio`, and nothing that changes the look (`look`, `player`, `players`, `bar`, `mini`, `font`, `pages`, `actions`, `glass`, `floating`, `background`/`appBackground`, `sheet`, `menu`, or settings carrying a look/glass) is read as a song source, because that's what most services like this are.
- a website's own manifest.json is turned away. websites have one for "install to home screen", with `start_url`, `display`, `short_name` or `icons`. a manifest with any of those and none of the module fields gets "that's a website, not a module". so don't use those names.

## Numbers and text

mochy is forgiving: `"12"` and `12` both work, so do `"true"` and `true`. every number is kept in range, so a typo can never break anything: a size of 500 just becomes the biggest one allowed. colours are `"#RRGGBB"` or `"#AARRGGBB"` (the first two digits are how see-through it is).

---

<a id="modules-shelves"></a>

# Shelves & rows

where your module sits in Module Manager and the store

Module Manager has a tile for each shelf (looks, sources, module packs, integrations, audio fx, minigames). some shelves split into rows, and people tap a row's chip at the top of the shelf to see only those. your module says its shelf with `category` and its row with `subcategory`:

```
{
  "id": "neon-night",
  "name": "Neon Night",
  "category": "looks",
  "subcategory": "player",
  "flairs": ["glow", "dark"]
}
```

## The rows

| shelf | `subcategory` | for |
| --- | --- | --- |
| `looks` | `player` | a now playing screen of your own |
| `theme` | the whole app: colours, corners, backgrounds, a `theme` block |
| `bar` | a nav bar or its glass |
| `font` | a font and nothing else |
| `sources` | `stream` | plays songs |
| `catalog` | search and home, the songs come from elsewhere |
| `lyrics` | lyrics |
| `info` | song info, covers or canvas |
| `audio_fx` | `eq` | an equalizer |
| `effects` | reverb, saturation and the like |
| `spatial` | surround, atmos and 3d |
| `dsp` | liveprog scripts |

mochy also understands the words people usually write, so `"whole app"` means `theme`, `"navbar"` means `bar` and `"equalizer"` means `eq`. a row that doesn't belong to your shelf is ignored.

## Leaving it out

you don't have to write either. mochy works out the shelf from what your module adds, and the row from its parts: a `player` makes it a player, a `theme` or app background a theme, a `bar` or `glass` a nav bar, a module that plays songs a stream. writing them yourself is only needed when that guess is wrong.

## Modules with their own code and packs

a module with its own code (or a provider in a `.mochypck`) says the same things through `ModuleIdentity`:

```
class NeonNight : LookModule, ModuleIdentity {
    override val category = "looks"
    override val subcategory = "player"
    override val flairs = listOf("glow", "dark")
}
```

a zip's `manifest.json` wins over its code, so you can move a module to another row without building it again.

## In the store

the store reads the same fields from the zip you post in Discord. the post's forum flairs count too: a `Player` or `Nav bar` flair puts it in that row, and `Hi-Res`, `Must have` or `Minigame` flairs put it on those charts. the mods can add or take any module off a chart with `/chart add` and `/chart remove`, and a module they took off stays off even if its flair matches.

---

<a id="modules-art"></a>

# Icon & banner

make it look like yours

![A module's page](images/app-module_page.webp)1234

1. **banner.** wide, about 2:1 (1200×600 is plenty). it fades into the page, and **the page takes its colour from it**. keep the bottom third calm, the icon and name sit over it.
2. **icon.** square, 512×512 is plenty. shown on the row, big on the page and next to its pages in settings. mochy rounds the corners, so give it square ones.
3. **name + dot.** green is on, grey is off, amber means it needs something.
4. **enable.** the one switch.

```
"icon": "icon.png",
"banner": "images/banner.webp"
```

no banner? mochy blows your icon up and softly blurs it instead. no icon either? your first letter on a colour.

## Where a picture can come from

this is the same everywhere in a module: icons, banners, player pictures, button icons, page pictures, menu row icons.

| you write | it means |
| --- | --- |
| `"images/banner.webp"` in a zip | a file in your zip, next to manifest.json |
| `"https://example.com/banner.webp"` | a link |
| `"icon.png"` in a link module | a file next to its manifest: with `https://you.github.io/glass/manifest.json` it's `https://you.github.io/glass/icon.png` |

`.png`, `.jpg`, `.webp` and `.gif` work, up to 8 MB each. webp is the smallest. a phone screen is about 1080 pixels wide, so a 1080×2400 background is already plenty.

---

<a id="modules-settings"></a>

# Settings

options people change on your module's page

`settings` lists your module's own options. they show under **options** on its page, like this (go on, press them):

**Region**

United StatesJapan

Allow explicit songs

```
"settings": [
  { "key": "region", "label": "Region", "type": "select", "default": "us",
    "options": [
      { "value": "us", "label": "United States" },
      { "value": "jp", "label": "Japan", "description": "Songs from the Japanese catalog" }
    ] },
  { "key": "token", "label": "Your API key", "type": "text", "hint": "Paste it here",
    "description": "Find it in your account page" },
  { "key": "explicit", "label": "Allow explicit songs", "type": "toggle", "default": "true" }
]
```

| field | what it's for |
| --- | --- |
| `key` | the setting's name, the same forever. it's also the query parameter a server gets, and the name a player uses in `when`, `states`, `$colours` and `{$key}` text |
| `label` | what people see. without it the key is shown |
| `type` | `select` (round rows to pick one), `text` (a line to type in, saved when you stop typing), `toggle` (a switch) or `slider` (a number between `min` and `max`, see [sliders](#modules-scaling)). left out, mochy works it out: options make a select, a `"true"`/`"false"` default a toggle, anything else text |
| `default` | what it starts as. a select starts on its first option without one, a toggle starts off |
| `options` | for a select: plain values (`["us", "jp"]`) or objects with `value`, `label`, `description`, `look` and `glass` |
| `hint` | for text: the grey words in the empty field |
| `description` | a line under the setting. a picked option's own description shows under the list |
| `look`, `glass` | for a toggle: the look or glass change it puts on while it's on |
| `min`, `max`, `step` | for a slider: its ends (0 and 1) and one notch (smooth without it). it starts on `min` without a default |

## Where the values go

you pickon the page, in a page, or in the player's customise sheet

*→*

mochy keeps it

*→*

it goes where it's needed

- a **server** gets every setting as a query parameter on every call (`/search`, `/stream`, `/lyrics`, `/metadata`): `?region=jp&token=abc&explicit=true`. a value nobody set goes as its default.
- a module that plays songs keeps `quality` and `atmos` for mochy's own stream and dolby atmos choices, so those two never show as options.
- a **player** reads them live: blocks show or hide with `when`, states switch, colours and text follow. see [states & events](#modules-player-states).
- a **page** can show any of them with a `setting` block.
- a zip with its own code gets them through `ModuleFields.onFields` ([for devs](#devs)).

## Settings that change the look or the glass

an option, or a toggle that's on, can carry a look of its own. it's laid over the module's look while the module is on. when someone picks something else, mochy gives the old values back and puts the new ones on. a glass works the same way: a blur, a margin and uniforms laid over your bar's glass. that's how one module offers "liquid" or "clear" glass, or hands the bars back to mochy's frost:

```
"settings": [
  { "key": "style", "label": "Glass", "type": "select", "default": "liquid", "options": [
    { "value": "liquid", "label": "Liquid glass", "glass": { "blur": 7, "uniforms": { "tintAlpha": 0.42 } } },
    { "value": "clear",  "label": "Clear glass",  "glass": { "blur": 2.5, "uniforms": { "tintAlpha": 0.16 } } },
    { "value": "frost",  "label": "Mochy's frost", "look": { "bottomBar": "FROSTED" } }
  ] },
  { "key": "fringe", "label": "Colour fringe", "type": "toggle", "default": "true",
    "glass": { "uniforms": { "spread": 0.06 } } },
  { "key": "softCovers", "label": "Softer covers", "type": "toggle", "default": "false",
    "look": { "thumbnailCornerRadius": "22" } }
]
```

a module whose settings carry a look or a glass counts as a look, even with no look of its own.

---

<a id="modules-install"></a>

# Adding & updating

four ways in, and the update button

everything starts at **settings → modules → add a module**. whichever way you pick, mochy checks the module first and shows you what it adds before anything is installed.

**From a link**paste a server's link (`https://my-flac.example`) or the link to any manifest.json. both work.

**From GitHub**paste a github project's link. mochy grabs the module zip from its newest release. [how to set that up](#modules-github)

**From a file**pick a module's .zip, or a [`.mochypck` pack](#packs), that someone sent you on discord, telegram or as a download.

**From the catalog**the list under the link box, read straight from github so it grows without an app update.

## The update button

a module that came from **github** or from a **link** remembers where it came from, and mochy checks there for you:

you open settings → modules

*→*

mochy asks the sourceat most every 6 hours per module

*→*

something new?

*→*

an **update** pill on its rowand an update card on its page

*→*

one tap

| it came from | "something new" means | the button says |
| --- | --- | --- |
| a github project | a newer release, **or** the same release with its mochyymodule zip uploaded again (so a quick fix without a new tag still reaches people) | the release's tag, like **update to v1.3** |
| a link | the manifest.json changed at all, even if you forgot to bump the version | the new version, or **update now** when the version didn't change |
| a file from the phone | mochy can't know, there's nowhere to ask | no button. add the new zip again to update it |

on the module's page, the **updates** card says where it updates from and when it last checked, with a **check for updates** button that asks right now. updating keeps the module's switch, its settings, its order and anything you added to it. if the module is a look that's on, the new look goes on straight away and your own settings are still given back properly when it goes off.

why only every few hours? github lets an app ask 60 times an hour without an account, shared by everyone on the same wifi. checking each module a few times a day keeps everyone well under that.

## Updating by hand

adding a module with the same `id` again always updates it instead of adding a second copy. paste the same link, or pick the new zip.

## Removing

swipe the row left on the modules page, or tap **remove this module** on its page. its look gives your settings back, and its pictures, fonts, shaders and settings are deleted with it.

## Backups

modules you added are kept in mochy's backup like everything else, zips and code modules included.

---

<a id="modules-github"></a>

# Publishing on GitHub

a link people paste once, and updates that find them

if your module lives on github, people don't need to download anything themselves. they paste your project's link, mochy finds the module in your newest release and installs it. and every release you publish after that shows up as an [update button](#modules-install) on their phone.

github.com/you/vinyl

*→*

newest releasenot drafts or pre-releases

*→*

the zip named `*mochyymodule*`

*→*

checked like any zip

*→*

add

## Naming the zip

attach your module's zip to a release and put **`mochyymodule`** in its file name. that's the only thing mochy looks for, so other files in the release (source code, screenshots, apks) are left alone.

| file name | picked? |
| --- | --- |
| `vinyl-night.mochyymodule.zip` | yes ✓ |
| `liquid-glass-1.2.mochyymodule.zip` | yes ✓ |
| `vinyl-night.zip` | no, it doesn't say mochyymodule |
| `vinyl.mochyymodule.tar.gz` | no, it has to be a .zip |

the zip itself is exactly the same as one you'd send as a file. see [file structure](#modules-files).

## The links that work

| someone pastes | mochy takes |
| --- | --- |
| `github.com/you/vinyl` | the newest release |
| `github.com/you/vinyl/releases` | the newest release |
| `github.com/you/vinyl/releases/tag/v1.2` | exactly that release (updates still follow your newest one after) |
| `github.com/you/vinyl/blob/main/manifest.json` | not a release: treated as a normal link |

## Debug and release builds

Only code signed with a recognized Mochy key can run inside the app process. Other compatible [ZIP modules](#modules-zip) require separate consent and run in isolation. if your release has two zips with mochyymodule in the name, mochy takes the one with `debug` in its name on debug, fast and profileable builds, and the other one on a release build. so `js-modules-debug.mochyymodule.zip` next to `js-modules.mochyymodule.zip` just works, for installs and updates alike.

## Shipping an update

1. bump `version` in your manifest. keep the `id` the same, always.
2. make the zip, publish a new release and attach it.
3. that's it. within a few hours everyone who has it sees **update to v1.3** on its row. people who want it now can tap **check for updates** on its page.

limits: the zip can be up to 40 MB. a project with no release, or a release with no zip named mochyymodule, gets a friendly message saying so.

```
# with the github cli, from your module's folder
zip -r vinyl-night.mochyymodule.zip manifest.json images fonts shaders
gh release create v1.2 vinyl-night.mochyymodule.zip --title "Vinyl Night 1.2"

# fixed something small? upload over the same release, people still get the button
gh release upload v1.2 vinyl-night.mochyymodule.zip --clobber
```

---

<a id="modules-look"></a>

# Looks

restyle mochy, safely

a `look` is a list of mochy's own settings with the values you want. while your module is on they're put in place, and when it goes off people get theirs back. it's the simplest module there is.

```
"look": {
  "accentColor": "#FF6FB5",
  "pureBlack": "true",
  "thumbnailCornerRadius": "22",
  "playerStyle": "POSTER",
  "lyricsMotionStyle": "MOTION"
}
```

## How looks behave

**stack several at once**you can turn on as many look modules as you like. turning one on raises it to the top of the looks list; where two touch the same setting or part (like the glass, font or nav bar), the higher one wins.

**you always win**change a setting by hand while a look is on, and you keep your value even after the look goes off.

**survives restarts**mochy keeps per-setting holds remembering your own values from before, so turning looks on and off after restarts always restores cleanly.

**nothing runs**a look is a description. mochy draws it with its own parts, so it stays smooth on slow phones and can't break anything.

## Look settings

a look may change only these, so a module can restyle mochy but never reach your accounts, the network or playback. values are written as text (`"true"`, `"12"`, `"FLAGSHIP"`). keys are spelled exactly like this, style names can be any case, and a value out of range is simply ignored.

| key | values | what it changes |
| --- | --- | --- |
| `bottomBar` | `FROSTED`, `MODULE` | the glass of the nav bar, the wide bar and the mini player. `MODULE` is [your own glass](#modules-glass) and is picked for you when you bring one |
| `playerStyle` | `FLAGSHIP`, `CLASSIC`, `TURNTABLE`, `VIDEO`, `IPOD`, `POSTER`, `TIMELINE`, `LYRICS`, `BEDSIDE`, `BEDSIDE_TILES`, `MODULE` | the now playing screen. `MODULE` is [your own player](#modules-player), picked for you when you bring one |
| `homeStyle` | `MOCHYY`, `LISTEN_NOW`, `HOP_IN` | the home page layout |
| `playlistStyle` | `FLOW`, `CLASSIC`, `MINIMAL` | how playlists and albums are laid out |
| `thumbnailCornerRadius` | 0 to 45 | how round covers are |
| `lyricsMotionStyle` | `MOTION`, `LEGACY`, `BORING`, `PLAIN` | how lyrics animate |
| `accentColor` | `"#RRGGBB"` | the app's accent. it also turns off "colours from the cover", unless you set `dynamicTheme` yourself |
| `dynamicTheme` | `true`, `false` | the app's colours following the playing cover |
| `pureBlack` | `true`, `false` | true black backgrounds |
| `flagshipBackground` | `AMBIENT`, `APPLE_MUSIC`, `COVER_GRADIENT`, `DARK_GRADIENT`, `SOLID` | the flagship player's background |
| `playerBackground` | the same names | the classic player's background |
| `ipodTheme` | `SILVER`, `BLACK`, `U2`, `TRUE_DARK` | the ipod player's body |
| `ipodWheelColor` | `THEME`, `WHITE`, `BLACK`, `RED` | the ipod's click wheel |
| `blur` | `true`, `false` | master switch for frosted glass & backdrop blur across the app |
| `blurQuality` | `LOW`, `HIGH` | cheaper or nicer glass |
| `blurStrengthPx` | 10 to 50 | how strong the glass blur is |
| `enableProgressiveBlur` | `true`, `false` | blur that grows toward the edges |
| `elementBlur` | `true`, `false` | blur on moving elements |

want a setting that isn't in this list? it has to be added to mochy first ([for devs](#devs)).

---

<a id="modules-fonts"></a>

# Fonts

your own letters, on your player or everywhere

```
"font": { "regular": "fonts/Sora-Regular.ttf", "bold": "fonts/Sora-Bold.ttf" }
```

while your look is on, [your player](#modules-player) uses this font. the rest of the app keeps its own, so a quirky font never makes the library hard to read.

want it on every screen, your pages included? add `"scope": "app"`:

```
"font": { "regular": "fonts/Sora-Regular.ttf", "bold": "fonts/Sora-Bold.ttf", "scope": "app" }
```

- `.ttf` and `.otf` work.
- `bold` is optional. without it, bold text is drawn thicker from the regular one.
- a font has to be a file on the phone, so it only works from a zip.
- a broken font file is skipped and the app keeps its own, nothing crashes.
- check the font's license lets you share it. google fonts are all fine.

---

<a id="modules-compat"></a>

# Android versions

how blur, liquid glass and agsl shaders run on android 7 through 15

android 13+ native agsl
android 10–12 gles 3.0 + dual-kawase
android 7–9 static & standalone shaders

for a long time custom shaders and liquid glass only ran on android 13 and up. now mochy automatically converts module agsl shaders into opengl es 3.0 and runs a lightweight gpu dual-kawase blur on older phones - so the same zip you write works across almost every android version, with **zero extra overhead** on android 13+.

## What runs where

| feature | android 13+ | android 12 | android 10–11 | android 7–9 |
| --- | --- | --- | --- | --- |
| **Module bar glass** (`glass`, Liquid Glass) | native agsl | gles 3.0 + kawase | gles 3.0 + kawase | `glass.fallback` or mochy's frost |
| **Frosted boxes, page cards & `blur` bands** | native blur | native blur | quarter-res kawase | clean tint fallback |
| **Player, nav bar & page `shader`s** | native agsl | gles 3.0 | gles 3.0 | gles 3.0 |
| **Background image & cover blur** | native blur | native blur | cached box blur | cached box blur |
| **Per-block `blur` & floating lyrics blur** | native blur | native blur | sharp (skipped) | sharp (skipped) |
| **Custom lyrics `fill` / `effect` shaders** | native agsl | plain custom lyrics | plain custom lyrics | plain custom lyrics |

## How the gpu fallback stays fast

your .agsl file

*→*

sandbox check

*→*

agsl → glsl es 3.00

*→*

dual-kawase blurfor glass only

*→*

zero-copy HardwareBuffer

- **zero work on android 13+:** the fallback gl thread is never even started on phones that already have native `RuntimeShader`.
- **zero work while idle:** on android 10–12, backdrop capture and shading only run when what's behind the bar actually changes, or while the nav pill moves (and pill-only movement reuses the already-blurred backdrop without re-blurring it).
- **lightweight scaling:** chrome glass shades at 0.75× on high quality (0.5× on low), and frosted boxes blur at quarter resolution (0.35× / 0.25×) with hardware bilinear upscaling so even older midrange gpus stay smooth.
- **cached static blurs:** blurred picture backgrounds, `coverBlur`, `subjectCover`, `playingCover` and blurred module banners run a fast 3-pass box blur off the main thread once and cache the result in coil.

## Writing shaders that work on every android

mochy's transpiler translates standard agsl automatically: `float2..4` → `vec2..4`, `half..half4` → `float..vec4`, `float2x2..4x4` → `mat2..4`, `layout(color)`, `saturate()`, `unpremul()`, `sk_FragCoord`, and `content.eval(p)`. to make sure your shader compiles cleanly on both skia (13+) and gles 3.0 (7–12):

- always write your entry point as `half4 main(float2 p)` (or `float4 main(float2 p)`).
- keep standalone shaders (player backgrounds, player blocks, nav bar shaders, page shaders) free of `uniform shader` inputs - only bar `glass` shaders receive `uniform shader content;`.
- stay within the [sandbox guard](#modules-sandbox): no `while`/`do` loops, at most 6 bounded `for` loops (≤ 128 iterations), at most 32 `.eval()` calls, no `#include`/`#pragma`/`#extension`/`#version`, and under 64 KB.
- if a shader fails to compile on either engine, mochy shows your `fallback` and prints the exact compiler line under **module info** on your module's page.

## Styling android 7–9 with glass.fallback

phones below android 10 don't have hardware backdrop capture, so add a lightweight `fallback` right inside `glass` if you want those phones to still match your palette instead of dropping back to mochy's default frost:

```
"glass": {
  "shader": "glass.agsl",
  "blur": 7,
  "margin": 22,
  "fallback": {
    "tint": "#C412141E",
    "rim": "#44FFFFFF",
    "sheen": 0.14
  }
}
```

`fallback` can also be a single colour string (`"#CC12141A"`) or `"frosted"` (keep mochy's frost). `sheen` runs 0–0.4 (default 0.08).

---
