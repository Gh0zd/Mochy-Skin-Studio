import React from 'react';
import { ArrowLeftRight, RotateCcw, Sparkles } from 'lucide-react';
import { ColorField } from './ColorField';
import {
  BG_SHADER_PALETTES,
  BgShaderPosition,
  CustomBgShaderConfig,
  DEFAULT_BG_SHADER_CONFIGS,
} from '../utils/bgShaderGenerator';
import { BgAudioReactMode } from '../utils/prismDomeGenerator';

interface BgShaderCustomizerProps {
  config: CustomBgShaderConfig;
  onChange: (next: CustomBgShaderConfig) => void;
  compact?: boolean;
}

const KIND_TITLES: Record<CustomBgShaderConfig['kind'], string> = {
  particles_drift: 'Personalizar Partículas Aleatorias',
  bg_spectrum: 'Personalizar Espectro Neón',
  sonic_ripples: 'Personalizar Anillos Sónicos',
  led_matrix: 'Personalizar Matriz LED',
  radial_beams: 'Personalizar Haces de Luz',
  liquid_waves: 'Personalizar Ondas Líquidas',
  silk_waves: 'Personalizar Seda Líquida',
  vortex_tunnel: 'Personalizar Túnel Neón',
  kaleidoscope: 'Personalizar Caleidoscopio',
  nebula_flow: 'Personalizar Nebulosa Orbital',
};

const POSITION_OPTIONS: { value: BgShaderPosition; label: string }[] = [
  { value: 'full', label: 'Todo' },
  { value: 'bottom', label: 'Abajo' },
  { value: 'top', label: 'Arriba' },
  { value: 'both', label: 'Doble' },
  { value: 'center', label: 'Centro' },
];

const AUDIO_MODE_OPTIONS: { value: BgAudioReactMode; label: string }[] = [
  { value: 'off', label: 'No' },
  { value: 'bass', label: 'Bajos' },
  { value: 'treble', label: 'Altos' },
  { value: 'both', label: 'Mixto' },
];

