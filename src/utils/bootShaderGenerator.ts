export type BootPresetId =
  | 'glitch_popup'
  | 'crt_bios'
  | 'moonrise'
  | 'neon_scan'
  | 'matrix_rain'
  | 'audio_rings'
  | 'cyber_grid'
  | 'vhs_tracking'
  | 'radar_sweep'
  | 'star_warp'
  | 'aurora_wave'
  | 'vinyl_spin'
  | 'equalizer_bars'
  | 'pixel_mosaic'
  | 'dna_helix'
  | 'cassette_tape'
  | 'prism_laser'
  | 'hex_shield'
  | 'oscilloscope'
  | 'tunnel_portal'
  | 'logo'
  | 'custom';

export type BootBgLayer = 'solid' | 'radial_glow' | 'gradient_diag' | 'vignette';

export type BootMainLayer =
  | 'none'
  | 'windows'
  | 'grid'
  | 'rings'
  | 'rain'
  | 'radar'
  | 'eq'
  | 'stars'
  | 'aurora'
  | 'mosaic'
  | 'vinyl'
  | 'dna'
  | 'cassette'
  | 'prism'
  | 'hex'
  | 'scope'
  | 'tunnel';

export type BootOverlayEffect =
  | 'none'
  | 'scan_sweep'
  | 'vhs_tear'
  | 'chromatic_pulse'
  | 'crt_open';

export type BootExitStyle = 'fade' | 'crt_collapse' | 'iris' | 'flicker_out';

export interface CustomBootRecipe {
  bgLayer: BootBgLayer;
  mainLayer: BootMainLayer;
  overlayEffect: BootOverlayEffect;
  exitStyle: BootExitStyle;
  speed: number; // 0.4 .. 2.5
  grain: boolean;
  frameBorder: boolean;
}

export interface BootVisualConfig {
  preset: BootPresetId;
  primaryColor: string; // #RRGGBB
  secondaryColor: string; // #RRGGBB
  bgColor: string; // #RRGGBB
  intensity: number; // 2..8
  showProgressBar: boolean;
  scanlines: boolean;
  glow: number; // 0.3..1.6
  custom?: CustomBootRecipe;
}

export interface BootPresetMeta {
  id: Exclude<BootPresetId, 'custom' | 'logo'>;
  title: string;
  subtitle: string;
  power: number;
  typeSpeed: number;
  hold: number;
  cursor: boolean;
  lines: string[];
  visual: BootVisualConfig;
}

export interface SavedCustomBootStyle {
  id: string;
  name: string;
  visual: BootVisualConfig;
  lines: string[];
  power: number;
  typeSpeed: number;
  hold: number;
  cursor: boolean;
}

export const DEFAULT_CUSTOM_RECIPE: CustomBootRecipe = {
  bgLayer: 'radial_glow',
  mainLayer: 'grid',
  overlayEffect: 'scan_sweep',
  exitStyle: 'crt_collapse',
  speed: 1.0,
  grain: true,
  frameBorder: true,
};

export const BOOT_BG_OPTIONS: { id: BootBgLayer; label: string }[] = [
  { id: 'solid', label: 'Sólido limpio' },
  { id: 'radial_glow', label: 'Halo central' },
  { id: 'gradient_diag', label: 'Degradado' },
  { id: 'vignette', label: 'Viñeta oscura' },
];

export const BOOT_MAIN_OPTIONS: { id: BootMainLayer; label: string }[] = [
  { id: 'none', label: 'Solo fondo' },
  { id: 'windows', label: 'Ventanas alerta' },
  { id: 'grid', label: 'Cuadrícula 3D' },
  { id: 'rings', label: 'Ondas circulares' },
  { id: 'rain', label: 'Lluvia digital' },
  { id: 'radar', label: 'Radar sonar' },
  { id: 'eq', label: 'Ecualizador' },
  { id: 'stars', label: 'Salto estelar' },
  { id: 'aurora', label: 'Aurora suave' },
  { id: 'mosaic', label: 'Mosaico pixel' },
  { id: 'vinyl', label: 'Vinilo girando' },
  { id: 'dna', label: 'Hélice ADN' },
  { id: 'cassette', label: 'Casete girando' },
  { id: 'prism', label: 'Prisma láser' },
  { id: 'hex', label: 'Panal hexagonal' },
  { id: 'scope', label: 'Osciloscopio' },
  { id: 'tunnel', label: 'Túnel portal' },
];

export const BOOT_OVERLAY_OPTIONS: { id: BootOverlayEffect; label: string }[] = [
  { id: 'none', label: 'Ninguno' },
  { id: 'scan_sweep', label: 'Barrido láser' },
  { id: 'vhs_tear', label: 'Desgarro VHS' },
  { id: 'chromatic_pulse', label: 'Pulso RGB' },
  { id: 'crt_open', label: 'Apertura CRT' },
];

export const BOOT_EXIT_OPTIONS: { id: BootExitStyle; label: string }[] = [
  { id: 'fade', label: 'Desvanecer' },
  { id: 'crt_collapse', label: 'Cierre CRT' },
  { id: 'iris', label: 'Cierre iris' },
  { id: 'flicker_out', label: 'Apagón flash' },
];

