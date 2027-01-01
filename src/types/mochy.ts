export type ToolId =
  | 'move'
  | 'hand'
  | 'zoom'
  | 'eyedropper'
  | 'cover'
  | 'box'
  | 'shape'
  | 'path'
  | 'text'
  | 'button'
  | 'visualizer'
  | 'blur';

export type AndroidPreviewVersion = '14+' | '11' | '8';

export type DevicePresetId = '390x844' | '360x800' | '412x915' | '768x1024';

export interface DevicePresetDef {
  id: DevicePresetId;
  label: string;
  width: number;
  height: number;
}

export const DEVICE_PRESETS: DevicePresetDef[] = [
  { id: '390x844', label: '390×844 (Estándar)', width: 390, height: 844 },
  { id: '360x800', label: '360×800 (Compacto)', width: 360, height: 800 },
  { id: '412x915', label: '412×915 (Pixel / Pro)', width: 412, height: 915 },
  { id: '768x1024', label: '768×1024 (Tablet)', width: 768, height: 1024 },
];

export type ClickAnimationPreset =
  | 'none'
  | 'pop'
  | 'bounce'
  | 'pulse'
  | 'spin'
  | 'wobble'
  | 'flip'
  | 'jelly'
  | 'heartbeat'
  | 'hop'
  | 'kick'
  | 'twang'
  | 'dip'
  | 'flipX'
  | 'likePop'
  | 'wake'
  | 'needleDrop'
  | 'swayKick'
  | 'softpress';

export type MochyEasingPreset =
  | 'linear'
  | 'smooth'
  | 'easeIn'
  | 'easeOut'
  | 'easeInOut'
  | 'back'
  | 'bounce'
  | 'elastic';

export type BlendMode =
  | 'source-over'
  | 'multiply'
  | 'screen'
  | 'overlay'
  | 'darken'
  | 'lighten'
  | 'color-dodge'
  | 'soft-light';

export interface LayerFilters {
  blur: number; // 0..60 dp (Mochy native block blur, Android 12+)
  progressiveBlur: 'none' | 'topToBottom' | 'bottomToTop' | 'radial';
  progressiveBlurRadius: number; // 0..60
  dropShadow: boolean; // Mochy native `shadow: true/false`
  glassFrost: number; // 0..60 (for box/bottomBar/button glass)
  glassRamp?: number; // 0.1..1
  glassTint?: string; // progressive glass tint
  glassShaderFile?: string; // custom AGSL shader on box.glass
  glassShaderCode?: string;
  glassFallbackTint?: string; // Android 7-9 fallback tint
}

export type MochyCondition =
  | ''
  | '@playing'
  | '@paused'
  | '@liked'
  | '!@liked'
  | '@shuffle'
  | '!@shuffle'
  | '@repeat'
  | '!@repeat'
  | '@lyrics'
  | '!@lyrics'
  | '@landscape'
  | '!@landscape'
  | '@singing'
  | '!@singing'
  | '@hasNext'
  | '@hasPrev'
  | '@lossless'
  | '@dark'
  | '@light'
  | '@about';

export type AnimatePreset =
  | ''
  | 'float'
  | 'sway'
  | 'breathe'
  | 'pulse'
  | 'spin'
  | 'beat'
  | 'shake'
  | 'drift'
  | 'zoom'
  | 'jelly'
  | 'heartbeat'
  | 'bob'
  | 'twinkle'
  | 'orbit'
  | 'tilt3d'
  | 'tick'
  | 'flicker'
  | 'turn'
  | 'armlift'
  | 'peek'
  | 'caseBump'
  | 'vinylWobble'
  | 'shatter';

export interface AnimateLoopSpec {
  id?: string;
  preset: AnimatePreset;
  keyframes?: string;
  clock?: AnimateClock;
  speed?: number; // 0.1..4
  amount?: number; // 0..3
  duration?: number; // 120..30000 ms
  repeat?: 'loop' | 'pingpong' | 'once';
  easing?: MochyEasingPreset;
  run?: 'playing' | 'always';
}

export type AnimateClock =
  | 'time'
  | 'progress'
  | 'level'
  | 'bass'
  | 'mid'
  | 'treble'
  | 'line'
  | 'word';

