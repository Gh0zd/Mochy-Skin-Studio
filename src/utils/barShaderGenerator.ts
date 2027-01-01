import type { BarShaderPreset } from '../types/mochy';

export interface BarShaderPresetMeta {
  id: BarShaderPreset;
  title: string;
  desc: string;
  primary: string;
  secondary: string;
  speed: number;
}

export const BAR_SHADER_PRESETS: BarShaderPresetMeta[] = [
  {
    id: 'none',
    title: 'Sin shader',
    desc: 'Solo el color o cristal base de la barra',
    primary: '#FF2E85',
    secondary: '#2EF5BD',
    speed: 1.0,
  },
  {
    id: 'comet',
    title: 'Cometa Láser',
    desc: 'Rieles neón y núcleo que siguen la pestaña',
    primary: '#FF2E85',
    secondary: '#38F2FF',
    speed: 1.1,
  },
  {
    id: 'liquid_wave',
    title: 'Onda Líquida',
    desc: 'Anillos concéntricos que nacen en la pestaña',
    primary: '#22D3EE',
    secondary: '#818CF8',
    speed: 1.15,
  },
  {
    id: 'prism_beam',
    title: 'Prisma RGB',
    desc: 'Arcoíris brillante enfocado en tu pestaña',
    primary: '#FF4FD8',
    secondary: '#2EF5BD',
    speed: 1.0,
  },
  {
    id: 'electric_arc',
    title: 'Arco Eléctrico',
    desc: 'Doble onda neón vibrante cruzando la barra',
    primary: '#60A5FA',
    secondary: '#FFFFFF',
    speed: 1.3,
  },
  {
    id: 'sonar_sweep',
    title: 'Pulso Sonar',
    desc: 'Anillos radar expansivos desde el selector',
    primary: '#10B981',
    secondary: '#A7F3D0',
    speed: 1.0,
  },
  {
    id: 'pixel_trail',
    title: 'Estela Pixel',
    desc: 'Bloques retro iluminados bajo la pestaña',
    primary: '#F43F5E',
    secondary: '#FDE047',
    speed: 1.2,
  },
  {
    id: 'aurora_flow',
    title: 'Aurora Magnética',
    desc: 'Bandas fluidas atraídas por la pestaña activa',
    primary: '#2DD4BF',
    secondary: '#C084FC',
    speed: 0.9,
  },
];

