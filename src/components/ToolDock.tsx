import React, { useEffect, useRef, useState } from 'react';
import {
  AudioLines,
  Blend,
  ChevronLeft,
  Disc3,
  Hand,
  Heart,
  History,
  ImagePlus,
  Info,
  LayoutTemplate,
  ListMusic,
  MessageSquareQuote,
  MoreVertical,
  MousePointer2,
  PaintBucket,
  Pipette,
  Play,
  PlusCircle,
  RectangleHorizontal,
  Repeat,
  Search,
  Shuffle,
  SkipBack,
  SkipForward,
  Square,
  Type,
  User,
} from 'lucide-react';
import { ToolId } from '../types/mochy';
import { mochyHexToCss } from '../utils/colorUtils';
import {
  CanvasViewKind,
  getBlockTypeDisabledReasonForView,
  getToolDisabledReasonForView,
} from '../utils/mochySanitizer';
import { StudioColorPickerModal } from './StudioColorPickerModal';

export type QuickButtonAction =
  | 'playPause'
  | 'previous'
  | 'next'
  | 'like'
  | 'shuffle'
  | 'repeat'
  | 'lyrics'
  | 'queue'
  | 'history'
  | 'back'
  | 'songDetails'
  | 'otherMenu'
  | 'artist';

interface ToolDockProps {
  activeTool: ToolId;
  onSelectTool: (tool: ToolId) => void;
  viewKind?: CanvasViewKind;
  foregroundColor: string;
  backgroundColor?: string;
  onChangeColor: (color: string) => void;
  onChangeBackgroundColor?: (color: string) => void;
  onSwapColors?: () => void;
  onResetColors?: () => void;
  onApplyColorToSelection?: (color?: string) => void;
  hasSelection?: boolean;
  onUploadImage?: (file: File) => void;
  onAddQuickButton?: (action: QuickButtonAction) => void;
  variant?: 'dock' | 'sheet';
  onPicked?: () => void;
}

const QUICK_BUTTONS: {
  action: QuickButtonAction;
  label: string;
  badge: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { action: 'playPause', label: 'Botón Play / Pausa', badge: 'playPause', icon: Play },
  { action: 'previous', label: 'Botón Anterior', badge: 'previous', icon: SkipBack },
  { action: 'next', label: 'Botón Siguiente', badge: 'next', icon: SkipForward },
  { action: 'like', label: 'Botón Me Gusta', badge: 'like', icon: Heart },
  { action: 'shuffle', label: 'Botón Aleatorio', badge: 'shuffle', icon: Shuffle },
  { action: 'repeat', label: 'Botón Repetir', badge: 'repeat', icon: Repeat },
  { action: 'lyrics', label: 'Botón Abrir Letras', badge: 'lyrics', icon: MessageSquareQuote },
  { action: 'queue', label: 'Botón Abrir Cola', badge: 'queue', icon: ListMusic },
  { action: 'history', label: 'Botón Historial / Ant. escuchada', badge: 'history', icon: History },
  { action: 'back', label: 'Botón Atrás / Cerrar', badge: 'back', icon: ChevronLeft },
  { action: 'songDetails', label: 'Botón Info Canción', badge: 'songDetails', icon: Info },
  { action: 'otherMenu', label: 'Botón Más Opciones', badge: 'otherMenu', icon: MoreVertical },
  { action: 'artist', label: 'Botón Píldora Artista', badge: 'artist', icon: User },
];

const TOOLS: {
  id: ToolId;
  label: string;
  shortcut: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'move', label: 'Selección y Mover', shortcut: 'V', icon: MousePointer2 },
  { id: 'hand', label: 'Mano (desplazar lienzo · mantén Espacio)', shortcut: 'H', icon: Hand },
  { id: 'zoom', label: 'Zoom', shortcut: 'Z', icon: Search },
  { id: 'eyedropper', label: 'Cuentagotas', shortcut: 'I', icon: Pipette },
  { id: 'cover', label: 'Portada de Álbum', shortcut: 'C', icon: Disc3 },
  { id: 'box', label: 'Panel / Tarjeta Glass', shortcut: 'U', icon: LayoutTemplate },
  { id: 'shape', label: 'Forma Geométrica', shortcut: 'S', icon: Square },
  { id: 'text', label: 'Texto / Token Mochy', shortcut: 'T', icon: Type },
  { id: 'button', label: 'Botón Interactivo', shortcut: 'K', icon: RectangleHorizontal },
  { id: 'visualizer', label: 'Espectro de Audio', shortcut: 'A', icon: AudioLines },
  { id: 'blur', label: 'Desenfoque Progresivo', shortcut: 'B', icon: Blend },
];

