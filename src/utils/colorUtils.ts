export const MOCHY_COLOR_TOKENS = [
  { token: 'ink', label: 'ink' },
  { token: 'inkSoft', label: 'inkSoft' },
  { token: 'accent', label: 'accent' },
  { token: 'played', label: 'played' },
  { token: 'remaining', label: 'remaining' },
  { token: 'chip', label: 'chip' },
  { token: 'cover', label: 'cover' },
] as const;

export const QUICK_COLOR_SWATCHES = [
  '#FFFFFF',
  '#000000',
  '#38BDF8',
  '#FF5FD2',
  '#A855F7',
  '#34D399',
  '#F59E0B',
  '#EF4444',
];

export function isMochyToken(val: string | undefined): boolean {
  if (!val) return false;
  const v = val.trim();
  return (
    v === 'ink' ||
    v === 'inkSoft' ||
    v === 'accent' ||
    v === 'played' ||
    v === 'remaining' ||
    v === 'cover' ||
    v === 'chip' ||
    v.startsWith('$')
  );
}

export function extractSettingVarInfo(val: string | undefined): { key: string; fallback?: string } | null {
  if (!val) return null;
  const v = val.trim();
  if (!v.startsWith('$')) return null;
  const pipeIdx = v.indexOf('|');
  if (pipeIdx === -1) {
    return { key: v.slice(1).trim() };
  }
  return {
    key: v.slice(1, pipeIdx).trim(),
    fallback: v.slice(pipeIdx + 1).trim() || undefined,
  };
}

export interface ParsedColor {
  hex6: string;
  alpha: number; // 0..1
  isToken: boolean;
  isNone: boolean;
}

export function parseMochyColor(val: string | undefined, fallbackHex = '#FFFFFF'): ParsedColor {
  if (!val) {
    return { hex6: fallbackHex, alpha: 1, isToken: false, isNone: false };
  }
  const v = val.trim();
  if (v === 'none' || v === 'transparent') {
    return { hex6: '#000000', alpha: 0, isToken: false, isNone: true };
  }
  if (v.startsWith('$')) {
    const info = extractSettingVarInfo(v);
    if (info?.fallback && !info.fallback.startsWith('$')) {
      const fbParsed = parseMochyColor(info.fallback, fallbackHex);
      return { hex6: fbParsed.hex6, alpha: fbParsed.alpha, isToken: true, isNone: fbParsed.isNone };
    }
    return { hex6: fallbackHex, alpha: 1, isToken: true, isNone: false };
  }
  if (isMochyToken(v)) {
    return { hex6: fallbackHex, alpha: 1, isToken: true, isNone: false };
  }

  // #RRGGBB
  if (/^#[0-9a-fA-F]{6}$/.test(v)) {
    return { hex6: v.toUpperCase(), alpha: 1, isToken: false, isNone: false };
  }

  // #AARRGGBB (Mochy / Android hex format)
  if (/^#[0-9a-fA-F]{8}$/.test(v)) {
    const a = parseInt(v.slice(1, 3), 16) / 255;
    const hex6 = `#${v.slice(3, 9).toUpperCase()}`;
    return { hex6, alpha: Number(a.toFixed(2)), isToken: false, isNone: false };
  }

  // #RGB
  if (/^#[0-9a-fA-F]{3}$/.test(v)) {
    const r = v[1];
    const g = v[2];
    const b = v[3];
    return { hex6: `#${r}${r}${g}${g}${b}${b}`.toUpperCase(), alpha: 1, isToken: false, isNone: false };
  }

  // rgb(...) / rgba(...)
  const rgbMatch = v.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([0-9.]+))?\s*\)/i);
  if (rgbMatch) {
    const toHex = (n: number) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, '0');
    const r = Number(rgbMatch[1]);
    const g = Number(rgbMatch[2]);
    const b = Number(rgbMatch[3]);
    const a = rgbMatch[4] !== undefined ? Math.max(0, Math.min(1, Number(rgbMatch[4]))) : 1;
    return {
      hex6: `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase(),
      alpha: Number(a.toFixed(2)),
      isToken: false,
      isNone: false,
    };
  }

  return { hex6: fallbackHex, alpha: 1, isToken: false, isNone: false };
}

export function formatMochyColor(hex6: string, alpha = 1): string {
  const clean = /^#[0-9a-fA-F]{6}$/.test(hex6) ? hex6.toUpperCase() : '#FFFFFF';
  const clampedAlpha = Math.max(0, Math.min(1, alpha));
  if (clampedAlpha >= 0.995) {
    return clean;
  }
  const aa = Math.round(clampedAlpha * 255)
    .toString(16)
    .padStart(2, '0')
    .toUpperCase();
  return `#${aa}${clean.slice(1)}`;
}

/**
 * Converts a Mochy hex color (#AARRGGBB or #RRGGBB), $key|#fallback, or CSS color into a valid browser CSS color string.
 */
