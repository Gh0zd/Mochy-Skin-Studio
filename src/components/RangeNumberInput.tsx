import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';

export interface RangeNumberInputProps {
  label?: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  defaultValue?: number | string;
  allowZero?: boolean;
  showMetaHint?: boolean;
  showSlider?: boolean;
  showSteppers?: boolean;
  onChange: (validValue: number) => void;
  onValidityChange?: (isValid: boolean, error?: string) => void;
  disabled?: boolean;
  disabledTooltip?: string;
  manifestKey?: string;
  compact?: boolean;
  stacked?: boolean;
  placeholder?: string;
  warningText?: string;
  className?: string;
  inputWidthClass?: string;
}

export const RangeNumberInput: React.FC<RangeNumberInputProps> = ({
  label,
  value,
  min,
  max,
  step = 1,
  unit,
  defaultValue,
  allowZero = false,
  showMetaHint = false,
  showSlider = false,
  showSteppers = false,
  onChange,
  onValidityChange,
  disabled = false,
  disabledTooltip,
  manifestKey,
  compact = false,
  stacked = false,
  placeholder,
  warningText,
  className = '',
  inputWidthClass,
}) => {
  const formatNum = (n: number) => {
    if (!Number.isFinite(n)) return '0';
    const rounded = Math.round(n * 1000) / 1000;
    return String(rounded);
  };

  const [draft, setDraft] = useState<string>(() => formatNum(value));
  const [focused, setFocused] = useState(false);
  const [scrubbing, setScrubbing] = useState(false);
  const scrubRef = useRef<{ startX: number; startVal: number } | null>(null);

  useEffect(() => {
    if (!focused) {
      setDraft(formatNum(value));
    }
  }, [value, focused]);

  const trimmed = draft.trim();
  const parsed =
    trimmed === '' || trimmed === '-' || trimmed === '.' || trimmed === '-.' ? NaN : Number(trimmed);
  const isNumberValid = trimmed !== '' && Number.isFinite(parsed);
  const inRange = isNumberValid && ((allowZero && parsed === 0) || (parsed >= min && parsed <= max));
  const isValid = isNumberValid && inRange;

  const rangeLabel = allowZero && min > 0 ? `0 o ${min}–${max}` : `${min}–${max}`;

  let errorMsg: string | undefined;
  if (!isNumberValid) {
    errorMsg = `Número requerido (${rangeLabel}${unit ? ` ${unit}` : ''})`;
  } else if (!inRange) {
    errorMsg =
      allowZero && min > 0
        ? `Debe ser 0 o ${min}–${max}${unit ? ` ${unit}` : ''}`
        : `Mín ${min}${unit ? ` ${unit}` : ''} · Máx ${max}${unit ? ` ${unit}` : ''}`;
  }

  useEffect(() => {
    onValidityChange?.(isValid, errorMsg);
  }, [isValid, errorMsg, onValidityChange]);

  const isAllowedValue = (num: number) =>
    Number.isFinite(num) && ((allowZero && num === 0) || (num >= min && num <= max));

  const clampAndSnap = (raw: number, customStep = step) => {
    if (!Number.isFinite(raw)) return value;
    if (allowZero && min > 0 && raw < min / 2) return 0;
    const clamped = Math.max(min, Math.min(max, raw));
    const snapped = Math.round(clamped / customStep) * customStep;
    const clean = Math.round(snapped * 1000) / 1000;
    if (allowZero && clean === 0) return 0;
    return Math.max(min, Math.min(max, clean));
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextText = e.target.value;
    setDraft(nextText);

    const t = nextText.trim();
    if (t === '' || t === '-' || t === '.' || t === '-.') return;
    const num = Number(t);
    if (isAllowedValue(num)) {
      onChange(num);
    }
  };

  const applyStepDelta = (dir: -1 | 1, mult = 1) => {
    if (disabled) return;
    const base = Number.isFinite(parsed) ? parsed : value;
    let next: number;
    if (allowZero && min > 0 && base === 0 && dir === 1) {
      next = min;
    } else if (allowZero && min > 0 && base <= min && dir === -1) {
      next = 0;
    } else {
      next = clampAndSnap(base + dir * step * mult);
    }
    setDraft(formatNum(next));
    if (isAllowedValue(next)) {
      onChange(next);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      applyStepDelta(e.key === 'ArrowUp' ? 1 : -1, e.shiftKey ? 10 : 1);
    }
  };

  const handleLabelPointerDown = (e: React.PointerEvent<HTMLSpanElement>) => {
    if (disabled || e.button !== 0) return;
    e.preventDefault();
    const startVal = Number.isFinite(value) ? value : 0;
    scrubRef.current = { startX: e.clientX, startVal };
    setScrubbing(true);

    const span = max - min;
    const pxPerStep =
      step < 1 ? 6 : span <= 40 ? 4 : span <= 200 ? 2.5 : 1.5;

    const onMove = (ev: PointerEvent) => {
      if (!scrubRef.current) return;
      const dx = ev.clientX - scrubRef.current.startX;
      const mult = ev.shiftKey ? 5 : ev.altKey ? 0.25 : 1;
      const stepsMoved = Math.round((dx / pxPerStep) * mult);
      const raw = scrubRef.current.startVal + stepsMoved * step;
      const next = clampAndSnap(raw);
      setDraft(formatNum(next));
      if (isAllowedValue(next)) {
        onChange(next);
      }
    };

    const onUp = () => {
      scrubRef.current = null;
      setScrubbing(false);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const numericDefault =
    defaultValue !== undefined && defaultValue !== '' && Number.isFinite(Number(defaultValue))
      ? Number(defaultValue)
      : undefined;
  const canReset =
    !disabled &&
    numericDefault !== undefined &&
    isAllowedValue(numericDefault) &&
    Math.abs(value - numericDefault) > 0.0001;

  const widthClass =
    inputWidthClass || (showSteppers ? 'w-12 text-center' : compact ? 'w-14' : 'w-16');
  const isToolbarCompact = compact && !showSlider && !stacked;

  const titleHint = [
    manifestKey ? `Clave: ${manifestKey}` : null,
    `Rango: ${rangeLabel}${unit ? ` ${unit}` : ''}`,
    defaultValue !== undefined ? `Por defecto: ${defaultValue}${unit ? ` ${unit}` : ''}` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const sliderMin = allowZero && min > 0 ? 0 : min;
  const sliderVal = Number.isFinite(value) ? Math.max(sliderMin, Math.min(max, value)) : sliderMin;

  const wrapperTitle = disabled && disabledTooltip ? disabledTooltip : titleHint;
  const cleanLabel = label ? label.replace(/\s*\([a-zA-Z0-9_.:-]+\)\s*$/, '').trim() : label;
  const labelTooltip = disabled
    ? disabledTooltip || cleanLabel || ''
    : `${cleanLabel || ''}${manifestKey ? ` (${manifestKey})` : ''} — Arrastra horizontalmente para ajustar (${rangeLabel}${unit ? ` ${unit}` : ''})`;

  return (
    <div
      className={`flex flex-col gap-1 ${
        isToolbarCompact ? 'w-auto shrink-0' : 'min-w-0 w-full'
      } ${disabled ? 'opacity-55' : ''} ${className}`}
      title={wrapperTitle}
    >
      <div
        className={
          stacked
            ? 'flex flex-col gap-1 min-w-0 w-full'
            : 'flex items-center justify-between gap-1.5 min-w-0'
        }
      >
        {stacked ? (
          <div className="flex items-center justify-between gap-1 min-w-0">
            {cleanLabel && (
              <span
                onPointerDown={handleLabelPointerDown}
                title={labelTooltip}
                className={`text-[11px] min-w-0 flex-1 whitespace-nowrap truncate select-none transition-colors ${
                  disabled
                    ? 'text-[var(--studio-text-muted)] cursor-not-allowed'
                    : scrubbing
                    ? 'text-[var(--studio-text-muted)] cursor-ew-resize'
                    : 'text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] cursor-ew-resize'
                }`}
              >
                {cleanLabel}
              </span>
            )}
            {canReset && (
              <button
                type="button"
                onClick={() => {
                  setDraft(formatNum(numericDefault));
                  onChange(numericDefault);
                }}
                title={`Restablecer a ${numericDefault}${unit ? ` ${unit}` : ''}`}
                className="p-0.5 rounded-[6px] text-[var(--studio-text-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-raised)] transition-colors shrink-0"
              >
                <RotateCcw className="w-2.5 h-2.5" />
              </button>
            )}
          </div>
        ) : (
          cleanLabel && (
            <span
              onPointerDown={handleLabelPointerDown}
              title={labelTooltip}
              className={`text-[11px] select-none transition-colors ${
                isToolbarCompact ? 'whitespace-nowrap shrink-0' : 'min-w-0 flex-1 truncate'
              } ${
                disabled
                  ? 'text-[var(--studio-text-muted)] cursor-not-allowed'
                  : scrubbing
                  ? 'text-[var(--studio-text-muted)] cursor-ew-resize'
                  : 'text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] cursor-ew-resize'
              }`}
            >
              {cleanLabel}
            </span>
          )
        )}
        <div className={stacked ? 'flex items-center w-full' : 'flex items-center gap-1 shrink-0'}>
          {!stacked && canReset && (
            <button
              type="button"
              onClick={() => {
                setDraft(formatNum(numericDefault));
                onChange(numericDefault);
              }}
              title={`Restablecer a ${numericDefault}${unit ? ` ${unit}` : ''}`}
              className="p-0.5 rounded-[6px] text-[var(--studio-text-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-raised)] transition-colors"
            >
              <RotateCcw className="w-2.5 h-2.5" />
            </button>
          )}
          <div
            className={`flex items-center rounded-[4px] border overflow-hidden transition-colors ${
              stacked ? 'w-full' : ''
            } ${
              !isValid
                ? 'bg-red-950/40 border-red-500 text-red-200'
                : warningText
                ? 'bg-amber-950/30 border-amber-500/70 text-amber-100'
                : 'bg-[#242424] border-[#464646] focus-within:border-[#2680EB] max-md:min-h-[38px] text-[#EAEAEA]'
            }`}
          >
            {showSteppers && (
              <button
                type="button"
                disabled={disabled}
                onClick={(e) => applyStepDelta(-1, e.shiftKey ? 10 : 1)}
                title={`Disminuir (${step}${unit ? ` ${unit}` : ''})`}
                className={`${
                  stacked
                    ? 'px-2.5 py-1.5 max-md:px-3.5 max-md:min-h-[38px] text-[13px] max-md:text-[15px]'
                    : 'px-1.5 py-0.5 text-[11px]'
                } leading-none bg-[#323232] hover:bg-[#444444] border-r border-[#3E3E3E] text-[#BDBDBD] hover:text-[#EAEAEA] disabled:opacity-30 select-none shrink-0 transition-colors`}
              >
                −
              </button>
            )}
            <input
              type="text"
              inputMode="decimal"
              disabled={disabled}
              value={draft}
              placeholder={placeholder ?? `${min}..${max}`}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              onChange={handleChange}
              onKeyDown={handleKeyDown}
              aria-invalid={!isValid}
              className={`${
                stacked ? 'flex-1 min-w-0 w-full text-center text-[11.5px] max-md:text-[13px]' : widthClass
              } bg-transparent px-1.5 py-0.5 font-mono tabular-nums focus:outline-none disabled:opacity-50`}
            />
            {unit && (
              <span className="pr-1.5 text-[10px] font-mono text-[#9A9A9A] select-none whitespace-nowrap shrink-0">
                {unit}
              </span>
            )}
            {showSteppers && (
              <button
                type="button"
                disabled={disabled}
                onClick={(e) => applyStepDelta(1, e.shiftKey ? 10 : 1)}
                title={`Aumentar (${step}${unit ? ` ${unit}` : ''})`}
                className={`${
                  stacked
                    ? 'px-2.5 py-1.5 max-md:px-3.5 max-md:min-h-[38px] text-[13px] max-md:text-[15px]'
                    : 'px-1.5 py-0.5 text-[11px]'
                } leading-none bg-[#323232] hover:bg-[#444444] border-l border-[#3E3E3E] text-[#BDBDBD] hover:text-[#EAEAEA] disabled:opacity-30 select-none shrink-0 transition-colors`}
              >
                +
              </button>
            )}
          </div>
        </div>
      </div>

      {showSlider && (
        <input
          type="range"
          disabled={disabled}
          min={sliderMin}
          max={max}
          step={step}
          value={sliderVal}
          onChange={(e) => {
            const raw = Number(e.target.value);
            const next = allowZero && min > 0 && raw < min ? 0 : raw;
            setDraft(formatNum(next));
            onChange(next);
          }}
          className="studio-slider w-full h-2.5 disabled:opacity-40"
        />
      )}

      {!isValid && errorMsg && (
        <div className="text-[10px] font-mono text-red-400 text-right leading-tight">
          {errorMsg}
        </div>
      )}
      {isValid && warningText && (
        <div className="text-[10px] text-amber-400 text-right leading-tight">
          {warningText}
        </div>
      )}
      {isValid && !warningText && showMetaHint && (
        <div className="text-[9px] font-mono text-[var(--studio-text-muted)] text-right leading-tight">
          {allowZero && min > 0 ? `0 | ${min}` : min}–{max}
          {unit ? ` ${unit}` : ''}
          {defaultValue !== undefined ? ` · def ${defaultValue}` : ''}
        </div>
      )}
    </div>
  );
};
