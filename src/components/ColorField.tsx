import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, SlidersHorizontal } from 'lucide-react';
import { mochyHexToCss, parseMochyColor } from '../utils/colorUtils';
import { StudioColorPickerModal } from './StudioColorPickerModal';

interface ColorFieldProps {
  label: string;
  value: string | undefined;
  onChange: (next: string) => void;
  fallback?: string;
  allowAlpha?: boolean;
  allowTokens?: boolean;
  allowNone?: boolean;
  compact?: boolean;
  stacked?: boolean;
  manifestKey?: string;
}

const QUICK_SWATCHES = [
  '#FFFFFF',
  '#000000',
  '#FF5FD2',
  '#38BDF8',
  '#A855F7',
  '#7ADFA0',
  '#F59E0B',
  '#EF4444',
];

const MOCHY_TOKENS = [
  { id: 'ink', label: 'ink', preview: '#FFFFFF' },
  { id: 'inkSoft', label: 'inkSoft', preview: 'rgba(255,255,255,0.65)' },
  { id: 'accent', label: 'accent', preview: '#38BDF8' },
  { id: 'played', label: 'played', preview: '#FF5FD2' },
  { id: 'remaining', label: 'remaining', preview: '#A855F7' },
  { id: 'cover', label: 'cover', preview: '#64748B' },
  { id: 'chip', label: 'chip', preview: 'rgba(255,255,255,0.18)' },
];

