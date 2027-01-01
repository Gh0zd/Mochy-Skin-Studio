import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Crosshair,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import {
  AnimateClock,
  LayerNode,
  MOCHY_LIMITS,
  MochyEasingPreset,
  MochyProject,
} from '../types/mochy';
import { ModuleContextKind } from '../data/mochyCapabilities';
import { CanvasViewKind } from '../utils/mochySanitizer';
import { RangeNumberInput } from './RangeNumberInput';
import { getLayerAnimationCapabilities } from '../utils/blockControllerCapabilities';

interface AnimationPresetsAndKeyframesProps {
  layer: LayerNode;
  project?: MochyProject;
  viewContext?: ModuleContextKind | CanvasViewKind;
  onUpdateLayer: (id: string, patch: Partial<LayerNode>, historyLabel?: string) => void;
  onUpdateProject?: (patch: Partial<MochyProject>, historyLabel?: string) => void;
}

interface AnimationStylePreset {
  id: string;
  label: string;
  desc: string;
  apply: () => Partial<LayerNode>;
  matches: (l: LayerNode) => boolean;
}

const ANIMATION_STYLE_PRESETS: AnimationStylePreset[] = [
  {
    id: 'none',
    label: 'Limpio',
    desc: 'Sin animaciones',
    apply: () => ({
      animate: '',
      animateKeyframeName: undefined,
      animateLoops: undefined,
      enter: '',
      enterOnSong: false,
      clickAnimation: 'none',
      eventAnimations: undefined,
      states: undefined,
      pausedStateScale: undefined,
      pausedStateOpacity: undefined,
      pausedStateY: undefined,
    }),
    matches: (l) =>
      !l.animate &&
      !l.animateKeyframeName &&
      !l.enter &&
      (!l.clickAnimation || l.clickAnimation === 'none') &&
      (!l.states || l.states.length === 0),
  },
  {
    id: 'vinyl',
    label: 'Vinilo Vivo',
    desc: 'Balanceo 3D + entrada disco',
    apply: () => ({
      animate: 'vinylWobble',
      animateKeyframeName: undefined,
      animateClock: 'time',
      animateSpeed: 1,
      animateAmount: 1,
      enter: 'discEnter',
      enterOnSong: true,
      states: [{ when: '@paused', scale: 0.9, opacity: 0.72 }],
    }),
    matches: (l) => l.animate === 'vinylWobble' && l.enter === 'discEnter',
  },
  {
    id: 'bass',
    label: 'Pulso Bass',
    desc: 'Reacciona a graves en vivo',
    apply: () => ({
      animate: 'beat',
      animateKeyframeName: undefined,
      animateClock: 'bass',
      animateSpeed: 1,
      animateAmount: 1.2,
      enter: 'zoom',
      enterOnSong: true,
      eventAnimations: {
        beat: { preset: 'kick', duration: 220, scale: 1.12, easing: 'easeOut' },
      },
    }),
    matches: (l) => l.animate === 'beat' && l.animateClock === 'bass',
  },
  {
    id: 'viz_glow',
    label: 'Brillo Rítmico',
    desc: 'Halo reactivo al audio',
    apply: () => ({
      animate: 'pulse',
      animateKeyframeName: undefined,
      animateClock: 'level',
      animateSpeed: 1,
      animateAmount: 1,
      enter: 'fade',
      enterOnSong: true,
      states: [{ when: '@paused', opacity: 0.45 }],
    }),
    matches: (l) => l.animate === 'pulse' && l.animateClock === 'level',
  },
  {
    id: 'float',
    label: 'Flotación',
    desc: 'Flota suave + sube al entrar',
    apply: () => ({
      animate: 'float',
      animateKeyframeName: undefined,
      animateClock: 'time',
      animateSpeed: 0.85,
      animateAmount: 1,
      enter: 'rise',
      enterOnSong: true,
      states: [{ when: '@paused', y: 6, opacity: 0.78 }],
    }),
    matches: (l) => l.animate === 'float' && l.enter === 'rise',
  },
  {
    id: 'card3d',
    label: 'Carta 3D',
    desc: 'Inclinación 3D + cristal',
    apply: () => ({
      animate: 'tilt3d',
      animateKeyframeName: undefined,
      animateClock: 'time',
      animateSpeed: 0.75,
      animateAmount: 0.9,
      enter: 'glassEnter',
      enterOnSong: true,
      states: [{ when: '@paused', rotateY: -16, scale: 0.93 }],
    }),
    matches: (l) => l.animate === 'tilt3d' && l.enter === 'glassEnter',
  },
  {
    id: 'jelly',
    label: 'Gelatina',
    desc: 'Elástico al pulsar + respira',
    apply: () => ({
      animate: 'breathe',
      animateKeyframeName: undefined,
      animateClock: 'time',
      animateSpeed: 1,
      animateAmount: 0.7,
      enter: 'badgePop',
      enterOnSong: false,
      clickAnimation: 'jelly',
      clickScale: 1.24,
      clickDuration: 460,
      clickEasing: 'back',
    }),
    matches: (l) => l.clickAnimation === 'jelly' && l.animate === 'breathe',
  },
  {
    id: 'press_pop',
    label: 'Toque Táctil',
    desc: 'Hunde y rebota suave al pulsar',
    apply: () => ({
      animate: '',
      animateKeyframeName: undefined,
      enter: 'badgePop',
      enterOnSong: false,
      clickAnimation: 'softpress',
      clickScale: 1.12,
      clickDuration: 260,
      clickEasing: 'back',
      states: [{ when: '@paused', opacity: 0.78 }],
      pausedStateOpacity: 0.78,
    }),
    matches: (l) => l.clickAnimation === 'softpress' && !l.animate,
  },
  {
    id: 'turn',
    label: 'Giro Disco',
    desc: 'Gira continuo al reproducir',
    apply: () => ({
      animate: 'turn',
      animateKeyframeName: undefined,
      animateClock: 'time',
      animateSpeed: 0.5,
      animateAmount: 1,
      animateEasing: 'linear',
      enter: 'fade',
      enterOnSong: true,
      states: [{ when: '@paused', opacity: 0.85 }],
    }),
    matches: (l) => l.animate === 'turn',
  },
  {
    id: 'neon',
    label: 'Neón Latido',
    desc: 'Centelleo + efecto al dar like',
    apply: () => ({
      animate: 'twinkle',
      animateKeyframeName: undefined,
      animateClock: 'time',
      animateSpeed: 1,
      animateAmount: 0.9,
      enter: 'fade',
      enterOnSong: true,
      clickAnimation: 'heartbeat',
      eventAnimations: {
        like: { preset: 'likePop', duration: 520, scale: 1.28, easing: 'back' },
      },
    }),
    matches: (l) => l.animate === 'twinkle' && l.clickAnimation === 'heartbeat',
  },
  {
    id: 'text_enter',
    label: 'Entrada Editorial',
    desc: 'Desliza limpio al cambiar canción',
    apply: () => ({
      animate: '',
      animateKeyframeName: undefined,
      enter: 'textSlide',
      enterOnSong: true,
      enterDuration: 460,
      states: [{ when: '@paused', opacity: 0.72 }],
    }),
    matches: (l) => !l.animate && l.enter === 'textSlide',
  },
  {
    id: 'twinkle_soft',
    label: 'Destello Suave',
    desc: 'Brillo sutil continuo',
    apply: () => ({
      animate: 'twinkle',
      animateKeyframeName: undefined,
      animateClock: 'time',
      animateSpeed: 0.85,
      animateAmount: 0.7,
      enter: 'fade',
      enterOnSong: true,
    }),
    matches: (l) => l.animate === 'twinkle' && (!l.clickAnimation || l.clickAnimation === 'none'),
  },
  {
    id: 'slider_pause',
    label: 'Atenuar en Pausa',
    desc: 'Baja a 35% y encoge al pausar',
    apply: () => ({
      animate: '',
      animateKeyframeName: undefined,
      enter: 'fade',
      enterOnSong: true,
      stateTransition: 'spring',
      pausedStateOpacity: 0.35,
      pausedStateScale: 0.98,
      states: [{ when: '@paused', opacity: 0.35, scale: 0.98 }],
    }),
    matches: (l) =>
      !l.animate &&
      l.enter === 'fade' &&
      Boolean(
        l.states?.some(
          (s) => s.when === '@paused' && s.opacity !== undefined && s.opacity <= 0.55
        )
      ),
  },
  {
    id: 'breathe_cover',
    label: 'Respiración',
    desc: 'Pulso suave + pausa elegante',
    apply: () => ({
      animate: 'breathe',
      animateKeyframeName: undefined,
      animateClock: 'time',
      animateSpeed: 0.85,
      animateAmount: 0.8,
      enter: 'zoom',
      enterOnSong: true,
      states: [{ when: '@paused', scale: 0.94, opacity: 0.8 }],
    }),
    matches: (l) =>
      l.animate === 'breathe' &&
      l.enter === 'zoom' &&
      (!l.clickAnimation || l.clickAnimation === 'none'),
  },
  {
    id: 'soft_fade',
    label: 'Entrada Limpia',
    desc: 'Aparece suave al cambiar canción',
    apply: () => ({
      animate: '',
      animateKeyframeName: undefined,
      enter: 'fade',
      enterOnSong: true,
      enterDuration: 420,
      states: undefined,
    }),
    matches: (l) =>
      !l.animate &&
      l.enter === 'fade' &&
      (!l.states || l.states.length === 0),
  },
];

