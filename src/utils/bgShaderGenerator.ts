import { BgAudioReactMode, hexToRgbFloats, sanitizeAudioMode } from './prismDomeGenerator';

export type BgShaderPosition = 'full' | 'bottom' | 'top' | 'both' | 'center';

export type CustomBgShaderKind =
  | 'particles_drift'
  | 'bg_spectrum'
  | 'sonic_ripples'
  | 'led_matrix'
  | 'radial_beams'
  | 'liquid_waves'
  | 'silk_waves'
  | 'vortex_tunnel'
  | 'kaleidoscope'
  | 'nebula_flow';

export interface CustomBgShaderConfig {
  kind: CustomBgShaderKind;
  colors: [string, string, string];
  baseColor: string;
  position: BgShaderPosition;
  intensity: number; // 0.40 .. 1.80
  speed: number; // 0.00 .. 2.50
  audioReact: number; // 0.00 .. 2.00
  audioMode: BgAudioReactMode; // 'off' | 'bass' | 'treble' | 'both'
}

export interface BgShaderPalettePreset {
  id: string;
  label: string;
  colors: [string, string, string];
  baseColor: string;
}

export const BG_SHADER_PALETTES: BgShaderPalettePreset[] = [
  {
    id: 'neon-cyber',
    label: 'Neón Cyber',
    colors: ['#FF2E93', '#7C3AED', '#22D3EE'],
    baseColor: '#05060D',
  },
  {
    id: 'emerald-pulse',
    label: 'Esmeralda',
    colors: ['#10B981', '#34D399', '#38BDF8'],
    baseColor: '#020906',
  },
  {
    id: 'solar-flare',
    label: 'Fuego Solar',
    colors: ['#FF3B30', '#FF9500', '#FFD60A'],
    baseColor: '#090304',
  },
  {
    id: 'amethyst-dusk',
    label: 'Amatista',
    colors: ['#C084FC', '#F472B6', '#60A5FA'],
    baseColor: '#07040E',
  },
  {
    id: 'deep-abyss',
    label: 'Abismo Azul',
    colors: ['#2563EB', '#06B6D4', '#A5F3FC'],
    baseColor: '#020612',
  },
  {
    id: 'pure-mono',
    label: 'Monocromo',
    colors: ['#FFFFFF', '#CBD5E1', '#64748B'],
    baseColor: '#050608',
  },
];

export const DEFAULT_BG_SHADER_CONFIGS: Record<CustomBgShaderKind, CustomBgShaderConfig> = {
  particles_drift: {
    kind: 'particles_drift',
    colors: ['#38BDF8', '#F472B6', '#FDE047'],
    baseColor: '#05070E',
    position: 'full',
    intensity: 1.2,
    speed: 1.0,
    audioReact: 1.15,
    audioMode: 'both',
  },
  bg_spectrum: {
    kind: 'bg_spectrum',
    colors: ['#FF2E93', '#8B5CF6', '#22D3EE'],
    baseColor: '#05060D',
    position: 'bottom',
    intensity: 1.15,
    speed: 1.0,
    audioReact: 1.2,
    audioMode: 'both',
  },
  sonic_ripples: {
    kind: 'sonic_ripples',
    colors: ['#FF2E93', '#7C3AED', '#22D3EE'],
    baseColor: '#05050B',
    position: 'full',
    intensity: 1.15,
    speed: 1.0,
    audioReact: 1.2,
    audioMode: 'bass',
  },
  led_matrix: {
    kind: 'led_matrix',
    colors: ['#22D3EE', '#A855F7', '#F472B6'],
    baseColor: '#04050B',
    position: 'full',
    intensity: 1.15,
    speed: 1.0,
    audioReact: 1.15,
    audioMode: 'treble',
  },
  radial_beams: {
    kind: 'radial_beams',
    colors: ['#F472B6', '#38BDF8', '#FDE047'],
    baseColor: '#05060D',
    position: 'full',
    intensity: 1.1,
    speed: 0.9,
    audioReact: 1.1,
    audioMode: 'both',
  },
  liquid_waves: {
    kind: 'liquid_waves',
    colors: ['#10B981', '#2DD4BF', '#38BDF8'],
    baseColor: '#03090C',
    position: 'full',
    intensity: 1.1,
    speed: 1.0,
    audioReact: 1.0,
    audioMode: 'bass',
  },
  silk_waves: {
    kind: 'silk_waves',
    colors: ['#10B981', '#2DD4BF', '#38BDF8'],
    baseColor: '#03090C',
    position: 'full',
    intensity: 1.05,
    speed: 1.0,
    audioReact: 1.0,
    audioMode: 'bass',
  },
  vortex_tunnel: {
    kind: 'vortex_tunnel',
    colors: ['#22D3EE', '#FF2E93', '#A855F7'],
    baseColor: '#04040C',
    position: 'full',
    intensity: 1.15,
    speed: 1.0,
    audioReact: 1.15,
    audioMode: 'both',
  },
  kaleidoscope: {
    kind: 'kaleidoscope',
    colors: ['#F472B6', '#FDE047', '#38BDF8'],
    baseColor: '#05040D',
    position: 'full',
    intensity: 1.15,
    speed: 0.95,
    audioReact: 1.1,
    audioMode: 'both',
  },
  nebula_flow: {
    kind: 'nebula_flow',
    colors: ['#FF2E93', '#7C3AED', '#22D3EE'],
    baseColor: '#05060D',
    position: 'full',
    intensity: 1.05,
    speed: 1.0,
    audioReact: 1.0,
    audioMode: 'both',
  },
};

