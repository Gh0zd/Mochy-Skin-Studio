import { LYRICS_AGSL_PRESETS } from '../data/presets';
import { LayerNode } from '../types/mochy';

export type LyricsTemplateId =
  | 'karaoke_pro'
  | 'prism_rainbow'
  | 'neon_lines'
  | 'accent_glow'
  | 'flow_smooth'
  | 'terminal_prefix'
  | 'single_subtitle'
  | 'expressive_word'
  | 'mochy_full';

export interface LyricsTemplateDef {
  id: LyricsTemplateId;
  label: string;
  description: string;
  propsPatch: Partial<LayerNode['props']>;
  /** Recommended minimum height when switching from a compact 1-line flow block */
  recommendedMinHeight: number;
}

const PRISM_BLOB_PRESET = LYRICS_AGSL_PRESETS[0];
const PRISM_RANDOM_PRESET = LYRICS_AGSL_PRESETS[1];
const ACCENT_SWEEP_PRESET = LYRICS_AGSL_PRESETS[2];

export const LYRICS_STYLE_TEMPLATES: LyricsTemplateDef[] = [
  {
    id: 'karaoke_pro',
    label: 'Karaoke Pro',
    description: 'Estilo enfocado con barrido karaoke y desenfoque suave en líneas cercanas.',
    recommendedMinHeight: 150,
    propsPatch: {
      lyricsStyle: 'custom',
      lyricsLines: 3,
      lyricsGap: 10,
      lyricsAnchor: 0.35,
      fontSize: 22,
      align: 'start',
      sweep: true,
      edgeFade: true,
      color: 'inkSoft',
      activeColor: 'ink',
      sungColor: 'accent',
      lyricsPrefix: '',
      lyricsBlur: 0,
      pastBlur: 2,
      nextBlur: 2,
      lyricsFillShaderCode: undefined,
      lyricsFillShaderFile: undefined,
    },
  },
  {
    id: 'prism_rainbow',
    label: 'Arcoíris Prisma',
    description: 'Barrido multicolor shader AGSL (coral → oro → menta → azul).',
    recommendedMinHeight: 150,
    propsPatch: {
      lyricsStyle: 'custom',
      lyricsLines: 3,
      lyricsGap: 12,
      lyricsAnchor: 0.38,
      fontSize: 23,
      align: 'center',
      sweep: true,
      edgeFade: true,
      color: '#88FFFFFF',
      activeColor: '#FFFFFF',
      sungColor: '#FA6160',
      lyricsPrefix: '',
      lyricsBlur: 0,
      pastBlur: 2,
      nextBlur: 2,
      lyricsFillShaderCode: PRISM_BLOB_PRESET.code,
      lyricsFillShaderFile: PRISM_BLOB_PRESET.filename,
    },
  },
  {
    id: 'neon_lines',
    label: 'Neón por Línea',
    description: 'Cada verso toma un color vibrante distinto con shader AGSL.',
    recommendedMinHeight: 160,
    propsPatch: {
      lyricsStyle: 'custom',
      lyricsLines: 4,
      lyricsGap: 10,
      lyricsAnchor: 0.35,
      fontSize: 21,
      align: 'center',
      sweep: true,
      edgeFade: true,
      color: '#88FFFFFF',
      activeColor: '#FFFFFF',
      sungColor: '#22D3EE',
      lyricsPrefix: '',
      lyricsBlur: 0,
      pastBlur: 1,
      nextBlur: 1,
      lyricsFillShaderCode: PRISM_RANDOM_PRESET.code,
      lyricsFillShaderFile: PRISM_RANDOM_PRESET.filename,
    },
  },
  {
    id: 'accent_glow',
    label: 'Acento Shader',
    description: 'Relleno dinámico conectado al color acento de la carátula.',
    recommendedMinHeight: 150,
    propsPatch: {
      lyricsStyle: 'custom',
      lyricsLines: 3,
      lyricsGap: 12,
      lyricsAnchor: 0.4,
      fontSize: 22,
      align: 'start',
      sweep: true,
      edgeFade: true,
      color: 'inkSoft',
      activeColor: 'ink',
      sungColor: 'accent',
      lyricsPrefix: '',
      lyricsBlur: 0,
      pastBlur: 1,
      nextBlur: 1,
      lyricsFillShaderCode: ACCENT_SWEEP_PRESET.code,
      lyricsFillShaderFile: ACCENT_SWEEP_PRESET.filename,
    },
  },
  {
    id: 'flow_smooth',
    label: 'Flow Fluido',
    description: 'Desplazamiento fluido centrado con desvanecido suave en bordes.',
    recommendedMinHeight: 130,
    propsPatch: {
      lyricsStyle: 'flow',
      fontSize: 17,
      align: 'center',
      sweep: true,
      edgeFade: true,
      lyricsPrefix: '',
      color: 'inkSoft',
      activeColor: 'ink',
      sungColor: 'accent',
      lyricsBlur: 0,
      pastBlur: 1,
      nextBlur: 1,
      lyricsFillShaderCode: undefined,
      lyricsFillShaderFile: undefined,
    },
  },
  {
    id: 'terminal_prefix',
    label: 'Prefijo >',
    description: 'Línea activa marcada con prefijo (> ) y nitidez completa.',
    recommendedMinHeight: 120,
    propsPatch: {
      lyricsStyle: 'flow',
      fontSize: 15,
      align: 'start',
      sweep: true,
      edgeFade: false,
      lyricsPrefix: '> ',
      color: '#7A34D399',
      activeColor: '#34D399',
      sungColor: '#6EE7B7',
      lyricsBlur: 0,
      pastBlur: 0,
      nextBlur: 0,
      lyricsFillShaderCode: undefined,
      lyricsFillShaderFile: undefined,
    },
  },
  {
    id: 'single_subtitle',
    label: 'Subtítulo (1 línea)',
    description: 'Barra limpia de 1 sola línea sincronizada para reproductores compactos.',
    recommendedMinHeight: 60,
    propsPatch: {
      lyricsStyle: 'custom',
      lyricsLines: 1,
      lyricsGap: 4,
      lyricsAnchor: 0.5,
      fontSize: 17,
      align: 'center',
      sweep: true,
      edgeFade: false,
      color: '#99FFFFFF',
      activeColor: '#FFFFFF',
      sungColor: 'accent',
      lyricsPrefix: '',
      lyricsBlur: 0,
      pastBlur: 0,
      nextBlur: 0,
      lyricsFillShaderCode: undefined,
      lyricsFillShaderFile: undefined,
    },
  },
  {
    id: 'expressive_word',
    label: 'Expresivo',
    description: 'Animación nativa por palabra con tipografía protagonista.',
    recommendedMinHeight: 140,
    propsPatch: {
      lyricsStyle: 'expressive',
      fontSize: 24,
      align: 'center',
      color: 'inkSoft',
      activeColor: 'ink',
      lyricsPrefix: '',
      lyricsBlur: 0,
      pastBlur: 0,
      nextBlur: 0,
      lyricsFillShaderCode: undefined,
      lyricsFillShaderFile: undefined,
    },
  },
  {
    id: 'mochy_full',
    label: 'Vista Completa',
    description: 'Vista nativa oficial de Mochy con cabecera de canción opcional.',
    recommendedMinHeight: 240,
    propsPatch: {
      lyricsStyle: 'mochy',
      header: true,
      lyricsPrefix: '',
      lyricsFillShaderCode: undefined,
      lyricsFillShaderFile: undefined,
    },
  },
];

