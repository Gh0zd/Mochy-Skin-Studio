import { LayerNode, LayerType, MochyProject } from '../types/mochy';

/**
 * Official Mochy color token set (02-player-propio.md & 07-hallazgos-parser-real.md).
 * Never emit invented tokens into manifest.json.
 */
export const OFFICIAL_MOCHY_COLOR_TOKENS = [
  'ink',
  'inkSoft',
  'played',
  'remaining',
  'chip',
  'cover',
  'accent',
] as const;

export type OfficialMochyColorToken = (typeof OFFICIAL_MOCHY_COLOR_TOKENS)[number];

export interface LayerStyleTemplate {
  id: string;
  nombre: string;
  aplicaA: LayerType[];
  descripcion?: string;
  parche: (layer: LayerNode) => Partial<LayerNode>;
  miniatura: {
    kind:
      | 'cover_rounded'
      | 'cover_vinyl'
      | 'cover_3d'
      | 'cover_square'
      | 'cover_flat'
      | 'lyrics_flow'
      | 'lyrics_custom'
      | 'lyrics_mochy'
      | 'lyrics_prefix'
      | 'lyrics_accent'
      | 'btn_circle'
      | 'btn_plain'
      | 'btn_glass'
      | 'btn_pill'
      | 'btn_outline'
      | 'vol_pill'
      | 'vol_thick'
      | 'vol_line'
      | 'vol_thumb'
      | 'text_bold'
      | 'text_light'
      | 'text_accent'
      | 'text_soft'
      | 'queue_preview'
      | 'queue_card'
      | 'queue_mochy'
      | 'box_glass'
      | 'box_gradient'
      | 'box_border'
      | 'box_dark'
      | 'viz_bars'
      | 'viz_wave'
      | 'viz_ring'
      | 'viz_dots'
      | 'prog_pill'
      | 'prog_line'
      | 'prog_neon';
  };
}