export const ColorField: React.FC<ColorFieldProps> = ({
  label,
  value,
  onChange,
  fallback = '#FFFFFF',
  allowAlpha = true,
  allowTokens = false,
  allowNone = false,
  compact = false,
  stacked = false,
  manifestKey,
}) => {
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [popoverPos, setPopoverPos] = useState<{ left: number; top: number }>({
    left: 0,
    top: 0,
  });

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const updatePopoverPosition = useCallback(() => {
    const anchor = triggerRef.current || containerRef.current;
    if (!anchor) return;
    const rect = anchor.getBoundingClientRect();
    const popW = 232;
    const popH = popoverRef.current?.offsetHeight || (allowTokens ? 210 : 135);
    const margin = 8;

    let left = rect.right - popW;
    if (left < margin) left = margin;
    if (left + popW > window.innerWidth - margin) {
      left = Math.max(margin, window.innerWidth - popW - margin);
    }

    const spaceBelow = window.innerHeight - rect.bottom - margin;
    const spaceAbove = rect.top - margin;
    let top = rect.bottom + 6;
    if (spaceBelow < popH && spaceAbove > spaceBelow) {
      top = Math.max(margin, rect.top - popH - 6);
    } else if (top + popH > window.innerHeight - margin) {
      top = Math.max(margin, window.innerHeight - popH - margin);
    }

    setPopoverPos({ left: Math.round(left), top: Math.round(top) });
  }, [allowTokens]);

  useLayoutEffect(() => {
    if (!popoverOpen) return;
    updatePopoverPosition();
  }, [popoverOpen, updatePopoverPosition]);

  useEffect(() => {
    if (!popoverOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      const inContainer = containerRef.current?.contains(target);
      const inPopover = popoverRef.current?.contains(target);
      if (!inContainer && !inPopover) {
        setPopoverOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPopoverOpen(false);
    };
    const handleReposition = () => updatePopoverPosition();
    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [popoverOpen, updatePopoverPosition]);

  const parsed = parseMochyColor(value, fallback);
  const trimmedVal = value?.trim() || '';
  const displayCss = trimmedVal.startsWith('$')
    ? mochyHexToCss(trimmedVal, fallback)
    : parsed.isToken
    ? trimmedVal === 'accent'
      ? '#38BDF8'
      : trimmedVal === 'inkSoft'
      ? 'rgba(255,255,255,0.65)'
      : trimmedVal === 'chip'
      ? 'rgba(255,255,255,0.16)'
      : trimmedVal === 'played'
      ? '#FF5FD2'
      : trimmedVal === 'remaining'
      ? '#A855F7'
      : trimmedVal === 'cover'
      ? '#64748B'
      : '#FFFFFF'
    : mochyHexToCss(value || fallback, fallback);

  const parenMatch = label.match(/\s*\(([^)]+)\)\s*$/);
  const extractedKey = manifestKey || parenMatch?.[1];
  const cleanLabel = label.replace(/\s*\([^)]+\)\s*$/, '').trim();
  const fieldTooltip = extractedKey
    ? `${cleanLabel} (${extractedKey})`
    : cleanLabel;
  const shouldStack = stacked && Boolean(cleanLabel);

  return (
    <div
      ref={containerRef}
      title={fieldTooltip || undefined}
      className={
        shouldStack
          ? 'relative flex flex-col gap-1 min-w-0 w-full'
          : 'relative flex items-center justify-between gap-2 min-w-0'
      }
    >
      {cleanLabel && (
        <span
          className={`text-[11px] text-[var(--studio-text-secondary)] ${
            shouldStack ? 'leading-tight' : 'truncate'
          }`}
          title={fieldTooltip}
        >
          {cleanLabel}
        </span>
      )}
      <div className={`flex items-center gap-1 ${shouldStack ? 'w-full' : 'shrink-0'}`}>
        {/* Swatch button -> opens Studio Color Picker directly */}
        <button
          type="button"
          onClick={() => {
            setPopoverOpen(false);
            setModalOpen(true);
          }}
          title={`Abrir selector de color (${fieldTooltip || label})`}
          className={`relative ${
            compact ? 'w-6 h-[22px]' : 'w-7 h-6'
          } rounded-[6px] border border-[#585858] hover:border-[#6BA8FF] overflow-hidden cursor-pointer shrink-0 shadow-inner transition-colors`}
          style={{
            backgroundImage:
              'linear-gradient(45deg, #3A3A3A 25%, transparent 25%), linear-gradient(-45deg, #3A3A3A 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #3A3A3A 75%), linear-gradient(-45deg, transparent 75%, #3A3A3A 75%)',
            backgroundSize: '8px 8px',
            backgroundPosition: '0 0, 0 4px, 4px -4px, -4px 0',
            backgroundColor: '#262626',
          }}
        >
          <span className="absolute inset-0 block" style={{ backgroundColor: displayCss }} />
        </button>

        {/* Editable Hex / Token / $key|#fallback Input */}
        <input
          type="text"
          value={value ?? ''}
          placeholder={allowTokens ? `${fallback} / token` : fallback}
          onChange={(e) => onChange(e.target.value)}
          className={`${
            shouldStack
              ? 'flex-1 min-w-0'
              : compact
              ? 'w-[74px]'
              : 'w-[86px]'
          } h-6 bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] px-1.5 text-[11px] font-mono text-[var(--studio-text)] focus:border-[var(--studio-accent)] focus:outline-none`}
        />

        {/* Quick swatches & Mochy tokens dropdown trigger */}
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setPopoverOpen((v) => !v)}
          title="Paleta rápida, tokens Mochy y selector"
          aria-label={`Opciones rápidas de color (${label})`}
          className={`h-6 px-1 rounded-[6px] border flex items-center justify-center transition-colors ${
            popoverOpen
              ? 'bg-[#4E4E4E] border-[#6BA8FF] text-white'
              : 'bg-[var(--studio-bg)] border-[var(--studio-hairline)] hover:bg-[var(--studio-hover)] text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)]'
          }`}
        >
          <ChevronDown className="w-3 h-3" />
        </button>

        {allowNone && (
          <button
            type="button"
            onClick={() => onChange('#00000000')}
            title="Sin color / Transparente"
            className="h-6 px-1.5 rounded-[6px] bg-[var(--studio-bg)] hover:bg-[var(--studio-raised)] border border-[var(--studio-hairline)] text-[10px] text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)]"
          >
            Sin
          </button>
        )}
      </div>

      {/* Unclipped Portal Popover */}
      {popoverOpen &&
        createPortal(
          <div
            ref={popoverRef}
            style={{ left: popoverPos.left, top: popoverPos.top }}
            onMouseDown={(e) => e.stopPropagation()}
            className="fixed z-[190] w-[232px] rounded-[8px] bg-[var(--studio-card)] border border-[var(--studio-hairline)] shadow-[0_14px_34px_rgba(0,0,0,0.65)] p-2.5 space-y-2.5 text-[11px]"
          >
            <button
              type="button"
              onClick={() => {
                setPopoverOpen(false);
                setModalOpen(true);
              }}
              className="w-full flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-[6px] bg-[var(--studio-accent)] hover:bg-[var(--studio-accent-hover)] text-[11px] font-medium text-white shadow-sm"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Abrir selector de color…</span>
            </button>

            <div className="space-y-1">
              <div className="text-[10px] font-medium text-[var(--studio-text-muted)]">
                Paleta rápida
              </div>
              <div className="grid grid-cols-8 gap-1">
                {QUICK_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    title={hex}
                    onClick={() => {
                      onChange(hex);
                      setPopoverOpen(false);
                    }}
                    className={`w-5 h-5 rounded-[6px] border transition-transform hover:scale-110 ${
                      trimmedVal.toUpperCase() === hex
                        ? 'border-[#2680eb] ring-1 ring-[#5CA8FF]'
                        : 'border-[var(--studio-hairline)]'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>

            {allowTokens && (
              <div className="space-y-1">
                <div className="text-[10px] font-medium text-[var(--studio-text-muted)]">
                  Tokens dinámicos Mochy
                </div>
                <div className="flex flex-wrap gap-1">
                  {MOCHY_TOKENS.map((tok) => (
                    <button
                      key={tok.id}
                      type="button"
                      onClick={() => {
                        onChange(tok.id);
                        setPopoverOpen(false);
                      }}
                      className={`flex items-center gap-1 px-1.5 py-0.5 rounded-[6px] border text-[10px] font-mono ${
                        trimmedVal === tok.id
                          ? 'bg-[var(--studio-raised)] border-[#2680eb]/60 text-[var(--studio-text)]'
                          : 'bg-[var(--studio-bg)] border-[var(--studio-hairline)] text-[var(--studio-text)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-raised)]'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-[1px] border border-[var(--studio-hairline-strong)]"
                        style={{ backgroundColor: tok.preview }}
                      />
                      {tok.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {allowNone && (
              <div className="pt-1.5 border-t border-[var(--studio-hairline)]">
                <button
                  type="button"
                  onClick={() => {
                    onChange('#00000000');
                    setPopoverOpen(false);
                  }}
                  className="w-full px-2 py-1 rounded-[6px] bg-[var(--studio-bg)] hover:bg-[var(--studio-raised)] border border-[var(--studio-hairline)] text-[10px] text-[var(--studio-text)]"
                >
                  Sin color / Transparente
                </button>
              </div>
            )}
          </div>,
          document.body
        )}

      <StudioColorPickerModal
        open={modalOpen}
        title={`Selector de color · ${label}`}
        value={value}
        fallback={fallback}
        allowAlpha={allowAlpha}
        allowTokens={allowTokens}
        allowNone={allowNone}
        onPreview={(nextColor) => onChange(nextColor)}
        onConfirm={(nextColor) => onChange(nextColor)}
        onClose={() => setModalOpen(false)}
      />
    </div>
  );
};

