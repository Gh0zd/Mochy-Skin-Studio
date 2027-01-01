import { LayerNode, LayerType } from '../types/mochy';
import { ModuleContextKind } from '../data/mochyCapabilities';
import { CanvasViewKind, MOCHY_STATEFUL_ACTIONS } from './mochySanitizer';

export interface LayerAnimationCapabilities {
  allowClickAnimation: boolean;
  clickReasonIfDisabled?: string;
  allowRotate: boolean;
  allow3DTilt: boolean;
  allowSelfBlur: boolean;
  allowScaleXY: boolean;
  allowLyricsClocks: boolean;
  allowLyricsEvents: boolean;
  isLayoutOrReadingBlock: boolean;
  allowedPresetIds: string[];
  allowedStarterIds: string[];
  allowedLoopPresets: string[];
  allowedEnterPresets: string[];
  recommendedEvents: string[];
}

export interface LayerAppearanceCapabilities {
  supportsSelfBlur: boolean;
  supportsCorner: boolean;
  cornerLabel: string;
  supportsFill: boolean;
  supportsStroke: boolean;
  supportsShadow: boolean;
  supportsGlass: boolean;
  supportsRichGlass: boolean;
  supportsBoxCaller: boolean;
  supportsLyricsLineBlur: boolean;
  supportsLyricsAgsl: boolean;
  isButtonIconOnly: boolean;
  isButtonBoxCompiled: boolean;
  isStatefulButtonCaller: boolean;
}

const WIDTHLESS_TYPES = new Set<LayerType>([
  'title',
  'artist',
  'album',
  'text',
  'time',
  'lyrics',
  'queue',
  'visualizer',
  'volume',
  'controls',
]);

export function hasLayerCallerConfigured(layer: LayerNode): boolean {
  const p = layer.props;
  return Boolean(
    p.callerType ||
      p.action ||
      p.sheet ||
      p.openSheet ||
      p.sheetPage ||
      p.route ||
      p.toggle ||
      p.setKey ||
      p.toggleSetting ||
      p.setSettingKey ||
      p.link ||
      p.page ||
      p.search
  );
}

export function isStatefulCallerLayer(layer: LayerNode): boolean {
  const ct = layer.props.callerType || (layer.props.action ? 'action' : undefined);
  if (ct === 'action') {
    const act = layer.props.action || 'like';
    return MOCHY_STATEFUL_ACTIONS.has(act);
  }
  return ct === 'toggle' || ct === 'set' || ct === 'toggleSetting' || ct === 'setSetting';
}

export function isButtonIconOnlyLayer(layer: LayerNode): boolean {
  if (layer.type !== 'button') return false;
  return (
    (layer.props.fillColor === 'none' || layer.props.fillColor === '#00000000' || !layer.props.fillColor) &&
    (layer.props.strokeWidth ?? 0) === 0 &&
    !layer.filters.glassFrost &&
    !layer.filters.dropShadow &&
    !(layer.props.gradientColors && layer.props.gradientColors.length >= 2)
  );
}

export function isButtonBoxCompiledLayer(layer: LayerNode): boolean {
  if (layer.type !== 'button') return false;
  const kind =
    layer.props.buttonKind ||
    (layer.props.buttonImage ? 'image' : layer.props.svgPathD ? 'svg' : 'icon');
  const hasLabel = Boolean(layer.props.text && layer.props.text.trim().length > 0);
  if (kind === 'svg' && Boolean(layer.props.svgPathD)) return true;
  if (hasLabel) return true;
  return !isButtonIconOnlyLayer(layer);
}

