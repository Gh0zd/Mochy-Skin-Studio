import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarIdleAnim,
  BarPressAnim,
  BarSelectAnim,
  BarShaderPreset,
  DemoTrack,
  MochyProject,
  MochySettingDef,
  MochyThemeConfig,
} from '../types/mochy';
import { DEFAULT_THEME_CONFIG } from '../data/presets';
import {
  TRANSITION_COMBO_PRESETS,
  type TransitionComboPreset,
} from '../utils/barAnimations';
import {
  BOOT_BG_OPTIONS,
  BOOT_EXIT_OPTIONS,
  BOOT_MAIN_OPTIONS,
  BOOT_OVERLAY_OPTIONS,
  BOOT_PRESET_METAS,
  BootVisualConfig,
  CustomBootRecipe,
  DEFAULT_CUSTOM_RECIPE,
  SavedCustomBootStyle,
  generateBootShaderAgsl,
  imageToLogoRows20,
  parseBootVisualConfig,
  parseLogoBootRows,
  presetToCustomRecipe,
} from '../utils/bootShaderGenerator';
import { BootCanvasPreview, BootPresetMiniThumb } from './BootCanvasPreview';
import { BAR_SHADER_PRESETS, normalizeHex6 } from '../utils/barShaderGenerator';
import { BarShaderCanvasPreview, BarShaderMiniThumb } from './BarShaderCanvasPreview';
import {
  SCREEN_SHADER_PRESETS,
  ScreenShaderPreset,
  generateScreenShaderAgsl,
  parseScreenShaderConfig,
} from '../utils/screenShaderGenerator';
import { ScreenShaderCanvasPreview, ScreenShaderMiniThumb } from './ScreenShaderCanvasPreview';
import { RangeNumberInput } from './RangeNumberInput';
import { StudioColorPickerModal } from './StudioColorPickerModal';
import { mochyHexToCss } from '../utils/colorUtils';
import {
  Bookmark,
  ChevronDown,
  Code2,
  Home,
  Image as ImageIcon,
  Library,
  Pause,
  Play,
  RotateCcw,
  Search,
  Shuffle,
  Sparkles,
  Terminal,
  Trash2,
  Zap,
} from 'lucide-react';
import { IncludeModuleToggle } from './IncludeModuleToggle';

interface StartupTransitionsStudioProps {
  project: MochyProject;
  onChangeProject: (patch: Partial<MochyProject>, label: string) => void;
  simTrack: DemoTrack;
  onOpenShadersTab?: () => void;
  onOpenBarEffectsTab?: () => void;
  mode?: 'transitions' | 'startup' | 'both';
}

type PreviewMode = 'startup' | 'tabs';
type DemoTabId = 'home' | 'search' | 'library';
type BootTab = 'presets' | 'custom' | 'saved';
type TransTab = 'combos' | 'screen';

interface TransitionProfile {
  id: string;
  title: string;
  desc: string;
  motion: 'mochy' | 'flicker' | 'glitch';
  fps: number;
  press: 'mochy' | 'flicker';
  pressAnim?: BarPressAnim;
  selectAnim?: BarSelectAnim;
  idleAnim?: BarIdleAnim;
  shaderPreset?: BarShaderPreset;
  pillOverflow?: boolean;
  screenShaderCode?: string;
  isCustom?: boolean;
}

const STORAGE_BOOT_KEY = 'mochy_studio_saved_boot_styles_v1';
const STORAGE_TRANS_KEY = 'mochy_studio_saved_transitions_v1';

const UNIQUE_MOTION_MODES: {
  id: 'mochy' | 'flicker' | 'glitch';
  title: string;
  desc: string;
  defaultFps: number;
}[] = [
  { id: 'mochy', title: 'Normal', desc: 'Deslizamiento suave original de Mochy.', defaultFps: 30 },
  { id: 'flicker', title: 'Parpadeo CRT', desc: 'Cortes rápidos tipo monitor antiguo.', defaultFps: 16 },
  { id: 'glitch', title: 'Glitch de señal', desc: 'Bandazos horizontales y línea flash.', defaultFps: 12 },
];

const QUICK_BOOT_PALETTES = [
  { label: 'Rosa / Menta', primary: '#FF2E85', secondary: '#2EF5BD', bg: '#050307' },
  { label: 'Verde CRT', primary: '#7ADFA0', secondary: '#DFF7E8', bg: '#020403' },
  { label: 'Azul Luna', primary: '#7BB8FF', secondary: '#E8F2FF', bg: '#050814' },
  { label: 'Púrpura Neón', primary: '#A855F7', secondary: '#38BDF8', bg: '#06030C' },
  { label: 'Ámbar Retro', primary: '#FFB649', secondary: '#FFF3C4', bg: '#090602' },
  { label: 'Rojo Alerta', primary: '#FF3B3B', secondary: '#FFE0E0', bg: '#090202' },
  { label: 'Vaporwave', primary: '#FF4FD8', secondary: '#38F2FF', bg: '#0B0418' },
  { label: 'Oro Vinilo', primary: '#F5C451', secondary: '#FDE68A', bg: '#090705' },
  { label: 'Cian Hielo', primary: '#22D3EE', secondary: '#E0F2FE', bg: '#03080D' },
  { label: 'Esmeralda', primary: '#10B981', secondary: '#A7F3D0', bg: '#020806' },
];

