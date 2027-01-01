import { LayerNode, LayerType } from '../types/mochy';

export interface LayerPropertyClipboard {
  sourceLayerId: string;
  sourceLayerName: string;
  sourceType: LayerType;
  x: number;
  y: number;
  width: number;
  height: number;
  opacity: number;
  blendMode: LayerNode['blendMode'];
  corner: number;
  rotate: number;
  rotateX?: number;
  rotateY?: number;
  perspective?: number;
  scale: number;
  originX: number;
  originY: number;
  when: string;
  animate: LayerNode['animate'];
  animateClock: LayerNode['animateClock'];
  animateSpeed?: number;
  animateAmount?: number;
  animateRun?: LayerNode['animateRun'];
  enter: LayerNode['enter'];
  enterOnSong?: boolean;
  enterDuration?: number;
  enterDelay?: number;
  enterEasing?: LayerNode['enterEasing'];
  clickAnimation?: LayerNode['clickAnimation'];
  clickDuration?: number;
  clickScale?: number;
  clickEasing?: LayerNode['clickEasing'];
  eventAnimations?: LayerNode['eventAnimations'];
  states?: LayerNode['states'];
  stateTransition?: LayerNode['stateTransition'];
  stateTransitionDuration?: number;
  stateTransitionEasing?: LayerNode['stateTransitionEasing'];
  pausedStateScale?: number;
  pausedStateOpacity?: number;
  pausedStateY?: number;
  filters: LayerNode['filters'];
  props: LayerNode['props'];
}

export interface PastePropsOptions {
  includeSize?: boolean;
  includePosition?: boolean;
}

const CORNER_TYPES = new Set<LayerType>([
  'box',
  'shape',
  'cover',
  'raster',
  'bottomBar',
  'button',
  'shader',
  'blur',
]);

const TEXT_STYLE_TYPES = new Set<LayerType>([
  'title',
  'artist',
  'album',
  'text',
  'time',
  'lyrics',
  'button',
]);

const FOREGROUND_COLOR_TYPES = new Set<LayerType>([
  'title',
  'artist',
  'album',
  'text',
  'time',
  'lyrics',
  'progress',
  'volume',
  'visualizer',
  'bottomBar',
  'button',
  'controls',
]);

const FILL_TYPES = new Set<LayerType>([
  'box',
  'shape',
  'path',
  'button',
  'bottomBar',
  'blur',
]);

const BORDER_TYPES = new Set<LayerType>([
  'box',
  'shape',
  'path',
  'button',
  'bottomBar',
  'cover',
  'raster',
]);

export function copyLayerProperties(layer: LayerNode): LayerPropertyClipboard {
  return {
    sourceLayerId: layer.id,
    sourceLayerName: layer.name,
    sourceType: layer.type,
    x: layer.x,
    y: layer.y,
    width: layer.width,
    height: layer.height,
    opacity: layer.opacity,
    blendMode: layer.blendMode,
    corner: layer.corner,
    rotate: layer.rotate,
    rotateX: layer.rotateX,
    rotateY: layer.rotateY,
    perspective: layer.perspective,
    scale: layer.scale,
    originX: layer.originX,
    originY: layer.originY,
    when: layer.when,
    animate: layer.animate,
    animateClock: layer.animateClock,
    animateSpeed: layer.animateSpeed,
    animateAmount: layer.animateAmount,
    animateRun: layer.animateRun,
    enter: layer.enter,
    enterOnSong: layer.enterOnSong,
    enterDuration: layer.enterDuration,
    enterDelay: layer.enterDelay,
    enterEasing: layer.enterEasing,
    clickAnimation: layer.clickAnimation,
    clickDuration: layer.clickDuration,
    clickScale: layer.clickScale,
    clickEasing: layer.clickEasing,
    eventAnimations: layer.eventAnimations
      ? JSON.parse(JSON.stringify(layer.eventAnimations))
      : undefined,
    states: layer.states ? JSON.parse(JSON.stringify(layer.states)) : undefined,
    stateTransition: layer.stateTransition,
    stateTransitionDuration: layer.stateTransitionDuration,
    stateTransitionEasing: layer.stateTransitionEasing,
    pausedStateScale: layer.pausedStateScale,
    pausedStateOpacity: layer.pausedStateOpacity,
    pausedStateY: layer.pausedStateY,
    filters: { ...layer.filters },
    props: JSON.parse(JSON.stringify(layer.props)),
  };
}

