import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  AndroidPreviewVersion,
  BackgroundLayerConfig,
  DemoTrack,
  DEVICE_PRESETS,
  DevicePresetId,
  LayerGroup,
  LayerNode,
  LayerStateEntry,
  MOCHY_LIMITS,
  MochyCustomSheetDef,
  MochyProject,
  ToolId,
} from '../types/mochy';
import { buildMochyFilterCss } from '../utils/pixelEngine';
import { deriveMochyTokens, extractSettingVarInfo, mochyHexToCss } from '../utils/colorUtils';
import { buildCssGradientString } from './VisualGradientEditor';
import {
  analyzeEditorLayers,
  LayerAnalysisResult,
  normalizeMochyWhen,
  sanitizeSvgPathD,
} from '../utils/mochySanitizer';
import { isValidMediaDataUrl } from '../utils/imageAssetPipeline';
import {
  getCoverMediaModeFromProps,
  isCoverMediaOptionValue,
  resolveCoverMenuSettingForLayer,
} from '../utils/coverMediaSetting';
import { hexToRgbaCss, parsePrismDomeConfig } from '../utils/prismDomeGenerator';
import {
  detectBgShaderKind,
  isCustomBgShader,
  parseBgShaderConfig,
} from '../utils/bgShaderGenerator';
import { AgslShaderLayer } from './AgslShaderCanvas';
import { getLayerPreviewFontFamily } from '../data/fontCatalog';
import {
  AlertTriangle,
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignStartVertical,
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpToLine,
  Bookmark,
  Captions,
  Check,
  ChevronDown,
  ChevronLeft,
  ClipboardPaste,
  Copy,
  Download,
  Eye,
  EyeOff,
  FlipHorizontal2,
  FlipVertical2,
  Heart,
  History,
  Info,
  LayoutGrid,
  Library,
  ListMusic,
  Lock,
  Menu,
  MessageSquareQuote,
  MoreVertical,
  Move,
  Pause,
  Pin,
  Play,
  Repeat,
  RotateCcw,
  RotateCw,
  Share2,
  Shuffle,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Trash2,
  Unlock,
  User,
  Volume2,
  X,
} from 'lucide-react';

function clampLandscapeOffset(val: number): number {
  return Math.max(-400, Math.min(400, Math.round(val)));
}

function getLandscapeState(layer: LayerNode): LayerStateEntry | undefined {
  return layer.states?.find((st) => st.when.trim() === '@landscape');
}

function upsertLandscapeState(
  layer: LayerNode,
  nextX: number,
  nextY: number
): LayerStateEntry[] | undefined {
  const cx = clampLandscapeOffset(nextX);
  const cy = clampLandscapeOffset(nextY);
  const existing = layer.states ? [...layer.states] : [];
  const idx = existing.findIndex((st) => st.when.trim() === '@landscape');
  const prev = idx >= 0 ? existing[idx] : undefined;
  const hasOtherProps =
    prev &&
    ((prev.scale !== undefined && prev.scale !== 1) ||
      (prev.scaleX !== undefined && prev.scaleX !== 1) ||
      (prev.scaleY !== undefined && prev.scaleY !== 1) ||
      (prev.opacity !== undefined && prev.opacity !== 1) ||
      (prev.rotate !== undefined && prev.rotate !== 0) ||
      (prev.rotateX !== undefined && prev.rotateX !== 0) ||
      (prev.rotateY !== undefined && prev.rotateY !== 0) ||
      (prev.blur !== undefined && prev.blur > 0));

  if (cx === 0 && cy === 0 && !hasOtherProps) {
    if (idx >= 0) existing.splice(idx, 1);
    return existing.length > 0 ? existing : undefined;
  }

  const entry: LayerStateEntry = {
    ...(prev || { when: '@landscape' }),
    when: '@landscape',
    x: cx !== 0 ? cx : undefined,
    y: cy !== 0 ? cy : undefined,
  };
  if (idx >= 0) {
    existing[idx] = entry;
  } else {
    if (existing.length >= MOCHY_LIMITS.MAX_STATES_PER_BLOCK) {
      return existing;
    }
    existing.push(entry);
  }
  return existing;
}

function removeLandscapeState(layer: LayerNode): LayerStateEntry[] | undefined {
  if (!layer.states || layer.states.length === 0) return undefined;
  const filtered = layer.states.filter((st) => st.when.trim() !== '@landscape');
  return filtered.length > 0 ? filtered : undefined;
}

function computeAutoLandscapePlan(
  layers: LayerNode[],
  baseW: number,
  baseH: number,
  frameW: number,
  frameH: number
): Map<string, { x: number; y: number }> {
  const plan = new Map<string, { x: number; y: number }>();
  const eligible = layers.filter(
    (l) => l.visible && l.when.trim() !== '!@landscape' && !l.locked
  );
  if (eligible.length === 0) return plan;

  const topGroup: LayerNode[] = [];
  const bottomStrip: LayerNode[] = [];
  const mainPanel: LayerNode[] = [];

  for (const l of eligible) {
    const cy = l.y + l.height / 2;
    if (cy < baseH * 0.52) {
      topGroup.push(l);
    } else if (l.y >= baseH - 76 && l.height <= 64) {
      bottomStrip.push(l);
    } else {
      mainPanel.push(l);
    }
  }

  // Right column: main panel stack + optional bottom action strip
  let mainDx = 0;
  if (mainPanel.length > 0) {
    const minX = Math.min(...mainPanel.map((l) => l.x));
    const maxX = Math.max(...mainPanel.map((l) => l.x + l.width));
    const minY = Math.min(...mainPanel.map((l) => l.y));
    const maxY = Math.max(...mainPanel.map((l) => l.y + l.height));
    const spanW = maxX - minX;
    const spanH = maxY - minY;
    const targetMinX = Math.min(
      Math.max(Math.round(frameW * 0.505), frameW - spanW - 24),
      frameW - spanW - 12
    );
    const desiredTopY =
      bottomStrip.length > 0
        ? Math.max(12, Math.min(18, frameH - 64 - spanH))
        : Math.max(12, Math.round((frameH - spanH) / 2));
    mainDx = clampLandscapeOffset(targetMinX - minX);
    const mainDy = clampLandscapeOffset(desiredTopY - minY);
    for (const l of mainPanel) {
      plan.set(l.id, { x: mainDx, y: mainDy });
    }
  }

  if (bottomStrip.length > 0) {
    const minX = Math.min(...bottomStrip.map((l) => l.x));
    const maxX = Math.max(...bottomStrip.map((l) => l.x + l.width));
    const maxY = Math.max(...bottomStrip.map((l) => l.y + l.height));
    const spanW = maxX - minX;
    const stripDx =
      mainPanel.length > 0
        ? mainDx
        : clampLandscapeOffset(Math.round(frameW * 0.505) - minX + Math.max(0, Math.min(0, frameW - spanW - 24)));
    const stripDy = clampLandscapeOffset(frameH - 6 - maxY);
    for (const l of bottomStrip) {
      plan.set(l.id, { x: stripDx, y: stripDy });
    }
  }

  // Left column: center vertically and leave breathing room before right column
  if (topGroup.length > 0) {
    const minY = Math.min(...topGroup.map((l) => l.y));
    const maxY = Math.max(...topGroup.map((l) => l.y + l.height));
    const maxX = Math.max(...topGroup.map((l) => l.x + l.width));
    const minX = Math.min(...topGroup.map((l) => l.x));
    const rightColLeft =
      mainPanel.length > 0
        ? Math.min(...mainPanel.map((l) => l.x)) + mainDx
        : Math.round(frameW * 0.5);
    const targetMaxX = rightColLeft - 18;
    const rawShiftX = maxX > targetMaxX ? targetMaxX - maxX : Math.round((rightColLeft - (maxX - minX)) / 2) - minX;
    const topDx = clampLandscapeOffset(Math.max(-minX + 12, Math.min(rawShiftX, Math.round(baseW * 0.15))));
    const midY = (minY + maxY) / 2;
    const topDy = clampLandscapeOffset(Math.round(frameH / 2 - midY));
    for (const l of topGroup) {
      plan.set(l.id, { x: topDx, y: topDy });
    }
  }

  return plan;
}

interface CanvasStageProps {
  project: MochyProject;
  layers?: LayerNode[];
  groups?: LayerGroup[];
  backgrounds?: BackgroundLayerConfig[];
  pageDim?: number;
  canvasTargetKind?: 'player' | 'lyricsPage' | 'queuePage' | 'sheet';
  activeSheetMeta?: MochyCustomSheetDef;
  pageLabel?: string;
  simSettings?: Record<string, string>;
  activeTool: ToolId;
  selectedLayerId: string | null;
  selectedLayerIds?: string[];
  onSelectLayer: (id: string | null, additive?: boolean) => void;
  onUpdateLayer: (id: string, patch: Partial<LayerNode>, historyLabel?: string, skipHistory?: boolean) => void;
  onCommitLayerHistory: (label: string) => void;
  onCreateLayerFromTool: (
    tool: 'text' | 'shape' | 'box' | 'path' | 'cover' | 'button' | 'visualizer' | 'blur' | 'raster',
    x: number,
    y: number,
    w?: number,
    h?: number
  ) => LayerNode | undefined;
  onSampleColor: (hex: string) => void;
  zoom: number;
  onChangeZoom: (z: number) => void;
  snapEnabled: boolean;
  showGrid: boolean;
  // Live Simulator props
  isPlaying: boolean;
  onTogglePlay: () => void;
  isLiked: boolean;
  onToggleLike: () => void;
  isShuffle?: boolean;
  onToggleShuffle?: () => void;
  isRepeat?: boolean;
  onToggleRepeat?: () => void;
  isDarkTheme?: boolean;
  devicePreset?: DevicePresetId;
  analysis?: LayerAnalysisResult;
  hasLyrics: boolean;
  isLandscape: boolean;
  androidPreviewVersion?: AndroidPreviewVersion;
  simTime: number; // elapsed seconds
  simTrack: DemoTrack;
  audioEnergy: { bass: number; mid: number; treble: number; level: number };
  spectrumBins?: number[];
  onSeek: (sec: number) => void;
  onNextTrack: () => void;
  onPrevTrack: () => void;
  tracks?: DemoTrack[];
  activeTrackIndex?: number;
  onSelectTrackIndex?: (idx: number) => void;
  onSelectPrevHeard?: () => void;
  liveMode: boolean; // if true hides handles & evaluates `when` strictly
  showNavBarOverlay: boolean;
  onDropFiles: (files: FileList, x: number, y: number) => void;
  spacePanning?: boolean;
  testButtonAnimToken?: { layerId: string; ts: number } | null;
  testSongTransitionToken?: number;
  embeddedPreview?: boolean;
  fitZoomSignal?: number;
  overrideFontFamily?: string | null;
  onDuplicateLayer?: (id: string) => void;
  onDeleteLayer?: (id: string) => void;
  onMoveLayerOrder?: (id: string, dir: 'up' | 'down' | 'front' | 'back') => void;
  onAlignLayer?: (mode: 'left' | 'centerH' | 'right' | 'top' | 'centerV' | 'bottom') => void;
  onCopyLayerProps?: (id: string) => void;
  onPasteLayerProps?: (id: string) => void;
  hasCopiedProps?: boolean;
  onEditLayer?: (id: string) => void;
  onActivateMoveTool?: () => void;
  isMobileViewport?: boolean;
  openContextMenuToken?: { layerId: string; ts: number } | null;
}

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r < 10 ? '0' : ''}${r}`;
}

const MOCHY_CLICK_ANIM_MAP: Record<string, string> = {
  pop: 'mochyClickPop',
  bounce: 'mochyClickBounce',
  pulse: 'mochyClickPulse',
  spin: 'mochyClickSpin',
  wobble: 'mochyClickWobble',
  flip: 'mochyClickFlip',
  flipX: 'mochyClickFlipX',
  jelly: 'mochyClickJelly',
  heartbeat: 'mochyClickHeartbeat',
  hop: 'mochyClickHop',
  kick: 'mochyClickKick',
  twang: 'mochyClickTwang',
  dip: 'mochyClickDip',
  likePop: 'mochyClickLikePop',
  wake: 'mochyClickWake',
  needleDrop: 'mochyClickNeedleDrop',
  swayKick: 'mochyClickSwayKick',
  softpress: 'mochyClickSoftpress',
};

const MOCHY_EASING_CSS_MAP: Record<string, string> = {
  linear: 'linear',
  smooth: 'cubic-bezier(0.2, 0.9, 0.2, 1)',
  easeIn: 'cubic-bezier(0.4, 0, 1, 1)',
  easeOut: 'cubic-bezier(0, 0, 0.2, 1)',
  easeInOut: 'cubic-bezier(0.4, 0, 0.2, 1)',
  back: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
  bounce: 'cubic-bezier(0.22, 1.4, 0.36, 1)',
  elastic: 'cubic-bezier(0.18, 1.65, 0.32, 1)',
};

/**
 * Resolves Mochy color tokens (`ink`, `inkSoft`, `accent`, `played`, `remaining`, `cover`, `chip`, `$setting|#fallback`)
 */
export function resolveMochyColor(
  color: string | undefined,
  project: MochyProject,
  track: DemoTrack,
  simSettings?: Record<string, string>,
  isDarkTheme = true
): string {
  const tokens = deriveMochyTokens(track, {
    accentOverride: project.look.accentColor,
    dynamicTheme: project.look.dynamicTheme,
    isDarkTheme,
  });
  if (!color) return tokens.ink;
  if (color === 'ink') return tokens.ink;
  if (color === 'inkSoft') return tokens.inkSoft;
  if (color === 'accent') return tokens.accent;
  if (color === 'played') return tokens.played;
  if (color === 'remaining') return tokens.remaining;
  if (color === 'cover') return tokens.cover;
  if (color === 'chip') return tokens.chip;
  if (color.startsWith('$')) {
    const info = extractSettingVarInfo(color);
    const keyPart = info?.key || '';
    const liveVal = keyPart && simSettings ? simSettings[keyPart] : undefined;
    const found = project.settings.find((s) => s.key === keyPart);
    const chosen = liveVal ?? found?.defaultValue;
    if (chosen && /^#[0-9a-fA-F]{3,8}$/.test(chosen.trim())) {
      return mochyHexToCss(chosen.trim(), tokens.accent);
    }
    return mochyHexToCss(info?.fallback || tokens.accent || tokens.ink, tokens.ink);
  }
  return mochyHexToCss(color, tokens.ink);
}

function getEffectiveSettingVal(
  key: string,
  project: MochyProject,
  simSettings?: Record<string, string>
): string {
  if (simSettings && key in simSettings) return simSettings[key];
  const s = project.settings.find((item) => item.key === key);
  return s?.defaultValue ?? '';
}

function evaluateMochyWhen(
  when: string,
  state: {
    isPlaying: boolean;
    isLiked: boolean;
    isShuffle: boolean;
    isRepeat: boolean;
    isDarkTheme: boolean;
    hasLyrics: boolean;
    isLandscape: boolean;
    isSinging: boolean;
    isLossless?: boolean;
    project: MochyProject;
    simSettings?: Record<string, string>;
  }
): boolean {
  const w = normalizeMochyWhen(when).value;
  if (!w) return true;
  const neg = w.startsWith('!');
  const expr = neg ? w.slice(1) : w;
  let res = true;
  if (expr === '@playing') res = state.isPlaying;
  else if (expr === '@paused') res = !state.isPlaying;
  else if (expr === '@liked') res = state.isLiked;
  else if (expr === '@shuffle' || expr === '@shuffling') res = state.isShuffle;
  else if (expr === '@repeat' || expr === '@repeating') res = state.isRepeat;
  else if (expr === '@dark') res = state.isDarkTheme;
  else if (expr === '@light') res = !state.isDarkTheme;
  else if (expr === '@lyrics') res = state.hasLyrics;
  else if (expr === '@landscape') res = state.isLandscape;
  else if (expr === '@singing') res = state.isSinging;
  else if (expr === '@lossless') res = state.isLossless !== false;
  else if (expr === '@hasNext' || expr === '@hasPrev' || expr === '@about') res = true;
  else if (expr.includes('!=')) {
    const [k, v] = expr.split('!=');
    res = getEffectiveSettingVal(k, state.project, state.simSettings) !== v;
  } else if (expr.includes('=')) {
    const [k, v] = expr.split('=');
    res = getEffectiveSettingVal(k, state.project, state.simSettings) === v;
  } else {
    const hasSetting = state.project.settings.some((item) => item.key === expr);
    if (hasSetting) {
      const val = getEffectiveSettingVal(expr, state.project, state.simSettings);
      res = val !== 'false' && val !== '0' && val !== '';
    } else {
      res = true;
    }
  }
  return neg ? !res : res;
}

const RasterLayerView: React.FC<{
  layer: LayerNode;
  androidVersion: AndroidPreviewVersion;
  resolvedSrc?: string;
  fallbackTrack?: DemoTrack;
}> = ({ layer, androidVersion, resolvedSrc, fallbackTrack }) => {
  const [broken, setBroken] = useState(false);
  const effectiveSrc = resolvedSrc || layer.rasterDataUrl;

  useEffect(() => {
    setBroken(false);
  }, [effectiveSrc]);

  const { elementFilter } = buildMochyFilterCss(layer.filters, androidVersion);
  const imgFitClass = layer.props.coverFit === 'crop' ? 'object-cover' : 'object-contain';

  if (fallbackTrack) {
    if (fallbackTrack.coverDataUrl) {
      return (
        <img
          src={fallbackTrack.coverDataUrl}
          alt={fallbackTrack.title}
          draggable={false}
          className={`w-full h-full pointer-events-none block ${imgFitClass}`}
          style={{
            borderRadius: `${layer.corner}px`,
            filter: elementFilter !== 'none' ? elementFilter : undefined,
          }}
        />
      );
    }
    return (
      <div
        className="w-full h-full flex flex-col items-center justify-center p-2 text-center select-none pointer-events-none"
        style={{
          borderRadius: `${layer.corner}px`,
          background: `linear-gradient(135deg, ${fallbackTrack.coverColors[0]}, ${fallbackTrack.coverColors[1]}, ${fallbackTrack.coverColors[2]})`,
          filter: elementFilter !== 'none' ? elementFilter : undefined,
        }}
      >
        <div className="w-6 h-6 rounded-full border border-white/45 flex items-center justify-center mb-1">
          <div className="w-1.5 h-1.5 rounded-full bg-white/85" />
        </div>
        <span className="text-[9px] font-semibold text-white/85 truncate max-w-full">
          {fallbackTrack.title}
        </span>
      </div>
    );
  }

  const validBinary = isValidMediaDataUrl(effectiveSrc);
  const isNativeVideo =
    validBinary &&
    !!effectiveSrc &&
    /^data:video\/(webm|mp4)/i.test(effectiveSrc);

  if (!validBinary || broken) {
    return (
      <div
        className="w-full h-full border border-dashed border-rose-400/50 bg-rose-500/12 flex items-center justify-center text-[10px] text-rose-200 px-2 text-center"
        style={{ borderRadius: `${layer.corner}px` }}
      >
        Sin imagen válida (Android omite)
      </div>
    );
  }

  if (isNativeVideo) {
    return (
      <div
        className="w-full h-full border-2 border-dashed border-rose-500/80 bg-rose-950/75 flex flex-col items-center justify-center gap-1 text-[10px] text-rose-200 px-2 text-center"
        style={{ borderRadius: `${layer.corner}px` }}
      >
        <span className="font-semibold text-rose-300">.webm / video no compatible</span>
        <span className="text-[9px] text-rose-200/85">
          Mochy solo admite .png, .jpg, .webp y .gif en el ZIP.
        </span>
      </div>
    );
  }

  return (
    <img
      src={effectiveSrc}
      alt={layer.name}
      draggable={false}
      onError={() => setBroken(true)}
      className={`w-full h-full pointer-events-none block ${imgFitClass}`}
      style={{
        borderRadius: `${layer.corner}px`,
        filter: elementFilter !== 'none' ? elementFilter : undefined,
      }}
    />
  );
};