export const BOOT_PRESET_METAS: BootPresetMeta[] = [
  {
    id: 'glitch_popup',
    title: 'Ventanas Glitch',
    subtitle: 'Alertas en cascada + terminal',
    power: 1100,
    typeSpeed: 22,
    hold: 700,
    cursor: true,
    lines: [
      'capri@player: ~ // tty1',
      '[ OK ] Started claws',
      '[WARN ] hair: HOT PINK',
      '[FAIL ] antivirus.service',
      'capri@player:~$ neofetch',
      'CLASS .... VIRUS // GLITCH',
      'THREAT .... HIGH',
      'capri@player:~$ sudo infect',
      'FATAL: music.sys 0xC4',
      '> MUSIC.SYS CORRUPTED :)',
    ],
    visual: {
      preset: 'glitch_popup',
      primaryColor: '#FF2E85',
      secondaryColor: '#2EF5BD',
      bgColor: '#050307',
      intensity: 6,
      showProgressBar: true,
      scanlines: true,
      glow: 1.0,
    },
  },
  {
    id: 'crt_bios',
    title: 'CRT Fósforo BIOS',
    subtitle: 'Haz fósforo + consola retro',
    power: 900,
    typeSpeed: 28,
    hold: 650,
    cursor: true,
    lines: ['MOCHY 128K', '(C)2026 MOCHY MUSIC', '', 'Ready'],
    visual: {
      preset: 'crt_bios',
      primaryColor: '#7ADFA0',
      secondaryColor: '#DFF7E8',
      bgColor: '#020403',
      intensity: 4,
      showProgressBar: false,
      scanlines: true,
      glow: 1.0,
    },
  },
  {
    id: 'moonrise',
    title: 'Luna Orbital',
    subtitle: 'Despertar CRT + luna y estrellas',
    power: 1200,
    typeSpeed: 34,
    hold: 650,
    cursor: false,
    lines: ['MOON LIGHTS', 'simple, clean, perfect?'],
    visual: {
      preset: 'moonrise',
      primaryColor: '#7BB8FF',
      secondaryColor: '#E8F2FF',
      bgColor: '#050814',
      intensity: 5,
      showProgressBar: false,
      scanlines: false,
      glow: 1.0,
    },
  },
  {
    id: 'neon_scan',
    title: 'Barrido Neón',
    subtitle: 'Línea limpia de luz sobre fondo oscuro',
    power: 800,
    typeSpeed: 24,
    hold: 550,
    cursor: true,
    lines: ['> INICIANDO AUDIO', 'OK'],
    visual: {
      preset: 'neon_scan',
      primaryColor: '#38BDF8',
      secondaryColor: '#E0F2FE',
      bgColor: '#04060A',
      intensity: 4,
      showProgressBar: true,
      scanlines: false,
      glow: 1.0,
    },
  },
  {
    id: 'matrix_rain',
    title: 'Pulso Digital',
    subtitle: 'Columnas luminosas en caída',
    power: 1000,
    typeSpeed: 20,
    hold: 650,
    cursor: true,
    lines: ['> CONNECTING STREAM...', '[ OK ] HI-RES DAC', '> READY'],
    visual: {
      preset: 'matrix_rain',
      primaryColor: '#22C55E',
      secondaryColor: '#86EFAC',
      bgColor: '#020604',
      intensity: 6,
      showProgressBar: true,
      scanlines: true,
      glow: 1.0,
    },
  },
  {
    id: 'audio_rings',
    title: 'Ondas de Audio',
    subtitle: 'Anillos concéntricos desde el centro',
    power: 1000,
    typeSpeed: 26,
    hold: 600,
    cursor: false,
    lines: ['MOCHY STUDIO', 'SOUND ENGINE ONLINE'],
    visual: {
      preset: 'audio_rings',
      primaryColor: '#A855F7',
      secondaryColor: '#38BDF8',
      bgColor: '#06030C',
      intensity: 5,
      showProgressBar: true,
      scanlines: false,
      glow: 1.0,
    },
  },
  {
    id: 'cyber_grid',
    title: 'Cuadrícula Synthwave',
    subtitle: 'Rejilla 3D en movimiento y sol retro',
    power: 1100,
    typeSpeed: 24,
    hold: 650,
    cursor: true,
    lines: ['DRIVE://1989', '[ OK ] SYNTH ENGINE', '> PLAY TAPE'],
    visual: {
      preset: 'cyber_grid',
      primaryColor: '#FF4FD8',
      secondaryColor: '#38F2FF',
      bgColor: '#0B0418',
      intensity: 6,
      showProgressBar: true,
      scanlines: true,
      glow: 1.1,
    },
  },
  {
    id: 'vhs_tracking',
    title: 'VHS Tracking',
    subtitle: 'Bandas estáticas y desgarro de cinta',
    power: 1000,
    typeSpeed: 26,
    hold: 600,
    cursor: true,
    lines: ['PLAY  >', 'SP 00:00:01', 'HI-FI STEREO'],
    visual: {
      preset: 'vhs_tracking',
      primaryColor: '#F59E0B',
      secondaryColor: '#67E8F9',
      bgColor: '#08070B',
      intensity: 5,
      showProgressBar: false,
      scanlines: true,
      glow: 1.0,
    },
  },
  {
    id: 'radar_sweep',
    title: 'Radar Sonar',
    subtitle: 'Barrido circular con ecos luminosos',
    power: 1100,
    typeSpeed: 28,
    hold: 600,
    cursor: true,
    lines: ['SCANNING FREQ...', '[ OK ] LOCK 96kHz', '> ONLINE'],
    visual: {
      preset: 'radar_sweep',
      primaryColor: '#10B981',
      secondaryColor: '#A7F3D0',
      bgColor: '#020806',
      intensity: 5,
      showProgressBar: true,
      scanlines: true,
      glow: 1.05,
    },
  },
  {
    id: 'star_warp',
    title: 'Salto Estelar',
    subtitle: 'Estrellas en aceleración hacia ti',
    power: 1050,
    typeSpeed: 24,
    hold: 600,
    cursor: false,
    lines: ['WARP READY', 'DESTINATION: SOUND'],
    visual: {
      preset: 'star_warp',
      primaryColor: '#60A5FA',
      secondaryColor: '#FFFFFF',
      bgColor: '#03050C',
      intensity: 6,
      showProgressBar: false,
      scanlines: false,
      glow: 1.15,
    },
  },
  {
    id: 'aurora_wave',
    title: 'Aurora Boreal',
    subtitle: 'Cortinas de luz suaves y fluidas',
    power: 1150,
    typeSpeed: 30,
    hold: 650,
    cursor: false,
    lines: ['MOCHY AMBIENT', 'breath in the sound'],
    visual: {
      preset: 'aurora_wave',
      primaryColor: '#2DD4BF',
      secondaryColor: '#A78BFA',
      bgColor: '#040812',
      intensity: 5,
      showProgressBar: false,
      scanlines: false,
      glow: 1.05,
    },
  },
  {
    id: 'vinyl_spin',
    title: 'Vinilo Giratorio',
    subtitle: 'Disco con surcos y reflejo en giro',
    power: 1100,
    typeSpeed: 26,
    hold: 650,
    cursor: false,
    lines: ['SIDE A · 33 RPM', 'NEEDLE DROPPED'],
    visual: {
      preset: 'vinyl_spin',
      primaryColor: '#F5C451',
      secondaryColor: '#FDE68A',
      bgColor: '#090705',
      intensity: 6,
      showProgressBar: false,
      scanlines: false,
      glow: 1.0,
    },
  },
  {
    id: 'equalizer_bars',
    title: 'Ecualizador Boot',
    subtitle: 'Columnas de espectro animadas',
    power: 950,
    typeSpeed: 22,
    hold: 600,
    cursor: true,
    lines: ['> EQ CALIBRATION', '[ OK ] BASS +2dB', '> READY'],
    visual: {
      preset: 'equalizer_bars',
      primaryColor: '#FB7185',
      secondaryColor: '#FDE047',
      bgColor: '#090408',
      intensity: 6,
      showProgressBar: true,
      scanlines: true,
      glow: 1.1,
    },
  },
  {
    id: 'pixel_mosaic',
    title: 'Mosaico Pixel',
    subtitle: 'Bloques en oleada diagonal',
    power: 950,
    typeSpeed: 24,
    hold: 600,
    cursor: true,
    lines: ['LOADING PIXELS...', 'VRAM: 64MB OK', '> START'],
    visual: {
      preset: 'pixel_mosaic',
      primaryColor: '#818CF8',
      secondaryColor: '#34D399',
      bgColor: '#05060F',
      intensity: 6,
      showProgressBar: true,
      scanlines: false,
      glow: 1.0,
    },
  },
  {
    id: 'dna_helix',
    title: 'Hélice ADN',
    subtitle: 'Doble cadena girando con nodos',
    power: 1100,
    typeSpeed: 25,
    hold: 600,
    cursor: false,
    lines: ['DECODING AUDIO DNA', 'SYNC 100%'],
    visual: {
      preset: 'dna_helix',
      primaryColor: '#00E5FF',
      secondaryColor: '#FF40B4',
      bgColor: '#04060E',
      intensity: 6,
      showProgressBar: true,
      scanlines: false,
      glow: 1.1,
    },
  },
  {
    id: 'cassette_tape',
    title: 'Casete Girando',
    subtitle: 'Doble carrete analógico retro',
    power: 1050,
    typeSpeed: 26,
    hold: 650,
    cursor: true,
    lines: ['MIX TAPE // 90 MIN', 'DOLBY B  [ON]', '> PLAY'],
    visual: {
      preset: 'cassette_tape',
      primaryColor: '#FB923C',
      secondaryColor: '#FDE68A',
      bgColor: '#0D0806',
      intensity: 5,
      showProgressBar: false,
      scanlines: true,
      glow: 1.0,
    },
  },
  {
    id: 'prism_laser',
    title: 'Prisma Láser',
    subtitle: 'Triángulo de luz con haz refractado',
    power: 1100,
    typeSpeed: 28,
    hold: 600,
    cursor: false,
    lines: ['OPTIC SPECTRUM', 'PURE SIGNAL'],
    visual: {
      preset: 'prism_laser',
      primaryColor: '#38BDF8',
      secondaryColor: '#F472B6',
      bgColor: '#05050A',
      intensity: 5,
      showProgressBar: false,
      scanlines: false,
      glow: 1.15,
    },
  },
  {
    id: 'hex_shield',
    title: 'Panal Hexagonal',
    subtitle: 'Malla tech hexagonal en pulso',
    power: 1000,
    typeSpeed: 22,
    hold: 600,
    cursor: true,
    lines: ['SHIELD ENGINE OK', '[ OK ] CORE READY'],
    visual: {
      preset: 'hex_shield',
      primaryColor: '#14B8A6',
      secondaryColor: '#99F6E4',
      bgColor: '#030A0A',
      intensity: 5,
      showProgressBar: true,
      scanlines: true,
      glow: 1.05,
    },
  },
  {
    id: 'oscilloscope',
    title: 'Osciloscopio',
    subtitle: 'Curva de onda fósforo en vivo',
    power: 950,
    typeSpeed: 24,
    hold: 600,
    cursor: true,
    lines: ['CH1: 440Hz SINE', 'GAIN: 0.0 dB'],
    visual: {
      preset: 'oscilloscope',
      primaryColor: '#4ADE80',
      secondaryColor: '#DCFCE7',
      bgColor: '#020804',
      intensity: 6,
      showProgressBar: false,
      scanlines: true,
      glow: 1.1,
    },
  },
  {
    id: 'tunnel_portal',
    title: 'Túnel Portal',
    subtitle: 'Anillos poligonales en profundidad',
    power: 1100,
    typeSpeed: 24,
    hold: 550,
    cursor: false,
    lines: ['ENTERING AUDIO', 'DIMENSION'],
    visual: {
      preset: 'tunnel_portal',
      primaryColor: '#C084FC',
      secondaryColor: '#22D3EE',
      bgColor: '#05030D',
      intensity: 6,
      showProgressBar: true,
      scanlines: false,
      glow: 1.15,
    },
  },
];

function hexToFloat3(hex: string, fallback: [number, number, number]): string {
  const clean = hex.trim().replace(/^#/, '');
  const rgb = clean.length === 8 ? clean.slice(2) : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(rgb)) {
    return `float3(${fallback[0].toFixed(3)}, ${fallback[1].toFixed(3)}, ${fallback[2].toFixed(3)})`;
  }
  const r = parseInt(rgb.slice(0, 2), 16) / 255;
  const g = parseInt(rgb.slice(2, 4), 16) / 255;
  const b = parseInt(rgb.slice(4, 6), 16) / 255;
  return `float3(${r.toFixed(3)}, ${g.toFixed(3)}, ${b.toFixed(3)})`;
}

export function presetToCustomRecipe(preset: Exclude<BootPresetId, 'custom' | 'logo'>): CustomBootRecipe {
  switch (preset) {
    case 'glitch_popup':
      return { bgLayer: 'vignette', mainLayer: 'windows', overlayEffect: 'vhs_tear', exitStyle: 'flicker_out', speed: 1.2, grain: true, frameBorder: false };
    case 'crt_bios':
      return { bgLayer: 'radial_glow', mainLayer: 'none', overlayEffect: 'crt_open', exitStyle: 'crt_collapse', speed: 1.0, grain: true, frameBorder: true };
    case 'moonrise':
      return { bgLayer: 'radial_glow', mainLayer: 'stars', overlayEffect: 'crt_open', exitStyle: 'fade', speed: 0.9, grain: false, frameBorder: false };
    case 'neon_scan':
      return { bgLayer: 'solid', mainLayer: 'none', overlayEffect: 'scan_sweep', exitStyle: 'fade', speed: 1.0, grain: false, frameBorder: false };
    case 'matrix_rain':
      return { bgLayer: 'solid', mainLayer: 'rain', overlayEffect: 'none', exitStyle: 'fade', speed: 1.1, grain: false, frameBorder: false };
    case 'audio_rings':
      return { bgLayer: 'radial_glow', mainLayer: 'rings', overlayEffect: 'none', exitStyle: 'iris', speed: 1.0, grain: false, frameBorder: false };
    case 'cyber_grid':
      return { bgLayer: 'gradient_diag', mainLayer: 'grid', overlayEffect: 'scan_sweep', exitStyle: 'crt_collapse', speed: 1.2, grain: false, frameBorder: true };
    case 'vhs_tracking':
      return { bgLayer: 'vignette', mainLayer: 'none', overlayEffect: 'vhs_tear', exitStyle: 'flicker_out', speed: 1.3, grain: true, frameBorder: false };
    case 'radar_sweep':
      return { bgLayer: 'radial_glow', mainLayer: 'radar', overlayEffect: 'none', exitStyle: 'iris', speed: 1.0, grain: false, frameBorder: true };
    case 'star_warp':
      return { bgLayer: 'solid', mainLayer: 'stars', overlayEffect: 'chromatic_pulse', exitStyle: 'iris', speed: 1.3, grain: false, frameBorder: false };
    case 'aurora_wave':
      return { bgLayer: 'gradient_diag', mainLayer: 'aurora', overlayEffect: 'none', exitStyle: 'fade', speed: 0.8, grain: false, frameBorder: false };
    case 'vinyl_spin':
      return { bgLayer: 'radial_glow', mainLayer: 'vinyl', overlayEffect: 'none', exitStyle: 'iris', speed: 1.0, grain: false, frameBorder: false };
    case 'equalizer_bars':
      return { bgLayer: 'vignette', mainLayer: 'eq', overlayEffect: 'chromatic_pulse', exitStyle: 'crt_collapse', speed: 1.2, grain: false, frameBorder: false };
    case 'pixel_mosaic':
      return { bgLayer: 'gradient_diag', mainLayer: 'mosaic', overlayEffect: 'none', exitStyle: 'fade', speed: 1.1, grain: false, frameBorder: false };
    case 'dna_helix':
      return { bgLayer: 'radial_glow', mainLayer: 'dna', overlayEffect: 'none', exitStyle: 'fade', speed: 1.1, grain: false, frameBorder: false };
    case 'cassette_tape':
      return { bgLayer: 'vignette', mainLayer: 'cassette', overlayEffect: 'none', exitStyle: 'crt_collapse', speed: 1.0, grain: true, frameBorder: true };
    case 'prism_laser':
      return { bgLayer: 'solid', mainLayer: 'prism', overlayEffect: 'chromatic_pulse', exitStyle: 'iris', speed: 1.0, grain: false, frameBorder: false };
    case 'hex_shield':
      return { bgLayer: 'radial_glow', mainLayer: 'hex', overlayEffect: 'scan_sweep', exitStyle: 'fade', speed: 1.0, grain: false, frameBorder: true };
    case 'oscilloscope':
      return { bgLayer: 'vignette', mainLayer: 'scope', overlayEffect: 'none', exitStyle: 'crt_collapse', speed: 1.2, grain: false, frameBorder: true };
    case 'tunnel_portal':
      return { bgLayer: 'solid', mainLayer: 'tunnel', overlayEffect: 'none', exitStyle: 'iris', speed: 1.2, grain: false, frameBorder: false };
  }
}