export function normalizeHex6(hex: string | undefined, fallback: string): string {
  const clean = (hex || '').trim().replace(/^#/, '');
  const rgb = clean.length === 8 ? clean.slice(2) : clean;
  if (/^[0-9a-fA-F]{6}$/.test(rgb)) return `#${rgb.toUpperCase()}`;
  return fallback;
}

export function hexToRgbNorm(hex: string | undefined, fallback: [number, number, number]): [number, number, number] {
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
  const [r, g, b] = hexToRgbNorm(hex, fallback);
  return `float3(${r.toFixed(3)}, ${g.toFixed(3)}, ${b.toFixed(3)})`;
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

/**
 * Exact 1:1 CPU mirror of the exported AGSL bar shader math.
 * Writes straight RGBA (0..255) directly into `out` at `offset` with zero heap allocations.
 */
export function writeBarShaderPixel(
  out: Uint8ClampedArray,
  offset: number,
  preset: BarShaderPreset,
  u: number,
  v: number,
  aspect: number, // width / height
  cx: number, // normalized 0..1 tab marker center
  t: number, // time * speed
  lift: number, // 1.0..1.55
  pri: [number, number, number],
  sec: [number, number, number]
): void {
  let r = 0;
  let g = 0;
  let b = 0;
  let a = 0;

  if (preset === 'prism_beam') {
    const dx = (u - cx) / 0.42;
    const hue = fract(u * 1.15 + t * 0.24);
    const rr = 0.55 + 0.45 * Math.cos(6.28318 * (hue + 0.0));
    const gg = 0.55 + 0.45 * Math.cos(6.28318 * (hue + 0.33));
    const bb = 0.55 + 0.45 * Math.cos(6.28318 * (hue + 0.67));
    const focus = Math.exp(-dx * dx * 5.2);
    const edgeGlow = 0.22 * Math.exp(-Math.abs(v - 0.5) * 4.0);
    const rail = Math.exp(-Math.min(v, 1 - v) * 20.0) * (0.35 + 0.65 * focus);
    const mixR = rr * 0.8 + (pri[0] * (1 - u) + sec[0] * u) * 0.2;
    const mixG = gg * 0.8 + (pri[1] * (1 - u) + sec[1] * u) * 0.2;
    const mixB = bb * 0.8 + (pri[2] * (1 - u) + sec[2] * u) * 0.2;
    a = clamp01((focus * 0.58 + edgeGlow + rail * 0.68) * lift);
    r = clamp01(mixR);
    g = clamp01(mixG);
    b = clamp01(mixB);
  } else if (preset === 'liquid_wave') {
    const dx = (u - cx) * aspect * 0.55;
    const dy = v - 0.5;
    const d = Math.hypot(dx, dy);
    const w1 = Math.sin(d * 10.0 - t * 4.5);
    const w2 = Math.sin(d * 18.0 - t * 6.2);
    const ring = smoothstep(0.55, 0.98, w1) * Math.exp(-d * 1.15);
    const crest = smoothstep(0.75, 1.0, w2) * Math.exp(-d * 1.5);
    const core = Math.exp(-d * 2.6);
    const wSum = Math.max(0.0001, ring + crest + core * 0.45);
    r = clamp01((pri[0] * ring + sec[0] * (crest + core * 0.45)) / wSum);
    g = clamp01((pri[1] * ring + sec[1] * (crest + core * 0.45)) / wSum);
    b = clamp01((pri[2] * ring + sec[2] * (crest + core * 0.45)) / wSum);
    a = clamp01((ring * 0.52 + crest * 0.45 + core * 0.32) * lift);
  } else if (preset === 'electric_arc') {
    const jig1 = Math.sin(u * 26.0 + t * 14.0) * 0.14 + Math.sin(u * 58.0 - t * 23.0) * 0.07;
    const jig2 = Math.cos(u * 32.0 - t * 18.0) * 0.12 + Math.sin(u * 46.0 + t * 19.0) * 0.06;
    const bolt1 = Math.exp(-Math.abs(v - (0.5 + jig1)) * 22.0);
    const bolt2 = Math.exp(-Math.abs(v - (0.5 + jig2)) * 28.0);
    const nearTab = Math.exp(-Math.abs(u - cx) * 5.2);
    const core = Math.exp(-Math.abs(u - cx) * 10.0) * Math.exp(-Math.abs(v - 0.5) * 4.5);
    const pW = bolt1 * 0.9 + nearTab * 0.25;
    const sW = bolt2 * 0.85 + core * 0.7;
    const wSum = Math.max(0.0001, pW + sW);
    r = clamp01((pri[0] * pW + sec[0] * sW) / wSum);
    g = clamp01((pri[1] * pW + sec[1] * sW) / wSum);
    b = clamp01((pri[2] * pW + sec[2] * sW) / wSum);
    a = clamp01((bolt1 * 0.65 + bolt2 * 0.58 + core * 0.45 + nearTab * 0.15) * lift);
  } else if (preset === 'sonar_sweep') {
    const dx = ((u - cx) * aspect) / 1.4;
    const dy = v - 0.5;
    const rad = Math.hypot(dx, dy);
    const p1 = fract(t * 0.65);
    const p2 = fract(t * 0.65 + 0.5);
    const ring1 = Math.exp(-Math.abs(rad - p1 * 2.1) * 18.0) * (1.0 - p1);
    const ring2 = Math.exp(-Math.abs(rad - p2 * 2.1) * 18.0) * (1.0 - p2);
    const centerDot = Math.exp(-rad * 7.5);
    const ringSum = ring1 + ring2;
    const wSum = Math.max(0.0001, ringSum + centerDot * 0.7);
    r = clamp01((pri[0] * ringSum + sec[0] * centerDot * 0.7) / wSum);
    g = clamp01((pri[1] * ringSum + sec[1] * centerDot * 0.7) / wSum);
    b = clamp01((pri[2] * ringSum + sec[2] * centerDot * 0.7) / wSum);
    a = clamp01((ringSum * 0.78 + centerDot * 0.55) * lift);
  } else if (preset === 'pixel_trail') {
    const cols = 22.0;
    const rows = 5.0;
    const gx = Math.floor(u * cols);
    const gy = Math.floor(v * rows);
    const fx = fract(u * cols);
    const fy = fract(v * rows);
    const pad = fx >= 0.16 && fx <= 0.84 && fy >= 0.18 && fy <= 0.82 ? 1 : 0;
    const cellX = (gx + 0.5) / cols;
    const dist = Math.abs(cellX - cx);
    const tick = Math.floor(t * 5.0);
    const spark = fract(Math.sin((gx + tick) * 127.1 + gy * 311.7) * 43758.5);
    const on = pad && dist <= 0.34 && dist * 2.2 < spark + 0.15 ? 1 : 0;
    r = clamp01(pri[0] * (1 - spark) + sec[0] * spark);
    g = clamp01(pri[1] * (1 - spark) + sec[1] * spark);
    b = clamp01(pri[2] * (1 - spark) + sec[2] * spark);
    a = clamp01(on * (1 - dist * 1.6) * 0.78 * lift);
  } else if (preset === 'aurora_flow') {
    const pull = Math.exp(-Math.abs(u - cx) * 3.8);
    const w1 = 0.5 + Math.sin(u * 5.5 + t * 1.9 + (u - cx) * 3.0) * 0.24;
    const w2 = 0.5 + Math.cos(u * 4.2 - t * 1.4 - (u - cx) * 2.5) * 0.26;
    const b1 = Math.exp(-Math.abs(v - w1) * 4.2) * (0.32 + 0.68 * pull);
    const b2 = Math.exp(-Math.abs(v - w2) * 4.8) * (0.28 + 0.72 * pull);
    const wSum = Math.max(0.0001, b1 + b2);
    r = clamp01((pri[0] * b1 + sec[0] * b2) / wSum);
    g = clamp01((pri[1] * b1 + sec[1] * b2) / wSum);
    b = clamp01((pri[2] * b1 + sec[2] * b2) / wSum);
    a = clamp01((b1 * 0.5 + b2 * 0.45) * lift);
  } else {
    // comet
    const dx = u - cx;
    const core = Math.exp(-dx * dx * 48.0) * Math.exp(-Math.abs(v - 0.5) * 3.6);
    const beamTop = Math.exp(-Math.abs(v - 0.05) * 22.0) * Math.exp(-Math.abs(dx) * 4.2);
    const beamBot = Math.exp(-Math.abs(v - 0.95) * 22.0) * Math.exp(-Math.abs(dx) * 4.2);
    const sweep = Math.exp(-Math.abs(fract(u - t * 0.35) - 0.5) * 24.0) * 0.28;
    const pW = core * 0.8 + beamTop * 1.05;
    const sW = beamBot * 1.05 + sweep;
    const wSum = Math.max(0.0001, pW + sW);
    r = clamp01((pri[0] * pW + sec[0] * sW) / wSum);
    g = clamp01((pri[1] * pW + sec[1] * sW) / wSum);
    b = clamp01((pri[2] * pW + sec[2] * sW) / wSum);
    a = clamp01((core * 0.58 + beamTop * 0.82 + beamBot * 0.82 + sweep * 0.7) * lift);
  }

  out[offset] = Math.round(r * 255);
  out[offset + 1] = Math.round(g * 255);
  out[offset + 2] = Math.round(b * 255);
  out[offset + 3] = Math.round(a * 255);
}

const _barTmp = new Uint8ClampedArray(4);

/**
 * Tuple-returning wrapper kept for single-pixel tests and callers.
 * Hot render loops should call `writeBarShaderPixel` to avoid heap allocations.
 */
export function evaluateBarShaderPixel(
  preset: BarShaderPreset,
  u: number,
  v: number,
  aspect: number,
  cx: number,
  t: number,
  lift: number,
  pri: [number, number, number],
  sec: [number, number, number]
): [number, number, number, number] {
  writeBarShaderPixel(_barTmp, 0, preset, u, v, aspect, cx, t, lift, pri, sec);
  return [_barTmp[0], _barTmp[1], _barTmp[2], _barTmp[3]];
}

/**
 * Generates strictly premultiplied-alpha AGSL shaders that match evaluateBarShaderPixel 1:1.
 * Android Skia/AGSL expects rgb <= a (premultiplied alpha).
 */
export function generateBarShaderAgsl(
  preset: BarShaderPreset,
  primaryHex?: string,
  secondaryHex?: string,
  speedRaw?: number
): string {
  const meta = BAR_SHADER_PRESETS.find((p) => p.id === preset) || BAR_SHADER_PRESETS[1];
  const priHex = normalizeHex6(primaryHex, meta.primary);
  const secHex = normalizeHex6(secondaryHex, meta.secondary);
  const speed = Math.max(0.4, Math.min(2.5, Number(speedRaw ?? meta.speed) || 1)).toFixed(2);
  const pri = hexToFloat3(priHex, [1.0, 0.18, 0.52]);
  const sec = hexToFloat3(secHex, [0.22, 0.95, 1.0]);
  const header = `// mochy-bar:${meta.id}:${priHex}:${secHex}:${speed}`;

  if (meta.id === 'liquid_wave') {
    return `${header}
uniform float2 size;
uniform float time;
uniform float4 pill;
uniform float pillShown;
uniform float pillLift;
uniform float pressed;

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
    float cx = (pill.x + pill.z) * 0.5 / max(size.x, 1.0);
    float aspect = size.x / max(size.y, 1.0);
    float d = length(float2((uv.x - cx) * aspect * 0.55, uv.y - 0.5));
    float t = time * ${speed};
    float ring = smoothstep(0.55, 0.98, sin(d * 10.0 - t * 4.5)) * exp(-d * 1.15);
    float crest = smoothstep(0.75, 1.0, sin(d * 18.0 - t * 6.2)) * exp(-d * 1.5);
    float core = exp(-d * 2.6);
    float lift = 1.0 + max(pillLift, pressed) * 0.55;
    float wSum = max(0.0001, ring + crest + core * 0.45);
    float3 rgb = clamp((${pri} * ring + ${sec} * (crest + core * 0.45)) / wSum, 0.0, 1.0);
    float a = clamp((ring * 0.52 + crest * 0.45 + core * 0.32) * lift * max(pillShown, 0.35), 0.0, 0.9);
    return half4(half3(rgb * a), half(a));
}`;
  }

  if (meta.id === 'prism_beam') {
    return `${header}
uniform float2 size;
uniform float time;
uniform float4 pill;
uniform float pillShown;
uniform float pillLift;
uniform float pressed;

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
    float cx = (pill.x + pill.z) * 0.5 / max(size.x, 1.0);
    float dx = (uv.x - cx) / 0.42;
    float t = time * ${speed};
    float hue = fract(uv.x * 1.15 + t * 0.24);
    float3 rainbow = 0.55 + 0.45 * cos(6.28318 * (hue + float3(0.0, 0.33, 0.67)));
    float focus = exp(-dx * dx * 5.2);
    float edgeGlow = 0.22 * exp(-abs(uv.y - 0.5) * 4.0);
    float rail = exp(-min(uv.y, 1.0 - uv.y) * 20.0) * (0.35 + 0.65 * focus);
    float lift = 1.0 + max(pillLift, pressed) * 0.55;
    float3 rgb = clamp(mix(rainbow, mix(${pri}, ${sec}, uv.x), 0.2), 0.0, 1.0);
    float a = clamp((focus * 0.58 + edgeGlow + rail * 0.68) * lift * max(pillShown, 0.35), 0.0, 0.9);
    return half4(half3(rgb * a), half(a));
}`;
  }

  if (meta.id === 'electric_arc') {
    return `${header}
uniform float2 size;
uniform float time;
uniform float4 pill;
uniform float pillShown;
uniform float pillLift;
uniform float pressed;

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
    float cx = (pill.x + pill.z) * 0.5 / max(size.x, 1.0);
    float t = time * ${speed};
    float jig1 = sin(uv.x * 26.0 + t * 14.0) * 0.14 + sin(uv.x * 58.0 - t * 23.0) * 0.07;
    float jig2 = cos(uv.x * 32.0 - t * 18.0) * 0.12 + sin(uv.x * 46.0 + t * 19.0) * 0.06;
    float bolt1 = exp(-abs(uv.y - (0.5 + jig1)) * 22.0);
    float bolt2 = exp(-abs(uv.y - (0.5 + jig2)) * 28.0);
    float nearTab = exp(-abs(uv.x - cx) * 5.2);
    float core = exp(-abs(uv.x - cx) * 10.0) * exp(-abs(uv.y - 0.5) * 4.5);
    float lift = 1.0 + max(pillLift, pressed) * 0.55;
    float pW = bolt1 * 0.9 + nearTab * 0.25;
    float sW = bolt2 * 0.85 + core * 0.7;
    float wSum = max(0.0001, pW + sW);
    float3 rgb = clamp((${pri} * pW + ${sec} * sW) / wSum, 0.0, 1.0);
    float a = clamp((bolt1 * 0.65 + bolt2 * 0.58 + core * 0.45 + nearTab * 0.15) * lift * max(pillShown, 0.35), 0.0, 0.9);
    return half4(half3(rgb * a), half(a));
}`;
  }

  if (meta.id === 'sonar_sweep') {
    return `${header}
uniform float2 size;
uniform float time;
uniform float4 pill;
uniform float pillShown;
uniform float pillLift;
uniform float pressed;

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
    float cx = (pill.x + pill.z) * 0.5 / max(size.x, 1.0);
    float aspect = size.x / max(size.y, 1.0);
    float r = length(float2(((uv.x - cx) * aspect) / 1.4, uv.y - 0.5));
    float t = time * ${speed};
    float p1 = fract(t * 0.65);
    float p2 = fract(t * 0.65 + 0.5);
    float ring1 = exp(-abs(r - p1 * 2.1) * 18.0) * (1.0 - p1);
    float ring2 = exp(-abs(r - p2 * 2.1) * 18.0) * (1.0 - p2);
    float centerDot = exp(-r * 7.5);
    float ringSum = ring1 + ring2;
    float lift = 1.0 + max(pillLift, pressed) * 0.55;
    float wSum = max(0.0001, ringSum + centerDot * 0.7);
    float3 rgb = clamp((${pri} * ringSum + ${sec} * centerDot * 0.7) / wSum, 0.0, 1.0);
    float a = clamp((ringSum * 0.78 + centerDot * 0.55) * lift * max(pillShown, 0.35), 0.0, 0.9);
    return half4(half3(rgb * a), half(a));
}`;
  }

  if (meta.id === 'pixel_trail') {
    return `${header}
uniform float2 size;
uniform float time;
uniform float4 pill;
uniform float pillShown;
uniform float pillLift;
uniform float pressed;

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
    float cols = 22.0;
    float rows = 5.0;
    float2 gid = floor(float2(uv.x * cols, uv.y * rows));
    float2 gf = fract(float2(uv.x * cols, uv.y * rows));
    float pad = step(0.16, gf.x) * step(gf.x, 0.84) * step(0.18, gf.y) * step(gf.y, 0.82);
    float cellX = (gid.x + 0.5) / cols;
    float cx = (pill.x + pill.z) * 0.5 / max(size.x, 1.0);
    float dist = abs(cellX - cx);
    float t = time * ${speed};
    float spark = fract(sin((gid.x + floor(t * 5.0)) * 127.1 + gid.y * 311.7) * 43758.5);
    float on = step(dist, 0.34) * step(dist * 2.2, spark + 0.15) * pad;
    float lift = 1.0 + max(pillLift, pressed) * 0.55;
    float3 rgb = clamp(mix(${pri}, ${sec}, spark), 0.0, 1.0);
    float a = clamp(on * (1.0 - dist * 1.6) * 0.78 * lift * max(pillShown, 0.35), 0.0, 0.9);
    return half4(half3(rgb * a), half(a));
}`;
  }

  if (meta.id === 'aurora_flow') {
    return `${header}
uniform float2 size;
uniform float time;
uniform float4 pill;
uniform float pillShown;
uniform float pillLift;
uniform float pressed;

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
    float cx = (pill.x + pill.z) * 0.5 / max(size.x, 1.0);
    float t = time * ${speed};
    float pull = exp(-abs(uv.x - cx) * 3.8);
    float w1 = 0.5 + sin(uv.x * 5.5 + t * 1.9 + (uv.x - cx) * 3.0) * 0.24;
    float w2 = 0.5 + cos(uv.x * 4.2 - t * 1.4 - (uv.x - cx) * 2.5) * 0.26;
    float b1 = exp(-abs(uv.y - w1) * 4.2) * (0.32 + 0.68 * pull);
    float b2 = exp(-abs(uv.y - w2) * 4.8) * (0.28 + 0.72 * pull);
    float lift = 1.0 + max(pillLift, pressed) * 0.55;
    float wSum = max(0.0001, b1 + b2);
    float3 rgb = clamp((${pri} * b1 + ${sec} * b2) / wSum, 0.0, 1.0);
    float a = clamp((b1 * 0.5 + b2 * 0.45) * lift * max(pillShown, 0.35), 0.0, 0.9);
    return half4(half3(rgb * a), half(a));
}`;
  }

  // comet (default)
  return `${header}
uniform float2 size;
uniform float time;
uniform float4 pill;
uniform float pillShown;
uniform float pillLift;
uniform float pressed;

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
    float cx = (pill.x + pill.z) * 0.5 / max(size.x, 1.0);
    float t = time * ${speed};
    float dx = uv.x - cx;
    float core = exp(-dx * dx * 48.0) * exp(-abs(uv.y - 0.5) * 3.6);
    float beamTop = exp(-abs(uv.y - 0.05) * 22.0) * exp(-abs(dx) * 4.2);
    float beamBot = exp(-abs(uv.y - 0.95) * 22.0) * exp(-abs(dx) * 4.2);
    float sweep = exp(-abs(fract(uv.x - t * 0.35) - 0.5) * 24.0) * 0.28;
    float lift = 1.0 + max(pillLift, pressed) * 0.55;
    float pW = core * 0.8 + beamTop * 1.05;
    float sW = beamBot * 1.05 + sweep;
    float wSum = max(0.0001, pW + sW);
    float3 rgb = clamp((${pri} * pW + ${sec} * sW) / wSum, 0.0, 1.0);
    float a = clamp((core * 0.58 + beamTop * 0.82 + beamBot * 0.82 + sweep * 0.7) * lift * max(pillShown, 0.35), 0.0, 0.9);
    return half4(half3(rgb * a), half(a));
}`;
}

export function parseBarShaderConfig(shaderCode?: string): {
  preset: BarShaderPreset;
  primaryColor: string;
  secondaryColor: string;
  speed: number;
} | null {
  if (!shaderCode) return null;
  const m = shaderCode.match(
    /^\/\/\s*mochy-bar:([a-z_]+):(#[0-9a-fA-F]{6}):(#[0-9a-fA-F]{6}):([0-9.]+)/
  );
  if (!m) return null;
  const valid = BAR_SHADER_PRESETS.some((p) => p.id === m[1]);
  return {
    preset: valid ? (m[1] as BarShaderPreset) : 'comet',
    primaryColor: m[2],
    secondaryColor: m[3],
    speed: Math.max(0.4, Math.min(2.5, Number(m[4]) || 1)),
  };
}
