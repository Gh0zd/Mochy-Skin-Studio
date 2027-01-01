/**
 * Utilities for parsing full `<svg>` markup (including primitives like circle, rect, line,
 * polyline, polygon, ellipse, and stroke vs fill detection) into Mochy-compatible `path` `d`
 * commands, plus a curated offline icon library and keyless Iconify public SVG search.
 */

export interface SvgLibraryIcon {
  id: string;
  label: string;
  category: 'reproductor' | 'musica' | 'forma' | 'interfaz';
  viewBox: string;
  d: string;
  strokeWidth?: number;
  svgCode: string;
  source?: 'local' | 'iconify';
}

export interface ParsedSvgInput {
  d: string;
  viewBox?: string;
  svgStrokeWidth?: number;
  isXml: boolean;
  hasComplexFeatures: boolean;
  rawClean: string;
}

function getAttr(tag: string, name: string): string | undefined {
  const re = new RegExp(`\\b${name}\\s*=\\s*["']([^"']*)["']`, 'i');
  const m = tag.match(re);
  return m ? m[1].trim() : undefined;
}

function numAttr(tag: string, name: string, fallback = 0): number {
  const raw = getAttr(tag, name);
  if (!raw) return fallback;
  const n = parseFloat(raw);
  return Number.isFinite(n) ? n : fallback;
}

function fmtN(n: number): string {
  const r = Math.round(n * 100) / 100;
  return Number.isInteger(r) ? String(r) : String(r);
}

function rectToPath(tag: string): string {
  const x = numAttr(tag, 'x', 0);
  const y = numAttr(tag, 'y', 0);
  const w = numAttr(tag, 'width', 0);
  const h = numAttr(tag, 'height', 0);
  if (w <= 0 || h <= 0) return '';
  let rx = numAttr(tag, 'rx', 0);
  let ry = numAttr(tag, 'ry', 0);
  if (rx > 0 && ry === 0) ry = rx;
  if (ry > 0 && rx === 0) rx = ry;
  rx = Math.min(rx, w / 2);
  ry = Math.min(ry, h / 2);
  if (rx <= 0 || ry <= 0) {
    return `M${fmtN(x)} ${fmtN(y)} H${fmtN(x + w)} V${fmtN(y + h)} H${fmtN(x)} Z`;
  }
  return [
    `M${fmtN(x + rx)} ${fmtN(y)}`,
    `H${fmtN(x + w - rx)}`,
    `A${fmtN(rx)} ${fmtN(ry)} 0 0 1 ${fmtN(x + w)} ${fmtN(y + ry)}`,
    `V${fmtN(y + h - ry)}`,
    `A${fmtN(rx)} ${fmtN(ry)} 0 0 1 ${fmtN(x + w - rx)} ${fmtN(y + h)}`,
    `H${fmtN(x + rx)}`,
    `A${fmtN(rx)} ${fmtN(ry)} 0 0 1 ${fmtN(x)} ${fmtN(y + h - ry)}`,
    `V${fmtN(y + ry)}`,
    `A${fmtN(rx)} ${fmtN(ry)} 0 0 1 ${fmtN(x + rx)} ${fmtN(y)} Z`,
  ].join(' ');
}

function circleToPath(tag: string): string {
  const cx = numAttr(tag, 'cx', 0);
  const cy = numAttr(tag, 'cy', 0);
  const r = numAttr(tag, 'r', 0);
  if (r <= 0) return '';
  return `M${fmtN(cx - r)} ${fmtN(cy)} A${fmtN(r)} ${fmtN(r)} 0 1 0 ${fmtN(cx + r)} ${fmtN(cy)} A${fmtN(r)} ${fmtN(r)} 0 1 0 ${fmtN(cx - r)} ${fmtN(cy)} Z`;
}

function ellipseToPath(tag: string): string {
  const cx = numAttr(tag, 'cx', 0);
  const cy = numAttr(tag, 'cy', 0);
  const rx = numAttr(tag, 'rx', 0);
  const ry = numAttr(tag, 'ry', 0);
  if (rx <= 0 || ry <= 0) return '';
  return `M${fmtN(cx - rx)} ${fmtN(cy)} A${fmtN(rx)} ${fmtN(ry)} 0 1 0 ${fmtN(cx + rx)} ${fmtN(cy)} A${fmtN(rx)} ${fmtN(ry)} 0 1 0 ${fmtN(cx - rx)} ${fmtN(cy)} Z`;
}

