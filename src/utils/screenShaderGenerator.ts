export type ScreenShaderPreset =
  | 'none'
  | 'crt_scanlines'
  | 'chromatic_rgb'
  | 'vhs_tracking'
  | 'cyber_vignette'
  | 'film_grain'
  | 'thermal_vision'
  | 'tint_aura';

export interface ScreenShaderPresetMeta {
  id: ScreenShaderPreset;
  title: string;
  desc: string;
  primary: string;
  secondary: string;
  intensity: number; // 0.2..1.0
  speed: number; // 0.4..2.5
  ramCost: 'Ligero (1×)' | 'Medio (3×)';
  cssFilter?: string;
}

export const SCREEN_SHADER_PRESETS: ScreenShaderPresetMeta[] = [
  {
    id: 'none',
    title: 'Ninguno',
    desc: 'Pantalla original sin gasto extra de RAM',
    primary: '#7ADFA0',
    secondary: '#FFFFFF',
    intensity: 0.65,
    speed: 1.0,
    ramCost: 'Ligero (1×)',
  },
  {
    id: 'crt_scanlines',
    title: 'Monitor CRT',
    desc: 'Líneas de barrido, viñeta y haz móvil',
    primary: '#7ADFA0',
    secondary: '#DFF7E8',
    intensity: 0.65,
    speed: 1.0,
    ramCost: 'Ligero (1×)',
  },
  {
    id: 'chromatic_rgb',
    title: 'Prisma RGB',
    desc: 'Separación R/B suave y borde cromático',
    primary: '#FF2E85',
    secondary: '#38F2FF',
    intensity: 0.65,
    speed: 1.1,
    ramCost: 'Medio (3×)',
  },
  {
    id: 'vhs_tracking',
    title: 'Cinta VHS',
    desc: 'Banda de tracking móvil y estática fina',
    primary: '#60A5FA',
    secondary: '#F43F5E',
    intensity: 0.68,
    speed: 1.15,
    ramCost: 'Ligero (1×)',
  },
  {
    id: 'cyber_vignette',
    title: 'Visor Cyber',
    desc: 'Marco HUD, esquinas L y línea de escáner',
    primary: '#22D3EE',
    secondary: '#FF2E85',
    intensity: 0.72,
    speed: 1.05,
    ramCost: 'Ligero (1×)',
  },
  {
    id: 'film_grain',
    title: 'Cine 35mm',
    desc: 'Tono cálido, grano fino y rayas suaves',
    primary: '#F5C451',
    secondary: '#FEF3C7',
    intensity: 0.6,
    speed: 0.9,
    ramCost: 'Ligero (1×)',
  },
  {
    id: 'thermal_vision',
    title: 'Tinte Térmico',
    desc: 'Baño de calor por brillo y pulso suave',
    primary: '#F97316',
    secondary: '#7C3AED',
    intensity: 0.6,
    speed: 1.0,
    ramCost: 'Ligero (1×)',
    cssFilter: 'contrast(1.06)',
  },
  {
    id: 'tint_aura',
    title: 'Aura Neón',
    desc: 'Resplandor dual en bordes sin bajar FPS',
    primary: '#C084FC',
    secondary: '#38BDF8',
    intensity: 0.65,
    speed: 0.9,
    ramCost: 'Ligero (1×)',
  },
];

export function hexToScreenRgbNorm(hex: string | undefined, fallback: [number, number, number]): [number, number, number] {
  const clean = (hex || '').trim().replace(/^#/, '');
  const rgb = clean.length === 8 ? clean.slice(2) : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(rgb)) return fallback;
  return [
    parseInt(rgb.slice(0, 2), 16) / 255,
    parseInt(rgb.slice(2, 4), 16) / 255,
    parseInt(rgb.slice(4, 6), 16) / 255,
  ];
}

function hexToFloat3(hex: string | undefined, fallback: [number, number, number]): string {
  const [r, g, b] = hexToScreenRgbNorm(hex, fallback);
  return `float3(${r.toFixed(3)}, ${g.toFixed(3)}, ${b.toFixed(3)})`;
}