export const CanvasStage: React.FC<CanvasStageProps> = ({
  project,
  layers: layersProp,
  groups: groupsProp,
  backgrounds: backgroundsProp,
  pageDim: pageDimProp,
  canvasTargetKind = 'player',
  activeSheetMeta,
  pageLabel,
  simSettings,
  activeTool,
  selectedLayerId,
  selectedLayerIds = [],
  onSelectLayer,
  onUpdateLayer,
  onCommitLayerHistory,
  onCreateLayerFromTool,
  onSampleColor,
  zoom,
  onChangeZoom,
  snapEnabled,
  showGrid,
  isPlaying,
  onTogglePlay,
  isLiked,
  onToggleLike,
  isShuffle = false,
  onToggleShuffle,
  isRepeat = false,
  onToggleRepeat,
  isDarkTheme = true,
  devicePreset = '390x844',
  analysis,
  hasLyrics,
  isLandscape,
  androidPreviewVersion = '14+',
  simTime,
  simTrack,
  audioEnergy,
  spectrumBins,
  onSeek,
  onNextTrack,
  onPrevTrack,
  tracks,
  activeTrackIndex = 0,
  onSelectTrackIndex,
  onSelectPrevHeard,
  liveMode,
  showNavBarOverlay,
  onDropFiles,
  spacePanning = false,
  testButtonAnimToken,
  testSongTransitionToken = 0,
  embeddedPreview = false,
  fitZoomSignal = 0,
  overrideFontFamily = null,
  onDuplicateLayer,
  onDeleteLayer,
  onMoveLayerOrder,
  onAlignLayer,
  onCopyLayerProps,
  onPasteLayerProps,
  hasCopiedProps = false,
  onEditLayer,
  onActivateMoveTool,
  isMobileViewport = false,
  openContextMenuToken = null,
}) => {
  const activeLayers = layersProp ?? project.layers;
  const activeGroups = groupsProp ?? project.groups ?? [];
  const editorAnalysis =
    analysis ?? analyzeEditorLayers(project, activeLayers, activeGroups, canvasTargetKind);
  const [localActionToggleMap, setLocalActionToggleMap] = useState<Record<string, boolean>>({});
  const groupMap = new Map(activeGroups.map((g) => [g.id, g]));
  const resolveGroupChain = (groupId: string | undefined) => {
    let visible = true;
    let locked = false;
    let opacity = 1;
    let cur = groupId;
    const seen = new Set<string>();
    while (cur && !seen.has(cur)) {
      seen.add(cur);
      const g = groupMap.get(cur);
      if (!g) break;
      if (!g.visible) visible = false;
      if (g.locked) locked = true;
      if (g.opacity !== undefined && g.opacity < 1) opacity *= g.opacity;
      cur = g.parentGroupId;
    }
    return { visible, locked, opacity };
  };
  const isLayerEffectiveVisible = (l: LayerNode) =>
    l.visible && resolveGroupChain(l.parentGroupId).visible;
  const isLayerEffectiveLocked = (l: LayerNode) =>
    l.locked || resolveGroupChain(l.parentGroupId).locked;
  const getLayerGroupOpacity = (l: LayerNode) =>
    resolveGroupChain(l.parentGroupId).opacity;
  const activeBackgrounds = backgroundsProp ?? project.backgrounds;
  const activeDim = pageDimProp ?? project.playerDim;
  const containerRef = useRef<HTMLDivElement>(null);
  const phoneRef = useRef<HTMLDivElement>(null);

  const [pan, setPan] = useState({ x: 0, y: 0 });
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const panRef = useRef(pan);
  panRef.current = pan;
  const onChangeZoomRef = useRef(onChangeZoom);
  onChangeZoomRef.current = onChangeZoom;

  useEffect(() => {
    if (embeddedPreview) return;
    const el = containerRef.current;
    if (!el) return;
    const handleNativeWheel = (e: WheelEvent) => {
      if (e.deltaY === 0 && e.deltaX === 0) return;
      if (!e.ctrlKey && !e.metaKey) {
        const scrollBox = (e.target as HTMLElement | null)?.closest(
          '[data-mochy-scroll-box="true"]'
        ) as HTMLElement | null;
        if (scrollBox) {
          const isHoriz = scrollBox.dataset.mochyScrollDir === 'row';
          const canScrollY = !isHoriz && scrollBox.scrollHeight > scrollBox.clientHeight + 1;
          const canScrollX = isHoriz && scrollBox.scrollWidth > scrollBox.clientWidth + 1;
          if (canScrollY) {
            return;
          }
          if (canScrollX) {
            if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
              e.preventDefault();
              scrollBox.scrollLeft += e.deltaY;
            }
            return;
          }
        }
      }
      if (e.deltaY === 0) return;
      e.preventDefault();
      const curZoom = zoomRef.current;
      const curPan = panRef.current;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const mx = e.clientX - cx;
      const my = e.clientY - cy;

      const step =
        Math.abs(e.deltaY) < 40
          ? Math.max(-0.18, Math.min(0.18, -e.deltaY * 0.008))
          : e.deltaY > 0
          ? -0.1
          : 0.1;
      const nextZoom = Number(
        Math.max(0.25, Math.min(4.0, curZoom * Math.exp(step))).toFixed(2)
      );
      if (nextZoom === curZoom) return;

      const ratio = nextZoom / curZoom;
      const nextPan = {
        x: mx - (mx - curPan.x) * ratio,
        y: my - (my - curPan.y) * ratio,
      };
      zoomRef.current = nextZoom;
      panRef.current = nextPan;
      setPan(nextPan);
      onChangeZoomRef.current(nextZoom);
    };
    el.addEventListener('wheel', handleNativeWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleNativeWheel);
  }, [embeddedPreview]);

  const [snapLines, setSnapLines] = useState<{ x: number | null; y: number | null }>({ x: null, y: null });
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [buttonBurstMap, setButtonBurstMap] = useState<Record<string, number>>({});
  const [simFeedbackMsg, setSimFeedbackMsg] = useState<string | null>(null);
  const simFeedbackTimerRef = useRef<number | null>(null);
  const [songSwitchTick, setSongSwitchTick] = useState(0);
  const [layerContextMenu, setLayerContextMenu] = useState<{
    clientX: number;
    clientY: number;
    layers: LayerNode[];
    targetLayerId: string;
    isTouch?: boolean;
  } | null>(null);
  const [showCtxStack, setShowCtxStack] = useState(false);
  const ctxMenuRef = useRef<HTMLDivElement>(null);
  const [ctxMenuPos, setCtxMenuPos] = useState<{ left: number; top: number }>({
    left: 8,
    top: 8,
  });
  const longPressTimerRef = useRef<number | null>(null);
  const longPressStartRef = useRef<{ x: number; y: number } | null>(null);
  const prevTrackIdRef = useRef(simTrack.id);

  useLayoutEffect(() => {
    if (!layerContextMenu || layerContextMenu.isTouch || isMobileViewport) return;
    const placeMenu = () => {
      const el = ctxMenuRef.current;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const margin = 8;
      const menuW = el ? el.offsetWidth : 264;
      const menuH = el ? el.offsetHeight : 380;

      // Prefer right of cursor; flip left if overflowing right edge
      let left = layerContextMenu.clientX;
      if (left + menuW + margin > vw) {
        left = layerContextMenu.clientX - menuW;
      }
      left = Math.max(margin, Math.min(vw - menuW - margin, left));

      // Prefer below cursor; flip above cursor if overflowing bottom edge
      let top = layerContextMenu.clientY;
      if (top + menuH + margin > vh) {
        const above = layerContextMenu.clientY - menuH;
        top = above >= margin ? above : vh - menuH - margin;
      }
      top = Math.max(margin, Math.min(vh - menuH - margin, top));

      setCtxMenuPos({ left: Math.round(left), top: Math.round(top) });
    };
    placeMenu();
    window.addEventListener('resize', placeMenu);
    return () => window.removeEventListener('resize', placeMenu);
  }, [layerContextMenu, showCtxStack, isMobileViewport]);

  const clearLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    longPressStartRef.current = null;
  };

  useEffect(() => {
    return () => {
      if (simFeedbackTimerRef.current !== null) {
        window.clearTimeout(simFeedbackTimerRef.current);
      }
      clearLongPress();
    };
  }, []);

  useEffect(() => {
    if (!openContextMenuToken || liveMode || embeddedPreview) return;
    const hit = activeLayers.find((l) => l.id === openContextMenuToken.layerId);
    if (!hit) return;
    setShowCtxStack(false);
    setLayerContextMenu({
      clientX: Math.round(window.innerWidth / 2),
      clientY: Math.round(window.innerHeight * 0.55),
      layers: [hit],
      targetLayerId: hit.id,
      isTouch: true,
    });
  }, [openContextMenuToken]);

  const triggerSimFeedback = (msg: string) => {
    setSimFeedbackMsg(msg);
    if (simFeedbackTimerRef.current !== null) {
      window.clearTimeout(simFeedbackTimerRef.current);
    }
    simFeedbackTimerRef.current = window.setTimeout(() => {
      setSimFeedbackMsg(null);
      simFeedbackTimerRef.current = null;
    }, 1800);
  };

  useEffect(() => {
    if (!layerContextMenu) return;
    const close = () => setLayerContextMenu(null);
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') close();
    };
    window.addEventListener('pointerdown', close);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', close);
      window.removeEventListener('keydown', onKey);
    };
  }, [layerContextMenu]);

  const triggerButtonBurst = (layerId: string, durationMs = 450, ts = Date.now()) => {
    setButtonBurstMap((prev) => ({ ...prev, [layerId]: ts }));
    window.setTimeout(() => {
      setButtonBurstMap((prev) => {
        if (prev[layerId] !== ts) return prev;
        const copy = { ...prev };
        delete copy[layerId];
        return copy;
      });
    }, Math.max(200, durationMs + 120));
  };

  useEffect(() => {
    if (testButtonAnimToken) {
      const target = activeLayers.find((l) => l.id === testButtonAnimToken.layerId);
      triggerButtonBurst(
        testButtonAnimToken.layerId,
        target?.clickDuration ?? 450,
        testButtonAnimToken.ts
      );
    }
  }, [testButtonAnimToken, activeLayers]);

  useEffect(() => {
    if (prevTrackIdRef.current !== simTrack.id || testSongTransitionToken > 0) {
      prevTrackIdRef.current = simTrack.id;
      setSongSwitchTick((n) => n + 1);
    }
  }, [simTrack.id, testSongTransitionToken]);

  // Active pointer interaction refs
  const dragStateRef = useRef<{
    mode: 'none' | 'pan' | 'moveLayer' | 'resizeLayer' | 'rotateLayer';
    startClientX: number;
    startClientY: number;
    startLocalX: number;
    startLocalY: number;
    handle?: string;
    origLayer?: LayerNode;
    origLandscapeX?: number;
    origLandscapeY?: number;
    origGroupLayers?: { id: string; x: number; y: number; lsX: number; lsY: number }[];
    origPan?: { x: number; y: number };
  }>({ mode: 'none', startClientX: 0, startClientY: 0, startLocalX: 0, startLocalY: 0 });
  const touchPointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchGestureRef = useRef<{
    startDist: number;
    startZoom: number;
    startMidX: number;
    startMidY: number;
    startPanX: number;
    startPanY: number;
  } | null>(null);
  const lastEmptyTapRef = useRef<{ ts: number; x: number; y: number }>({ ts: 0, x: 0, y: 0 });

  useEffect(() => {
    const onGlobalTouchMove = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') return;
      if (!touchPointersRef.current.has(e.pointerId)) return;
      touchPointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

      const pinch = pinchGestureRef.current;
      if (pinch && touchPointersRef.current.size >= 2) {
        e.preventDefault();
        const pts = Array.from(touchPointersRef.current.values());
        const p1 = pts[0];
        const p2 = pts[1];
        const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
        const midX = (p1.x + p2.x) / 2;
        const midY = (p1.y + p2.y) / 2;
        if (pinch.startDist > 8) {
          const nextZoom = Math.max(0.35, Math.min(2.5, pinch.startZoom * (dist / pinch.startDist)));
          onChangeZoomRef.current(Number(nextZoom.toFixed(2)));
        }
        setPan({
          x: Math.round(pinch.startPanX + (midX - pinch.startMidX)),
          y: Math.round(pinch.startPanY + (midY - pinch.startMidY)),
        });
      }
    };

    const onGlobalTouchEnd = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') return;
      touchPointersRef.current.delete(e.pointerId);
      if (touchPointersRef.current.size < 2) {
        pinchGestureRef.current = null;
      }
    };

    window.addEventListener('pointermove', onGlobalTouchMove, { passive: false });
    window.addEventListener('pointerup', onGlobalTouchEnd);
    window.addEventListener('pointercancel', onGlobalTouchEnd);
    return () => {
      window.removeEventListener('pointermove', onGlobalTouchMove);
      window.removeEventListener('pointerup', onGlobalTouchEnd);
      window.removeEventListener('pointercancel', onGlobalTouchEnd);
    };
  }, []);

  const presetDims = devicePreset ? DEVICE_PRESETS.find((p) => p.id === devicePreset) : undefined;
  const effDesignW = Math.max(
    MOCHY_LIMITS.DESIGN_WIDTH_MIN,
    Math.min(MOCHY_LIMITS.DESIGN_WIDTH_MAX, project.designWidth || 390)
  );
  const effDesignH = Math.max(
    MOCHY_LIMITS.DESIGN_HEIGHT_MIN,
    Math.min(MOCHY_LIMITS.DESIGN_HEIGHT_MAX, project.designHeight || 800)
  );
  const baseW = presetDims && devicePreset !== '390x844' ? presetDims.width : effDesignW;
  const baseH =
    presetDims && devicePreset !== '390x844'
      ? Math.min(MOCHY_LIMITS.DESIGN_HEIGHT_MAX, presetDims.height)
      : effDesignH;
  const frameWidth = isLandscape ? baseH : baseW;
  const frameHeight = isLandscape ? baseW : baseH;

  const [stageSize, setStageSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const lastAutoFitZoomRef = useRef<number | null>(null);

  useEffect(() => {
    if (embeddedPreview) return;
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setStageSize({ w: rect.width, h: rect.height });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [embeddedPreview]);

  const computedFitZoom =
    stageSize.w > 40 && stageSize.h > 60
      ? Number(
          Math.max(
            0.25,
            Math.min(
              0.9,
              Math.min((stageSize.w - 24) / frameWidth, (stageSize.h - 42) / frameHeight)
            )
          ).toFixed(2)
        )
      : 0.85;

  const hasInitialFitRef = useRef(false);
  const prevFrameDimsRef = useRef(`${frameWidth}x${frameHeight}`);

  useEffect(() => {
    if (embeddedPreview) return;
    if (stageSize.w <= 40 || stageSize.h <= 60) return;
    const dimsKey = `${frameWidth}x${frameHeight}`;
    const dimsChanged = prevFrameDimsRef.current !== dimsKey;
    if (hasInitialFitRef.current && !dimsChanged) return;
    hasInitialFitRef.current = true;
    prevFrameDimsRef.current = dimsKey;
    lastAutoFitZoomRef.current = computedFitZoom;
    if (Math.abs(zoomRef.current - computedFitZoom) > 0.02) {
      setPan({ x: 0, y: 0 });
      onChangeZoomRef.current(computedFitZoom);
    }
  }, [embeddedPreview, stageSize.w, stageSize.h, frameWidth, frameHeight, computedFitZoom]);

  useEffect(() => {
    if (embeddedPreview || fitZoomSignal <= 0) return;
    lastAutoFitZoomRef.current = computedFitZoom;
    setPan({ x: 0, y: 0 });
    onChangeZoomRef.current(computedFitZoom);
  }, [embeddedPreview, fitZoomSignal, computedFitZoom]);

  const clientToPhoneCoords = (clientX: number, clientY: number) => {
    const rect = phoneRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: (clientX - rect.left) / zoom,
      y: (clientY - rect.top) / zoom,
    };
  };

  // Current lyric line & word calculation
  const currentLyricIdx = (() => {
    const t = simTime % 24;
    let idx = 0;
    for (let i = 0; i < simTrack.lyrics.length; i++) {
      if (t >= simTrack.lyrics[i].time) idx = i;
    }
    return idx;
  })();
  const currentLine = simTrack.lyrics[currentLyricIdx] || simTrack.lyrics[0];
  const nextLine = simTrack.lyrics[(currentLyricIdx + 1) % simTrack.lyrics.length];
  const isSinging = hasLyrics && isPlaying;

  const nextTrack =
    tracks && tracks.length > 0
      ? tracks[(Math.max(0, activeTrackIndex ?? 0) + 1) % tracks.length]
      : undefined;
  const isTrackLossless = simTrack.codec !== 'OPUS' && simTrack.codec !== 'MP3';

  const substituteTokens = (raw: string): string => {
    let out = raw
      .replace(/\{title\}/g, simTrack.title)
      .replace(/\{artist\}/g, simTrack.artist)
      .replace(/\{album\}/g, simTrack.album)
      .replace(/\{next\}/g, nextTrack?.title || simTrack.title)
      .replace(/\{queueTitle\}/g, 'Studio Mix')
      .replace(/\{line\}/g, currentLine?.text || '')
      .replace(/\{nextLine\}/g, nextLine?.text || '')
      .replace(/\{prevLine\}/g, simTrack.lyrics[Math.max(0, currentLyricIdx - 1)]?.text || '')
      .replace(/\{elapsed\}/g, formatTime(simTime))
      .replace(/\{remaining\}/g, `-${formatTime(Math.max(0, simTrack.duration - simTime))}`)
      .replace(/\{length\}/g, formatTime(simTrack.duration))
      .replace(/\{percent\}/g, String(Math.round((simTime / simTrack.duration) * 100)))
      .replace(/\{codec\}/g, simTrack.codec)
      .replace(/\{khz\}/g, simTrack.khz)
      .replace(/\{kbps\}/g, simTrack.kbps)
      .replace(/\{bits\}/g, simTrack.bits)
      .replace(/\{size\}/g, simTrack.sizeMb)
      .replace(/\{quality\}/g, isTrackLossless ? 'Lossless' : 'Lossy')
      .replace(/\{device\}/g, 'Studio DAC')
      .replace(/\{volume\}/g, '84')
      .replace(/\{cpu\}/g, '4')
      .replace(/\{about\}/g, simTrack.about)
      .replace(/\{genres\}/g, simTrack.genres)
      .replace(/\{year\}/g, simTrack.year);

    out = out.replace(/\{\$([a-zA-Z0-9_-]+)\}/g, (_, key) => {
      return getEffectiveSettingVal(key, project, simSettings);
    });
    return out;
  };

  const selectedLayer = activeLayers.find((l) => l.id === selectedLayerId) || null;

  const getLayersAtPhoneCoords = (px: number, py: number): LayerNode[] => {
    return [...activeLayers]
      .reverse()
      .filter(
        (l) =>
          isLayerEffectiveVisible(l) &&
          px >= l.x &&
          px <= l.x + l.width &&
          py >= l.y &&
          py <= l.y + l.height
      );
  };

  // Handle pointer down on the phone frame
  const handleStagePointerDown = (e: React.PointerEvent) => {
    if (liveMode) return;
    setLayerContextMenu(null);
    if (activeTool === 'hand' || spacePanning || e.button === 1) {
      dragStateRef.current = {
        mode: 'pan',
        startClientX: e.clientX,
        startClientY: e.clientY,
        startLocalX: 0,
        startLocalY: 0,
        origPan: { ...pan },
      };
      return;
    }

    if (e.button !== 0) return;

    if (activeTool === 'zoom') {
      const nextZoom = e.altKey
        ? Math.max(0.25, zoom - 0.2)
        : Math.min(4.0, zoom + 0.25);
      onChangeZoom(Number(nextZoom.toFixed(2)));
      return;
    }

    const pt = clientToPhoneCoords(e.clientX, e.clientY);

    if (activeTool === 'eyedropper') {
      const hit = [...activeLayers]
        .reverse()
        .find(
          (l) =>
            isLayerEffectiveVisible(l) &&
            pt.x >= l.x &&
            pt.x <= l.x + l.width &&
            pt.y >= l.y &&
            pt.y <= l.y + l.height
        );

      if (hit && hit.type === 'raster' && hit.rasterDataUrl && !/^data:video\//i.test(hit.rasterDataUrl)) {
        const img = new Image();
        img.onload = () => {
          const tmp = document.createElement('canvas');
          tmp.width = Math.max(1, Math.round(hit.width));
          tmp.height = Math.max(1, Math.round(hit.height));
          const ctx = tmp.getContext('2d');
          if (!ctx) return;
          ctx.drawImage(img, 0, 0, tmp.width, tmp.height);
          const px = Math.max(0, Math.min(tmp.width - 1, Math.round(pt.x - hit.x)));
          const py = Math.max(0, Math.min(tmp.height - 1, Math.round(pt.y - hit.y)));
          const d = ctx.getImageData(px, py, 1, 1).data;
          const hex = `#${[d[0], d[1], d[2]]
            .map((v) => v.toString(16).padStart(2, '0'))
            .join('')
            .toUpperCase()}`;
          onSampleColor(hex);
        };
        img.src = hit.rasterDataUrl;
        return;
      }

      const candidate =
        hit?.props.fillColor ||
        hit?.props.color ||
        hit?.props.strokeColor ||
        selectedLayer?.props.fillColor ||
        selectedLayer?.props.color ||
        project.look.accentColor;

      if (candidate && candidate.startsWith('#')) {
        const hex6 = candidate.length === 9 ? `#${candidate.slice(3)}` : candidate.slice(0, 7);
        onSampleColor(hex6.toUpperCase());
      } else {
        const resolved = resolveMochyColor(candidate, project, simTrack, simSettings, isDarkTheme);
        onSampleColor(resolved.startsWith('#') ? resolved.slice(0, 7) : simTrack.accent);
      }
      return;
    }

    if (
      activeTool === 'text' ||
      activeTool === 'box' ||
      activeTool === 'shape' ||
      activeTool === 'path' ||
      activeTool === 'cover' ||
      activeTool === 'button' ||
      activeTool === 'visualizer' ||
      activeTool === 'blur'
    ) {
      const dims: Record<string, [number, number]> = {
        cover: [220, 220],
        box: [320, 180],
        shape: [140, 140],
        path: [44, 44],
        text: [260, 32],
        button: [150, 46],
        visualizer: [290, 48],
        blur: [342, 160],
      };
      const [dw, dh] = dims[activeTool] || [180, 48];
      const cx = Math.max(0, Math.min(frameWidth - dw, Math.round(pt.x - dw / 2)));
      const cy = Math.max(0, Math.min(frameHeight - dh, Math.round(pt.y - dh / 2)));
      onCreateLayerFromTool(activeTool, cx, cy, dw, dh);
      return;
    }

    // Alt+click cycles through all layers (including locked layers) under the cursor top-to-bottom
    if (activeTool === 'move' && e.altKey) {
      const hits = getLayersAtPhoneCoords(pt.x, pt.y);
      if (hits.length > 0) {
        e.preventDefault();
        const curIdx = selectedLayerId ? hits.findIndex((h) => h.id === selectedLayerId) : -1;
        const nextHit = hits[(curIdx + 1) % hits.length];
        onSelectLayer(nextHit.id, false);
        return;
      }
    }

    // Move tool hit-test when clicking empty space
    if (activeTool === 'move' && e.target === phoneRef.current) {
      onSelectLayer(null);
    }
  };

  useEffect(() => {
    const handleWindowMove = (e: PointerEvent) => {
      const ds = dragStateRef.current;
      if (ds.mode === 'none') return;

      if (ds.mode === 'pan' && ds.origPan) {
        setPan({
          x: ds.origPan.x + (e.clientX - ds.startClientX),
          y: ds.origPan.y + (e.clientY - ds.startClientY),
        });
        return;
      }

      const pt = clientToPhoneCoords(e.clientX, e.clientY);

      if (ds.mode === 'moveLayer' && ds.origLayer) {
        const dx = (e.clientX - ds.startClientX) / zoom;
        const dy = (e.clientY - ds.startClientY) / zoom;
        const lsMode = isLandscape && !liveMode;
        const baseOrigX = lsMode ? ds.origLayer.x + (ds.origLandscapeX ?? 0) : ds.origLayer.x;
        const baseOrigY = lsMode ? ds.origLayer.y + (ds.origLandscapeY ?? 0) : ds.origLayer.y;
        let nx = Math.round(baseOrigX + dx);
        let ny = Math.round(baseOrigY + dy);

        let guideX: number | null = null;
        let guideY: number | null = null;

        if (snapEnabled) {
          const threshold = 5;
          const movingIds = new Set(
            ds.origGroupLayers && ds.origGroupLayers.length > 1
              ? ds.origGroupLayers.map((g) => g.id)
              : [ds.origLayer.id]
          );

          const xTargets = [frameWidth / 2];
          const yTargets = [frameHeight / 2];

          for (const other of activeLayers) {
            if (!isLayerEffectiveVisible(other) || movingIds.has(other.id)) continue;
            const otherLs = lsMode ? getLandscapeState(other) : undefined;
            const ox = other.x + (otherLs?.x ?? 0);
            const oy = other.y + (otherLs?.y ?? 0);
            xTargets.push(ox, ox + other.width / 2, ox + other.width);
            yTargets.push(oy, oy + other.height / 2, oy + other.height);
          }

          let bestDistX = threshold + 1;
          let snappedX = nx;
          const w = ds.origLayer.width;
          for (const target of xTargets) {
            for (const anchorOffset of [0, w / 2, w]) {
              const dist = Math.abs(nx + anchorOffset - target);
              if (dist < bestDistX) {
                bestDistX = dist;
                snappedX = Math.round(target - anchorOffset);
                guideX = target;
              }
            }
          }
          if (bestDistX <= threshold) nx = snappedX;
          else guideX = null;

          let bestDistY = threshold + 1;
          let snappedY = ny;
          const h = ds.origLayer.height;
          for (const target of yTargets) {
            for (const anchorOffset of [0, h / 2, h]) {
              const dist = Math.abs(ny + anchorOffset - target);
              if (dist < bestDistY) {
                bestDistY = dist;
                snappedY = Math.round(target - anchorOffset);
                guideY = target;
              }
            }
          }
          if (bestDistY <= threshold) ny = snappedY;
          else guideY = null;
        }

        setSnapLines({ x: guideX, y: guideY });
        const deltaX = nx - baseOrigX;
        const deltaY = ny - baseOrigY;
        if (lsMode) {
          if (ds.origGroupLayers && ds.origGroupLayers.length > 1) {
            for (const gl of ds.origGroupLayers) {
              const target = activeLayers.find((l) => l.id === gl.id);
              if (!target) continue;
              const nextLs = upsertLandscapeState(target, gl.lsX + deltaX, gl.lsY + deltaY);
              onUpdateLayer(gl.id, { states: nextLs }, undefined, true);
            }
          } else {
            const baseLsX = ds.origLandscapeX ?? 0;
            const baseLsY = ds.origLandscapeY ?? 0;
            const nextLs = upsertLandscapeState(
              ds.origLayer,
              baseLsX + deltaX,
              baseLsY + deltaY
            );
            onUpdateLayer(ds.origLayer.id, { states: nextLs }, undefined, true);
          }
          return;
        }
        if (ds.origGroupLayers && ds.origGroupLayers.length > 1) {
          for (const gl of ds.origGroupLayers) {
            onUpdateLayer(gl.id, { x: gl.x + deltaX, y: gl.y + deltaY }, undefined, true);
          }
        } else {
          onUpdateLayer(ds.origLayer.id, { x: nx, y: ny }, undefined, true);
        }
        return;
      }

      if (ds.mode === 'resizeLayer' && ds.origLayer && ds.handle) {
        const dx = (e.clientX - ds.startClientX) / zoom;
        const dy = (e.clientY - ds.startClientY) / zoom;
        let { x, y, width, height } = ds.origLayer;
        if (ds.handle.includes('e')) width = Math.max(12, Math.round(width + dx));
        if (ds.handle.includes('s')) height = Math.max(12, Math.round(height + dy));
        if (ds.handle.includes('w')) {
          const nw = Math.max(12, Math.round(width - dx));
          x = Math.round(x + (width - nw));
          width = nw;
        }
        if (ds.handle.includes('n')) {
          const nh = Math.max(12, Math.round(height - dy));
          y = Math.round(y + (height - nh));
          height = nh;
        }
        onUpdateLayer(ds.origLayer.id, { x, y, width, height }, undefined, true);
        return;
      }

      if (ds.mode === 'rotateLayer' && ds.origLayer) {
        const cx = ds.origLayer.x + ds.origLayer.width / 2;
        const cy = ds.origLayer.y + ds.origLayer.height / 2;
        const angle = (Math.atan2(pt.y - cy, pt.x - cx) * 180) / Math.PI + 90;
        const norm = ((angle + 180) % 360) - 180;
        onUpdateLayer(ds.origLayer.id, { rotate: Math.round(norm) }, undefined, true);
      }
    };

    const handleWindowUp = () => {
      const ds = dragStateRef.current;
      if (ds.mode === 'none') return;

      if (ds.mode === 'moveLayer') {
        onCommitLayerHistory(isLandscape && !liveMode ? 'Posición horizontal (@landscape)' : 'Mover capa');
      } else if (ds.mode === 'resizeLayer') {
        onCommitLayerHistory('Redimensionar capa');
      } else if (ds.mode === 'rotateLayer') {
        onCommitLayerHistory('Rotar capa');
      }

      setSnapLines({ x: null, y: null });
      dragStateRef.current = { mode: 'none', startClientX: 0, startClientY: 0, startLocalX: 0, startLocalY: 0 };
    };

    window.addEventListener('pointermove', handleWindowMove);
    window.addEventListener('pointerup', handleWindowUp);
    return () => {
      window.removeEventListener('pointermove', handleWindowMove);
      window.removeEventListener('pointerup', handleWindowUp);
    };
  }, [
    activeLayers,
    activeTool,
    frameHeight,
    frameWidth,
    isLandscape,
    liveMode,
    onCommitLayerHistory,
    onUpdateLayer,
    snapEnabled,
    zoom,
  ]);

  const startLayerDrag = (e: React.PointerEvent, layer: LayerNode) => {
    if (liveMode || spacePanning) return;
    if (activeTool !== 'move') return;
    if (e.button !== 0) return;
    if (e.altKey) return;
    if (e.pointerType === 'touch') {
      clearLongPress();
      const startX = e.clientX;
      const startY = e.clientY;
      longPressStartRef.current = { x: startX, y: startY };
      const pt = clientToPhoneCoords(startX, startY);
      longPressTimerRef.current = window.setTimeout(() => {
        const hits = getLayersAtPhoneCoords(pt.x, pt.y);
        const list = hits.length > 0 ? hits : [layer];
        dragStateRef.current = {
          mode: 'none',
          startClientX: 0,
          startClientY: 0,
          startLocalX: 0,
          startLocalY: 0,
        };
        try {
          navigator.vibrate?.(12);
        } catch {
          // ignore unsupported vibrate
        }
        onSelectLayer(layer.id, false);
        setShowCtxStack(false);
        setLayerContextMenu({
          clientX: startX,
          clientY: startY,
          layers: list,
          targetLayerId: layer.id,
          isTouch: true,
        });
        clearLongPress();
      }, 450);
      const cancelIfMoved = (ev: PointerEvent) => {
        if (!longPressStartRef.current) return;
        const dist = Math.hypot(
          ev.clientX - longPressStartRef.current.x,
          ev.clientY - longPressStartRef.current.y
        );
        if (dist > 8) {
          clearLongPress();
          cleanup();
        }
      };
      const cancelOnEnd = () => {
        clearLongPress();
        cleanup();
      };
      const cleanup = () => {
        window.removeEventListener('pointermove', cancelIfMoved);
        window.removeEventListener('pointerup', cancelOnEnd);
        window.removeEventListener('pointercancel', cancelOnEnd);
      };
      window.addEventListener('pointermove', cancelIfMoved, { passive: true });
      window.addEventListener('pointerup', cancelOnEnd, { passive: true });
      window.addEventListener('pointercancel', cancelOnEnd, { passive: true });
    }
    if (isLayerEffectiveLocked(layer)) return;
    e.stopPropagation();
    setLayerContextMenu(null);
    const isAlreadyInMulti = selectedLayerIds.includes(layer.id) && selectedLayerIds.length > 1;
    if (!isAlreadyInMulti || e.shiftKey) {
      onSelectLayer(layer.id, e.shiftKey);
    }
    const origGroupLayers =
      isAlreadyInMulti && !e.shiftKey
        ? activeLayers
            .filter((l) => selectedLayerIds.includes(l.id) && !isLayerEffectiveLocked(l))
            .map((l) => {
              const ls = getLandscapeState(l);
              return { id: l.id, x: l.x, y: l.y, lsX: ls?.x ?? 0, lsY: ls?.y ?? 0 };
            })
        : undefined;
    const origLs = getLandscapeState(layer);
    dragStateRef.current = {
      mode: 'moveLayer',
      startClientX: e.clientX,
      startClientY: e.clientY,
      startLocalX: 0,
      startLocalY: 0,
      origLayer: { ...layer },
      origLandscapeX: origLs?.x ?? 0,
      origLandscapeY: origLs?.y ?? 0,
      origGroupLayers,
    };
  };

  const startResize = (e: React.PointerEvent, layer: LayerNode, handle: string) => {
    e.stopPropagation();
    if (isLayerEffectiveLocked(layer)) return;
    dragStateRef.current = {
      mode: 'resizeLayer',
      startClientX: e.clientX,
      startClientY: e.clientY,
      startLocalX: 0,
      startLocalY: 0,
      handle,
      origLayer: { ...layer },
    };
  };

  const startRotate = (e: React.PointerEvent, layer: LayerNode) => {
    e.stopPropagation();
    if (isLayerEffectiveLocked(layer)) return;
    dragStateRef.current = {
      mode: 'rotateLayer',
      startClientX: e.clientX,
      startClientY: e.clientY,
      startLocalX: 0,
      startLocalY: 0,
      origLayer: { ...layer },
    };
  };

  // Compute animation transform offset & reactive states for live preview
  const evalEasingProgress = (u: number, easing?: string): number => {
    const t = Math.max(0, Math.min(1, u));
    switch (easing) {
      case 'linear':
        return t;
      case 'easeIn':
        return t * t;
      case 'easeOut':
        return 1 - (1 - t) * (1 - t);
      case 'easeInOut':
      case 'smooth':
        return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      case 'back': {
        const c1 = 1.70158;
        const c3 = c1 + 1;
        return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
      }
      default:
        return t;
    }
  };

  const getAnimTransform = (layer: LayerNode) => {
    let dx = 0,
      dy = 0,
      dScale = 1,
      dScaleX = 1,
      dScaleY = 1,
      dRot = 0,
      dRotX = 0,
      dRotY = 0,
      dOp = 1;

    if (layer.states && layer.states.length > 0) {
      for (const st of layer.states) {
        const matched = evaluateMochyWhen(st.when, {
          isPlaying,
          isLiked,
          isShuffle,
          isRepeat,
          isDarkTheme,
          hasLyrics,
          isLandscape,
          isSinging,
          isLossless: isTrackLossless,
          project,
          simSettings,
        });
        if (matched) {
          if (st.scale !== undefined) dScale *= st.scale;
          if (st.scaleX !== undefined) dScaleX *= st.scaleX;
          if (st.scaleY !== undefined) dScaleY *= st.scaleY;
          if (st.opacity !== undefined) dOp *= st.opacity;
          if (st.x !== undefined) dx += st.x;
          if (st.y !== undefined) dy += st.y;
          if (st.rotate !== undefined) dRot += st.rotate;
          if (st.rotateX !== undefined) dRotX += st.rotateX;
          if (st.rotateY !== undefined) dRotY += st.rotateY;
        }
      }
    } else if (!isPlaying) {
      if (layer.pausedStateScale !== undefined) dScale *= layer.pausedStateScale;
      if (layer.pausedStateOpacity !== undefined) dOp *= layer.pausedStateOpacity;
      if (layer.pausedStateY !== undefined) dy += layer.pausedStateY;
    }

    const runAlways = layer.animateRun === 'always';
    if (isPlaying || runAlways) {
      const evalSingleLoop = (spec: {
        preset?: string;
        keyframes?: string;
        clock?: string;
        speed?: number;
        amount?: number;
        duration?: number;
        repeat?: string;
        easing?: string;
      }) => {
        const spd = spec.speed ?? 1;
        const amt = spec.amount ?? 1;
        const t = simTime * 2.2 * spd;

        const rawKf = spec.keyframes ? project.playerKeyframes?.[spec.keyframes] : undefined;
        if (rawKf && typeof rawKf === 'object') {
          const stops = Array.isArray(rawKf)
            ? rawKf
                .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
                .map((item) => {
                  const pct = typeof item.at === 'number' ? item.at : 0;
                  return {
                    pct: Number.isFinite(pct) ? Math.max(0, Math.min(1, pct)) : 0,
                    vals: item,
                  };
                })
                .sort((a, b) => a.pct - b.pct)
            : Object.entries(rawKf as Record<string, unknown>)
                .filter(([, v]) => Boolean(v) && typeof v === 'object' && !Array.isArray(v))
                .map(([k, v]) => {
                  const pct = k === 'from' ? 0 : k === 'to' ? 1 : parseFloat(k) / 100;
                  return {
                    pct: Number.isFinite(pct) ? Math.max(0, Math.min(1, pct)) : 0,
                    vals: v as Record<string, unknown>,
                  };
                })
                .sort((a, b) => a.pct - b.pct);
          if (stops.length >= 2) {
            const durSec = Math.max(0.12, ((spec.duration ?? 1400) / 1000) / Math.max(0.1, spd));
            let u = 0;
            if (spec.clock === 'progress') {
              u = simTrack.duration > 0 ? Math.max(0, Math.min(1, simTime / simTrack.duration)) : 0;
            } else if (
              spec.clock === 'bass' ||
              spec.clock === 'mid' ||
              spec.clock === 'treble' ||
              spec.clock === 'level'
            ) {
              u = Math.max(0, Math.min(1, audioEnergy[spec.clock] ?? 0));
            } else if (spec.repeat === 'pingpong') {
              const cycle = (simTime / durSec) % 2;
              u = cycle > 1 ? 2 - cycle : cycle;
            } else if (spec.repeat === 'once') {
              u = Math.min(1, simTime / durSec);
            } else {
              u = (simTime % durSec) / durSec;
            }
            u = evalEasingProgress(u, spec.easing);
            let s0 = stops[0];
            let s1 = stops[stops.length - 1];
            for (let i = 0; i < stops.length - 1; i++) {
              if (u >= stops[i].pct && u <= stops[i + 1].pct) {
                s0 = stops[i];
                s1 = stops[i + 1];
                break;
              }
            }
            const span = Math.max(0.0001, s1.pct - s0.pct);
            const f = Math.max(0, Math.min(1, (u - s0.pct) / span));
            const lerp = (prop: string, defVal: number) => {
              const v0 = typeof s0.vals[prop] === 'number' ? (s0.vals[prop] as number) : defVal;
              const v1 = typeof s1.vals[prop] === 'number' ? (s1.vals[prop] as number) : v0;
              return v0 + (v1 - v0) * f;
            };
            dx += lerp('x', 0);
            dy += lerp('y', 0);
            dScale *= lerp('scale', 1);
            dScaleX *= lerp('scaleX', 1);
            dScaleY *= lerp('scaleY', 1);
            dRot += lerp('rotate', 0);
            dRotX += lerp('rotateX', 0);
            dRotY += lerp('rotateY', 0);
            dOp *= lerp('opacity', 1);
            return;
          }
        }

        switch (spec.preset) {
          case 'float':
            dy += Math.sin(t) * 6 * amt;
            break;
          case 'sway':
            dRot += Math.sin(t * 0.8) * 4 * amt;
            break;
          case 'breathe':
            dScale *= 1 + Math.sin(t * 1.1) * 0.04 * amt;
            break;
          case 'pulse':
            dOp *= 0.72 + (Math.sin(t * 1.5) * 0.5 + 0.5) * 0.28;
            break;
          case 'spin':
            dRot += (simTime * 36 * spd) % 360;
            break;
          case 'beat':
            dScale *= 1 + audioEnergy.bass * 0.12 * amt;
            break;
          case 'shake':
            dx += Math.sin(simTime * 35 * spd) * audioEnergy.bass * 6 * amt;
            break;
          case 'drift':
            dx += Math.sin(t * 0.55) * 8 * amt;
            dy += Math.cos(t * 0.45) * 6 * amt;
            break;
          case 'zoom':
            dScale *= 1 + (Math.sin(t * 0.7) * 0.5 + 0.5) * 0.08 * amt;
            break;
          case 'jelly': {
            const w = Math.sin(t * 2.2);
            dScaleX *= 1 + w * 0.08 * amt;
            dScaleY *= 1 - w * 0.07 * amt;
            break;
          }
          case 'heartbeat': {
            const ph = (simTime * 0.9 * spd) % 1;
            const pulseA = ph < 0.2 ? Math.sin((ph / 0.2) * Math.PI) : 0;
            const pulseB = ph >= 0.28 && ph < 0.48 ? Math.sin(((ph - 0.28) / 0.2) * Math.PI) * 0.65 : 0;
            dScale *= 1 + (pulseA + pulseB) * 0.14 * amt;
            break;
          }
          case 'bob': {
            const ph = (simTime * 1.1 * spd) % 1;
            dy += -Math.abs(Math.sin(ph * Math.PI)) * 8 * amt;
            break;
          }
          case 'twinkle':
            dOp *= Math.max(0.2, 1 - (0.5 + 0.5 * Math.sin(t * 1.8)) * 0.48 * amt);
            dScale *= 1 - (0.5 + 0.5 * Math.sin(t * 1.8)) * 0.05 * amt;
            break;
          case 'orbit':
            dx += Math.cos(t * 0.85) * 7 * amt;
            dy += Math.sin(t * 0.85) * 7 * amt;
            break;
          case 'tilt3d':
            dRotX += Math.sin(t * 0.7) * 10 * amt;
            dRotY += Math.cos(t * 0.7) * 10 * amt;
            break;
          case 'tick':
            dRot += Math.sign(Math.sin(t * 1.6)) * 6 * amt;
            break;
          case 'flicker': {
            const f = Math.sin(simTime * 18 * spd) * Math.cos(simTime * 7 * spd);
            if (f > 0.6) dOp *= Math.max(0.3, 1 - 0.5 * amt);
            break;
          }
          case 'turn':
            dRot += (simTime * 138 * spd) % 360;
            break;
          case 'armlift': {
            const ph = (simTime * 0.45 * spd) % 1;
            const lift = ph < 0.45 ? ph / 0.45 : ph < 0.82 ? 1 - (ph - 0.45) * 0.4 : (1 - ph) / 0.18;
            dRot += Math.max(0, lift) * 14 * amt;
            break;
          }
          case 'peek': {
            const ph = (simTime * 0.55 * spd) % 1;
            const p = Math.sin(ph * Math.PI);
            dx += p * 10 * amt;
            dy += -p * 6 * amt;
            dRot += p * 4 * amt;
            break;
          }
          case 'caseBump': {
            const ph = (simTime * 1.1 * spd) % 1;
            const bump = ph < 0.3 ? Math.sin((ph / 0.3) * Math.PI) : 0;
            dScale *= 1 + bump * 0.04 * amt;
            dy += -bump * 4 * amt;
            break;
          }
          case 'vinylWobble':
            dRotX += Math.sin(t * 0.55) * 3.5 * amt;
            dRotY += Math.cos(t * 0.55) * 5 * amt;
            break;
          case 'shatter': {
            const ph = (simTime * 0.3 * spd) % 1;
            if (ph < 0.12) {
              dx += Math.sin(ph * 90) * 3 * amt;
            } else if (ph < 0.72) {
              const p = (ph - 0.12) / 0.6;
              dx += -46 * p * amt;
              dy += (-24 + 130 * p) * p * amt;
              dRot += -64 * p * amt;
              dOp *= Math.max(0, 1 - Math.max(0, (p - 0.5) * 2));
            } else if (ph < 0.8) {
              dOp *= 0;
            } else {
              const r = (ph - 0.8) / 0.2;
              dScale *= 0.65 + 0.35 * r;
              dOp *= r;
            }
            break;
          }
          default:
            break;
        }
      };

      if (layer.animate || layer.animateKeyframeName) {
        evalSingleLoop({
          preset: layer.animate,
          keyframes: layer.animateKeyframeName,
          clock: layer.animateClock,
          speed: layer.animateSpeed,
          amount: layer.animateAmount,
          duration: layer.animateDuration,
          repeat: layer.animateRepeat,
          easing: layer.animateEasing,
        });
      }
      if (layer.animateLoops && layer.animateLoops.length > 0) {
        for (const extraLoop of layer.animateLoops.slice(0, 3)) {
          if (extraLoop.run !== 'always' && !isPlaying) continue;
          evalSingleLoop(extraLoop);
        }
      }

      if (layer.type === 'cover' && layer.props.spin && isPlaying) {
        dRot += (simTime * 30 * (layer.props.spinSpeed || 1)) % 360;
      }
    }

    return { dx, dy, dScale, dScaleX, dScaleY, dRot, dRotX, dRotY, dOp };
  };

  const renderMochyBlock = (layer: LayerNode) => {
    const clamps = editorAnalysis.effectiveClamps[layer.id];
    const effCorner = clamps ? clamps.corner : layer.corner;
    const effFontSize = clamps?.fontSize ?? layer.props.fontSize;
    const effStroke = clamps ? clamps.strokeWidth : (layer.props.strokeWidth ?? 0);

    const textCol = resolveMochyColor(layer.props.color, project, simTrack, simSettings, isDarkTheme);
    const activeCol = resolveMochyColor(layer.props.activeColor || 'accent', project, simTrack, simSettings, isDarkTheme);
    const fillCol = layer.props.fillColor ? resolveMochyColor(layer.props.fillColor, project, simTrack, simSettings, isDarkTheme) : '';
    const strokeCol = layer.props.strokeColor
      ? resolveMochyColor(layer.props.strokeColor, project, simTrack, simSettings, isDarkTheme)
      : 'rgba(255,255,255,0.28)';

    const mochyFilt = buildMochyFilterCss(layer.filters, androidPreviewVersion);
    const selfBlurPx =
      androidPreviewVersion === '14+' && layer.filters.blur > 0 && layer.type !== 'blur'
        ? Number((layer.filters.blur * 0.5).toFixed(1))
        : 0;
    const selfBlurCss = selfBlurPx > 0 ? `blur(${selfBlurPx}px)` : undefined;
    const combineCssFilter = (...parts: (string | undefined)[]): string | undefined => {
      const joined = parts.filter(Boolean).join(' ');
      return joined || undefined;
    };
    const nativeBoxShadow = layer.filters.dropShadow
      ? '0 10px 24px rgba(0,0,0,0.48)'
      : undefined;
    const glassBackdrop =
      mochyFilt.backdropBlurPx > 0 ? `blur(${mochyFilt.backdropBlurPx}px)` : undefined;
    const isAndroid8GlassFallback =
      androidPreviewVersion === '8' && layer.filters.glassFrost > 0;
    const fallbackBg = isAndroid8GlassFallback
      ? resolveMochyColor(layer.filters.glassFallbackTint || '#CC12141E', project, simTrack, simSettings, isDarkTheme)
      : undefined;

    const alignClass =
      layer.props.align === 'start'
        ? 'text-left justify-start'
        : layer.props.align === 'end'
        ? 'text-right justify-end'
        : 'text-center justify-center';
    const flexJustifyClass =
      layer.props.align === 'start'
        ? 'justify-start'
        : layer.props.align === 'end'
        ? 'justify-end'
        : 'justify-center';

    const hasGradChrome = Boolean(layer.props.gradientColors && layer.props.gradientColors.length >= 2);
    const hasOwnBoxFill =
      layer.type !== 'controls' && Boolean(layer.props.fillColor && layer.props.fillColor !== 'none');
    const widthlessBoxBg = fallbackBg
      ? fallbackBg
      : hasGradChrome
      ? buildCssGradientString(
          layer.props.gradientColors!,
          layer.props.gradientDir || 'vertical',
          (c) => resolveMochyColor(c, project, simTrack, simSettings, isDarkTheme)
        )
      : hasOwnBoxFill
      ? fillCol
      : undefined;
    const widthlessBoxStyle: React.CSSProperties = {
      borderRadius: effCorner > 0 ? `${effCorner}px` : undefined,
      background: widthlessBoxBg,
      backdropFilter: glassBackdrop,
      border: effStroke > 0 ? `${effStroke}px solid ${strokeCol}` : undefined,
      boxShadow: nativeBoxShadow,
    };

    switch (layer.type) {
      case 'raster': {
        const rawAsset = layer.assetFilename?.trim() || '';
        let dynamicCoverTrack: DemoTrack | undefined;
        if (rawAsset === '{cover}') {
          dynamicCoverTrack = simTrack;
        } else if (rawAsset === '{prevCover}') {
          dynamicCoverTrack =
            tracks && tracks.length > 0
              ? tracks[(activeTrackIndex - 1 + tracks.length) % tracks.length]
              : simTrack;
        } else if (rawAsset === '{nextCover}') {
          dynamicCoverTrack =
            tracks && tracks.length > 0
              ? tracks[(activeTrackIndex + 1) % tracks.length]
              : simTrack;
        } else if (rawAsset === '{next2Cover}' || rawAsset === '{nextCover2}') {
          dynamicCoverTrack =
            tracks && tracks.length > 0
              ? tracks[(activeTrackIndex + 2) % tracks.length]
              : simTrack;
        }
        const zipSrc =
          rawAsset && project.zipAssets
            ? project.zipAssets[rawAsset] || project.zipAssets[rawAsset.replace(/^\/+/, '')]
            : undefined;
        const resolvedImgSrc = isValidMediaDataUrl(layer.rasterDataUrl) ? layer.rasterDataUrl : zipSrc;

        const dynamicCardShadow =
          dynamicCoverTrack && effStroke === 0
            ? [nativeBoxShadow, 'inset 0 0 0 1px rgba(255,255,255,0.14)']
                .filter(Boolean)
                .join(', ')
            : nativeBoxShadow;

        return dynamicCoverTrack || isValidMediaDataUrl(resolvedImgSrc) ? (
          <div
            className="w-full h-full overflow-hidden"
            style={{
              borderRadius: `${effCorner}px`,
              border: effStroke > 0 ? `${effStroke}px solid ${strokeCol}` : undefined,
              boxShadow: dynamicCardShadow,
            }}
          >
            <RasterLayerView
              layer={{ ...layer, corner: effCorner }}
              androidVersion={androidPreviewVersion}
              resolvedSrc={resolvedImgSrc}
              fallbackTrack={dynamicCoverTrack}
            />
          </div>
        ) : (
          <div className="w-full h-full border border-dashed border-rose-400/50 bg-rose-500/12 rounded flex items-center justify-center text-[10px] text-rose-200 px-2 text-center">
            Sin imagen válida (Android omite)
          </div>
        );
      }

      case 'cover': {
        const shapeRadius =
          layer.props.coverShape === 'circle'
            ? '9999px'
            : layer.props.coverShape === 'square'
            ? '0px'
            : `${effCorner}px`;
        const coverBoxShadows: string[] = [];
        if (layer.filters.dropShadow || layer.props.coverShadow) {
          coverBoxShadows.push('0 18px 40px rgba(0,0,0,0.55)');
        }
        const linkedCoverSetting = resolveCoverMenuSettingForLayer(layer, project);
        const simCoverVal = linkedCoverSetting
          ? getEffectiveSettingVal(linkedCoverSetting.key, project, simSettings)
          : undefined;
        const effectiveCoverMode = isCoverMediaOptionValue(simCoverVal)
          ? simCoverVal
          : getCoverMediaModeFromProps(layer.props) ?? 'static';
        const isMovingCover = isPlaying && (effectiveCoverMode === 'animated' || effectiveCoverMode === 'video');
        const motionScale =
          effectiveCoverMode === 'video' && isMovingCover
            ? 1.06 + Math.sin(simTime * 0.9) * 0.025
            : effectiveCoverMode === 'animated' && isMovingCover
            ? 1.035 + Math.sin(simTime * 1.4) * 0.02
            : 1;
        const motionShiftX =
          effectiveCoverMode === 'video' && isMovingCover ? Math.sin(simTime * 0.55) * 4 : 0;
        const motionShiftY =
          effectiveCoverMode === 'video' && isMovingCover ? Math.cos(simTime * 0.45) * 3 : 0;
        const artworkMotionStyle: React.CSSProperties | undefined = isMovingCover
          ? {
              transform: `translate3d(${motionShiftX.toFixed(1)}px, ${motionShiftY.toFixed(1)}px, 0) scale(${motionScale.toFixed(3)})`,
              transition: 'transform 120ms linear',
            }
          : undefined;
        const imgFitClass = layer.props.coverFit === 'fit' ? 'object-contain' : 'object-cover';
        return (
          <div
            className="w-full h-full overflow-hidden relative flex items-center justify-center"
            style={{
              borderRadius: shapeRadius,
              background: `linear-gradient(135deg, ${simTrack.coverColors[0]}, ${simTrack.coverColors[1]}, ${simTrack.coverColors[2]})`,
              boxShadow: coverBoxShadows.length > 0 ? coverBoxShadows.join(', ') : undefined,
              filter: mochyFilt.elementFilter !== 'none' ? mochyFilt.elementFilter : undefined,
            }}
          >
            {/* Album cover artwork (real extracted local cover or procedural fallback) */}
            {simTrack.coverDataUrl ? (
              <img
                src={simTrack.coverDataUrl}
                alt={simTrack.album}
                className={`w-full h-full ${imgFitClass} relative z-10 pointer-events-none select-none`}
                style={artworkMotionStyle}
                draggable={false}
              />
            ) : (
              <div
                className="w-full h-full relative flex items-center justify-center pointer-events-none select-none"
                style={artworkMotionStyle}
              >
                <div
                  className="w-3/4 h-3/4 rounded-full opacity-35 blur-xl absolute"
                  style={{ backgroundColor: simTrack.accent }}
                />
                <div className="relative z-10 flex flex-col items-center justify-center text-center p-4">
                  <div className="w-12 h-12 rounded-full border-2 border-white/40 flex items-center justify-center mb-2">
                    <div className="w-3 h-3 rounded-full bg-white/80" />
                  </div>
                  <span className="text-[11px] font-semibold tracking-wider uppercase text-white/80">
                    {simTrack.album}
                  </span>
                </div>
              </div>
            )}
            {isMovingCover && (
              <div
                className="absolute inset-0 z-15 pointer-events-none"
                style={{
                  background:
                    effectiveCoverMode === 'video'
                      ? `linear-gradient(${Math.round((simTime * 28) % 360)}deg, rgba(255,255,255,0.12) 0%, transparent 45%, rgba(0,0,0,0.12) 100%)`
                      : `radial-gradient(circle at ${50 + Math.sin(simTime * 1.1) * 18}% ${45 + Math.cos(simTime * 0.9) * 16}%, rgba(255,255,255,0.14), transparent 62%)`,
                }}
              />
            )}
            {!liveMode && !embeddedPreview && (effectiveCoverMode !== 'static' || Boolean(linkedCoverSetting)) && (
              <div className="absolute top-2 left-2 z-25 pointer-events-none px-1.5 py-0.5 rounded bg-black/65 backdrop-blur-sm border border-white/15 text-[9.5px] font-medium text-white flex items-center gap-1">
                <span>
                  {effectiveCoverMode === 'video'
                    ? 'Video'
                    : effectiveCoverMode === 'animated'
                    ? 'Animada'
                    : 'Estática'}
                </span>
                {linkedCoverSetting && (
                  <span className="text-[#7CC0FF] font-mono">${linkedCoverSetting.key}</span>
                )}
              </div>
            )}
            {layer.props.coverFrameDataUrl && (
              <img
                src={layer.props.coverFrameDataUrl}
                alt=""
                draggable={false}
                className="absolute inset-0 w-full h-full object-fill z-20 pointer-events-none select-none"
              />
            )}
          </div>
        );
      }

      case 'title':
      case 'artist':
      case 'album':
      case 'text':
      case 'time': {
        const raw =
          layer.type === 'title'
            ? '{title}'
            : layer.type === 'artist'
            ? '{artist}'
            : layer.type === 'album'
            ? '{album}'
            : layer.type === 'time'
            ? layer.props.timeShow === 'remaining'
              ? '{remaining}'
              : layer.props.timeShow === 'length'
              ? '{length}'
              : '{elapsed}'
            : layer.props.text || 'Texto personalizado';
        const resolved = substituteTokens(raw);
        const weightMap: Record<string, number> = {
          thin: 200,
          light: 300,
          normal: 400,
          medium: 500,
          semibold: 600,
          bold: 700,
          black: 900,
        };
        const lineCount = Math.max(1, Math.min(4, layer.props.lines || 1));
        const resolvedFontFamily = getLayerPreviewFontFamily(
          project,
          layer.props.fontWeight,
          overrideFontFamily
        );
        return (
          <div
            className={`w-full h-full flex items-center overflow-hidden leading-tight ${alignClass}`}
            style={{
              ...widthlessBoxStyle,
              fontFamily: resolvedFontFamily,
              fontSize: `${effFontSize || 16}px`,
              fontWeight: weightMap[layer.props.fontWeight || 'bold'] || 700,
              color: textCol,
              textTransform: layer.props.upper ? 'uppercase' : undefined,
              letterSpacing: layer.props.letterSpacing ? `${layer.props.letterSpacing}em` : undefined,
              filter: mochyFilt.elementFilter !== 'none' ? mochyFilt.elementFilter : undefined,
            }}
          >
            {lineCount > 1 ? (
              <span
                className="w-full overflow-hidden break-words"
                style={{
                  display: '-webkit-box',
                  WebkitLineClamp: lineCount,
                  WebkitBoxOrient: 'vertical',
                }}
              >
                {resolved}
              </span>
            ) : (
              <span className="truncate w-full">{resolved}</span>
            )}
          </div>
        );
      }

      case 'lyrics': {
        const isTerminalTheme = Boolean(project.theme?.enabled && project.theme.lyricsTerminal);
        const lStyle = layer.props.lyricsStyle || 'flow';
        const prefix = lStyle === 'flow' && layer.props.lyricsPrefix ? layer.props.lyricsPrefix : '';
        const gapPx = Math.max(0, Math.min(40, layer.props.lyricsGap ?? 8));
        const fillShaderCode = layer.props.lyricsFillShaderCode || '';
        const fillShaderFile = (layer.props.lyricsFillShaderFile || '').toLowerCase();
        const isPrismBlobFill =
          fillShaderFile.includes('lyrics_blob') ||
          fillShaderCode.includes('rampPt') ||
          fillShaderCode.includes('ramp(');
        const isPrismRandomFill =
          fillShaderFile.includes('lyrics_random') ||
          fillShaderCode.includes('palette(') ||
          /\buniform\s+float\s+line\b/.test(fillShaderCode);
        const isAccentFill = Boolean(fillShaderCode.trim()) && !isPrismBlobFill && !isPrismRandomFill;
        const randomPalette = [
          '#FF2E3B', '#E8195A', '#FF2E94', '#E040FA', '#A35CFF', '#2E7AFF',
          '#29B5F5', '#2EE6FF', '#1FD66B', '#8FE640', '#FFF54F', '#FF8A1F',
        ];
        const curLineObj = simTrack.lyrics[currentLyricIdx];
        const nextLineObj = simTrack.lyrics[currentLyricIdx + 1];
        const curStart = curLineObj?.time ?? 0;
        const curEnd = nextLineObj ? Math.max(curStart + 1.5, nextLineObj.time) : curStart + 5;
        const lineFrac = Math.max(0.15, Math.min(1, (simTime - curStart) / Math.max(0.5, curEnd - curStart)));
        const linePct = Math.round(lineFrac * 100);
        const resolvedSung = layer.props.sungColor
          ? resolveMochyColor(layer.props.sungColor, project, simTrack, simSettings, isDarkTheme)
          : undefined;
        const visibleLineCount =
          lStyle === 'custom' && typeof layer.props.lyricsLines === 'number'
            ? Math.max(1, Math.min(simTrack.lyrics.length, Math.round(layer.props.lyricsLines)))
            : simTrack.lyrics.length;
        const anchorOffset =
          lStyle === 'custom'
            ? Math.round((layer.props.lyricsAnchor ?? 0.35) * Math.max(0, visibleLineCount - 1))
            : Math.floor(visibleLineCount / 2);
        const maxStart = Math.max(0, simTrack.lyrics.length - visibleLineCount);
        const startIdx = Math.max(0, Math.min(maxStart, currentLyricIdx - anchorOffset));
        const visibleLyrics = simTrack.lyrics
          .map((line, idx) => ({ line, origIdx: idx }))
          .slice(startIdx, startIdx + visibleLineCount);
        const justifyClass =
          lStyle === 'custom' && typeof layer.props.lyricsAnchor === 'number'
            ? layer.props.lyricsAnchor <= 0.28
              ? 'justify-start pt-1'
              : layer.props.lyricsAnchor >= 0.65
              ? 'justify-end pb-1'
              : 'justify-center'
            : 'justify-center';

        return (
          <div
            className={`w-full h-full flex flex-col ${justifyClass} overflow-hidden px-2 ${
              isTerminalTheme ? 'font-mono bg-black/55 border border-emerald-400/30 rounded-lg p-2.5' : ''
            }`}
            style={{
              ...widthlessBoxStyle,
              gap: `${gapPx}px`,
              filter: combineCssFilter(selfBlurCss, !nativeBoxShadow ? mochyFilt.dropShadowCss : undefined),
              maskImage:
                layer.props.edgeFade !== false && lStyle !== 'mochy'
                  ? 'linear-gradient(to bottom, transparent, black 22%, black 78%, transparent)'
                  : undefined,
            }}
          >
            {lStyle === 'mochy' && layer.props.header !== false && (
              <div className="flex items-center gap-2 pb-1.5 mb-1 border-b border-white/10 shrink-0">
                <div
                  className="w-7 h-7 rounded shrink-0"
                  style={{
                    background: simTrack.coverDataUrl
                      ? `url(${simTrack.coverDataUrl}) center/cover`
                      : `linear-gradient(135deg, ${simTrack.coverColors[0]}, ${simTrack.coverColors[1]})`,
                  }}
                />
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-semibold text-white truncate">{simTrack.title}</div>
                  <div className="text-[10px] text-white/60 truncate">{simTrack.artist}</div>
                </div>
              </div>
            )}
            {visibleLyrics.map(({ line, origIdx: i }) => {
              const active = i === currentLyricIdx;
              const isPast = i < currentLyricIdx;
              const fontSz =
                lStyle === 'mochy'
                  ? active
                    ? 18
                    : 15
                  : (layer.props.fontSize || 18) * (active ? 1.06 : 0.92);
              const lineBlurPx = active
                ? layer.props.lyricsBlur ?? 0
                : isPast
                ? layer.props.pastBlur ?? (lStyle === 'flow' ? 1 : 0)
                : layer.props.nextBlur ?? (lStyle === 'flow' ? 1 : 0);
              const inactiveOpacity = isPast
                ? layer.props.pastBlur
                  ? 0.25
                  : 0.4
                : layer.props.nextBlur
                ? 0.42
                : 0.48;
              const useSweepPreview =
                active &&
                !isTerminalTheme &&
                layer.props.sweep !== false &&
                (isPrismBlobFill ||
                  isPrismRandomFill ||
                  isAccentFill ||
                  Boolean(resolvedSung && (lStyle === 'custom' || lStyle === 'flow')));
              const randCol = randomPalette[Math.floor(((i * 0.6180339887 + 0.37) % 1) * 12)];
              const sweepBackground = isPrismBlobFill
                ? `linear-gradient(90deg, #FA6160 0%, #FFBF6B ${Math.max(12, Math.round(linePct * 0.35))}%, #73E0CC ${Math.max(22, Math.round(linePct * 0.72))}%, #3885ED ${linePct}%, ${textCol} ${Math.min(100, linePct + 3)}%, ${textCol} 100%)`
                : isPrismRandomFill
                ? `linear-gradient(90deg, ${randCol} 0%, ${randCol} ${linePct}%, ${textCol} ${Math.min(100, linePct + 3)}%, ${textCol} 100%)`
                : isAccentFill
                ? `linear-gradient(90deg, ${project.look.accentColor} 0%, ${project.look.accentColor} ${linePct}%, ${textCol} ${Math.min(100, linePct + 3)}%, ${textCol} 100%)`
                : `linear-gradient(90deg, ${resolvedSung || activeCol} 0%, ${resolvedSung || activeCol} ${linePct}%, ${textCol} ${Math.min(100, linePct + 3)}%, ${textCol} 100%)`;

              const expressiveWords =
                lStyle === 'expressive' && active && !isTerminalTheme && line.words?.length
                  ? line.words
                  : null;
              const activeWordIdx = expressiveWords
                ? Math.min(expressiveWords.length - 1, Math.floor(lineFrac * expressiveWords.length))
                : -1;

              return (
                <div
                  key={i}
                  className={`transition-all duration-300 ${
                    layer.props.align === 'start'
                      ? 'text-left'
                      : layer.props.align === 'end'
                      ? 'text-right'
                      : 'text-center'
                  }`}
                  style={{
                    fontSize: `${fontSz}px`,
                    fontWeight: active ? 700 : 500,
                    color: isTerminalTheme
                      ? active
                        ? project.theme?.colors.accent || '#39FF14'
                        : project.theme?.colors.muted || 'rgba(57,255,20,0.45)'
                      : useSweepPreview
                      ? 'transparent'
                      : active
                      ? activeCol
                      : textCol,
                    backgroundImage: useSweepPreview ? sweepBackground : undefined,
                    WebkitBackgroundClip: useSweepPreview ? 'text' : undefined,
                    backgroundClip: useSweepPreview ? 'text' : undefined,
                    opacity: active ? 1 : inactiveOpacity,
                    filter: lineBlurPx > 0 ? `blur(${lineBlurPx}px)` : undefined,
                  }}
                >
                  {expressiveWords ? (
                    expressiveWords.map((word, wi) => (
                      <span
                        key={wi}
                        style={{
                          opacity: wi <= activeWordIdx ? 1 : 0.42,
                          color: wi === activeWordIdx ? project.look.accentColor || activeCol : undefined,
                          transition: 'opacity 180ms ease, color 180ms ease',
                        }}
                      >
                        {wi > 0 ? ' ' : ''}
                        {word}
                      </span>
                    ))
                  ) : prefix && active ? (
                    `${prefix}${line.text}`
                  ) : (
                    line.text
                  )}
                </div>
              );
            })}
          </div>
        );
      }

      case 'progress':
      case 'volume': {
        const pct =
          layer.type === 'volume'
            ? 78
            : Math.max(0, Math.min(100, (simTime / simTrack.duration) * 100));
        const trackCol = resolveMochyColor(layer.props.trackColor || 'chip', project, simTrack, simSettings, isDarkTheme);
        const hasProgressImages =
          layer.type === 'progress' &&
          layer.props.progressMode === 'images' &&
          Boolean(
            layer.props.trackImageDataUrl ||
              layer.props.progressImageDataUrl ||
              layer.props.progressThumbImageDataUrl
          );

        if (hasProgressImages) {
          const imgBarH = Math.max(4, Math.min(64, layer.props.progressBarHeight ?? 14));
          const thumbSz = Math.max(8, Math.min(64, layer.props.progressThumbSize ?? 20));
          const containerH = layer.props.progressThumbImageDataUrl ? Math.max(imgBarH, thumbSz) : imgBarH;
          const isSlideMode = layer.props.progressImageMode === 'slide';
          const canSeek = layer.props.progressSeek !== false;
          return (
            <div
              className="w-full h-full flex flex-col justify-center gap-1.5 overflow-hidden"
              style={{
                ...widthlessBoxStyle,
                filter: combineCssFilter(selfBlurCss, !nativeBoxShadow ? mochyFilt.dropShadowCss : undefined),
              }}
            >
              <div
                className={`w-full relative flex items-center ${canSeek ? 'cursor-pointer' : 'cursor-default'}`}
                style={{ height: `${containerH}px` }}
                onClick={(e) => {
                  if (!liveMode || !canSeek) return;
                  const r = e.currentTarget.getBoundingClientRect();
                  const ratio = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
                  onSeek(ratio * simTrack.duration);
                }}
              >
                {layer.props.trackImageDataUrl ? (
                  <img
                    src={layer.props.trackImageDataUrl}
                    alt=""
                    draggable={false}
                    className="absolute inset-x-0 w-full object-fill pointer-events-none select-none rounded-full"
                    style={{ height: `${imgBarH}px` }}
                  />
                ) : (
                  <div
                    className="absolute inset-x-0 w-full rounded-full"
                    style={{ height: `${imgBarH}px`, backgroundColor: trackCol }}
                  />
                )}

                {layer.props.progressImageDataUrl ? (
                  isSlideMode ? (
                    <img
                      src={layer.props.progressImageDataUrl}
                      alt=""
                      draggable={false}
                      className="absolute object-contain pointer-events-none select-none transition-[left] duration-100"
                      style={{
                        width: `${imgBarH}px`,
                        height: `${imgBarH}px`,
                        left: `calc(${pct}% - ${imgBarH / 2}px)`,
                      }}
                    />
                  ) : (
                    <img
                      src={layer.props.progressImageDataUrl}
                      alt=""
                      draggable={false}
                      className="absolute inset-x-0 w-full object-fill pointer-events-none select-none rounded-full"
                      style={{
                        height: `${imgBarH}px`,
                        transform: `scaleX(${pct / 100})`,
                        transformOrigin: 'left center',
                      }}
                    />
                  )
                ) : (
                  <div
                    className="absolute left-0 rounded-full transition-[width] duration-150 pointer-events-none"
                    style={{ height: `${imgBarH}px`, width: `${pct}%`, backgroundColor: textCol }}
                  />
                )}

                {layer.props.progressThumbImageDataUrl && (
                  <img
                    src={layer.props.progressThumbImageDataUrl}
                    alt=""
                    draggable={false}
                    className="absolute object-contain pointer-events-none select-none transition-[left] duration-100"
                    style={{
                      width: `${thumbSz}px`,
                      height: `${thumbSz}px`,
                      left: `calc(${pct}% - ${thumbSz / 2}px)`,
                    }}
                  />
                )}
              </div>
              {layer.props.showTimes !== false && (
                <div className="flex justify-between text-[11px] font-mono text-white/60">
                  <span>{formatTime(simTime)}</span>
                  <span>-{formatTime(Math.max(0, simTrack.duration - simTime))}</span>
                </div>
              )}
            </div>
          );
        }

        const style = layer.props.barStyle || 'line';
        const activeCol =
          layer.props.color
            ? textCol
            : layer.type === 'progress' &&
                (style === 'dot' || style === 'gradient' || style === 'glass' || style === 'glow' || style === 'segments' || style === 'wavy')
              ? resolveMochyColor('accent', project, simTrack, simSettings, isDarkTheme)
              : textCol;
        const secondCol = resolveMochyColor(
          layer.props.activeColor || '#A855F7',
          project,
          simTrack,
          simSettings,
          isDarkTheme
        );
        const canSeek = layer.type === 'progress' && layer.props.progressSeek !== false;
        const handleSeekClick = (e: React.MouseEvent<HTMLDivElement>) => {
          if (!liveMode || !canSeek) return;
          const r = e.currentTarget.getBoundingClientRect();
          const ratio = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
          onSeek(ratio * simTrack.duration);
        };

        const defaultH =
          style === 'pill'
            ? 8
            : style === 'thick'
              ? 6
              : style === 'glass'
                ? 12
                : style === 'segments'
                  ? 10
                  : style === 'gradient'
                    ? 8
                    : style === 'dot' || style === 'glow' || style === 'wavy'
                      ? 6
                      : 3;
        const barH = Math.max(2, Math.min(36, layer.props.progressBarHeight ?? defaultH));
        const thumbSz = Math.max(10, Math.min(48, layer.props.progressThumbSize ?? (style === 'wavy' ? 28 : 16)));

        const renderProgressBarVisual = () => {
          if (layer.type === 'progress' && style === 'dot') {
            return (
              <div
                className={`w-full relative flex items-center ${canSeek ? 'cursor-pointer' : 'cursor-default'}`}
                style={{ height: `${Math.max(barH, thumbSz)}px` }}
                onClick={handleSeekClick}
              >
                <div
                  className="w-full rounded-full overflow-hidden relative"
                  style={{ height: `${barH}px`, backgroundColor: trackCol }}
                >
                  <div
                    className="h-full rounded-full transition-[width] duration-150"
                    style={{ width: `${pct}%`, backgroundColor: activeCol }}
                  />
                </div>
                <div
                  className="absolute rounded-full pointer-events-none shadow-md transition-[left] duration-150 flex items-center justify-center bg-white"
                  style={{
                    width: `${thumbSz}px`,
                    height: `${thumbSz}px`,
                    left: `calc(${pct}% - ${thumbSz / 2}px)`,
                  }}
                >
                  <div
                    className="rounded-full"
                    style={{
                      width: `${Math.max(4, Math.round(thumbSz * 0.56))}px`,
                      height: `${Math.max(4, Math.round(thumbSz * 0.56))}px`,
                      backgroundColor: activeCol,
                    }}
                  />
                </div>
              </div>
            );
          }

          if (layer.type === 'progress' && style === 'gradient') {
            return (
              <div
                className={`w-full rounded-full overflow-hidden relative ${canSeek ? 'cursor-pointer' : 'cursor-default'}`}
                style={{ height: `${barH}px`, backgroundColor: trackCol }}
                onClick={handleSeekClick}
              >
                <div
                  className="h-full rounded-full transition-[width] duration-150"
                  style={{
                    width: `${pct}%`,
                    background: `linear-gradient(90deg, ${activeCol}, ${secondCol})`,
                  }}
                />
              </div>
            );
          }

          if (layer.type === 'progress' && style === 'glass') {
            const outerH = Math.max(12, barH + 4);
            return (
              <div
                className={`w-full rounded-full relative flex items-center px-[2px] border border-white/30 backdrop-blur-md ${canSeek ? 'cursor-pointer' : 'cursor-default'}`}
                style={{
                  height: `${outerH}px`,
                  backgroundColor: trackCol,
                  boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.35), 0 2px 8px rgba(0,0,0,0.22)',
                }}
                onClick={handleSeekClick}
              >
                <div
                  className="h-full rounded-full transition-[width] duration-150"
                  style={{
                    height: `${Math.max(6, outerH - 4)}px`,
                    width: `${pct}%`,
                    backgroundColor: activeCol,
                    boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.45)',
                  }}
                />
              </div>
            );
          }

          if (layer.type === 'progress' && style === 'glow') {
            const orbCore = Math.max(8, Math.round(thumbSz * 0.65));
            const orbHalo = Math.max(14, Math.round(thumbSz * 1.2));
            return (
              <div
                className={`w-full relative flex items-center ${canSeek ? 'cursor-pointer' : 'cursor-default'}`}
                style={{ height: `${Math.max(barH * 2.5, orbHalo)}px` }}
                onClick={handleSeekClick}
              >
                <div
                  className="w-full rounded-full relative"
                  style={{ height: `${barH}px`, backgroundColor: trackCol }}
                >
                  <div
                    className="h-full rounded-full transition-[width] duration-150"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: activeCol,
                      boxShadow: `0 0 10px ${activeCol}, 0 0 20px ${activeCol}`,
                    }}
                  />
                </div>
                <div
                  className="absolute rounded-full pointer-events-none transition-[left] duration-150 flex items-center justify-center"
                  style={{
                    width: `${orbHalo}px`,
                    height: `${orbHalo}px`,
                    left: `calc(${pct}% - ${orbHalo / 2}px)`,
                    backgroundColor: activeCol,
                    opacity: 0.45,
                    boxShadow: `0 0 12px ${activeCol}`,
                  }}
                />
                <div
                  className="absolute rounded-full bg-white pointer-events-none transition-[left] duration-150"
                  style={{
                    width: `${orbCore}px`,
                    height: `${orbCore}px`,
                    left: `calc(${pct}% - ${orbCore / 2}px)`,
                    boxShadow: `0 0 8px #ffffff, 0 0 14px ${activeCol}`,
                  }}
                />
              </div>
            );
          }

          if (layer.type === 'progress' && style === 'segments') {
            const segCount = 20;
            const segH = Math.max(8, barH);
            const cursorH = Math.max(14, segH + 6);
            return (
              <div
                className={`w-full relative flex items-center ${canSeek ? 'cursor-pointer' : 'cursor-default'}`}
                style={{ height: `${cursorH}px` }}
                onClick={handleSeekClick}
              >
                <div
                  className="w-full grid gap-[2px] items-center"
                  style={{ height: `${segH}px`, gridTemplateColumns: `repeat(${segCount}, minmax(0, 1fr))` }}
                >
                  {Array.from({ length: segCount }).map((_, idx) => {
                    const segThreshold = ((idx + 0.5) / segCount) * 100;
                    const active = pct >= segThreshold;
                    return (
                      <div
                        key={idx}
                        className="h-full rounded-[1.5px] transition-colors duration-100"
                        style={{
                          backgroundColor: active ? activeCol : trackCol,
                          opacity: active ? 1 : 0.9,
                        }}
                      />
                    );
                  })}
                </div>
                <div
                  className="absolute w-1 rounded-full bg-white shadow pointer-events-none transition-[left] duration-150"
                  style={{
                    height: `${cursorH}px`,
                    left: `calc(${pct}% - 2px)`,
                  }}
                />
              </div>
            );
          }

          if (layer.type === 'progress' && style === 'wavy') {
            const svgW = Math.max(120, Math.round(layer.width || 240));
            const svgH = Math.max(24, thumbSz);
            const cy = svgH / 2;
            const x0 = 6;
            const x1 = svgW - 6;
            const tx = x0 + (x1 - x0) * (pct / 100);
            const amp = isPlaying ? Math.min(5.5, svgH * 0.22) : 1.5;
            const phase = simTime * 3.8;
            const pts: string[] = [];
            const steps = Math.max(8, Math.round((tx - x0) / 3));
            for (let i = 0; i <= steps; i++) {
              const px = x0 + ((tx - x0) * i) / steps;
              const py = cy + amp * Math.sin(px * 0.24 - phase);
              pts.push(`${i === 0 ? 'M' : 'L'}${px.toFixed(1)} ${py.toFixed(1)}`);
            }
            const strokeW = Math.max(2, Math.min(6, barH * 0.55));
            const knobR = Math.max(4.5, Math.min(11, thumbSz * 0.28));
            return (
              <div
                className={`w-full relative flex items-center ${canSeek ? 'cursor-pointer' : 'cursor-default'}`}
                style={{ height: `${svgH}px` }}
                onClick={handleSeekClick}
              >
                <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-full overflow-visible">
                  <line
                    x1={tx}
                    y1={cy}
                    x2={x1}
                    y2={cy}
                    stroke={trackCol}
                    strokeWidth={strokeW}
                    strokeLinecap="round"
                  />
                  {tx > x0 + 1 && (
                    <path
                      d={pts.join(' ')}
                      fill="none"
                      stroke={activeCol}
                      strokeWidth={strokeW}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}
                  <circle cx={tx} cy={cy} r={knobR} fill={activeCol} stroke="#FFFFFF" strokeWidth="1.5" />
                </svg>
              </div>
            );
          }

          return (
            <div
              className={`w-full rounded-full overflow-hidden relative ${layer.type === 'progress' ? 'cursor-pointer' : 'cursor-default'}`}
              style={{ height: `${barH}px`, backgroundColor: trackCol }}
              onClick={handleSeekClick}
            >
              <div
                className="h-full rounded-full transition-[width] duration-150"
                style={{ width: `${pct}%`, backgroundColor: activeCol }}
              />
            </div>
          );
        };

        return (
          <div
            className="w-full h-full flex flex-col justify-center gap-1.5 overflow-hidden"
            style={{
              ...widthlessBoxStyle,
              filter: combineCssFilter(selfBlurCss, !nativeBoxShadow ? mochyFilt.dropShadowCss : undefined),
            }}
          >
            {renderProgressBarVisual()}
            {layer.type === 'progress' && layer.props.showTimes !== false && (
              <div className="flex justify-between text-[11px] font-mono text-white/60">
                <span>{formatTime(simTime)}</span>
                <span>-{formatTime(Math.max(0, simTrack.duration - simTime))}</span>
              </div>
            )}
          </div>
        );
      }

      case 'controls': {
        const iconCol = resolveMochyColor(layer.props.iconColor || 'ink', project, simTrack, simSettings, isDarkTheme);
        const circleBg =
          layer.props.controlsStyle === 'plain'
            ? 'transparent'
            : resolveMochyColor(layer.props.color || '#26FFFFFF', project, simTrack, simSettings, isDarkTheme);
        const btnSz = Math.min(96, Math.max(28, effFontSize || 48));
        return (
          <div
            className={`w-full h-full flex items-center gap-6 overflow-hidden ${flexJustifyClass}`}
            style={{
              ...widthlessBoxStyle,
              filter: combineCssFilter(selfBlurCss, !nativeBoxShadow ? mochyFilt.dropShadowCss : undefined),
            }}
          >
            <button
              type="button"
              onClick={(e) => {
                if (liveMode) {
                  e.stopPropagation();
                  onPrevTrack();
                }
              }}
              className="rounded-full flex items-center justify-center transition-transform active:scale-90"
              style={{ width: btnSz * 0.8, height: btnSz * 0.8, color: iconCol }}
            >
              <SkipBack className="w-5 h-5 fill-current" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                if (liveMode) {
                  e.stopPropagation();
                  onTogglePlay();
                }
              }}
              className="rounded-full flex items-center justify-center transition-transform active:scale-95"
              style={{
                width: btnSz,
                height: btnSz,
                backgroundColor: circleBg,
                color: iconCol,
                border:
                  layer.props.strokeWidth && layer.props.strokeWidth > 0
                    ? `${layer.props.strokeWidth}px solid ${strokeCol}`
                    : undefined,
              }}
            >
              {isPlaying ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current ml-0.5" />}
            </button>
            <button
              type="button"
              onClick={(e) => {
                if (liveMode) {
                  e.stopPropagation();
                  onNextTrack();
                }
              }}
              className="rounded-full flex items-center justify-center transition-transform active:scale-90"
              style={{ width: btnSz * 0.8, height: btnSz * 0.8, color: iconCol }}
            >
              <SkipForward className="w-5 h-5 fill-current" />
            </button>
          </div>
        );
      }

      case 'bottomBar': {
        const borderCss =
          effStroke > 0
            ? `${effStroke}px solid ${strokeCol}`
            : '1px solid rgba(255,255,255,0.12)';
        const gapPx = layer.props.gap ?? 10;
        if (layer.props.bottomBarStyle === 'volume') {
          return (
            <div
              className="w-full h-full flex items-center px-3"
              style={{
                gap: `${gapPx}px`,
                color: textCol,
                borderRadius: `${effCorner}px`,
                backgroundColor: fallbackBg || fillCol || 'rgba(255,255,255,0.1)',
                border: borderCss,
                boxShadow: nativeBoxShadow,
                backdropFilter: glassBackdrop,
                filter: selfBlurCss,
              }}
            >
              <MessageSquareQuote className="w-4 h-4 shrink-0 opacity-85" />
              <div className="flex-1 h-1.5 rounded-full bg-white/20 overflow-hidden">
                <div className="h-full w-3/4 rounded-full" style={{ backgroundColor: textCol }} />
              </div>
              <ListMusic className="w-4 h-4 shrink-0 opacity-85" />
            </div>
          );
        }
        return (
          <div
            className="w-full h-full flex items-center"
            style={{ borderRadius: `${effCorner}px`, gap: `${gapPx}px`, filter: selfBlurCss }}
          >
            <div
              className="flex-1 h-full px-3 flex items-center justify-center text-xs font-medium"
              style={{
                color: textCol,
                borderRadius: `${effCorner}px`,
                backgroundColor: fallbackBg || fillCol || 'rgba(255,255,255,0.1)',
                border: borderCss,
                boxShadow: nativeBoxShadow,
                backdropFilter: glassBackdrop,
              }}
            >
              Letras
            </div>
            <div
              className="flex-1 h-full px-3 flex items-center justify-center text-xs font-medium"
              style={{
                color: textCol,
                borderRadius: `${effCorner}px`,
                backgroundColor: fallbackBg || fillCol || 'rgba(255,255,255,0.1)',
                border: borderCss,
                boxShadow: nativeBoxShadow,
                backdropFilter: glassBackdrop,
              }}
            >
              Cola · 1 / 12
            </div>
          </div>
        );
      }

      case 'visualizer': {
        const count = Math.min(40, Math.max(4, layer.props.vizCount || 24));
        const style = layer.props.vizStyle || 'bars';
        const vizFill = Math.max(0.1, Math.min(1, layer.props.vizFill ?? 0.6));
        const isRound = layer.props.vizRound !== false;

        // Compute normalized 0..1 amplitude per band (low bass on left -> treble on right per Mochy spec)
        const amps = Array.from({ length: count }).map((_, i) => {
          if (!isPlaying) return 0.14;
          if (spectrumBins && spectrumBins.length > 0) {
            const binIdx = Math.min(
              spectrumBins.length - 1,
              Math.floor((i / count) * spectrumBins.length)
            );
            return Math.max(0.08, Math.min(1, spectrumBins[binIdx]));
          }
          const tNorm = i / Math.max(1, count - 1);
          const band =
            tNorm < 0.32 ? audioEnergy.bass : tNorm < 0.7 ? audioEnergy.mid : audioEnergy.treble;
          const ripple =
            0.5 +
            0.5 * Math.sin(simTime * 6.5 + i * 0.58) * Math.cos(simTime * 2.7 - i * 0.31);
          return Math.max(0.1, Math.min(1, 0.14 + ripple * 0.86 * band));
        });

        const w = Math.max(24, layer.width);
        const h = Math.max(16, layer.height);

        if (style === 'ring') {
          const cx = w / 2;
          const cy = h / 2;
          const baseR = Math.min(cx, cy) * 0.58;
          const maxBarLen = Math.max(8, Math.min(cx, cy) * 0.38);
          const strokeW = Math.max(1.5, ((2 * Math.PI * baseR) / count) * vizFill * 0.85);
          return (
            <div className="w-full h-full overflow-hidden" style={widthlessBoxStyle}>
              <svg
                viewBox={`0 0 ${w} ${h}`}
                className="w-full h-full block"
                style={{ filter: !nativeBoxShadow ? mochyFilt.dropShadowCss : undefined }}
              >
                {amps.map((amp, i) => {
                  const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
                  const len = 3 + amp * maxBarLen;
                  const x1 = cx + Math.cos(angle) * baseR;
                  const y1 = cy + Math.sin(angle) * baseR;
                  const x2 = cx + Math.cos(angle) * (baseR + len);
                  const y2 = cy + Math.sin(angle) * (baseR + len);
                  return (
                    <line
                      key={i}
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke={textCol}
                      strokeWidth={strokeW}
                      strokeLinecap={isRound ? 'round' : 'butt'}
                    />
                  );
                })}
              </svg>
            </div>
          );
        }

        if (style === 'wave') {
          const pad = 4;
          const pts = amps.map((amp, i) => ({
            x: count === 1 ? w / 2 : pad + (i / (count - 1)) * (w - pad * 2),
            y: h - pad - amp * (h - pad * 2),
          }));
          let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
          for (let i = 0; i < pts.length - 1; i++) {
            const p0 = pts[i];
            const p1 = pts[i + 1];
            const mx = (p0.x + p1.x) / 2;
            const my = (p0.y + p1.y) / 2;
            d += ` Q ${p0.x.toFixed(1)} ${p0.y.toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
          }
          const last = pts[pts.length - 1];
          d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
          const strokeW = Math.max(1.5, 1.5 + vizFill * 4.5);
          return (
            <div className="w-full h-full overflow-hidden" style={widthlessBoxStyle}>
              <svg
                viewBox={`0 0 ${w} ${h}`}
                className="w-full h-full block"
                style={{ filter: !nativeBoxShadow ? mochyFilt.dropShadowCss : undefined }}
              >
                <path
                  d={d}
                  fill="none"
                  stroke={textCol}
                  strokeWidth={strokeW}
                  strokeLinecap={isRound ? 'round' : 'butt'}
                  strokeLinejoin={isRound ? 'round' : 'miter'}
                />
              </svg>
            </div>
          );
        }

        if (style === 'dots') {
          const slotW = w / count;
          const dotSize = Math.max(2.5, Math.min(14, slotW * vizFill * 0.85));
          const r = dotSize / 2;
          return (
            <div className="w-full h-full overflow-hidden" style={widthlessBoxStyle}>
              <svg
                viewBox={`0 0 ${w} ${h}`}
                className="w-full h-full block"
                style={{ filter: !nativeBoxShadow ? mochyFilt.dropShadowCss : undefined }}
              >
                {amps.map((amp, i) => {
                  const cx = slotW * (i + 0.5);
                  const cy = h - r - amp * Math.max(4, h - dotSize);
                  return isRound ? (
                    <circle key={i} cx={cx} cy={cy} r={r} fill={textCol} />
                  ) : (
                    <rect
                      key={i}
                      x={cx - r}
                      y={cy - r}
                      width={dotSize}
                      height={dotSize}
                      fill={textCol}
                    />
                  );
                })}
              </svg>
            </div>
          );
        }

        const vizSecondDefault =
          style === 'segments'
            ? '#F43F5E'
            : style === 'glow'
            ? '#22D3EE'
            : style === 'gradient'
            ? '#EC4899'
            : '#A855F7';
        const vizSecondCol = resolveMochyColor(
          layer.props.activeColor || vizSecondDefault,
          project,
          simTrack,
          simSettings,
          isDarkTheme
        );
        const vizTrackCol = resolveMochyColor(
          layer.props.trackColor || '#22FFFFFF',
          project,
          simTrack,
          simSettings,
          isDarkTheme
        );

        if (style === 'dual') {
          const pad = 4;
          const pts1 = amps.map((amp, i) => ({
            x: count === 1 ? w / 2 : pad + (i / (count - 1)) * (w - pad * 2),
            y: h * 0.5 + (amp - 0.45) * (h - pad * 2) * 0.9,
          }));
          const pts2 = amps.map((_, i) => {
            const u = count === 1 ? 0.5 : i / (count - 1);
            const band2 =
              u < 0.35 ? audioEnergy.mid : u < 0.72 ? audioEnergy.treble : audioEnergy.bass;
            const mod = isPlaying
              ? 0.5 + 0.5 * Math.sin(simTime * 5.2 - i * 0.66 + 1.2)
              : 0.25;
            const amp2 = Math.max(0.1, Math.min(1, 0.14 + mod * 0.82 * band2));
            return {
              x: count === 1 ? w / 2 : pad + u * (w - pad * 2),
              y: h * 0.5 - (amp2 - 0.45) * (h - pad * 2) * 0.85,
            };
          });
          const buildSmoothPath = (pts: { x: number; y: number }[]) => {
            let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
            for (let i = 0; i < pts.length - 1; i++) {
              const p0 = pts[i];
              const p1 = pts[i + 1];
              const mx = (p0.x + p1.x) / 2;
              const my = (p0.y + p1.y) / 2;
              d += ` Q ${p0.x.toFixed(1)} ${p0.y.toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
            }
            const last = pts[pts.length - 1];
            d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
            return d;
          };
          const d1 = buildSmoothPath(pts1);
          const d2 = buildSmoothPath(pts2);
          const strokeW = Math.max(1.5, 1.4 + vizFill * 3.8);
          return (
            <div
              className="w-full h-full overflow-hidden"
              style={{ ...widthlessBoxStyle, borderRadius: `${effCorner}px` }}
            >
              <svg
                viewBox={`0 0 ${w} ${h}`}
                className="w-full h-full block"
                style={{ filter: !nativeBoxShadow ? mochyFilt.dropShadowCss : undefined }}
              >
                <path
                  d={d2}
                  fill="none"
                  stroke={vizSecondCol}
                  strokeWidth={Math.max(1.2, strokeW * 0.85)}
                  strokeLinecap={isRound ? 'round' : 'butt'}
                  strokeLinejoin={isRound ? 'round' : 'miter'}
                  opacity={0.85}
                />
                <path
                  d={d1}
                  fill="none"
                  stroke={textCol}
                  strokeWidth={strokeW}
                  strokeLinecap={isRound ? 'round' : 'butt'}
                  strokeLinejoin={isRound ? 'round' : 'miter'}
                />
              </svg>
            </div>
          );
        }

        if (style === 'segments') {
          const slotW = w / count;
          const cellW = Math.max(2, slotW * vizFill);
          const rows = Math.max(5, Math.min(12, Math.round(h / 7)));
          const slotH = h / rows;
          const cellH = Math.max(2, slotH * 0.7);
          const rx = isRound ? Math.min(cellW * 0.28, 2.5) : 0;
          return (
            <div
              className="w-full h-full overflow-hidden"
              style={{ ...widthlessBoxStyle, borderRadius: `${effCorner}px` }}
            >
              <svg
                viewBox={`0 0 ${w} ${h}`}
                className="w-full h-full block"
                style={{ filter: !nativeBoxShadow ? mochyFilt.dropShadowCss : undefined }}
              >
                {amps.map((amp, cIdx) => {
                  const x = slotW * cIdx + (slotW - cellW) / 2;
                  return Array.from({ length: rows }).map((_, rIdx) => {
                    const rowTop = (rIdx + 0.65) / rows;
                    const lit = amp >= rowTop;
                    const fill = !lit
                      ? vizTrackCol
                      : rIdx >= rows * 0.75
                      ? vizSecondCol
                      : textCol;
                    const y = h - (rIdx + 0.5) * slotH - cellH / 2;
                    return (
                      <rect
                        key={`${cIdx}-${rIdx}`}
                        x={x}
                        y={y}
                        width={cellW}
                        height={cellH}
                        rx={rx}
                        ry={rx}
                        fill={fill}
                      />
                    );
                  });
                })}
              </svg>
            </div>
          );
        }

        // 'bars' (bottom-up), 'mirror' (center-symmetrical), 'gradient', & 'glow'
        const slotW = w / count;
        const barW = Math.max(1.5, slotW * vizFill);
        const vizGradId = `viz-grad-${layer.id.replace(/[^a-zA-Z0-9_-]/g, '')}`;
        return (
          <div
            className="w-full h-full overflow-hidden"
            style={{
              ...widthlessBoxStyle,
              borderRadius: `${effCorner}px`,
              filter: selfBlurCss,
            }}
          >
            <svg
              viewBox={`0 0 ${w} ${h}`}
              className="w-full h-full block"
              style={{
                filter:
                  style === 'glow'
                    ? `drop-shadow(0 0 6px ${vizSecondCol})`
                    : !nativeBoxShadow
                    ? mochyFilt.dropShadowCss
                    : undefined,
              }}
            >
              {style === 'gradient' && (
                <defs>
                  <linearGradient id={vizGradId} x1="0" y1="1" x2="0" y2="0">
                    <stop offset="0%" stopColor={textCol} />
                    <stop offset="100%" stopColor={vizSecondCol} />
                  </linearGradient>
                </defs>
              )}
              {amps.map((amp, i) => {
                const barH = Math.max(2, amp * h);
                const x = slotW * i + (slotW - barW) / 2;
                const y =
                  style === 'mirror' || style === 'glow' ? (h - barH) / 2 : h - barH;
                const rx = isRound ? barW / 2 : 0;
                if (style === 'glow') {
                  const haloPad = Math.max(1.5, barW * 0.45);
                  return (
                    <g key={i}>
                      <rect
                        x={x - haloPad}
                        y={Math.max(0, y - haloPad)}
                        width={barW + haloPad * 2}
                        height={Math.min(h, barH + haloPad * 2)}
                        rx={isRound ? (barW + haloPad * 2) / 2 : 1}
                        fill={vizSecondCol}
                        opacity={0.3}
                      />
                      <rect
                        x={x}
                        y={y}
                        width={barW}
                        height={barH}
                        rx={rx}
                        ry={rx}
                        fill={textCol}
                      />
                    </g>
                  );
                }
                return (
                  <rect
                    key={i}
                    x={x}
                    y={y}
                    width={barW}
                    height={barH}
                    rx={rx}
                    ry={rx}
                    fill={style === 'gradient' ? `url(#${vizGradId})` : textCol}
                  />
                );
              })}
            </svg>
          </div>
        );
      }

      case 'box': {
        const hasGrad = layer.props.gradientColors && layer.props.gradientColors.length >= 2;
        const hasProgGlass = layer.filters.progressiveBlur !== 'none';
        const effectiveGlassDp =
          hasProgGlass && layer.filters.progressiveBlurRadius > 0
            ? layer.filters.progressiveBlurRadius
            : layer.filters.glassFrost > 0
            ? layer.filters.glassFrost
            : hasProgGlass
            ? 20
            : 0;
        const supportsGlassPreview = androidPreviewVersion === '14+' || androidPreviewVersion === '11';
        const boxBackdropBlurPx =
          supportsGlassPreview && effectiveGlassDp > 0
            ? Number((effectiveGlassDp * (androidPreviewVersion === '11' ? 0.5 : 0.72)).toFixed(1))
            : 0;
        const boxRampPct = Math.round((layer.filters.glassRamp ?? 0.65) * 100);
        const boxGlassMask = hasProgGlass
          ? layer.filters.progressiveBlur === 'bottomToTop'
            ? `linear-gradient(to top, black 0%, rgba(0,0,0,0.45) ${boxRampPct}%, transparent 100%)`
            : layer.filters.progressiveBlur === 'radial'
            ? `radial-gradient(circle, transparent 10%, black ${Math.min(100, boxRampPct + 25)}%)`
            : `linear-gradient(to bottom, black 0%, rgba(0,0,0,0.45) ${boxRampPct}%, transparent 100%)`
          : undefined;
        const resolvedGlassTint = layer.filters.glassTint
          ? resolveMochyColor(layer.filters.glassTint, project, simTrack, simSettings, isDarkTheme)
          : undefined;
        const useInnerGlassLayer = Boolean(
          hasProgGlass || resolvedGlassTint || (selfBlurCss && boxBackdropBlurPx > 0)
        );
        const boxBg = fallbackBg
          ? fallbackBg
          : hasGrad
          ? buildCssGradientString(
              layer.props.gradientColors!,
              layer.props.gradientDir || 'vertical',
              (c) => resolveMochyColor(c, project, simTrack, simSettings, isDarkTheme)
            )
          : fillCol || 'rgba(255,255,255,0.1)';
        return (
          <div
            className="w-full h-full relative overflow-hidden"
            style={{
              borderRadius: `${effCorner}px`,
              boxShadow: nativeBoxShadow,
              border: effStroke > 0 ? `${effStroke}px solid ${strokeCol}` : undefined,
              ...(!useInnerGlassLayer
                ? {
                    background: boxBg,
                    backdropFilter: boxBackdropBlurPx > 0 ? `blur(${boxBackdropBlurPx}px)` : undefined,
                    filter: selfBlurCss,
                  }
                : {}),
            }}
          >
            {useInnerGlassLayer && (
              <>
                {boxBackdropBlurPx > 0 && (
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      borderRadius: 'inherit',
                      backdropFilter: `blur(${boxBackdropBlurPx}px)`,
                      WebkitMaskImage: boxGlassMask,
                      maskImage: boxGlassMask,
                    }}
                  />
                )}
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    borderRadius: 'inherit',
                    background: resolvedGlassTint && !fallbackBg && !hasGrad && !fillCol ? resolvedGlassTint : boxBg,
                    filter: selfBlurCss,
                  }}
                />
                {resolvedGlassTint && !fallbackBg && (hasGrad || fillCol) && (
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      borderRadius: 'inherit',
                      backgroundColor: resolvedGlassTint,
                    }}
                  />
                )}
              </>
            )}
          </div>
        );
      }

      case 'row':
      case 'column':
      case 'stack':
      case 'scroll': {
        const hasFill = Boolean(fillCol && layer.props.fillColor !== 'none');
        return (
          <div
            className={`w-full h-full flex ${
              layer.type === 'row'
                ? 'flex-row items-center'
                : layer.type === 'column' || layer.type === 'scroll'
                ? 'flex-col'
                : 'relative items-center justify-center'
            } ${!liveMode ? 'border border-dashed border-sky-400/45 bg-sky-500/5' : ''}`}
            style={{
              borderRadius: `${effCorner}px`,
              gap: `${Math.max(0, Math.min(80, layer.props.layoutGap ?? 8))}px`,
              padding: `${Math.max(0, Math.min(80, layer.props.layoutPadding ?? 0))}px`,
              backgroundColor: hasFill ? fillCol : undefined,
              filter: selfBlurCss,
            }}
          >
            {!liveMode && (
              <span className="text-[9px] font-mono text-sky-300/80 px-1.5 py-0.5 rounded bg-black/40 pointer-events-none select-none">
                {layer.type} · gap {layer.props.layoutGap ?? 8}
              </span>
            )}
          </div>
        );
      }

      case 'blur': {
        const blurPx =
          androidPreviewVersion === '8'
            ? 0
            : Math.max(4, Math.round((layer.filters.progressiveBlurRadius || layer.filters.blur || 28) * (androidPreviewVersion === '11' ? 0.55 : 0.75)));
        const dir = layer.props.blurDirection || 'topToBottom';
        const rampPct = Math.round((layer.props.blurRamp ?? 0.65) * 100);
        const mask =
          dir === 'bottomToTop'
            ? `linear-gradient(to top, black 0%, rgba(0,0,0,0.45) ${rampPct}%, transparent 100%)`
            : dir === 'radial'
            ? `radial-gradient(circle, black 10%, transparent ${Math.min(100, rampPct + 25)}%)`
            : `linear-gradient(to bottom, black 0%, rgba(0,0,0,0.45) ${rampPct}%, transparent 100%)`;
        const hasBlurGrad = Boolean(layer.props.gradientColors && layer.props.gradientColors.length >= 2);
        return (
          <div
            className="w-full h-full pointer-events-none"
            style={{
              borderRadius: `${effCorner}px`,
              background:
                androidPreviewVersion === '8'
                  ? resolveMochyColor(layer.filters.glassFallbackTint || '#AA0D0F18', project, simTrack, simSettings, isDarkTheme)
                  : hasBlurGrad
                  ? buildCssGradientString(
                      layer.props.gradientColors!,
                      'vertical',
                      (c) => resolveMochyColor(c, project, simTrack, simSettings, isDarkTheme)
                    )
                  : fillCol || 'rgba(10,12,20,0.18)',
              backdropFilter: blurPx > 0 ? `blur(${blurPx}px)` : undefined,
              WebkitMaskImage: mask,
              maskImage: mask,
            }}
          />
        );
      }

      case 'shape': {
        const radius =
          layer.props.shapeKind === 'circle' || layer.props.shapeKind === 'pill' ? '9999px' : `${effCorner}px`;
        const hasShapeGrad =
          (layer.props.shapeKind || 'rect') !== 'line' &&
          Boolean(layer.props.gradientColors && layer.props.gradientColors.length >= 2);
        return (
          <div
            className="w-full h-full"
            style={{
              borderRadius: radius,
              background: hasShapeGrad
                ? buildCssGradientString(
                    layer.props.gradientColors!,
                    (layer.props.strokeWidth ?? 0) > 0 && Boolean(layer.props.strokeColor)
                      ? layer.props.gradientDir || 'vertical'
                      : 'vertical',
                    (c) => resolveMochyColor(c, project, simTrack, simSettings, isDarkTheme)
                  )
                : fillCol || 'rgba(255,255,255,0.25)',
              border:
                effStroke > 0
                  ? `${effStroke}px solid ${strokeCol}`
                  : undefined,
              boxShadow: nativeBoxShadow,
              filter: selfBlurCss,
            }}
          />
        );
      }

      case 'path': {
        const parsedPath = sanitizeSvgPathD(layer.props.svgPathD);
        if (!parsedPath.isValidVector) {
          return (
            <div className="w-full h-full border border-dashed border-rose-400/50 bg-rose-500/10 rounded flex items-center justify-center text-[9px] text-rose-200 text-center px-1">
              SVG d inválido
            </div>
          );
        }
        const gradColors = layer.props.gradientColors;
        const hasPathGrad = Boolean(gradColors && gradColors.length >= 2);
        const resolvedGradStops = hasPathGrad
          ? gradColors!.map((c) => resolveMochyColor(c, project, simTrack, simSettings, isDarkTheme))
          : [];
        const gradId = `mochy-path-grad-${layer.id.replace(/[^a-zA-Z0-9_-]/g, '')}`;
        return (
          <svg
            viewBox={layer.props.viewBox || parsedPath.viewBox || '0 0 24 24'}
            className="w-full h-full overflow-visible"
            style={{ filter: mochyFilt.elementFilter !== 'none' ? mochyFilt.elementFilter : undefined }}
          >
            {hasPathGrad && (
              <defs>
                <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
                  {resolvedGradStops.map((stopCol, idx) => (
                    <stop
                      key={idx}
                      offset={`${resolvedGradStops.length === 1 ? 0 : (idx / (resolvedGradStops.length - 1)) * 100}%`}
                      stopColor={stopCol}
                    />
                  ))}
                </linearGradient>
              </defs>
            )}
            <path
              d={parsedPath.d}
              fill={
                hasPathGrad
                  ? `url(#${gradId})`
                  : fillCol === 'none' || layer.props.fillColor === 'none'
                  ? 'none'
                  : fillCol || textCol
              }
              stroke={effStroke > 0 ? strokeCol : undefined}
              strokeWidth={effStroke}
            />
          </svg>
        );
      }

      case 'button': {
        const caller = layer.props.callerType || 'action';
        const action = layer.props.action || 'like';
        const isLikeBtn = caller === 'action' && action === 'like';
        const isPlayBtn = caller === 'action' && action === 'playPause';
        const isShuffleBtn = caller === 'action' && action === 'shuffle';
        const isRepeatBtn = caller === 'action' && action === 'repeat';
        const isFloatingLyricsBtn = caller === 'action' && action === 'floatingLyrics';
        const isLocalToggleBtn = caller === 'action' && (action === 'download' || action === 'pin' || action === 'library');
        const isActiveState =
          (isLikeBtn && isLiked) ||
          (isPlayBtn && isPlaying) ||
          (isShuffleBtn && isShuffle) ||
          (isRepeatBtn && isRepeat) ||
          (isFloatingLyricsBtn && hasLyrics) ||
          (isLocalToggleBtn && Boolean(localActionToggleMap[`${layer.id}:${action}`]));
        const hasLabel = Boolean(layer.props.text && layer.props.text.trim().length > 0);
        const resolvedIconColor =
          isActiveState
            ? resolveMochyColor(
                layer.props.color && layer.props.color !== 'ink' ? layer.props.color : 'accent',
                project,
                simTrack,
                simSettings,
                isDarkTheme
              )
            : textCol;

        const buttonKind =
          layer.props.buttonKind ||
          (layer.props.buttonImage || layer.props.buttonImageOn ? 'image' : layer.props.svgPathD ? 'svg' : 'icon');

        const renderActionIcon = () => {
          if (buttonKind === 'image' && (layer.props.buttonImage || layer.props.buttonImageOn)) {
            const imgSrc =
              isActiveState && layer.props.buttonImageOn
                ? layer.props.buttonImageOn
                : layer.props.buttonImage || layer.props.buttonImageOn || '';
            if (layer.props.buttonImageTint) {
              return (
                <span
                  className="shrink-0 block"
                  style={{
                    width: hasLabel ? 18 : '78%',
                    height: hasLabel ? 18 : '78%',
                    backgroundColor: resolvedIconColor,
                    WebkitMaskImage: `url(${imgSrc})`,
                    maskImage: `url(${imgSrc})`,
                    WebkitMaskSize: 'contain',
                    maskSize: 'contain',
                    WebkitMaskRepeat: 'no-repeat',
                    maskRepeat: 'no-repeat',
                    WebkitMaskPosition: 'center',
                    maskPosition: 'center',
                  }}
                />
              );
            }
            return (
              <img
                src={imgSrc}
                alt=""
                draggable={false}
                className="shrink-0 object-contain pointer-events-none"
                style={{
                  width: hasLabel ? 18 : '80%',
                  height: hasLabel ? 18 : '80%',
                }}
              />
            );
          }

          if (buttonKind === 'svg' && layer.props.svgPathD) {
            const parsedSvg = sanitizeSvgPathD(layer.props.svgPathD);
            if (parsedSvg.isValidVector) {
              const svgStrokeW = layer.props.svgStrokeWidth ?? 0;
              return (
                <svg
                  viewBox={layer.props.viewBox || parsedSvg.viewBox || '0 0 24 24'}
                  className="shrink-0 overflow-visible"
                  style={{
                    width: hasLabel ? 18 : '68%',
                    height: hasLabel ? 18 : '68%',
                  }}
                >
                  {svgStrokeW > 0 ? (
                    <path
                      d={parsedSvg.d}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={svgStrokeW}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  ) : (
                    <path d={parsedSvg.d} fill="currentColor" />
                  )}
                </svg>
              );
            }
          }

          const iconDim = hasLabel
            ? 16
            : Math.max(16, Math.min(44, Math.round(Math.min(layer.width, layer.height) * 0.52)));
          const iconStyle: React.CSSProperties = { width: iconDim, height: iconDim };

          if (caller === 'route') {
            if (layer.props.route === 'history') {
              return <History className="shrink-0" style={iconStyle} />;
            }
            return <ListMusic className="shrink-0" style={iconStyle} />;
          }

          switch (action) {
            case 'lyrics':
              return <MessageSquareQuote className="shrink-0" style={iconStyle} />;
            case 'floatingLyrics':
              return <Captions className="shrink-0" style={iconStyle} />;
            case 'queue':
              return <ListMusic className="shrink-0" style={iconStyle} />;
            case 'playPause':
              return isPlaying ? (
                <Pause className="shrink-0" style={iconStyle} />
              ) : (
                <Play className="shrink-0" style={iconStyle} />
              );
            case 'previous':
              return <SkipBack className="shrink-0" style={iconStyle} />;
            case 'next':
              return <SkipForward className="shrink-0" style={iconStyle} />;
            case 'shuffle':
              return <Shuffle className="shrink-0" style={iconStyle} />;
            case 'repeat':
              return <Repeat className="shrink-0" style={iconStyle} />;
            case 'download':
              return <Download className="shrink-0" style={iconStyle} />;
            case 'pin':
              return (
                <Pin className={`shrink-0 ${isActiveState ? 'fill-current' : ''}`} style={iconStyle} />
              );
            case 'library':
              return <Library className="shrink-0" style={iconStyle} />;
            case 'bookmark':
              return <Bookmark className="shrink-0" style={iconStyle} />;
            case 'otherMenu':
              return <MoreVertical className="shrink-0" style={iconStyle} />;
            case 'menu':
            case 'customise':
              return <Menu className="shrink-0" style={iconStyle} />;
            case 'songDetails':
            case 'streamInfo':
              return <Info className="shrink-0" style={iconStyle} />;
            case 'artist':
              return <User className="shrink-0" style={iconStyle} />;
            case 'volume':
              return <Volume2 className="shrink-0" style={iconStyle} />;
            case 'equalizer':
              return <SlidersHorizontal className="shrink-0" style={iconStyle} />;
            case 'share':
              return <Share2 className="shrink-0" style={iconStyle} />;
            case 'back':
              return <ChevronLeft className="shrink-0" style={iconStyle} />;
            case 'close':
              return <X className="shrink-0" style={iconStyle} />;
            case 'like':
            default:
              return (
                <Heart
                  className={`shrink-0 ${isLikeBtn && isLiked ? 'fill-current' : ''}`}
                  style={iconStyle}
                />
              );
          }
        };

        const burstTs = buttonBurstMap[layer.id];
        const clickStyle: React.CSSProperties | undefined =
          burstTs && layer.clickAnimation && layer.clickAnimation !== 'none'
            ? ({
                animation: `${MOCHY_CLICK_ANIM_MAP[layer.clickAnimation] || 'mochyClickPop'} ${
                  layer.clickDuration ?? 420
                }ms ${MOCHY_EASING_CSS_MAP[layer.clickEasing || 'back'] || 'ease-out'} 1`,
                '--mochy-click-scale': String(layer.clickScale ?? 1.2),
              } as React.CSSProperties)
            : undefined;

        const hasBtnGrad = Boolean(layer.props.gradientColors && layer.props.gradientColors.length >= 2);
        const isTransparentFill =
          !hasBtnGrad && (!fillCol || layer.props.fillColor === 'none' || layer.props.fillColor === '#00000000');

        return (
          <button
            type="button"
            onClick={(e) => {
              if (liveMode) {
                e.stopPropagation();
                if (layer.clickAnimation && layer.clickAnimation !== 'none') {
                  triggerButtonBurst(layer.id, layer.clickDuration ?? 420);
                }
                if (isLikeBtn) onToggleLike();
                else if (isPlayBtn) onTogglePlay();
                else if (isShuffleBtn) onToggleShuffle?.();
                else if (isRepeatBtn) onToggleRepeat?.();
                else if (isLocalToggleBtn) {
                  setLocalActionToggleMap((prev) => ({
                    ...prev,
                    [`${layer.id}:${action}`]: !prev[`${layer.id}:${action}`],
                  }));
                } else if (caller === 'action' && action === 'next') onNextTrack();
                else if (caller === 'action' && action === 'previous') onPrevTrack();
                else if (caller === 'action' && action === 'artist') {
                  triggerSimFeedback(`Abriendo artista: ${simTrack.artist}`);
                } else if (caller === 'action' && (action === 'lyrics' || action === 'queue' || action === 'menu' || action === 'songDetails' || action === 'streamInfo' || action === 'equalizer' || action === 'share')) {
                  triggerSimFeedback(`Acción Mochy: ${action}`);
                } else if (caller === 'route' && layer.props.route === 'history') {
                  if (onSelectPrevHeard) onSelectPrevHeard();
                  else onPrevTrack();
                }
              }
            }}
            className="w-full h-full flex items-center justify-center gap-1.5 px-2"
            style={{
              borderRadius: `${effCorner}px`,
              background: isTransparentFill
                ? 'transparent'
                : fallbackBg
                ? fallbackBg
                : hasBtnGrad
                ? buildCssGradientString(
                    layer.props.gradientColors!,
                    layer.props.gradientDir || 'vertical',
                    (c) => resolveMochyColor(c, project, simTrack, simSettings, isDarkTheme)
                  )
                : fillCol,
              color: resolvedIconColor,
              border: effStroke > 0 ? `${effStroke}px solid ${strokeCol}` : undefined,
              boxShadow: isTransparentFill && !effStroke ? undefined : nativeBoxShadow,
              filter: combineCssFilter(selfBlurCss, isTransparentFill ? mochyFilt.dropShadowCss : undefined),
              backdropFilter: isTransparentFill && !layer.filters.glassFrost ? undefined : glassBackdrop,
            }}
          >
            <div
              key={burstTs || 'idle'}
              className="w-full h-full flex items-center justify-center gap-1.5"
              style={clickStyle}
            >
              {renderActionIcon()}
              {hasLabel && (
                <span
                  className="font-medium truncate"
                  style={{ fontSize: `${effFontSize || 12}px` }}
                >
                  {layer.props.text}
                </span>
              )}
            </div>
          </button>
        );
      }

      case 'shader': {
        const sFile = (layer.props.shaderFile || '').toLowerCase();
        const sCode = layer.props.shaderCode || '';
        const isPrismSeek =
          sFile.includes('prism_seek') ||
          sFile.includes('spectrum') ||
          sFile.includes('wavy_progress') ||
          (sCode.includes('curveAt') && sCode.includes('progress'));
        const isPrismMono =
          sFile.includes('mono') ||
          (sFile.includes('spectrum.agsl') && !sCode.includes('rampPt'));
        const isPrismDome =
          sFile.includes('prism_dome') ||
          sFile.includes('ambient') ||
          sCode.includes('prismRamp') ||
          sCode.includes('domeBlob') ||
          sCode.includes('refColour');
        const isEqShader = sFile.includes('viz_14') || sCode.includes('14.0') && sCode.includes('bass');
        const isSheenShader = sFile.includes('acrylic_sheen') || sCode.includes('sheen = exp');

        if (isPrismSeek) {
          const w = Math.max(120, Math.round(layer.width || 306));
          const h = Math.max(28, Math.round(layer.height || 72));
          const cy = h / 2;
          const x0 = 6;
          const x1 = w - 6;
          const pct = Math.max(0, Math.min(1, simTime / Math.max(1, simTrack.duration)));
          const kx = x0 + (x1 - x0) * pct;
          const breath = isPlaying ? 1 + 0.08 * audioEnergy.bass * Math.sin(simTime * 2) : 1;
          const easeC = (s: number) => 0.5 - 0.5 * Math.cos(Math.PI * s);
          const wavySeekYOffset = (t: number) => {
            if (sCode.includes('curveAt')) {
              const scaleY = Math.min(h * 0.34, 15) * breath;
              if (t < 0.146) return (-14 * Math.sin((1.5707963 * t) / 0.146) / 14) * scaleY;
              if (t < 0.399) return ((-14 + 22.5 * easeC((t - 0.146) / 0.253)) / 14) * scaleY;
              if (t < 0.625) return ((8.5 - 17.5 * easeC((t - 0.399) / 0.226)) / 14) * scaleY;
              if (t < 0.868) return ((-9 + 21 * easeC((t - 0.625) / 0.243)) / 14) * scaleY;
              return ((12 * Math.cos((1.5707963 * (t - 0.868)) / 0.132)) / 14) * scaleY;
            }
            return (isPlaying ? 3.5 : 1.5) * Math.sin(t * 28 - simTime * 2.5);
          };
          const steps = 60;
          const activePts: string[] = [];
          const fullPts: string[] = [];
          for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const px = x0 + (x1 - x0) * t;
            const py = cy + wavySeekYOffset(t);
            fullPts.push(`${i === 0 ? 'M' : 'L'}${px.toFixed(1)} ${py.toFixed(1)}`);
            if (px <= kx) activePts.push(`${activePts.length === 0 ? 'M' : 'L'}${px.toFixed(1)} ${py.toFixed(1)}`);
          }
          const ky = cy + wavySeekYOffset(pct);
          if (kx > x0) activePts.push(`L${kx.toFixed(1)} ${ky.toFixed(1)}`);
          const seekGradId = `hseek-grad-${layer.id.replace(/[^a-zA-Z0-9_-]/g, '')}`;
          const knobAccent = isPrismMono
            ? '#FFFFFF'
            : pct < 0.28
            ? '#FA6160'
            : pct < 0.55
            ? '#FFBF6B'
            : pct < 0.78
            ? '#73E0CC'
            : '#3885ED';
          return (
            <div
              className="w-full h-full overflow-hidden relative flex items-center justify-center"
              style={{ borderRadius: `${effCorner}px`, boxShadow: nativeBoxShadow }}
            >
              <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-full overflow-visible">
                {!isPrismMono && (
                  <defs>
                    <linearGradient id={seekGradId} x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#FA6160" />
                      <stop offset="28%" stopColor="#FFBF6B" />
                      <stop offset="56%" stopColor="#73E0CC" />
                      <stop offset="82%" stopColor="#3885ED" />
                      <stop offset="100%" stopColor="#5C57DC" />
                    </linearGradient>
                  </defs>
                )}
                <path
                  d={fullPts.join(' ')}
                  fill="none"
                  stroke="#575759"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {activePts.length > 1 && (
                  <path
                    d={activePts.join(' ')}
                    fill="none"
                    stroke={isPrismMono ? '#FFFFFF' : `url(#${seekGradId})`}
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
                <circle cx={kx} cy={ky} r="6.4" fill="#000000" stroke={knobAccent} strokeWidth="2.2" />
              </svg>
            </div>
          );
        }

        if (isPrismDome) {
          const cfg = parsePrismDomeConfig(sCode);
          const spotShift = isPlaying ? Math.sin(simTime * 0.45 * cfg.speed) * 14 : 0;
          const domeLift = isPlaying ? audioEnergy.bass * 14 * cfg.audioReact : 0;
          const c0 = hexToRgbaCss(cfg.colors[0], 0.9 * cfg.intensity);
          const c1 = hexToRgbaCss(cfg.colors[1], 0.86 * cfg.intensity);
          const c2 = hexToRgbaCss(cfg.colors[2], 0.84 * cfg.intensity);
          const c3 = hexToRgbaCss(cfg.colors[3], 0.9 * cfg.intensity);
          const coreCol = `rgba(235,252,255,${Math.min(1, 0.65 * cfg.coreGlow * Math.max(0.55, cfg.intensity)).toFixed(2)})`;
          const wPct = (pct: number) => `${Math.round(pct * cfg.spread)}%`;
          const renderDomeGlow = (yAnchor: number, posCls: string, hPct: number) => (
            <div
              className={`absolute inset-x-0 ${posCls}`}
              style={{
                height: `${Math.min(100, hPct)}%`,
                background: `radial-gradient(ellipse ${wPct(36)} 74% at ${18 + spotShift * 0.25}% ${yAnchor}%, ${c0}, transparent 72%), radial-gradient(ellipse ${wPct(34)} 72% at ${40 + spotShift * 0.5}% ${yAnchor}%, ${c1}, transparent 72%), radial-gradient(ellipse ${wPct(36)} 74% at ${64 - spotShift * 0.25}% ${yAnchor}%, ${c2}, transparent 74%), radial-gradient(ellipse ${wPct(40)} 76% at 86% ${yAnchor}%, ${c3}, transparent 75%), radial-gradient(ellipse ${wPct(22)} 42% at ${52 + spotShift}% ${yAnchor}%, ${coreCol}, transparent 70%)`,
                filter: `blur(${Math.max(2, Math.round(9 * cfg.softness))}px)`,
              }}
            />
          );
          return (
            <div
              className="w-full h-full overflow-hidden relative"
              style={{
                backgroundColor: cfg.baseColor,
                borderRadius: `${effCorner}px`,
                boxShadow: nativeBoxShadow,
              }}
            >
              {cfg.position === 'top' && renderDomeGlow(0, 'top-0', cfg.height * 145 + domeLift)}
              {cfg.position === 'bottom' && renderDomeGlow(100, 'bottom-0', cfg.height * 145 + domeLift)}
              {cfg.position === 'both' && (
                <>
                  {renderDomeGlow(0, 'top-0', cfg.height * 95 + domeLift * 0.7)}
                  {renderDomeGlow(100, 'bottom-0', cfg.height * 95 + domeLift * 0.7)}
                </>
              )}
              {cfg.position === 'center' && renderDomeGlow(50, 'top-1/2 -translate-y-1/2', cfg.height * 140 + domeLift)}
            </div>
          );
        }

        if (isEqShader) {
          return (
            <div
              className="w-full h-full overflow-hidden relative flex items-end gap-1 px-2 py-2 bg-black/25"
              style={{ borderRadius: `${effCorner}px`, boxShadow: nativeBoxShadow }}
            >
              {Array.from({ length: 14 }).map((_, i) => {
                const t = i / 14;
                const amp = isPlaying
                  ? Math.max(0.14, Math.min(0.95, 0.2 + (audioEnergy.bass * (1 - t) + audioEnergy.treble * t) * 0.6 + 0.25 * Math.sin(simTime * 4.5 + i)))
                  : 0.22;
                return (
                  <div
                    key={i}
                    className="flex-1 rounded-t-sm"
                    style={{
                      height: `${Math.round(amp * 100)}%`,
                      backgroundColor: project.look.accentColor,
                      opacity: 0.9,
                    }}
                  />
                );
              })}
            </div>
          );
        }

        if (isSheenShader) {
          return (
            <div
              className="w-full h-full overflow-hidden relative"
              style={{
                borderRadius: `${effCorner}px`,
                boxShadow: nativeBoxShadow,
                background: `linear-gradient(125deg, transparent 22%, rgba(255,255,255,0.22) ${48 + Math.sin(simTime * 0.9) * 6}%, transparent 72%)`,
                filter: selfBlurCss,
              }}
            />
          );
        }

        return (
          <div
            className="w-full h-full overflow-hidden relative flex items-center justify-center"
            style={{
              borderRadius: `${effCorner}px`,
              background: `radial-gradient(circle at ${50 + Math.sin(simTime) * 20}% ${50 - audioEnergy.bass * 12}%, ${project.look.accentColor}${Math.round(90 + audioEnergy.level * 120).toString(16).padStart(2, '0')}, #0f172a)`,
              boxShadow: nativeBoxShadow,
              filter: selfBlurCss,
            }}
          >
            <span className="text-[10px] font-mono text-white/70">AGSL Shader</span>
          </div>
        );
      }

      case 'queue': {
        const isTreeTheme = Boolean(project.theme?.enabled && project.theme.queueTree);
        const qStyle = layer.props.queueStyle || 'preview';
        const limit = Math.max(1, Math.min(20, layer.props.queueLimit ?? 4));
        const showNums = layer.props.queueNumbers !== false;
        const showCovers = layer.props.queueCovers !== false;
        const showTimes = layer.props.queueTimes !== false;
        const coverSz = Math.max(20, Math.min(48, (layer.props.queueCoverSize ?? 36) * 0.72));
        const coverR = Math.min(18, Math.round((layer.props.queueCorner ?? 8) * 0.6));
        const gapPx = Math.min(18, layer.props.queueGap ?? 6);
        const artistCol = resolveMochyColor(layer.props.queueArtistColor || 'inkSoft', project, simTrack, simSettings, isDarkTheme);
        const queueSource =
          tracks && tracks.length > 1
            ? Array.from({ length: Math.min(limit, tracks.length - 1) }, (_, offset) => {
                const idx = (activeTrackIndex + 1 + offset) % tracks.length;
                const tr = tracks[idx];
                return {
                  trackIdx: idx,
                  title: tr.title,
                  artist: tr.artist,
                  dur: formatTime(tr.duration),
                  c: tr.accent || tr.coverColors[0] || '#38BDF8',
                  coverDataUrl: tr.coverDataUrl,
                  coverColors: tr.coverColors,
                };
              })
            : [
                { trackIdx: -1, title: 'Velvet Analog', artist: 'Noa Sato', dur: '3:06', c: '#38BDF8', coverDataUrl: undefined, coverColors: undefined },
                { trackIdx: -1, title: 'Monochrome Drift', artist: 'Erik Lindqvist', dur: '4:02', c: '#A855F7', coverDataUrl: undefined, coverColors: undefined },
                { trackIdx: -1, title: 'Glass Resonance', artist: 'Sora Takahashi', dur: '2:58', c: '#EC4899', coverDataUrl: undefined, coverColors: undefined },
                { trackIdx: -1, title: 'Deep Signal', artist: 'Mina Park', dur: '3:19', c: '#10B981', coverDataUrl: undefined, coverColors: undefined },
                { trackIdx: -1, title: 'Night Telemetry', artist: 'Kaito Mori', dur: '4:02', c: '#F59E0B', coverDataUrl: undefined, coverColors: undefined },
              ].slice(0, Math.min(5, limit));
        const canTapQueueRow = liveMode && layer.props.queueTap !== 'none' && Boolean(onSelectTrackIndex);
        return (
          <div
            className={`w-full h-full flex flex-col overflow-hidden p-2 ${
              isTreeTheme
                ? 'font-mono rounded-xl border bg-black/55 border-emerald-400/30'
                : !widthlessBoxBg && !effStroke
                ? 'rounded-xl border bg-white/6 border-white/10'
                : ''
            }`}
            style={{ ...widthlessBoxStyle, gap: `${gapPx}px`, filter: selfBlurCss }}
          >
            {qStyle === 'mochy' && layer.props.header !== false && (
              <div className="text-[10px] font-semibold uppercase tracking-wider text-white/75 pb-1 border-b border-white/10">
                Cola de reproducción (Mochy)
              </div>
            )}
            {queueSource.map((row, idx) => (
              <div
                key={`${row.title}-${idx}`}
                onClick={(e) => {
                  if (canTapQueueRow && row.trackIdx >= 0) {
                    e.stopPropagation();
                    onSelectTrackIndex?.(row.trackIdx);
                  }
                }}
                title={canTapQueueRow && row.trackIdx >= 0 ? `Reproducir ${row.title}` : undefined}
                className={`flex items-center gap-2 min-w-0 ${
                  canTapQueueRow && row.trackIdx >= 0
                    ? 'cursor-pointer hover:bg-white/10 rounded px-1 -mx-1 py-0.5 transition-colors'
                    : ''
                }`}
              >
                {showNums && (
                  <span className="text-[10px] font-mono opacity-60 shrink-0" style={{ color: textCol }}>
                    {isTreeTheme ? (idx === queueSource.length - 1 ? '└─' : '├─') : `${idx + 1}.`}
                  </span>
                )}
                {showCovers && qStyle === 'preview' && (
                  <div
                    className="shrink-0 overflow-hidden"
                    style={{
                      width: `${coverSz}px`,
                      height: `${coverSz}px`,
                      borderRadius: `${coverR}px`,
                      background: row.coverColors
                        ? `linear-gradient(135deg, ${row.coverColors[0]}, ${row.coverColors[1] || row.c})`
                        : `linear-gradient(135deg, ${row.c}88, #0f172a)`,
                    }}
                  >
                    {row.coverDataUrl && (
                      <img src={row.coverDataUrl} alt="" className="w-full h-full object-cover" />
                    )}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div
                    className="truncate font-medium"
                    style={{ color: isTreeTheme ? project.theme?.colors.ink || '#39FF14' : textCol, fontSize: `${Math.min(16, Math.max(9, (layer.props.fontSize || 12) * 0.9))}px` }}
                  >
                    {row.title}
                  </div>
                  <div className="truncate text-[10px]" style={{ color: artistCol }}>
                    {row.artist}
                  </div>
                </div>
                {showTimes && (
                  <span className="text-[10px] font-mono opacity-65 shrink-0" style={{ color: artistCol }}>
                    {row.dur}
                  </span>
                )}
              </div>
            ))}
          </div>
        );
      }
    }
  };

  const phoneFrame = (
    <div
      ref={phoneRef}
      onPointerDown={handleStagePointerDown}
      onContextMenu={(e) => {
        if (liveMode || embeddedPreview) return;
        clearLongPress();
        const pt = clientToPhoneCoords(e.clientX, e.clientY);
        const hits = getLayersAtPhoneCoords(pt.x, pt.y);
        if (hits.length === 0) {
          setLayerContextMenu(null);
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        const selectedHit = selectedLayerId ? hits.find((h) => h.id === selectedLayerId) : undefined;
        const targetHit = selectedHit || hits[0];
        if (!selectedHit) {
          onSelectLayer(targetHit.id, false);
        }
        setShowCtxStack(false);
        setLayerContextMenu({
          clientX: e.clientX,
          clientY: e.clientY,
          layers: hits,
          targetLayerId: targetHit.id,
          isTouch: false,
        });
      }}
      data-no-translate="true"
      className={`relative overflow-hidden checkerboard-bg ${
        embeddedPreview ? '' : 'shadow-2xl ring-1 ring-white/15'
      }`}
      style={{
        width: `${frameWidth}px`,
        height: `${frameHeight}px`,
        fontFamily:
          overrideFontFamily ||
          (project.fontRegular ? "'MochyImportedRegular', var(--font-sans)" : undefined),
        borderRadius: embeddedPreview
          ? '0px'
          : canvasTargetKind === 'sheet' && activeSheetMeta?.look === 'own'
            ? `${Math.max(16, Math.min(48, activeSheetMeta.corner))}px`
            : '36px',
      }}
    >
          {/* 1. Mochy Background Stack */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            {activeBackgrounds.map((bg, bgIdx) => {
              const op = bgIdx > 0 ? (bg.opacity ?? 1) : 1;
              const spd = bg.animateSpeed ?? (bg.animate === 'drift' || bg.animate === 'zoom' ? 0.5 : 1);
              const amt = bg.animateAmount ?? 1;

              let bgTx = 0;
              let bgTy = 0;
              let bgScale = 1;
              let bgRot = 0;
              let bgOpMul = 1;

              if (bgIdx > 0 && bg.animate && isPlaying) {
                const t = simTime * spd * 1.4;
                switch (bg.animate) {
                  case 'drift':
                    bgScale = 1.16;
                    bgTx = Math.sin(t * 0.7) * 18 * amt;
                    bgTy = Math.cos(t * 0.55) * 14 * amt;
                    break;
                  case 'zoom':
                    bgScale = 1.1 + (Math.sin(t * 0.65) * 0.5 + 0.5) * 0.14 * amt;
                    break;
                  case 'float':
                    bgScale = 1.08;
                    bgTy = Math.sin(t * 1.4) * 10 * amt;
                    break;
                  case 'sway':
                    bgScale = 1.12;
                    bgRot = Math.sin(t * 0.9) * 4 * amt;
                    break;
                  case 'breathe':
                    bgScale = 1.06 + Math.sin(t * 1.2) * 0.05 * amt;
                    break;
                  case 'pulse':
                    bgOpMul = 0.55 + (Math.sin(t * 1.6) * 0.5 + 0.5) * 0.45;
                    break;
                  case 'spin':
                    bgScale = 1.35;
                    bgRot = (simTime * 22 * spd) % 360;
                    break;
                  case 'beat':
                    bgScale = 1.06 + audioEnergy.bass * 0.1 * amt;
                    break;
                  case 'shake':
                    bgScale = 1.08;
                    bgTx = Math.sin(simTime * 32 * spd) * audioEnergy.bass * 8 * amt;
                    break;
                }
              }

              const animStyle: React.CSSProperties = {
                opacity: op * bgOpMul,
                transform:
                  bgTx !== 0 || bgTy !== 0 || bgScale !== 1 || bgRot !== 0
                    ? `translate(${bgTx.toFixed(1)}px, ${bgTy.toFixed(1)}px) scale(${bgScale.toFixed(3)}) rotate(${bgRot.toFixed(1)}deg)`
                    : undefined,
                transformOrigin: 'center center',
              };

              if (bg.type === 'solid' || bg.type === 'darkGradient') {
                return (
                  <div
                    key={bg.id}
                    className="absolute inset-0"
                    style={{
                      ...animStyle,
                      background:
                        bg.type === 'solid'
                          ? project.look.pureBlack
                            ? '#000000'
                            : isDarkTheme
                            ? '#101218'
                            : '#F2F4F8'
                          : isDarkTheme
                          ? 'linear-gradient(180deg, #1a1f2c 0%, #07080c 100%)'
                          : 'linear-gradient(180deg, #E2E8F0 0%, #CBD5E1 100%)',
                    }}
                  />
                );
              }
              if (bg.type === 'color') {
                return (
                  <div
                    key={bg.id}
                    className="absolute inset-0"
                    style={{ ...animStyle, backgroundColor: mochyHexToCss(bg.color || '#12141E', '#12141E') }}
                  />
                );
              }
              if (bg.type === 'gradient') {
                const stops = (bg.colors || ['#1E293B', '#090D16']).map((c) =>
                  mochyHexToCss(c, '#1E293B')
                );
                return (
                  <div
                    key={bg.id}
                    className="absolute inset-0"
                    style={{
                      ...animStyle,
                      background: `linear-gradient(180deg, ${stops.join(', ')})`,
                    }}
                  />
                );
              }
              if (bg.type === 'image' && bg.imageDataUrl) {
                const isVid = /^data:video\//i.test(bg.imageDataUrl);
                const imgBlurPx = bg.blur ? Math.max(0, bg.blur * 0.5) : 0;
                return isVid ? (
                  <div
                    key={bg.id}
                    className="absolute inset-0 bg-rose-950/85 border border-dashed border-rose-400/70 flex flex-col items-center justify-center p-4 text-center text-[11px] text-rose-200"
                  >
                    <span className="font-semibold text-rose-300">.webm / video no compatible en Mochy</span>
                    <span className="text-[10px] mt-1">Usa .png, .jpg, .webp animado o .gif en el ZIP</span>
                  </div>
                ) : (
                  <div key={bg.id} className="absolute inset-0 overflow-hidden" style={animStyle}>
                    <img
                      src={bg.imageDataUrl}
                      alt=""
                      className="absolute inset-0 w-full h-full object-cover"
                      style={{
                        filter: imgBlurPx > 0 ? `blur(${imgBlurPx}px)` : undefined,
                        transform: imgBlurPx > 0 ? 'scale(1.06)' : undefined,
                      }}
                    />
                    {bg.edgeBlur && (
                      <>
                        <div
                          className="absolute inset-x-0 top-0 h-[18%] pointer-events-none"
                          style={{
                            backdropFilter: 'blur(12px)',
                            WebkitMaskImage: 'linear-gradient(to bottom, black 0%, transparent 100%)',
                            maskImage: 'linear-gradient(to bottom, black 0%, transparent 100%)',
                          }}
                        />
                        <div
                          className="absolute inset-x-0 bottom-0 h-[18%] pointer-events-none"
                          style={{
                            backdropFilter: 'blur(12px)',
                            WebkitMaskImage: 'linear-gradient(to top, black 0%, transparent 100%)',
                            maskImage: 'linear-gradient(to top, black 0%, transparent 100%)',
                          }}
                        />
                      </>
                    )}
                  </div>
                );
              }
              if (bg.type === 'liveCover') {
                const driftX = isPlaying ? Math.sin(simTime * 0.45) * 6 : 0;
                const driftY = isPlaying ? Math.cos(simTime * 0.35) * 4 : 0;
                const liveScale = isPlaying ? 1.05 + Math.sin(simTime * 0.6) * 0.02 : 1;
                const hasCustomMedia = Boolean(bg.mediaDataUrl);
                const isCustomVid = Boolean(bg.mediaDataUrl && /^data:video\//i.test(bg.mediaDataUrl));
                return (
                  <div
                    key={bg.id}
                    className="absolute inset-0 overflow-hidden"
                    style={animStyle}
                  >
                    {hasCustomMedia ? (
                      isCustomVid ? (
                        <div className="w-full h-full bg-rose-950/85 border border-dashed border-rose-400/70 flex flex-col items-center justify-center p-4 text-center text-[11px] text-rose-200">
                          <span className="font-semibold text-rose-300">.webm / video local no compatible</span>
                          <span className="text-[10px] mt-1">Usa .webp animado o .gif local</span>
                        </div>
                      ) : (
                        <img
                          src={bg.mediaDataUrl}
                          alt=""
                          className="absolute inset-0 w-full h-full object-cover"
                        />
                      )
                    ) : simTrack.coverDataUrl ? (
                      <img
                        src={simTrack.coverDataUrl}
                        alt=""
                        className="absolute inset-0 w-full h-full object-cover"
                        style={{
                          transform: `translate(${driftX.toFixed(1)}px, ${driftY.toFixed(1)}px) scale(${liveScale.toFixed(3)})`,
                        }}
                      />
                    ) : (
                      <div
                        className="absolute inset-0"
                        style={{
                          transform: `translate(${driftX.toFixed(1)}px, ${driftY.toFixed(1)}px) scale(${liveScale.toFixed(3)})`,
                          background: `linear-gradient(155deg, ${simTrack.coverColors[0]} 0%, ${simTrack.coverColors[1]} 52%, ${simTrack.coverColors[2]} 100%)`,
                        }}
                      />
                    )}
                  </div>
                );
              }
              if (bg.type === 'shader') {
                const bgFile = (bg.shaderFile || '').toLowerCase();
                const bgCode = bg.shaderCode || '';
                const renderShaderFallback = () => {
                  const isPrismBgDome =
                    bgFile.includes('prism_dome') ||
                    bgFile.includes('ambient') ||
                    bgCode.includes('prismRamp') ||
                    bgCode.includes('domeBlob') ||
                    bgCode.includes('refColour') ||
                    bgCode.includes('edgeSmooth');
                if (isPrismBgDome) {
                  const cfg = parsePrismDomeConfig(bgCode);
                  const spotShift = isPlaying ? Math.sin(simTime * 0.45 * cfg.speed) * 16 : 0;
                  const activeEnergy =
                    cfg.audioMode === 'off'
                      ? 0
                      : cfg.audioMode === 'bass'
                      ? audioEnergy.bass
                      : cfg.audioMode === 'treble'
                      ? audioEnergy.treble
                      : audioEnergy.bass * 0.65 + audioEnergy.treble * 0.35;
                  const domeLift = isPlaying ? activeEnergy * 12 * cfg.audioReact : 0;
                  const c0 = hexToRgbaCss(cfg.colors[0], 0.9 * cfg.intensity);
                  const c1 = hexToRgbaCss(cfg.colors[1], 0.86 * cfg.intensity);
                  const c2 = hexToRgbaCss(cfg.colors[2], 0.84 * cfg.intensity);
                  const c3 = hexToRgbaCss(cfg.colors[3], 0.9 * cfg.intensity);
                  const coreCol = `rgba(235,252,255,${Math.min(1, 0.68 * cfg.coreGlow * Math.max(0.55, cfg.intensity)).toFixed(2)})`;
                  const wPct = (pct: number) => `${Math.round(pct * cfg.spread)}%`;
                  const blurPx = Math.max(6, Math.round(22 * cfg.softness));
                  const renderBgGlow = (yAnchor: number, posCls: string, hPct: number) => (
                    <div
                      className={`absolute inset-x-0 ${posCls}`}
                      style={{
                        height: `${Math.min(100, hPct)}%`,
                        background: `radial-gradient(ellipse ${wPct(34)} 74% at ${16 + spotShift * 0.25}% ${yAnchor}%, ${c0}, transparent 72%), radial-gradient(ellipse ${wPct(32)} 72% at ${38 + spotShift * 0.45}% ${yAnchor}%, ${c1}, transparent 72%), radial-gradient(ellipse ${wPct(34)} 74% at ${62 - spotShift * 0.25}% ${yAnchor}%, ${c2}, transparent 74%), radial-gradient(ellipse ${wPct(38)} 76% at 86% ${yAnchor}%, ${c3}, transparent 75%), radial-gradient(ellipse ${wPct(20)} 44% at ${52 + spotShift * 0.6}% ${yAnchor}%, ${coreCol}, transparent 68%)`,
                        filter: `blur(${blurPx}px)`,
                      }}
                    />
                  );
                  return (
                    <div
                      key={bg.id}
                      className="absolute inset-0 overflow-hidden"
                      style={{ ...animStyle, backgroundColor: cfg.baseColor }}
                    >
                      {cfg.position === 'top' && renderBgGlow(-2, 'top-0', cfg.height * 100 + domeLift)}
                      {cfg.position === 'bottom' && renderBgGlow(102, 'bottom-0', cfg.height * 100 + domeLift)}
                      {cfg.position === 'both' && (
                        <>
                          {renderBgGlow(-2, 'top-0', cfg.height * 72 + domeLift * 0.7)}
                          {renderBgGlow(102, 'bottom-0', cfg.height * 72 + domeLift * 0.7)}
                        </>
                      )}
                      {cfg.position === 'center' &&
                        renderBgGlow(50, 'top-1/2 -translate-y-1/2', cfg.height * 115 + domeLift)}
                    </div>
                  );
                }
                if (isCustomBgShader(bgFile, bgCode)) {
                  const bKind = detectBgShaderKind(bgFile, bgCode) || 'particles_drift';
                  const cfg = parseBgShaderConfig(bgFile, bgCode);
                  const t = isPlaying ? simTime * cfg.speed : 1.25;
                  const reactActive = isPlaying && cfg.audioMode !== 'off';
                  const rBass = !reactActive
                    ? 0
                    : cfg.audioMode === 'bass'
                    ? audioEnergy.bass * cfg.audioReact
                    : cfg.audioMode === 'treble'
                    ? audioEnergy.treble * 0.25 * cfg.audioReact
                    : audioEnergy.bass * cfg.audioReact;
                  const rMid = !reactActive
                    ? 0
                    : cfg.audioMode === 'bass'
                    ? audioEnergy.bass * 0.55 * cfg.audioReact
                    : cfg.audioMode === 'treble'
                    ? audioEnergy.treble * 0.6 * cfg.audioReact
                    : audioEnergy.mid * cfg.audioReact;
                  const rTreble = !reactActive
                    ? 0
                    : cfg.audioMode === 'bass'
                    ? audioEnergy.bass * 0.25 * cfg.audioReact
                    : audioEnergy.treble * cfg.audioReact;
                  const rLevel = !reactActive
                    ? 0
                    : cfg.audioMode === 'bass'
                    ? audioEnergy.bass * 0.85 * cfg.audioReact
                    : cfg.audioMode === 'treble'
                    ? audioEnergy.treble * 0.85 * cfg.audioReact
                    : audioEnergy.level * cfg.audioReact;

                  const zoneMask =
                    cfg.position === 'bottom'
                      ? 'linear-gradient(180deg, transparent 0%, transparent 32%, black 72%, black 100%)'
                      : cfg.position === 'top'
                      ? 'linear-gradient(180deg, black 0%, black 28%, transparent 68%, transparent 100%)'
                      : cfg.position === 'both'
                      ? 'linear-gradient(180deg, black 0%, black 14%, transparent 44%, transparent 56%, black 86%, black 100%)'
                      : cfg.position === 'center'
                      ? 'linear-gradient(180deg, transparent 0%, transparent 14%, black 38%, black 62%, transparent 86%, transparent 100%)'
                      : undefined;
                  const zoneStyle: React.CSSProperties = zoneMask
                    ? { maskImage: zoneMask, WebkitMaskImage: zoneMask }
                    : {};
                  const radialCenters =
                    cfg.position === 'both'
                      ? [18, 82]
                      : cfg.position === 'bottom'
                      ? [82]
                      : cfg.position === 'top'
                      ? [18]
                      : cfg.position === 'center'
                      ? [50]
                      : [42];

                  if (bKind === 'particles_drift') {
                    const dots = Array.from({ length: 34 }, (_, idx) => {
                      const seedA = ((idx * 73 + 19) % 97) / 97;
                      const seedB = ((idx * 41 + 7) % 89) / 89;
                      const seedC = ((idx * 29 + 11) % 67) / 67;
                      const angle = seedC * Math.PI * 2;
                      const driftSpeed = (0.045 + (idx % 4) * 0.024) * (1 + rBass * 0.35);
                      const rawX = (seedA + t * Math.cos(angle) * driftSpeed) % 1;
                      const rawY = (seedB + t * Math.sin(angle) * driftSpeed) % 1;
                      const normX = rawX < 0 ? rawX + 1 : rawX;
                      const normY = rawY < 0 ? rawY + 1 : rawY;
                      const xPct = 4 + normX * 92 + Math.sin(t * 1.4 + idx) * 2.8;
                      const yPct = 4 + normY * 92 + Math.cos(t * 1.2 + idx * 0.7) * 2.8;
                      const baseSize = 3.5 + seedC * 7.5;
                      const sizePx = baseSize * (1 + rBass * 0.52 + rTreble * 0.18);
                      const blink =
                        0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * (2.4 + rTreble * 2.5) + idx * 1.9));
                      const color = cfg.colors[idx % 3];
                      return { xPct, yPct, sizePx, blink, color };
                    });
                    return (
                      <div
                        key={bg.id}
                        className="absolute inset-0 overflow-hidden"
                        style={{ ...animStyle, backgroundColor: cfg.baseColor }}
                      >
                        <div className="absolute inset-0 pointer-events-none" style={zoneStyle}>
                          {dots.map((d, i) => (
                            <div
                              key={i}
                              className="absolute rounded-full pointer-events-none"
                              style={{
                                left: `${d.xPct.toFixed(1)}%`,
                                top: `${d.yPct.toFixed(1)}%`,
                                width: `${d.sizePx.toFixed(1)}px`,
                                height: `${d.sizePx.toFixed(1)}px`,
                                backgroundColor: d.color,
                                opacity: Math.min(1, d.blink * cfg.intensity * (0.68 + rTreble * 0.45)),
                                boxShadow: `0 0 ${Math.round(d.sizePx * (1.8 + rBass * 0.6))}px ${d.color}`,
                                transform: 'translate(-50%, -50%)',
                              }}
                            />
                          ))}
                        </div>
                      </div>
                    );
                  }

                  if (bKind === 'bg_spectrum') {
                    const barCount = 20;
                    const maxScale =
                      cfg.position === 'full' ? 0.92 : cfg.position === 'both' ? 0.44 : 0.48;
                    const bars = Array.from({ length: barCount }, (_, idx) => {
                      const normX = idx / (barCount - 1);
                      const seed = ((idx * 37 + 13) % 53) / 53;
                      const bandEnergy = normX < 0.35 ? rBass : normX < 0.7 ? rMid : rTreble;
                      const idleWave =
                        20 + Math.sin(t * 2.4 + idx * 0.65) * 14 + Math.cos(t * 3.8 + seed * 10) * 7;
                      const heightPct = Math.max(
                        8,
                        Math.min(92, idleWave + bandEnergy * (44 + seed * 22) + rLevel * 10) *
                          maxScale
                      );
                      const colColor = cfg.colors[idx < 7 ? 0 : idx < 14 ? 1 : 2];
                      return { heightPct, colColor };
                    });
                    const renderBarSet = (align: 'bottom' | 'top' | 'center') => (
                      <div
                        className={`absolute inset-x-0 ${
                          align === 'top'
                            ? 'top-0 bottom-0 items-start pt-1'
                            : align === 'center'
                            ? 'top-0 bottom-0 items-center'
                            : 'top-0 bottom-0 items-end pb-1'
                        } flex gap-[3px] px-2 pointer-events-none`}
                      >
                        {bars.map((b, i) => (
                          <div
                            key={i}
                            className={`flex-1 relative pointer-events-none transition-[height] duration-75 ${
                              align === 'top'
                                ? 'rounded-b-[2px]'
                                : align === 'center'
                                ? 'rounded-[2px]'
                                : 'rounded-t-[2px]'
                            }`}
                            style={{
                              height: `${(align === 'center' ? b.heightPct * 1.45 : b.heightPct).toFixed(1)}%`,
                              opacity: Math.min(1, 0.78 * cfg.intensity),
                              background: `repeating-linear-gradient(0deg, ${b.colColor} 0px, ${b.colColor} 5px, transparent 5px, transparent 7px)`,
                            }}
                          >
                            {align !== 'top' && (
                              <div
                                className="absolute inset-x-0 top-0 h-[3px] rounded-full"
                                style={{
                                  backgroundColor: '#FFFFFF',
                                  boxShadow: `0 0 8px ${b.colColor}`,
                                }}
                              />
                            )}
                            {align !== 'bottom' && (
                              <div
                                className="absolute inset-x-0 bottom-0 h-[3px] rounded-full"
                                style={{
                                  backgroundColor: '#FFFFFF',
                                  boxShadow: `0 0 8px ${b.colColor}`,
                                }}
                              />
                            )}
                          </div>
                        ))}
                      </div>
                    );
                    return (
                      <div
                        key={bg.id}
                        className="absolute inset-0 overflow-hidden"
                        style={{ ...animStyle, backgroundColor: cfg.baseColor }}
                      >
                        {cfg.position === 'top' && renderBarSet('top')}
                        {cfg.position === 'center' && renderBarSet('center')}
                        {cfg.position === 'both' && (
                          <>
                            {renderBarSet('top')}
                            {renderBarSet('bottom')}
                          </>
                        )}
                        {(cfg.position === 'full' || cfg.position === 'bottom') &&
                          renderBarSet('bottom')}
                      </div>
                    );
                  }

                  if (bKind === 'sonic_ripples') {
                    const rings = Array.from({ length: 6 }, (_, idx) => {
                      const phase = (t * 0.36 + idx / 6) % 1;
                      const diameter = 14 + phase * 136;
                      const opacity = Math.min(
                        1,
                        Math.sin(phase * Math.PI) *
                          0.95 *
                          cfg.intensity *
                          (0.82 + Math.max(rBass, rTreble) * 0.32)
                      );
                      const ringColor = cfg.colors[idx % 3];
                      return { diameter, opacity, ringColor };
                    });
                    return (
                      <div
                        key={bg.id}
                        className="absolute inset-0 overflow-hidden"
                        style={{ ...animStyle, backgroundColor: cfg.baseColor }}
                      >
                        <div className="absolute inset-0 pointer-events-none" style={zoneStyle}>
                          {radialCenters.map((cyPct, cIdx) => (
                            <React.Fragment key={cIdx}>
                              <div
                                className="absolute rounded-full pointer-events-none"
                                style={{
                                  left: '50%',
                                  top: `${cyPct}%`,
                                  width: `${Math.round(44 + Math.max(rBass, rTreble) * 24)}px`,
                                  height: `${Math.round(44 + Math.max(rBass, rTreble) * 24)}px`,
                                  transform: 'translate(-50%, -50%)',
                                  background: `radial-gradient(circle, ${hexToRgbaCss(cfg.colors[1], 0.78)}, transparent 72%)`,
                                }}
                              />
                              {rings.map((ring, i) => (
                                <div
                                  key={i}
                                  className="absolute rounded-full pointer-events-none"
                                  style={{
                                    left: '50%',
                                    top: `${cyPct}%`,
                                    width: `${ring.diameter.toFixed(1)}%`,
                                    aspectRatio: '1 / 1',
                                    transform: 'translate(-50%, -50%)',
                                    border: `${(2.4 + rMid * 1.4).toFixed(1)}px solid ${ring.ringColor}`,
                                    opacity: ring.opacity,
                                    boxShadow: `0 0 14px ${hexToRgbaCss(ring.ringColor, 0.55)}`,
                                  }}
                                />
                              ))}
                            </React.Fragment>
                          ))}
                        </div>
                      </div>
                    );
                  }

                  if (bKind === 'led_matrix') {
                    const cols = 10;
                    const rows = 16;
                    const leds = Array.from({ length: cols * rows }, (_, idx) => {
                      const rnd = ((idx * 53 + 17) % 89) / 89;
                      const wave = 0.5 + 0.5 * Math.sin(t * (2.0 + rnd * 2.6) + idx * 0.7);
                      const band = idx % 2 === 0 ? rBass : rTreble;
                      const lit = Math.max(0.08, Math.min(1, wave * 0.7 + band * 0.75 + rLevel * 0.2));
                      const color = cfg.colors[idx % 3];
                      return { lit, color };
                    });
                    return (
                      <div
                        key={bg.id}
                        className="absolute inset-0 overflow-hidden"
                        style={{ ...animStyle, backgroundColor: cfg.baseColor }}
                      >
                        <div
                          className="absolute inset-0 grid gap-2 p-3 pointer-events-none"
                          style={{
                            ...zoneStyle,
                            gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
                            gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
                          }}
                        >
                          {leds.map((led, i) => (
                            <div key={i} className="flex items-center justify-center">
                              <div
                                className="w-2 h-2 rounded-full"
                                style={{
                                  backgroundColor: led.color,
                                  opacity: Math.min(1, led.lit * cfg.intensity),
                                  boxShadow: led.lit > 0.55 ? `0 0 7px ${led.color}` : undefined,
                                  transform: `scale(${(0.75 + led.lit * 0.45).toFixed(2)})`,
                                }}
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  }

                  if (bKind === 'radial_beams') {
                    const c0 = hexToRgbaCss(cfg.colors[0], Math.min(1, (0.52 + rBass * 0.35) * cfg.intensity));
                    const c1 = hexToRgbaCss(cfg.colors[1], Math.min(1, (0.48 + rTreble * 0.38) * cfg.intensity));
                    const c2 = hexToRgbaCss(cfg.colors[2], Math.min(1, 0.72 * cfg.intensity));
                    const rotDeg = (t * 18) % 360;
                    return (
                      <div
                        key={bg.id}
                        className="absolute inset-0 overflow-hidden"
                        style={{ ...animStyle, backgroundColor: cfg.baseColor }}
                      >
                        <div className="absolute inset-0 pointer-events-none" style={zoneStyle}>
                          {radialCenters.map((cyPct, cIdx) => (
                            <React.Fragment key={cIdx}>
                              <div
                                className="absolute left-1/2 w-[220%] aspect-square pointer-events-none"
                                style={{
                                  top: `${cyPct}%`,
                                  transform: `translate(-50%, -50%) rotate(${rotDeg.toFixed(1)}deg)`,
                                  background: `conic-gradient(from 0deg, ${c0} 0deg 14deg, transparent 22deg 42deg, ${c1} 48deg 62deg, transparent 70deg 95deg, ${c0} 102deg 116deg, transparent 125deg 152deg, ${c1} 160deg 174deg, transparent 182deg 208deg, ${c0} 215deg 229deg, transparent 238deg 264deg, ${c1} 272deg 286deg, transparent 294deg 320deg, ${c0} 328deg 342deg, transparent 350deg 360deg)`,
                                  maskImage:
                                    'radial-gradient(circle, black 0%, black 35%, transparent 72%)',
                                  WebkitMaskImage:
                                    'radial-gradient(circle, black 0%, black 35%, transparent 72%)',
                                }}
                              />
                              <div
                                className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none"
                                style={{
                                  top: `${cyPct}%`,
                                  width: `${Math.round(70 + Math.max(rBass, rTreble) * 44)}px`,
                                  height: `${Math.round(70 + Math.max(rBass, rTreble) * 44)}px`,
                                  background: `radial-gradient(circle, ${c2}, transparent 72%)`,
                                }}
                              />
                            </React.Fragment>
                          ))}
                        </div>
                      </div>
                    );
                  }

                  if (bKind === 'vortex_tunnel') {
                    const rings = Array.from({ length: 8 }, (_, idx) => {
                      const phase = (t * 0.42 + idx / 8) % 1;
                      const sizePct = 8 + Math.pow(phase, 1.35) * 120;
                      const rotDeg = phase * 54 + t * 14;
                      const opacity = Math.min(
                        1,
                        Math.sin(phase * Math.PI) *
                          0.95 *
                          cfg.intensity *
                          (0.75 + Math.max(rBass, rTreble) * 0.35)
                      );
                      return { sizePct, rotDeg, opacity, color: cfg.colors[idx % 3] };
                    });
                    return (
                      <div
                        key={bg.id}
                        className="absolute inset-0 overflow-hidden"
                        style={{ ...animStyle, backgroundColor: cfg.baseColor }}
                      >
                        <div className="absolute inset-0 pointer-events-none" style={zoneStyle}>
                          {radialCenters.map((cyPct, cIdx) => (
                            <React.Fragment key={cIdx}>
                              {rings.map((ring, i) => (
                                <div
                                  key={i}
                                  className="absolute left-1/2 pointer-events-none"
                                  style={{
                                    top: `${cyPct}%`,
                                    width: `${ring.sizePct.toFixed(1)}%`,
                                    aspectRatio: '1 / 1',
                                    borderRadius: '26%',
                                    border: `${(2 + rBass * 1.6).toFixed(1)}px solid ${ring.color}`,
                                    opacity: ring.opacity,
                                    boxShadow: `0 0 12px ${hexToRgbaCss(ring.color, 0.45)}`,
                                    transform: `translate(-50%, -50%) rotate(${ring.rotDeg.toFixed(1)}deg)`,
                                  }}
                                />
                              ))}
                            </React.Fragment>
                          ))}
                        </div>
                      </div>
                    );
                  }

                  if (bKind === 'kaleidoscope') {
                    const rotMain = (t * 16) % 360;
                    const rotSub = (-t * 24) % 360;
                    const petalScale = 1 + Math.max(rBass, rTreble) * 0.16;
                    const c0 = cfg.colors[0];
                    const c1 = cfg.colors[1];
                    const c2 = cfg.colors[2];
                    return (
                      <div
                        key={bg.id}
                        className="absolute inset-0 overflow-hidden"
                        style={{ ...animStyle, backgroundColor: cfg.baseColor }}
                      >
                        <div className="absolute inset-0 pointer-events-none" style={zoneStyle}>
                          {radialCenters.map((cyPct, cIdx) => (
                            <div
                              key={cIdx}
                              className="absolute left-1/2 w-[94%] aspect-square pointer-events-none"
                              style={{
                                top: `${cyPct}%`,
                                transform: `translate(-50%, -50%) scale(${petalScale.toFixed(2)})`,
                                opacity: Math.min(1, 0.88 * cfg.intensity),
                              }}
                            >
                              <svg viewBox="0 0 100 100" className="w-full h-full">
                                <g transform={`rotate(${rotMain.toFixed(1)} 50 50)`}>
                                  {[0, 60, 120, 180, 240, 300].map((deg) => (
                                    <path
                                      key={deg}
                                      d="M 50 50 Q 62 24 50 6 Q 38 24 50 50 Z"
                                      fill="none"
                                      stroke={c0}
                                      strokeWidth={1.1 + rBass * 0.8}
                                      strokeOpacity="0.85"
                                      transform={`rotate(${deg} 50 50)`}
                                    />
                                  ))}
                                </g>
                                <g transform={`rotate(${rotSub.toFixed(1)} 50 50)`}>
                                  {[30, 90, 150, 210, 270, 330].map((deg) => (
                                    <polygon
                                      key={deg}
                                      points="50,50 57,30 50,14 43,30"
                                      fill={c1}
                                      fillOpacity="0.22"
                                      stroke={c1}
                                      strokeWidth={0.9 + rTreble * 0.7}
                                      transform={`rotate(${deg} 50 50)`}
                                    />
                                  ))}
                                </g>
                                <circle
                                  cx="50"
                                  cy="50"
                                  r={12 + rMid * 6}
                                  fill="none"
                                  stroke={c2}
                                  strokeWidth="1.2"
                                  strokeOpacity="0.8"
                                />
                                <circle
                                  cx="50"
                                  cy="50"
                                  r={26 + rBass * 5}
                                  fill="none"
                                  stroke={c2}
                                  strokeWidth="0.9"
                                  strokeDasharray="3 3"
                                  strokeOpacity="0.7"
                                />
                              </svg>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  }

                  if (bKind === 'silk_waves') {
                    const c0 = hexToRgbaCss(cfg.colors[0], Math.min(1, 0.72 * cfg.intensity));
                    const c1 = hexToRgbaCss(cfg.colors[1], Math.min(1, 0.68 * cfg.intensity));
                    const c2 = hexToRgbaCss(cfg.colors[2], Math.min(1, 0.62 * cfg.intensity));
                    const [b1, b2, b3] =
                      cfg.position === 'bottom'
                        ? [56, 73, 90]
                        : cfg.position === 'top'
                        ? [10, 26, 43]
                        : cfg.position === 'center'
                        ? [32, 50, 68]
                        : cfg.position === 'both'
                        ? [14, 50, 86]
                        : [26, 54, 80];
                    const w1 = b1 + Math.sin(t * 0.9) * 7;
                    const w2 = b2 + Math.cos(t * 0.75 + 1.2) * 7;
                    const w3 = b3 + Math.sin(t * 0.65 + 2.4) * 5;
                    return (
                      <div
                        key={bg.id}
                        className="absolute inset-0 overflow-hidden"
                        style={{ ...animStyle, backgroundColor: cfg.baseColor }}
                      >
                        <div
                          className="absolute inset-0 pointer-events-none"
                          style={{
                            ...zoneStyle,
                            backgroundImage: `radial-gradient(ellipse 140% ${Math.round(18 + rBass * 10)}% at ${50 + Math.sin(t * 0.5) * 14}% ${w1}%, ${c0}, transparent 72%), radial-gradient(ellipse 135% ${Math.round(18 + rMid * 8)}% at ${48 - Math.cos(t * 0.45) * 14}% ${w2}%, ${c1}, transparent 72%), radial-gradient(ellipse 135% 18% at 52% ${w3}%, ${c2}, transparent 74%)`,
                            filter: 'blur(14px)',
                          }}
                        />
                      </div>
                    );
                  }

                  if (bKind === 'liquid_waves') {
                    const [b1, b2, b3] =
                      cfg.position === 'bottom'
                        ? [56, 73, 90]
                        : cfg.position === 'top'
                        ? [10, 26, 43]
                        : cfg.position === 'center'
                        ? [32, 50, 68]
                        : cfg.position === 'both'
                        ? [14, 50, 86]
                        : [26, 54, 80];
                    const y1 = b1 + Math.sin(t * 0.9) * 6;
                    const y2 = b2 + Math.cos(t * 0.75 + 1.2) * 6;
                    const y3 = b3 + Math.sin(t * 0.65 + 2.4) * 5;
                    const amp1 = 9 + rBass * 11;
                    const amp2 = 9 + rMid * 9;
                    const amp3 = 8 + rTreble * 9;
                    return (
                      <div
                        key={bg.id}
                        className="absolute inset-0 overflow-hidden"
                        style={{ ...animStyle, backgroundColor: cfg.baseColor }}
                      >
                        <div className="absolute inset-0 pointer-events-none" style={zoneStyle}>
                          <svg
                            viewBox="0 0 100 100"
                            preserveAspectRatio="none"
                            className="w-full h-full pointer-events-none"
                          >
                            <path
                              d={`M 0 ${y1} Q 25 ${y1 - amp1} 50 ${y1} T 100 ${y1}`}
                              fill="none"
                              stroke={cfg.colors[0]}
                              strokeWidth={2.4 + rBass * 2.5}
                              strokeOpacity={Math.min(1, 0.82 * cfg.intensity)}
                            />
                            <path
                              d={`M 0 ${y2} Q 25 ${y2 + amp2} 50 ${y2} T 100 ${y2}`}
                              fill="none"
                              stroke={cfg.colors[1]}
                              strokeWidth={2.2 + rMid * 2.2}
                              strokeOpacity={Math.min(1, 0.76 * cfg.intensity)}
                            />
                            <path
                              d={`M 0 ${y3} Q 25 ${y3 - amp3} 50 ${y3} T 100 ${y3}`}
                              fill="none"
                              stroke={cfg.colors[2]}
                              strokeWidth={2 + rTreble * 2}
                              strokeOpacity={Math.min(1, 0.7 * cfg.intensity)}
                            />
                          </svg>
                        </div>
                      </div>
                    );
                  }

                  // nebula_flow (compat)
                  const c0 = hexToRgbaCss(cfg.colors[0], Math.min(1, 0.84 * cfg.intensity));
                  const c1 = hexToRgbaCss(cfg.colors[1], Math.min(1, 0.80 * cfg.intensity));
                  const c2 = hexToRgbaCss(cfg.colors[2], Math.min(1, (0.58 + rBass * 0.28) * cfg.intensity));
                  const x1 = 32 + Math.sin(t * 0.55) * 18;
                  const y1 = 30 + Math.cos(t * 0.43) * 14;
                  const x2 = 68 + Math.cos(t * 0.48) * 16;
                  const y2 = 64 + Math.sin(t * 0.52) * 16;
                  const x3 = 50 + Math.sin(t * 0.72 + 1.5) * 14;
                  const y3 = 46 + Math.cos(t * 0.61 + 0.8) * 12;
                  return (
                    <div
                      key={bg.id}
                      className="absolute inset-0 overflow-hidden"
                      style={{ ...animStyle, backgroundColor: cfg.baseColor }}
                    >
                      <div
                        className="absolute inset-0 pointer-events-none"
                        style={{
                          ...zoneStyle,
                          backgroundImage: `radial-gradient(circle at ${x1}% ${y1}%, ${c0}, transparent ${Math.round(52 + rBass * 12)}%), radial-gradient(circle at ${x2}% ${y2}%, ${c1}, transparent ${Math.round(52 + rMid * 10)}%), radial-gradient(circle at ${x3}% ${y3}%, ${c2}, transparent 45%)`,
                          filter: 'blur(18px)',
                        }}
                      />
                    </div>
                  );
                }

                if (bgFile.includes('top_light')) {
                  const sx = isPlaying ? Math.sin(simTime * 0.52) * 20 : 0;
                  return (
                    <div
                      key={bg.id}
                      className="absolute inset-0 pointer-events-none"
                      style={{
                        ...animStyle,
                        background: `radial-gradient(ellipse 68% 46% at ${50 + sx}% 12%, ${simTrack.coverColors[0]}cc, transparent 74%), radial-gradient(ellipse 64% 44% at ${50 - sx}% 16%, ${project.look.accentColor}bb, transparent 76%)`,
                        filter: 'blur(20px)',
                      }}
                    />
                  );
                }

                if (bgFile.includes('acrylic_sheen')) {
                  const sweep = isPlaying ? Math.sin(simTime * 0.9) * 8 : 0;
                  return (
                    <div
                      key={bg.id}
                      className="absolute inset-0 pointer-events-none"
                      style={{
                        ...animStyle,
                        background: `linear-gradient(128deg, transparent ${Math.max(12, 34 + sweep)}%, rgba(255,255,255,0.22) ${Math.round(48 + sweep)}%, transparent ${Math.min(88, 64 + sweep)}%)`,
                      }}
                    />
                  );
                }

                const shift = isPlaying ? Math.sin(simTime * 0.7) * 18 : 0;
                return (
                  <div
                    key={bg.id}
                    className="absolute inset-0"
                    style={{
                      ...animStyle,
                      background: `radial-gradient(circle at ${50 + shift}% ${32 + audioEnergy.bass * 12}%, ${
                        project.look.accentColor
                      }75 0%, ${simTrack.coverColors[0]}cc 45%, #07080d 100%)`,
                    }}
                  />
                );
                };

                if (bgCode.trim()) {
                  return (
                    <AgslShaderLayer
                      key={bg.id}
                      shaderCode={bgCode}
                      width={frameWidth}
                      height={frameHeight}
                      time={isPlaying ? simTime : 1.25}
                      progress={simTime / Math.max(1, simTrack.duration)}
                      audioEnergy={audioEnergy}
                      playing={isPlaying}
                      playedColor={simTrack.coverColors[1] || project.look.accentColor}
                      remainingColor={simTrack.coverColors[2] || '#0B0D14'}
                      coverColor={simTrack.coverColors[0] || project.look.accentColor}
                      accentColor={project.look.accentColor}
                      containerStyle={animStyle}
                      renderFallback={renderShaderFallback}
                    />
                  );
                }

                return renderShaderFallback();
              }
              if (bg.type === 'tones') {
                const pct = Math.max(5, Math.min(95, (simTime / Math.max(1, simTrack.duration)) * 100));
                return (
                  <div
                    key={bg.id}
                    className="absolute inset-0"
                    style={{
                      ...animStyle,
                      background: `linear-gradient(180deg, ${simTrack.coverColors[1]}cc 0%, ${simTrack.coverColors[1]}aa ${pct}%, ${simTrack.coverColors[0]}ee ${Math.min(100, pct + 14)}%, #08090e 100%)`,
                    }}
                  />
                );
              }
              if (bg.type === 'coverBlur') {
                const blurPx = Math.max(4, (bg.blur ?? 40) * 0.45);
                return (
                  <div key={bg.id} className="absolute inset-0" style={animStyle}>
                    {simTrack.coverDataUrl ? (
                      <img
                        src={simTrack.coverDataUrl}
                        alt=""
                        className="absolute inset-0 w-full h-full object-cover scale-115"
                        style={{ filter: `blur(${blurPx}px)` }}
                      />
                    ) : (
                      <div
                        className="absolute inset-0 scale-110"
                        style={{
                          filter: `blur(${blurPx}px)`,
                          background: `linear-gradient(135deg, ${simTrack.coverColors[0]}, ${simTrack.coverColors[1]}, ${simTrack.coverColors[2]})`,
                        }}
                      />
                    )}
                    {(bg.dim ?? 0.25) > 0 && (
                      <div className="absolute inset-0 bg-black" style={{ opacity: bg.dim ?? 0.25 }} />
                    )}
                  </div>
                );
              }
              if (bg.type === 'blurredCover') {
                return (
                  <div key={bg.id} className="absolute inset-0 overflow-hidden" style={animStyle}>
                    {simTrack.coverDataUrl ? (
                      <img
                        src={simTrack.coverDataUrl}
                        alt=""
                        className="absolute inset-0 w-full h-full object-cover scale-115"
                        style={{ filter: 'blur(28px) saturate(1.1)' }}
                      />
                    ) : (
                      <div
                        className="absolute inset-0 scale-110"
                        style={{
                          filter: 'blur(28px)',
                          background: `linear-gradient(135deg, ${simTrack.coverColors[0]}, ${simTrack.coverColors[1]}, ${simTrack.coverColors[2]})`,
                        }}
                      />
                    )}
                  </div>
                );
              }
              // ambient
              const ambShift = isPlaying ? Math.sin(simTime * 0.45) * 12 : 0;
              return (
                <div
                  key={bg.id}
                  className="absolute inset-0 overflow-hidden"
                  style={animStyle}
                >
                  {simTrack.coverDataUrl && (
                    <img
                      src={simTrack.coverDataUrl}
                      alt=""
                      className="absolute inset-0 w-full h-full object-cover scale-115 opacity-55"
                      style={{ filter: 'blur(32px) saturate(1.25)' }}
                    />
                  )}
                  <div
                    className="absolute inset-0"
                    style={{
                      background: `radial-gradient(circle at ${30 + ambShift}% ${25 - ambShift * 0.6}%, ${simTrack.coverColors[1]}66, transparent 60%), radial-gradient(circle at ${75 - ambShift}% 70%, ${simTrack.coverColors[0]}aa, #08090e 85%)`,
                    }}
                  />
                </div>
              );
            })}
            {activeDim > 0 && (
              <div
                className="absolute inset-0 bg-black"
                style={{ opacity: activeDim }}
              />
            )}
          </div>

          {/* Optional alignment grid */}
          {showGrid && (
            <div
              className="absolute inset-0 pointer-events-none z-10 opacity-25"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(56,189,248,0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.35) 1px, transparent 1px)',
                backgroundSize: '24px 24px',
              }}
            />
          )}

          {/* Mochy Top Handle & Chevron MenuButton Safe Zone (Player mode) or Sheet Handle */}
          {canvasTargetKind === 'player' && project.playerHandle && (
            <div className="absolute top-3 left-1/2 -translate-x-1/2 w-10 h-1 rounded-full bg-white/35 pointer-events-none z-30" />
          )}
          {canvasTargetKind === 'player' && project.menuSide !== 'hidden' && (
            <div
              className={`absolute top-5 ${
                project.menuSide === 'start' ? 'left-5' : 'right-5'
              } w-8 h-8 rounded-full bg-white/12 flex items-center justify-center text-white/80 pointer-events-none z-30`}
            >
              <ChevronDown className="w-4 h-4" />
            </div>
          )}
          {canvasTargetKind === 'sheet' &&
            activeSheetMeta &&
            (activeSheetMeta.look === 'mochy' || activeSheetMeta.handle) && (
              <div className="absolute top-2.5 left-1/2 -translate-x-1/2 w-10 h-1 rounded-full bg-white/40 pointer-events-none z-30" />
            )}

          {/* 2. Render Layers & Interactive Scroll Containers in Z-Order */}
          {(() => {
            const findOutermostScrollGroup = (layer: LayerNode): LayerGroup | null => {
              let topScroll: LayerGroup | null = null;
              let cur = layer.parentGroupId;
              const seen = new Set<string>();
              while (cur && !seen.has(cur)) {
                seen.add(cur);
                const g = groupMap.get(cur);
                if (!g) break;
                if (g.layoutMode === 'scroll' && resolveGroupChain(g.id).visible) {
                  topScroll = g;
                }
                cur = g.parentGroupId;
              }
              return topScroll;
            };

            const scrollGroupBuckets = new Map<string, { group: LayerGroup; layers: LayerNode[] }>();
            for (const layer of activeLayers) {
              if (!isLayerEffectiveVisible(layer)) continue;
              const scrollGrp = findOutermostScrollGroup(layer);
              if (!scrollGrp) continue;
              const bucket = scrollGroupBuckets.get(scrollGrp.id);
              if (bucket) {
                bucket.layers.push(layer);
              } else {
                scrollGroupBuckets.set(scrollGrp.id, { group: scrollGrp, layers: [layer] });
              }
            }

            const renderSingleLayer = (
              layer: LayerNode,
              offsetX = 0,
              offsetY = 0
            ): React.ReactNode => {
              if (!isLayerEffectiveVisible(layer)) return null;
              const isDroppedByParser = editorAnalysis.droppedLayerIds.has(layer.id);
              if (liveMode && isDroppedByParser) return null;

              const effectiveLocked = isLayerEffectiveLocked(layer);
              const groupOpacity = getLayerGroupOpacity(layer);
              const clamps = editorAnalysis.effectiveClamps[layer.id];
              const effOpacity = clamps ? clamps.opacity : layer.opacity;
              const effScale = clamps ? clamps.scale : layer.scale;
              const effRotate = clamps ? clamps.rotate : layer.rotate;
              const layerDiags = editorAnalysis.layerDiagnostics[layer.id] || [];

              const condOk = evaluateMochyWhen(layer.when, {
                isPlaying,
                isLiked,
                isShuffle,
                isRepeat,
                isDarkTheme,
                hasLyrics,
                isLandscape,
                isSinging,
                isLossless: isTrackLossless,
                project,
                simSettings,
              });
              if (liveMode && !condOk) return null;

              const anim = getAnimTransform(layer);
              const isPrimarySelected = !liveMode && layer.id === selectedLayerId;
              const isMultiSelected = !liveMode && selectedLayerIds.includes(layer.id);

              const enterKeyMap: Record<string, string> = {
                fade: 'mochyEnterFade',
                rise: 'mochyEnterRise',
                drop: 'mochyEnterDrop',
                zoom: 'mochyEnterZoom',
                slideStart: 'mochyEnterSlideStart',
                slideEnd: 'mochyEnterSlideEnd',
                discEnter: 'mochyEnterDiscEnter',
                glassEnter: 'mochyEnterGlassEnter',
                textSlide: 'mochyEnterTextSlide',
                badgePop: 'mochyEnterBadgePop',
                sideL: 'mochyEnterSideL',
                sideR: 'mochyEnterSideR',
                webopen: 'mochyEnterWebopen',
                slideUp: 'mochyEnterSlideUp',
              };
              const enterEasingMap: Record<string, string> = {
                linear: 'linear',
                smooth: 'cubic-bezier(0.2, 0.9, 0.2, 1)',
                easeIn: 'cubic-bezier(0.4, 0, 1, 1)',
                easeOut: 'cubic-bezier(0, 0, 0.2, 1)',
                easeInOut: 'cubic-bezier(0.4, 0, 0.2, 1)',
                back: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
                bounce: 'cubic-bezier(0.22, 1.4, 0.36, 1)',
                elastic: 'cubic-bezier(0.18, 1.65, 0.32, 1)',
              };
              const enterType = layer.enter || (layer.enterOnSong ? 'fade' : '');
              const playSongTransition =
                songSwitchTick > 0 &&
                Boolean(layer.enterOnSong || (testSongTransitionToken > 0 && enterType));
              const enterAnimStyle: React.CSSProperties | undefined =
                playSongTransition && enterType
                  ? {
                      animation: `${enterKeyMap[enterType] || 'mochyEnterFade'} ${
                        layer.enterDuration ?? 450
                      }ms ${enterEasingMap[layer.enterEasing || 'smooth'] || 'ease-out'} ${
                        layer.enterDelay ?? 0
                      }ms 1 both`,
                    }
                  : undefined;

              const totalRx = (layer.rotateX ?? 0) + anim.dRotX;
              const totalRy = (layer.rotateY ?? 0) + anim.dRotY;
              const isBakedStaticRasterPreview =
                layer.type === 'raster' &&
                Boolean(layer.rasterDataUrl) &&
                !/^data:image\/gif/i.test(layer.rasterDataUrl || '') &&
                !/^\{[a-zA-Z0-9_]+\}$/.test((layer.assetFilename || '').trim()) &&
                Math.abs(layer.rotateX ?? 0) <= 45 &&
                Math.abs(layer.rotateY ?? 0) <= 45;
              // Mochy SkinAnimator.kt hardcodes cameraDistance = 14f * density (≈ 14 * 72 = 1008 dp in Android Camera coords)
              const previewPerspective = isBakedStaticRasterPreview
                ? Math.round(layer.perspective ?? 800)
                : 1008;
              const perspPrefix =
                Math.abs(totalRx) >= 0.2 || Math.abs(totalRy) >= 0.2
                  ? `perspective(${previewPerspective}px) rotateX(${totalRx.toFixed(
                      1
                    )}deg) rotateY(${totalRy.toFixed(1)}deg) `
                  : '';
              const totalScaleX = effScale * anim.dScale * anim.dScaleX * (layer.flipH ? -1 : 1);
              const totalScaleY = effScale * anim.dScale * anim.dScaleY * (layer.flipV ? -1 : 1);

              const isInteractiveBoxOrRaster =
                (layer.type === 'box' || layer.type === 'raster' || layer.type === 'artist') &&
                Boolean(layer.props.callerType);
              const nonBtnBurstTs =
                layer.type !== 'button' && isInteractiveBoxOrRaster ? buttonBurstMap[layer.id] : undefined;
              const nonBtnClickStyle: React.CSSProperties | undefined =
                nonBtnBurstTs && layer.clickAnimation && layer.clickAnimation !== 'none'
                  ? ({
                      animation: `${MOCHY_CLICK_ANIM_MAP[layer.clickAnimation] || 'mochyClickPop'} ${
                        layer.clickDuration ?? 420
                      }ms ${MOCHY_EASING_CSS_MAP[layer.clickEasing || 'back'] || 'ease-out'} 1`,
                      '--mochy-click-scale': String(layer.clickScale ?? 1.2),
                    } as React.CSSProperties)
                  : undefined;

              return (
                <div
                  key={layer.id}
                  onPointerDown={(e) => startLayerDrag(e, layer)}
                  onClick={
                    liveMode && isInteractiveBoxOrRaster
                      ? (e) => {
                          e.stopPropagation();
                          if (layer.clickAnimation && layer.clickAnimation !== 'none') {
                            triggerButtonBurst(layer.id, layer.clickDuration ?? 420);
                          }
                          const caller = layer.props.callerType || 'action';
                          const action = layer.props.action || '';
                          if (caller === 'action') {
                            if (action === 'previous' || action === 'prev') onPrevTrack();
                            else if (action === 'next') onNextTrack();
                            else if (action === 'playPause') onTogglePlay();
                            else if (action === 'like') onToggleLike();
                            else if (action === 'shuffle') onToggleShuffle?.();
                            else if (action === 'repeat') onToggleRepeat?.();
                            else if (action === 'artist') {
                              triggerSimFeedback(`Abriendo artista: ${simTrack.artist}`);
                            } else if (action) {
                              triggerSimFeedback(`Acción Mochy: ${action}`);
                            }
                          } else if (caller === 'route' && layer.props.route === 'history') {
                            if (onSelectPrevHeard) onSelectPrevHeard();
                            else onPrevTrack();
                          } else if (caller === 'route' && layer.props.route) {
                            triggerSimFeedback(`Ruta: ${layer.props.route}`);
                          }
                        }
                      : undefined
                  }
                  style={{
                    position: 'absolute',
                    left: `${layer.x - offsetX + anim.dx}px`,
                    top: `${layer.y - offsetY + anim.dy}px`,
                    width: `${layer.width}px`,
                    height: `${layer.height}px`,
                    opacity: effOpacity * groupOpacity * anim.dOp * (condOk ? 1 : 0.28),
                    transition:
                      layer.stateTransition === 'instant'
                        ? undefined
                        : 'opacity 260ms ease',
                    mixBlendMode: 'normal',
                    transformOrigin: `${layer.originX * 100}% ${layer.originY * 100}%`,
                    transform: `${perspPrefix}rotate(${(effRotate + anim.dRot).toFixed(1)}deg) scale(${totalScaleX.toFixed(
                      3
                    )}, ${totalScaleY.toFixed(3)})`,
                    cursor: liveMode && isInteractiveBoxOrRaster
                      ? 'pointer'
                      : !liveMode && activeTool === 'move'
                      ? effectiveLocked
                        ? 'not-allowed'
                        : 'move'
                      : undefined,
                    pointerEvents:
                      !liveMode && (activeTool !== 'move' || effectiveLocked) ? 'none' : 'auto',
                  }}
                  className="z-20"
                >
                  <div
                    key={playSongTransition ? `song-${songSwitchTick}` : 'static'}
                    className="w-full h-full"
                    style={enterAnimStyle}
                  >
                    {layer.type !== 'button' && nonBtnClickStyle ? (
                      <div
                        key={`burst-${nonBtnBurstTs}`}
                        className="w-full h-full"
                        style={nonBtnClickStyle}
                      >
                        {renderMochyBlock(layer)}
                      </div>
                    ) : (
                      renderMochyBlock(layer)
                    )}
                  </div>

                  {/* Dropped by Android parser indicator (Edit mode only) */}
                  {!liveMode && isDroppedByParser && (
                    <div
                      className="absolute -top-2 -right-2 px-1 py-0.5 rounded bg-rose-600 text-white text-[9px] font-medium flex items-center gap-0.5 shadow pointer-events-none z-30"
                      title={layerDiags.map((d) => d.message).join(' · ')}
                    >
                      <AlertTriangle className="w-2.5 h-2.5" />
                      <span>Android omite</span>
                    </div>
                  )}

                  {/* Multi-selection secondary outline */}
                  {!isPrimarySelected && isMultiSelected && (
                    <div className="absolute -inset-0.5 border border-dashed border-sky-400/85 pointer-events-none" />
                  )}

                  {/* Primary Selection Transform Bounding Box & Handles */}
                  {isPrimarySelected && (
                    <div className="absolute -inset-0.5 border border-sky-400 pointer-events-none">
                      {!effectiveLocked && (
                        <>
                          {/* Rotate knob (expanded invisible touch target on mobile) */}
                          <div
                            onPointerDown={(e) => startRotate(e, layer)}
                            className="absolute -top-7 left-1/2 -translate-x-1/2 w-4 h-4 md:w-3.5 md:h-3.5 rounded-full bg-sky-400 border border-[#0B0D11] cursor-grab pointer-events-auto before:content-[''] before:absolute before:-inset-3.5 md:before:-inset-1"
                            title="Rotar capa"
                          />
                          <div className="absolute -top-3.5 md:-top-3 left-1/2 -translate-x-1/2 w-px h-3.5 md:h-3 bg-sky-400" />
                          {/* 8 resize handles (expanded invisible touch targets on mobile) */}
                          {['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'].map((h) => {
                            const pos: Record<string, string> = {
                              nw: '-top-1.5 -left-1.5 md:-top-1 md:-left-1 cursor-nwse-resize',
                              n: '-top-1.5 left-1/2 -translate-x-1/2 md:-top-1 cursor-ns-resize',
                              ne: '-top-1.5 -right-1.5 md:-top-1 md:-right-1 cursor-nesw-resize',
                              e: 'top-1/2 -translate-y-1/2 -right-1.5 md:-right-1 cursor-ew-resize',
                              se: '-bottom-1.5 -right-1.5 md:-bottom-1 md:-right-1 cursor-nwse-resize',
                              s: '-bottom-1.5 left-1/2 -translate-x-1/2 md:-bottom-1 cursor-ns-resize',
                              sw: '-bottom-1.5 -left-1.5 md:-bottom-1 md:-left-1 cursor-nesw-resize',
                              w: 'top-1/2 -translate-y-1/2 -left-1.5 md:-left-1 cursor-ew-resize',
                            };
                            return (
                              <div
                                key={h}
                                onPointerDown={(e) => startResize(e, layer, h)}
                                className={`absolute w-3.5 h-3.5 md:w-2.5 md:h-2.5 bg-white border border-sky-500 rounded-[2px] md:rounded-[1px] pointer-events-auto before:content-[''] before:absolute before:-inset-3 md:before:-inset-1 ${pos[h]}`}
                              />
                            );
                          })}
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            };

            const renderedScrollIds = new Set<string>();
            const nodes: React.ReactNode[] = [];

            for (const layer of activeLayers) {
              if (!isLayerEffectiveVisible(layer)) continue;
              const scrollGrp = findOutermostScrollGroup(layer);
              if (scrollGrp) {
                if (renderedScrollIds.has(scrollGrp.id)) continue;
                renderedScrollIds.add(scrollGrp.id);
                const bucket = scrollGroupBuckets.get(scrollGrp.id);
                if (!bucket || bucket.layers.length === 0) continue;

                const visibleChildren = bucket.layers.filter((child) => {
                  if (liveMode && editorAnalysis.droppedLayerIds.has(child.id)) return false;
                  if (liveMode) {
                    return evaluateMochyWhen(child.when, {
                      isPlaying,
                      isLiked,
                      isShuffle,
                      isRepeat,
                      isDarkTheme,
                      hasLyrics,
                      isLandscape,
                      isSinging,
                      isLossless: isTrackLossless,
                      project,
                      simSettings,
                    });
                  }
                  return true;
                });
                if (visibleChildren.length === 0) continue;

                let minX = Infinity;
                let minY = Infinity;
                let maxX = -Infinity;
                let maxY = -Infinity;
                for (const c of visibleChildren) {
                  minX = Math.min(minX, c.x);
                  minY = Math.min(minY, c.y);
                  maxX = Math.max(maxX, c.x + c.width);
                  maxY = Math.max(maxY, c.y + c.height);
                }
                const isHorizontal = scrollGrp.scrollDirection === 'row';
                const boxX = minX;
                const boxY = minY;
                const contentW = Math.max(40, maxX - minX);
                const contentH = Math.max(40, maxY - minY);
                const boxW = isHorizontal
                  ? Math.min(contentW, Math.max(80, frameWidth - Math.max(0, boxX) - 16))
                  : contentW;
                const boxH =
                  scrollGrp.height !== undefined
                    ? Math.max(40, Math.min(1200, scrollGrp.height))
                    : contentH;

                nodes.push(
                  <div
                    key={`scroll-grp-${scrollGrp.id}`}
                    data-mochy-scroll-box="true"
                    data-mochy-scroll-dir={isHorizontal ? 'row' : 'column'}
                    style={{
                      position: 'absolute',
                      left: `${boxX}px`,
                      top: `${boxY}px`,
                      width: `${boxW}px`,
                      height: `${boxH}px`,
                      opacity: scrollGrp.opacity ?? 1,
                    }}
                    className={`z-20 no-scrollbar ${
                      isHorizontal
                        ? 'overflow-x-auto overflow-y-hidden'
                        : 'overflow-y-auto overflow-x-hidden'
                    } ${
                      !liveMode
                        ? 'outline outline-1 outline-dashed outline-sky-400/60 bg-sky-500/[0.04]'
                        : ''
                    }`}
                  >
                    {!liveMode && (
                      <div className="sticky top-0 left-0 z-30 pointer-events-none flex justify-start">
                        <span className="px-1.5 py-0.5 rounded-br bg-sky-600/80 text-[9px] font-mono text-white">
                          {isHorizontal ? 'scroll · H' : 'scroll · V'} · {boxH}dp
                        </span>
                      </div>
                    )}
                    <div
                      className="relative"
                      style={{
                        width: `${contentW}px`,
                        height: `${contentH}px`,
                      }}
                    >
                      {bucket.layers.map((child) => renderSingleLayer(child, boxX, boxY))}
                    </div>
                  </div>
                );
                continue;
              }
              nodes.push(renderSingleLayer(layer, 0, 0));
            }

            if (!liveMode) {
              for (const g of activeGroups) {
                if (
                  g.layoutMode === 'scroll' &&
                  !renderedScrollIds.has(g.id) &&
                  resolveGroupChain(g.id).visible
                ) {
                  const boxH = g.height !== undefined ? Math.max(40, Math.min(1200, g.height)) : 220;
                  nodes.push(
                    <div
                      key={`scroll-empty-${g.id}`}
                      style={{
                        position: 'absolute',
                        left: '24px',
                        top: '360px',
                        width: `${Math.max(120, frameWidth - 48)}px`,
                        height: `${boxH}px`,
                      }}
                      className="z-10 pointer-events-none border border-dashed border-sky-400/60 bg-sky-500/[0.06] rounded-xl flex flex-col items-center justify-center p-3 text-center"
                    >
                      <span className="text-[11px] font-semibold text-sky-200">
                        {g.name} ({g.scrollDirection === 'row' ? 'Horizontal' : 'Vertical'})
                      </span>
                      <span className="text-[10px] text-sky-300/80 mt-0.5">
                        Arrastra capas dentro de esta carpeta en Capas para activar el scroll
                      </span>
                    </div>
                  );
                }
              }
            }

            return nodes;
          })()}

          {/* 3. Smart Alignment Snap Lines */}
          {snapLines.x !== null && (
            <div
              className="absolute top-0 bottom-0 w-px bg-sky-400 pointer-events-none z-40"
              style={{ left: `${snapLines.x}px` }}
            />
          )}
          {snapLines.y !== null && (
            <div
              className="absolute left-0 right-0 h-px bg-sky-400 pointer-events-none z-40"
              style={{ top: `${snapLines.y}px` }}
            />
          )}

          {/* 4. Optional Simulated Bottom Nav Bar Overlay */}
          {showNavBarOverlay && project.bar.enabled && (
            <div
              className="absolute bottom-4 left-0 right-0 flex justify-center pointer-events-none z-40"
              style={{ paddingLeft: `${project.bar.side}px`, paddingRight: `${project.bar.side}px` }}
            >
              <div
                className="w-full flex items-center justify-around px-3 border border-white/15 shadow-2xl"
                style={{
                  height: `${project.bar.height}px`,
                  borderRadius: `${project.bar.corner}px`,
                  backgroundColor: project.bar.fill
                    ? resolveMochyColor(project.bar.fill, project, simTrack, simSettings, isDarkTheme)
                    : 'rgba(18, 20, 30, 0.78)',
                  backdropFilter: project.bar.glass ? 'blur(18px)' : undefined,
                }}
              >
                {project.bar.tabs.map((tab, i) => (
                  <div
                    key={i}
                    className="flex flex-col items-center justify-center px-2.5 py-1 rounded-full text-[11px] font-medium"
                    style={{
                      color:
                        i === 0
                          ? resolveMochyColor(project.look.accentColor, project, simTrack, simSettings, isDarkTheme)
                          : resolveMochyColor(project.bar.inactiveColor, project, simTrack, simSettings, isDarkTheme),
                      backgroundColor:
                        i === 0 && project.bar.indicatorType === 'pill'
                          ? resolveMochyColor(project.bar.indicatorColor, project, simTrack, simSettings, isDarkTheme)
                          : undefined,
                    }}
                  >
                    <span>{tab.label}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 5. Live Simulator Interactive Action Feedback Pill */}
          {liveMode && simFeedbackMsg && (
            <div className="absolute top-9 left-1/2 -translate-x-1/2 z-50 px-3 py-1 rounded-[3px] bg-[#161922]/92 border border-sky-400/50 text-[11px] font-medium text-sky-100 shadow-lg pointer-events-none whitespace-nowrap backdrop-blur-md">
              {simFeedbackMsg}
            </div>
          )}

          {/* 6. Drag & Drop Overlay */}
          {isDraggingFile && (
            <div className="absolute inset-0 bg-sky-950/80 backdrop-blur-sm border-2 border-dashed border-sky-400 rounded-[36px] z-50 flex flex-col items-center justify-center p-6 text-center pointer-events-none">
              <div className="text-sm font-semibold text-white">Suelta tus archivos en el lienzo</div>
              <div className="text-[11px] text-sky-200 mt-1.5 leading-relaxed">
                Imágenes: PNG · WebP · JPG · GIF
                <br />
                Recursos Mochy: TTF / OTF · AGSL / SKSL
              </div>
            </div>
          )}
        </div>
  );

  if (embeddedPreview) {
    const scaledW = Math.round(frameWidth * zoom);
    const scaledH = Math.round(frameHeight * zoom);
    return (
      <div
        style={{ width: `${scaledW}px`, height: `${scaledH}px` }}
        className="relative overflow-hidden rounded-[30px] border border-[#525252] shadow-2xl shrink-0 select-none"
      >
        <div
          style={{
            width: `${frameWidth}px`,
            height: `${frameHeight}px`,
            transform: `scale(${zoom})`,
            transformOrigin: 'top left',
          }}
        >
          {phoneFrame}
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="flex-1 relative overflow-hidden bg-[var(--studio-well)] flex items-center justify-center select-none touch-none"
      style={{
        touchAction: 'none',
        cursor:
          spacePanning || activeTool === 'hand'
            ? 'grab'
            : activeTool === 'zoom'
            ? 'zoom-in'
            : activeTool === 'cover' ||
              activeTool === 'box' ||
              activeTool === 'shape' ||
              activeTool === 'path' ||
              activeTool === 'text' ||
              activeTool === 'button' ||
              activeTool === 'visualizer' ||
              activeTool === 'blur'
            ? 'crosshair'
            : activeTool === 'eyedropper'
            ? 'copy'
            : 'default',
      }}
      onPointerDownCapture={(e) => {
        if (e.pointerType === 'touch') {
          touchPointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (touchPointersRef.current.size >= 2) {
            e.preventDefault();
            e.stopPropagation();
            dragStateRef.current = {
              mode: 'none',
              startClientX: 0,
              startClientY: 0,
              startLocalX: 0,
              startLocalY: 0,
            };
            const pts = Array.from(touchPointersRef.current.values());
            const p1 = pts[0];
            const p2 = pts[1];
            pinchGestureRef.current = {
              startDist: Math.hypot(p2.x - p1.x, p2.y - p1.y),
              startZoom: zoomRef.current,
              startMidX: (p1.x + p2.x) / 2,
              startMidY: (p1.y + p2.y) / 2,
              startPanX: panRef.current.x,
              startPanY: panRef.current.y,
            };
            return;
          }
        }
        if (spacePanning || e.button === 1) {
          e.preventDefault();
          e.stopPropagation();
          dragStateRef.current = {
            mode: 'pan',
            startClientX: e.clientX,
            startClientY: e.clientY,
            startLocalX: 0,
            startLocalY: 0,
            origPan: { ...pan },
          };
        }
      }}
      onPointerDown={(e) => {
        if (e.pointerType === 'touch' && e.target === containerRef.current && touchPointersRef.current.size === 1) {
          const now = Date.now();
          const prev = lastEmptyTapRef.current;
          const dist = Math.hypot(e.clientX - prev.x, e.clientY - prev.y);
          if (now - prev.ts < 320 && dist < 28) {
            lastEmptyTapRef.current = { ts: 0, x: 0, y: 0 };
            setPan({ x: 0, y: 0 });
            const isAtFit = Math.abs(zoomRef.current - computedFitZoom) < 0.05;
            onChangeZoom(isAtFit ? 1 : computedFitZoom);
            return;
          }
          lastEmptyTapRef.current = { ts: now, x: e.clientX, y: e.clientY };
        }
        if (activeTool === 'hand' || spacePanning || e.button === 1) {
          e.preventDefault();
          dragStateRef.current = {
            mode: 'pan',
            startClientX: e.clientX,
            startClientY: e.clientY,
            startLocalX: 0,
            startLocalY: 0,
            origPan: { ...pan },
          };
        }
      }}
      onDoubleClick={(e) => {
        if (e.target === containerRef.current) {
          setPan({ x: 0, y: 0 });
          onChangeZoom(computedFitZoom);
        }
      }}
      onDragOver={(e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
        if (!isDraggingFile) setIsDraggingFile(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
          setIsDraggingFile(false);
        }
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDraggingFile(false);
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
          const pt = clientToPhoneCoords(e.clientX, e.clientY);
          const clampedX = Math.max(0, Math.min(frameWidth - 40, Math.round(pt.x)));
          const clampedY = Math.max(0, Math.min(frameHeight - 40, Math.round(pt.y)));
          onDropFiles(e.dataTransfer.files, clampedX, clampedY);
        }
      }}
    >
      {/* Subtle studio dot grid backdrop */}
      <div
        className="absolute inset-0 pointer-events-none opacity-35"
        style={{
          backgroundImage: 'radial-gradient(#424242 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      />

      {/* Scaled & Panned Phone Viewport */}
      <div
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transformOrigin: 'center center',
        }}
        className="relative"
      >
        {/* Dimension label above phone */}
        <div className="flex items-center justify-between mb-2 px-1 text-[11px] font-mono text-slate-400 gap-2">
          <span className="flex items-center gap-1.5 min-w-0">
            <span className="truncate">{project.playerName || project.name}</span>
            {pageLabel && (
              <span className="px-1.5 py-0.5 rounded bg-[#2680EB]/25 border border-[#2680EB]/50 text-[#8EC5FF] text-[10px] shrink-0">
                {pageLabel}
              </span>
            )}
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            <span>
              {frameWidth} × {frameHeight} dp · {Math.round(zoom * 100)}%
            </span>
            {(pan.x !== 0 || pan.y !== 0 || Math.abs(zoom - computedFitZoom) > 0.03) && (
              <button
                type="button"
                onClick={() => {
                  setPan({ x: 0, y: 0 });
                  onChangeZoom(computedFitZoom);
                }}
                className="px-1.5 py-0.5 rounded bg-[#383838] hover:bg-[#4A4A4A] text-[10px] text-slate-200 border border-[#525252]"
                title={`Ajustar vista al espacio disponible (${Math.round(computedFitZoom * 100)}%)`}
              >
                Encajar
              </button>
            )}
          </div>
        </div>

        {/* Horizontal editing helper bar (outside overflow-hidden so off-screen layers are actionable) */}
        {isLandscape && !liveMode && !embeddedPreview && (() => {
          const offscreenLayers = activeLayers.filter((l) => {
            if (!l.visible || l.when.trim() === '!@landscape') return false;
            const ls = getLandscapeState(l);
            const vx = l.x + (ls?.x ?? 0);
            const vy = l.y + (ls?.y ?? 0);
            return vx + l.width <= 10 || vy + l.height <= 10 || vx >= frameWidth - 10 || vy >= frameHeight - 10;
          });
          const hasAnyLandscapeState = activeLayers.some((l) => Boolean(getLandscapeState(l)));
          const selectedOffscreen =
            selectedLayer && offscreenLayers.some((l) => l.id === selectedLayer.id)
              ? selectedLayer
              : null;

          const applyAutoLandscape = () => {
            const plan = computeAutoLandscapePlan(activeLayers, baseW, baseH, frameWidth, frameHeight);
            if (plan.size === 0) return;
            for (const l of activeLayers) {
              const offset = plan.get(l.id);
              if (!offset) continue;
              const nextStates = upsertLandscapeState(l, offset.x, offset.y);
              onUpdateLayer(l.id, { states: nextStates }, undefined, true);
            }
            window.setTimeout(() => onCommitLayerHistory('Acomodar vista horizontal (@landscape)'), 0);
          };

          const bringSelectedIntoView = () => {
            if (!selectedOffscreen) return;
            const targetX = Math.round((frameWidth - selectedOffscreen.width) / 2);
            const targetY = Math.round((frameHeight - selectedOffscreen.height) / 2);
            const nextStates = upsertLandscapeState(
              selectedOffscreen,
              targetX - selectedOffscreen.x,
              targetY - selectedOffscreen.y
            );
            onUpdateLayer(selectedOffscreen.id, { states: nextStates }, 'Traer capa a horizontal');
          };

          const resetAllLandscape = () => {
            let changed = false;
            for (const l of activeLayers) {
              if (!getLandscapeState(l)) continue;
              changed = true;
              onUpdateLayer(l.id, { states: removeLandscapeState(l) }, undefined, true);
            }
            if (changed) {
              window.setTimeout(() => onCommitLayerHistory('Restablecer vista horizontal (@landscape)'), 0);
            }
          };

          return (
            <div className="mb-2 px-2 py-1.5 rounded-[3px] bg-[#242C36]/95 border border-[#3E587A] flex items-center justify-between gap-2 text-[10.5px] text-[#DCE8F8]">
              <div className="flex items-center gap-1.5 min-w-0">
                <LayoutGrid className="w-3.5 h-3.5 text-[#7BB8FF] shrink-0" />
                <span className="truncate">
                  {offscreenLayers.length > 0 ? (
                    <>
                      <strong className="text-[#F6C873]">{offscreenLayers.length} capa{offscreenLayers.length === 1 ? '' : 's'}</strong> fuera del área horizontal
                    </>
                  ) : (
                    <>Modo horizontal · arrastra sin mover vertical</>
                  )}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {selectedOffscreen && (
                  <button
                    type="button"
                    onClick={bringSelectedIntoView}
                    title={`Traer "${selectedOffscreen.name}" dentro de la vista horizontal`}
                    className="px-2 py-0.5 rounded-[2px] bg-[#364A63] hover:bg-[#425A78] border border-[#5B7BA1] text-[10px] font-medium text-white whitespace-nowrap"
                  >
                    Traer "{selectedOffscreen.name.slice(0, 14)}"
                  </button>
                )}
                <button
                  type="button"
                  onClick={applyAutoLandscape}
                  title="Crea ajustes @landscape en Mochy para que todo quepa en horizontal sin romper la vista vertical"
                  className="px-2 py-0.5 rounded-[2px] bg-[#2680EB] hover:bg-[#1E6FD4] text-[10px] font-medium text-white whitespace-nowrap"
                >
                  Acomodar todo
                </button>
                {hasAnyLandscapeState && (
                  <button
                    type="button"
                    onClick={resetAllLandscape}
                    title="Quitar los ajustes @landscape de todas las capas"
                    className="p-1 rounded-[2px] bg-[#333333] hover:bg-[#454545] border border-[#4A4A4A] text-[#CFCFCF] hover:text-white"
                  >
                    <RotateCcw className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          );
        })()}

        {/* Phone Body Frame */}
        {phoneFrame}
      </div>

      {/* Right-click desktop context menu & mobile long-press / toolbar bottom sheet */}
      {layerContextMenu && !liveMode && !embeddedPreview && (() => {
        const ctxLayer =
          activeLayers.find((l) => l.id === layerContextMenu.targetLayerId) ||
          layerContextMenu.layers[0];
        if (!ctxLayer) return null;
        const isLocked = isLayerEffectiveLocked(ctxLayer);
        const normRot = (deg: number) => {
          let r = Math.round(deg) % 360;
          if (r > 180) r -= 360;
          if (r <= -180) r += 360;
          return r;
        };
        const hasAnyTransform =
          Math.abs(ctxLayer.rotate || 0) >= 0.5 ||
          Math.abs(ctxLayer.rotateX || 0) >= 0.5 ||
          Math.abs(ctxLayer.rotateY || 0) >= 0.5 ||
          Boolean(ctxLayer.flipH) ||
          Boolean(ctxLayer.flipV) ||
          Math.abs((ctxLayer.scale ?? 1) - 1) >= 0.01;
        const closeCtx = () => setLayerContextMenu(null);
        const useMobileSheet =
          isMobileViewport || Boolean(layerContextMenu.isTouch) || window.innerWidth < 768;

        const doRotate = (delta: number) => {
          if (isLocked) return;
          onUpdateLayer(
            ctxLayer.id,
            { rotate: normRot((ctxLayer.rotate || 0) + delta) },
            `Rotar ${delta > 0 ? '+' : ''}${delta}°`
          );
          closeCtx();
        };
        const doFlipH = () => {
          if (isLocked) return;
          onUpdateLayer(
            ctxLayer.id,
            { flipH: !ctxLayer.flipH },
            !ctxLayer.flipH ? 'Voltear horizontal' : 'Quitar volteo horizontal'
          );
          closeCtx();
        };
        const doFlipV = () => {
          if (isLocked) return;
          onUpdateLayer(
            ctxLayer.id,
            { flipV: !ctxLayer.flipV },
            !ctxLayer.flipV ? 'Voltear vertical' : 'Quitar volteo vertical'
          );
          closeCtx();
        };
        const doResetTransform = () => {
          if (isLocked) return;
          onUpdateLayer(
            ctxLayer.id,
            { rotate: 0, rotateX: 0, rotateY: 0, scale: 1, flipH: false, flipV: false },
            'Restablecer transformación'
          );
          closeCtx();
        };
        const alignButtons = [
          { mode: 'left' as const, label: 'Izquierda', icon: AlignStartVertical },
          { mode: 'centerH' as const, label: 'Centro H', icon: AlignCenterVertical },
          { mode: 'right' as const, label: 'Derecha', icon: AlignEndVertical },
          { mode: 'top' as const, label: 'Arriba', icon: AlignStartHorizontal },
          { mode: 'centerV' as const, label: 'Centro V', icon: AlignCenterHorizontal },
          { mode: 'bottom' as const, label: 'Abajo', icon: AlignEndHorizontal },
        ];

        if (useMobileSheet) {
          return (
            <div
              className="fixed inset-0 z-[140] flex flex-col justify-end bg-black/55 backdrop-blur-[1px]"
              onPointerDown={(e) => {
                e.stopPropagation();
                closeCtx();
              }}
            >
              <div
                onPointerDown={(e) => e.stopPropagation()}
                className="w-full max-h-[82dvh] overflow-y-auto rounded-t-2xl bg-[#242424] border-t border-[#4A4A4A] shadow-2xl pb-[max(1rem,env(safe-area-inset-bottom))]"
              >
                <div className="flex justify-center pt-2.5 pb-1">
                  <div className="w-10 h-1 rounded-full bg-white/25" />
                </div>

                {/* Sheet header */}
                <div className="px-4 py-2 border-b border-white/10 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white truncate flex items-center gap-1.5">
                      {isLocked && <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                      <span className="truncate">{ctxLayer.name}</span>
                    </div>
                    <div className="text-[10px] font-mono text-[#9E9E9E]">
                      {ctxLayer.type} · {Math.round(ctxLayer.width)}×{Math.round(ctxLayer.height)} dp
                      {ctxLayer.rotate ? ` · ${ctxLayer.rotate}°` : ''}
                      {ctxLayer.flipH ? ' · ⇄' : ''}
                      {ctxLayer.flipV ? ' · ⇅' : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={closeCtx}
                    aria-label="Cerrar menú"
                    className="w-9 h-9 rounded-full bg-white/10 text-[#E0E0E0] flex items-center justify-center shrink-0 active:bg-white/20"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-3.5 space-y-3.5 text-xs">
                  {/* Transformar grid */}
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-[#9A9A9A] px-0.5">
                      Transformar
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={isLocked}
                        onClick={doFlipH}
                        className={`min-h-[44px] px-3 rounded-lg border flex items-center justify-between gap-2 font-medium disabled:opacity-40 ${
                          ctxLayer.flipH
                            ? 'bg-[#2680EB]/25 border-[#4CA0FF] text-white'
                            : 'bg-[#303030] border-[#454545] text-[#ECECEC] active:bg-[#3F3F3F]'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <FlipHorizontal2 className="w-4 h-4 text-[#60A5FA]" />
                          <span>Voltear H</span>
                        </span>
                        {ctxLayer.flipH && <Check className="w-3.5 h-3.5 text-[#60A5FA]" />}
                      </button>
                      <button
                        type="button"
                        disabled={isLocked}
                        onClick={doFlipV}
                        className={`min-h-[44px] px-3 rounded-lg border flex items-center justify-between gap-2 font-medium disabled:opacity-40 ${
                          ctxLayer.flipV
                            ? 'bg-[#2680EB]/25 border-[#4CA0FF] text-white'
                            : 'bg-[#303030] border-[#454545] text-[#ECECEC] active:bg-[#3F3F3F]'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <FlipVertical2 className="w-4 h-4 text-[#60A5FA]" />
                          <span>Voltear V</span>
                        </span>
                        {ctxLayer.flipV && <Check className="w-3.5 h-3.5 text-[#60A5FA]" />}
                      </button>
                      <button
                        type="button"
                        disabled={isLocked}
                        onClick={() => doRotate(-90)}
                        className="min-h-[44px] px-3 rounded-lg bg-[#303030] border border-[#454545] text-[#ECECEC] active:bg-[#3F3F3F] disabled:opacity-40 flex items-center gap-2 font-medium"
                      >
                        <RotateCcw className="w-4 h-4 text-[#BDBDBD]" />
                        <span>Rotar 90° izq.</span>
                      </button>
                      <button
                        type="button"
                        disabled={isLocked}
                        onClick={() => doRotate(90)}
                        className="min-h-[44px] px-3 rounded-lg bg-[#303030] border border-[#454545] text-[#ECECEC] active:bg-[#3F3F3F] disabled:opacity-40 flex items-center gap-2 font-medium"
                      >
                        <RotateCw className="w-4 h-4 text-[#BDBDBD]" />
                        <span>Rotar 90° der.</span>
                      </button>
                      <button
                        type="button"
                        disabled={isLocked}
                        onClick={() => doRotate(180)}
                        className="min-h-[44px] px-3 rounded-lg bg-[#303030] border border-[#454545] text-[#ECECEC] active:bg-[#3F3F3F] disabled:opacity-40 flex items-center gap-2 font-medium"
                      >
                        <RotateCw className="w-4 h-4 text-[#BDBDBD]" />
                        <span>Rotar 180°</span>
                      </button>
                      <button
                        type="button"
                        disabled={isLocked || !hasAnyTransform}
                        onClick={doResetTransform}
                        className="min-h-[44px] px-3 rounded-lg bg-[#303030] border border-[#454545] text-[#ECECEC] active:bg-[#3F3F3F] disabled:opacity-40 flex items-center gap-2 font-medium"
                      >
                        <Move className="w-4 h-4 text-[#BDBDBD]" />
                        <span>Restablecer</span>
                      </button>
                    </div>
                  </div>

                  {/* Alinear */}
                  {onAlignLayer && (
                    <div className="space-y-1.5">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-[#9A9A9A] px-0.5">
                        Alinear en lienzo
                      </div>
                      <div className="grid grid-cols-6 gap-1.5">
                        {alignButtons.map(({ mode, label, icon: Icon }) => (
                          <button
                            key={mode}
                            type="button"
                            disabled={isLocked}
                            title={label}
                            aria-label={label}
                            onClick={() => {
                              onSelectLayer(ctxLayer.id, false);
                              onAlignLayer(mode);
                              closeCtx();
                            }}
                            className="min-h-[44px] rounded-lg bg-[#303030] border border-[#454545] text-[#E6E6E6] active:bg-[#3F3F3F] disabled:opacity-40 flex items-center justify-center"
                          >
                            <Icon className="w-4 h-4" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Orden */}
                  {onMoveLayerOrder && (
                    <div className="space-y-1.5">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-[#9A9A9A] px-0.5">
                        Orden
                      </div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {[
                          { dir: 'front' as const, label: 'Frente', icon: ArrowUpToLine },
                          { dir: 'up' as const, label: 'Subir', icon: ArrowUp },
                          { dir: 'down' as const, label: 'Bajar', icon: ArrowDown },
                          { dir: 'back' as const, label: 'Fondo', icon: ArrowDownToLine },
                        ].map(({ dir, label, icon: Icon }) => (
                          <button
                            key={dir}
                            type="button"
                            onClick={() => {
                              onMoveLayerOrder(ctxLayer.id, dir);
                              closeCtx();
                            }}
                            className="min-h-[44px] rounded-lg bg-[#303030] border border-[#454545] text-[#E6E6E6] active:bg-[#3F3F3F] flex flex-col items-center justify-center gap-0.5 text-[10px]"
                          >
                            <Icon className="w-3.5 h-3.5" />
                            <span>{label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Acciones */}
                  <div className="grid grid-cols-2 gap-2 pt-1 border-t border-white/10">
                    {onEditLayer && (
                      <button
                        type="button"
                        onClick={() => {
                          onSelectLayer(ctxLayer.id, false);
                          onEditLayer(ctxLayer.id);
                          closeCtx();
                        }}
                        className="min-h-[44px] px-3 rounded-lg bg-[#2680EB] text-white font-semibold flex items-center justify-center gap-2"
                      >
                        <SlidersHorizontal className="w-4 h-4" />
                        <span>Editar propiedades</span>
                      </button>
                    )}
                    {onDuplicateLayer && (
                      <button
                        type="button"
                        onClick={() => {
                          onDuplicateLayer(ctxLayer.id);
                          closeCtx();
                        }}
                        className="min-h-[44px] px-3 rounded-lg bg-[#303030] border border-[#454545] text-[#ECECEC] active:bg-[#3F3F3F] flex items-center justify-center gap-2"
                      >
                        <Copy className="w-4 h-4" />
                        <span>Duplicar</span>
                      </button>
                    )}
                    {onCopyLayerProps && (
                      <button
                        type="button"
                        onClick={() => {
                          onCopyLayerProps(ctxLayer.id);
                          closeCtx();
                        }}
                        className="min-h-[44px] px-3 rounded-lg bg-[#303030] border border-[#454545] text-[#ECECEC] active:bg-[#3F3F3F] flex items-center justify-center gap-2"
                      >
                        <Copy className="w-4 h-4 text-[#9BC9FF]" />
                        <span>Copiar props</span>
                      </button>
                    )}
                    {onPasteLayerProps && (
                      <button
                        type="button"
                        disabled={!hasCopiedProps || isLocked}
                        onClick={() => {
                          onPasteLayerProps(ctxLayer.id);
                          closeCtx();
                        }}
                        className="min-h-[44px] px-3 rounded-lg bg-[#303030] border border-[#454545] text-[#ECECEC] active:bg-[#3F3F3F] disabled:opacity-40 flex items-center justify-center gap-2"
                      >
                        <ClipboardPaste className="w-4 h-4 text-[#9BC9FF]" />
                        <span>Pegar props</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateLayer(
                          ctxLayer.id,
                          { locked: !ctxLayer.locked },
                          ctxLayer.locked ? 'Desbloquear capa' : 'Bloquear capa'
                        );
                        closeCtx();
                      }}
                      className="min-h-[44px] px-3 rounded-lg bg-[#303030] border border-[#454545] text-[#ECECEC] active:bg-[#3F3F3F] flex items-center justify-center gap-2"
                    >
                      {ctxLayer.locked ? <Unlock className="w-4 h-4 text-amber-300" /> : <Lock className="w-4 h-4" />}
                      <span>{ctxLayer.locked ? 'Desbloquear' : 'Bloquear'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateLayer(
                          ctxLayer.id,
                          { visible: !ctxLayer.visible },
                          ctxLayer.visible ? 'Ocultar capa' : 'Mostrar capa'
                        );
                        closeCtx();
                      }}
                      className="min-h-[44px] px-3 rounded-lg bg-[#303030] border border-[#454545] text-[#ECECEC] active:bg-[#3F3F3F] flex items-center justify-center gap-2"
                    >
                      {ctxLayer.visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      <span>{ctxLayer.visible ? 'Ocultar' : 'Mostrar'}</span>
                    </button>
                  </div>

                  {onDeleteLayer && (
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteLayer(ctxLayer.id);
                        closeCtx();
                      }}
                      className="w-full min-h-[44px] px-3 rounded-lg bg-red-950/70 border border-red-500/40 text-red-200 active:bg-red-900 flex items-center justify-center gap-2 font-medium"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Eliminar capa</span>
                    </button>
                  )}

                  {/* Overlapping layer picker */}
                  {layerContextMenu.layers.length > 1 && (
                    <div className="pt-2 border-t border-white/10 space-y-1">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-[#9A9A9A] px-0.5">
                        Otras capas aquí ({layerContextMenu.layers.length})
                      </div>
                      <div className="space-y-1 max-h-40 overflow-y-auto">
                        {layerContextMenu.layers.map((hit) => {
                          const selected = hit.id === ctxLayer.id;
                          return (
                            <button
                              key={hit.id}
                              type="button"
                              onClick={() => {
                                onSelectLayer(hit.id, false);
                                setLayerContextMenu({ ...layerContextMenu, targetLayerId: hit.id });
                              }}
                              className={`w-full min-h-[40px] px-3 rounded-lg flex items-center justify-between gap-2 text-left ${
                                selected
                                  ? 'bg-[#2680EB] text-white'
                                  : 'bg-[#2C2C2C] text-[#DCDCDC] active:bg-[#3A3A3A]'
                              }`}
                            >
                              <span className="truncate">{hit.name}</span>
                              <span className="text-[10px] font-mono opacity-80">{hit.type}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        }

        // Desktop Photoshop-style context menu (dynamically clamped & flipped to fit any viewport)
        const menuW = 264;

        return (
          <div
            ref={ctxMenuRef}
            onPointerDown={(e) => e.stopPropagation()}
            onContextMenu={(e) => e.preventDefault()}
            style={{
              left: `${ctxMenuPos.left}px`,
              top: `${ctxMenuPos.top}px`,
              maxHeight: 'calc(100dvh - 16px)',
              width: `min(${menuW}px, calc(100vw - 16px))`,
            }}
            className="fixed z-[120] overflow-y-auto rounded-[4px] bg-[#252525] border border-[#454545] shadow-2xl py-1 text-[11.5px] text-[#E4E4E4]"
          >
            {/* Header */}
            <div className="px-2.5 py-1 border-b border-white/10 flex items-center justify-between gap-2">
              <span className="truncate font-semibold text-white flex items-center gap-1.5">
                {isLocked && <Lock className="w-3 h-3 text-amber-400 shrink-0" />}
                <span className="truncate">{ctxLayer.name}</span>
              </span>
              <span className="text-[9.5px] font-mono text-[#9A9A9A] shrink-0">{ctxLayer.type}</span>
            </div>

            {/* Transform section */}
            <div className="py-1 border-b border-white/10">
              <div className="px-2.5 pb-0.5 text-[9px] font-semibold uppercase tracking-wider text-[#8F8F8F]">
                Transformar
              </div>
              {onActivateMoveTool && (
                <button
                  type="button"
                  disabled={isLocked}
                  onClick={() => {
                    onSelectLayer(ctxLayer.id, false);
                    onActivateMoveTool();
                    closeCtx();
                  }}
                  className="w-full px-2.5 py-1 flex items-center justify-between gap-2 hover:bg-[#2680EB] hover:text-white disabled:opacity-40 text-left"
                >
                  <span className="flex items-center gap-2">
                    <Move className="w-3.5 h-3.5" />
                    <span>Transformación libre</span>
                  </span>
                  <span className="text-[9.5px] font-mono opacity-65">V</span>
                </button>
              )}
              <div className="grid grid-cols-3 gap-1 px-2 py-1">
                <button
                  type="button"
                  disabled={isLocked}
                  onClick={() => doRotate(-90)}
                  title="Rotar 90° a la izquierda"
                  className="h-6 rounded-[2px] bg-[#303030] hover:bg-[#2680EB] border border-[#424242] text-[#DCDCDC] hover:text-white disabled:opacity-40 flex items-center justify-center gap-1 text-[10px]"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>90°</span>
                </button>
                <button
                  type="button"
                  disabled={isLocked}
                  onClick={() => doRotate(90)}
                  title="Rotar 90° a la derecha"
                  className="h-6 rounded-[2px] bg-[#303030] hover:bg-[#2680EB] border border-[#424242] text-[#DCDCDC] hover:text-white disabled:opacity-40 flex items-center justify-center gap-1 text-[10px]"
                >
                  <RotateCw className="w-3 h-3" />
                  <span>90°</span>
                </button>
                <button
                  type="button"
                  disabled={isLocked}
                  onClick={() => doRotate(180)}
                  title="Rotar 180°"
                  className="h-6 rounded-[2px] bg-[#303030] hover:bg-[#2680EB] border border-[#424242] text-[#DCDCDC] hover:text-white disabled:opacity-40 flex items-center justify-center gap-1 text-[10px]"
                >
                  <RotateCw className="w-3 h-3" />
                  <span>180°</span>
                </button>
              </div>
              <button
                type="button"
                disabled={isLocked}
                onClick={doFlipH}
                className="w-full px-2.5 py-1 flex items-center justify-between gap-2 hover:bg-[#2680EB] hover:text-white disabled:opacity-40 text-left"
              >
                <span className="flex items-center gap-2">
                  <FlipHorizontal2 className="w-3.5 h-3.5" />
                  <span>Voltear horizontal</span>
                </span>
                {ctxLayer.flipH && <Check className="w-3.5 h-3.5 text-[#60A5FA]" />}
              </button>
              <button
                type="button"
                disabled={isLocked}
                onClick={doFlipV}
                className="w-full px-2.5 py-1 flex items-center justify-between gap-2 hover:bg-[#2680EB] hover:text-white disabled:opacity-40 text-left"
              >
                <span className="flex items-center gap-2">
                  <FlipVertical2 className="w-3.5 h-3.5" />
                  <span>Voltear vertical</span>
                </span>
                {ctxLayer.flipV && <Check className="w-3.5 h-3.5 text-[#60A5FA]" />}
              </button>
              {hasAnyTransform && (
                <button
                  type="button"
                  disabled={isLocked}
                  onClick={doResetTransform}
                  className="w-full px-2.5 py-1 flex items-center gap-2 hover:bg-[#2680EB] hover:text-white disabled:opacity-40 text-left text-[#9BC9FF]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restablecer transformación</span>
                </button>
              )}
            </div>

            {/* Align row */}
            {onAlignLayer && (
              <div className="px-2 py-1 border-b border-white/10">
                <div className="text-[9px] font-semibold uppercase tracking-wider text-[#8F8F8F] px-0.5 mb-1">
                  Alinear
                </div>
                <div className="grid grid-cols-6 gap-1">
                  {alignButtons.map(({ mode, label, icon: Icon }) => (
                    <button
                      key={mode}
                      type="button"
                      disabled={isLocked}
                      title={label}
                      onClick={() => {
                        onSelectLayer(ctxLayer.id, false);
                        onAlignLayer(mode);
                        closeCtx();
                      }}
                      className="h-6 rounded-[2px] bg-[#303030] hover:bg-[#2680EB] border border-[#424242] text-[#DCDCDC] hover:text-white disabled:opacity-40 flex items-center justify-center"
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Order */}
            {onMoveLayerOrder && (
              <div className="py-1 border-b border-white/10">
                <div className="grid grid-cols-4 gap-0.5 px-1.5">
                  {[
                    { dir: 'front' as const, label: 'Frente', icon: ArrowUpToLine },
                    { dir: 'up' as const, label: 'Subir', icon: ArrowUp },
                    { dir: 'down' as const, label: 'Bajar', icon: ArrowDown },
                    { dir: 'back' as const, label: 'Fondo', icon: ArrowDownToLine },
                  ].map(({ dir, label, icon: Icon }) => (
                    <button
                      key={dir}
                      type="button"
                      onClick={() => {
                        onMoveLayerOrder(ctxLayer.id, dir);
                        closeCtx();
                      }}
                      className="py-1 rounded-[2px] hover:bg-[#363636] flex flex-col items-center justify-center gap-0.5 text-[9.5px] text-[#DCDCDC]"
                    >
                      <Icon className="w-3 h-3 opacity-80" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Layer Actions */}
            <div className="py-1 border-b border-white/10">
              {onDuplicateLayer && (
                <button
                  type="button"
                  onClick={() => {
                    onDuplicateLayer(ctxLayer.id);
                    closeCtx();
                  }}
                  className="w-full px-2.5 py-1 flex items-center justify-between gap-2 hover:bg-[#2680EB] hover:text-white text-left"
                >
                  <span className="flex items-center gap-2">
                    <Copy className="w-3.5 h-3.5" />
                    <span>Duplicar capa</span>
                  </span>
                  <span className="text-[9.5px] font-mono opacity-65">Ctrl+J</span>
                </button>
              )}
              {(onCopyLayerProps || onPasteLayerProps) && (
                <div className="grid grid-cols-2 gap-1 px-2 py-0.5">
                  {onCopyLayerProps && (
                    <button
                      type="button"
                      onClick={() => {
                        onCopyLayerProps(ctxLayer.id);
                        closeCtx();
                      }}
                      className="h-6 px-1.5 rounded-[2px] bg-[#303030] hover:bg-[#2680EB] border border-[#424242] flex items-center justify-center gap-1 text-[10.5px]"
                    >
                      <Copy className="w-3 h-3 opacity-80" />
                      <span>Copiar props</span>
                    </button>
                  )}
                  {onPasteLayerProps && (
                    <button
                      type="button"
                      disabled={!hasCopiedProps || isLocked}
                      onClick={() => {
                        onPasteLayerProps(ctxLayer.id);
                        closeCtx();
                      }}
                      className="h-6 px-1.5 rounded-[2px] bg-[#303030] hover:bg-[#2680EB] border border-[#424242] disabled:opacity-40 flex items-center justify-center gap-1 text-[10.5px]"
                    >
                      <ClipboardPaste className="w-3 h-3 opacity-80" />
                      <span>Pegar props</span>
                    </button>
                  )}
                </div>
              )}
              <div className="grid grid-cols-2 gap-1 px-2 py-0.5">
                <button
                  type="button"
                  onClick={() => {
                    onUpdateLayer(
                      ctxLayer.id,
                      { locked: !ctxLayer.locked },
                      ctxLayer.locked ? 'Desbloquear capa' : 'Bloquear capa'
                    );
                    closeCtx();
                  }}
                  className="h-6 px-1.5 rounded-[2px] bg-[#303030] hover:bg-[#2680EB] border border-[#424242] flex items-center justify-center gap-1 text-[10.5px]"
                >
                  {ctxLayer.locked ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                  <span>{ctxLayer.locked ? 'Desbloquear' : 'Bloquear'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateLayer(
                      ctxLayer.id,
                      { visible: !ctxLayer.visible },
                      ctxLayer.visible ? 'Ocultar capa' : 'Mostrar capa'
                    );
                    closeCtx();
                  }}
                  className="h-6 px-1.5 rounded-[2px] bg-[#303030] hover:bg-[#2680EB] border border-[#424242] flex items-center justify-center gap-1 text-[10.5px]"
                >
                  {ctxLayer.visible ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  <span>{ctxLayer.visible ? 'Ocultar' : 'Mostrar'}</span>
                </button>
              </div>
            </div>

            {/* Delete */}
            {onDeleteLayer && (
              <div className="py-0.5">
                <button
                  type="button"
                  onClick={() => {
                    onDeleteLayer(ctxLayer.id);
                    closeCtx();
                  }}
                  className="w-full px-2.5 py-1 flex items-center justify-between gap-2 hover:bg-[#9E3F3C] text-[#F5B7B1] hover:text-white text-left"
                >
                  <span className="flex items-center gap-2">
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Eliminar capa</span>
                  </span>
                  <span className="text-[9.5px] font-mono opacity-65">Supr</span>
                </button>
              </div>
            )}

            {/* Collapsible overlapping layers list */}
            {layerContextMenu.layers.length > 1 && (
              <div className="border-t border-white/10 py-0.5">
                <button
                  type="button"
                  onClick={() => setShowCtxStack((v) => !v)}
                  className="w-full px-2.5 py-1 flex items-center justify-between gap-2 text-[10px] text-[#9E9E9E] hover:bg-[#333333]"
                >
                  <span>Capas bajo el cursor ({layerContextMenu.layers.length})</span>
                  <ChevronDown className={`w-3 h-3 transition-transform ${showCtxStack ? 'rotate-180' : ''}`} />
                </button>
                {showCtxStack && (
                  <div className="max-h-32 overflow-y-auto py-0.5">
                    {layerContextMenu.layers.map((hit) => {
                      const locked = isLayerEffectiveLocked(hit);
                      const isSelected = hit.id === ctxLayer.id;
                      return (
                        <button
                          key={hit.id}
                          type="button"
                          onClick={() => {
                            onSelectLayer(hit.id, false);
                            setLayerContextMenu({ ...layerContextMenu, targetLayerId: hit.id });
                          }}
                          className={`w-full px-2.5 py-1 flex items-center justify-between gap-2 text-left text-[10.5px] ${
                            isSelected ? 'bg-[#2680EB] text-white' : 'text-[#DCDCDC] hover:bg-[#363636]'
                          }`}
                        >
                          <span className="truncate flex items-center gap-1.5">
                            {locked && <Lock className="w-3 h-3 shrink-0 opacity-75" />}
                            <span className="truncate">{hit.name}</span>
                          </span>
                          <span className={`text-[9px] font-mono shrink-0 ${isSelected ? 'text-sky-100' : 'text-[#8E8E8E]'}`}>
                            {hit.type}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })()}
    </div>
  );
};