export const ToolDock: React.FC<ToolDockProps> = ({
  activeTool,
  onSelectTool,
  viewKind = 'player',
  foregroundColor,
  backgroundColor = '#000000',
  onChangeColor,
  onChangeBackgroundColor,
  onSwapColors,
  onResetColors,
  onApplyColorToSelection,
  hasSelection = false,
  onUploadImage,
  onAddQuickButton,
  variant = 'dock',
  onPicked,
}) => {
  const [pickerTarget, setPickerTarget] = useState<'fg' | 'bg' | null>(null);
  const [quickBtnMenuOpen, setQuickBtnMenuOpen] = useState(false);
  const quickMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!quickBtnMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (quickMenuRef.current && !quickMenuRef.current.contains(e.target as Node)) {
        setQuickBtnMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setQuickBtnMenuOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [quickBtnMenuOpen]);

  const rawButtonBlocked = getBlockTypeDisabledReasonForView('button', viewKind);
  const rawImageBlocked = getBlockTypeDisabledReasonForView('raster', viewKind);
  const isSubPage = viewKind === 'lyricsPage' || viewKind === 'queuePage';
  const buttonBlockedReason = rawButtonBlocked && isSubPage ? 'No disponible en esta página' : rawButtonBlocked;
  const imageBlockedReason = rawImageBlocked && isSubPage ? 'No disponible en esta página' : rawImageBlocked;

  const checkerboardStyle: React.CSSProperties = {
    backgroundImage:
      'linear-gradient(45deg, #4A4A4A 25%, transparent 25%), linear-gradient(-45deg, #4A4A4A 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #4A4A4A 75%), linear-gradient(-45deg, transparent 75%, #4A4A4A 75%)',
    backgroundSize: '6px 6px',
    backgroundPosition: '0 0, 0 3px, 3px -3px, -3px 0',
    backgroundColor: '#2B2B2B',
  };

  if (variant === 'sheet') {
    const cleanShortLabel = (raw: string) => raw.split(' (')[0];
    return (
      <div className="p-3 space-y-4 select-none">
        {/* Main Mochy creation & navigation tools */}
        <div>
          <div className="text-[11px] font-semibold text-[var(--studio-text-secondary)] mb-2">
            Herramientas
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {TOOLS.map((tool) => {
              const Icon = tool.icon;
              const active = activeTool === tool.id;
              const rawDisabledReason = getToolDisabledReasonForView(tool.id, viewKind);
              const disabledReason =
                rawDisabledReason && isSubPage ? 'No disponible en esta página' : rawDisabledReason;
              const isDisabled = Boolean(disabledReason);
              return (
                <button
                  key={tool.id}
                  type="button"
                  disabled={isDisabled}
                  onClick={() => {
                    if (!isDisabled) {
                      onSelectTool(tool.id);
                      onPicked?.();
                    }
                  }}
                  title={disabledReason || tool.label}
                  className={`min-h-[58px] px-2 py-2 rounded-lg border flex flex-col items-center justify-center gap-1.5 text-center transition-colors ${
                    isDisabled
                      ? 'bg-[var(--studio-bg)] border-[var(--studio-hairline-strong)] text-[#666666] opacity-45 cursor-not-allowed'
                      : active
                      ? 'bg-[var(--studio-accent)] border-[#2680eb] text-white'
                      : 'bg-[var(--studio-bg)] border-[var(--studio-hairline)] text-[var(--studio-text)] active:bg-[var(--studio-raised)]'
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <span className="text-[11px] font-medium leading-tight truncate max-w-full">
                    {cleanShortLabel(tool.label)}
                  </span>
                </button>
              );
            })}

            {onUploadImage && (
              <label
                className={`min-h-[58px] px-2 py-2 rounded-lg border flex flex-col items-center justify-center gap-1.5 text-center transition-colors ${
                  imageBlockedReason
                    ? 'bg-[var(--studio-bg)] border-[var(--studio-hairline-strong)] text-[#666666] opacity-45 pointer-events-none'
                    : 'bg-[var(--studio-bg)] border-[#3F6B54] text-[#8DE0B2] active:bg-[#3A4D43] cursor-pointer'
                }`}
              >
                <ImagePlus className="w-5 h-5 shrink-0" />
                <span className="text-[11px] font-medium leading-tight truncate max-w-full">
                  Subir imagen
                </span>
                <input
                  type="file"
                  disabled={Boolean(imageBlockedReason)}
                  accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml,.svg"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      onUploadImage(f);
                      onPicked?.();
                    }
                    e.target.value = '';
                  }}
                />
              </label>
            )}
          </div>
        </div>

        {/* Quick Mochy Buttons */}
        {onAddQuickButton && (
          <div>
            <div className="text-[11px] font-semibold text-[var(--studio-text-secondary)] mb-2">
              Botón individual (button)
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {QUICK_BUTTONS.map((btn) => {
                const QIcon = btn.icon;
                return (
                  <button
                    key={btn.action}
                    type="button"
                    disabled={Boolean(buttonBlockedReason)}
                    onClick={() => {
                      if (!buttonBlockedReason) {
                        onAddQuickButton(btn.action);
                        onPicked?.();
                      }
                    }}
                    className={`min-h-[44px] px-2.5 py-2 rounded-lg border flex items-center gap-2 text-left transition-colors ${
                      buttonBlockedReason
                        ? 'bg-[var(--studio-bg)] border-[var(--studio-hairline-strong)] text-[#666666] opacity-45 cursor-not-allowed'
                        : 'bg-[var(--studio-bg)] border-[var(--studio-hairline)] text-[var(--studio-text)] active:bg-[var(--studio-raised)]'
                    }`}
                  >
                    <span className="w-7 h-7 rounded-md bg-[var(--studio-deep)] border border-[var(--studio-hairline)] flex items-center justify-center shrink-0 text-[#9BC4F5]">
                      <QIcon className="w-3.5 h-3.5" />
                    </span>
                    <span className="text-[11px] font-medium truncate">
                      {btn.label.replace(/^Botón\s+/, '')}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Foreground & Background Color Controls */}
        <div className="pt-2 border-t border-[var(--studio-hairline)]">
          <div className="text-[11px] font-semibold text-[var(--studio-text-secondary)] mb-2">
            Colores rápidos
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setPickerTarget('fg')}
              className="min-h-[44px] px-3 rounded-lg bg-[var(--studio-bg)] border border-[var(--studio-hairline)] flex items-center gap-2 text-xs text-[var(--studio-text)] active:bg-[var(--studio-raised)]"
            >
              <span
                className="w-5 h-5 rounded border border-white/40 overflow-hidden shrink-0"
                style={checkerboardStyle}
              >
                <span
                  className="block w-full h-full"
                  style={{ backgroundColor: mochyHexToCss(foregroundColor, foregroundColor) }}
                />
              </span>
              <span>Frontal</span>
            </button>
            <button
              type="button"
              onClick={() => setPickerTarget('bg')}
              className="min-h-[44px] px-3 rounded-lg bg-[var(--studio-bg)] border border-[var(--studio-hairline)] flex items-center gap-2 text-xs text-[var(--studio-text)] active:bg-[var(--studio-raised)]"
            >
              <span
                className="w-5 h-5 rounded border border-white/30 overflow-hidden shrink-0"
                style={checkerboardStyle}
              >
                <span
                  className="block w-full h-full"
                  style={{ backgroundColor: mochyHexToCss(backgroundColor, backgroundColor) }}
                />
              </span>
              <span>Fondo</span>
            </button>
            {onApplyColorToSelection && (
              <button
                type="button"
                disabled={!hasSelection}
                onClick={() => {
                  onApplyColorToSelection();
                  onPicked?.();
                }}
                className="min-h-[44px] px-3 rounded-lg bg-[var(--studio-bg)] border border-[var(--studio-hairline)] flex items-center gap-1.5 text-xs text-[var(--studio-text)] active:bg-[var(--studio-raised)] disabled:opacity-35"
              >
                <PaintBucket className="w-4 h-4" />
                <span>Aplicar</span>
              </button>
            )}
          </div>
        </div>

        <StudioColorPickerModal
          open={pickerTarget !== null}
          title={pickerTarget === 'bg' ? 'Selector de color de fondo' : 'Selector de color frontal'}
          value={pickerTarget === 'bg' ? backgroundColor : foregroundColor}
          fallback={pickerTarget === 'bg' ? '#000000' : '#FFFFFF'}
          allowAlpha
          onPreview={(next) => {
            if (pickerTarget === 'bg') {
              onChangeBackgroundColor?.(next);
            } else {
              onChangeColor(next);
            }
          }}
          onConfirm={(next) => {
            if (pickerTarget === 'bg') {
              onChangeBackgroundColor?.(next);
            } else {
              onChangeColor(next);
              if (hasSelection && onApplyColorToSelection) {
                onApplyColorToSelection(next);
              }
            }
          }}
          onClose={() => setPickerTarget(null)}
        />
      </div>
    );
  }

  return (
    <aside
      aria-label="Herramientas de diseño Mochy"
      className="w-full h-11 md:w-12 md:h-auto shrink-0 bg-[var(--studio-card)] border-b md:border-b-0 md:border-r border-[var(--studio-hairline)] flex flex-row md:flex-col items-center px-1.5 md:px-0 py-0 md:py-2 gap-1 select-none z-20 overflow-x-auto md:overflow-x-visible overflow-y-hidden md:overflow-y-auto no-scrollbar studio-scroll-area"
    >
      {TOOLS.map((tool, idx) => {
        const Icon = tool.icon;
        const active = activeTool === tool.id;
        const rawDisabledReason = getToolDisabledReasonForView(tool.id, viewKind);
        const disabledReason =
          rawDisabledReason && (viewKind === 'lyricsPage' || viewKind === 'queuePage')
            ? 'No disponible en esta página'
            : rawDisabledReason;
        const isDisabled = Boolean(disabledReason);
        const showDividerAfter = idx === 3;

        return (
          <React.Fragment key={tool.id}>
            <button
              type="button"
              disabled={isDisabled}
              onClick={() => {
                if (!isDisabled) onSelectTool(tool.id);
              }}
              title={disabledReason || `${tool.label} (${tool.shortcut})`}
              aria-label={disabledReason || `${tool.label} (${tool.shortcut})`}
              className={`relative group w-8 h-8 shrink-0 rounded-[8px] flex items-center justify-center transition-colors ${
                isDisabled
                  ? 'text-[var(--studio-text-muted)] opacity-40 cursor-not-allowed'
                  : active
                  ? 'bg-[var(--studio-accent)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
                  : 'text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] hover:bg-[#3E3E3E]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="hidden [@media(hover:hover)]:md:flex items-center gap-1.5 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute left-11 top-1/2 -translate-y-1/2 px-2.5 py-1.5 rounded-[8px] bg-[var(--studio-card)] border border-[var(--studio-hairline-strong)] text-[12px] font-medium text-[var(--studio-text)] whitespace-nowrap shadow-[0_8px_24px_rgba(0,0,0,0.45)] z-50 max-w-xs truncate">
                {disabledReason ? (
                  <span className="text-[#e5a93c]">{disabledReason}</span>
                ) : (
                  <>
                    <span>{tool.label}</span>
                    <kbd className="px-1.5 py-0.5 rounded-[4px] bg-[var(--studio-raised)] border border-[var(--studio-hairline)] text-[var(--studio-text-secondary)] font-mono text-[10px]">
                      {tool.shortcut}
                    </kbd>
                  </>
                )}
              </span>
            </button>

            {showDividerAfter && (
              <div className="w-px h-5 mx-0.5 md:w-5 md:h-px md:mx-0 md:my-1 bg-[var(--studio-hairline)] shrink-0" />
            )}
          </React.Fragment>
        );
      })}

      {/* Quick individual Mochy buttons popover */}
      {onAddQuickButton && (
        <div className="relative shrink-0" ref={quickMenuRef}>
          <button
            type="button"
            disabled={Boolean(buttonBlockedReason)}
            onClick={() => {
              if (!buttonBlockedReason) setQuickBtnMenuOpen((o) => !o);
            }}
            title={buttonBlockedReason || 'Añadir botón individual Mochy'}
            aria-label={buttonBlockedReason || 'Añadir botón individual Mochy'}
            className={`relative group w-8 h-8 shrink-0 rounded-[8px] flex items-center justify-center transition-colors ${
              buttonBlockedReason
                ? 'text-[var(--studio-text-muted)] opacity-40 cursor-not-allowed'
                : quickBtnMenuOpen
                ? 'bg-[var(--studio-raised)] text-[var(--studio-text)] ring-1 ring-[#ededed]/[0.14]'
                : 'text-[var(--studio-text-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-card)]'
            }`}
          >
            <PlusCircle className="w-4 h-4" />
            <span className="hidden [@media(hover:hover)]:md:block pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute left-11 top-1/2 -translate-y-1/2 px-2.5 py-1.5 rounded-[8px] bg-[var(--studio-card)] border border-[var(--studio-hairline-strong)] text-[12px] font-medium text-[var(--studio-text)] whitespace-nowrap shadow-[0_8px_24px_rgba(0,0,0,0.45)] z-50">
              Botón individual (button)
            </span>
          </button>

          {quickBtnMenuOpen && (
            <div className="fixed left-12 bottom-16 md:bottom-auto md:top-auto w-60 max-h-[65dvh] overflow-y-auto studio-scroll-area bg-[var(--studio-card)] border border-[var(--studio-hairline-strong)] rounded-[6px] shadow-[0_16px_40px_rgba(0,0,0,0.5)] p-1 z-50">
              <div className="px-2.5 py-1.5 text-[11px] font-medium text-[var(--studio-text-muted)] border-b border-[var(--studio-hairline)] mb-1">
                Botón individual (button)
              </div>
              {QUICK_BUTTONS.map((btn) => {
                const QIcon = btn.icon;
                return (
                  <button
                    key={btn.action}
                    type="button"
                    onClick={() => {
                      onAddQuickButton(btn.action);
                      setQuickBtnMenuOpen(false);
                    }}
                    title={btn.label}
                    className="w-full px-2 py-1.5 rounded-[8px] text-left text-[12px] flex items-center justify-between gap-2 hover:bg-[var(--studio-raised)] text-[var(--studio-text)] transition-colors"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span className="w-6 h-6 rounded-[6px] bg-[var(--studio-raised)] border border-[var(--studio-hairline)] flex items-center justify-center shrink-0 text-[var(--studio-text-secondary)]">
                        <QIcon className="w-3.5 h-3.5" />
                      </span>
                      <span className="truncate">{btn.label}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {onUploadImage && (
        <label
          title={imageBlockedReason || 'Subir imagen'}
          aria-label="Subir imagen"
          className={`relative group w-8 h-8 shrink-0 rounded-[8px] flex items-center justify-center transition-colors ${
            imageBlockedReason
              ? 'text-[var(--studio-text-muted)] opacity-40 cursor-not-allowed pointer-events-none'
              : 'text-[var(--studio-text-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-card)] cursor-pointer'
          }`}
        >
          <ImagePlus className="w-4 h-4" />
          <input
            type="file"
            disabled={Boolean(imageBlockedReason)}
            accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml,.svg"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onUploadImage(f);
              e.target.value = '';
            }}
          />
          <span className="hidden [@media(hover:hover)]:md:block pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute left-11 top-1/2 -translate-y-1/2 px-2.5 py-1.5 rounded-[8px] bg-[var(--studio-card)] border border-[var(--studio-hairline-strong)] text-[12px] font-medium text-[var(--studio-text)] whitespace-nowrap shadow-[0_8px_24px_rgba(0,0,0,0.45)] z-50">
            {imageBlockedReason || 'Subir imagen'}
          </span>
        </label>
      )}

      <div className="w-px h-5 mx-0.5 md:w-5 md:h-px md:mx-0 md:my-1 bg-[var(--studio-hairline)] shrink-0" />

      {/* Overlapping Foreground / Background Swatches + Swap (X) + Reset (D) */}
      <div className="ml-auto md:ml-0 md:mt-auto pl-1.5 md:pl-0 md:pt-2 border-l md:border-l-0 md:border-t border-[var(--studio-hairline)] flex flex-row md:flex-col items-center gap-1.5 shrink-0">
        <div className="relative w-8 h-8">
          {/* Background Swatch (bottom-right, behind) */}
          <button
            type="button"
            onClick={() => setPickerTarget('bg')}
            title={`Color de fondo (${backgroundColor}) · Clic para cambiar (Ctrl+Retroceso rellena)`}
            aria-label="Color de fondo"
            className="absolute right-0 bottom-0 w-5 h-5 rounded-[4px] border border-[var(--studio-hairline-strong)] hover:border-[var(--studio-text)] cursor-pointer overflow-hidden z-10"
            style={checkerboardStyle}
          >
            <span
              className="absolute inset-0 block"
              style={{ backgroundColor: mochyHexToCss(backgroundColor, backgroundColor) }}
            />
          </button>

          {/* Foreground Swatch (top-left, in front) */}
          <button
            type="button"
            onClick={() => setPickerTarget('fg')}
            title={`Color frontal (${foregroundColor}) · Clic para cambiar y pintar (Alt+Retroceso rellena)`}
            aria-label="Color frontal"
            className="absolute left-0 top-0 w-5 h-5 rounded-[4px] border border-[var(--studio-hairline-strong)] hover:border-[var(--studio-text)] cursor-pointer overflow-hidden z-20 ring-1 ring-[var(--studio-deep)]"
            style={checkerboardStyle}
          >
            <span
              className="absolute inset-0 block"
              style={{ backgroundColor: mochyHexToCss(foregroundColor, foregroundColor) }}
            />
          </button>

          {/* Swap Foreground/Background (X) - top right */}
          <button
            type="button"
            onClick={() => {
              if (onSwapColors) {
                onSwapColors();
              } else {
                const prevFg = foregroundColor;
                onChangeColor(backgroundColor);
                onChangeBackgroundColor?.(prevFg);
              }
            }}
            title="Intercambiar color frontal y de fondo (X)"
            aria-label="Intercambiar colores frontal y fondo (X)"
            className="absolute -right-0.5 -top-0.5 w-3.5 h-3.5 flex items-center justify-center text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] rounded-[4px] hover:bg-[var(--studio-raised)] z-30"
          >
            <svg viewBox="0 0 12 12" className="w-2.5 h-2.5" fill="none" stroke="currentColor" strokeWidth="1.2">
              <path d="M2.5 3.5 H8.5 V9" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M4.2 2 L2.2 3.5 L4.2 5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M7 7.3 L8.5 9.3 L10 7.3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>

          {/* Reset Default Colors B/W (D) - bottom left */}
          <button
            type="button"
            onClick={() => {
              if (onResetColors) {
                onResetColors();
              } else {
                onChangeColor('#FFFFFF');
                onChangeBackgroundColor?.('#000000');
              }
            }}
            title="Restablecer colores frontal blanco y fondo negro (D)"
            aria-label="Restablecer colores por defecto (D)"
            className="absolute -left-0.5 -bottom-0.5 w-3.5 h-3.5 flex items-center justify-center rounded-[4px] hover:bg-[var(--studio-raised)] z-30"
          >
            <span className="relative w-2.5 h-2.5 block">
              <span className="absolute right-0 bottom-0 w-1.5 h-1.5 bg-[#000000] border border-[#85858b]" />
              <span className="absolute left-0 top-0 w-1.5 h-1.5 bg-[#FFFFFF] border border-[#141415]" />
            </span>
          </button>
        </div>

        {onApplyColorToSelection && (
          <button
            type="button"
            disabled={!hasSelection}
            onClick={() => onApplyColorToSelection()}
            title="Pintar la capa seleccionada con color frontal (Alt+Retroceso)"
            className="w-8 h-6 rounded-[6px] flex items-center justify-center bg-[var(--studio-card)] border border-[var(--studio-hairline)] hover:bg-[var(--studio-raised)] text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] disabled:opacity-30 transition-colors"
          >
            <PaintBucket className="w-3 h-3" />
          </button>
        )}
      </div>

      <StudioColorPickerModal
        open={pickerTarget !== null}
        title={pickerTarget === 'bg' ? 'Selector de color de fondo' : 'Selector de color frontal'}
        value={pickerTarget === 'bg' ? backgroundColor : foregroundColor}
        fallback={pickerTarget === 'bg' ? '#000000' : '#FFFFFF'}
        allowAlpha
        onPreview={(next) => {
          if (pickerTarget === 'bg') {
            onChangeBackgroundColor?.(next);
          } else {
            onChangeColor(next);
          }
        }}
        onConfirm={(next) => {
          if (pickerTarget === 'bg') {
            onChangeBackgroundColor?.(next);
          } else {
            onChangeColor(next);
            if (hasSelection && onApplyColorToSelection) {
              onApplyColorToSelection(next);
            }
          }
        }}
        onClose={() => setPickerTarget(null)}
      />
    </aside>
  );
};
