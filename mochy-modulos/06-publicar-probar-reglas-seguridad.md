<!-- Sharing, testing, reglas y problemas, seguridad y sandbox -->

# Índice de este archivo

- Sharing (`#modules-share`)
- Testing (`#modules-test`)
- Rules & help (`#modules-trouble`)
- Security & sandbox (`#modules-sandbox`)

---

<a id="modules-share"></a>

# Sharing

get it to other people

[**GitHub releases**publish a zip named `*mochyymodule*`, people paste your project's link, and every new release reaches them as an update button](#modules-github)
[**Mochy's Bar**post the zip in the module forum and run /publish, then it's in the module browser at the top of the modules page](https://discord.gg/NTmqVphbRY)

## The module browser

the browser lists the posts in mochy's bar's module forum that their makers published. post the `.zip` (or a link) with a picture of it, then run these in discord. each one takes a message's link (copy it from the message's menu), or just its id when you run it inside your post:

- `/publish`: puts the post in the store. the message needs the zip and at least one picture; the first picture is the store banner and the message's words its description. the name is the post's title, so renaming the post renames it. you get the publisher role too.
- `/publishlink`: for a module people add by link, like a github project. the message needs the link and a picture, and the store adds it from that link, so its updates come from there too.
- `/publishweb`: for a module that lives on a web page. the message needs the page's link and a picture, and the store's button opens it.
- `/modulepack`: several modules in one post. the message needs at least two zips or links (up to 10) and a picture; people add each one on its own from the pack's page. write a link as [Name](link) to give it a name. run it again to change what's in the pack.
- `/update`: that message's zip becomes the module straight away, and a picture next to it the new banner. posting a newer zip in the post also takes over within 10 minutes.
- `/preview`: the message's pictures (up to 8) are the screenshots on the store page.
- `/banner` and `/icon`: the message's first picture is the store page's banner, or the store icon in place of the zip's own.
- `/whatis`: a link to this guide, for anyone asking. `/src` links the bot's own code, and `/help` lists every command.

pictures can be up to 8 MB each. when a command works the bot says so in your post; if something's off, only you see why. your post's words keep discord's formatting on the store page, so bold, links and emoji all show. only official mochy builds can open the store.

## The catalog

**settings → modules → add a module** lists the modules in `catalog.json`, read straight from github, so the list grows without an app update. to get listed, open a pull request adding an entry:

```
{ "modules": [ {
  "name": "My FLAC", "description": "My own library, lossless",
  "url": "https://my-flac.example", "icon": "https://my-flac.example/icon.png",
  "adds": ["audio", "lyrics", "metadata", "look"], "author": "someone"
} ] }
```

- `adds` is what the sheet shows before anything is checked: `audio` (or `songs`), `lyrics`, `metadata` (or `info`), `look`.
- `icon` must be an https link.
- `url` can be a server's link, a manifest's link, or a github project's link (then it installs the newest release, and gets updates).
- tapping an entry still checks the real module and shows what it adds before anything is installed.

i check pull requests by hand. a module that doesn't work, describes itself wrongly, pretends to be someone else or does anything shady isn't merged.

---

<a id="modules-test"></a>

# Testing

does it actually work?

## From a computer

check every call with curl before you touch the phone:

```
curl https://my-flac.example/manifest.json
curl "https://my-flac.example/search?q=benny%20blanco%20eastside&quality=LOSSLESS"
curl "https://my-flac.example/stream/123?quality=LOSSLESS"
curl -I "<the url your stream call returned>"     # 200 or 206, an audio type, ideally Accept-Ranges
curl "https://my-flac.example/lyrics?title=Eastside&artist=benny%20blanco&duration=173"
curl "https://my-flac.example/metadata?title=Eastside&artist=benny%20blanco&duration=173"

# a zip: is the manifest valid json, and is everything where it says?
python3 -c "import json; json.load(open('module/manifest.json'))"
unzip -l neon-night.mochyymodule.zip
```

## In mochy

![Testing a module](images/app-module_page2.webp)

**check server** asks for your manifest again and says whether it answered.

**test the module**, at the bottom of its page: search any song (or take the one playing) and tap it. mochy runs everything your module adds with that song, right on the phone, step by step:

lyrics

*→*

song info

*→*

find the song

*→*

stream

*→*

license

*→*

decode 2 smuted

lyrics show how many lines came back, timed or plain, and the first one. song info shows the facts. the ••• beside a song plays it instead.

after turning it on, play anything: a toast says where each song came from, about song shows your facts, and the lyrics menu shows your provider.

## Looks, players, bars and pages

- turn the look on and hold the player: your style is first in the picker.
- a shader that didn't compile is explained on your module's page under **module info** (bars and players) or right under the box (page shaders), with the compiler's own words.
- change a setting on the page or in the customise sheet and the player follows straight away, so you can try each `when` and each state.
- for states and events, play and pause, like and unlike, skip songs and watch each one switch.
- while you build, add the zip again after every change. same id, so it updates in place.

## With logs

```
adb logcat -s ModuleTest SourceModules ModuleMetadata ActiveSkin
```

`SourceModules` prints, for every song, which provider was asked, what it answered and why it was passed over. `ActiveSkin` says why a font, glass or player shader didn't load.

---

<a id="modules-trouble"></a>

# Rules & help

please read this one

## Rules

- **https** for every link: manifest, server, streams and pictures.
- **answer fast.** mochy waits 12 s to connect and 20 s for an answer, then moves on. a slow module makes every song wait.
- **answer with json** in the shapes on these pages, with `Content-Type: application/json`. return an error status (404, 503…) when something's wrong, never a web page with 200.
- **keep ids stable.** an id from search must work in `/stream/{id}`, your manifest's `id` never changes, and neither do your settings' keys.
- **be honest** in search results, lyrics and song info: real titles, every artist, real durations, real credits. a wrong duration makes mochy pick the wrong recording or none.
- **no encrypted streams.** they're skipped anyway.
- **bump `version`** whenever you change your module. it's what the update button shows.
- **never put secrets** in a manifest you share. if your link carries a personal key, that link is a password. a text setting is the place for a key: it stays on the phone it was typed on.
- **don't pretend to be someone else.** no other service's name or logo as your icon or banner.
- **buttons, menu rows and chevron items** open what they say.
- **keep shaders and blur light.** they run every frame, on slow phones too.

## Something's off

| you see | why, and what to do |
| --- | --- |
| "That's a website, not a module" | you pasted a website. use the module's link or its manifest.json. a monochrome site goes on monochrome's page under servers |
| "That link answered, but it isn't a module" | the manifest has no `id` and no `name`, isn't valid json, or adds nothing |
| "That GitHub project hasn't published a release" | publish a release (not a draft or pre-release) with the zip attached |
| "The newest release has no module in it" | the zip's name needs `mochyymodule` in it and has to end in `.zip` |
| "That file isn't a module" | no `manifest.json` at the zip's root or one folder in, or it isn't a zip |
| "…its .zip doesn't say where from" | the zip lists `search`, `stream`, `lyrics` or `metadata` but has no `url` |
| "…signed with the same key as your Mochy" | the zip's code was built with another key, like a debug zip on a release mochy |
| "This module's code didn't start" | built for another api version, or its module.apk has no entry meta-data. `adb logcat -s CodeModules` says which |
| no update button after a release | mochy checks each module a few times a day, tap **check for updates** on its page. the module must have been added from that github project or link (not a file), and the release's zip must say `mochyymodule` |
| "Couldn't update …" | the same reasons as adding it, the message says which. if your new manifest has another `id`, it's a different module: keep the id |
| my icon or banner doesn't show | paths are relative to manifest.json and case sensitive. png/jpg/webp/gif under 8 MB |
| my settings don't show | `settings` must be a list of objects, each with a `key`. `quality` and `atmos` show as mochy's own choices instead |
| a setting doesn't change the look | the module has to be on and the option's `look` must use [look keys](#modules-look). several looks can stay on at once - if another look higher in your list sets the same key, that one wins (drag yours above it or turn the other off) |
| my player doesn't show up | your look has to be on, and the player needs at least one block mochy knows. then hold the player: yours is first in the picker |
| a block is missing from my player | its `type` is misspelled, its `when` says no right now, it's more than four groups deep, or a required field (an image's `image`, a button's `action`, a path's `d`) is missing |
| my path draws nothing | `d` may only hold path commands and numbers (no `<path>` tag around it), and the `viewBox` has to be the one it was drawn in |
| my glass box is just a tint | it blurs your player's background, so with the `tones` background there's nothing behind it. live blur runs natively on android 12+ and via gpu fallback on android 10–11 ([android versions & gpu fallback](#modules-compat)), and the preview in the style picker never blurs |
| an animation doesn't move | loops only move while the song plays and the player is open (or add `"run": "always"`). check the keyframes name matches, and that the clock you picked has something in it (bass is 0 while paused) |
| a state never switches | check the condition: `@paused` with the @, a setting's key spelled like in `settings`, and `key=value` without spaces around the value you expect |
| blur doesn't show | per-block `blur` and floating-window blur need android 12+. frosted panels and bar glass work on android 10+, and background image blur works everywhere - full table on [android versions & gpu fallback](#modules-compat) |
| my shader shows the fallback | it needs a zip. standalone shaders run natively on android 13+ and via opengl es 3.0 on android 7–12 (custom lyrics shaders need android 13). check your module's page under **module info** for the compiler error, and follow the [portable agsl checklist](#modules-compat) |
| my glass doesn't show | module on? an option (or a look higher in your list) may have set `bottomBar` back to `FROSTED`. live glass shaders need android 10+, blur switched on, and a zip (android 7–9 uses your optional `glass.fallback` or mochy's frost). check **module info** if the shader failed |
| `openSheet` does nothing | `openSheet` pops a sheet defined in top-level `"sheets"` over a player screen (not from standalone pages - use `sheetPage` on pages instead), and its `id` must match exactly ([sheets, lyrics & queue pages](#modules-player-sheets)) |
| floating lyrics skin or toggle doesn't appear | floating lyrics needs android's **display over other apps** overlay permission turned on in system settings |
| my `route` or `appSetting` is ignored | only allowlisted safe routes ([every caller](#modules-callers)) and safe keys ([custom settings pages](#modules-custom-settings)) are permitted. login, backup, proxy, cipher and account keys are blocked by the [sandbox](#modules-sandbox) |
| my page isn't in settings | it needs `"inSettings": true`, the module on, a valid `id` and at least one block |
| my menu row doesn't show | module on, a `title`, and at least one valid [caller](#modules-callers) (`link`, `page`, `sheetPage`, `route`, `sheet`, `openSheet`, `search`, `action`, `toggleSetting`, or `setSetting`). rows only show while a song is loaded |
| my audio script isn't listed or pauses itself | check the `.eel` path is inside the zip and under 512 KB, its `id` uses only letters/numbers/`._-`, and tap **edit script → check** on the card. if a script runs too slowly for real time, mochy pauses it with a **resume** button |
| my font isn't used | zip only, `.ttf` or `.otf`, and `regular` must point at the file. a broken font is skipped |
| the visualizer stays flat | nothing's playing, or the audio is going straight to a receiver mochy can't read from |
| the test finds the song but it never plays from your module | check the stream with `curl -I`: audio (200 or 206), not a web page. check the codec and sample rate are ones the phone can decode |
| songs come from youtube instead | your module is below youtube in the provider order, it's off, or it was skipped for 10 minutes after not answering |
| my lyrics never show | module on and `lyrics` in `resources`? another source may have better ones (word synced beats line synced): pick yours in the lyrics menu → lyrics provider to check |
| about song doesn't show my facts | the module has to be on and list `metadata`, and answer within 12 seconds |
| "… didn't answer" under the name | your server didn't answer. tried again after 10 minutes, or right away with check server |

modules are made by other people. reports about a 3rd party module will be ignored, ask whoever made it!

---

<a id="modules-sandbox"></a>

# Security & sandbox

how mochy lets modules rebuild the whole interface without risking your accounts, files or phone

giving modules full UI and audio power only works because every surface is declarative, bounded, and isolated. here is what mochy enforces automatically on every look, page, shader, script and caller:

| boundary | what mochy enforces |
| --- | --- |
| **No untrusted native code** | look modules, pages, menus, floating skins, sheets and backgrounds are pure JSON + assets + validated AGSL shaders. native `.so` audio libraries require a recognized Mochy signing key. Compatible community ZIP code requires isolated execution and explicit approval. |
| **Shader GPU-DoS guard** | before Skia (or the GLES 3.0 transpiler) compiles any `.agsl`/`.sksl` file, mochy blocks `while`/`do` loops, unbounded `for` loops, loop bounds above 128, more than 6 loops, more than 32 `.eval()` samples, `#include`/`#pragma`/`#extension`/`#version` directives, illegal control characters, and files over 64 KB. |
| **LiveProg audio sandbox** | `.eel` mixer scripts (up to 512 KB, max 32 processors) cannot access files, folders, threads or sleep. non-finite output (`NaN`/`Inf`) is silenced automatically, and scripts too slow for real time are paused with a resume button. |
| **Strict route allowlist** | `route` callers, `settingsLink` blocks and `bar` tabs only permit safe browsing, library, media and safe settings routes. `youtube_login`, `youtube_sync`, `backup`, `proxy_settings`, `cipher_settings`, `discord`, `scrobble_service`, `account_import`, `experimental_settings`, `playback_diagnostics`, path traversal (`..`), query strings and foreign URI schemes are rejected. |
| **Strict app-setting allowlist** | `appSetting` blocks and `toggleSetting`/`setSetting` callers can only touch allowlisted UI, blur, lyrics, canvas, playback, behaviour and audio-lab preferences ([full list](#modules-custom-settings)). cookies, tokens, passwords, proxy URLs, backup credentials, API keys, screenshot protection and developer flags are never exposed. |
| **Un-escapable exit paths** | taking over `mochy_settings` always pins a native un-hideable safety bar at the top with 1-tap **Modules** and **Original** buttons. `settingsCategories` always keeps **Modules** present, `bar` always keeps the **Settings** tab, and custom bubble menus always keep **Other menu** and **Edit player** reachable. |
| **Protected sensitive screens** | `modules`, login, sync, backup, proxy, cipher, Discord, scrobble and experimental screens can never be taken over and never render app-wide module backgrounds. |
| **Caller rate-limit & sheet cap** | module callers are rate-limited (max 6 actions/second per module), modal `sheetPage` nesting is capped at 2 sheets deep, and every expanded link URL is checked for SSRF (localhost/LAN/metadata IPs) and secret exfiltration before opening. |
| **Zip-bomb & size limits** | zip extraction blocks path traversal (`..`), symlinks, archives over 200 files / 24 MB per file / 48 MB total, and decompression ratios over 100× past 1 MB. |
| **Legibility clamps** | bottom sheet surfaces enforce at least 86% opacity, floating lyrics bubbles clamp opacity/scale/corner radii, and every numeric size, blur radius and timeout is bounded. |

---