export function detectActiveLyricsTemplate(props: LayerNode['props']): LyricsTemplateId {
  const style = props.lyricsStyle || 'flow';
  if (style === 'mochy') return 'mochy_full';
  if (style === 'expressive') return 'expressive_word';
  if (style === 'flow') {
    return props.lyricsPrefix?.trim() ? 'terminal_prefix' : 'flow_smooth';
  }
  const hasShader = Boolean(props.lyricsFillShaderCode?.trim());
  const shaderFile = (props.lyricsFillShaderFile || '').toLowerCase();
  if (hasShader) {
    if (shaderFile.includes('lyrics_blob') || props.lyricsFillShaderCode?.includes('rampPt')) {
      return 'prism_rainbow';
    }
    if (shaderFile.includes('lyrics_random') || props.lyricsFillShaderCode?.includes('palette(')) {
      return 'neon_lines';
    }
    return 'accent_glow';
  }
  if ((props.lyricsLines ?? 3) === 1) return 'single_subtitle';
  return 'karaoke_pro';
}

export function buildLyricsTemplateLayerPatch(
  layer: LayerNode,
  template: LyricsTemplateDef
): Partial<LayerNode> {
  const nextStyle = template.propsPatch.lyricsStyle || 'flow';
  const minH = nextStyle === 'mochy' ? 40 : nextStyle === 'flow' ? 16 : 60;
  const maxH = nextStyle === 'mochy' ? 1200 : 800;
  let nextHeight = layer.height;
  if (nextHeight < minH) {
    nextHeight = Math.max(minH, template.recommendedMinHeight);
  }
  if (nextHeight > maxH) {
    nextHeight = maxH;
  }
  return {
    height: nextHeight,
    props: {
      ...layer.props,
      ...template.propsPatch,
    },
  };
}
