import { DemoTrack } from '../types/mochy';

export interface ParsedLocalAudioMetadata {
  title?: string;
  artist?: string;
  album?: string;
  coverDataUrl?: string;
  lyricsRaw?: string;
  lyrics?: { time: number; text: string; words: string[] }[];
  coverColors?: [string, string, string];
  accent?: string;
  codec: string;
  sizeMb: string;
}

function bytesToDataUrl(bytes: Uint8Array, mime = 'image/jpeg'): string {
  let bin = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return `data:${mime};base64,${btoa(bin)}`;
}

function decodeText(bytes: Uint8Array, encodingByte = 0): string {
  try {
    if (encodingByte === 1 || encodingByte === 2) {
      // UTF-16 with BOM or BE
      const hasBom = bytes.length >= 2 && ((bytes[0] === 0xff && bytes[1] === 0xfe) || (bytes[0] === 0xfe && bytes[1] === 0xff));
      const enc =
        encodingByte === 2 || (hasBom && bytes[0] === 0xfe)
          ? 'utf-16be'
          : 'utf-16le';
      return new TextDecoder(enc).decode(bytes).replace(/^\uFEFF/, '').replace(/\0+$/g, '').trim();
    }
    if (encodingByte === 3) {
      return new TextDecoder('utf-8').decode(bytes).replace(/\0+$/g, '').trim();
    }
    return new TextDecoder('iso-8859-1').decode(bytes).replace(/\0+$/g, '').trim();
  } catch {
    return new TextDecoder().decode(bytes).replace(/\0+$/g, '').trim();
  }
}

export function parseLrcText(
  raw: string,
  durationSec = 180
): { time: number; text: string; words: string[] }[] {
  const lines = raw.split(/\r?\n/);
  const timed: { time: number; text: string; words: string[] }[] = [];
  const plain: string[] = [];

  const timeTagRegex = /\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    // Skip LRC metadata tags like [ar:...], [ti:...]
    if (/^\[(ti|ar|al|au|by|offset|length|re|ve):/i.test(trimmed)) continue;

    const matches = Array.from(trimmed.matchAll(timeTagRegex));
    const lyricText = trimmed.replace(timeTagRegex, '').trim();
    if (!lyricText) continue;

    if (matches.length > 0) {
      for (const m of matches) {
        const min = parseInt(m[1], 10) || 0;
        const sec = parseInt(m[2], 10) || 0;
        const fracStr = m[3] || '0';
        const frac = parseInt(fracStr, 10) / (fracStr.length === 3 ? 1000 : fracStr.length === 2 ? 100 : 10);
        const time = min * 60 + sec + frac;
        timed.push({
          time,
          text: lyricText,
          words: lyricText.split(/\s+/).filter(Boolean),
        });
      }
    } else {
      plain.push(lyricText);
    }
  }

  if (timed.length > 0) {
    return timed.sort((a, b) => a.time - b.time);
  }

  if (plain.length > 0) {
    const step = Math.max(2.5, (durationSec * 0.88) / Math.max(1, plain.length));
    return plain.map((txt, idx) => ({
      time: Math.round(idx * step),
      text: txt,
      words: txt.split(/\s+/).filter(Boolean),
    }));
  }

  return [];
}

