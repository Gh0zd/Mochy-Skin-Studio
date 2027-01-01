import React, { useEffect, useState } from 'react';
import {
  AndroidPreviewVersion,
  BackgroundLayerConfig,
  DemoTrack,
  DEVICE_PRESETS,
  DevicePresetId,
  LayerGroup,
  LayerNode,
  MOCHY_LIMITS,
  MochyProject,
} from '../types/mochy';
import {
  DEFAULT_MINI_CONFIG,
  DEMO_TRACKS,
} from '../data/presets';
import { CanvasStage } from './CanvasStage';
import {
  ChevronLeft,
  Download,
  Eye,
  EyeOff,
  Home,
  Library,
  Pause,
  Play,
  Search,
  Settings,
  SkipForward,
  Sparkles,
  Tag,
  Trash2,
  Upload,
} from 'lucide-react';
import { BackgroundStudioPanel } from './BackgroundStudioPanel';
import { IncludeModuleToggle } from './IncludeModuleToggle';
import { mochyHexToCss } from '../utils/colorUtils';

interface LookAndBarStudioProps {
  mode: 'backgrounds' | 'identity';
  project: MochyProject;
  onChangeProject: (patch: Partial<MochyProject>, historyLabel: string) => void;
  playerBottomBarEnabled: boolean;
  simTrack: DemoTrack;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onOpenShadersTab?: () => void;
  activeLayers?: LayerNode[];
  activeGroups?: LayerGroup[];
  simSettings?: Record<string, string>;
  simTime?: number;
  audioEnergy?: { bass: number; mid: number; treble: number; level: number };
  spectrumBins?: number[];
  isLiked?: boolean;
  onToggleLike?: () => void;
  isShuffle?: boolean;
  onToggleShuffle?: () => void;
  isRepeat?: boolean;
  onToggleRepeat?: () => void;
  isDarkTheme?: boolean;
  hasLyrics?: boolean;
  isLandscape?: boolean;
  devicePreset?: DevicePresetId;
  androidPreviewVersion?: AndroidPreviewVersion;
  onSeek?: (sec: number) => void;
  onNextTrack?: () => void;
  onPrevTrack?: () => void;
}

const NOOP = () => {};