type FrameStopValues = {
  x?: number;
  y?: number;
  scale?: number;
  rotate?: number;
  rotateX?: number;
  rotateY?: number;
  opacity?: number;
  blur?: number;
  easing?: MochyEasingPreset;
};

interface KeyframeStarterDef {
  id: string;
  label: string;
  defaultName: string;
  focusTab: 'move' | 'scaleRotate' | 'effects';
  frames: Record<string, FrameStopValues>;
  clock: AnimateClock;
  duration: number;
  repeat: 'loop' | 'pingpong' | 'once';
}

const CUSTOM_KEYFRAME_STARTERS: KeyframeStarterDef[] = [
  {
    id: 'bounce_pop',
    label: 'Rebote elástico',
    defaultName: 'mi_rebote',
    focusTab: 'move',
    clock: 'time',
    duration: 1600,
    repeat: 'loop',
    frames: {
      '0%': { y: 0, scale: 1 },
      '50%': { y: -10, scale: 1.07, easing: 'back' },
      '100%': { y: 0, scale: 1 },
    },
  },
  {
    id: 'song_spin',
    label: 'Giro con canción',
    defaultName: 'giro_progreso',
    focusTab: 'scaleRotate',
    clock: 'progress',
    duration: 2000,
    repeat: 'loop',
    frames: {
      '0%': { rotate: 0 },
      '100%': { rotate: 1440 },
    },
  },
  {
    id: 'bass_kick',
    label: 'Golpe con graves',
    defaultName: 'golpe_bass',
    focusTab: 'scaleRotate',
    clock: 'bass',
    duration: 600,
    repeat: 'loop',
    frames: {
      '0%': { scale: 1, blur: 0 },
      '100%': { scale: 1.14, blur: 4 },
    },
  },
  {
    id: 'card_3d',
    label: 'Vuelo 3D',
    defaultName: 'vuelo_3d',
    focusTab: 'effects',
    clock: 'time',
    duration: 2800,
    repeat: 'pingpong',
    frames: {
      '0%': { rotateX: -8, rotateY: -14, y: 4 },
      '100%': { rotateX: 8, rotateY: 14, y: -4 },
    },
  },
  {
    id: 'soft_pulse',
    label: 'Respiración / Opacidad',
    defaultName: 'pulso_suave',
    focusTab: 'effects',
    clock: 'time',
    duration: 2200,
    repeat: 'pingpong',
    frames: {
      '0%': { opacity: 0.65, scale: 0.98 },
      '100%': { opacity: 1, scale: 1.02 },
    },
  },
  {
    id: 'slide_fade',
    label: 'Deslizar y aparecer',
    defaultName: 'entrada_suave',
    focusTab: 'move',
    clock: 'time',
    duration: 1400,
    repeat: 'pingpong',
    frames: {
      '0%': { y: 8, opacity: 0.4 },
      '100%': { y: 0, opacity: 1, easing: 'easeOut' },
    },
  },
];

function normalizeKfMap(raw: unknown): Record<string, FrameStopValues> {
  if (!raw) return { '0%': { scale: 1 }, '100%': { scale: 1.08 } };
  if (Array.isArray(raw)) {
    const out: Record<string, FrameStopValues> = {};
    raw.forEach((item) => {
      if (!item || typeof item !== 'object') return;
      const obj = item as Record<string, unknown>;
      const atRaw = typeof obj.at === 'number' ? obj.at : 0;
      const pct = atRaw <= 1 ? Math.round(atRaw * 100) : Math.round(atRaw);
      const copy: FrameStopValues = {};
      for (const k of ['x', 'y', 'scale', 'rotate', 'rotateX', 'rotateY', 'opacity', 'blur'] as const) {
        if (typeof obj[k] === 'number') copy[k] = obj[k] as number;
      }
      if (typeof obj.easing === 'string') copy.easing = obj.easing as MochyEasingPreset;
      out[`${Math.max(0, Math.min(100, pct))}%`] = copy;
    });
    return Object.keys(out).length >= 2 ? out : { '0%': { scale: 1 }, '100%': { scale: 1.08 } };
  }
  if (typeof raw === 'object') {
    const out: Record<string, FrameStopValues> = {};
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      if (!v || typeof v !== 'object' || Array.isArray(v)) continue;
      const keyPct = k === 'from' ? '0%' : k === 'to' ? '100%' : k.endsWith('%') ? k : `${k}%`;
      out[keyPct] = { ...(v as FrameStopValues) };
    }
    return Object.keys(out).length >= 2 ? out : { '0%': { scale: 1 }, '100%': { scale: 1.08 } };
  }
  return { '0%': { scale: 1 }, '100%': { scale: 1.08 } };
}

function sortStopKeys(keys: string[]): string[] {
  return [...keys].sort((a, b) => parseFloat(a) - parseFloat(b));
}

function applyPreviewEasing(t: number, easing?: MochyEasingPreset): number {
  const x = Math.max(0, Math.min(1, t));
  switch (easing) {
    case 'linear':
      return x;
    case 'easeIn':
      return x * x * x;
    case 'easeOut':
      return 1 - Math.pow(1 - x, 3);
    case 'easeInOut':
      return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    case 'back': {
      const c1 = 1.70158;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
    }
    case 'bounce': {
      const n1 = 7.5625;
      const d1 = 2.75;
      if (x < 1 / d1) return n1 * x * x;
      if (x < 2 / d1) {
        const y = x - 1.5 / d1;
        return n1 * y * y + 0.75;
      }
      if (x < 2.5 / d1) {
        const y = x - 2.25 / d1;
        return n1 * y * y + 0.9375;
      }
      const y = x - 2.625 / d1;
      return n1 * y * y + 0.984375;
    }
    case 'elastic': {
      if (x === 0 || x === 1) return x;
      const c4 = (2 * Math.PI) / 3;
      return Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * c4) + 1;
    }
    case 'smooth':
    default:
      return x * x * (3 - 2 * x);
  }
}

