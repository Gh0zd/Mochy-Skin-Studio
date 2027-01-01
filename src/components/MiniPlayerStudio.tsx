import React, { useEffect, useMemo, useState } from 'react';
import {
  BarIdleAnim,
  BarPressAnim,
  BarSelectAnim,
  BarShaderPreset,
  DemoTrack,
  LayerNode,
  LayerType,
  MOCHY_LIMITS,
  MochyBarTab,
  MochyMiniConfig,
  MochyProject,
  MochyThemeConfig,
} from '../types/mochy';
import { DEFAULT_MINI_CONFIG, DEFAULT_THEME_CONFIG, createBaseLayer, migrateLegacyMiniPlayer } from '../data/presets';
import { MINI_ALLOWED_BLOCKS, isHex6Color } from '../data/mochyCapabilities';
import { ColorField } from './ColorField';
import { RangeNumberInput } from './RangeNumberInput';
import { CallerSelector } from './CallerSelector';
import { IncludeModuleToggle } from './IncludeModuleToggle';
import { CollapsibleSection } from './CollapsibleSection';
import { SvgLibraryPicker } from './SvgLibraryPicker';
import { mochyHexToCss } from '../utils/colorUtils';
import { resolveBarTabDestinationKey } from '../utils/mochyCompiler';
import { getLayerAppearanceCapabilities } from '../utils/blockControllerCapabilities';
import { VisualGradientEditor, MochyGradientDirection } from './VisualGradientEditor';
import {
  BAR_IDLE_OPTIONS,
  BAR_PRESS_OPTIONS,
  BAR_SELECT_OPTIONS,
} from '../utils/barAnimations';
import { BAR_SHADER_PRESETS, normalizeHex6 } from '../utils/barShaderGenerator';
import { BarShaderCanvasPreview, BarShaderMiniThumb } from './BarShaderCanvasPreview';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Disc3,
  Heart,
  Home,
  Library,
  Pause,
  Play,
  Plus,
  Search,
  Settings,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';

function readTabImageAsDataUrl(file: File, onReady: (url: string) => void) {
  const reader = new FileReader();
  reader.onload = () => {
    if (typeof reader.result === 'string') onReady(reader.result);
  };
  reader.readAsDataURL(file);
}

const MINI_BLOCK_LABELS: Partial<Record<LayerType, string>> = {
  title: 'Título',
  artist: 'Artista',
  album: 'Álbum',
  text: 'Texto',
  time: 'Tiempo',
  button: 'Botón',
  progress: 'Progreso',
  visualizer: 'Visualizador',
  raster: 'Imagen PNG',
  shape: 'Forma',
  path: 'Vector SVG',
  box: 'Caja',
  row: 'Fila',
  column: 'Columna',
  blur: 'Blur',
  shader: 'Shader',
};

function createMiniBlock(type: LayerType): LayerNode {
  const id = `mini-${type}-${Date.now().toString(36).slice(-4)}`;
  const label = MINI_BLOCK_LABELS[type] || type;
  if (type === 'title') {
    return createBaseLayer({
      id,
      name: 'Título',
      type: 'title',
      x: 0,
      y: 0,
      width: 120,
      height: 18,
      props: { fontSize: 13, fontWeight: 'bold', color: 'ink', align: 'start', lines: 1 },
    });
  }
  if (type === 'artist' || type === 'album' || type === 'text' || type === 'time') {
    return createBaseLayer({
      id,
      name: label,
      type,
      x: 0,
      y: 0,
      width: type === 'time' ? 44 : 110,
      height: 16,
      props: {
        ...(type === 'text' ? { text: '{title}' } : {}),
        ...(type === 'time' ? { timeShow: 'elapsed' as const } : {}),
        fontSize: 11,
        fontWeight: 'medium',
        color: 'inkSoft',
        align: 'start',
        lines: 1,
      },
    });
  }
  if (type === 'button') {
    return createBaseLayer({
      id,
      name: 'Botón Mini',
      type: 'button',
      x: 0,
      y: 0,
      width: 34,
      height: 34,
      corner: 17,
      props: {
        callerType: 'action',
        action: 'playPause',
        color: 'ink',
        fillColor: '#26FFFFFF',
      },
    });
  }
  if (type === 'progress') {
    return createBaseLayer({
      id,
      name: 'Progreso Mini',
      type: 'progress',
      x: 0,
      y: 0,
      width: 72,
      height: 14,
      props: { barStyle: 'line', color: 'accent', trackColor: '#33FFFFFF', showTimes: false },
    });
  }
  if (type === 'visualizer') {
    return createBaseLayer({
      id,
      name: 'Visualizador Mini',
      type: 'visualizer',
      x: 0,
      y: 0,
      width: 48,
      height: 22,
      props: { vizStyle: 'bars', vizCount: 6, color: 'accent', vizRound: true },
    });
  }
  return createBaseLayer({
    id,
    name: label,
    type,
    x: 0,
    y: 0,
    width: 36,
    height: 28,
    corner: 8,
    props: { color: 'ink', fillColor: '#22FFFFFF' },
  });
}

interface MiniPlayerStudioProps {
  project: MochyProject;
  onChangeProject: (patch: Partial<MochyProject>, historyLabel: string) => void;
  simTrack: DemoTrack;
  isPlaying: boolean;
  onTogglePlay: () => void;
  initialSubTab?: 'mini' | 'nav' | 'look';
  onSubTabChange?: (tab: 'mini' | 'nav' | 'look') => void;
  mode?: 'mini' | 'navbar' | 'both';
}

