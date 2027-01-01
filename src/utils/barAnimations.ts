import type { BarIdleAnim, BarPressAnim, BarSelectAnim, BarShaderPreset } from '../types/mochy';
import type { ScreenShaderPreset } from './screenShaderGenerator';

export interface BarAnimMeta<T extends string> {
  id: T;
  label: string;
  desc: string;
  duration: number;
  easing?: string;
  keyframes: Record<string, Record<string, number | string>>;
}

export const BAR_PRESS_OPTIONS: BarAnimMeta<BarPressAnim>[] = [
  { id: 'none', label: 'Normal', desc: 'Sin animación extra al tocar', duration: 0, keyframes: {} },
  {
    id: 'squish',
    label: 'Aplastar',
    desc: 'Se ensancha y baja como goma',
    duration: 240,
    keyframes: { '50%': { scaleX: 1.24, scaleY: 0.76 } },
  },
  {
    id: 'pop',
    label: 'Pop',
    desc: 'Crece rápido y vuelve',
    duration: 220,
    easing: 'back',
    keyframes: { '45%': { scale: 1.28 } },
  },
  {
    id: 'shrink',
    label: 'Hundir',
    desc: 'Se encoge suave al presionar',
    duration: 180,
    keyframes: { '50%': { scale: 0.82 } },
  },
  {
    id: 'tilt',
    label: 'Inclinar',
    desc: 'Gira un toque rápido',
    duration: 260,
    keyframes: { '35%': { rotate: -14, scale: 1.1 }, '70%': { rotate: 8 } },
  },
  {
    id: 'bounce',
    label: 'Rebote',
    desc: 'Salto corto hacia arriba',
    duration: 300,
    easing: 'back',
    keyframes: { '35%': { y: -7, scale: 1.12 }, '70%': { y: 2, scale: 0.96 } },
  },
  {
    id: 'shake',
    label: 'Vibrar',
    desc: 'Sacudida lateral rápida',
    duration: 260,
    keyframes: {
      '20%': { x: -4 },
      '45%': { x: 4 },
      '70%': { x: -2 },
      '90%': { x: 2 },
    },
  },
  {
    id: 'jelly',
    label: 'Gelatina',
    desc: 'Rebote elástico horizontal y vertical',
    duration: 360,
    keyframes: {
      '25%': { scaleX: 1.24, scaleY: 0.78 },
      '50%': { scaleX: 0.86, scaleY: 1.18 },
      '75%': { scaleX: 1.06, scaleY: 0.94 },
    },
  },
  {
    id: 'flip_x',
    label: 'Volteo 3D',
    desc: 'Gira rápido como tarjeta vertical',
    duration: 340,
    easing: 'easeOut',
    keyframes: {
      '50%': { rotateX: 180, scale: 1.1 },
      '100%': { rotateX: 360, scale: 1 },
    },
  },
  {
    id: 'spin',
    label: 'Giro 360°',
    desc: 'Vuelta completa al pulsar',
    duration: 380,
    easing: 'easeOut',
    keyframes: {
      '50%': { rotate: 180, scale: 1.14 },
      '100%': { rotate: 360, scale: 1 },
    },
  },
  {
    id: 'drop',
    label: 'Caída',
    desc: 'Baja rápido y rebota al lugar',
    duration: 260,
    keyframes: {
      '40%': { y: 5, scale: 0.9, opacity: 0.82 },
    },
  },
  {
    id: 'stretch_y',
    label: 'Estirar',
    desc: 'Se alarga verticalmente al toque',
    duration: 260,
    easing: 'back',
    keyframes: {
      '40%': { scaleX: 0.8, scaleY: 1.28, y: -3 },
    },
  },
  {
    id: 'pulse_fade',
    label: 'Flash suave',
    desc: 'Destello de opacidad y escala',
    duration: 240,
    keyframes: {
      '45%': { opacity: 0.4, scale: 1.2 },
    },
  },
];