function sampleKeyframesAtPct(
  frames: Record<string, FrameStopValues>,
  sortedKeys: string[],
  pct: number
): Required<Omit<FrameStopValues, 'easing'>> {
  const defaults = {
    x: 0,
    y: 0,
    scale: 1,
    rotate: 0,
    rotateX: 0,
    rotateY: 0,
    opacity: 1,
    blur: 0,
  };
  if (sortedKeys.length === 0) return defaults;

  const stops = sortedKeys.map((k) => ({
    pct: parseFloat(k) || 0,
    vals: frames[k] || {},
  }));

  if (pct <= stops[0].pct) {
    return {
      x: stops[0].vals.x ?? 0,
      y: stops[0].vals.y ?? 0,
      scale: stops[0].vals.scale ?? 1,
      rotate: stops[0].vals.rotate ?? 0,
      rotateX: stops[0].vals.rotateX ?? 0,
      rotateY: stops[0].vals.rotateY ?? 0,
      opacity: stops[0].vals.opacity ?? 1,
      blur: stops[0].vals.blur ?? 0,
    };
  }
  const last = stops[stops.length - 1];
  if (pct >= last.pct) {
    return {
      x: last.vals.x ?? 0,
      y: last.vals.y ?? 0,
      scale: last.vals.scale ?? 1,
      rotate: last.vals.rotate ?? 0,
      rotateX: last.vals.rotateX ?? 0,
      rotateY: last.vals.rotateY ?? 0,
      opacity: last.vals.opacity ?? 1,
      blur: last.vals.blur ?? 0,
    };
  }

  let prev = stops[0];
  let next = last;
  for (let i = 0; i < stops.length - 1; i++) {
    if (pct >= stops[i].pct && pct <= stops[i + 1].pct) {
      prev = stops[i];
      next = stops[i + 1];
      break;
    }
  }
  const span = Math.max(0.001, next.pct - prev.pct);
  const eased = applyPreviewEasing((pct - prev.pct) / span, next.vals.easing || prev.vals.easing);
  const lerp = (a: number, b: number) => a + (b - a) * eased;

  return {
    x: lerp(prev.vals.x ?? 0, next.vals.x ?? 0),
    y: lerp(prev.vals.y ?? 0, next.vals.y ?? 0),
    scale: lerp(prev.vals.scale ?? 1, next.vals.scale ?? 1),
    rotate: lerp(prev.vals.rotate ?? 0, next.vals.rotate ?? 0),
    rotateX: lerp(prev.vals.rotateX ?? 0, next.vals.rotateX ?? 0),
    rotateY: lerp(prev.vals.rotateY ?? 0, next.vals.rotateY ?? 0),
    opacity: Math.max(0, Math.min(1, lerp(prev.vals.opacity ?? 1, next.vals.opacity ?? 1))),
    blur: Math.max(0, lerp(prev.vals.blur ?? 0, next.vals.blur ?? 0)),
  };
}