export type EnterPreset =
  | ''
  | 'fade'
  | 'rise'
  | 'drop'
  | 'zoom'
  | 'slideStart'
  | 'slideEnd'
  | 'discEnter'
  | 'glassEnter'
  | 'textSlide'
  | 'badgePop'
  | 'sideL'
  | 'sideR'
  | 'webopen'
  | 'slideUp';

export type MochyEventName =
  | 'song'
  | 'play'
  | 'pause'
  | 'like'
  | 'unlike'
  | 'open'
  | 'beat'
  | 'line'
  | 'queue';

export interface LayerEventAnimation {
  preset: ClickAnimationPreset;
  duration?: number; // 100..2000 ms
  scale?: number; // 1.05..1.6
  easing?: MochyEasingPreset;
}

export interface LayerStateEntry {
  when: string;
  scale?: number;
  scaleX?: number;
  scaleY?: number;
  opacity?: number;
  x?: number;
  y?: number;
  rotate?: number;
  rotateX?: number;
  rotateY?: number;
  blur?: number;
}

export type MochyCallerType =
  | 'action'
  | 'sheet'
  | 'sheetPage'
  | 'openSheet'
  | 'route'
  | 'toggle'
  | 'set'
  | 'toggleSetting'
  | 'setSetting'
  | 'link'
  | 'page'
  | 'search';

export type LayerType =
  | 'raster'
  | 'cover'
  | 'title'
  | 'artist'
  | 'album'
  | 'text'
  | 'time'
  | 'lyrics'
  | 'progress'
  | 'controls'
  | 'bottomBar'
  | 'visualizer'
  | 'button'
  | 'box'
  | 'row'
  | 'column'
  | 'stack'
  | 'scroll'
  | 'shape'
  | 'path'
  | 'shader'
  | 'volume'
  | 'queue'
  | 'blur';

export type LayerColorTag = 'none' | 'red' | 'orange' | 'yellow' | 'green' | 'blue' | 'purple';

export type ContainerLayoutMode = 'group' | 'row' | 'column' | 'stack' | 'scroll';

export interface LayerGroup {
  id: string;
  name: string;
  visible: boolean;
  locked: boolean;
  collapsed?: boolean;
  opacity?: number;
  parentGroupId?: string;
  colorTag?: LayerColorTag;
  layoutMode?: ContainerLayoutMode;
  scrollDirection?: 'column' | 'row';
  height?: number; // 40..1200 dp for scroll containers, 8..800 for stack
  gap?: number; // 0..80
  padding?: number; // 0..80
  align?: 'start' | 'center' | 'end';
}

