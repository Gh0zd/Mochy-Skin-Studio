import React from 'react';
import { ArrowLeftRight, RotateCcw, Sparkles } from 'lucide-react';
import { ColorField } from './ColorField';
import {
  BgAudioReactMode,
  DEFAULT_PRISM_DOME_CONFIG,
  PRISM_DOME_PALETTES,
  PrismDomeConfig,
  PrismDomePosition,
} from '../utils/prismDomeGenerator';

interface PrismDomeCustomizerProps {
  config: PrismDomeConfig;
  onChange: (next: PrismDomeConfig) => void;
  compact?: boolean;
}

const POSITION_OPTIONS: { value: PrismDomePosition; label: string }[] = [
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

export const PrismDomeCustomizer: React.FC<PrismDomeCustomizerProps> = ({
  config,
  onChange,
  compact = false,
}) => {
  const update = (patch: Partial<PrismDomeConfig>) => {
    onChange({ ...config, ...patch });
  };

  const updateColor = (idx: 0 | 1 | 2 | 3, hex: string) => {
    const nextColors: [string, string, string, string] = [...config.colors] as [
      string,
      string,
      string,
      string
    ];
    nextColors[idx] = hex;
    update({ colors: nextColors });
  };

  const reverseColors = () => {
    const [c0, c1, c2, c3] = config.colors;
    update({ colors: [c3, c2, c1, c0] });
  };

  return (
    <div className="p-2.5 rounded-[8px] bg-[var(--studio-card-soft)] border border-[var(--studio-hairline)] space-y-3 text-xs">
      <div className="flex items-center justify-between gap-2 border-b border-[var(--studio-hairline)] pb-2">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--studio-text)]">
          <Sparkles className="w-3.5 h-3.5 text-[#FA6160] shrink-0" />
          <span>Personalizar Domo Prisma</span>
        </div>
        <div className="flex items-center gap-1">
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
            onClick={() => onChange(DEFAULT_PRISM_DOME_CONFIG)}
            title="Restablecer Domo Prisma por defecto"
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
          Paletas de color (1 clic)
        </div>
        <div className={`grid ${compact ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3'} gap-1.5`}>
          {PRISM_DOME_PALETTES.map((pal) => {
            const isActive =
              pal.colors.every((c, i) => c.toUpperCase() === config.colors[i].toUpperCase()) &&
              pal.baseColor.toUpperCase() === config.baseColor.toUpperCase();
            return (
              <button
                key={pal.id}
                type="button"
                onClick={() =>
                  update({
                    colors: [...pal.colors] as [string, string, string, string],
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
                    background: `linear-gradient(90deg, ${pal.colors[0]} 0%, ${pal.colors[1]} 33%, ${pal.colors[2]} 66%, ${pal.colors[3]} 100%)`,
                  }}
                />
                <div className="text-[10px] font-medium truncate">{pal.label}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4 Custom Gradient Colors + Base Color */}
      <div className="space-y-1.5">
        <div className="text-[10px] font-medium text-[var(--studio-text-muted)]">
          Colores del espectro y fondo base
        </div>
        <div className={`grid ${compact ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'} gap-1.5`}>
          <ColorField
            label="Color 1 (izq.)"
            value={config.colors[0]}
            onChange={(c) => updateColor(0, c)}
            fallback="#FA6160"
            allowAlpha={false}
            compact
          />
          <ColorField
            label="Color 2"
            value={config.colors[1]}
            onChange={(c) => updateColor(1, c)}
            fallback="#FFBF6B"
            allowAlpha={false}
            compact
          />
          <ColorField
            label="Color 3"
            value={config.colors[2]}
            onChange={(c) => updateColor(2, c)}
            fallback="#73E0CC"
            allowAlpha={false}
            compact
          />
          <ColorField
            label="Color 4 (der.)"
            value={config.colors[3]}
            onChange={(c) => updateColor(3, c)}
            fallback="#3885ED"
            allowAlpha={false}
            compact
          />
        </div>
        <ColorField
          label="Fondo base (OLED #000000)"
          value={config.baseColor}
          onChange={(c) => update({ baseColor: c })}
          fallback="#000000"
          allowAlpha={false}
          compact
        />
      </div>

      {/* Position */}
      <div className="space-y-1.5">
        <div className="text-[10px] font-medium text-[var(--studio-text-muted)]">
          Ubicación del brillo
        </div>
        <div className="grid grid-cols-4 gap-1">
          {POSITION_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => update({ position: opt.value })}
              className={`py-1 px-1.5 rounded-[6px] border text-[11px] font-medium transition-colors ${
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

      {/* Geometry & Dynamics Sliders */}
      <div className={`grid ${compact ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'} gap-x-3 gap-y-2 pt-0.5`}>
        <label className="flex items-center gap-2">
          <span className="text-[11px] text-[var(--studio-text-secondary)] w-24 shrink-0">Altura</span>
          <input
            type="range"
            min={20}
            max={95}
            value={Math.round(config.height * 100)}
            onChange={(e) => update({ height: Number(e.target.value) / 100 })}
            className="studio-slider flex-1"
          />
          <span className="font-mono text-[10px] w-9 text-right text-[var(--studio-text)] tabular-nums">
            {Math.round(config.height * 100)}%
          </span>
        </label>

        <label className="flex items-center gap-2">
          <span className="text-[11px] text-[var(--studio-text-secondary)] w-24 shrink-0">Amplitud</span>
          <input
            type="range"
            min={50}
            max={160}
            value={Math.round(config.spread * 100)}
            onChange={(e) => update({ spread: Number(e.target.value) / 100 })}
            className="studio-slider flex-1"
          />
          <span className="font-mono text-[10px] w-9 text-right text-[var(--studio-text)] tabular-nums">
            {Math.round(config.spread * 100)}%
          </span>
        </label>

        <label className="flex items-center gap-2">
          <span className="text-[11px] text-[var(--studio-text-secondary)] w-24 shrink-0">Intensidad</span>
          <input
            type="range"
            min={35}
            max={180}
            value={Math.round(config.intensity * 100)}
            onChange={(e) => update({ intensity: Number(e.target.value) / 100 })}
            className="studio-slider flex-1"
          />
          <span className="font-mono text-[10px] w-9 text-right text-[var(--studio-text)] tabular-nums">
            {Math.round(config.intensity * 100)}%
          </span>
        </label>

        <label className="flex items-center gap-2">
          <span className="text-[11px] text-[var(--studio-text-secondary)] w-24 shrink-0">Suavizado</span>
          <input
            type="range"
            min={40}
            max={180}
            value={Math.round(config.softness * 100)}
            onChange={(e) => update({ softness: Number(e.target.value) / 100 })}
            className="studio-slider flex-1"
          />
          <span className="font-mono text-[10px] w-9 text-right text-[var(--studio-text)] tabular-nums">
            {Math.round(config.softness * 100)}%
          </span>
        </label>

        <label className="flex items-center gap-2">
          <span className="text-[11px] text-[var(--studio-text-secondary)] w-24 shrink-0">Velocidad</span>
          <input
            type="range"
            min={0}
            max={250}
            value={Math.round(config.speed * 100)}
            onChange={(e) => update({ speed: Number(e.target.value) / 100 })}
            className="studio-slider flex-1"
          />
          <span className="font-mono text-[10px] w-9 text-right text-[var(--studio-text)] tabular-nums">
            {config.speed.toFixed(1)}×
          </span>
        </label>

        <div className={`${compact ? '' : 'sm:col-span-2'} space-y-1.5 pt-1 border-t border-[var(--studio-hairline)]`}>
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

        <label className={`flex items-center gap-2 ${config.audioMode === 'off' ? 'opacity-40 pointer-events-none' : ''}`}>
          <span className="text-[11px] text-[var(--studio-text-secondary)] w-24 shrink-0">Fuerza audio</span>
          <input
            type="range"
            min={0}
            max={200}
            disabled={config.audioMode === 'off'}
            value={Math.round(config.audioReact * 100)}
            onChange={(e) => update({ audioReact: Number(e.target.value) / 100 })}
            className="studio-slider flex-1"
          />
          <span className="font-mono text-[10px] w-9 text-right text-[var(--studio-text)] tabular-nums">
            {config.audioMode === 'off' ? '0%' : `${Math.round(config.audioReact * 100)}%`}
          </span>
        </label>

        <label className={`flex items-center gap-2 ${compact ? '' : 'sm:col-span-2'}`}>
          <span className="text-[11px] text-[var(--studio-text-secondary)] w-24 shrink-0">Núcleo de luz</span>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(config.coreGlow * 100)}
            onChange={(e) => update({ coreGlow: Number(e.target.value) / 100 })}
            className="studio-slider flex-1"
          />
          <span className="font-mono text-[10px] w-9 text-right text-[var(--studio-text)] tabular-nums">
            {Math.round(config.coreGlow * 100)}%
          </span>
        </label>
      </div>
    </div>
  );
};