export const AnimationPresetsAndKeyframes: React.FC<AnimationPresetsAndKeyframesProps> = ({
  layer,
  project,
  viewContext = 'player',
  onUpdateLayer,
  onUpdateProject,
}) => {
  const animCaps = useMemo(
    () => getLayerAnimationCapabilities(layer, viewContext),
    [layer, viewContext]
  );

  const visiblePresets = useMemo(() => {
    const order = animCaps.allowedPresetIds;
    return order
      .map((id) => ANIMATION_STYLE_PRESETS.find((p) => p.id === id))
      .filter((p): p is AnimationStylePreset => Boolean(p));
  }, [animCaps.allowedPresetIds]);

  const visibleStarters = useMemo(() => {
    const allowed = new Set(animCaps.allowedStarterIds);
    return CUSTOM_KEYFRAME_STARTERS.filter((s) => allowed.has(s.id));
  }, [animCaps.allowedStarterIds]);

  const kfMap = project?.playerKeyframes || {};
  const kfNames = useMemo(() => Object.keys(kfMap), [kfMap]);
  const [editingKfName, setEditingKfName] = useState<string>(() =>
    layer.animateKeyframeName && kfMap[layer.animateKeyframeName]
      ? layer.animateKeyframeName
      : ''
  );
  const [selectedStopKey, setSelectedStopKey] = useState<string>('100%');
  const [previewPlaying, setPreviewPlaying] = useState<boolean>(true);
  const [previewPct, setPreviewPct] = useState<number>(100);
  const [controlSection, setControlSection] = useState<'move' | 'scaleRotate' | 'effects'>('move');
  const [customOpen, setCustomOpen] = useState(false);
  const xyPadRef = useRef<HTMLDivElement>(null);
  const [xyDragging, setXyDragging] = useState(false);

  // Sync keyframe selector strictly to the newly selected layer (never leak previous layer's keyframe!)
  useEffect(() => {
    setEditingKfName(layer.animateKeyframeName || '');
    setSelectedStopKey('100%');
  }, [layer.id, layer.animateKeyframeName]);

  const activeKfName =
    editingKfName && kfMap[editingKfName]
      ? editingKfName
      : layer.animateKeyframeName && kfMap[layer.animateKeyframeName]
      ? layer.animateKeyframeName
      : '';

  const keyframeUsersMap = useMemo(() => {
    const map: Record<string, LayerNode[]> = {};
    if (!project) return map;
    const allLayers: LayerNode[] = [
      ...(project.layers || []),
      ...(project.lyricsPage?.layers || []),
      ...(project.queuePage?.layers || []),
      ...(project.mini?.layers || []),
    ];
    for (const l of allLayers) {
      const refs = new Set<string>();
      if (l.animateKeyframeName) refs.add(l.animateKeyframeName);
      if (l.animateLoops) {
        for (const lp of l.animateLoops) {
          if (lp.keyframes) refs.add(lp.keyframes);
        }
      }
      refs.forEach((kf) => {
        if (!map[kf]) map[kf] = [];
        map[kf].push(l);
      });
    }
    return map;
  }, [project]);

  const otherLayerUsers = useMemo(() => {
    if (!activeKfName) return [];
    return (keyframeUsersMap[activeKfName] || []).filter((l) => l.id !== layer.id);
  }, [activeKfName, keyframeUsersMap, layer.id]);

  const makeUniqueKfName = (base: string): string => {
    const cleanBase =
      base
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, '_')
        .slice(0, 22) || 'anim';
    let candidate = cleanBase;
    let counter = 2;
    while (kfMap[candidate]) {
      candidate = `${cleanBase}_${counter++}`;
    }
    return candidate;
  };

  const currentFrames = useMemo(
    () => (activeKfName ? normalizeKfMap(kfMap[activeKfName]) : null),
    [activeKfName, kfMap]
  );

  const sortedStops = useMemo(
    () => (currentFrames ? sortStopKeys(Object.keys(currentFrames)) : []),
    [currentFrames]
  );

  const effectiveStopKey =
    currentFrames && currentFrames[selectedStopKey]
      ? selectedStopKey
      : sortedStops[sortedStops.length - 1] || '100%';

  const activeStopVals: FrameStopValues =
    (currentFrames && currentFrames[effectiveStopKey]) || {};

  const effectiveStopPct = Math.round(parseFloat(effectiveStopKey) || 0);
  const isMidStop = effectiveStopPct > 0 && effectiveStopPct < 100;

  useEffect(() => {
    if (!previewPlaying || !currentFrames) return;
    let rafId = 0;
    const durationMs = Math.max(400, layer.animateDuration ?? 1600);
    const speed = Math.max(0.1, layer.animateSpeed ?? 1);
    const cycleMs = durationMs / speed;
    const isPingPong = layer.animateRepeat === 'pingpong';
    const startTs = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTs;
      if (isPingPong) {
        const phase = (elapsed % (cycleMs * 2)) / cycleMs;
        const pct = phase <= 1 ? phase * 100 : (2 - phase) * 100;
        setPreviewPct(pct);
      } else {
        const phase = (elapsed % cycleMs) / cycleMs;
        setPreviewPct(phase * 100);
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [previewPlaying, currentFrames, layer.animateDuration, layer.animateSpeed, layer.animateRepeat]);

  const sampledPose = useMemo(() => {
    if (!currentFrames) {
      return { x: 0, y: 0, scale: 1, rotate: 0, rotateX: 0, rotateY: 0, opacity: 1, blur: 0 };
    }
    const targetPct = previewPlaying ? previewPct : effectiveStopPct;
    return sampleKeyframesAtPct(currentFrames, sortedStops, targetPct);
  }, [currentFrames, sortedStops, previewPlaying, previewPct, effectiveStopPct]);

  const createCustomKeyframe = (starter?: KeyframeStarterDef) => {
    if (!onUpdateProject) return;
    if (kfNames.length >= MOCHY_LIMITS.MAX_KEYFRAME_SETS) return;
    const tpl = starter || visibleStarters[0] || CUSTOM_KEYFRAME_STARTERS[0];
    let name = tpl.defaultName;
    let counter = 2;
    while (kfMap[name]) {
      name = `${tpl.defaultName}_${counter++}`;
    }
    const clonedFrames = structuredClone(tpl.frames);
    // Strip unsupported channels for the target layer automatically
    for (const stop of Object.values(clonedFrames)) {
      if (!animCaps.allowSelfBlur) delete stop.blur;
      if (!animCaps.allowRotate) delete stop.rotate;
      if (!animCaps.allow3DTilt) {
        delete stop.rotateX;
        delete stop.rotateY;
      }
    }
    const nextMap = {
      ...kfMap,
      [name]: clonedFrames,
    };
    onUpdateProject({ playerKeyframes: nextMap }, `Crear animación ${name}`);
    onUpdateLayer(
      layer.id,
      {
        animateKeyframeName: name,
        animateClock: tpl.clock,
        animateDuration: tpl.duration,
        animateRepeat: tpl.repeat,
      },
      `Aplicar ${name}`
    );
    setEditingKfName(name);
    setSelectedStopKey('100%');
    setControlSection(tpl.focusTab);
  };

  const duplicateKeyframeForLayer = (sourceName: string, overrideFrames?: Record<string, FrameStopValues>, label?: string) => {
    if (!onUpdateProject || kfNames.length >= MOCHY_LIMITS.MAX_KEYFRAME_SETS) return;
    const baseFrames = overrideFrames || normalizeKfMap(kfMap[sourceName]);
    const cloned = structuredClone(baseFrames);
    const newName = makeUniqueKfName(`${sourceName}_capa`);
    onUpdateProject(
      { playerKeyframes: { ...kfMap, [newName]: cloned } },
      label || `Copia independiente ${newName}`
    );
    onUpdateLayer(
      layer.id,
      {
        animateKeyframeName: newName,
        animateDuration: layer.animateDuration || 1600,
      },
      `Asignar ${newName} a ${layer.name}`
    );
    setEditingKfName(newName);
  };

  const commitFramesForCurrentLayer = (
    nextFrames: Record<string, FrameStopValues>,
    actionLabel: string
  ) => {
    if (!onUpdateProject || !activeKfName) return;
    // Safety guard: if the user is previewing another layer's keyframe (not yet assigned to this layer)
    // and edits it, automatically fork an independent copy for this layer instead of mutating the other layer!
    if (
      layer.animateKeyframeName !== activeKfName &&
      otherLayerUsers.length > 0 &&
      kfNames.length < MOCHY_LIMITS.MAX_KEYFRAME_SETS
    ) {
      duplicateKeyframeForLayer(activeKfName, nextFrames, actionLabel);
      return;
    }
    onUpdateProject(
      { playerKeyframes: { ...kfMap, [activeKfName]: nextFrames } },
      actionLabel
    );
  };

  const updateKeyframeFrame = (patch: Partial<FrameStopValues>) => {
    if (!onUpdateProject || !activeKfName || !currentFrames) return;
    const prevStop = currentFrames[effectiveStopKey] || {};
    const merged: FrameStopValues = { ...prevStop, ...patch };
    const nextFrames = {
      ...currentFrames,
      [effectiveStopKey]: merged,
    };
    commitFramesForCurrentLayer(nextFrames, `Editar ${activeKfName} (${effectiveStopKey})`);
  };

  const selectStop = (stopKey: string) => {
    setSelectedStopKey(stopKey);
    setPreviewPlaying(false);
    setPreviewPct(parseFloat(stopKey) || 0);
  };

  const addMidFrame = () => {
    if (!onUpdateProject || !activeKfName || !currentFrames) return;
    if (sortedStops.length >= 12) return;
    let pct = 50;
    const offsets = [0, -25, 25, -15, 15, -35, 35, -5, 5];
    for (const off of offsets) {
      const candidate = Math.max(5, Math.min(95, 50 + off));
      if (!currentFrames[`${candidate}%`]) {
        pct = candidate;
        break;
      }
    }
    while (currentFrames[`${pct}%`] && pct < 95) {
      pct += 5;
    }
    const key = `${pct}%`;
    if (currentFrames[key]) return;
    const sampled = sampleKeyframesAtPct(currentFrames, sortedStops, pct);
    const nextFrames = {
      ...currentFrames,
      [key]: {
        ...(Math.round(sampled.x) !== 0 ? { x: Math.round(sampled.x) } : {}),
        ...(Math.round(sampled.y) !== 0 ? { y: Math.round(sampled.y) } : {}),
        scale: Number(sampled.scale.toFixed(2)),
        ...(animCaps.allowRotate && Math.round(sampled.rotate) !== 0 ? { rotate: Math.round(sampled.rotate) } : {}),
      },
    };
    commitFramesForCurrentLayer(nextFrames, `Añadir frame ${key}`);
    selectStop(key);
  };

  const duplicateCurrentStop = () => {
    if (!onUpdateProject || !activeKfName || !currentFrames || sortedStops.length >= 12) return;
    let targetPct = Math.min(95, Math.max(5, effectiveStopPct === 100 ? 80 : effectiveStopPct + 10));
    while (currentFrames[`${targetPct}%`] && targetPct < 98) {
      targetPct += 2;
    }
    if (currentFrames[`${targetPct}%`]) {
      targetPct = 10;
      while (currentFrames[`${targetPct}%`] && targetPct < 95) {
        targetPct += 5;
      }
    }
    const key = `${targetPct}%`;
    if (currentFrames[key]) return;
    const nextFrames = {
      ...currentFrames,
      [key]: { ...activeStopVals },
    };
    commitFramesForCurrentLayer(nextFrames, `Duplicar frame a ${key}`);
    selectStop(key);
  };

  const moveMidStopPercent = (newPct: number) => {
    if (!onUpdateProject || !activeKfName || !currentFrames || !isMidStop) return;
    const clampedPct = Math.max(1, Math.min(99, Math.round(newPct)));
    const newKey = `${clampedPct}%`;
    if (newKey === effectiveStopKey || currentFrames[newKey]) return;
    const nextFrames: Record<string, FrameStopValues> = {};
    for (const [k, v] of Object.entries(currentFrames)) {
      nextFrames[k === effectiveStopKey ? newKey : k] = v;
    }
    commitFramesForCurrentLayer(nextFrames, `Mover frame a ${newKey}`);
    setSelectedStopKey(newKey);
    setPreviewPct(clampedPct);
  };

  const resetCurrentStop = () => {
    if (!onUpdateProject || !activeKfName || !currentFrames) return;
    const nextFrames = {
      ...currentFrames,
      [effectiveStopKey]: { scale: 1 },
    };
    commitFramesForCurrentLayer(nextFrames, `Restablecer frame ${effectiveStopKey}`);
  };

  const removeCurrentStop = () => {
    if (!onUpdateProject || !activeKfName || !currentFrames || sortedStops.length <= 2) return;
    const nextFrames = { ...currentFrames };
    delete nextFrames[effectiveStopKey];
    commitFramesForCurrentLayer(nextFrames, `Quitar frame ${effectiveStopKey}`);
    selectStop(sortStopKeys(Object.keys(nextFrames))[0] || '0%');
  };

  const deleteKeyframeSet = (nameToDelete: string) => {
    if (!onUpdateProject) return;
    const nextMap = { ...kfMap };
    delete nextMap[nameToDelete];
    onUpdateProject({ playerKeyframes: nextMap }, `Eliminar animación ${nameToDelete}`);
    if (layer.animateKeyframeName === nameToDelete) {
      onUpdateLayer(layer.id, { animateKeyframeName: undefined }, 'Desvincular keyframe');
    }
    if (editingKfName === nameToDelete) {
      setEditingKfName('');
    }
  };

  const renameKeyframeSet = (oldName: string, rawNew: string) => {
    if (!onUpdateProject) return;
    const clean = rawNew
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '_')
      .slice(0, 28);
    if (!clean || clean === oldName || kfMap[clean]) return;
    const nextMap: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(kfMap)) {
      nextMap[k === oldName ? clean : k] = v;
    }
    onUpdateProject({ playerKeyframes: nextMap }, `Renombrar ${clean}`);
    if (layer.animateKeyframeName === oldName) {
      onUpdateLayer(layer.id, { animateKeyframeName: clean }, 'Actualizar referencia keyframe');
    }
    setEditingKfName(clean);
  };

  const XY_PAD_RANGE = 100;
  const applyXyFromClient = (clientX: number, clientY: number) => {
    const el = xyPadRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = Math.max(-1, Math.min(1, ((clientX - rect.left) / rect.width) * 2 - 1));
    const ny = Math.max(-1, Math.min(1, ((clientY - rect.top) / rect.height) * 2 - 1));
    let nextX = Math.round(nx * XY_PAD_RANGE);
    let nextY = Math.round(ny * XY_PAD_RANGE);
    if (Math.abs(nextX) <= 4) nextX = 0;
    if (Math.abs(nextY) <= 4) nextY = 0;
    updateKeyframeFrame({
      x: nextX === 0 ? undefined : nextX,
      y: nextY === 0 ? undefined : nextY,
    });
  };

  const handleXyPadPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    setPreviewPlaying(false);
    setPreviewPct(effectiveStopPct);
    setXyDragging(true);
    applyXyFromClient(e.clientX, e.clientY);

    const onMove = (ev: PointerEvent) => applyXyFromClient(ev.clientX, ev.clientY);
    const onUp = () => {
      setXyDragging(false);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const curX = activeStopVals.x ?? 0;
  const curY = activeStopVals.y ?? 0;
  const curScale = activeStopVals.scale ?? 1;
  const curRotate = activeStopVals.rotate ?? 0;
  const curRotateX = activeStopVals.rotateX ?? 0;
  const curRotateY = activeStopVals.rotateY ?? 0;
  const curOpacity = activeStopVals.opacity ?? 1;
  const curBlur = activeStopVals.blur ?? 0;

  const hasMoveEdits = curX !== 0 || curY !== 0;
  const hasScaleRotateEdits = curScale !== 1 || (animCaps.allowRotate && curRotate !== 0);
  const hasEffectEdits =
    (animCaps.allow3DTilt && (curRotateX !== 0 || curRotateY !== 0)) ||
    curOpacity !== 1 ||
    (animCaps.allowSelfBlur && curBlur !== 0);

  const padDotLeftPct = 50 + Math.max(-1, Math.min(1, curX / XY_PAD_RANGE)) * 44;
  const padDotTopPct = 50 + Math.max(-1, Math.min(1, curY / XY_PAD_RANGE)) * 44;

  const scaleRotateTabLabel = animCaps.allowRotate ? 'Escala y Giro' : 'Escala';
  const effectsTabLabel =
    animCaps.allow3DTilt && animCaps.allowSelfBlur
      ? '3D y Blur'
      : animCaps.allowSelfBlur
      ? 'Opacidad y Blur'
      : animCaps.allow3DTilt
      ? '3D y Opacidad'
      : 'Opacidad';

  const renderPreviewGlyph = () => {
    const t = layer.type;
    const baseStyle: React.CSSProperties = {
      transform: `perspective(240px) translate3d(${(sampledPose.x * 0.35).toFixed(1)}px, ${(
        sampledPose.y * 0.25
      ).toFixed(1)}px, 0) scale(${sampledPose.scale.toFixed(3)}) rotate(${(
        animCaps.allowRotate ? sampledPose.rotate : 0
      ).toFixed(1)}deg) rotateX(${(animCaps.allow3DTilt ? sampledPose.rotateX : 0).toFixed(
        1
      )}deg) rotateY(${(animCaps.allow3DTilt ? sampledPose.rotateY : 0).toFixed(1)}deg)`,
      opacity: sampledPose.opacity,
      filter:
        animCaps.allowSelfBlur && sampledPose.blur > 0
          ? `blur(${(sampledPose.blur * 0.4).toFixed(1)}px)`
          : undefined,
    };

    if (t === 'visualizer') {
      const isRing = (layer.props.vizStyle || 'bars') === 'ring';
      return (
        <div
          className="px-2 py-1.5 rounded-[4px] bg-[#1D2D3E] border border-[#38BDF8]/40 flex items-end justify-center gap-[2.5px] pointer-events-none select-none"
          style={baseStyle}
        >
          {isRing ? (
            <div className="w-6 h-6 rounded-full border-2 border-dashed border-[#38BDF8]" />
          ) : (
            [8, 16, 12, 20, 10, 14].map((h, i) => (
              <span
                key={i}
                className="w-[3px] rounded-full bg-[#38BDF8]"
                style={{ height: `${h}px` }}
              />
            ))
          )}
        </div>
      );
    }

    if (t === 'progress' || t === 'volume') {
      return (
        <div
          className="w-20 h-3 px-1.5 rounded-full bg-[var(--studio-bg)] border border-white/20 flex items-center pointer-events-none select-none"
          style={baseStyle}
        >
          <div className="w-full h-1 rounded-full bg-[var(--studio-raised)] overflow-hidden">
            <div className="w-3/5 h-full rounded-full bg-[#38BDF8]" />
          </div>
        </div>
      );
    }

    if (t === 'title' || t === 'artist' || t === 'album' || t === 'text' || t === 'time') {
      return (
        <div
          className="px-2.5 py-1 rounded-[8px] bg-[var(--studio-deep)] border border-white/20 text-[11px] font-semibold text-[var(--studio-text)] pointer-events-none select-none"
          style={baseStyle}
        >
          {t === 'time' ? '01:24' : 'Aa'}
        </div>
      );
    }

    if (t === 'lyrics' || t === 'queue') {
      return (
        <div
          className="w-16 px-2 py-1.5 rounded-[8px] bg-[var(--studio-deep)] border border-white/20 space-y-1 pointer-events-none select-none"
          style={baseStyle}
        >
          <div className="h-1 w-full rounded bg-white/30" />
          <div className="h-1.5 w-4/5 rounded bg-[#38BDF8]" />
          <div className="h-1 w-3/5 rounded bg-white/25" />
        </div>
      );
    }

    const isCircular =
      (t === 'cover' && layer.props.coverShape === 'circle') ||
      (t === 'shape' && layer.props.shapeKind === 'circle') ||
      t === 'button' ||
      t === 'controls';

    return (
      <div
        className={`w-9 h-9 ${
          isCircular ? 'rounded-full' : 'rounded-[5px]'
        } bg-gradient-to-br from-[#38BDF8] to-[#2680EB] border border-white/35 shadow-none flex items-center justify-center text-[9px] font-bold text-white select-none pointer-events-none`}
        style={baseStyle}
      >
        {t === 'cover' ? 'ART' : t === 'blur' ? 'BLR' : t === 'button' ? 'BTN' : 'UI'}
      </div>
    );
  };

  return (
    <div className="space-y-3">
      {/* 1. Predetermined 1-click Animation Style Presets (Filtered by block coherence) */}
      <div className="rounded-[8px] bg-[var(--studio-bg)] border border-[var(--studio-hairline)] overflow-hidden">
        <div className="px-3 py-2 bg-[var(--studio-card)] border-b border-[var(--studio-hairline)] flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-[var(--studio-text)] flex items-center gap-1.5">
            <Wand2 className="w-3.5 h-3.5 text-[var(--studio-text-muted)]" />
            Estilos para {layer.type}
          </span>
          <span className="text-[9.5px] text-[var(--studio-text-muted)]">1 clic</span>
        </div>

        <div className="p-2.5 grid grid-cols-2 gap-1.5">
          {visiblePresets.map((preset) => {
            const active = preset.matches(layer);
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() =>
                  onUpdateLayer(layer.id, preset.apply(), `Estilo animación: ${preset.label}`)
                }
                className={`p-2 rounded-[6px] border text-left transition-colors ${
                  active
                    ? 'bg-[#2680eb]/20 border-[#2680eb] text-white'
                    : 'bg-[var(--studio-deep)] border-[var(--studio-hairline)] hover:border-[var(--studio-hairline-strong)] hover:bg-[var(--studio-bg)] text-[var(--studio-text)]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-medium truncate">{preset.label}</span>
                  {active && <Check className="w-3 h-3 text-[var(--studio-text-muted)] shrink-0" />}
                </div>
                <div className="text-[9.5px] text-[var(--studio-text-muted)] truncate mt-0.5">{preset.desc}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Custom Keyframes Builder (collapsible by default) */}
      <div className="rounded-[8px] bg-[var(--studio-bg)] border border-[var(--studio-hairline)] overflow-hidden">
        <div className="px-2.5 py-2 bg-[var(--studio-card)] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setCustomOpen((v) => !v)}
            className="flex-1 min-w-0 flex items-center gap-1.5 text-left"
          >
            {customOpen ? (
              <ChevronDown className="w-3.5 h-3.5 text-[var(--studio-text-secondary)] shrink-0" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5 text-[var(--studio-text-secondary)] shrink-0" />
            )}
            <Sparkles className="w-3.5 h-3.5 text-[var(--studio-text-muted)] shrink-0" />
            <span className="text-[11px] font-semibold text-[var(--studio-text)] truncate">
              Animaciones personalizadas
            </span>
            {activeKfName && (
              <span className="px-1.5 py-0.5 rounded-[6px] bg-[#2680eb]/20 border border-[#2680eb]/50 text-[9px] font-mono text-[var(--studio-accent)] truncate max-w-[90px]">
                {activeKfName}
              </span>
            )}
          </button>
          {onUpdateProject ? (
            <button
              type="button"
              disabled={kfNames.length >= MOCHY_LIMITS.MAX_KEYFRAME_SETS}
              onClick={() => {
                setCustomOpen(true);
                createCustomKeyframe(visibleStarters[0]);
              }}
              className="flex items-center gap-1 px-2 py-0.5 rounded-[6px] bg-[var(--studio-accent)] hover:bg-[#1E6FCC] border border-[#2680eb] text-[10px] font-medium text-white disabled:opacity-40 transition-colors shrink-0 whitespace-nowrap"
            >
              <Plus className="w-3 h-3 shrink-0" />
              <span>Nueva</span>
            </button>
          ) : (
            <span className="text-[9.5px] text-[var(--studio-text-muted)] tabular-nums shrink-0">
              {kfNames.length}/{MOCHY_LIMITS.MAX_KEYFRAME_SETS}
            </span>
          )}
        </div>

        {customOpen && (
        <div className="p-2.5 space-y-2.5 border-t border-[var(--studio-hairline)]">
          {!activeKfName ? (
            <div className="space-y-2">
              <div className="text-[10.5px] text-[var(--studio-text-secondary)] leading-snug">
                Esta capa (<strong className="text-[var(--studio-text)]">{layer.name}</strong>) no tiene animación personalizada propia. Crea una exclusiva o reutiliza una existente:
              </div>
              {kfNames.length > 0 && (
                <select
                  value=""
                  onChange={(e) => {
                    if (e.target.value) setEditingKfName(e.target.value);
                  }}
                  className="w-full bg-[var(--studio-deep)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-1 font-mono text-[10.5px] text-[var(--studio-text-secondary)]"
                >
                  <option value="">Elegir o copiar existente ({kfNames.length})…</option>
                  {kfNames.map((n) => {
                    const usedBy = (keyframeUsersMap[n] || []).map((l) => l.name);
                    return (
                      <option key={n} value={n}>
                        {n} {usedBy.length > 0 ? `(usada en: ${usedBy.join(', ')})` : ''}
                      </option>
                    );
                  })}
                </select>
              )}
              <div className="grid grid-cols-2 gap-1.5">
                {visibleStarters.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    disabled={kfNames.length >= MOCHY_LIMITS.MAX_KEYFRAME_SETS}
                    onClick={() => createCustomKeyframe(st)}
                    className="p-1.5 rounded-[6px] bg-[var(--studio-deep)] hover:bg-[#2F3F52] border border-[var(--studio-hairline)] hover:border-[#2680eb] disabled:opacity-40 text-left text-[10px] text-[var(--studio-text)] transition-colors"
                  >
                    + {st.label}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {/* Select / Copy / Delete bar */}
              <div className="flex items-center gap-1.5">
                <select
                  value={activeKfName}
                  onChange={(e) => setEditingKfName(e.target.value)}
                  className="flex-1 min-w-0 bg-[var(--studio-deep)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-1 font-mono text-[11px] text-[var(--studio-text)]"
                >
                  <option value="">— Ninguna en esta capa —</option>
                  {kfNames.map((n) => {
                    const others = (keyframeUsersMap[n] || []).filter((l) => l.id !== layer.id).map((l) => l.name);
                    return (
                      <option key={n} value={n}>
                        {n} {layer.animateKeyframeName === n ? '★ activa' : others.length > 0 ? `(${others.join(', ')})` : ''}
                      </option>
                    );
                  })}
                </select>
                {onUpdateProject && kfNames.length < MOCHY_LIMITS.MAX_KEYFRAME_SETS && (
                  <button
                    type="button"
                    onClick={() => duplicateKeyframeForLayer(activeKfName)}
                    title="Crear una copia independiente solo para esta capa"
                    className="p-1.5 rounded-[6px] bg-[var(--studio-deep)] hover:bg-[#2F3F52] border border-[var(--studio-hairline-strong)] text-[var(--studio-text-secondary)] hover:text-[var(--studio-text-muted)]"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                )}
                {onUpdateProject && (
                  <button
                    type="button"
                    onClick={() => deleteKeyframeSet(activeKfName)}
                    title="Eliminar esta animación personalizada"
                    className="p-1.5 rounded-[6px] bg-[var(--studio-deep)] hover:bg-rose-500/20 border border-[var(--studio-hairline-strong)] text-[var(--studio-text-muted)] hover:text-rose-700 dark:text-rose-300"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>

              {/* Shared-keyframe safety banner */}
              {otherLayerUsers.length > 0 && (
                <div className="p-2 rounded-[6px] bg-amber-50 dark:bg-amber-950/35 border border-amber-500/40 text-[10px] text-amber-800 dark:text-amber-200 space-y-1.5">
                  <div className="leading-snug">
                    {layer.animateKeyframeName === activeKfName
                      ? `Compartida con: ${otherLayerUsers.map((l) => l.name).join(', ')}. Los cambios afectarán a esas capas.`
                      : `"${activeKfName}" pertenece a ${otherLayerUsers.map((l) => l.name).join(', ')}. Si editas algún valor, se creará una copia propia para "${layer.name}".`}
                  </div>
                  {onUpdateProject && kfNames.length < MOCHY_LIMITS.MAX_KEYFRAME_SETS && (
                    <button
                      type="button"
                      onClick={() => duplicateKeyframeForLayer(activeKfName)}
                      className="px-2 py-0.5 rounded-[6px] bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/50 text-amber-900 dark:text-amber-100 font-medium"
                    >
                      Separar copia exclusiva para "{layer.name}"
                    </button>
                  )}
                </div>
              )}

              {/* Quick apply to current layer */}
              <div className="flex items-center gap-1.5">
                {layer.animateKeyframeName === activeKfName ? (
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateLayer(layer.id, { animateKeyframeName: undefined }, 'Quitar keyframe de capa');
                      setEditingKfName('');
                    }}
                    className="flex-1 py-1 px-2 rounded-[6px] bg-[#2680eb]/20 border border-[#2680eb] text-[10.5px] font-medium text-white flex items-center justify-center gap-1.5"
                  >
                    <Check className="w-3 h-3 text-[var(--studio-text-muted)]" />
                    <span>Aplicada a esta capa (clic para quitar)</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateLayer(
                        layer.id,
                        {
                          animateKeyframeName: activeKfName,
                          animateDuration: layer.animateDuration || 1600,
                        },
                        `Aplicar animación ${activeKfName}`
                      )
                    }
                    className="flex-1 py-1 px-2 rounded-[6px] bg-[#2680eb]/25 hover:bg-[#2f81f7]/40 border border-[#2680eb]/60 text-[10.5px] font-medium text-[var(--studio-accent)] transition-colors"
                  >
                    Aplicar "{activeKfName}" a esta capa
                  </button>
                )}
              </div>

              {/* Rename */}
              {onUpdateProject && (
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] text-[var(--studio-text-muted)] shrink-0">Nombre:</span>
                  <input
                    type="text"
                    key={activeKfName}
                    defaultValue={activeKfName}
                    onBlur={(e) => renameKeyframeSet(activeKfName, e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        (e.target as HTMLInputElement).blur();
                      }
                    }}
                    className="flex-1 min-w-0 bg-[var(--studio-deep)] border border-[var(--studio-hairline)] focus:border-[var(--studio-accent)] rounded-[6px] px-1.5 py-0.5 font-mono text-[10px] text-sky-800 dark:text-sky-200"
                  />
                </div>
              )}

              {/* Visual Keyframe Editor */}
              {currentFrames && (
                <div className="p-2.5 rounded-[6px] bg-[var(--studio-deep)] border border-[var(--studio-hairline)] space-y-2.5">
                  {/* Live Visual Stage Preview + Play/Scrub */}
                  <div className="rounded-[6px] bg-[var(--studio-card-soft)] border border-[var(--studio-hairline)] p-2 space-y-2">
                    <div className="relative h-20 rounded-[6px] bg-[#121212] border border-[#2B2B2B] overflow-hidden flex items-center justify-center">
                      <div className="absolute inset-y-0 left-1/2 w-px bg-[var(--studio-raised)] pointer-events-none" />
                      <div className="absolute inset-x-0 top-1/2 h-px bg-[var(--studio-raised)] pointer-events-none" />

                      {renderPreviewGlyph()}

                      <button
                        type="button"
                        onClick={() => setPreviewPlaying((p) => !p)}
                        title={previewPlaying ? 'Pausar vista previa' : 'Reproducir animación'}
                        className="absolute bottom-1.5 left-1.5 flex items-center gap-1 px-1.5 py-0.5 rounded-[6px] bg-[var(--studio-bg)]/90 hover:bg-[var(--studio-hover)] border border-[var(--studio-hairline-strong)] text-[9.5px] text-[var(--studio-text)]"
                      >
                        {previewPlaying ? (
                          <Pause className="w-2.5 h-2.5 text-[var(--studio-text-muted)]" />
                        ) : (
                          <Play className="w-2.5 h-2.5 text-[var(--studio-text-muted)]" />
                        )}
                        <span className="font-mono tabular-nums">
                          {Math.round(previewPlaying ? previewPct : effectiveStopPct)}%
                        </span>
                      </button>
                    </div>

                    <div className="space-y-1">
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={1}
                        value={Math.round(previewPlaying ? previewPct : effectiveStopPct)}
                        onChange={(e) => {
                          setPreviewPlaying(false);
                          setPreviewPct(Number(e.target.value));
                        }}
                        title="Desliza para previsualizar cualquier instante de la animación (0%–100%)"
                        className="studio-slider w-full h-2"
                      />
                    </div>
                  </div>

                  {/* Frame stops bar + quick frame actions */}
                  <div className="flex items-center justify-between gap-1 flex-wrap">
                    <div className="flex items-center gap-1 flex-wrap">
                      {sortedStops.map((stopKey) => (
                        <button
                          key={stopKey}
                          type="button"
                          onClick={() => selectStop(stopKey)}
                          className={`px-2 py-0.5 rounded-[6px] font-mono text-[10px] border transition-colors ${
                            effectiveStopKey === stopKey
                              ? 'bg-[var(--studio-accent)] border-[#2680eb] text-white font-semibold'
                              : 'bg-[var(--studio-card-soft)] border-[var(--studio-hairline)] text-[var(--studio-text-secondary)] hover:border-[var(--studio-hairline-strong)]'
                          }`}
                        >
                          {stopKey}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={addMidFrame}
                        disabled={sortedStops.length >= 12}
                        className="px-1.5 py-0.5 rounded-[6px] bg-[var(--studio-bg)] hover:bg-[var(--studio-raised)] border border-[var(--studio-hairline-strong)] text-[10px] text-sky-700 dark:text-sky-300 disabled:opacity-40"
                        title="Añadir fotograma intermedio"
                      >
                        + Frame
                      </button>
                      <button
                        type="button"
                        onClick={duplicateCurrentStop}
                        disabled={sortedStops.length >= 12}
                        className="p-1 rounded-[6px] bg-[var(--studio-bg)] hover:bg-[var(--studio-raised)] border border-[var(--studio-hairline-strong)] text-[var(--studio-text-secondary)] disabled:opacity-40"
                        title="Duplicar este fotograma"
                      >
                        <Copy className="w-2.5 h-2.5" />
                      </button>
                      <button
                        type="button"
                        onClick={resetCurrentStop}
                        className="p-1 rounded-[6px] bg-[var(--studio-bg)] hover:bg-[var(--studio-raised)] border border-[var(--studio-hairline-strong)] text-[var(--studio-text-secondary)]"
                        title="Restablecer valores de este fotograma"
                      >
                        <RotateCcw className="w-2.5 h-2.5" />
                      </button>
                      {sortedStops.length > 2 && (
                        <button
                          type="button"
                          onClick={removeCurrentStop}
                          className="p-1 rounded-[6px] bg-[var(--studio-bg)] hover:bg-rose-500/20 border border-[var(--studio-hairline-strong)] text-[var(--studio-text-muted)] hover:text-rose-700 dark:text-rose-300"
                          title="Quitar este fotograma"
                        >
                          <Trash2 className="w-2.5 h-2.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Mid-frame % position slider when editing an intermediate frame */}
                  {isMidStop && (
                    <RangeNumberInput
                      label={`Posición del frame (${effectiveStopKey})`}
                      value={effectiveStopPct}
                      min={1}
                      max={99}
                      step={1}
                      unit="%"
                      showSlider
                      showSteppers
                      compact
                      onChange={moveMidStopPercent}
                    />
                  )}

                  {/* Coherent controller category tabs */}
                  <div className="grid grid-cols-3 gap-1 p-0.5 bg-[var(--studio-card)] rounded-[6px] border border-[#353535]">
                    {(
                      [
                        { id: 'move', label: 'Posición XY', activeDot: hasMoveEdits },
                        { id: 'scaleRotate', label: scaleRotateTabLabel, activeDot: hasScaleRotateEdits },
                        { id: 'effects', label: effectsTabLabel, activeDot: hasEffectEdits },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setControlSection(tab.id)}
                        className={`relative py-1 px-1.5 rounded-[6px] text-[10px] font-medium transition-colors flex items-center justify-center gap-1 ${
                          controlSection === tab.id
                            ? 'bg-[var(--studio-accent)] text-white'
                            : 'text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-bg)]'
                        }`}
                      >
                        <span className="truncate">{tab.label}</span>
                        {tab.activeDot && (
                          <span
                            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                              controlSection === tab.id ? 'bg-white' : 'bg-[#4EA1FF]'
                            }`}
                          />
                        )}
                      </button>
                    ))}
                  </div>

                  {/* Tab 1: Interactive 2D XY Drag Pad + X / Y sliders & quick offsets */}
                  {controlSection === 'move' && (
                    <div className="space-y-2.5 pt-0.5">
                      <div className="flex items-start gap-2.5">
                        <div className="shrink-0 space-y-1">
                          <div
                            ref={xyPadRef}
                            onPointerDown={handleXyPadPointerDown}
                            onDoubleClick={() => updateKeyframeFrame({ x: undefined, y: undefined })}
                            title="Arrastra el punto para mover X / Y fácilmente (doble clic para centrar)"
                            className={`relative w-24 h-24 rounded-[8px] border bg-[#161616] cursor-crosshair select-none touch-none ${
                              xyDragging ? 'border-[#2680eb]' : 'border-[var(--studio-hairline)] hover:border-[#5C5C5C]'
                            }`}
                          >
                            <div className="absolute inset-y-0 left-1/2 w-px bg-[var(--studio-raised)] pointer-events-none" />
                            <div className="absolute inset-x-0 top-1/2 h-px bg-[var(--studio-raised)] pointer-events-none" />
                            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full border border-white/20 pointer-events-none" />

                            <svg className="absolute inset-0 w-full h-full pointer-events-none">
                              <line
                                x1="50%"
                                y1="50%"
                                x2={`${padDotLeftPct}%`}
                                y2={`${padDotTopPct}%`}
                                stroke="#38BDF8"
                                strokeOpacity={0.55}
                                strokeWidth={1.5}
                              />
                            </svg>

                            <div
                              className="absolute w-3.5 h-3.5 -ml-[7px] -mt-[7px] rounded-full bg-[var(--studio-accent)] border-2 border-white shadow pointer-events-none"
                              style={{ left: `${padDotLeftPct}%`, top: `${padDotTopPct}%` }}
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => updateKeyframeFrame({ x: undefined, y: undefined })}
                            disabled={curX === 0 && curY === 0}
                            className="w-24 py-0.5 rounded-[6px] bg-[var(--studio-bg)] hover:bg-[var(--studio-raised)] border border-[var(--studio-hairline)] text-[9.5px] text-[var(--studio-text-secondary)] disabled:opacity-40 flex items-center justify-center gap-1"
                          >
                            <Crosshair className="w-2.5 h-2.5 text-[var(--studio-text-muted)]" />
                            <span>Centrar</span>
                          </button>
                        </div>

                        <div className="flex-1 min-w-0 space-y-2.5">
                          <RangeNumberInput
                            label="X"
                            value={curX}
                            min={-400}
                            max={400}
                            step={2}
                            unit="dp"
                            defaultValue={0}
                            showSlider
                            showSteppers
                            compact
                            inputWidthClass="w-10 text-center"
                            onChange={(v) => updateKeyframeFrame({ x: v === 0 ? undefined : v })}
                          />
                          <RangeNumberInput
                            label="Y"
                            value={curY}
                            min={-400}
                            max={400}
                            step={2}
                            unit="dp"
                            defaultValue={0}
                            showSlider
                            showSteppers
                            compact
                            inputWidthClass="w-10 text-center"
                            onChange={(v) => updateKeyframeFrame({ y: v === 0 ? undefined : v })}
                          />
                          <div className="flex items-center gap-1 flex-wrap">
                            {[
                              { label: 'Sube -10', x: undefined, y: -10 },
                              { label: 'Baja +10', x: undefined, y: 10 },
                              { label: 'Der +16', x: 16, y: undefined },
                            ].map((chip) => (
                              <button
                                key={chip.label}
                                type="button"
                                onClick={() => updateKeyframeFrame({ x: chip.x, y: chip.y })}
                                className="px-1.5 py-0.5 rounded-[6px] bg-[var(--studio-card)] hover:bg-[#2F3F52] border border-[var(--studio-hairline)] text-[9.5px] text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)]"
                              >
                                {chip.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Tab 2: Scale & conditional Rotation */}
                  {controlSection === 'scaleRotate' && (
                    <div className="space-y-3 pt-0.5">
                      <div className="space-y-1.5">
                        <RangeNumberInput
                          label="Escala"
                          value={curScale}
                          min={0}
                          max={3}
                          step={0.05}
                          unit="×"
                          defaultValue={1}
                          showSlider
                          showSteppers
                          compact
                          onChange={(v) => updateKeyframeFrame({ scale: v === 1 ? undefined : v })}
                        />
                        <div className="flex items-center gap-1 flex-wrap">
                          {[0.5, 0.85, 1, 1.1, 1.25, 1.5].map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => updateKeyframeFrame({ scale: preset === 1 ? undefined : preset })}
                              className={`px-1.5 py-0.5 rounded-[6px] border font-mono text-[9.5px] transition-colors ${
                                Math.abs(curScale - preset) < 0.01
                                  ? 'bg-[#2680eb]/30 border-[#2680eb] text-white'
                                  : 'bg-[var(--studio-card)] border-[var(--studio-hairline)] text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)]'
                              }`}
                            >
                              {preset}×
                            </button>
                          ))}
                        </div>
                      </div>

                      {animCaps.allowRotate ? (
                        <div className="space-y-1.5 pt-2 border-t border-[var(--studio-hairline)]">
                          <RangeNumberInput
                            label="Giro"
                            value={curRotate}
                            min={-1440}
                            max={1440}
                            step={5}
                            unit="°"
                            defaultValue={0}
                            showSlider
                            showSteppers
                            compact
                            onChange={(v) => updateKeyframeFrame({ rotate: v === 0 ? undefined : v })}
                          />
                          <div className="flex items-center gap-1 flex-wrap">
                            {[-90, -15, 0, 15, 90, 180, 360].map((deg) => (
                              <button
                                key={deg}
                                type="button"
                                onClick={() => updateKeyframeFrame({ rotate: deg === 0 ? undefined : deg })}
                                className={`px-1.5 py-0.5 rounded-[6px] border font-mono text-[9.5px] transition-colors ${
                                  curRotate === deg
                                    ? 'bg-[#2680eb]/30 border-[#2680eb] text-white'
                                    : 'bg-[var(--studio-card)] border-[var(--studio-hairline)] text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)]'
                                }`}
                              >
                                {deg}°
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="pt-2 border-t border-[var(--studio-hairline)] text-[10px] text-[var(--studio-text-muted)]">
                          Este bloque ({layer.type}) mantiene orientación recta para no dificultar lectura o arrastre.
                        </div>
                      )}
                    </div>
                  )}

                  {/* Tab 3: Coherent 3D Tilt (when supported) + Opacity + Blur (hidden on blur blocks) */}
                  {controlSection === 'effects' && (
                    <div className="space-y-2.5 pt-0.5">
                      {animCaps.allow3DTilt && (
                        <>
                          <RangeNumberInput
                            label="Inclinación 3D X"
                            value={curRotateX}
                            min={-85}
                            max={85}
                            step={1}
                            unit="°"
                            defaultValue={0}
                            showSlider
                            showSteppers
                            compact
                            onChange={(v) => updateKeyframeFrame({ rotateX: v === 0 ? undefined : v })}
                          />
                          <RangeNumberInput
                            label="Inclinación 3D Y"
                            value={curRotateY}
                            min={-85}
                            max={85}
                            step={1}
                            unit="°"
                            defaultValue={0}
                            showSlider
                            showSteppers
                            compact
                            onChange={(v) => updateKeyframeFrame({ rotateY: v === 0 ? undefined : v })}
                          />
                        </>
                      )}

                      <div className={`space-y-1.5 ${animCaps.allow3DTilt ? 'pt-1.5 border-t border-[var(--studio-hairline)]' : ''}`}>
                        <RangeNumberInput
                          label="Opacidad"
                          value={curOpacity}
                          min={0}
                          max={1}
                          step={0.05}
                          unit=""
                          defaultValue={1}
                          showSlider
                          showSteppers
                          compact
                          onChange={(v) => updateKeyframeFrame({ opacity: v === 1 ? undefined : v })}
                        />
                        <div className="flex items-center gap-1">
                          {[0, 0.35, 0.7, 1].map((op) => (
                            <button
                              key={op}
                              type="button"
                              onClick={() => updateKeyframeFrame({ opacity: op === 1 ? undefined : op })}
                              className={`px-1.5 py-0.5 rounded-[6px] border font-mono text-[9.5px] transition-colors ${
                                Math.abs(curOpacity - op) < 0.01
                                  ? 'bg-[#2680eb]/30 border-[#2680eb] text-white'
                                  : 'bg-[var(--studio-card)] border-[var(--studio-hairline)] text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)]'
                              }`}
                            >
                              {Math.round(op * 100)}%
                            </button>
                          ))}
                        </div>
                      </div>

                      {animCaps.allowSelfBlur && (
                        <RangeNumberInput
                          label="Desenfoque (Blur · A12+)"
                          value={curBlur}
                          min={0}
                          max={40}
                          step={1}
                          unit="dp"
                          defaultValue={0}
                          showSlider
                          showSteppers
                          compact
                          onChange={(v) => updateKeyframeFrame({ blur: v === 0 ? undefined : v })}
                        />
                      )}
                    </div>
                  )}

                  {/* Easing curve selector */}
                  <label className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--studio-hairline)] text-[10px] text-[var(--studio-text-secondary)]">
                    <span>Curva del tramo:</span>
                    <select
                      value={activeStopVals.easing || 'smooth'}
                      onChange={(e) =>
                        updateKeyframeFrame({ easing: e.target.value as MochyEasingPreset })
                      }
                      className="bg-[var(--studio-card-soft)] border border-[var(--studio-hairline-strong)] rounded-[6px] px-1.5 py-0.5 font-mono text-[10px] text-[var(--studio-text)]"
                    >
                      <option value="smooth">smooth (suave)</option>
                      <option value="linear">linear (constante)</option>
                      <option value="easeIn">easeIn (acelera)</option>
                      <option value="easeOut">easeOut (frena)</option>
                      <option value="easeInOut">easeInOut</option>
                      <option value="back">back (rebote)</option>
                      <option value="bounce">bounce (salto)</option>
                      <option value="elastic">elastic (elástico)</option>
                    </select>
                  </label>
                </div>
              )}

              {/* Quick create coherent templates */}
              {onUpdateProject && kfNames.length < MOCHY_LIMITS.MAX_KEYFRAME_SETS && (
                <div className="flex items-center gap-1 flex-wrap">
                  <span className="text-[9.5px] text-[var(--studio-text-muted)]">Plantillas:</span>
                  {visibleStarters.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => createCustomKeyframe(st)}
                      className="px-1.5 py-0.5 rounded bg-[var(--studio-raised)] hover:bg-sky-500/20 text-[9.5px] text-sky-800 dark:text-sky-200"
                    >
                      + {st.label}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
        )}
      </div>
    </div>
  );
};