export interface LayerNode {
  id: string;
  name: string;
  type: LayerType;
  visible: boolean;
  locked: boolean;
  // Geometry in designWidth space (default 390 x 844)
  x: number;
  y: number;
  width: number;
  height: number;
  rotate: number; // -180..180
  rotateX?: number; // -45..45 3D tilt (vertical perspective)
  rotateY?: number; // -45..45 3D tilt (horizontal / coverflow perspective)
  perspective?: number; // 250..1600 px focal depth (default 800)
  flipH?: boolean; // horizontal mirror (baked PNG for static rasters, rotateY 180 pose otherwise)
  flipV?: boolean; // vertical mirror (baked PNG for static rasters, rotateX 180 pose otherwise)
  scale: number; // 0.1..5
  opacity: number; // 0..1
  originX: number; // 0..1
  originY: number; // 0..1
  blendMode: BlendMode;
  corner: number; // 0..300
  parentGroupId?: string;
  colorTag?: LayerColorTag;
  // Mochy Section 1: Continuous Loops (`animate`)
  when: string;
  animate: AnimatePreset;
  animateClock: AnimateClock;
  animateSpeed?: number; // 0.1..4
  animateAmount?: number; // 0..3
  animateDuration?: number; // 120..30000 ms
  animateRepeat?: 'loop' | 'pingpong' | 'once';
  animateEasing?: MochyEasingPreset;
  animateKeyframeName?: string;
  animateLoops?: AnimateLoopSpec[];
  animateRun?: 'playing' | 'always';
  styleClass?: string;
  // Mochy Section 2: Entrances & Events (`enter` / `on`)
  enter: EnterPreset;
  enterOnSong?: boolean;
  enterDuration?: number; // 100..3000 ms
  enterDelay?: number; // 0..3000 ms
  enterEasing?: MochyEasingPreset;
  clickAnimation?: ClickAnimationPreset;
  clickDuration?: number; // 100..2000 ms
  clickScale?: number; // 1.05..1.6
  clickEasing?: MochyEasingPreset;
  eventAnimations?: Partial<Record<MochyEventName, LayerEventAnimation>>;
  // Mochy Section 3: Reactive States (`states` + `transition`)
  part: string; // For player.edit parts
  states?: LayerStateEntry[];
  stateTransition?: 'spring' | 'instant' | 'custom';
  stateTransitionDuration?: number; // 100..2000 ms
  stateTransitionEasing?: MochyEasingPreset;
  // Legacy shorthand for @paused state (synced seamlessly)
  pausedStateScale?: number;
  pausedStateOpacity?: number;
  pausedStateY?: number;
  // Mochy-native filters (no non-Mochy photo adjustments)
  filters: LayerFilters;
  // Raster / WebM / GIF / WebP asset data (copied untouched, no pixel baking)
  rasterDataUrl?: string;
  exportAsAsset?: boolean;
  assetFilename?: string;
  // Type-specific Mochy properties
  props: {
    // Text / Title / Artist / Album / Time
    text?: string;
    fontSize?: number;
    fontWeight?: 'thin' | 'light' | 'normal' | 'medium' | 'semibold' | 'bold' | 'black';
    color?: string;
    align?: 'start' | 'center' | 'end';
    upper?: boolean;
    lines?: number;
    letterSpacing?: number;
    timeShow?: 'elapsed' | 'remaining' | 'length';
    // Cover
    coverShape?: 'rounded' | 'circle' | 'square';
    coverAspect?: '1:1' | '16:9' | '9:16' | '3:4';
    coverFit?: 'crop' | 'fit';
    coverFrameDataUrl?: string;
    spin?: boolean;
    spinSpeed?: number;
    media?: ('video' | 'animated' | 'canvas' | 'auto' | 'still' | 'off' | 'none')[];
    coverMediaDataUrl?: string;
    coverMediaFileName?: string;
    coverMediaCustomUrl?: string;
    coverMenuKey?: string;
    coverShadow?: boolean;
    // Lyrics
    lyricsStyle?: 'expressive' | 'flow' | 'custom' | 'mochy';
    lyricsPrefix?: string; // up to 8 chars for flow
    header?: boolean; // for lyrics & queue style: 'mochy'
    activeColor?: string;
    sungColor?: string;
    lyricsLines?: number;
    lyricsGap?: number;
    lyricsAnchor?: number;
    sweep?: boolean;
    edgeFade?: boolean;
    lyricsBlur?: number; // 0..24 Android 12+
    pastBlur?: number; // 0..24 Android 12+
    nextBlur?: number; // 0..24 Android 12+
    lyricsFillShaderFile?: string; // Android 13+ AGSL
    lyricsFillShaderCode?: string;
    lyricsEffectShaderFile?: string; // Android 13+ AGSL
    lyricsEffectShaderCode?: string;
    // Progress / Volume
    barStyle?:
      | 'line'
      | 'thick'
      | 'pill'
      | 'dot'
      | 'gradient'
      | 'glass'
      | 'glow'
      | 'segments'
      | 'wavy';
    trackColor?: string;
    showTimes?: boolean;
    volumeIcons?: boolean;
    progressMode?: 'native' | 'images';
    trackImageDataUrl?: string;
    progressImageDataUrl?: string;
    progressImageMode?: 'scale' | 'slide';
    progressThumbImageDataUrl?: string;
    progressBarHeight?: number; // 4..64 dp
    progressThumbSize?: number; // 12..64 dp
    progressSeek?: boolean;
    // Controls (STRICT Mochy spec: only size, style, color, icon)
    controlsStyle?: 'circles' | 'plain';
    iconColor?: string;
    // BottomBar
    bottomBarStyle?: 'cards' | 'pills' | 'volume';
    gap?: number;
    bottomBarPadding?: number;
    // Visualizer
    vizStyle?: 'bars' | 'mirror' | 'wave' | 'dots' | 'ring' | 'gradient' | 'glow' | 'dual' | 'segments';
    vizCount?: number;
    vizFill?: number;
    vizRound?: boolean;
    // Button (All 10 Mochy callers + custom icon/SVG/dual play-pause images)
    callerType?: MochyCallerType;
    action?: string;
    sheet?: string;
    sheetPage?: string;
    openSheet?: string;
    route?: string;
    toggle?: string;
    setKey?: string;
    setValue?: string;
    toggleSetting?: string;
    setSettingKey?: string;
    setSettingValue?: string;
    link?: string;
    page?: string;
    search?: string;
    buttonKind?: 'icon' | 'image' | 'svg';
    buttonImage?: string;
    buttonImageOn?: string;
    buttonImageTint?: boolean;
    // Box / Shape
    shapeKind?: 'rect' | 'circle' | 'pill' | 'line';
    fillColor?: string;
    gradientColors?: string[];
    gradientDir?: 'vertical' | 'horizontal' | 'diagonal' | 'radial';
    strokeWidth?: number;
    strokeColor?: string;
    // Blur block
    blurDirection?: 'uniform' | 'topToBottom' | 'bottomToTop' | 'radial';
    blurRamp?: number; // 0.1..1
    blurSteps?: number; // 2..8
    // Path / SVG
    svgPathD?: string;
    svgRawCode?: string;
    svgStrokeWidth?: number;
    viewBox?: string;
    // Shader
    shaderCode?: string;
    shaderFile?: string;
    shaderFallback?: string;
    // Queue
    queueStyle?: 'preview' | 'mochy';
    queueLimit?: number;
    queueNumbers?: boolean;
    queueCovers?: boolean;
    queueCoverSize?: number; // 24..72
    queueCorner?: number; // 0..36
    queueGap?: number; // 0..32
    queueArtistColor?: string;
    queueTimes?: boolean;
    queueTap?: 'play' | 'queue' | 'none';
    queueEmpty?: string;
    // Compose container layout
    grow?: boolean;
    layoutGap?: number;
    layoutPadding?: number;
    layoutAlign?: 'start' | 'center' | 'end';
  };
}

