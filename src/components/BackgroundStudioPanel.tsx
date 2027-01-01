import React from 'react';
import {
  AnimatePreset,
  BackgroundLayerConfig,
  MOCHY_LIMITS,
  MochyProject,
} from '../types/mochy';
import {
  Aperture,
  ArrowDown,
  ArrowUp,
  BarChart2,
  CircleDot,
  Disc3,
  Droplets,
  Film,
  Grid,
  Image as ImageIcon,
  Orbit,
  Plus,
  Sliders,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  Wand2,
  Waves,
} from 'lucide-react';
import { ColorField } from './ColorField';
import { VisualGradientEditor } from './VisualGradientEditor';
import { COMMUNITY_AGSL_PRESETS, DEFAULT_AURORA_AGSL } from '../data/presets';
import { PrismDomeCustomizer } from './PrismDomeCustomizer';
import { BgShaderCustomizer } from './BgShaderCustomizer';
import {
  generatePrismDomeAgsl,
  isPrismDomeShader,
  parsePrismDomeConfig,
} from '../utils/prismDomeGenerator';
import {
  BG_SHADER_FILENAMES,
  DEFAULT_BG_SHADER_CONFIGS,
  detectBgShaderKind,
  generateBgShaderAgsl,
  isCustomBgShader,
  parseBgShaderConfig,
} from '../utils/bgShaderGenerator';

interface BackgroundStudioPanelProps {
  project: MochyProject;
  onChangeProject: (patch: Partial<MochyProject>, historyLabel: string) => void;
  onOpenShadersTab?: () => void;
  compact?: boolean;
  onPreviewBackgrounds?: (
    preview: { backgrounds: BackgroundLayerConfig[]; playerDim?: number } | null
  ) => void;
}

const BG_TYPES: {
  value: BackgroundLayerConfig['type'];
  label: string;
  hint: string;
}[] = [
  { value: 'liveCover', label: 'Portada en vivo (liveCover)', hint: 'Video YouTube, canvas animado, GIF/WebP animado en ZIP, o enlace https:// (.mp4, .webm, .m3u8). El ZIP NO desempaqueta .webm/.mp4.' },
  { value: 'ambient', label: 'Colores flotantes (ambient)', hint: 'Los colores de la portada derivando suavemente' },
  { value: 'blurredCover', label: 'Portada difuminada', hint: 'Portada actual suavizada a pantalla completa' },
  { value: 'coverBlur', label: 'Blur personalizado (coverBlur)', hint: 'Portada difuminada con radio y velo propios' },
  { value: 'image', label: 'Imagen / GIF / WebP animado', hint: 'PNG, JPG, GIF o WebP animado del ZIP (Blur en 0 para animar; el ZIP no desempaqueta .webm/.mp4)' },
  { value: 'shader', label: 'Shader AGSL (GPU)', hint: 'Fondo animado por código AGSL reactivo al ritmo' },
  { value: 'gradient', label: 'Degradado (gradient)', hint: 'Degradado vertical de 2 a 6 colores' },
  { value: 'color', label: 'Color sólido (color)', hint: 'Un color fijo o transparente con opacidad' },
  { value: 'tones', label: 'Tonos de canción (tones)', hint: 'Dos tonos de la portada divididos por progreso' },
  { value: 'darkGradient', label: 'Degradado oscuro', hint: 'Fondo oscuro estándar legible' },
  { value: 'solid', label: 'Oscuro sólido', hint: 'Fondo plano oscuro o negro puro' },
];

const BG_ANIMATIONS: { value: AnimatePreset; label: string }[] = [
  { value: '', label: 'Sin movimiento' },
  { value: 'drift', label: 'Deriva lenta (drift)' },
  { value: 'zoom', label: 'Zoom suave (zoom)' },
  { value: 'float', label: 'Flotar (float)' },
  { value: 'sway', label: 'Balanceo (sway)' },
  { value: 'breathe', label: 'Respirar (breathe)' },
  { value: 'pulse', label: 'Pulso de opacidad (pulse)' },
  { value: 'spin', label: 'Giro continuo (spin)' },
  { value: 'beat', label: 'Latido con graves (beat)' },
  { value: 'shake', label: 'Vibración con graves (shake)' },
];

