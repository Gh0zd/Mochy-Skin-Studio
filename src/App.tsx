import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AndroidPreviewVersion,
  BackgroundLayerConfig,
  DEFAULT_FILTERS,
  DemoTrack,
  DevicePresetId,
  HistoryEntry,
  LayerGroup,
  LayerNode,
  LayerType,
  MOCHY_LIMITS,
  MochyCustomSheetDef,
  MochyProject,
  ToolId,
  ValidationIssue,
} from './types/mochy';
import {
  createBaseLayer,
  DEFAULT_AURORA_AGSL,
  DEFAULT_LYRICS_PAGE,
  DEFAULT_QUEUE_PAGE,
  DEMO_TRACKS,
  migrateLegacyMiniPlayer,
  PRESET_PROJECTS,
} from './data/presets';
import {
  extractPlayerSliceFromRaw,
  registerImportedFontFaces,
} from './utils/mochyZipImporter';
import {
  auditManifestAssetReferences,
  CompiledMochyOutput,
  compileMochyProject,
  exportMochyZip,
  validateCompiledManifestObject,
} from './utils/mochyCompiler';
import {
  analyzeEditorLayers,
  computeLayerOwnExtraContainers,
  getBlockTypeDisabledReasonForView,
  getToolDisabledReasonForView,
  isLayerFreePositioned,
  normalizeMochyWhen,
  resolveOwningContainerListId,
  SanitizerDiagnostic,
  sanitizeSvgPathD,
} from './utils/mochySanitizer';
import {
  normalizeSafeAssetSlug,
  processUploadedMediaFile,
} from './utils/imageAssetPipeline';
import {
  buildDemoTrackFromLocalAudio,
  extractPaletteFromDataUrl,
  parseLocalAudioFile,
  parseLrcText,
} from './utils/audioMetadata';
import {
  buildCompatiblePastePatch,
  copyLayerProperties,
  LayerPropertyClipboard,
  PastePropsOptions,
} from './utils/layerClipboard';
import { ToolDock } from './components/ToolDock';
import { AlignMode, ToolOptionsBar } from './components/ToolOptionsBar';
import { CanvasStage } from './components/CanvasStage';
import { LayersPanel } from './components/LayersPanel';
import { InspectorPanel } from './components/InspectorPanel';
import { HistoryPanel } from './components/HistoryPanel';
import { LiveSimulatorBar } from './components/LiveSimulatorBar';
import { LookAndBarStudio } from './components/LookAndBarStudio';
import { MiniPlayerStudio } from './components/MiniPlayerStudio';
import { BubbleSheetsStudio } from './components/BubbleSheetsStudio';
import { StartupTransitionsStudio } from './components/StartupTransitionsStudio';
import { ShaderStudio } from './components/ShaderStudio';
import { ManifestAndExportView } from './components/ManifestAndExportView';
import { BarSwitchesPanel } from './components/BarSwitchesPanel';
import { BackgroundStudioPanel } from './components/BackgroundStudioPanel';
import { ProblemsPanel } from './components/ProblemsPanel';
import { RangeNumberInput } from './components/RangeNumberInput';
import { IncludeModuleToggle } from './components/IncludeModuleToggle';
import { LanguageSelector } from './components/LanguageSelector';
import { MobileBottomSheet, MobileSheetHeight } from './components/MobileBottomSheet';
import { SupportThanksModal } from './components/SupportThanksModal';
import { useI18n } from './i18n/I18nContext';
import {
  AlertCircle,
  AlertTriangle,
  AlignHorizontalJustifyCenter,
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Code2,
  Columns2,
  Copy,
  Disc3,
  FileArchive,
  FilePlus2,
  Grid3X3,
  History,
  Keyboard,
  Layers,
  LayoutGrid,
  ListMusic,
  Lock,
  Magnet,
  MessageSquareQuote,
  MoreHorizontal,
  PanelBottom,
  PanelRightClose,
  PanelRightOpen,
  Play,
  Plus,
  Redo2,
  Rows2,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Square,
  Tag,
  Trash2,
  Undo2,
  Unlock,
  Terminal,
  X,
  Zap,
} from 'lucide-react';

type WorkspaceTab =
  | 'canvas'
  | 'miniplayer'
  | 'navbar'
  | 'backgrounds'
  | 'menus'
  | 'transitions'
  | 'startup'
  | 'identity'
  | 'shaders'
  | 'export';

type CanvasTarget =
  | { kind: 'player' }
  | { kind: 'lyricsPage' }
  | { kind: 'queuePage' }
  | { kind: 'sheet'; sheetId: string };

type RightDockLayout = 'columns' | 'stacked' | 'tabs';

const AUTOSAVE_KEY = 'mochy_studio_autosave_v1';
const MAX_AUTOSAVE_CHARS = 3_500_000;

function loadInitialProjectState(): { project: MochyProject; label: string; initialLayerId: string | null } {
  const blank = migrateLegacyMiniPlayer(PRESET_PROJECTS.blankCanvas());
  return {
    project: blank,
    label: 'Lienzo limpio',
    initialLayerId: 'b-cover',
  };
}

