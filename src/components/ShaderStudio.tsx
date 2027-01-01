import React, { useMemo, useState } from 'react';
import { DemoTrack, MochyProject } from '../types/mochy';
import { MOCHY_OFFICIAL_AGSL_UNIFORMS, validateAgslShader } from '../utils/mochyCompiler';
import { AlertTriangle, Check, CheckCircle2, Disc3, Play, RotateCcw, SkipForward, Sparkles } from 'lucide-react';
import {
  COMMUNITY_AGSL_PRESETS,
  DEFAULT_AURORA_AGSL,
  DEFAULT_CRT_BOOT_AGSL,
  DEFAULT_CRT_COVER_AGSL,
  DEFAULT_CRT_SCREEN_AGSL,
  DEFAULT_LIQUID_GLASS_AGSL,
  DEFAULT_THEME_CONFIG,
  GLASS_PRESETS,
} from '../data/presets';
import { RangeNumberInput } from './RangeNumberInput';
import { ColorField } from './ColorField';
import { AgslCodeEditor } from './AgslCodeEditor';
import { IncludeModuleToggle } from './IncludeModuleToggle';
import { CollapsibleSection } from './CollapsibleSection';

interface ShaderStudioProps {
  project: MochyProject;
  onChangeProject: (patch: Partial<MochyProject>, historyLabel: string) => void;
  simTrack?: DemoTrack;
}

type ShaderSlot = 'glass' | 'aurora' | 'crtCover' | 'crtScreen' | 'crtBoot';