export const BAR_SELECT_OPTIONS: BarAnimMeta<BarSelectAnim>[] = [
  { id: 'none', label: 'Normal', desc: 'Cambio clásico de pestaña', duration: 0, keyframes: {} },
  {
    id: 'hop',
    label: 'Salto',
    desc: 'Sube con resorte al activarse',
    duration: 420,
    easing: 'back',
    keyframes: { '40%': { y: -8, scale: 1.08 } },
  },
  {
    id: 'zoom',
    label: 'Zoom',
    desc: 'Aumento elástico al iluminarse',
    duration: 380,
    easing: 'back',
    keyframes: { '0%': { scale: 0.8 }, '55%': { scale: 1.24 }, '100%': { scale: 1 } },
  },
  {
    id: 'wiggle',
    label: 'Balanceo',
    desc: 'Meneo alegre del ícono',
    duration: 460,
    keyframes: {
      '25%': { rotate: -15, scale: 1.1 },
      '55%': { rotate: 12, scale: 1.1 },
      '80%': { rotate: -5 },
    },
  },
  {
    id: 'flip',
    label: 'Giro 3D',
    desc: 'Voltea como tarjeta en el eje Y',
    duration: 480,
    easing: 'easeOut',
    keyframes: { '0%': { rotateY: 0 }, '50%': { rotateY: 180, scale: 1.15 }, '100%': { rotateY: 360 } },
  },
  {
    id: 'rise',
    label: 'Emerger',
    desc: 'Aparece desde abajo con foco',
    duration: 380,
    easing: 'easeOut',
    keyframes: { '0%': { y: 10, opacity: 0.35, scale: 0.88 }, '100%': { y: 0, opacity: 1, scale: 1 } },
  },
  {
    id: 'glow_pop',
    label: 'Destello',
    desc: 'Pulso luminoso con desenfoque',
    duration: 420,
    easing: 'easeOut',
    keyframes: { '0%': { scale: 0.86, blur: 6, opacity: 0.6 }, '45%': { scale: 1.22, blur: 0, opacity: 1 }, '100%': { scale: 1 } },
  },
  {
    id: 'spin_in',
    label: 'Entrada giro',
    desc: 'Llega girando con aumento',
    duration: 460,
    easing: 'back',
    keyframes: { '0%': { rotate: -180, scale: 0.65, opacity: 0.4 }, '100%': { rotate: 0, scale: 1, opacity: 1 } },
  },
  {
    id: 'flip_x',
    label: 'Tarjeta vert.',
    desc: 'Voltea en el eje vertical 3D',
    duration: 460,
    easing: 'easeOut',
    keyframes: { '0%': { rotateX: 0 }, '50%': { rotateX: 180, scale: 1.15 }, '100%': { rotateX: 360 } },
  },
  {
    id: 'slide_left',
    label: 'Deslizar izq.',
    desc: 'Entra rápido desde la izquierda',
    duration: 340,
    easing: 'easeOut',
    keyframes: { '0%': { x: -16, opacity: 0.25 }, '100%': { x: 0, opacity: 1 } },
  },
  {
    id: 'slide_right',
    label: 'Deslizar der.',
    desc: 'Entra rápido desde la derecha',
    duration: 340,
    easing: 'easeOut',
    keyframes: { '0%': { x: 16, opacity: 0.25 }, '100%': { x: 0, opacity: 1 } },
  },
  {
    id: 'heartbeat',
    label: 'Doble latido',
    desc: 'Dos pulsos rápidos al activarse',
    duration: 500,
    keyframes: { '20%': { scale: 1.24 }, '40%': { scale: 0.96 }, '65%': { scale: 1.16 } },
  },
  {
    id: 'jelly_pop',
    label: 'Elástico',
    desc: 'Deformación suave al entrar',
    duration: 480,
    keyframes: {
      '25%': { scaleX: 1.24, scaleY: 0.78 },
      '55%': { scaleX: 0.88, scaleY: 1.16 },
      '80%': { scaleX: 1.05, scaleY: 0.95 },
    },
  },
];

export const BAR_IDLE_OPTIONS: BarAnimMeta<BarIdleAnim>[] = [
  { id: 'none', label: 'Quieto', desc: 'La pestaña activa no se mueve', duration: 0, keyframes: {} },
  {
    id: 'breathe',
    label: 'Respirar',
    desc: 'Escala suave en bucle',
    duration: 2400,
    keyframes: { '50%': { scale: 1.1 } },
  },
  {
    id: 'float',
    label: 'Flotar',
    desc: 'Sube y baja suavemente',
    duration: 2200,
    keyframes: { '50%': { y: -4 } },
  },
  {
    id: 'sway',
    label: 'Oscilar',
    desc: 'Pequeño péndulo continuo',
    duration: 2600,
    keyframes: { '0%': { rotate: -6 }, '50%': { rotate: 6 }, '100%': { rotate: -6 } },
  },
  {
    id: 'pulse',
    label: 'Latido',
    desc: 'Doble pulso sutil y opacidad',
    duration: 1900,
    keyframes: { '25%': { scale: 1.14, opacity: 1 }, '50%': { scale: 1.0, opacity: 0.82 }, '75%': { scale: 1.08, opacity: 1 } },
  },
  {
    id: 'orbit',
    label: 'Órbita',
    desc: 'Recorrido circular muy suave',
    duration: 2800,
    keyframes: {
      '0%': { x: 0, y: -3 },
      '25%': { x: 3, y: 0 },
      '50%': { x: 0, y: 3 },
      '75%': { x: -3, y: 0 },
      '100%': { x: 0, y: -3 },
    },
  },
  {
    id: 'bounce_idle',
    label: 'Salto sutil',
    desc: 'Pequeño brinco cada ciclo',
    duration: 1800,
    keyframes: {
      '20%': { y: -5, scale: 1.06 },
      '40%': { y: 0, scale: 1 },
      '60%': { y: -2, scale: 1.02 },
    },
  },
  {
    id: 'flicker_idle',
    label: 'Parpadeo neón',
    desc: 'Destello retro discontinuo',
    duration: 2100,
    keyframes: {
      '18%': { opacity: 0.55 },
      '22%': { opacity: 1 },
      '64%': { opacity: 0.65 },
      '68%': { opacity: 1 },
    },
  },
  {
    id: 'spin_slow',
    label: 'Giro lento',
    desc: 'Rotación continua tranquila',
    duration: 6000,
    keyframes: { '0%': { rotate: 0 }, '100%': { rotate: 360 } },
  },
  {
    id: 'tilt_wave',
    label: 'Ola 3D',
    desc: 'Inclinación en perspectiva',
    duration: 2800,
    keyframes: { '25%': { rotateY: 16, rotateX: 8 }, '75%': { rotateY: -16, rotateX: -8 } },
  },
];