function parseId3v2(buf: Uint8Array): {
  title?: string;
  artist?: string;
  album?: string;
  coverDataUrl?: string;
  lyricsRaw?: string;
} {
  if (buf.length < 10 || buf[0] !== 0x49 || buf[1] !== 0x44 || buf[2] !== 0x33) {
    return {};
  }
  const majorVer = buf[3];
  const flags = buf[5];
  const tagSize =
    ((buf[6] & 0x7f) << 21) |
    ((buf[7] & 0x7f) << 14) |
    ((buf[8] & 0x7f) << 7) |
    (buf[9] & 0x7f);
  const limit = Math.min(buf.length, 10 + tagSize);

  let pos = 10;
  // Extended header skip
  if (flags & 0x40 && pos + 4 < limit) {
    const extSize =
      majorVer === 4
        ? ((buf[pos] & 0x7f) << 21) | ((buf[pos + 1] & 0x7f) << 14) | ((buf[pos + 2] & 0x7f) << 7) | (buf[pos + 3] & 0x7f)
        : (buf[pos] << 24) | (buf[pos + 1] << 16) | (buf[pos + 2] << 8) | buf[pos + 3];
    pos += Math.max(4, extSize);
  }

  const out: {
    title?: string;
    artist?: string;
    album?: string;
    coverDataUrl?: string;
    lyricsRaw?: string;
  } = {};

  while (pos + 10 <= limit) {
    const frameId = String.fromCharCode(buf[pos], buf[pos + 1], buf[pos + 2], buf[pos + 3]);
    if (!/^[A-Z0-9]{4}$/.test(frameId)) break;

    const frameSize =
      majorVer === 4
        ? ((buf[pos + 4] & 0x7f) << 21) |
          ((buf[pos + 5] & 0x7f) << 14) |
          ((buf[pos + 6] & 0x7f) << 7) |
          (buf[pos + 7] & 0x7f)
        : ((buf[pos + 4] << 24) | (buf[pos + 5] << 16) | (buf[pos + 6] << 8) | buf[pos + 7]) >>> 0;

    pos += 10;
    if (frameSize <= 0 || pos + frameSize > limit) break;
    const payload = buf.subarray(pos, pos + frameSize);
    pos += frameSize;

    if (frameId === 'TIT2' && payload.length > 1) {
      out.title = decodeText(payload.subarray(1), payload[0]);
    } else if (frameId === 'TPE1' && payload.length > 1) {
      out.artist = decodeText(payload.subarray(1), payload[0]);
    } else if (frameId === 'TALB' && payload.length > 1) {
      out.album = decodeText(payload.subarray(1), payload[0]);
    } else if (frameId === 'USLT' && payload.length > 5 && !out.lyricsRaw) {
      const enc = payload[0];
      // Skip 3-byte language + null-terminated descriptor
      let p = 4;
      if (enc === 1 || enc === 2) {
        while (p + 1 < payload.length && !(payload[p] === 0 && payload[p + 1] === 0)) p += 2;
        p += 2;
      } else {
        while (p < payload.length && payload[p] !== 0) p++;
        p += 1;
      }
      if (p < payload.length) {
        out.lyricsRaw = decodeText(payload.subarray(p), enc);
      }
    } else if (frameId === 'APIC' && payload.length > 4 && !out.coverDataUrl) {
      const enc = payload[0];
      let p = 1;
      let mime = 'image/jpeg';
      const mimeEnd = payload.indexOf(0, p);
      if (mimeEnd > p) {
        const rawMime = new TextDecoder('ascii').decode(payload.subarray(p, mimeEnd)).trim().toLowerCase();
        if (rawMime.startsWith('image/')) mime = rawMime;
        else if (rawMime === 'png') mime = 'image/png';
        p = mimeEnd + 1;
      } else {
        p++;
      }
      // Picture type byte
      p += 1;
      // Description null-terminated
      if (enc === 1 || enc === 2) {
        while (p + 1 < payload.length && !(payload[p] === 0 && payload[p + 1] === 0)) p += 2;
        p += 2;
      } else {
        while (p < payload.length && payload[p] !== 0) p++;
        p += 1;
      }
      if (p < payload.length) {
        const imgBytes = payload.subarray(p);
        if (imgBytes.length > 32) {
          if (imgBytes[0] === 0x89 && imgBytes[1] === 0x50) mime = 'image/png';
          else if (imgBytes[0] === 0xff && imgBytes[1] === 0xd8) mime = 'image/jpeg';
          else if (imgBytes[0] === 0x52 && imgBytes[1] === 0x49) mime = 'image/webp';
          out.coverDataUrl = bytesToDataUrl(imgBytes, mime);
        }
      }
    }
  }
  return out;
}

function readUint32BE(buf: Uint8Array, offset: number): number {
  return ((buf[offset] << 24) | (buf[offset + 1] << 16) | (buf[offset + 2] << 8) | buf[offset + 3]) >>> 0;
}