export const BG_SHADER_FILENAMES: Record<CustomBgShaderKind, string> = {
  particles_drift: 'shaders/particles_drift.agsl',
  bg_spectrum: 'shaders/bg_spectrum.agsl',
  sonic_ripples: 'shaders/sonic_ripples.agsl',
  led_matrix: 'shaders/led_matrix.agsl',
  radial_beams: 'shaders/radial_beams.agsl',
  liquid_waves: 'shaders/liquid_waves.agsl',
  silk_waves: 'shaders/silk_waves.agsl',
  vortex_tunnel: 'shaders/vortex_tunnel.agsl',
  kaleidoscope: 'shaders/kaleidoscope.agsl',
  nebula_flow: 'shaders/nebula_flow.agsl',
};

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

export function sanitizeBgPosition(
  raw: unknown,
  fallback: BgShaderPosition = 'full'
): BgShaderPosition {
  if (raw === 'full' || raw === 'bottom' || raw === 'top' || raw === 'both' || raw === 'center') {
    return raw;
  }
  return fallback;
}

export function detectBgShaderKind(
  shaderFile?: string,
  shaderCode?: string
): CustomBgShaderKind | null {
  const f = (shaderFile || '').toLowerCase();
  const c = shaderCode || '';
  if (f.includes('particles_drift') || c.includes('"kind":"particles_drift"')) return 'particles_drift';
  if (f.includes('bg_spectrum') || c.includes('"kind":"bg_spectrum"')) return 'bg_spectrum';
  if (f.includes('sonic_ripples') || c.includes('"kind":"sonic_ripples"')) return 'sonic_ripples';
  if (f.includes('led_matrix') || c.includes('"kind":"led_matrix"')) return 'led_matrix';
  if (f.includes('radial_beams') || c.includes('"kind":"radial_beams"')) return 'radial_beams';
  if (f.includes('silk_waves') || c.includes('"kind":"silk_waves"')) return 'silk_waves';
  if (f.includes('vortex_tunnel') || c.includes('"kind":"vortex_tunnel"')) return 'vortex_tunnel';
  if (f.includes('kaleidoscope') || c.includes('"kind":"kaleidoscope"')) return 'kaleidoscope';
  if (f.includes('liquid_waves') || c.includes('"kind":"liquid_waves"')) return 'liquid_waves';
  if (f.includes('nebula_flow') || c.includes('"kind":"nebula_flow"')) return 'nebula_flow';
  return null;
}

export function isCustomBgShader(shaderFile?: string, shaderCode?: string): boolean {
  return detectBgShaderKind(shaderFile, shaderCode) !== null || (shaderCode || '').includes('@bg-shader:');
}

export function sanitizeBgShaderConfig(
  raw?: Partial<CustomBgShaderConfig> | null,
  fallbackKind: CustomBgShaderKind = 'particles_drift'
): CustomBgShaderConfig {
  const kind: CustomBgShaderKind =
    raw?.kind && raw.kind in DEFAULT_BG_SHADER_CONFIGS ? raw.kind : fallbackKind;
  const d = DEFAULT_BG_SHADER_CONFIGS[kind];
  const cols = Array.isArray(raw?.colors) ? raw.colors : d.colors;
  return {
    kind,
    colors: [
      normalizeHex6(cols[0], d.colors[0]),
      normalizeHex6(cols[1], d.colors[1]),
      normalizeHex6(cols[2], d.colors[2]),
    ],
    baseColor: normalizeHex6(raw?.baseColor, d.baseColor),
    position: sanitizeBgPosition(raw?.position, d.position),
    intensity: Number(clampNum(raw?.intensity, 0.4, 1.8, d.intensity).toFixed(2)),
    speed: Number(clampNum(raw?.speed, 0, 2.5, d.speed).toFixed(2)),
    audioReact: Number(clampNum(raw?.audioReact, 0, 2.0, d.audioReact).toFixed(2)),
    audioMode: sanitizeAudioMode(raw?.audioMode, d.audioMode),
  };
}