export default function App() {
  const { t, language } = useI18n();
  const headerNavRef = useRef<HTMLElement | null>(null);
  const [navOverflow, setNavOverflow] = useState<{ left: boolean; right: boolean }>({
    left: false,
    right: false,
  });
  const initialRef = useRef<{ project: MochyProject; label: string; initialLayerId: string | null } | null>(null);
  if (initialRef.current === null) {
    initialRef.current = loadInitialProjectState();
  }
  const [project, setProject] = useState<MochyProject>(() => initialRef.current!.project);
  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>('canvas');
  const [miniSubTab, setMiniSubTab] = useState<'mini' | 'nav' | 'look'>('mini');
  const [canvasTarget, setCanvasTarget] = useState<CanvasTarget>({ kind: 'player' });
  const [simSettings, setSimSettings] = useState<Record<string, string>>({});

  // History stack
  const [history, setHistory] = useState<HistoryEntry[]>(() => [
    {
      id: 'init',
      label: initialRef.current!.label,
      timestamp: Date.now(),
      snapshot: JSON.stringify(initialRef.current!.project),
    },
  ]);
  const [historyIndex, setHistoryIndex] = useState(0);

  // Active editor state
  const [activeTool, setActiveTool] = useState<ToolId>('move');
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(initialRef.current!.initialLayerId);
  const [selectedLayerIds, setSelectedLayerIds] = useState<string[]>(
    initialRef.current!.initialLayerId ? [initialRef.current!.initialLayerId] : []
  );
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [rightBottomTab, setRightBottomTab] = useState<'inspector' | 'problems' | 'history'>('inspector');
  const [singleDockTab, setSingleDockTab] = useState<'layers' | 'inspector' | 'problems' | 'history'>('inspector');
  const [rightDockLayout, setRightDockLayout] = useState<RightDockLayout>(() => {
    try {
      const saved = localStorage.getItem('mochy_dock_layout');
      if (saved === 'columns' || saved === 'stacked' || saved === 'tabs') return saved;
    } catch {
      // ignore storage failure
    }
    return typeof window !== 'undefined' && window.innerWidth >= 1200 ? 'columns' : 'tabs';
  });
  const [viewportWidth, setViewportWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1440
  );
  const [viewportHeight, setViewportHeight] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerHeight : 900
  );
  const [layersColWidth, setLayersColWidth] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem('mochy_layers_col_width'));
      if (Number.isFinite(saved) && saved >= 220 && saved <= 380) return saved;
    } catch {
      // ignore storage failure
    }
    return 264;
  });
  const [layersColCollapsed, setLayersColCollapsed] = useState(false);
  const [dockWidth, setDockWidth] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem('mochy_dock_width'));
      if (Number.isFinite(saved) && saved >= 280 && saved <= 560) return saved;
    } catch {
      // ignore storage failure
    }
    return 348;
  });
  const [layersSplitRatio, setLayersSplitRatio] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem('mochy_dock_split'));
      if (Number.isFinite(saved) && saved >= 0.18 && saved <= 0.82) return saved;
    } catch {
      // ignore storage failure
    }
    return 0.42;
  });
  const [layersCollapsed, setLayersCollapsed] = useState(false);
  const [bottomPanelCollapsed, setBottomPanelCollapsed] = useState(false);
  const [isResizingDock, setIsResizingDock] = useState<'width' | 'layersWidth' | 'split' | null>(null);
  const rightDockRef = useRef<HTMLElement | null>(null);
  const [mobileStudioPane, setMobileStudioPane] = useState<
    'canvas' | 'layers' | 'inspector' | 'problems' | 'history'
  >('canvas');
  const [mobileSheet, setMobileSheet] = useState<
    'none' | 'layers' | 'inspector' | 'sections' | 'tools' | 'status' | 'more'
  >('none');
  const [mobileSheetHeight, setMobileSheetHeight] = useState<MobileSheetHeight>('half');
  const [mobileStatusTab, setMobileStatusTab] = useState<'problems' | 'history'>('problems');
  const [mobileNudgeStep, setMobileNudgeStep] = useState<1 | 5>(5);
  const [mobileSimBarOpen, setMobileSimBarOpen] = useState(false);
  const [tabletDockOpen, setTabletDockOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth > 1280 : true
  );
  const [fitZoomSignal, setFitZoomSignal] = useState(0);
  const [openContextMenuToken, setOpenContextMenuToken] = useState<{
    layerId: string;
    ts: number;
  } | null>(null);

  useEffect(() => {
    const onResize = () => {
      setViewportWidth(window.innerWidth);
      setViewportHeight(window.innerHeight);
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    };
  }, []);

  // Quota-safe project autosave (debounced + pagehide flush for mobile backgrounding)
  const latestProjectRef = useRef<MochyProject>(project);
  latestProjectRef.current = project;
  const autosaveDidMountRef = useRef(false);
  useEffect(() => {
    const saveDraft = () => {
      try {
        const serialized = JSON.stringify(latestProjectRef.current);
        if (serialized.length <= MAX_AUTOSAVE_CHARS) {
          window.localStorage.setItem(AUTOSAVE_KEY, serialized);
        }
      } catch {
        // Ignore quota exceeded / private browsing storage restrictions
      }
    };
    if (!autosaveDidMountRef.current) {
      autosaveDidMountRef.current = true;
      window.addEventListener('pagehide', saveDraft);
      return () => window.removeEventListener('pagehide', saveDraft);
    }
    const timer = window.setTimeout(saveDraft, 1200);
    window.addEventListener('pagehide', saveDraft);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('pagehide', saveDraft);
    };
  }, [project]);

  const isCompactLandscape = viewportHeight <= 540 && viewportWidth > viewportHeight;
  const isMobileViewport = viewportWidth < 768 || isCompactLandscape;
  const isTabletViewport = !isMobileViewport && viewportWidth <= 1280;
  const effectiveDockLayout: RightDockLayout = rightDockLayout;

  const setDockLayoutMode = useCallback((mode: RightDockLayout) => {
    setRightDockLayout(mode);
    try {
      localStorage.setItem('mochy_dock_layout', mode);
    } catch {
      // ignore
    }
  }, []);

  const openProblemsPanel = useCallback(() => {
    setWorkspaceTab('canvas');
    setRightBottomTab('problems');
    setSingleDockTab('problems');
    setBottomPanelCollapsed(false);
    setMobileStudioPane('canvas');
    if (isMobileViewport) {
      setMobileStatusTab('problems');
      setMobileSheet('status');
    } else if (isTabletViewport) {
      setTabletDockOpen(true);
    }
  }, [isMobileViewport, isTabletViewport]);

  const [zoom, setZoom] = useState(0.85);
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [showGrid, setShowGrid] = useState(false);
  const [testButtonAnimToken, setTestButtonAnimToken] = useState<{ layerId: string; ts: number } | null>(null);
  const [testSongTransitionToken, setTestSongTransitionToken] = useState(0);
  const [hoveredFontCssFamily, setHoveredFontCssFamily] = useState<string | null>(null);

  const [foregroundColor, setForegroundColor] = useState('#FF5FD2');
  const [backgroundColor, setBackgroundColor] = useState('#000000');
  const [spacePanning, setSpacePanning] = useState(false);
  const [androidPreviewVersion, setAndroidPreviewVersion] = useState<AndroidPreviewVersion>('14+');
  const [manualManifestJson, setManualManifestJson] = useState<string | null>(null);
  const [liveCompiled, setLiveCompiled] = useState<CompiledMochyOutput | null>(null);

  // Real-time Mochy Simulator state
  const [liveMode, setLiveMode] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isLiked, setIsLiked] = useState(true);
  const [isShuffle, setIsShuffle] = useState(false);
  const [isRepeat, setIsRepeat] = useState(false);
  const [isDarkTheme, setIsDarkTheme] = useState(true);
  const [devicePreset, setDevicePreset] = useState<DevicePresetId>('390x844');
  const [hasLyrics, setHasLyrics] = useState(false);
  const [isLandscape, setIsLandscape] = useState(false);
  const [activeTrackIdx, setActiveTrackIdx] = useState(0);
  const [simTime, setSimTime] = useState(4);
  const [audioEnergy, setAudioEnergy] = useState({ bass: 0.4, mid: 0.5, treble: 0.35, level: 0.45 });
  const [spectrumBins, setSpectrumBins] = useState<number[] | undefined>(undefined);
  const [localPlaylist, setLocalPlaylist] = useState<{
    name: string;
    url: string;
    duration: number;
    track: DemoTrack;
  }[]>([]);
  const [localTrackIdx, setLocalTrackIdx] = useState(0);
  const [listenHistory, setListenHistory] = useState<number[]>([]);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const freqDataRef = useRef<Uint8Array<ArrayBuffer> | null>(null);

  // Notification banner (non-blocking)
  const [notice, setNotice] = useState<string | null>(null);
  const [disabledPagePrompt, setDisabledPagePrompt] = useState<'lyricsPage' | 'queuePage' | null>(null);
  const [showExportModal, setShowExportModal] = useState(false);
  const [showShortcutsModal, setShowShortcutsModal] = useState(false);
  const [showSupportModal, setShowSupportModal] = useState(false);
  const [showBgDrawer, setShowBgDrawer] = useState(false);
  const [hoveredBgPreview, setHoveredBgPreview] = useState<{
    backgrounds: BackgroundLayerConfig[];
    playerDim?: number;
  } | null>(null);
  useEffect(() => {
    if (!showBgDrawer) setHoveredBgPreview(null);
  }, [showBgDrawer]);
  const [copiedLayerProps, setCopiedLayerProps] = useState<LayerPropertyClipboard | null>(null);
  const [pasteOptions, setPasteOptions] = useState<PastePropsOptions>({
    includeSize: true,
    includePosition: true,
  });

  const isLocalPlaylist = localPlaylist.length > 0;
  const localAudio = isLocalPlaylist ? localPlaylist[localTrackIdx] || localPlaylist[0] : null;
  const simTracks = isLocalPlaylist ? localPlaylist.map((item) => item.track) : DEMO_TRACKS;
  const effectiveTrackIdx = isLocalPlaylist
    ? Math.min(localTrackIdx, Math.max(0, localPlaylist.length - 1))
    : activeTrackIdx;
  const simTrack = simTracks[effectiveTrackIdx] || DEMO_TRACKS[0];

  const showToast = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice((curr) => (curr === msg ? null : curr)), 3500);
  };

  // Push snapshot to Undo/Redo history (coalescing rapid drags and enforcing a RAM budget)
  const commitHistory = useCallback(
    (nextProject: MochyProject, label: string) => {
      const MAX_HISTORY_ENTRIES = 40;
      const MAX_HISTORY_CHARS = 16_000_000; // ~16 MB cap prevents huge base64 skins from ballooning RAM
      const snap = JSON.stringify(nextProject);
      const now = Date.now();
      setHistory((prev) => {
        const sliced = prev.slice(0, historyIndex + 1);
        const last = sliced[sliced.length - 1];
        if (last && last.snapshot === snap) {
          return prev;
        }
        let next: HistoryEntry[];
        if (last && last.label === label && now - last.timestamp < 1500) {
          next = [
            ...sliced.slice(0, -1),
            { ...last, timestamp: now, snapshot: snap },
          ];
        } else {
          next = [
            ...sliced,
            { id: `h-${now}-${Math.random()}`, label, timestamp: now, snapshot: snap },
          ];
        }
        if (next.length > MAX_HISTORY_ENTRIES) {
          next = next.slice(-MAX_HISTORY_ENTRIES);
        }
        // Evict oldest snapshots if total serialized size exceeds budget (always keep >= 3)
        let totalChars = 0;
        for (let i = next.length - 1; i >= 0; i--) {
          totalChars += next[i].snapshot.length;
        }
        while (totalChars > MAX_HISTORY_CHARS && next.length > 3) {
          totalChars -= next[0].snapshot.length;
          next = next.slice(1);
        }
        setHistoryIndex(next.length - 1);
        return next;
      });
    },
    [historyIndex]
  );

  const applyProjectChange = useCallback(
    (updater: (prev: MochyProject) => MochyProject, historyLabel?: string, skipHistory = false) => {
      setProject((prev) => {
        const nextRaw = updater(prev);
        const isNoticeOnlyDismiss =
          skipHistory &&
          prev.legacyMiniMigrationWarnings !== undefined &&
          nextRaw.legacyMiniMigrationWarnings === undefined &&
          nextRaw.layers === prev.layers &&
          nextRaw.settings === prev.settings;
        const next =
          nextRaw !== prev &&
          nextRaw.importedPackage &&
          !nextRaw.importedPackage.dirty &&
          !isNoticeOnlyDismiss
            ? {
                ...nextRaw,
                importedPackage: { ...nextRaw.importedPackage, dirty: true },
              }
            : nextRaw;
        if (!skipHistory && historyLabel) {
          // Defer history push slightly outside state updater
          queueMicrotask(() => commitHistory(next, historyLabel));
        }
        return next;
      });
    },
    [commitHistory]
  );

  const handleUndo = useCallback(() => {
    if (historyIndex <= 0) return;
    const targetIdx = historyIndex - 1;
    const entry = history[targetIdx];
    if (!entry) return;
    setProject(migrateLegacyMiniPlayer(JSON.parse(entry.snapshot)));
    setHistoryIndex(targetIdx);
  }, [history, historyIndex]);

  const handleRedo = useCallback(() => {
    if (historyIndex >= history.length - 1) return;
    const targetIdx = historyIndex + 1;
    const entry = history[targetIdx];
    if (!entry) return;
    setProject(migrateLegacyMiniPlayer(JSON.parse(entry.snapshot)));
    setHistoryIndex(targetIdx);
  }, [history, historyIndex]);

  const handleJumpHistory = (idx: number) => {
    const entry = history[idx];
    if (!entry) return;
    setProject(JSON.parse(entry.snapshot));
    setHistoryIndex(idx);
  };

  const handleClearLocalAudio = useCallback(() => {
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.src = '';
    }
    setLocalPlaylist((prev) => {
      prev.forEach((item) => URL.revokeObjectURL(item.url));
      return [];
    });
    setLocalTrackIdx(0);
    setListenHistory([]);
    setSpectrumBins(undefined);
    setSimTime(0);
  }, []);

  const ensureAudioPlayer = useCallback(() => {
    let el = audioElRef.current;
    if (!el) {
      el = new Audio();
      el.crossOrigin = 'anonymous';
      el.loop = false;
      audioElRef.current = el;
    }
    if (!audioCtxRef.current && typeof AudioContext !== 'undefined') {
      const ctx = new AudioContext();
      const src = ctx.createMediaElementSource(el);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.72;
      src.connect(analyser);
      analyser.connect(ctx.destination);
      audioCtxRef.current = ctx;
      analyserRef.current = analyser;
      freqDataRef.current = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
    }
    return el;
  }, []);

  const handleLoadLocalAudioFiles = useCallback(
    async (filesInput: FileList | File[]) => {
      const files = Array.from(filesInput).filter((f) => f.type.startsWith('audio/') || /\.(mp3|flac|m4a|wav|ogg|opus|aac)$/i.test(f.name));
      if (files.length === 0) return;

      const el = ensureAudioPlayer();
      el.pause();

      const readDuration = (url: string) =>
        new Promise<number>((resolve) => {
          const probe = new Audio();
          probe.preload = 'metadata';
          let settled = false;
          const finish = (dur: number) => {
            if (settled) return;
            settled = true;
            probe.src = '';
            resolve(Number.isFinite(dur) && dur > 0 ? dur : 180);
          };
          const timer = window.setTimeout(() => finish(180), 2500);
          probe.onloadedmetadata = () => {
            window.clearTimeout(timer);
            finish(probe.duration);
          };
          probe.onerror = () => {
            window.clearTimeout(timer);
            finish(180);
          };
          probe.src = url;
        });

      const items = await Promise.all(
        files.map(async (file, idx) => {
          const url = URL.createObjectURL(file);
          const dur = await readDuration(url);
          const meta = await parseLocalAudioFile(file, dur);
          const track = buildDemoTrackFromLocalAudio(file, dur, meta);
          return {
            name: file.name,
            url,
            duration: dur,
            track: { ...track, id: `local-${idx}-${file.name}` },
          };
        })
      );

      setLocalPlaylist((prev) => {
        prev.forEach((p) => URL.revokeObjectURL(p.url));
        return items;
      });
      setLocalTrackIdx(0);
      setListenHistory([]);

      const first = items[0];
      el.src = first.url;
      el.currentTime = 0;
      if (first.track.lyrics.some((l) => !l.text.startsWith('Sin letra incrustada'))) {
        setHasLyrics(true);
      }
      setSimTime(0);
      setIsPlaying(true);
      audioCtxRef.current?.resume().catch(() => {});
      el.play().catch(() => {});

      showToast(
        items.length > 1
          ? `${items.length} canciones locales cargadas en la cola del simulador.`
          : first.track.coverDataUrl
          ? `Audio cargado: ${first.track.title} (con portada)`
          : `Audio local cargado: ${first.track.title}`
      );
    },
    [ensureAudioPlayer]
  );

  const handleLoadLocalAudio = useCallback(
    (file: File) => {
      void handleLoadLocalAudioFiles([file]);
    },
    [handleLoadLocalAudioFiles]
  );

  const handleLoadLocalLyrics = useCallback(
    async (file: File) => {
      if (!localAudio) {
        showToast('Carga primero una canción local para asignarle la letra.');
        return;
      }
      const raw = await file.text();
      const parsed = parseLrcText(raw, localAudio.duration);
      if (parsed.length === 0) {
        showToast('No se encontraron líneas de letra válidas en el archivo.');
        return;
      }
      setLocalPlaylist((prev) =>
        prev.map((item, idx) =>
          idx === localTrackIdx
            ? { ...item, track: { ...item.track, lyrics: parsed } }
            : item
        )
      );
      setHasLyrics(true);
      showToast(`Letra cargada (${parsed.length} líneas) desde ${file.name}.`);
    },
    [localAudio, localTrackIdx]
  );

  const handleLoadLocalCover = useCallback(
    (file: File) => {
      if (!localAudio) {
        showToast('Carga primero una canción local para asignarle la portada.');
        return;
      }
      const reader = new FileReader();
      reader.onload = async () => {
        if (typeof reader.result !== 'string') return;
        const dataUrl = reader.result;
        const palette = await extractPaletteFromDataUrl(dataUrl);
        setLocalPlaylist((prev) =>
          prev.map((item, idx) =>
            idx === localTrackIdx
              ? {
                  ...item,
                  track: {
                    ...item.track,
                    coverDataUrl: dataUrl,
                    coverColors: palette.coverColors,
                    accent: palette.accent,
                  },
                }
              : item
          )
        );
        showToast(`Portada actualizada desde ${file.name}.`);
      };
      reader.readAsDataURL(file);
    },
    [localAudio, localTrackIdx]
  );

  const switchSimulatorTrack = useCallback(
    (nextIdx: number, opts?: { pushHistory?: boolean }) => {
      const len = simTracks.length;
      if (len === 0) return;
      const safeIdx = ((nextIdx % len) + len) % len;
      if (opts?.pushHistory !== false && safeIdx !== effectiveTrackIdx) {
        setListenHistory((hist) =>
          hist[hist.length - 1] === effectiveTrackIdx ? hist : [...hist, effectiveTrackIdx].slice(-30)
        );
      }

      if (isLocalPlaylist) {
        setLocalTrackIdx(safeIdx);
        const item = localPlaylist[safeIdx];
        const el = audioElRef.current;
        if (item && el) {
          el.src = item.url;
          el.currentTime = 0;
          if (isPlaying) {
            audioCtxRef.current?.resume().catch(() => {});
            el.play().catch(() => {});
          }
        }
      } else {
        setActiveTrackIdx(safeIdx);
      }
      setSimTime(0);
      setTestSongTransitionToken((n) => n + 1);
    },
    [effectiveTrackIdx, isLocalPlaylist, isPlaying, localPlaylist, simTracks.length]
  );

  const handleNextTrackSim = useCallback(() => {
    if (simTracks.length <= 1) {
      setSimTime(0);
      if (localAudio && audioElRef.current) {
        audioElRef.current.currentTime = 0;
        if (isPlaying) audioElRef.current.play().catch(() => {});
      }
      return;
    }
    switchSimulatorTrack((effectiveTrackIdx + 1) % simTracks.length, { pushHistory: true });
  }, [effectiveTrackIdx, isPlaying, localAudio, simTracks.length, switchSimulatorTrack]);

  const handleSelectPrevHeard = useCallback(
    (historyOffset = 0) => {
      if (listenHistory.length > 0) {
        const targetPos = Math.max(0, listenHistory.length - 1 - historyOffset);
        const prevIdx = listenHistory[targetPos];
        setListenHistory((hist) => hist.slice(0, targetPos));
        switchSimulatorTrack(prevIdx, { pushHistory: false });
        return;
      }
      switchSimulatorTrack((effectiveTrackIdx - 1 + simTracks.length) % simTracks.length, {
        pushHistory: false,
      });
    },
    [effectiveTrackIdx, listenHistory, simTracks.length, switchSimulatorTrack]
  );

  const handlePrevTrackSim = useCallback(() => {
    handleSelectPrevHeard(0);
  }, [handleSelectPrevHeard]);

  const recentHistoryTracks = React.useMemo(
    () =>
      [...listenHistory]
        .reverse()
        .map((trackIdx, historyOffset) => ({
          historyOffset,
          trackIdx,
          track: simTracks[trackIdx],
        }))
        .filter((item) => Boolean(item.track)),
    [listenHistory, simTracks]
  );

  // Sync HTML5 audio playback & track ending when local audio is loaded
  useEffect(() => {
    const el = audioElRef.current;
    if (!localAudio || !el) return;
    el.onended = () => {
      if (isRepeat || localPlaylist.length <= 1) {
        el.currentTime = 0;
        if (isPlaying) el.play().catch(() => {});
      } else {
        handleNextTrackSim();
      }
    };
    if (isPlaying) {
      audioCtxRef.current?.resume().catch(() => {});
      el.play().catch(() => {});
    } else {
      el.pause();
    }
  }, [isPlaying, isRepeat, localAudio, localPlaylist.length, handleNextTrackSim]);

  // Clean up local audio object URL & context on unmount
  useEffect(() => {
    return () => {
      if (audioElRef.current) {
        audioElRef.current.pause();
        audioElRef.current.src = '';
      }
      audioCtxRef.current?.close().catch(() => {});
    };
  }, []);

  const handleSeekSim = useCallback(
    (sec: number) => {
      setSimTime(sec);
      if (localAudio && audioElRef.current) {
        audioElRef.current.currentTime = sec;
      }
    },
    [localAudio]
  );

  // Playback simulation + real browser Web Audio FFT loop
  // Pause synthetic ticking outside Canvas/MiniPlayer tabs to avoid 12.5fps full-app re-renders & RAM churn
  const needsSimLoop =
    workspaceTab === 'canvas' ||
    workspaceTab === 'miniplayer' ||
    workspaceTab === 'navbar' ||
    Boolean(localAudio);
  useEffect(() => {
    if (!isPlaying) {
      setAudioEnergy({ bass: 0.05, mid: 0.05, treble: 0.05, level: 0.05 });
      if (localAudio) setSpectrumBins(undefined);
      return;
    }
    if (!needsSimLoop) return;

    if (localAudio && analyserRef.current && freqDataRef.current) {
      const id = window.setInterval(() => {
        if (document.hidden) return;
        const analyser = analyserRef.current;
        const buf = freqDataRef.current;
        const el = audioElRef.current;
        if (!analyser || !buf || !el) return;
        analyser.getByteFrequencyData(buf);
        const usable = Math.min(40, buf.length);
        const bins: number[] = [];
        for (let i = 0; i < usable; i++) {
          bins.push(buf[i] / 255);
        }
        const avgRange = (start: number, end: number) => {
          let sum = 0;
          const s = Math.max(0, start);
          const e = Math.min(usable, end);
          for (let i = s; i < e; i++) sum += bins[i];
          return e > s ? sum / (e - s) : 0.1;
        };
        const bass = avgRange(0, Math.max(2, Math.floor(usable * 0.2)));
        const mid = avgRange(Math.floor(usable * 0.2), Math.floor(usable * 0.6));
        const treble = avgRange(Math.floor(usable * 0.6), usable);
        setSpectrumBins(bins);
        setAudioEnergy({ bass, mid, treble, level: (bass + mid + treble) / 3 });
        setSimTime(el.currentTime);
      }, 45);
      return () => window.clearInterval(id);
    }

    setSpectrumBins(undefined);
    const id = window.setInterval(() => {
      if (document.hidden) return;
      setSimTime((t) => (t + 0.1) % simTrack.duration);
      const now = performance.now() / 1000;
      const bass = 0.25 + Math.pow(Math.abs(Math.sin(now * 2.8)), 2) * 0.72;
      const mid = 0.2 + Math.abs(Math.sin(now * 4.3 + 1.1)) * 0.65;
      const treble = 0.15 + Math.abs(Math.cos(now * 7.1)) * 0.55;
      setAudioEnergy({ bass, mid, treble, level: (bass + mid + treble) / 3 });
    }, 80);
    return () => window.clearInterval(id);
  }, [isPlaying, simTrack.duration, localAudio, needsSimLoop]);

  // Active target resolution (player | lyricsPage | queuePage | custom sheet)
  const effectiveSimSettings: Record<string, string> = React.useMemo(() => {
    const out: Record<string, string> = {};
    for (const s of project.settings) {
      out[s.key] = simSettings[s.key] ?? s.defaultValue ?? '';
    }
    return { ...out, ...simSettings };
  }, [project.settings, simSettings]);

  const getLayersForTarget = useCallback((p: MochyProject, target: CanvasTarget): LayerNode[] => {
    if (target.kind === 'lyricsPage') {
      return p.lyricsPage?.layers ?? [];
    }
    if (target.kind === 'queuePage') {
      return p.queuePage?.layers ?? [];
    }
    if (target.kind === 'sheet') {
      const sh = (p.customSheets || []).find((item) => item.id === target.sheetId);
      if (sh) return sh.layers;
    }
    return p.layers;
  }, []);

  const getGroupsForTarget = useCallback((p: MochyProject, target: CanvasTarget): LayerGroup[] => {
    if (target.kind === 'lyricsPage') {
      return p.lyricsPage?.groups ?? [];
    }
    if (target.kind === 'queuePage') {
      return p.queuePage?.groups ?? [];
    }
    if (target.kind === 'sheet') {
      const sh = (p.customSheets || []).find((item) => item.id === target.sheetId);
      if (sh) return sh.groups ?? [];
    }
    return p.groups ?? [];
  }, []);

  const updateLayersForTarget = useCallback(
    (
      p: MochyProject,
      target: CanvasTarget,
      transform: (layers: LayerNode[]) => LayerNode[]
    ): MochyProject => {
      if (target.kind === 'lyricsPage') {
        const cur = p.lyricsPage || DEFAULT_LYRICS_PAGE();
        return {
          ...p,
          lyricsPage: { ...cur, layers: transform(cur.layers) },
        };
      }
      if (target.kind === 'queuePage') {
        const cur = p.queuePage || DEFAULT_QUEUE_PAGE();
        return {
          ...p,
          queuePage: { ...cur, layers: transform(cur.layers) },
        };
      }
      if (target.kind === 'sheet') {
        const exists = (p.customSheets || []).some((sh) => sh.id === target.sheetId);
        if (exists) {
          return {
            ...p,
            customSheets: (p.customSheets || []).map((sh) =>
              sh.id === target.sheetId ? { ...sh, layers: transform(sh.layers) } : sh
            ),
          };
        }
      }
      return {
        ...p,
        layers: transform(p.layers),
      };
    },
    []
  );

  const updateGroupsForTarget = useCallback(
    (
      p: MochyProject,
      target: CanvasTarget,
      transform: (groups: LayerGroup[]) => LayerGroup[]
    ): MochyProject => {
      if (target.kind === 'lyricsPage') {
        const cur = p.lyricsPage || DEFAULT_LYRICS_PAGE();
        return {
          ...p,
          lyricsPage: { ...cur, groups: transform(cur.groups ?? []) },
        };
      }
      if (target.kind === 'queuePage') {
        const cur = p.queuePage || DEFAULT_QUEUE_PAGE();
        return {
          ...p,
          queuePage: { ...cur, groups: transform(cur.groups ?? []) },
        };
      }
      if (target.kind === 'sheet') {
        const exists = (p.customSheets || []).some((sh) => sh.id === target.sheetId);
        if (exists) {
          return {
            ...p,
            customSheets: (p.customSheets || []).map((sh) =>
              sh.id === target.sheetId ? { ...sh, groups: transform(sh.groups ?? []) } : sh
            ),
          };
        }
      }
      return {
        ...p,
        groups: transform(p.groups ?? []),
      };
    },
    []
  );

  const resolvedTarget: CanvasTarget =
    canvasTarget.kind === 'sheet' &&
    !(project.customSheets || []).some((s) => s.id === canvasTarget.sheetId)
      ? { kind: 'player' }
      : canvasTarget;

  const activeLayers = getLayersForTarget(project, resolvedTarget);
  const activeGroups = getGroupsForTarget(project, resolvedTarget);
  const editorAnalysis = useMemo(
    () => analyzeEditorLayers(project, activeLayers, activeGroups, resolvedTarget.kind),
    [project, activeLayers, activeGroups, resolvedTarget.kind]
  );

  const hasCompiledOnceRef = useRef(false);
  useEffect(() => {
    let active = true;
    const run = () => {
      compileMochyProject(project).then((res) => {
        if (active) setLiveCompiled(res);
      });
    };
    if (!hasCompiledOnceRef.current) {
      hasCompiledOnceRef.current = true;
      run();
      return () => {
        active = false;
      };
    }
    const timer = window.setTimeout(run, 250);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [project]);

  useEffect(() => {
    registerImportedFontFaces(project).catch(() => {});
  }, [project.fontRegular, project.fontBold]);

  const maxContainerDepth = useMemo(() => {
    const gMap = new Map(activeGroups.map((g) => [g.id, g]));
    let maxD = 0;
    for (const l of activeLayers) {
      let cDepth = 1;
      let cur = l.parentGroupId;
      const seen = new Set<string>();
      while (cur && !seen.has(cur)) {
        seen.add(cur);
        const grp = gMap.get(cur);
        if (!grp) break;
        if (grp.layoutMode && grp.layoutMode !== 'group') cDepth++;
        cur = grp.parentGroupId;
      }
      const isFree = isLayerFreePositioned(l, gMap);
      const ownExtra = computeLayerOwnExtraContainers(l, isFree, project);
      const lvl = cDepth + ownExtra - 1;
      if (lvl > maxD) maxD = lvl;
    }
    return maxD;
  }, [activeLayers, activeGroups, project]);

  const activeValidationIssues = useMemo<ValidationIssue[]>(() => {
    const mapAutoFix = (code: string, existing?: string): string | undefined => {
      if (existing) return existing;
      if (code === 'DESIGN_HEIGHT_OUT_OF_RANGE' || code === 'DESIGN_WIDTH_OUT_OF_RANGE') return 'CLAMP_DESIGN_DIMS';
      if (code === 'INVALID_LOOK_ACCENT_COLOR' || code === 'INVALID_ACCENT_COLOR') return 'FIX_LOOK_ACCENT';
      if (code === 'WHEN_WHITESPACE') return 'FIX_WHEN';
      if (code === 'SVG_XML_STRIPPED') return 'STRIP_SVG_XML';
      if (code === 'BLEND_MODE_UNSUPPORTED') return 'RESET_BLEND_MODE';
      if (code === 'WIDTH_OVER_360DP') return 'CLAMP_WIDTH_360';
      if (code === 'LEGACY_MINI_PLAYER') return 'MIGRATE_MINI';
      if (code === 'OVER_40_BLOCKS' || code === 'TOO_MANY_BLOCKS') return 'AUTO_SPLIT_OVER_40';
      if (code === 'CLAMP_CORNER' || code === 'CLAMP_BLUR' || code === 'CLAMP_OPACITY' || code === 'CLAMP_ROTATE' || code === 'CLAMP_SCALE') return 'CLAMP_RANGES';
      return undefined;
    };

    let compiledIssues: ValidationIssue[] = liveCompiled?.issues || [];
    if (manualManifestJson !== null) {
      try {
        const parsed = JSON.parse(manualManifestJson) as Record<string, unknown>;
        const strict = validateCompiledManifestObject(parsed, project);
        const assetIssues = auditManifestAssetReferences(parsed, liveCompiled?.assets || []);
        compiledIssues = [...strict, ...assetIssues];
      } catch (err) {
        compiledIssues = [
          {
            severity: 'error',
            code: 'INVALID_MANUAL_JSON',
            message: `manifest.json manual inválido: ${err instanceof Error ? err.message : 'error de sintaxis'}`,
          },
        ];
      }
    }

    const merged: ValidationIssue[] = compiledIssues.map((iss) => ({
      ...iss,
      autoFixId: mapAutoFix(iss.code, iss.autoFixId),
    }));

    for (const d of editorAnalysis.globalDiagnostics) {
      const dup = merged.some(
        (m) => m.code === d.code && (m.layerId || '') === (d.layerId || '')
      );
      if (!dup) {
        merged.push({
          severity: d.severity,
          code: d.code,
          message: d.message,
          target: d.path,
          layerId: d.layerId,
          field: d.field,
          autoFixId: mapAutoFix(d.code, d.fixCode),
        });
      } else if (d.fixCode) {
        const idx = merged.findIndex(
          (m) => m.code === d.code && (m.layerId || '') === (d.layerId || '')
        );
        if (idx >= 0 && !merged[idx].autoFixId) {
          merged[idx] = { ...merged[idx], autoFixId: d.fixCode };
        }
      }
    }
    return merged;
  }, [liveCompiled, manualManifestJson, project, editorAnalysis.globalDiagnostics]);

  const blockingErrorCount = useMemo(
    () => activeValidationIssues.filter((i) => i.severity === 'error').length,
    [activeValidationIssues]
  );
  const warningIssueCount = useMemo(
    () => activeValidationIssues.filter((i) => i.severity === 'warning').length,
    [activeValidationIssues]
  );
  const activeSheetMeta: MochyCustomSheetDef | undefined =
    resolvedTarget.kind === 'sheet'
      ? (project.customSheets || []).find((s) => s.id === resolvedTarget.sheetId)
      : undefined;

  const activeBackgrounds: BackgroundLayerConfig[] =
    resolvedTarget.kind === 'lyricsPage'
      ? project.lyricsPage?.background && project.lyricsPage.background.length > 0
        ? project.lyricsPage.background
        : project.backgrounds
      : resolvedTarget.kind === 'queuePage'
      ? project.queuePage?.background && project.queuePage.background.length > 0
        ? project.queuePage.background
        : project.backgrounds
      : resolvedTarget.kind === 'sheet' && activeSheetMeta
      ? activeSheetMeta.background && activeSheetMeta.background.length > 0
        ? activeSheetMeta.background
        : [{ id: 'sheet-bg', type: 'solid' }]
      : project.backgrounds;

  const activeDim =
    resolvedTarget.kind === 'lyricsPage'
      ? project.lyricsPage?.dim ?? 0.25
      : resolvedTarget.kind === 'queuePage'
      ? project.queuePage?.dim ?? 0.25
      : resolvedTarget.kind === 'sheet' && activeSheetMeta
      ? activeSheetMeta.dim ?? 0.2
      : project.playerDim;

  const activePageLabel =
    resolvedTarget.kind === 'lyricsPage'
      ? `Página Letras${project.lyricsPage?.enabled ? '' : ' (desactivada)'}`
      : resolvedTarget.kind === 'queuePage'
      ? `Página Cola${project.queuePage?.enabled ? '' : ' (desactivada)'}`
      : resolvedTarget.kind === 'sheet' && activeSheetMeta
      ? `Hoja: ${activeSheetMeta.title}`
      : undefined;

  const selectCanvasTarget = useCallback(
    (next: CanvasTarget, projOverride?: MochyProject) => {
      const p = projOverride || project;
      setCanvasTarget(next);
      setHoveredBgPreview(null);
      setDisabledPagePrompt(null);
      const nextLayers = getLayersForTarget(p, next);
      const firstId = nextLayers[0]?.id || null;
      setSelectedLayerId(firstId);
      setSelectedLayerIds(firstId ? [firstId] : []);
      setActiveTool((curr) => (getToolDisabledReasonForView(curr, next.kind) ? 'move' : curr));
    },
    [getLayersForTarget, project]
  );

  const handleSwitchImportedPlayer = useCallback(
    (playerIdx: number) => {
      const players = project.importedPlayers;
      if (!players || !players[playerIdx]) return;
      const targetPlayer = players[playerIdx];
      const shadersMap = new Map<string, string>(
        (project.customShaders || []).map((s) => [s.filename, s.code])
      );
      const slice = extractPlayerSliceFromRaw(
        targetPlayer.rawPlayer,
        project.zipAssets || {},
        shadersMap,
        project.designWidth,
        project.designHeight
      );
      const updated: MochyProject = {
        ...project,
        designWidth: slice.designWidth,
        designHeight: slice.designHeight,
        playerName: slice.playerName,
        playerDim: slice.playerDim,
        playerPadding: slice.playerPadding,
        playerAlign: slice.playerAlign,
        playerScroll: slice.playerScroll,
        playerHandle: slice.playerHandle,
        backgrounds: slice.backgrounds,
        layers: slice.layers,
        groups: slice.groups,
        playerKeyframes: slice.playerKeyframes,
        playerStyles: slice.playerStyles,
        activeImportedPlayerIndex: playerIdx,
      };
      setProject(updated);
      selectCanvasTarget({ kind: 'player' }, updated);
      showToast(`Vista cambiada a "${slice.playerName}".`);
    },
    [project, selectCanvasTarget]
  );

  const handleSelectTool = useCallback(
    (tool: ToolId) => {
      const disabledReason = getToolDisabledReasonForView(tool, resolvedTarget.kind);
      if (disabledReason) {
        showToast(disabledReason);
        return;
      }
      setActiveTool(tool);
    },
    [resolvedTarget.kind]
  );

  // Layer operations (target-aware across player, lyricsPage, queuePage, and custom sheets)
  const updateLayer = useCallback(
    (id: string, patch: Partial<LayerNode>, historyLabel?: string, skipHistory = false) => {
      applyProjectChange(
        (prev) =>
          updateLayersForTarget(prev, resolvedTarget, (layers) =>
            layers.map((l) => (l.id === id ? { ...l, ...patch } : l))
          ),
        historyLabel,
        skipHistory
      );
    },
    [applyProjectChange, resolvedTarget, updateLayersForTarget]
  );

  const projectRef = useRef(project);
  projectRef.current = project;

  const commitCurrentLayerHistory = useCallback(
    (label: string) => {
      commitHistory(projectRef.current, label);
    },
    [commitHistory]
  );

  const addLayer = (
    type: LayerType,
    overridePos?: {
      x?: number;
      y?: number;
      width?: number;
      height?: number;
      corner?: number;
      rasterDataUrl?: string;
      assetFilename?: string;
      name?: string;
      props?: Partial<LayerNode['props']>;
    }
  ): LayerNode => {
    const id = `layer-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const defaults: Record<LayerType, Partial<LayerNode>> = {
      raster: overridePos
        ? { name: 'Capa de Pintura', x: 0, y: 0, width: project.designWidth, height: project.designHeight, corner: 0 }
        : {
            name: 'Portada Siguiente ({nextCover})',
            x: 135,
            y: 180,
            width: 120,
            height: 120,
            corner: 16,
            assetFilename: '{nextCover}',
            when: '@hasNext',
            props: { coverFit: 'crop', callerType: 'action', action: 'next' },
          },
      cover: { name: 'Portada', x: 65, y: 120, width: 260, height: 260, corner: 24, props: { coverShape: 'rounded', coverShadow: true } },
      title: { name: 'Título', x: 32, y: 410, width: 326, height: 34, props: { fontSize: 24, fontWeight: 'bold', color: foregroundColor !== '#FFFFFF' ? foregroundColor : 'ink', align: 'center' } },
      artist: { name: 'Artista', x: 32, y: 448, width: 326, height: 24, props: { fontSize: 16, fontWeight: 'medium', color: foregroundColor !== '#FFFFFF' ? foregroundColor : 'inkSoft', align: 'center' } },
      album: { name: 'Álbum', x: 32, y: 478, width: 326, height: 22, props: { fontSize: 14, fontWeight: 'normal', color: foregroundColor !== '#FFFFFF' ? foregroundColor : 'inkSoft', align: 'center' } },
      text: { name: 'Texto Mochy', x: 40, y: 500, width: 310, height: 28, props: { text: '{codec} · {khz} kHz', fontSize: 13, color: foregroundColor !== '#FFFFFF' ? foregroundColor : 'inkSoft', align: 'center' } },
      time: { name: 'Tiempo', x: 32, y: 530, width: 80, height: 20, props: { timeShow: 'elapsed', fontSize: 12, color: foregroundColor !== '#FFFFFF' ? foregroundColor : 'inkSoft' } },
      lyrics: { name: 'Letras', x: 28, y: 480, width: 334, height: 160, props: { lyricsStyle: 'flow', fontSize: 17, color: 'inkSoft', activeColor: foregroundColor !== '#FFFFFF' ? foregroundColor : 'ink', edgeFade: true } },
      progress: { name: 'Progreso', x: 32, y: 570, width: 326, height: 34, props: { barStyle: 'pill', color: foregroundColor !== '#FFFFFF' ? foregroundColor : 'accent', showTimes: true } },
      controls: { name: 'Controles', x: 65, y: 620, width: 260, height: 64, props: { controlsStyle: 'circles', color: '#24FFFFFF', iconColor: foregroundColor !== '#FFFFFF' ? foregroundColor : 'ink', fontSize: 52 } },
      bottomBar: { name: 'Barra Inferior', x: 22, y: 766, width: 346, height: 52, corner: 22, props: { bottomBarStyle: 'cards', color: foregroundColor !== '#FFFFFF' ? foregroundColor : 'ink' } },
      visualizer: { name: 'Espectro de Audio', x: 40, y: 400, width: 310, height: 64, props: { vizStyle: 'bars', vizCount: 24, vizFill: 0.6, color: foregroundColor !== '#FFFFFF' ? foregroundColor : 'played', vizRound: true } },
      button: { name: 'Botón', x: 173, y: 700, width: 44, height: 44, corner: 22, props: { action: 'like', color: foregroundColor !== '#FFFFFF' ? foregroundColor : 'ink', fillColor: '#22FFFFFF' } },
      box: { name: 'Panel Glass', x: 24, y: 420, width: 342, height: 260, corner: 28, filters: { ...DEFAULT_FILTERS, glassFrost: 24 }, props: { fillColor: '#22FFFFFF', strokeWidth: 1, strokeColor: '#33FFFFFF' } },
      row: { name: 'Fila (row)', x: 24, y: 480, width: 342, height: 84, corner: 20, props: { fillColor: '#18FFFFFF', layoutGap: 10, layoutPadding: 12, layoutAlign: 'center' } },
      column: { name: 'Columna (column)', x: 24, y: 360, width: 342, height: 180, corner: 20, props: { fillColor: '#18FFFFFF', layoutGap: 8, layoutPadding: 12, layoutAlign: 'center' } },
      stack: { name: 'Pila (stack)', x: 24, y: 360, width: 342, height: 180, corner: 20, props: { fillColor: '#18FFFFFF', layoutGap: 0, layoutPadding: 12, layoutAlign: 'center' } },
      scroll: { name: 'Scroll Vertical', x: 24, y: 360, width: 342, height: 220, corner: 20, props: { fillColor: '#14FFFFFF', layoutGap: 8, layoutPadding: 12, layoutAlign: 'start' } },
      shape: { name: 'Forma', x: 100, y: 300, width: 180, height: 180, corner: 20, props: { shapeKind: 'rect', fillColor: foregroundColor } },
      path: { name: 'Trazado SVG', x: 175, y: 400, width: 40, height: 40, props: { svgPathD: 'M12 2 L15 9 L22 9 L16 14 L18 21 L12 17 L6 21 L8 14 L2 9 L9 9 Z', viewBox: '0 0 24 24', fillColor: foregroundColor } },
      shader: { name: 'Bloque Shader', x: 24, y: 500, width: 342, height: 90, corner: 20, props: { shaderCode: DEFAULT_AURORA_AGSL, shaderFile: 'shaders/meter.agsl' } },
      volume: { name: 'Volumen', x: 32, y: 710, width: 326, height: 24, props: { barStyle: 'line', color: 'ink' } },
      queue: { name: 'Cola', x: 24, y: 540, width: 342, height: 120, props: { queueLimit: 4 } },
      blur: { name: 'Desenfoque Progresivo', x: 24, y: 400, width: 342, height: 180, corner: 24, filters: { ...DEFAULT_FILTERS, progressiveBlurRadius: 28 }, props: { blurDirection: 'topToBottom', blurRamp: 0.65, blurSteps: 5, fillColor: '#22000000' } },
    };

    if (type === 'controls') {
      const boxX = overridePos?.x ?? 65;
      const boxY = overridePos?.y ?? 620;
      const boxW = overridePos?.width ?? 260;
      const boxH = overridePos?.height ?? 64;
      const iconCol = foregroundColor !== '#FFFFFF' ? foregroundColor : 'ink';
      const playSize = Math.max(36, Math.min(72, Math.round(Math.min(54, boxH * 0.85))));
      const sideSize = Math.max(30, Math.round(playSize * 0.78));
      const totalBtnW = sideSize * 2 + playSize;
      const gap = Math.max(8, Math.min(28, Math.round((boxW - totalBtnW) / 2)));
      const span = totalBtnW + gap * 2;
      let cursorX = Math.round(boxX + (boxW - span) / 2);
      const centerY = boxY + boxH / 2;
      const ts = Date.now();
      const ctrlSpecs: Array<{
        action: 'previous' | 'playPause' | 'next';
        name: string;
        size: number;
        fill: string;
      }> = [
        { action: 'previous', name: 'Botón Anterior', size: sideSize, fill: '#24FFFFFF' },
        { action: 'playPause', name: 'Botón Play / Pausa', size: playSize, fill: '#38FFFFFF' },
        { action: 'next', name: 'Botón Siguiente', size: sideSize, fill: '#24FFFFFF' },
      ];
      const splitBtns = ctrlSpecs.map((sp, i) => {
        const bx = cursorX;
        const by = Math.round(centerY - sp.size / 2);
        cursorX += sp.size + gap;
        return createBaseLayer({
          id: `layer-${ts}-${sp.action}-${i}`,
          type: 'button',
          name: sp.name,
          x: bx,
          y: by,
          width: sp.size,
          height: sp.size,
          corner: Math.round(sp.size / 2),
          props: {
            callerType: 'action',
            action: sp.action,
            buttonKind: 'icon',
            color: iconCol,
            fillColor: sp.fill,
            strokeWidth: 0,
          },
        });
      });
      applyProjectChange(
        (prev) => updateLayersForTarget(prev, resolvedTarget, (layers) => [...layers, ...splitBtns]),
        'Añadir botones Play separados'
      );
      setSelectedLayerId(splitBtns[1].id);
      setSelectedLayerIds(splitBtns.map((b) => b.id));
      if (
        (resolvedTarget.kind === 'lyricsPage' || resolvedTarget.kind === 'queuePage') &&
        !projectRef.current[resolvedTarget.kind]?.enabled
      ) {
        setDisabledPagePrompt(resolvedTarget.kind);
      }
      return splitBtns[1];
    }

    if (type === 'bottomBar') {
      const boxX = overridePos?.x ?? 22;
      const boxY = overridePos?.y ?? 736;
      const boxW = overridePos?.width ?? 346;
      const boxH = overridePos?.height ?? 48;
      const corner = overridePos?.corner ?? Math.round(boxH / 2);
      const gap = 10;
      const eachW = Math.max(60, Math.round((boxW - gap) / 2));
      const rightX = boxX + boxW - eachW;
      const textCol = foregroundColor !== '#FFFFFF' ? foregroundColor : 'ink';
      const fillCol = '#22FFFFFF';
      const ts = Date.now();
      const lyricsBtn = createBaseLayer({
        id: `layer-${ts}-lyrics`,
        type: 'button',
        name: 'Botón Letras',
        x: boxX,
        y: boxY,
        width: eachW,
        height: boxH,
        corner,
        filters: { ...DEFAULT_FILTERS, glassFrost: 16 },
        props: {
          callerType: 'action',
          action: 'lyrics',
          text: 'Letras',
          fontSize: 13,
          color: textCol,
          fillColor: fillCol,
          strokeWidth: 1,
          strokeColor: '#28FFFFFF',
        },
      });
      const queueBtn = createBaseLayer({
        id: `layer-${ts}-queue`,
        type: 'button',
        name: 'Botón Cola',
        x: rightX,
        y: boxY,
        width: eachW,
        height: boxH,
        corner,
        filters: { ...DEFAULT_FILTERS, glassFrost: 16 },
        props: {
          callerType: 'action',
          action: 'queue',
          text: 'Cola · 1 / 12',
          fontSize: 13,
          color: textCol,
          fillColor: fillCol,
          strokeWidth: 1,
          strokeColor: '#28FFFFFF',
        },
      });
      applyProjectChange(
        (prev) => updateLayersForTarget(prev, resolvedTarget, (layers) => [...layers, lyricsBtn, queueBtn]),
        'Añadir botones Letras y Cola separados'
      );
      setSelectedLayerId(lyricsBtn.id);
      setSelectedLayerIds([lyricsBtn.id, queueBtn.id]);
      if (
        (resolvedTarget.kind === 'lyricsPage' || resolvedTarget.kind === 'queuePage') &&
        !projectRef.current[resolvedTarget.kind]?.enabled
      ) {
        setDisabledPagePrompt(resolvedTarget.kind);
      }
      return lyricsBtn;
    }

    const newLayer = createBaseLayer({
      id,
      type,
      name: overridePos?.name || defaults[type]?.name || type,
      ...defaults[type],
      ...(overridePos?.x !== undefined ? { x: overridePos.x } : {}),
      ...(overridePos?.y !== undefined ? { y: overridePos.y } : {}),
      ...(overridePos?.width !== undefined ? { width: overridePos.width } : {}),
      ...(overridePos?.height !== undefined ? { height: overridePos.height } : {}),
      ...(overridePos?.corner !== undefined ? { corner: overridePos.corner } : {}),
      ...(overridePos?.rasterDataUrl ? { rasterDataUrl: overridePos.rasterDataUrl } : {}),
      ...(overridePos?.assetFilename ? { assetFilename: overridePos.assetFilename } : {}),
      props: {
        ...defaults[type]?.props,
        ...(overridePos?.props || {}),
      },
    });

    applyProjectChange(
      (prev) => updateLayersForTarget(prev, resolvedTarget, (layers) => [...layers, newLayer]),
      `Añadir ${newLayer.name}`
    );
    setSelectedLayerId(newLayer.id);
    setSelectedLayerIds([newLayer.id]);
    if (
      (resolvedTarget.kind === 'lyricsPage' || resolvedTarget.kind === 'queuePage') &&
      !projectRef.current[resolvedTarget.kind]?.enabled
    ) {
      setDisabledPagePrompt(resolvedTarget.kind);
    }
    return newLayer;
  };

  const handleMoveLayer = (id: string, dir: 'up' | 'down' | 'front' | 'back') => {
    const idx = activeLayers.findIndex((l) => l.id === id);
    if (idx < 0) return;
    const copy = [...activeLayers];
    if (dir === 'front') {
      if (idx === copy.length - 1) return;
      const [item] = copy.splice(idx, 1);
      copy.push(item);
      applyProjectChange(
        (p) => updateLayersForTarget(p, resolvedTarget, () => copy),
        'Traer capa al frente'
      );
      return;
    }
    if (dir === 'back') {
      if (idx === 0) return;
      const [item] = copy.splice(idx, 1);
      copy.unshift(item);
      applyProjectChange(
        (p) => updateLayersForTarget(p, resolvedTarget, () => copy),
        'Enviar capa al fondo'
      );
      return;
    }
    const swapIdx = dir === 'up' ? idx + 1 : idx - 1;
    if (swapIdx < 0 || swapIdx >= activeLayers.length) return;
    [copy[idx], copy[swapIdx]] = [copy[swapIdx], copy[idx]];
    applyProjectChange(
      (p) => updateLayersForTarget(p, resolvedTarget, () => copy),
      dir === 'up' ? 'Subir capa' : 'Bajar capa'
    );
  };

  const handleReorderLayer = (sourceId: string, targetId: string, position: 'above' | 'below') => {
    if (sourceId === targetId) return;
    applyProjectChange((prev) => {
      return updateLayersForTarget(prev, resolvedTarget, (layers) => {
        const sourceIdx = layers.findIndex((l) => l.id === sourceId);
        if (sourceIdx < 0) return layers;
        const remaining = [...layers];
        const [rawMoved] = remaining.splice(sourceIdx, 1);
        const targetIdx = remaining.findIndex((l) => l.id === targetId);
        if (targetIdx < 0) return layers;
        const targetLayer = remaining[targetIdx];
        const moved: LayerNode = {
          ...rawMoved,
          parentGroupId: targetLayer.parentGroupId,
        };
        const insertAt = position === 'above' ? targetIdx + 1 : targetIdx;
        remaining.splice(insertAt, 0, moved);
        return remaining;
      });
    }, 'Reordenar jerarquía de capas');
  };

  // Nested Layer Folder / Group actions
  const collectDescendantGroupIds = useCallback(
    (rootGroupId: string, groups: LayerGroup[]): Set<string> => {
      const result = new Set<string>([rootGroupId]);
      let added = true;
      while (added) {
        added = false;
        for (const g of groups) {
          if (g.parentGroupId && result.has(g.parentGroupId) && !result.has(g.id)) {
            result.add(g.id);
            added = true;
          }
        }
      }
      return result;
    },
    []
  );

  const isLockedByGroupChain = useCallback(
    (groupId: string | undefined, groupMap: Map<string, LayerGroup>): boolean => {
      let cur = groupId;
      const seen = new Set<string>();
      while (cur && !seen.has(cur)) {
        seen.add(cur);
        const g = groupMap.get(cur);
        if (!g) break;
        if (g.locked) return true;
        cur = g.parentGroupId;
      }
      return false;
    },
    []
  );

  const handleCreateEmptyGroup = useCallback(
    (parentGroupId?: string) => {
      const newGroup: LayerGroup = {
        id: `grp-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        name: `Carpeta ${activeGroups.length + 1}`,
        visible: true,
        locked: false,
        collapsed: false,
        opacity: 1,
        ...(parentGroupId ? { parentGroupId } : {}),
      };
      applyProjectChange(
        (p) =>
          updateGroupsForTarget(p, resolvedTarget, (grps) => [
            newGroup,
            ...grps.map((g) => (g.id === parentGroupId ? { ...g, collapsed: false } : g)),
          ]),
        `Crear ${newGroup.name}`
      );
      showToast(`Carpeta "${newGroup.name}" creada.`);
    },
    [activeGroups.length, applyProjectChange, resolvedTarget, updateGroupsForTarget]
  );

  const handleGroupSelectedLayers = useCallback(() => {
    const ids =
      selectedLayerIds.length > 0
        ? selectedLayerIds
        : selectedLayerId
        ? [selectedLayerId]
        : [];
    const selSet = new Set(ids);
    const matching = activeLayers.filter((l) => selSet.has(l.id));
    if (matching.length === 0) {
      handleCreateEmptyGroup();
      return;
    }
    const commonParent = matching.every((l) => l.parentGroupId === matching[0].parentGroupId)
      ? matching[0].parentGroupId
      : undefined;
    const newGroup: LayerGroup = {
      id: `grp-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      name: `Carpeta ${activeGroups.length + 1}`,
      visible: true,
      locked: false,
      collapsed: false,
      opacity: 1,
      ...(commonParent ? { parentGroupId: commonParent } : {}),
    };

    applyProjectChange((p) => {
      const withGrp = updateGroupsForTarget(p, resolvedTarget, (grps) => [newGroup, ...grps]);
      return updateLayersForTarget(withGrp, resolvedTarget, (layers) => {
        const nonSelected = layers.filter((l) => !selSet.has(l.id));
        const grouped = layers
          .filter((l) => selSet.has(l.id))
          .map((l) => ({ ...l, parentGroupId: newGroup.id }));
        let highestIdx = -1;
        for (let i = layers.length - 1; i >= 0; i--) {
          if (selSet.has(layers[i].id)) {
            highestIdx = i;
            break;
          }
        }
        const selectedBeforeHighest = layers
          .slice(0, highestIdx + 1)
          .filter((l) => selSet.has(l.id)).length;
        const insertPos = Math.max(0, Math.min(nonSelected.length, highestIdx + 1 - selectedBeforeHighest));
        const out = [...nonSelected];
        out.splice(insertPos, 0, ...grouped);
        return out;
      });
    }, `Agrupar en ${newGroup.name}`);
    showToast(`${matching.length} ${matching.length === 1 ? 'capa agrupada' : 'capas agrupadas'} en "${newGroup.name}".`);
  }, [
    activeGroups.length,
    activeLayers,
    applyProjectChange,
    handleCreateEmptyGroup,
    resolvedTarget,
    selectedLayerId,
    selectedLayerIds,
    updateGroupsForTarget,
    updateLayersForTarget,
  ]);

  const handleStaggerSelectedLayers = useCallback(
    (layerIds: string[]) => {
      const ids = layerIds.length > 0 ? layerIds : selectedLayerIds;
      const selSet = new Set(ids);
      const matching = activeLayers.filter((l) => selSet.has(l.id));
      if (matching.length < 2) {
        showToast('Selecciona al menos 2 capas para escalonar sus entradas.');
        return;
      }
      const ordered = [...matching].sort((a, b) => (a.y - b.y) || (a.x - b.x));
      const delayById = new Map<string, number>();
      ordered.forEach((l, idx) => {
        delayById.set(l.id, Math.min(2000, idx * 80));
      });
      applyProjectChange(
        (p) =>
          updateLayersForTarget(p, resolvedTarget, (layers) =>
            layers.map((l) => {
              const nextDelay = delayById.get(l.id);
              if (nextDelay === undefined) return l;
              return {
                ...l,
                enter: l.enter || 'rise',
                enterOnSong: true,
                enterDelay: nextDelay,
              };
            })
          ),
        'Escalonar entradas de capas'
      );
      showToast(`${ordered.length} capas escalonadas (0–${(ordered.length - 1) * 80} ms).`);
    },
    [activeLayers, applyProjectChange, resolvedTarget, selectedLayerIds, updateLayersForTarget]
  );

  const handleWrapSelectedInContainer = useCallback(
    (mode: 'stack' | 'column' | 'row' | 'scroll') => {
      const ids =
        selectedLayerIds.length > 0
          ? selectedLayerIds
          : selectedLayerId
          ? [selectedLayerId]
          : [];
      const selSet = new Set(ids);
      const matching = activeLayers.filter((l) => selSet.has(l.id));
      if (matching.length === 0) return;

      const commonParent = matching.every((l) => l.parentGroupId === matching[0].parentGroupId)
        ? matching[0].parentGroupId
        : undefined;
      const gMap = new Map(activeGroups.map((g) => [g.id, g]));
      let parentContainerDepth = 0;
      let cur = commonParent;
      const seen = new Set<string>();
      while (cur && !seen.has(cur)) {
        seen.add(cur);
        const grp = gMap.get(cur);
        if (!grp) break;
        if (grp.layoutMode && grp.layoutMode !== 'group') parentContainerDepth++;
        cur = grp.parentGroupId;
      }
      if (parentContainerDepth >= MOCHY_LIMITS.MAX_GROUP_DEPTH - 1) {
        showToast('Límite de profundidad (3 niveles de contenedor) alcanzado en esta rama.');
        return;
      }

      const modeLabel =
        mode === 'scroll'
          ? 'Scroll Vertical'
          : mode === 'stack'
          ? 'Pila'
          : mode === 'column'
          ? 'Columna'
          : 'Fila';
      const newGroup: LayerGroup = {
        id: `grp-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        name: `${modeLabel} ${activeGroups.length + 1}`,
        visible: true,
        locked: false,
        collapsed: false,
        opacity: 1,
        layoutMode: mode,
        ...(mode === 'scroll' ? { scrollDirection: 'column' as const, height: 220 } : {}),
        align: 'center',
        gap: mode === 'stack' ? 0 : mode === 'scroll' ? 10 : 8,
        ...(commonParent ? { parentGroupId: commonParent } : {}),
      };

      applyProjectChange((p) => {
        const withGrp = updateGroupsForTarget(p, resolvedTarget, (grps) => [newGroup, ...grps]);
        return updateLayersForTarget(withGrp, resolvedTarget, (layers) => {
          const nonSelected = layers.filter((l) => !selSet.has(l.id));
          const grouped = layers
            .filter((l) => selSet.has(l.id))
            .map((l) => ({ ...l, parentGroupId: newGroup.id }));
          let highestIdx = -1;
          for (let i = layers.length - 1; i >= 0; i--) {
            if (selSet.has(layers[i].id)) {
              highestIdx = i;
              break;
            }
          }
          const selectedBeforeHighest = layers
            .slice(0, highestIdx + 1)
            .filter((l) => selSet.has(l.id)).length;
          const insertPos = Math.max(
            0,
            Math.min(nonSelected.length, highestIdx + 1 - selectedBeforeHighest)
          );
          const out = [...nonSelected];
          out.splice(insertPos, 0, ...grouped);
          return out;
        });
      }, `Envolver en ${mode}`);
      setSelectedGroupId(newGroup.id);
      showToast(`${matching.length} ${matching.length === 1 ? 'capa envuelta' : 'capas envueltas'} en ${modeLabel}.`);
    },
    [
      activeGroups,
      activeLayers,
      applyProjectChange,
      resolvedTarget,
      selectedLayerId,
      selectedLayerIds,
      updateGroupsForTarget,
      updateLayersForTarget,
    ]
  );

  const handleUpdateGroup = useCallback(
    (groupId: string, patch: Partial<LayerGroup>, label?: string) => {
      applyProjectChange(
        (p) =>
          updateGroupsForTarget(p, resolvedTarget, (grps) =>
            grps.map((g) => (g.id === groupId ? { ...g, ...patch } : g))
          ),
        label
      );
    },
    [applyProjectChange, resolvedTarget, updateGroupsForTarget]
  );

  const handleUngroup = useCallback(
    (groupId: string) => {
      const target = activeGroups.find((g) => g.id === groupId);
      if (!target) return;
      const promotedParent = target.parentGroupId;
      applyProjectChange((p) => {
        const withoutGrp = updateGroupsForTarget(p, resolvedTarget, (grps) =>
          grps
            .filter((g) => g.id !== groupId)
            .map((g) => (g.parentGroupId === groupId ? { ...g, parentGroupId: promotedParent } : g))
        );
        return updateLayersForTarget(withoutGrp, resolvedTarget, (layers) =>
          layers.map((l) => (l.parentGroupId === groupId ? { ...l, parentGroupId: promotedParent } : l))
        );
      }, `Desagrupar ${target.name}`);
      showToast(`Carpeta "${target.name}" desagrupada (el contenido se mantiene intacto).`);
    },
    [activeGroups, applyProjectChange, resolvedTarget, updateGroupsForTarget, updateLayersForTarget]
  );

  const handleDeleteGroup = useCallback(
    (groupId: string) => {
      const target = activeGroups.find((g) => g.id === groupId);
      if (!target) return;
      const deletedGroups = collectDescendantGroupIds(groupId, activeGroups);
      const removedChildIds = new Set(
        activeLayers.filter((l) => l.parentGroupId && deletedGroups.has(l.parentGroupId)).map((l) => l.id)
      );
      applyProjectChange((p) => {
        const withoutGrp = updateGroupsForTarget(p, resolvedTarget, (grps) =>
          grps.filter((g) => !deletedGroups.has(g.id))
        );
        return updateLayersForTarget(withoutGrp, resolvedTarget, (layers) =>
          layers.filter((l) => !l.parentGroupId || !deletedGroups.has(l.parentGroupId))
        );
      }, `Eliminar carpeta ${target.name}`);
      setSelectedLayerIds((prev) => prev.filter((id) => !removedChildIds.has(id)));
      setSelectedLayerId((curr) => (curr && removedChildIds.has(curr) ? null : curr));
      showToast(`Carpeta "${target.name}" eliminada.`);
    },
    [
      activeGroups,
      activeLayers,
      applyProjectChange,
      collectDescendantGroupIds,
      resolvedTarget,
      updateGroupsForTarget,
      updateLayersForTarget,
    ]
  );

  const handleSelectGroup = useCallback(
    (groupId: string) => {
      setSelectedGroupId(groupId);
      const groupSet = collectDescendantGroupIds(groupId, activeGroups);
      const groupMap = new Map(activeGroups.map((g) => [g.id, g]));
      const children = activeLayers.filter((l) => l.parentGroupId && groupSet.has(l.parentGroupId));
      if (children.length === 0) {
        setSelectedLayerIds([]);
        setSelectedLayerId(null);
        return;
      }
      const unlocked = children.filter((l) => !l.locked && !isLockedByGroupChain(l.parentGroupId, groupMap));
      const pick = unlocked.length > 0 ? unlocked : children;
      setSelectedLayerIds(pick.map((l) => l.id));
      setSelectedLayerId(pick[pick.length - 1].id);
    },
    [activeGroups, activeLayers, collectDescendantGroupIds, isLockedByGroupChain]
  );

  const handleMoveGroupToGroup = useCallback(
    (sourceGroupId: string, targetParentGroupId?: string) => {
      if (sourceGroupId === targetParentGroupId) return;
      if (targetParentGroupId) {
        const descendants = collectDescendantGroupIds(sourceGroupId, activeGroups);
        if (descendants.has(targetParentGroupId)) {
          showToast('No puedes meter una carpeta dentro de su propia subcarpeta.');
          return;
        }
      }
      applyProjectChange(
        (p) =>
          updateGroupsForTarget(p, resolvedTarget, (grps) =>
            grps.map((g) =>
              g.id === sourceGroupId
                ? { ...g, parentGroupId: targetParentGroupId }
                : g.id === targetParentGroupId
                ? { ...g, collapsed: false }
                : g
            )
          ),
        targetParentGroupId ? 'Anidar carpeta' : 'Mover carpeta a raíz'
      );
    },
    [activeGroups, applyProjectChange, collectDescendantGroupIds, resolvedTarget, updateGroupsForTarget]
  );

  const handleMoveLayerToGroup = useCallback(
    (layerId: string, groupId?: string) => {
      applyProjectChange((p) => {
        const pGroups = groupId
          ? updateGroupsForTarget(p, resolvedTarget, (grps) =>
              grps.map((g) => (g.id === groupId ? { ...g, collapsed: false } : g))
            )
          : p;
        return updateLayersForTarget(pGroups, resolvedTarget, (layers) => {
          const srcIdx = layers.findIndex((l) => l.id === layerId);
          if (srcIdx < 0) return layers;
          const rest = layers.filter((l) => l.id !== layerId);
          const updated: LayerNode = { ...layers[srcIdx], parentGroupId: groupId };
          if (!groupId) {
            const insertAt = Math.min(rest.length, srcIdx);
            const next = [...rest];
            next.splice(insertAt, 0, updated);
            return next;
          }
          let lastSiblingIdx = -1;
          for (let i = rest.length - 1; i >= 0; i--) {
            if (rest[i].parentGroupId === groupId) {
              lastSiblingIdx = i;
              break;
            }
          }
          const next = [...rest];
          if (lastSiblingIdx >= 0) {
            next.splice(lastSiblingIdx + 1, 0, updated);
          } else {
            next.push(updated);
          }
          return next;
        });
      }, groupId ? 'Mover capa a carpeta' : 'Sacar capa de carpeta');
    },
    [applyProjectChange, resolvedTarget, updateGroupsForTarget, updateLayersForTarget]
  );

  const handleDuplicateLayer = (id: string) => {
    const src = activeLayers.find((l) => l.id === id);
    if (!src) return;
    const dup: LayerNode = {
      ...JSON.parse(JSON.stringify(src)),
      id: `layer-${Date.now()}`,
      name: `${src.name} copia`,
      x: src.x + 14,
      y: src.y + 14,
    };
    applyProjectChange(
      (p) => updateLayersForTarget(p, resolvedTarget, (layers) => [...layers, dup]),
      `Duplicar ${src.name}`
    );
    setSelectedLayerId(dup.id);
    setSelectedLayerIds([dup.id]);
  };

  const handleSelectLayer = useCallback((id: string | null, additive?: boolean) => {
    setSelectedGroupId(null);
    if (!id) {
      setSelectedLayerId(null);
      setSelectedLayerIds([]);
      return;
    }
    if (additive) {
      setSelectedLayerIds((prev) => {
        const exists = prev.includes(id);
        const next = exists ? prev.filter((item) => item !== id) : [...prev, id];
        if (next.length === 0) {
          setSelectedLayerId(null);
        } else if (!exists) {
          setSelectedLayerId(id);
        } else {
          setSelectedLayerId(next[next.length - 1]);
        }
        return next;
      });
      return;
    }
    setSelectedLayerId(id);
    setSelectedLayerIds([id]);
  }, []);

  const handleDeleteLayer = useCallback(
    (id: string) => {
      const target = activeLayers.find((l) => l.id === id);
      if (!target) return;
      applyProjectChange(
        (p) =>
          updateLayersForTarget(p, resolvedTarget, (layers) =>
            layers.filter((l) => l.id !== id)
          ),
        `Eliminar ${target.name}`
      );
      setSelectedLayerIds((prev) => prev.filter((item) => item !== id));
      setSelectedLayerId((curr) => (curr === id ? null : curr));
    },
    [activeLayers, applyProjectChange, resolvedTarget, updateLayersForTarget]
  );

  const handleDeleteSelectedLayers = useCallback(() => {
    const groupMap = new Map(activeGroups.map((g) => [g.id, g]));
    const ids = selectedLayerIds.length > 0 ? selectedLayerIds : selectedLayerId ? [selectedLayerId] : [];
    const deletable = new Set(
      activeLayers
        .filter((l) => {
          if (!ids.includes(l.id)) return false;
          return !l.locked && !isLockedByGroupChain(l.parentGroupId, groupMap);
        })
        .map((l) => l.id)
    );
    if (deletable.size === 0) return;
    applyProjectChange(
      (p) =>
        updateLayersForTarget(p, resolvedTarget, (layers) =>
          layers.filter((l) => !deletable.has(l.id))
        ),
      deletable.size > 1 ? `Eliminar ${deletable.size} capas` : 'Eliminar capa'
    );
    setSelectedLayerIds([]);
    setSelectedLayerId(null);
  }, [
    activeGroups,
    activeLayers,
    applyProjectChange,
    isLockedByGroupChain,
    resolvedTarget,
    selectedLayerId,
    selectedLayerIds,
    updateLayersForTarget,
  ]);

  const handleAlignLayers = useCallback(
    (mode: AlignMode) => {
      const ids =
        selectedLayerIds.length >= 2
          ? selectedLayerIds
          : selectedLayerId
          ? [selectedLayerId]
          : [];
      const targets = activeLayers.filter((l) => ids.includes(l.id) && !l.locked);
      if (targets.length === 0) return;

      const frameW = isLandscape ? project.designHeight : project.designWidth;
      const frameH = isLandscape ? project.designWidth : project.designHeight;
      const primary = activeLayers.find((l) => l.id === selectedLayerId) || targets[0];

      const minX = Math.min(...targets.map((l) => l.x));
      const minY = Math.min(...targets.map((l) => l.y));
      const maxX = Math.max(...targets.map((l) => l.x + l.width));
      const maxY = Math.max(...targets.map((l) => l.y + l.height));
      const midX = (minX + maxX) / 2;
      const midY = (minY + maxY) / 2;

      const posUpdates = new Map<string, Partial<LayerNode>>();

      if (mode === 'distributeH' && targets.length >= 3) {
        const sorted = [...targets].sort((a, b) => a.x - b.x);
        const totalW = sorted.reduce((acc, l) => acc + l.width, 0);
        const span = maxX - minX;
        const gap = (span - totalW) / (sorted.length - 1);
        let cursor = minX;
        sorted.forEach((l) => {
          posUpdates.set(l.id, { x: Math.round(cursor) });
          cursor += l.width + gap;
        });
      } else if (mode === 'distributeV' && targets.length >= 3) {
        const sorted = [...targets].sort((a, b) => a.y - b.y);
        const totalH = sorted.reduce((acc, l) => acc + l.height, 0);
        const span = maxY - minY;
        const gap = (span - totalH) / (sorted.length - 1);
        let cursor = minY;
        sorted.forEach((l) => {
          posUpdates.set(l.id, { y: Math.round(cursor) });
          cursor += l.height + gap;
        });
      } else {
        targets.forEach((l) => {
          if (targets.length === 1) {
            switch (mode) {
              case 'left':
                posUpdates.set(l.id, { x: 0 });
                break;
              case 'centerH':
                posUpdates.set(l.id, { x: Math.round((frameW - l.width) / 2) });
                break;
              case 'right':
                posUpdates.set(l.id, { x: Math.round(frameW - l.width) });
                break;
              case 'top':
                posUpdates.set(l.id, { y: 0 });
                break;
              case 'centerV':
                posUpdates.set(l.id, { y: Math.round((frameH - l.height) / 2) });
                break;
              case 'bottom':
                posUpdates.set(l.id, { y: Math.round(frameH - l.height) });
                break;
            }
          } else {
            switch (mode) {
              case 'left':
                posUpdates.set(l.id, { x: Math.round(minX) });
                break;
              case 'centerH':
                posUpdates.set(l.id, { x: Math.round(midX - l.width / 2) });
                break;
              case 'right':
                posUpdates.set(l.id, { x: Math.round(maxX - l.width) });
                break;
              case 'top':
                posUpdates.set(l.id, { y: Math.round(minY) });
                break;
              case 'centerV':
                posUpdates.set(l.id, { y: Math.round(midY - l.height / 2) });
                break;
              case 'bottom':
                posUpdates.set(l.id, { y: Math.round(maxY - l.height) });
                break;
              case 'matchSize':
                posUpdates.set(l.id, { width: primary.width, height: primary.height });
                break;
            }
          }
        });
      }

      if (posUpdates.size === 0) return;
      applyProjectChange(
        (p) =>
          updateLayersForTarget(p, resolvedTarget, (layers) =>
            layers.map((l) => {
              const patch = posUpdates.get(l.id);
              return patch ? { ...l, ...patch } : l;
            })
          ),
        'Alinear / igualar capas'
      );
      showToast(
        targets.length > 1
          ? `Alineación aplicada a ${targets.length} capas.`
          : 'Capa alineada al lienzo.'
      );
    },
    [
      activeLayers,
      applyProjectChange,
      isLandscape,
      project.designHeight,
      project.designWidth,
      resolvedTarget,
      selectedLayerId,
      selectedLayerIds,
      updateLayersForTarget,
    ]
  );

  const handleApplyForegroundColor = useCallback(
    (colorOverride?: string, preserveForeground = false) => {
      const targetColor = colorOverride ?? foregroundColor;
      if (colorOverride !== undefined && !preserveForeground) {
        setForegroundColor(colorOverride);
      }
      const ids =
        selectedLayerIds.length > 0
          ? selectedLayerIds
          : selectedLayerId
          ? [selectedLayerId]
          : [];
      if (ids.length === 0) return;

      const groupMap = new Map(activeGroups.map((g) => [g.id, g]));
      let coloredCount = 0;

      applyProjectChange(
        (p) =>
          updateLayersForTarget(p, resolvedTarget, (layers) =>
            layers.map((l) => {
              if (!ids.includes(l.id)) return l;
              if (l.locked || isLockedByGroupChain(l.parentGroupId, groupMap)) return l;
              switch (l.type) {
                case 'shape':
                case 'path':
                case 'box':
                case 'blur':
                  coloredCount++;
                  return { ...l, props: { ...l.props, fillColor: targetColor } };
                case 'button':
                case 'bottomBar':
                  coloredCount++;
                  if (
                    !l.props.fillColor ||
                    l.props.fillColor === '#00000000' ||
                    l.props.fillColor === 'none'
                  ) {
                    return { ...l, props: { ...l.props, color: targetColor } };
                  }
                  return { ...l, props: { ...l.props, fillColor: targetColor } };
                case 'controls':
                  coloredCount++;
                  return { ...l, props: { ...l.props, iconColor: targetColor } };
                case 'lyrics':
                  coloredCount++;
                  return { ...l, props: { ...l.props, activeColor: targetColor } };
                case 'title':
                case 'artist':
                case 'album':
                case 'text':
                case 'time':
                case 'queue':
                case 'progress':
                case 'volume':
                case 'visualizer':
                  coloredCount++;
                  return { ...l, props: { ...l.props, color: targetColor } };
                default:
                  return l;
              }
            })
          ),
        'Aplicar color frontal'
      );

      if (coloredCount === 0) {
        showToast('La capa seleccionada no usa color sólido directo (es portada, imagen o shader).');
      }
    },
    [
      activeGroups,
      applyProjectChange,
      foregroundColor,
      isLockedByGroupChain,
      resolvedTarget,
      selectedLayerId,
      selectedLayerIds,
      updateLayersForTarget,
    ]
  );

  const handleSplitBottomBar = useCallback(
    (id: string) => {
      const target = activeLayers.find((l) => l.id === id);
      if (!target || target.type !== 'bottomBar') return;

      const gap = target.props.gap ?? 10;
      const eachW = Math.max(60, Math.round((target.width - gap) / 2));
      const rightX = target.x + target.width - eachW;
      const baseTime = Date.now();
      const corner = target.corner > 0 ? target.corner : Math.round(target.height / 2);
      const fillColor = target.props.fillColor || '#1EFFFFFF';
      const strokeWidth = target.props.strokeWidth ?? 1;
      const strokeColor = target.props.strokeColor || '#28FFFFFF';
      const color = target.props.color || 'ink';
      const sharedFilters = {
        ...target.filters,
        glassFrost: target.filters.glassFrost || 16,
      };

      const lyricsBtn = createBaseLayer({
        id: `layer-${baseTime}-lyrics`,
        type: 'button',
        name: 'Botón Letras',
        x: target.x,
        y: target.y,
        width: eachW,
        height: target.height,
        corner,
        opacity: target.opacity,
        blendMode: target.blendMode,
        visible: target.visible,
        locked: target.locked,
        when: target.when,
        filters: { ...sharedFilters },
        props: {
          action: 'lyrics',
          text: 'Letras',
          fontSize: 13,
          color,
          fillColor,
          strokeWidth,
          strokeColor,
        },
      });

      const queueBtn = createBaseLayer({
        id: `layer-${baseTime}-queue`,
        type: 'button',
        name: 'Botón Cola',
        x: rightX,
        y: target.y,
        width: eachW,
        height: target.height,
        corner,
        opacity: target.opacity,
        blendMode: target.blendMode,
        visible: target.visible,
        locked: target.locked,
        when: target.when,
        filters: { ...sharedFilters },
        props: {
          action: 'queue',
          text: 'Cola · 1 / 12',
          fontSize: 13,
          color,
          fillColor,
          strokeWidth,
          strokeColor,
        },
      });

      applyProjectChange((prev) => {
        return updateLayersForTarget(prev, resolvedTarget, (layers) => {
          const idx = layers.findIndex((l) => l.id === id);
          if (idx < 0) return layers;
          const nextLayers = [...layers];
          nextLayers.splice(idx, 1, lyricsBtn, queueBtn);
          return nextLayers;
        });
      }, 'Separar Letras y Cola');

      setSelectedLayerId(lyricsBtn.id);
      setSelectedLayerIds([lyricsBtn.id, queueBtn.id]);
      showToast('Letras y Cola separados en 2 botones independientes.');
    },
    [activeLayers, applyProjectChange, resolvedTarget, updateLayersForTarget]
  );

  const handleCopyLayerProps = useCallback(
    (id: string) => {
      const src = activeLayers.find((l) => l.id === id);
      if (!src) return;
      const clip = copyLayerProperties(src);
      setCopiedLayerProps(clip);
      showToast(`Propiedades copiadas de "${src.name}".`);
    },
    [activeLayers]
  );

  const handlePasteLayerProps = useCallback(
    (id: string) => {
      if (!copiedLayerProps) {
        showToast('Copia primero las propiedades de una capa.');
        return;
      }
      const target = activeLayers.find((l) => l.id === id);
      if (!target) return;
      const { patch, appliedLabels } = buildCompatiblePastePatch(
        copiedLayerProps,
        target,
        pasteOptions
      );
      applyProjectChange(
        (prev) =>
          updateLayersForTarget(prev, resolvedTarget, (layers) =>
            layers.map((l) => (l.id === id ? { ...l, ...patch } : l))
          ),
        `Pegar propiedades en ${target.name}`
      );
      showToast(
        `Propiedades pegadas en "${target.name}" (${appliedLabels.join(', ')}).`
      );
    },
    [
      activeLayers,
      applyProjectChange,
      copiedLayerProps,
      pasteOptions,
      resolvedTarget,
      updateLayersForTarget,
    ]
  );

  const handleSplitControls = useCallback(
    (id: string, includeShuffleRepeat = false) => {
      const target = activeLayers.find((l) => l.id === id);
      if (!target || target.type !== 'controls') return;

      const actions: Array<{
        action: 'shuffle' | 'previous' | 'playPause' | 'next' | 'repeat';
        label: string;
        scale: number;
      }> = includeShuffleRepeat
        ? [
            { action: 'shuffle', label: 'Botón Aleatorio', scale: 0.78 },
            { action: 'previous', label: 'Botón Anterior', scale: 0.88 },
            { action: 'playPause', label: 'Botón Play / Pausa', scale: 1.16 },
            { action: 'next', label: 'Botón Siguiente', scale: 0.88 },
            { action: 'repeat', label: 'Botón Repetir', scale: 0.78 },
          ]
        : [
            { action: 'previous', label: 'Botón Anterior', scale: 0.9 },
            { action: 'playPause', label: 'Botón Play / Pausa', scale: 1.15 },
            { action: 'next', label: 'Botón Siguiente', scale: 0.9 },
          ];

      const count = actions.length;
      const gap = Math.max(6, Math.round(target.width * 0.04));
      const baseCellW = Math.max(28, Math.floor((target.width - gap * (count - 1)) / count));
      const baseBtnSize = Math.max(30, Math.min(72, Math.min(baseCellW, target.height)));
      const controlsStyle = target.props.controlsStyle || 'circles';
      const iconColor = target.props.iconColor || target.props.color || 'ink';
      const fillBase =
        controlsStyle === 'plain' ? '#00000000' : target.props.color || '#24FFFFFF';
      const baseTime = Date.now();

      const sizes = actions.map((item) =>
        Math.max(28, Math.min(84, Math.round(baseBtnSize * item.scale)))
      );
      const totalButtonsW = sizes.reduce((acc, s) => acc + s, 0) + gap * (count - 1);
      let cursorX = Math.round(target.x + (target.width - totalButtonsW) / 2);

      const createdButtons = actions.map((item, idx) => {
        const size = sizes[idx];
        const btnX = cursorX;
        const btnY = Math.round(target.y + (target.height - size) / 2);
        cursorX += size + gap;
        const isPlay = item.action === 'playPause';
        const isCircle = controlsStyle !== 'plain';
        return createBaseLayer({
          id: `layer-${baseTime}-${item.action}-${idx}`,
          type: 'button',
          name: item.label,
          x: btnX,
          y: btnY,
          width: size,
          height: size,
          corner: isCircle ? Math.round(size / 2) : 12,
          opacity: target.opacity,
          blendMode: target.blendMode,
          visible: target.visible,
          locked: target.locked,
          when: target.when,
          parentGroupId: target.parentGroupId,
          colorTag: target.colorTag,
          filters: {
            ...target.filters,
            glassFrost: isCircle ? target.filters.glassFrost || 12 : target.filters.glassFrost,
          },
          props: {
            callerType: 'action',
            action: item.action,
            buttonKind: 'icon',
            color: iconColor,
            fillColor: isPlay && controlsStyle === 'circles' ? '#38FFFFFF' : fillBase,
            strokeWidth: isCircle ? 1 : 0,
            strokeColor: isCircle ? '#2EFFFFFF' : '#00000000',
          },
        });
      });

      applyProjectChange((prev) => {
        return updateLayersForTarget(prev, resolvedTarget, (layers) => {
          const idx = layers.findIndex((l) => l.id === id);
          if (idx < 0) return layers;
          const nextLayers = [...layers];
          nextLayers.splice(idx, 1, ...createdButtons);
          return nextLayers;
        });
      }, 'Separar controls en botones individuales');

      setSelectedLayerId(createdButtons[Math.floor(createdButtons.length / 2)]?.id || createdButtons[0].id);
      setSelectedLayerIds(createdButtons.map((b) => b.id));
      showToast(
        `Controles separados en ${createdButtons.length} botones individuales configurables.`
      );
    },
    [activeLayers, applyProjectChange, resolvedTarget, updateLayersForTarget]
  );

  const handleAddQuickButton = (
    kind:
      | 'lyrics'
      | 'queue'
      | 'playPause'
      | 'previous'
      | 'next'
      | 'like'
      | 'shuffle'
      | 'repeat'
      | 'history'
      | 'back'
      | 'songDetails'
      | 'otherMenu'
      | 'artist'
  ) => {
    const blocked = getBlockTypeDisabledReasonForView('button', resolvedTarget.kind);
    if (blocked) {
      showToast(blocked);
      return;
    }

    if (kind === 'history') {
      addLayer('button', {
        name: 'Botón Ant. escuchada',
        x: 34,
        y: 632,
        width: 44,
        height: 44,
        corner: 22,
        props: {
          callerType: 'route',
          route: 'history',
          buttonKind: 'icon',
          color: foregroundColor !== '#FFFFFF' ? foregroundColor : 'ink',
          fillColor: '#26FFFFFF',
          strokeWidth: 1,
          strokeColor: '#33FFFFFF',
        },
      });
      return;
    }

    if (kind === 'artist') {
      addLayer('button', {
        name: 'Botón Píldora Artista',
        x: 274,
        y: 488,
        width: 82,
        height: 30,
        corner: 15,
        props: {
          callerType: 'action',
          action: 'artist',
          buttonKind: 'icon',
          text: 'Artista',
          fontSize: 12,
          color: foregroundColor !== '#FFFFFF' ? foregroundColor : 'ink',
          fillColor: '#22FFFFFF',
          strokeWidth: 0.75,
          strokeColor: '#33FFFFFF',
        },
      });
      return;
    }

    if (kind === 'lyrics' || kind === 'queue') {
      addLayer('button', {
        name: kind === 'lyrics' ? 'Botón Letras' : 'Botón Cola',
        x: kind === 'lyrics' ? 22 : 200,
        y: 766,
        width: 168,
        height: 52,
        corner: 26,
        props: {
          callerType: 'action',
          action: kind,
          buttonKind: 'icon',
          text: kind === 'lyrics' ? 'Letras' : 'Cola · 1 / 12',
          fontSize: 13,
          color: 'ink',
          fillColor: '#1EFFFFFF',
          strokeWidth: 1,
          strokeColor: '#28FFFFFF',
        },
      });
      return;
    }

    const labelMap: Record<
      'playPause' | 'previous' | 'next' | 'like' | 'shuffle' | 'repeat' | 'back' | 'songDetails' | 'otherMenu',
      { name: string; x: number; y: number; size: number }
    > = {
      playPause: { name: 'Botón Play / Pausa', x: 163, y: 620, size: 64 },
      previous: { name: 'Botón Anterior', x: 96, y: 628, size: 48 },
      next: { name: 'Botón Siguiente', x: 246, y: 628, size: 48 },
      like: { name: 'Botón Me Gusta', x: 318, y: 416, size: 44 },
      shuffle: { name: 'Botón Aleatorio', x: 38, y: 632, size: 42 },
      repeat: { name: 'Botón Repetir', x: 310, y: 632, size: 42 },
      back: { name: 'Botón Atrás', x: 22, y: 52, size: 38 },
      songDetails: { name: 'Botón Info Canción', x: 294, y: 52, size: 38 },
      otherMenu: { name: 'Botón Más Opciones', x: 338, y: 52, size: 38 },
    };
    const meta = labelMap[kind];
    addLayer('button', {
      name: meta.name,
      x: meta.x,
      y: meta.y,
      width: meta.size,
      height: meta.size,
      corner: Math.round(meta.size / 2),
      props: {
        callerType: 'action',
        action: kind,
        buttonKind: 'icon',
        color: foregroundColor !== '#FFFFFF' ? foregroundColor : 'ink',
        fillColor: '#26FFFFFF',
        strokeWidth: 1,
        strokeColor: '#33FFFFFF',
      },
    });
  };

  const handleAddPlayPauseButton = () => {
    handleAddQuickButton('playPause');
  };

  const findMainCoverIndex = (layers: LayerNode[]): number => {
    const byPart = layers.findIndex((l) => l.type === 'cover' && l.part === 'cover');
    if (byPart >= 0) return byPart;
    const sharpCover = layers.findIndex(
      (l) => l.type === 'cover' && (l.filters?.blur ?? 0) === 0
    );
    if (sharpCover >= 0) return sharpCover;
    return layers.findIndex((l) => l.type === 'cover');
  };

  const buildCoverFlowLayout = (layers: LayerNode[], designW: number) => {
    const mainIdx = findMainCoverIndex(layers);
    const rawMain = mainIdx >= 0 ? layers[mainIdx] : undefined;
    const maxCenterW = Math.round(designW * 0.62);
    let updatedLayers = layers;
    let mainFrame = rawMain
      ? {
          x: rawMain.x,
          y: rawMain.y,
          width: rawMain.width,
          height: rawMain.height,
          corner: rawMain.corner,
        }
      : {
          x: Math.round((designW - 220) / 2),
          y: 120,
          width: 220,
          height: 220,
          corner: 20,
        };

    if (rawMain && rawMain.width > maxCenterW) {
      const targetW = Math.round(designW * 0.6);
      const ratio = targetW / rawMain.width;
      const targetH = Math.round(rawMain.height * ratio);
      const cx = rawMain.x + rawMain.width / 2;
      const cy = rawMain.y + rawMain.height / 2;
      const newX = Math.round(cx - targetW / 2);
      const newY = Math.round(cy - targetH / 2);
      const newCorner = Math.max(8, Math.round(rawMain.corner * ratio));

      mainFrame = {
        x: newX,
        y: newY,
        width: targetW,
        height: targetH,
        corner: newCorner,
      };

      updatedLayers = layers.map((l, idx) => {
        if (idx === mainIdx) {
          return {
            ...l,
            x: newX,
            y: newY,
            width: targetW,
            height: targetH,
            corner: newCorner,
          };
        }
        // Keep any blurred cover glow behind the cover proportional
        if (l.type === 'cover' && (l.filters?.blur ?? 0) > 0) {
          const glowW = Math.round(targetW * 1.12);
          const glowH = Math.round(targetH * 1.12);
          const lcx = l.x + l.width / 2;
          const lcy = l.y + l.height / 2;
          if (Math.abs(lcx - cx) <= 24 && Math.abs(lcy - cy) <= 24) {
            return {
              ...l,
              x: Math.round(cx - glowW / 2),
              y: Math.round(cy - glowH / 2),
              width: glowW,
              height: glowH,
              corner: Math.round(newCorner * 1.25),
            };
          }
        }
        return l;
      });
    }

    const cy = mainFrame.y + mainFrame.height / 2;
    const nearW = Math.max(96, Math.min(200, Math.round(mainFrame.width * 0.68)));
    const nearH = Math.max(96, Math.min(200, Math.round(mainFrame.height * 0.74)));
    const farW = Math.max(84, Math.min(176, Math.round(mainFrame.width * 0.58)));
    const farH = Math.max(84, Math.min(176, Math.round(mainFrame.height * 0.64)));
    const nearCorner = Math.min(20, Math.max(8, Math.round((mainFrame.corner || 16) * 0.68)));
    const farCorner = Math.min(16, Math.max(6, Math.round(nearCorner * 0.85)));

    const prevX = Math.max(12, Math.round(mainFrame.x - nearW * 0.38));
    const nextX = Math.min(
      designW - nearW - 12,
      Math.round(mainFrame.x + mainFrame.width - nearW * 0.62)
    );
    const prevFarX = Math.max(4, prevX - Math.round(farW * 0.14));
    const next2X = Math.min(designW - farW - 4, nextX + nearW - farW + Math.round(farW * 0.14));

    return {
      updatedLayers,
      mainIdx,
      prev: {
        x: prevX,
        y: Math.round(cy - nearH / 2),
        w: nearW,
        h: nearH,
        corner: nearCorner,
        rotateY: 28,
        perspective: 700,
      },
      prevFar: {
        x: prevFarX,
        y: Math.round(cy - farH / 2),
        w: farW,
        h: farH,
        corner: farCorner,
        rotateY: 34,
        perspective: 700,
      },
      next: {
        x: nextX,
        y: Math.round(cy - nearH / 2),
        w: nearW,
        h: nearH,
        corner: nearCorner,
        rotateY: -28,
        perspective: 700,
      },
      next2: {
        x: next2X,
        y: Math.round(cy - farH / 2),
        w: farW,
        h: farH,
        corner: farCorner,
        rotateY: -34,
        perspective: 700,
      },
    };
  };

  const handleAddNextQueueCover = (direction: 'prev' | 'next') => {
    const blocked = getBlockTypeDisabledReasonForView('raster', resolvedTarget.kind);
    if (blocked) {
      showToast(blocked);
      return;
    }

    const MAX_PREV_QUEUE_COVERS = 1;
    const MAX_NEXT_QUEUE_COVERS = 2;
    let prevCount = 0;
    let nextCount = 0;
    let hasNext1 = false;

    for (const l of activeLayers) {
      if (l.type !== 'raster') continue;
      const raw = l.assetFilename?.trim() || '';
      const normalized = raw === '{nextCover2}' ? '{next2Cover}' : raw;
      if (normalized === '{prevCover}') {
        prevCount++;
      } else if (normalized === '{nextCover}' || normalized === '{next2Cover}') {
        nextCount++;
        if (normalized === '{nextCover}') hasNext1 = true;
      }
    }

    if (direction === 'prev' && prevCount >= MAX_PREV_QUEUE_COVERS) {
      showToast('Límite Mochy alcanzado (1/1): solo admite 1 carátula anterior ({prevCover}).');
      return;
    }
    if (direction === 'next' && nextCount >= MAX_NEXT_QUEUE_COVERS) {
      showToast(
        'Límite Mochy alcanzado (2/2): solo admite 2 carátulas siguientes ({nextCover} y {next2Cover}).'
      );
      return;
    }

    const kind: 'prev' | 'next' | 'next2' =
      direction === 'prev' ? 'prev' : hasNext1 ? 'next2' : 'next';
    const maxForDir = direction === 'prev' ? MAX_PREV_QUEUE_COVERS : MAX_NEXT_QUEUE_COVERS;
    const newCount = (direction === 'prev' ? prevCount : nextCount) + 1;

    const ts = Date.now();
    const layout = buildCoverFlowLayout(activeLayers, project.designWidth || 390);
    const geom =
      kind === 'prev' ? layout.prev : kind === 'next2' ? layout.next2 : layout.next;

    const meta =
      kind === 'prev'
        ? {
            name: 'Canción Anterior ({prevCover})',
            opacity: 0.96,
            token: '{prevCover}',
            when: '@hasPrev',
            action: 'previous' as const,
            filters: { ...DEFAULT_FILTERS, dropShadow: true },
            label: 'Canción Anterior ({prevCover})',
          }
        : kind === 'next2'
        ? {
            name: '2.ª Siguiente ({next2Cover})',
            opacity: 0.76,
            token: '{next2Cover}',
            when: '@hasNext',
            action: 'next' as const,
            filters: { ...DEFAULT_FILTERS, blur: 2, dropShadow: true },
            label: '2.ª Siguiente ({next2Cover})',
          }
        : {
            name: 'Siguiente ({nextCover})',
            opacity: 0.96,
            token: '{nextCover}',
            when: '@hasNext',
            action: 'next' as const,
            filters: { ...DEFAULT_FILTERS, dropShadow: true },
            label: 'Siguiente ({nextCover})',
          };

    const singleLayer = createBaseLayer({
      id: `layer-${ts}-cf-${kind}`,
      name: meta.name,
      type: 'raster',
      x: geom.x,
      y: geom.y,
      width: geom.w,
      height: geom.h,
      corner: geom.corner,
      opacity: meta.opacity,
      rotateY: geom.rotateY,
      perspective: geom.perspective,
      assetFilename: meta.token,
      when: meta.when,
      filters: meta.filters,
      props: { coverFit: 'crop', callerType: 'action', action: meta.action },
    });

    applyProjectChange(
      (p) =>
        updateLayersForTarget(p, resolvedTarget, (layers) => {
          const lay = buildCoverFlowLayout(layers, p.designWidth || 390);
          const base = lay.updatedLayers;
          // Ensure 2.ª Siguiente sits behind Siguiente if Siguiente already exists
          const nextCardIdx =
            kind === 'next2'
              ? base.findIndex(
                  (l) => l.type === 'raster' && l.assetFilename?.trim() === '{nextCover}'
                )
              : -1;
          const insertIdx =
            nextCardIdx >= 0
              ? nextCardIdx
              : lay.mainIdx >= 0
              ? lay.mainIdx
              : base.length;
          return [...base.slice(0, insertIdx), singleLayer, ...base.slice(insertIdx)];
        }),
      `Añadir ${meta.name}`
    );
    setSelectedLayerId(singleLayer.id);
    setSelectedLayerIds([singleLayer.id]);
    showToast(
      newCount >= maxForDir
        ? `Carátula añadida (${newCount}/${maxForDir} máx.): ${meta.label}.`
        : `Carátula añadida (${newCount}/${maxForDir}): ${meta.label}. Pulsa Siguiente otra vez para añadir 2.ª Siguiente.`
    );
  };

  const handleAddTouchHitboxForShader = (shaderLayerId: string) => {
    const progBlocked = getBlockTypeDisabledReasonForView('progress', resolvedTarget.kind);
    if (progBlocked) {
      showToast(progBlocked);
      return;
    }
    const shaderLayer = activeLayers.find((l) => l.id === shaderLayerId);
    if (!shaderLayer) return;

    const hitboxLayer = createBaseLayer({
      id: `layer-${Date.now()}-seek-hitbox`,
      name: 'Área táctil Seekbar',
      type: 'progress',
      x: shaderLayer.x,
      y: shaderLayer.y + 8,
      width: shaderLayer.width,
      height: Math.max(36, shaderLayer.height - 16),
      ...(shaderLayer.parentGroupId ? { parentGroupId: shaderLayer.parentGroupId } : {}),
      props: {
        barStyle: 'line',
        color: '#00000000',
        trackColor: '#00000000',
        showTimes: false,
        progressSeek: true,
      },
    });

    applyProjectChange(
      (p) =>
        updateLayersForTarget(p, resolvedTarget, (layers) => {
          const idx = layers.findIndex((l) => l.id === shaderLayerId);
          if (idx >= 0) {
            return [...layers.slice(0, idx + 1), hitboxLayer, ...layers.slice(idx + 1)];
          }
          return [...layers, hitboxLayer];
        }),
      'Añadir área táctil Seekbar'
    );
    setSelectedLayerId(hitboxLayer.id);
    setSelectedLayerIds([hitboxLayer.id]);
    showToast('Área táctil invisible añadida sobre el shader.');
  };

  const handleMergeDown = (id: string) => {
    const idx = activeLayers.findIndex((l) => l.id === id);
    if (idx <= 0) return;
    const top = activeLayers[idx];
    const bottom = activeLayers[idx - 1];
    if (top.type !== 'raster' || bottom.type !== 'raster') {
      showToast('Solo se pueden combinar dos capas de imagen adyacentes.');
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.width = project.designWidth;
    canvas.height = project.designHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const loadImg = (url?: string) =>
      new Promise<HTMLImageElement | null>((res) => {
        if (!url) return res(null);
        const i = new Image();
        i.onload = () => res(i);
        i.onerror = () => res(null);
        i.src = url;
      });

    Promise.all([loadImg(bottom.rasterDataUrl), loadImg(top.rasterDataUrl)]).then(([imgB, imgT]) => {
      if (imgB) {
        ctx.save();
        ctx.globalAlpha = bottom.opacity;
        ctx.drawImage(imgB, bottom.x, bottom.y, bottom.width, bottom.height);
        ctx.restore();
      }
      if (imgT) {
        ctx.save();
        ctx.globalAlpha = top.opacity;
        ctx.globalCompositeOperation = top.blendMode;
        ctx.drawImage(imgT, top.x, top.y, top.width, top.height);
        ctx.restore();
      }
      const merged: LayerNode = {
        ...bottom,
        name: `${bottom.name} + ${top.name}`,
        x: 0,
        y: 0,
        width: project.designWidth,
        height: project.designHeight,
        opacity: 1,
        rasterDataUrl: canvas.toDataURL('image/png'),
      };
      const nextLayers = activeLayers.filter((l) => l.id !== top.id && l.id !== bottom.id);
      nextLayers.splice(idx - 1, 0, merged);
      applyProjectChange(
        (p) => updateLayersForTarget(p, resolvedTarget, () => nextLayers),
        'Combinar capas'
      );
      setSelectedLayerId(merged.id);
      setSelectedLayerIds([merged.id]);
    });
  };

  // File importers (PNG, WebP, JPG, GIF, SVG -> Path/PNG, Fonts, Shaders)
  const importImageFile = async (file: File, dropX?: number, dropY?: number) => {
    const result = await processUploadedMediaFile(file);
    if (!result.ok) {
      showToast(result.error);
      return;
    }

    if (result.kind === 'path') {
      const blocked = getBlockTypeDisabledReasonForView('path', resolvedTarget.kind);
      if (blocked) {
        showToast(blocked);
        return;
      }
      const w = result.width;
      const h = result.height;
      const targetX =
        dropX !== undefined
          ? Math.round(Math.max(0, Math.min(project.designWidth - w, dropX - w / 2)))
          : Math.round((project.designWidth - w) / 2);
      const targetY =
        dropY !== undefined
          ? Math.round(Math.max(0, Math.min(project.designHeight - h, dropY - h / 2)))
          : 220;

      addLayer('path', {
        name: result.baseName,
        x: targetX,
        y: targetY,
        width: w,
        height: h,
        props: {
          svgPathD: result.d,
          viewBox: result.viewBox,
          fillColor: foregroundColor,
        },
      });
      showToast(`SVG ${file.name} convertido a trazado vectorial nativo (path).`);
      return;
    }

    const blocked = getBlockTypeDisabledReasonForView('raster', resolvedTarget.kind);
    if (blocked) {
      showToast(blocked);
      return;
    }

    const scale = Math.min(1, (project.designWidth * 0.78) / Math.max(1, result.width));
    const w = Math.max(24, Math.round(result.width * scale));
    const h = Math.max(24, Math.round(result.height * scale));
    const targetX =
      dropX !== undefined
        ? Math.round(Math.max(-w * 0.4, Math.min(project.designWidth - w * 0.6, dropX - w / 2)))
        : Math.round((project.designWidth - w) / 2);
    const targetY =
      dropY !== undefined
        ? Math.round(Math.max(-h * 0.4, Math.min(project.designHeight - h * 0.6, dropY - h / 2)))
        : 120;

    addLayer('raster', {
      name: result.baseName,
      x: targetX,
      y: targetY,
      width: w,
      height: h,
      rasterDataUrl: result.dataUrl,
      assetFilename: result.assetFilename,
    });

    if (result.overRecommendedSize) {
      showToast(`Importado ${file.name} (aviso: supera 8 MB recomendados por Mochy).`);
    } else if (result.downscaled) {
      showToast(`${file.name} redimensionado a PNG ≤ 1200 px (${result.assetFilename}).`);
    } else {
      showToast(`Recurso ${file.name} añadido como ${result.assetFilename}.`);
    }
  };

  const handleUploadImageLayer = (file: File) => {
    void importImageFile(file);
  };

  const handleDropFiles = async (files: FileList, dropX: number, dropY: number) => {
    const list = Array.from(files);
    for (let i = 0; i < list.length; i++) {
      const file = list[i];
      const ext = file.name.split('.').pop()?.toLowerCase() || '';

      if (['png', 'webp', 'jpg', 'jpeg', 'gif', 'svg', 'webm', 'mp4', 'mov', 'avi'].includes(ext)) {
        await importImageFile(file, dropX + i * 14, dropY + i * 14);
      } else if (ext === 'ttf' || ext === 'otf') {
        if (file.size > MOCHY_LIMITS.MAX_FILE_BYTES) {
          showToast(`La fuente ${file.name} supera el límite de 24 MB.`);
          continue;
        }
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            const base64 = reader.result.split(',')[1] || '';
            applyProjectChange(
              (p) => ({ ...p, fontRegular: { name: file.name, dataBase64: base64 } }),
              `Cargar fuente ${file.name}`
            );
            showToast(`Fuente ${file.name} aplicada al módulo.`);
          }
        };
        reader.readAsDataURL(file);
      } else if (ext === 'agsl' || ext === 'sksl') {
        const blocked = getBlockTypeDisabledReasonForView('shader', resolvedTarget.kind);
        if (blocked) {
          showToast(blocked);
          continue;
        }
        if (file.size > MOCHY_LIMITS.MAX_SHADER_BYTES) {
          showToast(`El shader ${file.name} supera el límite de 64 KB de Mochy.`);
          continue;
        }
        const code = await file.text();
        const safeShaderPath = `shaders/${normalizeSafeAssetSlug(file.name.replace(/\.[^.]+$/, ''), 'shader')}.agsl`;
        addLayer('shader', {
          name: file.name,
          x: Math.max(0, Math.round(dropX - 150)),
          y: Math.max(0, Math.round(dropY - 45)),
          width: 300,
          height: 90,
          props: {
            shaderCode: code,
            shaderFile: safeShaderPath,
          },
        });
        showToast(`Shader ${file.name} añadido como bloque.`);
      } else {
        showToast(
          `Formato "${ext ? '.' + ext : file.name}" no soportado. Usa PNG, WebP, JPG, GIF, SVG, TTF/OTF o AGSL.`
        );
      }
    }
  };

  const applySingleDiagnosticFix = useCallback(
    (p: MochyProject, diag: SanitizerDiagnostic): MochyProject => {
      const clamp = (val: number, min: number, max: number) => Math.max(min, Math.min(max, val));
      switch (diag.fixCode) {
        case 'FORCE_FROSTED':
          return { ...p, look: { ...p.look, bottomBar: 'FROSTED' } };
        case 'CLAMP_RANGES': {
          const nextWithGroups = updateGroupsForTarget(p, resolvedTarget, (grps) =>
            grps.map((g) => ({
              ...g,
              ...(g.gap !== undefined ? { gap: Math.round(clamp(g.gap, 0, 80)) } : {}),
              ...(g.padding !== undefined ? { padding: Math.round(clamp(g.padding, 0, 80)) } : {}),
              ...(g.layoutMode === 'scroll' && g.height !== undefined
                ? { height: Math.round(clamp(g.height, 40, 1200)) }
                : {}),
            }))
          );
          return updateLayersForTarget(nextWithGroups, resolvedTarget, (layers) =>
            layers.map((l) => {
              if (diag.layerId && l.id !== diag.layerId) return l;
              const cornerMax =
                l.type === 'cover' || l.type === 'bottomBar' || l.type === 'raster' ? 80 : 300;
              const blurMax = l.type === 'lyrics' ? 24 : 60;
              return {
                ...l,
                corner: Math.round(clamp(l.corner, 0, cornerMax)),
                filters: {
                  ...l.filters,
                  blur: Math.round(clamp(l.filters.blur, 0, blurMax)),
                  progressiveBlurRadius: Math.round(
                    clamp(l.filters.progressiveBlurRadius, 0, 60)
                  ),
                },
                props: {
                  ...l.props,
                  ...(l.props.layoutPadding !== undefined
                    ? { layoutPadding: Math.round(clamp(l.props.layoutPadding, 0, 80)) }
                    : {}),
                  ...(l.props.layoutGap !== undefined
                    ? { layoutGap: Math.round(clamp(l.props.layoutGap, 0, 80)) }
                    : {}),
                  ...(l.props.gap !== undefined
                    ? { gap: Math.round(clamp(l.props.gap, 0, 40)) }
                    : {}),
                  ...(l.props.bottomBarPadding !== undefined
                    ? { bottomBarPadding: Math.round(clamp(l.props.bottomBarPadding, 0, 32)) }
                    : {}),
                },
              };
            })
          );
        }
        case 'CONVERT_SCROLL_TO_GROUP': {
          if (!diag.layerId) return p;
          const curLayers = getLayersForTarget(p, resolvedTarget);
          const target = curLayers.find((l) => l.id === diag.layerId);
          if (!target) return p;
          const newGrpId = `grp-scroll-${Date.now()}`;
          const scrollGrp: LayerGroup = {
            id: newGrpId,
            name: target.name || 'Scroll Vertical',
            visible: target.visible,
            locked: target.locked,
            collapsed: false,
            opacity: target.opacity ?? 1,
            layoutMode: 'scroll',
            scrollDirection: 'column',
            height: Math.round(clamp(target.height || 220, 40, 1200)),
            gap: Math.round(clamp(target.props.layoutGap ?? 10, 0, 80)),
            ...(target.parentGroupId ? { parentGroupId: target.parentGroupId } : {}),
          };
          const withGrp = updateGroupsForTarget(p, resolvedTarget, (grps) => [scrollGrp, ...grps]);
          return updateLayersForTarget(withGrp, resolvedTarget, (layers) =>
            layers.filter((l) => l.id !== diag.layerId)
          );
        }
        case 'REMOVE_INCOMPATIBLE':
          if (!diag.layerId) return p;
          return updateLayersForTarget(p, resolvedTarget, (layers) =>
            layers.filter((l) => l.id !== diag.layerId)
          );
        case 'RESET_BLEND_MODE':
          if (!diag.layerId) return p;
          return updateLayersForTarget(p, resolvedTarget, (layers) =>
            layers.map((l) => (l.id === diag.layerId ? { ...l, blendMode: 'source-over' } : l))
          );
        case 'CLAMP_WIDTH_360':
          if (!diag.layerId) return p;
          return updateLayersForTarget(p, resolvedTarget, (layers) =>
            layers.map((l) =>
              l.id === diag.layerId ? { ...l, width: Math.min(360, Math.round(l.width)) } : l
            )
          );
        case 'NORMALIZE_FILENAME':
          if (!diag.layerId) return p;
          return updateLayersForTarget(p, resolvedTarget, (layers) =>
            layers.map((l) => {
              if (l.id !== diag.layerId) return l;
              const raw = (l.assetFilename || l.name || 'layer')
                .replace(/^assets\//i, '')
                .replace(/^images\//i, '');
              const stem = raw.replace(/\.[^.]+$/, '');
              const extMatch = raw.match(/\.([^.]+)$/);
              const rawExt = (extMatch?.[1] || 'png').toLowerCase();
              const safeExt = rawExt === 'svg' || !['png', 'webp', 'jpg', 'jpeg', 'gif'].includes(rawExt) ? 'png' : rawExt;
              return {
                ...l,
                assetFilename: `assets/${normalizeSafeAssetSlug(stem, 'layer')}.${safeExt}`,
              };
            })
          );
        case 'STRIP_SVG_XML':
          if (!diag.layerId) return p;
          return updateLayersForTarget(p, resolvedTarget, (layers) =>
            layers.map((l) => {
              if (l.id !== diag.layerId) return l;
              const parsed = sanitizeSvgPathD(l.props.svgPathD);
              return {
                ...l,
                props: {
                  ...l.props,
                  svgPathD: parsed.d,
                  ...(parsed.viewBox && !l.props.viewBox ? { viewBox: parsed.viewBox } : {}),
                },
              };
            })
          );
        case 'FIX_BUTTON_CALLER':
          if (!diag.layerId) return p;
          return updateLayersForTarget(p, resolvedTarget, (layers) =>
            layers.map((l) =>
              l.id === diag.layerId
                ? {
                    ...l,
                    props: {
                      ...l.props,
                      callerType: 'action',
                      action: l.props.action || 'like',
                    },
                  }
                : l
            )
          );
        case 'FIX_WHEN':
          if (!diag.layerId) return p;
          return updateLayersForTarget(p, resolvedTarget, (layers) =>
            layers.map((l) =>
              l.id === diag.layerId
                ? { ...l, when: normalizeMochyWhen(l.when).value }
                : l
            )
          );
        case 'AUTO_SPLIT_OVER_40': {
          const curLayers = getLayersForTarget(p, resolvedTarget);
          const curGroups = getGroupsForTarget(p, resolvedTarget);
          const gMap = new Map(curGroups.map((g) => [g.id, g]));
          const byList = new Map<string, LayerNode[]>();
          for (const l of curLayers) {
            const listId = resolveOwningContainerListId(l.parentGroupId, gMap);
            const bucket = byList.get(listId) || [];
            bucket.push(l);
            byList.set(listId, bucket);
          }

          const newGroups: LayerGroup[] = [];
          const layerParentOverride = new Map<string, string>();
          let changed = false;

          for (const [listId, items] of byList.entries()) {
            if (items.length <= MOCHY_LIMITS.MAX_BLOCKS_PER_LIST) continue;
            const parentGroupId = listId === '__root__' ? undefined : listId;
            let depth = 0;
            let walk = parentGroupId;
            const seen = new Set<string>();
            while (walk && !seen.has(walk)) {
              seen.add(walk);
              const grp = gMap.get(walk);
              if (!grp) break;
              if (grp.layoutMode && grp.layoutMode !== 'group') depth++;
              walk = grp.parentGroupId;
            }
            if (depth >= MOCHY_LIMITS.MAX_GROUP_DEPTH - 1) continue;

            const CHUNK = 35;
            for (let i = 0; i < items.length; i += CHUNK) {
              const slice = items.slice(i, i + CHUNK);
              const chunkIdx = Math.floor(i / CHUNK) + 1;
              const grpId = `grp-split-${Date.now()}-${newGroups.length}-${chunkIdx}`;
              newGroups.push({
                id: grpId,
                name: `Bloque Stack ${chunkIdx}`,
                visible: true,
                locked: false,
                collapsed: false,
                opacity: 1,
                layoutMode: 'stack',
                align: 'center',
                gap: 0,
                ...(parentGroupId ? { parentGroupId } : {}),
              });
              for (const item of slice) {
                layerParentOverride.set(item.id, grpId);
              }
            }
            changed = true;
          }

          if (!changed) return p;
          const withGroups = updateGroupsForTarget(p, resolvedTarget, (grps) => [
            ...newGroups,
            ...grps,
          ]);
          return updateLayersForTarget(withGroups, resolvedTarget, (layers) =>
            layers.map((l) => {
              const nextParent = layerParentOverride.get(l.id);
              return nextParent ? { ...l, parentGroupId: nextParent } : l;
            })
          );
        }
        default:
          return p;
      }
    },
    [getGroupsForTarget, getLayersForTarget, resolvedTarget, updateGroupsForTarget, updateLayersForTarget]
  );

  const handleFixDiagnostic = useCallback(
    (diag: SanitizerDiagnostic) => {
      if (!diag.fixCode) return;
      applyProjectChange(
        (prev) => applySingleDiagnosticFix(prev, diag),
        diag.fixLabel || 'Auto-corregir Parser Mochy'
      );
      if (
        (diag.fixCode === 'REMOVE_INCOMPATIBLE' || diag.fixCode === 'CONVERT_SCROLL_TO_GROUP') &&
        diag.layerId === selectedLayerId
      ) {
        setSelectedLayerId(null);
        setSelectedLayerIds((prev) => prev.filter((id) => id !== diag.layerId));
      }
      showToast(`Corregido: ${diag.fixLabel || diag.code}`);
    },
    [applyProjectChange, applySingleDiagnosticFix, selectedLayerId]
  );

  const handleFixAllDiagnostics = useCallback(() => {
    const fixable = editorAnalysis.globalDiagnostics.filter((d) => Boolean(d.fixCode));
    if (fixable.length === 0) return;
    applyProjectChange((prev) => {
      let curr = prev;
      for (const diag of fixable) {
        curr = applySingleDiagnosticFix(curr, diag);
      }
      return curr;
    }, 'Auto-corregir todos los avisos Mochy');
    showToast(`${fixable.length} ajustes de compatibilidad Mochy aplicados.`);
  }, [applyProjectChange, applySingleDiagnosticFix, editorAnalysis.globalDiagnostics]);

  const isPlayerBottomBarLayer = (l: LayerNode) =>
    l.type === 'bottomBar' ||
    (l.type === 'button' &&
      (l.props.action === 'lyrics' || l.props.action === 'queue') &&
      l.y >= 600);

  const playerBottomBarEnabled = project.layers.some(
    (l) => isPlayerBottomBarLayer(l) && l.visible
  );

  const handleToggleNavBar = () => {
    const nextActive = !project.bar.enabled;
    applyProjectChange(
      (p) => ({ ...p, bar: { ...p.bar, enabled: nextActive } }),
      nextActive ? 'Activar barra de navegación' : 'Desactivar barra de navegación'
    );
  };

  const handleTogglePlayerBottomBar = () => {
    const existing = project.layers.filter(isPlayerBottomBarLayer);
    if (existing.length === 0) {
      addLayer('bottomBar', { props: { bottomBarStyle: 'pills' } });
      return;
    }
    const currentlyVisible = existing.some((l) => l.visible);
    applyProjectChange(
      (p) => ({
        ...p,
        layers: p.layers.map((l) =>
          isPlayerBottomBarLayer(l) ? { ...l, visible: !currentlyVisible } : l
        ),
      }),
      currentlyVisible
        ? 'Desactivar barra inferior del reproductor'
        : 'Activar barra inferior del reproductor'
    );
  };

  const handleTogglePlayerHandle = () => {
    applyProjectChange(
      (p) => ({ ...p, playerHandle: !p.playerHandle }),
      project.playerHandle ? 'Desactivar handle superior' : 'Activar handle superior'
    );
  };

  const handleToggleMenuButton = () => {
    applyProjectChange(
      (p) => ({ ...p, menuSide: p.menuSide === 'hidden' ? 'end' : 'hidden' }),
      project.menuSide === 'hidden' ? 'Mostrar chevron' : 'Ocultar chevron'
    );
  };

  const handleApplyProblemFix = useCallback(
    (fixId: string, issue: ValidationIssue) => {
      if (fixId === 'CLAMP_DESIGN_DIMS') {
        applyProjectChange(
          (p) => ({
            ...p,
            designWidth: Math.max(
              MOCHY_LIMITS.DESIGN_WIDTH_MIN,
              Math.min(MOCHY_LIMITS.DESIGN_WIDTH_MAX, Math.round(p.designWidth || 390))
            ),
            designHeight: Math.max(
              MOCHY_LIMITS.DESIGN_HEIGHT_MIN,
              Math.min(MOCHY_LIMITS.DESIGN_HEIGHT_MAX, Math.round(p.designHeight || 800))
            ),
          }),
          'Ajustar dimensiones del lienzo'
        );
        showToast('Dimensiones del lienzo ajustadas a límites Mochy.');
        return;
      }
      if (fixId === 'FIX_LOOK_ACCENT') {
        applyProjectChange((p) => {
          const raw = (p.look.accentColor || '').trim();
          const six = /^#[0-9a-fA-F]{8}$/.test(raw)
            ? `#${raw.slice(3).toUpperCase()}`
            : /^#[0-9a-fA-F]{6}$/.test(raw)
            ? raw.toUpperCase()
            : '#FF5FD2';
          return { ...p, look: { ...p.look, accentColor: six } };
        }, 'Normalizar look.accentColor a #RRGGBB');
        showToast('look.accentColor normalizado a formato #RRGGBB.');
        return;
      }
      if (fixId === 'MIGRATE_MINI') {
        applyProjectChange((p) => migrateLegacyMiniPlayer(p), 'Migrar miniPlayer a mini');
        showToast('Mini player migrado al formato nativo "mini".');
        return;
      }
      if (fixId === 'ENABLE_LYRICS_PAGE') {
        applyProjectChange(
          (p) => ({
            ...p,
            lyricsPage: { ...(p.lyricsPage || DEFAULT_LYRICS_PAGE()), enabled: true },
          }),
          'Activar exportación de Página Letras'
        );
        showToast('Página Letras activada para exportación.');
        return;
      }
      if (fixId === 'ENABLE_QUEUE_PAGE') {
        applyProjectChange(
          (p) => ({
            ...p,
            queuePage: { ...(p.queuePage || DEFAULT_QUEUE_PAGE()), enabled: true },
          }),
          'Activar exportación de Página Cola'
        );
        showToast('Página Cola activada para exportación.');
        return;
      }
      if (fixId === 'RESET_PERSPECTIVE' && issue.layerId) {
        applyProjectChange(
          (p) => ({
            ...p,
            layers: p.layers.map((l) =>
              l.id === issue.layerId ? { ...l, perspective: 800 } : l
            ),
          }),
          'Restablecer perspectiva no exportable'
        );
        showToast('Perspectiva ajustada al valor estándar de Mochy.');
        return;
      }
      handleFixDiagnostic({
        id: `fix-${issue.code}`,
        layerId: issue.layerId,
        field: issue.field,
        path: issue.target || issue.code,
        severity: issue.severity,
        code: issue.code,
        message: issue.message,
        fixCode: fixId,
        fixLabel: 'Corregir',
      });
    },
    [applyProjectChange, handleFixDiagnostic]
  );

  const handleQuickExportZip = async () => {
    if (blockingErrorCount > 0) {
      setShowExportModal(false);
      openProblemsPanel();
      showToast(`Corrige ${blockingErrorCount} error(es) bloqueante(s) antes de exportar.`);
      return;
    }
    try {
      const { blob, filename } = await exportMochyZip(project, manualManifestJson ?? undefined);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      setShowExportModal(false);
      showToast(`Exportado ${filename}`);
    } catch {
      setShowExportModal(false);
      setWorkspaceTab('export');
    }
  };

  // Studio Keyboard Shortcuts
  useEffect(() => {
    const isTypingTarget = (target: EventTarget | null) => {
      const el = target as HTMLElement | null;
      if (!el) return false;
      const tag = el.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const typing = isTypingTarget(e.target);

      if (e.key === 'Escape') {
        if (mobileSheet !== 'none') {
          setMobileSheet('none');
          return;
        }
        if (showSupportModal) {
          setShowSupportModal(false);
          return;
        }
        if (showShortcutsModal) {
          setShowShortcutsModal(false);
          return;
        }
        if (showExportModal) {
          setShowExportModal(false);
          return;
        }
        if (showBgDrawer) {
          setShowBgDrawer(false);
          return;
        }
        if (typing) {
          (e.target as HTMLElement)?.blur?.();
          return;
        }
        if (activeTool !== 'move') {
          setActiveTool('move');
        } else {
          handleSelectLayer(null);
        }
        return;
      }

      if (typing) return;

      const mod = e.ctrlKey || e.metaKey;

      // Spacebar: hold for temporary Hand pan
      if (e.code === 'Space' && !mod && !e.altKey) {
        if (workspaceTab === 'canvas' && !showExportModal && !showShortcutsModal && !showSupportModal) {
          e.preventDefault();
          if (!e.repeat) setSpacePanning(true);
        }
        return;
      }

      // ? : Toggle keyboard shortcuts reference
      if (e.key === '?' && !mod) {
        e.preventDefault();
        setShowShortcutsModal((v) => !v);
        return;
      }

      // Ctrl/Cmd + S -> Open Export view
      if (mod && e.key.toLowerCase() === 's') {
        e.preventDefault();
        setShowExportModal(false);
        setWorkspaceTab('export');
        return;
      }

      // Undo / Redo (Ctrl+Z undo, Ctrl+Shift+Z / Ctrl+Y redo)
      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }

      // Zoom shortcuts (Ctrl++ / Ctrl+- / Ctrl+0 / Ctrl+1)
      if (mod && (e.key === '+' || e.key === '=' || e.code === 'NumpadAdd')) {
        e.preventDefault();
        setZoom((z) => Math.min(4, Number((z + 0.15).toFixed(2))));
        return;
      }
      if (mod && (e.key === '-' || e.key === '_' || e.code === 'NumpadSubtract')) {
        e.preventDefault();
        setZoom((z) => Math.max(0.25, Number((z - 0.15).toFixed(2))));
        return;
      }
      if (mod && e.code === 'Digit0') {
        e.preventDefault();
        setZoom(0.85);
        return;
      }
      if (mod && e.code === 'Digit1') {
        e.preventDefault();
        setZoom(1.0);
        return;
      }

      // View toggles: Ctrl+' Grid, Ctrl+; Snap
      if (mod && e.code === 'Quote') {
        e.preventDefault();
        setShowGrid((g) => !g);
        return;
      }
      if (mod && e.code === 'Semicolon') {
        e.preventDefault();
        setSnapEnabled((s) => !s);
        return;
      }

      // Ctrl/Cmd + J -> Duplicate Layer
      if (mod && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        if (workspaceTab === 'canvas' && selectedLayerId) {
          handleDuplicateLayer(selectedLayerId);
        }
        return;
      }

      // Ctrl/Cmd + D -> Deselect Layers
      if (mod && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        if (workspaceTab === 'canvas') {
          handleSelectLayer(null);
        }
        return;
      }

      // Ctrl/Cmd + A -> Select All Unlocked Layers
      if (mod && e.key.toLowerCase() === 'a') {
        if (workspaceTab === 'canvas') {
          e.preventDefault();
          const groupMap = new Map(activeGroups.map((g) => [g.id, g]));
          const unlocked = activeLayers.filter(
            (l) => !l.locked && !isLockedByGroupChain(l.parentGroupId, groupMap)
          );
          const pick = unlocked.length > 0 ? unlocked : activeLayers;
          if (pick.length > 0) {
            setSelectedLayerIds(pick.map((l) => l.id));
            setSelectedLayerId(pick[pick.length - 1].id);
          }
        }
        return;
      }

      // Ctrl/Cmd + E -> Merge Down
      if (mod && e.key.toLowerCase() === 'e') {
        if (workspaceTab === 'canvas' && selectedLayerId) {
          e.preventDefault();
          handleMergeDown(selectedLayerId);
        }
        return;
      }

      // Ctrl/Cmd + G / Ctrl/Cmd + Shift + G -> Group / Ungroup
      if (mod && e.key.toLowerCase() === 'g') {
        if (workspaceTab === 'canvas') {
          e.preventDefault();
          if (e.shiftKey) {
            const cur = activeLayers.find((l) => l.id === selectedLayerId);
            const fallbackParent =
              cur?.parentGroupId ||
              activeLayers.find((l) => selectedLayerIds.includes(l.id) && l.parentGroupId)
                ?.parentGroupId;
            if (fallbackParent) handleUngroup(fallbackParent);
          } else {
            handleGroupSelectedLayers();
          }
        }
        return;
      }

      // Ctrl/Cmd + [ / ] (with Shift for Back / Front) -> Arrange Layer Stack
      if (mod && (e.code === 'BracketLeft' || e.code === 'BracketRight')) {
        if (workspaceTab === 'canvas' && selectedLayerId) {
          e.preventDefault();
          if (e.code === 'BracketRight') {
            handleMoveLayer(selectedLayerId, e.shiftKey ? 'front' : 'up');
          } else {
            handleMoveLayer(selectedLayerId, e.shiftKey ? 'back' : 'down');
          }
        }
        return;
      }

      // Ctrl/Cmd + C / V -> Copy & Paste Layer Properties
      if (mod && e.key.toLowerCase() === 'c') {
        if (selectedLayerId && workspaceTab === 'canvas') {
          e.preventDefault();
          handleCopyLayerProps(selectedLayerId);
        }
        return;
      }
      if (mod && e.key.toLowerCase() === 'v') {
        if (selectedLayerId && workspaceTab === 'canvas') {
          e.preventDefault();
          handlePasteLayerProps(selectedLayerId);
        }
        return;
      }

      // Arrow Nudge (1 dp / Shift 10 dp)
      if (
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowRight' ||
        e.key === 'ArrowUp' ||
        e.key === 'ArrowDown'
      ) {
        const ids =
          selectedLayerIds.length > 0
            ? selectedLayerIds
            : selectedLayerId
            ? [selectedLayerId]
            : [];
        if (ids.length === 0 || workspaceTab !== 'canvas') return;
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        const groupMap = new Map(activeGroups.map((g) => [g.id, g]));
        applyProjectChange(
          (prev) =>
            updateLayersForTarget(prev, resolvedTarget, (layers) =>
              layers.map((l) => {
                const lockedByGrp = isLockedByGroupChain(l.parentGroupId, groupMap);
                return ids.includes(l.id) && !l.locked && !lockedByGrp
                  ? { ...l, x: Math.round(l.x + dx), y: Math.round(l.y + dy) }
                  : l;
              })
            ),
          'Mover con flechas'
        );
        return;
      }

      // Fill with Foreground (Alt+Backspace) / Background (Ctrl+Backspace)
      if ((e.key === 'Backspace' || e.key === 'Delete') && e.altKey && !mod) {
        if (selectedLayerIds.length > 0 || selectedLayerId) {
          e.preventDefault();
          handleApplyForegroundColor(foregroundColor, true);
        }
        return;
      }
      if ((e.key === 'Backspace' || e.key === 'Delete') && mod && !e.altKey) {
        if (selectedLayerIds.length > 0 || selectedLayerId) {
          e.preventDefault();
          handleApplyForegroundColor(backgroundColor, true);
        }
        return;
      }

      // Delete / Backspace -> Delete selected layers
      if ((e.key === 'Delete' || e.key === 'Backspace') && !mod && !e.altKey) {
        if (selectedLayerIds.length > 0 || selectedLayerId) {
          e.preventDefault();
          handleDeleteSelectedLayers();
        }
        return;
      }

      if (mod || e.altKey) return;

      // 0-9 -> Set Layer Opacity (1=10% .. 9=90%, 0=100%)
      if (/^Digit[0-9]$/.test(e.code) && workspaceTab === 'canvas') {
        const ids =
          selectedLayerIds.length > 0
            ? selectedLayerIds
            : selectedLayerId
            ? [selectedLayerId]
            : [];
        if (ids.length > 0) {
          const digit = Number(e.code.replace('Digit', ''));
          const nextOpacity = digit === 0 ? 1 : Number((digit * 0.1).toFixed(2));
          const groupMap = new Map(activeGroups.map((g) => [g.id, g]));
          e.preventDefault();
          applyProjectChange(
            (prev) =>
              updateLayersForTarget(prev, resolvedTarget, (layers) =>
                layers.map((l) =>
                  ids.includes(l.id) && !l.locked && !isLockedByGroupChain(l.parentGroupId, groupMap)
                    ? { ...l, opacity: nextOpacity }
                    : l
                )
              ),
            `Opacidad ${Math.round(nextOpacity * 100)}%`
          );
          return;
        }
      }

      // Single-letter Studio Tool & Color shortcuts
      const keyMap: Record<string, ToolId> = {
        v: 'move',
        h: 'hand',
        z: 'zoom',
        i: 'eyedropper',
        c: 'cover',
        u: 'box',
        s: 'shape',
        t: 'text',
        k: 'button',
        a: 'visualizer',
        b: 'blur',
      };
      const lower = e.key.toLowerCase();
      const mapped = keyMap[lower];
      if (mapped) {
        handleSelectTool(mapped);
      } else if (lower === 'x') {
        setForegroundColor(backgroundColor);
        setBackgroundColor(foregroundColor);
      } else if (lower === 'd') {
        setForegroundColor('#FFFFFF');
        setBackgroundColor('#000000');
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setSpacePanning(false);
      }
    };

    const onWindowBlur = () => {
      setSpacePanning(false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
    };
  });

  const selectedLayer = activeLayers.find((l) => l.id === selectedLayerId) || null;
  const selectedGroup = activeGroups.find((g) => g.id === selectedGroupId) || null;
  const selectedLayerIsFlowChild = useMemo(() => {
    if (!selectedLayer) return false;
    const gMap = new Map(activeGroups.map((g) => [g.id, g]));
    return !isLayerFreePositioned(selectedLayer, gMap);
  }, [selectedLayer, activeGroups]);

  const personaTabs: {
    id: WorkspaceTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    included?: boolean;
  }[] = [
    { id: 'canvas', label: t.tabPlayer, icon: Smartphone },
    {
      id: 'miniplayer',
      label: t.tabMini,
      icon: Disc3,
      included: project.mini?.enabled !== false,
    },
    {
      id: 'navbar',
      label: t.tabNavBar,
      icon: PanelBottom,
      included: Boolean(project.bar.enabled),
    },
    {
      id: 'backgrounds',
      label: t.tabBackgrounds,
      icon: Sparkles,
      included: project.includeBackgrounds !== false,
    },
    {
      id: 'menus',
      label: t.tabMenus,
      icon: SlidersHorizontal,
      included: project.includeMenus !== false,
    },
    {
      id: 'transitions',
      label: t.tabTransitions,
      icon: Zap,
      included: Boolean(
        (project.theme?.motion && project.theme.motion !== 'mochy') ||
          (project.theme?.press && project.theme.press !== 'mochy') ||
          project.theme?.screenShaderCode?.trim()
      ),
    },
    {
      id: 'startup',
      label: t.tabStartup,
      icon: Terminal,
      included: Boolean(project.theme?.startup?.enabled),
    },
    { id: 'identity', label: t.tabIdentity, icon: Tag },
    { id: 'shaders', label: t.tabShaders, icon: Code2 },
    { id: 'export', label: t.tabExport, icon: FileArchive },
  ];

  useEffect(() => {
    const el = headerNavRef.current;
    if (!el) {
      setNavOverflow({ left: false, right: false });
      return;
    }
    const update = () => {
      const maxScroll = el.scrollWidth - el.clientWidth;
      setNavOverflow({
        left: el.scrollLeft > 2,
        right: maxScroll - el.scrollLeft > 2,
      });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    el.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      ro.disconnect();
      el.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [language, isMobileViewport, isCompactLandscape, personaTabs.length]);

  useEffect(() => {
    const el = headerNavRef.current;
    if (!el) return;
    const activeBtn = el.querySelector<HTMLButtonElement>('[data-nav-active="true"]');
    if (activeBtn) {
      activeBtn.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
    }
  }, [workspaceTab]);

  return (
    <div className="h-[100dvh] w-full flex flex-col bg-[var(--studio-bg)] text-[var(--studio-text)] overflow-hidden">
      {/* Top Bar: Studio Header + Workspace Switcher */}
      {isMobileViewport ? (
        <header
          className={`shrink-0 bg-[var(--studio-card)] border-b border-[var(--studio-hairline)] safe-px safe-pt flex items-center justify-between gap-2 px-2.5 z-30 ${
            isCompactLandscape ? 'h-10' : 'h-12'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <img
              src="/brand/logo.png"
              alt="Mochy Skin Studio"
              className="w-7 h-7 rounded-[6px] object-contain shrink-0 [image-rendering:pixelated]"
            />
            <span className="text-[13px] font-medium tracking-tight text-[var(--studio-text)] truncate">
              Mochy Skin Studio
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={historyIndex <= 0}
              onClick={handleUndo}
              title={t.undo}
              aria-label={t.undo}
              className="w-9 h-9 rounded-[8px] bg-[var(--studio-card)] border border-[var(--studio-hairline)] text-[var(--studio-text-secondary)] active:bg-[var(--studio-raised)] disabled:opacity-30 flex items-center justify-center shrink-0 transition-colors"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={historyIndex >= history.length - 1}
              onClick={handleRedo}
              title={t.redo}
              aria-label={t.redo}
              className="w-9 h-9 rounded-[8px] bg-[var(--studio-card)] border border-[var(--studio-hairline)] text-[var(--studio-text-secondary)] active:bg-[var(--studio-raised)] disabled:opacity-30 flex items-center justify-center shrink-0 transition-colors"
            >
              <Redo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileSheet('none');
                setShowExportModal(false);
                setWorkspaceTab('export');
              }}
              title={t.exportZip}
              aria-label={t.exportZip}
              className="h-9 px-3 rounded-[6px] bg-[var(--studio-primary-bg)] active:bg-[var(--studio-primary-hover)] text-[var(--studio-primary-fg)] font-semibold text-xs flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <FileArchive className="w-3.5 h-3.5 shrink-0" />
              <span>{t.zipShort}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileSheet((cur) => (cur === 'more' ? 'none' : 'more'));
              }}
              title="Más"
              aria-label="Más"
              className={`w-9 h-9 rounded-[8px] border flex items-center justify-center shrink-0 transition-colors ${
                mobileSheet === 'more'
                  ? 'bg-[var(--studio-raised)] border-[var(--studio-hairline-strong)] text-[var(--studio-text)]'
                  : 'bg-[var(--studio-card)] border-[var(--studio-hairline)] text-[var(--studio-text-secondary)] active:bg-[var(--studio-raised)]'
              }`}
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>
          </div>
        </header>
      ) : (
      <header
        className={`shrink-0 bg-[var(--studio-card)] border-b border-[var(--studio-hairline)] z-30 safe-px sm:px-3 safe-pt flex items-center justify-between gap-2 flex-nowrap ${
          isCompactLandscape ? 'h-11 py-1' : 'h-12'
        }`}
      >
        {/* Left: Brand */}
        <div className="flex items-center gap-2 shrink-0">
          <img
            src="/brand/logo.png"
            alt="Mochy Skin Studio"
            className="w-6 h-6 rounded-[6px] object-contain shrink-0 [image-rendering:pixelated]"
          />
          {!isCompactLandscape && (
            <span className="hidden min-[1400px]:block text-[13px] font-medium tracking-tight text-[var(--studio-text)] whitespace-nowrap">
              Mochy Skin Studio
            </span>
          )}
        </div>

        {/* Center: Single-row Workspace Category Navigation with graceful overflow arrows */}
        <div className="relative flex-1 min-w-0 flex items-center justify-center">
          <div className="relative max-w-full flex items-center bg-[var(--studio-card)] p-0.5 rounded-[10px] border border-[var(--studio-hairline)] overflow-hidden">
            {navOverflow.left && (
              <button
                type="button"
                aria-label="Scroll left"
                onClick={() => headerNavRef.current?.scrollBy({ left: -180, behavior: 'smooth' })}
                className="absolute left-0 top-0 bottom-0 z-10 w-7 flex items-center justify-start pl-1 bg-gradient-to-r from-[var(--studio-card)] via-[var(--studio-card)]/95 to-transparent text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
            )}
            <nav
              ref={headerNavRef}
              aria-label="Entornos de trabajo"
              className="flex items-center gap-0.5 overflow-x-auto no-scrollbar studio-scroll-area"
            >
              {personaTabs.map((item) => {
                const Icon = item.icon;
                const active = workspaceTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-nav-active={active ? 'true' : undefined}
                    onClick={() => setWorkspaceTab(item.id)}
                    title={
                      item.included === false
                        ? `${item.label} (${t.excludedFromZip})`
                        : item.label
                    }
                    className={`h-8 flex items-center gap-1.5 px-2.5 min-[1281px]:px-3 rounded-[8px] text-[12px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[var(--studio-accent)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
                        : item.included === false
                        ? 'text-[var(--studio-text-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-raised)]/60'
                        : 'text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-raised)]/60'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-white' : 'text-[var(--studio-text-muted)]'}`} />
                    <span>{item.label}</span>
                    {item.included !== undefined && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                          item.included
                            ? active
                              ? 'bg-[#7ee2b8]'
                              : 'bg-[#2d9d78]'
                            : active
                            ? 'bg-white/40'
                            : 'bg-[var(--studio-hairline-strong)]'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </nav>
            {navOverflow.right && (
              <button
                type="button"
                aria-label="Scroll right"
                onClick={() => headerNavRef.current?.scrollBy({ left: 180, behavior: 'smooth' })}
                className="absolute right-0 top-0 bottom-0 z-10 w-7 flex items-center justify-end pr-1 bg-gradient-to-l from-[var(--studio-card)] via-[var(--studio-card)]/95 to-transparent text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] transition-colors"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Right: Uniform h-8 Action & Utility Controls */}
        <div className="shrink-0 flex items-center gap-1.5">
          {!isCompactLandscape && (
            <>
              <button
                type="button"
                onClick={() => {
                  const p = PRESET_PROJECTS.blankCanvas();
                  setProject(p);
                  setManualManifestJson(null);
                  setSimSettings({});
                  commitHistory(p, 'Nuevo Lienzo Base');
                  selectCanvasTarget({ kind: 'player' }, p);
                  setWorkspaceTab('canvas');
                  showToast('Lienzo base limpio listo (Ctrl+Z para deshacer)');
                }}
                title="Nuevo proyecto · Comenzar un lienzo base limpio"
                aria-label="Nuevo lienzo"
                className="h-8 shrink-0 flex items-center gap-1.5 px-2.5 rounded-[8px] border text-[12px] font-medium transition-colors whitespace-nowrap bg-[#2d9d78]/20 hover:bg-[#2d9d78]/32 border-[#2d9d78]/50 text-[#d4f5e9] hover:text-white"
              >
                <FilePlus2 className="w-3.5 h-3.5 text-[#5fd3a7] shrink-0" />
                <span className="hidden min-[1281px]:inline">Nuevo lienzo</span>
              </button>

              <div className="h-8 flex items-center bg-transparent border border-[var(--studio-hairline)] rounded-[8px] overflow-hidden shrink-0">
                <button
                  type="button"
                  disabled={historyIndex <= 0}
                  onClick={handleUndo}
                  title={`${t.undo} (Ctrl+Z)`}
                  aria-label={t.undo}
                  className="w-8 h-full flex items-center justify-center hover:bg-[var(--studio-raised)] text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] disabled:opacity-30 transition-colors"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                </button>
                <div className="w-px h-4 bg-[var(--studio-hairline)]" />
                <button
                  type="button"
                  disabled={historyIndex >= history.length - 1}
                  onClick={handleRedo}
                  title={`${t.redo} (Ctrl+Y)`}
                  aria-label={t.redo}
                  className="w-8 h-full flex items-center justify-center hover:bg-[var(--studio-raised)] text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] disabled:opacity-30 transition-colors"
                >
                  <Redo2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </>
          )}

          {blockingErrorCount > 0 && (
            <button
              type="button"
              onClick={openProblemsPanel}
              title="Ver lista de errores que bloquean la exportación"
              className="h-8 px-2.5 rounded-[8px] bg-[#e5484d]/15 hover:bg-[#e5484d]/25 border border-[#e5484d]/35 text-[#b91c1c] dark:text-[#f2a3a6] font-medium text-[12px] flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors tabular-nums"
            >
              <AlertCircle className="w-3.5 h-3.5 text-[#e5484d]" />
              <span>{blockingErrorCount}</span>
            </button>
          )}

          <div className="hidden sm:block h-4 w-px bg-[var(--studio-hairline)] shrink-0 mx-0.5" />

          <LanguageSelector />

          <button
            type="button"
            onClick={() => setShowShortcutsModal(true)}
            title={`${t.shortcuts} (?)`}
            aria-label={t.shortcuts}
            className="hidden min-[1281px]:flex h-8 w-8 rounded-[8px] bg-transparent hover:bg-[var(--studio-raised)] border border-[var(--studio-hairline)] text-[var(--studio-text-muted)] hover:text-[var(--studio-text)] items-center justify-center shrink-0 transition-colors"
          >
            <Keyboard className="w-3.5 h-3.5" />
          </button>

          <a
            href="https://github.com/Gh0zd/Mochy-Skin-Studio"
            target="_blank"
            rel="noopener noreferrer"
            title="GitHub — Gh0zd/Mochy-Skin-Studio"
            aria-label="GitHub"
            className="hidden min-[900px]:flex h-8 w-8 rounded-[8px] bg-transparent hover:bg-[var(--studio-raised)] border border-[var(--studio-hairline)] text-[var(--studio-text-muted)] hover:text-[var(--studio-text)] items-center justify-center shrink-0 transition-colors"
          >
            <svg
              viewBox="0 0 24 24"
              fill="currentColor"
              className="w-3.5 h-3.5"
              aria-hidden="true"
            >
              <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
            </svg>
          </a>

          <button
            type="button"
            onClick={() => setShowSupportModal(true)}
            title="Gracias"
            aria-label="Gracias"
            className="flex h-8 px-2.5 rounded-[6px] bg-[var(--studio-card)] hover:bg-[#3e3226] border border-[var(--studio-hairline-strong)]/80 hover:border-[#f59e0b]/55 text-[#f3d49b] hover:text-[#ffe6b3] hover:shadow-[0_0_12px_rgba(245,158,11,0.22)] items-center gap-1.5 whitespace-nowrap shrink-0 transition-all active:scale-[0.98]"
          >
            <img src="/brand/taco.svg" alt="" className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden min-[1680px]:inline text-[12px] font-medium">Gracias</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setShowExportModal(false);
              setWorkspaceTab('export');
            }}
            title={
              blockingErrorCount > 0
                ? `${t.problems}: ${blockingErrorCount}`
                : `${t.exportZip} (Ctrl+S)`
            }
            className="h-8 px-3 rounded-[6px] bg-[var(--studio-primary-bg)] hover:bg-[var(--studio-primary-hover)] text-[var(--studio-primary-fg)] font-semibold text-[12px] flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors active:scale-[0.98]"
          >
            <FileArchive className="w-3.5 h-3.5" />
            <span className="hidden min-[1281px]:inline">{t.exportZip}</span>
            <span className="min-[1281px]:hidden">{t.zipShort}</span>
          </button>
        </div>
      </header>
      )}

      {/* Legacy MiniPlayer Migration Notice */}
      {project.legacyMiniMigrationWarnings && project.legacyMiniMigrationWarnings.length > 0 && (
        <div className="shrink-0 bg-[var(--studio-card)] border-b border-[var(--studio-hairline)] px-4 py-2 flex items-center justify-between gap-3 text-[12px] text-[var(--studio-text-secondary)]">
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="w-3.5 h-3.5 text-[#e5a93c] shrink-0" />
            <span className="truncate">
              <strong className="font-medium text-[var(--studio-text)]">Mini player migrado a clave raíz &quot;mini&quot;:</strong>{' '}
              {project.legacyMiniMigrationWarnings.join(' · ')}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setWorkspaceTab('miniplayer')}
              className="px-2.5 py-1 rounded-[6px] bg-[var(--studio-raised)] hover:bg-[var(--studio-hover)] border border-[var(--studio-hairline)] text-[var(--studio-text)] text-[11px] font-medium transition-colors"
            >
              {t.reviewMiniPlayer}
            </button>
            <button
              type="button"
              onClick={() =>
                applyProjectChange(
                  (p) => ({ ...p, legacyMiniMigrationWarnings: undefined }),
                  undefined,
                  true
                )
              }
              aria-label="Descartar aviso de migración"
              className="p-1 rounded-[6px] hover:bg-[var(--studio-raised)] text-[var(--studio-text-muted)] hover:text-[var(--studio-text)] transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Optional Toast Notice */}
      {notice && (
        <div className="fixed bottom-14 left-1/2 -translate-x-1/2 z-50 px-3.5 py-2 rounded-[10px] bg-[var(--studio-card)] border border-[var(--studio-hairline-strong)] text-[12px] text-[var(--studio-text)] shadow-[0_12px_32px_rgba(0,0,0,0.5)]">
          {notice}
        </div>
      )}

      {/* Main Workspace */}
      {workspaceTab === 'canvas' && (
        <div className="flex-1 flex flex-col min-h-0">
          {!isMobileViewport && (
          <ToolOptionsBar
            activeTool={activeTool}
            selectedLayer={selectedLayer}
            selectedLayerIds={selectedLayerIds}
            onAlignLayers={handleAlignLayers}
            onUpdateLayer={updateLayer}
            snapEnabled={snapEnabled}
            onToggleSnap={() => setSnapEnabled((s) => !s)}
            showGrid={showGrid}
            onToggleGrid={() => setShowGrid((g) => !g)}
            zoom={zoom}
            onChangeZoom={setZoom}
            onFitZoom={() => {
              setMobileStudioPane('canvas');
              setFitZoomSignal((n) => n + 1);
            }}
            backgroundSummary={
              activeBackgrounds.length > 1
                ? `${activeBackgrounds[0]?.type || 'ambient'} +${activeBackgrounds.length - 1}`
                : activeBackgrounds[0]?.type || 'ambient'
            }
            showBgDrawer={showBgDrawer}
            onToggleBgDrawer={() => setShowBgDrawer((v) => !v)}
            foregroundColor={foregroundColor}
            hasSelection={Boolean(selectedLayerId) || selectedLayerIds.length > 0}
            onApplyForegroundColor={() => handleApplyForegroundColor()}
            designWidth={project.designWidth}
            designHeight={project.designHeight}
            isFlowChild={selectedLayerIsFlowChild}
            project={project}
            onUpdateProject={(patch, historyLabel) =>
              applyProjectChange((prev) => ({ ...prev, ...patch }), historyLabel)
            }
            hoveredFontCssFamily={hoveredFontCssFamily}
            onHoverFontChange={setHoveredFontCssFamily}
          />
          )}

          {/* Target Page Selector Bar */}
          <div className="shrink-0 bg-[var(--studio-card-soft)] border-b border-[var(--studio-hairline)] safe-px sm:px-3 py-1.5 lg:py-0 lg:h-9 flex flex-col sm:flex-row sm:flex-wrap lg:flex-nowrap items-stretch sm:items-center justify-between gap-1.5 sm:gap-x-3 sm:gap-y-1.5 text-[12px] lg:overflow-x-auto lg:no-scrollbar studio-scroll-area">
            <div className="flex items-center gap-1.5 shrink-0 max-w-full overflow-x-auto no-scrollbar studio-scroll-area">
              <span className="hidden sm:inline text-[var(--studio-text-muted)] mr-0.5 shrink-0 text-[11px]">Editando vista</span>
              <div className="flex items-center gap-0.5 shrink-0 bg-[#262626] border border-[#3C3C3C] p-0.5 rounded-[6px]">
                <button
                  type="button"
                  onClick={() => selectCanvasTarget({ kind: 'player' })}
                  className={`shrink-0 px-2.5 py-1 sm:py-0.5 rounded-[6px] font-medium whitespace-nowrap transition-colors flex items-center gap-1.5 text-[11.5px] ${
                    resolvedTarget.kind === 'player'
                      ? 'bg-[var(--studio-accent)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
                      : 'text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-raised)]/60'
                  }`}
                >
                  <Smartphone className="w-3 h-3 shrink-0" />
                  <span>Reproductor</span>
                </button>
                <button
                  type="button"
                  onClick={() => selectCanvasTarget({ kind: 'lyricsPage' })}
                  className={`shrink-0 px-2.5 py-1 sm:py-0.5 rounded-[6px] font-medium whitespace-nowrap transition-colors flex items-center gap-1.5 text-[11.5px] ${
                    resolvedTarget.kind === 'lyricsPage'
                      ? 'bg-[var(--studio-accent)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
                      : 'text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-raised)]/60'
                  }`}
                >
                  <MessageSquareQuote className="w-3 h-3 shrink-0" />
                  <span>Página Letras</span>
                  <span
                    className={`w-1.5 h-1.5 shrink-0 rounded-full ${
                      project.lyricsPage?.enabled
                        ? resolvedTarget.kind === 'lyricsPage'
                          ? 'bg-[#7ee2b8]'
                          : 'bg-[#2d9d78]'
                        : resolvedTarget.kind === 'lyricsPage'
                        ? 'bg-white/40'
                        : 'bg-[var(--studio-hairline-strong)]'
                    }`}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => selectCanvasTarget({ kind: 'queuePage' })}
                  className={`shrink-0 px-2.5 py-1 sm:py-0.5 rounded-[6px] font-medium whitespace-nowrap transition-colors flex items-center gap-1.5 text-[11.5px] ${
                    resolvedTarget.kind === 'queuePage'
                      ? 'bg-[var(--studio-accent)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
                      : 'text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-raised)]/60'
                  }`}
                >
                  <ListMusic className="w-3 h-3 shrink-0" />
                  <span>Página Cola</span>
                  <span
                    className={`w-1.5 h-1.5 shrink-0 rounded-full ${
                      project.queuePage?.enabled
                        ? resolvedTarget.kind === 'queuePage'
                          ? 'bg-[#7ee2b8]'
                          : 'bg-[#2d9d78]'
                        : resolvedTarget.kind === 'queuePage'
                        ? 'bg-white/40'
                        : 'bg-[var(--studio-hairline-strong)]'
                    }`}
                  />
                </button>
              </div>

              {project.importedPlayers && project.importedPlayers.length > 1 && (
                <div className="flex items-center gap-1.5 ml-2 pl-2 border-l border-[var(--studio-hairline)] shrink-0">
                  <span className="text-[var(--studio-text-muted)] shrink-0 text-[11px]">
                    Reproductores ({project.importedPlayers.length})
                  </span>
                  <div className="flex items-center gap-0.5 bg-[var(--studio-card)] border border-[var(--studio-hairline)] p-0.5 rounded-[8px]">
                    {project.importedPlayers.map((pl, idx) => {
                      const active = (project.activeImportedPlayerIndex ?? 0) === idx && resolvedTarget.kind === 'player';
                      return (
                        <button
                          key={`${pl.id || pl.name}-${idx}`}
                          type="button"
                          onClick={() => handleSwitchImportedPlayer(idx)}
                          className={`shrink-0 px-2 py-1 sm:py-0.5 rounded-[6px] font-medium whitespace-nowrap transition-colors text-[11.5px] ${
                            active
                              ? 'bg-[var(--studio-accent)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
                              : 'text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-raised)]/60'
                          }`}
                        >
                          {pl.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {(resolvedTarget.kind === 'lyricsPage' || resolvedTarget.kind === 'queuePage') && (() => {
              const key = resolvedTarget.kind === 'lyricsPage' ? 'lyricsPage' : 'queuePage';
              const cur =
                project[key] ||
                (key === 'lyricsPage' ? DEFAULT_LYRICS_PAGE() : DEFAULT_QUEUE_PAGE());
              return (
                <div className="flex flex-wrap sm:flex-nowrap items-center justify-between sm:justify-end gap-x-2.5 gap-y-1.5 border-t border-[var(--studio-hairline)] pt-1.5 sm:border-t-0 sm:pt-0 shrink-0 text-[11px] text-[var(--studio-text)]">
                  <div className="flex items-center gap-2.5 shrink-0">
                    <IncludeModuleToggle
                      compact
                      checked={cur.enabled}
                      checkedLabel={`Incluir ${key === 'lyricsPage' ? 'Letras' : 'Cola'}`}
                      uncheckedLabel={`Omitir ${key === 'lyricsPage' ? 'Letras' : 'Cola'}`}
                      onChange={(enabled) => {
                        if (enabled) setDisabledPagePrompt(null);
                        applyProjectChange(
                          (p) => ({
                            ...p,
                            [key]: { ...cur, enabled },
                          }),
                          enabled ? `Activar ${key}` : `Desactivar ${key}`
                        );
                      }}
                    />
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 sm:order-last">
                    <span className="text-[var(--studio-text-muted)]">Dim</span>
                    <RangeNumberInput
                      compact
                      min={0}
                      max={0.9}
                      step={0.05}
                      value={cur.dim}
                      inputWidthClass="w-12"
                      onChange={(val) =>
                        applyProjectChange(
                          (p) => ({
                            ...p,
                            [key]: { ...cur, dim: val },
                          }),
                          `Dim ${key}`
                        )
                      }
                    />
                  </div>
                  {!cur.enabled && cur.layers.length > 0 && (
                    <span className="w-full sm:w-auto px-1.5 py-0.5 rounded-[6px] bg-amber-500/20 border border-amber-400/50 text-amber-800 dark:text-amber-200 text-[10px] font-medium leading-tight text-center sm:text-left whitespace-normal sm:whitespace-nowrap">
                      Solo Reproductor (página excluida)
                    </span>
                  )}
                </div>
              );
            })()}
          </div>

          {disabledPagePrompt &&
            resolvedTarget.kind === disabledPagePrompt &&
            !project[disabledPagePrompt]?.enabled && (
              <div className="shrink-0 bg-amber-500/15 border-b border-amber-400/40 safe-px sm:px-3 py-1.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 sm:gap-3 text-[11px] text-amber-900 dark:text-amber-100">
                <div className="flex items-start sm:items-center gap-2 min-w-0">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5 sm:mt-0" />
                  <span className="leading-snug sm:truncate">
                    Añadiste una capa en{' '}
                    <strong>{disabledPagePrompt === 'lyricsPage' ? 'Página Letras' : 'Página Cola'}</strong>,
                    pero está desactivada y <strong>NO se exportará</strong> al ZIP hasta activarla.
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0 ml-auto sm:ml-0">
                  <button
                    type="button"
                    onClick={() => {
                      const key = disabledPagePrompt;
                      const cur =
                        project[key] ||
                        (key === 'lyricsPage' ? DEFAULT_LYRICS_PAGE() : DEFAULT_QUEUE_PAGE());
                      applyProjectChange(
                        (p) => ({ ...p, [key]: { ...cur, enabled: true } }),
                        `Activar ${key}`
                      );
                      setDisabledPagePrompt(null);
                    }}
                    className="px-2.5 py-1 sm:py-0.5 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-[10px] whitespace-nowrap"
                  >
                    Activar player.{disabledPagePrompt} ahora
                  </button>
                  <button
                    type="button"
                    onClick={() => setDisabledPagePrompt(null)}
                    className="p-1 sm:p-0.5 rounded hover:bg-[var(--studio-raised)] text-amber-800 dark:text-amber-200"
                    title="Cerrar aviso"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

          <div className="flex-1 flex flex-col md:flex-row min-h-0 relative">
            {!isMobileViewport && (
              <ToolDock
                activeTool={activeTool}
                onSelectTool={handleSelectTool}
                viewKind={resolvedTarget.kind}
                foregroundColor={foregroundColor}
                backgroundColor={backgroundColor}
                onChangeColor={setForegroundColor}
                onChangeBackgroundColor={setBackgroundColor}
                onSwapColors={() => {
                  setForegroundColor(backgroundColor);
                  setBackgroundColor(foregroundColor);
                }}
                onResetColors={() => {
                  setForegroundColor('#FFFFFF');
                  setBackgroundColor('#000000');
                }}
                onApplyColorToSelection={handleApplyForegroundColor}
                hasSelection={Boolean(selectedLayerId) || selectedLayerIds.length > 0}
                onUploadImage={handleUploadImageLayer}
                onAddQuickButton={handleAddQuickButton}
              />
            )}

            {showBgDrawer && (
              <>
                <div
                  aria-hidden="true"
                  onClick={() => setShowBgDrawer(false)}
                  className="hidden md:block min-[1281px]:hidden absolute inset-y-0 right-0 left-12 [@media(pointer:coarse)]:left-[52px] z-[25] bg-black/35"
                />
                <div className="absolute inset-y-0 left-0 md:left-12 [@media(pointer:coarse)]:md:left-[52px] z-30 w-full sm:w-80 max-w-[85vw] min-[1281px]:static min-[1281px]:left-auto min-[1281px]:w-88 shrink-0 bg-[var(--studio-deep)] border-r border-[var(--studio-hairline)] flex flex-col min-h-0 min-[1281px]:z-20 shadow-[var(--studio-shadow-pop)] min-[1281px]:shadow-none">
                <div className="px-3.5 py-2.5 border-b border-[var(--studio-hairline)] bg-[var(--studio-bg)] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-3.5 h-3.5 text-[var(--studio-text-muted)]" />
                    <span className="text-[12px] font-medium text-[var(--studio-text)]">
                      Fondo Animado {activePageLabel ? `(${activePageLabel})` : '(vista en vivo)'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowBgDrawer(false)}
                    className="p-1 rounded-[6px] hover:bg-[var(--studio-raised)] text-[var(--studio-text-muted)] hover:text-[var(--studio-text)] transition-colors"
                    title="Cerrar panel de fondo"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto p-3.5">
                  <BackgroundStudioPanel
                    project={{
                      ...project,
                      backgrounds: activeBackgrounds,
                      playerDim: activeDim,
                    }}
                    onChangeProject={(patch, label) =>
                      applyProjectChange((p) => {
                        if (resolvedTarget.kind === 'lyricsPage') {
                          const cur = p.lyricsPage || DEFAULT_LYRICS_PAGE();
                          return {
                            ...p,
                            lyricsPage: {
                              ...cur,
                              ...(patch.backgrounds !== undefined
                                ? { background: patch.backgrounds }
                                : {}),
                              ...(patch.playerDim !== undefined ? { dim: patch.playerDim } : {}),
                            },
                          };
                        }
                        if (resolvedTarget.kind === 'queuePage') {
                          const cur = p.queuePage || DEFAULT_QUEUE_PAGE();
                          return {
                            ...p,
                            queuePage: {
                              ...cur,
                              ...(patch.backgrounds !== undefined
                                ? { background: patch.backgrounds }
                                : {}),
                              ...(patch.playerDim !== undefined ? { dim: patch.playerDim } : {}),
                            },
                          };
                        }
                        if (resolvedTarget.kind === 'sheet') {
                          return {
                            ...p,
                            customSheets: (p.customSheets || []).map((sh) =>
                              sh.id === resolvedTarget.sheetId
                                ? {
                                    ...sh,
                                    ...(patch.backgrounds !== undefined
                                      ? { background: patch.backgrounds }
                                      : {}),
                                    ...(patch.playerDim !== undefined
                                      ? { dim: patch.playerDim }
                                      : {}),
                                  }
                                : sh
                            ),
                          };
                        }
                        return { ...p, ...patch };
                      }, label)
                    }
                    onOpenShadersTab={() => {
                      setShowBgDrawer(false);
                      setHoveredBgPreview(null);
                      setWorkspaceTab('shaders');
                    }}
                    onPreviewBackgrounds={setHoveredBgPreview}
                    compact
                  />
                </div>
              </div>
              </>
            )}

            <div className="flex-1 flex flex-col min-w-0 min-h-0">
              <CanvasStage
                project={project}
                layers={activeLayers}
                groups={activeGroups}
                backgrounds={hoveredBgPreview?.backgrounds ?? activeBackgrounds}
                pageDim={hoveredBgPreview?.playerDim ?? activeDim}
                canvasTargetKind={resolvedTarget.kind}
                activeSheetMeta={activeSheetMeta}
                pageLabel={activePageLabel}
                simSettings={effectiveSimSettings}
                activeTool={activeTool}
                selectedLayerId={selectedLayerId}
                selectedLayerIds={selectedLayerIds}
                onSelectLayer={handleSelectLayer}
                onUpdateLayer={updateLayer}
                onCommitLayerHistory={commitCurrentLayerHistory}
                onCreateLayerFromTool={(t, x, y, w, h) => {
                  const blocked = getBlockTypeDisabledReasonForView(t, resolvedTarget.kind);
                  if (blocked) {
                    showToast(blocked);
                    setActiveTool('move');
                    return undefined;
                  }
                  const created = addLayer(t, { x, y, width: w, height: h });
                  if (t !== 'raster') setActiveTool('move');
                  return created;
                }}
                onSampleColor={(hex) => {
                  setForegroundColor(hex);
                  showToast(`Color muestreado: ${hex}`);
                }}
                zoom={zoom}
                onChangeZoom={setZoom}
                snapEnabled={snapEnabled}
                showGrid={showGrid}
                isPlaying={isPlaying}
                onTogglePlay={() => setIsPlaying((p) => !p)}
                isLiked={isLiked}
                onToggleLike={() => setIsLiked((l) => !l)}
                isShuffle={isShuffle}
                onToggleShuffle={() => setIsShuffle((s) => !s)}
                isRepeat={isRepeat}
                onToggleRepeat={() => setIsRepeat((r) => !r)}
                isDarkTheme={isDarkTheme}
                devicePreset={devicePreset}
                analysis={editorAnalysis}
                hasLyrics={hasLyrics}
                isLandscape={isLandscape}
                androidPreviewVersion={androidPreviewVersion}
                simTime={simTime}
                simTrack={simTrack}
                audioEnergy={audioEnergy}
                spectrumBins={spectrumBins}
                onSeek={handleSeekSim}
                onNextTrack={handleNextTrackSim}
                onPrevTrack={handlePrevTrackSim}
                tracks={simTracks}
                activeTrackIndex={effectiveTrackIdx}
                onSelectTrackIndex={(idx) => switchSimulatorTrack(idx, { pushHistory: true })}
                onSelectPrevHeard={() => handleSelectPrevHeard(0)}
                liveMode={liveMode}
                showNavBarOverlay={false}
                onDropFiles={handleDropFiles}
                spacePanning={spacePanning}
                testButtonAnimToken={testButtonAnimToken}
                testSongTransitionToken={testSongTransitionToken}
                overrideFontFamily={hoveredFontCssFamily}
                fitZoomSignal={fitZoomSignal}
                onDuplicateLayer={handleDuplicateLayer}
                onDeleteLayer={handleDeleteLayer}
                onMoveLayerOrder={handleMoveLayer}
                onAlignLayer={(mode) => handleAlignLayers(mode)}
                onCopyLayerProps={handleCopyLayerProps}
                onPasteLayerProps={handlePasteLayerProps}
                hasCopiedProps={Boolean(copiedLayerProps)}
                onEditLayer={() => {
                  setMobileSheetHeight('half');
                  setMobileSheet('inspector');
                }}
                onActivateMoveTool={() => setActiveTool('move')}
                isMobileViewport={isMobileViewport}
                openContextMenuToken={openContextMenuToken}
              />

              {isMobileViewport && (
                <div className="shrink-0 bg-[var(--studio-card-soft)] border-t border-[var(--studio-hairline)] px-2 py-1.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar select-none">
                  {selectedLayer ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setMobileSheetHeight('half');
                          setMobileSheet('inspector');
                        }}
                        className="h-9 px-2.5 rounded-lg bg-[var(--studio-accent)] active:bg-[#1E6FD4] text-white text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap shrink-0"
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        <span>Editar</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setMobileNudgeStep((s) => (s === 1 ? 5 : 1))}
                        className="h-9 px-2 rounded-lg bg-[var(--studio-deep)] border border-[var(--studio-hairline)] text-[#B8D7FF] font-mono text-[10px] font-semibold shrink-0"
                        title="Paso de movimiento (dp)"
                      >
                        ±{mobileNudgeStep}
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={selectedLayer.locked}
                          onClick={() =>
                            updateLayer(selectedLayer.id, { x: selectedLayer.x - mobileNudgeStep })
                          }
                          aria-label="Mover izquierda"
                          className="w-9 h-9 rounded-lg bg-[var(--studio-card)] border border-[var(--studio-hairline)] text-[var(--studio-text)] disabled:opacity-35 flex items-center justify-center"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          disabled={selectedLayer.locked}
                          onClick={() =>
                            updateLayer(selectedLayer.id, { y: selectedLayer.y - mobileNudgeStep })
                          }
                          aria-label="Mover arriba"
                          className="w-9 h-9 rounded-lg bg-[var(--studio-card)] border border-[var(--studio-hairline)] text-[var(--studio-text)] disabled:opacity-35 flex items-center justify-center"
                        >
                          <ChevronUp className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          disabled={selectedLayer.locked}
                          onClick={() =>
                            updateLayer(selectedLayer.id, { y: selectedLayer.y + mobileNudgeStep })
                          }
                          aria-label="Mover abajo"
                          className="w-9 h-9 rounded-lg bg-[var(--studio-card)] border border-[var(--studio-hairline)] text-[var(--studio-text)] disabled:opacity-35 flex items-center justify-center"
                        >
                          <ChevronDown className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          disabled={selectedLayer.locked}
                          onClick={() =>
                            updateLayer(selectedLayer.id, { x: selectedLayer.x + mobileNudgeStep })
                          }
                          aria-label="Mover derecha"
                          className="w-9 h-9 rounded-lg bg-[var(--studio-card)] border border-[var(--studio-hairline)] text-[var(--studio-text)] disabled:opacity-35 flex items-center justify-center"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleAlignLayers('centerH')}
                        title="Centrar"
                        aria-label="Centrar"
                        className="w-9 h-9 rounded-lg bg-[var(--studio-card)] border border-[var(--studio-hairline)] text-[var(--studio-text)] flex items-center justify-center shrink-0"
                      >
                        <AlignHorizontalJustifyCenter className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDuplicateLayer(selectedLayer.id)}
                        title="Duplicar"
                        aria-label="Duplicar"
                        className="w-9 h-9 rounded-lg bg-[var(--studio-card)] border border-[var(--studio-hairline)] text-[var(--studio-text)] flex items-center justify-center shrink-0"
                      >
                        <Copy className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleMoveLayer(selectedLayer.id, 'up')}
                        title="Subir capa"
                        aria-label="Subir capa"
                        className="w-9 h-9 rounded-lg bg-[var(--studio-card)] border border-[var(--studio-hairline)] text-[var(--studio-text)] flex items-center justify-center shrink-0"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveLayer(selectedLayer.id, 'down')}
                        title="Bajar capa"
                        aria-label="Bajar capa"
                        className="w-9 h-9 rounded-lg bg-[var(--studio-card)] border border-[var(--studio-hairline)] text-[var(--studio-text)] flex items-center justify-center shrink-0"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateLayer(selectedLayer.id, { locked: !selectedLayer.locked })
                        }
                        title={selectedLayer.locked ? 'Desbloquear' : 'Bloquear'}
                        aria-label={selectedLayer.locked ? 'Desbloquear' : 'Bloquear'}
                        className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${
                          selectedLayer.locked
                            ? 'bg-amber-600/30 border-amber-400/60 text-amber-800 dark:text-amber-200'
                            : 'bg-[var(--studio-card)] border-[var(--studio-hairline)] text-[var(--studio-text)]'
                        }`}
                      >
                        {selectedLayer.locked ? (
                          <Lock className="w-4 h-4" />
                        ) : (
                          <Unlock className="w-4 h-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteLayer(selectedLayer.id)}
                        title="Eliminar"
                        aria-label="Eliminar"
                        className="w-9 h-9 rounded-lg bg-red-950/60 border border-red-500/40 text-red-700 dark:text-red-300 flex items-center justify-center shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setMobileSheetHeight('half');
                          setMobileSheet('tools');
                        }}
                        className="h-9 px-3 rounded-lg bg-[var(--studio-accent)] active:bg-[#1E6FD4] text-white text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Añadir</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowBgDrawer((v) => !v)}
                        className={`h-9 px-2.5 rounded-lg border text-[11px] font-medium flex items-center gap-1 whitespace-nowrap shrink-0 ${
                          showBgDrawer
                            ? 'bg-[#2680eb]/25 border-[#4BA0FF]/60 text-[#A8D1FF]'
                            : 'bg-[var(--studio-card)] border-[var(--studio-hairline)] text-[var(--studio-text)]'
                        }`}
                      >
                        <Sparkles className="w-3.5 h-3.5 text-[var(--studio-text-muted)]" />
                        <span>Fondo</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSnapEnabled((s) => !s)}
                        className={`h-9 px-2.5 rounded-lg border text-[11px] font-medium flex items-center gap-1 whitespace-nowrap shrink-0 ${
                          snapEnabled
                            ? 'bg-[#2680eb]/25 border-[#4BA0FF]/60 text-[#A8D1FF]'
                            : 'bg-[var(--studio-card)] border-[var(--studio-hairline)] text-[var(--studio-text-secondary)]'
                        }`}
                      >
                        <Magnet className="w-3.5 h-3.5" />
                        <span>Snap</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowGrid((g) => !g)}
                        className={`h-9 px-2.5 rounded-lg border text-[11px] font-medium flex items-center gap-1 whitespace-nowrap shrink-0 ${
                          showGrid
                            ? 'bg-[#2680eb]/25 border-[#4BA0FF]/60 text-[#A8D1FF]'
                            : 'bg-[var(--studio-card)] border-[var(--studio-hairline)] text-[var(--studio-text-secondary)]'
                        }`}
                      >
                        <Grid3X3 className="w-3.5 h-3.5" />
                        <span>Rejilla</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setFitZoomSignal((n) => n + 1)}
                        className="h-9 px-2.5 rounded-lg bg-[var(--studio-card)] border border-[var(--studio-hairline)] text-[var(--studio-text)] text-[10.5px] font-mono tabular-nums whitespace-nowrap shrink-0"
                        title="Ajustar a pantalla"
                      >
                        {Math.round(zoom * 100)}%
                      </button>
                      <button
                        type="button"
                        onClick={() => setMobileSimBarOpen((v) => !v)}
                        className={`h-9 px-2.5 rounded-lg border text-[11px] font-medium flex items-center gap-1 whitespace-nowrap shrink-0 ${
                          mobileSimBarOpen || liveMode
                            ? 'bg-emerald-600/25 border-emerald-400/60 text-emerald-200'
                            : 'bg-[var(--studio-card)] border-[var(--studio-hairline)] text-[var(--studio-text)]'
                        }`}
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>Simulador</span>
                      </button>
                    </>
                  )}
                </div>
              )}

              {(!isMobileViewport || mobileSimBarOpen) && (
              <LiveSimulatorBar
                liveMode={liveMode}
                onToggleLiveMode={() => setLiveMode((m) => !m)}
                isPlaying={isPlaying}
                onTogglePlay={() => setIsPlaying((p) => !p)}
                isLiked={isLiked}
                onToggleLike={() => setIsLiked((l) => !l)}
                isShuffle={isShuffle}
                onToggleShuffle={() => setIsShuffle((s) => !s)}
                isRepeat={isRepeat}
                onToggleRepeat={() => setIsRepeat((r) => !r)}
                isDarkTheme={isDarkTheme}
                onToggleDarkTheme={() => setIsDarkTheme((d) => !d)}
                devicePreset={devicePreset}
                onChangeDevicePreset={setDevicePreset}
                hasLyrics={hasLyrics}
                onToggleLyrics={() => setHasLyrics((v) => !v)}
                isLandscape={isLandscape}
                onToggleLandscape={() => setIsLandscape((v) => !v)}
                androidPreviewVersion={androidPreviewVersion}
                onChangeAndroidVersion={setAndroidPreviewVersion}
                tracks={simTracks}
                activeTrackIndex={effectiveTrackIdx}
                currentTrack={simTrack}
                onSelectTrack={(idx) => switchSimulatorTrack(idx, { pushHistory: true })}
                recentHistoryTracks={recentHistoryTracks}
                onSelectPrevHeard={handleSelectPrevHeard}
                simTime={simTime}
                simDuration={localAudio?.duration}
                onSeek={handleSeekSim}
                onPrevTrack={handlePrevTrackSim}
                onNextTrack={handleNextTrackSim}
                localAudioName={localAudio?.name}
                localPlaylistCount={localPlaylist.length}
                onLoadLocalAudio={handleLoadLocalAudio}
                onLoadLocalFiles={handleLoadLocalAudioFiles}
                onClearLocalAudio={handleClearLocalAudio}
                onLoadLocalLyrics={handleLoadLocalLyrics}
                onLoadLocalCover={handleLoadLocalCover}
                projectSettings={project.settings}
                simSettings={effectiveSimSettings}
                onChangeSimSetting={(key, value) =>
                  setSimSettings((prev) => ({ ...prev, [key]: value }))
                }
              />
              )}
            </div>

            {/* Right Studio Dock Navigation (2 Columns | Tabs | Stacked) */}
            {(() => {
              const fixableDiagCount = editorAnalysis.globalDiagnostics.filter((d) =>
                Boolean(d.fixCode)
              ).length;

              const layersPanelNode = (
                <LayersPanel
                  layers={activeLayers}
                  groups={activeGroups}
                  viewKind={resolvedTarget.kind}
                  selectedLayerId={selectedLayerId}
                  selectedLayerIds={selectedLayerIds}
                  onSelectLayer={handleSelectLayer}
                  onUpdateLayer={updateLayer}
                  onMoveLayer={handleMoveLayer}
                  onReorderLayer={handleReorderLayer}
                  onDuplicateLayer={handleDuplicateLayer}
                  onDeleteLayer={handleDeleteLayer}
                  onMergeDown={handleMergeDown}
                  onSplitControls={handleSplitControls}
                  onAddLayer={(t) => {
                    const blocked = getBlockTypeDisabledReasonForView(t, resolvedTarget.kind);
                    if (blocked) {
                      showToast(blocked);
                      return;
                    }
                    if (t === 'scroll') {
                      if (selectedLayerIds.length > 0 || selectedLayerId) {
                        handleWrapSelectedInContainer('scroll');
                        return;
                      }
                      const newGroup: LayerGroup = {
                        id: `grp-scroll-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
                        name: `Scroll Vertical ${activeGroups.length + 1}`,
                        visible: true,
                        locked: false,
                        collapsed: false,
                        opacity: 1,
                        layoutMode: 'scroll',
                        scrollDirection: 'column',
                        height: 220,
                        gap: 10,
                      };
                      applyProjectChange(
                        (p) => updateGroupsForTarget(p, resolvedTarget, (grps) => [newGroup, ...grps]),
                        'Añadir carpeta Scroll Vertical'
                      );
                      setSelectedGroupId(newGroup.id);
                      setSelectedLayerId(null);
                      setSelectedLayerIds([]);
                      showToast('Carpeta Scroll Vertical creada: arrastra capas dentro en Capas.');
                      return;
                    }
                    addLayer(t);
                  }}
                  onAddQuickButton={handleAddQuickButton}
                  onAddNextQueueCover={handleAddNextQueueCover}
                  onUploadImageLayer={handleUploadImageLayer}
                  canPasteProps={Boolean(copiedLayerProps)}
                  copiedFromName={copiedLayerProps?.sourceLayerName}
                  onCopyLayerProps={handleCopyLayerProps}
                  onPasteLayerProps={handlePasteLayerProps}
                  layerDiagnostics={editorAnalysis.layerDiagnostics}
                  onCreateEmptyGroup={handleCreateEmptyGroup}
                  onGroupSelectedLayers={handleGroupSelectedLayers}
                  onUpdateGroup={handleUpdateGroup}
                  onUngroup={handleUngroup}
                  onDeleteGroup={handleDeleteGroup}
                  onSelectGroup={handleSelectGroup}
                  onMoveLayerToGroup={handleMoveLayerToGroup}
                  onMoveGroupToGroup={handleMoveGroupToGroup}
                  onStaggerSelectedLayers={handleStaggerSelectedLayers}
                  onWrapSelectedInContainer={handleWrapSelectedInContainer}
                />
              );

              const renderInspectorArea = (activeSubTab: 'inspector' | 'problems' | 'history') => {
                if (activeSubTab === 'inspector') {
                  return (
                    <InspectorPanel
                      layer={selectedLayer}
                      selectedGroup={selectedGroup}
                      project={project}
                      groups={activeGroups}
                      viewContext={resolvedTarget.kind}
                      onUpdateLayer={updateLayer}
                      onUpdateProject={(patch, historyLabel) =>
                        applyProjectChange((prev) => ({ ...prev, ...patch }), historyLabel)
                      }
                      onUpdateGroup={handleUpdateGroup}
                      onSplitControls={handleSplitControls}
                      onSplitBottomBar={handleSplitBottomBar}
                      onAddPlayPauseButton={handleAddPlayPauseButton}
                      onAddTouchHitboxForShader={handleAddTouchHitboxForShader}
                      onFixDiagnostic={handleFixDiagnostic}
                      canPasteProps={Boolean(copiedLayerProps)}
                      copiedFromName={copiedLayerProps?.sourceLayerName}
                      onCopyLayerProps={handleCopyLayerProps}
                      onPasteLayerProps={handlePasteLayerProps}
                      pasteOptions={pasteOptions}
                      onChangePasteOptions={setPasteOptions}
                      onTestButtonAnimation={(id) =>
                        setTestButtonAnimToken({ layerId: id, ts: Date.now() })
                      }
                      onTestSongTransition={() => setTestSongTransitionToken((n) => n + 1)}
                      simTrack={simTrack}
                      androidPreviewVersion={androidPreviewVersion}
                      onChangeSimSetting={(key, value) =>
                        setSimSettings((prev) => ({ ...prev, [key]: value }))
                      }
                      layerDiagnostics={
                        selectedLayer ? editorAnalysis.layerDiagnostics[selectedLayer.id] : undefined
                      }
                      hoveredFontCssFamily={hoveredFontCssFamily}
                      onHoverFontChange={setHoveredFontCssFamily}
                    />
                  );
                }
                if (activeSubTab === 'problems') {
                  return (
                    <ProblemsPanel
                      issues={activeValidationIssues}
                      project={project}
                      manifestBytes={liveCompiled?.stats.manifestBytes || 0}
                      blockCount={liveCompiled?.stats.blockCount ?? editorAnalysis.maxListBlocks}
                      maxContainerDepth={maxContainerDepth}
                      fixableCount={fixableDiagCount}
                      onFixAll={handleFixAllDiagnostics}
                      onSelectLayer={(layerId) => {
                        setWorkspaceTab('canvas');
                        handleSelectLayer(layerId, false);
                        if (isMobileViewport) {
                          setMobileStudioPane('canvas');
                          setMobileSheet('none');
                        }
                      }}
                      onApplyFix={handleApplyProblemFix}
                    />
                  );
                }
                return (
                  <HistoryPanel
                    entries={history}
                    currentIndex={historyIndex}
                    onJumpTo={handleJumpHistory}
                    onUndo={handleUndo}
                    onRedo={handleRedo}
                  />
                );
              };

              const layoutSwitcherNode = (
                <div
                  className="flex items-center gap-0.5 bg-[var(--studio-deep)] border border-[var(--studio-hairline)] p-0.5 rounded-[6px] shrink-0"
                  role="group"
                  aria-label="Disposición del panel lateral"
                >
                  {viewportWidth > 1280 && (
                    <button
                      type="button"
                      onClick={() => setDockLayoutMode('columns')}
                      title="2 columnas: Capas e Inspector lado a lado"
                      className={`w-5 h-5 rounded-[6px] flex items-center justify-center transition-colors ${
                        effectiveDockLayout === 'columns'
                          ? 'bg-[var(--studio-raised)] text-[var(--studio-text)]'
                          : 'text-[var(--studio-text-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-card)]'
                      }`}
                    >
                      <Columns2 className="w-3 h-3" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setDockLayoutMode('tabs')}
                    title="Vista en pestañas (un panel a la vez)"
                    className={`w-5 h-5 rounded-[6px] flex items-center justify-center transition-colors ${
                      effectiveDockLayout === 'tabs'
                        ? 'bg-[var(--studio-raised)] text-[var(--studio-text)]'
                        : 'text-[var(--studio-text-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-card)]'
                    }`}
                  >
                    <Square className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDockLayoutMode('stacked')}
                    title="Vista apilada: Capas arriba e Inspector abajo"
                    className={`w-5 h-5 rounded-[6px] flex items-center justify-center transition-colors ${
                      effectiveDockLayout === 'stacked'
                        ? 'bg-[var(--studio-raised)] text-[var(--studio-text)]'
                        : 'text-[var(--studio-text-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-card)]'
                    }`}
                  >
                    <Rows2 className="w-3 h-3" />
                  </button>
                  {isTabletViewport && (
                    <button
                      type="button"
                      onClick={() => {
                        setTabletDockOpen(false);
                        setFitZoomSignal((n) => n + 1);
                      }}
                      title="Contraer panel"
                      aria-label="Contraer panel"
                      className="w-5 h-5 rounded-[6px] flex items-center justify-center transition-colors text-[var(--studio-text-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-card)]"
                    >
                      <PanelRightClose className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );

              const startDockWidthResize = (e: React.PointerEvent) => {
                if (e.button !== 0) return;
                e.preventDefault();
                const startX = e.clientX;
                const startWidth = dockWidth;
                setIsResizingDock('width');
                let latestWidth = startWidth;
                const maxAllowed =
                  effectiveDockLayout === 'columns'
                    ? 520
                    : Math.min(620, Math.max(360, window.innerWidth - 360));
                const onMove = (ev: PointerEvent) => {
                  const delta = startX - ev.clientX;
                  latestWidth = Math.max(280, Math.min(maxAllowed, Math.round(startWidth + delta)));
                  setDockWidth(latestWidth);
                };
                const onUp = () => {
                  setIsResizingDock(null);
                  try {
                    localStorage.setItem('mochy_dock_width', String(latestWidth));
                  } catch {
                    // ignore
                  }
                  window.removeEventListener('pointermove', onMove);
                  window.removeEventListener('pointerup', onUp);
                };
                window.addEventListener('pointermove', onMove);
                window.addEventListener('pointerup', onUp);
              };

              const startLayersColWidthResize = (e: React.PointerEvent) => {
                if (e.button !== 0) return;
                e.preventDefault();
                const startX = e.clientX;
                const startWidth = layersColWidth;
                setIsResizingDock('layersWidth');
                let latestWidth = startWidth;
                const onMove = (ev: PointerEvent) => {
                  const delta = startX - ev.clientX;
                  latestWidth = Math.max(220, Math.min(380, Math.round(startWidth + delta)));
                  setLayersColWidth(latestWidth);
                };
                const onUp = () => {
                  setIsResizingDock(null);
                  try {
                    localStorage.setItem('mochy_layers_col_width', String(latestWidth));
                  } catch {
                    // ignore
                  }
                  window.removeEventListener('pointermove', onMove);
                  window.removeEventListener('pointerup', onUp);
                };
                window.addEventListener('pointermove', onMove);
                window.addEventListener('pointerup', onUp);
              };

              const clampedDockWidth =
                effectiveDockLayout === 'columns'
                  ? dockWidth
                  : viewportWidth < 960
                  ? Math.min(Math.max(dockWidth, 304), 320)
                  : viewportWidth <= 1280
                  ? Math.min(Math.max(dockWidth, 344), 368)
                  : Math.min(dockWidth, Math.max(264, Math.round(viewportWidth * 0.42)));

              const problemBadgeCount = blockingErrorCount > 0 ? blockingErrorCount : warningIssueCount;
              const problemBadgeEl =
                problemBadgeCount > 0 ? (
                  <span
                    className={`px-1 py-0 rounded-[6px] text-[10px] font-mono tabular-nums ${
                      blockingErrorCount > 0
                        ? 'bg-red-950/80 border border-red-500/60 text-red-700 dark:text-red-300'
                        : 'bg-amber-50 dark:bg-amber-950/80 border border-amber-500/60 text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    {problemBadgeCount}
                  </span>
                ) : null;

              if (isMobileViewport) {
                const bottomOffset = isCompactLandscape ? 'bottom-[40px]' : 'bottom-[60px]';
                if (mobileSheet === 'layers') {
                  return (
                    <MobileBottomSheet
                      open
                      title={`Capas (${activeLayers.length})`}
                      icon={<Layers className="w-4 h-4" />}
                      height={mobileSheetHeight}
                      onChangeHeight={setMobileSheetHeight}
                      onClose={() => setMobileSheet('none')}
                      bottomOffsetClass={bottomOffset}
                    >
                      {layersPanelNode}
                    </MobileBottomSheet>
                  );
                }
                if (mobileSheet === 'inspector') {
                  return (
                    <MobileBottomSheet
                      open
                      title={selectedLayer ? selectedLayer.name : 'Inspector'}
                      subtitle={
                        selectedLayer
                          ? `${selectedLayer.type} · ${selectedLayer.width}×${selectedLayer.height} dp`
                          : 'Toca una capa o añade una nueva'
                      }
                      icon={<SlidersHorizontal className="w-4 h-4" />}
                      height={mobileSheetHeight}
                      onChangeHeight={setMobileSheetHeight}
                      onClose={() => setMobileSheet('none')}
                      bottomOffsetClass={bottomOffset}
                    >
                      {renderInspectorArea('inspector')}
                    </MobileBottomSheet>
                  );
                }
                if (mobileSheet === 'tools') {
                  return (
                    <MobileBottomSheet
                      open
                      title="Añadir capa"
                      subtitle={activePageLabel || 'Reproductor'}
                      icon={<Plus className="w-4 h-4" />}
                      height={mobileSheetHeight}
                      onChangeHeight={setMobileSheetHeight}
                      onClose={() => setMobileSheet('none')}
                      bottomOffsetClass={bottomOffset}
                    >
                      <ToolDock
                        variant="sheet"
                        onPicked={() => setMobileSheet('none')}
                        activeTool={activeTool}
                        onSelectTool={handleSelectTool}
                        viewKind={resolvedTarget.kind}
                        foregroundColor={foregroundColor}
                        backgroundColor={backgroundColor}
                        onChangeColor={setForegroundColor}
                        onChangeBackgroundColor={setBackgroundColor}
                        onSwapColors={() => {
                          setForegroundColor(backgroundColor);
                          setBackgroundColor(foregroundColor);
                        }}
                        onResetColors={() => {
                          setForegroundColor('#FFFFFF');
                          setBackgroundColor('#000000');
                        }}
                        onApplyColorToSelection={handleApplyForegroundColor}
                        hasSelection={Boolean(selectedLayerId) || selectedLayerIds.length > 0}
                        onUploadImage={handleUploadImageLayer}
                        onAddQuickButton={handleAddQuickButton}
                      />
                    </MobileBottomSheet>
                  );
                }
                if (mobileSheet === 'status') {
                  return (
                    <MobileBottomSheet
                      open
                      title={mobileStatusTab === 'problems' ? 'Problemas' : 'Historial'}
                      icon={
                        mobileStatusTab === 'problems' ? (
                          <AlertTriangle className="w-4 h-4" />
                        ) : (
                          <History className="w-4 h-4" />
                        )
                      }
                      height={mobileSheetHeight}
                      onChangeHeight={setMobileSheetHeight}
                      onClose={() => setMobileSheet('none')}
                      bottomOffsetClass={bottomOffset}
                      headerExtras={
                        <div className="grid grid-cols-2 gap-1">
                          <button
                            type="button"
                            onClick={() => setMobileStatusTab('problems')}
                            className={`h-9 rounded-md text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${
                              mobileStatusTab === 'problems'
                                ? 'bg-[var(--studio-accent)] text-white'
                                : 'bg-[var(--studio-card)] text-[var(--studio-text-secondary)]'
                            }`}
                          >
                            <AlertTriangle className="w-3.5 h-3.5" />
                            <span>Problemas</span>
                            {problemBadgeEl}
                          </button>
                          <button
                            type="button"
                            onClick={() => setMobileStatusTab('history')}
                            className={`h-9 rounded-md text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${
                              mobileStatusTab === 'history'
                                ? 'bg-[var(--studio-accent)] text-white'
                                : 'bg-[var(--studio-card)] text-[var(--studio-text-secondary)]'
                            }`}
                          >
                            <History className="w-3.5 h-3.5" />
                            <span>Historial</span>
                          </button>
                        </div>
                      }
                    >
                      {renderInspectorArea(mobileStatusTab)}
                    </MobileBottomSheet>
                  );
                }
                return null;
              }

              if (isTabletViewport && !tabletDockOpen) {
                const openTabletPane = (pane: 'layers' | 'inspector' | 'problems' | 'history') => {
                  setSingleDockTab(pane);
                  if (pane === 'problems' || pane === 'history') {
                    setRightBottomTab(pane);
                  } else if (pane === 'inspector') {
                    setRightBottomTab('inspector');
                  }
                  setDockLayoutMode('tabs');
                  setTabletDockOpen(true);
                  setFitZoomSignal((n) => n + 1);
                };
                return (
                  <aside
                    aria-label="Paneles del editor"
                    className="w-11 shrink-0 bg-[var(--studio-card-soft)] border-l border-[var(--studio-hairline)] flex flex-col items-center py-2 gap-1.5 select-none z-20"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setTabletDockOpen(true);
                        setFitZoomSignal((n) => n + 1);
                      }}
                      title="Expandir panel"
                      aria-label="Expandir panel"
                      className="w-8 h-8 rounded-[4px] bg-[var(--studio-card)] hover:bg-[var(--studio-hover)] border border-[var(--studio-hairline)] text-[var(--studio-text)] flex items-center justify-center transition-colors"
                    >
                      <PanelRightOpen className="w-4 h-4" />
                    </button>
                    <div className="w-6 h-px bg-[var(--studio-raised)] my-0.5" />
                    <button
                      type="button"
                      onClick={() => openTabletPane('layers')}
                      title={`Capas (${activeLayers.length})`}
                      aria-label="Capas"
                      className={`relative w-8 h-8 rounded-[4px] flex items-center justify-center transition-colors ${
                        singleDockTab === 'layers'
                          ? 'bg-[#2680eb]/25 text-[var(--studio-accent)] border border-[#2680eb]/60'
                          : 'text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-raised)]'
                      }`}
                    >
                      <Layers className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openTabletPane('inspector')}
                      title="Inspector"
                      aria-label="Inspector"
                      className={`relative w-8 h-8 rounded-[4px] flex items-center justify-center transition-colors ${
                        singleDockTab === 'inspector'
                          ? 'bg-[#2680eb]/25 text-[var(--studio-accent)] border border-[#2680eb]/60'
                          : 'text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-raised)]'
                      }`}
                    >
                      <SlidersHorizontal className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openTabletPane('problems')}
                      title="Problemas"
                      aria-label="Problemas"
                      className={`relative w-8 h-8 rounded-[4px] flex items-center justify-center transition-colors ${
                        singleDockTab === 'problems'
                          ? 'bg-[#2680eb]/25 text-[var(--studio-accent)] border border-[#2680eb]/60'
                          : 'text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-raised)]'
                      }`}
                    >
                      <AlertTriangle className="w-4 h-4" />
                      {problemBadgeCount > 0 && (
                        <span
                          className={`absolute top-0 right-0 min-w-[14px] h-[14px] px-0.5 rounded-full text-[9px] font-bold flex items-center justify-center leading-none ${
                            blockingErrorCount > 0
                              ? 'bg-red-500 text-white'
                              : 'bg-amber-400 text-slate-950'
                          }`}
                        >
                          {problemBadgeCount}
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => openTabletPane('history')}
                      title="Historial"
                      aria-label="Historial"
                      className={`relative w-8 h-8 rounded-[4px] flex items-center justify-center transition-colors ${
                        singleDockTab === 'history'
                          ? 'bg-[#2680eb]/25 text-[var(--studio-accent)] border border-[#2680eb]/60'
                          : 'text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-raised)]'
                      }`}
                    >
                      <History className="w-4 h-4" />
                    </button>
                  </aside>
                );
              }

              if (effectiveDockLayout === 'columns') {
                return (
                  <aside
                    ref={rightDockRef}
                    className={`relative shrink-0 bg-[var(--studio-deep)] border-l border-[var(--studio-hairline)] flex min-h-0 ${
                      isResizingDock ? 'select-none' : ''
                    }`}
                  >
                    {/* Column 1: Capas (Full Height) */}
                    {layersColCollapsed ? (
                      <button
                        type="button"
                        onClick={() => setLayersColCollapsed(false)}
                        title="Expandir columna de Capas"
                        className="w-7 shrink-0 bg-[var(--studio-bg)] hover:bg-[var(--studio-card)] border-r border-[var(--studio-hairline)] flex flex-col items-center py-2.5 gap-2 text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] transition-colors"
                      >
                        <ChevronLeft className="w-3.5 h-3.5 text-[var(--studio-text-secondary)]" />
                        <Layers className="w-3.5 h-3.5 text-[var(--studio-text-muted)]" />
                        <span
                          className="text-[11px] font-medium tracking-wide whitespace-nowrap"
                          style={{ writingMode: 'vertical-rl' }}
                        >
                          Capas ({activeLayers.length})
                        </span>
                      </button>
                    ) : (
                      <div
                        style={{ width: `${layersColWidth}px` }}
                        className="relative shrink-0 flex flex-col min-h-0 border-r border-[var(--studio-hairline)] bg-[var(--studio-card)]"
                      >
                        <div
                          role="separator"
                          aria-orientation="vertical"
                          title="Arrastra para ajustar el ancho de Capas · Doble clic para restablecer"
                          onDoubleClick={() => {
                            setLayersColWidth(264);
                            try {
                              localStorage.setItem('mochy_layers_col_width', '264');
                            } catch {
                              // ignore
                            }
                          }}
                          onPointerDown={startLayersColWidthResize}
                          className="absolute left-[-3px] top-0 bottom-0 w-[6px] z-30 cursor-col-resize group flex items-center justify-center"
                        >
                          <span
                            className={`w-[2px] h-full transition-colors ${
                              isResizingDock === 'layersWidth'
                                ? 'bg-[var(--studio-accent)]'
                                : 'bg-transparent group-hover:bg-[var(--studio-accent)]'
                            }`}
                          />
                        </div>

                        <div className="h-8 shrink-0 px-2.5 bg-[var(--studio-bg)] border-b border-[var(--studio-hairline)] flex items-center justify-between gap-2 select-none">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <Layers className="w-3.5 h-3.5 text-[#9EC9FF] shrink-0" />
                            <span className="text-[11px] font-semibold text-[var(--studio-text)] truncate">
                              Capas
                            </span>
                            <span className="text-[10px] font-mono tabular-nums text-[var(--studio-text-muted)]">
                              ({activeLayers.length})
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setLayersColCollapsed(true)}
                            title="Contraer Capas en barra lateral"
                            className="w-5 h-5 rounded-[6px] flex items-center justify-center text-[var(--studio-text-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-raised)] shrink-0"
                          >
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="flex-1 min-h-0 overflow-hidden">{layersPanelNode}</div>
                      </div>
                    )}

                    {/* Column 2: Inspector | Problemas | Historial (Full Height) */}
                    <div
                      style={{ width: `${dockWidth}px` }}
                      className="relative shrink-0 flex flex-col min-h-0 bg-[var(--studio-card)]"
                    >
                      <div
                        role="separator"
                        aria-orientation="vertical"
                        title="Arrastra para ajustar el ancho del Inspector · Doble clic para restablecer"
                        onDoubleClick={() => {
                          setDockWidth(348);
                          try {
                            localStorage.setItem('mochy_dock_width', '348');
                          } catch {
                            // ignore
                          }
                        }}
                        onPointerDown={startDockWidthResize}
                        className="absolute left-[-3px] top-0 bottom-0 w-[6px] z-30 cursor-col-resize group flex items-center justify-center"
                      >
                        <span
                          className={`w-[2px] h-full transition-colors ${
                            isResizingDock === 'width'
                              ? 'bg-[var(--studio-accent)]'
                              : 'bg-transparent group-hover:bg-[var(--studio-accent)]'
                          }`}
                        />
                      </div>

                      <div className="h-8 px-2 border-b border-[var(--studio-hairline)] bg-[var(--studio-bg)] flex items-center justify-between gap-1.5 shrink-0 select-none">
                        <div className="flex-1 flex items-center gap-1 min-w-0 overflow-x-auto no-scrollbar">
                          <button
                            type="button"
                            onClick={() => setRightBottomTab('inspector')}
                            className={`px-2 py-1 rounded-[6px] text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors flex items-center gap-1.5 ${
                              rightBottomTab === 'inspector'
                                ? 'bg-[var(--studio-raised)] text-[var(--studio-text)] border border-[var(--studio-hairline-strong)]'
                                : 'text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-hover)]'
                            }`}
                          >
                            <SlidersHorizontal className="w-3 h-3 shrink-0" />
                            <span>Inspector</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setRightBottomTab('problems')}
                            className={`px-2 py-1 rounded-[6px] text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors flex items-center gap-1.5 ${
                              rightBottomTab === 'problems'
                                ? 'bg-[var(--studio-raised)] text-[var(--studio-text)] border border-[var(--studio-hairline-strong)]'
                                : 'text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-hover)]'
                            }`}
                          >
                            <AlertTriangle className="w-3 h-3 shrink-0" />
                            <span>Problemas</span>
                            {problemBadgeEl}
                          </button>
                          <button
                            type="button"
                            onClick={() => setRightBottomTab('history')}
                            className={`px-2 py-1 rounded-[6px] text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors flex items-center gap-1.5 ${
                              rightBottomTab === 'history'
                                ? 'bg-[var(--studio-raised)] text-[var(--studio-text)] border border-[var(--studio-hairline-strong)]'
                                : 'text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-hover)]'
                            }`}
                          >
                            <History className="w-3 h-3 shrink-0" />
                            <span>Historial</span>
                          </button>
                        </div>
                        {layoutSwitcherNode}
                      </div>

                      <div className="flex-1 min-h-0 overflow-hidden">
                        {renderInspectorArea(rightBottomTab)}
                      </div>
                    </div>
                  </aside>
                );
              }

              if (effectiveDockLayout === 'tabs') {
                return (
                  <aside
                    ref={rightDockRef}
                    style={{ width: `${clampedDockWidth}px` }}
                    className={`relative shrink-0 bg-[var(--studio-deep)] border-l border-[var(--studio-hairline)] flex flex-col min-h-0 ${
                      isResizingDock ? 'select-none' : ''
                    }`}
                  >
                    <div
                      role="separator"
                      aria-orientation="vertical"
                      title="Arrastra para cambiar el ancho del panel · Doble clic para restablecer"
                      onDoubleClick={() => {
                        setDockWidth(356);
                        try {
                          localStorage.setItem('mochy_dock_width', '356');
                        } catch {
                          // ignore
                        }
                      }}
                      onPointerDown={startDockWidthResize}
                      className="absolute left-[-3px] top-0 bottom-0 w-[6px] z-30 cursor-col-resize group flex items-center justify-center"
                    >
                      <span
                        className={`w-[2px] h-full transition-colors ${
                          isResizingDock === 'width'
                            ? 'bg-[var(--studio-accent)]'
                            : 'bg-transparent group-hover:bg-[var(--studio-accent)]'
                        }`}
                      />
                    </div>

                    <div className="h-8 px-1.5 bg-[var(--studio-bg)] border-b border-[var(--studio-hairline)] flex items-center justify-between gap-1 shrink-0 select-none">
                      <div className="flex-1 flex items-center gap-0.5 min-w-0 overflow-x-auto no-scrollbar pr-0.5">
                        <button
                          type="button"
                          onClick={() => setSingleDockTab('layers')}
                          title={`Capas (${activeLayers.length})`}
                          className={`px-1.5 min-[1281px]:px-2 py-1 rounded-[6px] text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors flex items-center gap-1 ${
                            singleDockTab === 'layers'
                              ? 'bg-[var(--studio-raised)] text-[var(--studio-text)] border border-[var(--studio-hairline-strong)]'
                              : 'text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-hover)]'
                          }`}
                        >
                          <Layers className="w-3 h-3 shrink-0" />
                          <span>Capas</span>
                          <span className="text-[10px] font-mono tabular-nums text-[var(--studio-text-muted)] hidden min-[1281px]:inline">
                            ({activeLayers.length})
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setSingleDockTab('inspector')}
                          title="Inspector"
                          className={`px-1.5 min-[1281px]:px-2 py-1 rounded-[6px] text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors flex items-center gap-1 ${
                            singleDockTab === 'inspector'
                              ? 'bg-[var(--studio-raised)] text-[var(--studio-text)] border border-[var(--studio-hairline-strong)]'
                              : 'text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-hover)]'
                          }`}
                        >
                          <SlidersHorizontal className="w-3 h-3 shrink-0" />
                          <span>Inspector</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setSingleDockTab('problems')}
                          title="Problemas"
                          aria-label="Problemas"
                          className={`px-1.5 min-[1281px]:px-2 py-1 rounded-[6px] text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors flex items-center gap-1 ${
                            singleDockTab === 'problems'
                              ? 'bg-[var(--studio-raised)] text-[var(--studio-text)] border border-[var(--studio-hairline-strong)]'
                              : 'text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-hover)]'
                          }`}
                        >
                          <AlertTriangle className="w-3 h-3 shrink-0" />
                          <span className="hidden min-[1281px]:inline">Problemas</span>
                          {problemBadgeEl}
                        </button>
                        <button
                          type="button"
                          onClick={() => setSingleDockTab('history')}
                          title="Historial"
                          aria-label="Historial"
                          className={`px-1.5 min-[1281px]:px-2 py-1 rounded-[6px] text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors flex items-center gap-1 ${
                            singleDockTab === 'history'
                              ? 'bg-[var(--studio-raised)] text-[var(--studio-text)] border border-[var(--studio-hairline-strong)]'
                              : 'text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-hover)]'
                          }`}
                        >
                          <History className="w-3 h-3 shrink-0" />
                          <span className="hidden min-[1281px]:inline">Historial</span>
                        </button>
                      </div>
                      {layoutSwitcherNode}
                    </div>

                    <div className="flex-1 min-h-0 overflow-hidden bg-[var(--studio-card)]">
                      {singleDockTab === 'layers'
                        ? layersPanelNode
                        : renderInspectorArea(singleDockTab)}
                    </div>
                  </aside>
                );
              }

              return (
                <aside
                  ref={rightDockRef}
                  style={{ width: `${clampedDockWidth}px` }}
                  className={`relative shrink-0 bg-[var(--studio-deep)] border-l border-[var(--studio-hairline)] flex flex-col min-h-0 ${
                    isResizingDock ? 'select-none' : ''
                  }`}
                >
                  <div
                    role="separator"
                    aria-orientation="vertical"
                    title="Arrastra para cambiar el ancho del panel · Doble clic para restablecer"
                    onDoubleClick={() => {
                      setDockWidth(356);
                      try {
                        localStorage.setItem('mochy_dock_width', '356');
                      } catch {
                        // ignore
                      }
                    }}
                    onPointerDown={startDockWidthResize}
                    className="absolute left-[-3px] top-0 bottom-0 w-[6px] z-30 cursor-col-resize group flex items-center justify-center"
                  >
                    <span
                      className={`w-[2px] h-full transition-colors ${
                        isResizingDock === 'width'
                          ? 'bg-[var(--studio-accent)]'
                          : 'bg-transparent group-hover:bg-[var(--studio-accent)]'
                      }`}
                    />
                  </div>

                  {/* Top Panel: Capas (Collapsible + Resizable) */}
                  <div
                    style={
                      layersCollapsed
                        ? undefined
                        : bottomPanelCollapsed
                        ? undefined
                        : { height: `${Math.round(layersSplitRatio * 1000) / 10}%` }
                    }
                    className={`flex flex-col min-h-0 border-b border-[var(--studio-hairline)] ${
                      layersCollapsed
                        ? 'shrink-0'
                        : bottomPanelCollapsed
                        ? 'flex-1'
                        : 'shrink-0'
                    }`}
                  >
                    <div
                      onDoubleClick={() => setLayersCollapsed((c) => !c)}
                      className="h-8 shrink-0 px-2 bg-[var(--studio-bg)] border-b border-[var(--studio-hairline)] flex items-center justify-between gap-1 select-none"
                    >
                      <button
                        type="button"
                        onClick={() => setLayersCollapsed((c) => !c)}
                        title={
                          layersCollapsed
                            ? 'Expandir Capas'
                            : 'Contraer Capas (para dar más espacio al Inspector)'
                        }
                        className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--studio-text)] hover:text-[var(--studio-text)] min-w-0"
                      >
                        {layersCollapsed ? (
                          <ChevronRight className="w-3.5 h-3.5 text-[var(--studio-text-secondary)] shrink-0" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5 text-[var(--studio-text-secondary)] shrink-0" />
                        )}
                        <span className="truncate">Capas</span>
                        <span className="text-[10px] font-mono tabular-nums text-[var(--studio-text-muted)]">
                          ({activeLayers.length})
                        </span>
                      </button>

                      {layoutSwitcherNode}
                    </div>

                    {!layersCollapsed && (
                      <div className="flex-1 min-h-0 overflow-hidden">{layersPanelNode}</div>
                    )}
                  </div>

                  {/* Horizontal Vertical-Split Resizer between Capas and Inspector */}
                  {!layersCollapsed && !bottomPanelCollapsed && (
                    <div
                      role="separator"
                      aria-orientation="horizontal"
                      title="Arrastra arriba/abajo para redimensionar Capas e Inspector · Doble clic para restablecer"
                      onDoubleClick={() => {
                        setLayersSplitRatio(0.42);
                        try {
                          localStorage.setItem('mochy_dock_split', '0.42');
                        } catch {
                          // ignore
                        }
                      }}
                      onPointerDown={(e) => {
                        if (e.button !== 0 || !rightDockRef.current) return;
                        e.preventDefault();
                        const dockRect = rightDockRef.current.getBoundingClientRect();
                        if (dockRect.height <= 0) return;
                        setIsResizingDock('split');
                        let latestRatio = layersSplitRatio;
                        const updateRatio = (clientY: number) => {
                          const raw = (clientY - dockRect.top) / dockRect.height;
                          latestRatio = Math.max(0.18, Math.min(0.82, Number(raw.toFixed(3))));
                          setLayersSplitRatio(latestRatio);
                        };
                        updateRatio(e.clientY);
                        const onMove = (ev: PointerEvent) => updateRatio(ev.clientY);
                        const onUp = () => {
                          setIsResizingDock(null);
                          try {
                            localStorage.setItem('mochy_dock_split', String(latestRatio));
                          } catch {
                            // ignore
                          }
                          window.removeEventListener('pointermove', onMove);
                          window.removeEventListener('pointerup', onUp);
                        };
                        window.addEventListener('pointermove', onMove);
                        window.addEventListener('pointerup', onUp);
                      }}
                      className={`h-[6px] shrink-0 cursor-row-resize flex items-center justify-center transition-colors border-b border-[var(--studio-hairline)] ${
                        isResizingDock === 'split'
                          ? 'bg-[var(--studio-accent)]'
                          : 'bg-[var(--studio-bg)] hover:bg-[#3A4C63]'
                      }`}
                    >
                      <span
                        className={`w-9 h-[2px] rounded-full ${
                          isResizingDock === 'split' ? 'bg-white' : 'bg-[#5A5A5A]'
                        }`}
                      />
                    </div>
                  )}

                  {/* Bottom Panel: Inspector / Problemas / Historial */}
                  <div
                    className={`flex flex-col min-h-0 bg-[var(--studio-card)] ${
                      bottomPanelCollapsed ? 'shrink-0' : 'flex-1'
                    }`}
                  >
                    <div
                      onDoubleClick={() => setBottomPanelCollapsed((c) => !c)}
                      className="h-8 px-2 border-b border-[var(--studio-hairline)] bg-[var(--studio-card)] flex items-center justify-between gap-1 text-xs shrink-0"
                    >
                      <div className="flex-1 flex items-center gap-1 min-w-0 overflow-x-auto no-scrollbar">
                        <button
                          type="button"
                          onClick={() => {
                            setRightBottomTab('inspector');
                            setBottomPanelCollapsed(false);
                          }}
                          className={`px-2 py-1 rounded-[6px] text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors flex items-center gap-1.5 ${
                            rightBottomTab === 'inspector' && !bottomPanelCollapsed
                              ? 'bg-[var(--studio-raised)] text-[var(--studio-text)] border border-[var(--studio-hairline-strong)]'
                              : 'text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-hover)]'
                          }`}
                        >
                          <SlidersHorizontal className="w-3 h-3 shrink-0" />
                          <span>Inspector</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRightBottomTab('problems');
                            setBottomPanelCollapsed(false);
                          }}
                          className={`px-2 py-1 rounded-[6px] text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors flex items-center gap-1.5 ${
                            rightBottomTab === 'problems' && !bottomPanelCollapsed
                              ? 'bg-[var(--studio-raised)] text-[var(--studio-text)] border border-[var(--studio-hairline-strong)]'
                              : 'text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-hover)]'
                          }`}
                        >
                          <AlertTriangle className="w-3 h-3 shrink-0" />
                          <span>Problemas</span>
                          {problemBadgeEl}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRightBottomTab('history');
                            setBottomPanelCollapsed(false);
                          }}
                          className={`px-2 py-1 rounded-[6px] text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors flex items-center gap-1.5 ${
                            rightBottomTab === 'history' && !bottomPanelCollapsed
                              ? 'bg-[var(--studio-raised)] text-[var(--studio-text)] border border-[var(--studio-hairline-strong)]'
                              : 'text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-hover)]'
                          }`}
                        >
                          <History className="w-3 h-3 shrink-0" />
                          <span>Historial</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => setBottomPanelCollapsed((c) => !c)}
                        title={
                          bottomPanelCollapsed
                            ? 'Expandir Inspector'
                            : 'Contraer panel inferior'
                        }
                        className="w-5 h-5 rounded-[6px] flex items-center justify-center text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-raised)] shrink-0"
                      >
                        {bottomPanelCollapsed ? (
                          <ChevronRight className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>

                    {!bottomPanelCollapsed && (
                      <div className="flex-1 min-h-0 overflow-hidden">
                        {renderInspectorArea(rightBottomTab)}
                      </div>
                    )}
                  </div>
                </aside>
              );
            })()}
          </div>
        </div>
      )}

      {(workspaceTab === 'miniplayer' || workspaceTab === 'navbar') && (
        <MiniPlayerStudio
          mode={workspaceTab === 'navbar' ? 'navbar' : 'mini'}
          project={project}
          onChangeProject={(patch, label) => {
            applyProjectChange((p) => ({ ...p, ...patch }), label);
          }}
          simTrack={simTrack}
          isPlaying={isPlaying}
          onTogglePlay={() => setIsPlaying((p) => !p)}
          initialSubTab={workspaceTab === 'navbar' ? 'nav' : miniSubTab === 'nav' ? 'mini' : miniSubTab}
          onSubTabChange={(nextTab) => {
            if (workspaceTab === 'miniplayer' && nextTab !== 'nav') {
              setMiniSubTab(nextTab);
            }
          }}
        />
      )}

      {workspaceTab === 'backgrounds' && (
        <LookAndBarStudio
          mode="backgrounds"
          project={project}
          onChangeProject={(patch, label) => {
            applyProjectChange((p) => ({ ...p, ...patch }), label);
          }}
          playerBottomBarEnabled={playerBottomBarEnabled}
          simTrack={simTrack}
          isPlaying={isPlaying}
          onTogglePlay={() => setIsPlaying((p) => !p)}
          onOpenShadersTab={() => setWorkspaceTab('shaders')}
          activeLayers={project.layers}
          activeGroups={project.groups}
          simSettings={effectiveSimSettings}
          simTime={localAudio ? simTime : undefined}
          audioEnergy={localAudio ? audioEnergy : undefined}
          spectrumBins={localAudio ? spectrumBins : undefined}
          isLiked={isLiked}
          onToggleLike={() => setIsLiked((l) => !l)}
          isShuffle={isShuffle}
          onToggleShuffle={() => setIsShuffle((s) => !s)}
          isRepeat={isRepeat}
          onToggleRepeat={() => setIsRepeat((r) => !r)}
          isDarkTheme={isDarkTheme}
          hasLyrics={hasLyrics}
          isLandscape={isLandscape}
          devicePreset={devicePreset}
          androidPreviewVersion={androidPreviewVersion}
          onSeek={handleSeekSim}
          onNextTrack={handleNextTrackSim}
          onPrevTrack={handlePrevTrackSim}
        />
      )}

      {workspaceTab === 'menus' && (
        <BubbleSheetsStudio
          project={project}
          onChangeProject={(patch, label) => {
            applyProjectChange((p) => ({ ...p, ...patch }), label);
          }}
          simTrack={simTrack}
          simSettings={effectiveSimSettings}
          onChangeSimSetting={(key, value) =>
            setSimSettings((prev) => ({ ...prev, [key]: value }))
          }
        />
      )}

      {(workspaceTab === 'transitions' || workspaceTab === 'startup') && (
        <StartupTransitionsStudio
          mode={workspaceTab === 'transitions' ? 'transitions' : 'startup'}
          project={project}
          onChangeProject={(patch, label) => {
            applyProjectChange((p) => ({ ...p, ...patch }), label);
          }}
          simTrack={simTrack}
          onOpenShadersTab={() => setWorkspaceTab('shaders')}
          onOpenBarEffectsTab={() => {
            setMiniSubTab('nav');
            setWorkspaceTab('navbar');
          }}
        />
      )}

      {workspaceTab === 'identity' && (
        <LookAndBarStudio
          mode="identity"
          project={project}
          onChangeProject={(patch, label) => {
            applyProjectChange((p) => ({ ...p, ...patch }), label);
          }}
          playerBottomBarEnabled={playerBottomBarEnabled}
          simTrack={simTrack}
          isPlaying={isPlaying}
          onTogglePlay={() => setIsPlaying((p) => !p)}
          onOpenShadersTab={() => setWorkspaceTab('shaders')}
        />
      )}

      {workspaceTab === 'shaders' && (
        <ShaderStudio
          project={project}
          simTrack={simTrack}
          onChangeProject={(patch, label) => applyProjectChange((p) => ({ ...p, ...patch }), label)}
        />
      )}

      {workspaceTab === 'export' && (
        <ManifestAndExportView
          project={project}
          onChangeProject={(patch, label) => applyProjectChange((p) => ({ ...p, ...patch }), label)}
          playerBottomBarEnabled={playerBottomBarEnabled}
          onToggleNavBar={handleToggleNavBar}
          onTogglePlayerBottomBar={handleTogglePlayerBottomBar}
          onTogglePlayerHandle={handleTogglePlayerHandle}
          onToggleMenuButton={handleToggleMenuButton}
          manualManifestJson={manualManifestJson}
          onChangeManualManifest={setManualManifestJson}
          onApplyManifestToProject={(parsed) => {
            applyProjectChange((prev) => {
              const pObj = parsed as Record<string, unknown>;
              const playerObj = (pObj.player && typeof pObj.player === 'object' ? pObj.player : {}) as Record<string, unknown>;
              return {
                ...prev,
                id: typeof pObj.id === 'string' ? pObj.id : prev.id,
                name: typeof pObj.name === 'string' ? pObj.name : prev.name,
                version: typeof pObj.version === 'string' ? pObj.version : prev.version,
                description: typeof pObj.description === 'string' ? pObj.description : prev.description,
                author: typeof pObj.author === 'string' ? pObj.author : prev.author,
                playerName: typeof playerObj.name === 'string' ? playerObj.name : prev.playerName,
                playerDim: typeof playerObj.dim === 'number' ? playerObj.dim : prev.playerDim,
                playerPadding: typeof playerObj.padding === 'number' ? playerObj.padding : prev.playerPadding,
                designWidth: typeof playerObj.designWidth === 'number' ? playerObj.designWidth : prev.designWidth,
                designHeight: typeof playerObj.designHeight === 'number' ? playerObj.designHeight : prev.designHeight,
              };
            }, 'Aplicar cambios del JSON');
            showToast('Metadatos básicos del manifest.json aplicados al editor.');
          }}
          onImportBackup={(importedProject, meta) => {
            setProject(importedProject);
            setManualManifestJson(null);
            setSimSettings({});
            commitHistory(importedProject, `Importar respaldo: ${meta.name}`);
            selectCanvasTarget({ kind: 'player' }, importedProject);
            showToast(`Respaldo cargado: ${meta.name} (v${meta.version}).`);
          }}
        />
      )}

      {/* Global Mobile Sheets (available from any studio tab) */}
      {isMobileViewport && mobileSheet === 'sections' && (
        <MobileBottomSheet
          open
          title="Secciones"
          icon={<LayoutGrid className="w-4 h-4" />}
          height={mobileSheetHeight}
          onChangeHeight={setMobileSheetHeight}
          onClose={() => setMobileSheet('none')}
          bottomOffsetClass={isCompactLandscape ? 'bottom-[40px]' : 'bottom-[60px]'}
        >
          <div className="p-3 grid grid-cols-2 gap-2">
            {personaTabs.map((item) => {
              const Icon = item.icon;
              const active = workspaceTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setWorkspaceTab(item.id);
                    setMobileSheet('none');
                  }}
                  className={`min-h-[52px] px-3 py-2 rounded-lg border flex items-center gap-2.5 text-left transition-colors ${
                    active
                      ? 'bg-[var(--studio-accent)] border-[#2680eb] text-white'
                      : 'bg-[var(--studio-bg)] border-[var(--studio-hairline)] text-[var(--studio-text)] active:bg-[var(--studio-raised)]'
                  }`}
                >
                  <Icon className="w-4.5 h-4.5 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-medium truncate">{item.label}</div>
                    {item.included !== undefined && (
                      <div
                        className={`text-[10px] leading-tight mt-0.5 ${
                          active
                            ? 'text-blue-100'
                            : item.included
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : 'text-[var(--studio-text-muted)]'
                        }`}
                      >
                        {item.included ? t.included : t.notIncluded}
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </MobileBottomSheet>
      )}

      {isMobileViewport && mobileSheet === 'status' && workspaceTab !== 'canvas' && (
        <MobileBottomSheet
          open
          title={mobileStatusTab === 'problems' ? 'Problemas' : 'Historial'}
          icon={
            mobileStatusTab === 'problems' ? (
              <AlertTriangle className="w-4 h-4" />
            ) : (
              <History className="w-4 h-4" />
            )
          }
          height={mobileSheetHeight}
          onChangeHeight={setMobileSheetHeight}
          onClose={() => setMobileSheet('none')}
          bottomOffsetClass={isCompactLandscape ? 'bottom-[40px]' : 'bottom-[60px]'}
          headerExtras={
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => setMobileStatusTab('problems')}
                className={`h-9 rounded-md text-xs font-medium flex items-center justify-center gap-1.5 ${
                  mobileStatusTab === 'problems'
                    ? 'bg-[var(--studio-accent)] text-white'
                    : 'bg-[var(--studio-card)] text-[var(--studio-text-secondary)]'
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Problemas</span>
              </button>
              <button
                type="button"
                onClick={() => setMobileStatusTab('history')}
                className={`h-9 rounded-md text-xs font-medium flex items-center justify-center gap-1.5 ${
                  mobileStatusTab === 'history'
                    ? 'bg-[var(--studio-accent)] text-white'
                    : 'bg-[var(--studio-card)] text-[var(--studio-text-secondary)]'
                }`}
              >
                <History className="w-3.5 h-3.5" />
                <span>Historial</span>
              </button>
            </div>
          }
        >
          {mobileStatusTab === 'problems' ? (
            <ProblemsPanel
              issues={activeValidationIssues}
              project={project}
              manifestBytes={liveCompiled?.stats.manifestBytes || 0}
              blockCount={liveCompiled?.stats.blockCount ?? editorAnalysis.maxListBlocks}
              maxContainerDepth={maxContainerDepth}
              fixableCount={editorAnalysis.globalDiagnostics.filter((d) => Boolean(d.fixCode)).length}
              onFixAll={handleFixAllDiagnostics}
              onSelectLayer={(layerId) => {
                setWorkspaceTab('canvas');
                handleSelectLayer(layerId, false);
                setMobileSheet('none');
              }}
              onApplyFix={handleApplyProblemFix}
            />
          ) : (
            <HistoryPanel
              entries={history}
              currentIndex={historyIndex}
              onJumpTo={handleJumpHistory}
              onUndo={handleUndo}
              onRedo={handleRedo}
            />
          )}
        </MobileBottomSheet>
      )}

      {isMobileViewport && mobileSheet === 'more' && (
        <MobileBottomSheet
          open
          title="Más"
          subtitle="Opciones del estudio"
          icon={<MoreHorizontal className="w-4 h-4" />}
          height={mobileSheetHeight}
          onChangeHeight={setMobileSheetHeight}
          onClose={() => setMobileSheet('none')}
          bottomOffsetClass={isCompactLandscape ? 'bottom-[40px]' : 'bottom-[60px]'}
        >
          <div className="p-3 space-y-2">
            {/* Clean Base Canvas direct button */}
            <button
              type="button"
              onClick={() => {
                const p = PRESET_PROJECTS.blankCanvas();
                setProject(p);
                setManualManifestJson(null);
                setSimSettings({});
                commitHistory(p, 'Nuevo Lienzo Base');
                selectCanvasTarget({ kind: 'player' }, p);
                setWorkspaceTab('canvas');
                setMobileSheet('none');
                showToast('Lienzo base limpio listo (Ctrl+Z para deshacer)');
              }}
              className="w-full min-h-[48px] px-3.5 py-2.5 rounded-lg bg-[var(--studio-bg)] border border-[var(--studio-hairline)] flex items-center gap-2.5 text-left text-xs font-medium text-[var(--studio-text)] active:bg-[var(--studio-raised)]"
            >
              <FilePlus2 className="w-4 h-4 text-[var(--studio-text-muted)] shrink-0" />
              <div>
                <div>Nuevo proyecto</div>
                <div className="text-[10px] font-normal text-[#A2A2A2]">Comenzar un lienzo base limpio</div>
              </div>
            </button>

            {/* Language Selector */}
            <LanguageSelector variant="mobile-row" />

            {/* Keyboard shortcuts */}
            <button
              type="button"
              onClick={() => {
                setMobileSheet('none');
                setShowShortcutsModal(true);
              }}
              className="w-full min-h-[48px] px-3.5 py-2.5 rounded-lg bg-[var(--studio-bg)] border border-[var(--studio-hairline)] flex items-center gap-2.5 text-xs font-medium text-[var(--studio-text)] active:bg-[var(--studio-raised)]"
            >
              <Keyboard className="w-4 h-4 text-[var(--studio-accent)] shrink-0" />
              <span>{t.shortcuts}</span>
            </button>

            {/* GitHub repository link */}
            <a
              href="https://github.com/Gh0zd/Mochy-Skin-Studio"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileSheet('none')}
              className="w-full min-h-[48px] px-3.5 py-2.5 rounded-lg bg-[var(--studio-bg)] border border-[var(--studio-hairline)] flex items-center gap-2.5 text-xs font-medium text-[var(--studio-text)] active:bg-[var(--studio-raised)]"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 shrink-0" aria-hidden="true">
                <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
              </svg>
              <span>GitHub</span>
            </a>

            {/* Gracias / Buy me a taco */}
            <button
              type="button"
              onClick={() => {
                setMobileSheet('none');
                setShowSupportModal(true);
              }}
              className="w-full min-h-[48px] px-3.5 py-2.5 rounded-[8px] bg-[#362c22] border border-[#f59e0b]/45 hover:border-[#f59e0b]/70 flex items-center gap-2.5 text-xs font-medium text-[#ffe6b3] active:bg-[#473828] active:scale-[0.98] transition-all"
            >
              <img src="/brand/taco.svg" alt="" className="w-4 h-4 shrink-0" />
              <span>Gracias</span>
            </button>
          </div>
        </MobileBottomSheet>
      )}

      {/* Persistent Mobile Bottom Navigation (all 9 workspace tabs) */}
      {isMobileViewport && (
        <nav
          aria-label="Navegación móvil del estudio"
          className={`${
            isCompactLandscape ? 'h-[40px]' : 'h-[60px]'
          } shrink-0 bg-[var(--studio-deep)]/95 backdrop-blur-md border-t border-[var(--studio-hairline)] grid grid-cols-5 safe-px safe-pb pt-0.5 px-1 gap-0.5 select-none z-50`}
        >
          {(
            [
              {
                id: 'canvas' as const,
                label: 'Lienzo',
                icon: Smartphone,
                active: workspaceTab === 'canvas' && mobileSheet === 'none',
                onClick: () => {
                  setShowBgDrawer(false);
                  setWorkspaceTab('canvas');
                  setMobileSheet('none');
                },
              },
              {
                id: 'layers' as const,
                label: `Capas (${activeLayers.length})`,
                icon: Layers,
                active: workspaceTab === 'canvas' && mobileSheet === 'layers',
                onClick: () => {
                  setShowBgDrawer(false);
                  if (workspaceTab !== 'canvas') {
                    setWorkspaceTab('canvas');
                    setMobileSheet('layers');
                  } else {
                    setMobileSheet((cur) => (cur === 'layers' ? 'none' : 'layers'));
                  }
                },
              },
              {
                id: 'inspector' as const,
                label: 'Inspector',
                icon: SlidersHorizontal,
                active: workspaceTab === 'canvas' && mobileSheet === 'inspector',
                onClick: () => {
                  setShowBgDrawer(false);
                  if (workspaceTab !== 'canvas') {
                    setWorkspaceTab('canvas');
                    setMobileSheet('inspector');
                  } else {
                    setMobileSheet((cur) => (cur === 'inspector' ? 'none' : 'inspector'));
                  }
                },
              },
              {
                id: 'sections' as const,
                label: 'Secciones',
                icon: LayoutGrid,
                active: mobileSheet === 'sections' || workspaceTab !== 'canvas',
                onClick: () => {
                  setShowBgDrawer(false);
                  setMobileSheet((cur) => (cur === 'sections' ? 'none' : 'sections'));
                },
              },
              {
                id: 'status' as const,
                label: 'Estado',
                icon: AlertTriangle,
                active: mobileSheet === 'status',
                badge: blockingErrorCount > 0 ? blockingErrorCount : warningIssueCount,
                isError: blockingErrorCount > 0,
                onClick: () => {
                  setShowBgDrawer(false);
                  setMobileSheet((cur) => (cur === 'status' ? 'none' : 'status'));
                },
              },
            ]
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={item.onClick}
                className={`relative flex flex-col items-center justify-center gap-0.5 rounded-lg text-[10px] font-medium transition-colors min-h-[36px] ${
                  item.active
                    ? 'text-[#60A5FA] bg-[#2f81f7]/15'
                    : 'text-[var(--studio-text-secondary)] active:bg-[var(--studio-card)]'
                }`}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                {!isCompactLandscape && (
                  <span className="truncate max-w-full px-0.5 leading-none mt-0.5">
                    {item.label}
                  </span>
                )}
                {'badge' in item && (item.badge ?? 0) > 0 && (
                  <span
                    className={`absolute top-1 right-2 px-1 rounded-[8px] text-[8px] font-mono tabular-nums leading-tight ${
                      item.isError ? 'bg-red-600 text-white' : 'bg-amber-500 text-slate-950'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      )}

      {/* Quick Pre-Export Bar Checklist Modal */}
      {showExportModal && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4"
          onClick={() => setShowExportModal(false)}
        >
          <div
            className="w-full max-w-2xl max-h-[90dvh] flex flex-col bg-[var(--studio-card)] border border-[var(--studio-hairline)] rounded-[8px] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 sm:px-5 py-3 border-b border-[var(--studio-hairline)] bg-[var(--studio-deep)] flex items-center justify-between gap-2 shrink-0">
              <div>
                <h3 className="text-sm font-semibold text-[var(--studio-text)]">Preparar exportación (.mochyymodule.zip)</h3>
                <p className="text-[11px] text-[var(--studio-text-secondary)]">
                  Mira en el teléfono qué barras quedarán visibles u ocultas antes de descargar.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowExportModal(false)}
                className="p-1 rounded-[6px] hover:bg-[var(--studio-hover)] text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 sm:p-5 space-y-4 overflow-y-auto">
              {manualManifestJson !== null && (
                <div className="px-3 py-2 rounded-[6px] bg-amber-500/15 border border-amber-500/40 text-[11px] text-amber-800 dark:text-amber-200 flex items-center justify-between gap-2">
                  <span>Se exportará tu <code>manifest.json</code> editado manualmente desde la pestaña Manifest.</span>
                  <button
                    type="button"
                    onClick={() => setManualManifestJson(null)}
                    className="px-2 py-0.5 rounded-[6px] bg-[var(--studio-bg)] hover:bg-[var(--studio-raised)] text-[var(--studio-text)] shrink-0"
                  >
                    Restaurar auto
                  </button>
                </div>
              )}

              <BarSwitchesPanel
                project={project}
                playerBottomBarEnabled={playerBottomBarEnabled}
                onToggleNavBar={handleToggleNavBar}
                onTogglePlayerBottomBar={handleTogglePlayerBottomBar}
                onTogglePlayerHandle={handleTogglePlayerHandle}
                onToggleMenuButton={handleToggleMenuButton}
              />

              {blockingErrorCount > 0 && (
                <div className="px-3 py-2 rounded-[6px] bg-red-950/60 border border-red-500/60 text-[11px] text-red-800 dark:text-red-200 flex items-center justify-between gap-2">
                  <span>
                    Hay {blockingErrorCount} error(es) bloqueante(s) que Mochy rechazará al importar el módulo.
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setShowExportModal(false);
                      setWorkspaceTab('canvas');
                      setRightBottomTab('problems');
                    }}
                    className="px-2 py-0.5 rounded-[6px] bg-red-600 hover:bg-red-500 text-white shrink-0 font-medium"
                  >
                    Ver Problemas
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={blockingErrorCount > 0}
                  onClick={handleQuickExportZip}
                  className="flex-1 min-w-[200px] py-2.5 px-4 rounded-[6px] bg-[var(--studio-accent)] hover:bg-[var(--studio-accent-hover)] disabled:bg-[var(--studio-raised)] disabled:text-[var(--studio-text-muted)] disabled:cursor-not-allowed text-white font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
                >
                  <FileArchive className="w-4 h-4" />
                  <span>
                    {blockingErrorCount > 0
                      ? `Exportación bloqueada (${blockingErrorCount} errores)`
                      : 'Descargar .mochyymodule.zip'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowExportModal(false);
                    setWorkspaceTab('export');
                  }}
                  className="py-2.5 px-3 rounded-[6px] bg-[var(--studio-bg)] hover:bg-[var(--studio-raised)] border border-[var(--studio-hairline)] text-[var(--studio-text)] text-xs font-medium transition-colors"
                >
                  Ver Manifest
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Studio Keyboard Shortcuts Modal (?) */}
      {showShortcutsModal && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-2.5 sm:p-4"
          onClick={() => setShowShortcutsModal(false)}
        >
          <div
            className="w-full max-w-2xl max-h-[90dvh] flex flex-col bg-[var(--studio-card)] border border-[var(--studio-hairline)] rounded-[8px] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-[var(--studio-hairline)] bg-[var(--studio-deep)] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Keyboard className="w-4 h-4 text-[var(--studio-accent)]" />
                <h3 className="text-xs font-semibold text-[var(--studio-text)]">
                  Atajos de teclado de Mochy Skin Studio
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowShortcutsModal(false)}
                className="p-1 rounded-[6px] hover:bg-[var(--studio-hover)] text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-[11px] max-h-[75vh] overflow-y-auto">
              {[
                {
                  title: 'Navegación y Lienzo',
                  rows: [
                    ['Mantener Espacio', 'Mano temporal (mover lienzo)'],
                    ['Ctrl/Cmd + + / -', 'Acercar / Alejar zoom'],
                    ['Ctrl/Cmd + 0 / 1', 'Ajustar (85%) / Tamaño real (100%)'],
                    ["Ctrl/Cmd + '", 'Mostrar / ocultar rejilla'],
                    ['Ctrl/Cmd + ;', 'Activar / desactivar Snap'],
                    ['Esc', 'Cerrar menú / volver a Mover / deseleccionar'],
                  ],
                },
                {
                  title: 'Capas y Carpetas',
                  rows: [
                    ['Ctrl/Cmd + J', 'Duplicar capa seleccionada'],
                    ['Ctrl/Cmd + D', 'Deseleccionar capas'],
                    ['Ctrl/Cmd + A', 'Seleccionar todas las capas'],
                    ['Ctrl/Cmd + G / Shift+G', 'Agrupar / Desagrupar carpeta'],
                    ['Ctrl/Cmd + E', 'Combinar hacia abajo (raster)'],
                    ['Ctrl/Cmd + [ / ]', 'Bajar / Subir orden Z (+Shift: Fondo/Frente)'],
                    ['0 – 9', 'Opacidad de capa (10%–90%, 0=100%)'],
                  ],
                },
                {
                  title: 'Edición y Color',
                  rows: [
                    ['Ctrl/Cmd + Z / Shift+Z', 'Deshacer / Rehacer'],
                    ['Ctrl/Cmd + C / V', 'Copiar / Pegar propiedades'],
                    ['X / D', 'Intercambiar FG/BG · Restablecer B/N'],
                    ['Alt + Retroceso', 'Rellenar con color frontal (FG)'],
                    ['Ctrl/Cmd + Retroceso', 'Rellenar con color de fondo (BG)'],
                    ['Flechas / Shift+Flechas', 'Mover 1 dp / 10 dp'],
                    ['Supr / Retroceso', 'Eliminar capas seleccionadas'],
                    ['Ctrl/Cmd + S', 'Preparar exportación ZIP'],
                  ],
                },
                {
                  title: 'Herramientas Mochy',
                  rows: [
                    ['V / H / Z / I', 'Mover · Mano · Zoom · Cuentagotas'],
                    ['C / U / S', 'Portada · Glass Box · Forma'],
                    ['T / K / A / B', 'Texto · Botón · Espectro · Blur'],
                    ['?', 'Abrir / cerrar esta guía de atajos'],
                  ],
                },
              ].map((sec) => (
                <div key={sec.title} className="bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] p-2.5 space-y-1.5">
                  <div className="text-[10px] font-medium text-[var(--studio-text-secondary)] border-b border-[var(--studio-hairline)] pb-1">
                    {sec.title}
                  </div>
                  {sec.rows.map(([keys, desc]) => (
                    <div key={keys} className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-[var(--studio-text-secondary)] leading-snug min-w-0">{desc}</span>
                      <kbd className="px-1.5 py-0.5 rounded-[6px] bg-[var(--studio-bg)] border border-[var(--studio-hairline)] font-mono text-[10px] text-[var(--studio-text)] shrink-0">
                        {keys}
                      </kbd>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Support / Buy me a taco Modal */}
      <SupportThanksModal
        open={showSupportModal}
        onClose={() => setShowSupportModal(false)}
      />
    </div>
  );
}