export const BgShaderCustomizer: React.FC<BgShaderCustomizerProps> = ({
  config,
  onChange,
  compact = false,
}) => {
  const update = (patch: Partial<CustomBgShaderConfig>) => {
    onChange({ ...config, ...patch });
  };

  const updateColor = (idx: 0 | 1 | 2, hex: string) => {
    const nextColors: [string, string, string] = [...config.colors] as [
      string,
      string,
      string
    ];
    nextColors[idx] = hex;
    update({ colors: nextColors });
  };

  const reverseColors = () => {
    const [c0, c1, c2] = config.colors;
    update({ colors: [c2, c1, c0] });
  };

  return (
    <div className="p-2.5 rounded-[8px] bg-[var(--studio-card-soft)] border border-[var(--studio-hairline)] space-y-3 text-xs">
      <div className="flex items-center justify-between gap-2 border-b border-[var(--studio-hairline)] pb-2">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--studio-text)] min-w-0">
          <Sparkles className="w-3.5 h-3.5 text-[var(--studio-text-muted)] shrink-0" />
          <span className="truncate">{KIND_TITLES[config.kind]}</span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={reverseColors}
            title="Invertir orden de colores"
            className="px-1.5 py-0.5 rounded-[6px] bg-[var(--studio-deep)] hover:bg-[var(--studio-raised)] border border-[var(--studio-hairline)] text-[10px] text-[var(--studio-text-secondary)] flex items-center gap-1"
          >
            <ArrowLeftRight className="w-3 h-3" />
            <span>Invertir</span>
          </button>
          <button
            type="button"
            onClick={() => onChange(DEFAULT_BG_SHADER_CONFIGS[config.kind])}
            title="Restablecer valores por defecto"
            className="px-1.5 py-0.5 rounded-[6px] bg-[var(--studio-deep)] hover:bg-[var(--studio-raised)] border border-[var(--studio-hairline)] text-[10px] text-[var(--studio-text-secondary)] flex items-center gap-1"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* 1-Click Color Palettes */}
      <div className="space-y-1.5">
        <div className="text-[10px] font-medium text-[var(--studio-text-muted)]">
          Paletas rápidas (1 clic)
        </div>
        <div className={`grid ${compact ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3'} gap-1.5`}>
          {BG_SHADER_PALETTES.map((pal) => {
            const isActive =
              pal.colors.every((c, i) => c.toUpperCase() === config.colors[i].toUpperCase()) &&
              pal.baseColor.toUpperCase() === config.baseColor.toUpperCase();
            return (
              <button
                key={pal.id}
                type="button"
                onClick={() =>
                  update({
                    colors: [...pal.colors] as [string, string, string],
                    baseColor: pal.baseColor,
                  })
                }
                className={`p-1.5 rounded-[6px] border text-left transition-colors ${
                  isActive
                    ? 'bg-[var(--studio-raised)] border-[#7892B3] text-[var(--studio-text)]'
                    : 'bg-[var(--studio-deep)] border-[var(--studio-hairline)] hover:border-[var(--studio-hairline-strong)] text-[var(--studio-text)]'
                }`}
              >
                <div
                  className="h-2 w-full rounded-[1px] mb-1"
                  style={{
                    background: `linear-gradient(90deg, ${pal.colors[0]} 0%, ${pal.colors[1]} 50%, ${pal.colors[2]} 100%)`,
                  }}
                />
                <div className="text-[10px] font-medium truncate">{pal.label}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3 Custom Colors + Base Color */}
      <div className="space-y-1.5">
        <div className="text-[10px] font-medium text-[var(--studio-text-muted)]">
          Colores y fondo base
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <ColorField
            label="Color 1"
            value={config.colors[0]}
            fallback="#FF2E93"
            onChange={(hex) => updateColor(0, hex)}
            compact
          />
          <ColorField
            label="Color 2"
            value={config.colors[1]}
            fallback="#7C3AED"
            onChange={(hex) => updateColor(1, hex)}
            compact
          />
          <ColorField
            label="Color 3"
            value={config.colors[2]}
            fallback="#22D3EE"
            onChange={(hex) => updateColor(2, hex)}
            compact
          />
          <ColorField
            label="Base oscura"
            value={config.baseColor}
            fallback="#05060D"
            onChange={(hex) => update({ baseColor: hex })}
            compact
          />
        </div>
      </div>

      {/* Position */}
      <div className="space-y-1.5">
        <div className="text-[10px] font-medium text-[var(--studio-text-muted)]">
          Ubicación del efecto
        </div>
        <div className="grid grid-cols-5 gap-1">
          {POSITION_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => update({ position: opt.value })}
              className={`py-1 px-1 rounded-[6px] border text-[10.5px] font-medium transition-colors ${
                config.position === opt.value
                  ? 'bg-[var(--studio-accent)] border-[#2680eb] text-white'
                  : 'bg-[var(--studio-deep)] border-[var(--studio-hairline-strong)] text-[var(--studio-text-secondary)] hover:bg-[var(--studio-card)]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Intensity, Speed, Audio Reactivity */}
      <div className="space-y-2 pt-1 border-t border-[var(--studio-hairline)]">
        <div className="flex items-center gap-2">
          <span className="text-[10.5px] text-[var(--studio-text-secondary)] w-24 shrink-0">Intensidad</span>
          <input
            type="range"
            min={40}
            max={180}
            step={5}
            value={Math.round(config.intensity * 100)}
            onChange={(e) => update({ intensity: Number(e.target.value) / 100 })}
            className="studio-slider flex-1"
          />
          <span className="font-mono text-[10.5px] w-10 text-right text-[var(--studio-text)]">
            {Math.round(config.intensity * 100)}%
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[10.5px] text-[var(--studio-text-secondary)] w-24 shrink-0">Velocidad</span>
          <input
            type="range"
            min={0}
            max={250}
            step={10}
            value={Math.round(config.speed * 100)}
            onChange={(e) => update({ speed: Number(e.target.value) / 100 })}
            className="studio-slider flex-1"
          />
          <span className="font-mono text-[10.5px] w-10 text-right text-[var(--studio-text)]">
            {config.speed.toFixed(1)}×
          </span>
        </div>

        <div className="space-y-1.5 pt-1 border-t border-[var(--studio-hairline)]">
          <div className="text-[10px] font-medium text-[var(--studio-text-muted)]">
            Reacción con la música
          </div>
          <div className="grid grid-cols-4 gap-1">
            {AUDIO_MODE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => update({ audioMode: opt.value })}
                className={`py-1 px-1.5 rounded-[6px] border text-[10.5px] font-medium transition-colors ${
                  config.audioMode === opt.value
                    ? 'bg-[var(--studio-accent)] border-[#2680eb] text-white'
                    : 'bg-[var(--studio-deep)] border-[var(--studio-hairline-strong)] text-[var(--studio-text-secondary)] hover:bg-[var(--studio-card)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className={`flex items-center gap-2 ${config.audioMode === 'off' ? 'opacity-40 pointer-events-none' : ''}`}>
          <span className="text-[10.5px] text-[var(--studio-text-secondary)] w-24 shrink-0">Fuerza audio</span>
          <input
            type="range"
            min={0}
            max={200}
            step={10}
            disabled={config.audioMode === 'off'}
            value={Math.round(config.audioReact * 100)}
            onChange={(e) => update({ audioReact: Number(e.target.value) / 100 })}
            className="studio-slider flex-1"
          />
          <span className="font-mono text-[10.5px] w-10 text-right text-[var(--studio-text)]">
            {config.audioMode === 'off' ? '0%' : `${Math.round(config.audioReact * 100)}%`}
          </span>
        </div>
      </div>
    </div>
  );
};