export function generateCustomBootAgsl(cfg: BootVisualConfig): string {
  const recipe: CustomBootRecipe = {
    ...DEFAULT_CUSTOM_RECIPE,
    ...(cfg.custom || {}),
  };
  const pri = hexToFloat3(cfg.primaryColor, [1.0, 0.18, 0.52]);
  const sec = hexToFloat3(cfg.secondaryColor, [0.18, 0.96, 0.74]);
  const bg = hexToFloat3(cfg.bgColor, [0.02, 0.01, 0.03]);
  const glow = Math.max(0.3, Math.min(1.6, Number(cfg.glow || 1))).toFixed(2);
  const count = Math.max(2, Math.min(8, Math.round(cfg.intensity || 5)));
  const speed = Math.max(0.4, Math.min(2.5, Number(recipe.speed || 1))).toFixed(2);

  const header = `// mochy-boot-c:custom:${cfg.primaryColor}:${cfg.secondaryColor}:${cfg.bgColor}:${count}:${cfg.showProgressBar ? 1 : 0}:${cfg.scanlines ? 1 : 0}:${glow}:${recipe.bgLayer}:${recipe.mainLayer}:${recipe.overlayEffect}:${recipe.exitStyle}:${speed}:${recipe.grain ? 1 : 0}:${recipe.frameBorder ? 1 : 0}`;

  // Background block
  let bgBlock = `    float3 col = bg;`;
  if (recipe.bgLayer === 'radial_glow') {
    bgBlock = `    float3 col = bg + pri * exp(-length(centered) * 3.1) * 0.34 * ${glow};`;
  } else if (recipe.bgLayer === 'gradient_diag') {
    bgBlock = `    float3 col = mix(bg, bg + mix(pri, sec, uv.y) * 0.28 * ${glow}, clamp((uv.x + uv.y) * 0.5, 0.0, 1.0));`;
  } else if (recipe.bgLayer === 'vignette') {
    bgBlock = `    float vig = 1.0 - smoothstep(0.28, 0.92, length(centered));\n    float3 col = bg * 0.7 + (bg + pri * 0.14 * ${glow}) * vig;`;
  }

  // Main layer block (uses at most 1 bounded for loop)
  let mainBlock = `    // no main layer`;
  if (recipe.mainLayer === 'windows') {
    mainBlock = `    for (int i = 0; i < ${count}; i++) {
        float fi = float(i);
        float a = smoothstep(fi * 0.09, fi * 0.09 + 0.16, ph);
        float2 pos = float2(0.05 + fract(sin(fi * 17.3) * 437.5) * 0.32, 0.08 + fi * (0.72 / ${count}.0));
        float2 q = gUv - pos;
        float2 dim = float2(0.58, 0.14);
        if (q.x >= 0.0 && q.y >= 0.0 && q.x <= dim.x && q.y <= dim.y) {
            float border = step(q.x, 0.008) + step(dim.x - 0.008, q.x) + step(q.y, 0.006) + step(dim.y - 0.006, q.y);
            float stripe = step(0.5, fract((q.x + q.y * 0.4) * 40.0 + fi)) * step(q.y, dim.y * 0.26);
            float bar = step(0.12, q.x) * step(q.x, dim.x * 0.72) * step(dim.y * 0.52, q.y) * step(q.y, dim.y * 0.66);
            float3 ac = mod(fi, 2.0) < 0.5 ? pri : sec;
            col = mix(col, bg + ac * clamp(border + stripe * 0.7 + bar * 0.55, 0.0, 1.0) * ${glow}, a * 0.9);
        }
    }`;
  } else if (recipe.mainLayer === 'grid') {
    mainBlock = `    float midY = 0.52;
    if (gUv.y > midY) {
        float py = (gUv.y - midY) + 0.03;
        float z = 0.35 / py + t * 1.4;
        float gx = (gUv.x - 0.5) / py;
        float lineX = smoothstep(0.08, 0.0, abs(fract(gx * (0.5 + ${count}.0 * 0.06)) - 0.5));
        float lineZ = smoothstep(0.09, 0.0, abs(fract(z) - 0.5));
        float fade = smoothstep(0.0, 0.28, gUv.y - midY);
        col += mix(pri, sec, clamp(py * 1.8, 0.0, 1.0)) * max(lineX, lineZ) * fade * 0.75 * ${glow};
    } else {
        float sunD = length(float2((gUv.x - 0.5) * aspect, gUv.y - (midY - 0.14)));
        float sun = smoothstep(0.16, 0.15, sunD) * step(0.28, fract(gUv.y * 28.0));
        col += mix(pri, sec, clamp((midY - gUv.y) * 3.0, 0.0, 1.0)) * sun * 0.85 * ${glow};
    }`;
  } else if (recipe.mainLayer === 'rings') {
    mainBlock = `    float rings = 0.0;
    for (int i = 0; i < ${count}; i++) {
        float fi = float(i);
        float r = fract(ph * 0.85 + t * 0.35 + fi / ${count}.0) * 0.85;
        rings += exp(-abs(length(centered) - r) * 40.0) * (1.0 - r * 0.9);
    }
    col += mix(pri, sec, clamp(length(centered) * 1.6, 0.0, 1.0)) * rings * 0.65 * ${glow};`;
  } else if (recipe.mainLayer === 'rain') {
    mainBlock = `    float cols = 10.0 + ${count}.0 * 4.0;
    float cid = floor(gUv.x * cols);
    float fx = fract(gUv.x * cols);
    float spd = 0.6 + hash21(float2(cid, 3.1)) * 1.1;
    float head = fract(t * spd * 0.55 + hash21(float2(cid, 7.7)));
    float trail = clamp(1.0 - (head - gUv.y) * 2.3, 0.0, 1.0) * step(gUv.y, head);
    float lead = smoothstep(0.055, 0.0, abs(gUv.y - head));
    float mask = step(0.18, fx) * step(fx, 0.82) * step(0.24, fract(gUv.y * 32.0));
    col += (pri * trail * 0.7 + sec * lead * 0.95) * mask * ${glow};`;
  } else if (recipe.mainLayer === 'radar') {
    mainBlock = `    float rD = length(centered);
    float ang = atan(centered.y, centered.x);
    float sweepA = mod(t * 2.4, 6.28318) - 3.14159;
    float diff = mod(sweepA - ang + 9.42477, 6.28318);
    float beam = exp(-diff * 3.8) * step(rD, 0.42);
    float gridR = smoothstep(0.008, 0.0, abs(fract(rD * ${count}.0) - 0.5) * 0.1) * step(rD, 0.42);
    float cross = (smoothstep(0.004, 0.0, abs(centered.x)) + smoothstep(0.004, 0.0, abs(centered.y))) * step(rD, 0.42);
    float blip = smoothstep(0.025, 0.008, length(centered - float2(0.16, -0.11))) * (0.4 + 0.6 * sin(t * 5.0));
    col += pri * (beam * 0.72 + gridR * 0.35 + cross * 0.25) * ${glow} + sec * blip;`;
  } else if (recipe.mainLayer === 'eq') {
    mainBlock = `    float bars = 8.0 + ${count}.0 * 2.0;
    float bid = floor(gUv.x * bars);
    float bx = fract(gUv.x * bars);
    float lvl = 0.20 + 0.58 * (0.5 + 0.5 * sin(t * 5.2 + bid * 0.85)) * smoothstep(0.0, 0.35, ph);
    float insideB = step(0.14, bx) * step(bx, 0.86) * step(1.0 - gUv.y, lvl) * step(0.22, fract(gUv.y * 36.0));
    col += mix(pri, sec, clamp((1.0 - gUv.y) * 1.4, 0.0, 1.0)) * insideB * 0.88 * ${glow};`;
  } else if (recipe.mainLayer === 'stars') {
    mainBlock = `    float rS = max(length(centered), 0.01);
    float angS = atan(centered.y, centered.x);
    float sector = floor((angS + 3.14159) * (6.0 + ${count}.0 * 2.5));
    float rnd = hash21(float2(sector, 1.7));
    float travel = fract(t * (0.5 + rnd * 0.9) + rnd);
    float streak = smoothstep(0.06, 0.0, abs(rS - travel * 0.78)) * step(0.32, rnd);
    float sharp = smoothstep(0.25, 0.0, abs(fract((angS + 3.14159) * (6.0 + ${count}.0 * 2.5)) - 0.5));
    col += mix(pri, sec, rnd) * streak * sharp * 1.1 * ${glow};`;
  } else if (recipe.mainLayer === 'aurora') {
    mainBlock = `    float w1 = sin(gUv.x * 4.5 + t * 1.1) * 0.14 + sin(gUv.x * 9.0 - t * 0.7) * 0.05;
    float w2 = cos(gUv.x * 3.8 - t * 0.9) * 0.16;
    float b1 = exp(-abs(gUv.y - (0.38 + w1)) * (11.0 - ${count}.0 * 0.7));
    float b2 = exp(-abs(gUv.y - (0.58 + w2)) * (12.0 - ${count}.0 * 0.7));
    col += (pri * b1 * 0.65 + sec * b2 * 0.58) * ${glow};`;
  } else if (recipe.mainLayer === 'mosaic') {
    mainBlock = `    float cells = 6.0 + ${count}.0 * 2.0;
    float2 cidM = floor(float2(gUv.x * cells, gUv.y * cells * 1.7));
    float2 fM = fract(float2(gUv.x * cells, gUv.y * cells * 1.7));
    float wave = smoothstep(0.0, 0.35, sin((cidM.x + cidM.y) * 0.45 - t * 3.5 + ph * 4.0));
    float rndM = hash21(cidM);
    float pad = step(0.1, fM.x) * step(fM.x, 0.9) * step(0.1, fM.y) * step(fM.y, 0.9);
    col += mix(pri, sec, rndM) * wave * pad * 0.55 * ${glow};`;
  } else if (recipe.mainLayer === 'vinyl') {
    mainBlock = `    float vd = length(centered);
    float va = atan(centered.y, centered.x);
    float disc = step(vd, 0.34) * step(0.035, vd);
    float groove = 0.5 + 0.5 * sin(vd * (140.0 + ${count}.0 * 18.0));
    float sheen = pow(max(0.0, cos(va * 2.0 - t * 3.0)), 4.0);
    float label = step(vd, 0.11) * step(0.035, vd);
    col += pri * disc * (0.12 + 0.18 * groove + 0.55 * sheen) * ${glow} + sec * label * 0.75;`;
  } else if (recipe.mainLayer === 'dna') {
    mainBlock = `    float yD = (gUv.y - 0.5) * 14.0;
    float s1 = sin(yD + t * 2.6) * 0.16;
    float s2 = -s1;
    float d1 = exp(-abs((gUv.x - 0.5) * aspect - s1) * 48.0);
    float d2 = exp(-abs((gUv.x - 0.5) * aspect - s2) * 48.0);
    float rungMask = step(0.84, abs(sin(yD * 1.4))) * step(abs((gUv.x - 0.5) * aspect), abs(s1));
    float rung = rungMask * exp(-abs(fract(gUv.y * (10.0 + ${count}.0 * 2.0)) - 0.5) * 14.0);
    col += (pri * d1 + sec * d2 + mix(pri, sec, 0.5) * rung * 0.55) * ${glow};`;
  } else if (recipe.mainLayer === 'cassette') {
    mainBlock = `    float2 cc = float2((gUv.x - 0.5) * aspect, gUv.y - 0.5);
    float box = step(abs(cc.x), 0.29) * step(abs(cc.y), 0.18);
    float rimC = box * (step(0.278, abs(cc.x)) + step(0.168, abs(cc.y)));
    float win = step(abs(cc.x), 0.19) * step(abs(cc.y + 0.015), 0.055);
    float rL = length(cc - float2(-0.105, -0.015));
    float rR = length(cc - float2(0.105, -0.015));
    float spL = step(rL, 0.055) * step(0.018, rL) * (0.4 + 0.6 * step(0.2, fract(atan(cc.y + 0.015, cc.x + 0.105) * 0.955 + t * 0.9)));
    float spR = step(rR, 0.055) * step(0.018, rR) * (0.4 + 0.6 * step(0.2, fract(atan(cc.y + 0.015, cc.x - 0.105) * 0.955 + t * 0.9)));
    col = mix(col, bg + pri * 0.08, box * 0.8);
    col += pri * (rimC * 0.95 + win * 0.18) * ${glow} + sec * (spL + spR) * 0.92;`;
  } else if (recipe.mainLayer === 'prism') {
    mainBlock = `    float2 pc = float2((gUv.x - 0.5) * aspect, gUv.y - 0.52);
    float triEdge = min(abs(pc.y - 0.12), min(abs(pc.x * 1.15 - (pc.y + 0.16) * 0.68), abs(-pc.x * 1.15 - (pc.y + 0.16) * 0.68)));
    float triIn = step(pc.y, 0.12) * step(abs(pc.x) * 1.15, (pc.y + 0.16) * 0.68);
    float triRim = exp(-triEdge * 95.0) * step(pc.y, 0.13) * step(-0.17, pc.y);
    float inBeam = exp(-abs(pc.y + 0.02 + pc.x * 0.18) * 90.0) * step(pc.x, -0.04);
    float outR = exp(-abs(pc.y + 0.02 - pc.x * (0.14 + 0.04 * sin(t * 2.0))) * 55.0) * step(0.04, pc.x);
    float outB = exp(-abs(pc.y + 0.02 - pc.x * (0.38 + 0.04 * cos(t * 1.7))) * 55.0) * step(0.04, pc.x);
    float outG = exp(-abs(pc.y + 0.02 - pc.x * 0.26) * 55.0) * step(0.04, pc.x);
    col += (sec * inBeam * 0.85 + pri * outR * 0.8 + mix(pri, sec, 0.5) * outG * 0.7 + sec * outB * 0.85 + (sec * 0.9 + pri * 0.2) * triRim + pri * triIn * 0.10) * ${glow};`;
  } else if (recipe.mainLayer === 'hex') {
    mainBlock = `    float scaleH = 5.0 + ${count}.0 * 1.4;
    float2 hv = float2(gUv.x * aspect, gUv.y) * scaleH;
    float2 hr = float2(1.0, 1.732);
    float2 ha = mod(hv, hr) - hr * 0.5;
    float2 hb = mod(hv - hr * 0.5, hr) - hr * 0.5;
    float2 hg = dot(ha, ha) < dot(hb, hb) ? ha : hb;
    float hd = max(abs(hg.x), dot(abs(hg), float2(0.5, 0.866)));
    float hexLine = smoothstep(0.07, 0.0, abs(hd - 0.45));
    float hexPulse = 0.4 + 0.6 * sin(length(centered) * 8.0 - t * 3.8 + ph * 3.0);
    col += mix(pri, sec, hexPulse) * hexLine * (0.35 + 0.55 * hexPulse) * ${glow};`;
  } else if (recipe.mainLayer === 'scope') {
    mainBlock = `    float gX = smoothstep(0.008, 0.0, abs(fract(gUv.x * 8.0) - 0.5) * 0.08);
    float gY = smoothstep(0.008, 0.0, abs(fract(gUv.y * 12.0) - 0.5) * 0.08);
    float waveY = 0.5 + sin(gUv.x * (10.0 + ${count}.0 * 2.0) + t * 6.0) * 0.16 * (0.55 + 0.45 * sin(t * 2.3));
    float waveY2 = 0.5 + cos(gUv.x * 6.5 - t * 4.2) * 0.10;
    float line1 = exp(-abs(gUv.y - waveY) * 70.0);
    float line2 = exp(-abs(gUv.y - waveY2) * 90.0);
    col += pri * (gX + gY) * 0.14 + (pri * line1 * 0.95 + sec * line2 * 0.65) * ${glow};`;
  } else if (recipe.mainLayer === 'tunnel') {
    mainBlock = `    float2 tc = float2((gUv.x - 0.5) * aspect, gUv.y - 0.5);
    float ta = atan(tc.y, tc.x);
    float tr = max(length(tc), 0.02);
    float poly = cos(floor(0.5 + (ta + t * 0.65) / 1.0472) * 1.0472 - (ta + t * 0.65)) * tr;
    float depth = fract(0.28 / poly - t * 0.65);
    float ringT = exp(-abs(depth - 0.5) * (16.0 - ${count}.0 * 0.9)) * smoothstep(0.02, 0.18, tr);
    col += mix(pri, sec, depth) * ringT * 0.9 * ${glow};`;
  }

  // Overlay effect
  let preUv = `    float2 gUv = uv;`;
  let fxPost = `    // no extra overlay`;
  if (recipe.overlayEffect === 'vhs_tear') {
    preUv = `    float stepT = floor(t * 14.0);\n    float tear = (hash21(float2(floor(uv.y * 28.0), stepT)) - 0.5) * 0.05 * step(0.76, hash21(float2(stepT, 2.3)));\n    float2 gUv = float2(uv.x + tear, uv.y);`;
    fxPost = `    float barY = fract(t * 0.42);\n    float track = exp(-abs(uv.y - barY) * 28.0);\n    col += sec * track * 0.35 * ${glow};`;
  } else if (recipe.overlayEffect === 'scan_sweep') {
    fxPost = `    float sy = mix(-0.1, 1.1, smoothstep(0.0, 0.84, ph));\n    col += pri * exp(-abs(uv.y - sy) * 8.0) * 0.34 * ${glow} + sec * exp(-abs(uv.y - sy) * 60.0) * 0.85;`;
  } else if (recipe.overlayEffect === 'chromatic_pulse') {
    fxPost = `    float cp = 0.5 + 0.5 * sin(t * 9.0);\n    float edgeF = smoothstep(0.32, 0.92, length(centered));\n    col += float3(pri.r * cp, sec.g * (1.0 - cp), sec.b * cp) * edgeF * 0.35 * ${glow};`;
  } else if (recipe.overlayEffect === 'crt_open') {
    fxPost = `    float openY = mix(0.015, 1.0, smoothstep(0.0, 0.42, ph));\n    float slit = 1.0 - smoothstep(openY * 0.5 - 0.02, openY * 0.5 + 0.02, abs(uv.y - 0.5));\n    float beam = exp(-abs(uv.y - 0.5) * 110.0) * (1.0 - smoothstep(0.18, 0.48, ph));\n    col = col * slit + sec * beam;`;
  }

  // Grain & border
  const grainBlock = recipe.grain
    ? `    col += (hash21(uv * 240.0 + float2(t * 17.0, t * 9.0)) - 0.5) * 0.08;`
    : `    // grain off`;

  const borderBlock = recipe.frameBorder
    ? `    float frame = step(uv.x, 0.018) + step(0.982, uv.x) + step(uv.y, 0.012) + step(0.988, uv.y);\n    col = mix(col, pri * ${glow}, clamp(frame, 0.0, 1.0) * 0.85);`
    : `    // frame off`;

  // Progress & scanlines
  const barBlock = cfg.showProgressBar
    ? `    float barArea = step(0.06, uv.x) * step(uv.x, 0.94) * step(0.915, uv.y) * step(uv.y, 0.935);\n    float barFill = step(0.06, uv.x) * step(uv.x, mix(0.06, 0.94, ph)) * step(0.915, uv.y) * step(uv.y, 0.935);\n    col = mix(col, bg + pri * 0.18, barArea * 0.85);\n    col = mix(col, pri, barFill);`
    : `    // progress bar off`;

  const scanBlock = cfg.scanlines
    ? `    col *= 0.90 + 0.10 * sin(p.y * (1.8 / max(density * 0.5, 1.0)));`
    : `    // scanlines off`;

  // Exit transition
  let exitBlock = `    float fadeOut = 1.0 - smoothstep(0.86, 1.0, ph);\n    return half4(half3(col * fadeOut), half(clamp(fadeOut, 0.0, 1.0)));`;
  if (recipe.exitStyle === 'crt_collapse') {
    exitBlock = `    float closeP = smoothstep(0.80, 0.98, ph);\n    float hOpen = max(0.008, 1.0 - closeP);\n    float maskC = 1.0 - smoothstep(hOpen * 0.5 - 0.015, hOpen * 0.5 + 0.015, abs(uv.y - 0.5));\n    float flashL = exp(-abs(uv.y - 0.5) * 95.0) * closeP * (1.0 - smoothstep(0.93, 1.0, ph));\n    float alpha = clamp(maskC * (1.0 - smoothstep(0.96, 1.0, ph)) + flashL, 0.0, 1.0);\n    return half4(half3(col * maskC + sec * flashL), half(alpha));`;
  } else if (recipe.exitStyle === 'iris') {
    exitBlock = `    float rad = mix(1.1, 0.0, smoothstep(0.80, 1.0, ph));\n    float maskI = 1.0 - smoothstep(rad - 0.04, rad + 0.02, length(centered));\n    return half4(half3(col * maskI), half(clamp(maskI, 0.0, 1.0)));`;
  } else if (recipe.exitStyle === 'flicker_out') {
    exitBlock = `    float fp = smoothstep(0.82, 1.0, ph);\n    float blink = step(0.35, fract(ph * 26.0));\n    float aF = mix(1.0, blink * (1.0 - fp), step(0.82, ph));\n    return half4(half3(col * aF), half(clamp(aF, 0.0, 1.0)));`;
  }

  return `${header}
uniform float2 size;
uniform float time;
uniform float progress;
uniform float density;

float hash21(float2 p) {
    return fract(sin(dot(p, float2(127.1, 311.7))) * 43758.5453123);
}

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
    float aspect = size.x / max(size.y, 1.0);
    float2 centered = float2((uv.x - 0.5) * aspect, uv.y - 0.5);
    float ph = clamp(progress, 0.0, 1.0);
    float t = time * ${speed};
    float3 pri = ${pri};
    float3 sec = ${sec};
    float3 bg = ${bg};
${preUv}
${bgBlock}
${mainBlock}
${fxPost}
${grainBlock}
${borderBlock}
${barBlock}
${scanBlock}
${exitBlock}
}`;
}