export function parseBgShaderConfig(
  shaderFile?: string,
  shaderCode?: string
): CustomBgShaderConfig {
  const detectedKind = detectBgShaderKind(shaderFile, shaderCode) || 'particles_drift';
  const def = DEFAULT_BG_SHADER_CONFIGS[detectedKind];
  if (!shaderCode) return def;
  const match = shaderCode.match(/\/\/\s*@bg-shader:\s*(\{[^\n\r]+\})/);
  if (!match) return def;
  try {
    const parsed = JSON.parse(match[1]) as Record<string, unknown>;
    return sanitizeBgShaderConfig(
      {
        kind: (parsed.kind as CustomBgShaderKind) || detectedKind,
        colors: [
          String(parsed.c0 ?? def.colors[0]),
          String(parsed.c1 ?? def.colors[1]),
          String(parsed.c2 ?? def.colors[2]),
        ],
        baseColor: typeof parsed.bg === 'string' ? parsed.bg : def.baseColor,
        position: sanitizeBgPosition(parsed.pos, def.position),
        intensity: typeof parsed.i === 'number' ? parsed.i : undefined,
        speed: typeof parsed.spd === 'number' ? parsed.spd : undefined,
        audioReact: typeof parsed.react === 'number' ? parsed.react : undefined,
        audioMode: sanitizeAudioMode(parsed.am, def.audioMode),
      },
      detectedKind
    );
  } catch {
    return def;
  }
}

function fmtFloat3(rgb: [number, number, number]): string {
  return `float3(${rgb[0].toFixed(3)}, ${rgb[1].toFixed(3)}, ${rgb[2].toFixed(3)})`;
}

function buildAudioSnippets(audioMode: BgAudioReactMode, reactStr: string) {
  if (audioMode === 'off') {
    return {
      rBass: '0.0',
      rMid: '0.0',
      rTreble: '0.0',
      rLevel: '0.0',
    };
  }
  if (audioMode === 'bass') {
    return {
      rBass: `clamp(bass, 0.0, 1.0) * ${reactStr}`,
      rMid: `clamp(bass, 0.0, 1.0) * 0.55 * ${reactStr}`,
      rTreble: `clamp(bass, 0.0, 1.0) * 0.25 * ${reactStr}`,
      rLevel: `clamp(bass, 0.0, 1.0) * 0.85 * ${reactStr}`,
    };
  }
  if (audioMode === 'treble') {
    return {
      rBass: `clamp(treble, 0.0, 1.0) * 0.25 * ${reactStr}`,
      rMid: `clamp(treble, 0.0, 1.0) * 0.60 * ${reactStr}`,
      rTreble: `clamp(treble, 0.0, 1.0) * ${reactStr}`,
      rLevel: `clamp(treble, 0.0, 1.0) * 0.85 * ${reactStr}`,
    };
  }
  return {
    rBass: `clamp(bass, 0.0, 1.0) * ${reactStr}`,
    rMid: `clamp(mid, 0.0, 1.0) * ${reactStr}`,
    rTreble: `clamp(treble, 0.0, 1.0) * ${reactStr}`,
    rLevel: `clamp(level, 0.0, 1.0) * ${reactStr}`,
  };
}

function buildZoneMaskExpr(position: BgShaderPosition): string {
  if (position === 'bottom') return 'smoothstep(0.32, 0.72, uv.y)';
  if (position === 'top') return '(1.0 - smoothstep(0.28, 0.68, uv.y))';
  if (position === 'both') return 'max(1.0 - smoothstep(0.12, 0.42, uv.y), smoothstep(0.58, 0.88, uv.y))';
  if (position === 'center') return '(1.0 - smoothstep(0.14, 0.46, abs(uv.y - 0.50)))';
  return '1.0';
}

function buildRadialCenterYExpr(position: BgShaderPosition, fullDefault = 0.42): string {
  if (position === 'bottom') return '0.82';
  if (position === 'top') return '0.18';
  if (position === 'center') return '0.50';
  if (position === 'both') return '(uv.y < 0.5 ? 0.18 : 0.82)';
  return fullDefault.toFixed(2);
}

function buildWaveBandCenters(position: BgShaderPosition): [string, string, string] {
  if (position === 'bottom') return ['0.56', '0.73', '0.90'];
  if (position === 'top') return ['0.10', '0.26', '0.43'];
  if (position === 'center') return ['0.32', '0.50', '0.68'];
  if (position === 'both') return ['0.14', '0.50', '0.86'];
  return ['0.26', '0.54', '0.80'];
}

