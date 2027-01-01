import React, { useState } from 'react';
import { LayerTemplatesAndInheritance } from './LayerTemplatesAndInheritance';
import {
  AndroidPreviewVersion,
  AnimateClock,
  AnimateLoopSpec,
  AnimatePreset,
  ClickAnimationPreset,
  DEFAULT_FILTERS,
  DemoTrack,
  EnterPreset,
  LayerEventAnimation,
  LayerFilters,
  LayerGroup,
  LayerNode,
  LayerStateEntry,
  MochyEasingPreset,
  MochyEventName,
  MOCHY_LIMITS,
  MochyProject,
} from '../types/mochy';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronRight,
  ClipboardCopy,
  ClipboardPaste,
  HelpCircle,
  Image as ImageIcon,
  Play,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Split,
  Trash2,
  Upload,
  Video,
  X,
} from 'lucide-react';
import { ColorField } from './ColorField';
import { VisualGradientEditor, MochyGradientDirection } from './VisualGradientEditor';
import { CallerSelector } from './CallerSelector';
import { StudioSelect, StudioSelectGroup, StudioSelectOption } from './StudioSelect';
import { RangeNumberInput } from './RangeNumberInput';
import { SvgLibraryPicker } from './SvgLibraryPicker';
import { AnimationPresetsAndKeyframes } from './AnimationPresetsAndKeyframes';
import { AgslCodeEditor } from './AgslCodeEditor';
import { BLOCK_INSPECTOR_SCHEMAS, ModuleContextKind } from '../data/mochyCapabilities';
import {
  COMMUNITY_AGSL_PRESETS,
  DEMO_TRACKS,
  LYRICS_AGSL_PRESETS,
  PRISM_RAINBOW_COLORS,
} from '../data/presets';
import { FontPickerControl } from './FontPickerControl';
import { resolveMochyColor } from './CanvasStage';
import { PrismDomeCustomizer } from './PrismDomeCustomizer';
import {
  generatePrismDomeAgsl,
  isPrismDomeShader,
  parsePrismDomeConfig,
} from '../utils/prismDomeGenerator';
import { PastePropsOptions } from '../utils/layerClipboard';
import {
  ALL_COVER_MEDIA_MODES,
  COVER_MEDIA_MODE_META,
  CoverMediaMode,
  buildCoverMediaLayerPatch,
  buildCoverMediaSettingDef,
  buildUniqueCoverModeKey,
  canAddSettingToCustomise,
  getCoverMediaModeFromProps,
  getCoverSettingModes,
  hasLegacyCoverMedia,
  isCoverMediaOptionValue,
  resolveCoverMenuSettingForLayer,
} from '../utils/coverMediaSetting';
import {
  isLayerFreePositioned,
  SanitizerDiagnostic,
  WIDTHLESS_BLOCK_TYPES,
} from '../utils/mochySanitizer';
import {
  getLayerAnimationCapabilities,
  getLayerAppearanceCapabilities,
} from '../utils/blockControllerCapabilities';
import {
  LYRICS_STYLE_TEMPLATES,
  LyricsTemplateId,
  buildLyricsTemplateLayerPatch,
  detectActiveLyricsTemplate,
} from '../utils/lyricsTemplates';

interface InspectorPanelProps {
  layer: LayerNode | null;
  selectedGroup?: LayerGroup | null;
  project?: MochyProject;
  groups?: LayerGroup[];
  viewContext?: ModuleContextKind;
  onUpdateLayer: (id: string, patch: Partial<LayerNode>, historyLabel?: string) => void;
  onUpdateProject?: (patch: Partial<MochyProject>, historyLabel?: string) => void;
  onUpdateGroup?: (groupId: string, patch: Partial<LayerGroup>, historyLabel?: string) => void;
  onSplitControls?: (id: string, includeShuffleRepeat?: boolean) => void;
  onSplitBottomBar?: (id: string) => void;
  onAddPlayPauseButton?: () => void;
  onAddTouchHitboxForShader?: (shaderLayerId: string) => void;
  onFixDiagnostic?: (diag: SanitizerDiagnostic) => void;
  canPasteProps?: boolean;
  copiedFromName?: string;
  onCopyLayerProps?: (id: string) => void;
  onPasteLayerProps?: (id: string) => void;
  pasteOptions?: PastePropsOptions;
  onChangePasteOptions?: (opts: PastePropsOptions) => void;
  onTestButtonAnimation?: (id: string) => void;
  onTestSongTransition?: () => void;
  onChangeSimSetting?: (key: string, value: string) => void;
  simTrack?: DemoTrack;
  androidPreviewVersion?: AndroidPreviewVersion;
  layerDiagnostics?: SanitizerDiagnostic[];
  hoveredFontCssFamily?: string | null;
  onHoverFontChange?: (cssFamily: string | null) => void;
}

type InspectorTab = 'props' | 'effects' | 'mochy';

const MOCHY_TOKENS = [
  '{title}',
  '{artist}',
  '{album}',
  '{next}',
  '{queueTitle}',
  '{line}',
  '{nextLine}',
  '{elapsed}',
  '{remaining}',
  '{codec}',
  '{khz}',
  '{kbps}',
  '{bits}',
  '{size}',
  '{device}',
  '{volume}',
  '{about}',
];

const EVENT_NAMES: { id: MochyEventName; label: string }[] = [
  { id: 'song', label: 'Cambio de canción (song)' },
  { id: 'play', label: 'Al reproducir (play)' },
  { id: 'pause', label: 'Al pausar (pause)' },
  { id: 'like', label: 'Al dar Me Gusta (like)' },
  { id: 'unlike', label: 'Al quitar Me Gusta (unlike)' },
  { id: 'open', label: 'Al abrir reproductor (open)' },
  { id: 'beat', label: 'Pulso grave (beat)' },
  { id: 'line', label: 'Nueva línea letra (line)' },
  { id: 'queue', label: 'Cambio en cola (queue)' },
];

const LOOP_PRESET_GROUPS: StudioSelectGroup[] = [
  {
    label: 'Clásicos Mochy',
    options: [
      { value: 'beat', label: 'beat (reactivo al ritmo)' },
      { value: 'float', label: 'float (flotar vertical)' },
      { value: 'sway', label: 'sway (balanceo)' },
      { value: 'breathe', label: 'breathe (respiración)' },
      { value: 'pulse', label: 'pulse (latido opacidad)' },
      { value: 'spin', label: 'spin (rotar continuo)' },
      { value: 'shake', label: 'shake (vibración)' },
      { value: 'drift', label: 'drift (deriva suave)' },
      { value: 'zoom', label: 'zoom (acercamiento)' },
    ],
  },
  {
    label: 'Keyframes avanzados',
    options: [
      { value: 'turn', label: 'turn (giro disco lineal)' },
      { value: 'vinylWobble', label: 'vinylWobble (balanceo 3D plato)' },
      { value: 'armlift', label: 'armlift (brazo tocadiscos)' },
      { value: 'peek', label: 'peek (asomo suave)' },
      { value: 'caseBump', label: 'caseBump (golpe estuche)' },
      { value: 'shatter', label: 'shatter (ruptura y retorno)' },
      { value: 'jelly', label: 'jelly (gelatina elástica)' },
      { value: 'heartbeat', label: 'heartbeat (doble latido)' },
      { value: 'bob', label: 'bob (salto suave)' },
      { value: 'twinkle', label: 'twinkle (centelleo)' },
      { value: 'orbit', label: 'orbit (órbita 360°)' },
      { value: 'tilt3d', label: 'tilt3d (inclinación 3D)' },
      { value: 'tick', label: 'tick (paso de reloj)' },
      { value: 'flicker', label: 'flicker (parpadeo neón)' },
    ],
  },
];

const LOOP_CLOCK_OPTIONS: StudioSelectOption[] = [
  { value: 'time', label: 'time (tiempo)' },
  { value: 'bass', label: 'bass (graves)' },
  { value: 'mid', label: 'mid (medios)' },
  { value: 'treble', label: 'treble (agudos)' },
  { value: 'level', label: 'level (nivel RMS)' },
  { value: 'progress', label: 'progress (0..1)' },
  { value: 'line', label: 'line (línea letra)' },
  { value: 'word', label: 'word (palabra letra)' },
];

const LOOP_REPEAT_OPTIONS: StudioSelectOption[] = [
  { value: 'loop', label: 'loop' },
  { value: 'pingpong', label: 'pingpong' },
  { value: 'once', label: 'once' },
];

const LOOP_EASING_OPTIONS: StudioSelectOption[] = [
  { value: 'linear', label: 'linear' },
  { value: 'smooth', label: 'smooth' },
  { value: 'easeIn', label: 'easeIn' },
  { value: 'easeOut', label: 'easeOut' },
  { value: 'easeInOut', label: 'easeInOut' },
  { value: 'back', label: 'back' },
  { value: 'bounce', label: 'bounce' },
  { value: 'elastic', label: 'elastic' },
];

const LOOP_RUN_OPTIONS: StudioSelectOption[] = [
  { value: 'playing', label: 'Al sonar' },
  { value: 'always', label: 'Siempre' },
];

const ENTER_PRESET_GROUPS: StudioSelectGroup[] = [
  {
    label: 'Clásicos Mochy',
    options: [
      { value: 'fade', label: 'fade (aparecer suave)' },
      { value: 'rise', label: 'rise (subir con fade)' },
      { value: 'drop', label: 'drop (bajar desde arriba)' },
      { value: 'zoom', label: 'zoom (escalar hacia delante)' },
      { value: 'slideStart', label: 'slideStart (entrar por izquierda)' },
      { value: 'slideEnd', label: 'slideEnd (entrar por derecha)' },
    ],
  },
  {
    label: 'Keyframes avanzados',
    options: [
      { value: 'discEnter', label: 'discEnter (desenfoque + rebote disco)' },
      { value: 'glassEnter', label: 'glassEnter (escala cristal sutil)' },
      { value: 'textSlide', label: 'textSlide (desliz texto + nitidez)' },
      { value: 'badgePop', label: 'badgePop (insignia con pop)' },
      { value: 'sideL', label: 'sideL (entrada desde derecha + escala)' },
      { value: 'sideR', label: 'sideR (entrada desde izquierda + escala)' },
      { value: 'webopen', label: 'webopen (elástico con rotación)' },
      { value: 'slideUp', label: 'slideUp (elevación cinemática + blur)' },
    ],
  },
];

const CLICK_ANIMATION_GROUPS: StudioSelectGroup[] = [
  {
    label: 'Clásicos',
    options: [
      { value: 'pop', label: 'Pop (escala rápida)' },
      { value: 'bounce', label: 'Rebote (salto)' },
      { value: 'pulse', label: 'Pulso suave' },
      { value: 'spin', label: 'Giro 360°' },
      { value: 'wobble', label: 'Vibrar / Balanceo' },
      { value: 'flip', label: 'Volteo 3D (Y)' },
    ],
  },
  {
    label: 'Nuevos',
    options: [
      { value: 'jelly', label: 'Gelatina (jelly)' },
      { value: 'heartbeat', label: 'Doble latido (heartbeat)' },
      { value: 'hop', label: 'Salto corto (hop)' },
      { value: 'kick', label: 'Golpe de bajo (kick)' },
      { value: 'twang', label: 'Resorte lateral (twang)' },
      { value: 'dip', label: 'Hundimiento (dip)' },
      { value: 'flipX', label: 'Volteo vertical 3D (flipX)' },
      { value: 'likePop', label: 'Pop + giro corazón (likePop)' },
      { value: 'wake', label: 'Despertar elástico (wake)' },
      { value: 'needleDrop', label: 'Caída aguja vinilo (needleDrop)' },
      { value: 'swayKick', label: 'Empuje lateral (swayKick)' },
      { value: 'softpress', label: 'Pulsación suave (softpress)' },
    ],
  },
];

const STATE_TRANSITION_OPTIONS: StudioSelectOption[] = [
  { value: 'spring', label: 'Elástica natural', hint: 'spring' },
  { value: 'instant', label: 'Instantánea', hint: 'instant' },
  { value: 'custom', label: 'Curva y duración', hint: 'custom' },
];

const AndroidBadge: React.FC<{ label: string; warn?: boolean }> = ({ label, warn }) => (
  <span
    className={`px-1.5 py-0.5 rounded-[6px] text-[9px] font-medium border shrink-0 whitespace-nowrap ${
      warn
        ? 'bg-[#3A3224] border-[#7A6132] text-amber-600 dark:text-[#F6C873]'
        : 'bg-[var(--studio-raised)] border-[var(--studio-hairline)] text-[#9CC2F0]'
    }`}
  >
    {label}
  </span>
);

const HelpTip: React.FC<{ text: string }> = ({ text }) => (
  <span
    title={text}
    className="inline-flex items-center justify-center text-[var(--studio-text-muted)] hover:text-[var(--studio-text)] cursor-help shrink-0"
    aria-label={text}
  >
    <HelpCircle className="w-3 h-3" />
  </span>
);

const AccordionSection: React.FC<{
  title: string;
  defaultOpen?: boolean;
  badge?: string;
  children: React.ReactNode;
}> = ({ title, defaultOpen = true, badge, children }) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rounded-[4px] border border-[#424242] bg-[#2E2E2E] overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`w-full px-2.5 py-2 bg-[#323232] hover:bg-[#3A3A3A] flex items-center justify-between gap-2 text-left transition-colors ${
          open ? 'border-b border-[#3D3D3D]' : ''
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          {open ? (
            <ChevronDown className="w-3.5 h-3.5 text-[#9A9A9A] shrink-0" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5 text-[#9A9A9A] shrink-0" />
          )}
          <span className="text-[11.5px] font-semibold text-[#EAEAEA] truncate">
            {title}
          </span>
        </div>
        {badge && (
          <span className="px-1.5 py-0.5 rounded-[3px] bg-[#242424] border border-[#464646] text-[10px] font-mono text-[#BDBDBD] shrink-0">
            {badge}
          </span>
        )}
      </button>
      {open && (
        <div className="px-2.5 py-2.5 space-y-2.5 bg-[#2B2B2B]">
          {children}
        </div>
      )}
    </div>
  );
};