export function generateLogoBootAgsl(rows20: number[], cfg: BootVisualConfig): string {
  const safeRows = Array.from({ length: 20 }, (_, i) => {
    const v = Math.round(Number(rows20[i] ?? 0));
    return Math.max(0, Math.min(1048575, v));
  });
  const pri = hexToFloat3(cfg.primaryColor, [1.0, 0.18, 0.52]);
  const sec = hexToFloat3(cfg.secondaryColor, [0.18, 0.96, 0.74]);
  const bg = hexToFloat3(cfg.bgColor, [0.02, 0.01, 0.03]);
  const glow = Math.max(0.3, Math.min(1.6, Number(cfg.glow || 1))).toFixed(2);
  const count = Math.max(2, Math.min(8, Math.round(cfg.intensity || 6)));
  const barBlock = cfg.showProgressBar
    ? `    float barArea = step(0.06, uv.x) * step(uv.x, 0.94) * step(0.915, uv.y) * step(uv.y, 0.935);\n    float barFill = step(0.06, uv.x) * step(uv.x, mix(0.06, 0.94, ph)) * step(0.915, uv.y) * step(uv.y, 0.935);\n    col = mix(col, bg + pri * 0.18, barArea * 0.85);\n    col = mix(col, pri, barFill);`
    : `    // progress bar off`;
  const scanBlock = cfg.scanlines
    ? `    col *= 0.90 + 0.10 * sin(p.y * (1.8 / max(density * 0.5, 1.0)));`
    : `    // scanlines off`;
  const header = `// mochy-boot-logo:${cfg.primaryColor}:${cfg.secondaryColor}:${cfg.bgColor}:${count}:${cfg.showProgressBar ? 1 : 0}:${cfg.scanlines ? 1 : 0}:${glow}:${safeRows.join(',')}`;
  const rowSelect = safeRows
    .map((val, i) => `    if (ry == ${i}) return float(${val}.0);`)
    .join('\n');

  return `${header}
uniform float2 size;
uniform float time;
uniform float progress;
uniform float density;

float logoRowBits(int ry) {
${rowSelect}
    return 0.0;
}

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
    float aspect = size.x / max(size.y, 1.0);
    float2 c = float2((uv.x - 0.5) * aspect, uv.y - 0.44);
    float ph = clamp(progress, 0.0, 1.0);
    float3 pri = ${pri};
    float3 sec = ${sec};
    float3 bg = ${bg};
    float3 col = bg + pri * exp(-length(c) * 3.8) * 0.30 * ${glow};

    float box = 0.46;
    float2 lc = (c / box) + 0.5;
    float pixel = 0.0;
    if (lc.x >= 0.0 && lc.x < 1.0 && lc.y >= 0.0 && lc.y < 1.0) {
        int rx = int(floor(lc.x * 20.0));
        int ry = int(floor(lc.y * 20.0));
        float row = logoRowBits(ry);
        float bit = mod(floor(row / pow(2.0, float(19 - rx))), 2.0);
        float2 cellF = fract(lc * 20.0);
        float pad = step(0.08, cellF.x) * step(cellF.x, 0.92) * step(0.08, cellF.y) * step(cellF.y, 0.92);
        float reveal = smoothstep(lc.y * 0.52, lc.y * 0.52 + 0.14, ph);
        pixel = bit * pad * reveal;
    }
    float pulse = 0.86 + 0.14 * sin(time * 5.0);
    col += mix(pri, sec, clamp(1.0 - lc.y, 0.0, 1.0)) * pixel * pulse * 0.95 * ${glow};
${barBlock}
${scanBlock}
    float fadeOut = 1.0 - smoothstep(0.86, 1.0, ph);
    return half4(half3(col * fadeOut), half(clamp(fadeOut, 0.0, 1.0)));
}`;
}