export interface TransitionComboPreset {
  id: string;
  title: string;
  desc: string;
  motion: 'mochy' | 'flicker' | 'glitch';
  fps: number;
  press: 'mochy' | 'flicker';
  pressAnim: BarPressAnim;
  selectAnim: BarSelectAnim;
  idleAnim: BarIdleAnim;
  shaderPreset: BarShaderPreset;
  shaderColor: string;
  shaderSecondaryColor: string;
  shaderSpeed: number;
  pillOverflow: boolean;
  screenPreset: ScreenShaderPreset;
}

export const TRANSITION_COMBO_PRESETS: TransitionComboPreset[] = [
  {
    id: 'combo_clean',
    title: 'Normal limpio',
    desc: 'Original suave sin shader ni efectos extra',
    motion: 'mochy',
    fps: 30,
    press: 'mochy',
    pressAnim: 'none',
    selectAnim: 'none',
    idleAnim: 'none',
    shaderPreset: 'none',
    shaderColor: '#FF2E85',
    shaderSecondaryColor: '#2EF5BD',
    shaderSpeed: 1.0,
    pillOverflow: false,
    screenPreset: 'none',
  },
  {
    id: 'combo_comet',
    title: 'Cometa Láser',
    desc: 'Visor Cyber + haz en barra + lente',
    motion: 'mochy',
    fps: 30,
    press: 'mochy',
    pressAnim: 'pop',
    selectAnim: 'slide_right',
    idleAnim: 'breathe',
    shaderPreset: 'comet',
    shaderColor: '#FF2E85',
    shaderSecondaryColor: '#38F2FF',
    shaderSpeed: 1.2,
    pillOverflow: true,
    screenPreset: 'cyber_vignette',
  },
  {
    id: 'combo_liquid',
    title: 'Onda Líquida',
    desc: 'Aura Fósforo + ondas en barra + flota',
    motion: 'mochy',
    fps: 30,
    press: 'mochy',
    pressAnim: 'jelly',
    selectAnim: 'jelly_pop',
    idleAnim: 'float',
    shaderPreset: 'liquid_wave',
    shaderColor: '#22D3EE',
    shaderSecondaryColor: '#818CF8',
    shaderSpeed: 1.15,
    pillOverflow: true,
    screenPreset: 'tint_aura',
  },
  {
    id: 'combo_prism',
    title: 'Prisma RGB',
    desc: 'Separación RGB total + volteo 3D',
    motion: 'mochy',
    fps: 30,
    press: 'mochy',
    pressAnim: 'flip_x',
    selectAnim: 'flip',
    idleAnim: 'tilt_wave',
    shaderPreset: 'prism_beam',
    shaderColor: '#FF4FD8',
    shaderSecondaryColor: '#2EF5BD',
    shaderSpeed: 1.05,
    pillOverflow: true,
    screenPreset: 'chromatic_rgb',
  },
  {
    id: 'combo_storm',
    title: 'Cinta VHS Glitch',
    desc: 'Tracking VHS + glitch 20 fps y rayos',
    motion: 'glitch',
    fps: 20,
    press: 'flicker',
    pressAnim: 'shake',
    selectAnim: 'glow_pop',
    idleAnim: 'flicker_idle',
    shaderPreset: 'electric_arc',
    shaderColor: '#60A5FA',
    shaderSecondaryColor: '#FFFFFF',
    shaderSpeed: 1.5,
    pillOverflow: false,
    screenPreset: 'vhs_tracking',
  },
  {
    id: 'combo_sonar',
    title: 'Monitor CRT',
    desc: 'Scanlines CRT + sonar + 14 fps',
    motion: 'flicker',
    fps: 14,
    press: 'flicker',
    pressAnim: 'shrink',
    selectAnim: 'rise',
    idleAnim: 'pulse',
    shaderPreset: 'sonar_sweep',
    shaderColor: '#10B981',
    shaderSecondaryColor: '#A7F3D0',
    shaderSpeed: 0.95,
    pillOverflow: false,
    screenPreset: 'crt_scanlines',
  },
  {
    id: 'combo_arcade',
    title: 'Arcade Pixel',
    desc: 'Cine cálido + estela pixel y 10 fps',
    motion: 'flicker',
    fps: 10,
    press: 'flicker',
    pressAnim: 'bounce',
    selectAnim: 'zoom',
    idleAnim: 'bounce_idle',
    shaderPreset: 'pixel_trail',
    shaderColor: '#F43F5E',
    shaderSecondaryColor: '#FDE047',
    shaderSpeed: 1.3,
    pillOverflow: true,
    screenPreset: 'film_grain',
  },
  {
    id: 'combo_aurora',
    title: 'Visión Térmica',
    desc: 'Mapa calor + aurora fluida y órbita',
    motion: 'mochy',
    fps: 30,
    press: 'mochy',
    pressAnim: 'stretch_y',
    selectAnim: 'glow_pop',
    idleAnim: 'orbit',
    shaderPreset: 'aurora_flow',
    shaderColor: '#2DD4BF',
    shaderSecondaryColor: '#C084FC',
    shaderSpeed: 0.85,
    pillOverflow: true,
    screenPreset: 'thermal_vision',
  },
];

