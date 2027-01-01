<!-- Packs .mochypck -->

# Índice de este archivo

- Module packs (`#packs`)
- Make your own pack (`#packs-make`)
- Bring modules along (`#packs-modules`)
- pack.json (`#packs-json`)

---

<a id="packs"></a>

# Module packs

a `.mochypck` brings the online stuff, you pick which one

a **pack** is one file that adds the parts of mochy that need the internet: search, home, artist and album pages, streaming, lyrics, covers, animated canvas and song info. without one, mochy is a local player that plays the music on your phone. add a pack and all of that switches on. remove it and mochy goes back to local only, nothing else changes.

packs need a mochy with **settings → modules → module packs (.mochypck)**. if you don't see that row, your mochy is too old for packs.

a pack is different from the other modules in one big way: it's real kotlin code, not a json file mochy reads. that's why it can do things a manifest can't, like a whole catalog with its own login. and that's why mochy checks it so carefully, and keeps anyone else's code locked away in a [sandbox](#packs--how-mochy-keeps-it-safe).

a pack can also [bring modules along](#packs-modules): looks, players, bars and pages inside the pack, or ones from the module store. you pick which ones you want when you add it.

## What a pack can add

one pack can hold several **providers**, each adding one or more of these. they share one copy of their code and one connection, so a pack with five providers is not five times slower.

| a provider that… | adds in mochy |
| --- | --- |
| `CatalogModule` | search, home and explore, charts, moods, artist, album and playlist pages, radio and up next, audio and video streams, captions, account sync |
| `SourceModule` | just a place to play songs from |
| `LyricsModule` / `MultiLyricsModule` | lyrics from one source, or a bundle of many sources each with its own name and order |
| `CoverModule` | big album covers and artist photos |
| `CanvasModule` | animated covers, artist banners and wordmarks, artist video loops |
| `MetadataModule` / `ExtendedMetadataModule` | about song: the story, credits, genres, release date, album notes |

## Adding one

1. open **settings → modules → module packs**, or tap **manage modules & packs** on the offline home screen.
2. tap **choose .mochypck or .zip** and pick the file, or paste the link to a github project that has a pack in its newest release.
3. mochy checks the file and shows you what it adds, its providers, who made it and its sha-256 fingerprint. if it brings modules, each one has a switch, so turn off the ones you don't want. tap **add**.

everything the pack adds works straight away. to take it out, tap remove on its card on the same page. if it added modules, mochy asks whether those go too, and keeps them unless you say so.

## Official and community packs

**✅ Verified official pack**signed with mochy's own key, so it comes from me. you get the green badge, and its code runs right inside mochy like mochy's own.

**⚠️ Community pack**made by anyone else. mochy shows an amber warning with everything the pack can do, and only adds it once you say yes. its code runs in the sandbox, never inside mochy.

## How mochy keeps it safe

- **every byte is checked.** the file carries a sha-256 for itself, its index and every file inside. if one byte is off, mochy refuses it before a single line of its code runs.
- **checked again on every launch.** mochy remembers the fingerprint you said yes to, and a pack that changed since then doesn't load.
- **community code runs in a sandbox.** it gets its own locked process from android, with no files, no keys and no internet of its own. it can't read your library, your saved logins, mochy's settings or anything else on the phone. the only thing it can do is answer what mochy asks.
- **its internet goes through mochy.** every request a community pack makes is sent by mochy for it, and mochy turns away any request that carries one of your logins or tokens.
- **it can't pose as another module.** a community pack can't use the id of a module you already have, so it can never take over that module's saved sign-in.
- **read-only on the phone.** the code mochy unpacks is locked read-only before it's loaded, which is also what android 14 and newer ask for.

because of the sandbox, a community pack needs android 8 or newer (8.1 when its code is split over several dex files), and it can't bring native `.so` libraries, keep files of its own or open a webview. packs signed with mochy's key don't have those limits. a community pack can still see what mochy asks it, like the songs you search for, so only add packs from people you trust.

---

<a id="packs-make"></a>

# Make your own pack

## Community signing and network access

Sign the provider APK with one stable certificate. Mochy reads the certificate from the APK, checks it against the approved installation and runs community providers in Android’s isolated process. A different key requires explicit review. An ordinary third-party APK in a module ZIP cannot run inside the app.

Package `src/main/assets/mochy-domains.txt` in the signed provider APK. Enter up to 64 exact hostnames, one per line. A community pack without this list starts with no network destinations. Listeners can review blocked public HTTPS hosts individually on its page. Include streaming and redirect hosts too.

```
api.example.org
audio.example.org
art.example.org
```

Use the host HTTP interface for requests. For a support page, put the contents of the [support object](#modules-web) directly in `src/main/assets/mochy-support.json` without the outer support key.

kotlin in, one `.mochypck` out

anyone can make a pack. you write your providers in kotlin, build them into an apk, and the `mochypck` tool turns that apk plus a small `pack.json` into the file people add. you don't need mochy's own code for any of it, everything lives in [realidkroo/mochypck](https://github.com/realidkroo/mochypck).

your kotlina provider class

*→*

an apknever installed

*→*

pack.jsonwhat's inside

*→*

mochypck compile

*→*

my-pack.mochypck

## 1: get the tool

you need jdk 21.

```
git clone https://github.com/realidkroo/mochypck
cd mochypck
./gradlew :compiler:installDist
# the tool is now at compiler/build/install/mochypck/bin/mochypck

mochypck init my-pack   # makes my-pack/pack.json and my-pack/assets/
```

## 2: an android module for your code

make a normal android app module. mochy never installs it as an app, it only loads the code out of it, so the apk is just the easiest way to get kotlin turned into something a phone can run. then add the sdk:

```
repositories {
    maven("https://jitpack.io")
}

dependencies {
    // main-SNAPSHOT follows the newest commit, swap it for a release tag once there is one
    implementation("com.github.realidkroo.mochypck:api:main-SNAPSHOT")
    implementation("com.github.realidkroo.mochypck:bridge:main-SNAPSHOT")
}
```

## 3: write a provider

pick the interfaces for what you're adding (the table on [what's a pack](#packs)) and implement them. this one is the starter pack: lyrics from your own server, and a spot for covers.

```
class StarterProvider : LyricsModule, CoverModule {

    override val info = ModuleInfo(
        id = "example.starter_lyrics",
        name = "Starter Lyrics & Covers",
        version = "1.0.0",
        description = "Lyrics from my own server.",
        apiVersion = MODULE_API_VERSION,
        author = "your-name",
    )

    override val adds = setOf(ModuleFeature.Lyrics, ModuleFeature.Cover)

    private var host: ModuleHost? = null

    // mochy hands you its host once, keep it for http calls and storage
    override fun attach(host: ModuleHost) {
        this.host = host
    }

    override suspend fun lyrics(track: TrackQuery): String? {
        val h = host ?: return null
        val artist = track.artists.firstOrNull().orEmpty()
        val res = h.http(HttpRequest("https://example.invalid/lyrics?title=${track.title}&artist=$artist"))
        return if (res.code == 200) res.body.takeIf { it.isNotBlank() } else null
    }

    // best and biggest covers first
    override suspend fun searchCovers(track: TrackQuery): List<CoverCandidate> = emptyList()
}
```

- `host.http` is the easiest way to make network calls, you don't need an http library of your own.
- return `null` (or an empty list) when you don't know the song, and mochy uses another provider's answer.
- `TrackMatcher` in the api compares titles, artists and durations for you, so a cover or lyric for the wrong version of a song doesn't win.

## 4: say what's inside, in pack.json

```
{
  "id": "example.starter",
  "name": "Starter Source Pack",
  "version": "1.0.0",
  "versionCode": 1,
  "author": "your-name",
  "minAppVersion": "9.0.0",
  "assetsDir": "assets",
  "providers": [
    {
      "id": "example.starter_lyrics",
      "name": "Starter Lyrics & Covers",
      "capabilities": ["lyrics", "cover"],
      "entryClass": "com.example.starterpack.StarterProvider"
    }
  ]
}
```

`entryClass` is the full name of your provider class. every field is on [pack.json](#packs-json).

## 5: build and compile

- keep `isMinifyEnabled = false`. if you do turn r8 on, keep your `entryClass` names and `com.mochyy.mochymusic.module.bridge.ModuleSide`, or mochy can't find them.
- turn on v1 and v2 apk signing if you want your signing fingerprint shown in the pack.

```
./gradlew :app:assembleRelease

mochypck compile \
  --spec my-pack/pack.json \
  --apk app/build/outputs/apk/release/app-release.apk \
  --out my-pack.mochypck
```

before it writes anything, the tool checks that your apk really has `ModuleSide` and every `entryClass`, that every id is fine and every capability is one mochy knows. then it reads the finished pack back and checks every hash, the same way mochy will. a pack that comes out of `compile` is one mochy accepts.

## 6: look inside before you share it

```
mochypck inspect my-pack.mochypck   # name, providers, capabilities, files
mochypck verify my-pack.mochypck    # every hash, exactly like mochy does
mochypck extract my-pack.mochypck --out ./unpacked
```

`inspect` prints something like this:

```
Mochy Pack: Starter Source Pack (example.starter) v1.0.0
  Format / API : MPCK v1 / Module API 4
  Signed       : false
  Capabilities : Lyrics, Covers
  Providers (1):
    - example.starter_lyrics: Starter Lyrics & Covers [lyrics, cover]
```

## 7: put it on github

attach the `.mochypck` to a github release. people paste your project's link once, and mochy grabs the pack from your newest release, just like [module zips](#modules-github).

- the file name has to end in `.mochypck`, and it can be up to 96 MB.
- with two packs in one release, mochy takes the one with `debug` in its name on a debug mochy, and the other one on a release mochy.
- shipping an update: keep the `id`, bump `version` and `versionCode`, publish a new release.

```
gh release create v1.0.0 my-pack.mochypck --title "My Pack 1.0.0"
```

---

<a id="packs-modules"></a>

# Bring modules along

a pack can set up the look too, not only the sources

next to its providers, a pack can bring **modules**: a look, a player, a nav bar, pages, anything that lives on the phone. put the zips inside the pack, or name modules from the module store. when someone adds your pack they see the list with a switch on each, and every one they leave on is added like any other module. after that it's a normal module: they can change its settings or remove it on its own.

pack.json"modules": [...]

*→*

mochypck compilechecks every zip

*→*

add sheeta switch for each

*→*

added one by onechecked again

## In pack.json

```
"modules": [
  { "zip": "modules/neon-night.mochyymodule.zip" },
  { "zip": "modules/glass-bar.zip", "name": "Glass bar", "selected": false },
  { "store": "1311234567890123456", "item": "glass", "name": "Liquid Glass" }
]
```

- `zip` is a module zip next to `pack.json`. the tool copies it into the pack and takes its name from the zip's manifest, unless you give one.
- `store` is the number of a module's post in the module store, and `item` picks one module out of a store pack. mochy fetches it from the store when the pack is added, so give it a `name` people can read before that.
- `selected` is whether its switch starts on. default true.
- up to 32 modules per pack, and each zip up to 40 MB.

## What a zip in a pack can be

a zip inside a pack has to be something that only lives on the phone. the tool checks this when it builds the pack, and mochy checks it all again when the pack is added, so a pack made some other way gets the same answer.

| in the zip | ok? |
| --- | --- |
| a manifest.json, pictures, fonts, shaders, json for a look, player, bar or pages | yes ✓ |
| `"code"` in the manifest, or any `.apk`, `.dex`, `.jar` or `.so` | no, code only comes in as a provider |
| `"url"` in the manifest | no, a pack can't point mochy at a server of its choosing |
| another zip, apk or jar inside, even renamed to `.png` | no, mochy looks at what a file is, not just its name |
| paths like `../` that climb out of the folder | no |

## What mochy does when someone adds it

- **it never replaces a module you have.** if one of the modules is already on the phone and didn't come from this pack, its switch is off with "you already have it". an update of your own pack can update the modules it added itself.
- **store modules come only from the store.** a pack can name a store post by its number and nothing else, mochy fetches it with its own store sign-in, and it's checked exactly like adding it from the store. if you're not signed in to the store, the switch says so.
- **a module that doesn't go in doesn't stop the rest.** the pack and the other modules are still added, and a note says which one didn't and why.
- **removing the pack asks.** the remove dialog has a switch to take the modules it added too. it's off, so they stay unless you say so.

---

<a id="packs-json"></a>

# pack.json

every field, and every capability

you write `pack.json` by hand, and `mochypck compile` turns it into the small index at the front of the file. that index is what mochy reads to show the add sheet, so it never has to open your code just to tell people what the pack is.

## The pack

| field | what it is |
| --- | --- |
| `id` | never changes, it's how updates find the old pack. lowercase letters, numbers, `.` `_` `-`, up to 64. needed. |
| `name` | what people see. needed. |
| `version` | the version people see, like `1.2.0`. needed. |
| `versionCode` | a number that goes up with every release. default 1. |
| `description`, `author` | shown on the add sheet and the pack's page. |
| `sourceUrl` | a link to your project. |
| `minAppVersion` | the oldest mochy you made it for, like `9.0.0`. |
| `assetsDir` | a folder next to pack.json whose files go into the pack (icons, banners). |
| `icon`, `banner` | paths inside that folder. |
| `providers` | at least one, see below. |
| `modules` | modules the pack brings along, see [bring modules along](#packs-modules). |

## Each provider

| field | what it is |
| --- | --- |
| `id` | same rules as the pack's id, and no two providers can share one. needed. |
| `name`, `displayName` | its name, and the one shown in lists like the lyrics sources (same as `name` if you leave it out). |
| `entryClass` | the full name of your kotlin class. the tool checks it's really in your apk. needed. |
| `capabilities` | what it adds, from the table below. at least one. |
| `defaultPriority` | a priority number for the provider. default 100. |
| `enabledByDefault` | on as soon as the pack is added. default true. |
| `requiresAccount` | true when it only works after signing in. |
| `isLastResort` | for lyrics: only asked when no other source found any, handy for auto captions. |
| `icon`, `banner`, `projectName`, `projectUrl`, `websiteUrl` | for the provider's own page, so people know where the data comes from. |
| `choices`, `fields` | settings for the provider: `choices` are picks from a list (like a quality), `fields` are text boxes and switches (like a server link). |

## Each module

| field | what it is |
| --- | --- |
| `zip` | a module zip next to pack.json. use this or `store`, not both. |
| `store`, `item` | a module store post's number, and which module of a store pack. |
| `name` | what the add sheet shows. needed for a store module, taken from the manifest for a zip. |
| `selected` | whether its switch starts on. default true. |

## Capabilities

| name | shows as | what it means |
| --- | --- | --- |
| `audio` | Audio streams | finds a link mochy can play |
| `catalog` | Catalog & browse | a whole catalog through `CatalogModule` |
| `search` | Search | search and suggestions |
| `home` | Home feed | home shelves, explore, charts, moods and genres |
| `artist`, `album`, `playlist` | Artist / Album pages, Playlists | those pages and their songs |
| `radio` | Radio & up next | what plays after a song |
| `video` | Music videos | video streams |
| `lyrics` | Lyrics | one source or a bundle |
| `metadata` | Song info | stories, credits, album notes, genres |
| `cover` | Covers | album and song covers |
| `canvas` | Animated covers | covers that move |
| `artist_image`, `artist_video` | Artist photos, Artist videos | pictures and loops on artist pages |
| `account_sync` | Account sync | likes, playlists and history synced with an account |
| `look`, `audio_fx` | Looks & skins, Audio effects | looks and mixer effects, from code |

the byte-by-byte layout of the file is in [docs/SPEC.md](https://github.com/realidkroo/mochypck/blob/main/docs/SPEC.md) on github, if you want to write your own reader.

---
