import React, { useState } from 'react';
import {
  DemoTrack,
  LayerNode,
  MOCHY_LIMITS,
  MochyGlassOverride,
  MochyLookOverrideKey,
  MochyMenuButtonConfig,
  MochyMenuItem,
  MochyMenuStyleConfig,
  MochyProject,
  MochySettingDef,
  MochySettingOption,
  MochySheetPagesConfig,
  MochySheetStyleConfig,
} from '../types/mochy';
import {
  DEFAULT_MENU_ITEMS,
  DEFAULT_MENU_STYLE,
  DEFAULT_SHEETS_CONFIG,
  DEFAULT_SHEET_STYLE,
  DEFAULT_THEME_CONFIG,
  GLASS_PRESETS,
} from '../data/presets';
import { ColorField } from './ColorField';
import { RangeNumberInput } from './RangeNumberInput';
import { CallerSelector } from './CallerSelector';
import { IncludeModuleToggle } from './IncludeModuleToggle';
import { CollapsibleSection } from './CollapsibleSection';
import { extractSettingVarInfo, mochyHexToCss } from '../utils/colorUtils';
import { getMenuFieldsForLayout } from '../utils/mochyCompiler';
import {
  COVER_MEDIA_MODE_META,
  CoverMediaMode,
  buildCoverMediaLayerPatch,
  buildCoverMediaSettingDef,
  buildUniqueCoverModeKey,
  canAddSettingToCustomise,
  getCoverMediaModeFromProps,
  isCoverMediaOptionValue,
  isCoverMediaSelectSetting,
} from '../utils/coverMediaSetting';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronLeft,
  Edit3,
  Eye,
  Link2,
  ListMusic,
  MessageSquareQuote,
  MoreHorizontal,
  Palette,
  Plus,
  Repeat,
  ShieldAlert,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
  Video,
} from 'lucide-react';

interface BubbleSheetsStudioProps {
  project: MochyProject;
  onChangeProject: (patch: Partial<MochyProject>, historyLabel: string) => void;
  simTrack: DemoTrack;
  simSettings: Record<string, string>;
  onChangeSimSetting: (key: string, value: string) => void;
}

type MenusSubTab = 'bubble' | 'settings';
type PreviewTab = 'menu' | 'settings';

type LookFieldMeta =
  | { key: MochyLookOverrideKey; label: string; kind: 'color6'; defaultVal: string }
  | { key: MochyLookOverrideKey; label: string; kind: 'boolean'; defaultVal: 'true' | 'false' }
  | { key: MochyLookOverrideKey; label: string; kind: 'range'; min: number; max: number; step: number; unit: string; defaultVal: string }
  | { key: MochyLookOverrideKey; label: string; kind: 'enum'; options: readonly string[]; defaultVal: string; ipodOnly?: boolean };

const LOOK_OVERRIDE_FIELDS: LookFieldMeta[] = [
  { key: 'accentColor', label: 'Color de acento', kind: 'color6', defaultVal: '#FF5FD2' },
  { key: 'pureBlack', label: 'Fondo negro puro (OLED)', kind: 'boolean', defaultVal: 'true' },
  { key: 'dynamicTheme', label: 'Color dinámico de portada', kind: 'boolean', defaultVal: 'false' },
  { key: 'thumbnailCornerRadius', label: 'Redondez de portadas', kind: 'range', min: 0, max: 45, step: 1, unit: 'dp', defaultVal: '22' },
  { key: 'blur', label: 'Activar blur general', kind: 'boolean', defaultVal: 'true' },
  { key: 'blurStrengthPx', label: 'Fuerza del blur', kind: 'range', min: 10, max: 50, step: 1, unit: 'px', defaultVal: '25' },
  { key: 'blurQuality', label: 'Calidad del blur', kind: 'enum', options: ['HIGH', 'LOW'], defaultVal: 'HIGH' },
  { key: 'enableProgressiveBlur', label: 'Blur progresivo', kind: 'boolean', defaultVal: 'true' },
  { key: 'elementBlur', label: 'Blur en bloques', kind: 'boolean', defaultVal: 'true' },
  { key: 'bottomBar', label: 'Barra inferior de Mochy', kind: 'enum', options: ['MODULE', 'FROSTED'], defaultVal: 'MODULE' },
  {
    key: 'playerStyle',
    label: 'Estilo del reproductor',
    kind: 'enum',
    options: ['MODULE', 'FLAGSHIP', 'POSTER', 'TURNTABLE', 'TIMELINE', 'LYRICS', 'CLASSIC', 'VIDEO', 'BEDSIDE', 'BEDSIDE_TILES', 'IPOD'],
    defaultVal: 'MODULE',
  },
  { key: 'homeStyle', label: 'Estilo pantalla Inicio', kind: 'enum', options: ['MOCHYY', 'LISTEN_NOW', 'HOP_IN'], defaultVal: 'MOCHYY' },
  { key: 'playlistStyle', label: 'Estilo de playlists', kind: 'enum', options: ['FLOW', 'CLASSIC', 'MINIMAL'], defaultVal: 'FLOW' },
  { key: 'lyricsMotionStyle', label: 'Animación de letras', kind: 'enum', options: ['MOTION', 'LEGACY', 'BORING', 'PLAIN'], defaultVal: 'MOTION' },
  { key: 'flagshipBackground', label: 'Fondo Flagship', kind: 'enum', options: ['AMBIENT', 'APPLE_MUSIC', 'COVER_GRADIENT', 'DARK_GRADIENT', 'SOLID'], defaultVal: 'AMBIENT' },
  { key: 'playerBackground', label: 'Fondo reproductor', kind: 'enum', options: ['AMBIENT', 'APPLE_MUSIC', 'COVER_GRADIENT', 'DARK_GRADIENT', 'SOLID'], defaultVal: 'AMBIENT' },
  { key: 'ipodTheme', label: 'Carcasa iPod', kind: 'enum', options: ['SILVER', 'BLACK', 'U2', 'TRUE_DARK'], defaultVal: 'SILVER', ipodOnly: true },
  { key: 'ipodWheelColor', label: 'Rueda iPod', kind: 'enum', options: ['THEME', 'WHITE', 'BLACK', 'RED'], defaultVal: 'THEME', ipodOnly: true },
];

const RESERVED_KEYS = new Set(['quality', 'atmos']);

const HEX_COLOR_VALUE_RE = /^#[0-9a-fA-F]{3,8}$/;
const MOCHY_COLOR_TOKENS = new Set(['cover', 'played', 'remaining', 'accent', 'ink', 'inkSoft', 'chip']);
const isColorOptionValue = (val: string) =>
  HEX_COLOR_VALUE_RE.test(val.trim()) || MOCHY_COLOR_TOKENS.has(val.trim());

const PREDEFINED_PALETTE_CHOICES: { value: string; label: string }[] = [
  { value: '#FF5FD2', label: 'Rosa Neón (#FF5FD2)' },
  { value: '#38BDF8', label: 'Azul Cielo (#38BDF8)' },
  { value: '#A855F7', label: 'Violeta (#A855F7)' },
  { value: '#22C55E', label: 'Verde Neón (#22C55E)' },
  { value: '#F59E0B', label: 'Ámbar (#F59E0B)' },
  { value: '#F43F5E', label: 'Coral (#F43F5E)' },
  { value: '#000101', label: 'Negro Obsidiana (#000101)' },
  { value: '#FFFFFF', label: 'Blanco (#FFFFFF)' },
  { value: 'accent', label: 'Acento Mochy (accent)' },
  { value: 'cover', label: 'Color portada (cover)' },
  { value: 'played', label: 'Progreso reproducido (played)' },
  { value: 'ink', label: 'Texto principal (ink)' },
];

interface LayerColorSlot {
  slotId: string;
  layerId: string;
  layerName: string;
  propKey:
    | 'color'
    | 'fillColor'
    | 'strokeColor'
    | 'activeColor'
    | 'trackColor'
    | 'iconColor'
    | 'queueArtistColor'
    | 'glassFallbackTint';
  propLabel: string;
  currentValue: string;
}

function getLayerColorSlots(layers: LayerNode[]): LayerColorSlot[] {
  const slots: LayerColorSlot[] = [];
  const pushSlot = (
    layer: LayerNode,
    propKey: LayerColorSlot['propKey'],
    propLabel: string,
    currentValue: string | undefined
  ) => {
    slots.push({
      slotId: `${layer.id}::${propKey}`,
      layerId: layer.id,
      layerName: layer.name || layer.type,
      propKey,
      propLabel,
      currentValue: currentValue || '',
    });
  };

  for (const layer of layers) {
    switch (layer.type) {
      case 'title':
      case 'artist':
      case 'album':
      case 'text':
      case 'time':
        pushSlot(layer, 'color', 'Color texto', layer.props.color);
        break;
      case 'visualizer':
        pushSlot(layer, 'color', 'Color espectro', layer.props.color);
        break;
      case 'progress':
      case 'volume':
        pushSlot(layer, 'color', 'Barra activa', layer.props.color);
        pushSlot(layer, 'trackColor', 'Fondo barra', layer.props.trackColor);
        break;
      case 'controls':
        pushSlot(layer, 'iconColor', 'Color iconos', layer.props.iconColor);
        pushSlot(layer, 'color', 'Fondo botones', layer.props.color);
        break;
      case 'lyrics':
        pushSlot(layer, 'activeColor', 'Línea activa', layer.props.activeColor);
        pushSlot(layer, 'color', 'Línea inactiva', layer.props.color);
        break;
      case 'box':
      case 'shape':
        pushSlot(layer, 'fillColor', 'Relleno', layer.props.fillColor);
        pushSlot(layer, 'strokeColor', 'Borde', layer.props.strokeColor);
        if ((layer.filters?.glassFrost ?? 0) > 0) {
          pushSlot(layer, 'glassFallbackTint', 'Tinte Glass', layer.filters.glassFallbackTint);
        }
        break;
      case 'button':
        pushSlot(layer, 'color', 'Icono / texto', layer.props.color);
        pushSlot(layer, 'fillColor', 'Fondo botón', layer.props.fillColor);
        pushSlot(layer, 'strokeColor', 'Borde botón', layer.props.strokeColor);
        break;
      case 'bottomBar':
        pushSlot(layer, 'color', 'Texto / iconos', layer.props.color);
        pushSlot(layer, 'fillColor', 'Fondo cápsulas', layer.props.fillColor);
        break;
      case 'path':
        pushSlot(layer, 'color', 'Relleno SVG', layer.props.color);
        pushSlot(layer, 'strokeColor', 'Trazo SVG', layer.props.strokeColor);
        break;
      case 'cover':
        pushSlot(layer, 'strokeColor', 'Borde portada', layer.props.strokeColor);
        break;
      case 'queue':
        pushSlot(layer, 'color', 'Títulos cola', layer.props.color);
        pushSlot(layer, 'queueArtistColor', 'Artistas cola', layer.props.queueArtistColor);
        break;
      case 'blur':
        pushSlot(layer, 'glassFallbackTint', 'Color tinte', layer.filters?.glassFallbackTint);
        break;
      default:
        break;
    }
  }
  return slots;
}

function applyLayerColorSlotValue(
  layer: LayerNode,
  propKey: LayerColorSlot['propKey'],
  nextValue: string
): LayerNode {
  if (propKey === 'glassFallbackTint') {
    return {
      ...layer,
      filters: {
        ...layer.filters,
        glassFallbackTint: nextValue,
      },
    };
  }
  return {
    ...layer,
    props: {
      ...layer.props,
      [propKey]: nextValue,
    },
  };
}

const readImageAsDataUrl = (file: File, onLoad: (dataUrl: string) => void) => {
  const reader = new FileReader();
  reader.onload = () => {
    if (typeof reader.result === 'string') onLoad(reader.result);
  };
  reader.readAsDataURL(file);
};

interface LookGlassOverridesEditorProps {
  look?: Partial<Record<MochyLookOverrideKey, string>>;
  glass?: MochyGlassOverride;
  projectGlass?: MochyProject['glass'];
  projectPlayerStyle?: string;
  onChangeLook: (next: Partial<Record<MochyLookOverrideKey, string>>) => void;
  onChangeGlass: (next: MochyGlassOverride) => void;
}