export function parseLogoBootRows(shaderCode?: string): number[] | null {
  if (!shaderCode) return null;
  const m = shaderCode.match(
    /^\/\/\s*mochy-boot-logo:#[0-9a-fA-F]{6}:#[0-9a-fA-F]{6}:#[0-9a-fA-F]{6}:\d+:[01]:[01]:[0-9.]+:([0-9,]+)/
  );
  if (!m) return null;
  const nums = m[1].split(',').map((s) => Math.max(0, Math.min(1048575, Math.round(Number(s) || 0))));
  if (nums.length !== 20) return null;
  return nums;
}

export async function imageToLogoRows20(dataUrl: string, threshold = 115): Promise<number[]> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const size = 20;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('No se pudo inicializar el lienzo 20x20.'));
        return;
      }
      ctx.clearRect(0, 0, size, size);
      const scale = Math.min(size / img.width, size / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, (size - dw) * 0.5, (size - dh) * 0.5, dw, dh);
      const data = ctx.getImageData(0, 0, size, size).data;
      const rows: number[] = [];
      for (let y = 0; y < size; y++) {
        let bits = 0;
        for (let x = 0; x < size; x++) {
          const i = (y * size + x) * 4;
          const a = data[i + 3];
          const lum = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
          const on = a > 90 && (a < 250 || lum >= threshold);
          if (on) {
            bits += 1 << (19 - x);
          }
        }
        rows.push(bits);
      }
      resolve(rows);
    };
    img.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    img.src = dataUrl;
  });
}

