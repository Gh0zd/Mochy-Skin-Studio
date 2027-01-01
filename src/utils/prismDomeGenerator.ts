export type PrismDomePosition = 'bottom' | 'top' | 'both' | 'center';
export type BgAudioReactMode = 'off' | 'bass' | 'treble' | 'both';

export interface PrismDomeConfig {
  colors: [string, string, string, string];
  baseColor: string;
  position: PrismDomePosition;
  height: number; // 0.20 .. 0.95
  spread: number; // 0.50 .. 1.60
  intensity: number; // 0.35 .. 1.80
  softness: number; // 0.40 .. 1.80
  speed: number; // 0.00 .. 2.50
  audioReact: number; // 0.00 .. 2.00
  audioMode: BgAudioReactMode;
  coreGlow: number; // 0.00 .. 1.00
}

export const DEFAULT_PRISM_DOME_CONFIG: PrismDomeConfig = {
  colors: ['#FA6160', '#FFBF6B', '#73E0CC', '#3885ED'],
  baseColor: '#000000',
  position: 'bottom',
  height: 0.38,
  spread: 1.0,
  intensity: 1.08,
  softness: 1.0,
  speed: 1.0,
  audioReact: 1.0,
  audioMode: 'both',
  coreGlow: 0.65,
};

export interface PrismDomePalettePreset {
  id: string;
  label: string;
  colors: [string, string, string, string];
  baseColor: string;
}

export const PRISM_DOME_PALETTES: PrismDomePalettePreset[] = [
  {
    id: 'oled-rainbow',
    label: 'Arcoíris OLED',
    colors: ['#FA6160', '#FFBF6B', '#73E0CC', '#3885ED'],
    baseColor: '#000000',
  },
  {
    id: 'neon-cyber',
    label: 'Neón Cyber',
    colors: ['#FF2E93', '#A855F7', '#38BDF8', '#22D3EE'],
    baseColor: '#04050B',
  },
  {
    id: 'sunset-fire',
    label: 'Fuego Solar',
    colors: ['#FF3B30', '#FF8A00', '#FFD60A', '#FF4D8D'],
    baseColor: '#080304',
  },
  {
    id: 'aurora-mint',
    label: 'Aurora Menta',
    colors: ['#10B981', '#2DD4BF', '#38BDF8', '#6366F1'],
    baseColor: '#02080A',
  },
  {
    id: 'crimson-dusk',
    label: 'Carmesí',
    colors: ['#991B1B', '#EF4444', '#F97316', '#FDE047'],
    baseColor: '#070203',
  },
  {
    id: 'deep-ocean',
    label: 'Océano Azul',
    colors: ['#1D4ED8', '#38BDF8', '#A5F3FC', '#818CF8'],
    baseColor: '#020612',
  },
];

function clampNum(v: unknown, min: number, max: number, fallback: number): number {
  const n = typeof v === 'number' ? v : Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function normalizeHex6(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const clean = raw.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{6}$/.test(clean)) return `#${clean.toUpperCase()}`;
  if (/^[0-9a-fA-F]{8}$/.test(clean)) return `#${clean.slice(2).toUpperCase()}`;
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return `#${clean
      .split('')
      .map((c) => c + c)
      .join('')
      .toUpperCase()}`;
  }
  return fallback;
}

export function hexToRgbFloats(hex: string, fallback = '#FFFFFF'): [number, number, number] {
  const h = normalizeHex6(hex, fallback).slice(1);
  const r = parseInt(h.slice(0, 2), 16) / 255;
  const g = parseInt(h.slice(2, 4), 16) / 255;
  const b = parseInt(h.slice(4, 6), 16) / 255;
  return [r, g, b];
}

export function hexToRgbaCss(hex: string, alpha: number, fallback = '#FFFFFF'): string {
  const h = normalizeHex6(hex, fallback).slice(1);
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  const a = Math.max(0, Math.min(1, alpha));
  return `rgba(${r},${g},${b},${a.toFixed(2)})`;
}

export function sanitizeAudioMode(raw: unknown, fallback: BgAudioReactMode = 'both'): BgAudioReactMode {
  if (raw === 'off' || raw === 'bass' || raw === 'treble' || raw === 'both') return raw;
  return fallback;
}

