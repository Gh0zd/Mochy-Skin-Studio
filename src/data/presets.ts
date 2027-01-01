import {
  DEFAULT_FILTERS,
  DemoTrack,
  LayerGroup,
  LayerNode,
  MochyCustomSheetDef,
  MochyMenuItem,
  MochyMenuStyleConfig,
  MochyMiniConfig,
  MochyMiniPlayerConfig,
  MochyPlayerSubPageConfig,
  MochyProject,
  MochySheetPagesConfig,
  MochySheetStyleConfig,
  MochyThemeConfig,
} from '../types/mochy';
import {
  DEFAULT_PRISM_DOME_CONFIG,
  generatePrismDomeAgsl,
} from '../utils/prismDomeGenerator';
import {
  BG_SHADER_FILENAMES,
  DEFAULT_BG_SHADER_CONFIGS,
  generateBgShaderAgsl,
} from '../utils/bgShaderGenerator';

export interface GlassPresetDef {
  id: string;
  label: string;
  description: string;
  blur: number;
  margin: number;
  shadow: boolean;
  outline: boolean;
  fallbackTint: string;
  fallbackRim: string;
  uniforms: {
    tintAlpha: number;
    bevel: number;
    strength: number;
    spread: number;
    saturation: number;
    rimAlpha: number;
    sheen: number;
  };
}

export const GLASS_PRESETS: GlassPresetDef[] = [
  {
    id: 'liquid',
    label: 'Cristal Líquido',
    description: 'Refracción líquida equilibrada con bisel marcado',
    blur: 14,
    margin: 20,
    shadow: true,
    outline: true,
    fallbackTint: '#CC12141E',
    fallbackRim: '#48FFFFFF',
    uniforms: {
      tintAlpha: 0.42,
      bevel: 18,
      strength: 14,
      spread: 0.35,
      saturation: 1.35,
      rimAlpha: 0.55,
      sheen: 0.45,
    },
  },
  {
    id: 'frosted',
    label: 'Esmerilado Suave',
    description: 'Desenfoque denso y acabado satinado suave',
    blur: 24,
    margin: 16,
    shadow: true,
    outline: true,
    fallbackTint: '#D8181B24',
    fallbackRim: '#36FFFFFF',
    uniforms: {
      tintAlpha: 0.58,
      bevel: 10,
      strength: 6,
      spread: 0.55,
      saturation: 1.15,
      rimAlpha: 0.35,
      sheen: 0.25,
    },
  },
  {
    id: 'neon',
    label: 'Borde Neón',
    description: 'Bisel brillante de alto contraste y saturación viva',
    blur: 10,
    margin: 24,
    shadow: true,
    outline: true,
    fallbackTint: '#C80D111A',
    fallbackRim: '#8838BDF8',
    uniforms: {
      tintAlpha: 0.34,
      bevel: 24,
      strength: 20,
      spread: 0.45,
      saturation: 1.75,
      rimAlpha: 0.88,
      sheen: 0.72,
    },
  },
  {
    id: 'clear',
    label: 'Ultra Claro',
    description: 'Máxima transparencia con refracción nítida',
    blur: 6,
    margin: 12,
    shadow: false,
    outline: true,
    fallbackTint: '#99101218',
    fallbackRim: '#55FFFFFF',
    uniforms: {
      tintAlpha: 0.2,
      bevel: 14,
      strength: 18,
      spread: 0.22,
      saturation: 1.45,
      rimAlpha: 0.65,
      sheen: 0.6,
    },
  },
  {
    id: 'obsidian',
    label: 'Obsidian Oscuro',
    description: 'Tinte profundo oscuro con contorno discreto',
    blur: 22,
    margin: 14,
    shadow: true,
    outline: true,
    fallbackTint: '#DE0A0C12',
    fallbackRim: '#2EFFFFFF',
    uniforms: {
      tintAlpha: 0.72,
      bevel: 12,
      strength: 10,
      spread: 0.25,
      saturation: 1.15,
      rimAlpha: 0.42,
      sheen: 0.22,
    },
  },
  {
    id: 'acrylic',
    label: 'Acrílico Satinado',
    description: 'Acrílico luminoso de la skin con reflejo diagonal',
    blur: 18,
    margin: 18,
    shadow: true,
    outline: true,
    fallbackTint: '#C81A1D28',
    fallbackRim: '#62FFFFFF',
    uniforms: {
      tintAlpha: 0.28,
      bevel: 22,
      strength: 16,
      spread: 0.48,
      saturation: 1.55,
      rimAlpha: 0.74,
      sheen: 0.68,
    },
  },
];

/** @deprecated Legacy config retained only for migration */
export const DEFAULT_MINI_PLAYER = (): MochyMiniPlayerConfig => ({
  enabled: true,
  style: 'capsule',
  height: 58,
  corner: 28,
  sideMargin: 12,
  glass: true,
  fill: '#CC14161D',
  borderColor: '#2EFFFFFF',
  showArtwork: true,
  coverCorner: 18,
  showProgress: true,
  showNext: true,
  showLike: false,
});

export const DEFAULT_MINI_CONFIG = (opts?: { enabled?: boolean; accentColor?: string; showLike?: boolean; showNext?: boolean; showProgress?: boolean }): MochyMiniConfig => {
  const colGroupId = 'mini-info-col';
  const groups: LayerGroup[] = [
    {
      id: colGroupId,
      name: 'Título y Artista',
      visible: true,
      locked: false,
      layoutMode: 'column',
      gap: 0,
      padding: 0,
      align: 'start',
    },
  ];
  const layers: LayerNode[] = [
    createBaseLayer({
      id: 'mini-title',
      name: 'Título',
      type: 'title',
      parentGroupId: colGroupId,
      x: 0,
      y: 0,
      width: 150,
      height: 18,
      props: { fontSize: 14, fontWeight: 'bold', color: 'ink', align: 'start', lines: 1 },
    }),
    createBaseLayer({
      id: 'mini-artist',
      name: 'Artista / Letra',
      type: 'artist',
      parentGroupId: colGroupId,
      x: 0,
      y: 18,
      width: 150,
      height: 16,
      props: { fontSize: 11, fontWeight: 'medium', color: 'inkSoft', align: 'start', lines: 1 },
    }),
  ];
  if (opts?.showLike) {
    layers.push(
      createBaseLayer({
        id: 'mini-like',
        name: 'Me gusta',
        type: 'button',
        x: 0,
        y: 0,
        width: 34,
        height: 34,
        corner: 17,
        props: {
          buttonKind: 'icon',
          callerType: 'action',
          action: 'like',
          color: opts.accentColor || 'accent',
          fillColor: '#00000000',
        },
      })
    );
  }
  layers.push(
    createBaseLayer({
      id: 'mini-play',
      name: 'Play / Pausa',
      type: 'button',
      x: 0,
      y: 0,
      width: 36,
      height: 36,
      corner: 18,
      props: {
        buttonKind: 'icon',
        callerType: 'action',
        action: 'playPause',
        color: 'ink',
        fillColor: '#26FFFFFF',
      },
    })
  );
  if (opts?.showNext ?? true) {
    layers.push(
      createBaseLayer({
        id: 'mini-next',
        name: 'Siguiente',
        type: 'button',
        x: 0,
        y: 0,
        width: 34,
        height: 34,
        corner: 17,
        props: {
          buttonKind: 'icon',
          callerType: 'action',
          action: 'next',
          color: 'ink',
          fillColor: '#00000000',
        },
      })
    );
  }
  if (opts?.showProgress) {
    layers.push(
      createBaseLayer({
        id: 'mini-progress',
        name: 'Mini Progreso',
        type: 'progress',
        x: 0,
        y: 0,
        width: 80,
        height: 14,
        props: { barStyle: 'line', color: 'accent', trackColor: '#33FFFFFF', showTimes: false },
      })
    );
  }
  return {
    enabled: opts?.enabled ?? true,
    align: 'start',
    padding: 0,
    background: [],
    layers,
    groups,
  };
};

export function migrateLegacyMiniPlayer(project: MochyProject): MochyProject {
  const clampedHeight = Math.min(800, Math.max(200, project.designHeight || 800));
  if (project.mini && Array.isArray(project.mini.layers) && project.mini.layers.length > 0) {
    if (!project.miniPlayer && project.designHeight === clampedHeight) return project;
    return {
      ...project,
      designHeight: clampedHeight,
      miniPlayer: undefined,
    };
  }
  const legacy = project.miniPlayer;
  if (!legacy) {
    return {
      ...project,
      designHeight: clampedHeight,
      mini: DEFAULT_MINI_CONFIG({ enabled: false }),
    };
  }
  const warnings: string[] = [
    'Proyecto migrado de legacy `player.miniPlayer` al formato oficial raíz `mini` (fila de 64 dp).',
  ];
  if (legacy.style || legacy.height || legacy.corner || legacy.glass || legacy.fill || legacy.borderColor || legacy.showArtwork !== undefined) {
    warnings.push(
      'En Mochy la cápsula, altura (64 dp), cristal, bordes y portada del mini player dependen de look.bottomBar / glass (no se exportan style, height, corner, glass, fill, borderColor ni showArtwork).'
    );
  }
  const migrated = DEFAULT_MINI_CONFIG({
    enabled: legacy.enabled,
    showLike: legacy.showLike,
    showNext: legacy.showNext,
    showProgress: legacy.showProgress,
  });
  return {
    ...project,
    designHeight: clampedHeight,
    mini: migrated,
    miniPlayer: undefined,
    legacyMiniMigrationWarnings: warnings,
  };
}

export const DEFAULT_MENU_ITEMS = (): MochyMenuItem[] => [
  { id: 'm1', title: 'Proveedor de letras', callerType: 'action', action: 'lyricsProvider' },
  { id: 'm2', title: 'Traducir letras', callerType: 'action', action: 'lyricsTranslation' },
  { id: 'm3', title: 'Ecualizador', callerType: 'action', action: 'equalizer' },
  { id: 'm4', title: 'Detalles de canción', callerType: 'action', action: 'songDetails' },
];

export const DEFAULT_MENU_STYLE = (): MochyMenuStyleConfig => ({
  layout: 'grid',
  columns: 2,
  dim: 0.45,
  backdropBlur: 18,
  glass: 22,
  fill: '#CC161822',
  activeFill: '#FF5FD2',
  ink: '#FFFFFF',
  labelColor: '#FFFFFF',
  labelFill: '#AA101218',
  corner: 20,
  stroke: 1,
  strokeColor: '#33FFFFFF',
  size: 46,
  gap: 10,
  atBottom: false,
  showDefaults: true,
});

export const DEFAULT_SHEET_STYLE = (): MochySheetStyleConfig => ({
  enabled: false,
  surface: '#E614161D',
  rowSurface: '#18FFFFFF',
  ink: '#FFFFFF',
  accent: 'accent',
  corner: 28,
  rowCorner: 16,
  dim: 0.55,
  glass: 20,
  stroke: 1,
  strokeColor: '#24FFFFFF',
});

export const DEFAULT_SHEETS_CONFIG = (): MochySheetPagesConfig => ({
  customiseTitle: 'Personalizar Skin',
});

export const DEFAULT_LYRICS_PAGE = (): MochyPlayerSubPageConfig => ({
  enabled: false,
  background: [{ id: 'lp-bg', type: 'coverBlur', blur: 60, dim: 0.4, opacity: 1 }],
  dim: 0.4,
  padding: 24,
  align: 'center',
  scroll: false,
  layers: [
    createBaseLayer({
      id: 'lp-title',
      name: 'Título Canción',
      type: 'text',
      x: 24,
      y: 52,
      width: 290,
      height: 24,
      props: { text: '{title}', fontSize: 17, fontWeight: 'bold', color: 'ink', align: 'start', lines: 1 },
    }),
    createBaseLayer({
      id: 'lp-artist',
      name: 'Artista',
      type: 'text',
      x: 24,
      y: 78,
      width: 290,
      height: 20,
      props: { text: '{artist}', fontSize: 13, fontWeight: 'medium', color: 'inkSoft', align: 'start', lines: 1 },
    }),
    createBaseLayer({
      id: 'lp-close',
      name: 'Cerrar Letras',
      type: 'button',
      x: 326,
      y: 56,
      width: 40,
      height: 40,
      corner: 20,
      props: { buttonKind: 'icon', callerType: 'action', action: 'close', color: 'ink', fillColor: '#1EFFFFFF' },
    }),
    createBaseLayer({
      id: 'lp-lyrics',
      name: 'Letras Sincronizadas',
      type: 'lyrics',
      x: 24,
      y: 120,
      width: 342,
      height: 620,
      props: {
        lyricsStyle: 'custom',
        fontSize: 26,
        color: 'inkSoft',
        activeColor: 'ink',
        sweep: true,
        edgeFade: true,
        align: 'start',
      },
    }),
  ],
});

export const DEFAULT_QUEUE_PAGE = (): MochyPlayerSubPageConfig => ({
  enabled: false,
  background: [{ id: 'qp-bg', type: 'coverBlur', blur: 50, dim: 0.45, opacity: 1 }],
  dim: 0.45,
  padding: 20,
  align: 'start',
  scroll: false,
  layers: [
    createBaseLayer({
      id: 'qp-heading',
      name: 'Encabezado Cola',
      type: 'text',
      x: 24,
      y: 56,
      width: 280,
      height: 26,
      props: {
        text: 'A continuación · {queue}',
        fontSize: 14,
        fontWeight: 'bold',
        color: 'inkSoft',
        align: 'start',
        upper: true,
      },
    }),
    createBaseLayer({
      id: 'qp-close',
      name: 'Cerrar Cola',
      type: 'button',
      x: 326,
      y: 50,
      width: 40,
      height: 40,
      corner: 20,
      props: { buttonKind: 'icon', callerType: 'action', action: 'close', color: 'ink', fillColor: '#1EFFFFFF' },
    }),
    createBaseLayer({
      id: 'qp-queue',
      name: 'Cola Completa Mochy',
      type: 'queue',
      x: 20,
      y: 102,
      width: 350,
      height: 690,
      props: {
        queueStyle: 'mochy',
        header: false,
        queueCovers: true,
        queueTimes: true,
        queueTap: 'play',
        color: 'ink',
        queueArtistColor: 'inkSoft',
      },
    }),
  ],
});

export const createDefaultCustomSheet = (id: string, title = 'Nueva Hoja'): MochyCustomSheetDef => ({
  id,
  title,
  look: 'own',
  height: 0.52,
  corner: 32,
  veil: 0.48,
  handle: true,
  padding: 20,
  dim: 0.25,
  align: 'center',
  scroll: false,
  background: [{ id: `cs-bg-${id}`, type: 'coverBlur', blur: 56, dim: 0.25, opacity: 1 }],
  layers: [
    createBaseLayer({
      id: `cs-${id}-title`,
      name: 'Título Canción',
      type: 'title',
      x: 24,
      y: 34,
      width: 342,
      height: 30,
      props: { fontSize: 20, fontWeight: 'bold', color: 'ink', align: 'center', lines: 1 },
    }),
    createBaseLayer({
      id: `cs-${id}-vol`,
      name: 'Volumen',
      type: 'volume',
      x: 24,
      y: 92,
      width: 342,
      height: 36,
      props: { barStyle: 'pill', color: 'accent', trackColor: '#2EFFFFFF', volumeIcons: true },
    }),
    createBaseLayer({
      id: `cs-${id}-eq`,
      name: 'Botón Ecualizador',
      type: 'button',
      x: 78,
      y: 162,
      width: 52,
      height: 52,
      corner: 26,
      props: { callerType: 'action', action: 'equalizer', color: 'ink', fillColor: '#22FFFFFF' },
    }),
    createBaseLayer({
      id: `cs-${id}-output`,
      name: 'Botón Salida Audio',
      type: 'button',
      x: 169,
      y: 162,
      width: 52,
      height: 52,
      corner: 26,
      props: { callerType: 'sheet', sheet: 'output', color: 'ink', fillColor: '#22FFFFFF' },
    }),
    createBaseLayer({
      id: `cs-${id}-close`,
      name: 'Botón Cerrar Hoja',
      type: 'button',
      x: 260,
      y: 162,
      width: 52,
      height: 52,
      corner: 26,
      props: { callerType: 'action', action: 'close', color: 'ink', fillColor: '#22FFFFFF' },
    }),
  ],
});

export const DEFAULT_THEME_CONFIG = (): MochyThemeConfig => ({
  enabled: false,
  corners: 'mochy',
  outline: 0,
  colors: {
    background: '#000000',
    surface: '#0A100D',
    ink: '#7ADFA0',
    muted: '#4E8F68',
    accent: '#7ADFA0',
    line: '#2A4D38',
    press: '#183322',
  },
  press: 'mochy',
  motion: 'mochy',
  motionFps: 30,
  topBarHidden: false,
  disableBlur: false,
  disableCoverTint: false,
  lyricsTerminal: false,
  queueTree: false,
  detailLayout: 'mochy',
  dropdownOutlined: false,
  startup: {
    enabled: false,
    power: 900,
    typeSpeed: 28,
    hold: 700,
    cursor: true,
    lines: ['MOCHY 128K', '(C)2026 MOCHY MUSIC', '', 'Ready'],
  },
});