export const ShaderStudio: React.FC<ShaderStudioProps> = ({ project, onChangeProject, simTrack }) => {
  const [slot, setSlot] = useState<ShaderSlot>('glass');
  const [copiedUniform, setCopiedUniform] = useState<string | null>(null);

  const theme = project.theme || DEFAULT_THEME_CONFIG();
  const bgShaderIdx = project.backgrounds.findIndex((b) => b.type === 'shader');

  const currentSlot = useMemo(() => {
    if (slot === 'aurora') {
      const bg = bgShaderIdx >= 0 ? project.backgrounds[bgShaderIdx] : undefined;
      return {
        title: 'Shader de Fondo AGSL (Aurora / GPU)',
        filename: bg?.shaderFile || 'shaders/aurora.agsl',
        code: bg?.shaderCode || DEFAULT_AURORA_AGSL,
        requiresContentShader: false,
        defaultCode: DEFAULT_AURORA_AGSL,
        compatNote: 'Android 13+ Skia nativo · Android 10–12 GLES 3.0 · Sin uniform shader',
      };
    }
    if (slot === 'crtCover') {
      return {
        title: 'Theme Cover Shader AGSL (RetroCRT)',
        filename: theme.coverShaderFile || 'shaders/crt_cover.agsl',
        code: theme.coverShaderCode || DEFAULT_CRT_COVER_AGSL,
        requiresContentShader: false,
        defaultCode: DEFAULT_CRT_COVER_AGSL,
        compatNote: 'Efecto fósforo/scanline independiente sobre portada (theme.coverShader · sin uniform shader)',
      };
    }
    if (slot === 'crtScreen') {
      return {
        title: 'Filtro de Pantalla Completa AGSL',
        filename: theme.screenShaderFile || 'shaders/crt_screen.agsl',
        code: theme.screenShaderCode || DEFAULT_CRT_SCREEN_AGSL,
        requiresContentShader: true,
        defaultCode: DEFAULT_CRT_SCREEN_AGSL,
        compatNote: 'Capa de pantalla completa en Android 13+ (requiere uniform shader content)',
      };
    }
    if (slot === 'crtBoot') {
      return {
        title: 'Shader de Arranque AGSL (boot.agsl)',
        filename: theme.startup?.shaderFile || 'shaders/boot.agsl',
        code: theme.startup?.shaderCode || DEFAULT_CRT_BOOT_AGSL,
        requiresContentShader: false,
        defaultCode: DEFAULT_CRT_BOOT_AGSL,
        compatNote: 'Mismo shader editado en la pestaña Arranque (theme.startup.shader)',
      };
    }
    return {
      title: 'Shader de Cristal AGSL (glass.agsl)',
      filename: project.glass.shaderFile || 'shaders/glass.agsl',
      code: project.glass.shaderCode,
      requiresContentShader: true,
      defaultCode: DEFAULT_LIQUID_GLASS_AGSL,
      compatNote: 'Android 13+ (Skia nativo) y Android 10–12 (Transpilador GLES 3.0 + Dual-Kawase)',
    };
  }, [slot, bgShaderIdx, project.backgrounds, project.glass.shaderCode, project.glass.shaderFile, theme]);

  const updateCurrentCode = (nextCode: string, label: string) => {
    if (slot === 'glass') {
      onChangeProject({ glass: { ...project.glass, shaderCode: nextCode } }, label);
      return;
    }
    if (slot === 'aurora') {
      if (bgShaderIdx >= 0) {
        const nextBgs = project.backgrounds.map((b, i) =>
          i === bgShaderIdx ? { ...b, shaderCode: nextCode, shaderFile: b.shaderFile || 'shaders/aurora.agsl' } : b
        );
        onChangeProject({ backgrounds: nextBgs }, label);
      }
      return;
    }
    if (slot === 'crtCover') {
      onChangeProject(
        { theme: { ...theme, coverShaderFile: theme.coverShaderFile || 'shaders/crt_cover.agsl', coverShaderCode: nextCode } },
        label
      );
      return;
    }
    if (slot === 'crtScreen') {
      onChangeProject(
        { theme: { ...theme, screenShaderFile: theme.screenShaderFile || 'shaders/crt_screen.agsl', screenShaderCode: nextCode } },
        label
      );
      return;
    }
    onChangeProject(
      {
        theme: {
          ...theme,
          startup: {
            enabled: theme.startup?.enabled ?? true,
            power: theme.startup?.power ?? 900,
            typeSpeed: theme.startup?.typeSpeed ?? 28,
            hold: theme.startup?.hold ?? 700,
            cursor: theme.startup?.cursor ?? true,
            lines: theme.startup?.lines ?? ['MOCHY 128K', '(C)2026 MOCHY MUSIC', '', 'Ready'],
            shaderFile: theme.startup?.shaderFile || 'shaders/boot.agsl',
            shaderCode: nextCode,
          },
        },
      },
      label
    );
  };

  const updateGlassUniform = (key: string, val: number, label: string) => {
    onChangeProject(
      {
        glass: {
          ...project.glass,
          uniforms: { ...project.glass.uniforms, [key]: val },
        },
      },
      label
    );
  };

  const allowedGlassUniforms = useMemo(
    () => [
      ...Object.keys(project.glass.uniforms || {}),
      'tintAlpha',
      'bevel',
      'strength',
      'spread',
      'saturation',
      'rimAlpha',
      'sheen',
    ],
    [project.glass.uniforms]
  );

  const issues = useMemo(
    () =>
      validateAgslShader(currentSlot.code, currentSlot.filename, {
        requiresContentShader: currentSlot.requiresContentShader,
        allowedUniforms: slot === 'glass' ? allowedGlassUniforms : undefined,
      }),
    [currentSlot.code, currentSlot.filename, currentSlot.requiresContentShader, slot, allowedGlassUniforms]
  );

  const errorCount = issues.filter((i) => i.severity === 'error').length;
  const errorLines = useMemo(() => {
    const nums: number[] = [];
    for (const iss of issues) {
      const m = iss.message.match(/L[ií]nea\s+(\d+)/i);
      if (m) nums.push(Number(m[1]));
    }
    return nums;
  }, [issues]);

  const rimAlphaVal = project.glass.uniforms.rimAlpha ?? 0.55;
  const sheenVal = project.glass.uniforms.sheen ?? 0.45;
  const bevelVal = project.glass.uniforms.bevel ?? 18;

  return (
    <div className="flex-1 overflow-y-auto bg-[var(--studio-bg)] p-3 sm:p-6">
      <div className="max-w-6xl mx-auto space-y-4">
        {/* Shader Selector */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-[var(--studio-deep)] border border-[var(--studio-hairline)] p-1.5 rounded-[8px] text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'glass', label: 'glass.agsl (Lente)' },
                { id: 'aurora', label: 'aurora.agsl (Fondo)' },
                { id: 'crtCover', label: 'crt_cover.agsl' },
                { id: 'crtScreen', label: 'crt_screen.agsl' },
                { id: 'crtBoot', label: 'boot.agsl (Arranque)' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSlot(item.id)}
                className={`px-2.5 sm:px-3 py-1.5 rounded-[6px] font-mono text-[11px] transition-colors whitespace-nowrap ${
                  slot === item.id
                    ? 'bg-[var(--studio-accent)] text-white font-semibold'
                    : 'text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-raised)]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <span className="px-2 text-[11px] text-[var(--studio-text-muted)] hidden sm:inline">
            Usa los presets y deslizadores a la derecha sin necesidad de programar
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6">
          {/* Left: AGSL Code Editor */}
          <div className="lg:col-span-7 bg-[var(--studio-card)] border border-[var(--studio-hairline)] rounded-[8px] flex flex-col overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--studio-hairline)] bg-[var(--studio-deep)] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-[var(--studio-text)]">{currentSlot.title}</h2>
                <p className="text-[11px] text-[var(--studio-text-muted)]">{currentSlot.compatNote}</p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                {slot === 'glass' && (
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] text-[var(--studio-text-secondary)] font-medium">Glass</span>
                    <IncludeModuleToggle
                      compact
                      checked={project.glass.enabled}
                      onChange={(enabled) => {
                        onChangeProject(
                          {
                            glass: { ...project.glass, enabled },
                            ...(!enabled && project.look.bottomBar === 'MODULE'
                              ? { look: { ...project.look, bottomBar: 'FROSTED' } }
                              : {}),
                          },
                          'Activar glass shader'
                        );
                      }}
                      checkedLabel="Activo"
                      uncheckedLabel="Desactivado"
                    />
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => updateCurrentCode(currentSlot.defaultCode, `Restaurar ${currentSlot.filename}`)}
                  className="flex items-center gap-1 px-2 py-1 rounded-[6px] bg-[var(--studio-bg)] hover:bg-[var(--studio-hover)] border border-[var(--studio-hairline)] text-xs text-[var(--studio-text-muted)]"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Restaurar
                </button>
              </div>
            </div>

            {slot === 'aurora' && bgShaderIdx < 0 && (
              <div className="px-4 py-2 bg-[#383324] border-b border-[#594E2C] text-[11px] text-amber-800 dark:text-amber-200 flex items-center justify-between gap-2">
                <span>El fondo actual no tiene una capa de tipo "Shader AGSL".</span>
                <button
                  type="button"
                  onClick={() =>
                    onChangeProject(
                      {
                        backgrounds: [
                          {
                            id: `bg-${Date.now()}`,
                            type: 'shader',
                            shaderFile: 'shaders/aurora.agsl',
                            shaderCode: DEFAULT_AURORA_AGSL,
                            opacity: 1,
                          },
                          ...project.backgrounds.slice(0, 3),
                        ],
                      },
                      'Añadir capa de fondo Shader'
                    )
                  }
                  className="px-2.5 py-1 rounded-[6px] bg-[var(--studio-accent)] hover:bg-[var(--studio-accent)] text-white font-semibold shrink-0"
                >
                  Añadir al Fondo
                </button>
              </div>
            )}

            {slot !== 'glass' && (
              <div className="px-4 py-2 bg-[var(--studio-bg)] border-b border-[var(--studio-hairline)] flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="text-[var(--studio-text-muted)] mr-1">Efectos AGSL:</span>
                {COMMUNITY_AGSL_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    title={preset.description}
                    onClick={() => updateCurrentCode(preset.code, `Shader ${preset.label}`)}
                    className="px-2 py-0.5 rounded-[6px] bg-[var(--studio-card)] hover:bg-[var(--studio-raised)] border border-[var(--studio-hairline)] text-[var(--studio-text)] transition-colors"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            )}

            <AgslCodeEditor
              value={currentSlot.code}
              onChange={(nextCode) => updateCurrentCode(nextCode, 'Editar código AGSL')}
              filename={currentSlot.filename}
              ariaLabel={`Editor de código ${currentSlot.filename}`}
              errorLines={errorLines}
              className="flex-1 rounded-none border-0"
            />

            {/* AGSL Compatibility Footer (100% client-side) */}
            <div className="px-4 py-2.5 border-t border-[var(--studio-hairline)] bg-[var(--studio-deep)] space-y-1.5 text-xs">
              <div className="flex items-center justify-between gap-3">
                {issues.length === 0 ? (
                  <div className="flex items-center gap-2 text-emerald-400">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>
                      {`Compatibilidad AGSL (Mochy) · ${new Blob([currentSlot.code]).size} bytes / 64 KB`}
                    </span>
                  </div>
                ) : (
                  <div className={`flex items-center gap-2 font-medium ${errorCount > 0 ? 'text-rose-400' : 'text-amber-400'}`}>
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>
                      {errorCount > 0
                        ? `${errorCount} error(es) de sintaxis AGSL y ${issues.length - errorCount} aviso(s)`
                        : `${issues.length} aviso(s) de compatibilidad AGSL`}
                    </span>
                  </div>
                )}
                <span className="text-[11px] font-mono text-[var(--studio-text-muted)] shrink-0">{currentSlot.filename}</span>
              </div>

              {issues.length > 0 && (
                <div className="space-y-1 max-h-28 overflow-y-auto pt-1 border-t border-[#282828]">
                  {issues.map((iss, idx) => (
                    <div
                      key={`${iss.code}-${idx}`}
                      className={`text-[11px] leading-snug ${
                        iss.severity === 'error' ? 'text-rose-700 dark:text-rose-300' : 'text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      • {iss.message}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right: Uniforms, Presets, Preview & Android 7-9 Fallback */}
          <div className="lg:col-span-5 space-y-4 sm:space-y-5">
            {/* Live Glass Lens Simulation Card + Visual Controls */}
            <div className="bg-[var(--studio-card)] border border-[var(--studio-hairline)] rounded-[8px] p-3.5 sm:p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[var(--studio-text)]" title="Clave oficial: glass">Cristal y refracción</h3>
                <span className="text-[10px] font-mono text-[var(--studio-text-muted)]">
                  {project.glass.enabled ? 'Activo' : 'Desactivado'}
                </span>
              </div>

              {/* 1-Click Glass Presets */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--studio-text-muted)]">
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="w-3 h-3 text-[var(--studio-text-muted)]" />
                    <span>Estilos rápidos de cristal (1 clic):</span>
                  </span>
                  <span className="text-[10px] text-[var(--studio-text-muted)]">Barra + MiniPlayer</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {GLASS_PRESETS.map((preset) => {
                    const isActive =
                      project.glass.enabled &&
                      Math.abs(project.glass.blur - preset.blur) < 0.01 &&
                      Math.abs((project.glass.uniforms.bevel ?? -1) - preset.uniforms.bevel) < 0.01 &&
                      Math.abs((project.glass.uniforms.tintAlpha ?? -1) - preset.uniforms.tintAlpha) < 0.01;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() =>
                          onChangeProject(
                            {
                              glass: {
                                ...project.glass,
                                enabled: true,
                                blur: preset.blur,
                                margin: preset.margin,
                                shadow: preset.shadow,
                                outline: preset.outline,
                                fallbackTint: preset.fallbackTint,
                                fallbackRim: preset.fallbackRim,
                                uniforms: { ...project.glass.uniforms, ...preset.uniforms },
                              },
                              look: { ...project.look, bottomBar: 'MODULE' },
                            },
                            `Preset Glass: ${preset.label}`
                          )
                        }
                        className={`px-2.5 py-1.5 rounded-[6px] border text-[11px] text-left font-medium transition-colors ${
                          isActive
                            ? 'bg-[#21364A] border-[var(--studio-accent)] text-white'
                            : 'bg-[var(--studio-bg)] hover:bg-[var(--studio-hover)] border-[var(--studio-hairline)] text-[var(--studio-text)]'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Interactive Simulated Lens Preview (MiniPlayer + Barra de Navegación) */}
              {(() => {
                const isGlassActive = project.glass.enabled;
                const glassSurfaceStyle: React.CSSProperties = isGlassActive
                  ? {
                      backdropFilter: `blur(${project.glass.blur * 1.9}px) saturate(${
                        project.glass.uniforms.saturation ?? 1.35
                      })`,
                      backgroundColor: `rgba(18, 20, 30, ${project.glass.uniforms.tintAlpha ?? 0.42})`,
                      boxShadow: [
                        project.glass.shadow ? '0 12px 26px rgba(0,0,0,0.45)' : '',
                        `inset 0 1px ${Math.round(4 + bevelVal * 0.45)}px rgba(255,255,255,${(rimAlphaVal * 0.65).toFixed(2)})`,
                      ]
                        .filter(Boolean)
                        .join(', '),
                      border: project.glass.outline
                        ? `1px solid rgba(255,255,255,${Math.max(0.15, rimAlphaVal * 0.55).toFixed(2)})`
                        : undefined,
                    }
                  : {
                      backdropFilter: 'blur(14px)',
                      backgroundColor: 'rgba(18, 20, 28, 0.72)',
                      boxShadow: '0 8px 20px rgba(0,0,0,0.35)',
                      border: '1px solid rgba(255,255,255,0.16)',
                    };

                const navCorner = Math.min(32, Math.max(8, project.bar.corner ?? 28));
                const thumbCorner = Math.min(18, Math.round((project.look.thumbnailCornerRadius ?? 22) * 0.55));
                const activeMini = project.mini?.enabled ?? false;
                const activeNav = project.bar.enabled ?? true;
                const trackTitle = simTrack?.title || 'Velvet Dusk';
                const trackArtist = simTrack?.artist || 'Midnight Echoes';

                return (
                  <div className="space-y-1.5">
                    <div
                      className="rounded-[8px] relative overflow-hidden flex flex-col justify-end gap-2.5 p-3.5 border border-[var(--studio-hairline)]"
                      style={{
                        background: `linear-gradient(135deg, ${simTrack?.coverColors?.[0] || '#1e1b4b'}, ${
                          project.look.accentColor || '#38BDF8'
                        }, ${simTrack?.coverColors?.[1] || '#0f172a'})`,
                      }}
                    >
                      {simTrack?.coverDataUrl && (
                        <div
                          className="absolute inset-0 opacity-35 scale-110 pointer-events-none"
                          style={{
                            backgroundImage: `url(${simTrack.coverDataUrl})`,
                            backgroundSize: 'cover',
                            backgroundPosition: 'center',
                            filter: 'blur(20px)',
                          }}
                        />
                      )}

                      {/* MiniPlayer Glass Pill */}
                      <div className="relative space-y-1">
                        <div className="flex items-center justify-between px-1 text-[9px] font-mono text-white/75">
                          <span className="flex items-center gap-1">
                            <Disc3 className="w-2.5 h-2.5" />
                            <span>MiniPlayer (mini · 64 dp)</span>
                          </span>
                          {!activeMini && (
                            <span className="text-amber-700 dark:text-amber-300/90">Excluido del ZIP</span>
                          )}
                        </div>
                        <div
                          className={`w-full h-12 flex items-center gap-2.5 px-2.5 relative overflow-hidden transition-opacity ${
                            activeMini ? 'opacity-100' : 'opacity-65'
                          }`}
                          style={{
                            borderRadius: `${Math.max(12, Math.min(28, navCorner))}px`,
                            ...glassSurfaceStyle,
                          }}
                        >
                          {isGlassActive && (
                            <div
                              className="pointer-events-none absolute inset-0"
                              style={{
                                background: `linear-gradient(115deg, rgba(255,255,255,${(sheenVal * 0.35).toFixed(2)}) 0%, transparent 45%)`,
                              }}
                            />
                          )}
                          <div
                            className="relative w-8 h-8 shrink-0 overflow-hidden border border-[var(--studio-hairline)] bg-black/30"
                            style={{ borderRadius: `${thumbCorner}px` }}
                          >
                            {simTrack?.coverDataUrl ? (
                              <img src={simTrack.coverDataUrl} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <div
                                className="w-full h-full"
                                style={{
                                  background: `linear-gradient(135deg, ${project.look.accentColor}, #1e293b)`,
                                }}
                              />
                            )}
                          </div>
                          <div className="relative min-w-0 flex-1 leading-tight">
                            <div className="text-[11px] font-semibold text-white truncate">{trackTitle}</div>
                            <div className="text-[10px] text-white/70 truncate">{trackArtist}</div>
                          </div>
                          <div className="relative flex items-center gap-1.5 text-white shrink-0">
                            <span className="w-6 h-6 rounded-full bg-[var(--studio-raised)] flex items-center justify-center">
                              <Play className="w-3 h-3 fill-current ml-0.5" />
                            </span>
                            <SkipForward className="w-3.5 h-3.5 text-white/85" />
                          </div>
                        </div>
                      </div>

                      {/* Navigation Bar Glass Pill */}
                      <div className="relative space-y-1">
                        <div className="flex items-center justify-between px-1 text-[9px] font-mono text-white/75">
                          <span>Barra de Navegación (bar)</span>
                          {!activeNav && (
                            <span className="text-amber-700 dark:text-amber-300/90">Barra oculta</span>
                          )}
                        </div>
                        <div
                          className={`w-full h-11 flex items-center justify-around px-4 relative overflow-hidden transition-opacity ${
                            activeNav ? 'opacity-100' : 'opacity-60'
                          }`}
                          style={{
                            borderRadius: `${navCorner}px`,
                            ...glassSurfaceStyle,
                          }}
                        >
                          {isGlassActive && (
                            <div
                              className="pointer-events-none absolute inset-0"
                              style={{
                                background: `linear-gradient(115deg, rgba(255,255,255,${(sheenVal * 0.35).toFixed(2)}) 0%, transparent 45%)`,
                              }}
                            />
                          )}
                          <span className="relative text-[11px] font-semibold text-white">Home</span>
                          <span className="relative text-[11px] font-medium text-white/70">Search</span>
                          <span className="relative text-[11px] font-medium text-white/70">Library</span>
                          <span className="relative text-[11px] font-medium text-white/70">Settings</span>
                        </div>
                      </div>
                    </div>
                    <p className="text-[10px] text-[var(--studio-text-muted)] leading-snug">
                      En Mochy, <span className="font-mono text-[var(--studio-text-secondary)]">glass.agsl</span> controla tanto la{' '}
                      <strong className="text-[var(--studio-text)]">Barra inferior</strong> como la cápsula del{' '}
                      <strong className="text-[var(--studio-text)]">MiniPlayer</strong>.
                    </p>
                  </div>
                );
              })()}

              {/* Base Geometry + Toggles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
                <RangeNumberInput
                  label="Pre-blur"
                  manifestKey="blur"
                  value={project.glass.blur}
                  min={0}
                  max={40}
                  step={0.5}
                  unit="dp"
                  defaultValue={14}
                  showMetaHint
                  showSlider
                  compact
                  onChange={(v) => onChangeProject({ glass: { ...project.glass, blur: v } }, 'Blur de glass')}
                />
                <RangeNumberInput
                  label="Margen lectura"
                  manifestKey="margin"
                  value={project.glass.margin}
                  min={0}
                  max={64}
                  step={1}
                  unit="dp"
                  defaultValue={20}
                  showMetaHint
                  showSlider
                  compact
                  onChange={(v) => onChangeProject({ glass: { ...project.glass, margin: v } }, 'Margen glass')}
                />
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--studio-text-secondary)] pt-1 border-t border-[var(--studio-hairline)]">
                <label className="flex items-center gap-1.5 cursor-pointer" title="Clave oficial: glass.shadow">
                  <input
                    type="checkbox"
                    checked={project.glass.shadow}
                    onChange={(e) =>
                      onChangeProject({ glass: { ...project.glass, shadow: e.target.checked } }, 'Sombra glass')
                    }
                  />
                  <span>Sombra</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer" title="Clave oficial: glass.outline">
                  <input
                    type="checkbox"
                    checked={project.glass.outline}
                    onChange={(e) =>
                      onChangeProject({ glass: { ...project.glass, outline: e.target.checked } }, 'Borde glass')
                    }
                  />
                  <span>Contorno</span>
                </label>
              </div>

              {/* Uniforms Grid */}
              <div className="space-y-2.5 pt-2 border-t border-[var(--studio-hairline)]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-[var(--studio-text-muted)]" title="Clave oficial: glass.uniforms">
                    Parámetros del lente
                  </span>
                  <span className="text-[10px] text-[var(--studio-text-muted)]">
                    Bisel y refracción en dp
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
                  <RangeNumberInput
                    label="Tinte"
                    manifestKey="tintAlpha"
                    value={project.glass.uniforms.tintAlpha ?? 0.42}
                    min={0}
                    max={0.95}
                    step={0.02}
                    defaultValue={0.42}
                    showMetaHint
                    showSlider
                    compact
                    onChange={(v) => updateGlassUniform('tintAlpha', v, 'tintAlpha')}
                  />
                  <RangeNumberInput
                    label="Saturación"
                    manifestKey="saturation"
                    value={project.glass.uniforms.saturation ?? 1.35}
                    min={0.5}
                    max={2.2}
                    step={0.05}
                    unit="×"
                    defaultValue={1.35}
                    showMetaHint
                    showSlider
                    compact
                    onChange={(v) => updateGlassUniform('saturation', v, 'saturation')}
                  />
                  <RangeNumberInput
                    label="Refracción"
                    manifestKey="strength"
                    value={project.glass.uniforms.strength ?? 14}
                    min={0}
                    max={40}
                    step={1}
                    unit="dp"
                    defaultValue={14}
                    showMetaHint
                    warningText={
                      (project.glass.uniforms.strength ?? 14) > 0 &&
                      (project.glass.uniforms.strength ?? 14) < 4
                        ? 'En dp (preset: 14 dp); < 4 dp casi no refracta.'
                        : undefined
                    }
                    showSlider
                    compact
                    onChange={(v) => updateGlassUniform('strength', v, 'strength')}
                  />
                  <RangeNumberInput
                    label="Bisel"
                    manifestKey="bevel"
                    value={project.glass.uniforms.bevel ?? 18}
                    min={0}
                    max={40}
                    step={1}
                    unit="dp"
                    defaultValue={18}
                    showMetaHint
                    warningText={
                      (project.glass.uniforms.bevel ?? 18) > 0 &&
                      (project.glass.uniforms.bevel ?? 18) < 4
                        ? 'En dp (preset: 18 dp); < 4 dp deja el borde plano.'
                        : undefined
                    }
                    showSlider
                    compact
                    onChange={(v) => updateGlassUniform('bevel', v, 'bevel')}
                  />
                  <RangeNumberInput
                    label="Dispersión"
                    manifestKey="spread"
                    value={project.glass.uniforms.spread ?? 0.35}
                    min={0}
                    max={1}
                    step={0.02}
                    defaultValue={0.35}
                    showMetaHint
                    showSlider
                    compact
                    onChange={(v) => updateGlassUniform('spread', v, 'spread')}
                  />
                  <RangeNumberInput
                    label="Brillo borde"
                    manifestKey="rimAlpha"
                    value={project.glass.uniforms.rimAlpha ?? 0.55}
                    min={0}
                    max={1}
                    step={0.02}
                    defaultValue={0.55}
                    showMetaHint
                    showSlider
                    compact
                    onChange={(v) => updateGlassUniform('rimAlpha', v, 'rimAlpha')}
                  />
                  <RangeNumberInput
                    label="Reflejo"
                    manifestKey="sheen"
                    value={project.glass.uniforms.sheen ?? 0.45}
                    min={0}
                    max={1}
                    step={0.02}
                    defaultValue={0.45}
                    showMetaHint
                    showSlider
                    compact
                    onChange={(v) => updateGlassUniform('sheen', v, 'sheen')}
                  />
                </div>
              </div>
            </div>

            {/* Android 7-9 Static Fallback */}
            <CollapsibleSection
              title="Respaldo Android 7–9"
              summary="Colores estáticos sin shader"
              tooltip="Clave oficial: glass.fallback"
              className="text-xs"
            >
              <p className="text-[11px] text-[var(--studio-text-secondary)]">
                En Android 7–9 sin shader AGSL/GLES, Mochy usa estos colores estáticos con borde limpio.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <ColorField
                  label="Tinte"
                  manifestKey="glass.fallback.tint"
                  value={project.glass.fallbackTint}
                  fallback="#CC12141E"
                  allowAlpha
                  compact
                  stacked
                  onChange={(next) =>
                    onChangeProject({ glass: { ...project.glass, fallbackTint: next } }, 'Fallback tint')
                  }
                />
                <ColorField
                  label="Borde"
                  manifestKey="glass.fallback.rim"
                  value={project.glass.fallbackRim}
                  fallback="#48FFFFFF"
                  allowAlpha
                  compact
                  stacked
                  onChange={(next) =>
                    onChangeProject({ glass: { ...project.glass, fallbackRim: next } }, 'Fallback rim')
                  }
                />
              </div>
            </CollapsibleSection>

            {/* Official Mochy AGSL Uniforms Reference */}
            <CollapsibleSection
              title="Referencia de uniforms AGSL"
              summary={copiedUniform ? `Copiado: ${copiedUniform}` : 'Clic para copiar'}
              tooltip="Uniforms oficiales soportados por Mochy en runtime AGSL"
              className="text-xs"
            >
              <p className="text-[11px] text-[var(--studio-text-secondary)] leading-relaxed">
                Evita sintaxis GLSL/Shadertoy (<span className="font-mono text-[#dc2626] dark:text-[#e5484d]">iResolution</span>,{' '}
                <span className="font-mono text-[#dc2626] dark:text-[#e5484d]">iTime</span>,{' '}
                <span className="font-mono text-[#dc2626] dark:text-[#e5484d]">gl_FragCoord</span>,{' '}
                <span className="font-mono text-[#dc2626] dark:text-[#e5484d]">vec2/3/4</span>). Usa{' '}
                <span className="font-mono text-[var(--studio-text-muted)]">float2/3/4</span>,{' '}
                <span className="font-mono text-[var(--studio-text-muted)]">half4</span> y estos uniforms de runtime:
              </p>
              <div className="flex flex-wrap gap-1">
                {MOCHY_OFFICIAL_AGSL_UNIFORMS.map((u) => {
                  const isCopied = copiedUniform === u;
                  return (
                    <button
                      key={u}
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(u);
                        setCopiedUniform(u);
                        setTimeout(() => setCopiedUniform((cur) => (cur === u ? null : cur)), 1400);
                      }}
                      title={`Copiar ${u}`}
                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[6px] border font-mono text-[10px] transition-colors ${
                        isCopied
                          ? 'bg-[var(--studio-accent)] border-[#4A9DF8] text-white'
                          : 'bg-[var(--studio-bg)] hover:bg-[var(--studio-hover)] border-[var(--studio-hairline)] text-[var(--studio-text)]'
                      }`}
                    >
                      {isCopied && <Check className="w-2.5 h-2.5" />}
                      {u}
                    </button>
                  );
                })}
              </div>
            </CollapsibleSection>
          </div>
        </div>
      </div>
    </div>
  );
};