function loadSavedBootStyles(): SavedCustomBootStyle[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_BOOT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadSavedTransitions(): TransitionProfile[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_TRANS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const StartupTransitionsStudio: React.FC<StartupTransitionsStudioProps> = ({
  project,
  onChangeProject,
  simTrack,
  onOpenShadersTab,
  onOpenBarEffectsTab,
  mode = 'both',
}) => {
  const baseTheme = project.theme || DEFAULT_THEME_CONFIG();
  const startup = baseTheme.startup || DEFAULT_THEME_CONFIG().startup!;
  const motion = baseTheme.motion || 'mochy';
  const motionFps = baseTheme.motionFps ?? (motion === 'glitch' ? 12 : 18);
  const press = baseTheme.press || 'mochy';
  const accentCss = mochyHexToCss(project.look.accentColor, simTrack.accent || '#FF2E85');

  const bootVisual = useMemo(
    () => parseBootVisualConfig(startup.shaderCode),
    [startup.shaderCode]
  );

  const logoRows = useMemo(
    () => parseLogoBootRows(startup.shaderCode),
    [startup.shaderCode]
  );

  const customRecipe: CustomBootRecipe = useMemo(() => {
    if (bootVisual.preset === 'custom' && bootVisual.custom) {
      return { ...DEFAULT_CUSTOM_RECIPE, ...bootVisual.custom };
    }
    return presetToCustomRecipe(
      bootVisual.preset === 'custom' || bootVisual.preset === 'logo'
        ? 'cyber_grid'
        : bootVisual.preset
    );
  }, [bootVisual]);

  const barPressAnim: BarPressAnim = project.bar.pressAnim || 'none';
  const barSelectAnim: BarSelectAnim = project.bar.selectAnim || 'none';
  const barIdleAnim: BarIdleAnim = project.bar.idleAnim || 'none';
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
  const screenVisual = useMemo(
    () => parseScreenShaderConfig(baseTheme.screenShaderCode),
    [baseTheme.screenShaderCode]
  );
  const activeScreenMeta =
    SCREEN_SHADER_PRESETS.find((p) => p.id === screenVisual.preset) || SCREEN_SHADER_PRESETS[0];
  const hasAnyTransActive =
    motion !== 'mochy' ||
    press !== 'mochy' ||
    barPressAnim !== 'none' ||
    barSelectAnim !== 'none' ||
    barIdleAnim !== 'none' ||
    barShaderPreset !== 'none' ||
    screenVisual.preset !== 'none';
  const [transitionsEnabled, setTransitionsEnabled] = useState<boolean>(true);
  const lastTransBackupRef = useRef<{
    motion: 'mochy' | 'flicker' | 'glitch';
    motionFps: number;
    press: 'mochy' | 'flicker';
    pressAnim: BarPressAnim;
    selectAnim: BarSelectAnim;
    idleAnim: BarIdleAnim;
    shaderPreset: BarShaderPreset;
    pillOverflow: boolean;
    screenShaderCode?: string;
  }>({
    motion: motion === 'mochy' ? 'glitch' : motion,
    motionFps,
    press,
    pressAnim: barPressAnim,
    selectAnim: barSelectAnim,
    idleAnim: barIdleAnim,
    shaderPreset: barShaderPreset,
    pillOverflow: barPillOverflow,
    screenShaderCode: baseTheme.screenShaderCode,
  });
  const [logoError, setLogoError] = useState<string | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  const [previewMode, setPreviewMode] = useState<PreviewMode>(mode === 'startup' ? 'startup' : 'tabs');
  const [transTab, setTransTab] = useState<TransTab>('combos');
  const [bootTab, setBootTab] = useState<BootTab>(bootVisual.preset === 'custom' ? 'custom' : 'presets');
  const [autoLoopTabs, setAutoLoopTabs] = useState(true);
  const [showMotionAdv, setShowMotionAdv] = useState(false);
  const [showStartupAdv, setShowStartupAdv] = useState(false);
  const [activeColorPicker, setActiveColorPicker] = useState<{
    title: string;
    value: string;
    fallback: string;
    onApply: (nextHex: string) => void;
  } | null>(null);

  useEffect(() => {
    if (mode === 'startup') {
      setPreviewMode('startup');
      setBootRunId((n) => n + 1);
    } else if (mode === 'transitions') {
      setPreviewMode('tabs');
    }
  }, [mode]);

  // Saved user creations in localStorage
  const [savedBootStyles, setSavedBootStyles] = useState<SavedCustomBootStyle[]>(() => loadSavedBootStyles());
  const [newBootName, setNewBootName] = useState('');
  const [savedTransitions, setSavedTransitions] = useState<TransitionProfile[]>(() => loadSavedTransitions());
  const [newTransName, setNewTransName] = useState('');

  // Boot preview playback state
  const [bootRunId, setBootRunId] = useState(1);
  const [bootPhase, setBootPhase] = useState<'shader' | 'typing' | 'hold' | 'done'>('shader');
  const [bootProgress, setBootProgress] = useState(0);
  const [bootTimeSec, setBootTimeSec] = useState(0);
  const [typedChars, setTypedChars] = useState(0);
  const [cursorOn, setCursorOn] = useState(true);

  // Tab transition simulator state
  const [demoTab, setDemoTab] = useState<DemoTabId>('home');
  const [transitionActive, setTransitionActive] = useState<'none' | 'flicker' | 'glitch' | 'mochy'>('none');
  const [glitchFrame, setGlitchFrame] = useState(0);
  const [pressFlashStep, setPressFlashStep] = useState(0);
  const [tabSelectKey, setTabSelectKey] = useState(0);
  const [tabPressId, setTabPressId] = useState<DemoTabId | null>(null);
  const [tabPressKey, setTabPressKey] = useState(0);
  const tabTimerRef = useRef<number | null>(null);
  const pressTimerRef = useRef<number | null>(null);
  const tabPressClearRef = useRef<number | null>(null);
  const demoTabRef = useRef<DemoTabId>('home');

  useEffect(() => {
    demoTabRef.current = demoTab;
  }, [demoTab]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_BOOT_KEY, JSON.stringify(savedBootStyles));
    } catch {
      // ignore storage errors
    }
  }, [savedBootStyles]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_TRANS_KEY, JSON.stringify(savedTransitions));
    } catch {
      // ignore storage errors
    }
  }, [savedTransitions]);

  const toggleSettings = useMemo(
    () => project.settings.filter((s) => s.type === 'toggle' && s.key.trim()),
    [project.settings]
  );

  const updateTheme = (patch: Partial<MochyThemeConfig>, label: string) => {
    onChangeProject({ theme: { ...baseTheme, ...patch } }, label);
  };

  const updateStartup = (patch: Partial<NonNullable<MochyThemeConfig['startup']>>, label: string) => {
    updateTheme({ startup: { ...startup, ...patch } }, label);
  };

  const handleLogoFileUpload = (file: File) => {
    setLogoError(null);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const dataUrl = String(reader.result || '');
        const rows = await imageToLogoRows20(dataUrl);
        const nextVisual: BootVisualConfig = {
          ...bootVisual,
          preset: 'logo',
        };
        const code = generateBootShaderAgsl(nextVisual, rows);
        updateStartup(
          { enabled: true, shaderFile: 'shaders/boot.agsl', shaderCode: code },
          'Logo 20×20 en arranque'
        );
        setPreviewMode('startup');
        setBootRunId((n) => n + 1);
      } catch (err) {
        setLogoError(err instanceof Error ? err.message : 'Error al convertir imagen');
      }
    };
    reader.onerror = () => setLogoError('No se pudo leer el archivo.');
    reader.readAsDataURL(file);
  };

  const updateBootVisual = (patch: Partial<BootVisualConfig>, label: string) => {
    const nextVisual: BootVisualConfig = {
      ...bootVisual,
      ...patch,
      ...(patch.preset === 'custom'
        ? { custom: { ...customRecipe, ...(patch.custom || {}) } }
        : patch.custom
        ? { custom: { ...customRecipe, ...patch.custom } }
        : {}),
    };
    const code = generateBootShaderAgsl(nextVisual, logoRows || undefined);
    updateStartup(
      {
        enabled: true,
        shaderFile: startup.shaderFile || 'shaders/boot.agsl',
        shaderCode: code,
      },
      label
    );
    setPreviewMode('startup');
    setBootRunId((n) => n + 1);
  };

  const updateCustomRecipe = (patch: Partial<CustomBootRecipe>, label: string) => {
    const nextRecipe: CustomBootRecipe = { ...customRecipe, ...patch };
    updateBootVisual({ preset: 'custom', custom: nextRecipe }, label);
  };

  const randomizeCustomBoot = () => {
    const pal = QUICK_BOOT_PALETTES[Math.floor(Math.random() * QUICK_BOOT_PALETTES.length)];
    const bgLayer = BOOT_BG_OPTIONS[Math.floor(Math.random() * BOOT_BG_OPTIONS.length)].id;
    const mainChoices = BOOT_MAIN_OPTIONS.filter((o) => o.id !== 'none');
    const mainLayer = mainChoices[Math.floor(Math.random() * mainChoices.length)].id;
    const overlayEffect = BOOT_OVERLAY_OPTIONS[Math.floor(Math.random() * BOOT_OVERLAY_OPTIONS.length)].id;
    const exitStyle = BOOT_EXIT_OPTIONS[Math.floor(Math.random() * BOOT_EXIT_OPTIONS.length)].id;
    const nextVisual: BootVisualConfig = {
      preset: 'custom',
      primaryColor: pal.primary,
      secondaryColor: pal.secondary,
      bgColor: pal.bg,
      intensity: 3 + Math.floor(Math.random() * 5),
      showProgressBar: Math.random() > 0.35,
      scanlines: Math.random() > 0.4,
      glow: Number((0.75 + Math.random() * 0.65).toFixed(2)),
      custom: {
        bgLayer,
        mainLayer,
        overlayEffect,
        exitStyle,
        speed: Number((0.7 + Math.random() * 1.1).toFixed(1)),
        grain: Math.random() > 0.55,
        frameBorder: Math.random() > 0.5,
      },
    };
    const code = generateBootShaderAgsl(nextVisual);
    updateStartup(
      { enabled: true, shaderFile: 'shaders/boot.agsl', shaderCode: code },
      'Estilo de arranque aleatorio'
    );
    setBootTab('custom');
    setPreviewMode('startup');
    setBootRunId((n) => n + 1);
  };

  const saveCurrentBootStyle = () => {
    const label = newBootName.trim() || `Mi Arranque ${savedBootStyles.length + 1}`;
    const entry: SavedCustomBootStyle = {
      id: `boot_${Date.now()}`,
      name: label,
      visual: JSON.parse(JSON.stringify(bootVisual)),
      lines: [...(startup.lines || [])],
      power: startup.power,
      typeSpeed: startup.typeSpeed,
      hold: startup.hold,
      cursor: startup.cursor,
    };
    setSavedBootStyles((prev) => [entry, ...prev].slice(0, 20));
    setNewBootName('');
    setBootTab('saved');
  };

  const applySavedBootStyle = (s: SavedCustomBootStyle) => {
    updateTheme(
      {
        startup: {
          ...startup,
          enabled: true,
          power: s.power,
          typeSpeed: s.typeSpeed,
          hold: s.hold,
          cursor: s.cursor,
          lines: s.lines,
          shaderFile: 'shaders/boot.agsl',
          shaderCode: generateBootShaderAgsl(s.visual),
        },
      },
      `Arranque: ${s.name}`
    );
    setPreviewMode('startup');
    setBootRunId((n) => n + 1);
  };

  const toggleTransitionsEnabled = (nextEnabled: boolean) => {
    if (!nextEnabled) {
      if (hasAnyTransActive) {
        lastTransBackupRef.current = {
          motion,
          motionFps,
          press,
          pressAnim: barPressAnim,
          selectAnim: barSelectAnim,
          idleAnim: barIdleAnim,
          shaderPreset: barShaderPreset,
          pillOverflow: barPillOverflow,
          screenShaderCode: baseTheme.screenShaderCode,
        };
      }
      setTransitionsEnabled(false);
      setTransitionActive('none');
      setGlitchFrame(0);
      setPressFlashStep(0);
      onChangeProject(
        {
          theme: {
            ...baseTheme,
            motion: 'mochy',
            press: 'mochy',
            screenShaderCode: '',
            screenShaderFile: 'shaders/screen.agsl',
          },
          bar: {
            ...project.bar,
            pressAnim: 'none',
            selectAnim: 'none',
            idleAnim: 'none',
            shaderPreset: 'none',
            pillOverflow: false,
          },
        },
        'Desactivar transiciones'
      );
      return;
    }

    const saved = lastTransBackupRef.current;
    const useFallback =
      saved.motion === 'mochy' &&
      saved.press === 'mochy' &&
      saved.pressAnim === 'none' &&
      saved.selectAnim === 'none' &&
      saved.idleAnim === 'none' &&
      saved.shaderPreset === 'none' &&
      !saved.screenShaderCode?.trim();
    const nextMotion = useFallback ? 'glitch' : saved.motion;
    const nextFps = useFallback ? 12 : saved.motionFps;
    const nextPress = useFallback ? 'flicker' : saved.press;
    const nextPressAnim: BarPressAnim = useFallback ? 'pop' : saved.pressAnim;
    const nextSelectAnim: BarSelectAnim = useFallback ? 'hop' : saved.selectAnim;
    const nextIdleAnim: BarIdleAnim = useFallback ? 'breathe' : saved.idleAnim;
    const nextShaderPreset: BarShaderPreset = useFallback ? 'comet' : saved.shaderPreset;
    const nextPillOverflow = useFallback ? true : saved.pillOverflow;
    const nextScreenCode = useFallback
      ? generateScreenShaderAgsl('cyber_vignette')
      : saved.screenShaderCode || '';

    setTransitionsEnabled(true);
    setPreviewMode('tabs');
    onChangeProject(
      {
        theme: {
          ...baseTheme,
          motion: nextMotion,
          motionFps: nextFps,
          press: nextPress,
          screenShaderFile: 'shaders/screen.agsl',
          screenShaderCode: nextScreenCode,
        },
        bar: {
          ...project.bar,
          enabled:
            project.bar.enabled ||
            nextPressAnim !== 'none' ||
            nextSelectAnim !== 'none' ||
            nextIdleAnim !== 'none' ||
            nextShaderPreset !== 'none',
          pressAnim: nextPressAnim,
          selectAnim: nextSelectAnim,
          idleAnim: nextIdleAnim,
          shaderPreset: nextShaderPreset,
          pillOverflow: nextPillOverflow,
        },
      },
      'Activar transiciones'
    );
    const order: DemoTabId[] = ['home', 'search', 'library'];
    triggerTabSwitch(order[(order.indexOf(demoTab) + 1) % order.length], nextMotion, nextFps);
  };

  const updateScreenEffect = (
    patch: Partial<{
      preset: ScreenShaderPreset;
      primaryColor: string;
      secondaryColor: string;
      intensity: number;
      speed: number;
    }>,
    label: string
  ) => {
    const nextPreset = patch.preset ?? screenVisual.preset;
    const meta =
      SCREEN_SHADER_PRESETS.find((p) => p.id === nextPreset) || SCREEN_SHADER_PRESETS[0];
    const nextPri = patch.primaryColor ?? (patch.preset ? meta.primary : screenVisual.primaryColor);
    const nextSec = patch.secondaryColor ?? (patch.preset ? meta.secondary : screenVisual.secondaryColor);
    const nextInt = patch.intensity ?? (patch.preset ? meta.intensity : screenVisual.intensity);
    const nextSpd = patch.speed ?? (patch.preset ? meta.speed : screenVisual.speed);
    const nextCode =
      nextPreset === 'none'
        ? ''
        : generateScreenShaderAgsl(nextPreset, nextPri, nextSec, nextInt, nextSpd);
    setTransitionsEnabled(true);
    setPreviewMode('tabs');
    updateTheme(
      {
        screenShaderFile: 'shaders/screen.agsl',
        screenShaderCode: nextCode,
      },
      label
    );
  };

  const applyComboPreset = (combo: TransitionComboPreset) => {
    setTransitionsEnabled(true);
    setPreviewMode('tabs');
    const usesBarFeatures =
      combo.pressAnim !== 'none' ||
      combo.selectAnim !== 'none' ||
      combo.idleAnim !== 'none' ||
      combo.shaderPreset !== 'none';
    const nextScreenCode =
      combo.screenPreset === 'none' ? '' : generateScreenShaderAgsl(combo.screenPreset);
    onChangeProject(
      {
        theme: {
          ...baseTheme,
          motion: combo.motion,
          motionFps: combo.fps,
          press: combo.press,
          screenShaderFile: 'shaders/screen.agsl',
          screenShaderCode: nextScreenCode,
        },
        bar: {
          ...project.bar,
          enabled: project.bar.enabled || usesBarFeatures,
          pressAnim: combo.pressAnim,
          selectAnim: combo.selectAnim,
          idleAnim: combo.idleAnim,
          shaderPreset: combo.shaderPreset,
          shaderColor: combo.shaderColor,
          shaderSecondaryColor: combo.shaderSecondaryColor,
          shaderSpeed: combo.shaderSpeed,
          pillOverflow: combo.pillOverflow,
        },
      },
      `Estilo transición: ${combo.title}`
    );
    setTabSelectKey((k) => k + 1);
    const order: DemoTabId[] = ['home', 'search', 'library'];
    triggerTabSwitch(order[(order.indexOf(demoTab) + 1) % order.length], combo.motion, combo.fps);
  };

  const saveCurrentTransition = () => {
    const label = newTransName.trim() || `Mi Transición ${savedTransitions.length + 1}`;
    const entry: TransitionProfile = {
      id: `trans_${Date.now()}`,
      title: label,
      desc: `${motion === 'glitch' ? 'Glitch' : motion === 'flicker' ? 'Parpadeo' : 'Normal'} · ${motionFps} fps · toque ${press === 'flicker' ? 'flash' : 'normal'}`,
      motion,
      fps: motionFps,
      press,
      pressAnim: barPressAnim,
      selectAnim: barSelectAnim,
      idleAnim: barIdleAnim,
      shaderPreset: barShaderPreset,
      pillOverflow: barPillOverflow,
      screenShaderCode: baseTheme.screenShaderCode,
      isCustom: true,
    };
    setSavedTransitions((prev) => [entry, ...prev].slice(0, 15));
    setNewTransName('');
  };

  const applyTransitionProfile = (prof: TransitionProfile) => {
    setTransitionsEnabled(true);
    onChangeProject(
      {
        theme: {
          ...baseTheme,
          motion: prof.motion,
          motionFps: prof.fps,
          press: prof.press,
          ...(prof.screenShaderCode !== undefined
            ? {
                screenShaderFile: 'shaders/screen.agsl',
                screenShaderCode: prof.screenShaderCode,
              }
            : {}),
        },
        bar: {
          ...project.bar,
          enabled: project.bar.enabled || (prof.shaderPreset && prof.shaderPreset !== 'none') ? true : project.bar.enabled,
          pressAnim: prof.pressAnim ?? barPressAnim,
          selectAnim: prof.selectAnim ?? barSelectAnim,
          idleAnim: prof.idleAnim ?? barIdleAnim,
          ...(prof.shaderPreset !== undefined ? { shaderPreset: prof.shaderPreset } : {}),
          ...(prof.pillOverflow !== undefined ? { pillOverflow: prof.pillOverflow } : {}),
        },
      },
      `Perfil transición: ${prof.title}`
    );
    setPreviewMode('tabs');
    setTabSelectKey((k) => k + 1);
    const order: DemoTabId[] = ['home', 'search', 'library'];
    triggerTabSwitch(order[(order.indexOf(demoTab) + 1) % order.length], prof.motion, prof.fps);
  };

  const createToggleFor = (
    target: 'motion' | 'press' | 'startup',
    key: string,
    label: string
  ) => {
    if (project.settings.some((s) => s.key === key)) {
      if (target === 'motion') updateTheme({ motionWhen: key }, 'Vincular transición a interruptor');
      if (target === 'press') updateTheme({ pressWhen: key }, 'Vincular destello a interruptor');
      if (target === 'startup') updateStartup({ when: key }, 'Vincular arranque a interruptor');
      return;
    }
    const created: MochySettingDef = {
      key,
      label,
      type: 'toggle',
      defaultValue: 'true',
      inCustomise: project.settings.filter((s) => s.inCustomise !== false).length < 12,
    };
    const nextTheme: MochyThemeConfig = {
      ...baseTheme,
      ...(target === 'motion' ? { motionWhen: key } : {}),
      ...(target === 'press' ? { pressWhen: key } : {}),
      ...(target === 'startup' ? { startup: { ...startup, when: key } } : {}),
    };
    onChangeProject(
      { settings: [...project.settings, created], theme: nextTheme },
      `Crear interruptor "${label}"`
    );
  };

  const appendLine = (snippet: string) => {
    const cur = [...(startup.lines || [])];
    if (cur.length >= 12) return;
    cur.push(snippet);
    updateStartup({ lines: cur }, 'Añadir línea de arranque');
    setPreviewMode('startup');
    setBootRunId((n) => n + 1);
  };

  const lines = useMemo(
    () => (startup.lines || []).slice(0, 12).map((l) => l.slice(0, 48)),
    [startup.lines]
  );
  const fullTextLength = useMemo(
    () => lines.reduce((acc, ln) => acc + ln.length + 1, 0),
    [lines]
  );
  const totalEstimatedMs = useMemo(() => {
    const typingMs = fullTextLength * Math.max(4, startup.typeSpeed || 24);
    return Math.min(5000, Math.round((startup.power || 0) + typingMs + (startup.hold || 0)));
  }, [startup.power, startup.typeSpeed, startup.hold, fullTextLength]);

  // Blinking block cursor (only while viewing Arranque)
  useEffect(() => {
    if (previewMode !== 'startup' || !startup.cursor) return;
    const id = window.setInterval(() => {
      if (!document.hidden) setCursorOn((c) => !c);
    }, 420);
    return () => window.clearInterval(id);
  }, [previewMode, startup.cursor]);

  // Run animated boot preview (30fps canvas + typing, paused when hidden)
  useEffect(() => {
    if (previewMode !== 'startup') return;
    const powerMs = Math.max(200, Math.min(2500, startup.power || 900));
    const typeMs = Math.max(4, Math.min(120, startup.typeSpeed || 24));
    const holdMs = Math.max(200, Math.min(2000, startup.hold || 700));
    const typingTotalMs = Math.max(1, fullTextLength * typeMs);
    const totalMs = Math.min(5000, powerMs + typingTotalMs + holdMs);
    const start = performance.now();

    let raf = 0;
    let lastTick = 0;
    const tick = (now: number) => {
      const elapsed = now - start;
      if (elapsed >= totalMs) {
        setBootTimeSec(totalMs / 1000);
        setBootProgress(1);
        setBootPhase('done');
        setTypedChars(fullTextLength);
        return;
      }
      raf = requestAnimationFrame(tick);
      if (document.hidden || now - lastTick < 33) return;
      lastTick = now;

      setBootTimeSec(elapsed / 1000);
      setBootProgress(Math.min(1, elapsed / totalMs));
      if (elapsed < powerMs * 0.6) {
        setBootPhase('shader');
        setTypedChars(0);
      } else if (elapsed < powerMs * 0.6 + typingTotalMs) {
        setBootPhase('typing');
        const c = Math.floor((elapsed - powerMs * 0.6) / typeMs);
        setTypedChars(Math.min(fullTextLength, c));
      } else {
        setBootPhase('hold');
        setTypedChars(fullTextLength);
      }
    };
    setBootPhase('shader');
    setTypedChars(0);
    setBootProgress(0);
    setBootTimeSec(0);
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [bootRunId, previewMode, startup.power, startup.typeSpeed, startup.hold, fullTextLength]);

  const triggerTabSwitch = (
    nextTab: DemoTabId,
    overrideMotion?: 'mochy' | 'flicker' | 'glitch',
    overrideFps?: number
  ) => {
    const effMotion = overrideMotion ?? motion;
    if (tabTimerRef.current) window.clearInterval(tabTimerRef.current);
    setDemoTab(nextTab);
    setTabSelectKey((k) => k + 1);

    if (effMotion === 'mochy') {
      setTransitionActive('mochy');
      setGlitchFrame(1);
      tabTimerRef.current = window.setTimeout(() => {
        setTransitionActive('none');
        setGlitchFrame(0);
      }, 240);
      return;
    }

    const fps = Math.max(6, Math.min(30, overrideFps ?? motionFps ?? (effMotion === 'glitch' ? 12 : 18)));
    const stepMs = Math.round(1000 / fps);
    let f = 0;
    const totalFrames = effMotion === 'glitch' ? 7 : 5;
    setTransitionActive(effMotion);
    setGlitchFrame(1);
    tabTimerRef.current = window.setInterval(() => {
      f++;
      if (f >= totalFrames) {
        if (tabTimerRef.current) window.clearInterval(tabTimerRef.current);
        tabTimerRef.current = null;
        setTransitionActive('none');
        setGlitchFrame(0);
      } else {
        setGlitchFrame(f + 1);
      }
    }, stepMs);
  };

  // Auto-cycle tabs preview
  useEffect(() => {
    if (previewMode !== 'tabs' || !autoLoopTabs) return;
    const order: DemoTabId[] = ['home', 'search', 'library'];
    const id = window.setInterval(() => {
      const idx = order.indexOf(demoTabRef.current);
      triggerTabSwitch(order[(idx + 1) % order.length]);
    }, 1500);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [previewMode, autoLoopTabs, motion, motionFps]);

  useEffect(() => {
    return () => {
      if (tabTimerRef.current) window.clearInterval(tabTimerRef.current);
      if (pressTimerRef.current) window.clearInterval(pressTimerRef.current);
      if (tabPressClearRef.current) window.clearTimeout(tabPressClearRef.current);
    };
  }, []);

  const triggerPressPreview = () => {
    if (pressTimerRef.current) window.clearInterval(pressTimerRef.current);
    if (press === 'mochy') {
      setPressFlashStep(1);
      pressTimerRef.current = window.setTimeout(() => setPressFlashStep(0), 140);
      return;
    }
    let step = 1;
    setPressFlashStep(1);
    pressTimerRef.current = window.setInterval(() => {
      step++;
      if (step > 5) {
        if (pressTimerRef.current) window.clearInterval(pressTimerRef.current);
        pressTimerRef.current = null;
        setPressFlashStep(0);
      } else {
        setPressFlashStep(step);
      }
    }, 45);
  };

  const visibleLines = useMemo(() => {
    let left = typedChars;
    const out: string[] = [];
    for (const ln of lines) {
      if (left <= 0) break;
      out.push(ln.slice(0, left));
      left -= ln.length + 1;
    }
    return out;
  }, [lines, typedChars]);

  const rawLinesCount = (startup.lines || []).length;
  const hasLongLine = (startup.lines || []).some((l) => l.length > 48);

  const renderTabContent = (tab: DemoTabId) => (
    <div className="flex-1 p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="text-base font-bold text-white">
          {tab === 'home' ? 'Inicio' : tab === 'search' ? 'Buscar' : 'Biblioteca'}
        </span>
        <span className="w-6 h-6 rounded-full bg-[var(--studio-raised)]" />
      </div>

      {tab === 'home' && (
        <>
          <div className="h-28 rounded-xl bg-gradient-to-br from-[#FF2E85]/35 via-[#1C1628] to-[#0E0D14] border border-[var(--studio-hairline)] p-3 flex flex-col justify-end">
            <span className="text-[10px] text-white/65">Escuchando ahora</span>
            <span className="text-sm font-bold text-white truncate">{simTrack.title}</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="h-24 rounded-lg bg-[var(--studio-raised)] border border-[var(--studio-hairline)] p-2 flex items-end text-[10px] text-[var(--studio-text)]/75">
              Mix Diario
            </div>
            <div className="h-24 rounded-lg bg-[var(--studio-raised)] border border-[var(--studio-hairline)] p-2 flex items-end text-[10px] text-[var(--studio-text)]/75">
              Favoritos
            </div>
          </div>
        </>
      )}

      {tab === 'search' && (
        <>
          <div className="h-8 rounded-full bg-[var(--studio-raised)] border border-[var(--studio-hairline)] px-3 flex items-center text-[10px] text-[var(--studio-text)]/50">
            Buscar canciones, álbumes...
          </div>
          <div className="grid grid-cols-2 gap-2">
            {['Blues', 'Los 2000', 'Hip-hop', 'Metal', 'Synth', 'Lo-Fi'].map((g, gi) => (
              <div
                key={g}
                className="h-16 rounded-lg p-2.5 flex items-end text-[11px] font-semibold text-white"
                style={{
                  backgroundColor:
                    gi % 3 === 0
                      ? 'rgba(255,46,133,0.3)'
                      : gi % 3 === 1
                      ? 'rgba(46,245,189,0.22)'
                      : 'rgba(108,180,255,0.25)',
                }}
              >
                {g}
              </div>
            ))}
          </div>
        </>
      )}

      {tab === 'library' && (
        <>
          <div className="flex gap-1.5">
            {['Todo', 'Local', 'Listas'].map((chip) => (
              <span
                key={chip}
                className="px-2.5 py-1 rounded-full text-[10px] bg-[var(--studio-raised)] text-[var(--studio-text)]/85"
              >
                {chip}
              </span>
            ))}
          </div>
          <div className="space-y-2">
            {[simTrack.title, 'Playlist Nocturna', 'Descargas Hi-Res', 'Álbumes guardados'].map(
              (item) => (
                <div
                  key={item}
                  className="h-11 rounded-lg bg-[var(--studio-raised)] border border-[var(--studio-hairline)] px-3 flex items-center gap-2.5"
                >
                  <span className="w-6 h-6 rounded bg-[var(--studio-raised)] shrink-0" />
                  <span className="text-[11px] text-white/90 truncate">{item}</span>
                </div>
              )
            )}
          </div>
        </>
      )}

      <button
        type="button"
        onClick={triggerPressPreview}
        className="mt-auto py-2 rounded-[4px] border border-white/25 text-[11px] font-medium relative overflow-hidden"
        style={{
          backgroundColor:
            press === 'flicker'
              ? pressFlashStep === 1 || pressFlashStep === 3
                ? '#FFFFFF'
                : pressFlashStep === 2
                ? 'rgba(255,255,255,0.18)'
                : pressFlashStep === 4
                ? 'rgba(255,255,255,0.55)'
                : 'rgba(255,255,255,0.10)'
              : pressFlashStep > 0
              ? 'rgba(255,255,255,0.22)'
              : 'rgba(255,255,255,0.10)',
          color: press === 'flicker' && (pressFlashStep === 1 || pressFlashStep === 3) ? '#0B0B0F' : '#FFFFFF',
          transition: press === 'mochy' ? 'background-color 140ms ease' : 'none',
        }}
      >
        {press === 'flicker' ? 'Toca aquí (flash Parpadeo CRT)' : 'Toca aquí (toque normal)'}
      </button>
    </div>
  );

  return (
    <div className="flex-1 overflow-y-auto studio-scroll-area bg-[var(--studio-bg)] safe-px py-3 sm:p-5 studio-compact-pad">
      <div className="max-w-6xl mx-auto studio-split-grid">
        {/* Left: Controls */}
        <div className="studio-split-controls order-2 lg:order-1 space-y-3 sm:space-y-4 min-w-0">
          {/* Header */}
          <div className="bg-[var(--studio-deep)] border border-[var(--studio-hairline)] rounded-[8px] px-4 py-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="text-sm font-semibold text-white flex items-center gap-2">
                {mode === 'startup' ? (
                  <Terminal className="w-4 h-4 text-[var(--studio-text-muted)]" />
                ) : (
                  <Zap className="w-4 h-4 text-[var(--studio-text-muted)]" />
                )}
                <span>
                  {mode === 'startup'
                    ? 'Pantalla de Arranque'
                    : mode === 'transitions'
                    ? 'Transiciones y Efectos'
                    : 'Arranque y Transiciones'}
                </span>
              </h1>
              <p className="text-[11px] text-[var(--studio-text-secondary)] mt-0.5">
                {mode === 'startup'
                  ? `${BOOT_PRESET_METAS.length} estilos distintos + ${BOOT_MAIN_OPTIONS.length - 1} capas animadas + logo 20×20 en AGSL.`
                  : `${TRANSITION_COMBO_PRESETS.length} estilos rápidos · ${BAR_SHADER_PRESETS.length - 1} efectos GPU en barra · ${SCREEN_SHADER_PRESETS.length - 1} filtros de pantalla completa.`}
              </p>
            </div>
          </div>

          {/* 1. Tab & Screen Transitions */}
          {(mode === 'transitions' || mode === 'both') && (
          <section className="bg-[var(--studio-card)] border border-[var(--studio-hairline)] rounded-[8px] p-4 space-y-3 shadow-none text-xs">
            <div className="border-b border-[var(--studio-hairline)] pb-2.5 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-white">Transiciones y efectos en vivo</h2>
                <p className="text-[10px] text-[var(--studio-text-secondary)]">
                  Elige una categoría para personalizar sin mezclarlo todo.
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                {transitionsEnabled && (
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewMode('tabs');
                      const order: DemoTabId[] = ['home', 'search', 'library'];
                      triggerTabSwitch(order[(order.indexOf(demoTab) + 1) % order.length]);
                    }}
                    className="px-2.5 py-1 rounded-[6px] bg-[var(--studio-accent)] hover:bg-[var(--studio-accent)] text-white text-[10px] font-medium shrink-0"
                  >
                    Probar ahora
                  </button>
                )}
                <IncludeModuleToggle
                  checked={transitionsEnabled}
                  onChange={(next) => toggleTransitionsEnabled(next)}
                  checkedLabel="Activo"
                  uncheckedLabel="Desactivado"
                />
              </div>
            </div>

            {!transitionsEnabled ? (
              <div className="p-4 rounded-[6px] bg-[var(--studio-card)] border border-dashed border-[var(--studio-hairline)] flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="text-xs font-medium text-white">Transiciones desactivadas</div>
                  <div className="text-[11px] text-[var(--studio-text-muted)]">
                    Se exportarán en modo normal limpio de Mochy sin cortes ni animaciones extra en la barra.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => toggleTransitionsEnabled(true)}
                  className="px-3 py-1.5 rounded-[6px] bg-[var(--studio-accent)] hover:bg-[var(--studio-accent)] text-white font-medium whitespace-nowrap"
                >
                  Activar ahora
                </button>
              </div>
            ) : (
            <div className="space-y-3">
            {/* Category Tabs inside Transiciones */}
            <div className="grid grid-cols-2 gap-1 bg-[var(--studio-bg)] p-1 rounded-[6px] border border-[var(--studio-hairline)]">
              {(
                [
                  { id: 'combos' as const, label: 'Estilos rápidos' },
                  { id: 'screen' as const, label: 'Pantalla' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setTransTab(tab.id);
                    setPreviewMode('tabs');
                  }}
                  className={`py-1.5 px-2 rounded-[6px] text-[11px] transition-colors ${
                    transTab === tab.id
                      ? 'bg-[var(--studio-accent)] text-white font-medium'
                      : 'text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-[6px] bg-[var(--studio-bg)] border border-[var(--studio-hairline)] text-[10.5px] text-[var(--studio-text-secondary)]">
              <span>Los efectos GPU y animaciones de la barra inferior ahora están en <strong className="text-white">Barra</strong>.</span>
              {onOpenBarEffectsTab && (
                <button
                  type="button"
                  onClick={onOpenBarEffectsTab}
                  className="px-2 py-0.5 rounded-[6px] bg-[var(--studio-card)] hover:bg-[var(--studio-hover)] border border-[#4E4E4E] text-[var(--studio-text)] font-medium whitespace-nowrap"
                >
                  Abrir barra
                </button>
              )}
            </div>

            {/* Category 1: Estilos rápidos (1 clic) */}
            {transTab === 'combos' && (
            <div className="space-y-1.5">
              <div className="text-[10.5px] font-medium text-[var(--studio-text-secondary)]">Estilos rápidos (1 clic)</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {TRANSITION_COMBO_PRESETS.map((combo) => {
                  const active =
                    motion === combo.motion &&
                    motionFps === combo.fps &&
                    press === combo.press &&
                    barPressAnim === combo.pressAnim &&
                    barSelectAnim === combo.selectAnim &&
                    barIdleAnim === combo.idleAnim &&
                    barShaderPreset === combo.shaderPreset &&
                    barPillOverflow === combo.pillOverflow &&
                    screenVisual.preset === combo.screenPreset;
                  const screenMeta =
                    SCREEN_SHADER_PRESETS.find((s) => s.id === combo.screenPreset) ||
                    SCREEN_SHADER_PRESETS[0];
                  return (
                    <button
                      key={combo.id}
                      type="button"
                      onClick={() => applyComboPreset(combo)}
                      className={`p-2 rounded-[6px] border text-left transition-colors space-y-1 ${
                        active
                          ? 'bg-[#2680eb]/20 border-[var(--studio-accent)] text-white'
                          : 'bg-[var(--studio-bg)] hover:bg-[var(--studio-hover)] border-[var(--studio-hairline)] text-[var(--studio-text)]'
                      }`}
                    >
                      <div className="space-y-0.5">
                        <ScreenShaderMiniThumb
                          preset={combo.screenPreset}
                          primary={screenMeta.primary}
                          secondary={screenMeta.secondary}
                        />
                        <BarShaderMiniThumb
                          preset={combo.shaderPreset}
                          primary={combo.shaderColor}
                          secondary={combo.shaderSecondaryColor}
                        />
                      </div>
                      <div className="text-[11px] font-semibold flex items-center justify-between gap-1">
                        <span className="truncate">{combo.title}</span>
                        {active && <span className="w-1.5 h-1.5 rounded-full bg-[#4EA1FF] shrink-0" />}
                      </div>
                      <div className="text-[9.5px] text-[var(--studio-text-secondary)] leading-snug line-clamp-2">
                        {combo.desc}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
            )}

            {/* Category 3: Pantalla completa (theme.screen + motion cuts + press flash) */}
            {transTab === 'screen' && (
            <div className="space-y-3">
            <div className="p-2.5 rounded-[6px] bg-[var(--studio-bg)] border border-[#3C5878] space-y-2.5">
              <div>
                <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[var(--studio-text-muted)]" />
                  <span title="theme.screen">Efectos de pantalla completa</span>
                </div>
                <div className="text-[10px] text-[var(--studio-text-secondary)]">
                  {SCREEN_SHADER_PRESETS.length - 1} filtros GPU reales con vista previa 1:1 sobre toda la app y el reproductor.
                </div>
                <div className="mt-1.5 px-2 py-1 rounded-[6px] bg-[#232930] border border-[#3C5878] text-[9.5px] text-[#B9D4F2] leading-snug">
                  Solo Android 13+. Al animarse a 30 fps sobre toda la pantalla consume más RAM/batería; los marcados <span className="font-semibold text-white">Ligero (1×)</span> son los más livianos (o usa <span className="font-semibold text-white">Barra GPU</span> para gastar casi nada).
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {SCREEN_SHADER_PRESETS.map((sp) => {
                  const active = screenVisual.preset === sp.id;
                  const isMedium = sp.ramCost === 'Medio (3×)';
                  return (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() =>
                        updateScreenEffect(
                          { preset: sp.id },
                          `Efecto pantalla: ${sp.title}`
                        )
                      }
                      className={`p-2 rounded-[6px] border text-left transition-colors space-y-1 ${
                        active
                          ? 'bg-[#2680eb]/20 border-[var(--studio-accent)] text-white'
                          : 'bg-[var(--studio-bg)] hover:bg-[var(--studio-hover)] border-[var(--studio-hairline)] text-[var(--studio-text)]'
                      }`}
                    >
                      <ScreenShaderMiniThumb
                        preset={sp.id}
                        primary={active ? screenVisual.primaryColor : sp.primary}
                        secondary={active ? screenVisual.secondaryColor : sp.secondary}
                      />
                      <div className="text-[11px] font-semibold flex items-center justify-between gap-1">
                        <span className="truncate">{sp.title}</span>
                        {active && <span className="w-1.5 h-1.5 rounded-full bg-[#4EA1FF] shrink-0" />}
                      </div>
                      <div className="text-[9.5px] text-[var(--studio-text-secondary)] leading-snug line-clamp-2">
                        {sp.desc}
                      </div>
                      {sp.id !== 'none' && (
                        <div className="pt-0.5">
                          <span
                            className={`inline-block px-1.5 py-[1px] rounded-[6px] text-[8.5px] font-medium border ${
                              isMedium
                                ? 'bg-[#3A2C1D] border-[#7A5428] text-[#F4C47C]'
                                : 'bg-[#1F2D27] border-[#355A49] text-[#9BE0BD]'
                            }`}
                          >
                            {sp.ramCost}
                          </span>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              {screenVisual.preset !== 'none' && (
                <div className="pt-2 border-t border-[var(--studio-hairline)] grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end">
                  <div className="flex flex-wrap items-center gap-3 text-[10.5px]">
                    <button
                      type="button"
                      onClick={() =>
                        setActiveColorPicker({
                          title: 'Color principal · Pantalla',
                          value: screenVisual.primaryColor,
                          fallback: activeScreenMeta.primary,
                          onApply: (hex) =>
                            updateScreenEffect(
                              { primaryColor: hex.toUpperCase() },
                              'Color principal pantalla'
                            ),
                        })
                      }
                      className="flex items-center gap-1.5 text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] cursor-pointer"
                    >
                      <span
                        className="w-6 h-5 rounded-[6px] border border-[var(--studio-hairline)] shrink-0"
                        style={{ backgroundColor: screenVisual.primaryColor }}
                      />
                      <span>Principal</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveColorPicker({
                          title: 'Color secundario · Pantalla',
                          value: screenVisual.secondaryColor,
                          fallback: activeScreenMeta.secondary,
                          onApply: (hex) =>
                            updateScreenEffect(
                              { secondaryColor: hex.toUpperCase() },
                              'Color secundario pantalla'
                            ),
                        })
                      }
                      className="flex items-center gap-1.5 text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] cursor-pointer"
                    >
                      <span
                        className="w-6 h-5 rounded-[6px] border border-[var(--studio-hairline)] shrink-0"
                        style={{ backgroundColor: screenVisual.secondaryColor }}
                      />
                      <span>Secundario</span>
                    </button>
                  </div>
                  <RangeNumberInput
                    label="Intensidad"
                    value={Math.round(screenVisual.intensity * 100)}
                    min={20}
                    max={100}
                    step={5}
                    unit="%"
                    defaultValue={Math.round(activeScreenMeta.intensity * 100)}
                    showSlider
                    compact
                    onChange={(pct) =>
                      updateScreenEffect(
                        { intensity: Number((pct / 100).toFixed(2)) },
                        'Intensidad pantalla completa'
                      )
                    }
                  />
                  <RangeNumberInput
                    label="Velocidad"
                    value={Math.round(screenVisual.speed * 100)}
                    min={40}
                    max={250}
                    step={5}
                    unit="%"
                    defaultValue={Math.round(activeScreenMeta.speed * 100)}
                    showSlider
                    compact
                    onChange={(pct) =>
                      updateScreenEffect(
                        { speed: Number((pct / 100).toFixed(2)) },
                        'Velocidad pantalla completa'
                      )
                    }
                  />
                </div>
              )}
            </div>

            {/* 3 Unique Mochy Transitions (No duplicates) */}
            <div className="pt-2 border-t border-[var(--studio-hairline)] space-y-1.5">
            <div className="text-[10.5px] font-medium text-[var(--studio-text-secondary)]">Corte de cambio entre pantallas (límite Mochy: 3 modos)</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {UNIQUE_MOTION_MODES.map((opt) => {
                const active = motion === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      updateTheme(
                        {
                          motion: opt.id,
                          ...(opt.id !== 'mochy' && (!baseTheme.motionFps || baseTheme.motionFps === 30)
                            ? { motionFps: opt.defaultFps }
                            : {}),
                        },
                        `Transición ${opt.title}`
                      );
                      setPreviewMode('tabs');
                      const order: DemoTabId[] = ['home', 'search', 'library'];
                      triggerTabSwitch(order[(order.indexOf(demoTab) + 1) % order.length], opt.id, opt.defaultFps);
                    }}
                    className={`p-2.5 rounded-[6px] border text-left transition-colors ${
                      active
                        ? 'bg-[#2680eb]/20 border-[var(--studio-accent)] text-white'
                        : 'bg-[var(--studio-bg)] hover:bg-[var(--studio-hover)] border-[var(--studio-hairline)] text-[var(--studio-text)]'
                    }`}
                  >
                    <div className="text-xs font-semibold flex items-center justify-between gap-1">
                      <span>{opt.title}</span>
                      {active && <span className="w-1.5 h-1.5 rounded-full bg-[#4EA1FF]" />}
                    </div>
                    <div className="text-[10px] text-[var(--studio-text-secondary)] mt-0.5 leading-snug">{opt.desc}</div>
                  </button>
                );
              })}
            </div>
            </div>

            {motion !== 'mochy' && (
              <RangeNumberInput
                label="Velocidad de cortes (FPS)"
                value={motionFps}
                min={6}
                max={30}
                step={1}
                unit="fps"
                defaultValue={motion === 'glitch' ? 12 : 16}
                showSlider
                compact
                onChange={(fps) => {
                  updateTheme({ motionFps: fps }, 'FPS de transición');
                  setPreviewMode('tabs');
                }}
              />
            )}

            {/* Tap Press Flash (2 Unique Mochy Modes) */}
            <div className="pt-2.5 border-t border-[var(--studio-hairline)] flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-white">Destello al tocar botones</div>
                <div className="text-[10px] text-[var(--studio-text-secondary)]">Flash breve cuando pulsas un botón.</div>
              </div>
              <div className="flex gap-1 bg-[var(--studio-bg)] p-0.5 rounded-[6px] border border-[var(--studio-hairline-strong)]">
                {(
                  [
                    { id: 'mochy' as const, label: 'Normal' },
                    { id: 'flicker' as const, label: 'Parpadeo' },
                  ] as const
                ).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      updateTheme({ press: p.id }, `Destello: ${p.label}`);
                      setPreviewMode('tabs');
                    }}
                    className={`px-2.5 py-1 rounded-[6px] text-[11px] ${
                      press === p.id ? 'bg-[var(--studio-accent)] text-white font-medium' : 'text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)]'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
                </div>
              </div>
            </div>
            )}



            {/* Saved Custom Combinations (inside Estilos rápidos category) */}
            {transTab === 'combos' && savedTransitions.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {savedTransitions.map((prof) => (
                  <div
                    key={prof.id}
                    className="inline-flex items-center gap-1 bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-1 text-[10px]"
                  >
                    <button
                      type="button"
                      onClick={() => applyTransitionProfile(prof)}
                      className="text-[var(--studio-text)] hover:text-[var(--studio-text)]"
                    >
                      {prof.title}
                    </button>
                    <button
                      type="button"
                      title="Eliminar"
                      onClick={() => setSavedTransitions((prev) => prev.filter((x) => x.id !== prof.id))}
                      className="text-[#888] hover:text-red-400"
                    >
                      <Trash2 className="w-2.5 h-2.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {transTab === 'combos' && (
            <button
              type="button"
              onClick={() => setShowMotionAdv((v) => !v)}
              className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-[6px] bg-[var(--studio-card-soft)] hover:bg-[var(--studio-deep)] border border-[var(--studio-hairline)] text-[10px] text-[var(--studio-text-secondary)]"
            >
              <span>Más opciones (guardar combinación e interruptores)</span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showMotionAdv ? 'rotate-180' : ''}`} />
            </button>
            )}

            {transTab === 'combos' && showMotionAdv && (
              <div className="p-2.5 rounded-[6px] bg-[var(--studio-raised)] border border-[var(--studio-hairline-strong)] space-y-2.5 text-[11px]">
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={newTransName}
                    onChange={(e) => setNewTransName(e.target.value)}
                    placeholder="Guardar combinación actual (ej. Mi Glitch)"
                    className="flex-1 min-w-[160px] bg-[var(--studio-deep)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-1 text-[11px] text-[var(--studio-text)]"
                  />
                  <button
                    type="button"
                    onClick={saveCurrentTransition}
                    className="px-2.5 py-1 rounded-[6px] bg-[var(--studio-card)] hover:bg-[var(--studio-raised)] border border-[var(--studio-hairline)] text-[10px] text-[var(--studio-text)] inline-flex items-center gap-1"
                  >
                    <Bookmark className="w-3 h-3" />
                    <span>Guardar</span>
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[var(--studio-text-secondary)] min-w-[140px]">Interruptor transición:</span>
                  <select
                    value={baseTheme.motionWhen || ''}
                    onChange={(e) =>
                      updateTheme({ motionWhen: e.target.value || undefined }, 'Condición transición')
                    }
                    className="flex-1 bg-[var(--studio-deep)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-1 text-[var(--studio-text)]"
                  >
                    <option value="">Siempre activa</option>
                    {toggleSettings.map((s) => (
                      <option key={s.key} value={s.key}>
                        {s.label} (${s.key})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => createToggleFor('motion', 'fx_motion', 'Transiciones animadas')}
                    className="px-2 py-1 rounded-[6px] bg-[var(--studio-raised)] hover:bg-[var(--studio-raised)] text-[10px] text-[var(--studio-text)] whitespace-nowrap"
                  >
                    + Crear
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[var(--studio-text-secondary)] min-w-[140px]">Interruptor destello:</span>
                  <select
                    value={baseTheme.pressWhen || ''}
                    onChange={(e) =>
                      updateTheme({ pressWhen: e.target.value || undefined }, 'Condición destello')
                    }
                    className="flex-1 bg-[var(--studio-deep)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-1 text-[var(--studio-text)]"
                  >
                    <option value="">Siempre activo</option>
                    {toggleSettings.map((s) => (
                      <option key={s.key} value={s.key}>
                        {s.label} (${s.key})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => createToggleFor('press', 'fx_press', 'Destello al tocar')}
                    className="px-2 py-1 rounded-[6px] bg-[var(--studio-raised)] hover:bg-[var(--studio-raised)] text-[10px] text-[var(--studio-text)] whitespace-nowrap"
                  >
                    + Crear
                  </button>
                </div>
              </div>
            )}
            </div>
            )}
          </section>
          )}

          {/* 2. Cold-Start Boot Screen */}
          {(mode === 'startup' || mode === 'both') && (
          <section className="bg-[var(--studio-card)] border border-[var(--studio-hairline)] rounded-[8px] p-4 space-y-3.5 shadow-none text-xs">
            <div className="flex items-center justify-between gap-2 border-b border-[var(--studio-hairline)] pb-2.5">
              <div>
                <h2 className="text-sm font-semibold text-white flex items-center gap-1.5">
                  <Terminal className="w-4 h-4 text-[var(--studio-text-muted)]" />
                  <span>Pantalla de arranque</span>
                </h2>
                <p className="text-[10.5px] text-[var(--studio-text-secondary)]">
                  {`${BOOT_PRESET_METAS.length} estilos distintos o crea el tuyo por capas en `}<code className="text-[var(--studio-text)]">boot.agsl</code>.
                  <span className="text-[var(--studio-text-muted)]"> (Mochy no permite fotos/GIFs directos en arranque, solo AGSL + texto; abajo puedes convertir un logo a pixel art 20×20.)</span>
                </p>
              </div>
              <IncludeModuleToggle
                checked={Boolean(startup.enabled)}
                onChange={(next) => {
                  updateStartup({ enabled: next }, 'Activar pantalla de arranque');
                  setPreviewMode('startup');
                  if (next) setBootRunId((n) => n + 1);
                }}
                checkedLabel="Activo"
                uncheckedLabel="Desactivado"
              />
            </div>

            {!startup.enabled ? (
              <div className="p-4 rounded-[6px] bg-[var(--studio-card)] border border-dashed border-[var(--studio-hairline)] flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="text-xs font-medium text-white">Pantalla de arranque desactivada</div>
                  <div className="text-[11px] text-[var(--studio-text-muted)]">
                    {`Actívala para explorar los ${BOOT_PRESET_METAS.length} estilos distintos o crear tu propia animación por capas.`}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const p = BOOT_PRESET_METAS[0];
                    updateTheme(
                      {
                        startup: {
                          enabled: true,
                          power: p.power,
                          typeSpeed: p.typeSpeed,
                          hold: p.hold,
                          cursor: p.cursor,
                          lines: p.lines,
                          shaderFile: 'shaders/boot.agsl',
                          shaderCode: generateBootShaderAgsl(p.visual),
                        },
                      },
                      'Activar arranque Ventanas Glitch'
                    );
                    setPreviewMode('startup');
                    setBootRunId((n) => n + 1);
                  }}
                  className="px-3 py-1.5 rounded-[6px] bg-[var(--studio-accent)] hover:bg-[var(--studio-accent)] text-white font-medium whitespace-nowrap"
                >
                  Activar ahora
                </button>
              </div>
            ) : (
              <div className="space-y-3.5">
                {/* Mode Tabs: Presets / Custom Builder / Saved */}
                <div className="grid grid-cols-3 gap-1 bg-[var(--studio-bg)] p-0.5 rounded-[6px] border border-[var(--studio-hairline)]">
                  <button
                    type="button"
                    onClick={() => setBootTab('presets')}
                    className={`py-1.5 rounded-[6px] text-[10.5px] font-medium ${
                      bootTab === 'presets' ? 'bg-[var(--studio-accent)] text-white' : 'text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)]'
                    }`}
                  >
                    {`Estilos (${BOOT_PRESET_METAS.length})`}
                  </button>
                  <button
                    type="button"
                    onClick={() => setBootTab('custom')}
                    className={`py-1.5 rounded-[6px] text-[10.5px] font-medium ${
                      bootTab === 'custom' ? 'bg-[var(--studio-accent)] text-white' : 'text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)]'
                    }`}
                  >
                    Crear mi propio
                  </button>
                  <button
                    type="button"
                    onClick={() => setBootTab('saved')}
                    className={`py-1.5 rounded-[6px] text-[10.5px] font-medium ${
                      bootTab === 'saved' ? 'bg-[var(--studio-accent)] text-white' : 'text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)]'
                    }`}
                  >
                    Guardados ({savedBootStyles.length})
                  </button>
                </div>

                {/* Tab 1: 14 Presets */}
                {bootTab === 'presets' && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-[260px] overflow-y-auto pr-1">
                    {BOOT_PRESET_METAS.map((p) => {
                      const active = bootVisual.preset === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            updateTheme(
                              {
                                startup: {
                                  ...startup,
                                  enabled: true,
                                  power: p.power,
                                  typeSpeed: p.typeSpeed,
                                  hold: p.hold,
                                  cursor: p.cursor,
                                  lines: p.lines,
                                  shaderFile: 'shaders/boot.agsl',
                                  shaderCode: generateBootShaderAgsl(p.visual),
                                },
                              },
                              `Preset Arranque: ${p.title}`
                            );
                            setPreviewMode('startup');
                            setBootRunId((n) => n + 1);
                          }}
                          className={`p-2 rounded-[6px] border text-left flex items-center gap-2 transition-colors ${
                            active
                              ? 'bg-[#2680eb]/20 border-[var(--studio-accent)] text-white'
                              : 'bg-[var(--studio-bg)] hover:bg-[var(--studio-hover)] border-[var(--studio-hairline)] text-[var(--studio-text)]'
                          }`}
                        >
                          <BootPresetMiniThumb
                            preset={p.id}
                            primary={p.visual.primaryColor}
                            secondary={p.visual.secondaryColor}
                            bg={p.visual.bgColor}
                          />
                          <div className="min-w-0">
                            <div className="font-medium text-[10.5px] truncate">{p.title}</div>
                            <div className="text-[9px] text-[var(--studio-text-muted)] truncate">{p.subtitle}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Tab 2: Custom AGSL Layer Builder */}
                {bootTab === 'custom' && (
                  <div className="p-3 rounded-[6px] bg-[var(--studio-card)] border border-[var(--studio-hairline-strong)] space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-white">
                        Compositor de capas (genera AGSL real)
                      </span>
                      <button
                        type="button"
                        onClick={randomizeCustomBoot}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] bg-[var(--studio-card)] hover:bg-[var(--studio-raised)] border border-[var(--studio-hairline)] text-[10px] text-[var(--studio-text)]"
                      >
                        <Shuffle className="w-3 h-3" />
                        <span>Aleatorio</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[10.5px]">
                      <label className="space-y-1">
                        <span className="text-[var(--studio-text-secondary)] block">Fondo base</span>
                        <select
                          value={customRecipe.bgLayer}
                          onChange={(e) =>
                            updateCustomRecipe({ bgLayer: e.target.value as CustomBootRecipe['bgLayer'] }, 'Fondo arranque')
                          }
                          className="w-full bg-[var(--studio-deep)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-1.5 text-[var(--studio-text)]"
                        >
                          {BOOT_BG_OPTIONS.map((o) => (
                            <option key={o.id} value={o.id}>{o.label}</option>
                          ))}
                        </select>
                      </label>

                      <label className="space-y-1">
                        <span className="text-[var(--studio-text-secondary)] block">Capa animada principal</span>
                        <select
                          value={customRecipe.mainLayer}
                          onChange={(e) =>
                            updateCustomRecipe({ mainLayer: e.target.value as CustomBootRecipe['mainLayer'] }, 'Capa principal arranque')
                          }
                          className="w-full bg-[var(--studio-deep)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-1.5 text-[var(--studio-text)]"
                        >
                          {BOOT_MAIN_OPTIONS.map((o) => (
                            <option key={o.id} value={o.id}>{o.label}</option>
                          ))}
                        </select>
                      </label>

                      <label className="space-y-1">
                        <span className="text-[var(--studio-text-secondary)] block">Efecto encima</span>
                        <select
                          value={customRecipe.overlayEffect}
                          onChange={(e) =>
                            updateCustomRecipe({ overlayEffect: e.target.value as CustomBootRecipe['overlayEffect'] }, 'Efecto arranque')
                          }
                          className="w-full bg-[var(--studio-deep)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-1.5 text-[var(--studio-text)]"
                        >
                          {BOOT_OVERLAY_OPTIONS.map((o) => (
                            <option key={o.id} value={o.id}>{o.label}</option>
                          ))}
                        </select>
                      </label>

                      <label className="space-y-1">
                        <span className="text-[var(--studio-text-secondary)] block">Forma de salida</span>
                        <select
                          value={customRecipe.exitStyle}
                          onChange={(e) =>
                            updateCustomRecipe({ exitStyle: e.target.value as CustomBootRecipe['exitStyle'] }, 'Salida arranque')
                          }
                          className="w-full bg-[var(--studio-deep)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-1.5 text-[var(--studio-text)]"
                        >
                          {BOOT_EXIT_OPTIONS.map((o) => (
                            <option key={o.id} value={o.id}>{o.label}</option>
                          ))}
                        </select>
                      </label>
                    </div>

                    <RangeNumberInput
                      label="Velocidad de animación"
                      value={Math.round(customRecipe.speed * 100)}
                      min={40}
                      max={250}
                      step={10}
                      unit="%"
                      defaultValue={100}
                      showSlider
                      compact
                      onChange={(val) => updateCustomRecipe({ speed: val / 100 }, 'Velocidad arranque')}
                    />

                    <div className="flex flex-wrap gap-4 text-[11px] text-[var(--studio-text)]">
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={customRecipe.grain}
                          onChange={(e) => updateCustomRecipe({ grain: e.target.checked }, 'Grano arranque')}
                        />
                        <span>Ruido estático / grano</span>
                      </label>
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={customRecipe.frameBorder}
                          onChange={(e) => updateCustomRecipe({ frameBorder: e.target.checked }, 'Marco arranque')}
                        />
                        <span>Marco de pantalla</span>
                      </label>
                    </div>

                    {/* Optional image → 20x20 retro AGSL logo converter */}
                    <div className="p-2.5 rounded-[6px] bg-[var(--studio-bg)] border border-dashed border-[var(--studio-hairline)] flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[10.5px] font-medium text-white flex items-center gap-1.5">
                          <ImageIcon className="w-3.5 h-3.5 text-[var(--studio-text-muted)] shrink-0" />
                          <span>Convertir logo / imagen a pixel art AGSL (20×20)</span>
                        </div>
                        <div className="text-[9.5px] text-[var(--studio-text-muted)]">
                          Mochy no admite imágenes directas en arranque: convierte tu PNG/JPG en una silueta compatible.
                        </div>
                        {logoError && (
                          <div className="text-[9.5px] text-rose-400 mt-0.5">{logoError}</div>
                        )}
                      </div>
                      <input
                        ref={logoInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleLogoFileUpload(file);
                          e.target.value = '';
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => logoInputRef.current?.click()}
                        className="px-2.5 py-1 rounded-[6px] bg-[var(--studio-card)] hover:bg-[#4B4B4B] border border-[var(--studio-hairline)] text-[10px] text-white whitespace-nowrap"
                      >
                        Subir imagen…
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1 border-t border-[var(--studio-hairline)]">
                      <input
                        type="text"
                        value={newBootName}
                        onChange={(e) => setNewBootName(e.target.value)}
                        placeholder="Nombre para guardar (ej. Mi Intro VHS)"
                        className="flex-1 min-w-[160px] bg-[var(--studio-deep)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-1 text-[11px] text-[var(--studio-text)]"
                      />
                      <button
                        type="button"
                        onClick={saveCurrentBootStyle}
                        className="px-3 py-1 rounded-[6px] bg-[var(--studio-accent)] hover:bg-[var(--studio-accent)] text-[10px] text-white font-medium inline-flex items-center gap-1"
                      >
                        <Bookmark className="w-3 h-3" />
                        <span>Guardar estilo</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Tab 3: Saved Custom Styles */}
                {bootTab === 'saved' && (
                  <div className="space-y-2">
                    {savedBootStyles.length === 0 ? (
                      <div className="p-4 rounded-[6px] bg-[var(--studio-bg)] border border-dashed border-[var(--studio-hairline)] text-center text-[11px] text-[var(--studio-text-muted)]">
                        Aún no has guardado estilos propios. Ve a <strong>Crear mi propio</strong> y pulsa <strong>Guardar estilo</strong>.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[220px] overflow-y-auto">
                        {savedBootStyles.map((s) => (
                          <div
                            key={s.id}
                            className="p-2 rounded-[6px] bg-[var(--studio-bg)] border border-[var(--studio-hairline)] flex items-center gap-2 justify-between"
                          >
                            <button
                              type="button"
                              onClick={() => applySavedBootStyle(s)}
                              className="flex items-center gap-2 min-w-0 flex-1 text-left"
                            >
                              <BootPresetMiniThumb
                                preset={s.visual.preset}
                                primary={s.visual.primaryColor}
                                secondary={s.visual.secondaryColor}
                                bg={s.visual.bgColor}
                              />
                              <span className="text-[11px] font-medium text-white truncate">{s.name}</span>
                            </button>
                            <button
                              type="button"
                              title="Eliminar"
                              onClick={() => setSavedBootStyles((prev) => prev.filter((x) => x.id !== s.id))}
                              className="p-1 text-[var(--studio-text-muted)] hover:text-red-400"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Colors & Visual Tweaks */}
                <div className="p-3 rounded-[6px] bg-[var(--studio-card)] border border-[var(--studio-hairline-strong)] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-[var(--studio-text)]">Colores y aspecto visual</span>
                    <div className="flex flex-wrap gap-1">
                      {QUICK_BOOT_PALETTES.map((pal) => (
                        <button
                          key={pal.label}
                          type="button"
                          title={pal.label}
                          onClick={() =>
                            updateBootVisual(
                              {
                                primaryColor: pal.primary,
                                secondaryColor: pal.secondary,
                                bgColor: pal.bg,
                              },
                              `Paleta arranque: ${pal.label}`
                            )
                          }
                          className="w-4.5 h-4.5 rounded-[6px] border border-white/20 overflow-hidden flex"
                        >
                          <span className="w-1/2 h-full" style={{ backgroundColor: pal.primary }} />
                          <span className="w-1/2 h-full" style={{ backgroundColor: pal.secondary }} />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setActiveColorPicker({
                          title: 'Color principal · Arranque',
                          value: bootVisual.primaryColor,
                          fallback: '#7ADFA0',
                          onApply: (hex) =>
                            updateBootVisual({ primaryColor: hex }, 'Color principal arranque'),
                        })
                      }
                      className="flex items-center gap-2 bg-[var(--studio-deep)] hover:bg-[var(--studio-bg)] border border-[var(--studio-hairline-strong)] rounded-[6px] px-2 py-1.5 cursor-pointer text-left"
                    >
                      <span
                        className="w-4 h-4 rounded-[6px] border border-[var(--studio-hairline-strong)] shrink-0"
                        style={{ backgroundColor: bootVisual.primaryColor }}
                      />
                      <span className="text-[10px] text-[var(--studio-text)] truncate">Principal</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveColorPicker({
                          title: 'Color secundario · Arranque',
                          value: bootVisual.secondaryColor,
                          fallback: '#D9FFE8',
                          onApply: (hex) =>
                            updateBootVisual({ secondaryColor: hex }, 'Color secundario arranque'),
                        })
                      }
                      className="flex items-center gap-2 bg-[var(--studio-deep)] hover:bg-[var(--studio-bg)] border border-[var(--studio-hairline-strong)] rounded-[6px] px-2 py-1.5 cursor-pointer text-left"
                    >
                      <span
                        className="w-4 h-4 rounded-[6px] border border-[var(--studio-hairline-strong)] shrink-0"
                        style={{ backgroundColor: bootVisual.secondaryColor }}
                      />
                      <span className="text-[10px] text-[var(--studio-text)] truncate">Secundario</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveColorPicker({
                          title: 'Color fondo · Arranque',
                          value: bootVisual.bgColor,
                          fallback: '#000000',
                          onApply: (hex) =>
                            updateBootVisual({ bgColor: hex }, 'Color fondo arranque'),
                        })
                      }
                      className="flex items-center gap-2 bg-[var(--studio-deep)] hover:bg-[var(--studio-bg)] border border-[var(--studio-hairline-strong)] rounded-[6px] px-2 py-1.5 cursor-pointer text-left"
                    >
                      <span
                        className="w-4 h-4 rounded-[6px] border border-[var(--studio-hairline-strong)] shrink-0"
                        style={{ backgroundColor: bootVisual.bgColor }}
                      />
                      <span className="text-[10px] text-[var(--studio-text)] truncate">Fondo</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <RangeNumberInput
                      label={bootVisual.preset === 'glitch_popup' || customRecipe.mainLayer === 'windows' ? 'Cantidad de ventanas' : 'Densidad / Elementos'}
                      value={bootVisual.intensity}
                      min={2}
                      max={8}
                      step={1}
                      defaultValue={6}
                      showSlider
                      compact
                      onChange={(val) => updateBootVisual({ intensity: val }, 'Densidad arranque')}
                    />
                    <RangeNumberInput
                      label="Brillo / Intensidad"
                      value={Math.round(bootVisual.glow * 100)}
                      min={30}
                      max={160}
                      step={5}
                      unit="%"
                      defaultValue={100}
                      showSlider
                      compact
                      onChange={(val) => updateBootVisual({ glow: val / 100 }, 'Brillo arranque')}
                    />
                  </div>

                  <div className="flex flex-wrap gap-4 pt-0.5 text-[11px] text-[var(--studio-text)]">
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={bootVisual.showProgressBar}
                        onChange={(e) =>
                          updateBootVisual({ showProgressBar: e.target.checked }, 'Barra carga arranque')
                        }
                      />
                      <span>Barra de carga inferior</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={bootVisual.scanlines}
                        onChange={(e) =>
                          updateBootVisual({ scanlines: e.target.checked }, 'Scanlines arranque')
                        }
                      />
                      <span title="scanlines">Líneas retro</span>
                    </label>
                  </div>
                </div>

                {/* Terminal Text */}
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="text-[var(--studio-text-secondary)]">Texto que se escribe</span>
                    <span
                      className={`font-mono text-[10px] ${
                        rawLinesCount > 12 || hasLongLine ? 'text-amber-700 dark:text-amber-300' : 'text-[var(--studio-text-muted)]'
                      }`}
                    >
                      {Math.min(rawLinesCount, 12)}/12 líneas · máx. 48 letras
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {[
                      { label: '+ [ OK ]', text: '[ OK ] Audio listo' },
                      { label: '+ [WARN]', text: '[WARN ] Modo turbo' },
                      { label: '+ [FAIL]', text: '[FAIL ] antivirus.sys' },
                      { label: '+ Comando', text: 'user@mochy:~$ play' },
                      { label: '+ HI-RES', text: 'DAC: 96kHz / 24-bit' },
                      { label: '+ Espacio', text: '' },
                    ].map((btn) => (
                      <button
                        key={btn.label}
                        type="button"
                        disabled={rawLinesCount >= 12}
                        onClick={() => appendLine(btn.text)}
                        className="px-2 py-0.5 rounded-[6px] bg-[var(--studio-raised)] hover:bg-[var(--studio-card)] disabled:opacity-40 border border-[var(--studio-hairline-strong)] text-[10px] text-[var(--studio-text)]"
                      >
                        {btn.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        updateStartup({ lines: [] }, 'Limpiar líneas de arranque');
                        setPreviewMode('startup');
                      }}
                      className="px-2 py-0.5 rounded-[6px] bg-[var(--studio-raised)] hover:bg-red-950/60 border border-[var(--studio-hairline-strong)] text-[10px] text-[#D0A0A0]"
                    >
                      Limpiar
                    </button>
                  </div>
                  <textarea
                    rows={4}
                    value={(startup.lines || []).join('\n')}
                    onChange={(e) => {
                      updateStartup({ lines: e.target.value.split('\n') }, 'Líneas de arranque');
                      setPreviewMode('startup');
                    }}
                    placeholder="user@mochy:~$ iniciar&#10;[ OK ] Listo"
                    className="w-full bg-[var(--studio-card-soft)] border border-[var(--studio-hairline)] rounded-[6px] p-2 font-mono text-[11px] leading-relaxed"
                    style={{ color: bootVisual.secondaryColor || '#7ADFA0' }}
                  />
                </div>

                {/* Timings */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-start">
                  <RangeNumberInput
                    label="Entrada visual"
                    value={startup.power}
                    min={0}
                    max={2500}
                    step={50}
                    unit="ms"
                    defaultValue={900}
                    showSlider
                    compact
                    onChange={(val) => {
                      updateStartup({ power: val }, 'Duración entrada arranque');
                      setPreviewMode('startup');
                    }}
                  />
                  <RangeNumberInput
                    label="Velocidad texto"
                    value={startup.typeSpeed}
                    min={4}
                    max={120}
                    step={2}
                    unit="ms"
                    defaultValue={24}
                    showSlider
                    compact
                    onChange={(val) => {
                      updateStartup({ typeSpeed: val }, 'Velocidad escritura arranque');
                      setPreviewMode('startup');
                    }}
                  />
                  <RangeNumberInput
                    label="Pausa final"
                    value={startup.hold}
                    min={0}
                    max={2000}
                    step={50}
                    unit="ms"
                    defaultValue={700}
                    showSlider
                    compact
                    onChange={(val) => {
                      updateStartup({ hold: val }, 'Pausa final arranque');
                      setPreviewMode('startup');
                    }}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <label className="flex items-center gap-2 cursor-pointer text-[11px] text-[var(--studio-text)]">
                    <input
                      type="checkbox"
                      checked={startup.cursor}
                      onChange={(e) => {
                        updateStartup({ cursor: e.target.checked }, 'Cursor pantalla arranque');
                        setPreviewMode('startup');
                      }}
                    />
                    <span>Cursor parpadeante</span>
                  </label>
                  <span className="text-[10px] text-[var(--studio-text-muted)]">
                    Duración aprox.: <strong className="text-white">{(totalEstimatedMs / 1000).toFixed(1)} s</strong> (máx. ~5 s en Mochy)
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setShowStartupAdv((v) => !v)}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-[6px] bg-[var(--studio-card-soft)] hover:bg-[var(--studio-deep)] border border-[var(--studio-hairline)] text-[10px] text-[var(--studio-text-secondary)]"
                >
                  <span>Opciones avanzadas (interruptor de usuario y código AGSL)</span>
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showStartupAdv ? 'rotate-180' : ''}`} />
                </button>

                {showStartupAdv && (
                  <div className="p-2.5 rounded-[6px] bg-[var(--studio-raised)] border border-[var(--studio-hairline-strong)] space-y-2.5 text-[11px]">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[var(--studio-text-secondary)] min-w-[140px]">Interruptor arranque:</span>
                      <select
                        value={startup.when || ''}
                        onChange={(e) =>
                          updateStartup({ when: e.target.value || undefined }, 'Condición arranque')
                        }
                        className="flex-1 bg-[var(--studio-deep)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-1 text-[var(--studio-text)]"
                      >
                        <option value="">Siempre al abrir la app</option>
                        {toggleSettings.map((s) => (
                          <option key={s.key} value={s.key}>
                            {s.label} (${s.key})
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => createToggleFor('startup', 'boot_screen', 'Pantalla de arranque')}
                        className="px-2 py-1 rounded-[6px] bg-[var(--studio-raised)] hover:bg-[var(--studio-raised)] text-[10px] text-[var(--studio-text)] whitespace-nowrap"
                      >
                        + Crear
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
                      <span className="text-[var(--studio-text-muted)]">
                        En Mochy las letras usan la fuente y color <code className="text-[var(--studio-text)]">ink</code> del tema.
                      </span>
                      {onOpenShadersTab && (
                        <button
                          type="button"
                          onClick={onOpenShadersTab}
                          className="inline-flex items-center gap-1 text-[var(--studio-accent)] hover:underline"
                        >
                          <Code2 className="w-3 h-3" />
                          <span>Editar shader AGSL →</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
          )}
        </div>

        {/* Right: Sticky Live Interactive Phone Preview */}
        <div className="studio-split-preview order-1 lg:order-2 bg-[var(--studio-card)] border border-[var(--studio-hairline)] rounded-[8px] p-3 sm:p-4 studio-compact-pad space-y-2 sm:space-y-3 shadow-none">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-white">Vista Previa Interactiva</h3>
            {previewMode === 'startup' ? (
              <button
                type="button"
                onClick={() => setBootRunId((n) => n + 1)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-[6px] bg-[var(--studio-accent)] hover:bg-[var(--studio-accent)] text-[10px] text-white font-medium"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reproducir</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAutoLoopTabs((v) => !v)}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-[6px] text-[10px] font-medium border ${
                  autoLoopTabs
                    ? 'bg-[var(--studio-accent)] border-[var(--studio-accent)] text-white'
                    : 'bg-[var(--studio-bg)] border-[var(--studio-hairline)] text-[var(--studio-text)]'
                }`}
              >
                {autoLoopTabs ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                <span>{autoLoopTabs ? 'Auto-demo' : 'Pausado'}</span>
              </button>
            )}
          </div>

          {mode === 'both' && (
          <div className="grid grid-cols-2 gap-1 bg-[var(--studio-bg)] p-1 rounded-[6px] border border-[var(--studio-hairline)]">
            <button
              type="button"
              onClick={() => setPreviewMode('tabs')}
              className={`py-1.5 px-2 rounded-[6px] text-[11px] flex items-center justify-center gap-1.5 transition-colors ${
                previewMode === 'tabs'
                  ? 'bg-[var(--studio-accent)] text-white font-medium'
                  : 'text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)]'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Transiciones</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setPreviewMode('startup');
                setBootRunId((n) => n + 1);
              }}
              className={`py-1.5 px-2 rounded-[6px] text-[11px] flex items-center justify-center gap-1.5 transition-colors ${
                previewMode === 'startup'
                  ? 'bg-[var(--studio-accent)] text-white font-medium'
                  : 'text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Arranque</span>
            </button>
          </div>
          )}

          {/* Phone Frame */}
          <div className="mx-auto studio-phone-frame rounded-[28px] border-[5px] border-[var(--studio-hairline)] bg-[#08070B] shadow-2xl overflow-hidden relative flex flex-col select-none">
            {previewMode === 'startup' ? (
              <div
                role="button"
                tabIndex={0}
                onClick={() => setBootPhase('done')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') setBootPhase('done');
                }}
                className="flex-1 relative overflow-hidden cursor-pointer flex flex-col"
                title="Toca para saltar la animación (como en Mochy)"
              >
                {/* Underlying Home Mock */}
                <div className="absolute inset-0 bg-gradient-to-b from-[#16141D] to-[#0A090E] p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-white/90">Mochy</span>
                    <span className="w-6 h-6 rounded-full bg-[var(--studio-raised)]" />
                  </div>
                  <div className="h-24 rounded-xl bg-[var(--studio-raised)] p-3 flex flex-col justify-end">
                    <div className="text-[10px] text-white/60">De tus listas</div>
                    <div className="text-sm font-bold text-white truncate">{simTrack.title}</div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="h-20 rounded-lg bg-[var(--studio-raised)]" />
                    <div className="h-20 rounded-lg bg-[var(--studio-raised)]" />
                  </div>
                  <div className="mt-auto h-11 rounded-full bg-[var(--studio-raised)] border border-[var(--studio-hairline)] flex items-center px-3 justify-between">
                    <span className="text-[10px] text-white/85 truncate pr-2">{simTrack.title}</span>
                    <Play className="w-3.5 h-3.5 text-white shrink-0" />
                  </div>
                </div>

                {/* Live 60fps Boot Canvas */}
                {startup.enabled && bootPhase !== 'done' && (
                  <div className="absolute inset-0 flex flex-col justify-center overflow-hidden">
                    <BootCanvasPreview
                      visual={bootVisual}
                      progress={bootProgress}
                      timeSec={bootTimeSec}
                      logoRows={logoRows}
                      className="absolute inset-0 w-full h-full"
                    />

                    {/* Typed Terminal Text */}
                    <div
                      className="relative z-10 font-mono text-[10.5px] leading-[1.5] whitespace-pre-wrap break-words px-4"
                      style={{
                        color: bootVisual.preset === 'glitch_popup' ? '#FFFFFF' : bootVisual.secondaryColor,
                        textShadow: '0 1px 6px rgba(0,0,0,0.95)',
                      }}
                    >
                      {visibleLines.map((ln, idx) => (
                        <div key={idx} className="min-h-[1em]">
                          {ln}
                          {idx === visibleLines.length - 1 && startup.cursor && cursorOn && (
                            <span
                              className="inline-block w-2 h-3 align-middle ml-0.5"
                              style={{
                                backgroundColor:
                                  bootVisual.preset === 'glitch_popup' ? '#FFFFFF' : bootVisual.secondaryColor,
                              }}
                            />
                          )}
                        </div>
                      ))}
                      {visibleLines.length === 0 && startup.cursor && cursorOn && (
                        <span
                          className="inline-block w-2 h-3 align-middle"
                          style={{
                            backgroundColor:
                              bootVisual.preset === 'glitch_popup' ? '#FFFFFF' : bootVisual.secondaryColor,
                          }}
                        />
                      )}
                    </div>

                    <div className="absolute top-3 right-3 text-[9px] text-white/45 z-10">
                      Toca para saltar
                    </div>
                  </div>
                )}

                {(!startup.enabled || bootPhase === 'done') && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setBootRunId((n) => n + 1);
                    }}
                    className="absolute bottom-16 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-black/75 border border-white/20 text-[10px] text-white hover:bg-black/90"
                  >
                    {startup.enabled ? '↻ Repetir arranque' : 'Arranque desactivado'}
                  </button>
                )}
              </div>
            ) : (
              /* Faithful Tab Transition Simulator */
              <div
                className="flex-1 relative flex flex-col bg-[#0A090E] overflow-hidden"
                style={{
                  filter:
                    transitionsEnabled && screenVisual.preset !== 'none'
                      ? activeScreenMeta.cssFilter
                      : undefined,
                }}
              >
                <div className="flex-1 relative overflow-hidden">
                  <div
                    className="absolute inset-0 flex flex-col"
                    style={{
                      transform:
                        transitionActive === 'mochy'
                          ? 'translateY(6px)'
                          : transitionActive === 'glitch'
                          ? `translateX(${glitchFrame % 2 === 0 ? -6 : 8}px)`
                          : undefined,
                      opacity:
                        transitionActive === 'mochy'
                          ? 0.82
                          : transitionActive === 'flicker'
                          ? glitchFrame === 2 || glitchFrame === 4
                            ? 0.12
                            : 0.96
                          : transitionActive === 'glitch' && glitchFrame === 3
                          ? 0.08
                          : 1,
                      transition: transitionActive === 'mochy' ? 'all 220ms ease-out' : 'none',
                    }}
                  >
                    {renderTabContent(demoTab)}
                  </div>

                  {transitionActive === 'glitch' && glitchFrame !== 3 && (
                    <>
                      <div
                        className="pointer-events-none absolute inset-0 flex flex-col"
                        style={{
                          clipPath: `inset(${15 + ((glitchFrame * 11) % 45)}% 0 ${50 - ((glitchFrame * 7) % 25)}% 0)`,
                          transform: `translateX(${glitchFrame % 2 === 0 ? 14 : -12}px)`,
                          filter: 'saturate(1.8) contrast(1.4)',
                          opacity: 0.9,
                        }}
                      >
                        {renderTabContent(demoTab)}
                      </div>
                      <div
                        className="pointer-events-none absolute left-0 right-0 h-[2px] bg-white"
                        style={{ top: `${22 + glitchFrame * 11}%`, boxShadow: '0 0 8px #FFFFFF' }}
                      />
                      <div
                        className="pointer-events-none absolute left-0 right-0 h-5 bg-[#FF2E85]/35 mix-blend-screen"
                        style={{ top: `${10 + ((glitchFrame * 27) % 68)}%` }}
                      />
                      <div
                        className="pointer-events-none absolute left-0 right-0 h-3 bg-[#2EF5BD]/35 mix-blend-screen"
                        style={{ top: `${48 + ((glitchFrame * 19) % 42)}%` }}
                      />
                    </>
                  )}

                  {transitionActive === 'flicker' && (glitchFrame === 1 || glitchFrame === 3) && (
                    <div className="pointer-events-none absolute inset-0 bg-[var(--studio-raised)]" />
                  )}
                </div>

                {/* Bottom Navigation Bar */}
                <div className="relative shrink-0 h-14 px-3 bg-[#100D16] border-t border-[var(--studio-hairline)] flex items-center justify-around">
                  {transitionsEnabled && barShaderPreset !== 'none' && (
                    <div className="pointer-events-none absolute inset-0 overflow-hidden">
                      <BarShaderCanvasPreview
                        preset={barShaderPreset}
                        primaryColor={barShaderPrimary}
                        secondaryColor={barShaderSecondary}
                        speed={barShaderSpeed}
                        selectedIndex={['home', 'search', 'library'].indexOf(demoTab)}
                        tabCount={3}
                        pressed={Boolean(tabPressId) || pressFlashStep > 0}
                        className="absolute inset-0 w-full h-full"
                      />
                    </div>
                  )}
                  {(
                    [
                      { id: 'home' as const, label: 'Inicio', icon: Home },
                      { id: 'search' as const, label: 'Buscar', icon: Search },
                      { id: 'library' as const, label: 'Biblioteca', icon: Library },
                    ] as const
                  ).map((t) => {
                    const TIcon = t.icon;
                    const active = demoTab === t.id;
                    const isPressedNow = tabPressId === t.id;
                    const pressCss =
                      isPressedNow && barPressAnim !== 'none'
                        ? barPressAnim === 'squish'
                          ? 'mochyClickJelly 240ms ease-out'
                          : barPressAnim === 'pop'
                          ? 'mochyClickPop 220ms cubic-bezier(0.34,1.56,0.64,1)'
                          : barPressAnim === 'shrink'
                          ? 'mochyTabShrink 180ms ease-out'
                          : barPressAnim === 'tilt'
                          ? 'mochyTabTilt 260ms ease-out'
                          : barPressAnim === 'bounce'
                          ? 'mochyClickBounce 300ms ease-out'
                          : barPressAnim === 'jelly'
                          ? 'mochyClickJelly 360ms ease-out'
                          : barPressAnim === 'flip_x'
                          ? 'mochyClickFlipX 340ms ease-out'
                          : barPressAnim === 'spin'
                          ? 'mochyClickSpin 380ms ease-out'
                          : barPressAnim === 'drop'
                          ? 'mochyClickDip 260ms ease-out'
                          : barPressAnim === 'stretch_y'
                          ? 'mochyTabStretchY 260ms cubic-bezier(0.34,1.56,0.64,1)'
                          : barPressAnim === 'pulse_fade'
                          ? 'mochyTabPulseFade 240ms ease-out'
                          : 'mochyTabShake 260ms ease-out'
                        : undefined;
                    const selectCss =
                      active && barSelectAnim !== 'none'
                        ? barSelectAnim === 'hop'
                          ? 'mochyClickHop 420ms cubic-bezier(0.34,1.56,0.64,1)'
                          : barSelectAnim === 'zoom'
                          ? 'mochyClickPop 380ms cubic-bezier(0.34,1.56,0.64,1)'
                          : barSelectAnim === 'wiggle'
                          ? 'mochyClickWobble 460ms ease-out'
                          : barSelectAnim === 'flip'
                          ? 'mochyClickFlip 480ms ease-out'
                          : barSelectAnim === 'rise'
                          ? 'mochyEnterRise 380ms ease-out'
                          : barSelectAnim === 'spin_in'
                          ? 'mochyTabSpinIn 460ms cubic-bezier(0.34,1.56,0.64,1)'
                          : barSelectAnim === 'flip_x'
                          ? 'mochyClickFlipX 460ms ease-out'
                          : barSelectAnim === 'slide_left'
                          ? 'mochyTabSlideLeft 340ms ease-out'
                          : barSelectAnim === 'slide_right'
                          ? 'mochyTabSlideRight 340ms ease-out'
                          : barSelectAnim === 'heartbeat'
                          ? 'mochyClickHeartbeat 500ms ease-out'
                          : barSelectAnim === 'jelly_pop'
                          ? 'mochyClickJelly 480ms ease-out'
                          : 'mochyTabGlowPop 420ms ease-out'
                        : undefined;
                    const idleCss =
                      active && barIdleAnim !== 'none'
                        ? barIdleAnim === 'breathe'
                          ? 'mochyTabBreathe 2400ms ease-in-out infinite'
                          : barIdleAnim === 'float'
                          ? 'mochyTabFloat 2200ms ease-in-out infinite'
                          : barIdleAnim === 'sway'
                          ? 'mochyTabSway 2600ms ease-in-out infinite'
                          : barIdleAnim === 'orbit'
                          ? 'mochyTabOrbit 2800ms ease-in-out infinite'
                          : barIdleAnim === 'bounce_idle'
                          ? 'mochyTabBounceIdle 1800ms ease-in-out infinite'
                          : barIdleAnim === 'flicker_idle'
                          ? 'mochyTabFlickerIdle 2100ms ease-in-out infinite'
                          : barIdleAnim === 'spin_slow'
                          ? 'mochyTabSpinSlow 6000ms linear infinite'
                          : barIdleAnim === 'tilt_wave'
                          ? 'mochyTabTiltWave 2800ms ease-in-out infinite'
                          : 'mochyTabPulse 1900ms ease-in-out infinite'
                        : undefined;
                    const combinedAnim = transitionsEnabled
                      ? pressCss || [selectCss, idleCss].filter(Boolean).join(', ') || undefined
                      : undefined;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setAutoLoopTabs(false);
                          setTabPressId(t.id);
                          setTabPressKey((k) => k + 1);
                          if (tabPressClearRef.current) window.clearTimeout(tabPressClearRef.current);
                          tabPressClearRef.current = window.setTimeout(() => setTabPressId(null), 320);
                          triggerTabSwitch(t.id);
                        }}
                        className={`relative z-10 flex flex-col items-center gap-0.5 px-3 py-1 rounded-[6px] transition-colors ${
                          transitionsEnabled && barPillOverflow && active
                            ? '-translate-y-1.5 bg-[var(--studio-raised)] shadow-[0_6px_14px_rgba(0,0,0,0.45)] ring-1 ring-white/25'
                            : ''
                        }`}
                        style={{
                          color: active ? accentCss : '#8E8E98',
                          borderBottom:
                            active && !(transitionsEnabled && barShaderPreset !== 'none')
                              ? `2px solid ${accentCss}`
                              : '2px solid transparent',
                        }}
                      >
                        <span
                          key={isPressedNow ? `p-${tabPressKey}` : active ? `s-${tabSelectKey}` : 'idle'}
                          className="inline-flex items-center justify-center"
                          style={{ animation: combinedAnim }}
                        >
                          <TIcon className="w-4 h-4" />
                        </span>
                        <span className="text-[9px] font-medium">{t.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            {/* Full-screen live AGSL preview overlay (theme.screen) */}
            {previewMode === 'tabs' && transitionsEnabled && screenVisual.preset !== 'none' && (
              <ScreenShaderCanvasPreview
                preset={screenVisual.preset}
                primaryColor={screenVisual.primaryColor}
                secondaryColor={screenVisual.secondaryColor}
                intensity={screenVisual.intensity}
                speed={screenVisual.speed}
                className="absolute inset-0 w-full h-full z-30"
              />
            )}
          </div>

          <p className="text-[10px] text-[var(--studio-text-muted)] text-center">
            {previewMode === 'tabs'
              ? `Mostrando: ${
                  motion === 'glitch'
                    ? `Glitch de señal (${motionFps} fps)`
                    : motion === 'flicker'
                    ? `Parpadeo CRT (${motionFps} fps)`
                    : 'Transición normal'
                }${
                  transitionsEnabled && screenVisual.preset !== 'none'
                    ? ` · Pantalla: ${activeScreenMeta.title}`
                    : ''
                }${
                  transitionsEnabled && barShaderPreset !== 'none'
                    ? ` · Barra GPU: ${activeBarShaderMeta.title}`
                    : ''
                } · Toque: ${press === 'flicker' ? 'Parpadeo' : 'Normal'}.`
              : `Arranque: ${
                  bootVisual.preset === 'custom'
                    ? 'Estilo propio por capas'
                    : bootVisual.preset === 'logo'
                    ? 'Logo pixel art 20×20 (AGSL)'
                    : BOOT_PRESET_METAS.find((p) => p.id === bootVisual.preset)?.title || bootVisual.preset
                }. Android 13+ ejecuta el AGSL en GPU.`}
          </p>
        </div>
      </div>

      <StudioColorPickerModal
        open={Boolean(activeColorPicker)}
        title={activeColorPicker?.title || 'Selector de color'}
        value={activeColorPicker?.value}
        fallback={activeColorPicker?.fallback || '#FFFFFF'}
        allowAlpha={false}
        allowTokens={false}
        allowNone={false}
        onPreview={(hex) => activeColorPicker?.onApply(hex)}
        onConfirm={(hex) => activeColorPicker?.onApply(hex)}
        onClose={() => setActiveColorPicker(null)}
      />
    </div>
  );
};