export const DEFAULT_LIQUID_GLASS_AGSL = `uniform shader content;
uniform float2 size;
uniform float margin;
uniform float radius;
uniform float density;
uniform float quality;
layout(color) uniform half4 chrome;

uniform float tintAlpha;
uniform float bevel;
uniform float strength;
uniform float spread;
uniform float saturation;
uniform float rimAlpha;
uniform float sheen;

float roundedBox(float2 p, float2 b, float r) {
    float2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

half4 main(float2 p) {
    float2 c = size * 0.5;
    float2 box = c - margin;
    float r = min(radius, min(box.x, box.y));
    float2 local = p - c;
    float d = roundedBox(local, box, r);
    if (d > 0.0) { return content.eval(p); }

    float bev = max(bevel * density, 1.0);
    float t = clamp(1.0 + d / bev, 0.0, 1.0);
    float bend = 1.0 - sqrt(1.0 - t * t);
    float2 n = float2(
        roundedBox(local + float2(1.0, 0.0), box, r) - roundedBox(local - float2(1.0, 0.0), box, r),
        roundedBox(local + float2(0.0, 1.0), box, r) - roundedBox(local - float2(0.0, 1.0), box, r));
    n = n / max(length(n), 0.0001);
    float2 offset = n * bend * strength * density;

    float4 color;
    if (quality > 0.5 && spread > 0.0 && bend > 0.001) {
        float4 red = float4(content.eval(p + offset * (1.0 + spread)));
        float4 mid = float4(content.eval(p + offset));
        float4 blue = float4(content.eval(p + offset * (1.0 - spread)));
        color = float4(red.r, mid.g, blue.b, mid.a);
    } else {
        color = float4(content.eval(p + offset));
    }

    float luma = dot(color.rgb, float3(0.2126, 0.7152, 0.0722));
    color.rgb = mix(float3(luma), color.rgb, saturation);

    float4 tint = float4(chrome);
    color.rgb = mix(color.rgb, tint.rgb * color.a, clamp(tintAlpha, 0.0, 0.95));

    float edge = 1.0 - smoothstep(0.0, 1.4 * density, -d);
    float facing = clamp(dot(n, normalize(float2(-1.0, -1.2))) * 0.5 + 0.5, 0.0, 1.0);
    float lit = clamp(edge * rimAlpha * mix(0.3, 1.0, facing), 0.0, 1.0);
    float down = (local.y + box.y) / max(box.y * 2.0, 1.0);
    float glow = sheen * (1.0 - smoothstep(0.0, 0.45, down));
    color.rgb = mix(color.rgb, float3(color.a), lit) + glow * color.a;
    return half4(color);
}`;

export const DEFAULT_AURORA_AGSL = `uniform float2 size;
uniform float time;
uniform float bass;
uniform float softness;
layout(color) uniform half4 played;
layout(color) uniform half4 cover;

half4 main(float2 p) {
    float2 uv = p / size;
    float wave = sin(uv.x * 6.0 + time * 0.6) * 0.5 + sin(uv.y * 4.0 - time * 0.4) * 0.5;
    float glow = smoothstep(0.0, 1.0 - softness * 0.5, uv.y + wave * 0.15 + bass * 0.2);
    half4 a = half4(played);
    half4 b = half4(cover);
    return mix(a, b, glow) * (0.75 + 0.25 * bass);
}`;

export const DEFAULT_CRT_COVER_AGSL = `uniform float2 size;
uniform float time;
layout(color) uniform half4 accent;

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
    float scan = 0.72 + 0.28 * sin(p.y * 2.4 + time * 1.5);
    float vig = clamp(1.0 - dot(uv - 0.5, uv - 0.5) * 0.9, 0.2, 1.0);
    float grille = 0.92 + 0.08 * sin(p.x * 3.14159);
    half3 phosphor = half3(accent.rgb) * (scan * vig * grille * 0.22);
    return half4(phosphor, 0.32 * vig);
}`;

export const DEFAULT_CRT_SCREEN_AGSL = `uniform shader content;
uniform float2 size;
uniform float time;
layout(color) uniform half4 accent;

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
    half4 base = content.eval(p);
    float scanline = 0.90 + 0.10 * sin(p.y * 2.2);
    float d = dot(uv - 0.5, uv - 0.5);
    float vig = clamp(1.0 - d * 0.52, 0.55, 1.0);
    float3 rgb = float3(base.rgb) * scanline * vig;
    rgb = mix(rgb, rgb * (0.85 + 0.35 * float3(accent.rgb)), 0.18);
    return half4(half3(clamp(rgb, 0.0, 1.0)), base.a);
}`;

export const DEFAULT_CRT_BOOT_AGSL = `uniform float2 size;
uniform float time;
layout(color) uniform half4 accent;

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
    float beam = smoothstep(0.03, 0.0, abs(uv.y - 0.5));
    float sweep = 0.92 + 0.08 * sin(p.y * 2.5 + time * 12.0);
    return half4(half3(accent.rgb) * beam * 0.18 * sweep, 1.0);
}`;

export const DEFAULT_MOONRISE_BOOT_AGSL = `uniform float2 size;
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

    float phase = clamp(progress, 0.0, 1.0);
    float slitX = smoothstep(0.0, 0.22, phase);
    float slitY = mix(0.008, 0.85, smoothstep(0.18, 0.52, phase));
    float tubeMask = (1.0 - smoothstep(slitX * 0.65 - 0.05, slitX * 0.65 + 0.05, abs(uv.x - 0.5)))
                   * (1.0 - smoothstep(slitY * 0.7 - 0.04, slitY * 0.7 + 0.04, abs(uv.y - 0.5)));

    float dOuter = length(centered - float2(0.0, -0.02));
    float dCut = length(centered - float2(0.055, -0.055));
    float moon = smoothstep(0.145, 0.138, dOuter) * smoothstep(0.118, 0.125, dCut);
    float halo = exp(-dOuter * 7.5) * 0.42;

    float2 starCell = floor(centered * 26.0 * max(density * 0.45, 0.8));
    float starSeed = hash21(starCell);
    float twinkle = 0.55 + 0.45 * sin(time * 3.4 + starSeed * 24.0);
    float star = step(0.972, starSeed) * twinkle * 0.75;

    float fadeOut = 1.0 - smoothstep(0.76, 1.0, phase);
    float beam = exp(-abs(uv.y - 0.5) * 140.0) * (1.0 - smoothstep(0.18, 0.42, phase)) * slitX;

    float3 col = float3(0.02, 0.03, 0.06) * tubeMask;
    col += float3(0.68, 0.82, 1.0) * (moon * 0.95 + halo + star) * tubeMask;
    col += float3(0.85, 0.93, 1.0) * beam * 1.1;
    col *= fadeOut;

    return half4(half3(col), half(clamp(tubeMask * fadeOut + beam, 0.0, 1.0)));
}`;

export const DEFAULT_GLITCH_POPUP_BOOT_AGSL = `uniform float2 size;
uniform float time;
uniform float progress;
uniform float density;
layout(color) uniform half4 ink;
layout(color) uniform half4 paper;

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
    float val = (border * 1.0 + inHeader * stripe * 0.72 + iconBox * 0.95 + bar1 * 0.55 + bar2 * 0.42) * appear * flicker;
    return clamp(val, 0.0, 1.0);
}

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
    float ph = clamp(progress, 0.0, 1.0);
    float3 bg = float3(paper.rgb) * 0.95 + float3(0.04, 0.005, 0.02);
    float3 hotPink = float3(1.0, 0.18, 0.52);
    float3 mint = float3(0.18, 0.96, 0.74);
    float3 col = bg;

    float stepT = floor(time * 12.0);
    float tear = (hash21(float2(floor(uv.y * 36.0), stepT)) - 0.5) * 0.035 * step(0.86, hash21(float2(stepT, 4.2)));
    float2 gUv = float2(uv.x + tear, uv.y);

    for (int i = 0; i < 6; i++) {
        float fi = float(i);
        float a = smoothstep(fi * 0.11, fi * 0.11 + 0.18, ph);
        float2 pos = float2(
            0.04 + fract(sin(fi * 19.3 + 1.1) * 437.5) * 0.34,
            0.08 + fi * 0.13
        );
        float2 dim = float2(0.56 + 0.12 * sin(fi * 2.1), 0.155);
        float w = drawAlertWin(gUv, pos, dim, fi, a, time);
        if (w > 0.01) {
            float3 winBg = float3(0.08, 0.015, 0.045);
            float3 accentC = mod(fi, 2.0) < 0.5 ? hotPink : mix(hotPink, mint, 0.55);
            float2 q = gUv - pos;
            float inHeader = step(q.y, dim.y * 0.24);
            float3 inside = mix(winBg, accentC * 0.92, clamp(w * 0.85, 0.0, 1.0));
            if (inHeader < 0.5 && q.y > dim.y * 0.58 && q.x > 0.135 && q.x < dim.x * 0.62) {
                inside = mix(inside, mint * 0.95, 0.65 * a);
            }
            col = mix(col, inside, clamp(a * 0.92, 0.0, 1.0));
        }
    }

    float barArea = step(0.06, uv.x) * step(uv.x, 0.94) * step(0.915, uv.y) * step(uv.y, 0.935);
    float barFill = step(0.06, uv.x) * step(uv.x, mix(0.06, 0.94, ph)) * step(0.915, uv.y) * step(uv.y, 0.935);
    col = mix(col, float3(0.22, 0.06, 0.14), barArea * 0.85);
    col = mix(col, hotPink, barFill);

    float scan = 0.93 + 0.07 * sin(p.y * (1.8 / max(density * 0.5, 1.0)));
    col *= scan;

    float fadeOut = 1.0 - smoothstep(0.86, 1.0, ph);
    return half4(half3(col * fadeOut), half(clamp(fadeOut, 0.0, 1.0)));
}`;

export const DEFAULT_NEON_SCAN_BOOT_AGSL = `uniform float2 size;
uniform float time;
uniform float progress;
layout(color) uniform half4 ink;
layout(color) uniform half4 paper;

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
    float ph = clamp(progress, 0.0, 1.0);
    float sweepY = mix(-0.15, 1.15, smoothstep(0.0, 0.82, ph));
    float line = exp(-abs(uv.y - sweepY) * 42.0);
    float glow = exp(-abs(uv.y - sweepY) * 6.5) * 0.28;
    float pulse = 0.88 + 0.12 * sin(time * 8.0);
    float fadeOut = 1.0 - smoothstep(0.8, 1.0, ph);
    float3 col = float3(paper.rgb) + float3(ink.rgb) * (line * 0.9 + glow) * pulse;
    return half4(half3(col * fadeOut), half(clamp(fadeOut, 0.0, 1.0)));
}`;