export interface BackgroundLayerConfig {
  id: string;
  type:
    | 'ambient'
    | 'blurredCover'
    | 'coverBlur'
    | 'darkGradient'
    | 'solid'
    | 'tones'
    | 'color'
    | 'gradient'
    | 'image'
    | 'liveCover'
    | 'shader';
  color?: string;
  colors?: string[];
  blur?: number;
  dim?: number;
  edgeBlur?: boolean;
  opacity?: number;
  animate?: AnimatePreset;
  animateSpeed?: number; // 0.1..4
  animateAmount?: number; // 0..3
  media?: ('video' | 'animated' | 'canvas' | 'auto' | 'still' | 'off' | 'none')[];
  mediaCustomUrl?: string;
  mediaDataUrl?: string;
  mediaFileName?: string;
  fallbackType?: 'ambient' | 'blurredCover' | 'darkGradient' | 'solid';
  imageDataUrl?: string;
  imageName?: string;
  shaderFile?: string;
  shaderCode?: string;
}

export interface MochyLookSettings {
  playerStyle:
    | 'MODULE'
    | 'FLAGSHIP'
    | 'CLASSIC'
    | 'TURNTABLE'
    | 'VIDEO'
    | 'IPOD'
    | 'POSTER'
    | 'TIMELINE'
    | 'LYRICS'
    | 'BEDSIDE'
    | 'BEDSIDE_TILES';
  bottomBar: 'MODULE' | 'FROSTED';
  homeStyle: 'MOCHYY' | 'LISTEN_NOW' | 'HOP_IN';
  playlistStyle: 'FLOW' | 'CLASSIC' | 'MINIMAL';
  accentColor: string;
  dynamicTheme: boolean;
  pureBlack: boolean;
  thumbnailCornerRadius: number; // 0..45
  lyricsMotionStyle: 'MOTION' | 'LEGACY' | 'BORING' | 'PLAIN';
  blur: boolean;
  blurQuality: 'LOW' | 'HIGH';
  blurStrengthPx: number; // 10..50
  enableProgressiveBlur: boolean;
  elementBlur: boolean;
}

export interface MochyGlassConfig {
  enabled: boolean;
  shaderFile: string;
  shaderCode: string;
  blur: number; // 0..40
  margin: number; // 0..64
  outline: boolean;
  shadow: boolean;
  uniforms: Record<string, number>;
  fallbackTint: string;
  fallbackRim: string;
  fallbackSheen: number;
}