function parseFlac(buf: Uint8Array): {
  title?: string;
  artist?: string;
  album?: string;
  coverDataUrl?: string;
  lyricsRaw?: string;
} {
  if (buf.length < 8 || buf[0] !== 0x66 || buf[1] !== 0x4c || buf[2] !== 0x61 || buf[3] !== 0x43) {
    return {};
  }
  const out: {
    title?: string;
    artist?: string;
    album?: string;
    coverDataUrl?: string;
    lyricsRaw?: string;
  } = {};

  let pos = 4;
  while (pos + 4 <= buf.length) {
    const header = buf[pos];
    const isLast = (header & 0x80) !== 0;
    const blockType = header & 0x7f;
    const len = (buf[pos + 1] << 16) | (buf[pos + 2] << 8) | buf[pos + 3];
    pos += 4;
    if (pos + len > buf.length) break;
    const block = buf.subarray(pos, pos + len);
    pos += len;

    if (blockType === 4 && block.length >= 8) {
      // VORBIS_COMMENT (little endian lengths)
      const readLE32 = (o: number) =>
        (block[o] | (block[o + 1] << 8) | (block[o + 2] << 16) | (block[o + 3] << 24)) >>> 0;
      const vendorLen = readLE32(0);
      let p = 4 + vendorLen;
      if (p + 4 <= block.length) {
        const count = readLE32(p);
        p += 4;
        for (let i = 0; i < count && p + 4 <= block.length; i++) {
          const cLen = readLE32(p);
          p += 4;
          if (p + cLen > block.length) break;
          const kv = new TextDecoder('utf-8').decode(block.subarray(p, p + cLen));
          p += cLen;
          const eq = kv.indexOf('=');
          if (eq > 0) {
            const k = kv.slice(0, eq).toUpperCase();
            const v = kv.slice(eq + 1).trim();
            if (k === 'TITLE') out.title = v;
            else if (k === 'ARTIST') out.artist = v;
            else if (k === 'ALBUM') out.album = v;
            else if ((k === 'LYRICS' || k === 'UNSYNCEDLYRICS') && !out.lyricsRaw) out.lyricsRaw = v;
          }
        }
      }
    } else if (blockType === 6 && block.length > 32 && !out.coverDataUrl) {
      // PICTURE block
      let p = 4; // skip picture type
      const mimeLen = readUint32BE(block, p);
      p += 4;
      const mime = new TextDecoder('ascii').decode(block.subarray(p, p + mimeLen)) || 'image/jpeg';
      p += mimeLen;
      const descLen = readUint32BE(block, p);
      p += 4 + descLen + 16; // skip desc + width/height/depth/colors
      if (p + 4 <= block.length) {
        const dataLen = readUint32BE(block, p);
        p += 4;
        if (p + dataLen <= block.length) {
          out.coverDataUrl = bytesToDataUrl(block.subarray(p, p + dataLen), mime.startsWith('image/') ? mime : 'image/jpeg');
        }
      }
    }

    if (isLast) break;
  }

  return out;
}

function parseMp4Atoms(buf: Uint8Array): {
  title?: string;
  artist?: string;
  album?: string;
  coverDataUrl?: string;
  lyricsRaw?: string;
} {
  if (buf.length < 12 || String.fromCharCode(buf[4], buf[5], buf[6], buf[7]) !== 'ftyp') {
    return {};
  }
  const out: {
    title?: string;
    artist?: string;
    album?: string;
    coverDataUrl?: string;
    lyricsRaw?: string;
  } = {};

  const scan = (start: number, end: number) => {
    let pos = start;
    while (pos + 8 <= end) {
      const size = readUint32BE(buf, pos);
      const type = String.fromCharCode(buf[pos + 4], buf[pos + 5], buf[pos + 6], buf[pos + 7]);
      if (size < 8 || pos + size > end) break;
      const bodyStart = pos + 8;
      const bodyEnd = pos + size;

      if (type === 'moov' || type === 'udta' || type === 'ilst') {
        scan(bodyStart, bodyEnd);
      } else if (type === 'meta') {
        // meta atom has 4-byte version/flags header
        scan(bodyStart + 4, bodyEnd);
      } else if (type === '\xa9nam' || type === '\xa9ART' || type === '\xa9alb' || type === '\xa9lyr' || type === 'covr') {
        // Look inside for `data` atom
        let dPos = bodyStart;
        while (dPos + 16 <= bodyEnd) {
          const dSize = readUint32BE(buf, dPos);
          const dType = String.fromCharCode(buf[dPos + 4], buf[dPos + 5], buf[dPos + 6], buf[dPos + 7]);
          if (dSize < 16 || dPos + dSize > bodyEnd) break;
          if (dType === 'data') {
            const payload = buf.subarray(dPos + 16, dPos + dSize);
            if (type === 'covr' && payload.length > 32 && !out.coverDataUrl) {
              const isPng = payload[0] === 0x89 && payload[1] === 0x50;
              out.coverDataUrl = bytesToDataUrl(payload, isPng ? 'image/png' : 'image/jpeg');
            } else {
              const txt = new TextDecoder('utf-8').decode(payload).trim();
              if (type === '\xa9nam') out.title = txt;
              else if (type === '\xa9ART') out.artist = txt;
              else if (type === '\xa9alb') out.album = txt;
              else if (type === '\xa9lyr' && !out.lyricsRaw) out.lyricsRaw = txt;
            }
          }
          dPos += dSize;
        }
      }
      pos += size;
    }
  };

  scan(0, Math.min(buf.length, 6 * 1024 * 1024));
  return out;
}