export const LAYER_STYLE_TEMPLATES: LayerStyleTemplate[] = [
  // --- COVER ---
  {
    id: 'cover_classic',
    nombre: 'Clásica',
    aplicaA: ['cover'],
    parche: (l) => ({
      rotateX: 0,
      rotateY: 0,
      corner: 20,
      animate: '',
      filters: { ...l.filters, dropShadow: true },
      props: { ...l.props, coverShape: 'rounded', coverShadow: true, strokeWidth: 0 },
    }),
    miniatura: { kind: 'cover_rounded' },
  },
  {
    id: 'cover_vinyl',
    nombre: 'Vinilo Gir.',
    aplicaA: ['cover'],
    parche: (l) => ({
      rotateX: 0,
      rotateY: 0,
      animate: 'spin',
      animateDuration: 12000,
      filters: { ...l.filters, dropShadow: true },
      props: { ...l.props, coverShape: 'circle', coverShadow: true },
    }),
    miniatura: { kind: 'cover_vinyl' },
  },
  {
    id: 'cover_3d',
    nombre: 'Tarjeta 3D',
    aplicaA: ['cover'],
    parche: (l) => ({
      rotateX: 12,
      rotateY: -18,
      corner: 24,
      filters: { ...l.filters, dropShadow: true },
      props: { ...l.props, coverShape: 'rounded', coverShadow: true },
    }),
    miniatura: { kind: 'cover_3d' },
  },
  {
    id: 'cover_frame',
    nombre: 'Marco',
    aplicaA: ['cover'],
    parche: (l) => ({
      rotateX: 0,
      rotateY: 0,
      corner: 0,
      filters: { ...l.filters, dropShadow: false },
      props: { ...l.props, coverShape: 'square', coverShadow: false },
    }),
    miniatura: { kind: 'cover_square' },
  },
  {
    id: 'cover_flat',
    nombre: 'Plana',
    aplicaA: ['cover'],
    parche: (l) => ({
      rotateX: 0,
      rotateY: 0,
      corner: 12,
      animate: '',
      filters: { ...l.filters, dropShadow: false },
      props: { ...l.props, coverShape: 'rounded', coverShadow: false, strokeWidth: 0 },
    }),
    miniatura: { kind: 'cover_flat' },
  },

  // --- LYRICS ---
  {
    id: 'lyrics_flow',
    nombre: 'Flow',
    aplicaA: ['lyrics'],
    parche: (l) => ({
      props: {
        ...l.props,
        lyricsStyle: 'flow',
        activeColor: 'ink',
        sungColor: 'inkSoft',
        edgeFade: true,
        sweep: true,
        lyricsBlur: 3,
      },
    }),
    miniatura: { kind: 'lyrics_flow' },
  },
  {
    id: 'lyrics_custom_glow',
    nombre: 'Glow',
    aplicaA: ['lyrics'],
    parche: (l) => ({
      props: {
        ...l.props,
        lyricsStyle: 'custom',
        activeColor: 'accent',
        sungColor: 'inkSoft',
        edgeFade: true,
        lyricsBlur: 4,
      },
    }),
    miniatura: { kind: 'lyrics_custom' },
  },
  {
    id: 'lyrics_mochy',
    nombre: 'Mochy',
    aplicaA: ['lyrics'],
    parche: (l) => ({
      props: {
        ...l.props,
        lyricsStyle: 'mochy',
        activeColor: 'ink',
        lyricsBlur: 0,
      },
    }),
    miniatura: { kind: 'lyrics_mochy' },
  },
  {
    id: 'lyrics_terminal',
    nombre: 'Prefijo >',
    aplicaA: ['lyrics'],
    parche: (l) => ({
      props: {
        ...l.props,
        lyricsStyle: 'flow',
        activeColor: 'accent',
        lyricsPrefix: '> ',
        lyricsBlur: 0,
      },
    }),
    miniatura: { kind: 'lyrics_prefix' },
  },
  {
    id: 'lyrics_accent',
    nombre: 'Acento',
    aplicaA: ['lyrics'],
    parche: (l) => ({
      props: {
        ...l.props,
        lyricsStyle: 'flow',
        activeColor: 'accent',
        sungColor: '#66FFFFFF',
        sweep: true,
        edgeFade: true,
      },
    }),
    miniatura: { kind: 'lyrics_accent' },
  },

  // --- BUTTON ---
  {
    id: 'btn_circle',
    nombre: 'Círculo',
    aplicaA: ['button'],
    parche: (l) => ({
      corner: 99,
      filters: { ...l.filters, glassFrost: 0, dropShadow: false },
      props: {
        ...l.props,
        fillColor: 'chip',
        color: 'ink',
        strokeWidth: 0,
        gradientColors: undefined,
      },
    }),
    miniatura: { kind: 'btn_circle' },
  },
  {
    id: 'btn_plain',
    nombre: 'Solo icono',
    aplicaA: ['button'],
    parche: (l) => ({
      filters: { ...l.filters, glassFrost: 0, dropShadow: false },
      props: {
        ...l.props,
        fillColor: 'none',
        color: 'ink',
        strokeWidth: 0,
        gradientColors: undefined,
      },
    }),
    miniatura: { kind: 'btn_plain' },
  },
  {
    id: 'btn_glass',
    nombre: 'Cristal',
    aplicaA: ['button'],
    parche: (l) => ({
      corner: 24,
      filters: { ...l.filters, glassFrost: 20, dropShadow: false },
      props: {
        ...l.props,
        fillColor: '#26FFFFFF',
        color: 'ink',
        strokeWidth: 1,
        strokeColor: '#40FFFFFF',
        gradientColors: undefined,
      },
    }),
    miniatura: { kind: 'btn_glass' },
  },
  {
    id: 'btn_pill',
    nombre: 'Acento',
    aplicaA: ['button'],
    parche: (l) => ({
      corner: 99,
      filters: { ...l.filters, glassFrost: 0, dropShadow: true },
      props: {
        ...l.props,
        fillColor: 'accent',
        color: '#0B0B0D',
        strokeWidth: 0,
        gradientColors: undefined,
      },
    }),
    miniatura: { kind: 'btn_pill' },
  },
  {
    id: 'btn_outline',
    nombre: 'Borde',
    aplicaA: ['button'],
    parche: (l) => ({
      corner: 16,
      filters: { ...l.filters, glassFrost: 0, dropShadow: false },
      props: {
        ...l.props,
        fillColor: '#00000000',
        color: 'ink',
        strokeWidth: 1.5,
        strokeColor: 'ink',
        gradientColors: undefined,
      },
    }),
    miniatura: { kind: 'btn_outline' },
  },

  // --- VOLUME ---
  {
    id: 'vol_pill',
    nombre: 'Píldora',
    aplicaA: ['volume'],
    parche: (l) => ({
      props: { ...l.props, barStyle: 'pill', color: 'accent', trackColor: 'remaining' },
    }),
    miniatura: { kind: 'vol_pill' },
  },
  {
    id: 'vol_thick',
    nombre: 'Gruesa',
    aplicaA: ['volume'],
    parche: (l) => ({
      props: { ...l.props, barStyle: 'thick', color: 'played', trackColor: 'remaining' },
    }),
    miniatura: { kind: 'vol_thick' },
  },
  {
    id: 'vol_line',
    nombre: 'Línea',
    aplicaA: ['volume'],
    parche: (l) => ({
      props: { ...l.props, barStyle: 'line', color: 'ink', trackColor: 'remaining' },
    }),
    miniatura: { kind: 'vol_line' },
  },
  {
    id: 'vol_thumb',
    nombre: 'Con iconos',
    aplicaA: ['volume'],
    parche: (l) => ({
      props: { ...l.props, barStyle: 'pill', color: 'accent', trackColor: 'remaining', volumeIcons: true },
    }),
    miniatura: { kind: 'vol_thumb' },
  },

  // --- TITLE / ARTIST / ALBUM ---
  {
    id: 'txt_bold',
    nombre: 'Titular',
    aplicaA: ['title', 'artist', 'album', 'text'],
    parche: (l) => ({
      props: { ...l.props, fontSize: l.type === 'title' ? 24 : 15, fontWeight: 'bold', color: 'ink' },
    }),
    miniatura: { kind: 'text_bold' },
  },
  {
    id: 'txt_light',
    nombre: 'Editorial',
    aplicaA: ['title', 'artist', 'album', 'text'],
    parche: (l) => ({
      props: { ...l.props, fontSize: l.type === 'title' ? 22 : 14, fontWeight: 'light', color: 'ink' },
    }),
    miniatura: { kind: 'text_light' },
  },
  {
    id: 'txt_accent',
    nombre: 'Acento',
    aplicaA: ['title', 'artist', 'album', 'text'],
    parche: (l) => ({
      props: { ...l.props, fontWeight: 'semibold', color: 'accent' },
    }),
    miniatura: { kind: 'text_accent' },
  },
  {
    id: 'txt_soft',
    nombre: 'Sutil',
    aplicaA: ['title', 'artist', 'album', 'text'],
    parche: (l) => ({
      props: { ...l.props, fontSize: l.type === 'title' ? 18 : 13, fontWeight: 'medium', color: 'inkSoft' },
    }),
    miniatura: { kind: 'text_soft' },
  },

  // --- QUEUE ---
  {
    id: 'queue_preview',
    nombre: 'Compacta',
    aplicaA: ['queue'],
    parche: (l) => ({
      props: { ...l.props, queueStyle: 'preview', color: 'ink' },
    }),
    miniatura: { kind: 'queue_preview' },
  },
  {
    id: 'queue_cards',
    nombre: 'Tarjetas',
    aplicaA: ['queue'],
    parche: (l) => ({
      corner: 16,
      filters: { ...l.filters, glassFrost: 16 },
      props: { ...l.props, queueStyle: 'preview', color: 'ink' },
    }),
    miniatura: { kind: 'queue_card' },
  },
  {
    id: 'queue_mochy',
    nombre: 'Mochy',
    aplicaA: ['queue'],
    parche: (l) => ({
      filters: { ...l.filters, glassFrost: 0 },
      props: { ...l.props, queueStyle: 'mochy', fillColor: undefined },
    }),
    miniatura: { kind: 'queue_mochy' },
  },

  // --- BOX ---
  {
    id: 'box_glass',
    nombre: 'Cristal',
    aplicaA: ['box'],
    parche: (l) => ({
      corner: 24,
      filters: { ...l.filters, glassFrost: 24, dropShadow: false },
      props: {
        ...l.props,
        fillColor: '#26FFFFFF',
        strokeWidth: 1,
        strokeColor: '#3DFFFFFF',
        gradientColors: undefined,
      },
    }),
    miniatura: { kind: 'box_glass' },
  },
  {
    id: 'box_gradient',
    nombre: 'Degradado',
    aplicaA: ['box'],
    parche: (l) => ({
      corner: 22,
      filters: { ...l.filters, glassFrost: 0, dropShadow: true },
      props: {
        ...l.props,
        fillColor: undefined,
        gradientColors: ['#CC1B1F30', '#CC2B1D3B'],
        strokeWidth: 0,
      },
    }),
    miniatura: { kind: 'box_gradient' },
  },
  {
    id: 'box_border',
    nombre: 'Contorno',
    aplicaA: ['box'],
    parche: (l) => ({
      corner: 16,
      filters: { ...l.filters, glassFrost: 0, dropShadow: false },
      props: {
        ...l.props,
        fillColor: '#12FFFFFF',
        strokeWidth: 1.5,
        strokeColor: 'accent',
        gradientColors: undefined,
      },
    }),
    miniatura: { kind: 'box_border' },
  },
  {
    id: 'box_dark',
    nombre: 'Tarjeta',
    aplicaA: ['box'],
    parche: (l) => ({
      corner: 20,
      filters: { ...l.filters, glassFrost: 0, dropShadow: true },
      props: {
        ...l.props,
        fillColor: '#CC141418',
        strokeWidth: 1,
        strokeColor: '#24FFFFFF',
        gradientColors: undefined,
      },
    }),
    miniatura: { kind: 'box_dark' },
  },
];