export function getLayerAnimationCapabilities(
  layer: LayerNode,
  viewContext: ModuleContextKind | CanvasViewKind = 'player'
): LayerAnimationCapabilities {
  const t = layer.type;
  const isRingViz = t === 'visualizer' && (layer.props.vizStyle || 'bars') === 'ring';
  const isLineShape = t === 'shape' && (layer.props.shapeKind || 'rect') === 'line';
  const isInteractiveCallerLayer =
    (t === 'box' || t === 'raster' || t === 'artist') && hasLayerCallerConfigured(layer);

  const allowClickAnimation = t === 'button' || t === 'controls' || isInteractiveCallerLayer;
  const clickReasonIfDisabled =
    t === 'box' || t === 'raster'
      ? 'Añade primero un caller o acción al tocar para habilitar animación al pulsar.'
      : t === 'artist'
      ? 'Activa "Ir a ver el artista" en Contenido para habilitar animación al pulsar.'
      : undefined;

  const allowRotate =
    t === 'cover' ||
    t === 'raster' ||
    t === 'button' ||
    t === 'box' ||
    t === 'shape' ||
    t === 'path' ||
    t === 'stack' ||
    isRingViz;

  // 07-hallazgos-parser-real.md: SkinPlayerParser.styled() wraps every block type,
  // so `mochyCompiler.ts` still supports rotateX/rotateY poses if present in JSON.
  // For buttons specifically, UI replaces 3D controls with tactile press presets (`press_pop` / `softpress`).
  const allow3DTilt = t !== 'button';

  const allowSelfBlur = t !== 'blur';

  const allowScaleXY =
    t === 'cover' ||
    t === 'raster' ||
    t === 'box' ||
    t === 'button' ||
    t === 'shape' ||
    t === 'path' ||
    t === 'visualizer' ||
    t === 'progress';

  const isLayoutOrReadingBlock =
    t === 'lyrics' ||
    t === 'queue' ||
    t === 'scroll' ||
    t === 'row' ||
    t === 'column' ||
    t === 'bottomBar';

  const allowLyricsClocks = viewContext === 'player' || viewContext === 'lyricsPage' || viewContext === 'mini';
  const allowLyricsEvents = viewContext !== 'queuePage';

  // Preset pills tailored cleanly per layer type + option
  let allowedPresetIds: string[];
  if (t === 'cover' || t === 'raster') {
    const isCircleCover = t === 'cover' && layer.props.coverShape === 'circle';
    allowedPresetIds = isCircleCover
      ? ['none', 'turn', 'vinyl', 'bass', 'card3d', 'float', 'breathe_cover', 'soft_fade']
      : ['none', 'vinyl', 'card3d', 'bass', 'float', 'turn', 'breathe_cover', 'soft_fade'];
  } else if (t === 'button' || isInteractiveCallerLayer) {
    const isLikeBtn = t === 'button' && (layer.props.callerType || 'action') === 'action' && (layer.props.action || 'like') === 'like';
    allowedPresetIds = isLikeBtn
      ? ['none', 'press_pop', 'jelly', 'neon', 'bass', 'soft_fade']
      : ['none', 'press_pop', 'jelly', 'bass', 'float', 'soft_fade'];
  } else if (t === 'controls') {
    allowedPresetIds = ['none', 'jelly', 'bass', 'soft_fade'];
  } else if (t === 'visualizer') {
    allowedPresetIds = isRingViz
      ? ['none', 'turn', 'bass', 'viz_glow', 'soft_fade']
      : ['none', 'bass', 'viz_glow', 'soft_fade'];
  } else if (t === 'progress' || t === 'volume') {
    allowedPresetIds = ['none', 'soft_fade', 'slider_pause'];
  } else if (t === 'title' || t === 'artist' || t === 'album' || t === 'text' || t === 'time') {
    allowedPresetIds = ['none', 'text_enter', 'float', 'twinkle_soft', 'soft_fade'];
  } else if (t === 'lyrics' || t === 'queue') {
    allowedPresetIds = ['none', 'text_enter', 'soft_fade', 'slider_pause'];
  } else if (t === 'blur' || t === 'shader') {
    allowedPresetIds = ['none', 'soft_fade', 'viz_glow'];
  } else if (t === 'shape' || t === 'path') {
    allowedPresetIds = isLineShape
      ? ['none', 'bass', 'twinkle_soft', 'soft_fade']
      : ['none', 'bass', 'turn', 'float', 'twinkle_soft', 'soft_fade'];
  } else {
    // box (non-clickable), row, column, stack, scroll, bottomBar
    allowedPresetIds = ['none', 'soft_fade', 'float', 'slider_pause'];
  }

  // Keyframe starter templates tailored per block
  let allowedStarterIds: string[];
  if (t === 'progress' || t === 'volume' || t === 'lyrics' || t === 'queue' || t === 'scroll') {
    allowedStarterIds = ['slide_fade', 'soft_pulse'];
  } else if (t === 'blur') {
    allowedStarterIds = ['slide_fade', 'soft_pulse', 'bounce_pop'];
  } else if (t === 'title' || t === 'artist' || t === 'album' || t === 'text' || t === 'time') {
    allowedStarterIds = ['slide_fade', 'soft_pulse', 'bounce_pop', 'bass_kick'];
  } else {
    allowedStarterIds = ['bounce_pop'];
    if (allowRotate) allowedStarterIds.push('song_spin');
    allowedStarterIds.push('bass_kick');
    if (allow3DTilt) allowedStarterIds.push('card_3d');
    allowedStarterIds.push('soft_pulse', 'slide_fade');
  }

  // Loop presets filtered strictly for coherence against real Mochy AnimatePreset values
  const baseLoops = ['breathe', 'pulse', 'float', 'drift', 'bob', 'beat', 'heartbeat', 'twinkle', 'flicker', 'zoom', 'jelly', 'shake', 'peek', 'caseBump'];
  const rotateLoops = allowRotate ? ['spin', 'turn', 'sway', 'orbit', 'tick', 'armlift', 'shatter'] : [];
  const tiltLoops = allow3DTilt ? ['tilt3d', 'vinylWobble'] : [];
  const allowedLoopPresets =
    t === 'progress' || t === 'volume' || t === 'scroll' || t === 'lyrics' || t === 'queue'
      ? ['breathe', 'pulse', 'twinkle']
      : [...baseLoops, ...rotateLoops, ...tiltLoops];

  // Enter presets filtered cleanly against real Mochy EnterPreset values
  const allowedEnterPresets =
    t === 'blur'
      ? ['fade', 'rise', 'drop', 'zoom', 'slideStart', 'slideEnd', 'glassEnter', 'sideL', 'sideR']
      : t === 'cover' || t === 'raster' || allow3DTilt
      ? [
          'fade', 'rise', 'drop', 'zoom', 'slideStart', 'slideEnd',
          'discEnter', 'glassEnter', 'textSlide', 'badgePop', 'sideL', 'sideR', 'webopen', 'slideUp',
        ]
      : [
          'fade', 'rise', 'drop', 'zoom', 'slideStart', 'slideEnd',
          'glassEnter', 'textSlide', 'badgePop', 'sideL', 'sideR', 'slideUp',
        ];

  const recommendedEvents =
    viewContext === 'queuePage'
      ? ['play', 'pause', 'like', 'queue', 'open']
      : t === 'button' || t === 'controls'
      ? ['play', 'pause', 'like', 'unlike', 'open', 'song', 'beat']
      : t === 'lyrics'
      ? ['line', 'word', 'song', 'play', 'pause']
      : ['song', 'beat', 'play', 'pause', 'like', 'line', 'word'];

  return {
    allowClickAnimation,
    clickReasonIfDisabled,
    allowRotate,
    allow3DTilt,
    allowSelfBlur,
    allowScaleXY,
    allowLyricsClocks,
    allowLyricsEvents,
    isLayoutOrReadingBlock,
    allowedPresetIds,
    allowedStarterIds,
    allowedLoopPresets,
    allowedEnterPresets,
    recommendedEvents,
  };
}