export function generateBootShaderAgsl(cfg: BootVisualConfig, logoRows?: number[]): string {
  if (cfg.preset === 'custom') {
    return generateCustomBootAgsl(cfg);
  }
  if (cfg.preset === 'logo') {
    return generateLogoBootAgsl(logoRows || Array(20).fill(0), cfg);
  }

  const pri = hexToFloat3(cfg.primaryColor, [1.0, 0.18, 0.52]);
  const sec = hexToFloat3(cfg.secondaryColor, [0.18, 0.96, 0.74]);
  const bg = hexToFloat3(cfg.bgColor, [0.02, 0.01, 0.03]);
  const glow = Math.max(0.3, Math.min(1.6, Number(cfg.glow || 1))).toFixed(2);
  const count = Math.max(2, Math.min(8, Math.round(cfg.intensity || 6)));

  const scanBlock = cfg.scanlines
    ? `    float scan = 0.90 + 0.10 * sin(p.y * (1.8 / max(density * 0.5, 1.0)));\n    col *= scan;`
    : `    // scanlines off`;

  const barBlock = cfg.showProgressBar
    ? `    float barArea = step(0.06, uv.x) * step(uv.x, 0.94) * step(0.915, uv.y) * step(uv.y, 0.935);\n    float barFill = step(0.06, uv.x) * step(uv.x, mix(0.06, 0.94, ph)) * step(0.915, uv.y) * step(uv.y, 0.935);\n    col = mix(col, bg + pri * 0.18, barArea * 0.85);\n    col = mix(col, pri, barFill);`
    : `    // progress bar off`;

  const header = `// mochy-boot:${cfg.preset}:${cfg.primaryColor}:${cfg.secondaryColor}:${cfg.bgColor}:${count}:${cfg.showProgressBar ? 1 : 0}:${cfg.scanlines ? 1 : 0}:${glow}`;

  if (cfg.preset === 'glitch_popup') {
    return `${header}
uniform float2 size;
uniform float time;
uniform float progress;
uniform float density;

float hash21(float2 p) {
    return fract(sin(dot(p, float2(127.1, 311.7))) * 43758.5453123);
}

float drawAlertWin(float2 uv, float2 pos, float2 dim, float seed, float appear, float t) {
    float2 q = uv - pos;
    if (q.x < 0.0 || q.y < 0.0 || q.x > dim.x || q.y > dim.y) return 0.0;
    float edge = 0.008;
    float border = step(q.x, edge) + step(dim.x - edge, q.x) + step(q.y, edge * 0.55) + step(dim.y - edge * 0.55, q.y);
    float headerH = dim.y * 0.24;
    float inHeader = step(q.y, headerH);
    float stripe = step(0.5, fract((q.x + q.y * 0.45) * 42.0 + seed * 3.0));
    float iconBox = step(0.025, q.x) * step(q.x, 0.105) * step(headerH + 0.02, q.y) * step(q.y, headerH + 0.075);
    float bar1 = step(0.135, q.x) * step(q.x, dim.x - 0.06) * step(headerH + 0.026, q.y) * step(q.y, headerH + 0.042);
    float bar2 = step(0.135, q.x) * step(q.x, dim.x * 0.62) * step(headerH + 0.056, q.y) * step(q.y, headerH + 0.070);
    float flicker = 0.85 + 0.15 * sin(t * 18.0 + seed * 11.0);
    float val = (border + inHeader * stripe * 0.72 + iconBox * 0.95 + bar1 * 0.55 + bar2 * 0.42) * appear * flicker;
    return clamp(val, 0.0, 1.0);
}

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
    float ph = clamp(progress, 0.0, 1.0);
    float3 pri = ${pri};
    float3 sec = ${sec};
    float3 bg = ${bg};
    float3 col = bg;

    float stepT = floor(time * 12.0);
    float tear = (hash21(float2(floor(uv.y * 36.0), stepT)) - 0.5) * 0.035 * step(0.86, hash21(float2(stepT, 4.2)));
    float2 gUv = float2(uv.x + tear, uv.y);

    for (int i = 0; i < ${count}; i++) {
        float fi = float(i);
        float a = smoothstep(fi * 0.09, fi * 0.09 + 0.16, ph);
        float2 pos = float2(
            0.04 + fract(sin(fi * 19.3 + 1.1) * 437.5) * 0.34,
            0.07 + fi * (0.76 / ${count}.0)
        );
        float2 dim = float2(0.56 + 0.10 * sin(fi * 2.1), 0.15);
        float w = drawAlertWin(gUv, pos, dim, fi, a, time);
        if (w > 0.01) {
            float3 winBg = bg + pri * 0.06;
            float3 accentC = mod(fi, 2.0) < 0.5 ? pri : mix(pri, sec, 0.55);
            float2 q = gUv - pos;
            float inHeader = step(q.y, dim.y * 0.24);
            float3 inside = mix(winBg, accentC * ${glow}, clamp(w * 0.85, 0.0, 1.0));
            if (inHeader < 0.5 && q.y > dim.y * 0.58 && q.x > 0.135 && q.x < dim.x * 0.62) {
                inside = mix(inside, sec * ${glow}, 0.65 * a);
            }
            col = mix(col, inside, clamp(a * 0.92, 0.0, 1.0));
        }
    }

${barBlock}
${scanBlock}
    float fadeOut = 1.0 - smoothstep(0.86, 1.0, ph);
    return half4(half3(col * fadeOut), half(clamp(fadeOut, 0.0, 1.0)));
}`;
  }

  if (cfg.preset === 'crt_bios') {
    return `${header}
uniform float2 size;
uniform float time;
uniform float progress;
uniform float density;

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
    float ph = clamp(progress, 0.0, 1.0);
    float3 pri = ${pri};
    float3 sec = ${sec};
    float3 bg = ${bg};
    float beamW = mix(0.012, 0.12, smoothstep(0.0, 0.6, ph));
    float beam = smoothstep(beamW, 0.0, abs(uv.y - 0.5)) * (1.0 - smoothstep(0.35, 0.85, ph));
    float core = exp(-abs(uv.y - 0.5) * 90.0) * (1.0 - smoothstep(0.25, 0.65, ph));
    float sweep = 0.90 + 0.10 * sin(p.y * 2.4 + time * 12.0);
    float3 col = bg + pri * beam * 0.45 * ${glow} * sweep + sec * core * 0.85;
${barBlock}
${scanBlock}
    float fadeOut = 1.0 - smoothstep(0.86, 1.0, ph);
    return half4(half3(col * fadeOut), half(clamp(fadeOut, 0.0, 1.0)));
}`;
  }

  if (cfg.preset === 'moonrise') {
    return `${header}
uniform float2 size;
uniform float time;
uniform float progress;
uniform float density;

float hash21(float2 p) {
    return fract(sin(dot(p, float2(127.1, 311.7))) * 43758.5453123);
}

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
    float aspect = size.x / max(size.y, 1.0);
    float2 centered = float2((uv.x - 0.5) * aspect, uv.y - 0.5);
    float ph = clamp(progress, 0.0, 1.0);
    float3 pri = ${pri};
    float3 sec = ${sec};
    float3 bg = ${bg};
    float slitX = smoothstep(0.0, 0.22, ph);
    float slitY = mix(0.008, 0.88, smoothstep(0.18, 0.52, ph));
    float tubeMask = (1.0 - smoothstep(slitX * 0.65 - 0.05, slitX * 0.65 + 0.05, abs(uv.x - 0.5)))
                   * (1.0 - smoothstep(slitY * 0.72 - 0.04, slitY * 0.72 + 0.04, abs(uv.y - 0.5)));
    float dOuter = length(centered - float2(0.0, -0.02));
    float dCut = length(centered - float2(0.055, -0.055));
    float moon = smoothstep(0.145, 0.138, dOuter) * smoothstep(0.118, 0.125, dCut);
    float halo = exp(-dOuter * 7.2) * 0.46 * ${glow};
    float2 starCell = floor(centered * (18.0 + ${count}.0 * 2.0) * max(density * 0.45, 0.8));
    float starSeed = hash21(starCell);
    float twinkle = 0.55 + 0.45 * sin(time * 3.4 + starSeed * 24.0);
    float star = step(0.968, starSeed) * twinkle * 0.78;
    float beam = exp(-abs(uv.y - 0.5) * 140.0) * (1.0 - smoothstep(0.18, 0.42, ph)) * slitX;
    float3 col = bg * tubeMask + mix(pri, sec, 0.45) * (moon * 0.95 + halo + star) * tubeMask + sec * beam;
${barBlock}
${scanBlock}
    float fadeOut = 1.0 - smoothstep(0.84, 1.0, ph);
    return half4(half3(col * fadeOut), half(clamp(tubeMask * fadeOut + beam, 0.0, 1.0)));
}`;
  }

  if (cfg.preset === 'matrix_rain') {
    return `${header}
uniform float2 size;
uniform float time;
uniform float progress;
uniform float density;

float hash21(float2 p) {
    return fract(sin(dot(p, float2(127.1, 311.7))) * 43758.5453123);
}

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
    float ph = clamp(progress, 0.0, 1.0);
    float3 pri = ${pri};
    float3 sec = ${sec};
    float3 bg = ${bg};
    float cols = 12.0 + ${count}.0 * 4.0;
    float cid = floor(uv.x * cols);
    float fx = fract(uv.x * cols);
    float speed = 0.65 + hash21(float2(cid, 3.1)) * 1.15;
    float offset = hash21(float2(cid, 7.7));
    float head = fract(time * speed * 0.65 + offset);
    float trail = clamp(1.0 - (head - uv.y) * 2.2, 0.0, 1.0) * step(uv.y, head);
    float lead = smoothstep(0.06, 0.0, abs(uv.y - head));
    float barMask = step(0.18, fx) * step(fx, 0.82);
    float cell = step(0.25, fract(uv.y * 34.0));
    float3 col = bg + pri * trail * barMask * cell * 0.72 * ${glow} + sec * lead * barMask * 0.95;
${barBlock}
${scanBlock}
    float fadeOut = 1.0 - smoothstep(0.86, 1.0, ph);
    return half4(half3(col * fadeOut), half(clamp(fadeOut, 0.0, 1.0)));
}`;
  }

  if (cfg.preset === 'audio_rings') {
    return `${header}
uniform float2 size;
uniform float time;
uniform float progress;
uniform float density;

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
    float aspect = size.x / max(size.y, 1.0);
    float2 c = float2((uv.x - 0.5) * aspect, uv.y - 0.5);
    float d = length(c);
    float ph = clamp(progress, 0.0, 1.0);
    float3 pri = ${pri};
    float3 sec = ${sec};
    float3 bg = ${bg};
    float rings = 0.0;
    for (int i = 0; i < ${count}; i++) {
        float fi = float(i);
        float r = fract(ph * 0.9 + time * 0.28 + fi / ${count}.0) * 0.85;
        float w = exp(-abs(d - r) * 42.0) * (1.0 - r * 0.95);
        rings += w;
    }
    float centerGlow = exp(-d * 6.5) * 0.35;
    float3 col = bg + mix(pri, sec, clamp(d * 1.6, 0.0, 1.0)) * (rings * 0.65 + centerGlow) * ${glow};
${barBlock}
${scanBlock}
    float fadeOut = 1.0 - smoothstep(0.86, 1.0, ph);
    return half4(half3(col * fadeOut), half(clamp(fadeOut, 0.0, 1.0)));
}`;
  }

  if (cfg.preset === 'cyber_grid') {
    return `${header}
uniform float2 size;
uniform float time;
uniform float progress;
uniform float density;

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
    float aspect = size.x / max(size.y, 1.0);
    float ph = clamp(progress, 0.0, 1.0);
    float3 pri = ${pri};
    float3 sec = ${sec};
    float3 bg = ${bg};
    float midY = 0.52;
    float3 col = bg;
    if (uv.y > midY) {
        float py = (uv.y - midY) + 0.035;
        float z = 0.35 / py + time * 1.4;
        float gx = (uv.x - 0.5) / py;
        float lineX = smoothstep(0.08, 0.0, abs(fract(gx * (0.45 + ${count}.0 * 0.06)) - 0.5));
        float lineZ = smoothstep(0.09, 0.0, abs(fract(z) - 0.5));
        float fade = smoothstep(0.0, 0.25, uv.y - midY);
        col += mix(pri, sec, clamp(py * 1.9, 0.0, 1.0)) * max(lineX, lineZ) * fade * 0.85 * ${glow};
    } else {
        float sunD = length(float2((uv.x - 0.5) * aspect, uv.y - (midY - 0.14)));
        float sun = smoothstep(0.17, 0.16, sunD) * step(0.28, fract(uv.y * 28.0));
        float halo = exp(-sunD * 6.0) * 0.38 * ${glow};
        col += mix(pri, sec, clamp((midY - uv.y) * 2.8, 0.0, 1.0)) * (sun * 0.92 + halo);
    }
    col += sec * exp(-abs(uv.y - midY) * 85.0) * 0.85;
${barBlock}
${scanBlock}
    float fadeOut = 1.0 - smoothstep(0.86, 1.0, ph);
    return half4(half3(col * fadeOut), half(clamp(fadeOut, 0.0, 1.0)));
}`;
  }

  if (cfg.preset === 'vhs_tracking') {
    return `${header}
uniform float2 size;
uniform float time;
uniform float progress;
uniform float density;

float hash21(float2 p) {
    return fract(sin(dot(p, float2(127.1, 311.7))) * 43758.5453123);
}

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
    float ph = clamp(progress, 0.0, 1.0);
    float3 pri = ${pri};
    float3 sec = ${sec};
    float3 bg = ${bg};
    float stepT = floor(time * 16.0);
    float row = floor(uv.y * (16.0 + ${count}.0 * 4.0));
    float bandNoise = hash21(float2(row, stepT));
    float barY = fract(time * 0.45);
    float track = exp(-abs(uv.y - barY) * 20.0);
    float snow = hash21(uv * 280.0 + float2(stepT, row));
    float3 col = bg;
    col += pri * step(0.82, bandNoise) * snow * 0.65 * ${glow};
    col += sec * track * (0.35 + 0.5 * snow) * ${glow};
    col += (snow - 0.5) * 0.09;
${barBlock}
${scanBlock}
    float fadeOut = 1.0 - smoothstep(0.86, 1.0, ph);
    return half4(half3(col * fadeOut), half(clamp(fadeOut, 0.0, 1.0)));
}`;
  }

  if (cfg.preset === 'radar_sweep') {
    return `${header}
uniform float2 size;
uniform float time;
uniform float progress;
uniform float density;

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
    float aspect = size.x / max(size.y, 1.0);
    float2 c = float2((uv.x - 0.5) * aspect, uv.y - 0.5);
    float r = length(c);
    float ph = clamp(progress, 0.0, 1.0);
    float3 pri = ${pri};
    float3 sec = ${sec};
    float3 bg = ${bg};
    float ang = atan(c.y, c.x);
    float sweepA = mod(time * 2.6, 6.28318) - 3.14159;
    float diff = mod(sweepA - ang + 9.42477, 6.28318);
    float beam = exp(-diff * 3.6) * step(r, 0.40);
    float rings = smoothstep(0.015, 0.0, abs(fract(r * ${count}.0 * 1.4) - 0.5) * 0.12) * step(r, 0.40);
    float cross = (smoothstep(0.004, 0.0, abs(c.x)) + smoothstep(0.004, 0.0, abs(c.y))) * step(r, 0.40);
    float rim = smoothstep(0.008, 0.0, abs(r - 0.40));
    float blip1 = smoothstep(0.024, 0.006, length(c - float2(0.15, -0.10))) * (0.35 + 0.65 * sin(time * 6.0));
    float blip2 = smoothstep(0.020, 0.005, length(c - float2(-0.18, 0.14))) * (0.35 + 0.65 * cos(time * 4.5));
    float3 col = bg + pri * (beam * 0.72 + rings * 0.25 + cross * 0.22 + rim * 0.85) * ${glow} + sec * (blip1 + blip2);
${barBlock}
${scanBlock}
    float fadeOut = 1.0 - smoothstep(0.86, 1.0, ph);
    return half4(half3(col * fadeOut), half(clamp(fadeOut, 0.0, 1.0)));
}`;
  }

  if (cfg.preset === 'star_warp') {
    return `${header}
uniform float2 size;
uniform float time;
uniform float progress;
uniform float density;

float hash21(float2 p) {
    return fract(sin(dot(p, float2(127.1, 311.7))) * 43758.5453123);
}

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
    float aspect = size.x / max(size.y, 1.0);
    float2 c = float2((uv.x - 0.5) * aspect, uv.y - 0.5);
    float r = max(length(c), 0.008);
    float ang = atan(c.y, c.x);
    float ph = clamp(progress, 0.0, 1.0);
    float3 pri = ${pri};
    float3 sec = ${sec};
    float3 bg = ${bg};
    float segs = 12.0 + ${count}.0 * 4.0;
    float sid = floor((ang + 3.14159) * segs);
    float rnd = hash21(float2(sid, 2.9));
    float travel = fract(time * (0.65 + rnd * 1.1) + ph * 0.7 + rnd);
    float streak = smoothstep(0.08, 0.0, abs(r - travel * 0.82)) * smoothstep(0.28, 0.0, abs(fract((ang + 3.14159) * segs) - 0.5));
    float core = exp(-r * 9.0) * 0.45 * ${glow};
    float3 col = bg + mix(pri, sec, rnd) * streak * step(0.25, rnd) * 1.1 * ${glow} + sec * core;
${barBlock}
${scanBlock}
    float fadeOut = 1.0 - smoothstep(0.86, 1.0, ph);
    return half4(half3(col * fadeOut), half(clamp(fadeOut, 0.0, 1.0)));
}`;
  }

  if (cfg.preset === 'aurora_wave') {
    return `${header}
uniform float2 size;
uniform float time;
uniform float progress;
uniform float density;

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
    float ph = clamp(progress, 0.0, 1.0);
    float3 pri = ${pri};
    float3 sec = ${sec};
    float3 bg = ${bg};
    float w1 = sin(uv.x * 4.2 + time * 1.2) * 0.14 + sin(uv.x * 8.5 - time * 0.7) * 0.05;
    float w2 = cos(uv.x * 3.6 - time * 0.9) * 0.16 + sin(uv.x * 6.0 + time * 0.8) * 0.04;
    float sharp = max(4.0, 13.0 - ${count}.0 * 0.9);
    float b1 = exp(-abs(uv.y - (0.36 + w1)) * sharp);
    float b2 = exp(-abs(uv.y - (0.58 + w2)) * (sharp + 1.2));
    float3 col = bg + pri * b1 * 0.68 * ${glow} + sec * b2 * 0.62 * ${glow};
${barBlock}
${scanBlock}
    float fadeOut = 1.0 - smoothstep(0.86, 1.0, ph);
    return half4(half3(col * fadeOut), half(clamp(fadeOut, 0.0, 1.0)));
}`;
  }

  if (cfg.preset === 'vinyl_spin') {
    return `${header}
uniform float2 size;
uniform float time;
uniform float progress;
uniform float density;

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
    float aspect = size.x / max(size.y, 1.0);
    float2 c = float2((uv.x - 0.5) * aspect, uv.y - 0.5);
    float d = length(c);
    float a = atan(c.y, c.x);
    float ph = clamp(progress, 0.0, 1.0);
    float3 pri = ${pri};
    float3 sec = ${sec};
    float3 bg = ${bg};
    float disc = step(d, 0.34) * step(0.032, d);
    float groove = 0.5 + 0.5 * sin(d * (140.0 + ${count}.0 * 18.0));
    float sheen = pow(max(0.0, cos(a * 2.0 - time * 3.2)), 4.0);
    float rim = smoothstep(0.008, 0.0, abs(d - 0.34));
    float label = step(d, 0.11) * step(0.032, d);
    float3 col = bg + pri * disc * (0.12 + 0.16 * groove + 0.55 * sheen) * ${glow} + sec * (label * 0.72 + rim * 0.45);
${barBlock}
${scanBlock}
    float fadeOut = 1.0 - smoothstep(0.86, 1.0, ph);
    return half4(half3(col * fadeOut), half(clamp(fadeOut, 0.0, 1.0)));
}`;
  }

  if (cfg.preset === 'equalizer_bars') {
    return `${header}
uniform float2 size;
uniform float time;
uniform float progress;
uniform float density;

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
    float ph = clamp(progress, 0.0, 1.0);
    float3 pri = ${pri};
    float3 sec = ${sec};
    float3 bg = ${bg};
    float bars = 8.0 + ${count}.0 * 2.0;
    float bid = floor(uv.x * bars);
    float bx = fract(uv.x * bars);
    float wave = 0.5 + 0.5 * sin(time * 5.8 + bid * 0.9) * cos(time * 2.3 + bid * 0.4);
    float lvl = (0.16 + 0.62 * wave) * smoothstep(0.0, 0.35, ph);
    float mask = step(0.14, bx) * step(bx, 0.86) * step(1.0 - uv.y, lvl) * step(0.24, fract(uv.y * 34.0));
    float3 col = bg + mix(pri, sec, clamp((1.0 - uv.y) * 1.35, 0.0, 1.0)) * mask * 0.9 * ${glow};
${barBlock}
${scanBlock}
    float fadeOut = 1.0 - smoothstep(0.86, 1.0, ph);
    return half4(half3(col * fadeOut), half(clamp(fadeOut, 0.0, 1.0)));
}`;
  }

  if (cfg.preset === 'pixel_mosaic') {
    return `${header}
uniform float2 size;
uniform float time;
uniform float progress;
uniform float density;

float hash21(float2 p) {
    return fract(sin(dot(p, float2(127.1, 311.7))) * 43758.5453123);
}

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
    float ph = clamp(progress, 0.0, 1.0);
    float3 pri = ${pri};
    float3 sec = ${sec};
    float3 bg = ${bg};
    float cells = 6.0 + ${count}.0 * 2.0;
    float2 cid = floor(float2(uv.x * cells, uv.y * cells * 1.7));
    float2 f = fract(float2(uv.x * cells, uv.y * cells * 1.7));
    float rnd = hash21(cid);
    float wave = smoothstep(0.0, 0.4, sin((cid.x + cid.y) * 0.42 - time * 3.8 + ph * 4.5));
    float pad = step(0.1, f.x) * step(f.x, 0.9) * step(0.1, f.y) * step(f.y, 0.9);
    float3 col = bg + mix(pri, sec, rnd) * wave * pad * 0.62 * ${glow};
${barBlock}
${scanBlock}
    float fadeOut = 1.0 - smoothstep(0.86, 1.0, ph);
    return half4(half3(col * fadeOut), half(clamp(fadeOut, 0.0, 1.0)));
}`;
  }

  if (cfg.preset === 'dna_helix') {
    return `${header}
uniform float2 size;
uniform float time;
uniform float progress;
uniform float density;

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
    float aspect = size.x / max(size.y, 1.0);
    float ph = clamp(progress, 0.0, 1.0);
    float3 pri = ${pri};
    float3 sec = ${sec};
    float3 bg = ${bg};
    float yD = (uv.y - 0.5) * 14.0;
    float s1 = sin(yD + time * 2.6) * 0.16;
    float s2 = -s1;
    float xC = (uv.x - 0.5) * aspect;
    float d1 = exp(-abs(xC - s1) * 48.0);
    float d2 = exp(-abs(xC - s2) * 48.0);
    float rung = step(abs(xC), abs(s1)) * exp(-abs(fract(uv.y * (10.0 + ${count}.0 * 2.0)) - 0.5) * 14.0);
    float3 col = bg + (pri * d1 + sec * d2 + mix(pri, sec, 0.5) * rung * 0.58) * ${glow};
${barBlock}
${scanBlock}
    float fadeOut = 1.0 - smoothstep(0.86, 1.0, ph);
    return half4(half3(col * fadeOut), half(clamp(fadeOut, 0.0, 1.0)));
}`;
  }

  if (cfg.preset === 'cassette_tape') {
    return `${header}
uniform float2 size;
uniform float time;
uniform float progress;
uniform float density;

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
    float aspect = size.x / max(size.y, 1.0);
    float2 c = float2((uv.x - 0.5) * aspect, uv.y - 0.5);
    float ph = clamp(progress, 0.0, 1.0);
    float3 pri = ${pri};
    float3 sec = ${sec};
    float3 bg = ${bg};
    float box = step(abs(c.x), 0.29) * step(abs(c.y), 0.18);
    float rim = box * (step(0.278, abs(c.x)) + step(0.168, abs(c.y)));
    float win = step(abs(c.x), 0.19) * step(abs(c.y + 0.015), 0.055);
    float rL = length(c - float2(-0.105, -0.015));
    float rR = length(c - float2(0.105, -0.015));
    float spL = step(rL, 0.055) * step(0.018, rL) * (0.4 + 0.6 * step(0.2, fract(atan(c.y + 0.015, c.x + 0.105) * 0.955 + time * 1.1)));
    float spR = step(rR, 0.055) * step(0.018, rR) * (0.4 + 0.6 * step(0.2, fract(atan(c.y + 0.015, c.x - 0.105) * 0.955 + time * 1.1)));
    float3 col = mix(bg, bg + pri * 0.09, box * 0.85);
    col += pri * (rim * 0.95 + win * 0.18) * ${glow} + sec * (spL + spR) * 0.92;
${barBlock}
${scanBlock}
    float fadeOut = 1.0 - smoothstep(0.86, 1.0, ph);
    return half4(half3(col * fadeOut), half(clamp(fadeOut, 0.0, 1.0)));
}`;
  }

  if (cfg.preset === 'prism_laser') {
    return `${header}
uniform float2 size;
uniform float time;
uniform float progress;
uniform float density;

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
    float aspect = size.x / max(size.y, 1.0);
    float2 c = float2((uv.x - 0.5) * aspect, uv.y - 0.52);
    float ph = clamp(progress, 0.0, 1.0);
    float3 pri = ${pri};
    float3 sec = ${sec};
    float3 bg = ${bg};
    float triEdge = min(abs(c.y - 0.12), min(abs(c.x * 1.15 - (c.y + 0.16) * 0.68), abs(-c.x * 1.15 - (c.y + 0.16) * 0.68)));
    float triIn = step(c.y, 0.12) * step(abs(c.x) * 1.15, (c.y + 0.16) * 0.68);
    float triRim = exp(-triEdge * 95.0) * step(c.y, 0.13) * step(-0.17, c.y);
    float inBeam = exp(-abs(c.y + 0.02 + c.x * 0.18) * 90.0) * step(c.x, -0.04);
    float out1 = exp(-abs(c.y + 0.02 - c.x * (0.14 + 0.04 * sin(time * 2.1))) * 55.0) * step(0.04, c.x);
    float out2 = exp(-abs(c.y + 0.02 - c.x * 0.26) * 55.0) * step(0.04, c.x);
    float out3 = exp(-abs(c.y + 0.02 - c.x * (0.38 + 0.04 * cos(time * 1.8))) * 55.0) * step(0.04, c.x);
    float3 col = bg + (sec * inBeam * 0.85 + pri * out1 * 0.85 + mix(pri, sec, 0.5) * out2 * 0.72 + sec * out3 * 0.85 + (sec * 0.9 + pri * 0.2) * triRim + pri * triIn * 0.10) * ${glow};
${barBlock}
${scanBlock}
    float fadeOut = 1.0 - smoothstep(0.86, 1.0, ph);
    return half4(half3(col * fadeOut), half(clamp(fadeOut, 0.0, 1.0)));
}`;
  }

  if (cfg.preset === 'hex_shield') {
    return `${header}
uniform float2 size;
uniform float time;
uniform float progress;
uniform float density;

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
    float aspect = size.x / max(size.y, 1.0);
    float2 centered = float2((uv.x - 0.5) * aspect, uv.y - 0.5);
    float ph = clamp(progress, 0.0, 1.0);
    float3 pri = ${pri};
    float3 sec = ${sec};
    float3 bg = ${bg};
    float scaleH = 5.0 + ${count}.0 * 1.4;
    float2 hv = float2(uv.x * aspect, uv.y) * scaleH;
    float2 hr = float2(1.0, 1.732);
    float2 ha = mod(hv, hr) - hr * 0.5;
    float2 hb = mod(hv - hr * 0.5, hr) - hr * 0.5;
    float2 hg = dot(ha, ha) < dot(hb, hb) ? ha : hb;
    float hd = max(abs(hg.x), dot(abs(hg), float2(0.5, 0.866)));
    float hexLine = smoothstep(0.07, 0.0, abs(hd - 0.45));
    float pulse = 0.4 + 0.6 * sin(length(centered) * 8.0 - time * 3.8 + ph * 3.0);
    float3 col = bg + mix(pri, sec, pulse) * hexLine * (0.35 + 0.55 * pulse) * ${glow};
${barBlock}
${scanBlock}
    float fadeOut = 1.0 - smoothstep(0.86, 1.0, ph);
    return half4(half3(col * fadeOut), half(clamp(fadeOut, 0.0, 1.0)));
}`;
  }

  if (cfg.preset === 'oscilloscope') {
    return `${header}
uniform float2 size;
uniform float time;
uniform float progress;
uniform float density;

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
    float ph = clamp(progress, 0.0, 1.0);
    float3 pri = ${pri};
    float3 sec = ${sec};
    float3 bg = ${bg};
    float gX = smoothstep(0.008, 0.0, abs(fract(uv.x * 8.0) - 0.5) * 0.08);
    float gY = smoothstep(0.008, 0.0, abs(fract(uv.y * 12.0) - 0.5) * 0.08);
    float w1 = 0.5 + sin(uv.x * (10.0 + ${count}.0 * 2.0) + time * 6.0) * 0.16 * (0.55 + 0.45 * sin(time * 2.3));
    float w2 = 0.5 + cos(uv.x * 6.5 - time * 4.2) * 0.10;
    float l1 = exp(-abs(uv.y - w1) * 70.0);
    float l2 = exp(-abs(uv.y - w2) * 90.0);
    float3 col = bg + pri * (gX + gY) * 0.15 + (pri * l1 * 0.95 + sec * l2 * 0.65) * ${glow};
${barBlock}
${scanBlock}
    float fadeOut = 1.0 - smoothstep(0.86, 1.0, ph);
    return half4(half3(col * fadeOut), half(clamp(fadeOut, 0.0, 1.0)));
}`;
  }

  if (cfg.preset === 'tunnel_portal') {
    return `${header}
uniform float2 size;
uniform float time;
uniform float progress;
uniform float density;

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
    float aspect = size.x / max(size.y, 1.0);
    float2 c = float2((uv.x - 0.5) * aspect, uv.y - 0.5);
    float ph = clamp(progress, 0.0, 1.0);
    float3 pri = ${pri};
    float3 sec = ${sec};
    float3 bg = ${bg};
    float a = atan(c.y, c.x);
    float r = max(length(c), 0.02);
    float poly = cos(floor(0.5 + (a + time * 0.7) / 1.0472) * 1.0472 - (a + time * 0.7)) * r;
    float depth = fract(0.28 / poly - time * 0.7);
    float ringT = exp(-abs(depth - 0.5) * (16.0 - ${count}.0 * 0.9)) * smoothstep(0.02, 0.18, r);
    float3 col = bg + mix(pri, sec, depth) * ringT * 0.92 * ${glow};
${barBlock}
${scanBlock}
    float fadeOut = 1.0 - smoothstep(0.86, 1.0, ph);
    return half4(half3(col * fadeOut), half(clamp(fadeOut, 0.0, 1.0)));
}`;
  }

  // neon_scan
  return `${header}
uniform float2 size;
uniform float time;
uniform float progress;
uniform float density;

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
    float ph = clamp(progress, 0.0, 1.0);
    float3 pri = ${pri};
    float3 sec = ${sec};
    float3 bg = ${bg};
    float sweepY = mix(-0.15, 1.15, smoothstep(0.0, 0.84, ph));
    float line = exp(-abs(uv.y - sweepY) * (54.0 - ${count}.0 * 3.0));
    float glowBand = exp(-abs(uv.y - sweepY) * 6.5) * 0.34 * ${glow};
    float pulse = 0.88 + 0.12 * sin(time * 8.0);
    float3 col = bg + pri * glowBand * pulse + sec * line * 0.92;
${barBlock}
${scanBlock}
    float fadeOut = 1.0 - smoothstep(0.86, 1.0, ph);
    return half4(half3(col * fadeOut), half(clamp(fadeOut, 0.0, 1.0)));
}`;
}