export interface MochyBarTab {
  tab?: 'home' | 'search' | 'library' | 'settings';
  route?: string;
  label: string;
  iconDataUrl?: string;
  iconOnDataUrl?: string;
}

export type BarPressAnim =
  | 'none'
  | 'squish'
  | 'pop'
  | 'shrink'
  | 'tilt'
  | 'bounce'
  | 'shake'
  | 'jelly'
  | 'flip_x'
  | 'spin'
  | 'drop'
  | 'stretch_y'
  | 'pulse_fade';
export type BarSelectAnim =
  | 'none'
  | 'hop'
  | 'zoom'
  | 'wiggle'
  | 'flip'
  | 'rise'
  | 'glow_pop'
  | 'spin_in'
  | 'flip_x'
  | 'slide_left'
  | 'slide_right'
  | 'heartbeat'
  | 'jelly_pop';
export type BarIdleAnim =
  | 'none'
  | 'breathe'
  | 'float'
  | 'sway'
  | 'pulse'
  | 'orbit'
  | 'bounce_idle'
  | 'flicker_idle'
  | 'spin_slow'
  | 'tilt_wave';

export type BarShaderPreset =
  | 'none'
  | 'comet'
  | 'liquid_wave'
  | 'prism_beam'
  | 'electric_arc'
  | 'sonar_sweep'
  | 'pixel_trail'
  | 'aurora_flow';

export interface MochyBarConfig {
  enabled: boolean;
  height: number; // 40..72
  side: number; // 0..48
  corner: number; // 0..40
  glass?: boolean; // undefined = Auto (Mochy default: true)
  fill: string;
  colors?: string[];
  gradient?: 'horizontal' | 'vertical' | 'diagonal' | 'radial';
  iconSize?: number; // 14..40
  labels: 'never' | 'selected' | 'always';
  indicatorType: 'pill' | 'dot' | 'line' | 'glow' | 'none';
  indicatorColor: string;
  activeColor: string;
  inactiveColor: string;
  indicatorStroke?: number;
  indicatorCorner?: number;
  drag?: boolean;
  outline?: boolean;
  shadow?: boolean;
  settingsInHeader?: boolean;
  pressAnim?: BarPressAnim;
  selectAnim?: BarSelectAnim;
  idleAnim?: BarIdleAnim;
  shaderPreset?: BarShaderPreset;
  shaderColor?: string;
  shaderSecondaryColor?: string;
  shaderSpeed?: number; // 0.4..2.5
  pillOverflow?: boolean;
  tabs: MochyBarTab[];
}

export interface MochyFloatingConfig {
  enabled: boolean;
  useCoverAuto?: boolean; // when true, omit bubble so Mochy follows cover art
  bubbleColors: string[]; // 1 color or 2-6 gradient colors
  gradient: 'horizontal' | 'vertical' | 'diagonal' | 'radial';
  ink: string;
  waiting: string;
  soft?: string;
  progressColor?: string;
  trackColor?: string;
  corner: number; // 0..36
  tail: boolean;
  border: number; // 0 or 0.5..4
  borderColor: string;
  coverShape: 'circle' | 'rounded' | 'square';
  coverCorner: number; // 0..32
  opacity: number; // 0.45..1
  blur: number; // 0..40
  fontSize?: number; // 11..20
  weight?: 'thin' | 'light' | 'normal' | 'medium' | 'semibold' | 'bold' | 'black';
  shadow?: boolean;
  widthScale?: number; // 0.8..1.35
}

export type MochyLookOverrideKey =
  | 'bottomBar'
  | 'playerStyle'
  | 'homeStyle'
  | 'playlistStyle'
  | 'thumbnailCornerRadius'
  | 'lyricsMotionStyle'
  | 'accentColor'
  | 'dynamicTheme'
  | 'pureBlack'
  | 'flagshipBackground'
  | 'playerBackground'
  | 'ipodTheme'
  | 'ipodWheelColor'
  | 'blur'
  | 'blurQuality'
  | 'blurStrengthPx'
  | 'enableProgressiveBlur'
  | 'elementBlur';

export interface MochyGlassOverride {
  blur?: number;
  margin?: number;
  uniforms?: Record<string, number>;
}