export function normalizeScreenHex6(hex: string | undefined, fallback: string): string {
  const clean = (hex || '').trim().replace(/^#/, '');
  const rgb = clean.length === 8 ? clean.slice(2) : clean;
  if (/^[0-9a-fA-F]{6}$/.test(rgb)) return `#${rgb.toUpperCase()}`;
  return fallback;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function fract(v: number): number {
  return v - Math.floor(v);
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

function hash21(x: number, y: number): number {
  return fract(Math.sin(x * 127.1 + y * 311.7) * 43758.5453);
}

/**
 * Exact 1:1 CPU mirror of the overlay contribution used by Mochy's exported screen.agsl.
 * Writes straight RGBA (0..255) directly into `out` at `offset` with zero heap allocations.
 */
export function writeScreenOverlayPixel(
  out: Uint8ClampedArray,
  offset: number,
  preset: ScreenShaderPreset,
  u: number,
  v: number,
  py: number,
  t: number, // time * speed
  amt: number,
  pri: [number, number, number],
  sec: [number, number, number]
): void {
  if (preset === 'crt_scanlines') {
    const scanDark = (0.5 - 0.5 * Math.sin(py * 2.15)) * 0.24 * amt;
    const rollY = fract(t * 0.18);
    const roll = smoothstep(0.11, 0.0, Math.abs(v - rollY)) * 0.16 * amt;
    const dx = u - 0.5;
    const dy = v - 0.5;
    const vig = smoothstep(0.32, 0.78, Math.hypot(dx, dy)) * 0.42 * amt;
    const tintA = 0.07 * amt;
    if (roll > 0.01) {
      const a = clamp01(roll + tintA);
      out[offset] = Math.round(((sec[0] * roll + pri[0] * tintA) / a) * 255);
      out[offset + 1] = Math.round(((sec[1] * roll + pri[1] * tintA) / a) * 255);
      out[offset + 2] = Math.round(((sec[2] * roll + pri[2] * tintA) / a) * 255);
      out[offset + 3] = Math.round(a * 255);
      return;
    }
    const darkA = clamp01(scanDark + vig);
    out[offset] = Math.round(pri[0] * 0.25 * 255);
    out[offset + 1] = Math.round(pri[1] * 0.25 * 255);
    out[offset + 2] = Math.round(pri[2] * 0.25 * 255);
    out[offset + 3] = Math.round(darkA * 255);
    return;
  }

  if (preset === 'chromatic_rgb') {
    const dx = u - 0.5;
    const dy = v - 0.5;
    const dist = Math.hypot(dx, dy);
    const edge = smoothstep(0.28, 0.68, dist);
    const wave = 0.75 + 0.25 * Math.sin(t * 2.0 + v * 6.0);
    const sideMix = clamp01(u);
    const r = pri[0] * (1 - sideMix) + sec[0] * sideMix;
    const g = pri[1] * (1 - sideMix) + sec[1] * sideMix;
    const b = pri[2] * (1 - sideMix) + sec[2] * sideMix;
    const band = smoothstep(0.03, 0.0, Math.abs(fract(v * 3.0 - t * 0.25) - 0.5)) * 0.14 * amt;
    const a = clamp01((edge * 0.28 * amt + band) * wave);
    out[offset] = Math.round(r * 255);
    out[offset + 1] = Math.round(g * 255);
    out[offset + 2] = Math.round(b * 255);
    out[offset + 3] = Math.round(a * 255);
    return;
  }

  if (preset === 'vhs_tracking') {
    const bandPos = fract(t * 0.2);
    const band = smoothstep(0.075, 0.0, Math.abs(v - bandPos));
    const tick = Math.floor(t * 14.0);
    const snow = hash21(Math.floor(u * 66.0), Math.floor(v * 120.0) + tick);
    const speck = band * (snow > 0.62 ? 0.36 : 0.1) * amt;
    const fineLine = smoothstep(0.008, 0.0, Math.abs(v - bandPos)) * 0.35 * amt;
    const wash = 0.05 * amt;
    const a = clamp01(speck + fineLine + wash);
    const r = pri[0] * 0.65 + sec[0] * 0.35 * (snow > 0.8 ? 1 : 0.2) + 0.35 * speck;
    const g = pri[1] * 0.65 + sec[1] * 0.35 * (snow > 0.8 ? 1 : 0.2) + 0.35 * speck;
    const b = pri[2] * 0.65 + sec[2] * 0.35 * (snow > 0.8 ? 1 : 0.2) + 0.35 * speck;
    out[offset] = Math.round(clamp01(r) * 255);
    out[offset + 1] = Math.round(clamp01(g) * 255);
    out[offset + 2] = Math.round(clamp01(b) * 255);
    out[offset + 3] = Math.round(a * 255);
    return;
  }

  if (preset === 'cyber_vignette') {
    const dx = Math.abs(u - 0.5);
    const dy = Math.abs(v - 0.5);
    const edge = Math.max(dx, dy);
    const border = smoothstep(0.455, 0.485, edge) * 0.34;
    // True crisp L-shaped corner brackets matching AGSL 1:1
    const inCorner = dx > 0.35 || dy > 0.41 ? 1 : 0;
    const frameLine =
      (dx > 0.445 && dx < 0.475 && dy > 0.39 && dy < 0.48) ||
      (dy > 0.462 && dy < 0.48 && dx > 0.33 && dx < 0.475)
        ? 1
        : 0;
    const corner = inCorner * frameLine * 0.82;
    const scanY = fract(t * 0.28);
    const sweep = smoothstep(0.05, 0.0, Math.abs(v - scanY)) * 0.24;
    const pulse = 0.78 + 0.22 * Math.sin(t * 2.4);
    const wSum = Math.max(0.0001, border + corner + sweep);
    const r = (pri[0] * (border + sweep) + sec[0] * corner) / wSum;
    const g = (pri[1] * (border + sweep) + sec[1] * corner) / wSum;
    const b = (pri[2] * (border + sweep) + sec[2] * corner) / wSum;
    const a = clamp01((border + corner + sweep) * pulse * amt);
    out[offset] = Math.round(r * 255);
    out[offset + 1] = Math.round(g * 255);
    out[offset + 2] = Math.round(b * 255);
    out[offset + 3] = Math.round(a * 255);
    return;
  }

  if (preset === 'film_grain') {
    const tick = Math.floor(t * 15.0);
    const n = hash21(Math.floor(u * 90.0), Math.floor(v * 160.0) + tick);
    const scratchX = hash21(Math.floor(tick * 0.2), 9.4);
    const scratch =
      smoothstep(0.007, 0.0, Math.abs(u - scratchX)) * (hash21(tick, 1.2) > 0.8 ? 0.38 * amt : 0);
    const dx = u - 0.5;
    const dy = v - 0.5;
    const vig = smoothstep(0.3, 0.76, Math.hypot(dx, dy)) * 0.4 * amt;
    if (scratch > 0.01) {
      out[offset] = Math.round(sec[0] * 255);
      out[offset + 1] = Math.round(sec[1] * 255);
      out[offset + 2] = Math.round(sec[2] * 255);
      out[offset + 3] = Math.round(clamp01(scratch) * 255);
      return;
    }
    const warm = 0.14 * amt + (n > 0.75 ? 0.08 * amt : 0);
    const a = clamp01(warm + vig);
    const k = vig / Math.max(0.0001, a);
    out[offset] = Math.round(clamp01(pri[0] * (1 - k)) * 255);
    out[offset + 1] = Math.round(clamp01(pri[1] * (1 - k) * 0.86) * 255);
    out[offset + 2] = Math.round(clamp01(pri[2] * (1 - k) * 0.5) * 255);
    out[offset + 3] = Math.round(a * 255);
    return;
  }

  if (preset === 'thermal_vision') {
    const wave = 0.5 + 0.5 * Math.sin(t * 1.8 + v * 4.5 + u * 2.0);
    const m = clamp01(0.25 + 0.55 * (1 - v) + 0.2 * wave);
    const r = sec[0] * (1 - m) + pri[0] * m;
    const g = sec[1] * (1 - m) + pri[1] * m;
    const b = sec[2] * (1 - m) + pri[2] * m;
    const a = clamp01(0.32 * amt);
    out[offset] = Math.round(r * 255);
    out[offset + 1] = Math.round(g * 255);
    out[offset + 2] = Math.round(b * 255);
    out[offset + 3] = Math.round(a * 255);
    return;
  }

  // tint_aura
  const b = 0.72 + 0.28 * Math.sin(t * 1.8);
  const d1 = Math.hypot(u - 0.22, v - 0.24);
  const d2 = Math.hypot(u - 0.78, v - 0.76);
  const g1 = Math.exp(-d1 * d1 * 5.2) * 0.36;
  const g2 = Math.exp(-d2 * d2 * 5.2) * 0.36;
  const sum = Math.max(0.0001, g1 + g2);
  out[offset] = Math.round(((pri[0] * g1 + sec[0] * g2) / sum) * 255);
  out[offset + 1] = Math.round(((pri[1] * g1 + sec[1] * g2) / sum) * 255);
  out[offset + 2] = Math.round(((pri[2] * g1 + sec[2] * g2) / sum) * 255);
  out[offset + 3] = Math.round(clamp01((g1 + g2) * b * amt) * 255);
}

const _screenTmp = new Uint8ClampedArray(4);

/**
 * Tuple-returning wrapper kept for single-pixel tests and callers.
 * Hot render loops should call `writeScreenOverlayPixel` to avoid heap allocations.
 */
export function evaluateScreenOverlayPixel(
  preset: ScreenShaderPreset,
  u: number,
  v: number,
  py: number,
  t: number,
  amt: number,
  pri: [number, number, number],
  sec: [number, number, number]
): [number, number, number, number] {
  writeScreenOverlayPixel(_screenTmp, 0, preset, u, v, py, t, amt, pri, sec);
  return [_screenTmp[0], _screenTmp[1], _screenTmp[2], _screenTmp[3]];
}

export interface ParsedScreenShaderConfig {
  preset: ScreenShaderPreset;
  primaryColor: string;
  secondaryColor: string;
  intensity: number;
  speed: number;
}

const LEGACY_PRESET_MAP: Record<string, ScreenShaderPreset> = {
  halftone_noir: 'crt_scanlines',
  matrix_rain: 'cyber_vignette',
  pixel_mosaic: 'vhs_tracking',
  phosphor_bloom: 'tint_aura',
};

export function parseScreenShaderConfig(shaderCode?: string): ParsedScreenShaderConfig {
  if (!shaderCode || !shaderCode.trim()) {
    return {
      preset: 'none',
      primaryColor: '#7ADFA0',
      secondaryColor: '#FFFFFF',
      intensity: 0.65,
      speed: 1.0,
    };
  }
  const firstLine = shaderCode.trim().split('\n')[0] || '';
  const m = firstLine.match(
    /^\/\/\s*mochy-screen:([a-z0-9_]+):(#[0-9a-fA-F]{6}):(#[0-9a-fA-F]{6}):([0-9.]+):([0-9.]+)$/
  );
  if (m) {
    const rawId = m[1];
    const mapped = LEGACY_PRESET_MAP[rawId] || rawId;
    const preset = SCREEN_SHADER_PRESETS.some((p) => p.id === mapped)
      ? (mapped as ScreenShaderPreset)
      : 'crt_scanlines';
    return {
      preset,
      primaryColor: m[2].toUpperCase(),
      secondaryColor: m[3].toUpperCase(),
      intensity: Math.max(0.2, Math.min(1.0, parseFloat(m[4]) || 0.65)),
      speed: Math.max(0.4, Math.min(2.5, parseFloat(m[5]) || 1.0)),
    };
  }
  return {
    preset: 'crt_scanlines',
    primaryColor: '#7ADFA0',
    secondaryColor: '#DFF7E8',
    intensity: 0.65,
    speed: 1.0,
  };
}

/**
 * Generates lightweight, readable, strictly valid AGSL screen shaders matching evaluateScreenOverlayPixel 1:1.
 * All presets except chromatic_rgb use only 1 content.eval() per pixel to keep RAM & GPU load low.
 */
export function generateScreenShaderAgsl(
  preset: ScreenShaderPreset,
  primaryHex?: string,
  secondaryHex?: string,
  intensityRaw?: number,
  speedRaw?: number
): string {
  if (preset === 'none') return '';
  const meta =
    SCREEN_SHADER_PRESETS.find((p) => p.id === preset) || SCREEN_SHADER_PRESETS[1];
  const priHex = normalizeScreenHex6(primaryHex, meta.primary);
  const secHex = normalizeScreenHex6(secondaryHex, meta.secondary);
  const intensity = Math.max(0.2, Math.min(1.0, Number(intensityRaw ?? meta.intensity) || 0.65));
  const speed = Math.max(0.4, Math.min(2.5, Number(speedRaw ?? meta.speed) || 1.0));
  const pri = hexToFloat3(priHex, [0.48, 0.87, 0.63]);
  const sec = hexToFloat3(secHex, [0.87, 0.97, 0.91]);
  const header = `// mochy-screen:${meta.id}:${priHex}:${secHex}:${intensity.toFixed(2)}:${speed.toFixed(2)}`;
  const amt = intensity.toFixed(3);
  const spd = speed.toFixed(3);

  if (meta.id === 'chromatic_rgb') {
    return `${header}
uniform shader content;
uniform float2 size;
uniform float time;

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
    float2 dir = uv - 0.5;
    float t = time * ${spd};
    float edge = smoothstep(0.28, 0.68, length(dir));
    float shift = (1.5 + edge * 5.0) * ${amt};
    half4 cR = content.eval(p + float2(shift, 0.0));
    half4 cG = content.eval(p);
    half4 cB = content.eval(p - float2(shift, 0.0));
    half3 base = half3(cR.r, cG.g, cB.b);
    float band = smoothstep(0.03, 0.0, abs(fract(uv.y * 3.0 - t * 0.25) - 0.5)) * 0.14 * ${amt};
    float wave = 0.75 + 0.25 * sin(t * 2.0 + uv.y * 6.0);
    float a = clamp((edge * 0.28 * ${amt} + band) * wave, 0.0, 0.6);
    float3 tint = mix(${pri}, ${sec}, clamp(uv.x, 0.0, 1.0));
    half3 outCol = mix(base, half3(tint), half(a));
    return half4(clamp(outCol, 0.0, 1.0), cG.a);
}`;
  }

  if (meta.id === 'vhs_tracking') {
    return `${header}
uniform shader content;
uniform float2 size;
uniform float time;

float hash21(float2 q) {
    return fract(sin(dot(q, float2(127.1, 311.7))) * 43758.5453);
}

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
    float t = time * ${spd};
    float bandPos = fract(t * 0.2);
    float band = smoothstep(0.075, 0.0, abs(uv.y - bandPos));
    float tick = floor(t * 14.0);
    float tear = (hash21(float2(floor(uv.y * 80.0), tick)) - 0.5) * 10.0 * band * ${amt};
    half4 c = content.eval(p + float2(tear, 0.0));
    float snow = hash21(float2(floor(uv.x * 66.0), floor(uv.y * 120.0) + tick));
    float speck = band * (snow > 0.62 ? 0.36 : 0.1) * ${amt};
    float fineLine = smoothstep(0.008, 0.0, abs(uv.y - bandPos)) * 0.35 * ${amt};
    float a = clamp(speck + fineLine + 0.05 * ${amt}, 0.0, 0.72);
    float3 ov = clamp(${pri} * 0.65 + ${sec} * (snow > 0.8 ? 0.35 : 0.07) + float3(0.35 * speck), 0.0, 1.0);
    half3 outCol = mix(c.rgb, half3(ov), half(a));
    return half4(clamp(outCol, 0.0, 1.0), c.a);
}`;
  }

  if (meta.id === 'cyber_vignette') {
    return `${header}
uniform shader content;
uniform float2 size;
uniform float time;

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
    float t = time * ${spd};
    half4 c = content.eval(p);
    float2 d = abs(uv - 0.5);
    float edge = max(d.x, d.y);
    float border = smoothstep(0.455, 0.485, edge) * 0.34;
    float inCorner = (d.x > 0.35 || d.y > 0.41) ? 1.0 : 0.0;
    float frameV = (d.x > 0.445 && d.x < 0.475 && d.y > 0.39 && d.y < 0.48) ? 1.0 : 0.0;
    float frameH = (d.y > 0.462 && d.y < 0.48 && d.x > 0.33 && d.x < 0.475) ? 1.0 : 0.0;
    float corner = inCorner * max(frameV, frameH) * 0.82;
    float scanY = fract(t * 0.28);
    float sweep = smoothstep(0.05, 0.0, abs(uv.y - scanY)) * 0.24;
    float pulse = 0.78 + 0.22 * sin(t * 2.4);
    float wSum = max(0.0001, border + corner + sweep);
    float3 ov = (${pri} * (border + sweep) + ${sec} * corner) / wSum;
    float a = clamp((border + corner + sweep) * pulse * ${amt}, 0.0, 0.9);
    half3 outCol = mix(c.rgb, half3(ov), half(a));
    return half4(clamp(outCol, 0.0, 1.0), c.a);
}`;
  }

  if (meta.id === 'film_grain') {
    return `${header}
uniform shader content;
uniform float2 size;
uniform float time;

float hash21(float2 q) {
    return fract(sin(dot(q, float2(127.1, 311.7))) * 43758.5453);
}

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
    float tick = floor(time * ${spd} * 15.0);
    half4 c = content.eval(p);
    float n = hash21(float2(floor(uv.x * 90.0), floor(uv.y * 160.0) + tick));
    float scratchX = hash21(float2(floor(tick * 0.2), 9.4));
    float scratch = smoothstep(0.007, 0.0, abs(uv.x - scratchX)) * step(0.8, hash21(float2(tick, 1.2))) * 0.38 * ${amt};
    float vig = smoothstep(0.3, 0.76, length(uv - 0.5)) * 0.4 * ${amt};
    float warm = 0.14 * ${amt} + (n > 0.75 ? 0.08 * ${amt} : 0.0);
    float a = clamp(warm + vig, 0.0, 0.75);
    float k = vig / max(0.0001, a);
    float3 baseOv = ${pri} * float3(1.0 - k, (1.0 - k) * 0.86, (1.0 - k) * 0.5);
    half3 outCol = mix(c.rgb, half3(baseOv), half(a));
    outCol = mix(outCol, half3(${sec}), half(scratch));
    return half4(clamp(outCol, 0.0, 1.0), c.a);
}`;
  }

  if (meta.id === 'thermal_vision') {
    return `${header}
uniform shader content;
uniform float2 size;
uniform float time;

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
    half4 c = content.eval(p);
    float lum = dot(float3(c.rgb), float3(0.2126, 0.7152, 0.0722));
    float wave = 0.5 + 0.5 * sin(time * ${spd} * 1.8 + uv.y * 4.5 + uv.x * 2.0);
    float m = clamp(0.25 + 0.55 * (1.0 - uv.y) + 0.2 * wave + (lum - 0.3) * 0.25, 0.0, 1.0);
    float3 ov = mix(${sec}, ${pri}, m);
    half3 outCol = mix(c.rgb, half3(ov), half(0.32 * ${amt}));
    return half4(clamp(outCol, 0.0, 1.0), c.a);
}`;
  }

  if (meta.id === 'tint_aura') {
    return `${header}
uniform shader content;
uniform float2 size;
uniform float time;

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
    half4 c = content.eval(p);
    float b = 0.72 + 0.28 * sin(time * ${spd} * 1.8);
    float d1 = length(uv - float2(0.22, 0.24));
    float d2 = length(uv - float2(0.78, 0.76));
    float g1 = exp(-d1 * d1 * 5.2) * 0.36;
    float g2 = exp(-d2 * d2 * 5.2) * 0.36;
    float sum = max(0.0001, g1 + g2);
    float3 ov = (${pri} * g1 + ${sec} * g2) / sum;
    float a = clamp((g1 + g2) * b * ${amt}, 0.0, 0.65);
    half3 outCol = mix(c.rgb, half3(ov), half(a));
    return half4(clamp(outCol, 0.0, 1.0), c.a);
}`;
  }

  // Default: crt_scanlines (1x eval, low RAM)
  return `${header}
uniform shader content;
uniform float2 size;
uniform float time;

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
    half4 c = content.eval(p);
    float scanDark = (0.5 - 0.5 * sin(p.y * 2.15)) * 0.24 * ${amt};
    float rollY = fract(time * ${spd} * 0.18);
    float roll = smoothstep(0.11, 0.0, abs(uv.y - rollY)) * 0.16 * ${amt};
    float vig = smoothstep(0.32, 0.78, length(uv - 0.5)) * 0.42 * ${amt};
    float tintA = 0.07 * ${amt};
    float darkA = clamp(scanDark + vig, 0.0, 0.72);
    half3 outCol = mix(c.rgb, half3(${pri}) * half(0.25), half(darkA));
    outCol = mix(outCol, half3(mix(${pri}, ${sec}, 0.7)), half(clamp(roll + tintA, 0.0, 0.45)));
    return half4(clamp(outCol, 0.0, 1.0), c.a);
}`;
}