export const MiniPlayerStudio: React.FC<MiniPlayerStudioProps> = ({
  project,
  onChangeProject,
  simTrack,
  isPlaying,
  onTogglePlay,
  initialSubTab,
  onSubTabChange,
  mode = 'both',
}) => {
  const [subTab, setSubTab] = useState<'mini' | 'nav' | 'look'>(
    mode === 'navbar' ? 'nav' : initialSubTab || 'mini'
  );
  useEffect(() => {
    if (mode === 'navbar') {
      setSubTab('nav');
    } else if (initialSubTab) {
      setSubTab(mode === 'mini' && initialSubTab === 'nav' ? 'mini' : initialSubTab);
    }
  }, [initialSubTab, mode]);
  const effectiveSubTab: 'mini' | 'nav' | 'look' =
    mode === 'navbar' ? 'nav' : mode === 'mini' && subTab === 'nav' ? 'mini' : subTab;
  const selectSubTab = (tab: 'mini' | 'nav' | 'look') => {
    setSubTab(tab);
    onSubTabChange?.(tab);
  };
  const [activeNavIdx, setActiveNavIdx] = useState(0);
  const [selectedMiniLayerId, setSelectedMiniLayerId] = useState<string | null>(null);
  const [playerOpenProgress, setPlayerOpenProgress] = useState(0); // 0 = cerrado, 1 = abierto (mini se desvanece al 50%)
  const [showAdvancedMini, setShowAdvancedMini] = useState(false);
  const [miniLiked, setMiniLiked] = useState(false);

  const barShaderPreset: BarShaderPreset = project.bar.shaderPreset || 'none';
  const activeBarShaderMeta =
    BAR_SHADER_PRESETS.find((p) => p.id === barShaderPreset) || BAR_SHADER_PRESETS[0];
  const barShaderPrimary = normalizeHex6(project.bar.shaderColor, activeBarShaderMeta.primary);
  const barShaderSecondary = normalizeHex6(
    project.bar.shaderSecondaryColor,
    activeBarShaderMeta.secondary
  );
  const barShaderSpeed = project.bar.shaderSpeed ?? activeBarShaderMeta.speed;
  const barPillOverflow = Boolean(project.bar.pillOverflow);
  const barPressAnim: BarPressAnim = project.bar.pressAnim || 'none';
  const barSelectAnim: BarSelectAnim = project.bar.selectAnim || 'none';
  const barIdleAnim: BarIdleAnim = project.bar.idleAnim || 'none';

  const mini: MochyMiniConfig = useMemo(() => {
    if (project.mini && Array.isArray(project.mini.layers)) {
      return project.mini;
    }
    return migrateLegacyMiniPlayer(project).mini || DEFAULT_MINI_CONFIG({ enabled: true });
  }, [project]);

  const accentCss = mochyHexToCss(project.look.accentColor, simTrack.accent);
  const barActiveCss = mochyHexToCss(project.bar.activeColor || project.look.accentColor, accentCss);
  const barInactiveCss = mochyHexToCss(project.bar.inactiveColor, '#9A9A9A');
  const barIndCss = mochyHexToCss(project.bar.indicatorColor, `${accentCss}33`);

  const { hasSettingsTab, duplicateTabIndices } = useMemo(() => {
    const seen = new Map<string, number>();
    const dupes = new Set<number>();
    let hasSettings = false;
    project.bar.tabs.forEach((t, idx) => {
      const dest = resolveBarTabDestinationKey(t);
      if (dest === 'mochy_settings') hasSettings = true;
      const firstIdx = seen.get(dest);
      if (firstIdx !== undefined) {
        dupes.add(firstIdx);
        dupes.add(idx);
      } else {
        seen.set(dest, idx);
      }
    });
    return { hasSettingsTab: hasSettings, duplicateTabIndices: dupes };
  }, [project.bar.tabs]);

  const selectedMiniLayer =
    mini.layers.find((l) => l.id === selectedMiniLayerId) || mini.layers[0] || null;

  const updateMini = (patch: Partial<MochyMiniConfig>, label: string) => {
    onChangeProject({ mini: { ...mini, ...patch }, miniPlayer: undefined }, label);
  };

  const applyMiniPreset = (preset: 'arlechino' | 'classic' | 'minimal' | 'progress' | 'visualizer') => {
    const uid = Date.now().toString(36).slice(-4);
    if (preset === 'arlechino') {
      const grpId = `mini-grp-${uid}`;
      const layers: LayerNode[] = [
        createBaseLayer({
          id: `mini-title-${uid}`,
          name: 'Título',
          type: 'title',
          parentGroupId: grpId,
          x: 0,
          y: 0,
          width: 150,
          height: 20,
          props: { fontSize: 16, fontWeight: 'bold', color: '#F3EEEE', align: 'start', lines: 1 },
        }),
        createBaseLayer({
          id: `mini-artist-${uid}`,
          name: 'Artista',
          type: 'artist',
          parentGroupId: grpId,
          x: 0,
          y: 0,
          width: 150,
          height: 15,
          props: { fontSize: 12, fontWeight: 'normal', color: 'accent', align: 'start', lines: 1 },
        }),
        createBaseLayer({
          id: `mini-play-${uid}`,
          name: 'Play / Pausa',
          type: 'button',
          x: 0,
          y: 0,
          width: 40,
          height: 40,
          corner: 20,
          props: {
            callerType: 'action',
            action: 'playPause',
            color: '#F3EEEE',
            fillColor: 'accent',
            strokeWidth: 1.5,
            strokeColor: '#66FFFFFF',
          },
        }),
        createBaseLayer({
          id: `mini-next-${uid}`,
          name: 'Siguiente',
          type: 'button',
          x: 0,
          y: 0,
          width: 40,
          height: 40,
          corner: 20,
          props: {
            callerType: 'action',
            action: 'next',
            color: '#F3EEEE',
            fillColor: '#CC1D1F28',
            strokeWidth: 1.5,
            strokeColor: '#44FFFFFF',
          },
        }),
      ];
      updateMini(
        {
          enabled: true,
          align: 'start',
          padding: 6,
          height: 64,
          side: 24,
          scale: 1,
          background: [{ id: 'mini-bg', type: 'solid', color: '#590A0408', opacity: 1 }],
          groups: [{ id: grpId, name: 'Info pista', layoutMode: 'column', opacity: 1, visible: true, locked: false }],
          layers,
        },
        'Estilo Mini Arlechino'
      );
      setSelectedMiniLayerId(layers[0].id);
      return;
    }
    if (preset === 'classic') {
      const grpId = `mini-grp-${uid}`;
      const layers: LayerNode[] = [
        createBaseLayer({
          id: `mini-title-${uid}`,
          name: 'Título',
          type: 'title',
          parentGroupId: grpId,
          x: 0,
          y: 0,
          width: 140,
          height: 18,
          props: { fontSize: 13, fontWeight: 'bold', color: 'ink', align: 'start', lines: 1 },
        }),
        createBaseLayer({
          id: `mini-artist-${uid}`,
          name: 'Artista',
          type: 'artist',
          parentGroupId: grpId,
          x: 0,
          y: 0,
          width: 140,
          height: 15,
          props: { fontSize: 11, fontWeight: 'normal', color: 'inkSoft', align: 'start', lines: 1 },
        }),
        createBaseLayer({
          id: `mini-like-${uid}`,
          name: 'Me gusta',
          type: 'button',
          x: 0,
          y: 0,
          width: 32,
          height: 32,
          corner: 16,
          props: { callerType: 'action', action: 'like', color: 'accent', fillColor: '#00000000' },
        }),
        createBaseLayer({
          id: `mini-play-${uid}`,
          name: 'Play / Pausa',
          type: 'button',
          x: 0,
          y: 0,
          width: 34,
          height: 34,
          corner: 17,
          props: { callerType: 'action', action: 'playPause', color: 'ink', fillColor: '#26FFFFFF' },
        }),
        createBaseLayer({
          id: `mini-next-${uid}`,
          name: 'Siguiente',
          type: 'button',
          x: 0,
          y: 0,
          width: 30,
          height: 30,
          corner: 15,
          props: { callerType: 'action', action: 'next', color: 'ink', fillColor: '#00000000' },
        }),
      ];
      updateMini(
        {
          enabled: true,
          align: 'start',
          padding: 4,
          scale: 1,
          groups: [{ id: grpId, name: 'Info pista', layoutMode: 'column', opacity: 1, visible: true, locked: false }],
          layers,
        },
        'Preset Mini Clásico'
      );
      setSelectedMiniLayerId(layers[0].id);
      return;
    }

    if (preset === 'minimal') {
      const layers: LayerNode[] = [
        createBaseLayer({
          id: `mini-title-${uid}`,
          name: 'Título',
          type: 'title',
          x: 0,
          y: 0,
          width: 170,
          height: 20,
          props: { fontSize: 14, fontWeight: 'semibold', color: 'ink', align: 'start', lines: 1 },
        }),
        createBaseLayer({
          id: `mini-play-${uid}`,
          name: 'Play / Pausa',
          type: 'button',
          x: 0,
          y: 0,
          width: 36,
          height: 36,
          corner: 18,
          props: { callerType: 'action', action: 'playPause', color: 'ink', fillColor: '#26FFFFFF' },
        }),
      ];
      updateMini({ enabled: true, align: 'start', padding: 6, scale: 1, groups: [], layers }, 'Preset Mini Minimal');
      setSelectedMiniLayerId(layers[0].id);
      return;
    }

    if (preset === 'progress') {
      const grpId = `mini-grp-${uid}`;
      const layers: LayerNode[] = [
        createBaseLayer({
          id: `mini-title-${uid}`,
          name: 'Título',
          type: 'title',
          parentGroupId: grpId,
          x: 0,
          y: 0,
          width: 130,
          height: 17,
          props: { fontSize: 13, fontWeight: 'bold', color: 'ink', align: 'start', lines: 1 },
        }),
        createBaseLayer({
          id: `mini-prog-${uid}`,
          name: 'Progreso',
          type: 'progress',
          parentGroupId: grpId,
          x: 0,
          y: 0,
          width: 130,
          height: 10,
          props: { barStyle: 'line', color: 'accent', trackColor: '#33FFFFFF', showTimes: false },
        }),
        createBaseLayer({
          id: `mini-time-${uid}`,
          name: 'Tiempo',
          type: 'time',
          x: 0,
          y: 0,
          width: 38,
          height: 16,
          props: { timeShow: 'elapsed', fontSize: 10, fontWeight: 'medium', color: 'inkSoft', align: 'end' },
        }),
        createBaseLayer({
          id: `mini-play-${uid}`,
          name: 'Play / Pausa',
          type: 'button',
          x: 0,
          y: 0,
          width: 34,
          height: 34,
          corner: 17,
          props: { callerType: 'action', action: 'playPause', color: 'ink', fillColor: '#26FFFFFF' },
        }),
      ];
      updateMini(
        {
          enabled: true,
          align: 'start',
          padding: 4,
          scale: 1,
          groups: [{ id: grpId, name: 'Título + Progreso', layoutMode: 'column', opacity: 1, visible: true, locked: false }],
          layers,
        },
        'Preset Mini Barra Progreso'
      );
      setSelectedMiniLayerId(layers[0].id);
      return;
    }

    const grpId = `mini-grp-${uid}`;
    const layers: LayerNode[] = [
      createBaseLayer({
        id: `mini-title-${uid}`,
        name: 'Título',
        type: 'title',
        parentGroupId: grpId,
        x: 0,
        y: 0,
        width: 120,
        height: 18,
        props: { fontSize: 13, fontWeight: 'bold', color: 'ink', align: 'start', lines: 1 },
      }),
      createBaseLayer({
        id: `mini-artist-${uid}`,
        name: 'Artista',
        type: 'artist',
        parentGroupId: grpId,
        x: 0,
        y: 0,
        width: 120,
        height: 15,
        props: { fontSize: 11, fontWeight: 'normal', color: 'inkSoft', align: 'start', lines: 1 },
      }),
      createBaseLayer({
        id: `mini-viz-${uid}`,
        name: 'Espectro',
        type: 'visualizer',
        x: 0,
        y: 0,
        width: 44,
        height: 22,
        props: { vizStyle: 'bars', vizCount: 5, color: 'accent', vizRound: true },
      }),
      createBaseLayer({
        id: `mini-play-${uid}`,
        name: 'Play / Pausa',
        type: 'button',
        x: 0,
        y: 0,
        width: 34,
        height: 34,
        corner: 17,
        props: { callerType: 'action', action: 'playPause', color: 'ink', fillColor: '#26FFFFFF' },
      }),
    ];
    updateMini(
      {
        enabled: true,
        align: 'start',
        padding: 4,
        scale: 1,
        groups: [{ id: grpId, name: 'Info pista', layoutMode: 'column', opacity: 1, visible: true, locked: false }],
        layers,
      },
      'Preset Mini Visualizador'
    );
    setSelectedMiniLayerId(layers[0].id);
  };

  const updateMiniLayer = (id: string, patch: Partial<LayerNode>, label: string) => {
    const nextLayers = mini.layers.map((l) => (l.id === id ? { ...l, ...patch } : l));
    updateMini({ layers: nextLayers }, label);
  };

  const moveMiniLayer = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= mini.layers.length) return;
    const copy = [...mini.layers];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    updateMini({ layers: copy }, 'Reordenar bloque en mini');
  };

  const renderTabIcon = (tabKey?: string) => {
    if (tabKey === 'search') return <Search className="w-3.5 h-3.5" />;
    if (tabKey === 'library') return <Library className="w-3.5 h-3.5" />;
    if (tabKey === 'settings') return <Settings className="w-3.5 h-3.5" />;
    return <Home className="w-3.5 h-3.5" />;
  };

  const renderMiniGlyph = (blk: LayerNode, glyphPx: number, btnColor: string) => {
    const act = blk.props.action || '';
    const iconStyle: React.CSSProperties = { width: `${glyphPx}px`, height: `${glyphPx}px` };
    const kind =
      blk.props.buttonKind ||
      (blk.props.buttonImage || blk.props.buttonImageOn
        ? 'image'
        : blk.props.svgPathD
        ? 'svg'
        : 'icon');
    if (kind === 'image' && (blk.props.buttonImage || blk.props.buttonImageOn)) {
      const isPlayAction = act === 'playPause' || act === 'play';
      const isLikeAction = act === 'like';
      const src =
        isPlayAction && isPlaying && blk.props.buttonImageOn
          ? blk.props.buttonImageOn
          : isLikeAction && miniLiked && blk.props.buttonImageOn
          ? blk.props.buttonImageOn
          : blk.props.buttonImage || blk.props.buttonImageOn;
      if (src) {
        if (blk.props.buttonImageTint) {
          return (
            <span
              aria-hidden="true"
              className="block shrink-0"
              style={{
                ...iconStyle,
                backgroundColor: btnColor,
                WebkitMaskImage: `url("${src}")`,
                maskImage: `url("${src}")`,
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
            src={src}
            alt=""
            className="object-contain shrink-0"
            style={iconStyle}
          />
        );
      }
    }
    if (kind === 'svg' && blk.props.svgPathD) {
      return (
        <svg
          viewBox={blk.props.viewBox || '0 0 24 24'}
          style={iconStyle}
          fill={blk.props.svgStrokeWidth && blk.props.svgStrokeWidth > 0 ? 'none' : 'currentColor'}
          stroke={blk.props.svgStrokeWidth && blk.props.svgStrokeWidth > 0 ? 'currentColor' : 'none'}
          strokeWidth={blk.props.svgStrokeWidth ?? 1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="shrink-0"
        >
          <path d={blk.props.svgPathD} />
        </svg>
      );
    }
    if (act === 'like') {
      return <Heart style={iconStyle} className={miniLiked ? 'fill-current shrink-0' : 'shrink-0'} />;
    }
    if (act === 'next') return <SkipForward style={iconStyle} className="shrink-0" />;
    if (act === 'previous' || act === 'prev') return <SkipBack style={iconStyle} className="shrink-0" />;
    if (act === 'playPause' || act === 'play') {
      return isPlaying
        ? <Pause style={iconStyle} className="fill-current shrink-0" />
        : <Play style={iconStyle} className="fill-current shrink-0" />;
    }
    if (act === 'equalizer' || act === 'audioLab') return <SlidersHorizontal style={iconStyle} className="shrink-0" />;
    return <Sparkles style={iconStyle} className="shrink-0" />;
  };

  const accentHexValid = isHex6Color(project.look.accentColor || '');
  const miniBg0 = mini.background?.[0];
  const miniPillBgCss =
    miniBg0?.type === 'solid' || miniBg0?.type === 'color'
      ? mochyHexToCss(miniBg0.color, 'rgba(20,22,29,0.88)')
      : miniBg0?.type === 'gradient' && miniBg0.colors?.length
      ? `linear-gradient(90deg, ${miniBg0.colors.map((c) => mochyHexToCss(c, '#14161D')).join(', ')})`
      : 'rgba(20,22,29,0.88)';

  return (
    <div className="flex-1 overflow-y-auto studio-scroll-area bg-[var(--studio-bg)] safe-px py-3 sm:p-5 studio-compact-pad text-[var(--studio-text)]">
      <div className="max-w-6xl mx-auto studio-split-grid">
        {/* Left: Mini (`mini`), Bottom Nav Bar (`bar`) & App Look (`look`) */}
        <div className="studio-split-controls order-2 lg:order-1 space-y-4 min-w-0">
          {project.legacyMiniMigrationWarnings && project.legacyMiniMigrationWarnings.length > 0 && (
            <div className="p-3 rounded bg-amber-50 dark:bg-amber-950/40 border border-amber-500/50 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
              <div className="flex-1 space-y-1">
                <div className="font-semibold text-amber-900 dark:text-amber-100">Migración automática de legacy miniPlayer → raíz mini</div>
                {project.legacyMiniMigrationWarnings.map((w, i) => (
                  <p key={i} className="text-[11px] text-amber-800 dark:text-amber-200/90 leading-snug">
                    {w}
                  </p>
                ))}
              </div>
              <button
                type="button"
                onClick={() => onChangeProject({ legacyMiniMigrationWarnings: undefined }, 'Ocultar aviso migración mini')}
                className="p-1 rounded hover:bg-amber-500/20 text-amber-700 dark:text-amber-300"
                title="Descartar aviso"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Sub-tab bar */}
          {mode !== 'navbar' && (
            <div className="flex items-center gap-1 bg-[var(--studio-card-soft)] p-1 rounded border border-[var(--studio-hairline)]">
              {(
                mode === 'mini'
                  ? [
                      { id: 'mini' as const, label: 'Mini Reproductor (mini)' },
                      { id: 'look' as const, label: 'Acento y Apariencia (look)' },
                    ]
                  : [
                      { id: 'mini' as const, label: 'Mini Reproductor (mini)' },
                      { id: 'nav' as const, label: 'Barra de Navegación (bar)' },
                      { id: 'look' as const, label: 'Acento y Apariencia (look)' },
                    ]
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => selectSubTab(t.id)}
                  className={`flex-1 py-1.5 px-3 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                    effectiveSubTab === t.id
                      ? 'bg-[var(--studio-hover)] text-[var(--studio-text)] border border-[var(--studio-hairline-strong)]'
                      : 'text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-raised)]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}

          {effectiveSubTab === 'mini' && (
            <section className="bg-[var(--studio-card)] border border-[var(--studio-hairline)] rounded-[8px] p-4 space-y-4 shadow-none">
              <div className="flex items-center justify-between border-b border-[var(--studio-hairline)] pb-3 gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-white">Editor de Fila del Mini Reproductor (raíz "mini")</h2>
                  <p className="text-[11px] text-[var(--studio-text-secondary)]">
                    Pastilla fija de <strong>64 dp</strong> en teléfonos. La portada la coloca Mochy automáticamente; tus{' '}
                    <code>blocks</code> van en fila horizontal junto a ella.
                  </p>
                </div>
                <IncludeModuleToggle
                  checked={mini.enabled}
                  onChange={(next) =>
                    updateMini({ enabled: next }, next ? 'Incluir mini' : 'Excluir mini')
                  }
                  checkedLabel="Incluir en la skin"
                  uncheckedLabel="No incluir (omitido)"
                />
              </div>

              {!mini.enabled && (
                <div className="px-3 py-2 rounded-[6px] bg-[var(--studio-bg)] border border-[var(--studio-hairline)] text-[11px] text-[var(--studio-text-secondary)]">
                  Módulo <span className="font-mono text-[var(--studio-text)]">mini</span> excluido de la exportación (útil si solo quieres editar el reproductor principal).
                </div>
              )}

              {/* 1-Click Mini Presets */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-[10px] font-medium text-[var(--studio-text-muted)]">
                  <Sparkles className="w-3 h-3 text-[var(--studio-text-muted)]" />
                  <span>1. Elige un estilo (1 clic)</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => applyMiniPreset('arlechino')}
                    className="px-2 py-1.5 rounded-[6px] bg-[var(--studio-bg)] hover:bg-[var(--studio-hover)] border border-[var(--studio-hairline)] text-left transition-colors"
                  >
                    <div className="font-medium text-[var(--studio-text)]">Arlechino</div>
                    <div className="text-[10px] text-[var(--studio-text-muted)] truncate">Simple + círculos</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => applyMiniPreset('classic')}
                    className="px-2 py-1.5 rounded-[6px] bg-[var(--studio-bg)] hover:bg-[var(--studio-hover)] border border-[var(--studio-hairline)] text-left transition-colors"
                  >
                    <div className="font-medium text-[var(--studio-text)]">Clásico</div>
                    <div className="text-[10px] text-[var(--studio-text-muted)] truncate">Título + ♥ + Play</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => applyMiniPreset('minimal')}
                    className="px-2 py-1.5 rounded-[6px] bg-[var(--studio-bg)] hover:bg-[var(--studio-hover)] border border-[var(--studio-hairline)] text-left transition-colors"
                  >
                    <div className="font-medium text-[var(--studio-text)]">Minimal</div>
                    <div className="text-[10px] text-[var(--studio-text-muted)] truncate">Solo Título + Play</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => applyMiniPreset('progress')}
                    className="px-2 py-1.5 rounded-[6px] bg-[var(--studio-bg)] hover:bg-[var(--studio-hover)] border border-[var(--studio-hairline)] text-left transition-colors"
                  >
                    <div className="font-medium text-[var(--studio-text)]">Progreso</div>
                    <div className="text-[10px] text-[var(--studio-text-muted)] truncate">Barra + Tiempo</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => applyMiniPreset('visualizer')}
                    className="px-2 py-1.5 rounded-[6px] bg-[var(--studio-bg)] hover:bg-[var(--studio-hover)] border border-[var(--studio-hairline)] text-left transition-colors"
                  >
                    <div className="font-medium text-[var(--studio-text)]">Espectro</div>
                    <div className="text-[10px] text-[var(--studio-text-muted)] truncate">Info + Ondas</div>
                  </button>
                </div>
              </div>

              {/* Step 2: Simple quick background & elements */}
              <div className="p-3 rounded-[8px] bg-[var(--studio-raised)] border border-[var(--studio-hairline)] space-y-3">
                <div className="text-[10px] font-medium text-[var(--studio-text-muted)]">
                  2. Ajustes rápidos
                </div>

                {/* Background mode chips */}
                <div className="space-y-1.5">
                  <span className="text-[11px] text-[var(--studio-text-secondary)]">Fondo de la pastilla</span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[11px]">
                    {(
                      [
                        { id: 'none', label: 'Automático' },
                        { id: 'solid', label: 'Color sólido' },
                        { id: 'blurredCover', label: 'Portada difusa' },
                        { id: 'gradient', label: 'Degradado' },
                      ] as const
                    ).map((opt) => {
                      const active = (miniBg0?.type || 'none') === opt.id || (opt.id === 'solid' && miniBg0?.type === 'color');
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            if (opt.id === 'none') {
                              updateMini({ background: [] }, 'Fondo automático mini');
                            } else if (opt.id === 'solid') {
                              updateMini(
                                { background: [{ id: 'mini-bg', type: 'solid', color: '#590A0408', opacity: 1 }] },
                                'Fondo sólido mini'
                              );
                            } else if (opt.id === 'gradient') {
                              updateMini(
                                {
                                  background: [
                                    {
                                      id: 'mini-bg',
                                      type: 'gradient',
                                      colors: ['#4438BDF8', '#CC14161D'],
                                      opacity: 1,
                                    },
                                  ],
                                },
                                'Degradado mini'
                              );
                            } else {
                              updateMini(
                                { background: [{ id: 'mini-bg', type: 'blurredCover', blur: 24, opacity: 1 }] },
                                'Fondo portada difusa mini'
                              );
                            }
                          }}
                          className={`px-2 py-1.5 rounded-[6px] border text-center font-medium transition-colors ${
                            active
                              ? 'bg-[var(--studio-accent)] border-[#2680eb] text-white'
                              : 'bg-[var(--studio-bg)] border-[var(--studio-hairline-strong)] text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] hover:bg-[#353535]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {(miniBg0?.type === 'solid' || miniBg0?.type === 'color') && (
                  <ColorField
                    label="Color de fondo"
                    value={miniBg0.color || '#590A0408'}
                    onChange={(c) =>
                      updateMini({ background: [{ ...miniBg0, type: 'solid', color: c }] }, 'Color fondo mini')
                    }
                    fallback="#590A0408"
                    allowAlpha
                    allowTokens
                    compact
                  />
                )}

                {miniBg0?.type === 'gradient' && (
                  <VisualGradientEditor
                    compact
                    title="Degradado del Mini Reproductor (mini.background)"
                    colors={miniBg0.colors || ['#4438BDF8', '#CC14161D']}
                    direction="vertical"
                    supportsDirection={false}
                    directionHint="Lineal Vertical (Mochy mini.background)"
                    minColors={2}
                    maxColors={6}
                    allowTokens={false}
                    onChangeColors={(nextColors) =>
                      updateMini({ background: [{ ...miniBg0, colors: nextColors }] }, 'Degradado mini')
                    }
                  />
                )}

                {(miniBg0?.type === 'blurredCover' || miniBg0?.type === 'ambient') && (
                  <div className="grid grid-cols-2 gap-3 p-2 rounded-[6px] bg-[var(--studio-bg)] border border-[var(--studio-hairline)]">
                    <RangeNumberInput
                      label="Desenfoque"
                      manifestKey="blur"
                      value={miniBg0.blur ?? 24}
                      min={0}
                      max={60}
                      unit="dp"
                      defaultValue={24}
                      showMetaHint
                      showSlider
                      compact
                      onChange={(num) => updateMini({ background: [{ ...miniBg0, blur: num }] }, 'Blur fondo mini')}
                    />
                    <RangeNumberInput
                      label="Opacidad"
                      manifestKey="opacity"
                      value={miniBg0.opacity ?? 1}
                      min={0.1}
                      max={1}
                      step={0.05}
                      defaultValue={1}
                      showMetaHint
                      showSlider
                      compact
                      onChange={(num) => updateMini({ background: [{ ...miniBg0, opacity: num }] }, 'Opacidad fondo mini')}
                    />
                  </div>
                )}

                {/* Simple size controls */}
                <div className="grid grid-cols-2 gap-3">
                  <RangeNumberInput
                    label="Alto"
                    manifestKey="height"
                    value={mini.height ?? 64}
                    min={44}
                    max={72}
                    step={1}
                    unit="dp"
                    defaultValue={64}
                    showMetaHint
                    showSlider
                    compact
                    onChange={(num) => updateMini({ height: num }, 'Alto mini')}
                  />
                  <RangeNumberInput
                    label="Margen lateral"
                    manifestKey="side"
                    value={mini.side ?? 24}
                    min={8}
                    max={40}
                    step={1}
                    unit="dp"
                    defaultValue={24}
                    showMetaHint
                    showSlider
                    compact
                    onChange={(num) => updateMini({ side: num }, 'Margen lateral mini')}
                  />
                </div>

                {/* Simple 1-click toggles for everyday elements */}
                <div className="space-y-1.5 pt-1 border-t border-[var(--studio-hairline)]">
                  <span className="text-[11px] text-[var(--studio-text-secondary)]">Mostrar en la pastilla</span>
                  <div className="flex flex-wrap gap-1.5 text-[11px]">
                    {(() => {
                      const textGroupId = mini.groups?.find((g) => g.layoutMode !== 'row')?.id;
                      const toggleItem = (
                        label: string,
                        isOn: boolean,
                        onAdd: () => LayerNode,
                        match: (l: LayerNode) => boolean
                      ) => (
                        <button
                          key={label}
                          type="button"
                          onClick={() => {
                            if (isOn) {
                              if (mini.layers.length <= 1) return;
                              updateMini(
                                { layers: mini.layers.filter((l) => !match(l)) },
                                `Quitar ${label} del mini`
                              );
                            } else {
                              if (mini.layers.length >= MOCHY_LIMITS.MAX_BLOCKS_PER_LIST) return;
                              const created = onAdd();
                              updateMini(
                                { layers: [...mini.layers, created] },
                                `Mostrar ${label} en mini`
                              );
                              setSelectedMiniLayerId(created.id);
                            }
                          }}
                          className={`px-2.5 py-1 rounded-[6px] border font-medium transition-colors ${
                            isOn
                              ? 'bg-[#2680eb]/20 border-[#2680eb] text-white'
                              : 'bg-[var(--studio-bg)] border-[var(--studio-hairline-strong)] text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)]'
                          }`}
                        >
                          {isOn ? '✓ ' : '+ '}
                          {label}
                        </button>
                      );

                      const hasArtist = mini.layers.some((l) => l.type === 'artist');
                      const hasLike = mini.layers.some((l) => l.type === 'button' && l.props.action === 'like');
                      const hasPlay = mini.layers.some((l) => l.type === 'button' && l.props.action === 'playPause');
                      const hasNext = mini.layers.some((l) => l.type === 'button' && l.props.action === 'next');
                      const hasProgress = mini.layers.some((l) => l.type === 'progress');
                      const hasViz = mini.layers.some((l) => l.type === 'visualizer');
                      const uid = Date.now().toString(36).slice(-4);

                      return (
                        <>
                          {toggleItem(
                            'Artista',
                            hasArtist,
                            () =>
                              createBaseLayer({
                                id: `mini-artist-${uid}`,
                                name: 'Artista',
                                type: 'artist',
                                ...(textGroupId ? { parentGroupId: textGroupId } : {}),
                                x: 0,
                                y: 0,
                                width: 130,
                                height: 15,
                                props: { fontSize: 12, fontWeight: 'normal', color: 'inkSoft', align: 'start', lines: 1 },
                              }),
                            (l) => l.type === 'artist'
                          )}
                          {toggleItem(
                            'Me gusta',
                            hasLike,
                            () =>
                              createBaseLayer({
                                id: `mini-like-${uid}`,
                                name: 'Me gusta',
                                type: 'button',
                                x: 0,
                                y: 0,
                                width: 34,
                                height: 34,
                                corner: 17,
                                props: { callerType: 'action', action: 'like', color: 'accent', fillColor: '#00000000' },
                              }),
                            (l) => l.type === 'button' && l.props.action === 'like'
                          )}
                          {toggleItem(
                            'Play / Pausa',
                            hasPlay,
                            () =>
                              createBaseLayer({
                                id: `mini-play-${uid}`,
                                name: 'Play / Pausa',
                                type: 'button',
                                x: 0,
                                y: 0,
                                width: 38,
                                height: 38,
                                corner: 19,
                                props: { callerType: 'action', action: 'playPause', color: 'ink', fillColor: 'accent' },
                              }),
                            (l) => l.type === 'button' && l.props.action === 'playPause'
                          )}
                          {toggleItem(
                            'Siguiente',
                            hasNext,
                            () =>
                              createBaseLayer({
                                id: `mini-next-${uid}`,
                                name: 'Siguiente',
                                type: 'button',
                                x: 0,
                                y: 0,
                                width: 34,
                                height: 34,
                                corner: 17,
                                props: { callerType: 'action', action: 'next', color: 'ink', fillColor: '#22FFFFFF' },
                              }),
                            (l) => l.type === 'button' && l.props.action === 'next'
                          )}
                          {toggleItem(
                            'Progreso',
                            hasProgress,
                            () => createMiniBlock('progress'),
                            (l) => l.type === 'progress'
                          )}
                          {toggleItem(
                            'Visualizador',
                            hasViz,
                            () => createMiniBlock('visualizer'),
                            (l) => l.type === 'visualizer'
                          )}
                        </>
                      );
                    })()}
                  </div>
                </div>
              </div>

              {(() => {
                const maxChildH = mini.height ?? 64;
                const tallChildren = mini.layers.filter(
                  (l) => l.visible && (l.height ?? 0) > maxChildH
                );
                if (tallChildren.length === 0) return null;
                return (
                  <div className="flex items-start gap-2 p-2 rounded-[6px] bg-amber-50 dark:bg-amber-950/45 border border-amber-500/45 text-[10.5px] text-amber-800 dark:text-amber-200">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-400" />
                    <span>
                      Altura excesiva en {tallChildren.length} bloque(s) ({tallChildren.map((t) => `${t.name} ${Math.round(t.height)}dp`).join(', ')}) — supera el alto de la píldora ({maxChildH} dp).
                    </span>
                  </div>
                );
              })()}

              {/* Collapsible Advanced Controls & Full Block Palette */}
              <div className="border-t border-[var(--studio-hairline)] pt-2 space-y-2">
                <button
                  type="button"
                  onClick={() => setShowAdvancedMini((v) => !v)}
                  className="w-full px-2.5 py-1.5 rounded-[6px] bg-[var(--studio-bg)] hover:bg-[var(--studio-card)] border border-[var(--studio-hairline)] flex items-center justify-between text-[11px] font-medium text-[#D6D6D6]"
                >
                  <span>
                    Personalización avanzada (alineación, escala y todos los bloques)
                  </span>
                  <span className="text-[var(--studio-text-muted)] font-mono text-[10px]">
                    {showAdvancedMini ? 'Ocultar ▲' : 'Mostrar ▼'}
                  </span>
                </button>

                {showAdvancedMini && (
                  <div className="p-2.5 rounded-[6px] bg-[var(--studio-bg)] border border-[var(--studio-hairline)] space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs items-start">
                      <label className="block">
                        <span className="text-[11px] text-[var(--studio-text-secondary)]" title="align">Alineación</span>
                        <select
                          value={mini.align || 'start'}
                          onChange={(e) =>
                            updateMini({ align: e.target.value as MochyMiniConfig['align'] }, 'Alineación mini')
                          }
                          className="mt-1 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-1 text-[var(--studio-text)]"
                        >
                          <option value="start">Inicio</option>
                          <option value="center">Centro</option>
                          <option value="end">Final</option>
                        </select>
                      </label>

                      <RangeNumberInput
                        label="Padding"
                        manifestKey="padding"
                        value={mini.padding ?? 0}
                        min={0}
                        max={32}
                        step={1}
                        unit="dp"
                        defaultValue={0}
                        showMetaHint
                        showSlider
                        compact
                        onChange={(num) => updateMini({ padding: num }, 'Padding mini')}
                      />

                      <RangeNumberInput
                        label="Escala"
                        manifestKey="scale"
                        value={mini.scale ?? 1}
                        min={0.5}
                        max={2}
                        step={0.05}
                        unit="×"
                        defaultValue={1}
                        showMetaHint
                        showSlider
                        compact
                        onChange={(num) => updateMini({ scale: num }, 'Escala mini')}
                      />
                    </div>

                    <div className="space-y-1.5 pt-2 border-t border-[var(--studio-hairline)]">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-white">
                          Añadir bloque ({mini.layers.length}/{MOCHY_LIMITS.MAX_BLOCKS_PER_LIST})
                        </span>
                        <span className="text-[10px] font-mono text-[var(--studio-text-muted)] tabular-nums">
                          Solo 1 fila horizontal
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {MINI_ALLOWED_BLOCKS.map((bType) => (
                          <button
                            key={bType}
                            type="button"
                            disabled={mini.layers.length >= MOCHY_LIMITS.MAX_BLOCKS_PER_LIST}
                            onClick={() => {
                              const created = createMiniBlock(bType);
                              updateMini({ layers: [...mini.layers, created] }, `Añadir ${bType} al mini`);
                              setSelectedMiniLayerId(created.id);
                            }}
                            className="px-2 py-1 rounded-[6px] bg-[var(--studio-bg)] hover:bg-[var(--studio-hover)] border border-[var(--studio-hairline)] disabled:opacity-40 text-[11px] text-[var(--studio-text)] flex items-center gap-1"
                          >
                            <Plus className="w-3 h-3 text-[var(--studio-text-muted)]" />
                            <span>{MINI_BLOCK_LABELS[bType] || bType}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="px-2 py-1.5 rounded-[6px] bg-[var(--studio-deep)] border border-[#333333] text-[10px] text-[var(--studio-text-secondary)]">
                      Solo teléfono vertical (retrato): Mochy recomienda botones de <strong className="text-[var(--studio-text)]">36 dp</strong> y texto de <strong className="text-[var(--studio-text)]">14 sp</strong>. El mini se desvanece a mitad de la apertura del reproductor.
                    </div>
                  </div>
                )}
              </div>

              {/* Ordered row chips + item list */}
              <div className="space-y-2">
                {mini.layers.length === 0 ? (
                  <div className="p-3 rounded border border-red-500/50 bg-red-950/30 text-xs text-red-700 dark:text-red-300">
                    <code>mini.blocks</code> exige al menos 1 bloque válido para compilar.
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {mini.layers.map((blk, idx) => {
                      const isSel = selectedMiniLayer?.id === blk.id;
                      const grp = blk.parentGroupId
                        ? mini.groups?.find((g) => g.id === blk.parentGroupId)
                        : undefined;
                      return (
                        <div
                          key={blk.id}
                          onClick={() => setSelectedMiniLayerId(blk.id)}
                          className={`p-2 rounded-[6px] border cursor-pointer flex items-center justify-between gap-2 text-xs transition-colors ${
                            isSel
                              ? 'bg-[var(--studio-raised)] border-[#2680eb]/60'
                              : 'bg-[var(--studio-card)] border-[var(--studio-hairline)] hover:border-[var(--studio-hairline)]'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="px-1.5 py-0.5 rounded bg-[var(--studio-deep)] font-mono text-[10px] text-sky-700 dark:text-sky-300 shrink-0">
                              {blk.type}
                            </span>
                            <span className="font-medium text-white truncate">{blk.name}</span>
                            {grp && (
                              <span className="px-1.5 py-0.5 rounded bg-[var(--studio-raised)] text-[10px] font-mono text-[var(--studio-text-secondary)] shrink-0">
                                {grp.layoutMode || 'column'}: {grp.name}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={(e) => {
                                e.stopPropagation();
                                moveMiniLayer(idx, -1);
                              }}
                              title="Mover a la izquierda"
                              className="p-1 rounded hover:bg-[var(--studio-raised)] disabled:opacity-30 text-[var(--studio-text-secondary)]"
                            >
                              <ArrowLeft className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === mini.layers.length - 1}
                              onClick={(e) => {
                                e.stopPropagation();
                                moveMiniLayer(idx, 1);
                              }}
                              title="Mover a la derecha"
                              className="p-1 rounded hover:bg-[var(--studio-raised)] disabled:opacity-30 text-[var(--studio-text-secondary)]"
                            >
                              <ArrowRight className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={mini.layers.length <= 1}
                              onClick={(e) => {
                                e.stopPropagation();
                                updateMini(
                                  { layers: mini.layers.filter((l) => l.id !== blk.id) },
                                  'Eliminar bloque de mini'
                                );
                              }}
                              title="Eliminar bloque"
                              className="p-1 rounded hover:bg-rose-500/20 disabled:opacity-30 text-[var(--studio-text-muted)] hover:text-rose-700 dark:text-rose-300"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Selected Mini Block Inline Editor — Coherent per Block & Option */}
              {selectedMiniLayer && (() => {
                const miniAppCaps = getLayerAppearanceCapabilities(selectedMiniLayer);
                const mType = selectedMiniLayer.type;
                const isTextOrTime =
                  mType === 'title' ||
                  mType === 'artist' ||
                  mType === 'album' ||
                  mType === 'text' ||
                  mType === 'time';
                const mBarStyle = selectedMiniLayer.props.barStyle || 'line';
                const isCustomMiniProgress =
                  mBarStyle === 'dot' ||
                  mBarStyle === 'gradient' ||
                  mBarStyle === 'glass' ||
                  mBarStyle === 'glow' ||
                  mBarStyle === 'segments' ||
                  mBarStyle === 'wavy';
                const mVizStyle = selectedMiniLayer.props.vizStyle || 'bars';
                const mShapeKind = selectedMiniLayer.props.shapeKind || 'rect';
                const isMiniButtonIconOnly = miniAppCaps.isButtonIconOnly;

                return (
                  <div className="p-3 rounded-[8px] bg-[var(--studio-bg)] border border-[var(--studio-hairline)] space-y-3 text-xs">
                    <div className="flex items-center justify-between border-b border-[var(--studio-hairline)] pb-2">
                      <span className="font-semibold text-[var(--studio-text)]">
                        Editando bloque: <code className="text-[var(--studio-text-muted)]">{mType}</code>
                      </span>
                      <input
                        type="text"
                        value={selectedMiniLayer.name}
                        onChange={(e) => updateMiniLayer(selectedMiniLayer.id, { name: e.target.value }, 'Nombre bloque mini')}
                        className="w-36 bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-0.5 text-[11px] text-[var(--studio-text)]"
                      />
                    </div>

                    {/* Dimensiones adaptadas al tipo real en fila mini */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {mType === 'button' && !miniAppCaps.isButtonBoxCompiled ? (
                        <RangeNumberInput
                          label="Tamaño (size)"
                          manifestKey="size"
                          value={Math.round(Math.min(selectedMiniLayer.width, selectedMiniLayer.height))}
                          min={24}
                          max={56}
                          unit="dp"
                          defaultValue={34}
                          showMetaHint
                          showSlider
                          compact
                          onChange={(num) =>
                            updateMiniLayer(selectedMiniLayer.id, { width: num, height: num }, 'Tamaño botón mini')
                          }
                        />
                      ) : (
                        <>
                          {(!isTextOrTime &&
                            (mType !== 'visualizer' ||
                              mVizStyle === 'gradient' ||
                              mVizStyle === 'glow' ||
                              mVizStyle === 'dual' ||
                              mVizStyle === 'segments') &&
                            (mType !== 'progress' || isCustomMiniProgress) &&
                            mType !== 'row' &&
                            mType !== 'column') && (
                            <RangeNumberInput
                              label="Ancho"
                              manifestKey="width"
                              value={selectedMiniLayer.width}
                              min={mType === 'shape' && mShapeKind === 'line' ? 8 : 12}
                              max={280}
                              unit="dp"
                              defaultValue={mType === 'progress' ? 96 : 40}
                              showMetaHint
                              showSlider
                              compact
                              onChange={(num) =>
                                updateMiniLayer(
                                  selectedMiniLayer.id,
                                  mType === 'shape' && mShapeKind === 'circle'
                                    ? { width: num, height: num }
                                    : { width: num },
                                  'Ancho bloque mini'
                                )
                              }
                            />
                          )}
                          {(!isTextOrTime &&
                            (mType !== 'progress' || isCustomMiniProgress) &&
                            mType !== 'row' &&
                            mType !== 'column') && (
                            <RangeNumberInput
                              label={mType === 'shape' && mShapeKind === 'line' ? 'Grosor línea' : 'Alto'}
                              manifestKey="height"
                              value={selectedMiniLayer.height}
                              min={mType === 'shape' && mShapeKind === 'line' ? 1 : 8}
                              max={56}
                              unit="dp"
                              defaultValue={24}
                              showMetaHint
                              showSlider
                              compact
                              onChange={(num) =>
                                updateMiniLayer(
                                  selectedMiniLayer.id,
                                  mType === 'shape' && mShapeKind === 'circle'
                                    ? { width: num, height: num }
                                    : { height: num },
                                  'Alto bloque mini'
                                )
                              }
                            />
                          )}
                        </>
                      )}

                      <RangeNumberInput
                        label="Opacidad"
                        manifestKey="opacity"
                        value={selectedMiniLayer.opacity}
                        min={0}
                        max={1}
                        step={0.05}
                        defaultValue={1}
                        showMetaHint
                        showSlider
                        compact
                        onChange={(num) => updateMiniLayer(selectedMiniLayer.id, { opacity: num }, 'Opacidad bloque mini')}
                      />

                      {miniAppCaps.supportsCorner && (
                        <RangeNumberInput
                          label="Esquinas"
                          manifestKey="corner"
                          value={selectedMiniLayer.corner}
                          min={0}
                          max={32}
                          unit="dp"
                          defaultValue={8}
                          showMetaHint
                          showSlider
                          compact
                          onChange={(num) => updateMiniLayer(selectedMiniLayer.id, { corner: num }, 'Esquinas mini')}
                        />
                      )}
                    </div>

                    {isTextOrTime && (
                      <div className="space-y-2.5">
                        {mType === 'text' && (
                          <label className="block">
                            <span className="text-[11px] text-[var(--studio-text-secondary)]">Texto / Tokens</span>
                            <input
                              type="text"
                              value={selectedMiniLayer.props.text || ''}
                              onChange={(e) =>
                                updateMiniLayer(
                                  selectedMiniLayer.id,
                                  { props: { ...selectedMiniLayer.props, text: e.target.value } },
                                  'Texto mini'
                                )
                              }
                              placeholder="{title} - {artist}"
                              className="mt-1 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-1 font-mono text-[var(--studio-text)]"
                            />
                          </label>
                        )}

                        {mType === 'time' && (
                          <label className="block">
                            <span className="text-[11px] text-[var(--studio-text-secondary)]" title="show">Mostrar tiempo</span>
                            <select
                              value={selectedMiniLayer.props.timeShow || 'elapsed'}
                              onChange={(e) =>
                                updateMiniLayer(
                                  selectedMiniLayer.id,
                                  { props: { ...selectedMiniLayer.props, timeShow: e.target.value as 'elapsed' | 'length' | 'remaining' } },
                                  'Modo tiempo mini'
                                )
                              }
                              className="mt-1 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-1 text-[var(--studio-text)]"
                            >
                              <option value="elapsed">Transcurrido</option>
                              <option value="remaining">Restante</option>
                              <option value="length">Duración total</option>
                            </select>
                          </label>
                        )}

                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 items-start">
                          <RangeNumberInput
                            label="Tamaño fuente"
                            manifestKey="size"
                            value={selectedMiniLayer.props.fontSize ?? (mType === 'title' ? 13 : 11)}
                            min={8}
                            max={24}
                            unit="sp"
                            defaultValue={12}
                            showMetaHint
                            showSlider
                            compact
                            onChange={(num) =>
                              updateMiniLayer(
                                selectedMiniLayer.id,
                                { props: { ...selectedMiniLayer.props, fontSize: num } },
                                'Fuente mini'
                              )
                            }
                          />
                          <label className="block">
                            <span className="text-[11px] text-[var(--studio-text-secondary)]">Peso</span>
                            <select
                              value={selectedMiniLayer.props.fontWeight || (mType === 'title' ? 'bold' : 'medium')}
                              onChange={(e) =>
                                updateMiniLayer(
                                  selectedMiniLayer.id,
                                  { props: { ...selectedMiniLayer.props, fontWeight: e.target.value as 'normal' | 'medium' | 'semibold' | 'bold' } },
                                  'Peso fuente mini'
                                )
                              }
                              className="mt-1 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-1 text-[var(--studio-text)]"
                            >
                              <option value="normal">Normal</option>
                              <option value="medium">Medium</option>
                              <option value="semibold">Semibold</option>
                              <option value="bold">Bold</option>
                            </select>
                          </label>
                          <label className="block">
                            <span className="text-[11px] text-[var(--studio-text-secondary)]">Alineación</span>
                            <select
                              value={selectedMiniLayer.props.align || 'start'}
                              onChange={(e) =>
                                updateMiniLayer(
                                  selectedMiniLayer.id,
                                  { props: { ...selectedMiniLayer.props, align: e.target.value as 'start' | 'center' | 'end' } },
                                  'Alineación texto mini'
                                )
                              }
                              className="mt-1 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-1 text-[var(--studio-text)]"
                            >
                              <option value="start">Izquierda</option>
                              <option value="center">Centro</option>
                              <option value="end">Derecha</option>
                            </select>
                          </label>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-start">
                          <ColorField
                            label="Color"
                            value={selectedMiniLayer.props.color || 'ink'}
                            onChange={(c) =>
                              updateMiniLayer(
                                selectedMiniLayer.id,
                                { props: { ...selectedMiniLayer.props, color: c } },
                                'Color texto mini'
                              )
                            }
                            fallback="#FFFFFF"
                            allowAlpha
                            allowTokens
                            compact
                          />
                          {mType !== 'time' && (
                            <RangeNumberInput
                              label="Líneas máx."
                              manifestKey="lines"
                              value={selectedMiniLayer.props.lines ?? 1}
                              min={1}
                              max={2}
                              defaultValue={1}
                              showMetaHint
                              compact
                              onChange={(num) =>
                                updateMiniLayer(
                                  selectedMiniLayer.id,
                                  { props: { ...selectedMiniLayer.props, lines: num } },
                                  'Líneas mini'
                                )
                              }
                            />
                          )}
                        </div>
                      </div>
                    )}

                    {mType === 'button' && (
                      <div className="space-y-2.5">
                        <CallerSelector
                          context="mini"
                          project={project}
                          compact
                          value={{
                            callerType: selectedMiniLayer.props.callerType || 'action',
                            action: selectedMiniLayer.props.action,
                            sheet: selectedMiniLayer.props.sheet,
                            sheetPage: selectedMiniLayer.props.sheetPage,
                            openSheet: selectedMiniLayer.props.openSheet,
                            route: selectedMiniLayer.props.route,
                            toggle: selectedMiniLayer.props.toggle,
                            setKey: selectedMiniLayer.props.setKey,
                            setValue: selectedMiniLayer.props.setValue,
                            toggleSetting: selectedMiniLayer.props.toggleSetting,
                            setSettingKey: selectedMiniLayer.props.setSettingKey,
                            setSettingValue: selectedMiniLayer.props.setSettingValue,
                            link: selectedMiniLayer.props.link,
                            page: selectedMiniLayer.props.page,
                            search: selectedMiniLayer.props.search,
                          }}
                          onChange={(callerPatch) =>
                            updateMiniLayer(
                              selectedMiniLayer.id,
                              { props: { ...selectedMiniLayer.props, ...callerPatch } },
                              'Caller botón mini'
                            )
                          }
                        />

                        {(() => {
                          const miniCallerType =
                            selectedMiniLayer.props.callerType ||
                            (selectedMiniLayer.props.action ? 'action' : 'action');
                          const miniAct =
                            miniCallerType === 'action' ? selectedMiniLayer.props.action || 'like' : '';
                          const isMiniPlayPause = miniAct === 'playPause' || miniAct === 'play';
                          const miniBtnKind =
                            selectedMiniLayer.props.buttonKind ||
                            (selectedMiniLayer.props.buttonImage || selectedMiniLayer.props.buttonImageOn
                              ? 'image'
                              : selectedMiniLayer.props.svgPathD
                              ? 'svg'
                              : 'icon');
                          const showMiniDualOn = true;
                          const isMiniStatefulBtn = miniAppCaps.isStatefulButtonCaller;
                          const offLabel = isMiniPlayPause
                            ? 'Pausa / Reposo (image)'
                            : miniAct === 'like'
                            ? 'Sin Me Gusta (image)'
                            : isMiniStatefulBtn
                            ? 'Desactivado (image)'
                            : 'Activa (image)';
                          const onLabel = isMiniPlayPause
                            ? 'Reproduciendo (imageOn)'
                            : miniAct === 'like'
                            ? 'Con Me Gusta (imageOn)'
                            : isMiniStatefulBtn
                            ? 'Activo (imageOn)'
                            : 'Pulsada (imageOn)';

                          const handleMiniImgUpload = (
                            e: React.ChangeEvent<HTMLInputElement>,
                            field: 'buttonImage' | 'buttonImageOn'
                          ) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            readTabImageAsDataUrl(file, (url) => {
                              updateMiniLayer(
                                selectedMiniLayer.id,
                                {
                                  props: {
                                    ...selectedMiniLayer.props,
                                    buttonKind: 'image',
                                    [field]: url,
                                  },
                                },
                                field === 'buttonImage'
                                  ? 'Subir imagen botón mini'
                                  : 'Subir imagen activa botón mini'
                              );
                            });
                            e.target.value = '';
                          };

                          return (
                            <div className="space-y-2 pt-1">
                              <span className="text-[11px] text-[var(--studio-text-muted)] block">
                                Apariencia del botón
                              </span>
                              <div className="grid grid-cols-3 gap-1 p-0.5 rounded bg-[var(--studio-bg)] border border-[var(--studio-hairline)]">
                                {(
                                  [
                                    { id: 'icon', label: 'Icono Mochy' },
                                    { id: 'image', label: 'Imagen' },
                                    { id: 'svg', label: 'SVG' },
                                  ] as const
                                ).map((k) => (
                                  <button
                                    key={k.id}
                                    type="button"
                                    onClick={() =>
                                      updateMiniLayer(
                                        selectedMiniLayer.id,
                                        {
                                          props: {
                                            ...selectedMiniLayer.props,
                                            buttonKind: k.id,
                                          },
                                        },
                                        `Apariencia botón mini: ${k.label}`
                                      )
                                    }
                                    className={`py-1 rounded text-[10px] font-medium transition-colors ${
                                      miniBtnKind === k.id
                                        ? 'bg-sky-500/25 text-sky-800 dark:text-sky-200'
                                        : 'text-[var(--studio-text-muted)] hover:text-[var(--studio-text)]'
                                    }`}
                                  >
                                    {k.label}
                                  </button>
                                ))}
                              </div>

                              {miniBtnKind === 'image' && (
                                <div className="space-y-2">
                                  <div
                                    className={`grid ${
                                      showMiniDualOn ? 'grid-cols-2' : 'grid-cols-1'
                                    } gap-2`}
                                  >
                                    <div className="p-2 rounded bg-[var(--studio-bg)] border border-[var(--studio-hairline)] space-y-1.5">
                                      <div className="text-[10px] text-[var(--studio-text-secondary)] font-medium truncate">
                                        {offLabel}
                                      </div>
                                      <div className="flex items-center gap-2">
                                        <div className="w-8 h-8 rounded bg-black/35 border border-[var(--studio-hairline)] flex items-center justify-center shrink-0 overflow-hidden">
                                          {selectedMiniLayer.props.buttonImage ? (
                                            <img
                                              src={selectedMiniLayer.props.buttonImage}
                                              alt=""
                                              className="w-6 h-6 object-contain"
                                            />
                                          ) : (
                                            <Upload className="w-3.5 h-3.5 text-sky-400" />
                                          )}
                                        </div>
                                        <div className="flex flex-col gap-1 min-w-0">
                                          <label className="px-1.5 py-0.5 rounded bg-[var(--studio-deep)] hover:bg-[var(--studio-hover)] border border-[var(--studio-hairline)] cursor-pointer text-[10px] text-[var(--studio-text)] text-center">
                                            {selectedMiniLayer.props.buttonImage
                                              ? 'Cambiar'
                                              : 'Subir'}
                                            <input
                                              type="file"
                                              accept="image/png,image/jpeg,image/webp,image/gif"
                                              onChange={(e) =>
                                                handleMiniImgUpload(e, 'buttonImage')
                                              }
                                              className="hidden"
                                            />
                                          </label>
                                          {selectedMiniLayer.props.buttonImage && (
                                            <button
                                              type="button"
                                              onClick={() =>
                                                updateMiniLayer(
                                                  selectedMiniLayer.id,
                                                  {
                                                    props: {
                                                      ...selectedMiniLayer.props,
                                                      buttonImage: undefined,
                                                    },
                                                  },
                                                  'Quitar imagen botón mini'
                                                )
                                              }
                                              className="text-[10px] text-rose-700 dark:text-rose-300 hover:underline text-left"
                                            >
                                              Quitar
                                            </button>
                                          )}
                                        </div>
                                      </div>
                                    </div>

                                    {showMiniDualOn && (
                                      <div className="p-2 rounded bg-[var(--studio-bg)] border border-[var(--studio-hairline)] space-y-1.5">
                                        <div className="text-[10px] text-[var(--studio-text-secondary)] font-medium truncate">
                                          {onLabel}
                                        </div>
                                        <div className="flex items-center gap-2">
                                          <div className="w-8 h-8 rounded bg-black/35 border border-[var(--studio-hairline)] flex items-center justify-center shrink-0 overflow-hidden">
                                            {selectedMiniLayer.props.buttonImageOn ? (
                                              <img
                                                src={selectedMiniLayer.props.buttonImageOn}
                                                alt=""
                                                className="w-6 h-6 object-contain"
                                              />
                                            ) : (
                                              <Upload className="w-3.5 h-3.5 text-[var(--studio-text-muted)]" />
                                            )}
                                          </div>
                                          <div className="flex flex-col gap-1 min-w-0">
                                            <label className="px-1.5 py-0.5 rounded bg-[var(--studio-deep)] hover:bg-[var(--studio-hover)] border border-[var(--studio-hairline)] cursor-pointer text-[10px] text-[var(--studio-text)] text-center">
                                              {selectedMiniLayer.props.buttonImageOn
                                                ? 'Cambiar'
                                                : 'Subir'}
                                              <input
                                                type="file"
                                                accept="image/png,image/jpeg,image/webp,image/gif"
                                                onChange={(e) =>
                                                  handleMiniImgUpload(e, 'buttonImageOn')
                                                }
                                                className="hidden"
                                              />
                                            </label>
                                            {selectedMiniLayer.props.buttonImageOn && (
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  updateMiniLayer(
                                                    selectedMiniLayer.id,
                                                    {
                                                      props: {
                                                        ...selectedMiniLayer.props,
                                                        buttonImageOn: undefined,
                                                      },
                                                    },
                                                    'Quitar imagen activa mini'
                                                  )
                                                }
                                                className="text-[10px] text-rose-700 dark:text-rose-300 hover:underline text-left"
                                              >
                                                Quitar
                                              </button>
                                            )}
                                          </div>
                                        </div>
                                      </div>
                                    )}
                                  </div>

                                  {!isMiniStatefulBtn && (
                                    <div className="text-[10px] text-[var(--studio-text-muted)]">
                                      Esta acción no alterna estado en Mochy; Pulsada (imageOn) es opcional.
                                    </div>
                                  )}

                                  <label className="flex items-center gap-2 cursor-pointer text-[11px] text-[var(--studio-text-secondary)]">
                                    <input
                                      type="checkbox"
                                      checked={Boolean(
                                        selectedMiniLayer.props.buttonImageTint
                                      )}
                                      onChange={(e) =>
                                        updateMiniLayer(
                                          selectedMiniLayer.id,
                                          {
                                            props: {
                                              ...selectedMiniLayer.props,
                                              buttonImageTint: e.target.checked,
                                            },
                                          },
                                          'Teñir imagen mini'
                                        )
                                      }
                                    />
                                    <span>Teñir imagen con el color del icono</span>
                                  </label>
                                </div>
                              )}

                              {miniBtnKind === 'svg' && (
                                <SvgLibraryPicker
                                  svgPathD={selectedMiniLayer.props.svgPathD}
                                  svgRawCode={selectedMiniLayer.props.svgRawCode}
                                  viewBox={selectedMiniLayer.props.viewBox}
                                  svgStrokeWidth={selectedMiniLayer.props.svgStrokeWidth}
                                  onChangeSvg={(patch, lbl) =>
                                    updateMiniLayer(
                                      selectedMiniLayer.id,
                                      {
                                        props: {
                                          ...selectedMiniLayer.props,
                                          buttonKind: 'svg',
                                          ...patch,
                                        },
                                      },
                                      lbl || 'Editar SVG botón mini'
                                    )
                                  }
                                  onUseAsPng={(pngDataUrl) =>
                                    updateMiniLayer(
                                      selectedMiniLayer.id,
                                      {
                                        props: {
                                          ...selectedMiniLayer.props,
                                          buttonKind: 'image',
                                          buttonImage: pngDataUrl,
                                        },
                                      },
                                      'Convertir SVG a imagen PNG'
                                    )
                                  }
                                />
                              )}

                              <label className="block">
                                <span className="text-[11px] text-[var(--studio-text-muted)]">
                                  Texto del botón (vacío = solo icono)
                                </span>
                                <input
                                  type="text"
                                  placeholder="ej. Letras, Cola, o vacío"
                                  value={selectedMiniLayer.props.text || ''}
                                  onChange={(e) =>
                                    updateMiniLayer(
                                      selectedMiniLayer.id,
                                      {
                                        props: {
                                          ...selectedMiniLayer.props,
                                          text: e.target.value,
                                        },
                                      },
                                      'Texto botón mini'
                                    )
                                  }
                                  className="mt-1 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-1 text-[11px] text-[var(--studio-text)]"
                                />
                              </label>
                            </div>
                          );
                        })()}

                        <label className="flex items-center gap-2 text-[11px] text-[var(--studio-text)] cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={isMiniButtonIconOnly}
                            onChange={(e) =>
                              updateMiniLayer(
                                selectedMiniLayer.id,
                                {
                                  props: {
                                    ...selectedMiniLayer.props,
                                    fillColor: e.target.checked ? 'none' : '#26FFFFFF',
                                  },
                                },
                                e.target.checked ? 'Botón mini solo icono' : 'Botón mini con fondo'
                              )
                            }
                          />
                          <span>Solo icono (sin círculo/fondo detrás)</span>
                        </label>
                        <div className={`grid gap-2.5 ${isMiniButtonIconOnly ? 'grid-cols-1' : 'grid-cols-2'}`}>
                          {(selectedMiniLayer.props.buttonKind !== 'image' ||
                            Boolean(selectedMiniLayer.props.buttonImageTint) ||
                            Boolean(selectedMiniLayer.props.text?.trim())) && (
                            <ColorField
                              label="Color icono"
                              value={selectedMiniLayer.props.color || 'ink'}
                              onChange={(c) =>
                                updateMiniLayer(
                                  selectedMiniLayer.id,
                                  { props: { ...selectedMiniLayer.props, color: c } },
                                  'Color botón mini'
                                )
                              }
                              fallback="#FFFFFF"
                              allowAlpha
                              allowTokens
                              stacked
                            />
                          )}
                          {!isMiniButtonIconOnly && (
                            <ColorField
                              label="Fondo botón"
                              value={selectedMiniLayer.props.fillColor || '#26FFFFFF'}
                              onChange={(c) =>
                                updateMiniLayer(
                                  selectedMiniLayer.id,
                                  { props: { ...selectedMiniLayer.props, fillColor: c } },
                                  'Fondo botón mini'
                                )
                              }
                              fallback="#26FFFFFF"
                              allowAlpha
                              allowNone
                              allowTokens
                              stacked
                            />
                          )}
                        </div>
                      </div>
                    )}

                    {mType === 'progress' && (
                      <div className="space-y-2.5">
                        <label className="block">
                          <span className="text-[11px] text-[var(--studio-text-secondary)]" title="style">Estilo de barra</span>
                          <select
                            value={mBarStyle}
                            onChange={(e) =>
                              updateMiniLayer(
                                selectedMiniLayer.id,
                                { props: { ...selectedMiniLayer.props, barStyle: e.target.value as LayerNode['props']['barStyle'] } },
                                'Estilo progreso mini'
                              )
                            }
                            className="mt-1 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-1 text-[var(--studio-text)]"
                          >
                            <option value="line">Línea fina</option>
                            <option value="thick">Gruesa</option>
                            <option value="pill">Cápsula</option>
                            <option value="dot">Puntero luminoso</option>
                            <option value="gradient">Degradado dual</option>
                            <option value="glass">Cristal</option>
                            <option value="glow">Neón</option>
                            <option value="segments">Segmentada</option>
                            <option value="wavy">Onda viva AGSL</option>
                          </select>
                        </label>
                        {isCustomMiniProgress && (
                          <RangeNumberInput
                            label="Grosor de barra"
                            manifestKey="height"
                            value={selectedMiniLayer.props.progressBarHeight ?? 6}
                            min={2}
                            max={16}
                            unit="dp"
                            defaultValue={6}
                            showMetaHint
                            showSlider
                            onChange={(num) =>
                              updateMiniLayer(
                                selectedMiniLayer.id,
                                { props: { ...selectedMiniLayer.props, progressBarHeight: num } },
                                'Grosor progreso mini'
                              )
                            }
                          />
                        )}
                        <div className={`grid gap-2.5 ${mBarStyle === 'gradient' ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-2'}`}>
                          <ColorField
                            label="Color activo"
                            value={selectedMiniLayer.props.color || 'accent'}
                            onChange={(c) =>
                              updateMiniLayer(
                                selectedMiniLayer.id,
                                { props: { ...selectedMiniLayer.props, color: c } },
                                'Color indicador mini'
                              )
                            }
                            fallback="#38BDF8"
                            allowAlpha
                            allowTokens
                            stacked
                          />
                          {mBarStyle === 'gradient' && (
                            <ColorField
                              label="2º color"
                              value={selectedMiniLayer.props.activeColor || '#A855F7'}
                              onChange={(c) =>
                                updateMiniLayer(
                                  selectedMiniLayer.id,
                                  { props: { ...selectedMiniLayer.props, activeColor: c } },
                                  'Segundo color progreso mini'
                                )
                              }
                              fallback="#A855F7"
                              allowAlpha
                              allowTokens
                              stacked
                            />
                          )}
                          <ColorField
                            label="Pista base"
                            value={selectedMiniLayer.props.trackColor || '#33FFFFFF'}
                            onChange={(c) =>
                              updateMiniLayer(
                                selectedMiniLayer.id,
                                { props: { ...selectedMiniLayer.props, trackColor: c } },
                                'Pista mini'
                              )
                            }
                            fallback="#33FFFFFF"
                            allowAlpha
                            allowTokens
                            stacked
                          />
                        </div>
                      </div>
                    )}

                    {mType === 'visualizer' && (
                      <div className="space-y-2.5">
                        <div className="grid grid-cols-2 gap-2.5">
                          <label className="block">
                            <span className="text-[11px] text-[var(--studio-text-secondary)]" title="style">Estilo</span>
                            <select
                              value={mVizStyle}
                              onChange={(e) =>
                                updateMiniLayer(
                                  selectedMiniLayer.id,
                                  { props: { ...selectedMiniLayer.props, vizStyle: e.target.value as LayerNode['props']['vizStyle'] } },
                                  'Estilo espectro mini'
                                )
                              }
                              className="mt-1 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-1 text-[var(--studio-text)]"
                            >
                              <option value="bars">Barras</option>
                              <option value="mirror">Espejo</option>
                              <option value="wave">Onda</option>
                              <option value="dots">Puntos</option>
                              <option value="ring">Anillo</option>
                              <option value="gradient">Degradado AGSL</option>
                              <option value="glow">Neón Halo AGSL</option>
                              <option value="dual">Onda Dual AGSL</option>
                              <option value="segments">LED Matriz AGSL</option>
                            </select>
                          </label>
                          <ColorField
                            label="Color activo"
                            value={selectedMiniLayer.props.color || 'accent'}
                            onChange={(c) =>
                              updateMiniLayer(
                                selectedMiniLayer.id,
                                { props: { ...selectedMiniLayer.props, color: c } },
                                'Color espectro mini'
                              )
                            }
                            fallback="#38BDF8"
                            allowAlpha
                            allowTokens
                            stacked
                          />
                        </div>
                        {(mVizStyle === 'gradient' ||
                          mVizStyle === 'glow' ||
                          mVizStyle === 'dual' ||
                          mVizStyle === 'segments') && (
                          <div className={`grid gap-2.5 ${mVizStyle === 'segments' ? 'grid-cols-2' : 'grid-cols-1'}`}>
                            <ColorField
                              label={
                                mVizStyle === 'gradient'
                                  ? 'Color superior'
                                  : mVizStyle === 'segments'
                                  ? 'Color pico LED'
                                  : mVizStyle === 'glow'
                                  ? 'Color halo neón'
                                  : 'Segunda onda'
                              }
                              value={
                                selectedMiniLayer.props.activeColor ||
                                (mVizStyle === 'segments'
                                  ? '#F43F5E'
                                  : mVizStyle === 'glow'
                                  ? '#22D3EE'
                                  : mVizStyle === 'gradient'
                                  ? '#EC4899'
                                  : '#A855F7')
                              }
                              onChange={(c) =>
                                updateMiniLayer(
                                  selectedMiniLayer.id,
                                  { props: { ...selectedMiniLayer.props, activeColor: c } },
                                  'Segundo color espectro mini'
                                )
                              }
                              fallback="#A855F7"
                              allowAlpha
                              allowTokens
                              stacked
                            />
                            {mVizStyle === 'segments' && (
                              <ColorField
                                label="Celdas apagadas"
                                value={selectedMiniLayer.props.trackColor || '#22FFFFFF'}
                                onChange={(c) =>
                                  updateMiniLayer(
                                    selectedMiniLayer.id,
                                    { props: { ...selectedMiniLayer.props, trackColor: c } },
                                    'Celdas apagadas mini'
                                  )
                                }
                                fallback="#22FFFFFF"
                                allowAlpha
                                allowTokens
                                stacked
                              />
                            )}
                          </div>
                        )}
                        <div className="grid grid-cols-2 gap-2.5">
                          <RangeNumberInput
                            label={mVizStyle === 'wave' || mVizStyle === 'dual' ? 'Puntos onda' : mVizStyle === 'dots' ? 'Puntos' : 'Cantidad'}
                            manifestKey="count"
                            value={selectedMiniLayer.props.vizCount ?? 6}
                            min={4}
                            max={24}
                            defaultValue={6}
                            showMetaHint
                            showSlider
                            compact
                            onChange={(num) =>
                              updateMiniLayer(
                                selectedMiniLayer.id,
                                { props: { ...selectedMiniLayer.props, vizCount: num } },
                                'Cantidad espectro mini'
                              )
                            }
                          />
                          <RangeNumberInput
                            label={
                              mVizStyle === 'wave' || mVizStyle === 'dual'
                                ? 'Grosor trazo'
                                : mVizStyle === 'dots'
                                ? 'Tamaño punto'
                                : 'Llenado ancho'
                            }
                            manifestKey="fill"
                            value={selectedMiniLayer.props.vizFill ?? 0.6}
                            min={0.1}
                            max={1}
                            step={0.05}
                            defaultValue={0.6}
                            showMetaHint
                            showSlider
                            compact
                            onChange={(num) =>
                              updateMiniLayer(
                                selectedMiniLayer.id,
                                { props: { ...selectedMiniLayer.props, vizFill: num } },
                                'Llenado espectro mini'
                              )
                            }
                          />
                        </div>
                        <label className="flex items-center gap-2 text-[11px] text-[var(--studio-text)] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={selectedMiniLayer.props.vizRound !== false}
                            onChange={(e) =>
                              updateMiniLayer(
                                selectedMiniLayer.id,
                                { props: { ...selectedMiniLayer.props, vizRound: e.target.checked } },
                                'Puntas espectro mini'
                              )
                            }
                          />
                          <span title="round">
                            {mVizStyle === 'wave' || mVizStyle === 'dual'
                              ? 'Trazo suavizado'
                              : mVizStyle === 'dots'
                              ? 'Puntos circulares'
                              : 'Puntas redondeadas'}
                          </span>
                        </label>
                      </div>
                    )}

                    {mType === 'shape' && (
                      <div className="grid grid-cols-2 gap-2.5 items-start">
                        <label className="block">
                          <span className="text-[11px] text-[var(--studio-text-secondary)]" title="shape">Forma</span>
                          <select
                            value={mShapeKind}
                            onChange={(e) => {
                              const nextKind = e.target.value as 'rect' | 'circle' | 'pill' | 'line';
                              updateMiniLayer(
                                selectedMiniLayer.id,
                                {
                                  ...(nextKind === 'circle'
                                    ? { width: Math.min(selectedMiniLayer.width, selectedMiniLayer.height), height: Math.min(selectedMiniLayer.width, selectedMiniLayer.height) }
                                    : nextKind === 'line'
                                    ? { height: Math.min(6, selectedMiniLayer.height) }
                                    : {}),
                                  props: { ...selectedMiniLayer.props, shapeKind: nextKind },
                                },
                                'Tipo forma mini'
                              );
                            }}
                            className="mt-1 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-1 text-[var(--studio-text)]"
                          >
                            <option value="rect">Rectángulo</option>
                            <option value="circle">Círculo</option>
                            <option value="pill">Cápsula</option>
                            <option value="line">Línea</option>
                          </select>
                        </label>
                        <ColorField
                          label={mShapeKind === 'line' ? 'Color línea' : 'Color relleno'}
                          value={selectedMiniLayer.props.fillColor || '#44FFFFFF'}
                          onChange={(c) =>
                            updateMiniLayer(
                              selectedMiniLayer.id,
                              { props: { ...selectedMiniLayer.props, fillColor: c } },
                              'Color forma mini'
                            )
                          }
                          fallback="#44FFFFFF"
                          allowAlpha
                          allowTokens
                          stacked
                        />
                      </div>
                    )}

                    {mType === 'path' && (
                      <div className="space-y-2.5">
                        <label className="block">
                          <span className="text-[11px] text-[var(--studio-text-secondary)]">SVG Path (d)</span>
                          <input
                            type="text"
                            value={selectedMiniLayer.props.svgPathD || ''}
                            onChange={(e) =>
                              updateMiniLayer(
                                selectedMiniLayer.id,
                                { props: { ...selectedMiniLayer.props, svgPathD: e.target.value } },
                                'SVG path mini'
                              )
                            }
                            placeholder="M12 2L..."
                            className="mt-1 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-1 font-mono text-[var(--studio-text)]"
                          />
                        </label>
                        <ColorField
                          label="Color relleno"
                          value={selectedMiniLayer.props.fillColor || 'accent'}
                          onChange={(c) =>
                            updateMiniLayer(
                              selectedMiniLayer.id,
                              { props: { ...selectedMiniLayer.props, fillColor: c } },
                              'Color vector mini'
                            )
                          }
                          fallback="#38BDF8"
                          allowAlpha
                          allowNone
                          allowTokens
                          compact
                        />
                      </div>
                    )}

                    {mType === 'box' && (
                      <div className="grid grid-cols-2 gap-2.5 items-start">
                        <ColorField
                          label="Fondo caja"
                          value={selectedMiniLayer.props.fillColor || '#26FFFFFF'}
                          onChange={(c) =>
                            updateMiniLayer(
                              selectedMiniLayer.id,
                              { props: { ...selectedMiniLayer.props, fillColor: c } },
                              'Fondo caja mini'
                            )
                          }
                          fallback="#26FFFFFF"
                          allowAlpha
                          allowNone
                          allowTokens
                          compact
                        />
                        <RangeNumberInput
                          label="Blur / Cristal"
                          manifestKey="glass"
                          value={selectedMiniLayer.filters.glassFrost}
                          min={0}
                          max={40}
                          unit="dp"
                          defaultValue={0}
                          showMetaHint
                          showSlider
                          compact
                          onChange={(num) =>
                            updateMiniLayer(
                              selectedMiniLayer.id,
                              { filters: { ...selectedMiniLayer.filters, glassFrost: num } },
                              'Glass caja mini'
                            )
                          }
                        />
                      </div>
                    )}

                    {(mType === 'row' || mType === 'column') && (
                      <RangeNumberInput
                        label="Separación interna (gap)"
                        manifestKey="gap"
                        value={selectedMiniLayer.props.layoutGap ?? 6}
                        min={0}
                        max={24}
                        unit="dp"
                        defaultValue={6}
                        showMetaHint
                        showSlider
                        compact
                        onChange={(num) =>
                          updateMiniLayer(
                            selectedMiniLayer.id,
                            { props: { ...selectedMiniLayer.props, layoutGap: num } },
                            'Gap contenedor mini'
                          )
                        }
                      />
                    )}
                  </div>
                );
              })()}
            </section>
          )}

          {effectiveSubTab === 'nav' && (
            <section className="bg-[var(--studio-card)] border border-[var(--studio-hairline)] rounded p-4 space-y-4 shadow-none">
              <div className="flex items-center justify-between border-b border-[var(--studio-hairline)] pb-3">
                <div>
                  <h2 className="text-sm font-semibold text-white" title="Clave oficial: bar">Barra de navegación inferior</h2>
                  <p className="text-[11px] text-[var(--studio-text-secondary)]">
                    Hasta {MOCHY_LIMITS.MAX_BAR_TABS} pestañas con rutas seguras o páginas del módulo.
                  </p>
                </div>
                <IncludeModuleToggle
                  checked={project.bar.enabled}
                  onChange={(next) =>
                    onChangeProject(
                      { bar: { ...project.bar, enabled: next } },
                      next ? 'Incluir barra nav' : 'Excluir barra nav'
                    )
                  }
                  checkedLabel="Incluir en la skin"
                  uncheckedLabel="No incluir (omitido)"
                />
              </div>

              {duplicateTabIndices.size > 0 && project.bar.enabled && (
                <div className="flex items-start gap-2 p-2.5 rounded-[6px] bg-rose-50 dark:bg-rose-950/50 border border-rose-500/60 text-[11px] text-rose-800 dark:text-rose-200">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                  <div>
                    <div className="font-semibold text-rose-100">Destinos duplicados en bar.tabs (bloquea exportación)</div>
                    <div>
                      Dos o más pestañas resuelven a la misma ruta en Mochy (ej. <code>search</code> y <code>search_input</code>, o{' '}
                      <code>settings</code> y <code>mochy_settings</code>). Mochy descarta pestañas duplicadas en silencio.
                    </div>
                  </div>
                </div>
              )}

              {!hasSettingsTab && project.bar.enabled && !project.bar.settingsInHeader && (
                <div className="flex items-center gap-2 p-2.5 rounded-[6px] bg-amber-50 dark:bg-amber-950/40 border border-amber-500/40 text-[11px] text-amber-800 dark:text-amber-200">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
                  <span>
                    Ninguna pestaña apunta a <strong>settings</strong>: Mochy añadirá Ajustes automáticamente al final salvo que actives <code>settingsInHeader</code>.
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs items-start">
                <RangeNumberInput
                  label="Alto"
                  manifestKey="bar.height"
                  value={project.bar.height}
                  min={40}
                  max={72}
                  unit="dp"
                  defaultValue={64}
                  showMetaHint
                  showSlider
                  onChange={(num) =>
                    onChangeProject({ bar: { ...project.bar, height: num } }, 'Alto barra')
                  }
                />
                <RangeNumberInput
                  label="Esquinas"
                  manifestKey="bar.corner"
                  value={project.bar.corner}
                  min={0}
                  max={40}
                  unit="dp"
                  defaultValue={28}
                  showMetaHint
                  showSlider
                  onChange={(num) =>
                    onChangeProject({ bar: { ...project.bar, corner: num } }, 'Radio barra')
                  }
                />
                <RangeNumberInput
                  label="Margen lateral"
                  manifestKey="bar.side"
                  value={project.bar.side}
                  min={0}
                  max={48}
                  unit="dp"
                  defaultValue={24}
                  showMetaHint
                  showSlider
                  onChange={(num) =>
                    onChangeProject({ bar: { ...project.bar, side: num } }, 'Margen barra')
                  }
                />
                <RangeNumberInput
                  label="Tamaño de icono"
                  manifestKey="bar.iconSize"
                  value={project.bar.iconSize ?? 24}
                  min={14}
                  max={40}
                  unit="dp"
                  defaultValue={24}
                  showMetaHint
                  showSlider
                  onChange={(num) =>
                    onChangeProject({ bar: { ...project.bar, iconSize: num } }, 'Tamaño icono barra')
                  }
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                <label className="block" title="Clave oficial: bar.labels">
                  <span className="text-[11px] text-[var(--studio-text-secondary)]">Etiquetas</span>
                  <select
                    value={project.bar.labels}
                    onChange={(e) =>
                      onChangeProject(
                        { bar: { ...project.bar, labels: e.target.value as MochyProject['bar']['labels'] } },
                        'Etiquetas barra'
                      )
                    }
                    className="mt-1 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-1.5 text-[var(--studio-text)]"
                  >
                    <option value="always">Siempre</option>
                    <option value="selected">Solo activa</option>
                    <option value="never">Solo iconos</option>
                  </select>
                </label>

                <label className="block" title="Clave oficial: bar.indicator">
                  <span className="text-[11px] text-[var(--studio-text-secondary)]">Indicador activo</span>
                  <select
                    value={project.bar.indicatorType}
                    onChange={(e) =>
                      onChangeProject(
                        {
                          bar: {
                            ...project.bar,
                            indicatorType: e.target.value as MochyProject['bar']['indicatorType'],
                          },
                        },
                        'Indicador barra'
                      )
                    }
                    className="mt-1 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-1.5 text-[var(--studio-text)]"
                  >
                    <option value="pill">Cápsula</option>
                    <option value="dot">Punto</option>
                    <option value="line">Línea</option>
                    <option value="glow">Brillo</option>
                    <option value="none">Ninguno</option>
                  </select>
                </label>

                <label className="block" title="Clave oficial: look.bottomBar">
                  <span className="text-[11px] text-[var(--studio-text-secondary)]">Estilo de barra</span>
                  <select
                    value={project.glass.enabled ? project.look.bottomBar : 'FROSTED'}
                    onChange={(e) => {
                      const val = e.target.value as 'MODULE' | 'FROSTED';
                      onChangeProject(
                        {
                          look: { ...project.look, bottomBar: val },
                          ...(val === 'MODULE' && !project.glass.enabled
                            ? { glass: { ...project.glass, enabled: true } }
                            : {}),
                        },
                        'Modo bottomBar'
                      );
                    }}
                    className="mt-1 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-1.5 text-[var(--studio-text)]"
                  >
                    <option value="MODULE">Cristal del módulo</option>
                    <option value="FROSTED">Cristal nativo</option>
                  </select>
                </label>
              </div>

              {/* Clean Toggles Row */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[var(--studio-text)] pt-1">
                {(
                  [
                    { key: 'glass', label: 'Cristal' },
                    { key: 'outline', label: 'Contorno' },
                    { key: 'shadow', label: 'Sombra' },
                    { key: 'drag', label: 'Deslizar' },
                  ] as const
                ).map((flag) => {
                  const isEnabled = (project.bar[flag.key] ?? true) !== false;
                  return (
                    <label
                      key={flag.key}
                      className="flex items-center gap-1.5 cursor-pointer"
                      title={`Clave oficial: bar.${flag.key} (por defecto: true)`}
                    >
                      <input
                        type="checkbox"
                        checked={isEnabled}
                        onChange={(e) =>
                          onChangeProject(
                            { bar: { ...project.bar, [flag.key]: e.target.checked ? undefined : false } },
                            `${flag.label} barra nav`
                          )
                        }
                      />
                      <span>{flag.label}</span>
                    </label>
                  );
                })}

                <label
                  className="flex items-center gap-1.5 cursor-pointer"
                  title="Clave oficial: bar.settingsInHeader — Evita forzar una pestaña dedicada de Ajustes en la barra"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(project.bar.settingsInHeader)}
                    onChange={(e) =>
                      onChangeProject(
                        { bar: { ...project.bar, settingsInHeader: e.target.checked } },
                        'Ajustes en cabecera'
                      )
                    }
                    className="accent-[#2680EB]"
                  />
                  <span>Ajustes en cabecera</span>
                </label>
              </div>

              {/* Accordion: Colores y gradiente */}
              <CollapsibleSection
                title="Colores y gradiente"
                summary={project.bar.gradient ? `Gradiente ${project.bar.gradient}` : 'Color sólido'}
                tooltip="Colores de relleno, indicador, iconos y gradiente opcional de bar"
                subtle
              >
                <label className="block max-w-xs" title="Clave oficial: bar.gradient">
                  <span className="text-[11px] text-[var(--studio-text-secondary)]">Gradiente de fondo</span>
                  <select
                    value={project.bar.gradient || ''}
                    onChange={(e) => {
                      const val = e.target.value as '' | 'horizontal' | 'vertical' | 'diagonal' | 'radial';
                      onChangeProject(
                        {
                          bar: {
                            ...project.bar,
                            gradient: val || undefined,
                            ...(val && (!project.bar.colors || project.bar.colors.length < 2)
                              ? { colors: [project.bar.fill || '#CC12141E', '#CC1E2640'] }
                              : {}),
                          },
                        },
                        'Gradiente barra nav'
                      );
                    }}
                    className="mt-1 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-1.5 text-[var(--studio-text)] text-xs"
                  >
                    <option value="">Sin gradiente</option>
                    <option value="horizontal">Horizontal</option>
                    <option value="vertical">Vertical</option>
                    <option value="diagonal">Diagonal</option>
                    <option value="radial">Radial</option>
                  </select>
                </label>

                {(project.bar.gradient || (project.bar.colors && project.bar.colors.length >= 2)) && (
                  <VisualGradientEditor
                    compact
                    title="Colores del gradiente"
                    colors={project.bar.colors || [project.bar.fill || '#CC12141E', '#CC1E2640']}
                    direction={(project.bar.gradient || 'horizontal') as MochyGradientDirection}
                    supportsDirection={true}
                    minColors={2}
                    maxColors={6}
                    allowTokens={true}
                    onChangeColors={(nextColors) =>
                      onChangeProject(
                        { bar: { ...project.bar, colors: nextColors } },
                        'Colores gradiente barra'
                      )
                    }
                    onChangeDirection={(nextDir) =>
                      onChangeProject(
                        { bar: { ...project.bar, gradient: nextDir } },
                        'Dirección gradiente barra'
                      )
                    }
                    onReset={() =>
                      onChangeProject(
                        { bar: { ...project.bar, colors: undefined, gradient: undefined } },
                        'Restablecer gradiente barra'
                      )
                    }
                  />
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <ColorField
                    label="Fondo de barra"
                    manifestKey="bar.fill"
                    value={project.bar.fill}
                    onChange={(c) => onChangeProject({ bar: { ...project.bar, fill: c } }, 'Fondo barra')}
                    fallback="#12141E"
                    allowAlpha
                    compact
                    stacked
                  />
                  <ColorField
                    label="Color del indicador"
                    manifestKey="bar.indicator.color"
                    value={project.bar.indicatorColor}
                    onChange={(c) =>
                      onChangeProject({ bar: { ...project.bar, indicatorColor: c } }, 'Color indicador barra')
                    }
                    fallback="#38BDF8"
                    allowAlpha
                    compact
                    stacked
                  />
                  <ColorField
                    label="Icono activo"
                    manifestKey="bar.active"
                    value={project.bar.activeColor}
                    onChange={(c) =>
                      onChangeProject({ bar: { ...project.bar, activeColor: c } }, 'Color activo barra')
                    }
                    fallback="#FFFFFF"
                    allowAlpha
                    compact
                    stacked
                  />
                  <ColorField
                    label="Iconos inactivos"
                    manifestKey="bar.color"
                    value={project.bar.inactiveColor}
                    onChange={(c) =>
                      onChangeProject({ bar: { ...project.bar, inactiveColor: c } }, 'Color inactivo barra')
                    }
                    fallback="#94A3B8"
                    allowAlpha
                    compact
                    stacked
                  />
                </div>
              </CollapsibleSection>

              {/* Bottom Bar Tabs Editor */}
              <div className="pt-3 border-t border-[var(--studio-hairline)] space-y-2.5">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold text-white" title="Clave oficial: bar.tabs">
                      Pestañas de la barra
                    </div>
                    <p className="text-[10.5px] text-[var(--studio-text-secondary)]">
                      Hasta {MOCHY_LIMITS.MAX_BAR_TABS} pestañas · Etiqueta máx. 20 caracteres.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={project.bar.tabs.length >= MOCHY_LIMITS.MAX_BAR_TABS}
                    onClick={() => {
                      const nextTab: MochyBarTab = {
                        tab: 'home',
                        label: `Tab ${project.bar.tabs.length + 1}`,
                      };
                      onChangeProject(
                        { bar: { ...project.bar, tabs: [...project.bar.tabs, nextTab] } },
                        'Añadir pestaña en barra'
                      );
                    }}
                    className="px-2 py-1 rounded bg-[var(--studio-accent)] hover:bg-[var(--studio-accent)] disabled:opacity-40 text-white text-[11px] font-medium flex items-center gap-1 shrink-0"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Pestaña ({project.bar.tabs.length}/{MOCHY_LIMITS.MAX_BAR_TABS})</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {project.bar.tabs.map((tabItem, idx) => {
                    const useRouteMode = Boolean(tabItem.route);
                    const isDuplicate = duplicateTabIndices.has(idx);
                    const canonicalDest = resolveBarTabDestinationKey(tabItem);
                    return (
                      <div
                        key={idx}
                        className={`p-2.5 rounded space-y-2 text-xs border ${
                          isDuplicate
                            ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-500/80'
                            : 'bg-[var(--studio-card)] border-[var(--studio-hairline)]'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            maxLength={20}
                            value={tabItem.label}
                            onChange={(e) => {
                              const nextTabs = project.bar.tabs.map((t, i) =>
                                i === idx ? { ...t, label: e.target.value.slice(0, 20) } : t
                              );
                              onChangeProject({ bar: { ...project.bar, tabs: nextTabs } }, 'Etiqueta pestaña barra');
                            }}
                            placeholder="Etiqueta (máx. 20)"
                            className="flex-1 bg-[var(--studio-deep)] border border-[var(--studio-hairline)] rounded px-2 py-1 text-[var(--studio-text)]"
                          />
                          <span className="text-[10px] font-mono text-[var(--studio-text-muted)] tabular-nums">
                            {tabItem.label.length}/20
                          </span>
                          <select
                            value={useRouteMode ? '__route__' : tabItem.tab || 'home'}
                            onChange={(e) => {
                              const val = e.target.value;
                              const nextTabs = project.bar.tabs.map((t, i) =>
                                i === idx
                                  ? val === '__route__'
                                    ? { ...t, tab: undefined, route: t.route || 'home' }
                                    : { ...t, tab: val as MochyBarTab['tab'], route: undefined }
                                  : t
                              );
                              onChangeProject({ bar: { ...project.bar, tabs: nextTabs } }, 'Destino pestaña barra');
                            }}
                            className="bg-[var(--studio-deep)] border border-[var(--studio-hairline)] rounded px-2 py-1 text-[var(--studio-text)]"
                          >
                            <option value="home">tab: home (Inicio)</option>
                            <option value="search">tab: search (Buscar)</option>
                            <option value="library">tab: library (Biblioteca)</option>
                            <option value="settings">tab: settings (Ajustes)</option>
                            <option value="__route__">Ruta personalizada segura…</option>
                          </select>
                          {project.bar.tabs.length > 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                const nextTabs = project.bar.tabs.filter((_, i) => i !== idx);
                                onChangeProject({ bar: { ...project.bar, tabs: nextTabs } }, 'Eliminar pestaña barra');
                              }}
                              title="Eliminar pestaña"
                              className="p-1 rounded hover:bg-rose-500/20 text-[var(--studio-text-secondary)] hover:text-rose-700 dark:text-rose-300"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        {isDuplicate && (
                          <div className="text-[10px] text-rose-700 dark:text-rose-300 font-medium">
                            Destino repetido: resuelve a <code className="font-mono">{canonicalDest}</code> igual que otra pestaña.
                          </div>
                        )}

                        {useRouteMode && (
                          <CallerSelector
                            context="bar"
                            project={project}
                            compact
                            value={{
                              callerType: tabItem.route?.startsWith('page:') ? 'page' : 'route',
                              route: tabItem.route?.startsWith('page:') ? undefined : tabItem.route,
                              page: tabItem.route?.startsWith('page:') ? tabItem.route.slice(5) : undefined,
                            }}
                            onChange={(callerPatch) => {
                              const nextRoute =
                                callerPatch.callerType === 'page'
                                  ? `page:${callerPatch.page || ''}`
                                  : callerPatch.route || '';
                              const nextTabs = project.bar.tabs.map((t, i) =>
                                i === idx ? { ...t, route: nextRoute, tab: undefined } : t
                              );
                              onChangeProject({ bar: { ...project.bar, tabs: nextTabs } }, 'Ruta pestaña barra');
                            }}
                          />
                        )}

                        {/* Dual-state tab icon + iconOn cards */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <div className="p-2 rounded bg-[var(--studio-bg)] border border-[var(--studio-hairline)] flex items-center gap-2">
                            <div className="w-7 h-7 rounded bg-[var(--studio-card-soft)] border border-[var(--studio-hairline)] flex items-center justify-center shrink-0 overflow-hidden">
                              {tabItem.iconDataUrl ? (
                                <img src={tabItem.iconDataUrl} alt="" className="w-5 h-5 object-contain" />
                              ) : (
                                renderTabIcon(tabItem.tab)
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="text-[10px] text-[var(--studio-text-secondary)] truncate" title="icon">Icono Normal</div>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <label className="px-1.5 py-0.5 rounded bg-[var(--studio-deep)] hover:bg-[var(--studio-hover)] border border-[var(--studio-hairline)] cursor-pointer text-[10px] text-[var(--studio-text)] flex items-center gap-1">
                                  <Upload className="w-2.5 h-2.5" />
                                  <span>{tabItem.iconDataUrl ? 'Cambiar' : 'Subir'}</span>
                                  <input
                                    type="file"
                                    accept="image/png,image/webp,image/jpeg"
                                    className="hidden"
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (file) {
                                        readTabImageAsDataUrl(file, (url) => {
                                          const nextTabs = project.bar.tabs.map((t, i) =>
                                            i === idx ? { ...t, iconDataUrl: url } : t
                                          );
                                          onChangeProject({ bar: { ...project.bar, tabs: nextTabs } }, 'Icono pestaña barra');
                                        });
                                      }
                                      e.target.value = '';
                                    }}
                                  />
                                </label>
                                {tabItem.iconDataUrl && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const nextTabs = project.bar.tabs.map((t, i) =>
                                        i === idx ? { ...t, iconDataUrl: undefined } : t
                                      );
                                      onChangeProject({ bar: { ...project.bar, tabs: nextTabs } }, 'Quitar icono barra');
                                    }}
                                    className="text-[10px] text-rose-700 dark:text-rose-300 hover:underline"
                                  >
                                    Quitar
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="p-2 rounded bg-[var(--studio-bg)] border border-[var(--studio-hairline)] flex items-center gap-2">
                            <div className="w-7 h-7 rounded bg-[var(--studio-card-soft)] border border-[var(--studio-hairline)] flex items-center justify-center shrink-0 overflow-hidden">
                              {tabItem.iconOnDataUrl ? (
                                <img src={tabItem.iconOnDataUrl} alt="" className="w-5 h-5 object-contain" />
                              ) : tabItem.iconDataUrl ? (
                                <img src={tabItem.iconDataUrl} alt="" className="w-5 h-5 object-contain opacity-60" />
                              ) : (
                                renderTabIcon(tabItem.tab)
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="text-[10px] text-[var(--studio-text-secondary)] truncate" title="iconOn">Icono Activo</div>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <label className="px-1.5 py-0.5 rounded bg-[var(--studio-deep)] hover:bg-[var(--studio-hover)] border border-[var(--studio-hairline)] cursor-pointer text-[10px] text-[var(--studio-text)] flex items-center gap-1">
                                  <Upload className="w-2.5 h-2.5" />
                                  <span>{tabItem.iconOnDataUrl ? 'Cambiar' : 'Subir'}</span>
                                  <input
                                    type="file"
                                    accept="image/png,image/webp,image/jpeg"
                                    className="hidden"
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (file) {
                                        readTabImageAsDataUrl(file, (url) => {
                                          const nextTabs = project.bar.tabs.map((t, i) =>
                                            i === idx ? { ...t, iconOnDataUrl: url } : t
                                          );
                                          onChangeProject({ bar: { ...project.bar, tabs: nextTabs } }, 'Icono activo pestaña barra');
                                        });
                                      }
                                      e.target.value = '';
                                    }}
                                  />
                                </label>
                                {tabItem.iconOnDataUrl && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const nextTabs = project.bar.tabs.map((t, i) =>
                                        i === idx ? { ...t, iconOnDataUrl: undefined } : t
                                      );
                                      onChangeProject({ bar: { ...project.bar, tabs: nextTabs } }, 'Quitar icono activo barra');
                                    }}
                                    className="text-[10px] text-rose-700 dark:text-rose-300 hover:underline"
                                  >
                                    Quitar
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Efecto GPU reactivo en barra (bar.shader) */}
              <CollapsibleSection
                title="Efecto GPU reactivo en barra"
                summary={barShaderPreset === 'none' ? 'Ninguno' : activeBarShaderMeta.title}
                tooltip="Clave oficial: bar.shader — Sigue la pestaña activa en Android 13+ (AGSL) y 7–12 (GLES 3.0)"
                subtle
              >
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {BAR_SHADER_PRESETS.map((sp) => {
                    const active = barShaderPreset === sp.id;
                    return (
                      <button
                        key={sp.id}
                        type="button"
                        onClick={() => {
                          onChangeProject(
                            {
                              bar: {
                                ...project.bar,
                                ...(sp.id !== 'none' ? { enabled: true } : {}),
                                shaderPreset: sp.id,
                                shaderColor: sp.primary,
                                shaderSecondaryColor: sp.secondary,
                                shaderSpeed: sp.speed,
                              },
                            },
                            `Shader barra: ${sp.title}`
                          );
                        }}
                        className={`p-2 rounded-[6px] border text-left transition-colors space-y-1 ${
                          active
                            ? 'bg-[#2680eb]/20 border-[var(--studio-accent)] text-white'
                            : 'bg-[var(--studio-bg)] hover:bg-[var(--studio-hover)] border-[var(--studio-hairline)] text-[var(--studio-text)]'
                        }`}
                      >
                        <BarShaderMiniThumb
                          preset={sp.id}
                          primary={active ? barShaderPrimary : sp.primary}
                          secondary={active ? barShaderSecondary : sp.secondary}
                        />
                        <div className="text-[11px] font-semibold flex items-center justify-between gap-1">
                          <span className="truncate">{sp.title}</span>
                          {active && <span className="w-1.5 h-1.5 rounded-full bg-[#4EA1FF] shrink-0" />}
                        </div>
                        <div className="text-[9.5px] text-[var(--studio-text-secondary)] leading-snug line-clamp-2">
                          {sp.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {barShaderPreset !== 'none' && (
                  <div className="pt-2 border-t border-[var(--studio-hairline)] grid grid-cols-1 sm:grid-cols-2 gap-3 items-start text-xs">
                    <ColorField
                      label="Color principal"
                      manifestKey="bar.shader.color"
                      value={barShaderPrimary}
                      fallback={activeBarShaderMeta.primary}
                      allowAlpha={false}
                      compact
                      stacked
                      onChange={(c) =>
                        onChangeProject(
                          { bar: { ...project.bar, shaderColor: c.toUpperCase() } },
                          'Color principal shader barra'
                        )
                      }
                    />
                    <ColorField
                      label="Color secundario"
                      manifestKey="bar.shader.secondary"
                      value={barShaderSecondary}
                      fallback={activeBarShaderMeta.secondary}
                      allowAlpha={false}
                      compact
                      stacked
                      onChange={(c) =>
                        onChangeProject(
                          { bar: { ...project.bar, shaderSecondaryColor: c.toUpperCase() } },
                          'Color secundario shader barra'
                        )
                      }
                    />
                    <RangeNumberInput
                      label="Velocidad"
                      manifestKey="bar.shader.speed"
                      value={Math.round(barShaderSpeed * 100)}
                      min={40}
                      max={250}
                      step={5}
                      unit="%"
                      defaultValue={Math.round(activeBarShaderMeta.speed * 100)}
                      showSlider
                      onChange={(pct) =>
                        onChangeProject(
                          { bar: { ...project.bar, shaderSpeed: Number((pct / 100).toFixed(2)) } },
                          'Velocidad shader barra'
                        )
                      }
                    />
                    <label
                      className="flex items-center gap-1.5 text-[11px] text-white cursor-pointer sm:pt-5"
                      title="Clave oficial: bar.pillOverflow"
                    >
                      <input
                        type="checkbox"
                        checked={barPillOverflow}
                        onChange={(e) =>
                          onChangeProject(
                            { bar: { ...project.bar, pillOverflow: e.target.checked } },
                            'Lente sobresaliente en barra'
                          )
                        }
                      />
                      <span>Lente sobresaliente</span>
                    </label>
                  </div>
                )}
              </CollapsibleSection>

              {/* Animaciones de pestañas en barra (bar) */}
              <CollapsibleSection
                title="Animaciones de pestañas"
                summary={
                  barPressAnim === 'none' && barSelectAnim === 'none' && barIdleAnim === 'none'
                    ? 'Sin animaciones'
                    : 'Personalizadas'
                }
                tooltip="Claves oficiales: bar.keyframes (press, select, idle)"
                subtle
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  <label className="space-y-1">
                    <span className="text-[var(--studio-text-secondary)] block text-[11px]">Al tocar pestaña</span>
                    <select
                      value={barPressAnim}
                      onChange={(e) =>
                        onChangeProject(
                          { bar: { ...project.bar, pressAnim: e.target.value as BarPressAnim } },
                          `Toque barra: ${e.target.value}`
                        )
                      }
                      className="w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-1.5 text-[var(--studio-text)] text-[11px]"
                    >
                      {BAR_PRESS_OPTIONS.map((o) => (
                        <option key={o.id} value={o.id}>{o.label}</option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-[var(--studio-text-secondary)] block text-[11px]">Al cambiar pestaña</span>
                    <select
                      value={barSelectAnim}
                      onChange={(e) =>
                        onChangeProject(
                          { bar: { ...project.bar, selectAnim: e.target.value as BarSelectAnim } },
                          `Cambio barra: ${e.target.value}`
                        )
                      }
                      className="w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-1.5 text-[var(--studio-text)] text-[11px]"
                    >
                      {BAR_SELECT_OPTIONS.map((o) => (
                        <option key={o.id} value={o.id}>{o.label}</option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-[var(--studio-text-secondary)] block text-[11px]">En reposo (activa)</span>
                    <select
                      value={barIdleAnim}
                      onChange={(e) =>
                        onChangeProject(
                          { bar: { ...project.bar, idleAnim: e.target.value as BarIdleAnim } },
                          `Reposo barra: ${e.target.value}`
                        )
                      }
                      className="w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-1.5 text-[var(--studio-text)] text-[11px]"
                    >
                      {BAR_IDLE_OPTIONS.map((o) => (
                        <option key={o.id} value={o.id}>{o.label}</option>
                      ))}
                    </select>
                  </label>
                </div>
              </CollapsibleSection>
            </section>
          )}

          {effectiveSubTab === 'look' && (
            <section className="bg-[var(--studio-card)] border border-[var(--studio-hairline)] rounded-[8px] p-4 space-y-4 shadow-none overflow-hidden">
              <h2 className="text-sm font-semibold text-white border-b border-[var(--studio-hairline)] pb-2" title="Clave oficial: look">
                Apariencia general de la app
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs items-start">
                <div className="space-y-1.5 min-w-0">
                  <ColorField
                    label="Color de acento"
                    manifestKey="look.accentColor · #RRGGBB estricto"
                    value={project.look.accentColor}
                    onChange={(c) =>
                      onChangeProject({ look: { ...project.look, accentColor: c } }, 'Acento look')
                    }
                    fallback="#38BDF8"
                    allowAlpha={false}
                    compact
                    stacked
                  />
                  {!accentHexValid && (
                    <div className="text-[10px] font-mono text-red-400">
                      Exige formato #RRGGBB de 6 dígitos (sin alfa).
                    </div>
                  )}
                </div>

                <div className="min-w-0">
                  <RangeNumberInput
                    label="Radio de miniaturas"
                    manifestKey="look.thumbnailCornerRadius"
                    value={project.look.thumbnailCornerRadius}
                    min={0}
                    max={45}
                    unit="dp"
                    defaultValue={14}
                    showMetaHint
                    showSlider
                    onChange={(num) =>
                      onChangeProject({ look: { ...project.look, thumbnailCornerRadius: num } }, 'Radio portadas')
                    }
                  />
                </div>

                <label className="block min-w-0" title="Clave oficial: look.homeStyle">
                  <span className="text-[11px] text-[var(--studio-text-secondary)] block">Estilo de inicio</span>
                  <select
                    value={project.look.homeStyle}
                    onChange={(e) =>
                      onChangeProject(
                        { look: { ...project.look, homeStyle: e.target.value as MochyProject['look']['homeStyle'] } },
                        'Estilo home'
                      )
                    }
                    className="mt-1.5 w-full min-w-0 bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] px-2.5 py-1.5 text-[var(--studio-text)]"
                  >
                    <option value="MOCHYY">Moderno</option>
                    <option value="LISTEN_NOW">Escuchar ahora</option>
                    <option value="HOP_IN">Acceso rápido</option>
                  </select>
                </label>

                <div className="space-y-2.5 min-w-0">
                  <label className="block min-w-0" title="Clave oficial: look.blurQuality">
                    <span className="text-[11px] text-[var(--studio-text-secondary)] block">Calidad de desenfoque</span>
                    <select
                      value={project.look.blurQuality}
                      onChange={(e) =>
                        onChangeProject(
                          { look: { ...project.look, blurQuality: e.target.value as 'LOW' | 'HIGH' } },
                          'Calidad blur'
                        )
                      }
                      className="mt-1.5 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] px-2.5 py-1.5 text-[var(--studio-text)]"
                    >
                      <option value="HIGH">Alta</option>
                      <option value="LOW">Baja</option>
                    </select>
                  </label>
                  <RangeNumberInput
                    label="Intensidad de desenfoque"
                    manifestKey="look.blurStrengthPx"
                    value={project.look.blurStrengthPx}
                    min={10}
                    max={50}
                    unit="px"
                    defaultValue={26}
                    showMetaHint
                    showSlider
                    onChange={(num) =>
                      onChangeProject({ look: { ...project.look, blurStrengthPx: num } }, 'Fuerza blur')
                    }
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 border-t border-[var(--studio-hairline)] text-xs">
                <label className="flex items-center gap-2 cursor-pointer" title="Clave oficial: look.pureBlack">
                  <input
                    type="checkbox"
                    checked={project.look.pureBlack}
                    onChange={(e) =>
                      onChangeProject({ look: { ...project.look, pureBlack: e.target.checked } }, 'Pure black')
                    }
                  />
                  <span>Fondo negro AMOLED</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer" title="Clave oficial: look.dynamicTheme">
                  <input
                    type="checkbox"
                    checked={project.look.dynamicTheme}
                    onChange={(e) =>
                      onChangeProject({ look: { ...project.look, dynamicTheme: e.target.checked } }, 'Tema dinámico')
                    }
                  />
                  <span>Colores automáticos</span>
                </label>
              </div>
            </section>
          )}

          {effectiveSubTab === 'look' && (() => {
            const baseTheme: MochyThemeConfig = project.theme ?? DEFAULT_THEME_CONFIG();
            const updateTheme = (patch: Partial<MochyThemeConfig>, label: string) =>
              onChangeProject({ theme: { ...baseTheme, ...patch } }, label);
            const updateThemeColor = (
              key: keyof MochyThemeConfig['colors'],
              color: string,
              label: string
            ) =>
              onChangeProject(
                { theme: { ...baseTheme, colors: { ...baseTheme.colors, [key]: color } } },
                label
              );
            const applyTerminalCrtPreset = () =>
              onChangeProject(
                {
                  theme: {
                    ...baseTheme,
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
                    disableBlur: true,
                    disableCoverTint: true,
                    lyricsTerminal: true,
                    queueTree: true,
                    detailLayout: 'terminal',
                    dropdownOutlined: true,
                  },
                },
                'Preset Tema Terminal CRT'
              );
            return (
              <section className="bg-[var(--studio-card)] border border-[var(--studio-hairline)] rounded-[8px] p-4 space-y-3.5 shadow-none overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--studio-hairline)] pb-2.5">
                  <div>
                    <h2 className="text-sm font-semibold text-white" title="Clave oficial: theme">
                      Tema global de la app
                    </h2>
                    <p className="text-[10.5px] text-[var(--studio-text-secondary)]">
                      Paleta, bordes rectos, vistas terminal o árbol y ajustes globales.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={applyTerminalCrtPreset}
                      className="px-2.5 py-1 rounded-[6px] bg-[#163022] hover:bg-[#1D402D] border border-[#2F6B49] text-[10.5px] font-medium text-[#16a34a] dark:text-[#4cc38a] transition-colors"
                    >
                      Estilo Terminal CRT
                    </button>
                    <IncludeModuleToggle
                      checked={baseTheme.enabled}
                      onChange={(enabled) =>
                        updateTheme({ enabled }, enabled ? 'Activar tema global' : 'Omitir tema global')
                      }
                    />
                  </div>
                </div>

                {baseTheme.enabled && (
                  <div className="space-y-3 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-start">
                      <label className="block min-w-0" title="Clave oficial: theme.corners">
                        <span className="text-[11px] text-[var(--studio-text-secondary)] block">Esquinas globales</span>
                        <select
                          value={baseTheme.corners}
                          onChange={(e) =>
                            updateTheme(
                              { corners: e.target.value as MochyThemeConfig['corners'] },
                              'Esquinas tema global'
                            )
                          }
                          className="mt-1.5 w-full min-w-0 bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] px-2.5 py-1.5 text-[var(--studio-text)]"
                        >
                          <option value="mochy">Redondeadas</option>
                          <option value="square">Rectas</option>
                        </select>
                      </label>

                      <div className="min-w-0">
                        <RangeNumberInput
                          label="Borde de contorno"
                          manifestKey="theme.outline"
                          value={baseTheme.outline}
                          min={0}
                          max={4}
                          unit="dp"
                          defaultValue={0}
                          showMetaHint
                          showSlider
                          onChange={(outline) => updateTheme({ outline }, 'Borde tema global')}
                        />
                      </div>

                      <label className="block min-w-0" title="Clave oficial: theme.detailLayout">
                        <span className="text-[11px] text-[var(--studio-text-secondary)] block">Diseño de detalle</span>
                        <select
                          value={baseTheme.detailLayout || 'mochy'}
                          onChange={(e) =>
                            updateTheme(
                              {
                                detailLayout: e.target.value as NonNullable<MochyThemeConfig['detailLayout']>,
                              },
                              'Diseño detalle tema global'
                            )
                          }
                          className="mt-1.5 w-full min-w-0 bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] px-2.5 py-1.5 text-[var(--studio-text)]"
                        >
                          <option value="mochy">Estándar</option>
                          <option value="terminal">Terminal</option>
                          <option value="compact">Compacto</option>
                        </select>
                      </label>
                    </div>

                    <CollapsibleSection
                      title="Paleta global de colores"
                      summary="7 colores"
                      tooltip="Clave oficial: theme.colors"
                      subtle
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <ColorField
                          label="Fondo"
                          manifestKey="theme.colors.background"
                          value={baseTheme.colors.background}
                          onChange={(c) => updateThemeColor('background', c, 'Color fondo tema')}
                          fallback="#000000"
                          allowAlpha={false}
                          compact
                          stacked
                        />
                        <ColorField
                          label="Superficie"
                          manifestKey="theme.colors.surface"
                          value={baseTheme.colors.surface}
                          onChange={(c) => updateThemeColor('surface', c, 'Color superficie tema')}
                          fallback="#0A100D"
                          allowAlpha={false}
                          compact
                          stacked
                        />
                        <ColorField
                          label="Texto principal"
                          manifestKey="theme.colors.ink"
                          value={baseTheme.colors.ink}
                          onChange={(c) => updateThemeColor('ink', c, 'Color texto tema')}
                          fallback="#7ADFA0"
                          allowAlpha={false}
                          compact
                          stacked
                        />
                        <ColorField
                          label="Texto secundario"
                          manifestKey="theme.colors.muted"
                          value={baseTheme.colors.muted}
                          onChange={(c) => updateThemeColor('muted', c, 'Color texto tenue tema')}
                          fallback="#4E8F68"
                          allowAlpha={false}
                          compact
                          stacked
                        />
                        <ColorField
                          label="Acento"
                          manifestKey="theme.colors.accent"
                          value={baseTheme.colors.accent}
                          onChange={(c) => updateThemeColor('accent', c, 'Color acento tema')}
                          fallback="#7ADFA0"
                          allowAlpha={false}
                          compact
                          stacked
                        />
                        <ColorField
                          label="Líneas y bordes"
                          manifestKey="theme.colors.line"
                          value={baseTheme.colors.line}
                          onChange={(c) => updateThemeColor('line', c, 'Color borde tema')}
                          fallback="#2A4D38"
                          allowAlpha={false}
                          compact
                          stacked
                        />
                        <ColorField
                          label="Pulsación"
                          manifestKey="theme.colors.press"
                          value={baseTheme.colors.press}
                          onChange={(c) => updateThemeColor('press', c, 'Color pulsación tema')}
                          fallback="#183322"
                          allowAlpha={false}
                          compact
                          stacked
                        />
                      </div>
                    </CollapsibleSection>

                    <CollapsibleSection
                      title="Opciones de interfaz global"
                      summary="Barras, desenfoque y vistas"
                      tooltip="Ajustes globales de theme (topBar, blur, coverTint, lyrics, queue, dropdown)"
                      subtle
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <label className="flex items-center gap-2 cursor-pointer" title="Clave oficial: theme.topBar">
                          <input
                            type="checkbox"
                            checked={Boolean(baseTheme.topBarHidden)}
                            onChange={(e) =>
                              updateTheme({ topBarHidden: e.target.checked }, 'Ocultar barra superior')
                            }
                          />
                          <span>Ocultar barra superior</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer" title="Clave oficial: theme.blur">
                          <input
                            type="checkbox"
                            checked={Boolean(baseTheme.disableBlur)}
                            onChange={(e) =>
                              updateTheme({ disableBlur: e.target.checked }, 'Desactivar blur global')
                            }
                          />
                          <span>Desactivar desenfoque</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer" title="Clave oficial: theme.coverTint">
                          <input
                            type="checkbox"
                            checked={Boolean(baseTheme.disableCoverTint)}
                            onChange={(e) =>
                              updateTheme({ disableCoverTint: e.target.checked }, 'Desactivar tinte portada')
                            }
                          />
                          <span>Sin tinte de portada</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer" title="Clave oficial: theme.lyrics">
                          <input
                            type="checkbox"
                            checked={Boolean(baseTheme.lyricsTerminal)}
                            onChange={(e) =>
                              updateTheme({ lyricsTerminal: e.target.checked }, 'Letras modo terminal')
                            }
                          />
                          <span>Letras en modo terminal</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer" title="Clave oficial: theme.queue">
                          <input
                            type="checkbox"
                            checked={Boolean(baseTheme.queueTree)}
                            onChange={(e) =>
                              updateTheme({ queueTree: e.target.checked }, 'Cola modo árbol')
                            }
                          />
                          <span>Cola en modo árbol</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer" title="Clave oficial: theme.dropdown">
                          <input
                            type="checkbox"
                            checked={Boolean(baseTheme.dropdownOutlined)}
                            onChange={(e) =>
                              updateTheme({ dropdownOutlined: e.target.checked }, 'Desplegables con borde')
                            }
                          />
                          <span>Menús desplegables con contorno</span>
                        </label>
                      </div>
                    </CollapsibleSection>
                  </div>
                )}
              </section>
            );
          })()}
        </div>

        {/* Right: Realistic Mochy Phone Backdrop + Real 64 dp Mini Pill & Bottom Nav */}
        <div className="studio-split-preview order-1 lg:order-2 bg-[var(--studio-card)] border border-[var(--studio-hairline)] rounded p-3 sm:p-4 studio-compact-pad space-y-2 sm:space-y-3 shadow-none">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xs font-semibold text-white">Vista Previa Real: Mini (64 dp) + Barra</h3>
              <p className="text-[10px] text-[var(--studio-text-secondary)]">
                Solo teléfonos · La carátula izquierda la gestiona Mochy automáticamente
              </p>
            </div>
            <button
              type="button"
              onClick={onTogglePlay}
              className="px-2.5 py-1 rounded bg-[var(--studio-raised)] hover:bg-[var(--studio-hover)] border border-[var(--studio-hairline-strong)] text-[11px] text-[var(--studio-text)] flex items-center gap-1"
            >
              {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              <span>{isPlaying ? 'Pausar' : 'Reproducir'}</span>
            </button>
          </div>

          <div className="flex justify-center">
            <div
              data-no-translate="true"
              className="studio-phone-frame rounded-[30px] border border-[var(--studio-hairline-strong)] relative overflow-hidden shadow-2xl flex flex-col justify-between"
              style={{
                backgroundColor: project.theme?.enabled
                  ? mochyHexToCss(project.theme.colors.background, '#000000')
                  : project.look.pureBlack
                  ? '#000000'
                  : '#0E1015',
              }}
            >
              {/* Simulated Mochy Home/Library Backdrop */}
              <div className="p-4 space-y-3 overflow-hidden flex-1">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-white">
                    {project.bar.tabs[activeNavIdx]?.label || 'Inicio'}
                  </span>
                  <div className="w-6 h-6 rounded-full bg-[var(--studio-raised)]" />
                </div>

                {/* Quick Picks Grid */}
                <div className="grid grid-cols-2 gap-2">
                  {[simTrack.title, 'Pure Wave Mix', 'Late Night', 'Hi-Res Picks'].map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-2 p-1.5 bg-[var(--studio-raised)] border border-[var(--studio-hairline)]"
                      style={{ borderRadius: `${Math.min(12, Math.round(project.look.thumbnailCornerRadius * 0.45))}px` }}
                    >
                      <div
                        className="w-8 h-8 shrink-0 overflow-hidden flex items-center justify-center"
                        style={{
                          borderRadius: `${Math.min(8, Math.round(project.look.thumbnailCornerRadius * 0.3))}px`,
                          background:
                            idx === 0 && !simTrack.coverDataUrl
                              ? `linear-gradient(135deg, ${simTrack.coverColors[0]}, ${simTrack.coverColors[1]})`
                              : 'rgba(255,255,255,0.12)',
                        }}
                      >
                        {idx === 0 && simTrack.coverDataUrl ? (
                          <img src={simTrack.coverDataUrl} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <Disc3 className="w-4 h-4 text-white/60" />
                        )}
                      </div>
                      <span className="text-[10px] font-medium text-white/90 truncate">{item}</span>
                    </div>
                  ))}
                </div>

                <div className="text-[11px] font-semibold text-white/75 pt-1">Escuchado recientemente</div>
                <div className="grid grid-cols-3 gap-2">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="space-y-1">
                      <div
                        className="aspect-square bg-[var(--studio-raised)] border border-[var(--studio-hairline)] overflow-hidden flex items-center justify-center"
                        style={{ borderRadius: `${Math.min(16, Math.round(project.look.thumbnailCornerRadius * 0.65))}px` }}
                      >
                        {i === 0 && simTrack.coverDataUrl ? (
                          <img src={simTrack.coverDataUrl} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <div
                            className="w-full h-full opacity-75"
                            style={{
                              background: `linear-gradient(135deg, ${simTrack.coverColors[i % 3]}, ${accentCss}55)`,
                            }}
                          />
                        )}
                      </div>
                      <div className="h-2 w-4/5 rounded bg-[var(--studio-raised)]" />
                    </div>
                  ))}
                </div>
              </div>

              {/* Real height/side Mini Pill + Bottom Nav Dock (portrait only; fades out halfway on open) */}
              <div className="relative z-10 pb-2.5 space-y-2">
                <div className="px-2.5 pb-0.5 flex items-center gap-2 text-[9.5px] text-white/60">
                  <span className="shrink-0">Abrir player: {Math.round(playerOpenProgress * 100)}%</span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={playerOpenProgress}
                    onChange={(e) => setPlayerOpenProgress(Number(e.target.value))}
                    className="flex-1 accent-[#2680EB] h-1"
                    title="Demuestra cómo el mini se desvanece a mitad de la transición al abrir el reproductor"
                  />
                </div>
                {mini.enabled ? (
                  <div
                    style={{
                      paddingLeft: `${Math.max(4, Math.min(28, Math.round((mini.side ?? 24) * 0.55)))}px`,
                      paddingRight: `${Math.max(4, Math.min(28, Math.round((mini.side ?? 24) * 0.55)))}px`,
                      opacity: Math.max(0, Math.min(1, 1 - playerOpenProgress * 2)),
                      transition: 'opacity 120ms linear',
                    }}
                  >
                    <div
                      className="w-full relative overflow-hidden flex items-center gap-2 border border-white/18 shadow-xl"
                      style={{
                        height: `${Math.max(38, Math.min(64, Math.round((mini.height ?? 64) * 0.84)))}px`,
                        borderRadius: `${Math.round(Math.max(38, Math.min(64, Math.round((mini.height ?? 64) * 0.84))) / 2)}px`,
                        paddingLeft: `${Math.max(6, Math.min(18, Math.round((mini.padding ?? 0) * 0.6 + 6)))}px`,
                        paddingRight: `${Math.max(6, Math.min(18, Math.round((mini.padding ?? 0) * 0.6 + 6)))}px`,
                        background: miniPillBgCss,
                        backdropFilter: project.look.bottomBar === 'MODULE' || project.bar.glass ? 'blur(16px)' : undefined,
                      }}
                    >
                      {/* Automatic Mochy Cover on Phone */}
                      <div
                        className="shrink-0 overflow-hidden border border-[var(--studio-hairline)] flex items-center justify-center"
                        title="Portada automática colocada por Mochy"
                        style={{
                          width: `${Math.max(28, Math.min(48, Math.round((mini.height ?? 64) * 0.62)))}px`,
                          height: `${Math.max(28, Math.min(48, Math.round((mini.height ?? 64) * 0.62)))}px`,
                          borderRadius: `${Math.min(18, Math.max(4, Math.round(project.look.thumbnailCornerRadius * 0.5)))}px`,
                          background: `linear-gradient(135deg, ${simTrack.coverColors[0]}, ${simTrack.coverColors[1]})`,
                        }}
                      >
                        {simTrack.coverDataUrl ? (
                          <img src={simTrack.coverDataUrl} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <Disc3 className={`w-4 h-4 text-white/80 ${isPlaying ? 'animate-spin' : ''}`} />
                        )}
                      </div>

                      {/* Real Row of Blocks from `mini.layers` */}
                      <div
                        className={`flex-1 min-w-0 flex items-center gap-1.5 overflow-hidden ${
                          mini.align === 'center'
                            ? 'justify-center'
                            : mini.align === 'end'
                            ? 'justify-end'
                            : 'justify-start'
                        }`}
                        style={{
                          transform: mini.scale && mini.scale !== 1 ? `scale(${Math.min(1.25, Math.max(0.7, mini.scale))})` : undefined,
                        }}
                      >
                        {(() => {
                          const miniScalePx = 0.84;
                          const fontWeightMap: Record<string, number> = {
                            thin: 200,
                            light: 300,
                            normal: 400,
                            medium: 500,
                            semibold: 600,
                            bold: 700,
                            black: 900,
                          };
                          const renderedGroups = new Set<string>();
                          const renderMiniTextStyle = (node: LayerNode): React.CSSProperties => ({
                            opacity: Math.max(0, Math.min(1, node.opacity ?? 1)),
                            color:
                              node.props.color === 'accent'
                                ? accentCss
                                : mochyHexToCss(
                                    node.props.color,
                                    node.type === 'artist' ? 'rgba(255,255,255,0.65)' : '#FFFFFF'
                                  ),
                            fontSize: `${Math.min(18, Math.max(7, (node.props.fontSize || (node.type === 'title' ? 13 : 11)) * miniScalePx))}px`,
                            fontWeight: fontWeightMap[node.props.fontWeight || (node.type === 'title' ? 'bold' : 'medium')] ?? 500,
                            textAlign: node.props.align === 'center' ? 'center' : node.props.align === 'end' ? 'right' : 'left',
                            textTransform: node.props.upper ? 'uppercase' : undefined,
                            letterSpacing: node.props.letterSpacing ? `${node.props.letterSpacing}em` : undefined,
                          });
                          return mini.layers.map((blk) => {
                            if (!blk.visible) return null;
                            if (blk.parentGroupId && !renderedGroups.has(blk.parentGroupId)) {
                              const grp = mini.groups?.find((g) => g.id === blk.parentGroupId);
                              if (grp) {
                                renderedGroups.add(grp.id);
                                const children = mini.layers.filter((c) => c.parentGroupId === grp.id && c.visible);
                                return (
                                  <div
                                    key={grp.id}
                                    className={`min-w-0 flex-1 flex ${
                                      grp.layoutMode === 'row' ? 'flex-row items-center gap-1' : 'flex-col justify-center'
                                    }`}
                                    style={{ opacity: Math.max(0, Math.min(1, grp.opacity ?? 1)) }}
                                  >
                                    {children.map((ch) => (
                                      <div
                                        key={ch.id}
                                        className="truncate leading-tight"
                                        style={renderMiniTextStyle(ch)}
                                      >
                                        {ch.type === 'title'
                                          ? simTrack.title
                                          : ch.type === 'artist'
                                          ? simTrack.artist
                                          : ch.type === 'album'
                                          ? simTrack.album
                                          : ch.type === 'time'
                                          ? '1:24'
                                          : ch.props.text || ch.name}
                                      </div>
                                    ))}
                                  </div>
                                );
                              }
                            }
                            if (blk.parentGroupId) return null;

                            if (blk.type === 'title' || blk.type === 'artist' || blk.type === 'album' || blk.type === 'text' || blk.type === 'time') {
                              return (
                                <div
                                  key={blk.id}
                                  className="min-w-0 flex-1 truncate leading-tight"
                                  style={renderMiniTextStyle(blk)}
                                >
                                  {blk.type === 'title'
                                    ? simTrack.title
                                    : blk.type === 'artist'
                                    ? simTrack.artist
                                    : blk.type === 'album'
                                    ? simTrack.album
                                    : blk.type === 'time'
                                    ? '1:24'
                                    : blk.props.text || blk.name}
                                </div>
                              );
                            }

                            if (blk.type === 'button') {
                              const btnCaps = getLayerAppearanceCapabilities(blk);
                              const hasLabel = Boolean(blk.props.text && blk.props.text.trim().length > 0);
                              const isBoxBtn = btnCaps.isButtonBoxCompiled || hasLabel;
                              const rawSize = Math.min(blk.width || 34, blk.height || 34);
                              const btnW = Math.max(18, Math.round((isBoxBtn ? blk.width || 34 : rawSize) * miniScalePx));
                              const btnH = Math.max(18, Math.round((isBoxBtn ? blk.height || 34 : rawSize) * miniScalePx));
                              const hasFillBg =
                                blk.props.fillColor &&
                                blk.props.fillColor !== 'none' &&
                                blk.props.fillColor !== '#00000000';
                              const glyphPx = Math.max(
                                10,
                                Math.min(
                                  Math.round(Math.min(btnW, btnH) * (hasFillBg ? 0.56 : 0.78)),
                                  hasLabel ? 16 : 42
                                )
                              );
                              const btnStroke = blk.props.strokeWidth ?? 0;
                              const btnBg =
                                blk.props.fillColor === 'accent'
                                  ? accentCss
                                  : mochyHexToCss(blk.props.fillColor, 'transparent');
                              const btnColor =
                                blk.props.color === 'accent'
                                  ? accentCss
                                  : mochyHexToCss(blk.props.color, blk.props.action === 'like' ? accentCss : '#FFFFFF');
                              return (
                                <button
                                  key={blk.id}
                                  type="button"
                                  onClick={() => {
                                    if (blk.props.action === 'playPause' || blk.props.action === 'play') {
                                      onTogglePlay();
                                    } else if (blk.props.action === 'like') {
                                      setMiniLiked((v) => !v);
                                    }
                                    setSelectedMiniLayerId(blk.id);
                                  }}
                                  className="flex items-center justify-center gap-1 shrink-0 transition-colors active:scale-95"
                                  style={{
                                    width: hasLabel ? undefined : `${btnW}px`,
                                    minWidth: hasLabel ? `${btnW}px` : undefined,
                                    height: `${btnH}px`,
                                    paddingLeft: hasLabel ? '6px' : undefined,
                                    paddingRight: hasLabel ? '6px' : undefined,
                                    opacity: Math.max(0, Math.min(1, blk.opacity ?? 1)),
                                    borderRadius: `${Math.min(28, Math.max(0, Math.round((blk.corner ?? 16) * miniScalePx)))}px`,
                                    color: btnColor,
                                    backgroundColor: btnBg,
                                    border:
                                      btnStroke > 0
                                        ? `${Math.max(1, Math.min(2, btnStroke * 0.75))}px solid ${mochyHexToCss(blk.props.strokeColor, 'rgba(255,255,255,0.3)')}`
                                        : undefined,
                                  }}
                                >
                                  {renderMiniGlyph(blk, glyphPx, btnColor)}
                                  {hasLabel && (
                                    <span
                                      className="truncate font-semibold leading-none"
                                      style={{ fontSize: `${Math.max(8, Math.round((blk.props.fontSize || 12) * 0.75))}px` }}
                                    >
                                      {blk.props.text}
                                    </span>
                                  )}
                                </button>
                              );
                            }

                            if (blk.type === 'progress') {
                              const progW = Math.max(24, Math.min(140, Math.round((blk.width || 64) * 0.65)));
                              const progH = Math.max(2, Math.min(10, Math.round((blk.height || 5) * 0.75)));
                              return (
                                <div
                                  key={blk.id}
                                  className="rounded-full overflow-hidden shrink-0"
                                  style={{
                                    width: `${progW}px`,
                                    height: `${progH}px`,
                                    opacity: Math.max(0, Math.min(1, blk.opacity ?? 1)),
                                    backgroundColor: mochyHexToCss(blk.props.trackColor, 'rgba(255,255,255,0.2)'),
                                  }}
                                >
                                  <div
                                    className="h-full w-2/5 rounded-full"
                                    style={{ backgroundColor: mochyHexToCss(blk.props.color, accentCss) }}
                                  />
                                </div>
                              );
                            }

                            if (blk.type === 'visualizer') {
                              const vs = blk.props.vizStyle || 'bars';
                              const col1 = blk.props.color === 'accent' ? accentCss : mochyHexToCss(blk.props.color, accentCss);
                              const col2 = mochyHexToCss(blk.props.activeColor, '#EC4899');
                              const vizW = Math.max(24, Math.min(96, Math.round((blk.width || 54) * 0.75)));
                              const vizH = Math.max(12, Math.min(44, Math.round((blk.height || 24) * miniScalePx)));
                              const vizRound = blk.props.vizRound !== false;
                              return (
                                <div
                                  key={blk.id}
                                  className="flex items-end gap-[2px] shrink-0 px-0.5"
                                  style={{
                                    width: `${vizW}px`,
                                    height: `${vizH}px`,
                                    opacity: Math.max(0, Math.min(1, blk.opacity ?? 1)),
                                  }}
                                >
                                  {vs === 'wave' || vs === 'dual' ? (
                                    <svg viewBox="0 0 36 16" className="w-full h-full overflow-visible">
                                      {vs === 'dual' && (
                                        <path d="M1 8 Q7 14 13 8 T25 8 L35 8" fill="none" stroke={col2} strokeWidth="1.5" strokeLinecap={vizRound ? 'round' : 'butt'} />
                                      )}
                                      <path d="M1 8 Q7 2 13 8 T25 8 L35 8" fill="none" stroke={col1} strokeWidth="1.6" strokeLinecap={vizRound ? 'round' : 'butt'} />
                                    </svg>
                                  ) : (
                                    [0.45, 0.85, 0.65, 1, 0.55].map((amp, idx) => (
                                      <div
                                        key={idx}
                                        className={`flex-1 ${vizRound ? 'rounded-full' : 'rounded-none'}`}
                                        style={{
                                          height: `${Math.round((isPlaying ? amp : 0.25) * 100)}%`,
                                          background:
                                            vs === 'gradient'
                                              ? `linear-gradient(180deg, ${col2}, ${col1})`
                                              : vs === 'segments' && amp > 0.8
                                              ? col2
                                              : col1,
                                          boxShadow: vs === 'glow' ? `0 0 4px ${col2}` : undefined,
                                        }}
                                      />
                                    ))
                                  )}
                                </div>
                              );
                            }

                            return (
                              <div
                                key={blk.id}
                                className="shrink-0 border border-white/20"
                                style={{
                                  width: `${Math.max(8, Math.min(80, Math.round((blk.width || 24) * miniScalePx)))}px`,
                                  height: `${Math.max(2, Math.min(44, Math.round((blk.height || 24) * miniScalePx)))}px`,
                                  borderRadius: `${Math.max(0, Math.round((blk.corner ?? 4) * miniScalePx))}px`,
                                  opacity: Math.max(0, Math.min(1, blk.opacity ?? 1)),
                                  backgroundColor: mochyHexToCss(blk.props.fillColor || blk.props.color, 'rgba(255,255,255,0.18)'),
                                }}
                              />
                            );
                          });
                        })()}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="mx-3 py-1.5 text-center text-[10px] rounded border border-dashed border-[var(--studio-hairline)] text-[var(--studio-text-muted)]">
                    Bloque raíz "mini" desactivado
                  </div>
                )}

                {/* Bottom Navigation Bar */}
                <div
                  style={{
                    paddingLeft: `${Math.max(6, Math.round(project.bar.side * 0.65))}px`,
                    paddingRight: `${Math.max(6, Math.round(project.bar.side * 0.65))}px`,
                  }}
                >
                  {project.bar.enabled ? (
                    (() => {
                      const barGradColors =
                        project.bar.colors && project.bar.colors.length >= 2
                          ? project.bar.colors.map((c) => mochyHexToCss(c, 'rgba(18,20,30,0.85)'))
                          : null;
                      const barBgCss = barGradColors
                        ? `${
                            project.bar.gradient === 'radial'
                              ? 'radial-gradient(circle,'
                              : project.bar.gradient === 'vertical'
                              ? 'linear-gradient(180deg,'
                              : project.bar.gradient === 'diagonal'
                              ? 'linear-gradient(135deg,'
                              : 'linear-gradient(90deg,'
                          } ${barGradColors.join(', ')})`
                        : undefined;
                      const showOutline = project.bar.outline !== false;
                      const showShadow = project.bar.shadow !== false;
                      const showGlass = project.bar.glass !== false;
                      return (
                    <div
                      className={`relative overflow-hidden w-full flex items-center justify-around px-1.5 ${
                        showOutline ? 'border border-[var(--studio-hairline)]' : ''
                      } ${showShadow ? 'shadow-lg' : ''}`}
                      style={{
                        height: `${Math.round(project.bar.height * 0.78)}px`,
                        borderRadius: `${Math.round(project.bar.corner * 0.78)}px`,
                        background: barBgCss,
                        backgroundColor: !barBgCss
                          ? project.bar.fill
                            ? mochyHexToCss(project.bar.fill, 'rgba(18,20,30,0.85)')
                            : 'rgba(18,20,30,0.85)'
                          : undefined,
                        backdropFilter: showGlass ? 'blur(16px)' : undefined,
                      }}
                    >
                      {barShaderPreset !== 'none' && (
                        <div className="pointer-events-none absolute inset-0 overflow-hidden">
                          <BarShaderCanvasPreview
                            preset={barShaderPreset}
                            primaryColor={barShaderPrimary}
                            secondaryColor={barShaderSecondary}
                            speed={barShaderSpeed}
                            selectedIndex={Math.min(activeNavIdx, Math.max(0, project.bar.tabs.length - 1))}
                            tabCount={Math.max(1, project.bar.tabs.length)}
                            className="w-full h-full opacity-90"
                          />
                        </div>
                      )}
                      {project.bar.tabs.map((tab, i) => {
                        const active = i === activeNavIdx;
                        const showLabel =
                          project.bar.labels === 'always' || (project.bar.labels === 'selected' && active);
                        return (
                          <button
                            key={i}
                            type="button"
                            onClick={() => setActiveNavIdx(i)}
                            className="relative flex flex-col items-center justify-center px-2.5 py-1 rounded-full transition-colors"
                            style={{
                              color: active ? barActiveCss : barInactiveCss,
                              backgroundColor:
                                active && project.bar.indicatorType === 'pill' ? barIndCss : undefined,
                              boxShadow:
                                active && project.bar.indicatorType === 'glow'
                                  ? `0 0 12px ${barActiveCss}88`
                                  : undefined,
                            }}
                          >
                            {(() => {
                              const customIcon = active
                                ? tab.iconOnDataUrl || tab.iconDataUrl
                                : tab.iconDataUrl;
                              if (customIcon) {
                                return (
                                  <img
                                    src={customIcon}
                                    alt={tab.label}
                                    className="w-4 h-4 object-contain"
                                  />
                                );
                              }
                              return renderTabIcon(tab.tab);
                            })()}
                            {showLabel && (
                              <span className="text-[9px] font-medium mt-0.5 leading-none">{tab.label}</span>
                            )}
                            {active && project.bar.indicatorType === 'dot' && (
                              <span
                                className="w-1 h-1 rounded-full mt-0.5"
                                style={{ backgroundColor: barActiveCss }}
                              />
                            )}
                            {active && project.bar.indicatorType === 'line' && (
                              <span
                                className="w-4 h-0.5 rounded-full mt-0.5"
                                style={{ backgroundColor: barActiveCss }}
                              />
                            )}
                          </button>
                        );
                      })}
                      {!hasSettingsTab && (
                        <div
                          title="Botón de Ajustes añadido automáticamente por Mochy"
                          className="flex flex-col items-center justify-center px-1.5 py-1 text-amber-700 dark:text-amber-300/90"
                        >
                          <Settings className="w-3.5 h-3.5" />
                        </div>
                      )}
                    </div>
                      );
                    })()
                  ) : (
                    <div className="w-full py-1.5 text-center text-[10px] rounded border border-dashed border-[var(--studio-hairline)] text-[var(--studio-text-muted)]">
                      Barra de navegación desactivada
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