export interface MochySettingOption {
  value: string;
  label: string;
  description?: string;
  look?: Partial<Record<MochyLookOverrideKey, string>>;
  glass?: MochyGlassOverride;
}

export interface MochySettingDef {
  key: string;
  label: string;
  type: 'select' | 'toggle' | 'text' | 'slider';
  defaultValue: string;
  description?: string;
  hint?: string;
  options?: MochySettingOption[];
  min?: number;
  max?: number;
  step?: number;
  inCustomise?: boolean; // include in player.customise (max 12)
  look?: Partial<Record<MochyLookOverrideKey, string>>;
  glass?: MochyGlassOverride;
}

/**
 * Legacy pre-spec miniPlayer config (does NOT exist in Mochy Music).
 * Retained ONLY as optional property so imported projects migrate cleanly to `mini`.
 */
export interface MochyMiniPlayerConfig {
  enabled: boolean;
  style: 'capsule' | 'pill' | 'card' | 'bar';
  height: number;
  corner: number;
  sideMargin: number;
  glass: boolean;
  fill: string;
  borderColor: string;
  showArtwork: boolean;
  coverCorner: number;
  showProgress: boolean;
  showNext: boolean;
  showLike: boolean;
}

/** Official Mochy top-level `"mini"` row-of-blocks configuration (44–72 dp phone pill, default 64 dp / side 24 dp) */
export interface MochyMiniConfig {
  enabled: boolean;
  align: 'start' | 'center' | 'end';
  padding: number; // 0..32, default 0
  height?: number; // 44..72, default 64
  side?: number; // 8..40, default 24
  scale?: number; // 0.5..2
  background: BackgroundLayerConfig[];
  layers: LayerNode[];
  groups?: LayerGroup[];
}

export interface MochyCallerFields {
  callerType?: MochyCallerType;
  action?: string;
  sheet?: string;
  sheetPage?: string;
  openSheet?: string;
  route?: string;
  toggle?: string;
  setKey?: string;
  setValue?: string;
  toggleSetting?: string;
  setSettingKey?: string;
  setSettingValue?: string;
  link?: string;
  page?: string;
  search?: string;
}

export interface MochyMenuItem extends MochyCallerFields {
  id: string;
  title: string; // max 30 chars
  when?: string;
  /** Exports strictly as string ("accent" | "ink" | "#RRGGBB"). Boolean retained only for migration. */
  accent?: string | boolean;
  accentColor?: string;
  iconDataUrl?: string;
}

export interface MochyMenuButtonConfig {
  side: 'start' | 'end' | 'hidden';
  color?: string;
  fill?: string;
  imageDataUrl?: string;
  imageOpenDataUrl?: string;
  size?: number; // 24..56
  corner?: number; // 0..28
  imageScale?: number; // 0.2..1
  turn?: boolean;
  stroke?: number; // 0..4
  strokeColor?: string;
}

export interface MochyMenuStyleConfig {
  layout: 'stack' | 'pill' | 'card' | 'grid';
  columns?: 2 | 3;
  dim: number; // 0..0.92 (Mochy default: 0.72)
  backdropBlur: number; // 0..60
  glass: number; // 0..60 (24 when true)
  fill?: string; // undefined/empty = Auto (Mochy default)
  activeFill: string;
  ink: string;
  labelColor: string;
  labelFill?: string; // stack only
  corner?: number; // 0..60 (undefined = Auto: stack circle, pill 50, card/grid 24)
  stroke: number; // 0..6
  strokeColor: string;
  size?: number; // 28..64 (stack/pill; undefined = Auto)
  gap?: number; // 4..28 (stack/pill)
  atBottom: boolean;
  showDefaults: boolean;
  triggerIconDataUrl?: string;
}

export interface MochySheetStyleConfig {
  enabled: boolean;
  surface: string; // alpha clamped >= 0xDC (86%)
  rowSurface: string;
  ink: string;
  accent: string;
  corner: number; // 0..48
  rowCorner: number; // 0..32
  dim: number; // 0.2..0.85
  glass: number; // 0..48
  stroke: number; // 0..4
  strokeColor: string;
}

export interface MochyActionItem extends MochyCallerFields {
  id: string;
  title: string; // max 40 chars
  subtitle?: string;
  target?: string; // legacy convenience fallback
  when?: string;
  iconDataUrl?: string;
}