export const COMMUNITY_AGSL_PRESETS: Array<{
  id: string;
  label: string;
  filename: string;
  description: string;
  code: string;
}> = [
  {
    id: 'top_light',
    label: 'Luz Superior Dinámica',
    filename: 'shaders/top_light.agsl',
    description: 'Dos halos cromáticos de portada que derivan y mezclan en la parte superior.',
    code: `uniform float2 size;
uniform float time;
uniform float level;
layout(color) uniform half4 cover;
layout(color) uniform half4 played;

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
    float2 cA = float2(0.50 + 0.34 * sin(time * 0.52), 0.10 + 0.05 * sin(time * 0.61));
    float2 cB = float2(0.50 - 0.34 * sin(time * 0.52 + 0.4), 0.14 + 0.05 * sin(time * 0.47 + 1.8));
    float wa = exp(-dot((uv - cA) * float2(2.1, 2.8), (uv - cA) * float2(2.1, 2.8)));
    float wb = exp(-dot((uv - cB) * float2(2.3, 2.6), (uv - cB) * float2(2.3, 2.6)));
    float3 col = mix(float3(cover.rgb), float3(played.rgb), wb / max(wa + wb, 0.001));
    float mask = 1.0 - smoothstep(0.05, 0.72, uv.y);
    float alpha = clamp((wa + wb) * (0.82 + 0.18 * level) * mask, 0.0, 0.96);
    return half4(half3(col * alpha), half(alpha));
}`,
  },
  {
    id: 'wavy_progress',
    label: 'Onda Wavy (Progreso)',
    filename: 'shaders/wavy_progress.agsl',
    description: 'Barra sinusoidal animada al ritmo de progress y playing.',
    code: `uniform float2 size;
uniform float time;
uniform float progress;
uniform float playing;
uniform float density;
layout(color) uniform half4 accent;

half4 main(float2 p) {
    float dp = max(density, 1.0);
    float th = 2.0 * dp;
    float r = 7.0 * dp;
    float x0 = 10.0 * dp;
    float x1 = max(x0 + 4.0, size.x - 10.0 * dp);
    float cy = size.y * 0.5;
    float tx = mix(x0, x1, clamp(progress, 0.0, 1.0));
    float amp = 3.0 * dp * playing;
    float k = 6.2831853 / (24.0 * dp);
    float px = clamp(p.x, x0, tx);
    float yw = cy + amp * sin(k * px - time * 2.5);
    float dActive = length(float2(p.x - px, p.y - yw));
    float dRest = length(float2(p.x - clamp(p.x, tx, x1), p.y - cy));
    float dKnob = length(p - float2(tx, cy));
    half aAct = half(clamp(th - dActive + 0.6, 0.0, 1.0));
    half aRest = half(clamp(th - dRest + 0.6, 0.0, 1.0) * 0.35);
    half aKnob = half(clamp(r - dKnob + 0.6, 0.0, 1.0));
    half a = max(aKnob, max(aAct, aRest));
    return half4(accent.rgb * a, a);
}`,
  },
  {
    id: 'equalizer_14',
    label: 'Ecualizador 14 Bandas',
    filename: 'shaders/viz_14.agsl',
    description: 'Espectro reactivo a bass, mid y treble con barras nítidas.',
    code: `uniform float2 size;
uniform float time;
uniform float bass;
uniform float mid;
uniform float treble;
layout(color) uniform half4 accent;

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
    float n = 14.0;
    float i = floor(uv.x * n);
    float t = i / n;
    float lvl = mix(bass, treble, t) * (1.0 - abs(t - 0.5) * 0.75) + mid * 0.35 * (0.5 + 0.5 * sin(time * 3.2 + i));
    float h = clamp(0.12 + lvl * 0.85, 0.08, 1.0);
    float f = fract(uv.x * n);
    float bar = step(1.0 - uv.y, h) * step(0.2, f) * step(f, 0.8);
    return half4(accent.rgb * half(bar * 0.9), half(bar * 0.9));
}`,
  },
  {
    id: 'acrylic_sheen',
    label: 'Reflejo Vinilo / Acrílico',
    filename: 'shaders/acrylic_sheen.agsl',
    description: 'Brillo especular diagonal para estuches de CD o cubiertas acrílicas.',
    code: `uniform float2 size;
uniform float time;
uniform float level;
layout(color) uniform half4 cover;

half4 main(float2 p) {
    float2 uv = p / max(size, float2(1.0));
    float diag = (uv.x * 0.75 + uv.y * 0.55) - 0.62 - 0.08 * sin(time * 0.9);
    float sheen = exp(-diag * diag * 42.0) * (0.28 + 0.14 * level);
    float rim = smoothstep(0.46, 0.5, max(abs(uv.x - 0.5), abs(uv.y - 0.5))) * 0.25;
    float a = clamp(sheen + rim, 0.0, 0.65);
    half3 tint = mix(half3(1.0), cover.rgb, half(0.25));
    return half4(tint * half(a), half(a));
}`,
  },
  {
    id: 'prism_dome',
    label: 'Domo Prisma (Audio)',
    filename: 'shaders/prism_dome.agsl',
    description: 'Domo espectral personalizable reactivo a graves, medios, agudos y ritmo.',
    code: generatePrismDomeAgsl(DEFAULT_PRISM_DOME_CONFIG),
  },
  {
    id: 'particles_drift',
    label: 'Partículas Aleatorias (Fondo)',
    filename: BG_SHADER_FILENAMES.particles_drift,
    description: 'Partículas luminosas aleatorias con pulso configurable a bajos, altos o mixto.',
    code: generateBgShaderAgsl(DEFAULT_BG_SHADER_CONFIGS.particles_drift),
  },
  {
    id: 'bg_spectrum',
    label: 'Espectro Neón (Fondo)',
    filename: BG_SHADER_FILENAMES.bg_spectrum,
    description: 'Barras de ecualizador luminosas al ritmo de graves y agudos.',
    code: generateBgShaderAgsl(DEFAULT_BG_SHADER_CONFIGS.bg_spectrum),
  },
  {
    id: 'sonic_ripples',
    label: 'Anillos Sónicos (Fondo)',
    filename: BG_SHADER_FILENAMES.sonic_ripples,
    description: 'Ondas concéntricas nítidas que se expanden al pulso de la música.',
    code: generateBgShaderAgsl(DEFAULT_BG_SHADER_CONFIGS.sonic_ripples),
  },
  {
    id: 'led_matrix',
    label: 'Matriz LED (Fondo)',
    filename: BG_SHADER_FILENAMES.led_matrix,
    description: 'Cuadrícula de puntos LED rítmicos que parpadean con graves o agudos.',
    code: generateBgShaderAgsl(DEFAULT_BG_SHADER_CONFIGS.led_matrix),
  },
  {
    id: 'radial_beams',
    label: 'Haces de Luz (Fondo)',
    filename: BG_SHADER_FILENAMES.radial_beams,
    description: 'Rayos giratorios estilo escenario que brillan al compás.',
    code: generateBgShaderAgsl(DEFAULT_BG_SHADER_CONFIGS.radial_beams),
  },
  {
    id: 'liquid_waves',
    label: 'Ondas Líquidas (Fondo)',
    filename: BG_SHADER_FILENAMES.liquid_waves,
    description: 'Cintas de neón definidas que ondulan al compás de la música.',
    code: generateBgShaderAgsl(DEFAULT_BG_SHADER_CONFIGS.liquid_waves),
  },
  {
    id: 'silk_waves',
    label: 'Seda Líquida (Fondo)',
    filename: BG_SHADER_FILENAMES.silk_waves,
    description: 'Tres bandas de seda luminosa suave que fluyen al compás de graves y medios.',
    code: generateBgShaderAgsl(DEFAULT_BG_SHADER_CONFIGS.silk_waves),
  },
  {
    id: 'vortex_tunnel',
    label: 'Túnel Neón (Fondo)',
    filename: BG_SHADER_FILENAMES.vortex_tunnel,
    description: 'Túnel espiral infinito 3D con anillos geométricos reactivos al ritmo.',
    code: generateBgShaderAgsl(DEFAULT_BG_SHADER_CONFIGS.vortex_tunnel),
  },
  {
    id: 'kaleidoscope',
    label: 'Caleidoscopio (Fondo)',
    filename: BG_SHADER_FILENAMES.kaleidoscope,
    description: 'Mandala cristalino simétrico de 6 ejes que gira y florece con la música.',
    code: generateBgShaderAgsl(DEFAULT_BG_SHADER_CONFIGS.kaleidoscope),
  },
  {
    id: 'prism_wavy_seek',
    label: 'Onda Prisma (Seekbar)',
    filename: 'shaders/prism_seek.agsl',
    description: 'Seekbar ondulado arcoíris espectral con puntero de aro negro.',
    code: `uniform float2 size;
uniform float time;
uniform float progress;
uniform float density;
uniform float bass;
uniform float playing;

float easeCurve(float s) { return 0.5 - 0.5 * cos(3.14159265 * s); }

float curveAt(float t) {
    if (t < 0.146) return -14.0 * sin(1.5707963 * t / 0.146);
    if (t < 0.399) return mix(-14.0, 8.5, easeCurve((t - 0.146) / 0.253));
    if (t < 0.625) return mix(8.5, -9.0, easeCurve((t - 0.399) / 0.226));
    if (t < 0.868) return mix(-9.0, 12.0, easeCurve((t - 0.625) / 0.243));
    return 12.0 * cos(1.5707963 * (t - 0.868) / 0.132);
}

float3 rampPt(float i) {
    if (i < 0.5) return float3(0.98, 0.38, 0.37);
    if (i < 1.5) return float3(1.00, 0.55, 0.30);
    if (i < 2.5) return float3(1.00, 0.75, 0.42);
    if (i < 3.5) return float3(0.98, 0.88, 0.60);
    if (i < 4.5) return float3(0.76, 0.91, 0.68);
    if (i < 5.5) return float3(0.45, 0.88, 0.80);
    if (i < 6.5) return float3(0.32, 0.74, 0.94);
    if (i < 7.5) return float3(0.22, 0.52, 0.93);
    if (i < 8.5) return float3(0.27, 0.38, 0.88);
    return float3(0.36, 0.34, 0.86);
}

float3 ramp(float x) {
    float f = clamp(x, 0.0, 1.0) * 9.0;
    float fl = floor(f);
    float t = f - fl;
    float t2 = t * t;
    float t3 = t2 * t;
    float w0 = (1.0 - t) * (1.0 - t) * (1.0 - t) / 6.0;
    float w1 = (3.0 * t3 - 6.0 * t2 + 4.0) / 6.0;
    float w2 = (-3.0 * t3 + 3.0 * t2 + 3.0 * t + 1.0) / 6.0;
    float w3 = t3 / 6.0;
    return rampPt(max(fl - 1.0, 0.0)) * w0 + rampPt(fl) * w1
         + rampPt(min(fl + 1.0, 9.0)) * w2 + rampPt(min(fl + 2.0, 9.0)) * w3;
}

half4 main(float2 p) {
    float u = max(size.x / 354.0, max(density * 0.5, 0.5));
    float x = p.x / u;
    float t = clamp((x - 14.0) / 326.0, 0.0, 1.0);
    float breath = 1.0 + 0.08 * clamp(bass, 0.0, 1.0) * clamp(playing, 0.0, 1.0) * sin(time * 2.0);
    float y = size.y * 0.5 + curveAt(t) * breath * u;
    float slope = (curveAt(min(t + 0.004, 1.0)) - curveAt(max(t - 0.004, 0.0))) / (0.008 * 326.0);
    float dist = abs(p.y - y) / sqrt(1.0 + slope * slope);
    float onTrack = step(10.0, x) * step(x, 344.0);
    float knobX = 14.0 + clamp(progress, 0.0, 1.0) * 326.0;
    float3 knobCol = ramp(clamp(progress, 0.0, 1.0));
    float3 lineColor = x <= knobX ? ramp(t) : float3(0.34, 0.34, 0.35);
    float line = (1.0 - smoothstep(1.0 * u, 1.9 * u, dist)) * onTrack;
    float3 rgb = lineColor;
    float alpha = line;
    float2 k = float2(knobX * u, size.y * 0.5 + curveAt((knobX - 14.0) / 326.0) * breath * u);
    float d = distance(p, k);
    float outer = 1.0 - smoothstep(6.2 * u, 7.0 * u, d);
    float inner = 1.0 - smoothstep(4.0 * u, 4.8 * u, d);
    rgb = mix(rgb * alpha, knobCol, outer);
    alpha = mix(alpha, 1.0, outer);
    rgb = mix(rgb, float3(0.0), inner);
    alpha = mix(alpha, 1.0, inner);
    return half4(half3(min(rgb, float3(alpha))), half(clamp(alpha, 0.0, 1.0)));
}`,
  },
  {
    id: 'prism_wavy_mono',
    label: 'Onda Monocroma (Seekbar)',
    filename: 'shaders/prism_seek_mono.agsl',
    description: 'Curva sinusoidal blanca minimalista con puntero hueco.',
    code: `uniform float2 size;
uniform float progress;
uniform float density;

float easeCurve(float s) { return 0.5 - 0.5 * cos(3.14159265 * s); }

float curveAt(float t) {
    if (t < 0.146) return -14.0 * sin(1.5707963 * t / 0.146);
    if (t < 0.399) return mix(-14.0, 8.5, easeCurve((t - 0.146) / 0.253));
    if (t < 0.625) return mix(8.5, -9.0, easeCurve((t - 0.399) / 0.226));
    if (t < 0.868) return mix(-9.0, 12.0, easeCurve((t - 0.625) / 0.243));
    return 12.0 * cos(1.5707963 * (t - 0.868) / 0.132);
}

half4 main(float2 p) {
    float u = max(size.x / 354.0, max(density * 0.5, 0.5));
    float x = p.x / u;
    float t = clamp((x - 14.0) / 326.0, 0.0, 1.0);
    float y = size.y * 0.5 + curveAt(t) * u;
    float slope = (curveAt(min(t + 0.004, 1.0)) - curveAt(max(t - 0.004, 0.0))) / (0.008 * 326.0);
    float dist = abs(p.y - y) / sqrt(1.0 + slope * slope);
    float onTrack = step(10.0, x) * step(x, 344.0);
    float knobX = 14.0 + clamp(progress, 0.0, 1.0) * 326.0;
    float3 lineColor = x <= knobX ? float3(1.0, 1.0, 1.0) : float3(0.34, 0.34, 0.35);
    float line = (1.0 - smoothstep(1.0 * u, 1.9 * u, dist)) * onTrack;
    float2 k = float2(knobX * u, size.y * 0.5 + curveAt((knobX - 14.0) / 326.0) * u);
    float d = distance(p, k);
    float outer = 1.0 - smoothstep(6.2 * u, 7.0 * u, d);
    float inner = 1.0 - smoothstep(4.0 * u, 4.8 * u, d);
    float3 rgb = mix(lineColor * line, float3(1.0), outer);
    float alpha = mix(line, 1.0, outer);
    rgb = mix(rgb, float3(0.0), inner);
    alpha = mix(alpha, 1.0, inner);
    return half4(half3(min(rgb, float3(alpha))), half(clamp(alpha, 0.0, 1.0)));
}`,
  },
  {
    id: 'moonrise_boot',
    label: 'Moonrise Intro (Arranque CRT)',
    filename: 'shaders/boot.agsl',
    description: 'Apertura CRT nocturna con haz horizontal, luna creciente y estrellas titilantes.',
    code: DEFAULT_MOONRISE_BOOT_AGSL,
  },
];

export const PRISM_RAINBOW_COLORS = ['#FA6160', '#FFBF6B', '#73E0CC', '#3885ED'];

export const LYRICS_AGSL_PRESETS: Array<{
  id: string;
  label: string;
  filename: string;
  description: string;
  code: string;
}> = [
  {
    id: 'lyrics_prism_blob',
    label: 'Arcoíris Prisma',
    filename: 'shaders/lyrics_blob.agsl',
    description: 'Barrido karaoke multicolor (coral → oro → menta → azul).',
    code: `uniform float2 size;
uniform float lineProgress;

float3 rampPt(float i) {
    if (i < 0.5) return float3(0.98, 0.38, 0.37);
    if (i < 1.5) return float3(1.00, 0.55, 0.30);
    if (i < 2.5) return float3(1.00, 0.75, 0.42);
    if (i < 3.5) return float3(0.98, 0.88, 0.60);
    if (i < 4.5) return float3(0.76, 0.91, 0.68);
    if (i < 5.5) return float3(0.45, 0.88, 0.80);
    if (i < 6.5) return float3(0.32, 0.74, 0.94);
    if (i < 7.5) return float3(0.22, 0.52, 0.93);
    if (i < 8.5) return float3(0.27, 0.38, 0.88);
    return float3(0.36, 0.34, 0.86);
}

float3 ramp(float x) {
    float f = clamp(x, 0.0, 1.0) * 9.0;
    float fl = floor(f);
    float t = f - fl;
    float t2 = t * t;
    float t3 = t2 * t;
    float w0 = (1.0 - t) * (1.0 - t) * (1.0 - t) / 6.0;
    float w1 = (3.0 * t3 - 6.0 * t2 + 4.0) / 6.0;
    float w2 = (-3.0 * t3 + 3.0 * t2 + 3.0 * t + 1.0) / 6.0;
    float w3 = t3 / 6.0;
    return rampPt(max(fl - 1.0, 0.0)) * w0 + rampPt(fl) * w1
         + rampPt(min(fl + 1.0, 9.0)) * w2 + rampPt(min(fl + 2.0, 9.0)) * w3;
}

const float FONT_PX = 22.0 * 2.77;
const float FIRST_ROW_SHARE = 0.60;

half4 main(float2 p) {
    float x = clamp(p.x / max(size.x, 1.0), 0.0, 1.0);
    float3 c = ramp(x);
    float prog = lineProgress;
    if (size.y > 1.8 * FONT_PX) {
        float row = step(0.5, p.y / max(size.y, 1.0));
        float firstDone = clamp(prog / FIRST_ROW_SHARE, 0.0, 1.0);
        float secondDone = clamp((prog - FIRST_ROW_SHARE) / (1.0 - FIRST_ROW_SHARE), 0.0, 1.0);
        prog = mix(firstDone, secondDone, row);
    }
    float sung = smoothstep(x - 0.02, x + 0.02, prog);
    float3 col = mix(float3(1.0), c, sung);
    return half4(half3(col), 1.0);
}`,
  },
  {
    id: 'lyrics_prism_random',
    label: 'Color por Línea',
    filename: 'shaders/lyrics_random.agsl',
    description: 'Asigna un color distinto y vibrante a cada línea usando el uniform line.',
    code: `uniform float2 size;
uniform float lineProgress;
uniform float line;

float3 palette(float i) {
    if (i < 0.5) return float3(1.00, 0.18, 0.23);
    if (i < 1.5) return float3(0.91, 0.10, 0.35);
    if (i < 2.5) return float3(1.00, 0.18, 0.58);
    if (i < 3.5) return float3(0.88, 0.25, 0.98);
    if (i < 4.5) return float3(0.64, 0.36, 1.00);
    if (i < 5.5) return float3(0.18, 0.48, 1.00);
    if (i < 6.5) return float3(0.16, 0.71, 0.96);
    if (i < 7.5) return float3(0.18, 0.90, 1.00);
    if (i < 8.5) return float3(0.12, 0.84, 0.42);
    if (i < 9.5) return float3(0.56, 0.90, 0.25);
    if (i < 10.5) return float3(1.00, 0.96, 0.31);
    return float3(1.00, 0.54, 0.12);
}

const float FONT_PX = 22.0 * 2.77;
const float FIRST_ROW_SHARE = 0.60;

half4 main(float2 p) {
    float x = clamp(p.x / max(size.x, 1.0), 0.0, 1.0);
    float h = fract(floor(line) * 0.6180339887 + 0.37);
    float3 c = palette(floor(h * 12.0));
    float prog = lineProgress;
    if (size.y > 1.8 * FONT_PX) {
        float row = step(0.5, p.y / max(size.y, 1.0));
        float firstDone = clamp(prog / FIRST_ROW_SHARE, 0.0, 1.0);
        float secondDone = clamp((prog - FIRST_ROW_SHARE) / (1.0 - FIRST_ROW_SHARE), 0.0, 1.0);
        prog = mix(firstDone, secondDone, row);
    }
    float sung = smoothstep(x - 0.02, x + 0.02, prog);
    float3 col = mix(float3(1.0), c, sung);
    return half4(half3(col), 1.0);
}`,
  },
  {
    id: 'lyrics_accent_sweep',
    label: 'Acento Karaoke',
    filename: 'shaders/lyrics_accent.agsl',
    description: 'Barrido suave desde color del texto hacia el color acento de la carátula.',
    code: `uniform float2 size;
uniform float lineProgress;
layout(color) uniform half4 accent;
layout(color) uniform half4 ink;

half4 main(float2 p) {
    float x = clamp(p.x / max(size.x, 1.0), 0.0, 1.0);
    float sung = smoothstep(x - 0.03, x + 0.03, lineProgress);
    half3 col = mix(ink.rgb, accent.rgb, half(sung));
    return half4(col, 1.0);
}`,
  },
];