const LookGlassOverridesEditor: React.FC<LookGlassOverridesEditorProps> = ({
  look = {},
  glass = {},
  projectGlass,
  projectPlayerStyle,
  onChangeLook,
  onChangeGlass,
}) => {
  const isIpodActive = projectPlayerStyle === 'IPOD' || look.playerStyle === 'IPOD';
  const availableFields = LOOK_OVERRIDE_FIELDS.filter(
    (f) => !('ipodOnly' in f && f.ipodOnly) || isIpodActive
  );
  const addableFields = availableFields.filter((f) => look[f.key] === undefined);

  const [selectedLookKey, setSelectedLookKey] = useState<MochyLookOverrideKey>(
    addableFields[0]?.key || 'accentColor'
  );
  const effectiveAddKey =
    addableFields.some((f) => f.key === selectedLookKey)
      ? selectedLookKey
      : addableFields[0]?.key || 'accentColor';

  const declaredGlassUniformKeys = Object.keys(projectGlass?.uniforms || {});
  const currentUniformEntries = Object.entries(glass.uniforms || {}).filter(([uk]) =>
    declaredGlassUniformKeys.includes(uk)
  );
  const addableUniformKeys = declaredGlassUniformKeys.filter(
    (uk) => glass.uniforms?.[uk] === undefined
  );
  const [selectedUniformKey, setSelectedUniformKey] = useState<string>(addableUniformKeys[0] || '');
  const [selectedGlassPresetId, setSelectedGlassPresetId] = useState<string>(GLASS_PRESETS[0].id);
  const effectiveUniformKey =
    addableUniformKeys.includes(selectedUniformKey)
      ? selectedUniformKey
      : addableUniformKeys[0] || '';

  const activeLookEntries = Object.entries(look) as [MochyLookOverrideKey, string][];

  return (
    <div className="p-2.5 rounded-[6px] bg-[var(--studio-bg)] border border-[var(--studio-hairline-strong)] space-y-2.5 text-[11px]">
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[var(--studio-text-secondary)] font-medium" title="look">Apariencia general de Mochy</span>
          {addableFields.length > 0 && (
            <div className="flex items-center gap-1">
              <select
                value={effectiveAddKey}
                onChange={(e) => setSelectedLookKey(e.target.value as MochyLookOverrideKey)}
                className="bg-[var(--studio-deep)] border border-[var(--studio-hairline)] rounded-[6px] px-1.5 py-0.5 text-[10px] text-[var(--studio-text)]"
              >
                {addableFields.map((f) => (
                  <option key={f.key} value={f.key}>
                    {f.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  const meta = availableFields.find((f) => f.key === effectiveAddKey);
                  if (!meta || look[meta.key] !== undefined) return;
                  onChangeLook({
                    ...look,
                    [meta.key]: meta.defaultVal,
                  });
                }}
                className="px-2 py-0.5 rounded-[6px] bg-[var(--studio-raised)] hover:bg-[var(--studio-raised)] text-[var(--studio-text)] text-[10px] whitespace-nowrap"
              >
                + Añadir
              </button>
            </div>
          )}
        </div>

        {activeLookEntries.length === 0 ? (
          <div className="text-[10px] text-[var(--studio-text-muted)]">
            Sin cambios en look. Añade uno arriba si esta opción debe cambiar acento, negro puro, bordes o estilo de Mochy.
          </div>
        ) : (
          <div className="space-y-1.5">
            {activeLookEntries.map(([k, val]) => {
              const meta = LOOK_OVERRIDE_FIELDS.find((f) => f.key === k);
              const removeBtn = (
                <button
                  type="button"
                  title="Quitar ajuste"
                  onClick={() => {
                    const next = { ...look };
                    delete next[k];
                    onChangeLook(next);
                  }}
                  className="text-[var(--studio-text-muted)] hover:text-rose-700 dark:text-rose-300 p-0.5 shrink-0"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              );

              if (!meta) return null;

              if (meta.kind === 'color6') {
                return (
                  <div key={k} className="flex items-center gap-2 bg-[var(--studio-card-soft)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-1">
                    <div className="flex-1 min-w-0">
                      <ColorField
                        label={meta.label}
                        value={val}
                        onChange={(nextHex) => onChangeLook({ ...look, [k]: nextHex.slice(0, 7) })}
                        fallback="#FF5FD2"
                        allowAlpha={false}
                        compact
                      />
                    </div>
                    {removeBtn}
                  </div>
                );
              }

              if (meta.kind === 'boolean') {
                return (
                  <div key={k} className="flex items-center justify-between gap-2 bg-[var(--studio-card-soft)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-1">
                    <label className="flex items-center gap-2 cursor-pointer text-[var(--studio-text)]">
                      <input
                        type="checkbox"
                        checked={val === 'true'}
                        onChange={(e) => onChangeLook({ ...look, [k]: String(e.target.checked) })}
                      />
                      <span>{meta.label}</span>
                    </label>
                    {removeBtn}
                  </div>
                );
              }

              if (meta.kind === 'range') {
                const numVal = Number.isFinite(Number(val)) ? Number(val) : Number(meta.defaultVal);
                return (
                  <div key={k} className="flex items-center gap-2 bg-[var(--studio-card-soft)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-1">
                    <div className="flex-1 min-w-0">
                      <RangeNumberInput
                        label={meta.label}
                        value={numVal}
                        min={meta.min}
                        max={meta.max}
                        step={meta.step}
                        unit={meta.unit}
                        showSlider
                        compact
                        onChange={(num) => onChangeLook({ ...look, [k]: String(num) })}
                      />
                    </div>
                    {removeBtn}
                  </div>
                );
              }

              return (
                <div key={k} className="flex items-center justify-between gap-2 bg-[var(--studio-card-soft)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-1">
                  <span className="text-[var(--studio-text-secondary)] truncate">{meta.label}</span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <select
                      value={meta.options.includes(val) ? val : meta.defaultVal}
                      onChange={(e) => onChangeLook({ ...look, [k]: e.target.value })}
                      className="bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] px-1.5 py-0.5 font-mono text-[10px] text-[var(--studio-text)]"
                    >
                      {meta.options.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                    {removeBtn}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Glass overrides ONLY when Glass AGSL is enabled in the user's skin */}
      <div className="pt-2 border-t border-[var(--studio-hairline)] space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[var(--studio-text-secondary)] font-medium" title="glass.agsl">Cristal líquido</span>
          {projectGlass?.enabled && addableUniformKeys.length > 0 && (
            <div className="flex items-center gap-1">
              <select
                value={effectiveUniformKey}
                onChange={(e) => setSelectedUniformKey(e.target.value)}
                className="bg-[var(--studio-deep)] border border-[var(--studio-hairline)] rounded-[6px] px-1.5 py-0.5 font-mono text-[10px] text-[var(--studio-text)]"
              >
                {addableUniformKeys.map((uk) => (
                  <option key={uk} value={uk}>
                    {uk}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  if (!effectiveUniformKey) return;
                  const baseVal = projectGlass?.uniforms?.[effectiveUniformKey] ?? 0.35;
                  onChangeGlass({
                    ...glass,
                    uniforms: { ...(glass.uniforms || {}), [effectiveUniformKey]: baseVal },
                  });
                }}
                className="px-2 py-0.5 rounded-[6px] bg-[var(--studio-raised)] hover:bg-[var(--studio-raised)] text-[var(--studio-text)] text-[10px] whitespace-nowrap"
              >
                + Uniform
              </button>
            </div>
          )}
        </div>

        {!projectGlass?.enabled ? (
          <div className="text-[10px] text-[var(--studio-text-muted)]">
            Activa el shader de cristal en la pestaña Shaders si quieres que esta opción ajuste su desenfoque o reflejo.
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-1.5 bg-[var(--studio-card-soft)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-1.5">
              <span className="text-[10px] text-[var(--studio-text-secondary)]">Preset de cristal:</span>
              <div className="flex items-center gap-1">
                <select
                  value={selectedGlassPresetId}
                  onChange={(e) => setSelectedGlassPresetId(e.target.value)}
                  className="bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] px-1.5 py-0.5 text-[10px] text-[var(--studio-text)]"
                >
                  {GLASS_PRESETS.map((gp) => (
                    <option key={gp.id} value={gp.id}>
                      {gp.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    const preset = GLASS_PRESETS.find((gp) => gp.id === selectedGlassPresetId);
                    if (!preset) return;
                    onChangeGlass({
                      blur: preset.blur,
                      margin: preset.margin,
                      uniforms: { ...preset.uniforms },
                    });
                  }}
                  className="px-2 py-0.5 rounded-[6px] bg-[var(--studio-accent)] hover:bg-[var(--studio-accent)] text-white text-[10px] font-medium whitespace-nowrap"
                >
                  Aplicar
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="flex items-center gap-1.5 text-[10px] text-[var(--studio-text-secondary)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={glass.blur !== undefined}
                    onChange={(e) =>
                      onChangeGlass({
                        ...glass,
                        blur: e.target.checked ? (projectGlass.blur ?? 12) : undefined,
                      })
                    }
                  />
                  <span title="blur">Cambiar desenfoque</span>
                </label>
                {glass.blur !== undefined && (
                  <RangeNumberInput
                    value={glass.blur}
                    min={0}
                    max={40}
                    step={0.5}
                    unit="dp"
                    showSlider
                    compact
                    onChange={(num) => onChangeGlass({ ...glass, blur: num })}
                  />
                )}
              </div>
              <div className="space-y-1">
                <label className="flex items-center gap-1.5 text-[10px] text-[var(--studio-text-secondary)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={glass.margin !== undefined}
                    onChange={(e) =>
                      onChangeGlass({
                        ...glass,
                        margin: e.target.checked ? (projectGlass.margin ?? 16) : undefined,
                      })
                    }
                  />
                  <span>Cambiar margen</span>
                </label>
                {glass.margin !== undefined && (
                  <RangeNumberInput
                    value={glass.margin}
                    min={0}
                    max={64}
                    step={1}
                    unit="dp"
                    showSlider
                    compact
                    onChange={(num) => onChangeGlass({ ...glass, margin: num })}
                  />
                )}
              </div>
            </div>

            {currentUniformEntries.map(([uk, uv]) => {
              const isDp = uk === 'bevel' || uk === 'strength';
              return (
                <div key={uk} className="flex items-center gap-2 bg-[var(--studio-card-soft)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-1">
                  <div className="flex-1 min-w-0">
                    <RangeNumberInput
                      label={uk}
                      value={uv}
                      min={isDp ? 4 : -10}
                      max={isDp ? 40 : 10}
                      step={isDp ? 1 : 0.05}
                      unit={isDp ? 'dp' : undefined}
                      showSlider
                      compact
                      onChange={(num) =>
                        onChangeGlass({
                          ...glass,
                          uniforms: { ...(glass.uniforms || {}), [uk]: num },
                        })
                      }
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const nextU = { ...(glass.uniforms || {}) };
                      delete nextU[uk];
                      onChangeGlass({ ...glass, uniforms: nextU });
                    }}
                    className="text-[var(--studio-text-muted)] hover:text-rose-700 dark:text-rose-300 p-0.5 shrink-0"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export const BubbleSheetsStudio: React.FC<BubbleSheetsStudioProps> = ({
  project,
  onChangeProject,
  simTrack,
  simSettings,
  onChangeSimSetting,
}) => {
  const [subTab, setSubTab] = useState<MenusSubTab>('bubble');
  const [previewTab, setPreviewTab] = useState<PreviewTab>('menu');
  const [previewMenuOpen, setPreviewMenuOpen] = useState(false);
  const [expandedSettingIdx, setExpandedSettingIdx] = useState<number | null>(null);
  const [openOptionIdx, setOpenOptionIdx] = useState<number | null>(null);
  const [showOptionLayersByIdx, setShowOptionLayersByIdx] = useState<Record<number, boolean>>({});

  const [advancedSettingKeys, setAdvancedSettingKeys] = useState<Record<number, boolean>>({});
  const [selectedColorSlotByIdx, setSelectedColorSlotByIdx] = useState<Record<number, string>>({});
  const [selectedLayerBindByIdx, setSelectedLayerBindByIdx] = useState<Record<number, string>>({});
  const [selectedChoiceLayerByKey, setSelectedChoiceLayerByKey] = useState<Record<string, string>>({});

  const menuItems: MochyMenuItem[] = project.menuItems || DEFAULT_MENU_ITEMS();
  const menuStyle: MochyMenuStyleConfig = project.menuStyle || DEFAULT_MENU_STYLE();
  const menuButton: MochyMenuButtonConfig = project.menuButton || { side: project.menuSide };
  const sheetStyle: MochySheetStyleConfig = project.sheetStyle || DEFAULT_SHEET_STYLE();
  const sheetsMeta: MochySheetPagesConfig = project.sheets || DEFAULT_SHEETS_CONFIG();
  const accentCss = mochyHexToCss(project.look.accentColor, simTrack.accent);

  const layerColorSlots = React.useMemo(() => getLayerColorSlots(project.layers), [project.layers]);
  const coverLayers = project.layers.filter((l) => l.type === 'cover');
  const unlinkedCoverLayer = coverLayers.find((l) => !l.props.coverMenuKey);

  const updateMenuStyle = (patch: Partial<MochyMenuStyleConfig>, label: string) => {
    const next = { ...menuStyle, ...patch };
    setPreviewTab('menu');
    onChangeProject({ menuStyle: next, menuLayout: next.layout }, label);
  };

  const updateMenuButton = (patch: Partial<MochyMenuButtonConfig>, label: string) => {
    const next = { ...menuButton, ...patch };
    setPreviewTab('menu');
    onChangeProject({ menuButton: next, menuSide: next.side }, label);
  };

  const handleSelectTab = (t: MenusSubTab) => {
    setSubTab(t);
    setPreviewTab(t === 'bubble' ? 'menu' : 'settings');
  };

  const handleAddMenuItem = () => {
    if (menuItems.length >= MOCHY_LIMITS.MAX_MENU_ITEMS) return;
    const next: MochyMenuItem = {
      id: `menu-${Date.now()}`,
      title: 'Nueva acción',
      callerType: 'action',
      action: 'equalizer',
    };
    setPreviewTab('menu');
    onChangeProject({ menuItems: [...menuItems, next] }, 'Añadir ítem al Bubble Menu');
  };

  // Enforce >= 86% surface alpha preview hint as Mochy requires
  const sheetSurfaceCss = mochyHexToCss(sheetStyle.surface, 'rgba(20,22,29,0.92)');
  const sheetRowSurfaceCss = mochyHexToCss(sheetStyle.rowSurface, 'rgba(255,255,255,0.09)');
  const sheetDimOpacity = sheetStyle.enabled ? Math.max(0.2, Math.min(0.85, sheetStyle.dim)) : 0.55;
  const customiseSelectedCount = project.settings.filter(
    (s) => s.inCustomise !== false && !RESERVED_KEYS.has(s.key)
  ).length;

  // Compute live simulated Look & Glass overrides from simSettings
  const activeLookOverrides: Partial<Record<MochyLookOverrideKey, string>> = {};
  const activeGlassOverrides: MochyGlassOverride = {};
  for (const st of project.settings) {
    const val = simSettings[st.key] ?? st.defaultValue;
    if (st.type === 'toggle' && val === 'true') {
      if (st.look) Object.assign(activeLookOverrides, st.look);
      if (st.glass) {
        if (st.glass.blur !== undefined) activeGlassOverrides.blur = st.glass.blur;
        if (st.glass.margin !== undefined) activeGlassOverrides.margin = st.glass.margin;
        if (st.glass.uniforms) {
          activeGlassOverrides.uniforms = { ...(activeGlassOverrides.uniforms || {}), ...st.glass.uniforms };
        }
      }
    } else if (st.type === 'select' && st.options) {
      const picked = st.options.find((o) => o.value === val);
      if (picked?.look) Object.assign(activeLookOverrides, picked.look);
      if (picked?.glass) {
        if (picked.glass.blur !== undefined) activeGlassOverrides.blur = picked.glass.blur;
        if (picked.glass.margin !== undefined) activeGlassOverrides.margin = picked.glass.margin;
        if (picked.glass.uniforms) {
          activeGlassOverrides.uniforms = { ...(activeGlassOverrides.uniforms || {}), ...picked.glass.uniforms };
        }
      }
    }
  }

  const includeMenus = project.includeMenus !== false;

  return (
    <div className="flex-1 overflow-y-auto studio-scroll-area bg-[var(--studio-bg)] safe-px py-3 sm:p-5 studio-compact-pad text-[var(--studio-text)]">
      <div className="max-w-6xl mx-auto studio-split-grid">
        {/* Left Column: Include Toggle + 3 dedicated sections */}
        <div className="studio-split-controls order-2 lg:order-1 space-y-4 min-w-0">
          <div className="bg-[var(--studio-deep)] border border-[var(--studio-hairline)] rounded-[8px] px-3.5 py-2.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white">Menús y Opciones</div>
              <div className="text-[11px] text-[var(--studio-text-secondary)] truncate">
                Desactívalo si solo deseas editar y exportar el reproductor.
              </div>
            </div>
            <IncludeModuleToggle
              checked={includeMenus}
              onChange={(next) =>
                onChangeProject(
                  { includeMenus: next },
                  next ? 'Incluir menús y opciones' : 'Excluir menús y opciones'
                )
              }
              checkedLabel="Incluir en la skin"
              uncheckedLabel="No incluir (omitido)"
            />
          </div>

          {!includeMenus && (
            <div className="px-3 py-2 rounded-[6px] bg-[var(--studio-bg)] border border-[var(--studio-hairline)] text-[11px] text-[var(--studio-text-secondary)]">
              Módulo de <span className="font-mono text-[var(--studio-text)]">Menús y Opciones</span> excluido de la exportación. Solo se exportará el reproductor principal.
            </div>
          )}

          <div className="grid grid-cols-2 gap-1 bg-[var(--studio-bg)] p-1 rounded-[8px] border border-[var(--studio-hairline)]">
            {(
              [
                { id: 'bubble', label: '1. Bubble', icon: Sparkles },
                { id: 'settings', label: '2. Opciones', icon: SlidersHorizontal },
              ] as const
            ).map((t) => {
              const TabIcon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleSelectTab(t.id)}
                  className={`py-1.5 px-2.5 rounded-[6px] text-xs font-medium transition-colors whitespace-nowrap flex items-center justify-center gap-1.5 ${
                    subTab === t.id
                      ? 'bg-[var(--studio-accent)] text-white border border-[#2680eb]/50 shadow-inner'
                      : 'text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-raised)]'
                  }`}
                >
                  <TabIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* 1. Bubble Menu (menuStyle + menuButton + menu) */}
          {subTab === 'bubble' && (
            <div className="space-y-4">
              <section className="bg-[var(--studio-card)] border border-[var(--studio-hairline)] rounded-[8px] p-4 space-y-4 shadow-none">
                <div className="flex items-center justify-between border-b border-[var(--studio-hairline)] pb-3 gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-white" title="Claves oficiales: menuStyle + menu">Menú Bubble</h2>
                    <p className="text-[11px] text-[var(--studio-text-secondary)]">
                      {`Diseño desplegable y hasta ${MOCHY_LIMITS.MAX_MENU_ITEMS} botones configurables.`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddMenuItem}
                    disabled={menuItems.length >= MOCHY_LIMITS.MAX_MENU_ITEMS}
                    className="px-2.5 py-1.5 rounded-[6px] bg-[var(--studio-accent)] hover:bg-[var(--studio-accent)] disabled:opacity-40 text-white text-xs font-medium flex items-center gap-1 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{`Añadir (${menuItems.length}/${MOCHY_LIMITS.MAX_MENU_ITEMS})`}</span>
                  </button>
                </div>

                {/* 1-Click Bubble Style Presets (only layout-supported properties) */}
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[10px] font-medium text-[var(--studio-text-muted)]">
                    <Sparkles className="w-3 h-3 text-[var(--studio-text-muted)]" />
                    <span>Estilos rápidos</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() =>
                        updateMenuStyle(
                          {
                            layout: 'pill',
                            dim: 0.45,
                            backdropBlur: 24,
                            glass: 24,
                            corner: 28,
                            size: 42,
                            gap: 10,
                            stroke: 1,
                            atBottom: true,
                          },
                          'Estilo Bubble Píldoras Cristal'
                        )
                      }
                      className="px-2.5 py-2 rounded-[6px] bg-[var(--studio-bg)] hover:bg-[var(--studio-hover)] border border-[var(--studio-hairline)] text-left transition-colors"
                    >
                      <div className="font-medium text-[var(--studio-text)] truncate">Píldoras Cristal</div>
                      <div className="text-[10px] text-[var(--studio-text-muted)] truncate">Glass 24 · Abajo</div>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateMenuStyle(
                          {
                            layout: 'grid',
                            columns: 2,
                            dim: 0.55,
                            backdropBlur: 28,
                            glass: 18,
                            corner: 20,
                            gap: 10,
                            stroke: 1,
                            atBottom: true,
                          },
                          'Estilo Bubble Grid 2xN'
                        )
                      }
                      className="px-2.5 py-2 rounded-[6px] bg-[var(--studio-bg)] hover:bg-[var(--studio-hover)] border border-[var(--studio-hairline)] text-left transition-colors"
                    >
                      <div className="font-medium text-[var(--studio-text)] truncate">Cuadrícula 2×N</div>
                      <div className="text-[10px] text-[var(--studio-text-muted)] truncate">Botones grandes</div>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateMenuStyle(
                          {
                            layout: 'stack',
                            dim: 0.35,
                            backdropBlur: 16,
                            glass: 0,
                            corner: 14,
                            size: 38,
                            gap: 6,
                            stroke: 0.5,
                            atBottom: false,
                          },
                          'Estilo Bubble Lista Compacta'
                        )
                      }
                      className="px-2.5 py-2 rounded-[6px] bg-[var(--studio-bg)] hover:bg-[var(--studio-hover)] border border-[var(--studio-hairline)] text-left transition-colors"
                    >
                      <div className="font-medium text-[var(--studio-text)] truncate">Lista Compacta</div>
                      <div className="text-[10px] text-[var(--studio-text-muted)] truncate">Arriba · Sin glass</div>
                    </button>
                  </div>
                </div>

                {(() => {
                  const layoutFields = getMenuFieldsForLayout(menuStyle.layout);
                  const cornerAutoDefault =
                    menuStyle.layout === 'stack'
                      ? 'círculo'
                      : menuStyle.layout === 'pill'
                      ? '50 dp'
                      : '24 dp';
                  const geometrySummary = [
                    `Glass ${menuStyle.glass} dp`,
                    menuStyle.corner === undefined ? 'Esquinas Auto' : `Esquinas ${menuStyle.corner} dp`,
                    menuStyle.stroke > 0 ? `Borde ${menuStyle.stroke} dp` : 'Sin borde',
                  ].join(' · ');
                  const colorsSummary = menuStyle.fill ? 'Personalizados' : 'Auto Mochy';

                  return (
                    <>
                      {/* Essential controls always visible */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs items-start">
                        <label className="block" title="Clave oficial: menuStyle.layout">
                          <span className="text-[11px] text-[var(--studio-text-secondary)]">Diseño</span>
                          <select
                            value={menuStyle.layout}
                            onChange={(e) =>
                              updateMenuStyle({ layout: e.target.value as MochyMenuStyleConfig['layout'] }, 'Layout Bubble')
                            }
                            className="mt-1 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-1.5 text-[var(--studio-text)]"
                          >
                            <option value="stack">Lista</option>
                            <option value="pill">Píldoras</option>
                            <option value="card">Tarjeta</option>
                            <option value="grid">Cuadrícula</option>
                          </select>
                        </label>

                        {layoutFields.has('columns') && (
                          <label className="block" title="Clave oficial: menuStyle.columns">
                            <span className="text-[11px] text-[var(--studio-text-secondary)]">Columnas</span>
                            <select
                              value={menuStyle.columns ?? 2}
                              onChange={(e) =>
                                updateMenuStyle({ columns: Number(e.target.value) as 2 | 3 }, 'Columnas Bubble')
                              }
                              className="mt-1 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-1.5 text-[var(--studio-text)]"
                            >
                              <option value={2}>2 columnas</option>
                              <option value={3}>3 columnas</option>
                            </select>
                          </label>
                        )}

                        <RangeNumberInput
                          label="Oscurecimiento"
                          manifestKey="menuStyle.dim"
                          value={menuStyle.dim}
                          min={0}
                          max={0.92}
                          step={0.01}
                          defaultValue={0.72}
                          showMetaHint
                          showSlider
                          onChange={(num) => updateMenuStyle({ dim: num }, 'Dim Bubble')}
                        />

                        <RangeNumberInput
                          label="Desenfoque de fondo"
                          manifestKey="menuStyle.backdropBlur"
                          value={menuStyle.backdropBlur}
                          min={0}
                          max={60}
                          unit="dp"
                          defaultValue={0}
                          showMetaHint
                          showSlider
                          onChange={(num) => updateMenuStyle({ backdropBlur: num }, 'Blur fondo Bubble')}
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-xs">
                        <label className="flex items-center gap-1.5 cursor-pointer" title="Clave oficial: menuStyle.atBottom">
                          <input
                            type="checkbox"
                            checked={menuStyle.atBottom}
                            onChange={(e) => updateMenuStyle({ atBottom: e.target.checked }, 'Anclar abajo')}
                          />
                          <span>Anclar abajo</span>
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer" title="Clave oficial: menuStyle.showDefaults">
                          <input
                            type="checkbox"
                            checked={menuStyle.showDefaults}
                            onChange={(e) => updateMenuStyle({ showDefaults: e.target.checked }, 'Mostrar defaults')}
                          />
                          <span>Incluir ítems base de Mochy</span>
                        </label>
                        <label
                          className="px-2 py-1 rounded-[6px] bg-[var(--studio-bg)] border border-[var(--studio-hairline)] hover:border-[#6A6A6A] cursor-pointer text-[11px] flex items-center gap-1.5"
                          title="Clave oficial: menuStyle.triggerIcon"
                        >
                          <Upload className="w-3 h-3" />
                          <span>{menuStyle.triggerIconDataUrl ? 'Cambiar icono' : 'Icono del botón'}</span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/gif"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) readImageAsDataUrl(file, (url) => updateMenuStyle({ triggerIconDataUrl: url }, 'Subir triggerIcon'));
                            }}
                          />
                        </label>
                        {menuStyle.triggerIconDataUrl && (
                          <button
                            type="button"
                            onClick={() => updateMenuStyle({ triggerIconDataUrl: undefined }, 'Quitar triggerIcon')}
                            className="text-[10px] text-rose-700 dark:text-rose-300 hover:underline"
                          >
                            Quitar icono
                          </button>
                        )}
                      </div>

                      {/* Accordion 1: Cristal, bordes y forma */}
                      <CollapsibleSection
                        title="Cristal, bordes y forma"
                        summary={geometrySummary}
                        tooltip="Ajustes de cristal, esquinas, tamaño, espaciado y borde de menuStyle"
                        subtle
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs items-start">
                          <div className="flex items-start gap-1.5">
                            <div className="flex-1 min-w-0">
                              <RangeNumberInput
                                label="Cristal de ítems"
                                manifestKey="menuStyle.glass"
                                value={menuStyle.glass}
                                min={0}
                                max={60}
                                unit="dp"
                                defaultValue={24}
                                showMetaHint
                                showSlider
                                onChange={(num) => updateMenuStyle({ glass: num }, 'Glass Bubble')}
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() => updateMenuStyle({ glass: menuStyle.glass === 24 ? 0 : 24 }, 'Glass 24dp')}
                              className={`mt-5 px-2 py-1 rounded-[6px] border text-[10px] font-mono shrink-0 ${
                                menuStyle.glass === 24
                                  ? 'bg-[var(--studio-accent)] border-[var(--studio-accent)] text-white'
                                  : 'bg-[var(--studio-bg)] border-[var(--studio-hairline)] text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)]'
                              }`}
                              title="Activar cristal estándar Mochy de 24 dp"
                            >
                              24
                            </button>
                          </div>

                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[11px] text-[var(--studio-text-secondary)]">
                              <span title="Clave oficial: menuStyle.corner">Esquinas</span>
                              <label className="flex items-center gap-1 text-[10px] text-[var(--studio-text-muted)] cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={menuStyle.corner === undefined}
                                  onChange={(e) =>
                                    updateMenuStyle(
                                      { corner: e.target.checked ? undefined : menuStyle.layout === 'pill' ? 50 : 24 },
                                      'Esquinas Auto Bubble'
                                    )
                                  }
                                />
                                <span>Auto</span>
                              </label>
                            </div>
                            {menuStyle.corner === undefined ? (
                              <div className="px-2 py-1.5 rounded-[6px] bg-[var(--studio-bg)] border border-[var(--studio-hairline)] text-[10px] font-mono text-[var(--studio-text-muted)]">
                                {`Auto (${cornerAutoDefault})`}
                              </div>
                            ) : (
                              <RangeNumberInput
                                manifestKey="menuStyle.corner"
                                value={menuStyle.corner}
                                min={0}
                                max={60}
                                unit="dp"
                                defaultValue={menuStyle.layout === 'pill' ? 50 : 24}
                                showMetaHint
                                showSlider
                                onChange={(num) => updateMenuStyle({ corner: num }, 'Esquinas Bubble')}
                              />
                            )}
                          </div>

                          {layoutFields.has('size') && (
                            <div className="space-y-1">
                              <div className="flex items-center justify-between text-[11px] text-[var(--studio-text-secondary)]">
                                <span title="Clave oficial: menuStyle.size">Tamaño</span>
                                <label className="flex items-center gap-1 text-[10px] text-[var(--studio-text-muted)] cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={menuStyle.size === undefined}
                                    onChange={(e) =>
                                      updateMenuStyle(
                                        { size: e.target.checked ? undefined : 42 },
                                        'Tamaño Auto Bubble'
                                      )
                                    }
                                  />
                                  <span>Auto</span>
                                </label>
                              </div>
                              {menuStyle.size === undefined ? (
                                <div className="px-2 py-1.5 rounded-[6px] bg-[var(--studio-bg)] border border-[var(--studio-hairline)] text-[10px] font-mono text-[var(--studio-text-muted)]">
                                  Auto (42 dp)
                                </div>
                              ) : (
                                <RangeNumberInput
                                  manifestKey="menuStyle.size"
                                  value={menuStyle.size}
                                  min={28}
                                  max={64}
                                  unit="dp"
                                  defaultValue={42}
                                  showMetaHint
                                  showSlider
                                  onChange={(num) => updateMenuStyle({ size: num }, 'Tamaño Bubble')}
                                />
                              )}
                            </div>
                          )}

                          {layoutFields.has('gap') && (
                            <RangeNumberInput
                              label="Espaciado"
                              manifestKey="menuStyle.gap"
                              value={menuStyle.gap ?? 10}
                              min={4}
                              max={28}
                              unit="dp"
                              defaultValue={10}
                              showMetaHint
                              showSlider
                              onChange={(num) => updateMenuStyle({ gap: num }, 'Gap Bubble')}
                            />
                          )}

                          <RangeNumberInput
                            label="Grosor del borde"
                            manifestKey="menuStyle.stroke"
                            value={menuStyle.stroke}
                            min={0.5}
                            max={6}
                            step={0.5}
                            unit="dp"
                            allowZero
                            defaultValue={0}
                            showMetaHint
                            showSlider
                            onChange={(num) => updateMenuStyle({ stroke: num }, 'Borde Bubble')}
                          />
                        </div>

                        <div className="flex items-center gap-2 text-[10.5px] text-[#B8C4D4] bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] px-2.5 py-1.5">
                          <ShieldAlert className="w-3.5 h-3.5 shrink-0 text-[var(--studio-text-muted)]" />
                          <span>
                            {menuStyle.showDefaults
                              ? 'Orden en Mochy: Letras, Cola, Aleatorio, Repetir → tus botones → Other menu y Edit player.'
                              : 'Ítems base ocultos: tus botones → Other menu y Edit player siempre permanecen visibles.'}
                          </span>
                        </div>
                      </CollapsibleSection>

                      {/* Accordion 2: Colores del menú */}
                      <CollapsibleSection
                        title="Colores del menú"
                        summary={colorsSummary}
                        tooltip="Colores de relleno, activo, iconos, etiquetas y borde en menuStyle"
                        subtle
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[11px] text-[var(--studio-text-secondary)]">
                              <span title="Clave oficial: menuStyle.fill">Fondo de burbujas</span>
                              <label className="flex items-center gap-1 text-[10px] text-[var(--studio-text-muted)] cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={!menuStyle.fill}
                                  onChange={(e) =>
                                    updateMenuStyle(
                                      { fill: e.target.checked ? undefined : '#CC161822' },
                                      'Fill Auto Bubble'
                                    )
                                  }
                                />
                                <span>Auto</span>
                              </label>
                            </div>
                            {!menuStyle.fill ? (
                              <div className="px-2 py-1.5 rounded-[6px] bg-[var(--studio-bg)] border border-[var(--studio-hairline)] text-[10px] font-mono text-[var(--studio-text-muted)]">
                                Color adaptativo automático
                              </div>
                            ) : (
                              <ColorField
                                label=""
                                manifestKey="menuStyle.fill"
                                value={menuStyle.fill}
                                onChange={(c) => updateMenuStyle({ fill: c }, 'Fill Bubble')}
                                fallback="#CC161822"
                                allowAlpha
                                allowTokens
                                compact
                                stacked
                              />
                            )}
                          </div>
                          <ColorField
                            label="Color activo"
                            manifestKey="menuStyle.activeFill"
                            value={menuStyle.activeFill}
                            onChange={(c) => updateMenuStyle({ activeFill: c }, 'ActiveFill Bubble')}
                            fallback="#FF5FD2"
                            allowAlpha
                            allowTokens
                            compact
                            stacked
                          />
                          <ColorField
                            label="Iconos"
                            manifestKey="menuStyle.ink"
                            value={menuStyle.ink}
                            onChange={(c) => updateMenuStyle({ ink: c }, 'Ink Bubble')}
                            fallback="#FFFFFF"
                            allowAlpha
                            allowTokens
                            compact
                            stacked
                          />
                          <ColorField
                            label="Texto de etiqueta"
                            manifestKey="menuStyle.labelColor"
                            value={menuStyle.labelColor}
                            onChange={(c) => updateMenuStyle({ labelColor: c }, 'LabelColor Bubble')}
                            fallback="#FFFFFF"
                            allowAlpha
                            allowTokens
                            compact
                            stacked
                          />
                          {layoutFields.has('labelFill') && (
                            <ColorField
                              label="Fondo de etiqueta"
                              manifestKey="menuStyle.labelFill"
                              value={menuStyle.labelFill || '#AA101218'}
                              onChange={(c) => updateMenuStyle({ labelFill: c }, 'LabelFill Bubble')}
                              fallback="#AA101218"
                              allowAlpha
                              allowTokens
                              compact
                              stacked
                            />
                          )}
                          <ColorField
                            label="Color del borde"
                            manifestKey="menuStyle.strokeColor"
                            value={menuStyle.strokeColor}
                            onChange={(c) => updateMenuStyle({ strokeColor: c }, 'StrokeColor Bubble')}
                            fallback="#33FFFFFF"
                            allowAlpha
                            allowTokens
                            compact
                            stacked
                          />
                        </div>
                      </CollapsibleSection>
                    </>
                  );
                })()}

                {/* Menu Items (up to 10, 30-char title limit, 12 callers, icon upload, when, accent string) */}
                <div className="space-y-2 pt-3 border-t border-[var(--studio-hairline)]">
                  {menuItems.map((item, idx) => {
                    const accentStr =
                      typeof item.accent === 'string' && item.accent.trim()
                        ? item.accent.trim()
                        : item.accentColor || (item.accent === true ? 'accent' : '');
                    const hasAccent = accentStr.length > 0;
                    return (
                      <div
                        key={item.id}
                        className="p-2.5 rounded bg-[var(--studio-card)] border border-[var(--studio-hairline)] space-y-2 text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            maxLength={30}
                            value={item.title}
                            onChange={(e) => {
                              const next = menuItems.map((m, i) =>
                                i === idx ? { ...m, title: e.target.value.slice(0, 30) } : m
                              );
                              onChangeProject({ menuItems: next }, 'Editar título de menú');
                            }}
                            placeholder="Título (máx. 30 caracteres)"
                            className="flex-1 bg-[var(--studio-deep)] border border-[var(--studio-hairline)] rounded px-2 py-1 text-[var(--studio-text)]"
                          />
                          <span className="text-[10px] font-mono text-[#909090] tabular-nums">
                            {item.title.length}/30
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onChangeProject(
                                { menuItems: menuItems.filter((_, i) => i !== idx) },
                                'Quitar ítem de menú'
                              )
                            }
                            className="p-1 rounded hover:bg-rose-500/20 text-[var(--studio-text-secondary)] hover:text-rose-700 dark:text-rose-300"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <CallerSelector
                          context="menu"
                          project={project}
                          compact
                          value={item}
                          onChange={(callerPatch) => {
                            const next = menuItems.map((m, i) =>
                              i === idx ? { ...m, ...callerPatch } : m
                            );
                            onChangeProject({ menuItems: next }, 'Caller Bubble Menu');
                          }}
                        />

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 items-center">
                          <input
                            type="text"
                            value={item.when || ''}
                            onChange={(e) => {
                              const next = menuItems.map((m, i) =>
                                i === idx ? { ...m, when: e.target.value } : m
                              );
                              onChangeProject({ menuItems: next }, 'Condición when en menú');
                            }}
                            placeholder="when (ej. @playing, @liked)"
                            className="bg-[var(--studio-deep)] border border-[var(--studio-hairline)] rounded px-2 py-1 font-mono text-[11px]"
                          />

                          <div className="flex flex-wrap items-center gap-2">
                            <label className="flex items-center gap-1 text-[11px] text-[var(--studio-text-secondary)] cursor-pointer whitespace-nowrap">
                              <input
                                type="checkbox"
                                checked={hasAccent}
                                onChange={(e) => {
                                  const next = menuItems.map((m, i) =>
                                    i === idx
                                      ? {
                                          ...m,
                                          accent: e.target.checked ? 'accent' : undefined,
                                          accentColor: undefined,
                                        }
                                      : m
                                  );
                                  onChangeProject({ menuItems: next }, 'Color acento ítem menú');
                                }}
                              />
                              <span>Accent</span>
                            </label>
                            {hasAccent && (
                              <div className="flex-1 min-w-[140px]">
                                <ColorField
                                  label=""
                                  value={accentStr}
                                  onChange={(val) => {
                                    const next = menuItems.map((m, i) =>
                                      i === idx ? { ...m, accent: val, accentColor: undefined } : m
                                    );
                                    onChangeProject({ menuItems: next }, 'Color acento en menú');
                                  }}
                                  fallback="accent"
                                  allowAlpha
                                  allowTokens
                                  compact
                                />
                              </div>
                            )}
                            <label className="ml-auto px-1.5 py-0.5 rounded bg-[var(--studio-deep)] border border-[var(--studio-hairline)] cursor-pointer text-[10px] text-[#CCC] hover:text-[var(--studio-text)] shrink-0">
                              {item.iconDataUrl ? 'Icono ✓' : '+ Icono'}
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) {
                                    readImageAsDataUrl(file, (url) => {
                                      const next = menuItems.map((m, i) =>
                                        i === idx ? { ...m, iconDataUrl: url } : m
                                      );
                                      onChangeProject({ menuItems: next }, 'Icono en ítem de menú');
                                    });
                                  }
                                }}
                              />
                            </label>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Player menuButton (Chevron configuration) */}
              <CollapsibleSection
                title="Botón chevron del reproductor"
                summary={
                  menuButton.side === 'hidden'
                    ? 'Oculto'
                    : `${menuButton.side === 'start' ? 'Izquierda' : 'Derecha'} · ${menuButton.size ?? 36} dp`
                }
                tooltip="Clave oficial: menuButton — Posición, tamaño, colores e imagen personalizada"
                className="shadow-none"
              >
                <p className="text-[11px] text-[var(--studio-text-secondary)]">
                  Personaliza la posición, el tamaño, los colores o reemplaza la flecha por imágenes propias.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs items-start">
                  <label className="block" title="Clave oficial: menuButton.side">
                    <span className="text-[11px] text-[var(--studio-text-secondary)]">Posición</span>
                    <select
                      value={menuButton.side}
                      onChange={(e) =>
                        updateMenuButton(
                          { side: e.target.value as MochyMenuButtonConfig['side'] },
                          'Posición botón menú'
                        )
                      }
                      className="mt-1 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-1.5 text-[var(--studio-text)]"
                    >
                      <option value="end">Derecha</option>
                      <option value="start">Izquierda</option>
                      <option value="hidden">Oculto</option>
                    </select>
                  </label>

                  <RangeNumberInput
                    label="Tamaño"
                    manifestKey="menuButton.size"
                    value={menuButton.size ?? 36}
                    min={24}
                    max={56}
                    unit="dp"
                    defaultValue={36}
                    showMetaHint
                    showSlider
                    onChange={(num) => updateMenuButton({ size: num }, 'Tamaño menuButton')}
                  />

                  <RangeNumberInput
                    label="Esquina"
                    manifestKey="menuButton.corner"
                    value={menuButton.corner ?? 18}
                    min={0}
                    max={28}
                    unit="dp"
                    defaultValue={18}
                    showMetaHint
                    showSlider
                    onChange={(num) => updateMenuButton({ corner: num }, 'Esquina menuButton')}
                  />

                  <RangeNumberInput
                    label="Escala de imagen"
                    manifestKey="menuButton.imageScale"
                    value={menuButton.imageScale ?? 0.5}
                    min={0.2}
                    max={1}
                    step={0.05}
                    unit="×"
                    defaultValue={0.5}
                    showMetaHint
                    showSlider
                    onChange={(num) => updateMenuButton({ imageScale: num }, 'Escala arte menuButton')}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-1 border-t border-[var(--studio-hairline)]">
                  <ColorField
                    label="Color chevron"
                    manifestKey="menuButton.color"
                    value={menuButton.color || 'ink'}
                    onChange={(c) => updateMenuButton({ color: c }, 'Color menuButton')}
                    fallback="#FFFFFF"
                    allowAlpha
                    allowTokens
                    compact
                    stacked
                  />
                  <ColorField
                    label="Fondo círculo"
                    manifestKey="menuButton.fill"
                    value={menuButton.fill || '#1FFFFFFF'}
                    onChange={(c) => updateMenuButton({ fill: c }, 'Fondo menuButton')}
                    fallback="#1FFFFFFF"
                    allowAlpha
                    allowNone
                    allowTokens
                    compact
                    stacked
                  />
                  <ColorField
                    label="Color borde"
                    manifestKey="menuButton.strokeColor"
                    value={menuButton.strokeColor || '#33FFFFFF'}
                    onChange={(c) => updateMenuButton({ strokeColor: c }, 'Color borde menuButton')}
                    fallback="#33FFFFFF"
                    allowAlpha
                    compact
                    stacked
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center text-xs pt-1">
                  <RangeNumberInput
                    label="Grosor del borde"
                    manifestKey="menuButton.stroke"
                    value={menuButton.stroke ?? 0}
                    min={0.5}
                    max={4}
                    step={0.5}
                    unit="dp"
                    allowZero
                    defaultValue={0}
                    showMetaHint
                    showSlider
                    onChange={(num) => updateMenuButton({ stroke: num }, 'Stroke menuButton')}
                  />
                  <label className="flex items-center gap-1.5 cursor-pointer pt-2 sm:pt-0" title="Clave oficial: menuButton.turn">
                    <input
                      type="checkbox"
                      checked={menuButton.turn ?? !menuButton.imageDataUrl}
                      onChange={(e) => updateMenuButton({ turn: e.target.checked }, 'Rotar chevron al abrir')}
                    />
                    <span>Girar al abrir</span>
                  </label>
                </div>

                {/* Dual-state menuButton image / imageOpen cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 text-xs">
                  <div className="p-2.5 rounded-[6px] bg-[var(--studio-bg)] border border-[var(--studio-hairline-strong)] flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-[6px] bg-[var(--studio-deep)] border border-[var(--studio-hairline)] flex items-center justify-center shrink-0 overflow-hidden">
                      {menuButton.imageDataUrl ? (
                        <img src={menuButton.imageDataUrl} alt="" className="w-8 h-8 object-contain" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-[#808080]" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="text-[11px] font-medium text-white truncate" title="Clave oficial: menuButton.image">Imagen cerrada</div>
                      <div className="flex items-center gap-1.5">
                        <label className="px-2 py-0.5 rounded-[6px] bg-[var(--studio-deep)] hover:bg-[var(--studio-raised)] border border-[var(--studio-hairline)] cursor-pointer text-[10px] text-[var(--studio-text)]">
                          {menuButton.imageDataUrl ? 'Cambiar' : 'Subir PNG'}
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) readImageAsDataUrl(f, (url) => updateMenuButton({ imageDataUrl: url }, 'Imagen menuButton'));
                              e.target.value = '';
                            }}
                          />
                        </label>
                        {menuButton.imageDataUrl && (
                          <button
                            type="button"
                            onClick={() => updateMenuButton({ imageDataUrl: undefined }, 'Quitar imagen reposo menuButton')}
                            className="px-1.5 py-0.5 rounded-[6px] text-[10px] text-rose-700 dark:text-rose-300 hover:bg-rose-500/15"
                          >
                            Quitar
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="p-2.5 rounded-[6px] bg-[var(--studio-bg)] border border-[var(--studio-hairline-strong)] flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-[6px] bg-[var(--studio-deep)] border border-[var(--studio-hairline)] flex items-center justify-center shrink-0 overflow-hidden">
                      {menuButton.imageOpenDataUrl ? (
                        <img src={menuButton.imageOpenDataUrl} alt="" className="w-8 h-8 object-contain" />
                      ) : menuButton.imageDataUrl ? (
                        <img
                          src={menuButton.imageDataUrl}
                          alt=""
                          className={`w-8 h-8 object-contain opacity-60 ${menuButton.turn ? 'rotate-180' : ''}`}
                        />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-[#808080] rotate-180" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="text-[11px] font-medium text-white truncate" title="Clave oficial: menuButton.imageOpen">Imagen abierta</div>
                      <div className="flex items-center gap-1.5">
                        <label className="px-2 py-0.5 rounded-[6px] bg-[var(--studio-deep)] hover:bg-[var(--studio-raised)] border border-[var(--studio-hairline)] cursor-pointer text-[10px] text-[var(--studio-text)]">
                          {menuButton.imageOpenDataUrl ? 'Cambiar' : 'Subir PNG'}
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) readImageAsDataUrl(f, (url) => updateMenuButton({ imageOpenDataUrl: url }, 'Imagen menuButton abierto'));
                              e.target.value = '';
                            }}
                          />
                        </label>
                        {menuButton.imageOpenDataUrl && (
                          <button
                            type="button"
                            onClick={() => updateMenuButton({ imageOpenDataUrl: undefined }, 'Quitar imagen abierto menuButton')}
                            className="px-1.5 py-0.5 rounded-[6px] text-[10px] text-rose-700 dark:text-rose-300 hover:bg-rose-500/15"
                          >
                            Quitar
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </CollapsibleSection>
            </div>
          )}

          {/* 2. Opciones para el Usuario Final (`settings` & `player.customise`) */}
          {subTab === 'settings' && (() => {
            const baseTheme = project.theme || DEFAULT_THEME_CONFIG();
            const baseStartup = baseTheme.startup || DEFAULT_THEME_CONFIG().startup!;
            const userVisibleSettingsCount = project.settings.filter(
              (s) => s.type !== 'text' && s.type !== 'slider'
            ).length;

            type SafePresetItem = {
              id: string;
              title: string;
              desc: string;
              active: boolean;
              onToggle: () => void;
            };

            const removeSettingClean = (settingKey: string, historyLabel: string) => {
              const cleanedLayers = project.layers.map((layer) => {
                let updated = layer;
                if (
                  updated.when === settingKey ||
                  updated.when === `!${settingKey}` ||
                  updated.when?.startsWith(`${settingKey}=`)
                ) {
                  updated = { ...updated, when: '' };
                }
                if (updated.type === 'cover' && updated.props.coverMenuKey === settingKey) {
                  updated = {
                    ...updated,
                    props: { ...updated.props, coverMenuKey: undefined },
                  };
                }
                return updated;
              });
              const nextTheme =
                baseTheme.motionWhen === settingKey ||
                baseTheme.pressWhen === settingKey ||
                baseTheme.screenWhen === settingKey ||
                baseStartup.when === settingKey
                  ? {
                      ...baseTheme,
                      motionWhen: baseTheme.motionWhen === settingKey ? undefined : baseTheme.motionWhen,
                      pressWhen: baseTheme.pressWhen === settingKey ? undefined : baseTheme.pressWhen,
                      screenWhen: baseTheme.screenWhen === settingKey ? undefined : baseTheme.screenWhen,
                      startup:
                        baseStartup.when === settingKey
                          ? { ...baseStartup, when: undefined }
                          : baseTheme.startup,
                    }
                  : project.theme;
              const removedIdx = project.settings.findIndex((s) => s.key === settingKey);
              if (removedIdx !== -1 && openOptionIdx === removedIdx) {
                setOpenOptionIdx(null);
              }
              onChangeProject(
                {
                  settings: project.settings.filter((s) => s.key !== settingKey),
                  layers: cleanedLayers,
                  ...(nextTheme ? { theme: nextTheme } : {}),
                },
                historyLabel
              );
            };

            const makeLookCard = (
              preset: Omit<MochySettingDef, 'inCustomise'> & { title: string; desc: string }
            ): SafePresetItem => {
              const exists = project.settings.some((s) => s.key === preset.key);
              return {
                id: preset.key,
                title: preset.title,
                desc: preset.desc,
                active: exists,
                onToggle: () => {
                  if (exists) {
                    removeSettingClean(preset.key, `Quitar opción: ${preset.title}`);
                    return;
                  }
                  const { title: _t, desc: _d, ...def } = preset;
                  const created: MochySettingDef = {
                    ...def,
                    inCustomise: canAddSettingToCustomise(project.settings),
                  };
                  setPreviewTab('settings');
                  onChangeProject(
                    { settings: [...project.settings, created] },
                    `Añadir opción: ${preset.title}`
                  );
                },
              };
            };

            const linkedCoverSetting = project.settings.find((s) =>
              isCoverMediaSelectSetting(s, project.layers)
            );
            const coverModeCard: SafePresetItem = {
              id: 'cover_mode',
              title: 'Modo de portada',
              desc: 'Estática, animada o video',
              active: Boolean(linkedCoverSetting),
              onToggle: () => {
                if (linkedCoverSetting) {
                  removeSettingClean(linkedCoverSetting.key, 'Quitar opción modo de portada');
                  return;
                }
                const key = buildUniqueCoverModeKey(project.settings);
                const targetCover = unlinkedCoverLayer || coverLayers[0];
                const baseMode: CoverMediaMode =
                  (targetCover && getCoverMediaModeFromProps(targetCover.props)) || 'animated';
                const created = buildCoverMediaSettingDef(
                  key,
                  baseMode,
                  undefined,
                  canAddSettingToCustomise(project.settings)
                );
                const nextLayers = targetCover
                  ? project.layers.map((l) =>
                      l.id === targetCover.id
                        ? {
                            ...l,
                            props: {
                              ...l.props,
                              ...buildCoverMediaLayerPatch(baseMode),
                              coverMenuKey: key,
                            },
                          }
                        : l
                    )
                  : project.layers;
                setPreviewTab('settings');
                onChangeProject(
                  { settings: [...project.settings, created], layers: nextLayers },
                  'Opción modo de portada'
                );
              },
            };

            const essentialCards: SafePresetItem[] = [
              makeLookCard({
                key: 'oled_negro',
                title: 'Negro AMOLED',
                desc: 'Fondo negro puro para pantallas OLED',
                label: 'Fondo negro puro (AMOLED)',
                type: 'toggle',
                defaultValue: 'false',
                description: 'Activa fondo negro puro para pantallas OLED.',
                look: { pureBlack: 'true' },
              }),
              makeLookCard({
                key: 'tema_dinamico',
                title: 'Colores de portada',
                desc: 'Adapta la app al álbum actual',
                label: 'Colores de portada',
                type: 'toggle',
                defaultValue: 'true',
                description: 'Adapta el tema según los colores del álbum.',
                look: { dynamicTheme: 'true' },
              }),
              makeLookCard({
                key: 'color_acento',
                title: 'Color de acento',
                desc: 'Color principal; desactiva el dinámico si no se fija aparte',
                label: 'Color de acento',
                type: 'select',
                defaultValue: 'azul',
                description: 'Cambia el color principal de acento en Mochy. Nota: desactiva colores dinámicos salvo que también definas Colores de portada.',
                options: [
                  { value: 'azul', label: 'Azul', look: { accentColor: '#2680EB' } },
                  { value: 'rosa', label: 'Rosa neón', look: { accentColor: '#FF4FD8' } },
                  { value: 'verde', label: 'Esmeralda', look: { accentColor: '#34D399' } },
                  { value: 'morado', label: 'Violeta', look: { accentColor: '#A855F7' } },
                  { value: 'ambar', label: 'Ámbar', look: { accentColor: '#F59E0B' } },
                  { value: 'cian', label: 'Cian', look: { accentColor: '#06B6D4' } },
                  { value: 'rojo', label: 'Rojo', look: { accentColor: '#EF4444' } },
                ],
              }),
              makeLookCard({
                key: 'esquinas_portada',
                title: 'Esquinas de portada',
                desc: 'Cuadrada, suave, redonda o muy redonda',
                label: 'Esquinas de portada',
                type: 'select',
                defaultValue: 'suave',
                description: 'Cambia el redondeo de las portadas en toda la app.',
                options: [
                  { value: 'cuadrada', label: 'Cuadrada (0 dp)', look: { thumbnailCornerRadius: '0' } },
                  { value: 'suave', label: 'Suave (12 dp)', look: { thumbnailCornerRadius: '12' } },
                  { value: 'redonda', label: 'Redonda (22 dp)', look: { thumbnailCornerRadius: '22' } },
                  { value: 'capsula', label: 'Muy redonda (38 dp)', look: { thumbnailCornerRadius: '38' } },
                ],
              }),
              coverModeCard,
              makeLookCard({
                key: 'fuerza_blur',
                title: 'Intensidad de blur',
                desc: 'Suave, normal, intenso o máximo',
                label: 'Intensidad de blur',
                type: 'select',
                defaultValue: 'normal',
                description: 'Ajusta la fuerza del desenfoque en toda la app.',
                options: [
                  { value: 'suave', label: 'Suave (14 px)', look: { blurStrengthPx: '14' } },
                  { value: 'normal', label: 'Normal (26 px)', look: { blurStrengthPx: '26' } },
                  { value: 'intenso', label: 'Intenso (38 px)', look: { blurStrengthPx: '38' } },
                  { value: 'maximo', label: 'Máximo (50 px)', look: { blurStrengthPx: '50' } },
                ],
              }),
              makeLookCard({
                key: 'sin_blur_rapido',
                title: 'Modo rápido (sin blur)',
                desc: 'Reduce uso de GPU en móviles modestos',
                label: 'Desactivar blur (más fluido)',
                type: 'toggle',
                defaultValue: 'false',
                description: 'Reduce consumo de GPU en teléfonos modestos.',
                look: { blur: 'false' },
              }),
              makeLookCard({
                key: 'estilo_reproductor',
                title: 'Estilo de reproductor',
                desc: 'Alternar entre esta skin y nativos',
                label: 'Estilo de reproductor',
                type: 'select',
                defaultValue: 'skin',
                description: 'Permite alternar entre tu skin y los reproductores de Mochy.',
                options: [
                  { value: 'skin', label: 'Esta Skin', look: { playerStyle: 'MODULE' } },
                  { value: 'flagship', label: 'Flagship', look: { playerStyle: 'FLAGSHIP' } },
                  { value: 'clasico', label: 'Clásico', look: { playerStyle: 'CLASSIC' } },
                  { value: 'vinilo', label: 'Vinilo', look: { playerStyle: 'TURNTABLE' } },
                  { value: 'poster', label: 'Póster', look: { playerStyle: 'POSTER' } },
                  { value: 'letras', label: 'Letras', look: { playerStyle: 'LYRICS' } },
                  { value: 'timeline', label: 'Línea temporal', look: { playerStyle: 'TIMELINE' } },
                  { value: 'ipod', label: 'iPod', look: { playerStyle: 'IPOD' } },
                  { value: 'bedside', label: 'Mesita', look: { playerStyle: 'BEDSIDE' } },
                  { value: 'bedside_tiles', label: 'Mesita tarjetas', look: { playerStyle: 'BEDSIDE_TILES' } },
                ],
              }),
            ];

            const advancedBlurCards: SafePresetItem[] = [
              makeLookCard({
                key: 'calidad_blur',
                title: 'Calidad de blur',
                desc: 'Alta o baja para ahorrar batería',
                label: 'Calidad de desenfoque',
                type: 'select',
                defaultValue: 'alta',
                description: 'Baja la calidad para ahorrar batería y GPU.',
                options: [
                  { value: 'alta', label: 'Alta', look: { blurQuality: 'HIGH' } },
                  { value: 'baja', label: 'Baja (ahorro)', look: { blurQuality: 'LOW' } },
                ],
              }),
              makeLookCard({
                key: 'blur_progresivo',
                title: 'Desenfoque progresivo',
                desc: 'Gradiente suave de blur en bordes',
                label: 'Desenfoque progresivo',
                type: 'toggle',
                defaultValue: 'true',
                description: 'Suaviza la transición del desenfoque en pantalla.',
                look: { enableProgressiveBlur: 'true' },
              }),
              makeLookCard({
                key: 'blur_elementos',
                title: 'Blur en elementos móviles',
                desc: 'Activa o desactiva blur en tarjetas y barras',
                label: 'Blur en elementos móviles',
                type: 'toggle',
                defaultValue: 'true',
                description: 'Aplica desenfoque detrás de elementos flotantes.',
                look: { elementBlur: 'true' },
              }),
            ];

            const barAndGlassCards: SafePresetItem[] = [
              makeLookCard({
                key: 'estilo_barra',
                title: 'Cristal de barra',
                desc: 'Líquido, claro o Frost de Mochy',
                label: 'Cristal de barra inferior',
                type: 'select',
                defaultValue: 'liquido',
                description: 'Cambia el cristal o devuelve la barra Frost de Mochy.',
                options: [
                  { value: 'liquido', label: 'Cristal líquido', glass: { blur: 7, uniforms: { tintAlpha: 0.42 } } },
                  { value: 'claro', label: 'Cristal claro', glass: { blur: 2.5, uniforms: { tintAlpha: 0.16 } } },
                  { value: 'frost', label: 'Frost de Mochy', look: { bottomBar: 'FROSTED' } },
                ],
              }),
              makeLookCard({
                key: 'modo_barra_inferior',
                title: 'Modo de barra inferior',
                desc: 'Alternar entre barra de la skin o nativa',
                label: 'Modo de barra inferior',
                type: 'select',
                defaultValue: 'module',
                description: 'Elige entre la barra de esta skin o el estilo Frost nativo.',
                options: [
                  { value: 'module', label: 'Barra de esta skin', look: { bottomBar: 'MODULE' } },
                  { value: 'frosted', label: 'Frost nativo', look: { bottomBar: 'FROSTED' } },
                ],
              }),
              makeLookCard({
                key: 'margen_cristal',
                title: 'Margen de cristal',
                desc: 'Compacto, normal o amplio',
                label: 'Margen de cristal',
                type: 'select',
                defaultValue: 'normal',
                description: 'Ajusta el margen del efecto de cristal de la barra.',
                options: [
                  { value: 'compacto', label: 'Compacto (6 dp)', glass: { margin: 6 } },
                  { value: 'normal', label: 'Normal (12 dp)', glass: { margin: 12 } },
                  { value: 'amplio', label: 'Amplio (20 dp)', glass: { margin: 20 } },
                ],
              }),
            ];

            const nativeAndLyricsCards: SafePresetItem[] = [
              makeLookCard({
                key: 'fondo_player',
                title: 'Fondo del reproductor',
                desc: 'Ambiente, degradado, oscuro o sólido',
                label: 'Fondo del reproductor',
                type: 'select',
                defaultValue: 'ambiente',
                description: 'Estilo de fondo detrás de los reproductores nativos.',
                options: [
                  { value: 'ambiente', label: 'Ambiente', look: { playerBackground: 'AMBIENT' } },
                  { value: 'degradado', label: 'Degradado portada', look: { playerBackground: 'COVER_GRADIENT' } },
                  { value: 'oscuro', label: 'Oscuro', look: { playerBackground: 'DARK_GRADIENT' } },
                  { value: 'solido', label: 'Sólido', look: { playerBackground: 'SOLID' } },
                  { value: 'apple', label: 'Estilo fluido', look: { playerBackground: 'APPLE_MUSIC' } },
                ],
              }),
              makeLookCard({
                key: 'estilo_inicio',
                title: 'Estilo de Inicio',
                desc: 'Mochy, Escuchar ahora o Volver',
                label: 'Estilo de Inicio',
                type: 'select',
                defaultValue: 'mochy',
                description: 'Cambia el diseño de la pantalla de inicio.',
                options: [
                  { value: 'mochy', label: 'Mochy', look: { homeStyle: 'MOCHYY' } },
                  { value: 'listen', label: 'Escuchar ahora', look: { homeStyle: 'LISTEN_NOW' } },
                  { value: 'hop', label: 'Volver rápido', look: { homeStyle: 'HOP_IN' } },
                ],
              }),
              makeLookCard({
                key: 'estilo_playlists',
                title: 'Estilo de Playlists',
                desc: 'Fluido, Clásico o Minimal',
                label: 'Estilo de Playlists',
                type: 'select',
                defaultValue: 'flow',
                description: 'Cambia el diseño de álbumes y listas.',
                options: [
                  { value: 'flow', label: 'Fluido', look: { playlistStyle: 'FLOW' } },
                  { value: 'classic', label: 'Clásico', look: { playlistStyle: 'CLASSIC' } },
                  { value: 'minimal', label: 'Minimal', look: { playlistStyle: 'MINIMAL' } },
                ],
              }),
              makeLookCard({
                key: 'estilo_letras',
                title: 'Animación de letras',
                desc: 'Dinámicas, clásico, sencillo o plano',
                label: 'Animación de letras',
                type: 'select',
                defaultValue: 'motion',
                description: 'Cambia el movimiento de las letras sincronizadas.',
                options: [
                  { value: 'motion', label: 'Dinámicas', look: { lyricsMotionStyle: 'MOTION' } },
                  { value: 'legacy', label: 'Clásico', look: { lyricsMotionStyle: 'LEGACY' } },
                  { value: 'boring', label: 'Sencillo', look: { lyricsMotionStyle: 'BORING' } },
                  { value: 'plain', label: 'Plano', look: { lyricsMotionStyle: 'PLAIN' } },
                ],
              }),
            ];

            const moreActiveCount = [
              ...advancedBlurCards,
              ...barAndGlassCards,
              ...nativeAndLyricsCards,
            ].filter((item) => item.active).length;

            const moreActiveSummary =
              moreActiveCount === 0
                ? 'Ninguna activa'
                : moreActiveCount === 1
                ? '1 activa'
                : `Activas: ${moreActiveCount}`;

            const renderToggleGrid = (items: SafePresetItem[]) => (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
                {items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={item.onToggle}
                    aria-pressed={item.active}
                    className={`p-2.5 rounded-[6px] border text-left transition-colors flex flex-col justify-between gap-1 ${
                      item.active
                        ? 'bg-[#2680eb]/20 border-[var(--studio-accent)] text-white'
                        : 'bg-[var(--studio-bg)] hover:bg-[var(--studio-card)] border-[var(--studio-hairline)] text-[var(--studio-text)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11.5px] font-semibold leading-tight truncate">
                        {item.title}
                      </span>
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 transition-colors ${
                          item.active ? 'bg-[#4EA1FF]' : 'bg-[#525252]'
                        }`}
                        aria-hidden="true"
                      />
                    </div>
                    <span
                      className={`text-[10px] leading-snug ${
                        item.active ? 'text-[#C6E0FC]' : 'text-[var(--studio-text-muted)]'
                      }`}
                    >
                      {item.desc}
                    </span>
                  </button>
                ))}
              </div>
            );

            const renderToggleGroup = (
              heading: string,
              items: SafePresetItem[],
              note?: string
            ) => (
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[11px] font-medium text-[var(--studio-text-secondary)]">{heading}</div>
                  {note && (
                    <span className="text-[10px] text-[var(--studio-text-muted)]">{note}</span>
                  )}
                </div>
                {renderToggleGrid(items)}
              </div>
            );

            return (
              <section className="bg-[var(--studio-card)] border border-[var(--studio-hairline)] rounded-[8px] p-4 space-y-4 shadow-none">
                <div className="border-b border-[var(--studio-hairline)] pb-3 flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <h2 className="text-sm font-semibold text-white flex items-center gap-1.5">
                      <SlidersHorizontal className="w-4 h-4 text-[var(--studio-text-muted)]" />
                      <span>Opciones de tu Skin</span>
                    </h2>
                    <p className="text-[11px] text-[var(--studio-text-secondary)]">
                      Activa solo las que quieras ofrecer. Todas son opciones seguras y universales que funcionan en cualquier skin.
                    </p>
                  </div>
                  <span
                    className="text-[11px] font-mono tabular-nums text-[var(--studio-text-secondary)] shrink-0"
                    title="Máximo 12 opciones en el menú rápido del reproductor"
                  >
                    Incluidas: {userVisibleSettingsCount} · Menú rápido: {customiseSelectedCount}/{MOCHY_LIMITS.MAX_CUSTOMISE_SETTINGS}
                  </span>
                </div>

                {!includeMenus && (
                  <div className="px-3 py-2 rounded-[6px] bg-amber-50 dark:bg-amber-950/50 border border-amber-500/50 text-[11px] text-amber-800 dark:text-amber-200 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>
                      <strong>Menús y Opciones está desactivado:</strong> activa el interruptor de arriba para que estas opciones se incluyan en el ZIP exportado.
                    </span>
                  </div>
                )}

                <div className="space-y-3">
                  {renderToggleGrid(essentialCards)}

                  <CollapsibleSection
                    title="Más opciones"
                    summary={moreActiveSummary}
                    defaultOpen={false}
                    subtle
                  >
                    <div className="space-y-3.5">
                      {renderToggleGroup('Blur avanzado', advancedBlurCards)}
                      {renderToggleGroup(
                        'Barra y cristal',
                        barAndGlassCards,
                        'Requiere barra o shader de cristal'
                      )}
                      {renderToggleGroup('Pantallas nativas y letras', nativeAndLyricsCards)}
                    </div>
                  </CollapsibleSection>
                </div>

                {linkedCoverSetting && coverLayers.length === 0 && (
                  <div className="px-3 py-2 rounded-[6px] bg-[#25313E] border border-[#3B5978] text-[10.5px] text-[#C6E0FC]">
                    Modo de portada está activo. Añade una capa de portada en el reproductor para enlazarla automáticamente.
                  </div>
                )}

                {/* Active Options List */}
                {userVisibleSettingsCount > 0 && (
                  <div className="space-y-1.5 pt-1 border-t border-[var(--studio-hairline)]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-[var(--studio-text-secondary)]">
                        Opciones activas ({userVisibleSettingsCount})
                      </span>
                      <span className="text-[10px] text-[var(--studio-text-muted)]">
                        Toca una para cambiar su nombre o valores
                      </span>
                    </div>

                    <div className="space-y-1.5">
                  {project.settings
                    .map((st, idx) => ({ st, idx }))
                    .filter(({ st }) => st.type !== 'text' && st.type !== 'slider')
                    .map(({ st, idx }) => {
                    const isReserved = RESERVED_KEYS.has(st.key);
                    const isExpanded = expandedSettingIdx === idx;
                    const showAdv = Boolean(advancedSettingKeys[idx]);
                    const isCoverModeSelect = isCoverMediaSelectSetting(st, project.layers);
                    const isPaletteSelect =
                      st.type === 'select' &&
                      (st.options || []).some((op) => isColorOptionValue(op.value));
                    const canBindColorSlots = isPaletteSelect;

                    const updateSetting = (patch: Partial<MochySettingDef>, msg: string) => {
                      setPreviewTab('settings');
                      const next = project.settings.map((s, i) => (i === idx ? { ...s, ...patch } : s));
                      onChangeProject({ settings: next }, msg);
                    };

                    const updateSettingAndLayers = (
                      settingPatch: Partial<MochySettingDef> | null,
                      nextLayers: LayerNode[],
                      msg: string
                    ) => {
                      setPreviewTab('settings');
                      const nextSettings = settingPatch
                        ? project.settings.map((s, i) => (i === idx ? { ...s, ...settingPatch } : s))
                        : project.settings;
                      onChangeProject({ settings: nextSettings, layers: nextLayers }, msg);
                    };

                    // Color slots already bound to `$st.key`
                    const linkedColorSlots = canBindColorSlots
                      ? layerColorSlots.filter((slot) => {
                          const info = extractSettingVarInfo(slot.currentValue);
                          return info?.key === st.key;
                        })
                      : [];
                    const unlinkedColorSlots = canBindColorSlots
                      ? layerColorSlots.filter((slot) => {
                          const info = extractSettingVarInfo(slot.currentValue);
                          return info?.key !== st.key;
                        })
                      : [];
                    const chosenColorSlotId =
                      selectedColorSlotByIdx[idx] && unlinkedColorSlots.some((s) => s.slotId === selectedColorSlotByIdx[idx])
                        ? selectedColorSlotByIdx[idx]
                        : unlinkedColorSlots[0]?.slotId || '';

                    // Toggle layers controlled via `when: st.key` or `!st.key`
                    const toggleBoundLayers =
                      st.type === 'toggle'
                        ? project.layers.filter(
                            (l) => l.when === st.key || l.when === `!${st.key}`
                          )
                        : [];
                    const toggleAvailableLayers =
                      st.type === 'toggle'
                        ? project.layers.filter(
                            (l) => l.when !== st.key && l.when !== `!${st.key}`
                          )
                        : [];
                    const chosenToggleLayerId =
                      selectedLayerBindByIdx[idx] &&
                      toggleAvailableLayers.some((l) => l.id === selectedLayerBindByIdx[idx])
                        ? selectedLayerBindByIdx[idx]
                        : toggleAvailableLayers[0]?.id || '';

                    const isCardOpen = openOptionIdx === idx;
                    const showChoiceLayers = Boolean(showOptionLayersByIdx[idx]);
                    const isGlassSelect =
                      st.type === 'select' &&
                      (st.options || []).some((op) => op.glass?.blur !== undefined || Boolean(op.glass?.uniforms));

                    const kindHuman = isCoverModeSelect
                      ? 'Portada'
                      : isPaletteSelect
                      ? 'Colores'
                      : isGlassSelect
                      ? 'Cristal'
                      : st.type === 'toggle'
                      ? 'Interruptor'
                      : 'Selector';

                    const hasLookOrGlass =
                      Boolean(st.look && Object.keys(st.look).length > 0) ||
                      Boolean(st.glass && (st.glass.blur !== undefined || st.glass.margin !== undefined || (st.glass.uniforms && Object.keys(st.glass.uniforms).length > 0))) ||
                      Boolean((st.options || []).some((op) =>
                        (op.look && Object.keys(op.look).length > 0) ||
                        Boolean(op.glass && (op.glass.blur !== undefined || op.glass.margin !== undefined || (op.glass.uniforms && Object.keys(op.glass.uniforms).length > 0)))
                      ));
                    const isThemeBound =
                      project.theme?.motionWhen === st.key ||
                      project.theme?.pressWhen === st.key ||
                      project.theme?.startup?.when === st.key;
                    const isLayerBound =
                      toggleBoundLayers.length > 0 ||
                      linkedColorSlots.length > 0 ||
                      isCoverModeSelect ||
                      project.layers.some(
                        (l) =>
                          l.when === st.key ||
                          l.when === `!${st.key}` ||
                          l.when?.startsWith(`${st.key}=`) ||
                          (l.states || []).some((sx) => sx.when === st.key || sx.when === `!${st.key}` || sx.when?.startsWith(`${st.key}=`))
                      );
                    const isEffectivelyWired = hasLookOrGlass || isThemeBound || isLayerBound;

                    const summaryText = isCoverModeSelect
                      ? `${(st.options || []).length} modos`
                      : isPaletteSelect
                      ? `${(st.options || []).length} colores`
                      : st.type === 'select'
                      ? `${(st.options || []).length} estilos`
                      : toggleBoundLayers.length > 0
                      ? `${toggleBoundLayers.length} ${toggleBoundLayers.length === 1 ? 'capa' : 'capas'}`
                      : st.look && Object.keys(st.look).length > 0
                      ? 'Ajuste Mochy'
                      : st.defaultValue === 'true'
                      ? 'Encendido'
                      : 'Apagado';

                    const KindIcon = isCoverModeSelect
                      ? Video
                      : isPaletteSelect
                      ? Palette
                      : isGlassSelect
                      ? Sparkles
                      : st.type === 'toggle'
                      ? Eye
                      : ListMusic;

                    const handleDeleteOption = () => {
                      const cleanedLayers = project.layers.map((layer) => {
                        let updated = layer;
                        if (
                          updated.when === st.key ||
                          updated.when === `!${st.key}` ||
                          updated.when.startsWith(`${st.key}=`)
                        ) {
                          updated = { ...updated, when: '' };
                        }
                        for (const slot of layerColorSlots) {
                          if (slot.layerId !== updated.id) continue;
                          const info = extractSettingVarInfo(slot.currentValue);
                          if (info?.key === st.key) {
                            updated = applyLayerColorSlotValue(
                              updated,
                              slot.propKey,
                              info.fallback || '#FFFFFF'
                            );
                          }
                        }
                        if (updated.type === 'cover' && updated.props.coverMenuKey === st.key) {
                          updated = {
                            ...updated,
                            props: { ...updated.props, coverMenuKey: undefined },
                          };
                        }
                        return updated;
                      });
                      const nextTheme =
                        baseTheme.motionWhen === st.key ||
                        baseTheme.pressWhen === st.key ||
                        baseStartup.when === st.key
                          ? {
                              ...baseTheme,
                              motionWhen: baseTheme.motionWhen === st.key ? undefined : baseTheme.motionWhen,
                              pressWhen: baseTheme.pressWhen === st.key ? undefined : baseTheme.pressWhen,
                              startup:
                                baseStartup.when === st.key
                                  ? { ...baseStartup, when: undefined }
                                  : baseTheme.startup,
                            }
                          : undefined;
                      if (openOptionIdx === idx) setOpenOptionIdx(null);
                      onChangeProject(
                        {
                          settings: project.settings.filter((_, i) => i !== idx),
                          layers: cleanedLayers,
                          ...(nextTheme ? { theme: nextTheme } : {}),
                        },
                        'Eliminar opción'
                      );
                    };

                    return (
                      <div
                        key={`${st.key}-${idx}`}
                        className={`rounded-[6px] border text-xs overflow-hidden transition-colors ${
                          isReserved
                            ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-500/50'
                            : isCardOpen
                            ? 'bg-[var(--studio-card)] border-[var(--studio-hairline-strong)]'
                            : 'bg-[var(--studio-card-soft)] border-[var(--studio-hairline)] hover:border-[#505050]'
                        }`}
                      >
                        {/* Compact Accordion Header */}
                        <div className="flex items-center gap-2 px-3 py-2">
                          <button
                            type="button"
                            onClick={() => {
                              setOpenOptionIdx(isCardOpen ? null : idx);
                              setPreviewTab('settings');
                            }}
                            className="flex-1 min-w-0 flex items-center gap-2 text-left"
                          >
                            <ChevronDown
                              className={`w-3.5 h-3.5 text-[var(--studio-text-muted)] shrink-0 transition-transform ${
                                isCardOpen ? 'rotate-0' : '-rotate-90'
                              }`}
                            />
                            <KindIcon className="w-3.5 h-3.5 text-[var(--studio-accent)] shrink-0" />
                            <span className="font-medium text-white truncate">
                              {st.label || 'Opción sin nombre'}
                            </span>
                            <span
                              className={`text-[9px] px-1.5 py-[1px] rounded-[6px] border shrink-0 font-medium ${
                                isEffectivelyWired
                                  ? 'bg-[#1D352B] border-[#2C8C5D] text-[#7BE0A9]'
                                  : 'bg-[#3A2C1D] border-[#7A5428] text-[#F4C47C]'
                              }`}
                              title={
                                isEffectivelyWired
                                  ? 'Esta opción sí modifica la skin o Mochy en Android'
                                  : 'Todavía no está conectada a ninguna capa, color ni ajuste look/glass de Mochy'
                              }
                            >
                              {isEffectivelyWired ? 'Activa' : 'Sin conectar'}
                            </span>
                            <span className="text-[10px] text-[var(--studio-text-muted)] shrink-0 hidden sm:inline">
                              {kindHuman} · {summaryText}
                            </span>
                          </button>

                          <label
                            className="flex items-center gap-1 text-[10px] text-[var(--studio-text-secondary)] cursor-pointer shrink-0"
                            title="Mostrar también en el menú rápido del reproductor"
                          >
                            <input
                              type="checkbox"
                              checked={st.inCustomise !== false}
                              onChange={(e) => updateSetting({ inCustomise: e.target.checked }, 'Mostrar en hoja rápida')}
                            />
                            <span className="hidden md:inline">Menú rápido</span>
                          </label>

                          <button
                            type="button"
                            onClick={handleDeleteOption}
                            title="Eliminar opción"
                            className="p-1 rounded-[6px] hover:bg-rose-500/20 text-[var(--studio-text-muted)] hover:text-rose-700 dark:text-rose-300 shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {!isReserved && !isEffectivelyWired && (
                          <div className="px-3 pb-2 text-[10px] text-amber-700 dark:text-amber-300/90 flex items-center gap-1.5">
                            <AlertTriangle className="w-3 h-3 shrink-0" />
                            <span>
                              Sin conectar: no cambiará la skin hasta que la enlaces a una capa, color o ajuste oficial.
                            </span>
                          </div>
                        )}

                        {isReserved && (
                          <div className="px-3 pb-2 text-[11px] text-rose-700 dark:text-rose-300 flex items-center gap-1.5">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              "quality" y "atmos" están reservados por Mochy. Cambia la clave en Opciones avanzadas.
                            </span>
                          </div>
                        )}

                        {isCardOpen && (
                          <div className="px-3 pb-3 pt-2 border-t border-[var(--studio-hairline)] space-y-3">
                            {/* Human-friendly Name & Optional Help Text */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <label className="block text-[10px]">
                                <span className="text-[var(--studio-text-muted)]">Nombre visible</span>
                                <input
                                  type="text"
                                  value={st.label}
                                  onChange={(e) => updateSetting({ label: e.target.value }, 'Etiqueta de opción')}
                                  placeholder="Nombre que verá el usuario"
                                  className="mt-0.5 w-full bg-[var(--studio-card-soft)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-1 text-[11px] text-[var(--studio-text)]"
                                />
                              </label>
                              <label className="block text-[10px]">
                                <span className="text-[var(--studio-text-muted)]">Descripción breve (opcional)</span>
                                <input
                                  type="text"
                                  value={st.description || ''}
                                  onChange={(e) => updateSetting({ description: e.target.value }, 'Descripción ajuste')}
                                  placeholder="Explica qué cambia esta opción..."
                                  className="mt-0.5 w-full bg-[var(--studio-card-soft)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-1 text-[11px] text-[var(--studio-text)]"
                                />
                              </label>
                            </div>

                        {/* TYPE 2: TOGGLE */}
                        {st.type === 'toggle' && (
                          <div className="space-y-2.5">
                            <label className="flex items-center gap-2 text-[11px] text-[var(--studio-text)] cursor-pointer">
                              <input
                                type="checkbox"
                                checked={st.defaultValue === 'true'}
                                onChange={(e) =>
                                  updateSetting({ defaultValue: String(e.target.checked) }, 'Default toggle')
                                }
                              />
                              <span>Encendido por defecto al instalar la skin</span>
                            </label>

                            {/* Layer visibility wiring */}
                            <div className="bg-[var(--studio-bg)] border border-[var(--studio-hairline-strong)] rounded-[6px] p-2 space-y-2">
                              <div className="flex items-center gap-1.5 text-[10px] font-medium text-[var(--studio-text-secondary)]">
                                <Eye className="w-3.5 h-3.5 text-[var(--studio-text-muted)]" />
                                <span>Capas de tu skin que muestra u oculta</span>
                              </div>

                              {toggleBoundLayers.length > 0 && (
                                <div className="space-y-1">
                                  {toggleBoundLayers.map((bl) => {
                                    const inverted = bl.when === `!${st.key}`;
                                    return (
                                      <div
                                        key={bl.id}
                                        className="flex items-center justify-between gap-2 px-2 py-1 rounded-[6px] bg-[var(--studio-card-soft)] border border-[#353535] text-[11px]"
                                      >
                                        <span className="truncate text-[var(--studio-text)]">{bl.name}</span>
                                        <div className="flex items-center gap-2 shrink-0">
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const nextLayers = project.layers.map((l) =>
                                                l.id === bl.id
                                                  ? { ...l, when: inverted ? st.key : `!${st.key}` }
                                                  : l
                                              );
                                              updateSettingAndLayers(null, nextLayers, 'Invertir visibilidad capa');
                                            }}
                                            className="px-1.5 py-0.5 rounded-[6px] bg-[var(--studio-card-soft)] hover:bg-[var(--studio-raised)] text-[10px] text-[var(--studio-accent)]"
                                          >
                                            {inverted ? 'Visible al apagar' : 'Visible al encender'}
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const nextLayers = project.layers.map((l) =>
                                                l.id === bl.id ? { ...l, when: '' } : l
                                              );
                                              updateSettingAndLayers(null, nextLayers, 'Quitar condición de capa');
                                            }}
                                            className="text-[10px] text-[var(--studio-text-muted)] hover:text-rose-700 dark:text-rose-300"
                                          >
                                            Quitar
                                          </button>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}

                              {toggleAvailableLayers.length > 0 ? (
                                <div className="flex items-center gap-1.5">
                                  <select
                                    value={chosenToggleLayerId}
                                    onChange={(e) =>
                                      setSelectedLayerBindByIdx((prev) => ({
                                        ...prev,
                                        [idx]: e.target.value,
                                      }))
                                    }
                                    className="flex-1 bg-[var(--studio-deep)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-1 text-[11px] text-[var(--studio-text)]"
                                  >
                                    {toggleAvailableLayers.map((l) => (
                                      <option key={l.id} value={l.id}>
                                        {l.name} ({l.type}){l.when ? ` · tenía ${l.when}` : ''}
                                      </option>
                                    ))}
                                  </select>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (!chosenToggleLayerId) return;
                                      const nextLayers = project.layers.map((l) =>
                                        l.id === chosenToggleLayerId ? { ...l, when: st.key } : l
                                      );
                                      updateSettingAndLayers(null, nextLayers, 'Vincular capa a interruptor');
                                    }}
                                    className="px-2.5 py-1 rounded-[6px] bg-[var(--studio-raised)] hover:bg-[var(--studio-raised)] text-[var(--studio-text)] text-[10px] whitespace-nowrap shrink-0"
                                  >
                                    + Mostrar/ocultar capa
                                  </button>
                                </div>
                              ) : project.layers.length === 0 ? (
                                <div className="text-[10px] text-[var(--studio-text-muted)]">
                                  Añade capas en el Reproductor para poder mostrarlas u ocultarlas con este interruptor.
                                </div>
                              ) : null}
                            </div>

                            <button
                              type="button"
                              onClick={() => setExpandedSettingIdx(isExpanded ? null : idx)}
                              className="w-full flex items-center justify-between px-2 py-1.5 rounded-[6px] bg-[var(--studio-bg)] hover:bg-[var(--studio-card)] border border-[var(--studio-hairline-strong)] text-[10px] text-[var(--studio-text-secondary)]"
                            >
                              <span>Opciones avanzadas (apariencia Mochy y clave interna)</span>
                              <ChevronDown className={`w-3 h-3 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                            </button>

                            {isExpanded && (
                              <div className="space-y-2">
                                <label className="block text-[10px]">
                                  <span className="text-[var(--studio-text-muted)]">Clave interna (no tocar si ya vinculaste capas)</span>
                                  <input
                                    type="text"
                                    value={st.key}
                                    onChange={(e) => {
                                      const cleaned = e.target.value.replace(/[^a-zA-Z0-9_-]/g, '');
                                      updateSetting({ key: cleaned }, 'Clave de ajuste');
                                    }}
                                    className="mt-0.5 w-full bg-[var(--studio-card-soft)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-1 font-mono text-[11px] text-sky-700 dark:text-sky-300"
                                  />
                                </label>
                                <LookGlassOverridesEditor
                                  look={st.look}
                                  glass={st.glass}
                                  projectGlass={project.glass}
                                  projectPlayerStyle={project.look.playerStyle}
                                  onChangeLook={(nextLook) => updateSetting({ look: nextLook }, 'Look de toggle')}
                                  onChangeGlass={(nextGlass) => updateSetting({ glass: nextGlass }, 'Glass de toggle')}
                                />
                              </div>
                            )}
                          </div>
                        )}

                        {/* TYPE 4: SELECT */}
                        {st.type === 'select' && isCoverModeSelect && (
                          <div className="space-y-2.5 pt-1.5 border-t border-[var(--studio-hairline)]">
                            {(() => {
                              const linkedCovers = coverLayers.filter(
                                (l) => l.props.coverMenuKey === st.key
                              );
                              const activeValues = new Set(
                                (st.options || []).map((o) => o.value).filter(isCoverMediaOptionValue)
                              );
                              const toggleModeInOption = (mode: CoverMediaMode) => {
                                const exists = activeValues.has(mode);
                                if (exists && activeValues.size <= 1) return;
                                const nextModes = COVER_MEDIA_MODE_META.filter((m) =>
                                  m.value === mode ? !exists : activeValues.has(m.value)
                                );
                                const nextOpts = nextModes.map((m) => {
                                  const prev = (st.options || []).find((o) => o.value === m.value);
                                  return { value: m.value, label: prev?.label || m.label };
                                });
                                const nextDefault = nextOpts.some((o) => o.value === st.defaultValue)
                                  ? (st.defaultValue as CoverMediaMode)
                                  : (nextOpts[0].value as CoverMediaMode);
                                const nextLayers = project.layers.map((l) =>
                                  l.type === 'cover' && l.props.coverMenuKey === st.key
                                    ? {
                                        ...l,
                                        props: { ...l.props, ...buildCoverMediaLayerPatch(nextDefault) },
                                      }
                                    : l
                                );
                                updateSettingAndLayers(
                                  { options: nextOpts, defaultValue: nextDefault },
                                  nextLayers,
                                  'Opciones de portada en menú'
                                );
                              };

                              return (
                                <>
                                  <div className="text-[10px] text-[#B8C4D4]">
                                    Activa qué modos podrá elegir el usuario para la portada y marca el modo inicial:
                                  </div>
                                  <div className="space-y-1.5">
                                    {COVER_MEDIA_MODE_META.map((m) => {
                                      const enabled = activeValues.has(m.value);
                                      const optObj = (st.options || []).find((o) => o.value === m.value);
                                      const isOnlyOne = enabled && activeValues.size <= 1;
                                      const isDefault = enabled && st.defaultValue === m.value;
                                      return (
                                        <div
                                          key={m.value}
                                          className={`flex items-center gap-2 p-2 rounded-[6px] border ${
                                            enabled
                                              ? 'bg-[var(--studio-bg)] border-[#3C4B5C]'
                                              : 'bg-[var(--studio-card-soft)] border-[#303030] opacity-70'
                                          }`}
                                        >
                                          <button
                                            type="button"
                                            disabled={isOnlyOne}
                                            onClick={() => toggleModeInOption(m.value)}
                                            title={
                                              enabled
                                                ? 'Desactivar opción en el menú'
                                                : 'Activar opción en el menú'
                                            }
                                            className={`w-4 h-4 rounded-[6px] border flex items-center justify-center shrink-0 ${
                                              enabled
                                                ? 'bg-[var(--studio-accent)] border-[#2680eb] text-white'
                                                : 'bg-[var(--studio-card)] border-[var(--studio-hairline)]'
                                            } ${isOnlyOne ? 'cursor-not-allowed opacity-75' : ''}`}
                                          >
                                            {enabled && <Check className="w-3 h-3" />}
                                          </button>
                                          <input
                                            type="radio"
                                            name={`cover-def-${st.key}-${idx}`}
                                            disabled={!enabled}
                                            checked={isDefault}
                                            onChange={() => {
                                              const nextLayers = project.layers.map((l) =>
                                                l.type === 'cover' && l.props.coverMenuKey === st.key
                                                  ? {
                                                      ...l,
                                                      props: {
                                                        ...l.props,
                                                        ...buildCoverMediaLayerPatch(m.value),
                                                      },
                                                    }
                                                  : l
                                              );
                                              updateSettingAndLayers(
                                                { defaultValue: m.value },
                                                nextLayers,
                                                `Portada inicial: ${m.label}`
                                              );
                                            }}
                                            title="Usar como modo inicial"
                                          />
                                          {enabled && optObj ? (
                                            <input
                                              type="text"
                                              value={optObj.label}
                                              onChange={(e) => {
                                                const nextOpts = (st.options || []).map((o) =>
                                                  o.value === m.value
                                                    ? { ...o, label: e.target.value }
                                                    : o
                                                );
                                                updateSetting(
                                                  { options: nextOpts },
                                                  'Etiqueta opción portada'
                                                );
                                              }}
                                              className="flex-1 min-w-[110px] bg-[var(--studio-card)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-0.5 text-[11px] text-[var(--studio-text)]"
                                            />
                                          ) : (
                                            <span className="flex-1 text-[11px] text-[var(--studio-text-muted)]">
                                              {m.label} (inactiva)
                                            </span>
                                          )}
                                          <span className="text-[10px] font-mono text-[var(--studio-accent)] shrink-0">
                                            {m.value}
                                          </span>
                                        </div>
                                      );
                                    })}
                                  </div>

                                  <div className="bg-[var(--studio-bg)] border border-[var(--studio-hairline-strong)] rounded-[6px] p-2 space-y-1.5">
                                    <div className="flex items-center justify-between gap-2 text-[10px] text-[var(--studio-text-secondary)]">
                                      <span className="flex items-center gap-1.5 font-medium">
                                        <Link2 className="w-3.5 h-3.5 text-[var(--studio-text-muted)]" />
                                        <span>Portada conectada</span>
                                      </span>
                                      {coverLayers.length > 0 && linkedCovers.length === 0 && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const target = coverLayers[0];
                                            const nextLayers = project.layers.map((l) =>
                                              l.id === target.id
                                                ? {
                                                    ...l,
                                                    props: {
                                                      ...l.props,
                                                      coverMenuKey: st.key,
                                                    },
                                                  }
                                                : l
                                            );
                                            updateSettingAndLayers(
                                              null,
                                              nextLayers,
                                              `Vincular portada "${target.name}"`
                                            );
                                          }}
                                          className="px-2 py-0.5 rounded-[6px] bg-[var(--studio-accent)] hover:bg-[var(--studio-accent)] text-white text-[10px]"
                                        >
                                          Vincular "{coverLayers[0].name}"
                                        </button>
                                      )}
                                    </div>
                                    {linkedCovers.length > 0 ? (
                                      <div className="flex flex-wrap gap-1.5">
                                        {linkedCovers.map((cl) => (
                                          <span
                                            key={cl.id}
                                            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[6px] bg-[var(--studio-card-soft)] border border-[var(--studio-hairline)] text-[10px] text-[var(--studio-text)]"
                                          >
                                            <span>{cl.name}</span>
                                            <button
                                              type="button"
                                              onClick={() => {
                                                const nextLayers = project.layers.map((l) =>
                                                  l.id === cl.id
                                                    ? {
                                                        ...l,
                                                        props: { ...l.props, coverMenuKey: undefined },
                                                      }
                                                    : l
                                                );
                                                updateSettingAndLayers(
                                                  null,
                                                  nextLayers,
                                                  'Desvincular portada'
                                                );
                                              }}
                                              className="text-[var(--studio-text-muted)] hover:text-rose-700 dark:text-rose-300"
                                            >
                                              ×
                                            </button>
                                          </span>
                                        ))}
                                      </div>
                                    ) : (
                                      <div className="text-[10px] text-amber-700 dark:text-amber-300">
                                        Ninguna capa de portada vinculada aún. Pulsa el botón de arriba o actívalo en el Inspector de tu portada.
                                      </div>
                                    )}
                                  </div>
                                </>
                              );
                            })()}
                          </div>
                        )}

                        {st.type === 'select' && !isCoverModeSelect && (
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] text-[var(--studio-text-secondary)]">Opciones disponibles</span>
                              <button
                                type="button"
                                onClick={() => {
                                  const cur = st.options || [];
                                  const usedValues = new Set(cur.map((o) => o.value));
                                  const nextPalette = PREDEFINED_PALETTE_CHOICES.find((p) => !usedValues.has(p.value));
                                  const nextOpt: MochySettingOption = isPaletteSelect && nextPalette
                                    ? {
                                        value: nextPalette.value,
                                        label: nextPalette.label.replace(/\s*\([^)]*\)$/, ''),
                                      }
                                    : { value: `estilo_${cur.length + 1}`, label: `Estilo ${cur.length + 1}` };
                                  updateSetting({ options: [...cur, nextOpt] }, 'Añadir opción a select');
                                }}
                                className="px-2 py-0.5 rounded-[6px] bg-[var(--studio-raised)] hover:bg-[var(--studio-raised)] text-[var(--studio-text)] text-[10px]"
                              >
                                + Añadir opción
                              </button>
                            </div>

                            {(st.options || []).map((op, opIdx) => {
                              const expr = `${st.key}=${op.value}`;
                              const choiceLayers = project.layers.filter((l) => l.when === expr);
                              const availableChoiceLayers = project.layers.filter((l) => l.when !== expr);
                              const choiceBindKey = `${idx}:${opIdx}`;
                              const chosenChoiceLayerId =
                                selectedChoiceLayerByKey[choiceBindKey] &&
                                availableChoiceLayers.some((l) => l.id === selectedChoiceLayerByKey[choiceBindKey])
                                  ? selectedChoiceLayerByKey[choiceBindKey]
                                  : availableChoiceLayers[0]?.id || '';

                              return (
                                <div key={opIdx} className="p-2 rounded-[6px] bg-[var(--studio-bg)] border border-[var(--studio-hairline-strong)] space-y-2">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <input
                                      type="radio"
                                      name={`def-${st.key}-${idx}`}
                                      checked={st.defaultValue === op.value}
                                      onChange={() => updateSetting({ defaultValue: op.value }, 'Default select')}
                                      title="Marcar como opción inicial"
                                    />
                                    {isColorOptionValue(op.value) && (
                                      <span
                                        className="w-3.5 h-3.5 rounded-[6px] border border-white/25 shrink-0"
                                        title={`Valor predefinido: ${op.value}`}
                                        style={{
                                          backgroundColor: HEX_COLOR_VALUE_RE.test(op.value.trim())
                                            ? mochyHexToCss(op.value, '#FF5FD2')
                                            : op.value === 'accent'
                                            ? accentCss
                                            : op.value === 'cover' || op.value === 'played'
                                            ? simTrack.accent
                                            : '#94A3B8',
                                        }}
                                      />
                                    )}
                                    <input
                                      type="text"
                                      value={op.label}
                                      onChange={(e) => {
                                        const nextOpts = (st.options || []).map((o, oi) =>
                                          oi === opIdx ? { ...o, label: e.target.value } : o
                                        );
                                        updateSetting({ options: nextOpts }, 'Etiqueta de opción');
                                      }}
                                      placeholder="Nombre visible"
                                      className="flex-1 min-w-[110px] bg-[var(--studio-card)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-0.5 text-[11px] text-[var(--studio-text)]"
                                    />
                                    {(isPaletteSelect || isColorOptionValue(op.value)) ? (
                                      <select
                                        value={op.value}
                                        onChange={(e) => {
                                          const nextVal = e.target.value;
                                          const chosenPreset = PREDEFINED_PALETTE_CHOICES.find((p) => p.value === nextVal);
                                          const nextLabel = chosenPreset
                                            ? chosenPreset.label.replace(/\s*\([^)]*\)$/, '')
                                            : op.label;
                                          const nextOpts = (st.options || []).map((o, oi) =>
                                            oi === opIdx ? { ...o, value: nextVal, label: nextLabel } : o
                                          );
                                          const nextDefault =
                                            st.defaultValue === op.value ? nextVal : st.defaultValue;
                                          updateSetting(
                                            { options: nextOpts, defaultValue: nextDefault },
                                            'Color predefinido de opción'
                                          );
                                        }}
                                        aria-label="Color predefinido"
                                        className="w-44 bg-[var(--studio-card)] border border-[var(--studio-hairline)] rounded-[6px] px-1.5 py-0.5 text-[10.5px] text-[var(--studio-text)]"
                                      >
                                        {!PREDEFINED_PALETTE_CHOICES.some((p) => p.value === op.value) && (
                                          <option value={op.value}>{op.label || op.value} ({op.value})</option>
                                        )}
                                        {PREDEFINED_PALETTE_CHOICES.map((p) => (
                                          <option key={p.value} value={p.value}>
                                            {p.label}
                                          </option>
                                        ))}
                                      </select>
                                    ) : showAdv ? (
                                      <input
                                        type="text"
                                        value={op.value}
                                        onChange={(e) => {
                                          const cleanVal = e.target.value.replace(/[^a-zA-Z0-9_-]/g, '');
                                          const nextOpts = (st.options || []).map((o, oi) =>
                                            oi === opIdx ? { ...o, value: cleanVal } : o
                                          );
                                          const nextDefault =
                                            st.defaultValue === op.value ? cleanVal : st.defaultValue;
                                          updateSetting(
                                            { options: nextOpts, defaultValue: nextDefault },
                                            'Valor de opción'
                                          );
                                        }}
                                        placeholder="clave"
                                        className="w-24 bg-[var(--studio-card)] border border-[var(--studio-hairline)] rounded-[6px] px-1.5 py-0.5 font-mono text-[10px] text-sky-700 dark:text-sky-300"
                                      />
                                    ) : null}
                                    {(op.glass?.blur !== undefined || op.glass?.uniforms) && (
                                      <span className="px-1.5 py-0.5 rounded-[6px] bg-[#1E3348] border border-[#2C557D] text-[9px] font-mono text-[#89C4FF] shrink-0">
                                        Glass · {op.glass.blur ?? project.glass.blur}dp
                                      </span>
                                    )}
                                    {(st.options || []).length > 1 && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const nextOpts = (st.options || []).filter((_, oi) => oi !== opIdx);
                                          updateSetting({ options: nextOpts }, 'Quitar opción');
                                        }}
                                        className="text-[var(--studio-text-muted)] hover:text-rose-700 dark:text-rose-300 p-0.5"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    )}
                                  </div>

                                  {/* Connect layers shown ONLY when this select option is picked (shown when user opens advanced layer toggle) */}
                                  {project.layers.length > 0 && (showChoiceLayers || choiceLayers.length > 0) && (
                                    <div className="space-y-1 pl-4 border-l border-[var(--studio-hairline)]">
                                      {choiceLayers.length > 0 && (
                                        <div className="flex flex-wrap gap-1.5">
                                          {choiceLayers.map((cl) => (
                                            <span
                                              key={cl.id}
                                              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[6px] bg-[var(--studio-card-soft)] border border-[var(--studio-hairline)] text-[10px] text-[var(--studio-text)]"
                                            >
                                              <span>Solo aquí: {cl.name}</span>
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  const nextLayers = project.layers.map((l) =>
                                                    l.id === cl.id ? { ...l, when: '' } : l
                                                  );
                                                  updateSettingAndLayers(null, nextLayers, 'Desvincular capa de opción');
                                                }}
                                                className="text-[var(--studio-text-muted)] hover:text-rose-700 dark:text-rose-300"
                                              >
                                                ×
                                              </button>
                                            </span>
                                          ))}
                                        </div>
                                      )}
                                      {availableChoiceLayers.length > 0 && (
                                        <div className="flex items-center gap-1.5">
                                          <select
                                            value={chosenChoiceLayerId}
                                            onChange={(e) =>
                                              setSelectedChoiceLayerByKey((prev) => ({
                                                ...prev,
                                                [choiceBindKey]: e.target.value,
                                              }))
                                            }
                                            className="flex-1 bg-[var(--studio-card)] border border-[var(--studio-hairline-strong)] rounded-[6px] px-1.5 py-0.5 text-[10px] text-[var(--studio-text-secondary)]"
                                          >
                                            {availableChoiceLayers.map((l) => (
                                              <option key={l.id} value={l.id}>
                                                {l.name} ({l.type})
                                              </option>
                                            ))}
                                          </select>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              if (!chosenChoiceLayerId) return;
                                              const nextLayers = project.layers.map((l) =>
                                                l.id === chosenChoiceLayerId ? { ...l, when: expr } : l
                                              );
                                              updateSettingAndLayers(
                                                null,
                                                nextLayers,
                                                `Mostrar capa solo en "${op.label}"`
                                              );
                                            }}
                                            className="px-2 py-0.5 rounded-[6px] bg-[var(--studio-card)] hover:bg-[var(--studio-raised)] text-[10px] text-[var(--studio-text)] whitespace-nowrap"
                                          >
                                            + Mostrar capa aquí
                                          </button>
                                        </div>
                                      )}
                                    </div>
                                  )}

                                  {isExpanded && (
                                    <LookGlassOverridesEditor
                                      look={op.look}
                                      glass={op.glass}
                                      projectGlass={project.glass}
                                      projectPlayerStyle={project.look.playerStyle}
                                      onChangeLook={(nextLook) => {
                                        const nextOpts = (st.options || []).map((o, oi) =>
                                          oi === opIdx ? { ...o, look: nextLook } : o
                                        );
                                        updateSetting({ options: nextOpts }, 'Look de opción');
                                      }}
                                      onChangeGlass={(nextGlass) => {
                                        const nextOpts = (st.options || []).map((o, oi) =>
                                          oi === opIdx ? { ...o, glass: nextGlass } : o
                                        );
                                        updateSetting({ options: nextOpts }, 'Glass de opción');
                                      }}
                                    />
                                  )}
                                </div>
                              );
                            })}

                            {isPaletteSelect && layerColorSlots.length > 0 && (
                              <div className="bg-[var(--studio-bg)] border border-[var(--studio-hairline-strong)] rounded-[6px] p-2 space-y-2">
                                <div className="flex items-center gap-1.5 text-[10px] font-medium text-[var(--studio-text-secondary)]">
                                  <Link2 className="w-3.5 h-3.5 text-[var(--studio-text-muted)]" />
                                  <span>Aplicar estos colores a capas de tu skin</span>
                                </div>
                                {linkedColorSlots.length > 0 && (
                                  <div className="space-y-1">
                                    {linkedColorSlots.map((slot) => (
                                      <div
                                        key={slot.slotId}
                                        className="flex items-center justify-between gap-2 px-2 py-1 rounded-[6px] bg-[var(--studio-card-soft)] border border-[#353535] text-[11px]"
                                      >
                                        <span className="truncate text-[var(--studio-text)]">
                                          {slot.layerName} <span className="text-[var(--studio-text-muted)]">· {slot.propLabel}</span>
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const nextLayers = project.layers.map((l) =>
                                              l.id === slot.layerId
                                                ? applyLayerColorSlotValue(l, slot.propKey, st.defaultValue || '#FFFFFF')
                                                : l
                                            );
                                            updateSettingAndLayers(null, nextLayers, 'Desvincular color de capa');
                                          }}
                                          className="text-[10px] text-[var(--studio-text-muted)] hover:text-rose-700 dark:text-rose-300 shrink-0"
                                        >
                                          Quitar
                                        </button>
                                      </div>
                                    ))}
                                  </div>
                                )}
                                {unlinkedColorSlots.length > 0 && (
                                  <div className="flex items-center gap-1.5">
                                    <select
                                      value={chosenColorSlotId}
                                      onChange={(e) =>
                                        setSelectedColorSlotByIdx((prev) => ({
                                          ...prev,
                                          [idx]: e.target.value,
                                        }))
                                      }
                                      className="flex-1 bg-[var(--studio-deep)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-1 text-[11px] text-[var(--studio-text)]"
                                    >
                                      {unlinkedColorSlots.map((slot) => (
                                        <option key={slot.slotId} value={slot.slotId}>
                                          {slot.layerName} — {slot.propLabel}
                                        </option>
                                      ))}
                                    </select>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const targetSlot = unlinkedColorSlots.find((s) => s.slotId === chosenColorSlotId);
                                        if (!targetSlot) return;
                                        const fallbackHex = st.defaultValue.trim() || '#FFFFFF';
                                        const nextLayers = project.layers.map((l) =>
                                          l.id === targetSlot.layerId
                                            ? applyLayerColorSlotValue(
                                                l,
                                                targetSlot.propKey,
                                                `$${st.key}|${fallbackHex}`
                                              )
                                            : l
                                        );
                                        updateSettingAndLayers(
                                          null,
                                          nextLayers,
                                          `Conectar paleta $${st.key} a ${targetSlot.layerName}`
                                        );
                                      }}
                                      className="px-2.5 py-1 rounded-[6px] bg-[var(--studio-raised)] hover:bg-[var(--studio-raised)] text-[var(--studio-text)] text-[10px] whitespace-nowrap shrink-0"
                                    >
                                      + Conectar capa
                                    </button>
                                  </div>
                                )}
                              </div>
                            )}

                            {/* Collapsed Advanced Footer for Select options */}
                            <div className="flex flex-wrap items-center gap-1.5 pt-1">
                              {project.layers.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setShowOptionLayersByIdx((prev) => ({ ...prev, [idx]: !showChoiceLayers }))
                                  }
                                  className="px-2 py-1 rounded-[6px] bg-[var(--studio-bg)] hover:bg-[var(--studio-card)] border border-[var(--studio-hairline-strong)] text-[10px] text-[var(--studio-text-secondary)]"
                                >
                                  {showChoiceLayers ? 'Ocultar capas por opción' : 'Mostrar/ocultar capas por opción'}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  const nextOpen = !isExpanded;
                                  setExpandedSettingIdx(nextOpen ? idx : null);
                                  setAdvancedSettingKeys((prev) => ({ ...prev, [idx]: nextOpen }));
                                }}
                                className="px-2 py-1 rounded-[6px] bg-[var(--studio-bg)] hover:bg-[var(--studio-card)] border border-[var(--studio-hairline-strong)] text-[10px] text-[var(--studio-text-secondary)] flex items-center gap-1"
                              >
                                <span>Opciones avanzadas</span>
                                <ChevronDown className={`w-3 h-3 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                              </button>
                            </div>

                            {showAdv && (
                              <label className="block text-[10px]">
                                <span className="text-[var(--studio-text-muted)]" title="key en manifest.json">Clave interna</span>
                                <input
                                  type="text"
                                  value={st.key}
                                  onChange={(e) => {
                                    const cleaned = e.target.value.replace(/[^a-zA-Z0-9_-]/g, '');
                                    updateSetting({ key: cleaned }, 'Clave de ajuste');
                                  }}
                                  className="mt-0.5 w-full bg-[var(--studio-card-soft)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-1 font-mono text-[11px] text-sky-700 dark:text-sky-300"
                                />
                              </label>
                            )}
                          </div>
                        )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                    </div>
                  </div>
                )}
              </section>
            );
          })()}
        </div>

        {/* Right: Interactive Live Preview (Bubble & Simulador Opciones) */}
        <div className="studio-split-preview order-1 lg:order-2 bg-[var(--studio-card)] border border-[var(--studio-hairline)] rounded p-3 sm:p-4 studio-compact-pad space-y-2 sm:space-y-3 shadow-none">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-white">Vista Previa En Vivo</h3>
              <span className="text-[10px] text-emerald-700 dark:text-emerald-300 font-medium">
                ● Actualización automática
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1 bg-[var(--studio-bg)] p-1 rounded-[8px] border border-[var(--studio-hairline)] text-[10px]">
              {(
                [
                  { id: 'menu', label: 'Bubble', icon: Sparkles },
                  { id: 'settings', label: 'Opciones', icon: SlidersHorizontal },
                ] as const
              ).map((p) => {
                const PIcon = p.icon;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPreviewTab(p.id)}
                    className={`px-2 py-1 rounded-[6px] transition-colors flex items-center justify-center gap-1 whitespace-nowrap ${
                      previewTab === p.id
                        ? 'bg-[var(--studio-accent)] text-white font-semibold'
                        : 'text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-raised)]'
                    }`}
                  >
                    <PIcon className="w-3 h-3 shrink-0" />
                    <span>{p.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {(() => {
            const effectiveMenuDim =
              menuStyle.backdropBlur > 0.5 && menuStyle.glass > 0
                ? Number((menuStyle.dim * 0.55).toFixed(2))
                : menuStyle.dim;
            const dimScaledActive = menuStyle.backdropBlur > 0.5 && menuStyle.glass > 0;
            const fillCss = mochyHexToCss(menuStyle.fill, 'rgba(22,24,34,0.88)');
            const activeFillCss = mochyHexToCss(menuStyle.activeFill, accentCss);
            const inkCss = mochyHexToCss(menuStyle.ink, '#FFFFFF');
            const labelCss = mochyHexToCss(menuStyle.labelColor || menuStyle.ink, '#FFFFFF');
            const labelFillCss = mochyHexToCss(menuStyle.labelFill, 'rgba(16,18,24,0.72)');
            const strokeCss =
              menuStyle.stroke > 0
                ? `${menuStyle.stroke}px solid ${mochyHexToCss(menuStyle.strokeColor, 'rgba(255,255,255,0.2)')}`
                : undefined;
            const glassBlurCss = menuStyle.glass > 0 ? `blur(${Math.min(18, menuStyle.glass * 0.45)}px)` : undefined;

            type PreviewMenuRow = {
              key: string;
              title: string;
              isDefault?: boolean;
              isFixed?: boolean;
              isActive?: boolean;
              accentColorCss?: string;
              iconDataUrl?: string;
              iconType: 'lyrics' | 'queue' | 'shuffle' | 'repeat' | 'custom' | 'other' | 'edit';
            };

            const builtRows: PreviewMenuRow[] = [
              ...(menuStyle.showDefaults !== false
                ? [
                    { key: 'def-lyrics', title: 'Letras', isDefault: true, iconType: 'lyrics' as const },
                    { key: 'def-queue', title: 'Cola', isDefault: true, iconType: 'queue' as const },
                    { key: 'def-shuffle', title: 'Aleatorio', isDefault: true, iconType: 'shuffle' as const },
                    { key: 'def-repeat', title: 'Repetir', isDefault: true, iconType: 'repeat' as const },
                  ]
                : []),
              ...menuItems.map((m) => {
                const accentToken =
                  typeof m.accent === 'string' && m.accent.trim()
                    ? m.accent.trim()
                    : m.accentColor || (m.accent === true ? 'accent' : '');
                const hasAcc = accentToken.length > 0;
                return {
                  key: m.id,
                  title: m.title || 'Acción',
                  isActive: hasAcc,
                  accentColorCss: hasAcc
                    ? mochyHexToCss(accentToken === 'accent' ? menuStyle.activeFill : accentToken, activeFillCss)
                    : undefined,
                  iconDataUrl: m.iconDataUrl,
                  iconType: 'custom' as const,
                };
              }),
              { key: 'fixed-other', title: 'Other menu', isFixed: true, iconType: 'other' },
              { key: 'fixed-edit', title: 'Edit player', isFixed: true, iconType: 'edit' },
            ];

            const renderMenuIcon = (row: PreviewMenuRow, sizePx: number, colorCss: string) => {
              if (row.iconDataUrl) {
                return (
                  <img
                    src={row.iconDataUrl}
                    alt=""
                    style={{ width: `${sizePx}px`, height: `${sizePx}px` }}
                    className="object-contain shrink-0"
                  />
                );
              }
              const s = { width: `${sizePx}px`, height: `${sizePx}px`, color: colorCss };
              if (row.iconType === 'lyrics') return <MessageSquareQuote style={s} className="shrink-0" />;
              if (row.iconType === 'queue') return <ListMusic style={s} className="shrink-0" />;
              if (row.iconType === 'shuffle') return <Shuffle style={s} className="shrink-0" />;
              if (row.iconType === 'repeat') return <Repeat style={s} className="shrink-0" />;
              if (row.iconType === 'other') return <MoreHorizontal style={s} className="shrink-0" />;
              if (row.iconType === 'edit') return <Edit3 style={s} className="shrink-0" />;
              return <Sparkles style={s} className="shrink-0" />;
            };

            const stackButtonSize = Math.round(Math.min(48, Math.max(26, (menuStyle.size ?? 42) * 0.78)));
            const stackButtonRadius = menuStyle.corner === undefined ? 999 : Math.round(menuStyle.corner * 0.78);
            const pillRadius = Math.round((menuStyle.corner ?? 50) * 0.78);
            const cardRadius = Math.round((menuStyle.corner ?? 24) * 0.78);
            const gapPx = Math.max(4, Math.round((menuStyle.gap ?? 10) * 0.72));
            const alignEnd = menuButton.side !== 'start';

            return (
              <div className="flex justify-center">
                <div className="studio-phone-frame-wide rounded-[30px] border border-[var(--studio-hairline-strong)] relative overflow-hidden shadow-2xl bg-[#101218] flex flex-col">
                  <div
                    className="absolute inset-0 opacity-45 scale-110 pointer-events-none"
                    style={{
                      filter: 'blur(20px)',
                      background: simTrack.coverDataUrl
                        ? `url(${simTrack.coverDataUrl}) center/cover`
                        : `linear-gradient(135deg, ${simTrack.coverColors[0]}, ${simTrack.coverColors[1]})`,
                    }}
                  />
                  <div
                    className="absolute inset-0 bg-black pointer-events-none transition-opacity"
                    style={{
                      opacity: previewTab === 'menu' ? effectiveMenuDim : sheetDimOpacity,
                      backdropFilter:
                        previewTab === 'menu' && menuStyle.backdropBlur > 0
                          ? `blur(${Math.min(18, menuStyle.backdropBlur * 0.45)}px)`
                          : undefined,
                    }}
                  />

                  <div className="relative z-10 flex-1 flex flex-col p-3.5 overflow-y-auto">
                    {/* Bubble Preview (H1 + H2 1:1 with Android Mochy) */}
                    {previewTab === 'menu' && (
                      <div className="flex-1 flex flex-col justify-between gap-2">
                        <div className="flex items-center justify-between gap-2">
                          {menuButton.side === 'start' ? (
                            <button
                              type="button"
                              onClick={() => setPreviewMenuOpen((o) => !o)}
                              title="Alternar estado Cerrado/Abierto"
                              className="flex items-center justify-center shrink-0 overflow-hidden transition-transform"
                              style={{
                                width: `${Math.round((menuButton.size ?? 36) * 0.8)}px`,
                                height: `${Math.round((menuButton.size ?? 36) * 0.8)}px`,
                                borderRadius: `${menuButton.corner ?? 18}px`,
                                backgroundColor: mochyHexToCss(menuButton.fill, 'rgba(255,255,255,0.12)'),
                                border: menuButton.stroke
                                  ? `${menuButton.stroke}px solid ${mochyHexToCss(menuButton.strokeColor, 'rgba(255,255,255,0.2)')}`
                                  : undefined,
                              }}
                            >
                              {(previewMenuOpen ? menuButton.imageOpenDataUrl || menuButton.imageDataUrl : menuButton.imageDataUrl) ? (
                                <img
                                  src={previewMenuOpen ? menuButton.imageOpenDataUrl || menuButton.imageDataUrl : menuButton.imageDataUrl}
                                  alt=""
                                  className="w-4 h-4 object-contain transition-transform"
                                  style={{
                                    transform:
                                      previewMenuOpen && !menuButton.imageOpenDataUrl && menuButton.turn
                                        ? 'rotate(180deg)'
                                        : undefined,
                                  }}
                                />
                              ) : (
                                <ChevronDown
                                  className="w-4 h-4 transition-transform"
                                  style={{
                                    color: mochyHexToCss(menuButton.color, '#FFF'),
                                    transform:
                                      previewMenuOpen && (menuButton.turn ?? true) ? 'rotate(180deg)' : undefined,
                                  }}
                                />
                              )}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setPreviewMenuOpen((o) => !o)}
                              className="px-2 py-0.5 rounded bg-[var(--studio-raised)] hover:bg-white/20 text-[10px] text-[var(--studio-text)]/85 transition-colors"
                            >
                              Botón: {previewMenuOpen ? 'Abierto' : 'Cerrado'}
                            </button>
                          )}

                          {menuButton.side === 'start' && (
                            <button
                              type="button"
                              onClick={() => setPreviewMenuOpen((o) => !o)}
                              className="px-2 py-0.5 rounded bg-[var(--studio-raised)] hover:bg-white/20 text-[10px] text-[var(--studio-text)]/85 transition-colors"
                            >
                              {previewMenuOpen ? 'Abierto' : 'Cerrado'}
                            </button>
                          )}

                          {menuButton.side === 'end' && (
                            <button
                              type="button"
                              onClick={() => setPreviewMenuOpen((o) => !o)}
                              title="Alternar estado Cerrado/Abierto"
                              className="flex items-center justify-center shrink-0 overflow-hidden transition-transform"
                              style={{
                                width: `${Math.round((menuButton.size ?? 36) * 0.8)}px`,
                                height: `${Math.round((menuButton.size ?? 36) * 0.8)}px`,
                                borderRadius: `${menuButton.corner ?? 18}px`,
                                backgroundColor: mochyHexToCss(menuButton.fill, 'rgba(255,255,255,0.12)'),
                                border: menuButton.stroke
                                  ? `${menuButton.stroke}px solid ${mochyHexToCss(menuButton.strokeColor, 'rgba(255,255,255,0.2)')}`
                                  : undefined,
                              }}
                            >
                              {(previewMenuOpen ? menuButton.imageOpenDataUrl || menuButton.imageDataUrl : menuButton.imageDataUrl) ? (
                                <img
                                  src={previewMenuOpen ? menuButton.imageOpenDataUrl || menuButton.imageDataUrl : menuButton.imageDataUrl}
                                  alt=""
                                  className="w-4 h-4 object-contain transition-transform"
                                  style={{
                                    transform:
                                      previewMenuOpen && !menuButton.imageOpenDataUrl && menuButton.turn
                                        ? 'rotate(180deg)'
                                        : undefined,
                                  }}
                                />
                              ) : (
                                <ChevronDown
                                  className="w-4 h-4 transition-transform"
                                  style={{
                                    color: mochyHexToCss(menuButton.color, '#FFF'),
                                    transform:
                                      previewMenuOpen && (menuButton.turn ?? true) ? 'rotate(180deg)' : undefined,
                                  }}
                                />
                              )}
                            </button>
                          )}
                        </div>

                        <div
                          className={`flex-1 flex flex-col ${
                            menuStyle.atBottom ? 'justify-end' : 'justify-start'
                          } gap-2`}
                        >
                          {/* stack: NO card container; rows of pill label + size icon button aligned to menuButton.side */}
                          {menuStyle.layout === 'stack' && (
                            <div
                              className={`flex flex-col ${alignEnd ? 'items-end' : 'items-start'}`}
                              style={{ gap: `${gapPx}px` }}
                            >
                              {builtRows.map((row) => {
                                const btnBg = row.accentColorCss || fillCss;
                                const chip = (
                                  <span
                                    data-no-translate="true"
                                    className="px-2.5 py-1 rounded-full text-[11px] font-medium truncate max-w-[160px]"
                                    style={{
                                      backgroundColor: labelFillCss,
                                      color: labelCss,
                                    }}
                                  >
                                    {row.title}
                                  </span>
                                );
                                const btn = (
                                  <div
                                    className="flex items-center justify-center shrink-0 shadow-none"
                                    style={{
                                      width: `${stackButtonSize}px`,
                                      height: `${stackButtonSize}px`,
                                      borderRadius: `${stackButtonRadius}px`,
                                      backgroundColor: btnBg,
                                      border: strokeCss,
                                      backdropFilter: glassBlurCss,
                                    }}
                                  >
                                    {renderMenuIcon(row, 15, row.isActive ? '#FFFFFF' : inkCss)}
                                  </div>
                                );
                                return (
                                  <div key={row.key} className="flex items-center gap-2">
                                    {alignEnd ? (
                                      <>
                                        {chip}
                                        {btn}
                                      </>
                                    ) : (
                                      <>
                                        {btn}
                                        {chip}
                                      </>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {/* pill: independent column of capsule buttons, NO card wrapper, NO labelFill */}
                          {menuStyle.layout === 'pill' && (
                            <div
                              className={`flex flex-col ${alignEnd ? 'items-end' : 'items-start'}`}
                              style={{ gap: `${gapPx}px` }}
                            >
                              {builtRows.map((row) => (
                                <div
                                  key={row.key}
                                  className="inline-flex items-center gap-2 shadow-lg max-w-full"
                                  style={{
                                    paddingLeft: '11px',
                                    paddingRight: '11px',
                                    paddingTop: '8px',
                                    paddingBottom: '8px',
                                    borderRadius: `${pillRadius}px`,
                                    backgroundColor: row.accentColorCss || fillCss,
                                    border: strokeCss,
                                    backdropFilter: glassBlurCss,
                                  }}
                                >
                                  {renderMenuIcon(row, 14, row.isActive ? '#FFFFFF' : inkCss)}
                                  <span
                                    data-no-translate="true"
                                    className="text-[11px] font-semibold truncate"
                                    style={{ color: row.isActive ? '#FFFFFF' : labelCss }}
                                  >
                                    {row.title}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* card: ONE card container (210-270 dp scaled -> ~220px), full-width rows 14dp corner */}
                          {menuStyle.layout === 'card' && (
                            <div className={`flex ${alignEnd ? 'justify-end' : 'justify-start'}`}>
                              <div
                                className="w-[222px] p-2.5 shadow-2xl flex flex-col gap-1"
                                style={{
                                  borderRadius: `${cardRadius}px`,
                                  backgroundColor: fillCss,
                                  border: strokeCss,
                                  backdropFilter: glassBlurCss,
                                }}
                              >
                                {builtRows.map((row) => (
                                  <div
                                    key={row.key}
                                    className="w-full px-2.5 py-2 rounded-[11px] flex items-center gap-2.5"
                                    style={{
                                      backgroundColor: row.isActive
                                        ? `${row.accentColorCss || activeFillCss}47`
                                        : 'transparent',
                                    }}
                                  >
                                    {renderMenuIcon(row, 16, row.isActive ? row.accentColorCss || activeFillCss : inkCss)}
                                    <span
                                      data-no-translate="true"
                                      className="text-[11px] font-medium truncate"
                                      style={{ color: labelCss }}
                                    >
                                      {row.title}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* grid: ONE card container, 2 or 3 columns, vertical square tiles (icon above 11sp label) */}
                          {menuStyle.layout === 'grid' && (
                            <div className={`flex ${alignEnd ? 'justify-end' : 'justify-start'}`}>
                              <div
                                className={`w-full p-2.5 shadow-2xl grid gap-1.5 ${
                                  menuStyle.columns === 3 ? 'grid-cols-3' : 'grid-cols-2'
                                }`}
                                style={{
                                  borderRadius: `${cardRadius}px`,
                                  backgroundColor: fillCss,
                                  border: strokeCss,
                                  backdropFilter: glassBlurCss,
                                }}
                              >
                                {builtRows.map((row) => (
                                  <div
                                    key={row.key}
                                    className="rounded-[12px] px-1.5 py-2.5 flex flex-col items-center justify-center gap-1.5 text-center"
                                    style={{
                                      backgroundColor: row.isActive
                                        ? `${row.accentColorCss || activeFillCss}57`
                                        : 'rgba(255,255,255,0.08)',
                                    }}
                                  >
                                    {renderMenuIcon(row, 17, row.isActive ? row.accentColorCss || activeFillCss : inkCss)}
                                    <span
                                      data-no-translate="true"
                                      className="text-[10px] font-medium leading-tight truncate w-full"
                                      style={{ color: labelCss }}
                                    >
                                      {row.title}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          <div className="space-y-0.5 text-center pt-1">
                            {dimScaledActive && (
                              <div className="text-[9px] font-mono text-sky-700 dark:text-sky-300/90">
                                Con blur de fondo: dim × 0.55 ({menuStyle.dim} → {effectiveMenuDim})
                              </div>
                            )}
                            <div className="text-[9px] text-white/55">
                              {`${menuStyle.layout.toUpperCase()} · ${menuStyle.atBottom ? 'Abajo (atBottom)' : 'Arriba'} · lado ${menuButton.side}`}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                {/* Interactive End-User Simulator (settings & customise) */}
                {previewTab === 'settings' && (
                  <div
                    className="flex-1 flex flex-col gap-2.5 p-3 border border-[var(--studio-hairline)] overflow-y-auto"
                    style={{
                      backgroundColor: sheetStyle.enabled ? sheetSurfaceCss : 'rgba(18,20,28,0.88)',
                      borderRadius: `${sheetStyle.enabled ? Math.min(28, sheetStyle.corner) : 20}px`,
                      backdropFilter: 'blur(16px)',
                    }}
                  >
                    <div className="flex items-center gap-2 pb-1">
                      <div className="w-6 h-6 rounded-full bg-[var(--studio-raised)] flex items-center justify-center">
                        <ChevronLeft className="w-3.5 h-3.5 text-white" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">
                          {sheetsMeta.customiseTitle || project.name}
                        </div>
                        <div className="text-[9px] text-white/55">Así lo verá el usuario</div>
                      </div>
                    </div>

                    {project.settings.filter((s) => !RESERVED_KEYS.has(s.key) && s.type !== 'text' && s.type !== 'slider').length === 0 ? (
                      <div className="text-[11px] text-white/55 text-center py-8">
                        Sin opciones aún. Crea interruptores o selectores en "2. Opciones".
                      </div>
                    ) : (
                      project.settings
                        .filter((s) => !RESERVED_KEYS.has(s.key) && s.type !== 'text' && s.type !== 'slider')
                        .map((st, idx) => {
                          const liveVal = simSettings[st.key] ?? st.defaultValue;
                          return (
                            <div
                              key={`${st.key}-${idx}`}
                              className="p-2.5 space-y-1.5"
                              style={{
                                backgroundColor: sheetStyle.enabled ? sheetRowSurfaceCss : 'rgba(255,255,255,0.08)',
                                borderRadius: `${Math.min(18, sheetStyle.rowCorner)}px`,
                              }}
                            >
                              {st.type === 'toggle' ? (
                                <button
                                  type="button"
                                  onClick={() => onChangeSimSetting(st.key, liveVal === 'true' ? 'false' : 'true')}
                                  className="w-full flex items-center justify-between text-white text-[11px] text-left"
                                >
                                  <span className="truncate pr-2 font-medium">{st.label}</span>
                                  <span
                                    className={`w-8 h-4 rounded-full p-0.5 flex items-center transition-colors shrink-0 ${
                                      liveVal === 'true' ? 'bg-white justify-end' : 'bg-white/25 justify-start'
                                    }`}
                                  >
                                    <span
                                      className={`w-3 h-3 rounded-full ${
                                        liveVal === 'true' ? 'bg-[var(--studio-card-soft)]' : 'bg-[var(--studio-raised)]0'
                                      }`}
                                    />
                                  </span>
                                </button>
                              ) : st.type === 'select' && st.options ? (
                                <div className="space-y-1">
                                  <div className="text-[11px] font-medium text-white">{st.label}</div>
                                  <div className="flex flex-wrap gap-1">
                                    {st.options.map((op) => {
                                      const swatchColor = isColorOptionValue(op.value)
                                        ? HEX_COLOR_VALUE_RE.test(op.value.trim())
                                          ? mochyHexToCss(op.value, '#FF5FD2')
                                          : op.value === 'accent'
                                          ? accentCss
                                          : op.value === 'cover' || op.value === 'played'
                                          ? simTrack.accent
                                          : '#94A3B8'
                                        : null;
                                      return (
                                        <button
                                          key={op.value}
                                          type="button"
                                          onClick={() => onChangeSimSetting(st.key, op.value)}
                                          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] border transition-colors ${
                                            liveVal === op.value
                                              ? 'bg-white text-[#1A1A1A] border-white font-semibold'
                                              : 'bg-black/30 text-white/80 border-[var(--studio-hairline)]'
                                          }`}
                                        >
                                          {swatchColor && (
                                            <span
                                              className="w-2.5 h-2.5 rounded-full border border-black/25 shrink-0"
                                              style={{ backgroundColor: swatchColor }}
                                            />
                                          )}
                                          <span>{op.label}</span>
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              ) : null}
                              {st.description && (
                                <div className="text-[9px] text-white/55">{st.description}</div>
                              )}
                            </div>
                          );
                        })
                    )}

                    {/* Live Glass Preview inside Opciones Simulator */}
                    {(activeGlassOverrides.blur !== undefined || activeGlassOverrides.uniforms) && (() => {
                      const effBlur = activeGlassOverrides.blur ?? project.glass.blur ?? 14;
                      const effUniforms = { ...(project.glass.uniforms || {}), ...(activeGlassOverrides.uniforms || {}) };
                      const effSat = effUniforms.saturation ?? 1.35;
                      const effTint = effUniforms.tintAlpha ?? 0.42;
                      const effBevel = effUniforms.bevel ?? 18;
                      const effRim = effUniforms.rimAlpha ?? 0.55;
                      const effSheen = effUniforms.sheen ?? 0.45;
                      return (
                        <div className="p-2.5 rounded-[14px] bg-black/35 border border-[var(--studio-hairline)] space-y-2">
                          <div className="text-[10px] text-white/75 font-medium">
                            Vista previa de barra y MiniPlayer
                          </div>
                          <div
                            className="h-9 rounded-full flex items-center justify-around px-3 relative overflow-hidden"
                            style={{
                              backdropFilter: `blur(${effBlur * 1.4}px) saturate(${effSat})`,
                              backgroundColor: `rgba(18, 20, 30, ${effTint})`,
                              boxShadow: `0 6px 16px rgba(0,0,0,0.4), inset 0 1px ${Math.round(3 + effBevel * 0.4)}px rgba(255,255,255,${(effRim * 0.65).toFixed(2)})`,
                              border: `1px solid rgba(255,255,255,${Math.max(0.15, effRim * 0.55).toFixed(2)})`,
                            }}
                          >
                            <div
                              className="pointer-events-none absolute inset-0"
                              style={{
                                background: `linear-gradient(115deg, rgba(255,255,255,${(effSheen * 0.35).toFixed(2)}) 0%, transparent 45%)`,
                              }}
                            />
                            <span className="relative text-[10px] font-semibold text-white">MiniPlayer</span>
                            <span className="relative text-[10px] text-white/75">Barra</span>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}
              </div>
            </div>
          </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
};