export const LookAndBarStudio: React.FC<LookAndBarStudioProps> = ({
  mode,
  project,
  onChangeProject,
  simTrack,
  isPlaying,
  onTogglePlay,
  onOpenShadersTab,
  activeLayers,
  activeGroups,
  simSettings,
  simTime: simTimeProp,
  audioEnergy: audioEnergyProp,
  spectrumBins,
  isLiked = false,
  onToggleLike = NOOP,
  isShuffle = false,
  onToggleShuffle = NOOP,
  isRepeat = false,
  onToggleRepeat = NOOP,
  isDarkTheme = true,
  hasLyrics = true,
  isLandscape = false,
  devicePreset = '390x844',
  androidPreviewVersion = '14+',
  onSeek = NOOP,
  onNextTrack = NOOP,
  onPrevTrack = NOOP,
}) => {
  const [internalSimTime, setInternalSimTime] = useState(2);
  const [previewMotion, setPreviewMotion] = useState(true);
  const [soloBackground, setSoloBackground] = useState(false);
  const [hoveredBgPreview, setHoveredBgPreview] = useState<{
    backgrounds: BackgroundLayerConfig[];
    playerDim?: number;
  } | null>(null);

  const togglePreviewMotion = () => {
    setPreviewMotion((prev) => !prev);
  };

  useEffect(() => {
    if (mode !== 'backgrounds' || !previewMotion) return;
    if (isPlaying && simTimeProp !== undefined) return;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      setInternalSimTime((t) => (t + 0.04) % 600);
    }, 33);
    return () => window.clearInterval(id);
  }, [mode, previewMotion, isPlaying, simTimeProp]);

  const effectiveSimTime = previewMotion
    ? isPlaying && simTimeProp !== undefined
      ? simTimeProp
      : internalSimTime
    : 2;
  const audioBass = previewMotion
    ? 0.22 + Math.pow(Math.abs(Math.sin(effectiveSimTime * 2.4)), 2) * 0.62
    : 0.14;
  const audioMid = previewMotion
    ? 0.2 + Math.abs(Math.sin(effectiveSimTime * 3.8 + 1.1)) * 0.55
    : 0.12;
  const audioTreble = previewMotion
    ? 0.16 + Math.abs(Math.cos(effectiveSimTime * 6.2)) * 0.48
    : 0.09;
  const effectiveAudioEnergy = previewMotion
    ? isPlaying && audioEnergyProp
      ? audioEnergyProp
      : {
          bass: audioBass,
          mid: audioMid,
          treble: audioTreble,
          level: (audioBass + audioMid + audioTreble) / 3,
        }
    : {
        bass: 0.14,
        mid: 0.12,
        treble: 0.09,
        level: 0.12,
      };

  const handleAssetUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'iconDataUrl' | 'bannerDataUrl'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChangeProject(
          { [target]: reader.result },
          `Subir ${target === 'iconDataUrl' ? 'icono' : 'banner'}`
        );
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleFontUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    kind: 'fontRegular' | 'fontBold'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const base64 = reader.result.split(',')[1] || '';
        onChangeProject(
          { [kind]: { name: file.name, dataBase64: base64 } },
          `Cargar fuente ${file.name}`
        );
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const accentCss = mochyHexToCss(project.look.accentColor, simTrack.accent);
  const barActiveCss = mochyHexToCss(project.bar.activeColor || project.look.accentColor, accentCss);
  const barInactiveCss = mochyHexToCss(project.bar.inactiveColor, '#9A9A9A');
  const mini = project.mini || DEFAULT_MINI_CONFIG();
  const includeBackgrounds = project.includeBackgrounds !== false;

  const renderTabIcon = (tabKey?: string) => {
    if (tabKey === 'search') return <Search className="w-3.5 h-3.5" />;
    if (tabKey === 'library') return <Library className="w-3.5 h-3.5" />;
    if (tabKey === 'settings') return <Settings className="w-3.5 h-3.5" />;
    return <Home className="w-3.5 h-3.5" />;
  };

  return (
    <div className="flex-1 overflow-y-auto studio-scroll-area bg-[var(--studio-bg)] safe-px py-3 sm:p-5 studio-compact-pad text-[var(--studio-text)]">
      <div className="max-w-6xl mx-auto studio-split-grid">
        {/* Left Column */}
        <div className="studio-split-controls order-2 lg:order-1 space-y-4 min-w-0">
          {mode === 'backgrounds' && (
            <>
              <section className="bg-[var(--studio-card)] border border-[var(--studio-hairline)] rounded-[8px] p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--studio-hairline)] pb-3.5">
                  <div className="min-w-0">
                    <h2 className="text-[14px] font-medium text-[var(--studio-text)] flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[var(--studio-text-muted)] shrink-0" />
                      <span>
                        Fondos Animados del Reproductor ({project.backgrounds.length} / {MOCHY_LIMITS.MAX_BG_LAYERS})
                      </span>
                    </h2>
                    <p className="text-[12px] text-[var(--studio-text-muted)] mt-0.5">
                      Combina portada en vivo, colores fluidos, GIF/WebP o shaders GPU. Previsualización a la derecha.
                    </p>
                  </div>
                  <IncludeModuleToggle
                    checked={includeBackgrounds}
                    onChange={(next) =>
                      onChangeProject(
                        { includeBackgrounds: next },
                        next ? 'Incluir fondos' : 'Excluir fondos'
                      )
                    }
                    checkedLabel="Incluir en la skin"
                    uncheckedLabel="No incluir (omitido)"
                  />
                </div>

                {!includeBackgrounds && (
                  <div className="px-3 py-2 rounded-[6px] bg-[var(--studio-bg)] border border-[var(--studio-hairline)] text-[11px] text-[var(--studio-text-secondary)]">
                    Fondos excluidos de la exportación. Activa el interruptor para incluirlos en tu skin.
                  </div>
                )}

                <BackgroundStudioPanel
                  project={project}
                  onChangeProject={onChangeProject}
                  onOpenShadersTab={onOpenShadersTab}
                  onPreviewBackgrounds={setHoveredBgPreview}
                />
              </section>
            </>
          )}

          {mode === 'identity' && (
            <>
            <section className="bg-[var(--studio-card)] border border-[var(--studio-hairline)] rounded-[8px] p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--studio-hairline)] pb-3.5">
                <div>
                  <h2 className="text-[14px] font-medium text-[var(--studio-text)] flex items-center gap-2">
                    <Tag className="w-4 h-4 text-[var(--studio-text-muted)]" />
                    <span>Identidad de la Skin</span>
                  </h2>
                  <p className="text-[12px] text-[var(--studio-text-muted)] mt-0.5">
                    Nombre, icono, banner y tipografía que verá quien instale tu skin en Mochy.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <label className="block">
                  <span className="text-[var(--studio-text-secondary)]">Nombre de la Skin</span>
                  <input
                    type="text"
                    value={project.name}
                    onChange={(e) => onChangeProject({ name: e.target.value }, 'Cambiar nombre')}
                    className="mt-1 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded px-2.5 py-1.5 text-[var(--studio-text)]"
                  />
                </label>

                <label className="block">
                  <span className="text-[var(--studio-text-secondary)]">Versión</span>
                  <input
                    type="text"
                    value={project.version}
                    onChange={(e) => onChangeProject({ version: e.target.value }, 'Cambiar versión')}
                    placeholder="1.0.0"
                    className="mt-1 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded px-2.5 py-1.5 font-mono text-[var(--studio-text)]"
                  />
                </label>

                <label className="block">
                  <span className="text-[var(--studio-text-secondary)]">Autor / Creador</span>
                  <input
                    type="text"
                    value={project.author}
                    onChange={(e) => onChangeProject({ author: e.target.value }, 'Cambiar autor')}
                    className="mt-1 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded px-2.5 py-1.5 text-[var(--studio-text)]"
                  />
                </label>

                <div className="block sm:col-span-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--studio-text-secondary)]">ID único del módulo (sin espacios)</span>
                    <button
                      type="button"
                      onClick={() => {
                        const slug = (project.name || 'mi-skin')
                          .toLowerCase()
                          .normalize('NFD')
                          .replace(/[\u0300-\u036f]/g, '')
                          .replace(/[^a-z0-9._-]+/g, '-')
                          .replace(/^-+|-+$/g, '');
                        onChangeProject({ id: slug || 'mi-skin-mochy' }, 'Generar ID desde nombre');
                      }}
                      className="text-[10px] text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)]"
                    >
                      Auto desde nombre
                    </button>
                  </div>
                  <input
                    type="text"
                    value={project.id}
                    onChange={(e) => onChangeProject({ id: e.target.value }, 'Cambiar ID')}
                    className="mt-1 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] px-2.5 py-1.5 font-mono text-[var(--studio-text)]"
                  />
                </div>
              </div>

              <label className="block text-xs">
                <span className="text-[var(--studio-text-secondary)]">Descripción del módulo</span>
                <textarea
                  rows={4}
                  value={project.description}
                  onChange={(e) => onChangeProject({ description: e.target.value }, 'Cambiar descripción')}
                  placeholder="Describe qué incluye tu skin, sus animaciones y diseño..."
                  className="mt-1 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded p-2.5 text-[var(--studio-text)] resize-y"
                />
              </label>

              {/* Icon & Banner Upload */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--studio-hairline)] text-xs">
                <div className="flex items-center gap-2 p-2.5 rounded bg-[var(--studio-card)] border border-[var(--studio-hairline)]">
                  <label className="flex-1 flex items-center gap-3 cursor-pointer min-w-0">
                    {project.iconDataUrl ? (
                      <img src={project.iconDataUrl} alt="" className="w-11 h-11 rounded-[8px] object-cover border border-[var(--studio-hairline)] shrink-0" />
                    ) : (
                      <div className="w-11 h-11 rounded-[8px] bg-[var(--studio-deep)] border border-[var(--studio-hairline)] flex items-center justify-center shrink-0">
                        <Upload className="w-4 h-4 text-[var(--studio-text-secondary)]" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="font-medium text-[var(--studio-text)]">Icono de Skin (1:1)</div>
                      <div className="text-[11px] text-[var(--studio-text-secondary)] truncate">PNG / WebP &lt; 8 MB</div>
                    </div>
                    <input type="file" accept="image/*" onChange={(e) => handleAssetUpload(e, 'iconDataUrl')} className="hidden" />
                  </label>
                  {project.iconDataUrl && (
                    <button
                      type="button"
                      onClick={() => onChangeProject({ iconDataUrl: undefined }, 'Quitar icono')}
                      className="p-1.5 rounded hover:bg-rose-500/20 text-[var(--studio-text-secondary)] hover:text-rose-700 dark:text-rose-300"
                      title="Quitar icono"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2 p-2.5 rounded bg-[var(--studio-card)] border border-[var(--studio-hairline)]">
                  <label className="flex-1 flex items-center gap-3 cursor-pointer min-w-0">
                    {project.bannerDataUrl ? (
                      <img src={project.bannerDataUrl} alt="" className="w-16 h-11 rounded object-cover border border-[var(--studio-hairline)] shrink-0" />
                    ) : (
                      <div className="w-16 h-11 rounded bg-[var(--studio-deep)] border border-[var(--studio-hairline)] flex items-center justify-center shrink-0">
                        <Upload className="w-4 h-4 text-[var(--studio-text-secondary)]" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="font-medium text-[var(--studio-text)]">Banner Superior (2:1)</div>
                      <div className="text-[11px] text-[var(--studio-text-secondary)] truncate">Cabecera de detalles</div>
                    </div>
                    <input type="file" accept="image/*" onChange={(e) => handleAssetUpload(e, 'bannerDataUrl')} className="hidden" />
                  </label>
                  {project.bannerDataUrl && (
                    <button
                      type="button"
                      onClick={() => onChangeProject({ bannerDataUrl: undefined }, 'Quitar banner')}
                      className="p-1.5 rounded hover:bg-rose-500/20 text-[var(--studio-text-secondary)] hover:text-rose-700 dark:text-rose-300"
                      title="Quitar banner"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Custom Fonts */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-[var(--studio-hairline)] text-xs">
                <label className="flex items-center justify-between p-2 rounded bg-[var(--studio-card)] border border-[var(--studio-hairline)] cursor-pointer">
                  <span className="truncate text-[var(--studio-text)]">
                    {project.fontRegular ? project.fontRegular.name : 'Fuente Regular (.ttf/.otf)'}
                  </span>
                  <Upload className="w-3.5 h-3.5 text-[var(--studio-text-muted)] shrink-0 ml-2" />
                  <input type="file" accept=".ttf,.otf" onChange={(e) => handleFontUpload(e, 'fontRegular')} className="hidden" />
                </label>
                <label className="flex items-center justify-between p-2 rounded bg-[var(--studio-card)] border border-[var(--studio-hairline)] cursor-pointer">
                  <span className="truncate text-[var(--studio-text)]">
                    {project.fontBold ? project.fontBold.name : 'Fuente Bold (.ttf/.otf)'}
                  </span>
                  <Upload className="w-3.5 h-3.5 text-[var(--studio-text-muted)] shrink-0 ml-2" />
                  <input type="file" accept=".ttf,.otf" onChange={(e) => handleFontUpload(e, 'fontBold')} className="hidden" />
                </label>
                <select
                  value={project.fontScope}
                  onChange={(e) => onChangeProject({ fontScope: e.target.value as 'player' | 'app' }, 'Ámbito de fuente')}
                  className="bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded px-2.5 py-2 text-[var(--studio-text)]"
                >
                  <option value="player">Ámbito: Reproductor</option>
                  <option value="app">Ámbito: Toda la app</option>
                </select>
              </div>
            </section>
          </>
          )}
        </div>

        {/* Right Column: Sticky Live Preview */}
        <div className="studio-split-preview order-1 lg:order-2 bg-[var(--studio-card)] border border-[var(--studio-hairline)] rounded-[8px] p-3.5 sm:p-4 studio-compact-pad space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-[13px] font-medium text-[var(--studio-text)]">
                {mode === 'identity' ? 'Vista Previa: Ficha en Mochy Music' : 'Vista Previa en Vivo del Fondo'}
              </h3>
              <p className="text-[11px] text-[var(--studio-text-muted)]">
                {mode === 'identity'
                  ? 'Así verán tu módulo al abrirlo en Mochy Music'
                  : `Mostrando: ${simTrack.title} — ${simTrack.artist}`}
              </p>
            </div>
            {mode === 'backgrounds' && (
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setSoloBackground((prev) => !prev)}
                  className={`h-7 px-2.5 rounded-[7px] border text-[11.5px] font-medium flex items-center gap-1.5 transition-colors ${
                    soloBackground
                      ? 'bg-[var(--studio-raised)] border-[#2680eb]/60 text-[var(--studio-text)]'
                      : 'bg-[var(--studio-bg)] hover:bg-[var(--studio-raised)] border-[var(--studio-hairline)] text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)]'
                  }`}
                >
                  {soloBackground ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  <span>{soloBackground ? 'Reproductor' : 'Solo fondo'}</span>
                </button>
                <button
                  type="button"
                  onClick={togglePreviewMotion}
                  className="h-7 px-2.5 rounded-[7px] bg-[var(--studio-bg)] hover:bg-[var(--studio-raised)] border border-[var(--studio-hairline)] text-[11.5px] font-medium text-[var(--studio-text)] flex items-center gap-1.5 transition-colors"
                >
                  {previewMotion ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{previewMotion ? 'Pausar' : 'Reproducir'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Phone Screen */}
          <div className="flex justify-center">
            {mode === 'identity' ? (
              /* Mochy Module Detail Card Preview (modeled after Mochy UI) */
              <div className="studio-phone-frame rounded-[30px] border border-[var(--studio-hairline-strong)] relative overflow-hidden shadow-2xl flex flex-col justify-between bg-[#0B0B0E]">
                {/* Top Banner */}
                <div className="relative h-32 w-full shrink-0 overflow-hidden">
                  {project.bannerDataUrl ? (
                    <img src={project.bannerDataUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div
                      className="w-full h-full"
                      style={{
                        background: `linear-gradient(135deg, ${accentCss}88 0%, ${simTrack.coverColors[0]} 65%, #121216 100%)`,
                      }}
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-[#0B0B0E]" />
                  <div className="absolute top-3 left-3 w-6 h-6 rounded-full bg-black/50 flex items-center justify-center text-white">
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </div>
                </div>

                {/* Module Header + Card Info */}
                <div className="px-3.5 -mt-6 relative z-10 flex-1 overflow-y-auto space-y-3 pb-24">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-14 h-14 rounded-2xl shrink-0 overflow-hidden border border-[var(--studio-hairline)] shadow-xl flex items-center justify-center text-lg font-bold text-white"
                      style={{ backgroundColor: accentCss }}
                    >
                      {project.iconDataUrl ? (
                        <img src={project.iconDataUrl} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <span>{(project.name || 'M').slice(0, 1).toUpperCase()}</span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold text-white leading-tight line-clamp-2">
                        {project.name || 'Mi Skin Mochy'}
                      </div>
                      <div className="text-[10px] text-white/65 truncate mt-0.5">
                        por {project.author || 'Creador'}
                      </div>
                    </div>
                    <div className="w-8 h-8 rounded-full bg-white text-[#111111] flex items-center justify-center shrink-0 shadow">
                      <Download className="w-4 h-4" />
                    </div>
                  </div>

                  {/* Metadata Strip */}
                  <div className="flex items-center justify-between py-2 border-y border-[var(--studio-hairline)] text-[10px]">
                    <div>
                      <div className="text-[8px] text-white/45">Versión</div>
                      <div className="text-white font-mono">v{project.version || '1.0.0'}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-[8px] text-white/45">Formato</div>
                      <div className="text-white font-mono">.mochyymodule</div>
                    </div>
                  </div>

                  {/* Description Card */}
                  <div className="p-3 rounded-2xl bg-[#18181D] border border-[var(--studio-hairline)] space-y-1.5">
                    <div className="text-[11px] font-bold text-white">Acerca de este módulo</div>
                    <p className="text-[10px] text-white/75 leading-relaxed whitespace-pre-wrap">
                      {project.description || 'Skin personalizada diseñada con Mochy Skin Studio.'}
                    </p>
                  </div>
                </div>

                {/* MiniPlayer + Bottom Nav Preview at bottom */}
                <div className="absolute bottom-2 left-0 right-0 px-2 space-y-1.5 z-20 pointer-events-none">
                  {mini.enabled && (
                    <div className="h-10 rounded-full bg-[#1C1D24]/90 backdrop-blur-md border border-[var(--studio-hairline)] px-2.5 flex items-center gap-2 shadow-xl">
                      <div
                        className="w-7 h-7 rounded-full overflow-hidden shrink-0"
                        style={{
                          background: `linear-gradient(135deg, ${simTrack.coverColors[0]}, ${simTrack.coverColors[1]})`,
                        }}
                      >
                        {simTrack.coverDataUrl && (
                          <img src={simTrack.coverDataUrl} alt="" className="w-full h-full object-cover" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-[10px] font-semibold text-white truncate">{simTrack.title}</div>
                        <div className="text-[8px] text-white/60 truncate">{simTrack.artist}</div>
                      </div>
                      <Pause className="w-3 h-3 text-white fill-current shrink-0" />
                      <SkipForward className="w-3 h-3 text-white/80 shrink-0" />
                    </div>
                  )}

                  {project.bar.enabled && (
                    <div
                      className="h-10 rounded-full border border-[var(--studio-hairline)] flex items-center justify-around px-2 shadow-xl"
                      style={{
                        backgroundColor: project.bar.fill
                          ? mochyHexToCss(project.bar.fill, 'rgba(18,20,30,0.9)')
                          : 'rgba(18,20,30,0.9)',
                      }}
                    >
                      {project.bar.tabs.map((tab, i) => {
                        const active = i === 3;
                        const customIcon = active
                          ? tab.iconOnDataUrl || tab.iconDataUrl
                          : tab.iconDataUrl;
                        return (
                          <div
                            key={i}
                            className="flex flex-col items-center"
                            style={{ color: active ? barActiveCss : barInactiveCss }}
                          >
                            {customIcon ? (
                              <img src={customIcon} alt={tab.label} className="w-3.5 h-3.5 object-contain" />
                            ) : (
                              renderTabIcon(tab.tab)
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              (() => {
                const presetDims = devicePreset
                  ? DEVICE_PRESETS.find((p) => p.id === devicePreset)
                  : undefined;
                const effW = Math.max(
                  MOCHY_LIMITS.DESIGN_WIDTH_MIN,
                  Math.min(MOCHY_LIMITS.DESIGN_WIDTH_MAX, project.designWidth || 390)
                );
                const effH = Math.max(
                  MOCHY_LIMITS.DESIGN_HEIGHT_MIN,
                  Math.min(MOCHY_LIMITS.DESIGN_HEIGHT_MAX, project.designHeight || 800)
                );
                const baseW = presetDims && devicePreset !== '390x844' ? presetDims.width : effW;
                const baseH =
                  presetDims && devicePreset !== '390x844'
                    ? Math.min(MOCHY_LIMITS.DESIGN_HEIGHT_MAX, presetDims.height)
                    : effH;
                const frameW = isLandscape ? baseH : baseW;
                const frameH = isLandscape ? baseW : baseH;
                const previewZoom = Math.min(286 / frameW, 540 / frameH);

                return (
                  <CanvasStage
                    embeddedPreview
                    project={
                      soloBackground
                        ? { ...project, playerHandle: false, menuSide: 'hidden' }
                        : project
                    }
                    layers={soloBackground ? [] : (activeLayers ?? project.layers)}
                    groups={soloBackground ? [] : (activeGroups ?? project.groups)}
                    backgrounds={hoveredBgPreview ? hoveredBgPreview.backgrounds : project.backgrounds}
                    pageDim={
                      hoveredBgPreview?.playerDim !== undefined
                        ? hoveredBgPreview.playerDim
                        : project.playerDim
                    }
                    canvasTargetKind="player"
                    simSettings={simSettings}
                    activeTool="move"
                    selectedLayerId={null}
                    onSelectLayer={NOOP}
                    onUpdateLayer={NOOP}
                    onCommitLayerHistory={NOOP}
                    onCreateLayerFromTool={() => undefined}
                    onSampleColor={NOOP}
                    zoom={previewZoom}
                    onChangeZoom={NOOP}
                    snapEnabled={false}
                    showGrid={false}
                    isPlaying={previewMotion}
                    onTogglePlay={togglePreviewMotion}
                    isLiked={isLiked}
                    onToggleLike={onToggleLike}
                    isShuffle={isShuffle}
                    onToggleShuffle={onToggleShuffle}
                    isRepeat={isRepeat}
                    onToggleRepeat={onToggleRepeat}
                    isDarkTheme={isDarkTheme}
                    devicePreset={devicePreset}
                    hasLyrics={hasLyrics}
                    isLandscape={isLandscape}
                    androidPreviewVersion={androidPreviewVersion}
                    simTime={effectiveSimTime}
                    simTrack={simTrack}
                    audioEnergy={effectiveAudioEnergy}
                    spectrumBins={previewMotion ? spectrumBins : undefined}
                    onSeek={onSeek}
                    onNextTrack={onNextTrack}
                    onPrevTrack={onPrevTrack}
                    liveMode={true}
                    showNavBarOverlay={false}
                    onDropFiles={NOOP}
                  />
                );
              })()
            )}
          </div>

          {mode === 'backgrounds' && DEMO_TRACKS.length > 0 && (
            <div className="text-[10px] text-[var(--studio-text-muted)] text-center">
              Consejo: si cargas tu propio audio en la barra inferior, este fondo usará su portada y colores reales.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