function lineToPath(tag: string): string {
  const x1 = numAttr(tag, 'x1', 0);
  const y1 = numAttr(tag, 'y1', 0);
  const x2 = numAttr(tag, 'x2', 0);
  const y2 = numAttr(tag, 'y2', 0);
  return `M${fmtN(x1)} ${fmtN(y1)} L${fmtN(x2)} ${fmtN(y2)}`;
}

function polyToPath(tag: string, close: boolean): string {
  const ptsRaw = getAttr(tag, 'points') || '';
  const nums = ptsRaw
    .trim()
    .split(/[\s,]+/)
    .map(Number)
    .filter((n) => Number.isFinite(n));
  if (nums.length < 4) return '';
  const segs: string[] = [`M${fmtN(nums[0])} ${fmtN(nums[1])}`];
  for (let i = 2; i + 1 < nums.length; i += 2) {
    segs.push(`L${fmtN(nums[i])} ${fmtN(nums[i + 1])}`);
  }
  if (close) segs.push('Z');
  return segs.join(' ');
}

/**
 * Parses either raw `d="..."` commands or a full `<svg>...</svg>` document into Mochy `path` data.
 * Supports `<path>`, `<rect>`, `<circle>`, `<ellipse>`, `<line>`, `<polyline>`, and `<polygon>`.
 */