export function sanitizePrismDomeConfig(raw?: Partial<PrismDomeConfig> | null): PrismDomeConfig {
  const d = DEFAULT_PRISM_DOME_CONFIG;
  const cols = Array.isArray(raw?.colors) ? raw.colors : d.colors;
  const pos: PrismDomePosition =
    raw?.position === 'top' ||
    raw?.position === 'both' ||
    raw?.position === 'center' ||
    raw?.position === 'bottom'
      ? raw.position
      : d.position;

  return {
    colors: [
      normalizeHex6(cols[0], d.colors[0]),
      normalizeHex6(cols[1], d.colors[1]),
      normalizeHex6(cols[2], d.colors[2]),
      normalizeHex6(cols[3], d.colors[3]),
    ],
    baseColor: normalizeHex6(raw?.baseColor, d.baseColor),
    position: pos,
    height: Number(clampNum(raw?.height, 0.2, 0.95, d.height).toFixed(2)),
    spread: Number(clampNum(raw?.spread, 0.5, 1.6, d.spread).toFixed(2)),
    intensity: Number(clampNum(raw?.intensity, 0.35, 1.8, d.intensity).toFixed(2)),
    softness: Number(clampNum(raw?.softness, 0.4, 1.8, d.softness).toFixed(2)),
    speed: Number(clampNum(raw?.speed, 0, 2.5, d.speed).toFixed(2)),
    audioReact: Number(clampNum(raw?.audioReact, 0, 2.0, d.audioReact).toFixed(2)),
    audioMode: sanitizeAudioMode(raw?.audioMode, d.audioMode),
    coreGlow: Number(clampNum(raw?.coreGlow, 0, 1.0, d.coreGlow).toFixed(2)),
  };
}

export function isPrismDomeShader(shaderFile?: string, shaderCode?: string): boolean {
  const f = (shaderFile || '').toLowerCase();
  const c = shaderCode || '';
  return (
    f.includes('prism_dome') ||
    c.includes('@prism-dome:') ||
    c.includes('prismRamp(') ||
    c.includes('domeBlob(')
  );
}

export function parsePrismDomeConfig(code?: string): PrismDomeConfig {
  if (!code) return DEFAULT_PRISM_DOME_CONFIG;
  const match = code.match(/\/\/\s*@prism-dome:\s*(\{[^\n\r]+\})/);
  if (!match) return DEFAULT_PRISM_DOME_CONFIG;
  try {
    const parsed = JSON.parse(match[1]) as Record<string, unknown>;
    return sanitizePrismDomeConfig({
      colors: [
        String(parsed.c0 ?? DEFAULT_PRISM_DOME_CONFIG.colors[0]),
        String(parsed.c1 ?? DEFAULT_PRISM_DOME_CONFIG.colors[1]),
        String(parsed.c2 ?? DEFAULT_PRISM_DOME_CONFIG.colors[2]),
        String(parsed.c3 ?? DEFAULT_PRISM_DOME_CONFIG.colors[3]),
      ],
      baseColor: typeof parsed.bg === 'string' ? parsed.bg : DEFAULT_PRISM_DOME_CONFIG.baseColor,
      position: parsed.pos as PrismDomePosition,
      height: typeof parsed.h === 'number' ? parsed.h : undefined,
      spread: typeof parsed.w === 'number' ? parsed.w : undefined,
      intensity: typeof parsed.i === 'number' ? parsed.i : undefined,
      softness: typeof parsed.s === 'number' ? parsed.s : undefined,
      speed: typeof parsed.spd === 'number' ? parsed.spd : undefined,
      audioReact: typeof parsed.react === 'number' ? parsed.react : undefined,
      audioMode: sanitizeAudioMode(parsed.am, DEFAULT_PRISM_DOME_CONFIG.audioMode),
      coreGlow: typeof parsed.core === 'number' ? parsed.core : undefined,
    });
  } catch {
    return DEFAULT_PRISM_DOME_CONFIG;
  }
}

function fmtFloat3(rgb: [number, number, number]): string {
  return `float3(${rgb[0].toFixed(3)}, ${rgb[1].toFixed(3)}, ${rgb[2].toFixed(3)})`;
}