export const DEMO_TRACKS: DemoTrack[] = [
  {
    id: 'track-1',
    title: 'Midnight Telemetry',
    artist: 'Klara Vance, Solen',
    album: 'Glass Prism',
    duration: 214,
    coverColors: ['#1D2B64', '#F8CDDA', '#0F172A'],
    accent: '#38BDF8',
    codec: 'FLAC',
    khz: '96.0',
    kbps: '2480',
    bits: '24',
    sizeMb: '41.2',
    about: 'Recorded live in Stockholm with modular analog synths and spatial tape delays.',
    genres: 'Electronic · Ambient',
    year: '2026',
    lyrics: [
      { time: 0, text: 'Static hums across the open bay', words: ['Static', 'hums', 'across', 'the', 'open', 'bay'] },
      { time: 6, text: 'Neon reflections bend inside the glass', words: ['Neon', 'reflections', 'bend', 'inside', 'the', 'glass'] },
      { time: 12, text: 'Every frequency aligns in time', words: ['Every', 'frequency', 'aligns', 'in', 'time'] },
      { time: 18, text: 'Hold the signal till the morning light', words: ['Hold', 'the', 'signal', 'till', 'the', 'morning', 'light'] },
    ],
  },
  {
    id: 'track-2',
    title: 'Velvet Analog',
    artist: 'Noa Sato',
    album: 'Osaka Rain Sessions',
    duration: 186,
    coverColors: ['#2C1654', '#FF5FD2', '#0A0914'],
    accent: '#FF5FD2',
    codec: 'ALAC',
    khz: '48.0',
    kbps: '1411',
    bits: '16',
    sizeMb: '26.8',
    about: 'Late night city-pop basslines layered with warm Rhodes chords and rain textures.',
    genres: 'Synth Pop · Nu-Disco',
    year: '2025',
    lyrics: [
      { time: 0, text: 'Raindrops tracing lines on Tokyo glass', words: ['Raindrops', 'tracing', 'lines', 'on', 'Tokyo', 'glass'] },
      { time: 5, text: 'Spinning forty-five beneath the glow', words: ['Spinning', 'forty-five', 'beneath', 'the', 'glow'] },
      { time: 11, text: 'Let the low end carry us away', words: ['Let', 'the', 'low', 'end', 'carry', 'us', 'away'] },
      { time: 17, text: 'Tape saturation fading into gold', words: ['Tape', 'saturation', 'fading', 'into', 'gold'] },
    ],
  },
  {
    id: 'track-3',
    title: 'Monochrome Drift',
    artist: 'Erik Lindqvist',
    album: 'Nordic Minimal',
    duration: 242,
    coverColors: ['#0F2027', '#2C5364', '#0B0D11'],
    accent: '#34D399',
    codec: 'OPUS',
    khz: '48.0',
    kbps: '320',
    bits: '16',
    sizeMb: '9.4',
    about: 'Minimalist acoustic piano treated through granular pitch resonators.',
    genres: 'Minimal · Neo-Classical',
    year: '2026',
    lyrics: [
      { time: 0, text: 'Silent snow settles on the keys', words: ['Silent', 'snow', 'settles', 'on', 'the', 'keys'] },
      { time: 6, text: 'Echoes linger in the cedar room', words: ['Echoes', 'linger', 'in', 'the', 'cedar', 'room'] },
      { time: 12, text: 'Breathing space between each falling note', words: ['Breathing', 'space', 'between', 'each', 'falling', 'note'] },
      { time: 18, text: 'Stillness holds the rhythm of the dark', words: ['Stillness', 'holds', 'the', 'rhythm', 'of', 'the', 'dark'] },
    ],
  },
];

export function createBaseLayer(partial: Partial<LayerNode> & Pick<LayerNode, 'id' | 'name' | 'type'>): LayerNode {
  return {
    visible: true,
    locked: false,
    x: 24,
    y: 100,
    width: 342,
    height: 60,
    rotate: 0,
    scale: 1,
    opacity: 1,
    originX: 0.5,
    originY: 0.5,
    blendMode: 'source-over',
    corner: 18,
    when: '',
    animate: '',
    animateClock: 'time',
    animateSpeed: 1,
    animateAmount: 1,
    animateRun: 'playing',
    enter: '',
    part: '',
    filters: { ...DEFAULT_FILTERS },
    props: {},
    ...partial,
  };
}

export function createSeparatedControlButtons(opts: {
  prefix: string;
  x: number;
  y: number;
  width: number;
  height: number;
  controlsStyle: 'circles' | 'plain';
  playSize?: number;
  color?: string;
  playColor?: string;
  sideFillColor?: string;
  iconColor?: string;
  playIconColor?: string;
  glassFrost?: number;
  strokeWidth?: number;
  strokeColor?: string;
  clickAnimation?: LayerNode['clickAnimation'];
}): LayerNode[] {
  const isCircle = opts.controlsStyle !== 'plain';
  const playSz = Math.max(32, Math.min(84, Math.round(opts.playSize ?? 54)));
  const sideSz = Math.max(28, Math.min(72, Math.round(playSz * 0.78)));
  const totalBtnW = sideSz * 2 + playSz;
  const gap = Math.max(8, Math.min(28, Math.round((opts.width - totalBtnW) / 2)));
  const span = totalBtnW + gap * 2;
  let cursorX = Math.round(opts.x + (opts.width - span) / 2);
  const centerY = opts.y + opts.height / 2;

  const baseFill = isCircle ? opts.color || '#26FFFFFF' : '#00000000';
  const playFill = isCircle ? opts.playColor || opts.color || '#38FFFFFF' : '#00000000';
  const sideFill = isCircle ? opts.sideFillColor ?? baseFill : '#00000000';

  const defs: Array<{
    action: 'previous' | 'playPause' | 'next';
    name: string;
    size: number;
    fill: string;
    icon: string;
  }> = [
    {
      action: 'previous',
      name: 'Botón Anterior',
      size: sideSz,
      fill: sideFill,
      icon: opts.iconColor || 'ink',
    },
    {
      action: 'playPause',
      name: 'Botón Play / Pausa',
      size: playSz,
      fill: playFill,
      icon: opts.playIconColor || opts.iconColor || 'ink',
    },
    {
      action: 'next',
      name: 'Botón Siguiente',
      size: sideSz,
      fill: sideFill,
      icon: opts.iconColor || 'ink',
    },
  ];

  return defs.map((d) => {
    const bx = cursorX;
    const by = Math.round(centerY - d.size / 2);
    cursorX += d.size + gap;
    const hasSideCircle = isCircle && d.fill !== '#00000000';
    return createBaseLayer({
      id: `${opts.prefix}-${d.action}`,
      name: d.name,
      type: 'button',
      x: bx,
      y: by,
      width: d.size,
      height: d.size,
      corner: Math.round(d.size / 2),
      ...(opts.clickAnimation ? { clickAnimation: opts.clickAnimation } : {}),
      filters: {
        ...DEFAULT_FILTERS,
        ...(hasSideCircle && opts.glassFrost ? { glassFrost: opts.glassFrost } : {}),
      },
      props: {
        callerType: 'action',
        action: d.action,
        buttonKind: 'icon',
        color: d.icon,
        fillColor: d.fill,
        ...(hasSideCircle && opts.strokeWidth
          ? {
              strokeWidth: opts.strokeWidth,
              strokeColor: opts.strokeColor || '#2EFFFFFF',
            }
          : { strokeWidth: 0 }),
      },
    });
  });
}

function createSeparatedBottomBarButtons(opts: {
  prefix: string;
  x: number;
  y: number;
  width: number;
  height: number;
  corner?: number;
  gap?: number;
  color?: string;
  fillColor?: string;
  strokeWidth?: number;
  strokeColor?: string;
  glassFrost?: number;
  fontSize?: number;
}): LayerNode[] {
  const gap = opts.gap ?? 10;
  const eachW = Math.max(60, Math.round((opts.width - gap) / 2));
  const rightX = opts.x + opts.width - eachW;
  const corner = opts.corner ?? Math.round(opts.height / 2);
  const fillColor = opts.fillColor || '#22FFFFFF';
  const strokeWidth = opts.strokeWidth ?? 1;
  const strokeColor = opts.strokeColor || '#28FFFFFF';
  const color = opts.color || 'ink';
  const fontSize = opts.fontSize ?? 13;
  const glassFrost = opts.glassFrost ?? 0;

  return [
    createBaseLayer({
      id: `${opts.prefix}-lyrics-btn`,
      name: 'Botón Letras',
      type: 'button',
      x: opts.x,
      y: opts.y,
      width: eachW,
      height: opts.height,
      corner,
      filters: {
        ...DEFAULT_FILTERS,
        ...(glassFrost > 0 ? { glassFrost } : {}),
      },
      props: {
        buttonKind: 'icon',
        callerType: 'action',
        action: 'lyrics',
        text: 'Letras',
        fontSize,
        color,
        fillColor,
        strokeWidth,
        strokeColor,
      },
    }),
    createBaseLayer({
      id: `${opts.prefix}-queue-btn`,
      name: 'Botón Cola',
      type: 'button',
      x: rightX,
      y: opts.y,
      width: eachW,
      height: opts.height,
      corner,
      filters: {
        ...DEFAULT_FILTERS,
        ...(glassFrost > 0 ? { glassFrost } : {}),
      },
      props: {
        buttonKind: 'icon',
        callerType: 'action',
        action: 'queue',
        text: 'Cola',
        fontSize,
        color,
        fillColor,
        strokeWidth,
        strokeColor,
      },
    }),
  ];
}