export function getLayerAppearanceCapabilities(layer: LayerNode): LayerAppearanceCapabilities {
  const t = layer.type;
  const isButtonIconOnly = isButtonIconOnlyLayer(layer);
  const isButtonBoxCompiled = isButtonBoxCompiledLayer(layer);
  const isStatefulButtonCaller = t === 'button' ? isStatefulCallerLayer(layer) : false;

  const hasWidthlessChrome =
    WIDTHLESS_TYPES.has(t) &&
    (layer.filters.glassFrost > 0 ||
      (layer.props.strokeWidth ?? 0) > 0 ||
      Boolean(layer.filters.dropShadow) ||
      Boolean(layer.props.gradientColors && layer.props.gradientColors.length >= 2) ||
      (t !== 'controls' && Boolean(layer.props.fillColor && layer.props.fillColor !== 'none')));

  const shapeKind = layer.props.shapeKind || 'rect';
  const coverShape = layer.props.coverShape || 'rounded';
  const bBarStyle = layer.props.bottomBarStyle || 'cards';
  const lStyle = layer.props.lyricsStyle || 'flow';
  const qStyle = layer.props.queueStyle || 'preview';

  const supportsSelfBlur = t !== 'blur';

  const vStyle = layer.props.vizStyle || 'bars';
  const isAgslViz =
    vStyle === 'gradient' || vStyle === 'glow' || vStyle === 'dual' || vStyle === 'segments';

  let supportsCorner = false;
  let cornerLabel = 'Esquinas';
  if (t === 'cover') {
    supportsCorner = coverShape === 'rounded';
    cornerLabel = 'Esquinas (0–80)';
  } else if (t === 'shape') {
    supportsCorner = shapeKind === 'rect';
    cornerLabel = 'Esquinas (0–300)';
  } else if (t === 'button') {
    supportsCorner = !isButtonIconOnly && isButtonBoxCompiled;
    cornerLabel = 'Esquinas (0–120)';
  } else if (t === 'box' || t === 'blur' || t === 'shader') {
    supportsCorner = true;
    cornerLabel = 'Esquinas (0–300)';
  } else if (t === 'visualizer') {
    supportsCorner = isAgslViz || hasWidthlessChrome;
    cornerLabel = 'Esquinas (0–300)';
  } else if (t === 'raster' || t === 'bottomBar') {
    supportsCorner = t === 'raster' || bBarStyle !== 'volume';
    cornerLabel = 'Esquinas (0–80)';
  } else if (t === 'queue') {
    supportsCorner = qStyle !== 'mochy' && hasWidthlessChrome;
    cornerLabel = 'Esquinas de caja (0–36)';
  }

  const supportsFill =
    t === 'box' ||
    t === 'shape' ||
    t === 'path' ||
    t === 'blur' ||
    (t === 'bottomBar' && bBarStyle !== 'volume') ||
    (t === 'button' && !isButtonIconOnly);

  const supportsStroke =
    t === 'box' ||
    t === 'path' ||
    t === 'raster' ||
    (t === 'shape' && shapeKind !== 'line') ||
    (t === 'button' && !isButtonIconOnly && isButtonBoxCompiled);

  const supportsShadow =
    t === 'cover' ||
    t === 'box' ||
    t === 'raster' ||
    WIDTHLESS_TYPES.has(t) ||
    (t === 'button' && !isButtonIconOnly && isButtonBoxCompiled) ||
    (t === 'shape' && shapeKind !== 'line' && (layer.props.strokeWidth ?? 0) > 0 && Boolean(layer.props.strokeColor));

  const supportsGlass =
    t === 'box' ||
    WIDTHLESS_TYPES.has(t) ||
    (t === 'bottomBar' && bBarStyle !== 'volume') ||
    (t === 'button' && !isButtonIconOnly && isButtonBoxCompiled);

  const supportsRichGlass = t === 'box';

  const supportsBoxCaller = t === 'box' || t === 'raster' || t === 'artist';

  const supportsLyricsLineBlur = t === 'lyrics' && (lStyle === 'flow' || lStyle === 'custom');
  const supportsLyricsAgsl = t === 'lyrics' && lStyle === 'custom';

  return {
    supportsSelfBlur,
    supportsCorner,
    cornerLabel,
    supportsFill,
    supportsStroke,
    supportsShadow,
    supportsGlass,
    supportsRichGlass,
    supportsBoxCaller,
    supportsLyricsLineBlur,
    supportsLyricsAgsl,
    isButtonIconOnly,
    isButtonBoxCompiled,
    isStatefulButtonCaller,
  };
}