export function parseSvgCodeToMochyPath(raw: string): ParsedSvgInput {
  const trimmed = (raw || '').trim();
  if (!trimmed) {
    return { d: '', isXml: false, hasComplexFeatures: false, rawClean: '' };
  }
  if (!trimmed.includes('<')) {
    return { d: trimmed, isXml: false, hasComplexFeatures: false, rawClean: trimmed };
  }

  let viewBox = getAttr(trimmed, 'viewBox');
  if (!viewBox) {
    const svgTag = trimmed.match(/<svg\b[^>]*>/i)?.[0] || '';
    const w = numAttr(svgTag, 'width', 0);
    const h = numAttr(svgTag, 'height', 0);
    if (w > 0 && h > 0) {
      viewBox = `0 0 ${fmtN(w)} ${fmtN(h)}`;
    }
  }

  const parts: string[] = [];
  const shapeRe = /<\s*(path|rect|circle|ellipse|line|polyline|polygon)\b[^>]*>/gi;
  let match: RegExpExecArray | null;
  while ((match = shapeRe.exec(trimmed)) !== null) {
    const tag = match[0];
    const tagName = match[1].toLowerCase();
    if (tagName === 'path') {
      const d = getAttr(tag, 'd');
      if (d) parts.push(d);
    } else if (tagName === 'rect') {
      const p = rectToPath(tag);
      if (p) parts.push(p);
    } else if (tagName === 'circle') {
      const p = circleToPath(tag);
      if (p) parts.push(p);
    } else if (tagName === 'ellipse') {
      const p = ellipseToPath(tag);
      if (p) parts.push(p);
    } else if (tagName === 'line') {
      const p = lineToPath(tag);
      if (p) parts.push(p);
    } else if (tagName === 'polyline') {
      const p = polyToPath(tag, false);
      if (p) parts.push(p);
    } else if (tagName === 'polygon') {
      const p = polyToPath(tag, true);
      if (p) parts.push(p);
    }
  }

  // Detect stroke vs fill intent
  const rootSvgTag = trimmed.match(/<svg\b[^>]*>/i)?.[0] || trimmed;
  const rootFill = (getAttr(rootSvgTag, 'fill') || '').toLowerCase();
  const rootStroke = (getAttr(rootSvgTag, 'stroke') || '').toLowerCase();
  const hasExplicitStroke =
    Boolean(rootStroke && rootStroke !== 'none') ||
    /\bstroke\s*=\s*["'](?!none)[^"']+["']/i.test(trimmed);
  const isOutline =
    rootFill === 'none' ||
    (hasExplicitStroke && !/\bfill\s*=\s*["'](?!none)[^"']+["']/i.test(trimmed));

  const swMatch = trimmed.match(/\bstroke-width\s*=\s*["']([0-9.]+)["']/i);
  const svgStrokeWidth = isOutline
    ? Math.max(0.5, Math.min(12, swMatch ? parseFloat(swMatch[1]) || 2 : 2))
    : undefined;

  const fillColors = Array.from(trimmed.matchAll(/\bfill\s*=\s*["']([^"']+)["']/gi))
    .map((m) => m[1].trim().toLowerCase())
    .filter((f) => f !== 'none' && f !== 'currentcolor' && f !== 'inherit');
  const hasComplexFeatures =
    /<(linearGradient|radialGradient|filter|mask|clipPath|image|text|use)\b/i.test(trimmed) ||
    new Set(fillColors).size > 1;

  return {
    d: parts.join(' ').trim(),
    ...(viewBox ? { viewBox } : {}),
    ...(svgStrokeWidth ? { svgStrokeWidth } : {}),
    isXml: true,
    hasComplexFeatures,
    rawClean: trimmed,
  };
}

export function buildSvgMarkupFromPath(
  d: string,
  viewBox = '0 0 24 24',
  strokeWidth?: number
): string {
  if (strokeWidth && strokeWidth > 0) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" fill="none" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">\n  <path d="${d}"/>\n</svg>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" fill="currentColor">\n  <path d="${d}"/>\n</svg>`;
}

export async function rasterizeSvgCodeToPngDataUrl(
  svgCode: string,
  sizePx = 256
): Promise<string | null> {
  if (typeof window === 'undefined' || !svgCode.includes('<svg')) return null;
  let markup = svgCode.trim();
  if (!/\bxmlns=/.test(markup)) {
    markup = markup.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  return new Promise((resolve) => {
    const blob = new Blob([markup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = sizePx;
        canvas.height = sizePx;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(url);
          resolve(null);
          return;
        }
        const natW = img.naturalWidth || sizePx;
        const natH = img.naturalHeight || sizePx;
        const scale = Math.min(sizePx / natW, sizePx / natH);
        const drawW = natW * scale;
        const drawH = natH * scale;
        ctx.drawImage(img, (sizePx - drawW) / 2, (sizePx - drawH) / 2, drawW, drawH);
        const dataUrl = canvas.toDataURL('image/png');
        URL.revokeObjectURL(url);
        resolve(dataUrl);
      } catch {
        URL.revokeObjectURL(url);
        resolve(null);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}

const mkLocal = (
  id: string,
  label: string,
  category: SvgLibraryIcon['category'],
  d: string,
  strokeWidth?: number,
  viewBox = '0 0 24 24'
): SvgLibraryIcon => ({
  id,
  label,
  category,
  viewBox,
  d,
  ...(strokeWidth ? { strokeWidth } : {}),
  svgCode: buildSvgMarkupFromPath(d, viewBox, strokeWidth),
  source: 'local',
});

export const BUILT_IN_SVG_ICONS: SvgLibraryIcon[] = [
  mkLocal(
    'heart-fill',
    'Corazón',
    'reproductor',
    'M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z'
  ),
  mkLocal(
    'heart-line',
    'Corazón contorno',
    'reproductor',
    'M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z',
    2
  ),
  mkLocal('play-fill', 'Play', 'reproductor', 'M8 5.14v14l11-7-11-7z'),
  mkLocal('pause-fill', 'Pausa', 'reproductor', 'M6 5h4v14H6zm8 0h4v14h-4z'),
  mkLocal('next-fill', 'Siguiente', 'reproductor', 'M5 5l9 7-9 7V5zm11 0h3v14h-3V5z'),
  mkLocal('prev-fill', 'Anterior', 'reproductor', 'M19 5l-9 7 9 7V5zM5 5h3v14H5V5z'),
  mkLocal(
    'shuffle-line',
    'Aleatorio',
    'reproductor',
    'M2 18h1.4c1.3 0 2.5-.6 3.3-1.7l6.1-8.6c.7-1.1 1.9-1.7 3.3-1.7H22 M18 2l4 4-4 4 M2 6h1.9c1.5 0 2.9.9 3.6 2.2 M22 18h-5.9c-1.3 0-2.6-.7-3.3-1.8l-.5-.8 M18 14l4 4-4 4',
    2
  ),
  mkLocal(
    'repeat-line',
    'Repetir',
    'reproductor',
    'M17 2l4 4-4 4 M3 11v-1a4 4 0 0 1 4-4h14 M7 22l-4-4 4-4 M21 13v1a4 4 0 0 1-4 4H3',
    2
  ),
  mkLocal('note-fill', 'Nota musical', 'musica', 'M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z'),
  mkLocal(
    'vinyl-line',
    'Vinilo / Disco',
    'musica',
    'M12 2A10 10 0 1 0 22 12A10 10 0 1 0 12 2Z M12 9A3 3 0 1 0 15 12A3 3 0 1 0 12 9Z M6 12c0-1.7.7-3.2 1.8-4.2 M18 12c0 1.7-.7 3.2-1.8 4.2',
    1.9
  ),
  mkLocal(
    'headphones-line',
    'Auriculares',
    'musica',
    'M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3',
    2
  ),
  mkLocal(
    'mic-line',
    'Micrófono',
    'musica',
    'M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z M19 10v2a7 7 0 0 1-14 0v-2 M12 19v3',
    2
  ),
  mkLocal(
    'waveform-line',
    'Ondas de audio',
    'musica',
    'M2 13a2 2 0 0 0 2-2V7a2 2 0 0 1 4 0v13a2 2 0 0 0 4 0V4a2 2 0 0 1 4 0v13a2 2 0 0 0 4 0v-4a2 2 0 0 1 2-2',
    2
  ),
  mkLocal(
    'eq-fill',
    'Ecualizador',
    'musica',
    'M4 10h3v10H4zm6-6h4v16h-4zm7 4h3v12h-3z'
  ),
  mkLocal(
    'volume-line',
    'Altavoz',
    'musica',
    'M11 5L6 9H2v6h4l5 4V5z M15.54 8.46a5 5 0 0 1 0 7.07 M19.07 4.93a10 10 0 0 1 0 14.14',
    2
  ),
  mkLocal(
    'lyrics-line',
    'Letras / Cita',
    'musica',
    'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z M8 8h8 M8 12h5',
    2
  ),
  mkLocal(
    'queue-fill',
    'Cola / Lista',
    'musica',
    'M3 6h14v2H3V6zm0 5h14v2H3v-2zm0 5h10v2H3v-2zm16-2v6l5-3-5-3z'
  ),
  mkLocal(
    'star-fill',
    'Estrella',
    'forma',
    'M12 2 L15.09 8.26 L22 9.27 L17 14.14 L18.18 21.02 L12 17.77 L5.82 21.02 L7 14.14 L2 9.27 L8.91 8.26 Z'
  ),
  mkLocal(
    'sparkle-fill',
    'Brillo',
    'forma',
    'M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z'
  ),
  mkLocal(
    'bolt-fill',
    'Rayo',
    'forma',
    'M13 2L4 14h7l-1 8 9-12h-7l1-8z'
  ),
  mkLocal(
    'flame-fill',
    'Fuego',
    'forma',
    'M12 2c1.5 3.5 5 5.3 5 10a5 5 0 1 1-10 0c0-2.5 1.3-4.7 3-6.2-.2 1.8.6 2.9 1.6 3.5C11.4 7.3 12 4.8 12 2z'
  ),
  mkLocal(
    'moon-fill',
    'Luna',
    'forma',
    'M20.35 15.35A8.5 8.5 0 0 1 8.65 3.65a9 9 0 1 0 11.7 11.7Z'
  ),
  mkLocal(
    'sun-line',
    'Sol',
    'forma',
    'M12 8A4 4 0 1 0 16 12A4 4 0 1 0 12 8Z M12 2v2 M12 20v2 M4.93 4.93l1.41 1.41 M17.66 17.66l1.41 1.41 M2 12h2 M20 12h2 M6.34 17.66l-1.41 1.41 M19.07 4.93l-1.41 1.41',
    2
  ),
  mkLocal(
    'diamond-fill',
    'Diamante',
    'forma',
    'M12 2l9 10-9 10L3 12 12 2z'
  ),
  mkLocal(
    'hud-reticle',
    'Retícula HUD',
    'forma',
    'M 100 8 A 92 92 0 0 1 188 74 M 191 112 A 92 92 0 0 1 124 189 M 86 191 A 92 92 0 0 1 11 124 M 9 88 A 92 92 0 0 1 76 11 M 100 22 A 78 78 0 1 0 100 178 A 78 78 0 1 0 100 22 Z M 100 2 L 100 18 M 100 182 L 100 198 M 2 100 L 18 100 M 182 100 L 198 100 M 30 30 L 42 42 M 170 30 L 158 42 M 30 170 L 42 158 M 170 170 L 158 158 M 16 42 L 16 16 L 42 16 M 158 16 L 184 16 L 184 42 M 16 158 L 16 184 L 42 184 M 158 184 L 184 184 L 184 158',
    1.5,
    '0 0 200 200'
  ),
  mkLocal(
    'hud-brackets',
    'Esquinas HUD',
    'forma',
    'M 8 28 L 8 8 L 28 8 M 72 8 L 92 8 L 92 28 M 8 72 L 8 92 L 28 92 M 72 92 L 92 92 L 92 72',
    2,
    '0 0 100 100'
  ),
  mkLocal(
    'hud-rings',
    'Anillos HUD',
    'forma',
    'M 50 6 A 44 44 0 1 0 50 94 A 44 44 0 1 0 50 6 Z M 50 18 A 32 32 0 0 1 82 50 M 50 82 A 32 32 0 0 1 18 50 M 50 28 A 22 22 0 1 0 50 72 A 22 22 0 1 0 50 28 Z',
    1.5,
    '0 0 100 100'
  ),
  mkLocal(
    'download-line',
    'Descargar',
    'interfaz',
    'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4 M7 10l5 5 5-5 M12 15V3',
    2
  ),
  mkLocal(
    'share-line',
    'Compartir',
    'interfaz',
    'M18 2A3 3 0 1 0 21 5A3 3 0 1 0 18 2Z M6 9A3 3 0 1 0 9 12A3 3 0 1 0 6 9Z M18 16A3 3 0 1 0 21 19A3 3 0 1 0 18 16Z M8.59 13.51l6.83 3.98 M15.41 6.51l-6.82 3.98',
    2
  ),
  mkLocal(
    'settings-line',
    'Ajustes',
    'interfaz',
    'M12 9A3 3 0 1 0 15 12A3 3 0 1 0 12 9Z M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 0 1 0 4h-.09c-.66 0-1.25.4-1.51 1z',
    1.8
  ),
  mkLocal(
    'eye-line',
    'Ojo',
    'interfaz',
    'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z M12 9A3 3 0 1 0 15 12A3 3 0 1 0 12 9Z',
    2
  ),
  mkLocal(
    'search-line',
    'Buscar',
    'interfaz',
    'M11 3A8 8 0 1 0 19 11A8 8 0 1 0 11 3Z M21 21l-4.35-4.35',
    2
  ),
  mkLocal(
    'home-line',
    'Inicio',
    'interfaz',
    'M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z M9 22V12h6v10',
    2
  ),
  mkLocal(
    'close-line',
    'Cerrar',
    'interfaz',
    'M18 6L6 18 M6 6l12 12',
    2.2
  ),
  mkLocal(
    'check-line',
    'Check',
    'interfaz',
    'M20 6L9 17l-5-5',
    2.2
  ),
  mkLocal(
    'history-clock',
    'Historial / Reloj',
    'interfaz',
    'M5.5 12a6.5 6.5 0 1 0 1.9-4.6L5.5 9.2 M5.5 5.5v3.7h3.7 M12 8.2V12l2.6 1.5',
    1.8
  ),
  mkLocal(
    'lyrics-bubble',
    'Burbuja / Letras',
    'musica',
    'M18.5 14a1.6 1.6 0 0 1-1.6 1.6H8.6L5.5 18.5V7.6A1.6 1.6 0 0 1 7.1 6h9.8a1.6 1.6 0 0 1 1.6 1.6z M8.8 9.8h6.4 M8.8 12.6h4',
    1.8
  ),
];

export type FreeIconCollectionFilter = 'all' | 'lucide' | 'mdi' | 'solar' | 'tabler' | 'ph';

const ICONIFY_CACHE = new Map<string, SvgLibraryIcon[]>();

/**
 * Queries Iconify's free, open-source, keyless SVG API (`api.iconify.design`)
 * and converts every returned icon into a Mochy-compatible vector icon.
 */
export async function searchFreeSvgLibrary(
  query: string,
  collection: FreeIconCollectionFilter = 'all',
  signal?: AbortSignal
): Promise<{ icons: SvgLibraryIcon[]; fromRemote: boolean }> {
  const cleanQuery = query.trim();
  if (!cleanQuery) {
    return { icons: BUILT_IN_SVG_ICONS, fromRemote: false };
  }

  const cacheKey = `${collection}:${cleanQuery.toLowerCase()}`;
  const cached = ICONIFY_CACHE.get(cacheKey);
  if (cached) {
    return { icons: cached, fromRemote: true };
  }

  const prefixes =
    collection === 'all' ? 'lucide,mdi,solar,tabler,ph' : collection;
  const searchUrl = `https://api.iconify.design/search?query=${encodeURIComponent(cleanQuery)}&prefixes=${prefixes}&limit=32`;

  const res = await fetch(searchUrl, { signal });
  if (!res.ok) {
    throw new Error(`Iconify HTTP ${res.status}`);
  }
  const json = (await res.json()) as { icons?: string[] };
  const iconIds = Array.isArray(json.icons) ? json.icons : [];
  if (iconIds.length === 0) {
    return { icons: [], fromRemote: true };
  }

  // Group by prefix so we fetch icon bodies in 1 JSON batch request per prefix
  const byPrefix = new Map<string, string[]>();
  for (const fullId of iconIds) {
    const colon = fullId.indexOf(':');
    if (colon <= 0) continue;
    const prefix = fullId.slice(0, colon);
    const name = fullId.slice(colon + 1);
    const list = byPrefix.get(prefix) || [];
    list.push(name);
    byPrefix.set(prefix, list);
  }

  const collected: SvgLibraryIcon[] = [];
  await Promise.all(
    Array.from(byPrefix.entries()).map(async ([prefix, names]) => {
      try {
        const dataRes = await fetch(
          `https://api.iconify.design/${encodeURIComponent(prefix)}.json?icons=${names.map(encodeURIComponent).join(',')}`,
          { signal }
        );
        if (!dataRes.ok) return;
        const bundle = (await dataRes.json()) as {
          width?: number;
          height?: number;
          icons?: Record<string, { body: string; width?: number; height?: number }>;
        };
        const defW = bundle.width || 24;
        const defH = bundle.height || 24;
        for (const name of names) {
          const entry = bundle.icons?.[name];
          if (!entry?.body) continue;
          const w = entry.width || defW;
          const h = entry.height || defH;
          const vb = `0 0 ${w} ${h}`;
          const svgCode = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">${entry.body}</svg>`;
          const parsed = parseSvgCodeToMochyPath(svgCode);
          if (!parsed.d || !/^[Mm]/.test(parsed.d)) continue;
          collected.push({
            id: `${prefix}:${name}`,
            label: name.replace(/[-_]+/g, ' '),
            category: 'interfaz',
            viewBox: parsed.viewBox || vb,
            d: parsed.d,
            ...(parsed.svgStrokeWidth ? { strokeWidth: parsed.svgStrokeWidth } : {}),
            svgCode,
            source: 'iconify',
          });
        }
      } catch {
        // Ignore single-prefix fetch failure cleanly
      }
    })
  );

  // Preserve original search relevance order
  const mapById = new Map(collected.map((ic) => [ic.id, ic]));
  const ordered = iconIds
    .map((id) => mapById.get(id))
    .filter((x): x is SvgLibraryIcon => Boolean(x));

  if (ordered.length > 0) {
    ICONIFY_CACHE.set(cacheKey, ordered);
  }
  return { icons: ordered, fromRemote: true };
}