export function buildCompatiblePastePatch(
  clipboard: LayerPropertyClipboard,
  target: LayerNode,
  options: PastePropsOptions = {}
): { patch: Partial<LayerNode>; appliedLabels: string[] } {
  const { includeSize = true, includePosition = true } = options;
  const appliedLabels: string[] = [];
  const nextProps: LayerNode['props'] = { ...target.props };

  const patch: Partial<LayerNode> = {
    opacity: clipboard.opacity,
    blendMode: clipboard.blendMode,
    rotate: clipboard.rotate,
    scale: clipboard.scale,
    originX: clipboard.originX,
    originY: clipboard.originY,
    when: clipboard.when,
    animate: clipboard.animate,
    animateClock: clipboard.animateClock,
    animateSpeed: clipboard.animateSpeed,
    animateAmount: clipboard.animateAmount,
    animateRun: clipboard.animateRun,
    enter: clipboard.enter,
    enterOnSong: clipboard.enterOnSong,
    enterDuration: clipboard.enterDuration,
    enterDelay: clipboard.enterDelay,
    enterEasing: clipboard.enterEasing,
    clickAnimation: clipboard.clickAnimation,
    clickDuration: clipboard.clickDuration,
    clickScale: clipboard.clickScale,
    clickEasing: clipboard.clickEasing,
    eventAnimations: clipboard.eventAnimations
      ? JSON.parse(JSON.stringify(clipboard.eventAnimations))
      : undefined,
    states: clipboard.states ? JSON.parse(JSON.stringify(clipboard.states)) : undefined,
    stateTransition: clipboard.stateTransition,
    stateTransitionDuration: clipboard.stateTransitionDuration,
    stateTransitionEasing: clipboard.stateTransitionEasing,
    pausedStateScale: clipboard.pausedStateScale,
    pausedStateOpacity: clipboard.pausedStateOpacity,
    pausedStateY: clipboard.pausedStateY,
    filters: { ...clipboard.filters },
  };

  if (includeSize) {
    patch.width = clipboard.width;
    patch.height = clipboard.height;
    appliedLabels.push('tamaño (W×H)');
  }

  if (includePosition) {
    patch.x = clipboard.x;
    patch.y = clipboard.y;
    appliedLabels.push('ubicación (X, Y)');
  }

  appliedLabels.push('opacidad/efectos/animación');

  if (CORNER_TYPES.has(target.type) && CORNER_TYPES.has(clipboard.sourceType)) {
    patch.corner = clipboard.corner;
    appliedLabels.push('esquinas');
  }

  if (FOREGROUND_COLOR_TYPES.has(target.type)) {
    const colorToCopy =
      clipboard.props.color ||
      (FILL_TYPES.has(clipboard.sourceType) ? clipboard.props.fillColor : undefined);
    if (colorToCopy) {
      nextProps.color = colorToCopy;
      appliedLabels.push('color');
    }
  }

  if (FILL_TYPES.has(target.type)) {
    const fillToCopy =
      clipboard.props.fillColor ||
      (FOREGROUND_COLOR_TYPES.has(clipboard.sourceType) ? clipboard.props.color : undefined);
    if (fillToCopy) {
      nextProps.fillColor = fillToCopy;
      appliedLabels.push('relleno');
    }
    if (clipboard.props.gradientColors && clipboard.props.gradientColors.length >= 2) {
      nextProps.gradientColors = [...clipboard.props.gradientColors];
      if (clipboard.props.gradientDir) nextProps.gradientDir = clipboard.props.gradientDir;
      appliedLabels.push('degradado');
    }
  }

  if (BORDER_TYPES.has(target.type) && BORDER_TYPES.has(clipboard.sourceType)) {
    if (clipboard.props.strokeWidth !== undefined) {
      nextProps.strokeWidth = clipboard.props.strokeWidth;
    }
    if (clipboard.props.strokeColor !== undefined) {
      nextProps.strokeColor = clipboard.props.strokeColor;
    }
    if (clipboard.props.strokeWidth !== undefined || clipboard.props.strokeColor !== undefined) {
      appliedLabels.push('borde');
    }
  }

  if (TEXT_STYLE_TYPES.has(target.type) && TEXT_STYLE_TYPES.has(clipboard.sourceType)) {
    if (clipboard.props.fontSize !== undefined) nextProps.fontSize = clipboard.props.fontSize;
    if (clipboard.props.fontWeight !== undefined) nextProps.fontWeight = clipboard.props.fontWeight;
    if (clipboard.props.align !== undefined) nextProps.align = clipboard.props.align;
    if (clipboard.props.lines !== undefined) nextProps.lines = clipboard.props.lines;
    if (clipboard.props.upper !== undefined) nextProps.upper = clipboard.props.upper;
    if (clipboard.props.letterSpacing !== undefined) {
      nextProps.letterSpacing = clipboard.props.letterSpacing;
    }
    appliedLabels.push('tipografía');
  }

  if (
    (target.type === 'cover' || target.type === 'raster') &&
    (clipboard.sourceType === 'cover' || clipboard.sourceType === 'raster')
  ) {
    if (clipboard.rotateX !== undefined) patch.rotateX = clipboard.rotateX;
    if (clipboard.rotateY !== undefined) patch.rotateY = clipboard.rotateY;
    if (clipboard.perspective !== undefined) patch.perspective = clipboard.perspective;
    if (
      clipboard.rotateX !== undefined ||
      clipboard.rotateY !== undefined ||
      clipboard.perspective !== undefined
    ) {
      appliedLabels.push('perspectiva 3D');
    }
  }

  if (target.type === 'cover' && clipboard.sourceType === 'cover') {
    if (clipboard.props.coverShape !== undefined) nextProps.coverShape = clipboard.props.coverShape;
    if (clipboard.props.coverAspect !== undefined) nextProps.coverAspect = clipboard.props.coverAspect;
    if (clipboard.props.coverFit !== undefined) nextProps.coverFit = clipboard.props.coverFit;
    if (clipboard.props.spin !== undefined) nextProps.spin = clipboard.props.spin;
    if (clipboard.props.spinSpeed !== undefined) nextProps.spinSpeed = clipboard.props.spinSpeed;
    if (clipboard.props.coverShadow !== undefined) nextProps.coverShadow = clipboard.props.coverShadow;
    appliedLabels.push('portada');
  }

  if (
    (target.type === 'progress' || target.type === 'volume') &&
    (clipboard.sourceType === 'progress' || clipboard.sourceType === 'volume')
  ) {
    if (clipboard.props.barStyle !== undefined) nextProps.barStyle = clipboard.props.barStyle;
    if (clipboard.props.trackColor !== undefined) nextProps.trackColor = clipboard.props.trackColor;
    if (target.type === 'progress' && clipboard.props.showTimes !== undefined) {
      nextProps.showTimes = clipboard.props.showTimes;
    }
    appliedLabels.push('estilo de barra');
  }

  if (target.type === 'controls' && clipboard.sourceType === 'controls') {
    if (clipboard.props.controlsStyle !== undefined) {
      nextProps.controlsStyle = clipboard.props.controlsStyle;
    }
    if (clipboard.props.iconColor !== undefined) nextProps.iconColor = clipboard.props.iconColor;
    if (clipboard.props.fontSize !== undefined) nextProps.fontSize = clipboard.props.fontSize;
    appliedLabels.push('controles');
  }

  if (target.type === 'bottomBar' && clipboard.sourceType === 'bottomBar') {
    if (clipboard.props.bottomBarStyle !== undefined) {
      nextProps.bottomBarStyle = clipboard.props.bottomBarStyle;
    }
    if (clipboard.props.gap !== undefined) nextProps.gap = clipboard.props.gap;
    appliedLabels.push('barra inferior');
  }

  if (target.type === 'visualizer' && clipboard.sourceType === 'visualizer') {
    if (clipboard.props.vizStyle !== undefined) nextProps.vizStyle = clipboard.props.vizStyle;
    if (clipboard.props.vizCount !== undefined) nextProps.vizCount = clipboard.props.vizCount;
    if (clipboard.props.vizFill !== undefined) nextProps.vizFill = clipboard.props.vizFill;
    if (clipboard.props.vizRound !== undefined) nextProps.vizRound = clipboard.props.vizRound;
    if (clipboard.props.activeColor !== undefined) nextProps.activeColor = clipboard.props.activeColor;
    if (clipboard.props.trackColor !== undefined) nextProps.trackColor = clipboard.props.trackColor;
    appliedLabels.push('visualizador');
  }

  if (target.type === 'lyrics' && clipboard.sourceType === 'lyrics') {
    if (clipboard.props.lyricsStyle !== undefined) nextProps.lyricsStyle = clipboard.props.lyricsStyle;
    if (clipboard.props.activeColor !== undefined) nextProps.activeColor = clipboard.props.activeColor;
    if (clipboard.props.sweep !== undefined) nextProps.sweep = clipboard.props.sweep;
    if (clipboard.props.edgeFade !== undefined) nextProps.edgeFade = clipboard.props.edgeFade;
    if (clipboard.props.pastBlur !== undefined) nextProps.pastBlur = clipboard.props.pastBlur;
    if (clipboard.props.nextBlur !== undefined) nextProps.nextBlur = clipboard.props.nextBlur;
    appliedLabels.push('letras');
  }

  if (target.type === 'shape' && clipboard.sourceType === 'shape') {
    if (clipboard.props.shapeKind !== undefined) nextProps.shapeKind = clipboard.props.shapeKind;
    appliedLabels.push('forma');
  }

  if (target.type === 'queue' && clipboard.sourceType === 'queue') {
    if (clipboard.props.queueLimit !== undefined) nextProps.queueLimit = clipboard.props.queueLimit;
    if (clipboard.props.queueNumbers !== undefined) nextProps.queueNumbers = clipboard.props.queueNumbers;
    appliedLabels.push('cola');
  }

  patch.props = nextProps;
  return { patch, appliedLabels };
}