export const InspectorPanel: React.FC<InspectorPanelProps> = ({
  layer,
  selectedGroup,
  project,
  groups,
  viewContext = 'player',
  onUpdateLayer,
  onUpdateProject,
  onUpdateGroup,
  onSplitControls,
  onSplitBottomBar,
  onAddPlayPauseButton,
  onAddTouchHitboxForShader,
  onFixDiagnostic,
  canPasteProps = false,
  copiedFromName,
  onCopyLayerProps,
  onPasteLayerProps,
  pasteOptions = { includeSize: true, includePosition: true },
  onChangePasteOptions,
  onTestButtonAnimation,
  onTestSongTransition,
  onChangeSimSetting,
  simTrack = DEMO_TRACKS[0],
  androidPreviewVersion = '14+',
  layerDiagnostics,
  hoveredFontCssFamily = null,
  onHoverFontChange,
}) => {
  const [tab, setTab] = useState<InspectorTab>('props');
  const [includeShuffleRepeatOnSplit, setIncludeShuffleRepeatOnSplit] = useState(false);
  const [showAdvancedTransform, setShowAdvancedTransform] = useState(false);
  const [showGlassFallback, setShowGlassFallback] = useState(false);
  const [showVisibilityAdvanced, setShowVisibilityAdvanced] = useState(false);

  const renderGroupInspectorCard = (grp: LayerGroup) => {
    if (!onUpdateGroup) return null;
    const mode = grp.layoutMode || 'group';
    const isScroll = mode === 'scroll';
    return (
      <div className="rounded-[8px] bg-[var(--studio-bg)] border border-[#3E587A] overflow-hidden">
        <div className="px-3 py-2 bg-[#323A46] border-b border-[var(--studio-hairline)] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[11px] font-semibold text-white truncate">
              Carpeta: {grp.name}
            </div>
            <div className="text-[10px] text-[var(--studio-accent)]">
              {isScroll
                ? 'Caja desplazable (Mochy scroll)'
                : mode === 'group'
                ? 'Carpeta visual libre'
                : `Contenedor Mochy (${mode})`}
            </div>
          </div>
          <span className="px-1.5 py-0.5 rounded-[6px] bg-[#2680eb]/25 border border-[#2680eb]/50 text-[9px] font-mono text-[var(--studio-accent)] shrink-0">
            {mode}
          </span>
        </div>
        <div className="p-3 space-y-2.5 text-xs">
          <label className="block">
            <span className="text-[11px] text-[var(--studio-text-secondary)]">Tipo de carpeta</span>
            <select
              value={mode}
              onChange={(e) => {
                const nextMode = e.target.value as LayerGroup['layoutMode'];
                onUpdateGroup(
                  grp.id,
                  {
                    layoutMode: nextMode,
                    ...(nextMode === 'scroll' && grp.height === undefined ? { height: 220 } : {}),
                    ...(nextMode === 'scroll' && grp.gap === undefined ? { gap: 10 } : {}),
                  },
                  'Cambiar modo de carpeta'
                );
              }}
              className="mt-1 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded px-2 py-1 text-[var(--studio-text)]"
            >
              <option value="group">Carpeta visual (libre)</option>
              <option value="scroll">Scroll (desplazable)</option>
              <option value="column">Columna vertical (column)</option>
              <option value="row">Fila horizontal (row)</option>
              <option value="stack">Pila superpuesta (stack)</option>
            </select>
          </label>

          {isScroll && (
            <>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateGroup(grp.id, { scrollDirection: 'column' }, 'Scroll vertical')
                  }
                  className={`py-1 px-2 rounded-[6px] border text-[11px] ${
                    (grp.scrollDirection || 'column') === 'column'
                      ? 'bg-[var(--studio-accent)] border-[#4BA0FF] text-white font-medium'
                      : 'bg-[var(--studio-bg)] border-[#444] text-[var(--studio-text-secondary)] hover:bg-[#333]'
                  }`}
                >
                  Vertical
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateGroup(grp.id, { scrollDirection: 'row' }, 'Scroll horizontal')
                  }
                  className={`py-1 px-2 rounded-[6px] border text-[11px] ${
                    grp.scrollDirection === 'row'
                      ? 'bg-[var(--studio-accent)] border-[#4BA0FF] text-white font-medium'
                      : 'bg-[var(--studio-bg)] border-[#444] text-[var(--studio-text-secondary)] hover:bg-[#333]'
                  }`}
                >
                  Horizontal
                </button>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[var(--studio-text-secondary)]">Alto visible del scroll</span>
                  <label className="flex items-center gap-1 text-[10px] text-[var(--studio-text-secondary)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={grp.height === undefined}
                      onChange={(e) =>
                        onUpdateGroup(
                          grp.id,
                          { height: e.target.checked ? undefined : 220 },
                          'Alto automático en scroll'
                        )
                      }
                    />
                    <span>Auto</span>
                  </label>
                </div>
                {grp.height !== undefined && (
                  <RangeNumberInput
                    label="Alto (40–1200 dp)"
                    value={grp.height}
                    min={40}
                    max={1200}
                    unit="dp"
                    defaultValue={220}
                    showSlider
                    onChange={(val) =>
                      onUpdateGroup(grp.id, { height: Math.round(val) }, 'Alto de scroll')
                    }
                  />
                )}
              </div>

              <RangeNumberInput
                label="Espacio entre capas (gap)"
                value={grp.gap ?? 10}
                min={0}
                max={80}
                unit="dp"
                defaultValue={10}
                showSlider
                onChange={(val) =>
                  onUpdateGroup(grp.id, { gap: Math.round(val) }, 'Espacio en scroll')
                }
              />

              <p className="text-[11px] text-[var(--studio-text-muted)] leading-relaxed bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded p-2">
                Mete las capas dentro de esta carpeta en el panel <strong>Capas</strong>. En{' '}
                <strong>Simulador</strong> podrás deslizarlas sin mover el resto del reproductor.
              </p>
            </>
          )}

          {(mode === 'row' || mode === 'column') && (
            <RangeNumberInput
              label="Espacio entre capas (gap)"
              value={grp.gap ?? 8}
              min={0}
              max={80}
              unit="dp"
              defaultValue={8}
              showSlider
              onChange={(val) =>
                onUpdateGroup(grp.id, { gap: Math.round(val) }, 'Gap de carpeta')
              }
            />
          )}
        </div>
      </div>
    );
  };

  if (!layer) {
    if (selectedGroup) {
      return (
        <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">
          {renderGroupInspectorCard(selectedGroup)}
        </div>
      );
    }
    return (
      <div className="p-5 text-xs text-[var(--studio-text-muted)] leading-relaxed">
        Selecciona una capa o carpeta en el lienzo o en el panel de capas para editar sus propiedades Mochy, efectos nativos y animaciones reactivas.
      </div>
    );
  }

  const schema = BLOCK_INSPECTOR_SCHEMAS[layer.type];
  const designW = project?.designWidth || 390;
  const designH = Math.min(800, project?.designHeight || 800);
  const relX = Math.round(layer.x + layer.width / 2 - designW / 2);
  const relY = Math.round(layer.y + layer.height / 2 - designH / 2);
  const activeGroups = groups ?? project?.groups ?? [];
  const groupMap = new Map(activeGroups.map((g) => [g.id, g]));
  const isFreePositioned = isLayerFreePositioned(layer, groupMap, viewContext === 'mini');
  const showWidthField = Boolean(
    schema.positionFields.width && (isFreePositioned || !WIDTHLESS_BLOCK_TYPES.has(layer.type))
  );
  const freeXMin = Math.round(designW / 2 - 400 - layer.width / 2);
  const freeXMax = Math.round(designW / 2 + 400 - layer.width / 2);
  const freeYMin = Math.round(designH / 2 - 400 - layer.height / 2);
  const freeYMax = Math.round(designH / 2 + 400 - layer.height / 2);
  const animCaps = getLayerAnimationCapabilities(layer, viewContext);
  const appCaps = getLayerAppearanceCapabilities(layer);

  const updateFilter = (patch: Partial<LayerFilters>, label = 'Efecto Mochy') => {
    onUpdateLayer(layer.id, { filters: { ...layer.filters, ...patch } }, label);
  };

  const updateProps = (patch: Partial<LayerNode['props']>, label = 'Propiedad de capa') => {
    onUpdateLayer(layer.id, { props: { ...layer.props, ...patch } }, label);
  };

  const handleStateListUpdate = (nextStates: LayerStateEntry[], label: string) => {
    const paused = nextStates.find((s) => s.when === '@paused');
    onUpdateLayer(
      layer.id,
      {
        states: nextStates,
        pausedStateScale: paused?.scale,
        pausedStateOpacity: paused?.opacity,
        pausedStateY: paused?.y,
      },
      label
    );
  };

  const effectiveStates: LayerStateEntry[] =
    layer.states && layer.states.length > 0
      ? layer.states
      : layer.pausedStateScale !== undefined ||
        layer.pausedStateOpacity !== undefined ||
        layer.pausedStateY !== undefined
      ? [
          {
            when: '@paused',
            scale: layer.pausedStateScale,
            opacity: layer.pausedStateOpacity,
            y: layer.pausedStateY,
          },
        ]
      : [];

  return (
    <div className="flex flex-col h-full">
      {/* Single-row Photoshop-styled sub-tabs (Capa | Efectos | Animación) + compact Copy/Paste */}
      <div className="px-2.5 py-1.5 border-b border-[#242424] bg-[#323232] flex items-center justify-between gap-2 shrink-0">
        <div className="flex-1 flex items-center gap-0.5 bg-[#242424] p-0.5 rounded-[4px] border border-[#3E3E3E] min-w-0">
          {(
            [
              { id: 'props', label: 'Capa' },
              { id: 'effects', label: 'Efectos' },
              { id: 'mochy', label: 'Animación' },
            ] as { id: InspectorTab; label: string }[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`flex-1 py-1 px-2 max-md:py-1.5 rounded-[3px] text-[11px] font-medium transition-colors whitespace-nowrap flex items-center justify-center border ${
                tab === item.id
                  ? 'bg-[#363636] border-[#4E4E4E] text-[#EAEAEA]'
                  : 'border-transparent text-[#9A9A9A] hover:text-[#EAEAEA] hover:bg-[#2E2E2E]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {(onCopyLayerProps || onPasteLayerProps) && (
          <div className="flex items-center gap-1 shrink-0">
            {onCopyLayerProps && (
              <button
                type="button"
                onClick={() => onCopyLayerProps(layer.id)}
                title="Copiar propiedades compatibles de esta capa (Ctrl+C)"
                aria-label="Copiar propiedades"
                className="w-7 h-7 max-md:w-8 max-md:h-8 rounded-[4px] bg-[#363636] hover:bg-[#444444] border border-[#464646] text-[#BDBDBD] hover:text-[#EAEAEA] flex items-center justify-center transition-colors"
              >
                <ClipboardCopy className="w-3.5 h-3.5 max-md:w-4 max-md:h-4" />
              </button>
            )}
            {onPasteLayerProps && (
              <button
                type="button"
                disabled={!canPasteProps}
                onClick={() => onPasteLayerProps(layer.id)}
                title={
                  copiedFromName
                    ? `Pegar propiedades compatibles desde "${copiedFromName}" (Ctrl+V)`
                    : 'Copia las propiedades de otra capa primero'
                }
                aria-label="Pegar propiedades"
                className="w-7 h-7 max-md:w-8 max-md:h-8 rounded-[4px] bg-[#363636] hover:bg-[#444444] border border-[#464646] text-[#3FB950] disabled:text-[#9A9A9A] disabled:opacity-40 disabled:hover:bg-[#363636] flex items-center justify-center transition-colors"
              >
                <ClipboardPaste className="w-3.5 h-3.5 max-md:w-4 max-md:h-4" />
              </button>
            )}
          </div>
        )}
      </div>

      {copiedFromName && (
        <div className="px-2.5 py-1.5 border-b border-[#242424] bg-[#282828] flex items-center justify-between gap-2 text-[10.5px] shrink-0">
          <div className="text-[#9A9A9A] truncate">
            Copiado: <span className="text-[#EAEAEA]">{copiedFromName}</span>
          </div>
          {onChangePasteOptions && (
            <div className="flex items-center gap-2.5 text-[#BDBDBD] shrink-0">
              <label className="flex items-center gap-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pasteOptions.includeSize !== false}
                  onChange={(e) =>
                    onChangePasteOptions({ ...pasteOptions, includeSize: e.target.checked })
                  }
                />
                <span>W×H</span>
              </label>
              <label className="flex items-center gap-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pasteOptions.includePosition !== false}
                  onChange={(e) =>
                    onChangePasteOptions({ ...pasteOptions, includePosition: e.target.checked })
                  }
                />
                <span>X, Y</span>
              </label>
            </div>
          )}
        </div>
      )}

      {/* Panel Body */}
      <div className="flex-1 overflow-y-auto px-2.5 py-2.5 space-y-2 text-xs bg-[#2B2B2B]">
        {selectedGroup && renderGroupInspectorCard(selectedGroup)}
        {/* Layer Parser Diagnostics Banner */}
        {layerDiagnostics && layerDiagnostics.length > 0 && (
          <div className="space-y-1">
            {layerDiagnostics.map((d, i) => (
              <div
                key={i}
                className={`p-2 rounded border text-[11px] flex items-start justify-between gap-2 ${
                  d.severity === 'error'
                    ? 'bg-rose-500/12 border-rose-500/40 text-rose-800 dark:text-rose-200'
                    : 'bg-amber-500/12 border-amber-500/40 text-amber-800 dark:text-amber-200'
                }`}
              >
                <div className="flex items-start gap-1.5 min-w-0">
                  {d.severity === 'error' ? (
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-rose-400" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-400" />
                  )}
                  <span className="leading-snug">{d.message}</span>
                </div>
                {d.fixCode && onFixDiagnostic && (
                  <button
                    type="button"
                    onClick={() => onFixDiagnostic(d)}
                    className="px-2 py-0.5 rounded bg-[var(--studio-raised)] hover:bg-white/22 text-[10px] font-medium text-[var(--studio-text)] shrink-0"
                  >
                    {d.fixLabel || 'Auto-corregir'}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Top quick-ungroup action for monolithic controls / bottomBar */}
        {tab === 'props' && layer.type === 'controls' && onSplitControls && (
          <div className="p-2.5 rounded bg-sky-500/12 border border-sky-400/35 space-y-2">
            <div className="text-[11px] font-semibold text-sky-800 dark:text-sky-200">
              Bloque de controles agrupado (controls)
            </div>
            <label className="flex items-center gap-2 cursor-pointer text-[10px] text-[var(--studio-text)]">
              <input
                type="checkbox"
                checked={includeShuffleRepeatOnSplit}
                onChange={(e) => setIncludeShuffleRepeatOnSplit(e.target.checked)}
              />
              <span>Incluir botones Shuffle y Repeat (5 botones)</span>
            </label>
            <button
              type="button"
              onClick={() => onSplitControls(layer.id, includeShuffleRepeatOnSplit)}
              className="w-full py-1.5 px-2.5 rounded bg-sky-500/25 hover:bg-sky-500/35 border border-sky-400/50 text-white font-medium text-[11px] flex items-center justify-center gap-1.5 transition-colors"
            >
              <Split className="w-3.5 h-3.5" />
              <span>Separar en botones individuales</span>
            </button>
          </div>
        )}

        {tab === 'props' && layer.type === 'bottomBar' && onSplitBottomBar && (
          <div className="p-2.5 rounded bg-sky-500/12 border border-sky-400/35 space-y-1.5">
            <div className="text-[11px] font-semibold text-sky-800 dark:text-sky-200">
              Barra inferior agrupada (bottomBar)
            </div>
            <button
              type="button"
              onClick={() => onSplitBottomBar(layer.id)}
              className="w-full py-1.5 px-2.5 rounded bg-sky-500/25 hover:bg-sky-500/35 border border-sky-400/50 text-white font-medium text-[11px] flex items-center justify-center gap-1.5 transition-colors"
            >
              <Split className="w-3.5 h-3.5" />
              <span>Separar en botones individuales (Letras / Cola)</span>
            </button>
          </div>
        )}

        {/* TAB 1: CAPA (4 Collapsible Accordions) */}
        {tab === 'props' && (
          <div className="space-y-2">
            {/* 1. Posición y tamaño */}
            <AccordionSection title="1. Posición y tamaño" defaultOpen={true} badge={schema.label}>
              <label className="block">
                <span className="text-[11px] text-[#BDBDBD]">Nombre ({layer.type})</span>
                <input
                  type="text"
                  value={layer.name}
                  onChange={(e) => onUpdateLayer(layer.id, { name: e.target.value }, 'Renombrar capa')}
                  className="mt-1 w-full bg-[#242424] border border-[#464646] focus:border-[#2680EB] focus:outline-none rounded-[4px] px-2 py-1.5 max-md:min-h-[38px] text-[12px] max-md:text-[13px] text-[#EAEAEA] transition-colors"
                />
              </label>

              {isFreePositioned && (
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateLayer(
                        layer.id,
                        { x: Math.round((designW - layer.width) / 2) },
                        'Centrar horizontalmente'
                      )
                    }
                    title="Centrar este bloque horizontalmente en el teléfono"
                    className="py-1.5 px-2 max-md:min-h-[36px] rounded-[4px] bg-[#363636] hover:bg-[#444444] border border-[#464646] text-[11px] text-[#EAEAEA] transition-colors"
                  >
                    Centrar horizontal
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateLayer(
                        layer.id,
                        { y: Math.round((designH - layer.height) / 2) },
                        'Centrar verticalmente'
                      )
                    }
                    title="Centrar este bloque verticalmente en el teléfono"
                    className="py-1.5 px-2 max-md:min-h-[36px] rounded-[4px] bg-[#363636] hover:bg-[#444444] border border-[#464646] text-[11px] text-[#EAEAEA] transition-colors"
                  >
                    Centrar vertical
                  </button>
                </div>
              )}

              <div className="grid grid-cols-2 gap-x-2 gap-y-2.5">
                <RangeNumberInput
                  label="X"
                  stacked
                  value={Math.round(layer.x)}
                  min={isFreePositioned ? freeXMin : -1200}
                  max={isFreePositioned ? freeXMax : 2000}
                  unit="dp"
                  defaultValue={Math.round(designW / 2 - layer.width / 2)}
                  showSteppers
                  onChange={(val) => onUpdateLayer(layer.id, { x: val }, 'Posición X')}
                />
                <RangeNumberInput
                  label="Y"
                  stacked
                  value={Math.round(layer.y)}
                  min={isFreePositioned ? freeYMin : -1200}
                  max={isFreePositioned ? freeYMax : 1600}
                  unit="dp"
                  defaultValue={Math.round(designH / 2 - layer.height / 2)}
                  showSteppers
                  onChange={(val) => onUpdateLayer(layer.id, { y: val }, 'Posición Y')}
                />
                {showWidthField && schema.positionFields.width ? (
                  <RangeNumberInput
                    label="Ancho"
                    stacked
                    value={Math.round(layer.width)}
                    min={schema.positionFields.width.min}
                    max={schema.positionFields.width.max}
                    unit="dp"
                    defaultValue={schema.positionFields.width.defaultValue}
                    showSteppers
                    warningText={
                      layer.width > 360 ? 'Supera 360 dp (puede recortarse en móvil)' : undefined
                    }
                    onChange={(val) => onUpdateLayer(layer.id, { width: val }, 'Ancho')}
                  />
                ) : (
                  <div className="text-[10px] text-[var(--studio-text-muted)] bg-[var(--studio-bg)] border border-[var(--studio-hairline-strong)] rounded-[6px] px-2 py-1 flex items-center justify-between">
                    <span>Ancho</span>
                    <span className="font-mono text-[var(--studio-text-secondary)]">
                      {!isFreePositioned && WIDTHLESS_BLOCK_TYPES.has(layer.type) ? 'Auto (flujo)' : 'Auto'}
                    </span>
                  </div>
                )}
                {schema.positionFields.height ? (() => {
                  let minH = schema.positionFields.height.min;
                  let maxH = schema.positionFields.height.max;
                  if (layer.type === 'shape' && (layer.props.shapeKind || 'rect') === 'line') {
                    maxH = 40;
                  } else if (layer.type === 'lyrics') {
                    const ls = layer.props.lyricsStyle || 'flow';
                    if (ls === 'mochy') {
                      minH = 40;
                      maxH = 1200;
                    } else if (ls === 'flow') {
                      minH = 16;
                      maxH = 800;
                    } else {
                      minH = 60;
                      maxH = 800;
                    }
                  } else if (layer.type === 'queue') {
                    const qs = layer.props.queueStyle || 'preview';
                    if (qs === 'mochy') {
                      minH = 40;
                      maxH = 1200;
                    } else {
                      minH = 60;
                      maxH = 600;
                    }
                  }
                  return (
                    <RangeNumberInput
                      label={
                        layer.type === 'shape' && (layer.props.shapeKind || 'rect') === 'line'
                          ? 'Grosor línea'
                          : 'Alto'
                      }
                      stacked
                      value={Math.round(layer.height)}
                      min={minH}
                      max={maxH}
                      unit="dp"
                      defaultValue={schema.positionFields.height.defaultValue}
                      showSteppers
                      onChange={(val) => onUpdateLayer(layer.id, { height: val }, 'Alto')}
                    />
                  );
                })() : (
                  <div className="text-[10px] text-[var(--studio-text-muted)] bg-[var(--studio-bg)] border border-[var(--studio-hairline-strong)] rounded-[6px] px-2 py-1 flex items-center justify-between">
                    <span>Alto</span>
                    <span className="font-mono text-[var(--studio-text-secondary)]">Auto</span>
                  </div>
                )}
              </div>

              <div className="space-y-2 pt-1 border-t border-[var(--studio-hairline)]">
                <RangeNumberInput
                  label="Rotación"
                  value={Math.round(layer.rotate)}
                  min={-180}
                  max={180}
                  unit="°"
                  defaultValue={0}
                  showSlider
                  onChange={(val) => onUpdateLayer(layer.id, { rotate: val }, 'Rotación')}
                />
                <RangeNumberInput
                  label="Escala"
                  value={Number(layer.scale.toFixed(2))}
                  min={0}
                  max={5}
                  step={0.05}
                  unit="×"
                  defaultValue={1}
                  showSlider
                  onChange={(val) => onUpdateLayer(layer.id, { scale: val }, 'Escala')}
                />
              </div>

              {layer.type === 'button' && (
                <div className="p-2 rounded-[6px] bg-[var(--studio-bg)] border border-[var(--studio-hairline)] space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--studio-text)]">
                      <span>Respuesta táctil del botón</span>
                      <HelpTip text="En Mochy se activa con el evento real del reproductor (play, pause, like, song u open)." />
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateLayer(
                          layer.id,
                          {
                            clickAnimation: 'none',
                            clickScale: 1.15,
                            clickDuration: 320,
                            rotateX: 0,
                            rotateY: 0,
                          },
                          'Desactivar respuesta táctil'
                        )
                      }
                      className="px-1.5 py-0.5 rounded-[6px] bg-[var(--studio-card)] hover:bg-[var(--studio-hover)] border border-[var(--studio-hairline)] text-[10px] text-[var(--studio-text-secondary)] flex items-center gap-1"
                    >
                      <RotateCcw className="w-2.5 h-2.5" />
                      <span>Quitar</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: 'softpress', label: 'Suave', scale: 1.1, dur: 240, ease: 'smooth' },
                        { id: 'pop', label: 'Pop', scale: 1.22, dur: 320, ease: 'back' },
                        { id: 'jelly', label: 'Gelatina', scale: 1.24, dur: 460, ease: 'back' },
                        { id: 'heartbeat', label: 'Latido', scale: 1.26, dur: 520, ease: 'easeOut' },
                      ] as const
                    ).map((preset) => {
                      const active = layer.clickAnimation === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() =>
                            onUpdateLayer(
                              layer.id,
                              {
                                clickAnimation: preset.id,
                                clickScale: preset.scale,
                                clickDuration: preset.dur,
                                clickEasing: preset.ease,
                                rotateX: 0,
                                rotateY: 0,
                              },
                              `Respuesta botón ${preset.label}`
                            )
                          }
                          className={`px-2 py-1 rounded-[6px] text-[10.5px] font-medium border whitespace-nowrap transition-colors ${
                            active
                              ? 'bg-[var(--studio-accent)] border-[#2680eb] text-white'
                              : 'bg-[var(--studio-raised)] border-[var(--studio-hairline-strong)] text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-raised)]'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>

                  {layer.clickAnimation && layer.clickAnimation !== 'none' && (
                    <div className="space-y-2 pt-0.5">
                      <RangeNumberInput
                        label="Escala del efecto"
                        value={Number((layer.clickScale ?? 1.18).toFixed(2))}
                        min={1.05}
                        max={1.6}
                        step={0.05}
                        unit="×"
                        defaultValue={1.18}
                        showSlider
                        inputWidthClass="w-12"
                        onChange={(val) =>
                          onUpdateLayer(layer.id, { clickScale: val }, 'Escala táctil botón')
                        }
                      />
                      <RangeNumberInput
                        label="Duración"
                        value={Math.round(layer.clickDuration ?? 320)}
                        min={120}
                        max={1200}
                        step={20}
                        unit="ms"
                        defaultValue={320}
                        showSlider
                        inputWidthClass="w-14"
                        onChange={(val) =>
                          onUpdateLayer(layer.id, { clickDuration: val }, 'Duración táctil botón')
                        }
                      />
                    </div>
                  )}
                </div>
              )}

              {(() => {
                const has3DTilt =
                  Math.abs(layer.rotateX ?? 0) >= 0.5 || Math.abs(layer.rotateY ?? 0) >= 0.5;
                const hasCustomPivot =
                  Math.abs((layer.originX ?? 0.5) - 0.5) >= 0.01 ||
                  Math.abs((layer.originY ?? 0.5) - 0.5) >= 0.01;
                const isStaticBakedRaster =
                  layer.type === 'raster' &&
                  Boolean(layer.rasterDataUrl) &&
                  !/^data:image\/gif/i.test(layer.rasterDataUrl || '') &&
                  !/^\{[a-zA-Z0-9_]+\}$/.test((layer.assetFilename || '').trim()) &&
                  Math.abs(layer.rotateX ?? 0) <= 45 &&
                  Math.abs(layer.rotateY ?? 0) <= 45;
                const isSmallTextBlock =
                  layer.type === 'title' ||
                  layer.type === 'artist' ||
                  layer.type === 'album' ||
                  layer.type === 'text' ||
                  layer.type === 'time' ||
                  layer.type === 'lyrics' ||
                  layer.type === 'queue';

                return (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => setShowAdvancedTransform((v) => !v)}
                      className="w-full py-1.5 px-2 rounded-[4px] bg-[#323232] hover:bg-[#3C3C3C] border border-[#424242] flex items-center justify-between text-[11px] text-[#BDBDBD] hover:text-[#EAEAEA] transition-colors"
                    >
                      <span className="flex items-center gap-1">
                        {showAdvancedTransform ? (
                          <ChevronDown className="w-3 h-3" />
                        ) : (
                          <ChevronRight className="w-3 h-3" />
                        )}
                        <span>Opciones avanzadas</span>
                      </span>
                      <span className="flex items-center gap-1">
                        {layer.type !== 'button' && has3DTilt && (
                          <span className="px-1 py-0.25 rounded-[6px] bg-[#2680eb]/20 text-[var(--studio-accent)] text-[9px] font-medium">
                            3D
                          </span>
                        )}
                        {hasCustomPivot && (
                          <span className="px-1 py-0.25 rounded-[6px] bg-[#3A3224] text-amber-600 dark:text-[#F6C873] text-[9px] font-medium">
                            Pivote
                          </span>
                        )}
                        {isFreePositioned && (
                          <span
                            className={`text-[9.5px] font-mono tabular-nums ${
                              Math.abs(relX) > 400 || Math.abs(relY) > 400 ? 'text-red-400' : 'text-[var(--studio-text-muted)]'
                            }`}
                          >
                            {relX}, {relY}
                          </span>
                        )}
                      </span>
                    </button>

                    {showAdvancedTransform && (
                      <div className="mt-1.5 p-2 rounded-[6px] bg-[var(--studio-bg)] border border-[var(--studio-hairline)] space-y-2.5">
                        {layer.type !== 'button' && (
                          <div className="space-y-2 pb-2 border-b border-[var(--studio-hairline)]">
                            <div className="flex items-center justify-between gap-2">
                              <span className="flex items-center gap-1.5 text-[10.5px] font-medium text-[var(--studio-text)]">
                                <span>Inclinación 3D</span>
                                <HelpTip
                                  text={
                                    isStaticBakedRaster
                                      ? 'Imagen estática (±45°): la perspectiva se integra en la imagen al exportar. Más allá de ±45° usa animación nativa de Mochy.'
                                      : 'Se exporta como inclinación nativa de Mochy. Android usa cámara fija, así que la profundidad focal no se exporta.'
                                  }
                                />
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateLayer(
                                    layer.id,
                                    { rotateX: 0, rotateY: 0, perspective: 800 },
                                    'Restablecer inclinación 3D'
                                  )
                                }
                                className="px-1.5 py-0.5 rounded-[6px] bg-[var(--studio-card)] hover:bg-[var(--studio-hover)] border border-[var(--studio-hairline)] text-[10px] text-[var(--studio-text-secondary)] flex items-center gap-1"
                              >
                                <RotateCcw className="w-2.5 h-2.5" />
                                <span>Plano</span>
                              </button>
                            </div>

                            <div className="grid grid-cols-2 gap-1.5">
                              {(
                                [
                                  { label: 'Plano', rx: 0, ry: 0, p: 800 },
                                  { label: 'Coverflow Izq.', rx: 0, ry: 24, p: 680 },
                                  { label: 'Coverflow Der.', rx: 0, ry: -24, p: 680 },
                                  { label: 'Inclinado', rx: 16, ry: -18, p: 720 },
                                ] as const
                              ).map((preset) => {
                                const active =
                                  Math.round(layer.rotateX ?? 0) === preset.rx &&
                                  Math.round(layer.rotateY ?? 0) === preset.ry;
                                return (
                                  <button
                                    key={preset.label}
                                    type="button"
                                    onClick={() =>
                                      onUpdateLayer(
                                        layer.id,
                                        { rotateX: preset.rx, rotateY: preset.ry, perspective: preset.p },
                                        `Inclinación 3D ${preset.label}`
                                      )
                                    }
                                    className={`px-2 py-1 rounded-[6px] text-[10px] font-medium border whitespace-nowrap transition-colors ${
                                      active
                                        ? 'bg-[var(--studio-accent)] border-[#2680eb] text-white'
                                        : 'bg-[var(--studio-raised)] border-[var(--studio-hairline-strong)] text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-raised)]'
                                    }`}
                                  >
                                    {preset.label}
                                  </button>
                                );
                              })}
                            </div>

                            <div className="space-y-2">
                              <RangeNumberInput
                                label="Giro horizontal"
                                value={Math.round(layer.rotateY ?? 0)}
                                min={-180}
                                max={180}
                                unit="°"
                                defaultValue={0}
                                showSlider
                                inputWidthClass="w-12"
                                onChange={(val) =>
                                  onUpdateLayer(layer.id, { rotateY: val }, 'Inclinación horizontal (rotateY)')
                                }
                              />
                              <RangeNumberInput
                                label="Giro vertical"
                                value={Math.round(layer.rotateX ?? 0)}
                                min={-180}
                                max={180}
                                unit="°"
                                defaultValue={0}
                                showSlider
                                inputWidthClass="w-12"
                                onChange={(val) =>
                                  onUpdateLayer(layer.id, { rotateX: val }, 'Inclinación vertical (rotateX)')
                                }
                              />
                            </div>

                            {isStaticBakedRaster && (
                              <RangeNumberInput
                                label="Profundidad focal"
                                value={Math.round(layer.perspective ?? 800)}
                                min={250}
                                max={1600}
                                step={25}
                                unit="px"
                                defaultValue={800}
                                showSlider
                                onChange={(val) =>
                                  onUpdateLayer(layer.id, { perspective: val }, 'Profundidad perspectiva (horneado)')
                                }
                              />
                            )}

                            {isSmallTextBlock && has3DTilt && (
                              <div className="px-2 py-1 rounded-[6px] bg-[#3A2D18] border border-[#6E5220] text-[10px] text-amber-600 dark:text-[#F6C873] leading-snug">
                                Inclinar texto pequeño puede perder nitidez en móvil.
                              </div>
                            )}
                          </div>
                        )}

                        {isFreePositioned && (
                          <div className="space-y-2">
                            <div className="flex items-center justify-between text-[10px] text-[var(--studio-text-secondary)]">
                              <span className="flex items-center gap-1">
                                <span>Distancia desde el centro</span>
                                <HelpTip text="Mochy posiciona cada capa libre respecto al centro del reproductor (máx. ±400 dp)." />
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateLayer(
                                    layer.id,
                                    {
                                      x: Math.round((designW - layer.width) / 2),
                                      y: Math.round((designH - layer.height) / 2),
                                    },
                                    'Centrar en stack'
                                  )
                                }
                                className="px-1.5 py-0.5 rounded-[6px] bg-[var(--studio-card)] hover:bg-[var(--studio-hover)] border border-[var(--studio-hairline)] text-[var(--studio-text)] text-[10px]"
                              >
                                Centrar
                              </button>
                            </div>
                            <RangeNumberInput
                              label="Centro X"
                              value={relX}
                              min={-400}
                              max={400}
                              unit="dp"
                              defaultValue={0}
                              showSlider
                              onChange={(nextRelX) =>
                                onUpdateLayer(
                                  layer.id,
                                  { x: Math.round(designW / 2 + nextRelX - layer.width / 2) },
                                  'Offset X en stack'
                                )
                              }
                            />
                            <RangeNumberInput
                              label="Centro Y"
                              value={relY}
                              min={-400}
                              max={400}
                              unit="dp"
                              defaultValue={0}
                              showSlider
                              onChange={(nextRelY) =>
                                onUpdateLayer(
                                  layer.id,
                                  { y: Math.round(designH / 2 + nextRelY - layer.height / 2) },
                                  'Offset Y en stack'
                                )
                              }
                            />
                          </div>
                        )}

                        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[var(--studio-hairline)]">
                          <RangeNumberInput
                            label="Pivote X"
                            value={Number((layer.originX ?? 0.5).toFixed(2))}
                            min={0}
                            max={1}
                            step={0.05}
                            defaultValue={0.5}
                            showSlider
                            inputWidthClass="w-12"
                            onChange={(val) => onUpdateLayer(layer.id, { originX: val }, 'Origen X')}
                          />
                          <RangeNumberInput
                            label="Pivote Y"
                            value={Number((layer.originY ?? 0.5).toFixed(2))}
                            min={0}
                            max={1}
                            step={0.05}
                            defaultValue={0.5}
                            showSlider
                            inputWidthClass="w-12"
                            onChange={(val) => onUpdateLayer(layer.id, { originY: val }, 'Origen Y')}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {layer.parentGroupId && (
                <label className="flex items-center gap-2 cursor-pointer pt-1 text-[11px] text-[var(--studio-text-secondary)]">
                  <input
                    type="checkbox"
                    checked={Boolean(layer.props.grow)}
                    onChange={(e) => updateProps({ grow: e.target.checked }, 'Expandir en contenedor (grow)')}
                  />
                  <span>Expandir espacio en carpeta</span>
                </label>
              )}
            </AccordionSection>

            {/* Apariencia (Opacidad, Color, Esquinas) */}
            <AccordionSection title="2. Apariencia" defaultOpen={true}>
              <RangeNumberInput
                label="Opacidad"
                value={Number(layer.opacity.toFixed(2))}
                min={0}
                max={1}
                step={0.05}
                unit="0–1"
                defaultValue={1}
                showSlider
                onChange={(val) => onUpdateLayer(layer.id, { opacity: val }, 'Opacidad')}
              />

              {appCaps.supportsCorner && schema.appearanceFields.corner && (
                <RangeNumberInput
                  label={appCaps.cornerLabel}
                  value={Math.round(layer.corner)}
                  min={schema.appearanceFields.corner.min}
                  max={schema.appearanceFields.corner.max}
                  unit="dp"
                  defaultValue={schema.appearanceFields.corner.defaultValue}
                  showSlider
                  onChange={(val) => onUpdateLayer(layer.id, { corner: val }, 'Esquinas')}
                />
              )}

              {(appCaps.supportsFill ||
                appCaps.supportsStroke ||
                layer.type === 'button' ||
                layer.type === 'bottomBar') && (
                <div className="space-y-2.5 pt-1 border-t border-[var(--studio-hairline)]">
                  {layer.type === 'button' && (
                    <div className="space-y-1">
                      <span className="text-[10px] font-medium text-[var(--studio-text-muted)] block">
                        Fondo del botón
                      </span>
                      <div className="grid grid-cols-2 gap-1 p-0.5 rounded bg-[var(--studio-bg)] border border-[var(--studio-hairline)]">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateLayer(
                              layer.id,
                              {
                                corner:
                                  layer.corner > 0
                                    ? layer.corner
                                    : Math.round(Math.min(layer.width, layer.height) / 2),
                                props: {
                                  ...layer.props,
                                  fillColor:
                                    layer.props.fillColor &&
                                    layer.props.fillColor !== 'none' &&
                                    layer.props.fillColor !== '#00000000'
                                      ? layer.props.fillColor
                                      : '#2CFFFFFF',
                                },
                              },
                              'Mostrar fondo del botón'
                            )
                          }
                          className={`py-1 px-1.5 rounded-[6px] text-[10px] font-medium transition-colors ${
                            !appCaps.isButtonIconOnly
                              ? 'bg-[var(--studio-accent)] text-white'
                              : 'text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)]'
                          }`}
                        >
                          Con círculo / fondo
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateLayer(
                              layer.id,
                              {
                                filters: {
                                  ...layer.filters,
                                  glassFrost: 0,
                                  dropShadow: false,
                                },
                                props: {
                                  ...layer.props,
                                  fillColor: '#00000000',
                                  strokeWidth: 0,
                                  gradientColors: undefined,
                                },
                              },
                              'Solo icono (sin fondo)'
                            )
                          }
                          className={`py-1 px-1.5 rounded-[6px] text-[10px] font-medium transition-colors ${
                            appCaps.isButtonIconOnly
                              ? 'bg-[var(--studio-accent)] text-white'
                              : 'text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)]'
                          }`}
                        >
                          Solo icono (sin fondo)
                        </button>
                      </div>
                    </div>
                  )}

                  {appCaps.supportsFill && (() => {
                    const canGradientLayer =
                      layer.type === 'box' ||
                      layer.type === 'blur' ||
                      layer.type === 'path' ||
                      (layer.type === 'button' && !appCaps.isButtonIconOnly) ||
                      (layer.type === 'shape' && (layer.props.shapeKind || 'rect') !== 'line');
                    const isGradientActive =
                      canGradientLayer &&
                      Boolean(layer.props.gradientColors && layer.props.gradientColors.length >= 2);
                    return (
                      <div className="space-y-2">
                        {canGradientLayer && (
                          <div className="space-y-1.5">
                            <div className="grid grid-cols-2 gap-1 p-0.5 rounded bg-[var(--studio-bg)] border border-[var(--studio-hairline)]">
                              <button
                                type="button"
                                onClick={() =>
                                  updateProps(
                                    { gradientColors: undefined, gradientDir: undefined },
                                    'Relleno sólido'
                                  )
                                }
                                className={`py-1 px-1.5 rounded-[6px] text-[10px] font-medium transition-colors ${
                                  !isGradientActive
                                    ? 'bg-[var(--studio-accent)] text-white'
                                    : 'text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)]'
                                }`}
                              >
                                Color sólido
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  updateProps(
                                    {
                                      gradientColors:
                                        layer.props.gradientColors && layer.props.gradientColors.length >= 2
                                          ? layer.props.gradientColors
                                          : layer.type === 'path'
                                          ? [...PRISM_RAINBOW_COLORS]
                                          : [
                                              layer.props.fillColor && layer.props.fillColor !== 'none'
                                                ? layer.props.fillColor
                                                : '#4438BDF8',
                                              '#22A855F7',
                                            ],
                                      gradientDir:
                                        layer.type === 'path'
                                          ? 'horizontal'
                                          : layer.props.gradientDir || 'vertical',
                                    },
                                    'Activar degradado'
                                  )
                                }
                                className={`py-1 px-1.5 rounded-[6px] text-[10px] font-medium transition-colors ${
                                  isGradientActive
                                    ? 'bg-[var(--studio-accent)] text-white'
                                    : 'text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)]'
                                }`}
                              >
                                Degradado
                              </button>
                            </div>
                            {layer.type === 'path' && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateProps(
                                    {
                                      gradientColors: [...PRISM_RAINBOW_COLORS],
                                      gradientDir: 'horizontal',
                                    },
                                    'Arcoíris Prisma en trazado'
                                  )
                                }
                                className="w-full py-1 px-2 rounded-[6px] bg-[var(--studio-bg)] hover:bg-[var(--studio-deep)] border border-[var(--studio-hairline)] text-[10px] text-[var(--studio-text)] flex items-center justify-between gap-2"
                              >
                                <span className="flex items-center gap-1.5 font-medium">
                                  <Sparkles className="w-3 h-3 text-[#FFBF6B]" />
                                  <span>Arcoíris Prisma (colors[])</span>
                                </span>
                                <span
                                  className="w-12 h-2 rounded-full"
                                  style={{
                                    background:
                                      'linear-gradient(90deg, #FA6160 0%, #FFBF6B 35%, #73E0CC 68%, #3885ED 100%)',
                                  }}
                                />
                              </button>
                            )}
                          </div>
                        )}

                        {isGradientActive ? (
                          <VisualGradientEditor
                            compact
                            title="Degradado (colors)"
                            colors={layer.props.gradientColors!}
                            direction={
                              (layer.type === 'path'
                                ? 'horizontal'
                                : layer.props.gradientDir || 'vertical') as MochyGradientDirection
                            }
                            supportsDirection={
                              layer.type === 'box' ||
                              layer.type === 'button' ||
                              (layer.type === 'shape' &&
                                (layer.props.strokeWidth ?? 0) > 0 &&
                                Boolean(layer.props.strokeColor) &&
                                (layer.props.shapeKind || 'rect') !== 'line')
                            }
                            directionHint={
                              layer.type === 'path'
                                ? 'Degradado horizontal multicolor (colors[]) en trazado path'
                                : layer.type === 'blur'
                                ? 'Lineal Vertical (tinte sobre blur)'
                                : layer.type === 'shape' &&
                                  !((layer.props.strokeWidth ?? 0) > 0 && Boolean(layer.props.strokeColor))
                                ? 'Lineal Vertical en forma nativa (añade borde para usar dirección)'
                                : undefined
                            }
                            minColors={2}
                            maxColors={layer.type === 'path' ? 8 : 6}
                            allowTokens
                            onChangeColors={(nextColors) =>
                              updateProps({ gradientColors: nextColors }, 'Colores degradado')
                            }
                            onChangeDirection={(nextDir) =>
                              updateProps({ gradientDir: nextDir }, 'Dirección degradado')
                            }
                            onReset={() =>
                              updateProps(
                                { gradientColors: undefined, gradientDir: undefined },
                                'Quitar degradado'
                              )
                            }
                          />
                        ) : (
                          <ColorField
                            label={
                              layer.type === 'shape' && (layer.props.shapeKind || 'rect') === 'line'
                                ? 'Color de la línea'
                                : 'Relleno (fill)'
                            }
                            value={layer.props.fillColor || '#22FFFFFF'}
                            onChange={(c) => updateProps({ fillColor: c }, 'Color relleno')}
                            fallback="#FFFFFF"
                            allowAlpha
                            allowTokens
                            allowNone
                          />
                        )}
                      </div>
                    );
                  })()}

                  {((layer.type === 'button' &&
                    ((layer.props.buttonKind || (layer.props.buttonImage ? 'image' : 'icon')) !== 'image' ||
                      Boolean(layer.props.buttonImageTint) ||
                      Boolean(layer.props.text?.trim()))) ||
                    layer.type === 'bottomBar') && (
                    <ColorField
                      label="Color icono/texto"
                      value={layer.props.color || 'ink'}
                      onChange={(c) => updateProps({ color: c }, 'Color iconos')}
                      fallback="#FFFFFF"
                      allowAlpha
                      allowTokens
                    />
                  )}

                  {appCaps.supportsStroke && schema.appearanceFields.stroke && (
                    <>
                      <ColorField
                        label="Borde (strokeColor)"
                        value={layer.props.strokeColor || '#38FFFFFF'}
                        onChange={(c) => updateProps({ strokeColor: c }, 'Color borde')}
                        fallback="#FFFFFF"
                        allowAlpha
                        allowTokens
                        allowNone
                      />
                      <RangeNumberInput
                        label={`Grosor borde (0–${schema.appearanceFields.stroke.max})`}
                        value={layer.props.strokeWidth ?? 0}
                        min={0.5}
                        max={schema.appearanceFields.stroke.max}
                        step={0.5}
                        unit="dp"
                        allowZero
                        defaultValue={0}
                        showSlider
                        onChange={(val) => updateProps({ strokeWidth: val }, 'Grosor borde')}
                      />
                    </>
                  )}

                  {layer.type === 'button' && appCaps.isButtonIconOnly && (
                    <p className="text-[10px] text-[var(--studio-text-muted)] leading-snug">
                      Modo solo icono: tamaño 24–96 dp sin caja trasera. Cambia a <strong>Con círculo / fondo</strong> si quieres esquinas, borde, degradado, cristal o sombra.
                    </p>
                  )}
                </div>
              )}

              {layer.type === 'box' && (
                <div className="pt-1 border-t border-[var(--studio-hairline)] space-y-1.5">
                  <div className="text-[10px] font-medium text-[var(--studio-text-muted)]">
                    Acción al tocar la caja (opcional)
                  </div>
                  <CallerSelector
                    value={layer.props}
                    context={viewContext}
                    project={project}
                    compact
                    allowClear
                    onChange={(nextCaller) => updateProps(nextCaller, 'Caller en caja')}
                  />
                </div>
              )}
            </AccordionSection>

            {/* Contenido (se abre primero al seleccionar un elemento) */}
            <AccordionSection title="3. Contenido" defaultOpen={true}>
              <LayerTemplatesAndInheritance
                layer={layer}
                project={project}
                onUpdateLayer={onUpdateLayer}
              />
              {(layer.type === 'row' ||
                layer.type === 'column' ||
                layer.type === 'stack' ||
                layer.type === 'box' ||
                layer.type === 'scroll') && (
                <div className="space-y-2.5">
                  <div className="text-[11px] font-medium text-[var(--studio-text-secondary)]">
                    Contenedor Compose ({layer.type})
                  </div>
                  {layer.type === 'scroll' && onFixDiagnostic && (
                    <div className="p-2.5 rounded bg-[#2f81f7]/15 border border-[#2680eb]/50 space-y-2">
                      <p className="text-[11px] text-[#CBE2FF] leading-relaxed">
                        Esta capa está suelta sin capas dentro, y Mochy descarta un scroll vacío. Conviértela en carpeta Scroll para meterle capas y probar el desplazamiento.
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          onFixDiagnostic({
                            id: `convert-scroll-${layer.id}`,
                            layerId: layer.id,
                            path: layer.name,
                            severity: 'warning',
                            code: 'EMPTY_SCROLL_LEAF',
                            message: 'Convertir en carpeta Scroll',
                            fixCode: 'CONVERT_SCROLL_TO_GROUP',
                            fixLabel: 'Convertir en carpeta Scroll',
                          })
                        }
                        className="w-full py-1.5 px-2.5 rounded-[6px] bg-[var(--studio-accent)] hover:bg-[#368EF4] text-white text-[11px] font-medium"
                      >
                        Convertir en carpeta Scroll
                      </button>
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-2">
                    {layer.type !== 'stack' && (
                      <RangeNumberInput
                        label="Gap"
                        value={layer.props.layoutGap ?? 8}
                        min={0}
                        max={80}
                        unit="dp"
                        defaultValue={8}
                        showSlider
                        inputWidthClass="w-12"
                        onChange={(val) => updateProps({ layoutGap: val }, 'Gap contenedor')}
                      />
                    )}
                    {layer.type === 'box' && (
                      <RangeNumberInput
                        label="Padding"
                        value={layer.props.layoutPadding ?? 12}
                        min={0}
                        max={80}
                        unit="dp"
                        defaultValue={12}
                        showSlider
                        inputWidthClass="w-12"
                        onChange={(val) => updateProps({ layoutPadding: val }, 'Padding contenedor')}
                      />
                    )}
                  </div>
                  {layer.type === 'stack' && (
                    <label className="block">
                      <span className="text-[11px] text-[var(--studio-text-muted)]">Alineación (align)</span>
                      <select
                        value={layer.props.layoutAlign || 'center'}
                        onChange={(e) =>
                          updateProps(
                            { layoutAlign: e.target.value as 'start' | 'center' | 'end' },
                            'Alineación contenedor'
                          )
                        }
                        className="mt-1 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded px-2 py-1"
                      >
                        <option value="start">Inicio (start)</option>
                        <option value="center">Centro (center)</option>
                        <option value="end">Fin (end)</option>
                      </select>
                    </label>
                  )}
                </div>
              )}

              {layer.type === 'shape' && (() => {
                const sKind = layer.props.shapeKind || 'rect';
                const minSide = Math.max(8, Math.round(Math.min(layer.width, layer.height)));
                return (
                <div className="space-y-2">
                  <label className="block">
                    <span className="text-[11px] text-[var(--studio-text-muted)]">Geometría (shape)</span>
                    <select
                      value={sKind}
                      onChange={(e) => {
                        const nextKind = e.target.value as 'rect' | 'circle' | 'pill' | 'line';
                        if (nextKind === 'line') {
                          onUpdateLayer(
                            layer.id,
                            {
                              height: Math.min(8, Math.max(2, Math.round(layer.height))),
                              props: { ...layer.props, shapeKind: nextKind, strokeWidth: 0 },
                            },
                            'Tipo de forma: línea'
                          );
                        } else {
                          updateProps({ shapeKind: nextKind }, 'Tipo de forma');
                        }
                      }}
                      className="mt-1 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded px-2 py-1"
                    >
                      <option value="rect">Rectángulo (rect)</option>
                      <option value="circle">Círculo / Elipse (circle)</option>
                      <option value="pill">Píldora (pill)</option>
                      <option value="line">Línea (line)</option>
                    </select>
                  </label>

                  {sKind === 'circle' && Math.abs(layer.width - layer.height) > 2 && (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateLayer(
                          layer.id,
                          { width: minSide, height: minSide },
                          'Hacer círculo perfecto 1:1'
                        )
                      }
                      className="w-full py-1 px-2 rounded-[6px] bg-[#2680eb]/20 hover:bg-[#2f81f7]/35 border border-[#2680eb]/50 text-[10.5px] text-sky-800 dark:text-sky-200"
                    >
                      Hacer círculo 1:1 ({minSide}×{minSide} dp)
                    </button>
                  )}
                  {sKind === 'pill' && (
                    <div className="text-[10px] text-[var(--studio-text-muted)]">
                      Bordes tipo cápsula automáticos según el lado menor.
                    </div>
                  )}
                  {sKind === 'line' && (
                    <div className="text-[10px] text-[var(--studio-text-muted)]">
                      Ajusta el grosor arriba en Posición ({Math.round(layer.height)} dp) y el color en Apariencia.
                    </div>
                  )}
                </div>
                );
              })()}

              {layer.type === 'box' && (
                <div className="text-[11px] text-[var(--studio-text-muted)]">
                  Panel contenedor (box) para agrupar capas, aplicar relleno o borde arriba en Apariencia, o cristal en Efectos.
                </div>
              )}

              {layer.type === 'raster' && (() => {
                const dynamicCoverTokens = [
                  { token: '{cover}', label: 'Portada actual ({cover})' },
                  { token: '{prevCover}', label: 'Canción anterior ({prevCover})' },
                  { token: '{nextCover}', label: 'Siguiente canción ({nextCover})' },
                  { token: '{next2Cover}', label: '2.ª siguiente ({next2Cover})' },
                ];
                const zipAssetKeys = Object.keys(project?.zipAssets || {}).filter((k) =>
                  /\.(png|jpe?g|webp|gif)$/i.test(k)
                );
                const isDynamicToken = Boolean(
                  layer.assetFilename && /^\{[a-zA-Z0-9_]+\}$/.test(layer.assetFilename.trim())
                );
                return (
                  <div className="space-y-2.5">
                    <div className="text-[11px] text-[var(--studio-text-muted)]">
                      Imagen o animación (.png, .jpg, .webp, .gif) o portada dinámica de la cola: máx. 3 espacios en Mochy (<code>{'{prevCover}'}</code>, <code>{'{nextCover}'}</code>, <code>{'{next2Cover}'}</code>). Mochy no reproduce .webm ni video local.
                    </div>
                    {(Boolean(layer.rasterDataUrl && /^data:video\//i.test(layer.rasterDataUrl)) ||
                      /\.(webm|mp4|mov|avi)$/i.test(layer.assetFilename || '')) && (
                      <div className="p-2 rounded bg-rose-50 dark:bg-rose-950/60 border border-rose-500/50 text-[10px] text-rose-800 dark:text-rose-200">
                        Esta capa contiene un video (.webm/.mp4) no compatible con Mochy. Reemplázala por un .webp animado o .gif (o elimínala antes de exportar).
                      </div>
                    )}
                    <div className="space-y-1">
                      <span className="text-[11px] text-[var(--studio-text-muted)]">Origen dinámico / Asset ZIP</span>
                      <div className="grid grid-cols-2 gap-1">
                        {dynamicCoverTokens.map((item) => {
                          const active = layer.assetFilename?.trim() === item.token;
                          return (
                            <button
                              key={item.token}
                              type="button"
                              onClick={() =>
                                onUpdateLayer(
                                  layer.id,
                                  {
                                    assetFilename: item.token,
                                    exportAsAsset: false,
                                    props: {
                                      ...layer.props,
                                      coverFit: layer.props.coverFit || 'crop',
                                    },
                                  },
                                  `Vincular a ${item.token}`
                                )
                              }
                              className={`px-1.5 py-1 rounded text-[10px] font-mono border text-left truncate transition-colors ${
                                active
                                  ? 'bg-[var(--studio-accent)] border-[#4BA0FF] text-white'
                                  : 'bg-[var(--studio-bg)] border-[var(--studio-hairline-strong)] text-[var(--studio-text-secondary)] hover:bg-[var(--studio-card)]'
                              }`}
                              title={item.label}
                            >
                              {item.token}
                            </button>
                          );
                        })}
                      </div>
                      {zipAssetKeys.length > 0 && (
                        <select
                          value={isDynamicToken ? '' : layer.assetFilename || ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (!val) return;
                            onUpdateLayer(
                              layer.id,
                              {
                                assetFilename: val,
                                rasterDataUrl: project?.zipAssets?.[val] || layer.rasterDataUrl,
                                exportAsAsset: true,
                              },
                              'Seleccionar imagen del ZIP'
                            );
                          }}
                          className="w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded px-2 py-1 text-[11px] font-mono"
                        >
                          <option value="">
                            {isDynamicToken
                              ? `Usando token dinámico (${layer.assetFilename})`
                              : 'Elegir archivo de imagen del paquete...'}
                          </option>
                          {zipAssetKeys.map((k) => (
                            <option key={k} value={k}>
                              {k}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                    <label className="block">
                      <span className="text-[11px] text-[var(--studio-text-muted)]">Encaje (fit)</span>
                      <select
                        value={layer.props.coverFit || 'fit'}
                        onChange={(e) =>
                          updateProps({ coverFit: e.target.value as 'crop' | 'fit' }, 'Encaje imagen')
                        }
                        className="mt-1 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded px-2 py-1"
                      >
                        <option value="fit">Ajustar completo (fit)</option>
                        <option value="crop">Recortar para llenar (crop)</option>
                      </select>
                    </label>
                    <ColorField
                      label="Tinte opcional (tint)"
                      value={layer.props.color || 'none'}
                      onChange={(c) =>
                        updateProps({ color: !c || c === 'none' ? undefined : c }, 'Tinte imagen')
                      }
                      fallback="#FFFFFF"
                      allowAlpha
                      allowTokens
                      allowNone
                    />
                  </div>
                );
              })()}

              {layer.type === 'shader' && (
                <div className="space-y-2">
                  <div className="text-[11px] font-medium text-[var(--studio-text-secondary)]">Shader AGSL de Bloque</div>
                  <div className="flex flex-wrap gap-1">
                    {COMMUNITY_AGSL_PRESETS.map((preset) => {
                      const activePreset = layer.props.shaderFile === preset.filename;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          title={preset.description}
                          onClick={() =>
                            updateProps(
                              { shaderCode: preset.code, shaderFile: preset.filename },
                              `Shader ${preset.label}`
                            )
                          }
                          className={`px-2 py-0.5 rounded-[6px] border text-[10px] transition-colors ${
                            activePreset
                              ? 'bg-[var(--studio-accent)] border-[#2680eb] text-white font-medium'
                              : 'bg-[var(--studio-bg)] hover:bg-[var(--studio-raised)] border-[var(--studio-hairline-strong)] text-[var(--studio-text)]'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                  {(layer.props.shaderFile?.includes('prism_seek') ||
                    layer.props.shaderCode?.includes('curveAt(')) &&
                    onAddTouchHitboxForShader && (
                      <button
                        type="button"
                        onClick={() => onAddTouchHitboxForShader(layer.id)}
                        className="w-full py-1 px-2 rounded-[6px] bg-[var(--studio-bg)] hover:bg-[var(--studio-deep)] border border-[var(--studio-hairline-strong)] text-[10px] text-[var(--studio-text)] flex items-center justify-center gap-1.5"
                        title="Añade opcionalmente una barra progress invisible encima para poder arrastrar el progreso con el dedo"
                      >
                        <Plus className="w-3 h-3 text-[var(--studio-text-muted)]" />
                        <span>Añadir área táctil Seekbar (progress invisible)</span>
                      </button>
                    )}
                  {isPrismDomeShader(layer.props.shaderFile, layer.props.shaderCode) && (
                    <PrismDomeCustomizer
                      compact
                      config={parsePrismDomeConfig(layer.props.shaderCode)}
                      onChange={(nextCfg) =>
                        updateProps(
                          {
                            shaderFile: layer.props.shaderFile || 'shaders/prism_dome.agsl',
                            shaderCode: generatePrismDomeAgsl(nextCfg),
                          },
                          'Personalizar Domo Prisma'
                        )
                      }
                    />
                  )}
                  <AgslCodeEditor
                    compact
                    value={layer.props.shaderCode || ''}
                    onChange={(nextCode) => updateProps({ shaderCode: nextCode }, 'Código shader bloque')}
                    filename={layer.props.shaderFile || 'shaders/meter.agsl'}
                    ariaLabel="Código shader de bloque"
                  />
                </div>
              )}

            {/* Text / Title / Artist / Album / Time */}
            {(layer.type === 'text' ||
              layer.type === 'title' ||
              layer.type === 'artist' ||
              layer.type === 'album' ||
              layer.type === 'time') && (() => {
              const previewRaw =
                layer.type === 'title'
                  ? '{title}'
                  : layer.type === 'artist'
                  ? '{artist}'
                  : layer.type === 'album'
                  ? '{album}'
                  : layer.type === 'time'
                  ? layer.props.timeShow === 'remaining'
                    ? '-2:14'
                    : layer.props.timeShow === 'length'
                    ? '3:32'
                    : '1:18'
                  : layer.props.text || 'Texto personalizado';
              const resolvedPreviewText = previewRaw
                .replace(/\{title\}/g, simTrack.title)
                .replace(/\{artist\}/g, simTrack.artist)
                .replace(/\{album\}/g, simTrack.album)
                .replace(/\{next\}/g, DEMO_TRACKS[1]?.title || simTrack.title)
                .replace(/\{queueTitle\}/g, 'Studio Mix')
                .replace(/\{line\}/g, simTrack.lyrics[0]?.text || 'Hold the signal till the stars collide')
                .replace(/\{nextLine\}/g, simTrack.lyrics[1]?.text || 'Every frequency aligns in time')
                .replace(/\{elapsed\}/g, '1:18')
                .replace(/\{remaining\}/g, '-2:14')
                .replace(/\{length\}/g, '3:32')
                .replace(/\{codec\}/g, simTrack.codec)
                .replace(/\{khz\}/g, simTrack.khz)
                .replace(/\{kbps\}/g, simTrack.kbps)
                .replace(/\{bits\}/g, simTrack.bits)
                .replace(/\{size\}/g, simTrack.sizeMb)
                .replace(/\{quality\}/g, simTrack.codec === 'OPUS' ? 'Lossy' : 'Lossless')
                .replace(/\{device\}/g, 'Studio DAC')
                .replace(/\{volume\}/g, '84')
                .replace(/\{about\}/g, simTrack.about);
              const resolvedPreviewColor = project
                ? resolveMochyColor(layer.props.color || 'ink', project, simTrack)
                : '#FFFFFF';
              const isArtistActionEnabled =
                layer.type === 'artist' &&
                layer.props.callerType === 'action' &&
                layer.props.action === 'artist';
              const layerTypeDisplay =
                layer.type === 'title'
                  ? 'Título'
                  : layer.type === 'artist'
                  ? 'Artista'
                  : layer.type === 'album'
                  ? 'Álbum'
                  : layer.type === 'time'
                  ? 'Tiempo'
                  : 'Texto';

              return (
                <div className="space-y-2.5 pt-2 border-t border-[var(--studio-hairline)]">
                  <div className="text-[11px] font-medium text-[var(--studio-text-secondary)]">Tipografía Mochy</div>

                  {layer.type === 'artist' && (
                    <div className="p-2 rounded-[8px] bg-[#22252D] border border-[#343B48] space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-medium text-[var(--studio-text)]">
                          Acción al tocar el artista
                        </span>
                        <span className="text-[9px] font-mono text-sky-700 dark:text-sky-300">
                          {isArtistActionEnabled ? 'action: "artist"' : 'Solo texto'}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            updateProps(
                              { callerType: undefined, action: undefined },
                              'Artista solo texto'
                            )
                          }
                          className={`px-2 py-1.5 rounded-[6px] text-[10.5px] border transition-colors ${
                            !isArtistActionEnabled
                              ? 'bg-[var(--studio-accent)] border-[#2680eb] text-white font-medium'
                              : 'bg-[var(--studio-bg)] border-[var(--studio-hairline)] text-[var(--studio-text-secondary)] hover:bg-[var(--studio-hover)]'
                          }`}
                        >
                          Solo texto (sin acción)
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateProps(
                              { callerType: 'action', action: 'artist' },
                              'Activar ir al artista'
                            )
                          }
                          className={`px-2 py-1.5 rounded-[6px] text-[10.5px] border transition-colors ${
                            isArtistActionEnabled
                              ? 'bg-[var(--studio-accent)] border-[#2680eb] text-white font-medium'
                              : 'bg-[var(--studio-bg)] border-[var(--studio-hairline)] text-[var(--studio-text-secondary)] hover:bg-[var(--studio-hover)]'
                          }`}
                        >
                          Ir a ver el artista
                        </button>
                      </div>
                      <div className="text-[9.5px] text-[var(--studio-text-muted)] leading-snug">
                        Según la documentación Mochy, el texto de artista solo admite mostrar el nombre o abrir la vista del artista (envuelto automáticamente en <code className="text-sky-700 dark:text-sky-300">box.action: &quot;artist&quot;</code>).
                      </div>
                    </div>
                  )}

                  <FontPickerControl
                    project={project}
                    onUpdateProject={onUpdateProject}
                    resolvedPreviewText={resolvedPreviewText}
                    layerTypeLabel={layerTypeDisplay}
                    fontSize={layer.props.fontSize || 18}
                    fontWeight={layer.props.fontWeight || 'bold'}
                    color={resolvedPreviewColor}
                    align={layer.props.align || 'center'}
                    upper={Boolean(layer.props.upper)}
                    letterSpacing={layer.props.letterSpacing}
                    lines={layer.props.lines ?? 1}
                    hoveredFontCssFamily={hoveredFontCssFamily}
                    onHoverFontChange={onHoverFontChange}
                  />

                  {layer.type === 'text' && (
                    <>
                      <textarea
                        rows={2}
                        maxLength={200}
                        value={layer.props.text || ''}
                        onChange={(e) => updateProps({ text: e.target.value }, 'Editar texto')}
                        className="w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded p-2 text-xs text-[var(--studio-text)]"
                      />
                      <div className="flex flex-wrap gap-1">
                        {MOCHY_TOKENS.map((tok) => (
                          <button
                            key={tok}
                            type="button"
                            onClick={() => updateProps({ text: `${layer.props.text || ''} ${tok}`.trim() }, 'Insertar token')}
                            className="px-1.5 py-0.5 rounded bg-[var(--studio-raised)] hover:bg-sky-500/20 text-[10px] font-mono text-sky-700 dark:text-sky-300"
                          >
                            {tok}
                          </button>
                        ))}
                      </div>
                    </>
                  )}

                {layer.type === 'time' && (
                  <label className="block">
                    <span className="text-[11px] text-[var(--studio-text-muted)]">Mostrar tiempo (show)</span>
                    <select
                      value={layer.props.timeShow || 'elapsed'}
                      onChange={(e) =>
                        updateProps({ timeShow: e.target.value as 'elapsed' | 'remaining' | 'length' }, 'Modo tiempo')
                      }
                      className="mt-1 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded px-2 py-1"
                    >
                      <option value="elapsed">Transcurrido (elapsed)</option>
                      <option value="remaining">Restante (remaining)</option>
                      <option value="length">Duración total (length)</option>
                    </select>
                  </label>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <RangeNumberInput
                    label="Tamaño"
                    value={layer.props.fontSize || 18}
                    min={8}
                    max={72}
                    unit="sp"
                    defaultValue={18}
                    showSlider
                    inputWidthClass="w-12"
                    onChange={(val) => updateProps({ fontSize: val }, 'Tamaño fuente')}
                  />
                  <label className="block">
                    <span className="text-[11px] text-[var(--studio-text-muted)]">Peso</span>
                    <select
                      value={layer.props.fontWeight || 'bold'}
                      onChange={(e) =>
                        updateProps({ fontWeight: e.target.value as LayerNode['props']['fontWeight'] }, 'Peso fuente')
                      }
                      className="mt-0.5 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded px-2 py-1"
                    >
                      <option value="thin">Thin</option>
                      <option value="light">Light</option>
                      <option value="normal">Normal</option>
                      <option value="medium">Medium</option>
                      <option value="semibold">SemiBold</option>
                      <option value="bold">Bold</option>
                      <option value="black">Black</option>
                    </select>
                  </label>
                </div>

                <div className="space-y-2.5">
                  <ColorField
                    label="Color Mochy / Personalizado"
                    value={layer.props.color || 'ink'}
                    onChange={(c) => updateProps({ color: c }, 'Color texto')}
                    fallback="#FFFFFF"
                    allowAlpha
                    allowTokens
                  />
                  <label className="block">
                    <span className="text-[11px] text-[var(--studio-text-muted)]">Alineación</span>
                    <select
                      value={layer.props.align || 'center'}
                      onChange={(e) =>
                        updateProps({ align: e.target.value as 'start' | 'center' | 'end' }, 'Alineación')
                      }
                      className="mt-1 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded px-2 py-1"
                    >
                      <option value="start">Izquierda (start)</option>
                      <option value="center">Centro (center)</option>
                      <option value="end">Derecha (end)</option>
                    </select>
                  </label>
                </div>

                {layer.type !== 'time' && (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      <RangeNumberInput
                        label="Líneas"
                        value={layer.props.lines ?? 1}
                        min={1}
                        max={4}
                        defaultValue={1}
                        showSteppers
                        inputWidthClass="w-10 text-center"
                        onChange={(val) => updateProps({ lines: val }, 'Líneas texto')}
                      />
                      <RangeNumberInput
                        label="Espacio"
                        value={layer.props.letterSpacing ?? 0}
                        min={-0.1}
                        max={1}
                        step={0.05}
                        unit="em"
                        defaultValue={0}
                        showSlider
                        inputWidthClass="w-12"
                        onChange={(val) => updateProps({ letterSpacing: val }, 'Espaciado texto')}
                      />
                    </div>

                    <label className="flex items-center gap-2 pt-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(layer.props.upper)}
                        onChange={(e) => updateProps({ upper: e.target.checked }, 'Mayúsculas')}
                      />
                      <span className="text-[var(--studio-text-secondary)]">Convertir a MAYÚSCULAS (upper)</span>
                    </label>
                  </>
                )}
              </div>
              );
            })()}

            {/* Cover */}
            {layer.type === 'cover' && (
              <div className="space-y-2.5 pt-2 border-t border-[var(--studio-hairline)]">
                <div className="text-[11px] font-medium text-[var(--studio-text-secondary)]">Opciones de Portada (cover)</div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="block">
                    <span className="text-[11px] text-[var(--studio-text-muted)]">Forma</span>
                    <select
                      value={layer.props.coverShape || 'rounded'}
                      onChange={(e) =>
                        updateProps({ coverShape: e.target.value as 'rounded' | 'circle' | 'square' }, 'Forma portada')
                      }
                      className="mt-1 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded px-2 py-1"
                    >
                      <option value="rounded">Redondeada</option>
                      <option value="circle">Circular / Vinilo</option>
                      <option value="square">Cuadrada</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="text-[11px] text-[var(--studio-text-muted)]">Proporción (aspect)</span>
                    <select
                      value={layer.props.coverAspect || '1:1'}
                      onChange={(e) =>
                        updateProps(
                          { coverAspect: e.target.value as '1:1' | '16:9' | '9:16' | '3:4' },
                          'Proporción portada'
                        )
                      }
                      className="mt-1 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded px-2 py-1"
                    >
                      <option value="1:1">1:1 Cuadrada</option>
                      <option value="16:9">16:9 Panorámica</option>
                      <option value="9:16">9:16 Vertical</option>
                      <option value="3:4">3:4 Póster</option>
                    </select>
                  </label>
                </div>

                {layer.props.coverShape === 'circle' && Math.abs(layer.width - layer.height) > 2 && (
                  <button
                    type="button"
                    onClick={() => {
                      const side = Math.max(40, Math.round(Math.min(layer.width, layer.height)));
                      onUpdateLayer(layer.id, { width: side, height: side }, 'Portada circular 1:1');
                    }}
                    className="w-full py-1 px-2 rounded-[6px] bg-[#2680eb]/20 hover:bg-[#2f81f7]/35 border border-[#2680eb]/50 text-[10.5px] text-sky-800 dark:text-sky-200"
                  >
                    Igualar a círculo perfecto ({Math.max(40, Math.round(Math.min(layer.width, layer.height)))}×
                    {Math.max(40, Math.round(Math.min(layer.width, layer.height)))} dp)
                  </button>
                )}

                <label className="block">
                  <span className="text-[11px] text-[var(--studio-text-muted)]">Encaje (fit)</span>
                  <select
                    value={layer.props.coverFit || 'crop'}
                    onChange={(e) =>
                      updateProps({ coverFit: e.target.value as 'crop' | 'fit' }, 'Encaje portada')
                    }
                    className="mt-1 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded px-2 py-1"
                  >
                    <option value="crop">Recortar (crop)</option>
                    <option value="fit">Ajustar completo (fit)</option>
                  </select>
                </label>

                {(() => {
                  const currentCoverMode = getCoverMediaModeFromProps(layer.props);
                  const legacyCustom = hasLegacyCoverMedia(layer.props);
                  const linkedCoverSetting = resolveCoverMenuSettingForLayer(layer, project);
                  const enabledMenuModes = linkedCoverSetting
                    ? getCoverSettingModes(linkedCoverSetting)
                    : [];
                  const activeMode =
                    linkedCoverSetting && isCoverMediaOptionValue(linkedCoverSetting.defaultValue)
                      ? linkedCoverSetting.defaultValue
                      : currentCoverMode;

                  const applyAtomicCoverAndSettings = (
                    propPatch: Partial<LayerNode['props']>,
                    nextSettings: MochyProject['settings'] | null,
                    historyLabel: string
                  ) => {
                    if (viewContext === 'player' && project && onUpdateProject && nextSettings) {
                      const nextLayers = project.layers.map((l) =>
                        l.id === layer.id ? { ...l, props: { ...l.props, ...propPatch } } : l
                      );
                      onUpdateProject({ layers: nextLayers, settings: nextSettings }, historyLabel);
                      return;
                    }
                    updateProps(propPatch, historyLabel);
                    if (nextSettings && onUpdateProject) {
                      onUpdateProject({ settings: nextSettings }, historyLabel);
                    }
                  };

                  const selectCoverMode = (mode: CoverMediaMode) => {
                    const patch = buildCoverMediaLayerPatch(mode);
                    const modeMeta = COVER_MEDIA_MODE_META.find((m) => m.value === mode)!;
                    if (linkedCoverSetting && project) {
                      const nextModes = enabledMenuModes.includes(mode)
                        ? enabledMenuModes
                        : ALL_COVER_MEDIA_MODES.filter(
                            (m) => m === mode || enabledMenuModes.includes(m)
                          );
                      const nextSettings = project.settings.map((s) =>
                        s.key === linkedCoverSetting.key
                          ? {
                              ...s,
                              defaultValue: mode,
                              options: nextModes.map((m) => {
                                const meta = COVER_MEDIA_MODE_META.find((x) => x.value === m)!;
                                return { value: meta.value, label: meta.label };
                              }),
                            }
                          : s
                      );
                      applyAtomicCoverAndSettings(patch, nextSettings, `Portada: ${modeMeta.label}`);
                      onChangeSimSetting?.(linkedCoverSetting.key, mode);
                      return;
                    }
                    updateProps(patch, `Portada: ${modeMeta.label}`);
                  };

                  const toggleCoverMenuExposure = (enable: boolean) => {
                    if (!project || !onUpdateProject) return;
                    if (enable) {
                      const existingCoverSetting = project.settings.find((s) => {
                        if (s.type !== 'select') return false;
                        const opts = s.options || [];
                        return opts.length > 0 && opts.every((o) => isCoverMediaOptionValue(o.value));
                      });
                      const baseMode: CoverMediaMode = currentCoverMode || 'animated';
                      if (existingCoverSetting) {
                        const propPatch: Partial<LayerNode['props']> = {
                          ...(legacyCustom ? buildCoverMediaLayerPatch(baseMode) : {}),
                          coverMenuKey: existingCoverSetting.key,
                        };
                        applyAtomicCoverAndSettings(
                          propPatch,
                          null,
                          'Activar opciones de portada en menú de la skin'
                        );
                        onChangeSimSetting?.(
                          existingCoverSetting.key,
                          isCoverMediaOptionValue(existingCoverSetting.defaultValue)
                            ? existingCoverSetting.defaultValue
                            : baseMode
                        );
                      } else {
                        const key = buildUniqueCoverModeKey(project.settings);
                        const created = buildCoverMediaSettingDef(
                          key,
                          baseMode,
                          ALL_COVER_MEDIA_MODES,
                          canAddSettingToCustomise(project.settings)
                        );
                        const propPatch: Partial<LayerNode['props']> = {
                          ...(legacyCustom ? buildCoverMediaLayerPatch(baseMode) : {}),
                          coverMenuKey: key,
                        };
                        applyAtomicCoverAndSettings(
                          propPatch,
                          [...project.settings, created],
                          'Activar opciones de portada en menú de la skin'
                        );
                        onChangeSimSetting?.(key, baseMode);
                      }
                    } else {
                      const oldKey = layer.props.coverMenuKey;
                      const otherUsesKey = project.layers.some(
                        (l) => l.id !== layer.id && l.props.coverMenuKey === oldKey
                      );
                      const nextSettings =
                        oldKey && !otherUsesKey
                          ? project.settings.filter((s) => s.key !== oldKey)
                          : null;
                      applyAtomicCoverAndSettings(
                        { coverMenuKey: undefined },
                        nextSettings,
                        'Desactivar opciones de portada en menú de la skin'
                      );
                    }
                  };

                  const toggleMenuChoiceMode = (mode: CoverMediaMode) => {
                    if (!linkedCoverSetting || !project || !onUpdateProject) return;
                    const isIncluded = enabledMenuModes.includes(mode);
                    if (isIncluded && enabledMenuModes.length <= 1) return;
                    const nextModes = isIncluded
                      ? enabledMenuModes.filter((m) => m !== mode)
                      : ALL_COVER_MEDIA_MODES.filter(
                          (m) => m === mode || enabledMenuModes.includes(m)
                        );
                    const nextDefault = nextModes.includes(
                      linkedCoverSetting.defaultValue as CoverMediaMode
                    )
                      ? (linkedCoverSetting.defaultValue as CoverMediaMode)
                      : nextModes[0];
                    const nextSettings = project.settings.map((s) =>
                      s.key === linkedCoverSetting.key
                        ? {
                            ...s,
                            defaultValue: nextDefault,
                            options: nextModes.map((m) => {
                              const meta = COVER_MEDIA_MODE_META.find((x) => x.value === m)!;
                              return { value: meta.value, label: meta.label };
                            }),
                          }
                        : s
                    );
                    applyAtomicCoverAndSettings(
                      buildCoverMediaLayerPatch(nextDefault),
                      nextSettings,
                      'Opciones de portada en menú'
                    );
                    onChangeSimSetting?.(linkedCoverSetting.key, nextDefault);
                  };

                  const hasLiveCoverBg = Boolean(
                    project?.backgrounds.some((b) => b.type === 'liveCover')
                  );
                  const hasCustomiseMenuShortcut = Boolean(
                    (project?.menuItems ?? []).some(
                      (m) => m.callerType === 'sheet' && m.sheet === 'customise'
                    )
                  );
                  const canAddCustomiseMenuShortcut =
                    Boolean(project && onUpdateProject) &&
                    !hasCustomiseMenuShortcut &&
                    (project?.menuItems?.length ?? 0) < MOCHY_LIMITS.MAX_MENU_ITEMS;

                  return (
                    <div className="p-2.5 rounded bg-[var(--studio-bg)] border border-[var(--studio-hairline)] space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-medium text-[var(--studio-text)]">
                          Modo de portada
                        </span>
                        {linkedCoverSetting && (
                          <span className="text-[10px] font-mono text-[var(--studio-accent)]">
                            Menú: ${linkedCoverSetting.key}
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-3 gap-1">
                        {(
                          [
                            { id: 'static' as const, label: 'Imagen estática', icon: ImageIcon },
                            { id: 'animated' as const, label: 'Portada animada', icon: Sparkles },
                            { id: 'video' as const, label: 'Video', icon: Video },
                          ]
                        ).map((opt) => {
                          const ModeIcon = opt.icon;
                          const isSelected = activeMode === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => selectCoverMode(opt.id)}
                              className={`flex flex-col items-center justify-center gap-1 py-1.5 px-1 rounded-[6px] border text-[10px] leading-tight text-center transition-colors ${
                                isSelected
                                  ? 'bg-[var(--studio-accent)] border-[#2680eb] text-white font-medium'
                                  : 'bg-[var(--studio-deep)] border-[var(--studio-hairline)] text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-hover)]'
                              }`}
                            >
                              <ModeIcon className="w-3.5 h-3.5 shrink-0" />
                              <span>{opt.label}</span>
                            </button>
                          );
                        })}
                      </div>

                      {hasLiveCoverBg && (activeMode === 'static' || Boolean(linkedCoverSetting)) && project && onUpdateProject && (
                        <div className="p-1.5 rounded bg-amber-50 dark:bg-amber-950/45 border border-amber-500/35 text-[10px] text-amber-800 dark:text-amber-200 space-y-1.5">
                          <div>
                            Tu fondo actual usa <strong>liveCover</strong>; en Mochy el fondo seguirá animándose detrás aunque pongas la portada en estática.
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateProject(
                                {
                                  backgrounds: project.backgrounds.map((b) =>
                                    b.type === 'liveCover' ? { ...b, type: 'blurredCover' } : b
                                  ),
                                },
                                'Cambiar fondo liveCover a portada difuminada'
                              )
                            }
                            className="px-2 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/35 text-amber-900 dark:text-amber-100 border border-amber-400/30"
                          >
                            Cambiar fondo a portada difuminada
                          </button>
                        </div>
                      )}

                      {legacyCustom && (
                        <div className="p-1.5 rounded bg-amber-50 dark:bg-amber-950/45 border border-amber-500/35 text-[10px] text-amber-800 dark:text-amber-200 flex items-center justify-between gap-2">
                          <span>
                            Esta portada importada tiene media personalizada; elige una opción arriba para simplificarla.
                          </span>
                          <button
                            type="button"
                            onClick={() => selectCoverMode('static')}
                            className="px-1.5 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/35 text-amber-900 dark:text-amber-100 shrink-0"
                          >
                            Restablecer
                          </button>
                        </div>
                      )}

                      {project && onUpdateProject && (
                        <div className="pt-2 border-t border-[var(--studio-hairline)] space-y-2">
                          <label className="flex items-start gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(linkedCoverSetting)}
                              onChange={(e) => toggleCoverMenuExposure(e.target.checked)}
                              className="mt-0.5"
                            />
                            <span className="text-[11px] text-[#DCE6F2] leading-snug">
                              Dar estas opciones en el menú de la skin
                              <span className="block text-[10px] text-[#98A4B3]">
                                Permite al usuario activar Video, Portada animada o Imagen estática desde Opciones (solo en canciones con Canvas/Video disponible en Mochy).
                              </span>
                            </span>
                          </label>

                          {linkedCoverSetting && (
                            <div className="pl-5 space-y-1.5">
                              <div className="text-[10px] text-[#98A4B3]">
                                Opciones disponibles en el menú (pulsa para activar/desactivar):
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {COVER_MEDIA_MODE_META.map((m) => {
                                  const active = enabledMenuModes.includes(m.value);
                                  const isOnlyOne = active && enabledMenuModes.length <= 1;
                                  return (
                                    <button
                                      key={m.value}
                                      type="button"
                                      disabled={isOnlyOne}
                                      onClick={() => toggleMenuChoiceMode(m.value)}
                                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] text-[10px] border transition-colors ${
                                        active
                                          ? 'bg-[#213B57] border-[#4B8FD8] text-white'
                                          : 'bg-[var(--studio-card-soft)] border-[var(--studio-hairline)] text-[var(--studio-text-muted)] hover:text-[var(--studio-text)]'
                                      } ${isOnlyOne ? 'opacity-80 cursor-not-allowed' : ''}`}
                                    >
                                      {active && <Check className="w-2.5 h-2.5 text-[var(--studio-accent)]" />}
                                      <span>{m.label}</span>
                                    </button>
                                  );
                                })}
                              </div>
                              {linkedCoverSetting.inCustomise === false && (
                                <div className="text-[10px] text-amber-700 dark:text-amber-300 leading-snug">
                                  Límite alcanzado: ya hay {MOCHY_LIMITS.MAX_CUSTOMISE_SETTINGS} ajustes en <strong>Opciones</strong> (customise). Desactiva o elimina otro ajuste en Menús → Opciones para que esta opción aparezca en Opciones de la skin.
                                </div>
                              )}
                              {canAddCustomiseMenuShortcut && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateProject(
                                      {
                                        menuItems: [
                                          ...(project.menuItems ?? []),
                                          {
                                            id: `menu-customise-${Date.now().toString(36)}`,
                                            title: 'Modo de portada',
                                            callerType: 'sheet',
                                            sheet: 'customise',
                                          },
                                        ],
                                      },
                                      'Añadir acceso a Opciones en menú'
                                    )
                                  }
                                  className="px-2 py-1 rounded-[6px] bg-[#213B57] hover:bg-[#2A4D73] border border-[#4B8FD8] text-[10px] text-white"
                                >
                                  + Añadir acceso al menú (chevron)
                                </button>
                              )}
                              {project.includeMenus === false && (
                                <div className="text-[10px] text-amber-700 dark:text-amber-300 flex items-center gap-1">
                                  <SlidersHorizontal className="w-3 h-3 shrink-0" />
                                  <span>Activa "Menús y Opciones" en la pestaña Menús para incluirlas al exportar.</span>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()}

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(layer.props.spin)}
                    onChange={(e) => updateProps({ spin: e.target.checked }, 'Giro vinilo')}
                  />
                  <span>Girar al reproducir (spin)</span>
                </label>
                {layer.props.spin && (
                  <RangeNumberInput
                    label="Velocidad de giro"
                    value={layer.props.spinSpeed ?? 1}
                    min={0.1}
                    max={4}
                    step={0.1}
                    unit="×"
                    defaultValue={1}
                    showSlider
                    onChange={(val) => updateProps({ spinSpeed: val }, 'Velocidad de giro')}
                  />
                )}

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(layer.props.coverShadow)}
                    onChange={(e) => updateProps({ coverShadow: e.target.checked }, 'Sombra portada')}
                  />
                  <span>Sombra nativa (shadow)</span>
                </label>

                <div className="p-2 rounded bg-[var(--studio-bg)] border border-[var(--studio-hairline)] flex items-center justify-between gap-2">
                  <label className="flex items-center gap-2 cursor-pointer flex-1 min-w-0">
                    {layer.props.coverFrameDataUrl ? (
                      <img
                        src={layer.props.coverFrameDataUrl}
                        alt=""
                        className="w-6 h-6 rounded object-contain bg-black/30 border border-[var(--studio-hairline)] shrink-0"
                      />
                    ) : (
                      <Upload className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                    )}
                    <span className="truncate text-[11px]">
                      {layer.props.coverFrameDataUrl ? 'Marco PNG (frame) activo' : 'Marco PNG sobre portada (frame)'}
                    </span>
                    <input
                      type="file"
                      accept="image/png,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          if (typeof reader.result === 'string') {
                            updateProps({ coverFrameDataUrl: reader.result }, 'Marco PNG de portada');
                          }
                        };
                        reader.readAsDataURL(f);
                        e.target.value = '';
                      }}
                    />
                  </label>
                  {layer.props.coverFrameDataUrl && (
                    <button
                      type="button"
                      onClick={() => updateProps({ coverFrameDataUrl: undefined }, 'Quitar marco portada')}
                      className="p-1 text-[var(--studio-text-muted)] hover:text-rose-700 dark:text-rose-300"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Strict Mochy `controls` block */}
            {layer.type === 'controls' && (
              <div className="space-y-2.5 pt-2 border-t border-[var(--studio-hairline)]">
                <div className="text-[11px] font-medium text-[var(--studio-text-secondary)]">Controles Nativos Mochy (controls)</div>
                <p className="text-[10px] text-[var(--studio-text-muted)] leading-relaxed">
                  En Mochy, <code>controls</code> solo acepta tamaño del botón central, estilo (círculos/plano) y dos colores.
                </p>

                <div className="space-y-1">
                  <span className="text-[11px] text-[var(--studio-text-muted)] block">Estilo de los controles</span>
                  <div className="grid grid-cols-2 gap-1 p-0.5 rounded bg-[var(--studio-bg)] border border-[var(--studio-hairline)]">
                    <button
                      type="button"
                      onClick={() => updateProps({ controlsStyle: 'circles' }, 'Controles con círculos')}
                      className={`py-1 rounded-[6px] text-[10px] font-medium transition-colors ${
                        (layer.props.controlsStyle || 'circles') === 'circles'
                          ? 'bg-[var(--studio-accent)] text-white'
                          : 'text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)]'
                      }`}
                    >
                      Con círculos
                    </button>
                    <button
                      type="button"
                      onClick={() => updateProps({ controlsStyle: 'plain' }, 'Solo iconos (sin fondo)')}
                      className={`py-1 rounded-[6px] text-[10px] font-medium transition-colors ${
                        layer.props.controlsStyle === 'plain'
                          ? 'bg-[var(--studio-accent)] text-white'
                          : 'text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)]'
                      }`}
                    >
                      Solo iconos (sin fondo)
                    </button>
                  </div>
                </div>

                <RangeNumberInput
                  label="Tamaño Play/Pausa"
                  value={layer.props.fontSize || 54}
                  min={28}
                  max={96}
                  unit="dp"
                  defaultValue={54}
                  showSlider
                  onChange={(val) => updateProps({ fontSize: val }, 'Tamaño controles')}
                />

                {(layer.props.controlsStyle || 'circles') === 'circles' && (
                  <ColorField
                    label="Fondo botón Play (color)"
                    value={layer.props.color || '#26FFFFFF'}
                    onChange={(c) => updateProps({ color: c }, 'Fondo controles')}
                    fallback="#FFFFFF"
                    allowAlpha
                    allowTokens
                  />
                )}
                <ColorField
                  label="Color iconos (icon)"
                  value={layer.props.iconColor || 'ink'}
                  onChange={(c) => updateProps({ iconColor: c }, 'Color iconos')}
                  fallback="#FFFFFF"
                  allowAlpha
                  allowTokens
                />

                {onAddPlayPauseButton && (
                  <button
                    type="button"
                    onClick={onAddPlayPauseButton}
                    className="w-full py-2 px-3 rounded bg-sky-500/18 hover:bg-sky-500/28 border border-sky-400/40 text-sky-800 dark:text-sky-200 font-medium text-[11px] transition-colors"
                  >
                    + Crear botón Play/Pausa con imagen dual (image / imageOn)
                  </button>
                )}
              </div>
            )}

            {/* BottomBar */}
            {layer.type === 'bottomBar' && (() => {
              const bStyle = layer.props.bottomBarStyle || 'cards';
              return (
              <div className="space-y-2.5 pt-2 border-t border-[var(--studio-hairline)]">
                <div className="text-[11px] font-medium text-[var(--studio-text-secondary)]">
                  Barra Inferior (bottomBar: Letras y Cola)
                </div>
                <label className="block">
                  <span className="text-[11px] text-[var(--studio-text-muted)]">Estilo</span>
                  <select
                    value={bStyle}
                    onChange={(e) =>
                      updateProps(
                        { bottomBarStyle: e.target.value as 'cards' | 'pills' | 'volume' },
                        'Estilo barra inferior'
                      )
                    }
                    className="mt-1 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded px-2 py-1"
                  >
                    <option value="cards">Tarjetas (cards)</option>
                    <option value="pills">Píldoras (pills)</option>
                    <option value="volume">Volumen + Letras/Cola (volume)</option>
                  </select>
                </label>

                {bStyle === 'volume' ? (
                  <p className="text-[10px] text-[var(--studio-text-muted)] leading-relaxed bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded p-2">
                    El estilo <code>volume</code> mantiene la barra nativa de volumen + botones de Mochy. Si quieres personalizar colores/fondos separados, sepáralos abajo.
                  </p>
                ) : (
                  <RangeNumberInput
                    label="Separación botones"
                    value={layer.props.gap ?? 10}
                    min={0}
                    max={40}
                    unit="dp"
                    defaultValue={10}
                    showSlider
                    onChange={(val) => updateProps({ gap: val }, 'Separación bottomBar')}
                  />
                )}

                {onSplitBottomBar && (
                  <button
                    type="button"
                    onClick={() => onSplitBottomBar(layer.id)}
                    className="w-full py-1.5 px-3 rounded-[6px] bg-[var(--studio-bg)] hover:bg-[var(--studio-hover)] border border-[var(--studio-hairline)] text-[var(--studio-text)] font-medium flex items-center justify-center gap-2 transition-colors"
                  >
                    <Split className="w-3.5 h-3.5 text-[var(--studio-text-muted)]" />
                    <span>Separar Letras y Cola en 2 botones</span>
                  </button>
                )}
              </div>
              );
            })()}

            {/* Button (All 10 callers + dual play/pause images) */}
            {layer.type === 'button' && (() => {
              const callerType = layer.props.callerType || 'action';
              const currentKind =
                layer.props.buttonKind ||
                (layer.props.buttonImage ? 'image' : layer.props.svgPathD ? 'svg' : 'icon');
              const isPlayPause = callerType === 'action' && (layer.props.action || 'like') === 'playPause';

              const handleButtonImgUpload = (
                e: React.ChangeEvent<HTMLInputElement>,
                field: 'buttonImage' | 'buttonImageOn'
              ) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                  if (typeof reader.result === 'string') {
                    updateProps({ buttonKind: 'image', [field]: reader.result }, 'Imagen de botón');
                  }
                };
                reader.readAsDataURL(file);
                e.target.value = '';
              };

              return (
                <div className="space-y-2.5 pt-2 border-t border-[var(--studio-hairline)]">
                  <div className="text-[11px] font-medium text-[var(--studio-text-secondary)]">Botón Interactivo (button)</div>

                  <CallerSelector
                    value={layer.props}
                    context={viewContext}
                    project={project}
                    onChange={(nextCaller) => updateProps(nextCaller, 'Caller botón')}
                  />

                  {/* Custom appearance: Mochy Icon vs Image vs SVG */}
                  <div className="space-y-2 pt-1">
                    <span className="text-[11px] text-[var(--studio-text-muted)] block">Apariencia del botón</span>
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
                          onClick={() => updateProps({ buttonKind: k.id }, `Apariencia botón: ${k.label}`)}
                          className={`py-1 rounded text-[10px] font-medium transition-colors ${
                            currentKind === k.id
                              ? 'bg-sky-500/25 text-sky-800 dark:text-sky-200'
                              : 'text-[var(--studio-text-muted)] hover:text-[var(--studio-text)]'
                          }`}
                        >
                          {k.label}
                        </button>
                      ))}
                    </div>

                    {currentKind === 'image' && (() => {
                      const act = callerType === 'action' ? layer.props.action || 'like' : '';
                      const showDualOnImage = true;
                      const isStatefulBtn = appCaps.isStatefulButtonCaller;
                      const imgOffLabel = isPlayPause
                        ? 'Pausa / Reposo (image)'
                        : act === 'like'
                        ? 'Sin Me Gusta (image)'
                        : isStatefulBtn
                        ? 'Desactivado (image)'
                        : 'Activa (image)';
                      const imgOnLabel = isPlayPause
                        ? 'Reproduciendo (imageOn)'
                        : act === 'like'
                        ? 'Con Me Gusta (imageOn)'
                        : isStatefulBtn
                        ? 'Activo (imageOn)'
                        : 'Pulsada (imageOn)';
                      return (
                      <div className="space-y-2">
                        <div className={`grid ${showDualOnImage ? 'grid-cols-2' : 'grid-cols-1'} gap-2`}>
                          <div className="p-2 rounded bg-[var(--studio-bg)] border border-[var(--studio-hairline)] space-y-1.5">
                            <div className="text-[10px] text-[var(--studio-text-secondary)] font-medium truncate">
                              {imgOffLabel}
                            </div>
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 rounded bg-black/35 border border-[var(--studio-hairline)] flex items-center justify-center shrink-0 overflow-hidden">
                                {layer.props.buttonImage ? (
                                  <img src={layer.props.buttonImage} alt="" className="w-6 h-6 object-contain" />
                                ) : (
                                  <Upload className="w-3.5 h-3.5 text-sky-400" />
                                )}
                              </div>
                              <div className="flex flex-col gap-1 min-w-0">
                                <label className="px-1.5 py-0.5 rounded bg-[var(--studio-deep)] hover:bg-[var(--studio-hover)] border border-[var(--studio-hairline)] cursor-pointer text-[10px] text-[var(--studio-text)] text-center">
                                  {layer.props.buttonImage ? 'Cambiar' : 'Subir'}
                                  <input
                                    type="file"
                                    accept="image/png,image/jpeg,image/webp,image/gif"
                                    onChange={(e) => handleButtonImgUpload(e, 'buttonImage')}
                                    className="hidden"
                                  />
                                </label>
                                {layer.props.buttonImage && (
                                  <button
                                    type="button"
                                    onClick={() => updateProps({ buttonImage: undefined }, 'Quitar imagen botón')}
                                    className="text-[10px] text-rose-700 dark:text-rose-300 hover:underline text-left"
                                  >
                                    Quitar
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>

                          {showDualOnImage && (
                          <div className="p-2 rounded bg-[var(--studio-bg)] border border-[var(--studio-hairline)] space-y-1.5">
                            <div className="text-[10px] text-[var(--studio-text-secondary)] font-medium truncate">
                              {imgOnLabel}
                            </div>
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 rounded bg-black/35 border border-[var(--studio-hairline)] flex items-center justify-center shrink-0 overflow-hidden">
                                {layer.props.buttonImageOn ? (
                                  <img src={layer.props.buttonImageOn} alt="" className="w-6 h-6 object-contain" />
                                ) : (
                                  <Upload className="w-3.5 h-3.5 text-[var(--studio-text-muted)]" />
                                )}
                              </div>
                              <div className="flex flex-col gap-1 min-w-0">
                                <label className="px-1.5 py-0.5 rounded bg-[var(--studio-deep)] hover:bg-[var(--studio-hover)] border border-[var(--studio-hairline)] cursor-pointer text-[10px] text-[var(--studio-text)] text-center">
                                  {layer.props.buttonImageOn ? 'Cambiar' : 'Subir'}
                                  <input
                                    type="file"
                                    accept="image/png,image/jpeg,image/webp,image/gif"
                                    onChange={(e) => handleButtonImgUpload(e, 'buttonImageOn')}
                                    className="hidden"
                                  />
                                </label>
                                {layer.props.buttonImageOn && (
                                  <button
                                    type="button"
                                    onClick={() => updateProps({ buttonImageOn: undefined }, 'Quitar imagen activa')}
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

                        {!isStatefulBtn && (
                          <div className="text-[10px] text-[var(--studio-text-muted)]">
                            Esta acción no alterna estado en Mochy; Pulsada (imageOn) es opcional.
                          </div>
                        )}

                        <label className="flex items-center gap-2 cursor-pointer text-[11px] text-[var(--studio-text-secondary)]">
                          <input
                            type="checkbox"
                            checked={Boolean(layer.props.buttonImageTint)}
                            onChange={(e) => updateProps({ buttonImageTint: e.target.checked }, 'Teñir imagen')}
                          />
                          <span>Teñir imagen con el color del icono</span>
                        </label>
                      </div>
                      );
                    })()}

                    {currentKind === 'svg' && (
                      <SvgLibraryPicker
                        svgPathD={layer.props.svgPathD}
                        svgRawCode={layer.props.svgRawCode}
                        viewBox={layer.props.viewBox}
                        svgStrokeWidth={layer.props.svgStrokeWidth}
                        onChangeSvg={(patch, lbl) =>
                          updateProps({ buttonKind: 'svg', ...patch }, lbl || 'Editar SVG botón')
                        }
                        onUseAsPng={(pngDataUrl) =>
                          updateProps(
                            { buttonKind: 'image', buttonImage: pngDataUrl },
                            'Convertir SVG a imagen PNG'
                          )
                        }
                      />
                    )}
                  </div>

                  <label className="block">
                    <span className="text-[11px] text-[var(--studio-text-muted)]">Texto del botón (vacío = solo icono)</span>
                    <input
                      type="text"
                      placeholder="ej. Letras, Cola, o vacío"
                      value={layer.props.text || ''}
                      onChange={(e) => updateProps({ text: e.target.value }, 'Texto botón')}
                      className="mt-1 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded px-2 py-1 text-xs text-[var(--studio-text)]"
                    />
                  </label>

                  {(currentKind !== 'image' ||
                    Boolean(layer.props.buttonImageTint) ||
                    Boolean(layer.props.text?.trim())) && (
                    <ColorField
                      label={
                        currentKind === 'image' && !layer.props.buttonImageTint
                          ? 'Color del texto'
                          : 'Color del icono (color)'
                      }
                      value={layer.props.color || 'ink'}
                      onChange={(c) => updateProps({ color: c }, 'Color icono botón')}
                      fallback="#FFFFFF"
                      allowAlpha
                      allowTokens
                    />
                  )}
                </div>
              );
            })()}

            {/* Path SVG block */}
            {layer.type === 'path' && (
              <div className="space-y-2.5 pt-2 border-t border-[var(--studio-hairline)]">
                <div className="text-[11px] font-medium text-[var(--studio-text-secondary)]">Trazado Vectorial SVG (path)</div>
                <SvgLibraryPicker
                  svgPathD={layer.props.svgPathD}
                  svgRawCode={layer.props.svgRawCode}
                  viewBox={layer.props.viewBox}
                  svgStrokeWidth={layer.props.strokeWidth}
                  onChangeSvg={(patch, lbl) =>
                    updateProps(
                      {
                        svgPathD: patch.svgPathD,
                        svgRawCode: patch.svgRawCode,
                        ...(patch.viewBox ? { viewBox: patch.viewBox } : {}),
                        ...(patch.svgStrokeWidth !== undefined
                          ? {
                              strokeWidth: patch.svgStrokeWidth,
                              ...(patch.svgStrokeWidth > 0 ? { fillColor: 'none' } : {}),
                            }
                          : {}),
                      },
                      lbl || 'Editar path SVG'
                    )
                  }
                />
              </div>
            )}

            {/* Blur block */}
            {layer.type === 'blur' && (
              <div className="space-y-2.5 pt-2 border-t border-[var(--studio-hairline)]">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-[var(--studio-text-secondary)]">Desenfoque Progresivo (blur)</span>
                  <AndroidBadge label="Android 12+" />
                </div>
                <label className="block">
                  <span className="text-[11px] text-[var(--studio-text-muted)]">Dirección</span>
                  <select
                    value={layer.props.blurDirection || 'topToBottom'}
                    onChange={(e) =>
                      updateProps(
                        {
                          blurDirection: e.target.value as 'uniform' | 'topToBottom' | 'bottomToTop' | 'radial',
                        },
                        'Dirección blur'
                      )
                    }
                    className="mt-1 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded px-2 py-1"
                  >
                    <option value="topToBottom">Arriba → Abajo (topToBottom)</option>
                    <option value="bottomToTop">Abajo → Arriba (bottomToTop)</option>
                    <option value="radial">Radial</option>
                    <option value="uniform">Uniforme</option>
                  </select>
                </label>
                <RangeNumberInput
                  label="Radio blur (0–60 dp)"
                  value={layer.filters.progressiveBlurRadius}
                  min={0}
                  max={60}
                  unit="dp"
                  defaultValue={28}
                  showSlider
                  onChange={(val) =>
                    updateFilter({ progressiveBlurRadius: val }, 'Radio bloque blur')
                  }
                />
                <div className="grid grid-cols-2 gap-2">
                  <RangeNumberInput
                    label="Rampa"
                    value={layer.props.blurRamp ?? 0.65}
                    min={0.1}
                    max={1}
                    step={0.05}
                    defaultValue={0.65}
                    showSlider
                    inputWidthClass="w-12"
                    onChange={(val) => updateProps({ blurRamp: val }, 'Rampa blur')}
                  />
                  <RangeNumberInput
                    label="Pasos"
                    value={layer.props.blurSteps ?? 5}
                    min={2}
                    max={8}
                    defaultValue={5}
                    showSteppers
                    inputWidthClass="w-10 text-center"
                    onChange={(val) => updateProps({ blurSteps: val }, 'Pasos blur')}
                  />
                </div>
                <ColorField
                  label="Tinte de velo (colors)"
                  value={layer.props.fillColor || '#33000000'}
                  onChange={(c) => updateProps({ fillColor: c }, 'Tinte blur')}
                  fallback="#33000000"
                  allowAlpha
                  allowNone
                />
              </div>
            )}

            {/* Visualizer */}
            {layer.type === 'visualizer' && (() => {
              const vStyle = layer.props.vizStyle || 'bars';
              const isRichViz =
                vStyle === 'gradient' ||
                vStyle === 'glow' ||
                vStyle === 'dual' ||
                vStyle === 'segments';
              const countLabel =
                vStyle === 'wave' || vStyle === 'dual'
                  ? vStyle === 'dual'
                    ? 'Frecuencia onda'
                    : 'Puntos onda'
                  : vStyle === 'dots'
                  ? 'Puntos'
                  : vStyle === 'ring'
                  ? 'Rayos anillo'
                  : vStyle === 'segments'
                  ? 'Columnas LED'
                  : 'Barras';
              const fillLabel =
                vStyle === 'wave' || vStyle === 'dual'
                  ? 'Grosor trazo'
                  : vStyle === 'dots'
                  ? 'Tamaño punto'
                  : vStyle === 'ring'
                  ? 'Grosor rayos'
                  : vStyle === 'segments'
                  ? 'Ancho celda'
                  : 'Ancho barra';
              const roundLabel =
                vStyle === 'wave' || vStyle === 'dual'
                  ? 'Trazo suavizado (round)'
                  : vStyle === 'dots'
                  ? 'Puntos circulares (si no, cuadrados)'
                  : vStyle === 'segments'
                  ? 'Celdas redondeadas (round)'
                  : 'Puntas redondeadas (round)';
              const sqSide = Math.max(48, Math.round(Math.min(layer.width, layer.height)));

              const vizStyleOptions: Array<{
                id: NonNullable<LayerNode['props']['vizStyle']>;
                label: string;
                preview: React.ReactNode;
              }> = [
                {
                  id: 'bars',
                  label: 'Barras',
                  preview: (
                    <svg viewBox="0 0 44 16" className="w-full h-3.5 overflow-visible">
                      {[6, 12, 9, 15, 11, 7, 13].map((bh, idx) => (
                        <rect
                          key={idx}
                          x={idx * 6 + 2}
                          y={16 - bh}
                          width={3.6}
                          height={bh}
                          rx={1.5}
                          fill="#38BDF8"
                        />
                      ))}
                    </svg>
                  ),
                },
                {
                  id: 'mirror',
                  label: 'Espejo',
                  preview: (
                    <svg viewBox="0 0 44 16" className="w-full h-3.5 overflow-visible">
                      {[6, 12, 8, 15, 10, 7, 12].map((bh, idx) => (
                        <rect
                          key={idx}
                          x={idx * 6 + 2}
                          y={(16 - bh) / 2}
                          width={3.6}
                          height={bh}
                          rx={1.5}
                          fill="#38BDF8"
                        />
                      ))}
                    </svg>
                  ),
                },
                {
                  id: 'wave',
                  label: 'Onda',
                  preview: (
                    <svg viewBox="0 0 48 16" className="w-full h-3.5 overflow-visible">
                      <path
                        d="M2 8 Q7 1 12 8 T22 8 T32 8 T42 8 L46 8"
                        fill="none"
                        stroke="#38BDF8"
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                    </svg>
                  ),
                },
                {
                  id: 'dots',
                  label: 'Puntos',
                  preview: (
                    <svg viewBox="0 0 44 16" className="w-full h-3.5 overflow-visible">
                      {[11, 5, 8, 3, 7, 10, 5].map((cy, idx) => (
                        <circle key={idx} cx={idx * 6 + 4} cy={cy} r={2} fill="#38BDF8" />
                      ))}
                    </svg>
                  ),
                },
                {
                  id: 'ring',
                  label: 'Anillo',
                  preview: (
                    <svg viewBox="0 0 24 16" className="w-full h-3.5 overflow-visible">
                      {Array.from({ length: 12 }).map((_, idx) => {
                        const a = (idx / 12) * Math.PI * 2;
                        const r1 = 4.2;
                        const r2 = idx % 2 === 0 ? 7.2 : 5.8;
                        return (
                          <line
                            key={idx}
                            x1={12 + Math.cos(a) * r1}
                            y1={8 + Math.sin(a) * r1}
                            x2={12 + Math.cos(a) * r2}
                            y2={8 + Math.sin(a) * r2}
                            stroke="#38BDF8"
                            strokeWidth="1.4"
                            strokeLinecap="round"
                          />
                        );
                      })}
                    </svg>
                  ),
                },
                {
                  id: 'gradient',
                  label: 'Degradado',
                  preview: (
                    <svg viewBox="0 0 44 16" className="w-full h-3.5 overflow-visible">
                      <defs>
                        <linearGradient id="vizThumbGrad" x1="0" y1="1" x2="0" y2="0">
                          <stop offset="0%" stopColor="#38BDF8" />
                          <stop offset="100%" stopColor="#EC4899" />
                        </linearGradient>
                      </defs>
                      {[7, 13, 10, 15, 11, 8, 13].map((bh, idx) => (
                        <rect
                          key={idx}
                          x={idx * 6 + 2}
                          y={16 - bh}
                          width={3.8}
                          height={bh}
                          rx={1.5}
                          fill="url(#vizThumbGrad)"
                        />
                      ))}
                    </svg>
                  ),
                },
                {
                  id: 'glow',
                  label: 'Neón Halo',
                  preview: (
                    <svg viewBox="0 0 44 16" className="w-full h-3.5 overflow-visible">
                      {[6, 12, 9, 15, 10, 7, 12].map((bh, idx) => (
                        <g key={idx}>
                          <rect
                            x={idx * 6 + 0.8}
                            y={(16 - bh) / 2 - 1}
                            width={6}
                            height={bh + 2}
                            rx={3}
                            fill="#22D3EE"
                            opacity={0.28}
                          />
                          <rect
                            x={idx * 6 + 2.2}
                            y={(16 - bh) / 2}
                            width={3.2}
                            height={bh}
                            rx={1.6}
                            fill="#E0F2FE"
                          />
                        </g>
                      ))}
                    </svg>
                  ),
                },
                {
                  id: 'dual',
                  label: 'Onda Dual',
                  preview: (
                    <svg viewBox="0 0 48 16" className="w-full h-3.5 overflow-visible">
                      <path
                        d="M2 8 Q8 2 14 8 T26 8 T38 8 L46 8"
                        fill="none"
                        stroke="#A855F7"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        opacity="0.85"
                      />
                      <path
                        d="M2 8 Q8 14 14 8 T26 8 T38 8 L46 8"
                        fill="none"
                        stroke="#38BDF8"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      />
                    </svg>
                  ),
                },
                {
                  id: 'segments',
                  label: 'LED Matriz',
                  preview: (
                    <svg viewBox="0 0 44 16" className="w-full h-3.5 overflow-visible">
                      {[2, 4, 3, 4, 3, 2, 4].map((lit, cIdx) =>
                        [0, 1, 2, 3].map((rIdx) => {
                          const on = rIdx < lit;
                          const col = !on
                            ? 'rgba(255,255,255,0.16)'
                            : rIdx === 3
                            ? '#F43F5E'
                            : '#38BDF8';
                          return (
                            <rect
                              key={`${cIdx}-${rIdx}`}
                              x={cIdx * 6 + 2}
                              y={12.5 - rIdx * 3.8}
                              width={3.8}
                              height={2.6}
                              rx={0.7}
                              fill={col}
                            />
                          );
                        })
                      )}
                    </svg>
                  ),
                },
              ];

              return (
              <div className="space-y-2.5 pt-2 border-t border-[var(--studio-hairline)]">
                <div className="flex items-center justify-between">
                  <div className="text-[11px] font-medium text-[var(--studio-text-secondary)]">Espectro de Audio (visualizer)</div>
                  <span className="text-[10px] text-[var(--studio-text-muted)]">Estilos (9)</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {vizStyleOptions.map((opt) => {
                    const active = vStyle === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateProps({ vizStyle: opt.id }, `Estilo espectro: ${opt.label}`)}
                        className={`p-1.5 rounded border text-left transition-colors ${
                          active
                            ? 'bg-[#2680eb]/20 border-[var(--studio-accent)] text-white'
                            : 'bg-[var(--studio-deep)] border-[var(--studio-hairline)] text-[var(--studio-text-secondary)] hover:border-white/25'
                        }`}
                      >
                        <div className="h-4 flex items-center justify-center px-0.5">{opt.preview}</div>
                        <div className="text-[9.5px] font-medium truncate text-center mt-0.5">
                          {opt.label}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {vStyle === 'ring' && Math.abs(layer.width - layer.height) > 2 && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateLayer(layer.id, { width: sqSide, height: sqSide }, 'Espectro anillo 1:1')
                    }
                    className="w-full py-1 px-2 rounded-[6px] bg-[#2680eb]/20 hover:bg-[#2f81f7]/35 border border-[#2680eb]/50 text-[10.5px] text-sky-800 dark:text-sky-200"
                  >
                    Hacer cuadrado 1:1 para anillo ({sqSide}×{sqSide} dp)
                  </button>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <RangeNumberInput
                    label={countLabel}
                    value={layer.props.vizCount || 24}
                    min={vStyle === 'ring' ? 12 : 4}
                    max={40}
                    defaultValue={24}
                    showSlider
                    inputWidthClass="w-11"
                    onChange={(val) => updateProps({ vizCount: val }, 'Cantidad bandas')}
                  />
                  <RangeNumberInput
                    label={fillLabel}
                    value={layer.props.vizFill ?? 0.6}
                    min={0.1}
                    max={1}
                    step={0.05}
                    defaultValue={0.6}
                    showSlider
                    inputWidthClass="w-11"
                    onChange={(val) => updateProps({ vizFill: val }, 'Grosor espectro')}
                  />
                </div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={layer.props.vizRound !== false}
                    onChange={(e) => updateProps({ vizRound: e.target.checked }, 'Puntas redondeadas')}
                  />
                  <span className="text-[var(--studio-text)]">{roundLabel}</span>
                </label>
                <ColorField
                  label="Color espectro"
                  value={layer.props.color || 'played'}
                  onChange={(c) => updateProps({ color: c }, 'Color espectro')}
                  fallback="#38BDF8"
                  allowAlpha
                  allowTokens
                />
                {isRichViz && (
                  <ColorField
                    label={
                      vStyle === 'gradient'
                        ? 'Color superior (degradado)'
                        : vStyle === 'segments'
                        ? 'Color pico LED'
                        : vStyle === 'glow'
                        ? 'Color halo neón'
                        : 'Segunda onda'
                    }
                    value={
                      layer.props.activeColor ||
                      (vStyle === 'segments'
                        ? '#F43F5E'
                        : vStyle === 'glow'
                        ? '#22D3EE'
                        : vStyle === 'gradient'
                        ? '#EC4899'
                        : '#A855F7')
                    }
                    onChange={(c) => updateProps({ activeColor: c }, 'Segundo color espectro')}
                    fallback={
                      vStyle === 'segments'
                        ? '#F43F5E'
                        : vStyle === 'glow'
                        ? '#22D3EE'
                        : vStyle === 'gradient'
                        ? '#EC4899'
                        : '#A855F7'
                    }
                    allowAlpha
                    allowTokens
                  />
                )}
                {vStyle === 'segments' && (
                  <ColorField
                    label="Color celdas apagadas"
                    value={layer.props.trackColor || '#22FFFFFF'}
                    onChange={(c) => updateProps({ trackColor: c }, 'Color celdas apagadas')}
                    fallback="#22FFFFFF"
                    allowAlpha
                    allowTokens
                  />
                )}
              </div>
              );
            })()}

            {/* Lyrics */}
            {layer.type === 'lyrics' && (() => {
              const lStyle = layer.props.lyricsStyle || 'flow';
              const minFont = lStyle === 'flow' ? 8 : 14;
              const minHeight = lStyle === 'mochy' ? 40 : lStyle === 'flow' ? 16 : 60;
              const maxHeight = lStyle === 'mochy' ? 1200 : 800;
              const isFlowOrCustom = lStyle === 'flow' || lStyle === 'custom';
              const activeTemplateId = detectActiveLyricsTemplate(layer.props);
              const hasShaderFill = Boolean(layer.props.lyricsFillShaderCode?.trim());
              const hasCustomBlur =
                (layer.props.lyricsBlur ?? 0) > 0 ||
                (layer.props.pastBlur ?? 0) > 0 ||
                (layer.props.nextBlur ?? 0) > 0;
              const advSummary = [
                lStyle,
                lStyle === 'custom' ? `${layer.props.lyricsLines ?? 3}L` : null,
                hasCustomBlur ? 'blur' : null,
                hasShaderFill ? 'AGSL' : null,
              ]
                .filter(Boolean)
                .join(' · ');

              const renderTemplatePreview = (tplId: LyricsTemplateId) => {
                switch (tplId) {
                  case 'karaoke_pro':
                    return (
                      <div className="w-full flex flex-col items-start gap-[2px] px-1">
                        <div className="w-3/5 h-[2.5px] rounded-full bg-white/20 blur-[0.4px]" />
                        <div
                          className="w-4/5 h-[3.5px] rounded-full"
                          style={{ background: 'linear-gradient(90deg, #38BDF8 65%, rgba(255,255,255,0.45) 65%)' }}
                        />
                        <div className="w-2/3 h-[2.5px] rounded-full bg-white/20 blur-[0.4px]" />
                      </div>
                    );
                  case 'prism_rainbow':
                    return (
                      <div className="w-full flex flex-col items-center gap-[2px] px-1">
                        <div className="w-1/2 h-[2px] rounded-full bg-white/20" />
                        <div
                          className="w-5/6 h-[3.5px] rounded-full"
                          style={{ background: 'linear-gradient(90deg, #FA6160, #FFBF6B, #73E0CC, #3885ED)' }}
                        />
                        <div className="w-3/5 h-[2px] rounded-full bg-white/20" />
                      </div>
                    );
                  case 'neon_lines':
                    return (
                      <div className="w-full flex flex-col items-center gap-[2px] px-1">
                        <div className="w-3/5 h-[2px] rounded-full bg-pink-400/50" />
                        <div className="w-5/6 h-[3px] rounded-full bg-cyan-400" />
                        <div className="w-2/3 h-[2px] rounded-full bg-emerald-400/55" />
                      </div>
                    );
                  case 'accent_glow':
                    return (
                      <div className="w-full flex flex-col items-start gap-[2px] px-1">
                        <div className="w-1/2 h-[2px] rounded-full bg-white/25" />
                        <div
                          className="w-4/5 h-[3.5px] rounded-full bg-sky-400"
                          style={{ boxShadow: '0 0 6px rgba(56,189,248,0.65)' }}
                        />
                        <div className="w-3/5 h-[2px] rounded-full bg-white/20" />
                      </div>
                    );
                  case 'flow_smooth':
                    return (
                      <div className="w-full flex flex-col items-center gap-[2px] px-1">
                        <div className="w-1/2 h-[2px] rounded-full bg-white/20" />
                        <div className="w-3/4 h-[3px] rounded-full bg-white/90" />
                        <div className="w-2/3 h-[2px] rounded-full bg-white/20" />
                      </div>
                    );
                  case 'terminal_prefix':
                    return (
                      <div className="w-full flex flex-col items-start gap-[1.5px] px-1 font-mono text-[7px] leading-none">
                        <span className="text-emerald-400/45 truncate">...</span>
                        <span className="text-emerald-400 font-bold truncate">&gt; lyrics</span>
                        <span className="text-emerald-400/45 truncate">next line</span>
                      </div>
                    );
                  case 'single_subtitle':
                    return (
                      <div className="w-full flex items-center justify-center px-1">
                        <div className="w-5/6 h-[3.5px] rounded-full bg-white/90" />
                      </div>
                    );
                  case 'expressive_word':
                    return (
                      <div className="w-full flex items-center justify-center gap-1 px-1">
                        <span className="w-3 h-[3px] rounded-full bg-white/40" />
                        <span className="w-4 h-[4px] rounded-full bg-white" />
                        <span className="w-3 h-[3px] rounded-full bg-white/40" />
                      </div>
                    );
                  case 'mochy_full':
                    return (
                      <div className="w-full flex flex-col gap-[2px] px-1">
                        <div className="flex items-center gap-1">
                          <div className="w-2 h-2 rounded-[1px] bg-sky-400/80 shrink-0" />
                          <div className="w-3/5 h-[2px] rounded-full bg-[var(--studio-raised)]0" />
                        </div>
                        <div className="w-4/5 h-[2.5px] rounded-full bg-[var(--studio-raised)]5" />
                        <div className="w-2/3 h-[2px] rounded-full bg-white/30" />
                      </div>
                    );
                }
              };

              return (
                <div className="space-y-2.5 pt-2 border-t border-[var(--studio-hairline)]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-[var(--studio-text-secondary)]">Bloque de Letras (lyrics)</span>
                    <span className="text-[9.5px] font-mono px-1.5 py-0.5 rounded bg-[var(--studio-bg)] border border-[var(--studio-hairline)] text-[var(--studio-text-muted)]">
                      {lStyle}
                    </span>
                  </div>

                  {/* Plantillas personalizables (grid 3x3 como Barra de Progreso) */}
                  <div className="space-y-1.5">
                    <div className="text-[11px] text-[var(--studio-text-muted)]">Plantillas personalizables (9)</div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {LYRICS_STYLE_TEMPLATES.map((tpl) => {
                        const selected = activeTemplateId === tpl.id;
                        return (
                          <button
                            key={tpl.id}
                            type="button"
                            title={tpl.description}
                            onClick={() => {
                              const patch = buildLyricsTemplateLayerPatch(layer, tpl);
                              onUpdateLayer(layer.id, patch, `Plantilla letras: ${tpl.label}`);
                            }}
                            className={`p-1.5 rounded border text-left transition-colors ${
                              selected
                                ? 'bg-[#2680eb]/20 border-[var(--studio-accent)] text-white'
                                : 'bg-[var(--studio-deep)] border-[var(--studio-hairline)] text-[var(--studio-text-secondary)] hover:border-white/25'
                            }`}
                          >
                            <div className="h-5 flex items-center justify-center overflow-hidden">
                              {renderTemplatePreview(tpl.id)}
                            </div>
                            <div className="text-[9.5px] font-medium truncate text-center mt-0.5">
                              {tpl.label}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Opciones esenciales limpias y personalizables */}
                  {lStyle === 'mochy' ? (
                    <div className="p-2 rounded bg-[var(--studio-bg)] border border-[var(--studio-hairline)] space-y-1.5">
                      <label className="flex items-center gap-2 cursor-pointer text-[11px] text-[var(--studio-text)]">
                        <input
                          type="checkbox"
                          checked={layer.props.header !== false}
                          onChange={(e) => updateProps({ header: e.target.checked }, 'Cabecera letras')}
                        />
                        <span>Mostrar cabecera de canción (header)</span>
                      </label>
                      <div className="text-[10px] text-[var(--studio-text-muted)]">
                        Vista oficial de Mochy ({minHeight}–{maxHeight} dp).
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="grid grid-cols-2 gap-2 items-end">
                        <RangeNumberInput
                          label="Tamaño"
                          value={layer.props.fontSize || (lStyle === 'flow' ? 16 : 22)}
                          min={minFont}
                          max={60}
                          unit="sp"
                          defaultValue={lStyle === 'flow' ? 16 : 22}
                          showSlider
                          compact
                          inputWidthClass="w-11"
                          onChange={(val) => updateProps({ fontSize: val }, 'Tamaño letras')}
                        />
                        <div>
                          <div className="text-[10.5px] text-[var(--studio-text-muted)] mb-1">Alineación</div>
                          <div className="grid grid-cols-3 gap-0.5 p-0.5 rounded bg-[var(--studio-deep)] border border-[var(--studio-hairline)]">
                            {(
                              [
                                { id: 'start', label: 'Izq' },
                                { id: 'center', label: 'Centro' },
                                { id: 'end', label: 'Der' },
                              ] as const
                            ).map((al) => {
                              const active = (layer.props.align || 'center') === al.id;
                              return (
                                <button
                                  key={al.id}
                                  type="button"
                                  onClick={() => updateProps({ align: al.id }, 'Alineación letras')}
                                  className={`py-1 rounded text-[10px] font-medium transition-colors ${
                                    active
                                      ? 'bg-[var(--studio-accent)] text-white'
                                      : 'text-[var(--studio-text-muted)] hover:text-[var(--studio-text)]'
                                  }`}
                                >
                                  {al.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      <ColorField
                        compact
                        label={isFlowOrCustom ? 'Color inactivo' : 'Color de letra'}
                        value={layer.props.color || 'inkSoft'}
                        onChange={(c) => updateProps({ color: c }, 'Color letras')}
                        fallback="#FFFFFF"
                        allowAlpha
                        allowTokens
                      />

                      {isFlowOrCustom && (
                        <>
                          <ColorField
                            compact
                            label="Color línea activa"
                            value={layer.props.activeColor || 'ink'}
                            onChange={(c) => updateProps({ activeColor: c }, 'Color línea activa')}
                            fallback="#38BDF8"
                            allowAlpha
                            allowTokens
                          />
                          <ColorField
                            compact
                            label="Color cantado (sung)"
                            value={layer.props.sungColor || layer.props.activeColor || 'accent'}
                            onChange={(c) => updateProps({ sungColor: c }, 'Color cantado karaoke')}
                            fallback="#38BDF8"
                            allowAlpha
                            allowTokens
                          />
                          <div className="flex items-center gap-4 text-[11px] pt-0.5">
                            <label className="flex items-center gap-1.5 cursor-pointer text-[var(--studio-text)]">
                              <input
                                type="checkbox"
                                checked={layer.props.sweep !== false}
                                onChange={(e) => updateProps({ sweep: e.target.checked }, 'Barrido karaoke')}
                              />
                              <span>Barrido (sweep)</span>
                            </label>
                            <label className="flex items-center gap-1.5 cursor-pointer text-[var(--studio-text)]">
                              <input
                                type="checkbox"
                                checked={layer.props.edgeFade !== false}
                                onChange={(e) => updateProps({ edgeFade: e.target.checked }, 'Desvanecer bordes')}
                              />
                              <span>Desvanecer bordes</span>
                            </label>
                          </div>
                        </>
                      )}
                    </div>
                  )}

                  {/* Personalización avanzada colapsable (sin perder ningún control) */}
                  <AccordionSection
                    title="Personalización avanzada"
                    defaultOpen={false}
                    badge={advSummary}
                  >
                    <div className="space-y-2.5">
                      <label className="block">
                        <span className="text-[10.5px] text-[var(--studio-text-muted)]">Motor nativo (style)</span>
                        <select
                          value={lStyle}
                          onChange={(e) => {
                            const nextStyle = e.target.value as LayerNode['props']['lyricsStyle'];
                            const nextMinH = nextStyle === 'mochy' ? 40 : nextStyle === 'flow' ? 16 : 60;
                            onUpdateLayer(
                              layer.id,
                              {
                                height: Math.max(layer.height, nextMinH),
                                props: { ...layer.props, lyricsStyle: nextStyle },
                              },
                              'Estilo letras'
                            );
                          }}
                          className="mt-1 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline-strong)] rounded px-2 py-1 text-[11px] text-[var(--studio-text)]"
                        >
                          <option value="expressive">Expressive (animado por palabra)</option>
                          <option value="flow">Flow (línea fluida)</option>
                          <option value="custom">Custom (avanzado + shader)</option>
                          <option value="mochy">Mochy (vista completa oficial)</option>
                        </select>
                      </label>

                      {lStyle === 'flow' && (
                        <label className="block">
                          <span className="text-[10.5px] text-[var(--studio-text-muted)]">Prefijo antes de la línea (máx. 8 chars)</span>
                          <input
                            type="text"
                            maxLength={8}
                            value={layer.props.lyricsPrefix || ''}
                            onChange={(e) =>
                              updateProps({ lyricsPrefix: e.target.value.slice(0, 8) }, 'Prefijo letras')
                            }
                            placeholder="ej. > o ♪ "
                            className="mt-1 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline-strong)] rounded px-2 py-1 font-mono text-[11px] text-[var(--studio-text)]"
                          />
                        </label>
                      )}

                      {lStyle === 'custom' && (
                        <div className="grid grid-cols-3 gap-1.5">
                          <RangeNumberInput
                            compact
                            label="Líneas"
                            value={layer.props.lyricsLines ?? 3}
                            min={1}
                            max={6}
                            defaultValue={3}
                            inputWidthClass="w-9 text-center"
                            onChange={(val) => updateProps({ lyricsLines: Math.round(val) }, 'Líneas visibles')}
                          />
                          <RangeNumberInput
                            compact
                            label="Espacio"
                            value={layer.props.lyricsGap ?? 10}
                            min={0}
                            max={40}
                            unit="dp"
                            defaultValue={10}
                            inputWidthClass="w-9 text-center"
                            onChange={(val) => updateProps({ lyricsGap: Math.round(val) }, 'Espacio entre líneas')}
                          />
                          <RangeNumberInput
                            compact
                            label="Ancla"
                            value={layer.props.lyricsAnchor ?? 0.35}
                            min={0.1}
                            max={0.9}
                            step={0.05}
                            defaultValue={0.35}
                            inputWidthClass="w-10 text-center"
                            onChange={(val) => updateProps({ lyricsAnchor: val }, 'Ancla vertical letras')}
                          />
                        </div>
                      )}

                      {lStyle !== 'mochy' && (
                        <div className="space-y-1.5 pt-1 border-t border-[var(--studio-hairline)]">
                          <div className="flex items-center justify-between">
                            <span className="text-[10.5px] text-[var(--studio-text-secondary)] font-medium">Desenfoque por línea</span>
                            <AndroidBadge label="Android 12+" />
                          </div>
                          <RangeNumberInput
                            compact
                            label="Línea actual (blur)"
                            value={layer.props.lyricsBlur ?? 0}
                            min={0}
                            max={20}
                            unit="dp"
                            defaultValue={0}
                            showSlider
                            onChange={(val) => updateProps({ lyricsBlur: val }, 'Blur letras')}
                          />
                          <RangeNumberInput
                            compact
                            label="Pasadas (pastBlur)"
                            value={layer.props.pastBlur ?? 0}
                            min={0}
                            max={20}
                            unit="dp"
                            defaultValue={0}
                            showSlider
                            onChange={(val) => updateProps({ pastBlur: val }, 'Past blur letras')}
                          />
                          <RangeNumberInput
                            compact
                            label="Siguientes (nextBlur)"
                            value={layer.props.nextBlur ?? 0}
                            min={0}
                            max={20}
                            unit="dp"
                            defaultValue={0}
                            showSlider
                            onChange={(val) => updateProps({ nextBlur: val }, 'Next blur letras')}
                          />
                        </div>
                      )}

                      {lStyle === 'custom' && (
                        <div className="space-y-1.5 pt-1 border-t border-[var(--studio-hairline)]">
                          <div className="flex items-center justify-between">
                            <span className="text-[10.5px] text-[var(--studio-text-secondary)] font-medium">Shader AGSL relleno</span>
                            <AndroidBadge label="Android 13+" />
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {LYRICS_AGSL_PRESETS.map((preset) => {
                              const isSelected =
                                layer.props.lyricsFillShaderFile === preset.filename &&
                                hasShaderFill;
                              return (
                                <button
                                  key={preset.id}
                                  type="button"
                                  title={preset.description}
                                  onClick={() =>
                                    updateProps(
                                      {
                                        lyricsFillShaderCode: preset.code,
                                        lyricsFillShaderFile: preset.filename,
                                        sweep: true,
                                      },
                                      `Shader letras: ${preset.label}`
                                    )
                                  }
                                  className={`px-2 py-0.5 rounded-[6px] text-[10px] border transition-colors ${
                                    isSelected
                                      ? 'bg-[var(--studio-accent)] border-[#2680eb] text-white font-medium'
                                      : 'bg-[var(--studio-bg)] border-[var(--studio-hairline)] text-[var(--studio-text-secondary)] hover:border-[var(--studio-hairline-strong)] hover:text-[var(--studio-text)]'
                                  }`}
                                >
                                  {preset.label}
                                </button>
                              );
                            })}
                            {hasShaderFill && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateProps(
                                    {
                                      lyricsFillShaderCode: undefined,
                                      lyricsFillShaderFile: undefined,
                                    },
                                    'Quitar shader de letras'
                                  )
                                }
                                className="px-2 py-0.5 rounded-[6px] text-[10px] bg-rose-50 dark:bg-rose-950/40 border border-rose-500/40 text-rose-800 dark:text-rose-200 hover:bg-rose-900/50"
                              >
                                Quitar
                              </button>
                            )}
                          </div>
                          <AgslCodeEditor
                            compact
                            minHeightClass="min-h-[82px] max-h-[160px]"
                            value={layer.props.lyricsFillShaderCode || ''}
                            onChange={(nextCode) =>
                              updateProps(
                                {
                                  lyricsFillShaderCode: nextCode,
                                  lyricsFillShaderFile: layer.props.lyricsFillShaderFile || 'shaders/lyrics_fill.agsl',
                                },
                                'Shader relleno letras'
                              )
                            }
                            filename={layer.props.lyricsFillShaderFile || 'shaders/lyrics_fill.agsl'}
                            placeholder="// fillShader AGSL opcional..."
                            ariaLabel="Shader relleno letras"
                          />
                        </div>
                      )}

                      <div className="text-[10px] text-[var(--studio-text-muted)]">
                        Alto válido en estilo {lStyle}: {minHeight}–{maxHeight} dp.
                      </div>
                    </div>
                  </AccordionSection>
                </div>
              );
            })()}

            {/* Queue */}
            {layer.type === 'queue' && (() => {
              const qStyle = layer.props.queueStyle || 'preview';
              return (
                <div className="space-y-2.5 pt-2 border-t border-[var(--studio-hairline)]">
                  <div className="text-[11px] font-medium text-[var(--studio-text-secondary)]">Lista de Cola (queue)</div>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="block">
                      <span className="text-[11px] text-[var(--studio-text-muted)]">Estilo</span>
                      <select
                        value={qStyle}
                        onChange={(e) =>
                          updateProps({ queueStyle: e.target.value as 'preview' | 'mochy' }, 'Estilo cola')
                        }
                        className="mt-1 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded px-2 py-1"
                      >
                        <option value="preview">Preview en reproductor</option>
                        <option value="mochy">Mochy (cola completa)</option>
                      </select>
                    </label>
                    {qStyle === 'preview' ? (
                      <div className="pt-4">
                        <RangeNumberInput
                          label="Límite"
                          value={layer.props.queueLimit ?? 5}
                          min={1}
                          max={20}
                          defaultValue={5}
                          showSteppers
                          inputWidthClass="w-10 text-center"
                          onChange={(val) => updateProps({ queueLimit: val }, 'Límite cola')}
                        />
                      </div>
                    ) : (
                      <label className="flex items-center gap-1.5 cursor-pointer pt-5 text-[11px]">
                        <input
                          type="checkbox"
                          checked={layer.props.header !== false}
                          onChange={(e) => updateProps({ header: e.target.checked }, 'Cabecera cola')}
                        />
                        <span>Cabecera (header)</span>
                      </label>
                    )}
                  </div>

                  {qStyle === 'mochy' ? (
                    <div className="text-[10px] text-[var(--studio-text-muted)] p-2 rounded-[6px] bg-[var(--studio-bg)] border border-[var(--studio-hairline)]">
                      Vista completa de cola de Mochy (alto 40–800 dp). Activa <code>theme.queueTree</code> en Apariencia si deseas el modo árbol.
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-2 gap-2">
                        <RangeNumberInput
                          label="Portada"
                          value={layer.props.queueCoverSize ?? 40}
                          min={24}
                          max={72}
                          unit="dp"
                          defaultValue={40}
                          showSlider
                          inputWidthClass="w-11"
                          onChange={(val) => updateProps({ queueCoverSize: val }, 'Tamaño portada cola')}
                        />
                        <RangeNumberInput
                          label="Esquina"
                          value={layer.props.queueCorner ?? 8}
                          min={0}
                          max={36}
                          unit="dp"
                          defaultValue={8}
                          showSlider
                          inputWidthClass="w-11"
                          onChange={(val) => updateProps({ queueCorner: val }, 'Esquina portada cola')}
                        />
                        <RangeNumberInput
                          label="Gap"
                          value={layer.props.queueGap ?? 6}
                          min={0}
                          max={32}
                          unit="dp"
                          defaultValue={6}
                          showSlider
                          inputWidthClass="w-11"
                          onChange={(val) => updateProps({ queueGap: val }, 'Separación filas cola')}
                        />
                        <RangeNumberInput
                          label="Fuente"
                          value={layer.props.fontSize ?? 13}
                          min={8}
                          max={72}
                          unit="sp"
                          defaultValue={13}
                          showSlider
                          inputWidthClass="w-11"
                          onChange={(val) => updateProps({ fontSize: val }, 'Fuente cola')}
                        />
                      </div>

                      <label className="block">
                        <span className="text-[10px] text-[var(--studio-text-muted)]">Al tocar fila (tap)</span>
                        <select
                          value={layer.props.queueTap || 'play'}
                          onChange={(e) =>
                            updateProps(
                              { queueTap: e.target.value as 'play' | 'queue' | 'none' },
                              'Acción al tocar cola'
                            )
                          }
                          className="mt-0.5 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded px-1.5 py-1"
                        >
                          <option value="play">Reproducir pista (play)</option>
                          <option value="queue">Abrir cola completa (queue)</option>
                          <option value="none">Sin acción (none)</option>
                        </select>
                      </label>

                      <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={layer.props.queueNumbers !== false}
                            onChange={(e) => updateProps({ queueNumbers: e.target.checked }, 'Números cola')}
                          />
                          <span>Números</span>
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={layer.props.queueCovers !== false}
                            onChange={(e) => updateProps({ queueCovers: e.target.checked }, 'Portadas cola')}
                          />
                          <span>Portadas</span>
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={layer.props.queueTimes !== false}
                            onChange={(e) => updateProps({ queueTimes: e.target.checked }, 'Duración cola')}
                          />
                          <span>Tiempos</span>
                        </label>
                      </div>

                      <ColorField
                        label="Color títulos (color)"
                        value={layer.props.color || 'ink'}
                        onChange={(c) => updateProps({ color: c }, 'Color título cola')}
                        fallback="#FFFFFF"
                        allowAlpha
                        allowTokens
                        compact
                      />
                      <ColorField
                        label="Color artistas (artistColor)"
                        value={layer.props.queueArtistColor || 'inkSoft'}
                        onChange={(c) => updateProps({ queueArtistColor: c }, 'Color artista cola')}
                        fallback="#A1A1AA"
                        allowAlpha
                        allowTokens
                        compact
                      />
                      <label className="block">
                        <span className="text-[10px] text-[var(--studio-text-muted)]">Texto si está vacía (máx. 80 chars)</span>
                        <input
                          type="text"
                          maxLength={80}
                          value={layer.props.queueEmpty || ''}
                          onChange={(e) =>
                            updateProps({ queueEmpty: e.target.value.slice(0, 80) }, 'Texto cola vacía')
                          }
                          placeholder="Sin canciones siguientes"
                          className="mt-0.5 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded px-2 py-1 text-[11px]"
                        />
                      </label>
                    </>
                  )}
                </div>
              );
            })()}

            {/* Progress / Volume */}
            {(layer.type === 'progress' || layer.type === 'volume') && (() => {
              const isImageProgress = layer.type === 'progress' && layer.props.progressMode === 'images';
              const handleProgressImgUpload = (
                e: React.ChangeEvent<HTMLInputElement>,
                field: 'trackImageDataUrl' | 'progressImageDataUrl' | 'progressThumbImageDataUrl',
                label: string
              ) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                  if (typeof reader.result === 'string') {
                    updateProps({ progressMode: 'images', [field]: reader.result }, label);
                  }
                };
                reader.readAsDataURL(file);
                e.target.value = '';
              };

              return (
              <div className="space-y-2.5 pt-2 border-t border-[var(--studio-hairline)]">
                <div className="text-[11px] font-medium text-[var(--studio-text-secondary)]">
                  {layer.type === 'volume' ? 'Barra de Volumen (volume)' : 'Barra de Progreso (progress)'}
                </div>

                {layer.type === 'progress' && (
                  <div className="grid grid-cols-2 gap-1 p-0.5 rounded bg-[var(--studio-deep)] border border-[var(--studio-hairline)]">
                    <button
                      type="button"
                      onClick={() => updateProps({ progressMode: 'native' }, 'Barra progreso estilos')}
                      className={`py-1 rounded text-[10.5px] font-medium transition-colors ${
                        !isImageProgress
                          ? 'bg-[var(--studio-accent)] text-white'
                          : 'text-[var(--studio-text-muted)] hover:text-[var(--studio-text)]'
                      }`}
                    >
                      Estilos (9)
                    </button>
                    <button
                      type="button"
                      onClick={() => updateProps({ progressMode: 'images' }, 'Barra progreso con imágenes')}
                      className={`py-1 rounded text-[10.5px] font-medium transition-colors ${
                        isImageProgress
                          ? 'bg-[var(--studio-accent)] text-white'
                          : 'text-[var(--studio-text-muted)] hover:text-[var(--studio-text)]'
                      }`}
                    >
                      Imágenes (barra + prog.)
                    </button>
                  </div>
                )}

                {!isImageProgress ? (
                  <>
                    {layer.type === 'volume' ? (
                      <label className="block">
                        <span className="text-[11px] text-[var(--studio-text-muted)]">Estilo</span>
                        <select
                          value={layer.props.barStyle || 'pill'}
                          onChange={(e) =>
                            updateProps({ barStyle: e.target.value as 'line' | 'thick' | 'pill' }, 'Estilo barra')
                          }
                          className="mt-1 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded px-2 py-1"
                        >
                          <option value="pill">Píldora (pill)</option>
                          <option value="thick">Gruesa (thick)</option>
                          <option value="line">Línea fina (line)</option>
                        </select>
                      </label>
                    ) : (
                      (() => {
                        const activeBarStyle = layer.props.barStyle || 'pill';
                        const isRichStyle =
                          activeBarStyle === 'dot' ||
                          activeBarStyle === 'gradient' ||
                          activeBarStyle === 'glass' ||
                          activeBarStyle === 'glow' ||
                          activeBarStyle === 'segments' ||
                          activeBarStyle === 'wavy';
                        const progressStyleOptions: Array<{
                          id: NonNullable<LayerNode['props']['barStyle']>;
                          label: string;
                          preview: React.ReactNode;
                        }> = [
                          {
                            id: 'pill',
                            label: 'Píldora',
                            preview: (
                              <div className="w-full h-1.5 rounded-full bg-[var(--studio-raised)] overflow-hidden">
                                <div className="w-3/5 h-full rounded-full bg-sky-400" />
                              </div>
                            ),
                          },
                          {
                            id: 'thick',
                            label: 'Gruesa',
                            preview: (
                              <div className="w-full h-1 rounded-sm bg-[var(--studio-raised)] overflow-hidden">
                                <div className="w-3/5 h-full bg-sky-400" />
                              </div>
                            ),
                          },
                          {
                            id: 'line',
                            label: 'Línea',
                            preview: (
                              <div className="w-full h-[2px] rounded-full bg-white/20 overflow-hidden">
                                <div className="w-3/5 h-full bg-sky-400" />
                              </div>
                            ),
                          },
                          {
                            id: 'dot',
                            label: 'Con puntero',
                            preview: (
                              <div className="w-full relative flex items-center h-2.5">
                                <div className="w-full h-1 rounded-full bg-[var(--studio-raised)] overflow-hidden">
                                  <div className="w-3/5 h-full bg-sky-400" />
                                </div>
                                <div className="w-2.5 h-2.5 rounded-full bg-sky-400 border-2 border-white shadow absolute left-[56%]" />
                              </div>
                            ),
                          },
                          {
                            id: 'gradient',
                            label: 'Degradado',
                            preview: (
                              <div className="w-full h-1.5 rounded-full bg-[var(--studio-raised)] overflow-hidden">
                                <div
                                  className="w-2/3 h-full rounded-full"
                                  style={{ background: 'linear-gradient(90deg, #38BDF8, #EC4899)' }}
                                />
                              </div>
                            ),
                          },
                          {
                            id: 'glass',
                            label: 'Cristal',
                            preview: (
                              <div className="w-full h-2.5 rounded-full bg-[var(--studio-raised)] border border-white/35 p-[1.5px] flex items-center">
                                <div className="w-3/5 h-full rounded-full bg-[var(--studio-raised)]0" />
                              </div>
                            ),
                          },
                          {
                            id: 'glow',
                            label: 'Neón Halo',
                            preview: (
                              <div className="w-full relative flex items-center h-2.5">
                                <div className="w-full h-1 rounded-full bg-[var(--studio-raised)]">
                                  <div
                                    className="w-3/5 h-full rounded-full bg-cyan-400"
                                    style={{ boxShadow: '0 0 6px #22D3EE' }}
                                  />
                                </div>
                                <div
                                  className="w-2 h-2 rounded-full bg-white absolute left-[56%]"
                                  style={{ boxShadow: '0 0 5px #22D3EE' }}
                                />
                              </div>
                            ),
                          },
                          {
                            id: 'segments',
                            label: 'Segmentada',
                            preview: (
                              <div className="w-full flex items-center gap-[2px] h-2">
                                {Array.from({ length: 8 }).map((_, idx) => (
                                  <div
                                    key={idx}
                                    className={`flex-1 h-1.5 rounded-[1px] ${
                                      idx < 5 ? 'bg-sky-400' : 'bg-white/20'
                                    }`}
                                  />
                                ))}
                              </div>
                            ),
                          },
                          {
                            id: 'wavy',
                            label: 'Onda Viva',
                            preview: (
                              <svg viewBox="0 0 48 12" className="w-full h-3 overflow-visible">
                                <path
                                  d="M2 6 Q6 2 10 6 T18 6 T26 6"
                                  fill="none"
                                  stroke="#38BDF8"
                                  strokeWidth="1.8"
                                  strokeLinecap="round"
                                />
                                <line x1="26" y1="6" x2="46" y2="6" stroke="rgba(255,255,255,0.22)" strokeWidth="1.6" strokeLinecap="round" />
                                <circle cx="26" cy="6" r="2.4" fill="#38BDF8" />
                              </svg>
                            ),
                          },
                        ];

                        return (
                          <div className="space-y-2">
                            <div className="text-[11px] text-[var(--studio-text-muted)]">Estilo de barra</div>
                            <div className="grid grid-cols-3 gap-1.5">
                              {progressStyleOptions.map((opt) => {
                                const selected = activeBarStyle === opt.id;
                                return (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() => updateProps({ barStyle: opt.id }, `Estilo barra: ${opt.label}`)}
                                    className={`p-1.5 rounded border text-left transition-colors ${
                                      selected
                                        ? 'bg-[#2680eb]/20 border-[var(--studio-accent)] text-white'
                                        : 'bg-[var(--studio-deep)] border-[var(--studio-hairline)] text-[var(--studio-text-secondary)] hover:border-white/25'
                                    }`}
                                  >
                                    <div className="h-4 flex items-center justify-center px-0.5">{opt.preview}</div>
                                    <div className="text-[9.5px] font-medium truncate text-center mt-0.5">
                                      {opt.label}
                                    </div>
                                  </button>
                                );
                              })}
                            </div>

                            {isRichStyle && (
                              <div className="p-2 rounded bg-[var(--studio-bg)] border border-[var(--studio-hairline)] space-y-2">
                                <div className="grid grid-cols-2 gap-2">
                                  <RangeNumberInput
                                    label="Alto barra"
                                    value={layer.props.progressBarHeight ?? (activeBarStyle === 'glass' ? 12 : activeBarStyle === 'segments' ? 10 : activeBarStyle === 'gradient' ? 8 : 6)}
                                    min={2}
                                    max={36}
                                    unit="dp"
                                    defaultValue={6}
                                    showSlider
                                    compact
                                    inputWidthClass="w-11"
                                    onChange={(val) => updateProps({ progressBarHeight: val }, 'Alto barra progreso')}
                                  />
                                  {(activeBarStyle === 'dot' || activeBarStyle === 'glow' || activeBarStyle === 'wavy') && (
                                    <RangeNumberInput
                                      label="Tamaño puntero"
                                      value={layer.props.progressThumbSize ?? (activeBarStyle === 'wavy' ? 28 : 16)}
                                      min={10}
                                      max={48}
                                      unit="dp"
                                      defaultValue={16}
                                      showSlider
                                      compact
                                      inputWidthClass="w-11"
                                      onChange={(val) => updateProps({ progressThumbSize: val }, 'Tamaño puntero progreso')}
                                    />
                                  )}
                                </div>
                                <label className="flex items-center gap-2 cursor-pointer text-[10.5px] text-[var(--studio-text-secondary)]">
                                  <input
                                    type="checkbox"
                                    checked={layer.props.progressSeek !== false}
                                    onChange={(e) => updateProps({ progressSeek: e.target.checked }, 'Buscar al tocar barra')}
                                  />
                                  <span>Permitir tocar/arrastrar para adelantar (seek)</span>
                                </label>
                              </div>
                            )}
                          </div>
                        );
                      })()
                    )}

                    <ColorField
                      label="Color activo"
                      value={layer.props.color || 'accent'}
                      onChange={(c) => updateProps({ color: c }, 'Color progreso')}
                      fallback="#38BDF8"
                      allowAlpha
                      allowTokens
                    />
                    {layer.type === 'progress' && layer.props.barStyle === 'gradient' && (
                      <ColorField
                        label="Segundo color (degradado)"
                        value={layer.props.activeColor || '#A855F7'}
                        onChange={(c) => updateProps({ activeColor: c }, 'Segundo color degradado')}
                        fallback="#A855F7"
                        allowAlpha
                        allowTokens
                      />
                    )}
                    <ColorField
                      label="Color pista fondo"
                      value={layer.props.trackColor || 'chip'}
                      onChange={(c) => updateProps({ trackColor: c }, 'Color pista')}
                      fallback="#33FFFFFF"
                      allowAlpha
                      allowTokens
                    />
                  </>
                ) : (
                  <div className="space-y-2.5 p-2 rounded bg-[var(--studio-bg)] border border-[var(--studio-hairline)]">
                    <div className="text-[10px] text-[var(--studio-text-muted)] leading-snug">
                      Sube una imagen para la barra de fondo y otra para el progreso (se animan sincronizadas con la canción y siguen permitiendo arrastrar para adelantar).
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      {/* Track Image */}
                      <div className="p-2 rounded bg-[var(--studio-card-soft)] border border-[var(--studio-hairline)] space-y-1.5">
                        <div className="text-[10px] text-[var(--studio-text-secondary)] font-medium truncate">
                          Imagen de la barra
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded bg-black/40 border border-[var(--studio-hairline)] flex items-center justify-center shrink-0 overflow-hidden">
                            {layer.props.trackImageDataUrl ? (
                              <img src={layer.props.trackImageDataUrl} alt="" className="w-7 h-7 object-contain" />
                            ) : (
                              <Upload className="w-3.5 h-3.5 text-[var(--studio-text-muted)]" />
                            )}
                          </div>
                          <div className="flex flex-col gap-1 min-w-0">
                            <label className="px-1.5 py-0.5 rounded bg-[var(--studio-deep)] hover:bg-[var(--studio-hover)] border border-[var(--studio-hairline)] cursor-pointer text-[10px] text-[var(--studio-text)] text-center">
                              {layer.props.trackImageDataUrl ? 'Cambiar' : 'Subir'}
                              <input
                                type="file"
                                accept="image/png,image/jpeg,image/webp,image/gif"
                                onChange={(e) => handleProgressImgUpload(e, 'trackImageDataUrl', 'Imagen barra progreso')}
                                className="hidden"
                              />
                            </label>
                            {layer.props.trackImageDataUrl && (
                              <button
                                type="button"
                                onClick={() => updateProps({ trackImageDataUrl: undefined }, 'Quitar imagen barra')}
                                className="text-[10px] text-rose-700 dark:text-rose-300 hover:underline text-left"
                              >
                                Quitar
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Progress Fill Image */}
                      <div className="p-2 rounded bg-[var(--studio-card-soft)] border border-[var(--studio-hairline)] space-y-1.5">
                        <div className="text-[10px] text-[var(--studio-text-secondary)] font-medium truncate">
                          Imagen de progreso
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded bg-black/40 border border-[var(--studio-hairline)] flex items-center justify-center shrink-0 overflow-hidden">
                            {layer.props.progressImageDataUrl ? (
                              <img src={layer.props.progressImageDataUrl} alt="" className="w-7 h-7 object-contain" />
                            ) : (
                              <Upload className="w-3.5 h-3.5 text-sky-400" />
                            )}
                          </div>
                          <div className="flex flex-col gap-1 min-w-0">
                            <label className="px-1.5 py-0.5 rounded bg-[var(--studio-deep)] hover:bg-[var(--studio-hover)] border border-[var(--studio-hairline)] cursor-pointer text-[10px] text-[var(--studio-text)] text-center">
                              {layer.props.progressImageDataUrl ? 'Cambiar' : 'Subir'}
                              <input
                                type="file"
                                accept="image/png,image/jpeg,image/webp,image/gif"
                                onChange={(e) => handleProgressImgUpload(e, 'progressImageDataUrl', 'Imagen progreso relleno')}
                                className="hidden"
                              />
                            </label>
                            {layer.props.progressImageDataUrl && (
                              <button
                                type="button"
                                onClick={() => updateProps({ progressImageDataUrl: undefined }, 'Quitar imagen progreso')}
                                className="text-[10px] text-rose-700 dark:text-rose-300 hover:underline text-left"
                              >
                                Quitar
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {layer.props.progressImageDataUrl && (
                      <label className="block">
                        <span className="text-[10.5px] text-[var(--studio-text-muted)]">Comportamiento de imagen de progreso</span>
                        <select
                          value={layer.props.progressImageMode || 'scale'}
                          onChange={(e) =>
                            updateProps(
                              { progressImageMode: e.target.value as 'scale' | 'slide' },
                              'Modo imagen progreso'
                            )
                          }
                          className="mt-1 w-full bg-[var(--studio-card-soft)] border border-[var(--studio-hairline)] rounded px-2 py-1 text-[11px]"
                        >
                          <option value="scale">Crecer de izquierda a derecha (relleno)</option>
                          <option value="slide">Deslizar sobre la barra (indicador/icono)</option>
                        </select>
                      </label>
                    )}

                    {/* Optional Thumb Image */}
                    <div className="p-2 rounded bg-[var(--studio-card-soft)] border border-[var(--studio-hairline)] flex items-center justify-between gap-2">
                      <label className="flex items-center gap-2 cursor-pointer flex-1 min-w-0">
                        {layer.props.progressThumbImageDataUrl ? (
                          <img
                            src={layer.props.progressThumbImageDataUrl}
                            alt=""
                            className="w-6 h-6 rounded object-contain bg-black/40 border border-[var(--studio-hairline)] shrink-0"
                          />
                        ) : (
                          <Upload className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                        )}
                        <span className="truncate text-[10.5px] text-[var(--studio-text)]">
                          {layer.props.progressThumbImageDataUrl
                            ? 'Puntero / icono móvil activo'
                            : 'Puntero / icono opcional (thumb)'}
                        </span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif"
                          onChange={(e) => handleProgressImgUpload(e, 'progressThumbImageDataUrl', 'Puntero barra progreso')}
                          className="hidden"
                        />
                      </label>
                      {layer.props.progressThumbImageDataUrl && (
                        <button
                          type="button"
                          onClick={() => updateProps({ progressThumbImageDataUrl: undefined }, 'Quitar puntero progreso')}
                          className="p-1 text-[var(--studio-text-muted)] hover:text-rose-700 dark:text-rose-300"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <RangeNumberInput
                        label="Alto barra"
                        value={layer.props.progressBarHeight ?? 20}
                        min={8}
                        max={64}
                        unit="dp"
                        defaultValue={20}
                        showSlider
                        compact
                        inputWidthClass="w-11"
                        onChange={(val) => updateProps({ progressBarHeight: val }, 'Alto barra progreso')}
                      />
                      {(layer.props.progressThumbImageDataUrl || layer.props.progressImageMode === 'slide') && (
                        <RangeNumberInput
                          label="Tamaño puntero"
                          value={layer.props.progressThumbSize ?? 24}
                          min={12}
                          max={64}
                          unit="dp"
                          defaultValue={24}
                          showSlider
                          compact
                          inputWidthClass="w-11"
                          onChange={(val) => updateProps({ progressThumbSize: val }, 'Tamaño puntero progreso')}
                        />
                      )}
                    </div>

                    <label className="flex items-center gap-2 cursor-pointer text-[11px] text-[var(--studio-text-secondary)]">
                      <input
                        type="checkbox"
                        checked={layer.props.progressSeek !== false}
                        onChange={(e) => updateProps({ progressSeek: e.target.checked }, 'Buscar al tocar barra')}
                      />
                      <span>Permitir tocar/arrastrar para adelantar (seek)</span>
                    </label>
                  </div>
                )}

                {layer.type === 'progress' ? (
                  <label className="flex items-center gap-2 cursor-pointer text-[11px]">
                    <input
                      type="checkbox"
                      checked={layer.props.showTimes !== false}
                      onChange={(e) => updateProps({ showTimes: e.target.checked }, 'Mostrar tiempos')}
                    />
                    <span>Mostrar tiempos (times)</span>
                  </label>
                ) : (
                  <label className="flex items-center gap-2 cursor-pointer text-[11px]">
                    <input
                      type="checkbox"
                      checked={layer.props.volumeIcons !== false}
                      onChange={(e) => updateProps({ volumeIcons: e.target.checked }, 'Iconos de volumen')}
                    />
                    <span>Mostrar iconos de altavoz (icons)</span>
                  </label>
                )}
              </div>
              );
            })()}
            </AccordionSection>

            {/* 4. Interacción y condiciones */}
            <AccordionSection title="4. Interacción y Condiciones" defaultOpen={false}>
              {(() => {
                const settingWhenOptions: { value: string; label: string }[] = [];
                for (const s of project?.settings || []) {
                  if (!s.key || s.key === 'quality' || s.key === 'atmos') continue;
                  if (s.type === 'toggle') {
                    settingWhenOptions.push(
                      { value: s.key, label: `${s.key} — ${s.label} (encendido)` },
                      { value: `!${s.key}`, label: `!${s.key} — ${s.label} (apagado)` }
                    );
                  } else if (s.type === 'select' && s.options) {
                    for (const op of s.options) {
                      if (op.value) {
                        settingWhenOptions.push({
                          value: `${s.key}=${op.value}`,
                          label: `${s.key}=${op.value} — ${s.label}: ${op.label}`,
                        });
                      }
                    }
                  }
                }
                const builtInWhenValues = [
                  '',
                  '@playing',
                  '@paused',
                  '@liked',
                  '!@liked',
                  '@shuffle',
                  '!@shuffle',
                  '@repeat',
                  '!@repeat',
                  '@lyrics',
                  '!@lyrics',
                  '@landscape',
                  '!@landscape',
                  '@singing',
                  '@lossless',
                  '@dark',
                  '@light',
                  '@hasNext',
                  '!@hasNext',
                  '@hasPrev',
                  '!@hasPrev',
                  ...settingWhenOptions.map((o) => o.value),
                ];
                return (
                  <label className="block">
                    <span className="text-[11px] text-[var(--studio-text-muted)]">Condición de visibilidad (when)</span>
                    <select
                      value={builtInWhenValues.includes(layer.when) ? layer.when : '__custom__'}
                      onChange={(e) => {
                        if (e.target.value !== '__custom__') {
                          onUpdateLayer(layer.id, { when: e.target.value }, 'Condición when');
                        }
                      }}
                      className="mt-1 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded px-2 py-1 font-mono"
                    >
                      <option value="">Siempre visible</option>
                      <optgroup label="Estados de Mochy">
                        <option value="@playing">@playing — Al reproducir</option>
                        <option value="@paused">@paused — Al pausar</option>
                        <option value="@liked">@liked — Con Me gusta</option>
                        <option value="!@liked">!@liked — Sin Me gusta</option>
                        <option value="@shuffle">@shuffle — Aleatorio activo</option>
                        <option value="!@shuffle">!@shuffle — Aleatorio inactivo</option>
                        <option value="@repeat">@repeat — Repetir activo</option>
                        <option value="!@repeat">!@repeat — Repetir inactivo</option>
                        <option value="@lyrics">@lyrics — Con letras</option>
                        <option value="!@lyrics">!@lyrics — Sin letras</option>
                        <option value="@landscape">@landscape — Horizontal</option>
                        <option value="!@landscape">!@landscape — Vertical</option>
                        <option value="@singing">@singing — Cantando</option>
                        <option value="@lossless">@lossless — Hi-Res / FLAC</option>
                        <option value="@dark">@dark — Tema oscuro</option>
                        <option value="@light">@light — Tema claro</option>
                        <option value="@hasNext">@hasNext — Tiene canción siguiente</option>
                        <option value="!@hasNext">!@hasNext — Sin canción siguiente</option>
                        <option value="@hasPrev">@hasPrev — Tiene canción anterior</option>
                        <option value="!@hasPrev">!@hasPrev — Sin canción anterior</option>
                      </optgroup>
                      {settingWhenOptions.length > 0 && (
                        <optgroup label="Opciones de tu skin">
                          {settingWhenOptions.map((o) => (
                            <option key={o.value} value={o.value}>
                              {o.label}
                            </option>
                          ))}
                        </optgroup>
                      )}
                      <option value="__custom__">Expresión personalizada...</option>
                    </select>
                  </label>
                );
              })()}

              <label className="block">
                <span className="text-[10px] text-[var(--studio-text-muted)]">Expresión when directa (soporta &amp; y |)</span>
                <input
                  type="text"
                  value={layer.when}
                  onChange={(e) => onUpdateLayer(layer.id, { when: e.target.value }, 'Expresión when')}
                  placeholder="ej. @playing & @lyrics"
                  className="mt-0.5 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded px-2 py-1 font-mono text-[11px]"
                />
              </label>

              {appCaps.supportsBoxCaller && layer.type !== 'artist' && (
                <label className="block pt-1 border-t border-[var(--studio-hairline)]">
                  <span className="text-[11px] text-[var(--studio-text-muted)]">
                    Acción al tocar ({layer.type === 'box' ? 'box.action' : 'envuelve en box.action'})
                  </span>
                  <select
                    value={layer.props.callerType === 'action' ? layer.props.action || '' : ''}
                    onChange={(e) => {
                      const act = e.target.value;
                      if (!act) {
                        updateProps({ callerType: undefined, action: undefined }, 'Quitar acción al tocar');
                      } else {
                        updateProps({ callerType: 'action', action: act }, `Acción al tocar: ${act}`);
                      }
                    }}
                    className="mt-1 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded px-2 py-1 text-[11px] text-[var(--studio-text)]"
                  >
                    <option value="">Sin acción (solo visual)</option>
                    <option value="previous">Canción anterior (previous)</option>
                    <option value="next">Siguiente canción (next)</option>
                    <option value="playPause">Play / Pausa (playPause)</option>
                    <option value="like">Me gusta (like)</option>
                    <option value="shuffle">Aleatorio (shuffle)</option>
                    <option value="repeat">Repetir (repeat)</option>
                    <option value="queue">Abrir cola (queue)</option>
                    <option value="lyrics">Abrir letras (lyrics)</option>
                    <option value="menu">Menú de opciones (menu)</option>
                    <option value="artist">Ir al artista (artist)</option>
                  </select>
                </label>
              )}

              <label className="block">
                <span className="text-[11px] text-[var(--studio-text-muted)]">Parte editable (player.edit part)</span>
                <input
                  type="text"
                  placeholder="ej. cover, controls, badges"
                  value={layer.part}
                  onChange={(e) => onUpdateLayer(layer.id, { part: e.target.value }, 'Etiqueta part')}
                  className="mt-1 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded px-2 py-1 font-mono"
                />
              </label>
            </AccordionSection>
          </div>
        )}

        {/* TAB 2: EFECTOS */}
        {tab === 'effects' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-[var(--studio-text-secondary)]">
                Efectos visuales
              </span>
              <button
                type="button"
                onClick={() => onUpdateLayer(layer.id, { filters: { ...DEFAULT_FILTERS } }, 'Restablecer efectos')}
                className="flex items-center gap-1 text-[10.5px] text-sky-400 hover:text-sky-700 dark:text-sky-300 shrink-0"
              >
                <RotateCcw className="w-3 h-3" /> Restablecer
              </button>
            </div>

            {androidPreviewVersion !== '14+' && (
              <div className="p-2 rounded-[8px] bg-amber-500/12 border border-amber-400/35 text-[10px] text-amber-800 dark:text-amber-200 leading-relaxed">
                Vista previa en <strong>Android {androidPreviewVersion}</strong>:{' '}
                {androidPreviewVersion === '11'
                  ? 'el desenfoque por capa se desactiva; el cristal usa desenfoque compatible.'
                  : 'el cristal y el desenfoque usan un fondo sólido simple en Android 8.'}
              </div>
            )}

            {/* Element blur (Android 12+) */}
            {appCaps.supportsSelfBlur ? (
              <div className="p-2.5 rounded-[8px] bg-[var(--studio-card-soft)] border border-[var(--studio-hairline)] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 font-medium text-[var(--studio-text)]">
                    <span>Desenfoque</span>
                    <HelpTip text="Difumina esta capa usando el efecto nativo de Android (0–60 dp)." />
                  </span>
                  <AndroidBadge label="Android 12+" warn={androidPreviewVersion !== '14+'} />
                </div>
                <RangeNumberInput
                  label="Intensidad"
                  value={layer.filters.blur}
                  min={0}
                  max={60}
                  unit="dp"
                  defaultValue={0}
                  showSlider
                  onChange={(val) => updateFilter({ blur: val }, 'Desenfoque')}
                />
              </div>
            ) : (
              <div className="p-2.5 rounded-[8px] bg-[var(--studio-card-soft)] border border-[var(--studio-hairline)] text-[10.5px] text-[var(--studio-text-secondary)] leading-relaxed">
                Esta capa ya es una banda de desenfoque. Ajusta su intensidad en <strong>Capa → Contenido</strong>.
              </div>
            )}

            {/* Drop shadow */}
            {appCaps.supportsShadow && (
              <div className="p-2.5 rounded-[8px] bg-[var(--studio-card-soft)] border border-[var(--studio-hairline)] flex items-center justify-between gap-2">
                <div>
                  <div className="font-medium text-[var(--studio-text)]">Sombra</div>
                  <div className="text-[10px] text-[var(--studio-text-muted)]">Elevación suave bajo la capa</div>
                </div>
                <input
                  type="checkbox"
                  checked={layer.type === 'cover' ? Boolean(layer.filters.dropShadow || layer.props.coverShadow) : layer.filters.dropShadow}
                  onChange={(e) => {
                    if (layer.type === 'cover') {
                      onUpdateLayer(
                        layer.id,
                        {
                          filters: { ...layer.filters, dropShadow: e.target.checked },
                          props: { ...layer.props, coverShadow: e.target.checked },
                        },
                        'Sombra portada'
                      );
                    } else {
                      updateFilter({ dropShadow: e.target.checked }, 'Sombra');
                    }
                  }}
                />
              </div>
            )}

            {/* Frosted glass backdrop */}
            {appCaps.supportsGlass ? (
              <div className="p-2.5 rounded-[8px] bg-[var(--studio-card-soft)] border border-[var(--studio-hairline)] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 font-medium text-[var(--studio-text)]">
                    <span>Cristal esmerilado</span>
                    <HelpTip text="Difumina el fondo que se ve detrás de esta capa. En Android 10–12 usa modo compatible; en 13+ añade mayor nitidez." />
                  </span>
                  <AndroidBadge label="Android 10+" warn={androidPreviewVersion === '8'} />
                </div>

                <RangeNumberInput
                  label="Intensidad"
                  value={layer.filters.glassFrost}
                  min={0}
                  max={60}
                  unit="dp"
                  defaultValue={0}
                  showSlider
                  onChange={(val) => updateFilter({ glassFrost: val }, 'Cristal esmerilado')}
                />

                {appCaps.supportsRichGlass ? (
                  <>
                    <label className="block">
                      <span className="text-[10.5px] text-[var(--studio-text-secondary)]">Degradado del desenfoque</span>
                      <select
                        value={layer.filters.progressiveBlur}
                        onChange={(e) =>
                          updateFilter(
                            { progressiveBlur: e.target.value as LayerFilters['progressiveBlur'] },
                            'Desenfoque progresivo'
                          )
                        }
                        className="mt-1 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-1"
                      >
                        <option value="none">Uniforme</option>
                        <option value="topToBottom">Arriba → Abajo</option>
                        <option value="bottomToTop">Abajo → Arriba</option>
                        <option value="radial">Radial (centro nítido)</option>
                      </select>
                    </label>

                    {layer.filters.progressiveBlur !== 'none' && (
                      <div className="grid grid-cols-2 gap-2">
                        <RangeNumberInput
                          label="Radio"
                          value={layer.filters.progressiveBlurRadius}
                          min={0}
                          max={60}
                          unit="dp"
                          defaultValue={28}
                          showSlider
                          inputWidthClass="w-11"
                          onChange={(val) => updateFilter({ progressiveBlurRadius: val }, 'Radio progresivo')}
                        />
                        <RangeNumberInput
                          label="Suavidad"
                          value={layer.filters.glassRamp ?? 0.65}
                          min={0.1}
                          max={1}
                          step={0.05}
                          defaultValue={0.65}
                          showSlider
                          inputWidthClass="w-11"
                          onChange={(val) => updateFilter({ glassRamp: val }, 'Suavidad cristal')}
                        />
                      </div>
                    )}

                    <div className="pt-1 border-t border-[var(--studio-hairline)]">
                      <button
                        type="button"
                        onClick={() => setShowGlassFallback((v) => !v)}
                        className="w-full py-1 flex items-center justify-between text-[10px] text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] transition-colors"
                      >
                        <span className="flex items-center gap-1">
                          {showGlassFallback ? (
                            <ChevronDown className="w-3 h-3" />
                          ) : (
                            <ChevronRight className="w-3 h-3" />
                          )}
                          <span>Respaldo para Android antiguo</span>
                        </span>
                        <AndroidBadge label="Android 7–9" />
                      </button>
                      {showGlassFallback && (
                        <div className="mt-2">
                          <ColorField
                            label="Color sólido de respaldo"
                            value={layer.filters.glassFallbackTint || '#CC12141E'}
                            onChange={(c) => updateFilter({ glassFallbackTint: c }, 'Respaldo cristal')}
                            fallback="#CC12141E"
                            allowAlpha
                            compact
                          />
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <p className="text-[10px] text-[var(--studio-text-muted)] leading-snug">
                    Para degradado sobre el cristal, mete esta capa dentro de un <strong>Panel Glass</strong>.
                  </p>
                )}
              </div>
            ) : (
              <div className="p-2.5 rounded-[8px] bg-[var(--studio-card-soft)] border border-[var(--studio-hairline)] text-[10.5px] text-[var(--studio-text-muted)] leading-relaxed">
                Este bloque no admite cristal propio. Si quieres efecto cristal detrás, colócalo dentro de un <strong>Panel Glass</strong>.
              </div>
            )}

            {/* Lyrics-only blur & shader effects */}
            {(appCaps.supportsLyricsLineBlur || appCaps.supportsLyricsAgsl) && (
              <div className="p-2.5 rounded-[8px] bg-[var(--studio-card-soft)] border border-[var(--studio-hairline)] space-y-2.5">
                {appCaps.supportsLyricsLineBlur && (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-[var(--studio-text)]">Desenfoque por línea</span>
                      <AndroidBadge label="Android 12+" />
                    </div>
                    <div className="space-y-2">
                      <RangeNumberInput
                        label="Línea actual"
                        value={layer.props.lyricsBlur ?? 0}
                        min={0}
                        max={20}
                        unit="dp"
                        defaultValue={0}
                        showSlider
                        onChange={(val) => updateProps({ lyricsBlur: val }, 'Blur letras')}
                      />
                      <RangeNumberInput
                        label="Líneas pasadas"
                        value={layer.props.pastBlur ?? 0}
                        min={0}
                        max={20}
                        unit="dp"
                        defaultValue={0}
                        showSlider
                        onChange={(val) => updateProps({ pastBlur: val }, 'Past blur letras')}
                      />
                      <RangeNumberInput
                        label="Líneas siguientes"
                        value={layer.props.nextBlur ?? 0}
                        min={0}
                        max={20}
                        unit="dp"
                        defaultValue={0}
                        showSlider
                        onChange={(val) => updateProps({ nextBlur: val }, 'Next blur letras')}
                      />
                    </div>
                  </>
                )}

                {appCaps.supportsLyricsAgsl && (
                  <div className="pt-1 border-t border-[var(--studio-hairline)] space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-[10.5px] text-[var(--studio-text-secondary)]">
                        <span>Efecto de relleno en letras</span>
                        <HelpTip text="Shader visual animado aplicado al barrido de la letra actual (fillShader)." />
                      </span>
                      <AndroidBadge label="Android 13+" />
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {LYRICS_AGSL_PRESETS.map((preset) => {
                        const isSelected =
                          layer.props.lyricsFillShaderFile === preset.filename &&
                          Boolean(layer.props.lyricsFillShaderCode?.trim());
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            title={preset.description}
                            onClick={() =>
                              updateProps(
                                {
                                  lyricsFillShaderCode: preset.code,
                                  lyricsFillShaderFile: preset.filename,
                                  sweep: true,
                                },
                                `Shader letras: ${preset.label}`
                              )
                            }
                            className={`px-2 py-0.5 rounded-[6px] text-[10px] border transition-colors ${
                              isSelected
                                ? 'bg-[var(--studio-accent)] border-[#2680eb] text-white font-medium'
                                : 'bg-[var(--studio-bg)] border-[var(--studio-hairline)] text-[var(--studio-text-secondary)] hover:border-[var(--studio-hairline-strong)] hover:text-[var(--studio-text)]'
                            }`}
                          >
                            {preset.label}
                          </button>
                        );
                      })}
                      {Boolean(layer.props.lyricsFillShaderCode?.trim()) && (
                        <button
                          type="button"
                          onClick={() =>
                            updateProps(
                              {
                                lyricsFillShaderCode: undefined,
                                lyricsFillShaderFile: undefined,
                              },
                              'Quitar shader de letras'
                            )
                          }
                          className="px-2 py-0.5 rounded-[6px] text-[10px] bg-rose-50 dark:bg-rose-950/40 border border-rose-500/40 text-rose-800 dark:text-rose-200 hover:bg-rose-900/50"
                        >
                          Quitar
                        </button>
                      )}
                    </div>
                    <AgslCodeEditor
                      compact
                      minHeightClass="min-h-[88px] max-h-[180px]"
                      value={layer.props.lyricsFillShaderCode || ''}
                      onChange={(nextCode) =>
                        updateProps(
                          {
                            lyricsFillShaderCode: nextCode,
                            lyricsFillShaderFile: layer.props.lyricsFillShaderFile || 'shaders/lyrics_fill.agsl',
                          },
                          'Shader relleno letras'
                        )
                      }
                      filename={layer.props.lyricsFillShaderFile || 'shaders/lyrics_fill.agsl'}
                      placeholder="// fillShader AGSL opcional..."
                      ariaLabel="Shader relleno letras"
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: MOCHY (Animation & Conditions) */}
        {tab === 'mochy' && (() => {
          const availableKeyframes = Object.keys(project?.playerKeyframes || {});
          const availableStyles = Object.keys(project?.playerStyles || {});
          const settingConditions = (project?.settings || []).flatMap((s) => {
            if (!s.key) return [] as { value: string; label: string }[];
            if (s.type === 'select' && s.options && s.options.length > 0) {
              return s.options.map((op) => ({
                value: `$${s.key}=${op.value}`,
                label: `${s.label}: ${op.label}`,
              }));
            }
            return [
              { value: `$${s.key}`, label: `${s.label} activo` },
              { value: `!$${s.key}`, label: `${s.label} inactivo` },
            ];
          });
          const knownWhenValues = [
            '',
            '@playing',
            '@paused',
            '@liked',
            '!@liked',
            '@shuffle',
            '!@shuffle',
            '@repeat',
            '!@repeat',
            '@lyrics',
            '!@lyrics',
            '@landscape',
            '!@landscape',
            '@singing',
            '@lossless',
            '@dark',
            '@light',
            '@hasNext',
            '@hasPrev',
            ...settingConditions.map((c) => c.value),
          ];
          const whenGroups: StudioSelectGroup[] = [
            {
              label: 'Reproducción y audio',
              options: [
                { value: '@playing', label: 'Al reproducir', hint: '@playing' },
                { value: '@paused', label: 'Al pausar', hint: '@paused' },
                { value: '@singing', label: 'Voz cantando ahora', hint: '@singing' },
                { value: '@lossless', label: 'Audio FLAC / ALAC', hint: '@lossless' },
              ],
            },
            {
              label: 'Controles y librería',
              options: [
                { value: '@liked', label: 'Si tiene Me gusta', hint: '@liked' },
                { value: '!@liked', label: 'Sin Me gusta', hint: '!@liked' },
                { value: '@shuffle', label: 'Aleatorio activo', hint: '@shuffle' },
                { value: '!@shuffle', label: 'Aleatorio inactivo', hint: '!@shuffle' },
                { value: '@repeat', label: 'Repetir activo', hint: '@repeat' },
                { value: '!@repeat', label: 'Repetir inactivo', hint: '!@repeat' },
                { value: '@hasNext', label: 'Tiene siguiente', hint: '@hasNext' },
                { value: '@hasPrev', label: 'Tiene anterior', hint: '@hasPrev' },
              ],
            },
            {
              label: 'Pantalla y tema',
              options: [
                { value: '@lyrics', label: 'Si tiene letras', hint: '@lyrics' },
                { value: '!@lyrics', label: 'Sin letras', hint: '!@lyrics' },
                { value: '@landscape', label: 'Modo horizontal', hint: '@landscape' },
                { value: '!@landscape', label: 'Modo vertical', hint: '!@landscape' },
                { value: '@dark', label: 'Tema oscuro', hint: '@dark' },
                { value: '@light', label: 'Tema claro', hint: '@light' },
              ],
            },
            ...(settingConditions.length > 0
              ? [
                  {
                    label: 'Opciones de tu Skin',
                    options: settingConditions.map((c) => ({
                      value: c.value,
                      label: c.label,
                      hint: c.value,
                    })),
                  },
                ]
              : []),
            {
              label: 'Avanzado',
              options: [
                { value: '__custom__', label: 'Expresión manual...', hint: 'when' },
              ],
            },
          ];

          const extraLoops = layer.animateLoops || [];
          const totalLoopCount = (layer.animate || layer.animateKeyframeName ? 1 : 0) + extraLoops.length;

          const allowedLoopSet = new Set(animCaps.allowedLoopPresets);
          const coherentLoopGroups: StudioSelectGroup[] = LOOP_PRESET_GROUPS.map((g) => ({
            ...g,
            options: g.options.filter(
              (o) => allowedLoopSet.has(o.value) || o.value === layer.animate
            ),
          })).filter((g) => g.options.length > 0);

          const allowedEnterSet = new Set(animCaps.allowedEnterPresets);
          const coherentEnterGroups: StudioSelectGroup[] = ENTER_PRESET_GROUPS.map((g) => ({
            ...g,
            options: g.options.filter(
              (o) => allowedEnterSet.has(o.value) || o.value === layer.enter
            ),
          })).filter((g) => g.options.length > 0);

          const coherentClockOptions = LOOP_CLOCK_OPTIONS.filter((opt) =>
            animCaps.allowLyricsClocks || (opt.value !== 'line' && opt.value !== 'word') || opt.value === layer.animateClock
          );

          const coherentEventNames = EVENT_NAMES.filter(
            (ev) => animCaps.allowLyricsEvents || ev.id !== 'line' || Boolean(layer.eventAnimations?.[ev.id])
          );

          return (
          <div className="space-y-3">
            <AnimationPresetsAndKeyframes
              layer={layer}
              project={project}
              viewContext={viewContext}
              onUpdateLayer={onUpdateLayer}
              onUpdateProject={onUpdateProject}
            />

            {/* Visibility condition & Edit part & Style class (collapsed by default) */}
            {(() => {
              const activeCount =
                (layer.when ? 1 : 0) +
                (layer.part ? 1 : 0) +
                (layer.styleClass ? 1 : 0);
              return (
                <div className="rounded-[8px] bg-[var(--studio-bg)] border border-[var(--studio-hairline)] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setShowVisibilityAdvanced((v) => !v)}
                    className="w-full px-2.5 py-2 bg-[var(--studio-card)] hover:bg-[var(--studio-hover)] flex items-center justify-between gap-2 text-left transition-colors"
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      {showVisibilityAdvanced ? (
                        <ChevronDown className="w-3.5 h-3.5 text-[var(--studio-text-secondary)] shrink-0" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5 text-[var(--studio-text-secondary)] shrink-0" />
                      )}
                      <span className="text-[11px] font-semibold text-[var(--studio-text)] truncate">
                        Opciones avanzadas
                      </span>
                    </span>
                    <span className="flex items-center gap-1 shrink-0">
                      {activeCount > 0 ? (
                        <span className="px-1.5 py-0.5 rounded-[6px] bg-[#2680eb]/20 text-[var(--studio-accent)] text-[9px] font-medium">
                          {activeCount} activa{activeCount === 1 ? '' : 's'}
                        </span>
                      ) : (
                        <span className="text-[9.5px] text-[var(--studio-text-muted)]">
                          Visibilidad y clase
                        </span>
                      )}
                    </span>
                  </button>
                  {showVisibilityAdvanced && (
                    <div className="p-3 space-y-2.5 border-t border-[var(--studio-hairline)]">
                      <div className="space-y-1.5">
                        <span className="flex items-center gap-1.5 text-[10px] text-[var(--studio-text-secondary)]">
                          <span>Mostrar solo cuando (when)</span>
                          <HelpTip text="Oculta o muestra esta capa según el estado del reproductor o ajustes de tu skin." />
                        </span>
                        <StudioSelect
                          value={knownWhenValues.includes(layer.when) ? layer.when : '__custom__'}
                          onChange={(val) => {
                            if (val !== '__custom__') {
                              onUpdateLayer(layer.id, { when: val }, 'Condición when');
                            }
                          }}
                          options={[{ value: '', label: 'Siempre visible' }]}
                          groups={whenGroups}
                        />
                        <input
                          type="text"
                          placeholder="Expresión manual (ej. $modo=cd | @playing)"
                          value={layer.when}
                          onChange={(e) => onUpdateLayer(layer.id, { when: e.target.value }, 'Expresión when')}
                          className="w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] focus:border-[var(--studio-accent)] focus:outline-none rounded-[6px] px-2 py-1 font-mono text-[10.5px] text-[var(--studio-text-muted)]"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <label className="block">
                          <span className="flex items-center gap-1 text-[10px] text-[var(--studio-text-secondary)]">
                            <span>Parte (part)</span>
                            <HelpTip text="Etiqueta opcional para que Mochy reconozca esta sección al editar." />
                          </span>
                          <input
                            type="text"
                            placeholder="ej. cover"
                            value={layer.part}
                            onChange={(e) => onUpdateLayer(layer.id, { part: e.target.value }, 'Etiqueta part')}
                            className="mt-1 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] focus:border-[var(--studio-accent)] focus:outline-none rounded-[6px] px-2 py-1 font-mono text-[11px] text-[var(--studio-text)]"
                          />
                        </label>
                        <label className="block">
                          <span className="flex items-center gap-1 text-[10px] text-[var(--studio-text-secondary)]">
                            <span>Clase (class)</span>
                            <HelpTip text="Reutiliza un estilo compartido definido en player.styles." />
                          </span>
                          <input
                            type="text"
                            list="mochy-player-styles-list"
                            placeholder="ej. chip"
                            value={layer.styleClass || ''}
                            onChange={(e) =>
                              onUpdateLayer(layer.id, { styleClass: e.target.value || undefined }, 'Clase estilo')
                            }
                            className="mt-1 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] focus:border-[var(--studio-accent)] focus:outline-none rounded-[6px] px-2 py-1 font-mono text-[11px] text-[var(--studio-text)]"
                          />
                          {availableStyles.length > 0 && (
                            <datalist id="mochy-player-styles-list">
                              {availableStyles.map((stName) => (
                                <option key={stName} value={stName} />
                              ))}
                            </datalist>
                          )}
                        </label>
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Section 1: Continuous Loops (`animate`) */}
            <div className="rounded-[8px] bg-[var(--studio-bg)] border border-[var(--studio-hairline)] overflow-hidden">
              <div className="px-3 py-2 bg-[var(--studio-card)] border-b border-[var(--studio-hairline)] flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[var(--studio-text)]">1. Bucles continuos</span>
                <button
                  type="button"
                  disabled={totalLoopCount >= 4}
                  onClick={() =>
                    onUpdateLayer(
                      layer.id,
                      {
                        animateLoops: [
                          ...extraLoops,
                          {
                            id: `loop-${Date.now()}`,
                            preset: 'twinkle',
                            clock: 'time',
                            speed: 1,
                            amount: 1,
                            repeat: 'loop',
                            easing: 'smooth',
                            run: 'playing',
                          },
                        ],
                      },
                      'Añadir bucle extra'
                    )
                  }
                  className="flex items-center gap-1 px-2 py-0.5 rounded-[6px] bg-[var(--studio-bg)] hover:bg-[var(--studio-raised)] border border-[var(--studio-hairline)] text-[10px] font-medium text-[var(--studio-text)] disabled:opacity-40 transition-colors"
                >
                  <Plus className="w-3 h-3 text-[var(--studio-text-muted)]" />
                  <span className="tabular-nums">Bucle ({totalLoopCount}/4)</span>
                </button>
              </div>

              <div className="p-3 space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <span className="block text-[10px] text-[var(--studio-text-secondary)]">Movimiento</span>
                    <StudioSelect
                      value={layer.animate}
                      onChange={(val) =>
                        onUpdateLayer(layer.id, { animate: val as AnimatePreset }, 'Animación continua')
                      }
                      options={[{ value: '', label: 'Ninguno' }]}
                      groups={coherentLoopGroups}
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="block text-[10px] text-[var(--studio-text-secondary)]">Reloj (clock)</span>
                    <StudioSelect
                      value={layer.animateClock}
                      onChange={(val) =>
                        onUpdateLayer(layer.id, { animateClock: val as AnimateClock }, 'Reloj animación')
                      }
                      options={coherentClockOptions}
                    />
                  </div>
                </div>

                {availableKeyframes.length > 0 && (
                  <div className="space-y-1">
                    <span className="block text-[10px] text-[var(--studio-text-secondary)]">Keyframe de esta skin</span>
                    <StudioSelect
                      value={layer.animateKeyframeName || ''}
                      onChange={(val) =>
                        onUpdateLayer(
                          layer.id,
                          { animateKeyframeName: val || undefined },
                          'Keyframe personalizado'
                        )
                      }
                      mono
                      options={[
                        { value: '', label: 'Usar movimiento elegido arriba' },
                        ...availableKeyframes.map((kf) => ({ value: kf, label: kf })),
                      ]}
                    />
                  </div>
                )}

                {(layer.animate || layer.animateKeyframeName) && (
                  <div className="p-2.5 rounded-[6px] bg-[var(--studio-bg)] border border-[var(--studio-hairline)] space-y-2.5">
                    <div className="grid grid-cols-2 gap-2">
                      <RangeNumberInput
                        label="Velocidad"
                        value={layer.animateSpeed ?? 1}
                        min={0.1}
                        max={4}
                        step={0.1}
                        unit="×"
                        defaultValue={1}
                        showSlider
                        inputWidthClass="w-11"
                        onChange={(num) => onUpdateLayer(layer.id, { animateSpeed: num }, 'Velocidad bucle')}
                      />
                      <RangeNumberInput
                        label="Amplitud"
                        value={layer.animateAmount ?? 1}
                        min={0}
                        max={3}
                        step={0.1}
                        unit="×"
                        defaultValue={1}
                        showSlider
                        inputWidthClass="w-11"
                        onChange={(num) => onUpdateLayer(layer.id, { animateAmount: num }, 'Amplitud bucle')}
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      <RangeNumberInput
                        label="Duración"
                        value={layer.animateDuration ?? 0}
                        min={0}
                        max={30000}
                        step={100}
                        unit="ms"
                        defaultValue={0}
                        showSlider
                        showSteppers
                        compact
                        inputWidthClass="w-12"
                        onChange={(num) =>
                          onUpdateLayer(
                            layer.id,
                            { animateDuration: num > 0 ? num : undefined },
                            'Duración bucle'
                          )
                        }
                      />
                      <div className="space-y-0.5">
                        <span className="block text-[10px] text-[var(--studio-text-secondary)]">Repetición</span>
                        <StudioSelect
                          value={layer.animateRepeat || 'loop'}
                          onChange={(val) =>
                            onUpdateLayer(
                              layer.id,
                              { animateRepeat: val as 'loop' | 'pingpong' | 'once' },
                              'Repetición bucle'
                            )
                          }
                          options={LOOP_REPEAT_OPTIONS}
                          compact
                        />
                      </div>
                      <div className="space-y-0.5">
                        <span className="block text-[10px] text-[var(--studio-text-secondary)]">Curva</span>
                        <StudioSelect
                          value={layer.animateEasing || 'smooth'}
                          onChange={(val) =>
                            onUpdateLayer(
                              layer.id,
                              { animateEasing: val as MochyEasingPreset },
                              'Curva bucle'
                            )
                          }
                          options={LOOP_EASING_OPTIONS}
                          compact
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <span className="block text-[10px] text-[var(--studio-text-secondary)]">Ejecutar</span>
                      <StudioSelect
                        value={layer.animateRun || 'playing'}
                        onChange={(val) =>
                          onUpdateLayer(layer.id, { animateRun: val as 'playing' | 'always' }, 'Run bucle')
                        }
                        options={LOOP_RUN_OPTIONS}
                      />
                    </div>
                  </div>
                )}

                {/* Extra stacked loops (`animateLoops`, up to 4 total) */}
                {extraLoops.length > 0 && (
                  <div className="pt-2 border-t border-[var(--studio-hairline)] space-y-2">
                    <div className="text-[10px] font-medium text-[var(--studio-text-secondary)]">Bucles combinados adicionales</div>
                    {extraLoops.map((loopItem: AnimateLoopSpec, idx: number) => {
                      const patchLoop = (patch: Partial<AnimateLoopSpec>, label: string) => {
                        const next = extraLoops.map((it, i) => (i === idx ? { ...it, ...patch } : it));
                        onUpdateLayer(layer.id, { animateLoops: next }, label);
                      };
                      return (
                        <div key={loopItem.id || idx} className="p-2 rounded-[6px] bg-[var(--studio-bg)] border border-[var(--studio-hairline)] space-y-2">
                          <div className="flex items-center gap-1.5">
                            <StudioSelect
                              value={loopItem.preset}
                              onChange={(val) => patchLoop({ preset: val as AnimatePreset }, 'Preset bucle extra')}
                              groups={coherentLoopGroups}
                              compact
                              className="flex-1 min-w-0"
                            />
                            <StudioSelect
                              value={loopItem.clock || 'time'}
                              onChange={(val) => patchLoop({ clock: val as AnimateClock }, 'Reloj bucle extra')}
                              options={coherentClockOptions}
                              compact
                              mono
                              className="w-24 shrink-0"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateLayer(
                                  layer.id,
                                  { animateLoops: extraLoops.filter((_, i) => i !== idx) },
                                  'Quitar bucle extra'
                                )
                              }
                              className="p-1 rounded-[6px] text-[var(--studio-text-muted)] hover:text-rose-700 dark:text-rose-300 hover:bg-[var(--studio-hover)] transition-colors"
                              title="Eliminar bucle"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            <RangeNumberInput
                              label="Vel."
                              value={loopItem.speed ?? 1}
                              min={0.1}
                              max={4}
                              step={0.1}
                              unit="×"
                              defaultValue={1}
                              showSlider
                              showSteppers
                              compact
                              inputWidthClass="w-11"
                              onChange={(num) => patchLoop({ speed: num }, 'Velocidad bucle extra')}
                            />
                            <RangeNumberInput
                              label="Amp."
                              value={loopItem.amount ?? 1}
                              min={0}
                              max={3}
                              step={0.1}
                              unit="×"
                              defaultValue={1}
                              showSlider
                              showSteppers
                              compact
                              inputWidthClass="w-11"
                              onChange={(num) => patchLoop({ amount: num }, 'Amplitud bucle extra')}
                            />
                          </div>
                          {availableKeyframes.length > 0 && (
                            <StudioSelect
                              value={loopItem.keyframes || ''}
                              onChange={(val) =>
                                patchLoop({ keyframes: val || undefined }, 'Keyframe bucle extra')
                              }
                              compact
                              mono
                              options={[
                                { value: '', label: `Usar preset (${loopItem.preset})` },
                                ...availableKeyframes.map((kf) => ({ value: kf, label: kf })),
                              ]}
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Section 2: Entrances & Events (`enter` / `on`) */}
            <div className="rounded-[8px] bg-[var(--studio-bg)] border border-[var(--studio-hairline)] overflow-hidden">
              <div className="px-3 py-2 bg-[var(--studio-card)] border-b border-[var(--studio-hairline)] flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[var(--studio-text)]">2. Entradas y eventos</span>
                {onTestSongTransition && (
                  <button
                    type="button"
                    onClick={onTestSongTransition}
                    className="flex items-center gap-1 px-2 py-0.5 rounded-[6px] bg-[var(--studio-bg)] hover:bg-[var(--studio-raised)] border border-[var(--studio-hairline)] text-[10px] font-medium text-[var(--studio-text)] transition-colors"
                  >
                    <Play className="w-2.5 h-2.5 text-[var(--studio-text-muted)]" />
                    <span>Probar</span>
                  </button>
                )}
              </div>

              <div className="p-3 space-y-3">
                <div className="space-y-1">
                  <span className="block text-[10px] text-[var(--studio-text-secondary)]">Transición de entrada (enter)</span>
                  <StudioSelect
                    value={layer.enter}
                    onChange={(val) =>
                      onUpdateLayer(
                        layer.id,
                        {
                          enter: val as EnterPreset,
                          ...(val && !layer.enter ? { enterOnSong: true } : {}),
                        },
                        'Transición de entrada'
                      )
                    }
                    options={[{ value: '', label: 'Sin transición de entrada' }]}
                    groups={coherentEnterGroups}
                  />
                </div>

                {layer.enter && (
                  <div className="p-2.5 rounded-[6px] bg-[var(--studio-bg)] border border-[var(--studio-hairline)] space-y-2.5">
                    <label className="flex items-center gap-2 cursor-pointer select-none text-[11px] text-[var(--studio-text)]">
                      <input
                        type="checkbox"
                        className="sr-only"
                        checked={Boolean(layer.enterOnSong)}
                        onChange={(e) =>
                          onUpdateLayer(layer.id, { enterOnSong: e.target.checked }, 'Repetir al cambiar de canción')
                        }
                      />
                      <span
                        className={`w-3.5 h-3.5 rounded-[6px] border flex items-center justify-center shrink-0 transition-colors ${
                          layer.enterOnSong
                            ? 'bg-[var(--studio-accent)] border-[#2680eb]'
                            : 'bg-[var(--studio-deep)] border-[var(--studio-hairline-strong)]'
                        }`}
                      >
                        {layer.enterOnSong && (
                          <Check className="w-2.5 h-2.5 text-white" strokeWidth={3} />
                        )}
                      </span>
                      <span>Animar cada vez que cambia la canción (siguiente y anterior)</span>
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <RangeNumberInput
                        label="Duración"
                        value={layer.enterDuration ?? 480}
                        min={100}
                        max={3000}
                        step={20}
                        unit="ms"
                        defaultValue={480}
                        showSlider
                        inputWidthClass="w-12"
                        onChange={(num) => onUpdateLayer(layer.id, { enterDuration: num }, 'Duración entrada')}
                      />
                      <RangeNumberInput
                        label="Retardo"
                        value={layer.enterDelay ?? 0}
                        min={0}
                        max={3000}
                        step={20}
                        unit="ms"
                        defaultValue={0}
                        showSlider
                        inputWidthClass="w-12"
                        onChange={(num) => onUpdateLayer(layer.id, { enterDelay: num }, 'Retardo entrada')}
                      />
                    </div>
                  </div>
                )}

                {/* Click / Tap animation (only interactive blocks: button, controls, clickable box) */}
                {animCaps.allowClickAnimation ? (
                  <div className="pt-2.5 border-t border-[var(--studio-hairline)] space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] text-[var(--studio-text-secondary)]">Animación al pulsar / clic (on)</span>
                      {layer.clickAnimation && layer.clickAnimation !== 'none' && onTestButtonAnimation && (
                        <button
                          type="button"
                          onClick={() => onTestButtonAnimation(layer.id)}
                          className="flex items-center gap-1 px-2 py-0.5 rounded-[6px] bg-[var(--studio-bg)] hover:bg-[var(--studio-raised)] border border-[var(--studio-hairline)] text-[10px] font-medium text-[var(--studio-text)] transition-colors"
                        >
                          <Play className="w-2.5 h-2.5 text-[var(--studio-text-muted)]" />
                          <span>Probar clic</span>
                        </button>
                      )}
                    </div>
                    <StudioSelect
                      value={layer.clickAnimation || 'none'}
                      onChange={(val) =>
                        onUpdateLayer(layer.id, { clickAnimation: val as ClickAnimationPreset }, 'Animación clic')
                      }
                      options={[{ value: 'none', label: 'Sin animación al pulsar' }]}
                      groups={CLICK_ANIMATION_GROUPS}
                    />
                  </div>
                ) : animCaps.clickReasonIfDisabled ? (
                  <div className="pt-2.5 border-t border-[var(--studio-hairline)] text-[10px] text-[var(--studio-text-muted)]">
                    {animCaps.clickReasonIfDisabled}
                  </div>
                ) : null}

                {/* Per-event `on` animations */}
                <div className="pt-2.5 border-t border-[var(--studio-hairline)] space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] text-[var(--studio-text-secondary)]">Eventos Mochy (song, like, beat...)</span>
                    <button
                      type="button"
                      onClick={() => {
                        const used = new Set(Object.keys(layer.eventAnimations || {}));
                        const nextEv =
                          animCaps.recommendedEvents.find(
                            (evId) => !used.has(evId) && coherentEventNames.some((e) => e.id === evId)
                          ) ||
                          coherentEventNames.find((ev) => !used.has(ev.id))?.id ||
                          'song';
                        onUpdateLayer(
                          layer.id,
                          {
                            eventAnimations: {
                              ...(layer.eventAnimations || {}),
                              [nextEv]: { preset: 'bounce', duration: 480, scale: 1.24, easing: 'back' },
                            },
                          },
                          'Añadir evento on'
                        );
                      }}
                      className="flex items-center gap-1 px-2 py-0.5 rounded-[6px] bg-[var(--studio-bg)] hover:bg-[var(--studio-raised)] border border-[var(--studio-hairline)] text-[10px] font-medium text-[var(--studio-text)] transition-colors"
                    >
                      <Plus className="w-3 h-3 text-[var(--studio-text-muted)]" />
                      <span>Evento</span>
                    </button>
                  </div>
                  <p className="text-[9.5px] text-[#8F9AA6] leading-snug">
                    Mochy dispara <span className="font-mono text-[#BFD9F5]">song</span> tanto al avanzar como al retroceder canción (no hay eventos separados next/prev). Funciona en portadas, botones e imágenes.
                  </p>

                  {Object.entries(layer.eventAnimations || {}).map(([evKey, evCfg]) => {
                    const cfg = evCfg as LayerEventAnimation | undefined;
                    if (!cfg) return null;
                    return (
                      <div key={evKey} className="flex items-center gap-1.5 p-1.5 rounded-[6px] bg-[var(--studio-bg)] border border-[var(--studio-hairline)]">
                        <StudioSelect
                          value={evKey}
                          onChange={(newKey) => {
                            if (newKey === evKey) return;
                            const copy = { ...(layer.eventAnimations || {}) };
                            delete copy[evKey as MochyEventName];
                            copy[newKey as MochyEventName] = cfg;
                            onUpdateLayer(layer.id, { eventAnimations: copy }, 'Cambiar tipo de evento');
                          }}
                          options={coherentEventNames.map((ev) => ({
                            value: ev.id,
                            label: ev.id,
                            hint: ev.label.replace(/\s*\([^)]*\)/, ''),
                          }))}
                          compact
                          mono
                          accentValue
                          className="w-20 shrink-0"
                        />
                        <StudioSelect
                          value={cfg.preset}
                          onChange={(val) =>
                            onUpdateLayer(
                              layer.id,
                              {
                                eventAnimations: {
                                  ...(layer.eventAnimations || {}),
                                  [evKey]: { ...cfg, preset: val as ClickAnimationPreset },
                                },
                              },
                              'Preset evento'
                            )
                          }
                          groups={CLICK_ANIMATION_GROUPS}
                          compact
                          className="flex-1 min-w-0"
                        />
                        <RangeNumberInput
                          value={cfg.duration ?? 450}
                          min={100}
                          max={2000}
                          step={20}
                          unit="ms"
                          defaultValue={450}
                          compact
                          inputWidthClass="w-12"
                          onChange={(num) =>
                            onUpdateLayer(
                              layer.id,
                              {
                                eventAnimations: {
                                  ...(layer.eventAnimations || {}),
                                  [evKey]: { ...cfg, duration: num },
                                },
                              },
                              'Duración evento'
                            )
                          }
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const copy = { ...(layer.eventAnimations || {}) };
                            delete copy[evKey as MochyEventName];
                            onUpdateLayer(layer.id, { eventAnimations: copy }, 'Quitar evento');
                          }}
                          className="p-1 rounded-[6px] text-[var(--studio-text-muted)] hover:text-rose-700 dark:text-rose-300 hover:bg-[var(--studio-hover)] transition-colors shrink-0"
                          title="Quitar evento"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Section 3: Reactive States (`states` + `transition`) */}
            <div className="rounded-[8px] bg-[var(--studio-bg)] border border-[var(--studio-hairline)] overflow-hidden">
              <div className="px-3 py-2 bg-[var(--studio-card)] border-b border-[var(--studio-hairline)] flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[var(--studio-text)]">3. Estados reactivos</span>
                <button
                  type="button"
                  disabled={effectiveStates.length >= 8}
                  onClick={() =>
                    handleStateListUpdate(
                      [
                        ...effectiveStates,
                        {
                          when: effectiveStates.some((s) => s.when === '@paused') ? '!@liked' : '@paused',
                          scale: 0.88,
                          opacity: 0.75,
                        },
                      ],
                      'Añadir estado reactivo'
                    )
                  }
                  className="flex items-center gap-1 px-2 py-0.5 rounded-[6px] bg-[var(--studio-bg)] hover:bg-[var(--studio-raised)] border border-[var(--studio-hairline)] text-[10px] font-medium text-[var(--studio-text)] disabled:opacity-40 transition-colors"
                >
                  <Plus className="w-3 h-3 text-[var(--studio-text-muted)]" />
                  <span>Estado</span>
                </button>
              </div>

              <div className="p-3 space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <span className="block text-[10px] text-[var(--studio-text-secondary)]">Transición (transition)</span>
                    <StudioSelect
                      value={layer.stateTransition || 'spring'}
                      onChange={(val) =>
                        onUpdateLayer(
                          layer.id,
                          { stateTransition: val as 'spring' | 'instant' | 'custom' },
                          'Transición de estado'
                        )
                      }
                      options={STATE_TRANSITION_OPTIONS}
                    />
                  </div>
                  {layer.stateTransition === 'custom' && (
                    <RangeNumberInput
                      label="Duración"
                      value={layer.stateTransitionDuration ?? 320}
                      min={100}
                      max={2000}
                      step={20}
                      unit="ms"
                      defaultValue={320}
                      showSlider
                      inputWidthClass="w-12"
                      onChange={(num) => onUpdateLayer(layer.id, { stateTransitionDuration: num }, 'Duración estado')}
                    />
                  )}
                </div>

                {effectiveStates.length === 0 ? (
                  <div className="text-[10.5px] text-[var(--studio-text-muted)] leading-relaxed">
                    Ej. encoger portada al pausar (<code>@paused</code>), voltear 3D (<code>rotateY</code>) o responder a opciones de usuario (<code>$clave</code>).
                  </div>
                ) : (
                  <div className="space-y-2">
                    {effectiveStates.map((st, idx) => (
                      <div key={idx} className="p-2.5 rounded-[6px] bg-[var(--studio-bg)] border border-[var(--studio-hairline)] space-y-2">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            list={`state-when-options-${layer.id}`}
                            value={st.when}
                            onChange={(e) =>
                              handleStateListUpdate(
                                effectiveStates.map((item, i) =>
                                  i === idx ? { ...item, when: e.target.value } : item
                                ),
                                'Cambiar condición estado'
                              )
                            }
                            placeholder="@paused, $clave=valor..."
                            className="flex-1 bg-[var(--studio-deep)] border border-[var(--studio-hairline)] focus:border-[var(--studio-accent)] focus:outline-none rounded-[6px] px-2 py-0.5 font-mono text-[10.5px] text-[var(--studio-text-muted)]"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              handleStateListUpdate(
                                effectiveStates.filter((_, i) => i !== idx),
                                'Quitar estado'
                              )
                            }
                            className="p-1 rounded-[6px] text-[var(--studio-text-muted)] hover:text-rose-700 dark:text-rose-300 hover:bg-[var(--studio-hover)] transition-colors"
                            title="Quitar estado"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                        <div className="space-y-1.5">
                          <RangeNumberInput
                            label="Escala"
                            value={st.scale ?? 1}
                            min={0}
                            max={5}
                            step={0.05}
                            unit="×"
                            defaultValue={1}
                            showSlider
                            onChange={(num) =>
                              handleStateListUpdate(
                                effectiveStates.map((item, i) => (i === idx ? { ...item, scale: num } : item)),
                                'Escala de estado'
                              )
                            }
                          />
                          {animCaps.allowScaleXY && (
                            <div className="grid grid-cols-2 gap-1.5">
                              <RangeNumberInput
                                label="Escala X"
                                value={st.scaleX ?? 1}
                                min={0}
                                max={3}
                                step={0.05}
                                unit="×"
                                defaultValue={1}
                                showSlider
                                showSteppers
                                compact
                                inputWidthClass="w-11"
                                onChange={(num) =>
                                  handleStateListUpdate(
                                    effectiveStates.map((item, i) =>
                                      i === idx ? { ...item, scaleX: num === 1 ? undefined : num } : item
                                    ),
                                    'Escala X de estado'
                                  )
                                }
                              />
                              <RangeNumberInput
                                label="Escala Y"
                                value={st.scaleY ?? 1}
                                min={0}
                                max={3}
                                step={0.05}
                                unit="×"
                                defaultValue={1}
                                showSlider
                                showSteppers
                                compact
                                inputWidthClass="w-11"
                                onChange={(num) =>
                                  handleStateListUpdate(
                                    effectiveStates.map((item, i) =>
                                      i === idx ? { ...item, scaleY: num === 1 ? undefined : num } : item
                                    ),
                                    'Escala Y de estado'
                                  )
                                }
                              />
                            </div>
                          )}
                          {animCaps.allow3DTilt && (
                            <div className="grid grid-cols-2 gap-1.5">
                              <RangeNumberInput
                                label="Rotar 3D X"
                                value={st.rotateX ?? 0}
                                min={-85}
                                max={85}
                                step={1}
                                unit="°"
                                defaultValue={0}
                                showSlider
                                showSteppers
                                compact
                                inputWidthClass="w-11"
                                onChange={(num) =>
                                  handleStateListUpdate(
                                    effectiveStates.map((item, i) =>
                                      i === idx ? { ...item, rotateX: num === 0 ? undefined : num } : item
                                    ),
                                    'RotateX de estado'
                                  )
                                }
                              />
                              <RangeNumberInput
                                label="Rotar 3D Y"
                                value={st.rotateY ?? 0}
                                min={-85}
                                max={85}
                                step={1}
                                unit="°"
                                defaultValue={0}
                                showSlider
                                showSteppers
                                compact
                                inputWidthClass="w-11"
                                onChange={(num) =>
                                  handleStateListUpdate(
                                    effectiveStates.map((item, i) =>
                                      i === idx ? { ...item, rotateY: num === 0 ? undefined : num } : item
                                    ),
                                    'RotateY de estado'
                                  )
                                }
                              />
                            </div>
                          )}
                          <RangeNumberInput
                            label="Opacidad"
                            value={st.opacity ?? 1}
                            min={0}
                            max={1}
                            step={0.05}
                            unit="0–1"
                            defaultValue={1}
                            showSlider
                            onChange={(num) =>
                              handleStateListUpdate(
                                effectiveStates.map((item, i) => (i === idx ? { ...item, opacity: num } : item)),
                                'Opacidad de estado'
                              )
                            }
                          />
                          <RangeNumberInput
                            label="Desplazamiento Y"
                            value={st.y ?? 0}
                            min={-200}
                            max={200}
                            unit="dp"
                            defaultValue={0}
                            showSlider
                            onChange={(num) =>
                              handleStateListUpdate(
                                effectiveStates.map((item, i) => (i === idx ? { ...item, y: num } : item)),
                                'Y de estado'
                              )
                            }
                          />
                        </div>
                      </div>
                    ))}
                    <datalist id={`state-when-options-${layer.id}`}>
                      <option value="@paused" />
                      <option value="@playing" />
                      <option value="!@liked" />
                      <option value="@liked" />
                      <option value="@lyrics" />
                      <option value="@landscape" />
                      <option value="@singing" />
                      {settingConditions.map((c) => (
                        <option key={c.value} value={c.value} />
                      ))}
                    </datalist>
                  </div>
                )}
              </div>
            </div>
          </div>
          );
        })()}
      </div>
    </div>
  );
};