export const BackgroundStudioPanel: React.FC<BackgroundStudioPanelProps> = ({
  project,
  onChangeProject,
  onOpenShadersTab,
  compact = false,
  onPreviewBackgrounds,
}) => {
  const [uploadNotice, setUploadNotice] = React.useState<string | null>(null);
  type QuickBgPresetId =
    | 'liveCover'
    | 'ambient'
    | 'tonesProgress'
    | 'vinylSheen'
    | 'particlesDrift'
    | 'bgSpectrum'
    | 'sonicRipples'
    | 'ledMatrix'
    | 'radialBeams'
    | 'liquidWaves'
    | 'silkWaves'
    | 'vortexTunnel'
    | 'kaleidoscope'
    | 'shader'
    | 'prismDome';

  const buildPresetPatch = (
    preset: QuickBgPresetId
  ): { backgrounds: BackgroundLayerConfig[]; playerDim?: number } | null => {
    const ts = 0;
    if (preset === 'liveCover') {
      return {
        backgrounds: [
          {
            id: `bg-prev-${ts}`,
            type: 'liveCover',
            media: ['video', 'animated'],
            fallbackType: 'blurredCover',
          },
        ],
        playerDim: Math.max(0.25, project.playerDim),
      };
    }
    if (preset === 'ambient') {
      return { backgrounds: [{ id: `bg-prev-${ts}`, type: 'ambient' }] };
    }
    if (preset === 'tonesProgress') {
      return {
        backgrounds: [
          { id: `bg-prev-${ts}-tones`, type: 'tones' },
          {
            id: `bg-prev-${ts}-sheen`,
            type: 'gradient',
            colors: ['#44FFFFFF', '#00000000', '#6605070D'],
            opacity: 0.5,
            animate: 'breathe',
            animateSpeed: 0.7,
            animateAmount: 1,
          },
        ],
      };
    }
    if (preset === 'vinylSheen') {
      const sheenPreset = COMMUNITY_AGSL_PRESETS.find((p) => p.id === 'acrylic_sheen');
      return {
        backgrounds: [
          { id: `bg-prev-${ts}-blur`, type: 'coverBlur', blur: 36, dim: 0.3 },
          {
            id: `bg-prev-${ts}-sheen`,
            type: 'shader',
            shaderFile: sheenPreset?.filename || 'shaders/acrylic_sheen.agsl',
            shaderCode: sheenPreset?.code || DEFAULT_AURORA_AGSL,
            fallbackType: 'blurredCover',
            opacity: 0.85,
            animate: 'sway',
            animateSpeed: 0.55,
            animateAmount: 0.8,
          },
        ],
      };
    }
    if (
      preset === 'particlesDrift' ||
      preset === 'bgSpectrum' ||
      preset === 'sonicRipples' ||
      preset === 'ledMatrix' ||
      preset === 'radialBeams' ||
      preset === 'liquidWaves' ||
      preset === 'silkWaves' ||
      preset === 'vortexTunnel' ||
      preset === 'kaleidoscope'
    ) {
      const kindMap = {
        particlesDrift: 'particles_drift',
        bgSpectrum: 'bg_spectrum',
        sonicRipples: 'sonic_ripples',
        ledMatrix: 'led_matrix',
        radialBeams: 'radial_beams',
        liquidWaves: 'liquid_waves',
        silkWaves: 'silk_waves',
        vortexTunnel: 'vortex_tunnel',
        kaleidoscope: 'kaleidoscope',
      } as const;
      const kind = kindMap[preset];
      return {
        backgrounds: [
          {
            id: `bg-prev-${kind}`,
            type: 'shader',
            shaderFile: BG_SHADER_FILENAMES[kind],
            shaderCode: generateBgShaderAgsl(DEFAULT_BG_SHADER_CONFIGS[kind]),
            fallbackType: 'ambient',
          },
        ],
        playerDim: Math.min(project.playerDim, 0.2),
      };
    }
    if (preset === 'prismDome') {
      const prismPreset = COMMUNITY_AGSL_PRESETS.find((p) => p.id === 'prism_dome');
      if (prismPreset) {
        return {
          backgrounds: [
            {
              id: 'bg-prev-prism',
              type: 'shader',
              shaderFile: prismPreset.filename,
              shaderCode: prismPreset.code,
              fallbackType: 'solid',
              color: '#000000',
            },
          ],
          playerDim: 0,
        };
      }
    }
    if (preset === 'shader') {
      return {
        backgrounds: [
          {
            id: 'bg-prev-aurora',
            type: 'shader',
            shaderFile: 'shaders/aurora.agsl',
            shaderCode: DEFAULT_AURORA_AGSL,
            fallbackType: 'ambient',
          },
        ],
        playerDim: Math.min(project.playerDim, 0.2),
      };
    }
    return null;
  };

  const handlePresetHover = (preset: QuickBgPresetId) => {
    if (!onPreviewBackgrounds) return;
    onPreviewBackgrounds(buildPresetPatch(preset));
  };

  const applyPreset = (preset: QuickBgPresetId) => {
    const ts = Date.now();
    if (preset === 'liveCover') {
      onChangeProject(
        {
          backgrounds: [
            {
              id: `bg-${ts}`,
              type: 'liveCover',
              media: ['video', 'animated'],
              fallbackType: 'blurredCover',
            },
          ],
          playerDim: Math.max(0.25, project.playerDim),
        },
        'Fondo Portada en vivo'
      );
      return;
    }

    if (preset === 'ambient') {
      onChangeProject(
        {
          backgrounds: [{ id: `bg-${ts}`, type: 'ambient' }],
        },
        'Fondo Colores flotantes'
      );
      return;
    }

    if (preset === 'tonesProgress') {
      onChangeProject(
        {
          backgrounds: [
            { id: `bg-${ts}-tones`, type: 'tones' },
            {
              id: `bg-${ts}-sheen`,
              type: 'gradient',
              colors: ['#44FFFFFF', '#00000000', '#6605070D'],
              opacity: 0.5,
              animate: 'breathe',
              animateSpeed: 0.7,
              animateAmount: 1,
            },
          ],
        },
        'Fondo Tonos con Progreso'
      );
      return;
    }

    if (preset === 'vinylSheen') {
      const sheenPreset = COMMUNITY_AGSL_PRESETS.find((p) => p.id === 'acrylic_sheen');
      onChangeProject(
        {
          backgrounds: [
            { id: `bg-${ts}-blur`, type: 'coverBlur', blur: 36, dim: 0.3 },
            {
              id: `bg-${ts}-sheen`,
              type: 'shader',
              shaderFile: sheenPreset?.filename || 'shaders/acrylic_sheen.agsl',
              shaderCode: sheenPreset?.code || DEFAULT_AURORA_AGSL,
              fallbackType: 'blurredCover',
              opacity: 0.85,
              animate: 'sway',
              animateSpeed: 0.55,
              animateAmount: 0.8,
            },
          ],
        },
        'Fondo Vinilo Acrílico'
      );
      return;
    }

    if (
      preset === 'particlesDrift' ||
      preset === 'bgSpectrum' ||
      preset === 'sonicRipples' ||
      preset === 'ledMatrix' ||
      preset === 'radialBeams' ||
      preset === 'liquidWaves' ||
      preset === 'silkWaves' ||
      preset === 'vortexTunnel' ||
      preset === 'kaleidoscope'
    ) {
      const kindMap = {
        particlesDrift: 'particles_drift',
        bgSpectrum: 'bg_spectrum',
        sonicRipples: 'sonic_ripples',
        ledMatrix: 'led_matrix',
        radialBeams: 'radial_beams',
        liquidWaves: 'liquid_waves',
        silkWaves: 'silk_waves',
        vortexTunnel: 'vortex_tunnel',
        kaleidoscope: 'kaleidoscope',
      } as const;
      const kind = kindMap[preset];
      const labelMap = {
        particles_drift: 'Fondo Partículas Aleatorias',
        bg_spectrum: 'Fondo Espectro Neón',
        sonic_ripples: 'Fondo Anillos Sónicos',
        led_matrix: 'Fondo Matriz LED',
        radial_beams: 'Fondo Haces de Luz',
        liquid_waves: 'Fondo Ondas Líquidas',
        silk_waves: 'Fondo Seda Líquida',
        vortex_tunnel: 'Fondo Túnel Neón',
        kaleidoscope: 'Fondo Caleidoscopio',
      } as const;
      onChangeProject(
        {
          backgrounds: [
            {
              id: `bg-${ts}`,
              type: 'shader',
              shaderFile: BG_SHADER_FILENAMES[kind],
              shaderCode: generateBgShaderAgsl(DEFAULT_BG_SHADER_CONFIGS[kind]),
              fallbackType: 'ambient',
            },
          ],
          playerDim: Math.min(project.playerDim, 0.2),
        },
        labelMap[kind]
      );
      return;
    }

    if (preset === 'prismDome') {
      const prismPreset = COMMUNITY_AGSL_PRESETS.find((p) => p.id === 'prism_dome');
      if (prismPreset) {
        onChangeProject(
          {
            backgrounds: [
              {
                id: `bg-${ts}`,
                type: 'shader',
                shaderFile: prismPreset.filename,
                shaderCode: prismPreset.code,
                fallbackType: 'solid',
                color: '#000000',
              },
            ],
            playerDim: 0,
            look: { ...project.look, pureBlack: true },
          },
          'Fondo Domo Prisma'
        );
        return;
      }
    }

    onChangeProject(
      {
        backgrounds: [
          {
            id: `bg-${ts}`,
            type: 'shader',
            shaderFile: 'shaders/aurora.agsl',
            shaderCode: DEFAULT_AURORA_AGSL,
            fallbackType: 'blurredCover',
          },
        ],
      },
      'Fondo Shader Aurora'
    );
  };

  const addBgLayer = () => {
    if (project.backgrounds.length >= MOCHY_LIMITS.MAX_BG_LAYERS) return;
    const next: BackgroundLayerConfig = {
      id: `bg-${Date.now()}`,
      type: 'gradient',
      colors: ['#33FF5FD2', '#00000000'],
      opacity: 0.55,
      animate: 'drift',
      animateSpeed: 0.5,
      animateAmount: 1,
    };
    onChangeProject({ backgrounds: [...project.backgrounds, next] }, 'Añadir capa de fondo');
  };

  const updateBg = (idx: number, patch: Partial<BackgroundLayerConfig>, label = 'Editar fondo') => {
    const updated = project.backgrounds.map((b, i) => (i === idx ? { ...b, ...patch } : b));
    onChangeProject({ backgrounds: updated }, label);
  };

  const removeBg = (idx: number) => {
    if (project.backgrounds.length <= 1) return;
    onChangeProject(
      { backgrounds: project.backgrounds.filter((_, i) => i !== idx) },
      'Eliminar capa de fondo'
    );
  };

  const moveBg = (idx: number, dir: -1 | 1) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= project.backgrounds.length) return;
    const next = [...project.backgrounds];
    [next[idx], next[targetIdx]] = [next[targetIdx], next[idx]];
    onChangeProject({ backgrounds: next }, 'Reordenar capas de fondo');
  };

  const promoteFirstLayerToAnimated = () => {
    if (project.backgrounds.length >= MOCHY_LIMITS.MAX_BG_LAYERS) return;
    const first = project.backgrounds[0];
    if (!first) return;
    const rest = project.backgrounds.slice(1);
    const base: BackgroundLayerConfig = {
      id: `bg-base-${Date.now()}`,
      type: 'blurredCover',
    };
    const promoted: BackgroundLayerConfig = {
      ...first,
      opacity: first.opacity ?? 0.85,
      animate: first.animate || 'drift',
      animateSpeed: first.animateSpeed ?? 0.5,
      animateAmount: first.animateAmount ?? 1,
    };
    onChangeProject({ backgrounds: [base, promoted, ...rest] }, 'Convertir en capa animada');
  };

  const toggleMediaOption = (
    idx: number,
    bg: BackgroundLayerConfig,
    item: 'video' | 'animated' | 'canvas' | 'auto'
  ) => {
    const current = bg.media && bg.media.length > 0 ? [...bg.media] : ['video', 'animated'];
    const exists = current.includes(item);
    if (!exists && current.length >= 4) {
      setUploadNotice('Mochy permite máximo 4 fuentes en media (video, animated, canvas, auto o loop).');
      return;
    }
    setUploadNotice(null);
    const next = exists ? current.filter((m) => m !== item) : [...current, item];
    updateBg(
      idx,
      { media: (next.length > 0 ? next : ['animated']) as ('video' | 'animated' | 'canvas' | 'auto')[] },
      'Fuente liveCover'
    );
  };

  return (
    <div className="space-y-4 text-xs">
      {uploadNotice && (
        <div className="p-2.5 rounded-[6px] bg-rose-50 dark:bg-[#3D262A] border border-[#7A3D46] text-[11px] text-rose-800 dark:text-rose-200 flex items-start justify-between gap-2">
          <span>{uploadNotice}</span>
          <button
            type="button"
            onClick={() => setUploadNotice(null)}
            className="text-rose-700 dark:text-rose-300 hover:text-[var(--studio-text)] font-semibold shrink-0 px-1"
            title="Cerrar aviso"
          >
            ✕
          </button>
        </div>
      )}
      {/* Quick 1-click animated presets */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium text-[var(--studio-text-muted)]">
            Estilos animados rápidos (1 clic)
          </span>
          <span className="text-[11px] text-[var(--studio-text-muted)] tabular-nums">
            {project.backgrounds.length} / {MOCHY_LIMITS.MAX_BG_LAYERS} capas
          </span>
        </div>
        <div
          className={`grid ${compact ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3'} gap-2`}
          onMouseLeave={() => onPreviewBackgrounds?.(null)}
        >
          <button
            type="button"
            onClick={() => applyPreset('liveCover')}
            onMouseEnter={() => handlePresetHover('liveCover')}
            onFocus={() => handlePresetHover('liveCover')}
            className={`p-2 rounded-[6px] border text-left transition-colors ${
              project.backgrounds[0]?.type === 'liveCover'
                ? 'bg-[#2680eb]/18 border-[#2680eb]/70 text-[var(--studio-text)]'
                : 'bg-[var(--studio-bg)] border-[var(--studio-hairline-strong)]/70 hover:border-[#606060] hover:bg-[var(--studio-raised)] text-[var(--studio-text)]'
            }`}
          >
            <div className="flex items-center gap-1.5 font-medium">
              <Film className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span className="truncate">Portada en vivo</span>
            </div>
            <div className="text-[11px] text-[var(--studio-text-muted)] mt-0.5 truncate">Video / Canvas</div>
          </button>

          <button
            type="button"
            onClick={() => applyPreset('ambient')}
            onMouseEnter={() => handlePresetHover('ambient')}
            onFocus={() => handlePresetHover('ambient')}
            className={`p-2 rounded-[6px] border text-left transition-colors ${
              project.backgrounds.length === 1 && project.backgrounds[0]?.type === 'ambient'
                ? 'bg-[#2680eb]/18 border-[#2680eb]/70 text-[var(--studio-text)]'
                : 'bg-[var(--studio-bg)] border-[var(--studio-hairline-strong)]/70 hover:border-[#606060] hover:bg-[var(--studio-raised)] text-[var(--studio-text)]'
            }`}
          >
            <div className="flex items-center gap-1.5 font-medium">
              <Waves className="w-3.5 h-3.5 text-purple-400 shrink-0" />
              <span className="truncate">Ambient fluido</span>
            </div>
            <div className="text-[11px] text-[var(--studio-text-muted)] mt-0.5 truncate">Colores de portada</div>
          </button>

          <button
            type="button"
            onClick={() => applyPreset('tonesProgress')}
            onMouseEnter={() => handlePresetHover('tonesProgress')}
            onFocus={() => handlePresetHover('tonesProgress')}
            className={`p-2 rounded-[6px] border text-left transition-colors ${
              project.backgrounds[0]?.type === 'tones'
                ? 'bg-[#2680eb]/18 border-[#2680eb]/70 text-[var(--studio-text)]'
                : 'bg-[var(--studio-bg)] border-[var(--studio-hairline-strong)]/70 hover:border-[#606060] hover:bg-[var(--studio-raised)] text-[var(--studio-text)]'
            }`}
          >
            <div className="flex items-center gap-1.5 font-medium">
              <Sliders className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="truncate">Tonos Progreso</span>
            </div>
            <div className="text-[11px] text-[var(--studio-text-muted)] mt-0.5 truncate">2 tonos + breathe</div>
          </button>

          <button
            type="button"
            onClick={() => applyPreset('vinylSheen')}
            onMouseEnter={() => handlePresetHover('vinylSheen')}
            onFocus={() => handlePresetHover('vinylSheen')}
            className={`p-2 rounded-[6px] border text-left transition-colors ${
              project.backgrounds[1]?.type === 'shader' &&
              project.backgrounds[1]?.shaderFile === 'shaders/acrylic_sheen.agsl'
                ? 'bg-[#2680eb]/18 border-[#2680eb]/70 text-[var(--studio-text)]'
                : 'bg-[var(--studio-bg)] border-[var(--studio-hairline-strong)]/70 hover:border-[#606060] hover:bg-[var(--studio-raised)] text-[var(--studio-text)]'
            }`}
          >
            <div className="flex items-center gap-1.5 font-medium">
              <Disc3 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="truncate">Vinilo Acrílico</span>
            </div>
            <div className="text-[11px] text-[var(--studio-text-muted)] mt-0.5 truncate">Reflejo diagonal CD</div>
          </button>

          <button
            type="button"
            onClick={() => applyPreset('particlesDrift')}
            onMouseEnter={() => handlePresetHover('particlesDrift')}
            onFocus={() => handlePresetHover('particlesDrift')}
            className={`p-2 rounded-[6px] border text-left transition-colors ${
              project.backgrounds[0]?.type === 'shader' &&
              detectBgShaderKind(
                project.backgrounds[0]?.shaderFile,
                project.backgrounds[0]?.shaderCode
              ) === 'particles_drift'
                ? 'bg-[#2680eb]/18 border-[#2680eb]/70 text-[var(--studio-text)]'
                : 'bg-[var(--studio-bg)] border-[var(--studio-hairline-strong)]/70 hover:border-[#606060] hover:bg-[var(--studio-raised)] text-[var(--studio-text)]'
            }`}
          >
            <div className="flex items-center gap-1.5 font-medium">
              <Wand2 className="w-3.5 h-3.5 text-pink-400 shrink-0" />
              <span className="truncate">Partículas</span>
            </div>
            <div className="text-[11px] text-[var(--studio-text-muted)] mt-0.5 truncate">Aleatorias al ritmo</div>
          </button>

          <button
            type="button"
            onClick={() => applyPreset('bgSpectrum')}
            onMouseEnter={() => handlePresetHover('bgSpectrum')}
            onFocus={() => handlePresetHover('bgSpectrum')}
            className={`p-2 rounded-[6px] border text-left transition-colors ${
              project.backgrounds[0]?.type === 'shader' &&
              detectBgShaderKind(
                project.backgrounds[0]?.shaderFile,
                project.backgrounds[0]?.shaderCode
              ) === 'bg_spectrum'
                ? 'bg-[#2680eb]/18 border-[#2680eb]/70 text-[var(--studio-text)]'
                : 'bg-[var(--studio-bg)] border-[var(--studio-hairline-strong)]/70 hover:border-[#606060] hover:bg-[var(--studio-raised)] text-[var(--studio-text)]'
            }`}
          >
            <div className="flex items-center gap-1.5 font-medium">
              <BarChart2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span className="truncate">Espectro Neón</span>
            </div>
            <div className="text-[11px] text-[var(--studio-text-muted)] mt-0.5 truncate">Barras al ritmo</div>
          </button>

          <button
            type="button"
            onClick={() => applyPreset('sonicRipples')}
            onMouseEnter={() => handlePresetHover('sonicRipples')}
            onFocus={() => handlePresetHover('sonicRipples')}
            className={`p-2 rounded-[6px] border text-left transition-colors ${
              project.backgrounds[0]?.type === 'shader' &&
              detectBgShaderKind(
                project.backgrounds[0]?.shaderFile,
                project.backgrounds[0]?.shaderCode
              ) === 'sonic_ripples'
                ? 'bg-[#2680eb]/18 border-[#2680eb]/70 text-[var(--studio-text)]'
                : 'bg-[var(--studio-bg)] border-[var(--studio-hairline-strong)]/70 hover:border-[#606060] hover:bg-[var(--studio-raised)] text-[var(--studio-text)]'
            }`}
          >
            <div className="flex items-center gap-1.5 font-medium">
              <CircleDot className="w-3.5 h-3.5 text-teal-400 shrink-0" />
              <span className="truncate">Anillos Sónicos</span>
            </div>
            <div className="text-[11px] text-[var(--studio-text-muted)] mt-0.5 truncate">Ondas expansivas</div>
          </button>

          <button
            type="button"
            onClick={() => applyPreset('ledMatrix')}
            onMouseEnter={() => handlePresetHover('ledMatrix')}
            onFocus={() => handlePresetHover('ledMatrix')}
            className={`p-2 rounded-[6px] border text-left transition-colors ${
              project.backgrounds[0]?.type === 'shader' &&
              detectBgShaderKind(
                project.backgrounds[0]?.shaderFile,
                project.backgrounds[0]?.shaderCode
              ) === 'led_matrix'
                ? 'bg-[#2680eb]/18 border-[#2680eb]/70 text-[var(--studio-text)]'
                : 'bg-[var(--studio-bg)] border-[var(--studio-hairline-strong)]/70 hover:border-[#606060] hover:bg-[var(--studio-raised)] text-[var(--studio-text)]'
            }`}
          >
            <div className="flex items-center gap-1.5 font-medium">
              <Grid className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
              <span className="truncate">Matriz LED</span>
            </div>
            <div className="text-[11px] text-[var(--studio-text-muted)] mt-0.5 truncate">Puntos rítmicos</div>
          </button>

          <button
            type="button"
            onClick={() => applyPreset('radialBeams')}
            onMouseEnter={() => handlePresetHover('radialBeams')}
            onFocus={() => handlePresetHover('radialBeams')}
            className={`p-2 rounded-[6px] border text-left transition-colors ${
              project.backgrounds[0]?.type === 'shader' &&
              detectBgShaderKind(
                project.backgrounds[0]?.shaderFile,
                project.backgrounds[0]?.shaderCode
              ) === 'radial_beams'
                ? 'bg-[#2680eb]/18 border-[#2680eb]/70 text-[var(--studio-text)]'
                : 'bg-[var(--studio-bg)] border-[var(--studio-hairline-strong)]/70 hover:border-[#606060] hover:bg-[var(--studio-raised)] text-[var(--studio-text)]'
            }`}
          >
            <div className="flex items-center gap-1.5 font-medium">
              <Sun className="w-3.5 h-3.5 text-yellow-400 shrink-0" />
              <span className="truncate">Haces de Luz</span>
            </div>
            <div className="text-[11px] text-[var(--studio-text-muted)] mt-0.5 truncate">Rayos giratorios</div>
          </button>

          <button
            type="button"
            onClick={() => applyPreset('liquidWaves')}
            onMouseEnter={() => handlePresetHover('liquidWaves')}
            onFocus={() => handlePresetHover('liquidWaves')}
            className={`p-2 rounded-[6px] border text-left transition-colors ${
              project.backgrounds[0]?.type === 'shader' &&
              detectBgShaderKind(
                project.backgrounds[0]?.shaderFile,
                project.backgrounds[0]?.shaderCode
              ) === 'liquid_waves'
                ? 'bg-[#2680eb]/18 border-[#2680eb]/70 text-[var(--studio-text)]'
                : 'bg-[var(--studio-bg)] border-[var(--studio-hairline-strong)]/70 hover:border-[#606060] hover:bg-[var(--studio-raised)] text-[var(--studio-text)]'
            }`}
          >
            <div className="flex items-center gap-1.5 font-medium">
              <Droplets className="w-3.5 h-3.5 text-rose-400 shrink-0" />
              <span className="truncate">Ondas Líquidas</span>
            </div>
            <div className="text-[11px] text-[var(--studio-text-muted)] mt-0.5 truncate">Cintas de neón</div>
          </button>

          <button
            type="button"
            onClick={() => applyPreset('silkWaves')}
            onMouseEnter={() => handlePresetHover('silkWaves')}
            onFocus={() => handlePresetHover('silkWaves')}
            className={`p-2 rounded-[6px] border text-left transition-colors ${
              project.backgrounds[0]?.type === 'shader' &&
              detectBgShaderKind(
                project.backgrounds[0]?.shaderFile,
                project.backgrounds[0]?.shaderCode
              ) === 'silk_waves'
                ? 'bg-[#2680eb]/18 border-[#2680eb]/70 text-[var(--studio-text)]'
                : 'bg-[var(--studio-bg)] border-[var(--studio-hairline-strong)]/70 hover:border-[#606060] hover:bg-[var(--studio-raised)] text-[var(--studio-text)]'
            }`}
          >
            <div className="flex items-center gap-1.5 font-medium">
              <Waves className="w-3.5 h-3.5 text-fuchsia-400 shrink-0" />
              <span className="truncate">Seda Líquida</span>
            </div>
            <div className="text-[11px] text-[var(--studio-text-muted)] mt-0.5 truncate">Bandas de seda GPU</div>
          </button>

          <button
            type="button"
            onClick={() => applyPreset('vortexTunnel')}
            onMouseEnter={() => handlePresetHover('vortexTunnel')}
            onFocus={() => handlePresetHover('vortexTunnel')}
            className={`p-2 rounded-[6px] border text-left transition-colors ${
              project.backgrounds[0]?.type === 'shader' &&
              detectBgShaderKind(
                project.backgrounds[0]?.shaderFile,
                project.backgrounds[0]?.shaderCode
              ) === 'vortex_tunnel'
                ? 'bg-[#2680eb]/18 border-[#2680eb]/70 text-[var(--studio-text)]'
                : 'bg-[var(--studio-bg)] border-[var(--studio-hairline-strong)]/70 hover:border-[#606060] hover:bg-[var(--studio-raised)] text-[var(--studio-text)]'
            }`}
          >
            <div className="flex items-center gap-1.5 font-medium">
              <Orbit className="w-3.5 h-3.5 text-violet-400 shrink-0" />
              <span className="truncate">Túnel Neón</span>
            </div>
            <div className="text-[11px] text-[var(--studio-text-muted)] mt-0.5 truncate">Espiral 3D infinita</div>
          </button>

          <button
            type="button"
            onClick={() => applyPreset('kaleidoscope')}
            onMouseEnter={() => handlePresetHover('kaleidoscope')}
            onFocus={() => handlePresetHover('kaleidoscope')}
            className={`p-2 rounded-[6px] border text-left transition-colors ${
              project.backgrounds[0]?.type === 'shader' &&
              detectBgShaderKind(
                project.backgrounds[0]?.shaderFile,
                project.backgrounds[0]?.shaderCode
              ) === 'kaleidoscope'
                ? 'bg-[#2680eb]/18 border-[#2680eb]/70 text-[var(--studio-text)]'
                : 'bg-[var(--studio-bg)] border-[var(--studio-hairline-strong)]/70 hover:border-[#606060] hover:bg-[var(--studio-raised)] text-[var(--studio-text)]'
            }`}
          >
            <div className="flex items-center gap-1.5 font-medium">
              <Aperture className="w-3.5 h-3.5 text-lime-400 shrink-0" />
              <span className="truncate">Caleidoscopio</span>
            </div>
            <div className="text-[11px] text-[var(--studio-text-muted)] mt-0.5 truncate">Mandala geométrico</div>
          </button>

          <button
            type="button"
            onClick={() => applyPreset('shader')}
            onMouseEnter={() => handlePresetHover('shader')}
            onFocus={() => handlePresetHover('shader')}
            className={`p-2 rounded-[6px] border text-left transition-colors ${
              project.backgrounds[0]?.type === 'shader' &&
              project.backgrounds[0]?.shaderFile === 'shaders/aurora.agsl'
                ? 'bg-[#2680eb]/18 border-[#2680eb]/70 text-[var(--studio-text)]'
                : 'bg-[var(--studio-bg)] border-[var(--studio-hairline-strong)]/70 hover:border-[#606060] hover:bg-[var(--studio-raised)] text-[var(--studio-text)]'
            }`}
          >
            <div className="flex items-center gap-1.5 font-medium">
              <Sparkles className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
              <span className="truncate">Shader Aurora</span>
            </div>
            <div className="text-[11px] text-[var(--studio-text-muted)] mt-0.5 truncate">Aurora clásica GPU</div>
          </button>

          <button
            type="button"
            onClick={() => applyPreset('prismDome')}
            onMouseEnter={() => handlePresetHover('prismDome')}
            onFocus={() => handlePresetHover('prismDome')}
            className={`p-2 rounded-[6px] border text-left transition-colors ${
              compact ? 'col-span-2 ' : ''
            }${
              project.backgrounds[0]?.type === 'shader' &&
              project.backgrounds[0]?.shaderFile === 'shaders/prism_dome.agsl'
                ? 'bg-[#2680eb]/18 border-[#2680eb]/70 text-[var(--studio-text)]'
                : 'bg-[var(--studio-bg)] border-[var(--studio-hairline-strong)]/70 hover:border-[#606060] hover:bg-[var(--studio-raised)] text-[var(--studio-text)]'
            }`}
          >
            <div className="flex items-center gap-1.5 font-medium">
              <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="truncate">Domo Prisma</span>
            </div>
            <div className="text-[11px] text-[var(--studio-text-muted)] mt-0.5 truncate">Arcoíris OLED</div>
          </button>
        </div>
      </div>

      {/* Stacked Background Layers */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium text-[var(--studio-text-muted)]">
            Capas apiladas (de fondo hacia adelante)
          </span>
          <button
            type="button"
            disabled={project.backgrounds.length >= MOCHY_LIMITS.MAX_BG_LAYERS}
            onClick={addBgLayer}
            className="flex items-center gap-1 px-2.5 py-1 rounded-[6px] bg-[var(--studio-accent)] hover:bg-[var(--studio-accent-hover)] text-white text-xs disabled:opacity-35"
          >
            <Plus className="w-3.5 h-3.5" /> Añadir capa encima
          </button>
        </div>

        {project.backgrounds.map((bg, idx) => {
          const meta = BG_TYPES.find((t) => t.value === bg.type);
          const gradientList = bg.colors && bg.colors.length >= 2 ? bg.colors : ['#55FF5FD2', '#00000000'];

          return (
            <div key={bg.id} className="p-3 rounded-[8px] bg-[var(--studio-card-soft)] border border-[var(--studio-hairline)] space-y-2.5">
              {/* Row header: Order, Type select, Reorder/Delete */}
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-[6px] bg-[var(--studio-bg)] border border-[var(--studio-hairline)] text-[var(--studio-text-secondary)] shrink-0">
                  {idx === 0 ? 'Base #1' : `Capa #${idx + 1}`}
                </span>
                <select
                  value={bg.type}
                  onChange={(e) => {
                    const nextType = e.target.value as BackgroundLayerConfig['type'];
                    const defaults: Partial<BackgroundLayerConfig> = { type: nextType };
                    if (nextType === 'liveCover' && !bg.media) {
                      defaults.media = ['video', 'animated'];
                      defaults.fallbackType = 'blurredCover';
                    }
                    if (nextType === 'shader' && !bg.shaderCode) {
                      defaults.shaderFile = 'shaders/aurora.agsl';
                      defaults.shaderCode = DEFAULT_AURORA_AGSL;
                      defaults.fallbackType = 'blurredCover';
                    }
                    if (nextType === 'gradient' && (!bg.colors || bg.colors.length < 2)) {
                      defaults.colors = ['#33FF5FD2', '#00000000'];
                    }
                    if (nextType === 'coverBlur') {
                      defaults.blur = bg.blur ?? 40;
                      defaults.dim = bg.dim ?? 0.25;
                    }
                    updateBg(idx, defaults, `Fondo ${nextType}`);
                  }}
                  className="flex-1 bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-1 text-[var(--studio-text)]"
                >
                  {BG_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>

                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveBg(idx, -1)}
                    title="Mover atrás"
                    className="p-1 rounded-[6px] hover:bg-[var(--studio-hover)] text-[var(--studio-text-secondary)] disabled:opacity-25"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === project.backgrounds.length - 1}
                    onClick={() => moveBg(idx, 1)}
                    title="Mover adelante"
                    className="p-1 rounded-[6px] hover:bg-[var(--studio-hover)] text-[var(--studio-text-secondary)] disabled:opacity-25"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  {project.backgrounds.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeBg(idx)}
                      title="Eliminar capa de fondo"
                      className="p-1 text-rose-400 hover:bg-rose-500/15 rounded-[6px]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {meta && <div className="text-[11px] text-[var(--studio-text-muted)]">{meta.hint}</div>}

              {/* liveCover config */}
              {bg.type === 'liveCover' && (
                <div className="p-2.5 rounded bg-[var(--studio-deep)] border border-[var(--studio-hairline)] space-y-2.5">
                  <div>
                    <div className="text-[11px] text-[var(--studio-text-secondary)] mb-1.5">
                      Fuentes en orden de prioridad (máx. 4 en total):
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          { id: 'video', label: 'Video YouTube' },
                          { id: 'animated', label: 'Portada animada' },
                          { id: 'canvas', label: 'Canvas animado' },
                          { id: 'auto', label: 'Automático' },
                        ] as const
                      ).map((opt) => {
                        const active = (bg.media || ['video', 'animated']).includes(opt.id);
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            title={opt.id}
                            onClick={() => toggleMediaOption(idx, bg, opt.id)}
                            className={`px-2 py-1 rounded-[6px] text-[11px] border transition-colors ${
                              active
                                ? 'bg-[var(--studio-raised)] border-[#2680eb]/60 text-[var(--studio-text)]'
                                : 'bg-[var(--studio-bg)] border-[var(--studio-hairline)] text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5">
                      <label className="flex-1 flex items-center justify-between gap-2 p-2 rounded bg-[var(--studio-bg)] border border-dashed border-sky-400/35 text-sky-700 dark:text-sky-300 cursor-pointer hover:border-sky-400/70">
                        <div className="flex items-center gap-2 min-w-0">
                          <Film className="w-4 h-4 shrink-0" />
                          <span className="truncate text-[11px]">
                            {bg.mediaFileName || 'Subir GIF o WebP animado local (con alpha)'}
                          </span>
                        </div>
                        <Upload className="w-3.5 h-3.5 shrink-0" />
                        <input
                          type="file"
                          accept="image/webp,image/gif"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            const ext = f.name.split('.').pop()?.toLowerCase() || '';
                            if (ext === 'webm' || ext === 'mp4' || ext === 'mov' || ext === 'avi' || f.type.startsWith('video/')) {
                              setUploadNotice(
                                `El ZIP no desempaqueta archivos .${ext || 'video'} (SkinFiles.kt solo extrae .png, .jpg, .webp y .gif). Convierte el loop a WebP animado/GIF para incluirlo en el ZIP, o alójalo en una URL https:// (.mp4 / .webm / .m3u8).`
                              );
                              e.target.value = '';
                              return;
                            }
                            setUploadNotice(null);
                            const r = new FileReader();
                            r.onload = () => {
                              if (typeof r.result === 'string') {
                                updateBg(
                                  idx,
                                  { mediaDataUrl: r.result, mediaFileName: f.name },
                                  `Loop ${f.name}`
                                );
                              }
                            };
                            r.readAsDataURL(f);
                            e.target.value = '';
                          }}
                        />
                      </label>
                      {bg.mediaDataUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            updateBg(
                              idx,
                              { mediaDataUrl: undefined, mediaFileName: undefined },
                              'Quitar loop local'
                            )
                          }
                          title="Quitar archivo subido"
                          className="p-2 rounded bg-[var(--studio-bg)] border border-[var(--studio-hairline)] text-rose-400 hover:bg-rose-500/15"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {bg.mediaDataUrl && /^data:video\//i.test(bg.mediaDataUrl) && (
                      <div className="p-2 rounded bg-rose-50 dark:bg-rose-950/60 border border-rose-500/50 text-[10px] text-rose-800 dark:text-rose-200">
                        Este fondo contiene un archivo de video local (<code>.webm/.mp4</code>) incompatible con Mochy. Quítalo y usa GIF o WebP animado.
                      </div>
                    )}

                    <label className="block">
                      <span className="text-[11px] text-[var(--studio-text-muted)]">
                        O URL remota <code className="text-sky-700 dark:text-sky-300">https://</code> (.mp4, .webm, .m3u8) o asset local .gif / .webp
                      </span>
                      <input
                        type="text"
                        value={bg.mediaCustomUrl || ''}
                        placeholder="Ej. https://cdn.ejemplo.com/loop.mp4 o loops/vinyl.webp"
                        onChange={(e) => updateBg(idx, { mediaCustomUrl: e.target.value })}
                        className="mt-1 w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded px-2 py-1 font-mono text-[11px] text-[var(--studio-text)]"
                      />
                    </label>
                    {bg.mediaCustomUrl &&
                    /^https:\/\//i.test(bg.mediaCustomUrl.trim()) &&
                    /\.webm(\?|#|$)/i.test(bg.mediaCustomUrl.trim()) ? (
                      <div className="p-2 rounded bg-amber-50 dark:bg-amber-950/50 border border-amber-500/40 text-[10px] text-amber-800 dark:text-amber-200">
                        Aviso: <code>.webm</code> por <code>https://</code> funciona como video remoto en Mochy, pero VP9 suele perder transparencia (canal alfa) en Android. Para overlays transparentes usa <strong>.webp animado</strong> o <strong>.gif</strong> local.
                      </div>
                    ) : bg.mediaCustomUrl &&
                      (/^http:\/\//i.test(bg.mediaCustomUrl.trim()) ||
                        (!/^https:\/\//i.test(bg.mediaCustomUrl.trim()) &&
                          /\.(webm|mp4|mov|m3u8|mkv|avi)(\?|#|$)/i.test(bg.mediaCustomUrl.trim()))) ? (
                        <div className="p-2 rounded bg-rose-50 dark:bg-rose-950/50 border border-rose-500/40 text-[10px] text-rose-800 dark:text-rose-200">
                          Mochy solo desempaqueta animación local del ZIP en <strong>.gif / .webp</strong> (nunca <code>.webm/.mp4</code> en local) y exige <code>https://</code> para videos remotos (<code>.mp4</code>, <code>.webm</code>, <code>.m3u8</code>).
                        </div>
                      ) : null}
                  </div>

                  <label className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-[var(--studio-text-muted)]" title="fallback">Fondo de respaldo</span>
                    <select
                      value={bg.fallbackType || 'blurredCover'}
                      onChange={(e) =>
                        updateBg(idx, {
                          fallbackType: e.target.value as BackgroundLayerConfig['fallbackType'],
                        })
                      }
                      className="bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded px-2 py-1 text-[11px] text-[var(--studio-text)]"
                    >
                      <option value="blurredCover">Portada difuminada</option>
                      <option value="ambient">Colores flotantes</option>
                      <option value="darkGradient">Degradado oscuro</option>
                      <option value="solid">Sólido oscuro</option>
                    </select>
                  </label>
                </div>
              )}

              {/* image config */}
              {bg.type === 'image' && (
                <div className="p-2.5 rounded bg-[var(--studio-deep)] border border-[var(--studio-hairline)] space-y-2.5">
                  <label className="flex items-center justify-between gap-2 p-2 rounded bg-[var(--studio-bg)] border border-dashed border-sky-400/35 text-sky-700 dark:text-sky-300 cursor-pointer hover:border-sky-400/70">
                    <div className="flex items-center gap-2 min-w-0">
                      <ImageIcon className="w-4 h-4 shrink-0" />
                      <span className="truncate">
                        {bg.imageName || 'Subir PNG, JPG, .webp o .gif animado'}
                      </span>
                    </div>
                    <Upload className="w-3.5 h-3.5 shrink-0" />
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const ext = f.name.split('.').pop()?.toLowerCase() || '';
                        if (ext === 'webm' || ext === 'mp4' || ext === 'mov' || ext === 'avi' || f.type.startsWith('video/')) {
                          setUploadNotice(
                            `El formato .${ext || 'video'} no es compatible en Mochy. Los fondos de tipo image solo admiten .png, .jpg, .webp y .gif dentro del ZIP.`
                          );
                          e.target.value = '';
                          return;
                        }
                        setUploadNotice(null);
                        const r = new FileReader();
                        r.onload = () => {
                          if (typeof r.result === 'string') {
                            updateBg(idx, { imageDataUrl: r.result, imageName: f.name }, 'Fondo visual');
                          }
                        };
                        r.readAsDataURL(f);
                        e.target.value = '';
                      }}
                    />
                  </label>
                  {bg.imageDataUrl && /^data:video\//i.test(bg.imageDataUrl) && (
                    <div className="p-2 rounded bg-rose-50 dark:bg-rose-950/60 border border-rose-500/50 text-[10px] text-rose-800 dark:text-rose-200">
                      Este fondo contiene un video local (<code>.webm/.mp4</code>) incompatible con Mochy. Sube una imagen o animación <strong>.webp / .gif</strong>.
                    </div>
                  )}

                  <div className="flex items-center gap-3">
                    <span className="text-[11px] text-[var(--studio-text-muted)] w-24 shrink-0">Blur (0–60 dp)</span>
                    <input
                      type="range"
                      min={0}
                      max={60}
                      value={bg.blur ?? 0}
                      onChange={(e) => updateBg(idx, { blur: Number(e.target.value) })}
                      className="studio-slider flex-1"
                    />
                    <span className="font-mono text-[11px] w-8 text-right">{bg.blur ?? 0}</span>
                  </div>
                  {(bg.blur ?? 0) > 0 && (
                    <div className="text-[10px] text-amber-700 dark:text-amber-300/90">
                      Nota de Mochy: para que un .gif o .webp animado se mueva en bucle, deja el Blur en 0.
                    </div>
                  )}

                  <label className="flex items-center gap-2 cursor-pointer text-[11px] text-[var(--studio-text-secondary)]">
                    <input
                      type="checkbox"
                      checked={Boolean(bg.edgeBlur)}
                      onChange={(e) => updateBg(idx, { edgeBlur: e.target.checked })}
                    />
                    <span title="edgeBlur">Bordes suaves arriba/abajo</span>
                  </label>
                </div>
              )}

              {/* coverBlur config */}
              {bg.type === 'coverBlur' && (
                <div className="p-2.5 rounded bg-[var(--studio-deep)] border border-[var(--studio-hairline)] space-y-2">
                  <div className="flex items-center gap-3">
                    <span className="text-[11px] text-[var(--studio-text-muted)] w-24 shrink-0">Blur (0–80 dp)</span>
                    <input
                      type="range"
                      min={0}
                      max={80}
                      value={bg.blur ?? 40}
                      onChange={(e) => updateBg(idx, { blur: Number(e.target.value) })}
                      className="studio-slider flex-1"
                    />
                    <span className="font-mono text-[11px] w-8 text-right">{bg.blur ?? 40}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[11px] text-[var(--studio-text-muted)] w-24 shrink-0">Velo (0–0.9)</span>
                    <input
                      type="range"
                      min={0}
                      max={90}
                      value={Math.round((bg.dim ?? 0.25) * 100)}
                      onChange={(e) => updateBg(idx, { dim: Number(e.target.value) / 100 })}
                      className="studio-slider flex-1"
                    />
                    <span className="font-mono text-[11px] w-8 text-right">
                      {(bg.dim ?? 0.25).toFixed(2)}
                    </span>
                  </div>
                </div>
              )}

              {/* color config */}
              {bg.type === 'color' && (
                <ColorField
                  label="Color del fondo"
                  value={bg.color || '#12141E'}
                  onChange={(c) => updateBg(idx, { color: c }, 'Color fondo')}
                  fallback="#12141E"
                  allowAlpha
                  compact
                />
              )}

              {/* gradient config */}
              {bg.type === 'gradient' && (
                <VisualGradientEditor
                  title="Degradado de fondo"
                  colors={gradientList}
                  direction="vertical"
                  supportsDirection={false}
                  directionHint="Lineal Vertical (arriba → abajo · Mochy)"
                  minColors={2}
                  maxColors={6}
                  allowTokens={false}
                  onChangeColors={(nextColors) =>
                    updateBg(idx, { colors: nextColors }, 'Degradado fondo')
                  }
                />
              )}

              {/* shader config */}
              {bg.type === 'shader' && (
                <div className="p-2.5 rounded bg-[var(--studio-deep)] border border-[var(--studio-hairline)] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-[var(--studio-text-secondary)] truncate">
                      Archivo: <span className="font-mono text-sky-700 dark:text-sky-300">{bg.shaderFile || 'shaders/aurora.agsl'}</span>
                    </span>
                    {onOpenShadersTab && (
                      <button
                        type="button"
                        onClick={onOpenShadersTab}
                        className="px-2 py-1 rounded bg-[var(--studio-raised)] hover:bg-[var(--studio-raised)] text-[11px] text-sky-700 dark:text-sky-300 shrink-0"
                      >
                        Editar código AGSL
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {(
                      [
                        {
                          id: 'particles_drift',
                          label: 'Partículas',
                          file: BG_SHADER_FILENAMES.particles_drift,
                          code: generateBgShaderAgsl(DEFAULT_BG_SHADER_CONFIGS.particles_drift),
                        },
                        {
                          id: 'bg_spectrum',
                          label: 'Espectro Neón',
                          file: BG_SHADER_FILENAMES.bg_spectrum,
                          code: generateBgShaderAgsl(DEFAULT_BG_SHADER_CONFIGS.bg_spectrum),
                        },
                        {
                          id: 'sonic_ripples',
                          label: 'Anillos',
                          file: BG_SHADER_FILENAMES.sonic_ripples,
                          code: generateBgShaderAgsl(DEFAULT_BG_SHADER_CONFIGS.sonic_ripples),
                        },
                        {
                          id: 'led_matrix',
                          label: 'Matriz LED',
                          file: BG_SHADER_FILENAMES.led_matrix,
                          code: generateBgShaderAgsl(DEFAULT_BG_SHADER_CONFIGS.led_matrix),
                        },
                        {
                          id: 'radial_beams',
                          label: 'Haces de Luz',
                          file: BG_SHADER_FILENAMES.radial_beams,
                          code: generateBgShaderAgsl(DEFAULT_BG_SHADER_CONFIGS.radial_beams),
                        },
                        {
                          id: 'liquid_waves',
                          label: 'Ondas Neón',
                          file: BG_SHADER_FILENAMES.liquid_waves,
                          code: generateBgShaderAgsl(DEFAULT_BG_SHADER_CONFIGS.liquid_waves),
                        },
                        {
                          id: 'silk_waves',
                          label: 'Seda Líquida',
                          file: BG_SHADER_FILENAMES.silk_waves,
                          code: generateBgShaderAgsl(DEFAULT_BG_SHADER_CONFIGS.silk_waves),
                        },
                        {
                          id: 'vortex_tunnel',
                          label: 'Túnel Neón',
                          file: BG_SHADER_FILENAMES.vortex_tunnel,
                          code: generateBgShaderAgsl(DEFAULT_BG_SHADER_CONFIGS.vortex_tunnel),
                        },
                        {
                          id: 'kaleidoscope',
                          label: 'Caleidoscopio',
                          file: BG_SHADER_FILENAMES.kaleidoscope,
                          code: generateBgShaderAgsl(DEFAULT_BG_SHADER_CONFIGS.kaleidoscope),
                        },
                        {
                          id: 'aurora',
                          label: 'Aurora',
                          file: 'shaders/aurora.agsl',
                          code: DEFAULT_AURORA_AGSL,
                        },
                        {
                          id: 'prism_dome',
                          label: 'Domo Prisma',
                          file: 'shaders/prism_dome.agsl',
                          code:
                            COMMUNITY_AGSL_PRESETS.find((p) => p.id === 'prism_dome')?.code ||
                            DEFAULT_AURORA_AGSL,
                        },
                      ] as const
                    ).map((item) => {
                      const active = (bg.shaderFile || 'shaders/aurora.agsl') === item.file;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() =>
                            updateBg(
                              idx,
                              { shaderFile: item.file, shaderCode: item.code },
                              `Shader fondo: ${item.label}`
                            )
                          }
                          className={`px-2 py-0.5 rounded-[6px] text-[10px] border transition-colors ${
                            active
                              ? 'bg-[var(--studio-accent)] border-[#2680eb] text-white'
                              : 'bg-[var(--studio-bg)] border-[var(--studio-hairline)] text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)]'
                          }`}
                        >
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                  {isPrismDomeShader(bg.shaderFile, bg.shaderCode) && (
                    <PrismDomeCustomizer
                      compact={compact}
                      config={parsePrismDomeConfig(bg.shaderCode)}
                      onChange={(nextCfg) =>
                        updateBg(
                          idx,
                          {
                            shaderFile: bg.shaderFile || 'shaders/prism_dome.agsl',
                            shaderCode: generatePrismDomeAgsl(nextCfg),
                          },
                          'Personalizar Domo Prisma'
                        )
                      }
                    />
                  )}
                  {isCustomBgShader(bg.shaderFile, bg.shaderCode) && (
                    <BgShaderCustomizer
                      compact={compact}
                      config={parseBgShaderConfig(bg.shaderFile, bg.shaderCode)}
                      onChange={(nextCfg) =>
                        updateBg(
                          idx,
                          {
                            shaderFile: BG_SHADER_FILENAMES[nextCfg.kind],
                            shaderCode: generateBgShaderAgsl(nextCfg),
                          },
                          'Personalizar Shader de Fondo'
                        )
                      }
                    />
                  )}
                  {project.customShaders.length > 0 && (
                    <label className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[var(--studio-text-muted)]">Usar shader guardado</span>
                      <select
                        value={bg.shaderFile || ''}
                        onChange={(e) => {
                          const found = project.customShaders.find((s) => s.filename === e.target.value);
                          if (found) {
                            updateBg(idx, { shaderFile: found.filename, shaderCode: found.code });
                          }
                        }}
                        className="bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded px-2 py-1 text-[11px] text-[var(--studio-text)]"
                      >
                        <option value="shaders/aurora.agsl">shaders/aurora.agsl</option>
                        {project.customShaders.map((s) => (
                          <option key={s.filename} value={s.filename}>
                            {s.filename}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </div>
              )}

              {/* Opacity & Animation controls */}
              {idx > 0 ? (
                <div className="pt-2 border-t border-[var(--studio-hairline)] space-y-2">
                  <div className="flex items-center gap-3">
                    <span className="text-[11px] text-[var(--studio-text-secondary)] w-20 shrink-0">Opacidad</span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round((bg.opacity ?? 1) * 100)}
                      onChange={(e) => updateBg(idx, { opacity: Number(e.target.value) / 100 })}
                      className="studio-slider flex-1"
                    />
                    <span className="font-mono text-[11px] w-9 text-right text-[var(--studio-text)]">
                      {Math.round((bg.opacity ?? 1) * 100)}%
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-[var(--studio-text-secondary)] w-20 shrink-0">Animación</span>
                    <select
                      value={bg.animate || ''}
                      onChange={(e) =>
                        updateBg(
                          idx,
                          {
                            animate: e.target.value as AnimatePreset,
                            animateSpeed:
                              bg.animateSpeed ??
                              (e.target.value === 'drift' || e.target.value === 'zoom' ? 0.5 : 1),
                          },
                          'Animación de fondo'
                        )
                      }
                      className="flex-1 bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-1 text-[var(--studio-text)]"
                    >
                      {BG_ANIMATIONS.map((a) => (
                        <option key={a.value} value={a.value}>
                          {a.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {bg.animate && (
                    <div className="grid grid-cols-2 gap-2 pt-0.5">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-[var(--studio-text-muted)]">Vel.</span>
                        <input
                          type="range"
                          min={1}
                          max={40}
                          value={Math.round((bg.animateSpeed ?? 0.5) * 10)}
                          onChange={(e) =>
                            updateBg(idx, { animateSpeed: Number(e.target.value) / 10 })
                          }
                          className="studio-slider flex-1"
                        />
                        <span className="font-mono text-[10px] w-7 text-right">
                          {(bg.animateSpeed ?? 0.5).toFixed(1)}×
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-[var(--studio-text-muted)]">Fuerza</span>
                        <input
                          type="range"
                          min={1}
                          max={30}
                          value={Math.round((bg.animateAmount ?? 1) * 10)}
                          onChange={(e) =>
                            updateBg(idx, { animateAmount: Number(e.target.value) / 10 })
                          }
                          className="studio-slider flex-1"
                        />
                        <span className="font-mono text-[10px] w-7 text-right">
                          {(bg.animateAmount ?? 1).toFixed(1)}×
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                (bg.type === 'image' || bg.type === 'gradient') &&
                project.backgrounds.length < MOCHY_LIMITS.MAX_BG_LAYERS && (
                  <div className="pt-1.5 border-t border-[var(--studio-hairline)] flex items-center justify-between gap-2 text-[11px] text-[var(--studio-text-muted)]">
                    <span>¿Quieres animar esta capa con drift o zoom?</span>
                    <button
                      type="button"
                      onClick={promoteFirstLayerToAnimated}
                      className="px-2 py-1 rounded-[6px] bg-[var(--studio-bg)] hover:bg-[var(--studio-hover)] border border-[var(--studio-hairline)] text-[var(--studio-text)] shrink-0"
                    >
                      Animar encima de base
                    </button>
                  </div>
                )
              )}
            </div>
          );
        })}
      </div>

      {/* Global player.dim */}
      <label className="block p-3 rounded-[8px] bg-[var(--studio-card-soft)] border border-[var(--studio-hairline)]">
        <div className="flex justify-between text-[var(--studio-text-secondary)]">
          <span title="player.dim">Velo oscuro general para legibilidad</span>
          <span className="font-mono text-[var(--studio-text-muted)] tabular-nums">{Math.round(project.playerDim * 100)}%</span>
        </div>
        <input
          type="range"
          min={0}
          max={90}
          step={5}
          value={Math.round(project.playerDim * 100)}
          onChange={(e) =>
            onChangeProject({ playerDim: Number(e.target.value) / 100 }, 'Velo oscuro del fondo')
          }
          className="studio-slider w-full mt-2"
        />
      </label>
    </div>
  );
};