export function generatePrismDomeAgsl(inputConfig: PrismDomeConfig): string {
  const cfg = sanitizePrismDomeConfig(inputConfig);
  const metaJson = JSON.stringify({
    c0: cfg.colors[0],
    c1: cfg.colors[1],
    c2: cfg.colors[2],
    c3: cfg.colors[3],
    bg: cfg.baseColor,
    pos: cfg.position,
    h: cfg.height,
    w: cfg.spread,
    i: cfg.intensity,
    s: cfg.softness,
    spd: cfg.speed,
    react: cfg.audioReact,
    am: cfg.audioMode,
    core: cfg.coreGlow,
  });

  const c0 = fmtFloat3(hexToRgbFloats(cfg.colors[0]));
  const c1 = fmtFloat3(hexToRgbFloats(cfg.colors[1]));
  const c2 = fmtFloat3(hexToRgbFloats(cfg.colors[2]));
  const c3 = fmtFloat3(hexToRgbFloats(cfg.colors[3]));
  const baseRgb = fmtFloat3(hexToRgbFloats(cfg.baseColor, '#000000'));

  const heightScale = (cfg.height / 0.38).toFixed(3);
  const spreadScale = cfg.spread.toFixed(3);
  const intensityScale = cfg.intensity.toFixed(3);
  const edgeInner = (0.15 / Math.max(0.4, cfg.softness)).toFixed(3);
  const edgeOuter = (1.05 + 0.25 * cfg.softness).toFixed(3);
  const speedScale = cfg.speed.toFixed(3);
  const reactScale = (cfg.audioMode === 'off' ? 0 : cfg.audioReact).toFixed(3);
  const coreScale = cfg.coreGlow.toFixed(3);

  const beatExpr =
    cfg.audioMode === 'off'
      ? '0.30'
      : cfg.audioMode === 'bass'
      ? 'smoothstep(0.06, 0.85, clamp(bass, 0.0, 1.0))'
      : cfg.audioMode === 'treble'
      ? 'smoothstep(0.06, 0.85, clamp(treble, 0.0, 1.0))'
      : 'smoothstep(0.08, 0.86, sqrt(clamp(0.50 * bass + 0.25 * mid + 0.15 * level + 0.10 * treble, 0.0, 1.0)))';

  const coreAudioExpr =
    cfg.audioMode === 'off'
      ? '0.70'
      : cfg.audioMode === 'bass'
      ? '(0.60 + 0.45 * clamp(bass, 0.0, 1.0) * react)'
      : '(0.65 + 0.40 * clamp(treble, 0.0, 1.0) * react)';

  const qLine =
    cfg.position === 'top'
      ? '    float2 q = float2(uv.x, uv.y);'
      : cfg.position === 'both'
      ? '    float2 q = float2(uv.x, min(uv.y, 1.0 - uv.y));'
      : cfg.position === 'center'
      ? '    float2 q = float2(uv.x, abs(uv.y - 0.5) * 1.35);'
      : '    float2 q = float2(uv.x, 1.0 - uv.y);';

  return `// @prism-dome:${metaJson}
uniform float2 size;
uniform float time;
uniform float bass;
uniform float mid;
uniform float treble;
uniform float level;
uniform float playing;

float3 prismRampPt(float i) {
    if (i < 0.5) return ${c0};
    if (i < 1.5) return ${c1};
    if (i < 2.5) return ${c2};
    return ${c3};
}

float3 prismRamp(float x) {
    float f = clamp(x, 0.0, 1.0) * 3.0;
    float fl = floor(f);
    float t = smoothstep(0.0, 1.0, f - fl);
    return mix(prismRampPt(fl), prismRampPt(min(fl + 1.0, 3.0)), t);
}

float domeBlob(float2 q, float cx, float rx, float ry) {
    float2 d = float2((q.x - cx) / max(rx, 0.001), q.y / max(ry, 0.001));
    return 1.0 - smoothstep(${edgeInner}, ${edgeOuter}, length(d));
}

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
${qLine}
    float m = clamp(playing, 0.0, 1.0);
    float react = ${reactScale};
    float beat = ${beatExpr};
    float h = clamp((0.88 + m * 0.52 * react * (beat - 0.30)) * ${heightScale}, 0.35, 3.20);
    float w = (1.0 + m * 0.14 * react * (mid - 0.3)) * ${spreadScale};
    float spd = ${speedScale};
    float drift = m * 0.04 * sin(time * 0.55 * spd);
    float spotX = 0.50 + m * 0.28 * sin(time * 0.42 * spd);
    float waveBoost = 1.0 + m * 0.32 * react * exp(-pow((q.x - spotX) / max(0.24, 0.38 * ${spreadScale}), 2.0));
    float a = 0.0;
    a = max(a, 0.52 * domeBlob(q, 0.50, 0.62 * w, 0.25 * h * waveBoost));
    a = max(a, 0.86 * domeBlob(q, 0.22 + drift, 0.26 * w, 0.13 * h));
    a = max(a, 0.86 * domeBlob(q, 0.78 - drift, 0.26 * w, 0.13 * h));
    a = max(a, 0.96 * domeBlob(q, spotX, 0.26 * w, 0.16 * h * waveBoost));
    float core = domeBlob(q, spotX, 0.18 * w, 0.075 * h) * ${coreAudioExpr};
    float glowAlpha = clamp(a * ${intensityScale}, 0.0, 1.0);
    float3 baseBg = ${baseRgb};
    float3 domeCol = prismRamp(uv.x - drift * 0.5) * glowAlpha;
    float3 litCol = mix(domeCol, float3(0.96, 0.99, 1.0), clamp(core * ${coreScale}, 0.0, 1.0));
    float3 finalCol = clamp(baseBg + litCol, 0.0, 1.0);
    return half4(half3(finalCol), 1.0);
}`;
}