export async function extractPaletteFromDataUrl(
  dataUrl: string
): Promise<{ coverColors: [string, string, string]; accent: string }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const c = document.createElement('canvas');
        c.width = 24;
        c.height = 24;
        const ctx = c.getContext('2d');
        if (!ctx) {
          resolve({ coverColors: ['#1E293B', '#38BDF8', '#090D16'], accent: '#38BDF8' });
          return;
        }
        ctx.drawImage(img, 0, 0, 24, 24);
        const data = ctx.getImageData(0, 0, 24, 24).data;

        const samples: { r: number; g: number; b: number; sat: number; lum: number }[] = [];
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          const sat = max === 0 ? 0 : (max - min) / max;
          const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
          samples.push({ r, g, b, sat, lum });
        }

        const toHex = (r: number, g: number, b: number) =>
          '#' +
          [r, g, b]
            .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'))
            .join('')
            .toUpperCase();

        // Darkest midtone for base
        const darks = [...samples].sort((a, b) => a.lum - b.lum);
        const dark = darks[Math.floor(darks.length * 0.18)] || { r: 20, g: 26, b: 42 };
        // Most vibrant sample for accent & secondary
        const vibrant = [...samples].sort((a, b) => b.sat * (1 - Math.abs(b.lum - 0.55)) - a.sat * (1 - Math.abs(a.lum - 0.55)));
        const top = vibrant[0] || { r: 56, g: 189, b: 248 };
        const mid = vibrant[Math.floor(vibrant.length * 0.25)] || { r: 90, g: 110, b: 180 };

        const c1 = toHex(dark.r, dark.g, dark.b);
        const c2 = toHex(mid.r, mid.g, mid.b);
        const accent = toHex(top.r, top.g, top.b);
        resolve({ coverColors: [c1, c2, '#0A0C12'], accent });
      } catch {
        resolve({ coverColors: ['#1E293B', '#38BDF8', '#090D16'], accent: '#38BDF8' });
      }
    };
    img.onerror = () => resolve({ coverColors: ['#1E293B', '#38BDF8', '#090D16'], accent: '#38BDF8' });
    img.src = dataUrl;
  });
}

export async function parseLocalAudioFile(
  file: File,
  durationSec = 180
): Promise<ParsedLocalAudioMetadata> {
  const ext = file.name.split('.').pop()?.toUpperCase() || 'AUDIO';
  const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
  // Read first 4 MB (covers ID3v2/FLAC/MP4 headers + embedded cover art cleanly)
  const slice = file.slice(0, Math.min(file.size, 4 * 1024 * 1024));
  const buf = new Uint8Array(await slice.arrayBuffer());

  let parsed: {
    title?: string;
    artist?: string;
    album?: string;
    coverDataUrl?: string;
    lyricsRaw?: string;
  } = {};

  if (buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33) {
    parsed = parseId3v2(buf);
  } else if (buf[0] === 0x66 && buf[1] === 0x4c && buf[2] === 0x61 && buf[3] === 0x43) {
    parsed = parseFlac(buf);
  } else {
    parsed = parseMp4Atoms(buf);
  }

  // Fallback title/artist from filename (`Artist - Title.mp3`)
  const stem = file.name.replace(/\.[^.]+$/, '');
  if (!parsed.title) {
    const dash = stem.split(' - ');
    if (dash.length >= 2) {
      parsed.artist = parsed.artist || dash[0].trim();
      parsed.title = dash.slice(1).join(' - ').trim();
    } else {
      parsed.title = stem;
    }
  }

  const lyrics = parsed.lyricsRaw ? parseLrcText(parsed.lyricsRaw, durationSec) : undefined;

  let coverColors: [string, string, string] | undefined;
  let accent: string | undefined;
  if (parsed.coverDataUrl) {
    const pal = await extractPaletteFromDataUrl(parsed.coverDataUrl);
    coverColors = pal.coverColors;
    accent = pal.accent;
  }

  return {
    ...parsed,
    lyrics,
    coverColors,
    accent,
    codec: ext === 'M4A' ? 'AAC' : ext,
    sizeMb,
  };
}

export function buildDemoTrackFromLocalAudio(
  file: File,
  durationSec: number,
  meta: ParsedLocalAudioMetadata
): DemoTrack {
  return {
    id: `local-${file.name}`,
    title: meta.title || file.name.replace(/\.[^.]+$/, ''),
    artist: meta.artist || 'Audio Local',
    album: meta.album || 'Archivo local del navegador',
    duration: durationSec,
    coverDataUrl: meta.coverDataUrl,
    coverColors: meta.coverColors || ['#1B2436', '#3B82F6', '#0B0D12'],
    accent: meta.accent || '#38BDF8',
    codec: meta.codec,
    khz: meta.codec === 'FLAC' || meta.codec === 'WAV' ? '48.0' : '44.1',
    kbps: meta.codec === 'FLAC' ? '1411' : '320',
    bits: meta.codec === 'FLAC' ? '24' : '16',
    sizeMb: meta.sizeMb,
    about: `Archivo local (${file.name}) analizado directamente en tu navegador.`,
    genres: 'Local',
    year: String(new Date().getFullYear()),
    lyrics:
      meta.lyrics && meta.lyrics.length > 0
        ? meta.lyrics
        : [
            {
              time: 0,
              text: 'Sin letra incrustada (puedes cargar un .lrc)',
              words: ['Sin', 'letra', 'incrustada', '(puedes', 'cargar', 'un', '.lrc)'],
            },
          ],
  };
}