export interface MochyPlayerSubPageConfig {
  enabled: boolean;
  background: BackgroundLayerConfig[];
  dim: number; // 0..0.9
  padding: number; // 0..64
  align: 'start' | 'center' | 'end';
  scroll: boolean;
  layers: LayerNode[];
  groups?: LayerGroup[];
}

export interface MochyCustomSheetDef {
  id: string; // [a-z0-9_-], max 40 chars
  title: string;
  look: 'mochy' | 'own';
  height?: number; // 0.2..1 (undefined = fit)
  corner: number; // 0..60 (own only)
  veil: number; // 0..0.9 (own only)
  handle: boolean; // (own only)
  padding: number; // 0..64
  dim: number; // 0..0.9
  align: 'start' | 'center' | 'end';
  scroll: boolean;
  background: BackgroundLayerConfig[];
  layers: LayerNode[];
  groups?: LayerGroup[];
}

export interface MochySheetPagesConfig {
  customiseTitle: string;
}

export interface MochyThemeConfig {
  enabled: boolean;
  corners: 'mochy' | 'square';
  outline: number; // 0..4
  colors: {
    background: string;
    surface: string;
    ink: string;
    muted: string;
    accent: string;
    line: string;
    press: string;
  };
  press: 'mochy' | 'flicker';
  pressWhen?: string;
  motion: 'mochy' | 'flicker' | 'glitch';
  motionFps?: number;
  motionWhen?: string;
  topBarHidden?: boolean;
  disableBlur?: boolean;
  disableCoverTint?: boolean;
  lyricsTerminal?: boolean;
  queueTree?: boolean;
  detailLayout?: 'mochy' | 'terminal' | 'compact';
  dropdownOutlined?: boolean;
  coverShaderFile?: string;
  coverShaderCode?: string;
  screenShaderFile?: string;
  screenShaderCode?: string;
  screenWhen?: string;
  startup?: {
    enabled: boolean;
    shaderFile?: string;
    shaderCode?: string;
    power: number; // 0..2500 ms
    typeSpeed: number; // 4..120 ms
    hold: number; // 0..2000 ms
    cursor: boolean;
    lines: string[];
    when?: string;
  };
}

export interface MochyProject {
  id: string;
  name: string;
  version: string;
  description: string;
  author: string;
  badgeTag?: string;
  iconDataUrl?: string;
  bannerDataUrl?: string;
  fontRegular?: { name: string; dataBase64: string };
  fontBold?: { name: string; dataBase64: string };
  fontScope: 'player' | 'app';
  designWidth: number; // 200..1600 (default 390)
  designHeight: number; // 200..800 (default 800)
  playerName: string;
  playerDim: number; // 0..0.9
  playerPadding: number; // 0..64
  playerAlign: 'start' | 'center' | 'end';
  playerScroll: boolean;
  playerHandle: boolean;
  menuLayout: 'stack' | 'pill' | 'card' | 'grid';
  menuSide: 'start' | 'end' | 'hidden';
  includeMenus?: boolean;
  includeBackgrounds?: boolean;
  menuButton?: MochyMenuButtonConfig;
  menuStyle?: MochyMenuStyleConfig;
  menuItems?: MochyMenuItem[];
  sheetStyle?: MochySheetStyleConfig;
  customSheets?: MochyCustomSheetDef[];
  actions?: MochyActionItem[];
  mini?: MochyMiniConfig;
  /** @deprecated Legacy pre-spec miniPlayer migrated into `mini` on load */
  miniPlayer?: MochyMiniPlayerConfig;
  legacyMiniMigrationWarnings?: string[];
  sheets?: MochySheetPagesConfig;
  lyricsPage?: MochyPlayerSubPageConfig;
  queuePage?: MochyPlayerSubPageConfig;
  theme?: MochyThemeConfig;
  backgrounds: BackgroundLayerConfig[];
  layers: LayerNode[];
  groups?: LayerGroup[];
  look: MochyLookSettings;
  glass: MochyGlassConfig;
  bar: MochyBarConfig;
  floating: MochyFloatingConfig;
  settings: MochySettingDef[];
  customShaders: { filename: string; code: string }[];
  /** Extracted assets (relative zip path -> dataUrl) for imported/community skins */
  zipAssets?: Record<string, string>;
  /** Named keyframe maps & style classes imported from community skins */
  playerKeyframes?: Record<string, unknown>;
  playerStyles?: Record<string, Record<string, unknown>>;
  /** Multi-player tabs & exact source snapshot when imported from a .mochyymodule.zip */
  importedPlayers?: { id?: string; name: string; rawPlayer: Record<string, unknown> }[];
  activeImportedPlayerIndex?: number;
  importedPackage?: {
    sourceManifest: Record<string, unknown>;
    rawFilesBase64: Record<string, string>;
    dirty: boolean;
  };
}