export const PRESET_PROJECTS: Record<string, () => MochyProject> = {
  neonNight: () => ({
    id: 'neon-night-studio',
    name: 'Neon Night Studio',
    version: '1.0.0',
    description: 'Panel de cristal esmerilado con shader Aurora, portada reactiva al grave y corazón con estado @liked.',
    author: 'Mochy Designer',
    fontScope: 'player',
    designWidth: 390,
    designHeight: 800,
    playerName: 'Neon Night',
    playerDim: 0.25,
    playerPadding: 22,
    playerAlign: 'center',
    playerScroll: false,
    playerHandle: true,
    menuLayout: 'grid',
    menuSide: 'end',
    menuStyle: { ...DEFAULT_MENU_STYLE(), layout: 'grid', columns: 2, activeFill: '#FF5FD2' },
    menuItems: DEFAULT_MENU_ITEMS(),
    sheetStyle: DEFAULT_SHEET_STYLE(),
    mini: {
      ...DEFAULT_MINI_CONFIG({ enabled: true, showLike: true, showNext: true }),
      background: [{ id: 'nn-mini-bg', type: 'gradient', colors: ['#33FF5FD2', '#2614161D'], opacity: 1 }],
    },
    sheets: DEFAULT_SHEETS_CONFIG(),
    lyricsPage: DEFAULT_LYRICS_PAGE(),
    queuePage: DEFAULT_QUEUE_PAGE(),
    theme: DEFAULT_THEME_CONFIG(),
    badgeTag: 'Apariencia',
    backgrounds: [
      {
        id: 'bg-1',
        type: 'shader',
        shaderFile: 'shaders/aurora.agsl',
        shaderCode: DEFAULT_AURORA_AGSL,
        dim: 0.15,
        opacity: 1,
      },
      {
        id: 'bg-2',
        type: 'blurredCover',
        opacity: 0.35,
      },
    ],
    layers: [
      createBaseLayer({
        id: 'layer-bg-glow',
        name: 'Cover Glow Aura',
        type: 'cover',
        x: 35,
        y: 72,
        width: 320,
        height: 320,
        opacity: 0.72,
        scale: 1.08,
        corner: 40,
        animate: 'beat',
        animateClock: 'bass',
        filters: { ...DEFAULT_FILTERS, blur: 36 },
        props: { coverShape: 'rounded', coverShadow: false },
      }),
      createBaseLayer({
        id: 'layer-cover',
        name: 'Album Cover',
        type: 'cover',
        x: 45,
        y: 80,
        width: 300,
        height: 300,
        corner: 28,
        part: 'cover',
        animate: 'beat',
        animateClock: 'bass',
        enter: 'zoom',
        enterOnSong: true,
        enterDuration: 520,
        pausedStateScale: 0.88,
        pausedStateOpacity: 0.85,
        states: [{ when: '@paused', scale: 0.88, opacity: 0.85 }],
        stateTransition: 'spring',
        props: { coverShape: 'rounded', coverShadow: true, media: ['animated'] },
      }),
      createBaseLayer({
        id: 'layer-panel',
        name: 'Glass Control Panel',
        type: 'box',
        x: 22,
        y: 416,
        width: 346,
        height: 306,
        corner: 30,
        part: 'controls',
        filters: { ...DEFAULT_FILTERS, glassFrost: 28 },
        props: {
          fillColor: '#22FFFFFF',
          strokeWidth: 1,
          strokeColor: '#38FFFFFF',
        },
      }),
      createBaseLayer({
        id: 'layer-title',
        name: 'Song Title',
        type: 'title',
        x: 44,
        y: 438,
        width: 260,
        height: 34,
        enter: 'rise',
        enterOnSong: true,
        enterDuration: 450,
        props: { fontSize: 23, fontWeight: 'bold', color: 'ink', align: 'start', lines: 1 },
      }),
      createBaseLayer({
        id: 'layer-artist',
        name: 'Artist Name',
        type: 'artist',
        x: 44,
        y: 474,
        width: 260,
        height: 24,
        enter: 'rise',
        enterOnSong: true,
        enterDuration: 480,
        enterDelay: 80,
        props: { fontSize: 15, fontWeight: 'medium', color: 'inkSoft', align: 'start', lines: 1 },
      }),
      createBaseLayer({
        id: 'layer-like-btn',
        name: 'Botón Me Gusta',
        type: 'button',
        x: 312,
        y: 442,
        width: 36,
        height: 36,
        corner: 18,
        clickAnimation: 'bounce',
        clickDuration: 520,
        clickScale: 1.25,
        clickEasing: 'back',
        eventAnimations: {
          like: { preset: 'bounce', duration: 520, scale: 1.28, easing: 'back' },
        },
        states: [{ when: '!@liked', opacity: 0.25, scale: 0.85 }],
        stateTransition: 'spring',
        props: {
          callerType: 'action',
          action: 'like',
          buttonKind: 'svg',
          svgPathD: 'M12 21s-7-4.4-9.5-9C.9 8.6 3 5 6.5 5c2 0 3.5 1.2 5.5 3.2C14 6.2 15.5 5 17.5 5 21 5 23.1 8.6 21.5 12 19 16.6 12 21 12 21z',
          viewBox: '0 0 24 24',
          color: 'accent',
          fillColor: '#00000000',
          strokeWidth: 0,
        },
      }),
      createBaseLayer({
        id: 'layer-viz',
        name: 'Audio Visualizer',
        type: 'visualizer',
        x: 44,
        y: 510,
        width: 302,
        height: 44,
        when: 'show_viz',
        props: { vizStyle: 'bars', vizCount: 28, color: 'accent', vizFill: 0.65, vizRound: true },
      }),
      createBaseLayer({
        id: 'layer-progress',
        name: 'Progress Seek Bar',
        type: 'progress',
        x: 44,
        y: 568,
        width: 302,
        height: 36,
        props: { barStyle: 'pill', color: 'accent', trackColor: '#33FFFFFF', showTimes: true },
      }),
      ...createSeparatedControlButtons({
        prefix: 'layer-ctrl',
        x: 65,
        y: 620,
        width: 260,
        height: 64,
        controlsStyle: 'circles',
        playSize: 54,
        color: '#26FFFFFF',
        playColor: '#38FFFFFF',
        iconColor: 'ink',
      }),
      createBaseLayer({
        id: 'layer-codec',
        name: 'Format Badge Text',
        type: 'text',
        x: 44,
        y: 696,
        width: 302,
        height: 20,
        opacity: 0.85,
        props: {
          text: '{codec} · {khz} kHz · {bits}-bit · {device}',
          fontSize: 11,
          fontWeight: 'semibold',
          color: 'inkSoft',
          align: 'center',
          upper: true,
        },
      }),
      ...createSeparatedBottomBarButtons({
        prefix: 'nn-bottom',
        x: 22,
        y: 736,
        width: 346,
        height: 48,
        corner: 22,
        color: 'ink',
        fillColor: '#22FFFFFF',
        glassFrost: 16,
        strokeWidth: 1,
        strokeColor: '#28FFFFFF',
      }),
    ],
    look: {
      playerStyle: 'MODULE',
      bottomBar: 'MODULE',
      homeStyle: 'MOCHYY',
      playlistStyle: 'FLOW',
      accentColor: '#FF5FD2',
      dynamicTheme: false,
      pureBlack: false,
      thumbnailCornerRadius: 22,
      lyricsMotionStyle: 'MOTION',
      blur: true,
      blurQuality: 'HIGH',
      blurStrengthPx: 28,
      enableProgressiveBlur: true,
      elementBlur: true,
    },
    glass: {
      enabled: true,
      shaderFile: 'shaders/glass.agsl',
      shaderCode: DEFAULT_LIQUID_GLASS_AGSL,
      blur: 7,
      margin: 22,
      outline: true,
      shadow: true,
      uniforms: {
        tintAlpha: 0.42,
        bevel: 18,
        strength: 14,
        spread: 0.06,
        saturation: 1.35,
        rimAlpha: 0.55,
        sheen: 0.1,
      },
      fallbackTint: '#C412141E',
      fallbackRim: '#44FFFFFF',
      fallbackSheen: 0.14,
    },
    bar: {
      enabled: true,
      height: 60,
      side: 20,
      corner: 24,
      glass: true,
      fill: '#24141824',
      labels: 'selected',
      indicatorType: 'pill',
      indicatorColor: '#33FFFFFF',
      activeColor: 'accent',
      inactiveColor: '#99FFFFFF',
      tabs: [
        { tab: 'home', label: 'Home' },
        { tab: 'search', label: 'Search' },
        { tab: 'library', label: 'Library' },
        { tab: 'settings', label: 'Settings' },
      ],
    },
    floating: {
      enabled: false,
      useCoverAuto: false,
      bubbleColors: ['#CC161024', '#CC241538'],
      gradient: 'diagonal',
      ink: '#FFFFFF',
      waiting: '#99FFFFFF',
      soft: '#AAFFFFFF',
      progressColor: 'accent',
      trackColor: '#33FFFFFF',
      corner: 24,
      tail: false,
      border: 1,
      borderColor: '#33FFFFFF',
      coverShape: 'rounded',
      coverCorner: 10,
      opacity: 0.94,
      blur: 24,
      fontSize: 15,
      weight: 'semibold',
      shadow: true,
      widthScale: 1,
    },
    settings: [
      {
        key: 'color_acento',
        label: 'Color de acento',
        type: 'select',
        defaultValue: 'rosa',
        description: 'Cambia el color principal de acento en Mochy.',
        inCustomise: true,
        options: [
          { value: 'rosa', label: 'Rosa neón', look: { accentColor: '#FF5FD2' } },
          { value: 'azul', label: 'Azul', look: { accentColor: '#2680EB' } },
          { value: 'verde', label: 'Esmeralda', look: { accentColor: '#34D399' } },
          { value: 'morado', label: 'Violeta', look: { accentColor: '#A855F7' } },
          { value: 'ambar', label: 'Ámbar', look: { accentColor: '#F59E0B' } },
        ],
      },
      {
        key: 'show_viz',
        label: 'Mostrar visualizador',
        type: 'toggle',
        defaultValue: 'true',
        inCustomise: true,
      },
      {
        key: 'oled_negro',
        label: 'Fondo negro puro (AMOLED)',
        type: 'toggle',
        defaultValue: 'false',
        description: 'Activa fondo negro puro para pantallas OLED.',
        inCustomise: true,
        look: { pureBlack: 'true' },
      },
    ],
    customShaders: [],
  }),

  liquidGlass: () => ({
    id: 'liquid-glass',
    name: 'Liquid Glass',
    version: '1.0.0',
    description: 'Lente líquida AGSL en barra flotante y reproductor limpio con refracción cromática y fallback Android 7–9.',
    author: 'Mochy Designer',
    fontScope: 'player',
    designWidth: 390,
    designHeight: 800,
    playerName: 'Liquid Glass',
    playerDim: 0.22,
    playerPadding: 22,
    playerAlign: 'center',
    playerScroll: false,
    playerHandle: true,
    menuLayout: 'pill',
    menuSide: 'end',
    menuStyle: {
      ...DEFAULT_MENU_STYLE(),
      layout: 'pill',
      fill: '#B8141824',
      activeFill: '#38BDF8',
      glass: 32,
      corner: 24,
    },
    menuItems: DEFAULT_MENU_ITEMS(),
    sheetStyle: {
      ...DEFAULT_SHEET_STYLE(),
      enabled: true,
      surface: '#E6141824',
      corner: 30,
      glass: 28,
    },
    mini: {
      ...DEFAULT_MINI_CONFIG({ enabled: true, showLike: true, showNext: true }),
      background: [{ id: 'lg-mini-bg', type: 'color', color: '#33141824', opacity: 1 }],
    },
    sheets: DEFAULT_SHEETS_CONFIG(),
    lyricsPage: DEFAULT_LYRICS_PAGE(),
    queuePage: DEFAULT_QUEUE_PAGE(),
    theme: DEFAULT_THEME_CONFIG(),
    badgeTag: 'Liquid Glass',
    backgrounds: [
      { id: 'bg-1', type: 'liveCover', opacity: 0.85, media: ['auto'] },
      { id: 'bg-2', type: 'blurredCover', opacity: 0.45 },
    ],
    layers: [
      createBaseLayer({
        id: 'lg-cover',
        name: 'Glass Cover',
        type: 'cover',
        x: 42,
        y: 72,
        width: 306,
        height: 306,
        corner: 32,
        part: 'cover',
        enter: 'zoom',
        enterOnSong: true,
        enterDuration: 460,
        states: [{ when: '@paused', scale: 0.92, opacity: 0.9 }],
        stateTransition: 'spring',
        props: { coverShape: 'rounded', coverShadow: true, media: ['animated'] },
      }),
      createBaseLayer({
        id: 'lg-box',
        name: 'Liquid Glass Deck',
        type: 'box',
        x: 20,
        y: 404,
        width: 350,
        height: 312,
        corner: 34,
        part: 'controls',
        filters: {
          ...DEFAULT_FILTERS,
          glassFrost: 36,
          progressiveBlur: 'topToBottom',
          progressiveBlurRadius: 24,
          glassRamp: 0.72,
          glassTint: '#24FFFFFF',
        },
        props: {
          fillColor: '#1EFFFFFF',
          strokeWidth: 1,
          strokeColor: '#48FFFFFF',
        },
      }),
      createBaseLayer({
        id: 'lg-title',
        name: 'Track Title',
        type: 'title',
        x: 42,
        y: 430,
        width: 262,
        height: 34,
        props: { fontSize: 22, fontWeight: 'bold', color: 'ink', align: 'start', lines: 1 },
      }),
      createBaseLayer({
        id: 'lg-artist',
        name: 'Track Artist',
        type: 'artist',
        x: 42,
        y: 466,
        width: 262,
        height: 22,
        props: { fontSize: 15, fontWeight: 'medium', color: 'inkSoft', align: 'start', lines: 1 },
      }),
      createBaseLayer({
        id: 'lg-like',
        name: 'Me Gusta',
        type: 'button',
        x: 312,
        y: 436,
        width: 36,
        height: 36,
        corner: 18,
        clickAnimation: 'pop',
        states: [{ when: '!@liked', opacity: 0.3, scale: 0.88 }],
        props: {
          callerType: 'action',
          action: 'like',
          buttonKind: 'svg',
          svgPathD: 'M12 21s-7-4.4-9.5-9C.9 8.6 3 5 6.5 5c2 0 3.5 1.2 5.5 3.2C14 6.2 15.5 5 17.5 5 21 5 23.1 8.6 21.5 12 19 16.6 12 21 12 21z',
          viewBox: '0 0 24 24',
          color: 'accent',
          fillColor: '#00000000',
          strokeWidth: 0,
        },
      }),
      createBaseLayer({
        id: 'lg-progress',
        name: 'Seek Bar',
        type: 'progress',
        x: 42,
        y: 516,
        width: 306,
        height: 36,
        props: { barStyle: 'pill', color: 'ink', trackColor: '#36FFFFFF', showTimes: true },
      }),
      ...createSeparatedControlButtons({
        prefix: 'lg-ctrl',
        x: 65,
        y: 576,
        width: 260,
        height: 66,
        controlsStyle: 'circles',
        playSize: 56,
        color: '#2CFFFFFF',
        playColor: '#3EFFFFFF',
        iconColor: 'ink',
        glassFrost: 12,
        strokeWidth: 1,
        strokeColor: '#33FFFFFF',
      }),
      createBaseLayer({
        id: 'lg-volume',
        name: 'Volume Bar',
        type: 'volume',
        x: 42,
        y: 660,
        width: 306,
        height: 32,
        when: 'showVolume',
        props: { barStyle: 'pill', color: 'ink', trackColor: '#2EFFFFFF', volumeIcons: true },
      }),
      ...createSeparatedBottomBarButtons({
        prefix: 'lg-bottom',
        x: 20,
        y: 732,
        width: 350,
        height: 50,
        corner: 26,
        color: 'ink',
        fillColor: '#24FFFFFF',
        glassFrost: 18,
        strokeWidth: 1,
        strokeColor: '#30FFFFFF',
      }),
    ],
    look: {
      playerStyle: 'MODULE',
      bottomBar: 'FROSTED',
      homeStyle: 'MOCHYY',
      playlistStyle: 'FLOW',
      accentColor: '#38BDF8',
      dynamicTheme: true,
      pureBlack: false,
      thumbnailCornerRadius: 22,
      lyricsMotionStyle: 'MOTION',
      blur: true,
      blurQuality: 'HIGH',
      blurStrengthPx: 30,
      enableProgressiveBlur: true,
      elementBlur: true,
    },
    glass: {
      enabled: true,
      shaderFile: 'shaders/glass.agsl',
      shaderCode: DEFAULT_LIQUID_GLASS_AGSL,
      blur: 8,
      margin: 20,
      outline: true,
      shadow: true,
      uniforms: {
        tintAlpha: 0.34,
        bevel: 22,
        strength: 18,
        spread: 0.08,
        saturation: 1.45,
        rimAlpha: 0.65,
        sheen: 0.14,
      },
      fallbackTint: '#C8141824',
      fallbackRim: '#55FFFFFF',
      fallbackSheen: 0.16,
    },
    bar: {
      enabled: true,
      height: 58,
      side: 20,
      corner: 29,
      glass: true,
      fill: '#20FFFFFF',
      labels: 'selected',
      indicatorType: 'pill',
      indicatorColor: '#38FFFFFF',
      activeColor: 'ink',
      inactiveColor: '#99FFFFFF',
      tabs: [
        { tab: 'home', label: 'Home' },
        { tab: 'search', label: 'Search' },
        { tab: 'library', label: 'Library' },
        { tab: 'settings', label: 'Settings' },
      ],
    },
    floating: {
      enabled: false,
      useCoverAuto: false,
      bubbleColors: ['#B8141824', '#B8232B3D'],
      gradient: 'diagonal',
      ink: '#FFFFFF',
      waiting: '#99FFFFFF',
      soft: '#AAFFFFFF',
      progressColor: 'accent',
      trackColor: '#33FFFFFF',
      corner: 28,
      tail: false,
      border: 1,
      borderColor: '#48FFFFFF',
      coverShape: 'rounded',
      coverCorner: 12,
      opacity: 0.94,
      blur: 28,
      fontSize: 15,
      weight: 'semibold',
      shadow: true,
      widthScale: 1,
    },
    settings: [
      {
        key: 'glassMode',
        label: 'Modo de cristal',
        type: 'select',
        defaultValue: 'liquid',
        inCustomise: true,
        options: [
          { value: 'clear', label: 'Claro', glass: { blur: 2.5, uniforms: { tintAlpha: 0.16 } } },
          { value: 'liquid', label: 'Líquido', glass: { blur: 7, uniforms: { tintAlpha: 0.42 } } },
          { value: 'frost', label: 'Esmerilado', look: { bottomBar: 'FROSTED' } },
        ],
      },
      { key: 'showVolume', label: 'Mostrar barra de volumen', type: 'toggle', defaultValue: 'true', inCustomise: true },
    ],
    customShaders: [],
  }),

  retroCrt: () => ({
    id: 'retro-crt',
    name: 'RetroCRT 128K',
    version: '1.0.0',
    description: 'Tema completo CRT fósforo verde menta sobre negro puro, bordes cuadrados, letras en terminal y arranque BIOS.',
    author: 'Mochy Designer',
    fontScope: 'app',
    designWidth: 390,
    designHeight: 800,
    playerName: 'RetroCRT',
    playerDim: 0,
    playerPadding: 18,
    playerAlign: 'center',
    playerScroll: false,
    playerHandle: false,
    menuLayout: 'stack',
    menuSide: 'end',
    menuStyle: {
      ...DEFAULT_MENU_STYLE(),
      layout: 'stack',
      fill: '#FF000000',
      activeFill: '#7ADFA0',
      ink: '#7ADFA0',
      labelColor: '#7ADFA0',
      labelFill: '#FF000000',
      corner: 0,
      stroke: 2,
      strokeColor: '#7ADFA0',
      backdropBlur: 0,
      glass: 0,
    },
    menuItems: DEFAULT_MENU_ITEMS(),
    sheetStyle: {
      ...DEFAULT_SHEET_STYLE(),
      enabled: true,
      surface: '#FF000000',
      rowSurface: '#FF08100B',
      ink: '#7ADFA0',
      accent: '#7ADFA0',
      corner: 0,
      rowCorner: 0,
      glass: 0,
      stroke: 2,
      strokeColor: '#7ADFA0',
    },
    mini: {
      ...DEFAULT_MINI_CONFIG({ enabled: true, accentColor: '#7ADFA0', showLike: false, showNext: true }),
      background: [{ id: 'crt-mini-bg', type: 'color', color: '#FF000000', opacity: 1 }],
    },
    sheets: {
      ...DEFAULT_SHEETS_CONFIG(),
      customiseTitle: 'SYS.CONFIG // CRT',
    },
    lyricsPage: DEFAULT_LYRICS_PAGE(),
    queuePage: DEFAULT_QUEUE_PAGE(),
    theme: {
      ...DEFAULT_THEME_CONFIG(),
      enabled: true,
      corners: 'square',
      outline: 2,
      colors: {
        background: '#000000',
        surface: '#060B08',
        ink: '#7ADFA0',
        muted: '#4B8E64',
        accent: '#7ADFA0',
        line: '#7ADFA0',
        press: '#12291B',
      },
      press: 'flicker',
      motion: 'flicker',
      motionWhen: 'fx_motion',
      pressWhen: 'fx_motion',
      motionFps: 24,
      topBarHidden: false,
      disableBlur: true,
      disableCoverTint: true,
      lyricsTerminal: true,
      queueTree: true,
      detailLayout: 'terminal',
      dropdownOutlined: true,
      coverShaderFile: 'shaders/crt_cover.agsl',
      coverShaderCode: DEFAULT_CRT_COVER_AGSL,
      screenShaderFile: 'shaders/crt_screen.agsl',
      screenShaderCode: DEFAULT_CRT_SCREEN_AGSL,
      screenWhen: 'fx_screen',
      startup: {
        enabled: true,
        when: 'boot_screen',
        shaderFile: 'shaders/crt_boot.agsl',
        shaderCode: DEFAULT_CRT_BOOT_AGSL,
        power: 900,
        typeSpeed: 28,
        hold: 700,
        cursor: true,
        lines: ['MOCHY 128K', '(C)2026 MOCHY MUSIC', '', 'Ready'],
      },
    },
    badgeTag: 'Tema CRT',
    backgrounds: [{ id: 'bg-1', type: 'color', color: '#000000', opacity: 1 }],
    layers: [
      createBaseLayer({
        id: 'crt-frame',
        name: 'Terminal Frame',
        type: 'box',
        x: 16,
        y: 36,
        width: 358,
        height: 736,
        corner: 0,
        props: {
          fillColor: '#00000000',
          strokeWidth: 2,
          strokeColor: '#7ADFA0',
        },
      }),
      createBaseLayer({
        id: 'crt-cover',
        name: 'CRT Phosphor Cover',
        type: 'cover',
        x: 45,
        y: 60,
        width: 300,
        height: 300,
        corner: 0,
        props: { coverShape: 'square', coverShadow: false },
      }),
      createBaseLayer({
        id: 'crt-title',
        name: 'Track Title',
        type: 'title',
        x: 28,
        y: 376,
        width: 334,
        height: 32,
        props: { fontSize: 20, fontWeight: 'bold', color: '#7ADFA0', align: 'start', upper: true, lines: 1 },
      }),
      createBaseLayer({
        id: 'crt-artist',
        name: 'Track Artist',
        type: 'artist',
        x: 28,
        y: 410,
        width: 334,
        height: 22,
        props: { fontSize: 13, fontWeight: 'normal', color: '#4B8E64', align: 'start', upper: true, lines: 1 },
      }),
      createBaseLayer({
        id: 'crt-lyrics',
        name: 'Terminal Lyrics',
        type: 'lyrics',
        x: 28,
        y: 446,
        width: 334,
        height: 118,
        props: {
          lyricsStyle: 'flow',
          lyricsPrefix: '> ',
          fontSize: 15,
          color: '#4B8E64',
          activeColor: '#7ADFA0',
          sweep: false,
          edgeFade: false,
        },
      }),
      createBaseLayer({
        id: 'crt-progress',
        name: 'Seek Line',
        type: 'progress',
        x: 28,
        y: 576,
        width: 334,
        height: 32,
        props: { barStyle: 'line', color: '#7ADFA0', trackColor: '#2A4D38', showTimes: true },
      }),
      ...createSeparatedControlButtons({
        prefix: 'crt-ctrl',
        x: 65,
        y: 624,
        width: 260,
        height: 58,
        controlsStyle: 'plain',
        playSize: 48,
        iconColor: '#7ADFA0',
      }),
      createBaseLayer({
        id: 'crt-status',
        name: 'SYS Telemetry',
        type: 'text',
        x: 28,
        y: 692,
        width: 334,
        height: 20,
        props: {
          text: '[{codec} {khz}KHZ {bits}BIT] // READY',
          fontSize: 11,
          fontWeight: 'medium',
          color: '#7ADFA0',
          align: 'start',
          upper: true,
        },
      }),
      ...createSeparatedBottomBarButtons({
        prefix: 'crt-bottom',
        x: 28,
        y: 720,
        width: 334,
        height: 42,
        corner: 0,
        color: '#7ADFA0',
        fillColor: '#0A100D',
        glassFrost: 0,
        strokeWidth: 1,
        strokeColor: '#3D7ADFA0',
      }),
    ],
    look: {
      playerStyle: 'MODULE',
      bottomBar: 'FROSTED',
      homeStyle: 'MOCHYY',
      playlistStyle: 'MINIMAL',
      accentColor: '#7ADFA0',
      dynamicTheme: false,
      pureBlack: true,
      thumbnailCornerRadius: 0,
      lyricsMotionStyle: 'PLAIN',
      blur: false,
      blurQuality: 'LOW',
      blurStrengthPx: 10,
      enableProgressiveBlur: false,
      elementBlur: false,
    },
    glass: {
      enabled: false,
      shaderFile: 'shaders/glass.agsl',
      shaderCode: DEFAULT_LIQUID_GLASS_AGSL,
      blur: 0,
      margin: 0,
      outline: true,
      shadow: false,
      uniforms: { tintAlpha: 0.42, bevel: 0, strength: 0, spread: 0, saturation: 1, rimAlpha: 0.5, sheen: 0 },
      fallbackTint: '#FF000000',
      fallbackRim: '#7ADFA0',
      fallbackSheen: 0,
    },
    bar: {
      enabled: true,
      height: 54,
      side: 12,
      corner: 0,
      glass: false,
      fill: '#FF000000',
      labels: 'always',
      indicatorType: 'pill',
      indicatorColor: '#00000000',
      activeColor: '#7ADFA0',
      inactiveColor: '#4B8E64',
      indicatorStroke: 2,
      indicatorCorner: 0,
      tabs: [
        { tab: 'home', label: 'HOME' },
        { tab: 'search', label: 'FIND' },
        { tab: 'library', label: 'DISK' },
        { tab: 'settings', label: 'SYS' },
      ],
    },
    floating: {
      enabled: false,
      bubbleColors: ['#FF000000', '#FF07110B'],
      gradient: 'horizontal',
      ink: '#7ADFA0',
      waiting: '#4B8E64',
      corner: 0,
      tail: false,
      border: 2,
      borderColor: '#7ADFA0',
      coverShape: 'square',
      coverCorner: 0,
      opacity: 1,
      blur: 0,
    },
    settings: [
      {
        key: 'fx_motion',
        label: 'Transiciones animadas',
        type: 'toggle',
        defaultValue: 'true',
        description: 'Activa o desactiva el parpadeo y efectos de movimiento CRT.',
        inCustomise: true,
      },
      {
        key: 'boot_screen',
        label: 'Pantalla de arranque',
        type: 'toggle',
        defaultValue: 'true',
        description: 'Muestra u omite la pantalla BIOS al abrir la app.',
        inCustomise: true,
      },
      {
        key: 'fx_screen',
        label: 'Efectos de pantalla',
        type: 'toggle',
        defaultValue: 'true',
        description: 'Activa o desactiva los efectos y filtros CRT de pantalla.',
        inCustomise: true,
      },
    ],
    customShaders: [],
  }),

  vinylClassic: () => ({
    id: 'vinyl-studio',
    name: 'Vinyl Classic',
    version: '1.0.0',
    description: 'Disco circular giratorio con visualizador de anillo, letras fluidas y blur de portada.',
    author: 'Mochy Designer',
    fontScope: 'player',
    designWidth: 390,
    designHeight: 800,
    playerName: 'Vinyl Classic',
    playerDim: 0.35,
    playerPadding: 24,
    playerAlign: 'center',
    playerScroll: false,
    playerHandle: true,
    menuLayout: 'pill',
    menuSide: 'end',
    menuStyle: { ...DEFAULT_MENU_STYLE(), layout: 'pill', activeFill: '#38BDF8' },
    menuItems: DEFAULT_MENU_ITEMS(),
    sheetStyle: DEFAULT_SHEET_STYLE(),
    mini: DEFAULT_MINI_CONFIG({ enabled: false }),
    sheets: DEFAULT_SHEETS_CONFIG(),
    lyricsPage: DEFAULT_LYRICS_PAGE(),
    queuePage: DEFAULT_QUEUE_PAGE(),
    theme: DEFAULT_THEME_CONFIG(),
    badgeTag: 'Apariencia',
    backgrounds: [{ id: 'bg-1', type: 'coverBlur', blur: 50, dim: 0.35, opacity: 1 }],
    layers: [
      createBaseLayer({
        id: 'v-ring',
        name: 'Visualizer Ring',
        type: 'visualizer',
        x: 35,
        y: 68,
        width: 320,
        height: 320,
        opacity: 0.85,
        props: { vizStyle: 'ring', vizCount: 36, color: 'accent', vizRound: true },
      }),
      createBaseLayer({
        id: 'v-cover',
        name: 'Spinning Vinyl Cover',
        type: 'cover',
        x: 75,
        y: 108,
        width: 240,
        height: 240,
        corner: 120,
        props: { coverShape: 'circle', spin: true, spinSpeed: 0.8, coverShadow: true },
      }),
      createBaseLayer({
        id: 'v-title',
        name: 'Track Title',
        type: 'title',
        x: 28,
        y: 402,
        width: 334,
        height: 36,
        props: { fontSize: 26, fontWeight: 'black', color: 'ink', align: 'center', lines: 1 },
      }),
      createBaseLayer({
        id: 'v-artist',
        name: 'Track Artist',
        type: 'artist',
        x: 28,
        y: 440,
        width: 334,
        height: 24,
        props: { fontSize: 16, fontWeight: 'medium', color: 'inkSoft', align: 'center', lines: 1 },
      }),
      createBaseLayer({
        id: 'v-lyrics',
        name: 'Flowing Lyrics',
        type: 'lyrics',
        x: 28,
        y: 478,
        width: 334,
        height: 150,
        props: {
          lyricsStyle: 'flow',
          fontSize: 17,
          color: 'inkSoft',
          activeColor: 'ink',
          sweep: true,
          edgeFade: true,
        },
      }),
      createBaseLayer({
        id: 'v-progress',
        name: 'Timeline',
        type: 'progress',
        x: 30,
        y: 642,
        width: 330,
        height: 34,
        props: { barStyle: 'thick', color: 'accent', trackColor: '#2EFFFFFF', showTimes: true },
      }),
      ...createSeparatedControlButtons({
        prefix: 'v-ctrl',
        x: 65,
        y: 692,
        width: 260,
        height: 64,
        controlsStyle: 'plain',
        playSize: 52,
        iconColor: 'ink',
      }),
    ],
    look: {
      playerStyle: 'MODULE',
      bottomBar: 'FROSTED',
      homeStyle: 'LISTEN_NOW',
      playlistStyle: 'CLASSIC',
      accentColor: '#38BDF8',
      dynamicTheme: true,
      pureBlack: false,
      thumbnailCornerRadius: 18,
      lyricsMotionStyle: 'MOTION',
      blur: true,
      blurQuality: 'HIGH',
      blurStrengthPx: 32,
      enableProgressiveBlur: true,
      elementBlur: true,
    },
    glass: {
      enabled: false,
      shaderFile: 'shaders/glass.agsl',
      shaderCode: DEFAULT_LIQUID_GLASS_AGSL,
      blur: 7,
      margin: 22,
      outline: true,
      shadow: true,
      uniforms: { tintAlpha: 0.42, bevel: 18, strength: 14, spread: 0.06, saturation: 1.35, rimAlpha: 0.55, sheen: 0.1 },
      fallbackTint: '#CC12141A',
      fallbackRim: '#40FFFFFF',
      fallbackSheen: 0.12,
    },
    bar: {
      enabled: false,
      height: 64,
      side: 24,
      corner: 32,
      glass: true,
      fill: '',
      labels: 'selected',
      indicatorType: 'pill',
      indicatorColor: '#2AFFFFFF',
      activeColor: 'accent',
      inactiveColor: '#99FFFFFF',
      tabs: [
        { tab: 'home', label: 'Home' },
        { tab: 'search', label: 'Search' },
        { tab: 'library', label: 'Library' },
        { tab: 'settings', label: 'Settings' },
      ],
    },
    floating: {
      enabled: false,
      bubbleColors: ['#CC12141E', '#CC1E2232'],
      gradient: 'horizontal',
      ink: '#FFFFFF',
      waiting: '#88FFFFFF',
      corner: 20,
      tail: true,
      border: 0,
      borderColor: '#33FFFFFF',
      coverShape: 'circle',
      coverCorner: 14,
      opacity: 0.95,
      blur: 20,
    },
    settings: [],
    customShaders: [],
  }),

  nowPlayingHub: () => ({
    id: 'now-playing-hub-amber',
    name: 'Now Playing Hub · Ámbar',
    version: '1.0.0',
    description: 'Estilo tarjeta cálida ámbar con navegación Ant./Sig., tarjeta de artista y hub inferior circular',
    author: 'Mochy Studio',
    fontScope: 'player',
    designWidth: 390,
    designHeight: 800,
    playerName: 'Now Playing Hub',
    playerDim: 0.38,
    playerPadding: 20,
    playerAlign: 'center',
    playerScroll: false,
    playerHandle: false,
    menuLayout: 'card',
    menuSide: 'end',
    menuStyle: {
      layout: 'card',
      fill: '#D91A1109',
      ink: '#FFFFFF',
      labelColor: '#F5E6D3',
      activeFill: '#F59E0B',
      glass: 22,
      corner: 24,
      dim: 0.65,
      backdropBlur: 18,
      stroke: 1,
      strokeColor: '#2EFFFFFF',
      atBottom: false,
      showDefaults: true,
    },
    menuItems: [
      { id: 'nph-m1', title: 'Historial escuchado', callerType: 'route', route: 'history', icon: 'history' },
      { id: 'nph-m2', title: 'Detalles de pista', callerType: 'action', action: 'songDetails', icon: 'info' },
      { id: 'nph-m3', title: 'Ir al artista', callerType: 'action', action: 'artist', icon: 'artist' },
      { id: 'nph-m4', title: 'Ecualizador', callerType: 'action', action: 'equalizer', icon: 'equalizer' },
    ],
    sheetStyle: {
      ...DEFAULT_SHEET_STYLE(),
      surface: '#EB1A120B',
      rowSurface: '#24FFFFFF',
      ink: '#FFF7ED',
      accent: '#F59E0B',
      corner: 26,
      glass: 22,
      stroke: 1,
      strokeColor: '#26FFFFFF',
    },
    mini: DEFAULT_MINI_CONFIG({
      enabled: true,
      accentColor: '#F59E0B',
    }),
    sheets: DEFAULT_SHEETS_CONFIG(),
    lyricsPage: DEFAULT_LYRICS_PAGE(),
    queuePage: DEFAULT_QUEUE_PAGE(),
    theme: DEFAULT_THEME_CONFIG(),
    badgeTag: 'Apariencia',
    backgrounds: [
      {
        id: 'nph-bg-1',
        type: 'coverBlur',
        blur: 42,
        dim: 0.36,
        opacity: 1,
      },
      {
        id: 'nph-bg-2',
        type: 'gradient',
        colors: ['#996B3D14', '#CC180F08'],
        opacity: 0.85,
      },
    ],
    layers: [
      createBaseLayer({
        id: 'nph-btn-back',
        name: 'Botón Atrás',
        type: 'button',
        x: 24,
        y: 36,
        width: 44,
        height: 44,
        corner: 22,
        filters: { ...DEFAULT_FILTERS, glassFrost: 14 },
        props: {
          callerType: 'action',
          action: 'back',
          buttonKind: 'icon',
          color: '#FFFFFF',
          fillColor: '#28FFFFFF',
          strokeWidth: 1,
          strokeColor: '#2EFFFFFF',
        },
      }),
      createBaseLayer({
        id: 'nph-header-title',
        name: 'Encabezado Now Playing',
        type: 'text',
        x: 115,
        y: 46,
        width: 160,
        height: 24,
        corner: 0,
        props: {
          text: 'Now Playing',
          fontSize: 16,
          fontWeight: 'semibold',
          color: '#FFFFFF',
          align: 'center',
        },
      }),
      createBaseLayer({
        id: 'nph-btn-info',
        name: 'Botón Info (songDetails)',
        type: 'button',
        x: 274,
        y: 36,
        width: 44,
        height: 44,
        corner: 22,
        filters: { ...DEFAULT_FILTERS, glassFrost: 14 },
        props: {
          callerType: 'action',
          action: 'songDetails',
          buttonKind: 'icon',
          color: '#FFFFFF',
          fillColor: '#28FFFFFF',
          strokeWidth: 1,
          strokeColor: '#2EFFFFFF',
        },
      }),
      createBaseLayer({
        id: 'nph-deck-left-back',
        name: 'Tarjeta Fondo Izq.',
        type: 'box',
        x: 10,
        y: 164,
        width: 112,
        height: 126,
        corner: 12,
        opacity: 0.45,
        props: {
          fillColor: '#44140A06',
          strokeWidth: 0.75,
          strokeColor: '#1EFFFFFF',
        },
      }),
      createBaseLayer({
        id: 'nph-deck-right-back',
        name: 'Tarjeta Fondo Der.',
        type: 'box',
        x: 268,
        y: 164,
        width: 112,
        height: 126,
        corner: 12,
        opacity: 0.45,
        props: {
          fillColor: '#44140A06',
          strokeWidth: 0.75,
          strokeColor: '#1EFFFFFF',
        },
      }),
      createBaseLayer({
        id: 'nph-prev-cover',
        name: 'Carátula Anterior ({prevCover})',
        type: 'raster',
        x: 32,
        y: 149,
        width: 156,
        height: 156,
        corner: 14,
        opacity: 0.85,
        assetFilename: '{prevCover}',
        props: {
          coverFit: 'crop',
          callerType: 'action',
          action: 'previous',
          strokeWidth: 1,
          strokeColor: '#33FFFFFF',
        },
      }),
      createBaseLayer({
        id: 'nph-next-cover',
        name: 'Carátula Siguiente ({nextCover})',
        type: 'raster',
        x: 202,
        y: 149,
        width: 156,
        height: 156,
        corner: 14,
        opacity: 0.85,
        assetFilename: '{nextCover}',
        props: {
          coverFit: 'crop',
          callerType: 'action',
          action: 'next',
          strokeWidth: 1,
          strokeColor: '#33FFFFFF',
        },
      }),
      createBaseLayer({
        id: 'nph-cover',
        name: 'Portada Central',
        type: 'cover',
        x: 90,
        y: 122,
        width: 210,
        height: 210,
        corner: 18,
        filters: { ...DEFAULT_FILTERS, dropShadow: true },
        props: {
          coverShape: 'rounded',
          coverShadow: true,
        },
      }),
      createBaseLayer({
        id: 'nph-album-line',
        name: 'Subtítulo Álbum',
        type: 'album',
        x: 32,
        y: 354,
        width: 326,
        height: 24,
        corner: 0,
        props: {
          fontSize: 14,
          fontWeight: 'medium',
          color: '#E6FFFFFF',
          align: 'center',
        },
      }),
      createBaseLayer({
        id: 'nph-artist-card',
        name: 'Tarjeta Artista Glass',
        type: 'box',
        x: 20,
        y: 392,
        width: 350,
        height: 72,
        corner: 20,
        filters: { ...DEFAULT_FILTERS, glassFrost: 16 },
        props: {
          fillColor: '#4D1E1208',
          strokeWidth: 1,
          strokeColor: '#24FFFFFF',
        },
      }),
      createBaseLayer({
        id: 'nph-mini-cover',
        name: 'Mini Portada Tarjeta',
        type: 'cover',
        x: 32,
        y: 404,
        width: 48,
        height: 48,
        corner: 10,
        props: {
          coverShape: 'rounded',
        },
      }),
      createBaseLayer({
        id: 'nph-card-artist',
        name: 'Artista',
        type: 'artist',
        x: 90,
        y: 406,
        width: 172,
        height: 20,
        corner: 0,
        props: {
          fontSize: 12,
          fontWeight: 'normal',
          color: '#B8FFFFFF',
          align: 'start',
        },
      }),
      createBaseLayer({
        id: 'nph-card-title',
        name: 'Título Canción',
        type: 'title',
        x: 90,
        y: 425,
        width: 172,
        height: 26,
        corner: 0,
        props: {
          fontSize: 16,
          fontWeight: 'bold',
          color: '#FFFFFF',
          align: 'start',
        },
      }),
      createBaseLayer({
        id: 'nph-btn-artist',
        name: 'Botón Píldora Artista',
        type: 'button',
        x: 270,
        y: 410,
        width: 86,
        height: 36,
        corner: 18,
        props: {
          callerType: 'action',
          action: 'artist',
          buttonKind: 'icon',
          text: 'Artista',
          fontSize: 12,
          fontWeight: 'semibold',
          color: '#FFFFFF',
          fillColor: '#36FFFFFF',
          strokeWidth: 0.75,
          strokeColor: '#24FFFFFF',
        },
      }),
      createBaseLayer({
        id: 'nph-progress',
        name: 'Barra de Progreso',
        type: 'progress',
        x: 20,
        y: 482,
        width: 350,
        height: 40,
        corner: 0,
        props: {
          barStyle: 'line',
          color: '#FFFFFF',
          trackColor: '#38FFFFFF',
          showTimes: true,
        },
      }),
      createBaseLayer({
        id: 'nph-codec-badge',
        name: 'Audio Codec Info',
        type: 'text',
        x: 45,
        y: 530,
        width: 300,
        height: 20,
        corner: 0,
        props: {
          text: '{codec} · {bits}-bit · {khz} kHz',
          fontSize: 11,
          fontWeight: 'medium',
          color: '#B8FFFFFF',
          align: 'center',
        },
      }),
      createBaseLayer({
        id: 'nph-hub-card',
        name: 'Hub Inferior Contenedor',
        type: 'box',
        x: 16,
        y: 568,
        width: 358,
        height: 206,
        corner: 34,
        filters: { ...DEFAULT_FILTERS, glassFrost: 20 },
        props: {
          fillColor: '#661A1008',
          strokeWidth: 1,
          strokeColor: '#26FFFFFF',
        },
      }),
      createBaseLayer({
        id: 'nph-hub-dial',
        name: 'Dial Circular Central',
        type: 'shape',
        x: 105,
        y: 581,
        width: 180,
        height: 180,
        corner: 90,
        props: {
          shapeKind: 'circle',
          fillColor: '#80120B05',
          strokeWidth: 1,
          strokeColor: '#1EFFFFFF',
        },
      }),
      createBaseLayer({
        id: 'nph-hub-like',
        name: 'Botón Me Gusta Dial',
        type: 'button',
        x: 175,
        y: 591,
        width: 40,
        height: 40,
        corner: 20,
        props: {
          callerType: 'action',
          action: 'like',
          buttonKind: 'icon',
          color: '#FFFFFF',
          fillColor: '#00000000',
        },
      }),
      ...createSeparatedControlButtons({
        prefix: 'nph-ctrl',
        x: 108,
        y: 639,
        width: 174,
        height: 64,
        controlsStyle: 'circles',
        playSize: 54,
        color: '#2EFFFFFF',
        playColor: '#FFFFFF',
        sideFillColor: '#00000000',
        iconColor: '#FFFFFF',
        playIconColor: '#1E140C',
      }),
      createBaseLayer({
        id: 'nph-hub-history',
        name: 'Botón Ant. escuchada',
        type: 'button',
        x: 30,
        y: 582,
        width: 46,
        height: 46,
        corner: 23,
        props: {
          callerType: 'route',
          route: 'history',
          buttonKind: 'svg',
          svgPathD: 'M5.5 12a6.5 6.5 0 1 0 1.9-4.6L5.5 9.2 M5.5 5.5v3.7h3.7 M12 8.2V12l2.6 1.5',
          viewBox: '0 0 24 24',
          svgStrokeWidth: 2,
          color: '#FFFFFF',
          fillColor: '#2EFFFFFF',
          strokeWidth: 0.75,
          strokeColor: '#24FFFFFF',
        },
      }),
      createBaseLayer({
        id: 'nph-hub-queue',
        name: 'Botón Cola Hub',
        type: 'button',
        x: 314,
        y: 582,
        width: 46,
        height: 46,
        corner: 23,
        props: {
          callerType: 'action',
          action: 'queue',
          buttonKind: 'icon',
          color: '#FFFFFF',
          fillColor: '#2EFFFFFF',
          strokeWidth: 0.75,
          strokeColor: '#24FFFFFF',
        },
      }),
      createBaseLayer({
        id: 'nph-hub-repeat',
        name: 'Botón Repetir Hub',
        type: 'button',
        x: 30,
        y: 714,
        width: 46,
        height: 46,
        corner: 23,
        props: {
          callerType: 'action',
          action: 'repeat',
          buttonKind: 'icon',
          color: '#FFFFFF',
          fillColor: '#2EFFFFFF',
          strokeWidth: 0.75,
          strokeColor: '#24FFFFFF',
        },
      }),
      createBaseLayer({
        id: 'nph-hub-lyrics',
        name: 'Botón Letras Hub',
        type: 'button',
        x: 314,
        y: 714,
        width: 46,
        height: 46,
        corner: 23,
        props: {
          callerType: 'action',
          action: 'lyrics',
          buttonKind: 'svg',
          svgPathD: 'M18.5 14a1.6 1.6 0 0 1-1.6 1.6H8.6L5.5 18.5V7.6A1.6 1.6 0 0 1 7.1 6h9.8a1.6 1.6 0 0 1 1.6 1.6z M8.8 9.8h6.4 M8.8 12.6h4',
          viewBox: '0 0 24 24',
          svgStrokeWidth: 2,
          color: '#FFFFFF',
          fillColor: '#2EFFFFFF',
          strokeWidth: 0.75,
          strokeColor: '#24FFFFFF',
        },
      }),
    ],
    look: {
      playerStyle: 'MODULE',
      bottomBar: 'FROSTED',
      homeStyle: 'MOCHYY',
      playlistStyle: 'FLOW',
      accentColor: '#F59E0B',
      dynamicTheme: true,
      pureBlack: false,
      thumbnailCornerRadius: 18,
      lyricsMotionStyle: 'MOTION',
      blur: true,
      blurQuality: 'HIGH',
      blurStrengthPx: 32,
      enableProgressiveBlur: true,
      elementBlur: true,
    },
    glass: {
      enabled: true,
      shaderFile: 'shaders/glass.agsl',
      shaderCode: DEFAULT_LIQUID_GLASS_AGSL,
      blur: 10,
      margin: 20,
      outline: true,
      shadow: true,
      uniforms: { tintAlpha: 0.36, bevel: 16, strength: 12, spread: 0.05, saturation: 1.25, rimAlpha: 0.45, sheen: 0.08 },
      fallbackTint: '#CC1D130A',
      fallbackRim: '#33FFFFFF',
      fallbackSheen: 0.1,
    },
    bar: {
      enabled: false,
      height: 64,
      side: 24,
      corner: 32,
      glass: true,
      fill: '',
      labels: 'selected',
      indicatorType: 'pill',
      indicatorColor: '#2AFFFFFF',
      activeColor: 'accent',
      inactiveColor: '#99FFFFFF',
      tabs: [
        { tab: 'home', label: 'Home' },
        { tab: 'search', label: 'Search' },
        { tab: 'library', label: 'Library' },
        { tab: 'settings', label: 'Settings' },
      ],
    },
    floating: {
      enabled: false,
      bubbleColors: ['#CC1B1209', '#CC2E1D0F'],
      gradient: 'horizontal',
      ink: '#FFFFFF',
      waiting: '#88FFFFFF',
      corner: 22,
      tail: true,
      border: 1,
      borderColor: '#33FFFFFF',
      coverShape: 'rounded',
      coverCorner: 12,
      opacity: 0.95,
      blur: 20,
    },
    settings: [],
    customShaders: [],
  }),

  cyberHud: () => ({
    id: 'cyber-hud-monstruo',
    name: 'Cyber HUD · Monstruo',
    version: '1.0.0',
    description: 'Retícula SVG giratoria, anillo de frecuencias, telemetría enmarcada con onda y barras inferiores',
    author: 'Mochy Studio',
    fontScope: 'player',
    designWidth: 390,
    designHeight: 800,
    playerName: 'Cyber HUD',
    playerDim: 0.42,
    playerPadding: 22,
    playerAlign: 'center',
    playerScroll: false,
    playerHandle: false,
    menuLayout: 'stack',
    menuSide: 'end',
    menuStyle: {
      layout: 'stack',
      size: 40,
      gap: 10,
      fill: '#CC1C1E26',
      ink: '#FFFFFF',
      labelColor: '#FFFFFF',
      labelFill: '#CC12141B',
      activeFill: '#A78BFA',
      glass: 18,
      dim: 0.72,
      backdropBlur: 18,
      stroke: 1,
      strokeColor: '#33FFFFFF',
      atBottom: false,
      showDefaults: true,
    },
    menuItems: [
      { id: 'hud-m1', title: 'Historial escuchado', callerType: 'route', route: 'history', icon: 'history' },
      { id: 'hud-m2', title: 'Girar reproductor', callerType: 'action', action: 'rotate', icon: 'rotate' },
      { id: 'hud-m3', title: 'Ecualizador', callerType: 'action', action: 'equalizer', icon: 'equalizer' },
    ],
    sheetStyle: {
      ...DEFAULT_SHEET_STYLE(),
      surface: '#EB0E1018',
      rowSurface: '#20FFFFFF',
      ink: '#FFFFFF',
      accent: '#C4B5FD',
      corner: 16,
      glass: 18,
      stroke: 1,
      strokeColor: '#40FFFFFF',
    },
    mini: DEFAULT_MINI_CONFIG({
      enabled: true,
      accentColor: '#C4B5FD',
    }),
    sheets: DEFAULT_SHEETS_CONFIG(),
    lyricsPage: DEFAULT_LYRICS_PAGE(),
    queuePage: DEFAULT_QUEUE_PAGE(),
    theme: DEFAULT_THEME_CONFIG(),
    badgeTag: 'Animación',
    backgrounds: [
      {
        id: 'hud-bg-1',
        type: 'coverBlur',
        blur: 36,
        dim: 0.44,
        opacity: 1,
      },
      {
        id: 'hud-bg-2',
        type: 'ambient',
        opacity: 0.75,
        animate: 'drift',
        animateSpeed: 0.6,
      },
    ],
    layers: [
      createBaseLayer({
        id: 'hud-reticle-svg',
        name: 'Retícula HUD Giratoria (SVG)',
        type: 'path',
        x: 41,
        y: 112,
        width: 308,
        height: 308,
        corner: 0,
        animate: 'spin',
        animateSpeed: 0.45,
        animateAmount: 1,
        animateRun: 'playing',
        filters: { ...DEFAULT_FILTERS },
        props: {
          viewBox: '0 0 200 200',
          svgPathD:
            'M 100 8 A 92 92 0 0 1 188 74 M 191 112 A 92 92 0 0 1 124 189 M 86 191 A 92 92 0 0 1 11 124 M 9 88 A 92 92 0 0 1 76 11 M 100 22 A 78 78 0 1 0 100 178 A 78 78 0 1 0 100 22 Z M 100 2 L 100 18 M 100 182 L 100 198 M 2 100 L 18 100 M 182 100 L 198 100 M 30 30 L 42 42 M 170 30 L 158 42 M 30 170 L 42 158 M 170 170 L 158 158 M 16 42 L 16 16 L 42 16 M 158 16 L 184 16 L 184 42 M 16 158 L 16 184 L 42 184 M 158 184 L 184 184 L 184 158',
          fillColor: '#00000000',
          strokeWidth: 1.5,
          strokeColor: '#B8FFFFFF',
        },
      }),
      createBaseLayer({
        id: 'hud-viz-ring',
        name: 'Espectro Anillo (ring)',
        type: 'visualizer',
        x: 55,
        y: 126,
        width: 280,
        height: 280,
        corner: 0,
        props: {
          vizStyle: 'ring',
          vizCount: 36,
          vizFill: 0.55,
          vizRound: true,
          color: '#D8FFFFFF',
        },
      }),
      createBaseLayer({
        id: 'hud-cover',
        name: 'Portada HUD',
        type: 'cover',
        x: 91,
        y: 162,
        width: 208,
        height: 208,
        corner: 26,
        filters: { ...DEFAULT_FILTERS, dropShadow: true },
        props: {
          coverShape: 'rounded',
          coverShadow: true,
        },
      }),
      createBaseLayer({
        id: 'hud-cover-play',
        name: 'Play / Pausa Esquina',
        type: 'button',
        x: 98,
        y: 326,
        width: 38,
        height: 38,
        corner: 19,
        props: {
          callerType: 'action',
          action: 'playPause',
          buttonKind: 'icon',
          color: '#FFFFFF',
          fillColor: '#CC12141C',
          strokeWidth: 1.2,
          strokeColor: '#CCFFFFFF',
        },
      }),
      createBaseLayer({
        id: 'hud-title',
        name: 'Título Pista',
        type: 'title',
        x: 28,
        y: 440,
        width: 334,
        height: 36,
        corner: 0,
        filters: { ...DEFAULT_FILTERS },
        props: {
          fontSize: 26,
          fontWeight: 'bold',
          color: '#FFFFFF',
          align: 'start',
        },
      }),
      createBaseLayer({
        id: 'hud-artist',
        name: 'Artista Pista',
        type: 'artist',
        x: 28,
        y: 478,
        width: 334,
        height: 22,
        corner: 0,
        props: {
          fontSize: 13,
          fontWeight: 'medium',
          color: '#CCFFFFFF',
          align: 'start',
        },
      }),
      createBaseLayer({
        id: 'hud-time-elapsed',
        name: 'Tiempo Transcurrido',
        type: 'time',
        x: 28,
        y: 510,
        width: 48,
        height: 20,
        corner: 0,
        props: {
          timeShow: 'elapsed',
          fontSize: 12,
          fontWeight: 'medium',
          color: '#E6FFFFFF',
          align: 'start',
        },
      }),
      createBaseLayer({
        id: 'hud-time-line',
        name: 'Separador Tiempo',
        type: 'shape',
        x: 80,
        y: 519,
        width: 28,
        height: 2,
        corner: 1,
        props: {
          shapeKind: 'line',
          fillColor: '#88FFFFFF',
        },
      }),
      createBaseLayer({
        id: 'hud-time-length',
        name: 'Duración Total',
        type: 'time',
        x: 114,
        y: 510,
        width: 50,
        height: 20,
        corner: 0,
        props: {
          timeShow: 'length',
          fontSize: 12,
          fontWeight: 'medium',
          color: '#E6FFFFFF',
          align: 'start',
        },
      }),
      createBaseLayer({
        id: 'hud-telemetry-frame',
        name: 'Marco Telemetría',
        type: 'box',
        x: 26,
        y: 540,
        width: 338,
        height: 110,
        corner: 4,
        props: {
          fillColor: '#160B0E14',
          strokeWidth: 1.2,
          strokeColor: '#B8FFFFFF',
        },
      }),
      createBaseLayer({
        id: 'hud-progress',
        name: 'Barra Progreso HUD',
        type: 'progress',
        x: 34,
        y: 546,
        width: 322,
        height: 22,
        corner: 0,
        props: {
          barStyle: 'pill',
          color: '#FFFFFF',
          trackColor: '#38FFFFFF',
          showTimes: false,
        },
      }),
      createBaseLayer({
        id: 'hud-wave',
        name: 'Espectro Onda (wave)',
        type: 'visualizer',
        x: 32,
        y: 574,
        width: 326,
        height: 70,
        corner: 0,
        props: {
          vizStyle: 'wave',
          vizCount: 32,
          vizFill: 0.48,
          vizRound: true,
          color: '#E6FFFFFF',
        },
      }),
      ...createSeparatedControlButtons({
        prefix: 'hud-ctrl',
        x: 26,
        y: 660,
        width: 184,
        height: 44,
        controlsStyle: 'plain',
        playSize: 38,
        iconColor: '#E6FFFFFF',
      }),
      createBaseLayer({
        id: 'hud-like',
        name: 'Botón Me Gusta HUD',
        type: 'button',
        x: 218,
        y: 664,
        width: 36,
        height: 36,
        corner: 18,
        props: {
          callerType: 'action',
          action: 'like',
          buttonKind: 'icon',
          color: '#FFFFFF',
          fillColor: '#00000000',
        },
      }),
      createBaseLayer({
        id: 'hud-history',
        name: 'Botón Ant. escuchada',
        type: 'button',
        x: 260,
        y: 664,
        width: 36,
        height: 36,
        corner: 18,
        props: {
          callerType: 'route',
          route: 'history',
          buttonKind: 'svg',
          svgPathD: 'M5.5 12a6.5 6.5 0 1 0 1.9-4.6L5.5 9.2 M5.5 5.5v3.7h3.7 M12 8.2V12l2.6 1.5',
          viewBox: '0 0 24 24',
          svgStrokeWidth: 2,
          color: '#D8FFFFFF',
          fillColor: '#00000000',
        },
      }),
      createBaseLayer({
        id: 'hud-other-menu',
        name: 'Botón Más Opciones',
        type: 'button',
        x: 326,
        y: 664,
        width: 36,
        height: 36,
        corner: 18,
        props: {
          callerType: 'action',
          action: 'otherMenu',
          buttonKind: 'icon',
          color: '#E6FFFFFF',
          fillColor: '#00000000',
        },
      }),
      createBaseLayer({
        id: 'hud-bottom-bars',
        name: 'Barras Inferiores (bars)',
        type: 'visualizer',
        x: 18,
        y: 716,
        width: 354,
        height: 68,
        corner: 0,
        props: {
          vizStyle: 'bars',
          vizCount: 30,
          vizFill: 0.45,
          vizRound: true,
          color: '#80FFFFFF',
        },
      }),
      createBaseLayer({
        id: 'hud-mochy-logo',
        name: 'Texto MOCHY',
        type: 'text',
        x: 292,
        y: 734,
        width: 74,
        height: 26,
        corner: 0,
        props: {
          text: 'MOCHY',
          fontSize: 16,
          fontWeight: 'bold',
          color: '#FFFFFF',
          align: 'end',
          upper: true,
          letterSpacing: 0.08,
        },
      }),
    ],
    look: {
      playerStyle: 'MODULE',
      bottomBar: 'FROSTED',
      homeStyle: 'MOCHYY',
      playlistStyle: 'FLOW',
      accentColor: '#C4B5FD',
      dynamicTheme: true,
      pureBlack: false,
      thumbnailCornerRadius: 24,
      lyricsMotionStyle: 'MOTION',
      blur: true,
      blurQuality: 'HIGH',
      blurStrengthPx: 30,
      enableProgressiveBlur: true,
      elementBlur: true,
    },
    glass: {
      enabled: false,
      shaderFile: 'shaders/glass.agsl',
      shaderCode: DEFAULT_LIQUID_GLASS_AGSL,
      blur: 7,
      margin: 22,
      outline: true,
      shadow: true,
      uniforms: { tintAlpha: 0.42, bevel: 18, strength: 14, spread: 0.06, saturation: 1.35, rimAlpha: 0.55, sheen: 0.1 },
      fallbackTint: '#CC12141A',
      fallbackRim: '#40FFFFFF',
      fallbackSheen: 0.12,
    },
    bar: {
      enabled: false,
      height: 64,
      side: 24,
      corner: 32,
      glass: true,
      fill: '',
      labels: 'selected',
      indicatorType: 'pill',
      indicatorColor: '#2AFFFFFF',
      activeColor: 'accent',
      inactiveColor: '#99FFFFFF',
      tabs: [
        { tab: 'home', label: 'Home' },
        { tab: 'search', label: 'Search' },
        { tab: 'library', label: 'Library' },
        { tab: 'settings', label: 'Settings' },
      ],
    },
    floating: {
      enabled: false,
      bubbleColors: ['#CC12141E', '#CC1E2232'],
      gradient: 'horizontal',
      ink: '#FFFFFF',
      waiting: '#88FFFFFF',
      corner: 20,
      tail: true,
      border: 0,
      borderColor: '#33FFFFFF',
      coverShape: 'rounded',
      coverCorner: 14,
      opacity: 0.95,
      blur: 20,
    },
    settings: [],
    customShaders: [],
  }),

  vinylTurntable: () => PRESET_PROJECTS.vinylClassic(),

  moonLights: () => ({
    id: 'moon-lights',
    name: 'Moon Lights Minimal',
    version: '1.0.0',
    description: 'Minimal moonlight player with tactile softpress buttons, interactive artist link, @lossless badge, and Moonrise startup intro.',
    author: 'Mochy Studio',
    fontScope: 'player',
    designWidth: 390,
    designHeight: 800,
    playerName: 'Moon Lights',
    playerDim: 0.24,
    playerPadding: 24,
    playerAlign: 'center',
    playerScroll: false,
    playerHandle: true,
    menuLayout: 'stack',
    menuSide: 'end',
    menuStyle: { ...DEFAULT_MENU_STYLE(), layout: 'stack', glass: 18, corner: 16 },
    menuItems: DEFAULT_MENU_ITEMS(),
    sheetStyle: DEFAULT_SHEET_STYLE(),
    mini: { ...DEFAULT_MINI_CONFIG({ enabled: true }), padding: 10 },
    sheets: DEFAULT_SHEETS_CONFIG(),
    lyricsPage: { ...DEFAULT_LYRICS_PAGE(), enabled: true },
    queuePage: { ...DEFAULT_QUEUE_PAGE(), enabled: true },
    theme: {
      ...DEFAULT_THEME_CONFIG(),
      enabled: false,
      startup: {
        enabled: true,
        power: 1150,
        typeSpeed: 32,
        hold: 650,
        cursor: false,
        lines: ['MOON LIGHTS', 'simple, clean, perfect?'],
        shaderFile: 'shaders/boot.agsl',
        shaderCode: DEFAULT_MOONRISE_BOOT_AGSL,
      },
    },
    badgeTag: 'Minimalista',
    backgrounds: [
      { id: 'ml-bg-1', type: 'coverBlur', blur: 22, dim: 0.3, opacity: 1 },
      {
        id: 'ml-bg-2',
        type: 'gradient',
        colors: ['#33090E1C', '#A602040A'],
        gradient: 'vertical',
        opacity: 1,
      },
    ],
    layers: [
      createBaseLayer({
        id: 'ml-up-next',
        name: 'Cabecera Siguiente ({next})',
        type: 'text',
        x: 36,
        y: 44,
        width: 318,
        height: 22,
        when: '@hasNext',
        props: {
          text: 'Up next: {next}',
          fontSize: 11,
          fontWeight: 'medium',
          color: '#99FFFFFF',
          align: 'center',
          lines: 1,
        },
      }),
      createBaseLayer({
        id: 'ml-cover',
        name: 'Portada Lunar',
        type: 'cover',
        x: 42,
        y: 86,
        width: 306,
        height: 306,
        corner: 26,
        states: [{ when: '@paused', scale: 0.94 }],
        stateTransition: 'spring',
        props: {
          coverShape: 'rounded',
          coverFit: 'crop',
          coverShadow: true,
        },
      }),
      createBaseLayer({
        id: 'ml-title',
        name: 'Título de Canción',
        type: 'title',
        x: 36,
        y: 420,
        width: 256,
        height: 30,
        props: {
          fontSize: 22,
          fontWeight: 'semibold',
          color: '#FFFFFFFF',
          align: 'start',
          lines: 1,
        },
      }),
      createBaseLayer({
        id: 'ml-artist',
        name: 'Artista (Tocar para ver)',
        type: 'artist',
        x: 36,
        y: 452,
        width: 256,
        height: 26,
        clickAnimation: 'softpress',
        clickDuration: 340,
        clickScale: 0.96,
        clickEasing: 'easeOut',
        props: {
          fontSize: 17,
          fontWeight: 'normal',
          color: '#A6FFFFFF',
          align: 'start',
          lines: 1,
          callerType: 'action',
          action: 'artist',
        },
      }),
      createBaseLayer({
        id: 'ml-like',
        name: 'Botón Favorito (softpress)',
        type: 'button',
        x: 312,
        y: 426,
        width: 42,
        height: 42,
        corner: 21,
        clickAnimation: 'softpress',
        clickDuration: 340,
        clickScale: 0.96,
        clickEasing: 'easeOut',
        props: {
          callerType: 'action',
          action: 'like',
          buttonKind: 'icon',
          color: '#FFFFFFFF',
          fillColor: '#16FFFFFF',
        },
      }),
      createBaseLayer({
        id: 'ml-lyric-line',
        name: 'Teaser Letra ({line})',
        type: 'text',
        x: 36,
        y: 492,
        width: 318,
        height: 24,
        when: '@lyrics',
        props: {
          text: '{line}',
          fontSize: 12,
          fontWeight: 'medium',
          color: '#B8FFFFFF',
          align: 'start',
          lines: 1,
        },
      }),
      createBaseLayer({
        id: 'ml-progress',
        name: 'Barra Progreso Minimal',
        type: 'progress',
        x: 36,
        y: 528,
        width: 318,
        height: 32,
        props: {
          barStyle: 'line',
          color: '#FFFFFFFF',
          trackColor: '#36FFFFFF',
          showTimes: true,
        },
      }),
      createBaseLayer({
        id: 'ml-lossless',
        name: 'Indicador LOSSLESS (@lossless)',
        type: 'text',
        x: 36,
        y: 564,
        width: 318,
        height: 20,
        when: '@lossless',
        props: {
          text: 'LOSSLESS · {bits}bit/{khz}kHz',
          fontSize: 10,
          fontWeight: 'semibold',
          color: '#88FFFFFF',
          align: 'center',
          upper: true,
          letterSpacing: 0.14,
        },
      }),
      ...createSeparatedControlButtons({
        prefix: 'ml-ctrl',
        x: 65,
        y: 604,
        width: 260,
        height: 64,
        controlsStyle: 'plain',
        playSize: 56,
        color: '#00000000',
        playColor: '#24FFFFFF',
        iconColor: '#FFFFFFFF',
        clickAnimation: 'softpress',
      }),
      createBaseLayer({
        id: 'ml-btn-lyrics',
        name: 'Botón Letras',
        type: 'button',
        x: 36,
        y: 696,
        width: 152,
        height: 40,
        corner: 20,
        clickAnimation: 'softpress',
        clickDuration: 340,
        clickScale: 0.96,
        clickEasing: 'easeOut',
        props: {
          callerType: 'action',
          action: 'lyrics',
          buttonKind: 'icon',
          text: 'Letras',
          fontSize: 12,
          color: '#CCFFFFFF',
          fillColor: '#1AFFFFFF',
        },
      }),
      createBaseLayer({
        id: 'ml-btn-queue',
        name: 'Botón Cola',
        type: 'button',
        x: 202,
        y: 696,
        width: 152,
        height: 40,
        corner: 20,
        clickAnimation: 'softpress',
        clickDuration: 340,
        clickScale: 0.96,
        clickEasing: 'easeOut',
        props: {
          callerType: 'action',
          action: 'queue',
          buttonKind: 'icon',
          text: 'Cola',
          fontSize: 12,
          color: '#CCFFFFFF',
          fillColor: '#1AFFFFFF',
        },
      }),
    ],
    look: {
      playerStyle: 'MODULE',
      bottomBar: 'FROSTED',
      homeStyle: 'MOCHYY',
      playlistStyle: 'FLOW',
      accentColor: '#93C5FD',
      dynamicTheme: true,
      pureBlack: false,
      thumbnailCornerRadius: 24,
      lyricsMotionStyle: 'MOTION',
      blur: true,
      blurQuality: 'HIGH',
      blurStrengthPx: 28,
      enableProgressiveBlur: true,
      elementBlur: true,
    },
    glass: {
      enabled: false,
      shaderFile: 'shaders/glass.agsl',
      shaderCode: DEFAULT_LIQUID_GLASS_AGSL,
      blur: 10,
      margin: 20,
      outline: true,
      shadow: true,
      uniforms: { tintAlpha: 0.35, bevel: 16, strength: 12, spread: 0.08, saturation: 1.3, rimAlpha: 0.5, sheen: 0.12 },
      fallbackTint: '#CC0A0E1C',
      fallbackRim: '#40FFFFFF',
      fallbackSheen: 0.12,
    },
    bar: {
      enabled: false,
      height: 64,
      side: 24,
      corner: 32,
      glass: true,
      fill: '',
      labels: 'selected',
      indicatorType: 'pill',
      indicatorColor: '#2AFFFFFF',
      activeColor: 'accent',
      inactiveColor: '#99FFFFFF',
      tabs: [
        { tab: 'home', label: 'Home' },
        { tab: 'search', label: 'Search' },
        { tab: 'library', label: 'Library' },
        { tab: 'settings', label: 'Settings' },
      ],
    },
    floating: {
      enabled: false,
      bubbleColors: ['#CC0A0E1C', '#CC182038'],
      gradient: 'vertical',
      ink: '#FFFFFF',
      waiting: '#88FFFFFF',
      corner: 22,
      tail: false,
      border: 1,
      borderColor: '#33FFFFFF',
      coverShape: 'rounded',
      coverCorner: 12,
      opacity: 0.94,
      blur: 22,
    },
    settings: [],
    customShaders: [],
  }),

  blankCanvas: () => ({
    id: 'custom-skin',
    name: 'My Custom Skin',
    version: '1.0.0',
    description: 'Custom layered skin created in Mochy Skin Studio',
    author: 'You',
    fontScope: 'player',
    designWidth: 390,
    designHeight: 800,
    playerName: 'Custom Skin',
    playerDim: 0.2,
    playerPadding: 24,
    playerAlign: 'center',
    playerScroll: false,
    playerHandle: true,
    menuLayout: 'grid',
    menuSide: 'end',
    menuStyle: DEFAULT_MENU_STYLE(),
    menuItems: DEFAULT_MENU_ITEMS(),
    includeMenus: false,
    includeBackgrounds: false,
    sheetStyle: DEFAULT_SHEET_STYLE(),
    mini: DEFAULT_MINI_CONFIG({ enabled: false }),
    sheets: DEFAULT_SHEETS_CONFIG(),
    lyricsPage: DEFAULT_LYRICS_PAGE(),
    queuePage: DEFAULT_QUEUE_PAGE(),
    theme: DEFAULT_THEME_CONFIG(),
    badgeTag: 'Apariencia',
    backgrounds: [{ id: 'bg-1', type: 'ambient', opacity: 1 }],
    layers: [
      createBaseLayer({
        id: 'b-cover',
        name: 'Cover',
        type: 'cover',
        x: 45,
        y: 120,
        width: 300,
        height: 300,
        corner: 24,
        props: { coverShape: 'rounded', coverShadow: true },
      }),
      createBaseLayer({
        id: 'b-title',
        name: 'Title',
        type: 'title',
        x: 32,
        y: 460,
        width: 326,
        height: 34,
        props: { fontSize: 24, fontWeight: 'bold', color: 'ink', align: 'center' },
      }),
      createBaseLayer({
        id: 'b-artist',
        name: 'Artist',
        type: 'artist',
        x: 32,
        y: 498,
        width: 326,
        height: 24,
        props: { fontSize: 16, fontWeight: 'medium', color: 'inkSoft', align: 'center' },
      }),
      createBaseLayer({
        id: 'b-progress',
        name: 'Progress',
        type: 'progress',
        x: 32,
        y: 560,
        width: 326,
        height: 34,
        props: { barStyle: 'line', color: 'ink', trackColor: '#33FFFFFF', showTimes: true },
      }),
      ...createSeparatedControlButtons({
        prefix: 'b-ctrl',
        x: 65,
        y: 624,
        width: 260,
        height: 64,
        controlsStyle: 'circles',
        playSize: 52,
        color: '#22FFFFFF',
        playColor: '#36FFFFFF',
        iconColor: 'ink',
      }),
    ],
    look: {
      playerStyle: 'MODULE',
      bottomBar: 'FROSTED',
      homeStyle: 'MOCHYY',
      playlistStyle: 'FLOW',
      accentColor: '#38BDF8',
      dynamicTheme: true,
      pureBlack: false,
      thumbnailCornerRadius: 20,
      lyricsMotionStyle: 'MOTION',
      blur: true,
      blurQuality: 'HIGH',
      blurStrengthPx: 26,
      enableProgressiveBlur: true,
      elementBlur: true,
    },
    glass: {
      enabled: false,
      shaderFile: 'shaders/glass.agsl',
      shaderCode: DEFAULT_LIQUID_GLASS_AGSL,
      blur: 7,
      margin: 22,
      outline: true,
      shadow: true,
      uniforms: { tintAlpha: 0.42, bevel: 18, strength: 14, spread: 0.06, saturation: 1.35, rimAlpha: 0.55, sheen: 0.1 },
      fallbackTint: '#CC12141A',
      fallbackRim: '#40FFFFFF',
      fallbackSheen: 0.12,
    },
    bar: {
      enabled: false,
      height: 64,
      side: 24,
      corner: 32,
      glass: true,
      fill: '',
      labels: 'selected',
      indicatorType: 'pill',
      indicatorColor: '#2AFFFFFF',
      activeColor: 'accent',
      inactiveColor: '#99FFFFFF',
      tabs: [
        { tab: 'home', label: 'Home' },
        { tab: 'search', label: 'Search' },
        { tab: 'library', label: 'Library' },
        { tab: 'settings', label: 'Settings' },
      ],
    },
    floating: {
      enabled: false,
      bubbleColors: ['#CC161024', '#CC241538'],
      gradient: 'diagonal',
      ink: '#FFFFFF',
      waiting: '#99FFFFFF',
      corner: 24,
      tail: false,
      border: 1,
      borderColor: '#33FFFFFF',
      coverShape: 'rounded',
      coverCorner: 10,
      opacity: 0.94,
      blur: 24,
    },
    settings: [],
    customShaders: [],
  }),
};