export function generateBgShaderAgsl(inputConfig: CustomBgShaderConfig): string {
  const cfg = sanitizeBgShaderConfig(inputConfig, inputConfig.kind);
  const metaJson = JSON.stringify({
    kind: cfg.kind,
    c0: cfg.colors[0],
    c1: cfg.colors[1],
    c2: cfg.colors[2],
    bg: cfg.baseColor,
    pos: cfg.position,
    i: cfg.intensity,
    spd: cfg.speed,
    react: cfg.audioReact,
    am: cfg.audioMode,
  });

  const c0 = fmtFloat3(hexToRgbFloats(cfg.colors[0]));
  const c1 = fmtFloat3(hexToRgbFloats(cfg.colors[1]));
  const c2 = fmtFloat3(hexToRgbFloats(cfg.colors[2]));
  const bgRgb = fmtFloat3(hexToRgbFloats(cfg.baseColor, '#05060D'));
  const intStr = cfg.intensity.toFixed(3);
  const spdStr = cfg.speed.toFixed(3);
  const reactStr = cfg.audioReact.toFixed(3);
  const audio = buildAudioSnippets(cfg.audioMode, reactStr);
  const zoneMask = buildZoneMaskExpr(cfg.position);

  if (cfg.kind === 'particles_drift') {
    return `// @bg-shader:${metaJson}
uniform float2 size;
uniform float time;
uniform float bass;
uniform float mid;
uniform float treble;
uniform float level;
uniform float playing;

float hash21(float2 p) {
    return fract(sin(dot(p, float2(127.1, 311.7))) * 43758.5453123);
}

half4 main(float2 p) {
    float aspect = size.x / max(size.y, 1.0);
    float2 screenUv = p / max(size, float2(1.0));
    float2 uv = float2(screenUv.x * aspect, screenUv.y);
    float playMul = 0.25 + 0.75 * clamp(playing, 0.0, 1.0);
    float rBass = ${audio.rBass};
    float rTreble = ${audio.rTreble};
    float rLevel = ${audio.rLevel};
    float t = time * ${spdStr} * playMul;
    float pulse = 1.0 + rBass * 0.65;
    float sparkle = 1.0 + rTreble * 0.80;

    float3 fx = float3(0.0);
    for (int layer = 0; layer < 5; layer++) {
        float fl = float(layer);
        float scale = 4.6 + fl * 2.4;
        float2 vel = float2(sin(fl * 2.1 + 0.7) * 0.14, (0.07 + fl * 0.03) * (mod(fl, 2.0) < 0.5 ? 1.0 : -0.7));
        float2 gridUv = uv * scale + t * vel * (1.0 + rBass * 0.35);
        float2 id = floor(gridUv);
        float2 f = fract(gridUv) - 0.5;

        float rnd1 = hash21(id + fl * 17.3);
        float rnd2 = hash21(id * 1.37 + fl * 31.1);
        float activeMask = step(0.46, rnd1);
        float2 wander = float2(sin(t * (1.2 + rnd1) + rnd2 * 6.283), cos(t * (1.1 + rnd2) + rnd1 * 6.283)) * 0.22;
        float2 offset = float2(rnd1 - 0.5, rnd2 - 0.5) * 0.48 + wander;
        float d = length(f - offset);

        float radius = (0.07 + 0.11 * rnd2) * pulse;
        float core = 1.0 - smoothstep(radius * 0.14, radius, d);
        float halo = exp(-d * (6.5 + fl * 1.4)) * (0.48 + 0.28 * rBass);
        float blink = 0.55 + 0.45 * sin(t * (2.6 + rTreble * 3.0) + rnd1 * 21.0);
        float3 pCol = rnd2 < 0.34 ? ${c0} : (rnd2 < 0.67 ? ${c1} : ${c2});
        fx += pCol * activeMask * (core + halo) * blink * sparkle * (0.72 + 0.35 * rLevel) * ${intStr};
    }

    float zMask = ${zoneMask.replace(/\buv\.y\b/g, 'screenUv.y')};
    float3 col = ${bgRgb} + fx * zMask;
    return half4(half3(clamp(col, 0.0, 1.0)), 1.0);
}`;
  }

  if (cfg.kind === 'bg_spectrum') {
    const yExpr =
      cfg.position === 'top'
        ? 'uv.y'
        : cfg.position === 'both'
        ? 'min(uv.y, 1.0 - uv.y) * 2.0'
        : cfg.position === 'center'
        ? 'abs(uv.y - 0.5) * 2.0'
        : cfg.position === 'bottom'
        ? '(1.0 - uv.y) * 1.65'
        : '1.0 - uv.y';

    return `// @bg-shader:${metaJson}
uniform float2 size;
uniform float time;
uniform float bass;
uniform float mid;
uniform float treble;
uniform float level;
uniform float playing;

float hash11(float n) {
    return fract(sin(n * 91.3 + 17.1) * 43758.5453);
}

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
    float t = time * ${spdStr} * (0.25 + 0.75 * clamp(playing, 0.0, 1.0));
    float rBass = ${audio.rBass};
    float rMid = ${audio.rMid};
    float rTreble = ${audio.rTreble};
    float rLevel = ${audio.rLevel};

    float bars = 20.0;
    float idx = floor(uv.x * bars);
    float normX = idx / max(bars - 1.0, 1.0);
    float cellX = fract(uv.x * bars);
    float barMask = smoothstep(0.14, 0.24, cellX) * (1.0 - smoothstep(0.76, 0.86, cellX));

    float seed = hash11(idx);
    float bandAudio = normX < 0.35 ? rBass : (normX < 0.70 ? rMid : rTreble);
    float idleWave = 0.22 + 0.16 * sin(t * 2.4 + idx * 0.65) + 0.08 * cos(t * 3.9 + seed * 12.0);
    float h = clamp(idleWave + bandAudio * (0.48 + 0.26 * seed) + rLevel * 0.12, 0.08, 0.92);

    float yLocal = ${yExpr};
    float fill = (1.0 - smoothstep(h - 0.015, h + 0.015, yLocal)) * barMask;
    float capGlow = exp(-abs(yLocal - h) * 42.0) * barMask;
    float seg = 0.62 + 0.38 * step(0.24, fract(yLocal * 34.0));

    float3 barCol = mix(${c0}, mix(${c1}, ${c2}, smoothstep(0.35, 1.0, normX)), smoothstep(0.0, 0.65, normX));
    float3 col = ${bgRgb};
    col += barCol * fill * seg * (0.55 + 0.45 * clamp(yLocal / max(h, 0.05), 0.0, 1.0)) * ${intStr};
    col += mix(barCol, float3(1.0), 0.55) * capGlow * (0.65 + 0.35 * rLevel) * ${intStr};
    return half4(half3(clamp(col, 0.0, 1.0)), 1.0);
}`;
  }

  if (cfg.kind === 'sonic_ripples') {
    const cyExpr = buildRadialCenterYExpr(cfg.position, 0.42);
    return `// @bg-shader:${metaJson}
uniform float2 size;
uniform float time;
uniform float bass;
uniform float mid;
uniform float treble;
uniform float level;
uniform float playing;

half4 main(float2 p) {
    float aspect = size.x / max(size.y, 1.0);
    float2 uv = p / max(size, float2(1.0));
    float cy = ${cyExpr};
    float2 centered = float2((uv.x - 0.5) * aspect, uv.y - cy);
    float dist = length(centered);

    float t = time * ${spdStr} * (0.25 + 0.75 * clamp(playing, 0.0, 1.0));
    float rBass = ${audio.rBass};
    float rMid = ${audio.rMid};
    float rTreble = ${audio.rTreble};
    float rLevel = ${audio.rLevel};

    float wavePhase = dist * 7.5 - t * (1.45 + rBass * 0.35);
    float f = fract(wavePhase);
    float ringDist = min(f, 1.0 - f);
    float thickness = 0.085 + rBass * 0.11 + rTreble * 0.06;
    float ring = 1.0 - smoothstep(thickness * 0.18, thickness, ringDist);

    float ring2Phase = dist * 4.2 - t * 0.9 + 0.5;
    float f2 = fract(ring2Phase);
    float ring2 = 1.0 - smoothstep(0.015, 0.06 + rMid * 0.09, min(f2, 1.0 - f2));

    float fade = 1.0 - smoothstep(0.08, 0.95, dist);
    float centerPulse = exp(-dist * 5.2) * (0.42 + 0.58 * max(rBass, rTreble));

    float3 ringCol = mix(${c0}, ${c1}, clamp(dist * 1.4, 0.0, 1.0));
    float3 fx = ringCol * ring * fade * (0.85 + 0.35 * rLevel) * ${intStr};
    fx += ${c2} * ring2 * fade * 0.70 * ${intStr};
    fx += mix(${c1}, ${c2}, 0.5) * centerPulse * ${intStr};

    float zMask = ${zoneMask};
    float3 col = ${bgRgb} + fx * zMask;
    return half4(half3(clamp(col, 0.0, 1.0)), 1.0);
}`;
  }

  if (cfg.kind === 'led_matrix') {
    return `// @bg-shader:${metaJson}
uniform float2 size;
uniform float time;
uniform float bass;
uniform float mid;
uniform float treble;
uniform float level;
uniform float playing;

float hash21(float2 n) {
    return fract(sin(dot(n, float2(127.1, 311.7))) * 43758.5453123);
}

half4 main(float2 p) {
    float aspect = size.x / max(size.y, 1.0);
    float2 uv = p / max(size, float2(1.0));
    float2 grid = float2(11.0, floor(11.0 / max(aspect, 0.35)));
    float2 st = uv * grid;
    float2 id = floor(st);
    float2 f = fract(st) - 0.5;

    float t = time * ${spdStr} * (0.25 + 0.75 * clamp(playing, 0.0, 1.0));
    float rBass = ${audio.rBass};
    float rTreble = ${audio.rTreble};
    float rLevel = ${audio.rLevel};

    float rnd = hash21(id);
    float rnd2 = hash21(id * 1.7 + 9.2);
    float wave = 0.5 + 0.5 * sin(t * (2.2 + rnd * 2.8) + rnd2 * 18.0);
    float reactBoost = (rnd < 0.5 ? rBass : rTreble) * 0.85 + rLevel * 0.25;
    float active = smoothstep(0.32 - min(0.24, reactBoost * 0.2), 0.92, wave + reactBoost * 0.38);

    float d = length(f);
    float dotShape = 1.0 - smoothstep(0.16, 0.36, d);
    float halo = exp(-d * 5.2) * 0.35;

    float3 ledCol = rnd2 < 0.34 ? ${c0} : (rnd2 < 0.67 ? ${c1} : ${c2});
    float3 fx = ledCol * (dotShape + halo) * active * (0.75 + 0.5 * reactBoost) * ${intStr};
    float zMask = ${zoneMask};
    float3 col = ${bgRgb} + fx * zMask;
    return half4(half3(clamp(col, 0.0, 1.0)), 1.0);
}`;
  }

  if (cfg.kind === 'radial_beams') {
    const cyExpr = buildRadialCenterYExpr(cfg.position, 0.38);
    return `// @bg-shader:${metaJson}
uniform float2 size;
uniform float time;
uniform float bass;
uniform float mid;
uniform float treble;
uniform float level;
uniform float playing;

half4 main(float2 p) {
    float aspect = size.x / max(size.y, 1.0);
    float2 uv = p / max(size, float2(1.0));
    float cy = ${cyExpr};
    float2 centered = float2((uv.x - 0.5) * aspect, uv.y - cy);
    float dist = length(centered);
    float ang = atan(centered.y, centered.x + 0.0001);

    float t = time * ${spdStr} * (0.25 + 0.75 * clamp(playing, 0.0, 1.0));
    float rBass = ${audio.rBass};
    float rMid = ${audio.rMid};
    float rTreble = ${audio.rTreble};
    float rLevel = ${audio.rLevel};

    float rayA = pow(max(0.0, sin(ang * 7.0 + t * 0.85)), 4.0);
    float rayB = pow(max(0.0, cos(ang * 11.0 - t * 0.62)), 6.0);
    float fade = 1.0 - smoothstep(0.06, 1.15, dist);
    float centerGlow = exp(-dist * 4.2) * (0.45 + 0.55 * max(rBass, rTreble));

    float3 beamCol = ${c0} * rayA * (0.72 + rBass * 0.55) + ${c1} * rayB * (0.68 + rTreble * 0.65);
    float3 fx = beamCol * fade * (0.8 + 0.35 * rLevel + 0.15 * rMid) * ${intStr};
    fx += mix(${c2}, float3(1.0), 0.35) * centerGlow * ${intStr};
    float zMask = ${zoneMask};
    float3 col = ${bgRgb} + fx * zMask;
    return half4(half3(clamp(col, 0.0, 1.0)), 1.0);
}`;
  }

  if (cfg.kind === 'vortex_tunnel') {
    const cyExpr = buildRadialCenterYExpr(cfg.position, 0.44);
    return `// @bg-shader:${metaJson}
uniform float2 size;
uniform float time;
uniform float bass;
uniform float mid;
uniform float treble;
uniform float level;
uniform float playing;

half4 main(float2 p) {
    float aspect = size.x / max(size.y, 1.0);
    float2 uv = p / max(size, float2(1.0));
    float cy = ${cyExpr};
    float2 centered = float2((uv.x - 0.5) * aspect, uv.y - cy);
    float dist = max(length(centered), 0.008);
    float ang = atan(centered.y, centered.x + 0.0001);

    float t = time * ${spdStr} * (0.25 + 0.75 * clamp(playing, 0.0, 1.0));
    float rBass = ${audio.rBass};
    float rMid = ${audio.rMid};
    float rTreble = ${audio.rTreble};
    float rLevel = ${audio.rLevel};

    float depth = 0.24 / dist;
    float twist = depth * 1.4 - t * (1.15 + rBass * 0.40) + sin(ang * 4.0 + t * 0.7) * 0.22;
    float rf = fract(twist);
    float ringLine = 1.0 - smoothstep(0.02, 0.15 + rBass * 0.08, min(rf, 1.0 - rf));

    float sf = fract((ang / 6.2831853) * 8.0 + depth * 0.32 + t * 0.14);
    float spoke = 1.0 - smoothstep(0.015, 0.09 + rTreble * 0.06, min(sf, 1.0 - sf));

    float depthFade = smoothstep(0.02, 0.22, dist) * (1.0 - smoothstep(0.10, 1.30, dist));
    float3 fx = (mix(${c0}, ${c1}, clamp(dist * 1.5, 0.0, 1.0)) * ringLine + ${c2} * spoke * 0.62) * depthFade * (0.85 + 0.35 * rLevel + 0.12 * rMid) * ${intStr};
    float zMask = ${zoneMask};
    float3 col = ${bgRgb} + fx * zMask;
    return half4(half3(clamp(col, 0.0, 1.0)), 1.0);
}`;
  }

  if (cfg.kind === 'kaleidoscope') {
    const cyExpr = buildRadialCenterYExpr(cfg.position, 0.44);
    return `// @bg-shader:${metaJson}
uniform float2 size;
uniform float time;
uniform float bass;
uniform float mid;
uniform float treble;
uniform float level;
uniform float playing;

half4 main(float2 p) {
    float aspect = size.x / max(size.y, 1.0);
    float2 uv = p / max(size, float2(1.0));
    float cy = ${cyExpr};
    float2 centered = float2((uv.x - 0.5) * aspect, uv.y - cy);
    float dist = length(centered);
    float ang = atan(centered.y, centered.x + 0.0001);

    float t = time * ${spdStr} * (0.25 + 0.75 * clamp(playing, 0.0, 1.0));
    float rBass = ${audio.rBass};
    float rMid = ${audio.rMid};
    float rTreble = ${audio.rTreble};
    float rLevel = ${audio.rLevel};

    float sector = 6.2831853 / 6.0;
    float rotAng = ang + t * 0.26;
    float symAng = abs((rotAng - sector * floor(rotAng / sector)) - sector * 0.5);
    float2 pSym = float2(cos(symAng), sin(symAng)) * dist;

    float petal = sin(pSym.x * 16.0 - t * 1.4 + rBass * 1.8) * cos(pSym.y * 16.0 + t * 1.1 + rMid);
    float facets = smoothstep(0.14, 0.72, abs(petal));
    float geoRing = 1.0 - smoothstep(0.015, 0.11 + rTreble * 0.06, abs(fract(dist * 5.2 - t * 0.38) - 0.5));
    float fade = 1.0 - smoothstep(0.06, 1.15, dist);

    float3 kCol = mix(${c0}, ${c1}, clamp(abs(petal), 0.0, 1.0));
    float3 fx = (kCol * facets * 0.78 + ${c2} * geoRing * 0.72) * fade * (0.82 + 0.38 * rLevel) * ${intStr};
    float zMask = ${zoneMask};
    float3 col = ${bgRgb} + fx * zMask;
    return half4(half3(clamp(col, 0.0, 1.0)), 1.0);
}`;
  }

  if (cfg.kind === 'silk_waves') {
    const [w1c, w2c, w3c] = buildWaveBandCenters(cfg.position);
    return `// @bg-shader:${metaJson}
uniform float2 size;
uniform float time;
uniform float bass;
uniform float mid;
uniform float treble;
uniform float level;
uniform float playing;

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
    float t = time * ${spdStr} * (0.35 + 0.65 * clamp(playing, 0.0, 1.0));
    float rBass = ${audio.rBass};
    float rMid = ${audio.rMid};
    float rTreble = ${audio.rTreble};
    float pulse = 1.0 + max(rBass, rTreble) * 0.38;

    float w1 = ${w1c} + 0.08 * sin(uv.x * 4.2 + t * 0.9) + 0.04 * cos(uv.x * 2.1 - t * 0.6);
    float w2 = ${w2c} + 0.09 * cos(uv.x * 3.4 - t * 0.75 + 1.2) + 0.03 * sin(uv.x * 5.0 + t * 1.1);
    float w3 = ${w3c} + 0.07 * sin(uv.x * 2.8 + t * 0.65 + 2.4);

    float b1 = exp(-abs(uv.y - w1) * (4.6 / max(pulse, 0.8)));
    float b2 = exp(-abs(uv.y - w2) * (4.2 / max(1.0 + rMid * 0.25, 0.8)));
    float b3 = exp(-abs(uv.y - w3) * 5.0);

    float3 fx = ${c0} * (b1 * 0.72 * ${intStr}) + ${c1} * (b2 * 0.68 * ${intStr}) + ${c2} * (b3 * 0.62 * ${intStr});
    fx += (${c1} + ${c2}) * 0.08 * ${audio.rLevel};
    float zMask = ${zoneMask};
    float3 col = ${bgRgb} + fx * zMask;
    return half4(half3(clamp(col, 0.0, 1.0)), 1.0);
}`;
  }

  if (cfg.kind === 'liquid_waves') {
    const [w1c, w2c, w3c] = buildWaveBandCenters(cfg.position);
    return `// @bg-shader:${metaJson}
uniform float2 size;
uniform float time;
uniform float bass;
uniform float mid;
uniform float treble;
uniform float level;
uniform float playing;

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
    float t = time * ${spdStr} * (0.35 + 0.65 * clamp(playing, 0.0, 1.0));
    float rBass = ${audio.rBass};
    float rMid = ${audio.rMid};
    float rTreble = ${audio.rTreble};
    float pulse = 1.0 + max(rBass, rTreble) * 0.45;

    float w1 = ${w1c} + 0.09 * sin(uv.x * 4.2 + t * 0.9) + 0.04 * cos(uv.x * 2.1 - t * 0.6);
    float w2 = ${w2c} + 0.10 * cos(uv.x * 3.4 - t * 0.75 + 1.2) + 0.03 * sin(uv.x * 5.0 + t * 1.1);
    float w3 = ${w3c} + 0.08 * sin(uv.x * 2.8 + t * 0.65 + 2.4);

    float b1 = 1.0 - smoothstep(0.004, 0.025 * pulse, abs(uv.y - w1));
    float b2 = 1.0 - smoothstep(0.004, 0.024 * (1.0 + rMid * 0.3), abs(uv.y - w2));
    float b3 = 1.0 - smoothstep(0.004, 0.022, abs(uv.y - w3));

    float3 fx = ${c0} * (b1 * 0.88 * ${intStr}) + ${c1} * (b2 * 0.82 * ${intStr}) + ${c2} * (b3 * 0.76 * ${intStr});
    fx += (${c1} + ${c2}) * 0.08 * ${audio.rLevel};
    float zMask = ${zoneMask};
    float3 col = ${bgRgb} + fx * zMask;
    return half4(half3(clamp(col, 0.0, 1.0)), 1.0);
}`;
  }

  // nebula_flow
  return `// @bg-shader:${metaJson}
uniform float2 size;
uniform float time;
uniform float bass;
uniform float mid;
uniform float treble;
uniform float level;
uniform float playing;

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
    float t = time * ${spdStr} * (0.35 + 0.65 * clamp(playing, 0.0, 1.0));
    float rBass = ${audio.rBass};
    float rMid = ${audio.rMid};
    float rLevel = ${audio.rLevel};

    float2 o1 = float2(0.32 + 0.24 * sin(t * 0.55), 0.30 + 0.18 * cos(t * 0.43));
    float2 o2 = float2(0.68 + 0.22 * cos(t * 0.48), 0.64 + 0.20 * sin(t * 0.52));
    float2 o3 = float2(0.50 + 0.18 * sin(t * 0.72 + 1.5), 0.46 + 0.16 * cos(t * 0.61 + 0.8));

    float k1 = exp(-dot((uv - o1) * float2(1.4, 1.9), (uv - o1) * float2(1.4, 1.9)) * (2.6 - 0.55 * rBass));
    float k2 = exp(-dot((uv - o2) * float2(1.5, 1.8), (uv - o2) * float2(1.5, 1.8)) * (2.8 - 0.45 * rMid));
    float k3 = exp(-dot((uv - o3) * float2(1.8, 2.2), (uv - o3) * float2(1.8, 2.2)) * 3.4);

    float3 fx = ${c0} * (k1 * 0.85 * ${intStr}) + ${c1} * (k2 * 0.82 * ${intStr}) + ${c2} * (k3 * (0.58 + 0.35 * rLevel) * ${intStr});
    float zMask = ${zoneMask};
    float3 col = ${bgRgb} + fx * zMask;
    return half4(half3(clamp(col, 0.0, 1.0)), 1.0);
}`;
}