export function buildBarAnimationsManifest(bar: {
  pressAnim?: BarPressAnim;
  selectAnim?: BarSelectAnim;
  idleAnim?: BarIdleAnim;
}): {
  keyframes?: Record<string, Record<string, Record<string, number | string>>>;
  press?: { keyframes: string; duration: number; easing?: string };
  select?: { keyframes: string; duration: number; easing?: string };
  idle?: { keyframes: string; duration: number; easing?: string };
} {
  const kf: Record<string, Record<string, Record<string, number | string>>> = {};
  const out: {
    keyframes?: Record<string, Record<string, Record<string, number | string>>>;
    press?: { keyframes: string; duration: number; easing?: string };
    select?: { keyframes: string; duration: number; easing?: string };
    idle?: { keyframes: string; duration: number; easing?: string };
  } = {};

  const pMeta = bar.pressAnim && bar.pressAnim !== 'none'
    ? BAR_PRESS_OPTIONS.find((o) => o.id === bar.pressAnim)
    : undefined;
  if (pMeta) {
    const key = `press_${pMeta.id}`;
    kf[key] = pMeta.keyframes;
    out.press = {
      keyframes: key,
      duration: pMeta.duration,
      ...(pMeta.easing ? { easing: pMeta.easing } : {}),
    };
  }

  const sMeta = bar.selectAnim && bar.selectAnim !== 'none'
    ? BAR_SELECT_OPTIONS.find((o) => o.id === bar.selectAnim)
    : undefined;
  if (sMeta) {
    const key = `sel_${sMeta.id}`;
    kf[key] = sMeta.keyframes;
    out.select = {
      keyframes: key,
      duration: sMeta.duration,
      ...(sMeta.easing ? { easing: sMeta.easing } : {}),
    };
  }

  const iMeta = bar.idleAnim && bar.idleAnim !== 'none'
    ? BAR_IDLE_OPTIONS.find((o) => o.id === bar.idleAnim)
    : undefined;
  if (iMeta) {
    const key = `idle_${iMeta.id}`;
    kf[key] = iMeta.keyframes;
    out.idle = {
      keyframes: key,
      duration: iMeta.duration,
      ...(iMeta.easing ? { easing: iMeta.easing } : {}),
    };
  }

  if (Object.keys(kf).length > 0) {
    out.keyframes = kf;
  }
  return out;
}

export function parseBarAnimId<T extends string>(
  rawNode: unknown,
  prefix: string,
  validIds: readonly T[]
): T {
  if (!rawNode || typeof rawNode !== 'object') return 'none' as T;
  const kf = (rawNode as Record<string, unknown>).keyframes;
  if (typeof kf !== 'string') return 'none' as T;
  const stripped = kf.startsWith(prefix) ? kf.slice(prefix.length) : kf;
  return validIds.includes(stripped as T) ? (stripped as T) : ('none' as T);
}
