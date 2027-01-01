<!-- Servidores de canciones/letras/info, efectos de audio, zips con código, scripts JS -->

# Índice de este archivo

- Song sources (`#modules-web`)
- Lyrics providers (`#modules-lyrics`)
- Song info providers (`#modules-metadata`)
- Audio effects (`#modules-audio`)
- Zip modules (`#modules-zip`)
- Scripts (`#modules-js`)

---

<a id="modules-web"></a>

# Song sources

songs from your own server, played by mochy

a song source is a small HTTPS service (a **web module**). mochy calls it with plain GETs and reads json back. people add it by pasting its base link (`https://my-flac.example`) or its manifest's link. every request carries `Accept: application/json`, `User-Agent: Mochy` and your [settings](#modules-settings) as query parameters.

GET /manifest.json

GET /search?q=

GET /stream/{id}

the same server can also be a [lyrics provider](#modules-lyrics) and a [song info provider](#modules-metadata), just answer those calls too and list them in `resources`.

**Upgrading an existing provider?** Keep your current three endpoints. If audio, artwork or redirects use another host, add each hostname to `domains` before distributing the update. Enable the module and tap its name in Search to try it.

## /manifest.json

```
{
  "id": "my-flac",
  "name": "My FLAC",
  "version": "1.2",
  "description": "My own library, lossless",
  "author": "someone",
  "icon": "https://my-flac.example/icon.png",
  "resources": ["search", "stream", "album", "artist"],
  "domains": ["audio.example.org", "art.example.org"],
  "allowDownloads": false,
  "checkValidLossless": true,
  "settings": [
    { "key": "quality", "default": "lossless", "options": ["lossless", "hires", "high"] },
    { "key": "region", "label": "Catalog", "options": ["us", "jp"] }
  ]
}
```

The service host is included automatically. Use exact hostnames, without paths, ports or wildcards. Public requests and audio use HTTPS. For a local server, enter its local address and enable **Allow HTTP** in Security & privacy. Review recent hostnames and HTTP status codes on the installed module’s page.

- `allowDownloads` defaults to true. Set it to false to exclude this source from Mochy downloads. This setting controls the app’s download feature. Protect access on your server too.
- `checkValidLossless` defaults to false. When enabled, Mochy requests high stereo or lower unless Android reports a wired, USB or digital output. This is a device check. It cannot guarantee bit-perfect audio. Offer a lossy `high` option to save bandwidth.
- Use the same manifest for [lyrics](#modules-lyrics), [credits and covers](#modules-metadata), [settings](#modules-settings) and [a theme](#modules-theme). Declare the resources you serve.

## Network security & domains

From 10.3.2, web modules can request their own host and the exact hostnames in `domains`. Public requests require HTTPS.

- **No silent third-party tracking or proxy abuse:** Previously, a module could return a stream/cover URL or a `302` redirect to any server on the internet without the user knowing-leaking IP addresses and listening history to undisclosed servers, or abusing the phone to probe arbitrary or local-network hosts.
- **No MITM or downgrade attacks:** Requiring HTTPS on public hosts and blocking `https://` → `http://` redirect downgrades keeps searches, settings, and audio streams from being intercepted or modified on public Wi-Fi or ISP networks.
- **No cross-origin header or body leaks:** When a redirect crosses to another host, port, or scheme, Mochy strips all headers except `Accept`, `User-Agent`, and `Range`, and refuses to forward request bodies (except on `303`).

**Module broken with 403 after 10.3.2?** Open the installed module’s page in Mochy to see which hostname was blocked, then add every external audio, CDN, or artwork hostname to `"domains": [...]` in your `manifest.json` (exact HTTPS hostnames, no wildcards).

### Review a blocked website

Open the module’s page and check **Recent network activity**. If the developer supplied no website list, a blocked public HTTPS host can appear under **Allowed websites**. Verify the exact hostname with the developer, turn on its switch, then retry the action. Revoke access with the same switch. Allowing one host leaves its subdomains blocked.

For a module that declares a list, the developer must add any missing hosts in an update. Include every host used for redirects, playlists, keys and audio segments. Never ask listeners to enable local HTTP to fix a public CDN.

## Searching and browsing

When listeners choose your source, Mochy sends their search words in `q`. Give each recording a stable ID, including distinct IDs for alternate cuts. Selecting a track uses that ID directly. Search badges come from your metadata. The player separately checks the audio format for automatic upgrades.

```
{
  "tracks": [
    {
      "id": "track-17",
      "title": "After Rain",
      "artist": "Nara",
      "artistId": "artist-3",
      "album": "Cloud Atlas",
      "albumId": "album-8",
      "duration": 209,
      "codec": "FLAC",
      "quality": "HI_RES_LOSSLESS",
      "sampleRate": 96000,
      "bitDepth": 24,
      "explicit": false
    }
  ]
}
```

For a tappable album or artist credit, declare `album` or `artist` and return its ID on the track. Answer `GET /album?id=album-8` and `GET /artist?id=artist-3` with the same `tracks` array. Order album tracks as listeners should hear them. The app reads up to 80 rows per response. Avoid repeating IDs.

## Playing a song

song plays

*→*

/searchfirst artist + title

*→*

mochy picks the matchstudio, not the remix

*→*

/stream/{id}

*→*

plays it

### GET /search?q=<artist title>&quality=…

mochy searches with the first artist and the title without extras: no "(feat. …)", "(Official Video)" or "- Remastered". A matching request can look like `/search?q=benny%20blanco%20eastside&title=Eastside&artist=benny%20blanco&quality=LOSSLESS`. Accept a plain `q` too. If no recording plays, Mochy can retry by title and on Android 10 or later try a Latin transliteration, including kana. Send original spellings and ISRC where possible. Transliterations can be ambiguous.

```
{ "tracks": [ {
  "id": "123", "title": "Eastside", "artist": "benny blanco, Halsey, Khalid",
  "album": "Eastside", "duration": 173, "isrc": "USUM71809132",
  "streamURL": "https://audio.example.org/123.flac"
} ] }
```

- `id` and `title` are needed. give `artist`, `album`, `duration` and `isrc` too: they're how mochy's matcher tells the studio song from a remix, a live take or a sped up one.
- `duration` is in seconds (anything over 10000 is read as ms).
- `streamURL` is optional. when it's there, mochy skips the stream call.
- return a handful of results, 5 to 10, best first.

### GET /stream/{id}?quality=…

```
{ "url": "https://audio.example.org/123.flac", "format": "flac", "codec": "flac", "quality": "LOSSLESS", "sampleRate": 44100, "bitDepth": 16 }
```

- **kind of stream:** `format` or `manifest` saying `hls`/`m3u8` plays as hls, `dash`/`mpd` as dash. anything else plays as one file. byte ranges are welcome, seeking uses them.
- **codec** names it for the format badge: `flac`, `alac`, `aac`, `opus`, `mp3`, `eac3`, `eac3-joc`/`atmos`.
- **encrypted:** a stream marked `"encrypted": true` is passed over, mochy has no keys for it.
- **sample rate:** give `sampleRate` and `bitDepth`. a flac the phone can't decode at that rate is passed over instead of playing silence. without them, mochy reads "96 kHz" and "24-bit" out of `quality`.
- **redirects:** declare every CDN hostname, including HLS keys and segments. When a redirect changes origin, credentials such as Authorization and Cookie are dropped. Use short-lived signed URLs on the target host.

## Quality and dolby atmos

- **stream:** lossless (default), hi-res, high or low, sent as `quality=`. if your manifest declares a `quality` setting, mochy sends the option whose name matches best (`lossless`, `flac`, `hires`, `24bit`, `high`, `320`, `low`…). if not, it sends tidal's names: `LOSSLESS`, `HI_RES_LOSSLESS`, `HIGH`, `LOW`.
- **dolby atmos:** stereo (default) or atmos. atmos is only asked for when the phone can decode it (`atmos=auto`, or your declared `atmos` setting's "on" option).
- mark an atmos mix in search results with `"atmos": true` (or `atmos`/`joc`/`ec+3` in `audioMode`, `audioModes`, `audioQuality` or `format`). mochy picks the row that matches the person's choice.
- **data saver** asks for high instead of lossless or hi-res while it's working.

## Matching, upgrades and server load

Mochy can probe up to four close matches when one stream fails or its quality is lower than requested. Keep versions such as live, acoustic and remix in the title. Return durations measured from the audio. Automatic swaps require two known lengths within about 1.33% of the playing track, with a tolerance between 0.4 and 2 seconds.

For fast start, place the source before the catalog in streaming order. Mochy prepares a muted player, compares timing and loudness, and checks the selected decoder’s input format before the handoff. A Hi-Res selection can move through CD quality first, then try the same ID at a higher sample rate. Listeners can tap **Undo** after a switch. A lossless container alone cannot establish the provenance of a recording.

Identical outstanding web lookups share a request. Send `429` and `Retry-After` in seconds or as an HTTP date to pause requests to that host for the module. The default is one minute, limited to one day. On a failed search or stream request, return a short explanation for diagnostics. Keep credentials and private information out of the text.

```
{"error": "This recording is unavailable in your region."}
```

## Optional support sheet

Add this object to the manifest. Listeners can open it from your page. Omit `afterStreams` for manual use only. A custom icon for a web module uses HTTPS and an approved host. The external destination is visible before the listener opens it.

```
{
  "support": {
    "url": "https://ko-fi.com/yourname",
    "icon": "https://art.example.org/support.png",
    "label": "Help cover hosting",
    "message": "Contributions keep our archive online. Thank you for listening.",
    "afterStreams": [4, 15]
  }
}
```

Choose one to four distinct positive listen counts per local day. Here the fourth and fifteenth qualifying listens can trigger a reminder after the player closes. The shared budget for these provider prompts is four per day and twenty in any seven days. A listener can stop reminders. Playing too few songs or dismissing prompts does not create a quota to fill.

## Distributing updates

Keep the same base URL and ID. Change the manifest version when you ship. Listeners can opt into automatic updates for linked providers during the normal module update check. New hostnames, resources or additional access require review. A Store listing can show your module page, counts and charts. A private HTTPS link works independently of the Store.

Prefer a client-side provider? Build a [.mochypck](#packs-make). A pack implements the module API on the device. The web catalog endpoints on this page apply to HTTPS sources.

## A minimal song source

a cloudflare worker serving your own files. free, and no server to look after:

```
// worker.js: a tiny Mochy song source
const SONGS = [
  { id: "1", title: "My Song", artist: "Me", album: "Demo", duration: 201, url: "https://example.com/my-song.flac" },
];

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/manifest.json") {
      return json({ id: "my-songs", name: "My Songs", version: "1.0", description: "My own FLACs", domains: ["example.com"], resources: ["search", "stream"] });
    }
    if (url.pathname === "/search") {
      const words = (url.searchParams.get("q") || "").toLowerCase().split(" ");
      const found = SONGS.filter((s) => words.every((w) => `${s.artist} ${s.title}`.toLowerCase().includes(w)));
      return json({ tracks: found.map(({ url, ...track }) => track) });
    }
    const stream = url.pathname.match(/^\/stream\/(.+)$/);
    if (stream) {
      const song = SONGS.find((s) => s.id === decodeURIComponent(stream[1]));
      return song ? json({ url: song.url, codec: "flac", quality: "LOSSLESS" }) : json({ error: "not found" }, 404);
    }
    return json({ error: "not found" }, 404);
  },
};
```

deno deploy, vercel and netlify work the same way. github alone can't host a song source: it only serves files, and mochy needs an answer that depends on the song.

---

<a id="modules-lyrics"></a>

# Lyrics providers

your lyrics, word by word, in mochy's lyrics

a lyrics provider is a module that answers one question: "what are the lyrics of this song?". it can be a server (this page), or a [script](#modules-js) for JS Modules. once it's on, it's one of mochy's lyrics sources like the built-in ones.

## How mochy uses it

a song starts

*→*

mochy asks every lyrics source at once

*→*

grades the answersword synced › line synced › plain

*→*

shows the best one

- a lyrics module you turn on goes **first** in the lyrics sources, so when two answers are just as good, yours wins.
- in the player, the lyrics menu → **lyrics provider** lists your module by its name, with what it found ("word synced", "line synced", "plain", "· duet") so people can pick it by hand.
- modules that bring lyrics are asked in the order of the modules page.

## The manifest

```
{
  "id": "my-lyrics",
  "name": "My Lyrics",
  "version": "1.0",
  "description": "Word by word lyrics from my own collection",
  "icon": "https://my-lyrics.example/icon.png",
  "resources": ["lyrics"]
}
```

just `"lyrics"` in `resources`, nothing else, and it's a lyrics provider only: no songs, no look.

## GET /lyrics?title=&artist=&album=&duration=&isrc=

- `title` as mochy knows it.
- `artist` is every artist joined with `", "`.
- `duration` in seconds, `album` and `isrc` when mochy knows them.
- plus every [setting](#modules-settings) of yours as a query parameter.

answer with json, timed lyrics in `syncedLyrics` (always preferred) or untimed in `plainLyrics`. `lrc` and `lyrics` are read too, and so is a plain text body. answer 404 or `{}` when you don't have the song.

```
{ "syncedLyrics": "[00:12.34] first line\n[00:15.80] second line" }

{ "plainLyrics": "first line\nsecond line" }
```

## The lyrics formats mochy understands

### Line by line (lrc)

```
[00:12.34] I've been walking down this road
[00:15.80] with the radio on
```

one line each, `[minutes:seconds.hundredths]` (or thousandths). a line can carry several times, like `[00:30.00][01:45.00]`, for a repeated chorus.

### Word by word

put each word's time in angle brackets after the line's time. this is what lights up word by word in mochy's lyrics:

```
[00:12.34]<00:12.34> I've <00:12.71> been <00:12.95> walking <00:13.60> down <00:13.92> this <00:14.20> road
[00:15.80]<00:15.80> with <00:16.05> the <00:16.20> ra<00:16.42>dio <00:16.90> on
```

each word lasts until the next one starts (the last one until the next line). syllables work too, like `ra` `dio` above: mochy joins pieces that have no space between them back into one word.

### Duets and background vocals

```
[00:40.10]{agent:v1}<00:40.10> I <00:40.40> said
[00:42.00]{agent:v2}<00:42.00> you <00:42.30> said
[00:42.10]{bg}<00:42.10> (oh <00:42.60> oh)
```

- `{agent:v1}` and `{agent:v2}` mark who sings. with two or more singers mochy treats the song as a duet, and the lyrics provider list says "duet" next to your module.
- `{bg}` right after the time marks a background vocal, shown smaller under the main line.
- both work in plain line lrc too.

## A whole lyrics provider

```
// worker.js: lyrics from a little collection, matched by artist and title
const LYRICS = {
  "me|my song": "[00:12.34]<00:12.34> hello <00:12.80> world\n[00:15.00]<00:15.00> it's <00:15.30> me",
};

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/manifest.json") {
      return json({ id: "my-lyrics", name: "My Lyrics", version: "1.0", resources: ["lyrics"] });
    }
    if (url.pathname === "/lyrics") {
      const artist = (url.searchParams.get("artist") || "").split(",")[0].trim().toLowerCase();
      const title = (url.searchParams.get("title") || "").toLowerCase();
      const found = LYRICS[`${artist}|${title}`];
      return found ? json({ syncedLyrics: found }) : json({}, 404);
    }
    return json({ error: "not found" }, 404);
  },
};
```

the same thing as a script: `getTrackLyrics(track)` returning `{ syncedLyrics }`, see [scripts](#modules-js).

tips: answer within a few seconds (mochy waits up to 20 s, but people see the other sources first). match loosely: titles come with different capitals, "feat." bits and dashes. send `404` rather than empty lyrics, an empty answer counts as "no lyrics" anyway.

---

<a id="modules-metadata"></a>

# Song info providers

genre, credits, release, and what a song is about

a song info (metadata) provider tells mochy about a song. what it says shows up in **about song** in the player: the genre, when it came out, who wrote and produced it, the label, a sharper cover, and a paragraph about the song.

## How mochy uses it

- when about song opens, mochy asks every song info module at once, along with its own sources (musixmatch, wikipedia, genius). each gets 12 seconds.
- each fact comes from the **first module on your list** that knows it, then from mochy's own sources. so one module can give the genre and another the writers.
- your `about` text is one of the sources people can pick under about, listed as **modules**.

## The manifest

```
{ "id": "my-info", "name": "My Info", "version": "1.0", "description": "Credits from my database", "resources": ["metadata"] }
```

## GET /metadata?title=&artist=&album=&duration=&isrc=

the same question as [lyrics](#modules-lyrics). answer with what you know, leave out what you don't:

```
{
  "album": "Short n' Sweet", "releaseDate": "2024-04-11", "genres": ["Pop", "Disco"],
  "writers": ["Sabrina Carpenter", "Amy Allen", "Steph Jones", "Julian Bunetta"],
  "producers": ["Julian Bunetta"], "label": "Island",
  "about": "A playful summer song about being someone's favourite drink.",
  "coverUrl": "https://…/cover-3000.jpg", "isrc": "USUM72401994"
}
```

| field | what it is | also read as |
| --- | --- | --- |
| `album` | the album it's on |  |
| `releaseDate` | `"2024-04-11"`, `"2024-04"` or `"2024"` | `released`, `year` |
| `genres` | a list, or one string with commas | `genre` |
| `writers`, `producers` | a list, or one string with commas |  |
| `label` | the record label |  |
| `about` | a paragraph or two about the song | `description` |
| `coverUrl` | a sharper cover, https | `cover`, `artwork` |
| `isrc` | the recording's code |  |

answer 404, or `{}`, when you don't know the song. an answer with nothing in it counts as not knowing it.

## A whole song info provider

```
// worker.js: song info from a small table
const INFO = {
  "me|my song": { genres: ["Indie"], releaseDate: "2026", writers: ["Me"], about: "The first song I ever finished." },
};

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/manifest.json") {
      return json({ id: "my-info", name: "My Info", version: "1.0", resources: ["metadata"] });
    }
    if (url.pathname === "/metadata") {
      const artist = (url.searchParams.get("artist") || "").split(",")[0].trim().toLowerCase();
      const found = INFO[`${artist}|${(url.searchParams.get("title") || "").toLowerCase()}`];
      return found ? json(found) : json({}, 404);
    }
    return json({ error: "not found" }, 404);
  },
};
```

one server can be all three: a song source, a lyrics provider and a song info provider. list `["search", "stream", "lyrics", "metadata"]` and answer every call.

---

<a id="modules-audio"></a>

# Audio effects

your own effects in the mixer, from a liveprog script or native C/C++ code

an audio effects module brings effects straight into **audio fx → mixer**. while it's on, each processor appears under **add effect** grouped under your module's name, and people can drop it on any bus just like mochy's built-ins: same knob cards, presets, bypass, meters and reordering. turn the module off and its effects cleanly pass audio through until switched back on.

liveprog (.eel)**Script effects (any zip)**

jamesdsp's eel2 language - one tiny text file per effect, runs sandboxed on any phone, no signing key needed, with an on-phone editor and console.

native (.so)**Native C/C++ DSP (code modules)**

heavy dsp via `mochy_fx.h`: custom meters, full surround channels, and raw bitstream access (like e-ac-3 objects). requires a signed code zip.

## The manifest

add an `audio` array (or `"audio": { "processors": [ ... ] }`) to any `manifest.json` - up to **32 processors** per module. a module can bring audio effects alongside a look, player, or song source in the same zip:

```
{
  "id": "warm-things",
  "name": "Warm things",
  "version": "1.0",
  "description": "Tape warmth and a soft widener",
  "audio": [
    {
      "id": "tape",
      "name": "Tape warmth",
      "category": "Colour",
      "description": "Rounds off the top and thickens the middle",
      "script": "dsp/tape.eel",
      "presets": [
        { "name": "Gentle", "values": { "drive": 3, "tone": -10 } },
        { "name": "Pushed", "values": { "drive": 9, "tone": 5 } }
      ]
    },
    { "id": "wide", "name": "Soft wide", "script": "dsp/wide.eel" }
  ]
}
```

zip it with the scripts beside it: `manifest.json`, `dsp/tape.eel`, `dsp/wide.eel`.

| field | what it is |
| --- | --- |
| `id` | 1–64 characters: letters, numbers, `.` `_` `-`. saved mixes point at it, so keep it stable across versions |
| `name` | what the add-effect sheet and mixer card show (falls back to `id`) |
| `category` | group heading in the add sheet; uses your module's name when left out |
| `description` | subtitle under the name; reads the script's `desc:` line when left out |
| `script` | relative path to the `.eel` file inside the zip (up to **512 KB**) |
| `presets` | array of `{ "name", "values": { "knob": number } }`; knobs you leave out stay at their default |
| `native` | for signed code modules only: filename of a `.so` library (e.g. `"libmyfx.so"`, no folder slashes) instead of `script` |

## Writing a LiveProg (`.eel`) script

knobs are declared at the top of the file before the first `@section` - mochy turns them into real mixer sliders and pickers automatically:

```
desc: Tape warmth
tags: colour

// knobs: name:default<min,max,step>Label
drive:3<0,12,0.5>Drive (dB)
tone:0<-20,20,1>Tone
mode:0<0,2,1{Soft,Hard,Fold}>Curve

@init
k = 1;

@slider
// runs whenever a knob moves, without restarting the script
k = exp(drive * 0.1151292546);
t = 0.5 + tone / 50;

@sample
spl0 = tanh(spl0 * k) / k * (1 + t) * 0.5 + spl0 * (1 - t) * 0.5;
spl1 = tanh(spl1 * k) / k * (1 + t) * 0.5 + spl1 * (1 - t) * 0.5;
```

| section / syntax | when it runs & what it gives you |
| --- | --- |
| `desc: ...` | default description shown if the manifest leaves `description` out |
| `tags: reverb` / `delay` | enables mochy's measured impulse-response decay picture on the card |
| `var:def<min,max,step>Label` | liveprog knob syntax; JSFX style `slider1:gain=0<-24,24,0.1>Gain` works too |
| `<0,2,1{A,B,C}>Label` | braces turn a numeric knob into a labelled choice picker |
| `@init` | runs once when the effect starts (or resets); `srate` holds the current sample rate |
| `@slider` | runs whenever a knob moves so playback keeps going seamlessly. without `@slider`, mochy re-runs `@init` with the new values and crossfades smoothly, just like jamesdsp |
| `@block` | runs once per audio buffer, with `samplesblock` set to the buffer frame count |
| `@sample` | runs once per sample with stereo `spl0` (left) and `spl1` (right) to read and write |

every jamesdsp dsp helper is built in: fft and stft, filter design, convolution, polyphase filterbanks, linear algebra, and `printf(...)` (output goes straight to the effect's console).

## Script sandbox & safety

liveprog scripts run tightly sandboxed: no reading or writing files, no listing or changing folders, no threads, no sleep. a script that produces non-finite numbers (`NaN` or `Inf` from divide-by-zero) is muted for those samples instead of blowing out the mix, and one too slow to keep up with real-time audio is automatically paused with a **resume** button on its card. because of this, `.eel` zips from anyone are safe to install.

## Testing on your phone

- **skip zipping while iterating:** open **audio fx → mixer → add effect → open a script file** to load any `.eel` straight from storage.
- **built-in editor & console:** tap **edit script** on the effect's card - **check** compiles it with the real engine and highlights the exact line of any error, and **show console** displays your `printf` output live.
- **decay graph:** add `tags: reverb` or `tags: delay` at the top of a time-based effect to preview its impulse tail right on the card.

## Native effects (`mochy_fx.h`)

for heavy dsp or multi-channel/bitstream processing, a [signed code zip](#modules-zip) can ship a shared library and list it with `"native"`:

```
"audio": [ { "id": "objects", "native": "libmyfx.so" } ]
```

the library exports one C function, `mochy_fx_processors(int* count)` (`MOCHY_FX_ENTRY`), returning pointers to `mochy_fx_processor` structs with `abi = MOCHY_FX_ABI` (`1`) from [`modules/api/native/mochy_fx.h`](https://github.com/realidkroo/Mochy-Music/blob/main/modules/api/native/mochy_fx.h). every processor returned shows up automatically under your module's name.

### Parameter scales (`mochy_fx_param.scale`)

| constant | value | how the knob behaves |
| --- | --- | --- |
| `MOCHY_FX_LINEAR` | `0` | linear sweep from `min` to `max` |
| `MOCHY_FX_LOG` | `1` | logarithmic sweep (frequencies, times) |
| `MOCHY_FX_INT` | `2` | whole integer steps |
| `MOCHY_FX_CHOICE` | `3` | picker with pipe-separated labels in `choices` (e.g. `"Off|Room|Hall"`) |
| `MOCHY_FX_TOGGLE` | `4` | on/off switch |

### Processor flags (`mochy_fx_processor.flags`)

| flag | bit | what it unlocks |
| --- | --- | --- |
| `MOCHY_FX_ALL_CHANNELS` | `1` | calls `process_all(self, channels, count, frames)` with every surround channel at once in android's channel order, instead of `process` per stereo pair |
| `MOCHY_FX_BITSTREAM` | `2` | calls `bitstream(self, data, size, time_us)` with each encoded frame (e-ac-3 and friends) in order before the decoder runs; frame *k*'s decoded bed is the *k*-th run of the codec's frame length after `reset` |
| `MOCHY_FX_STEREO_ONLY` | `4` | tells mochy the effect only shapes left vs right, so mono lanes (centre, lfe) are skipped |
| `MOCHY_FX_SHOWS_TAIL` | `8` | mochy renders the processor's impulse response for the card's decay picture |

### Callbacks & threading contract

- **lifecycle (worker thread):** `create(rate, max_block, channels)` (return `NULL` if unsupported), `destroy(self)`, and the first `set_params(self, values)`.
- **audio (playback thread):** `reset(self)` (on seek or track change), `set_params(self, values)` (values already clamped, in `params` order), `process(self, left, right, frames)` (or `process_all` / `bitstream`).
- **optional:** `latency(self)` (delay in samples) and `read_meters(self, out)` (fills one float per declared `mochy_fx_meter`).
- **realtime rule:** each instance is only ever touched by one thread at a time, and `process` / `process_all` / `bitstream` must **never block, lock, or allocate**.

native audio libraries must be signed with mochy's own key. mochy itself ships no atmos object decoder; one built on third-party code keeps its licence in its own module.

liveprog runs jamesdsp's eel2 engine by james fung, as packaged in jdsp4linux by tim schneeberger (thepbone).

---

<a id="modules-zip"></a>

# Zip modules

a module as one file

a zip is a module someone can send as a file, or attach to a github release. the layout rules are on [file structure](#modules-files).

- a zip **without a `url`** lives on the phone. it never touches the network, and its page has no server to check. looks, players, bars and pages are zips like this.
- a zip that plays songs, lyrics or song info **needs a `url`**, and is then added just like pasting that link. the difference is that the manifest and its pictures come from the file. without one, mochy says the zip "doesn't say where from".

```
{ "id": "my-flac", "name": "My FLAC", "icon": "icon.png", "url": "https://my-flac.example", "resources": ["search", "stream"] }
```

## Zips with their own code

A ZIP can bundle a Kotlin module built against `:modules:api`. Only code signed with a recognized Mochy key can run inside the app process. Mochy blocks other executable ZIPs by default, including unsigned ones.

### Review a community ZIP

1. Check the developer and download source. A name in a manifest is a claim anyone can make. Compare the certificate fingerprint or unsigned file hash with a trusted copy from the developer.
2. In **Settings → Security & privacy → Allow untrusted script modules**, choose **For one week** or **Until I turn it off**. Read the warning, type `allow scripts` and confirm.
3. Add one ZIP at a time. Review the module kind and requested websites. Tap the extra count to see all hosts. Only continue if you trust the module, then type `accept risk` and confirm.
4. Enable the module on its page. Review or revoke individual hosts under **Allowed websites**. Switching off script access also stops previously approved ZIP scripts. Turning it back on allows those copies to run again.

Mochy loads community ZIP code in its isolated Android service. A module can still send your searches, song details and information you give it to allowed hosts. Never enter your Mochy password. Each new code file needs review. The switch does not change [pack signature requirements](#packs) or the separate [JS Modules](#modules-js) importer.

### Build a compatible ZIP

```
community.mochyymodule.zip
├── manifest.json
└── module.apk
```

```
{
  "id": "example.music",
  "name": "Example Music",
  "author": "Example Studio",
  "resources": ["search", "stream", "lyrics", "metadata"],
  "domains": ["music.example.org", "cdn.example.org"],
  "code": "module.apk"
}
```

Use the same unique ID in the manifest and the compiled provider. Declare every feature it implements. Include the module entry metadata and bridge in the APK. Community ZIPs need Android 8 or later, a single DEX on Android 8.0, at most 64 MiB of DEX in total, and no native libraries, mixer effects or account sign-in flow. Use a separate declarative ZIP for custom player assets.

List exact HTTPS hosts as described in [network security](#modules-web). A community ZIP with no list starts without website access. Sign updates with a stable key so listeners can verify continuity. A changed key or a new unsigned file gets separate storage and website grants.

---

<a id="modules-js"></a>

# Scripts

songs, lyrics and song info from javascript

**JS Modules** is a module that runs javascript. it lives in its own project (`mochy-js-modules`), not in the app. once it's added, add scripts on its page under sources with **add from a file or a link**: a zip, or a link to a zip, a script, an index, or another server's link. one zip can hold many scripts.

each source has its icon, a dot (green if it worked the last time it was asked, amber if not, with the reason under it) and a line saying what it is: script · songs · lyrics · v1.2 · someone. swipe a source left to remove it. **check sources** asks every one once.

## What a script exports

any of these four. songs need the first two together, lyrics and song info can come with them or alone, so a script can be just a lyrics provider.

```
// module.exports, export async function, export default {...} and export { a as b } all work
module.exports = {
  // songs: search, then the stream of the row Mochy picked
  async searchTracks(query, limit, context) {
    const quality = context.settings.quality.value;   // LOSSLESS, HI_RES_LOSSLESS, HIGH or LOW
    const res = await fetch('https://my-flac.example/search?q=' + encodeURIComponent(query));
    const data = await res.json();
    return { tracks: data.items.map(t => ({
      id: String(t.id), title: t.title, artist: t.artist, album: t.album,
      duration: t.seconds,                 // seconds
      audioQuality: 'LOSSLESS'             // optional, a row that says it's lossless wins a tie
    })) };
  },
  async getTrackStreamUrl(id, quality, context) {
    const res = await fetch('https://my-flac.example/stream/' + id + '?quality=' + quality);
    const data = await res.json();
    return { streamUrl: data.url, track: { mimeType: 'audio/flac', bitDepth: 16, sampleRate: 44100 } };
  },

  // lyrics: timed lyrics as LRC (word timed works too), or plain lines
  async getTrackLyrics(track, context) {
    const res = await fetch('https://my-lyrics.example/get?artist=' + encodeURIComponent(track.artists[0]) + '&title=' + encodeURIComponent(track.title));
    const data = await res.json();
    return { syncedLyrics: data.lrc };     // or { plainLyrics }, or just the text as a string
  },

  // song info for About song
  async getTrackMetadata(track, context) {
    return { genres: ['Pop'], releaseDate: '2024-04-11', writers: ['Amy Allen'], about: 'A summer song.' };
  }
};
```

- `searchTracks` answers `{ tracks: [...] }`. `artists: [...]` and `durationMs` are read too.
- `getTrackStreamUrl` answers `{ streamUrl, track }`, or just the link. an `.m3u8` or `.mpd` link (or an hls/dash `mimeType`) plays as that kind of stream. `"encrypted": true` is passed over.
- `getTrackLyrics` answers `{ syncedLyrics }`, `{ lrc }`, `{ lyrics }`, `{ plainLyrics }` or a string, in any of the [lyrics formats](#modules-lyrics). every lyrics script is asked at once, and the first on the list with timed lyrics wins.
- `getTrackMetadata` answers the same object as a server's [/metadata](#modules-metadata). each fact comes from the first script on the list that knows it.
- `track` is `{ title, artist, artists, album, duration, durationMs, isrc }`: `artist` is every artist joined with ", ", `artists` the list, `duration` seconds.
- a function that throws or answers nothing just means that script didn't have it. return `null` when you don't know the song.

## What a script can use

`fetch` (text, json and binary both ways: `arrayBuffer()`, `blob()`, a `Uint8Array` body), `setTimeout`, `setInterval`, `console`, `URL`, `URLSearchParams`, `Headers`, `AbortController`, `TextEncoder`/`TextDecoder`, `atob`/`btoa`, `crypto.randomUUID`, `queueMicrotask`, `performance.now` and `structuredClone`. there's no `require` and no `import`.

- a call that runs past 20 s is stopped. timers never hold an answer up: one that isn't due yet runs the next time the script is used.
- keep a login token in a top-level variable, the script keeps running between calls. a script gets up to three interpreters side by side when several songs or downloads need it, and each one starts the script once.

## The zip

```
my-scripts.zip
├── index.json        // optional: names, icons, authors, versions
├── tidal.js
└── lyrics.js
```

```
{ "category:music": [
  { "id": "tidal", "name": "Tidal", "author": "someone", "version": "1.2",
    "icon": "https://example.com/tidal.png", "tags": ["LOSSLESS", "HI-RES"], "download": "tidal.js" },
  { "id": "lyrics", "name": "My Lyrics", "download": "lyrics.js" }
] }
```

- `index.json` lists the scripts under any `"category:…"` key. `icon` is a link, or a path next to the index when the index came from a link.
- `download` can be a link too, and the script is fetched when it's added.
- without an index, every `.js` that has any of the four functions becomes a script named after its file. a `manifest.json` whose `main` names the script works too.
- adding a script with the same `id` again updates it.

a server's link pasted on JS Modules' page stays in its list instead of becoming a module of its own, so it's asked together with the scripts, going by the `resources` and `icon` in its manifest. a zip or link with no script, but a manifest that names a `url`, is added as its own module instead.

---