export interface HistoryEntry {
  id: string;
  label: string;
  timestamp: number;
  snapshot: string;
}

export interface ValidationIssue {
  severity: 'error' | 'warning' | 'info';
  code: string;
  message: string;
  target?: string;
  layerId?: string;
  field?: string;
  autoFixId?: string;
}

export interface AndroidCompatibilityFeature {
  feature: string;
  minAndroid: 'Android 7+' | 'Android 9+' | 'Android 10+' | 'Android 12+' | 'Android 13+';
  hasFallback: boolean;
  detail: string;
}

export interface AndroidCompatibilityReport {
  minFullAndroid: 'Android 7+' | 'Android 9+' | 'Android 10+' | 'Android 12+' | 'Android 13+';
  features: AndroidCompatibilityFeature[];
}

export interface DemoTrack {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  coverDataUrl?: string;
  coverColors: [string, string, string];
  accent: string;
  codec: string;
  khz: string;
  kbps: string;
  bits: string;
  sizeMb: string;
  about: string;
  genres: string;
  year: string;
  lyrics: { time: number; text: string; words: string[] }[];
}

export const MOCHY_LIMITS = {
  MAX_MANIFEST_BYTES: 256 * 1024,
  MAX_MANIFEST_SCAN_ENTRIES: 200,
  MAX_FILES_IN_ZIP: 200,
  MAX_FILE_BYTES: 24 * 1024 * 1024,
  MAX_IMAGE_BYTES: 8 * 1024 * 1024,
  MAX_TOTAL_ZIP_BYTES: 48 * 1024 * 1024,
  MAX_GITHUB_ZIP_BYTES: 40 * 1024 * 1024,
  MAX_COMPRESSION_RATIO: 100,
  COMPRESSION_RATIO_MIN_BYTES: 1024 * 1024,
  MAX_BLOCKS_PER_LIST: 40,
  MAX_GROUP_DEPTH: 4,
  MAX_ROW_CHILDREN_PAGE: 6,
  MAX_HEADER_BLOCKS: 8,
  MAX_BG_LAYERS: 4,
  MAX_KEYFRAME_SETS: 24,
  MAX_FRAMES_PER_SET: 24,
  MAX_STATES_PER_BLOCK: 8,
  MAX_ANIMATE_LOOPS: 4,
  MAX_STYLE_RULES: 40,
  MAX_PLAYERS: 6,
  MAX_VARIANTS: 8,
  MAX_CUSTOMISE_SETTINGS: 12,
  MAX_MENU_ITEMS: 10,
  MAX_MENU_TITLE_LEN: 30,
  MAX_ACTION_TITLE_LEN: 40,
  MAX_BAR_LABEL_LEN: 20,
  MAX_TEXT_LEN: 200,
  MAX_PATH_D_LEN: 8000,
  MAX_SHEETS: 12,
  MAX_SHEET_ID_LEN: 40,
  MAX_PAGES: 20,
  MAX_PAGE_BLOCKS: 120,
  MAX_ACTIONS: 12,
  MAX_BAR_TABS: 6,
  MAX_SHADER_BYTES: 64 * 1024,
  MAX_SHADER_UNIFORMS: 24,
  MAX_SHADER_LOOPS: 6,
  MAX_SHADER_LOOP_ITERS: 128,
  MAX_SHADER_EVALS: 32,
  DESIGN_WIDTH_MIN: 200,
  DESIGN_WIDTH_MAX: 1600,
  DESIGN_HEIGHT_MIN: 200,
  DESIGN_HEIGHT_MAX: 800,
  MAX_ROOT_OFFSET: 400,
};

export const DEFAULT_FILTERS: LayerFilters = {
  blur: 0,
  progressiveBlur: 'none',
  progressiveBlurRadius: 24,
  dropShadow: false,
  glassFrost: 0,
  glassRamp: 0.65,
};