export function mochyHexToCss(val: string | undefined, fallback = 'transparent'): string {
  if (!val) return fallback;
  const v = val.trim();
  if (v === 'none' || v === 'transparent') return 'transparent';
  if (v.startsWith('$')) {
    const info = extractSettingVarInfo(v);
    if (info?.fallback) {
      return mochyHexToCss(info.fallback, fallback);
    }
    return fallback;
  }
  if (/^#[0-9a-fA-F]{8}$/.test(v)) {
    const a = parseInt(v.slice(1, 3), 16) / 255;
    const r = parseInt(v.slice(3, 5), 16);
    const g = parseInt(v.slice(5, 7), 16);
    const b = parseInt(v.slice(7, 9), 16);
    return `rgba(${r}, ${g}, ${b}, ${Number(a.toFixed(3))})`;
  }
  if (/^#[0-9a-fA-F]{6}$/.test(v) || /^#[0-9a-fA-F]{3}$/.test(v) || /^rgba?\(/i.test(v)) {
    return v;
  }
  return fallback;
}

export function hex6ToRgb(hex6: string): { r: number; g: number; b: number } {
  const clean = /^#[0-9a-fA-F]{6}$/.test(hex6) ? hex6 : '#FFFFFF';
  return {
    r: parseInt(clean.slice(1, 3), 16),
    g: parseInt(clean.slice(3, 5), 16),
    b: parseInt(clean.slice(5, 7), 16),
  };
}

export function rgbToHex6(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  const hex = (n: number) => clamp(n).toString(16).padStart(2, '0').toUpperCase();
  return `#${hex(r)}${hex(g)}${hex(b)}`;
}

export function rgbToHsb(r: number, g: number, b: number): { h: number; s: number; b: number } {
  const rn = Math.max(0, Math.min(255, r)) / 255;
  const gn = Math.max(0, Math.min(255, g)) / 255;
  const bn = Math.max(0, Math.min(255, b)) / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;

  let h = 0;
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : (d / max) * 100;
  const v = max * 100;
  return { h: Math.round(h), s: Math.round(s), b: Math.round(v) };
}

export function hsbToRgb(h: number, s: number, b: number): { r: number; g: number; b: number } {
  const hue = ((h % 360) + 360) % 360;
  const sat = Math.max(0, Math.min(100, s)) / 100;
  const val = Math.max(0, Math.min(100, b)) / 100;
  const c = val * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = val - c;

  let rp = 0;
  let gp = 0;
  let bp = 0;
  if (hue < 60) {
    rp = c;
    gp = x;
  } else if (hue < 120) {
    rp = x;
    gp = c;
  } else if (hue < 180) {
    gp = c;
    bp = x;
  } else if (hue < 240) {
    gp = x;
    bp = c;
  } else if (hue < 300) {
    rp = x;
    bp = c;
  } else {
    rp = c;
    bp = x;
  }
  return {
    r: Math.round((rp + m) * 255),
    g: Math.round((gp + m) * 255),
    b: Math.round((bp + m) * 255),
  };
}

export function rgbToCmyk(
  r: number,
  g: number,
  b: number
): { c: number; m: number; y: number; k: number } {
  const rn = Math.max(0, Math.min(255, r)) / 255;
  const gn = Math.max(0, Math.min(255, g)) / 255;
  const bn = Math.max(0, Math.min(255, b)) / 255;
  const k = 1 - Math.max(rn, gn, bn);
  if (k >= 0.999) {
    return { c: 0, m: 0, y: 0, k: 100 };
  }
  const c = ((1 - rn - k) / (1 - k)) * 100;
  const m = ((1 - gn - k) / (1 - k)) * 100;
  const y = ((1 - bn - k) / (1 - k)) * 100;
  return {
    c: Math.round(c),
    m: Math.round(m),
    y: Math.round(y),
    k: Math.round(k * 100),
  };
}

export interface MochyDynamicTokens {
  cover: string;
  accent: string;
  ink: string;
  inkSoft: string;
  played: string;
  remaining: string;
  chip: string;
}

/**
 * Computes Mochy's 7 dynamic theme tokens from the active track artwork & theme mode.
 */
export function deriveMochyTokens(
  track: { coverColors: [string, string, string]; accent: string },
  options?: {
    accentOverride?: string;
    dynamicTheme?: boolean;
    isDarkTheme?: boolean;
  }
): MochyDynamicTokens {
  const isDark = options?.isDarkTheme !== false;
  const coverHex = parseMochyColor(track.coverColors[0], '#1E293B').hex6;
  const secondaryHex = parseMochyColor(track.coverColors[1] || track.accent, track.accent).hex6;
  const useDynamic = options?.dynamicTheme !== false;
  const accentSource =
    useDynamic
      ? track.accent
      : options?.accentOverride && !isMochyToken(options.accentOverride)
      ? options.accentOverride
      : track.accent;
  const accentHex = parseMochyColor(accentSource, track.accent).hex6;

  // Played uses vibrant cover-derived accent, remaining uses muted contrast of cover dark/surface
  const remRgb = hex6ToRgb(coverHex);
  const remHex = isDark
    ? rgbToHex6(
        Math.round(remRgb.r * 0.55 + 24),
        Math.round(remRgb.g * 0.55 + 28),
        Math.round(remRgb.b * 0.55 + 38)
      )
    : rgbToHex6(
        Math.round(remRgb.r * 0.25 + 165),
        Math.round(remRgb.g * 0.25 + 170),
        Math.round(remRgb.b * 0.25 + 180)
      );

  return {
    cover: coverHex,
    accent: accentHex,
    ink: isDark ? '#FFFFFF' : '#111827',
    inkSoft: isDark ? 'rgba(255, 255, 255, 0.68)' : 'rgba(17, 24, 39, 0.68)',
    played: useDynamic ? secondaryHex : accentHex,
    remaining: remHex,
    chip: isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(17, 24, 39, 0.10)',
  };
}