export function parseBootVisualConfig(shaderCode?: string): BootVisualConfig {
  const def = BOOT_PRESET_METAS[0].visual;
  if (!shaderCode) return BOOT_PRESET_METAS[1].visual;

  // Baked 20x20 retro logo header
  const logoMatch = shaderCode.match(
    /^\/\/\s*mochy-boot-logo:(#[0-9a-fA-F]{6}):(#[0-9a-fA-F]{6}):(#[0-9a-fA-F]{6}):(\d+):([01]):([01]):([0-9.]+):([0-9,]+)/
  );
  if (logoMatch) {
    return {
      preset: 'logo',
      primaryColor: logoMatch[1],
      secondaryColor: logoMatch[2],
      bgColor: logoMatch[3],
      intensity: Math.max(2, Math.min(8, Number(logoMatch[4]) || 6)),
      showProgressBar: logoMatch[5] === '1',
      scanlines: logoMatch[6] === '1',
      glow: Math.max(0.3, Math.min(1.6, Number(logoMatch[7]) || 1)),
    };
  }

  // Custom composer header
  const customMatch = shaderCode.match(
    /^\/\/\s*mochy-boot-c:custom:(#[0-9a-fA-F]{6}):(#[0-9a-fA-F]{6}):(#[0-9a-fA-F]{6}):(\d+):([01]):([01]):([0-9.]+):([a-z_]+):([a-z_]+):([a-z_]+):([a-z_]+):([0-9.]+):([01]):([01])/
  );
  if (customMatch) {
    const bgL = BOOT_BG_OPTIONS.some((o) => o.id === customMatch[8])
      ? (customMatch[8] as BootBgLayer)
      : 'radial_glow';
    const mainL = BOOT_MAIN_OPTIONS.some((o) => o.id === customMatch[9])
      ? (customMatch[9] as BootMainLayer)
      : 'grid';
    const fxL = BOOT_OVERLAY_OPTIONS.some((o) => o.id === customMatch[10])
      ? (customMatch[10] as BootOverlayEffect)
      : 'none';
    const exitL = BOOT_EXIT_OPTIONS.some((o) => o.id === customMatch[11])
      ? (customMatch[11] as BootExitStyle)
      : 'fade';
    return {
      preset: 'custom',
      primaryColor: customMatch[1],
      secondaryColor: customMatch[2],
      bgColor: customMatch[3],
      intensity: Math.max(2, Math.min(8, Number(customMatch[4]) || 5)),
      showProgressBar: customMatch[5] === '1',
      scanlines: customMatch[6] === '1',
      glow: Math.max(0.3, Math.min(1.6, Number(customMatch[7]) || 1)),
      custom: {
        bgLayer: bgL,
        mainLayer: mainL,
        overlayEffect: fxL,
        exitStyle: exitL,
        speed: Math.max(0.4, Math.min(2.5, Number(customMatch[12]) || 1)),
        grain: customMatch[13] === '1',
        frameBorder: customMatch[14] === '1',
      },
    };
  }

  // Standard preset header
  const headerMatch = shaderCode.match(
    /^\/\/\s*mochy-boot:([a-z_]+):(#[0-9a-fA-F]{6}):(#[0-9a-fA-F]{6}):(#[0-9a-fA-F]{6}):(\d+):([01]):([01]):([0-9.]+)/
  );
  if (headerMatch) {
    const presetRaw = headerMatch[1] as BootPresetId;
    const validPreset = BOOT_PRESET_METAS.some((p) => p.id === presetRaw)
      ? presetRaw
      : 'glitch_popup';
    return {
      preset: validPreset,
      primaryColor: headerMatch[2],
      secondaryColor: headerMatch[3],
      bgColor: headerMatch[4],
      intensity: Math.max(2, Math.min(8, Number(headerMatch[5]) || 6)),
      showProgressBar: headerMatch[6] === '1',
      scanlines: headerMatch[7] === '1',
      glow: Math.max(0.3, Math.min(1.6, Number(headerMatch[8]) || 1)),
    };
  }

  if (shaderCode.includes('drawAlertWin')) return { ...BOOT_PRESET_METAS[0].visual };
  if (shaderCode.includes('dOuter') && shaderCode.includes('starCell')) return { ...BOOT_PRESET_METAS[2].visual };
  if (shaderCode.includes('sweepY')) return { ...BOOT_PRESET_METAS[3].visual };
  if (shaderCode.includes('barMask * cell')) return { ...BOOT_PRESET_METAS[4].visual };
  if (shaderCode.includes('rings += w')) return { ...BOOT_PRESET_METAS[5].visual };
  if (shaderCode.includes('beam')) return { ...BOOT_PRESET_METAS[1].visual };
  return { ...def };
}