export function getTemplatesForLayerType(layerType: LayerType): LayerStyleTemplate[] {
  return LAYER_STYLE_TEMPLATES.filter((t) => t.aplicaA.includes(layerType));
}

export interface GlobalInheritanceItem {
  key: 'accent' | 'ink' | 'corner' | 'glass' | 'font';
  label: string;
  usingGlobal: boolean;
  globalDisplay: string;
  applyGlobal: (layer: LayerNode, project?: MochyProject) => Partial<LayerNode>;
  applyCustom: (layer: LayerNode, project?: MochyProject) => Partial<LayerNode>;
}

export function getLayerInheritanceItems(
  layer: LayerNode,
  project?: MochyProject
): GlobalInheritanceItem[] {
  const globalAccent = project?.look?.accentColor || 'accent';
  const globalCorner = Math.max(0, Math.min(80, Number(project?.look?.thumbnailCornerRadius ?? 18)));
  const globalGlass = project?.look?.blur !== false ? 20 : 0;
  const items: GlobalInheritanceItem[] = [];

  if (
    layer.type === 'progress' ||
    layer.type === 'volume' ||
    layer.type === 'visualizer'
  ) {
    const val = layer.props.color || 'accent';
    items.push({
      key: 'accent',
      label: 'Acento',
      usingGlobal: val === 'accent' || val === 'played',
      globalDisplay: 'accent',
      applyGlobal: (l) => ({ props: { ...l.props, color: 'accent' } }),
      applyCustom: (l) => ({
        props: {
          ...l.props,
          color: globalAccent.startsWith('#') ? globalAccent : '#2680EB',
        },
      }),
    });
  }

  if (
    layer.type === 'title' ||
    layer.type === 'artist' ||
    layer.type === 'album' ||
    layer.type === 'text' ||
    layer.type === 'time' ||
    layer.type === 'button' ||
    layer.type === 'lyrics'
  ) {
    const val =
      (layer.type === 'lyrics' ? layer.props.activeColor : layer.props.color) || 'ink';
    items.push({
      key: 'ink',
      label: 'Texto',
      usingGlobal: val === 'ink' || val === 'inkSoft',
      globalDisplay: val === 'inkSoft' ? 'inkSoft' : 'ink',
      applyGlobal: (l) => ({
        props:
          l.type === 'lyrics'
            ? { ...l.props, activeColor: 'ink', color: 'ink' }
            : { ...l.props, color: l.type === 'artist' ? 'inkSoft' : 'ink' },
      }),
      applyCustom: (l) => ({
        props:
          l.type === 'lyrics'
            ? { ...l.props, activeColor: '#FFFFFF', color: '#FFFFFF' }
            : { ...l.props, color: '#FFFFFF' },
      }),
    });
  }

  if (layer.type === 'cover' || layer.type === 'box' || layer.type === 'button' || layer.type === 'raster') {
    const currentCorner = layer.corner;
    const usingGlobal = currentCorner === globalCorner;
    items.push({
      key: 'corner',
      label: 'Esquina',
      usingGlobal,
      globalDisplay: `${globalCorner} dp`,
      applyGlobal: () => ({ corner: globalCorner }),
      applyCustom: () => ({
        corner: currentCorner === globalCorner ? Math.min(80, globalCorner + 8) : currentCorner,
      }),
    });
  }

  if (layer.type === 'box' || layer.type === 'button' || layer.type === 'queue') {
    const curGlass = layer.filters.glassFrost ?? 0;
    const usingGlobal = curGlass === globalGlass;
    items.push({
      key: 'glass',
      label: 'Cristal',
      usingGlobal,
      globalDisplay: globalGlass > 0 ? `${globalGlass} dp` : 'Sin blur',
      applyGlobal: (l) => ({ filters: { ...l.filters, glassFrost: globalGlass } }),
      applyCustom: (l) => ({
        filters: { ...l.filters, glassFrost: globalGlass > 0 ? 0 : 18 },
      }),
    });
  }

  return items;
}
