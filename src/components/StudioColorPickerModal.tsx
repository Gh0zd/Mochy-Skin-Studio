import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Pipette, X } from 'lucide-react';
import {
  extractSettingVarInfo,
  formatMochyColor,
  hex6ToRgb,
  hsbToRgb,
  mochyHexToCss,
  MOCHY_COLOR_TOKENS,
  parseMochyColor,
  rgbToCmyk,
  rgbToHex6,
  rgbToHsb,
} from '../utils/colorUtils';

interface StudioColorPickerModalProps {
  open: boolean;
  title?: string;
  value: string | undefined;
  fallback?: string;
  allowAlpha?: boolean;
  allowTokens?: boolean;
  allowNone?: boolean;
  onPreview?: (nextColor: string) => void;
  onConfirm: (nextColor: string) => void;
  onClose: () => void;
}

const STUDIO_BOTTOM_SWATCHES = [
  '#000000',
  '#FF0000',
  '#00FF00',
  '#0000FF',
  '#00FFFF',
  '#FF00FF',
  '#FFFF00',
  '#808080',
  '#FFFFFF',
  '#38BDF8',
  '#FF5FD2',
  '#A855F7',
];

const CHECKER_STYLE: React.CSSProperties = {
  backgroundImage:
    'linear-gradient(45deg, #525252 25%, transparent 25%), linear-gradient(-45deg, #525252 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #525252 75%), linear-gradient(-45deg, transparent 75%, #525252 75%)',
  backgroundSize: '8px 8px',
  backgroundPosition: '0 0, 0 4px, 4px -4px, -4px 0',
  backgroundColor: '#363636',
};

export const StudioColorPickerModal: React.FC<StudioColorPickerModalProps> = ({
  open,
  title = 'Selector de color',
  value,
  fallback = '#FFFFFF',
  allowAlpha = true,
  allowTokens = false,
  allowNone = false,
  onPreview,
  onConfirm,
  onClose,
}) => {
  const [originalValue, setOriginalValue] = useState<string | undefined>(value);
  const initialTrimmed = (originalValue || '').trim();
  const initialParsed = parseMochyColor(originalValue, fallback);
  const initialRgb = hex6ToRgb(initialParsed.hex6);
  const initialHsb = rgbToHsb(initialRgb.r, initialRgb.g, initialRgb.b);

  const [hue, setHue] = useState(initialHsb.h);
  const [sat, setSat] = useState(initialHsb.s);
  const [bri, setBri] = useState(initialHsb.b);
  const [alpha, setAlpha] = useState(
    allowAlpha ? (initialParsed.isToken ? 1 : initialParsed.alpha) : 1
  );
  const [hexDraft, setHexDraft] = useState(initialParsed.hex6.replace('#', ''));
  const [selectedToken, setSelectedToken] = useState<string | null>(
    initialParsed.isToken && !initialTrimmed.startsWith('$') ? initialTrimmed : null
  );
  const [settingVarKey, setSettingVarKey] = useState<string | null>(
    initialTrimmed.startsWith('$') ? extractSettingVarInfo(initialTrimmed)?.key || 'glow' : null
  );
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

  const wasOpenRef = useRef(false);
  const originalValueRef = useRef<string | undefined>(value);
  const hasPreviewedRef = useRef(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const sbRef = useRef<HTMLDivElement>(null);
  const hueRef = useRef<HTMLDivElement>(null);
  const alphaRef = useRef<HTMLDivElement>(null);

  // Sync internal draft & center position ONLY when dialog transitions open
  useEffect(() => {
    if (!open) {
      wasOpenRef.current = false;
      return;
    }
    if (wasOpenRef.current) return;
    wasOpenRef.current = true;
    originalValueRef.current = value;
    hasPreviewedRef.current = false;
    setOriginalValue(value);

    const trimmed = (value || '').trim();
    const parsed = parseMochyColor(value, fallback);
    const rgb = hex6ToRgb(parsed.hex6);
    const hsb = rgbToHsb(rgb.r, rgb.g, rgb.b);
    setHue(hsb.h);
    setSat(hsb.s);
    setBri(hsb.b);
    setAlpha(allowAlpha ? (parsed.isToken ? 1 : parsed.alpha) : 1);
    setHexDraft(parsed.hex6.replace('#', ''));
    setSelectedToken(parsed.isToken && !trimmed.startsWith('$') ? trimmed : null);
    setSettingVarKey(
      trimmed.startsWith('$') ? extractSettingVarInfo(trimmed)?.key || 'glow' : null
    );
    setDragOffset({ x: 0, y: 0 });
  }, [open, value, fallback, allowAlpha]);

  const currentRgb = hsbToRgb(hue, sat, bri);
  const currentHex6 = rgbToHex6(currentRgb.r, currentRgb.g, currentRgb.b);
  const currentCmyk = rgbToCmyk(currentRgb.r, currentRgb.g, currentRgb.b);
  const pureHueRgb = hsbToRgb(hue, 100, 100);
  const pureHueCss = rgbToHex6(pureHueRgb.r, pureHueRgb.g, pureHueRgb.b);

  const computeOutputString = (
    h: number,
    s: number,
    b: number,
    a: number,
    token: string | null,
    varKey: string | null
  ) => {
    if (token) return token;
    const rgb = hsbToRgb(h, s, b);
    const hex6 = rgbToHex6(rgb.r, rgb.g, rgb.b);
    const formatted = allowAlpha ? formatMochyColor(hex6, a) : hex6;
    if (varKey) {
      return `$${varKey}|${formatted}`;
    }
    return formatted;
  };

  const buildOutputString = () =>
    computeOutputString(hue, sat, bri, alpha, selectedToken, settingVarKey);

  const emitPreview = (
    h: number,
    s: number,
    b: number,
    a: number,
    token: string | null,
    varKey: string | null
  ) => {
    if (!onPreview) return;
    hasPreviewedRef.current = true;
    onPreview(computeOutputString(h, s, b, a, token, varKey));
  };

  const applyRgb = (r: number, g: number, b: number, nextAlpha = alpha) => {
    const cr = Math.max(0, Math.min(255, Math.round(r)));
    const cg = Math.max(0, Math.min(255, Math.round(g)));
    const cb = Math.max(0, Math.min(255, Math.round(b)));
    const hsb = rgbToHsb(cr, cg, cb);
    setHue(hsb.h);
    setSat(hsb.s);
    setBri(hsb.b);
    setHexDraft(rgbToHex6(cr, cg, cb).replace('#', ''));
    setSelectedToken(null);
    emitPreview(hsb.h, hsb.s, hsb.b, nextAlpha, null, settingVarKey);
  };

  const applyHsb = (h: number, s: number, b: number, nextAlpha = alpha) => {
    const ch = Math.max(0, Math.min(360, Math.round(h)));
    const cs = Math.max(0, Math.min(100, Math.round(s)));
    const cb = Math.max(0, Math.min(100, Math.round(b)));
    setHue(ch);
    setSat(cs);
    setBri(cb);
    const rgb = hsbToRgb(ch, cs, cb);
    setHexDraft(rgbToHex6(rgb.r, rgb.g, rgb.b).replace('#', ''));
    setSelectedToken(null);
    emitPreview(ch, cs, cb, nextAlpha, null, settingVarKey);
  };

  const handleConfirm = () => {
    onConfirm(buildOutputString());
    onClose();
  };

  const handleCancel = () => {
    if (hasPreviewedRef.current && onPreview) {
      onPreview(originalValueRef.current ?? '');
    }
    onClose();
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        handleCancel();
      } else if (e.key === 'Enter') {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT') {
          e.preventDefault();
          onConfirm(buildOutputString());
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (!open) return null;

  const startDragSB = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const updateFromClient = (clientX: number, clientY: number) => {
      const rect = sbRef.current?.getBoundingClientRect();
      if (!rect || rect.width <= 0 || rect.height <= 0) return;
      const nx = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const ny = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
      applyHsb(hue, nx * 100, (1 - ny) * 100);
    };
    updateFromClient(e.clientX, e.clientY);
    const onMove = (ev: PointerEvent) => updateFromClient(ev.clientX, ev.clientY);
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const startDragHue = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const updateFromClient = (clientY: number) => {
      const rect = hueRef.current?.getBoundingClientRect();
      if (!rect || rect.height <= 0) return;
      const ny = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
      // Studio Hue bar: top is 360/0° red -> magenta -> blue -> cyan -> green -> yellow -> bottom red
      const nextHue = Math.round((1 - ny) * 360) % 360;
      applyHsb(nextHue, sat, bri);
    };
    updateFromClient(e.clientY);
    const onMove = (ev: PointerEvent) => updateFromClient(ev.clientY);
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const startDragAlpha = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const updateFromClient = (clientY: number) => {
      const rect = alphaRef.current?.getBoundingClientRect();
      if (!rect || rect.height <= 0) return;
      const ny = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
      const nextAlpha = Number((1 - ny).toFixed(2));
      setAlpha(nextAlpha);
      setSelectedToken(null);
      emitPreview(hue, sat, bri, nextAlpha, null, settingVarKey);
    };
    updateFromClient(e.clientY);
    const onMove = (ev: PointerEvent) => updateFromClient(ev.clientY);
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleNativeEyeDropper = async () => {
    const EyeDropperCtor = (
      window as unknown as {
        EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> };
      }
    ).EyeDropper;
    if (!EyeDropperCtor) return;
    try {
      const picker = new EyeDropperCtor();
      const result = await picker.open();
      if (result?.sRGBHex) {
        const parsed = parseMochyColor(result.sRGBHex, '#FFFFFF');
        const rgb = hex6ToRgb(parsed.hex6);
        applyRgb(rgb.r, rgb.g, rgb.b);
      }
    } catch {
      // User cancelled browser eyedropper
    }
  };

  const supportsNativeEyeDropper =
    typeof window !== 'undefined' && 'EyeDropper' in (window as unknown as Record<string, unknown>);

  const previewNewCss = selectedToken
    ? selectedToken === 'accent'
      ? '#38BDF8'
      : selectedToken === 'played'
      ? '#FF5FD2'
      : selectedToken === 'remaining'
      ? '#A855F7'
      : selectedToken === 'inkSoft'
      ? 'rgba(255,255,255,0.65)'
      : selectedToken === 'chip'
      ? 'rgba(255,255,255,0.16)'
      : selectedToken === 'cover'
      ? '#64748B'
      : '#FFFFFF'
    : `rgba(${currentRgb.r}, ${currentRgb.g}, ${currentRgb.b}, ${alpha})`;

  const previewOldCss = initialParsed.isToken
    ? mochyHexToCss(initialParsed.hex6, '#FFFFFF')
    : mochyHexToCss(originalValue || fallback, fallback);

  const hueIndicatorPct = 100 - (hue / 360) * 100;
  const cursorDarkRing = bri > 62 && sat < 45;

  const startDragWindow = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const startX = e.clientX;
    const startY = e.clientY;
    const originX = dragOffset.x;
    const originY = dragOffset.y;
    const rect = dialogRef.current?.getBoundingClientRect();
    const baseLeft = rect ? rect.left - originX : 0;
    const baseTop = rect ? rect.top - originY : 0;
    const modalW = rect?.width ?? 500;

    const onMove = (ev: PointerEvent) => {
      let nextX = originX + (ev.clientX - startX);
      let nextY = originY + (ev.clientY - startY);
      if (rect) {
        const minX = 8 - baseLeft;
        const maxX = window.innerWidth - modalW - 8 - baseLeft;
        const minY = 8 - baseTop;
        const maxY = window.innerHeight - 40 - baseTop;
        nextX = Math.max(minX, Math.min(maxX, nextX));
        nextY = Math.max(minY, Math.min(maxY, nextY));
      }
      setDragOffset({ x: Math.round(nextX), y: Math.round(nextY) });
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  return createPortal(
    <div className="fixed inset-0 z-[200] pointer-events-none flex items-center justify-center p-2.5 sm:p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={{ transform: `translate3d(${dragOffset.x}px, ${dragOffset.y}px, 0)` }}
        className="pointer-events-auto w-[500px] max-w-full max-h-[92dvh] flex flex-col bg-[var(--studio-raised)] border border-[var(--studio-hairline)] rounded-[4px] shadow-[0_24px_60px_rgba(0,0,0,0.72)] text-[#E2E2E2] select-none overflow-hidden"
        onMouseDown={(e) => e.stopPropagation()}
      >
        {/* Draggable Studio Title Bar */}
        <div
          onPointerDown={startDragWindow}
          title="Arrastra para mover la ventana"
          className="h-8 shrink-0 bg-[var(--studio-deep)] border-b border-[var(--studio-hairline)] px-3 flex items-center justify-between cursor-grab active:cursor-grabbing"
        >
          <span className="text-[12px] font-semibold text-[var(--studio-text)] tracking-tight truncate">{title}</span>
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={handleCancel}
            aria-label="Cerrar selector"
            className="p-1 rounded-[6px] text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] hover:bg-[#4B4B4B] cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Main Studio Color Picker Body */}
        <div className="p-3 sm:p-3.5 space-y-3 overflow-y-auto">
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-start">
            <div className="flex items-start justify-center gap-2.5 sm:gap-3 shrink-0">
              {/* Saturation / Brightness 2D Gradient Box */}
              <div
                ref={sbRef}
                onPointerDown={startDragSB}
                style={{ backgroundColor: pureHueCss }}
                className="relative w-[196px] h-[196px] sm:w-[224px] sm:h-[224px] shrink-0 border border-[var(--studio-hairline)] cursor-crosshair overflow-hidden shadow-inner touch-none"
              >
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{ background: 'linear-gradient(to right, #FFFFFF, rgba(255,255,255,0))' }}
                />
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{ background: 'linear-gradient(to top, #000000, rgba(0,0,0,0))' }}
                />
                <div
                  style={{
                    left: `${sat}%`,
                    top: `${100 - bri}%`,
                  }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full pointer-events-none border-[1.5px] shadow ${
                    cursorDarkRing
                      ? 'border-[var(--studio-hairline)] ring-1 ring-white/50'
                      : 'border-white ring-1 ring-black/60'
                  }`}
                />
              </div>

              {/* Vertical Hue Rainbow Strip */}
              <div
                ref={hueRef}
                onPointerDown={startDragHue}
                title="Tono (Hue)"
                style={{
                  background:
                    'linear-gradient(to bottom, #ff0000 0%, #ff00ff 17%, #0000ff 33%, #00ffff 50%, #00ff00 67%, #ffff00 83%, #ff0000 100%)',
                }}
                className="relative w-[22px] sm:w-[20px] h-[196px] sm:h-[224px] shrink-0 border border-[var(--studio-hairline)] cursor-ns-resize shadow-inner touch-none"
              >
                <div
                  style={{ top: `${hueIndicatorPct}%` }}
                  className="absolute left-[-3px] right-[-3px] -translate-y-1/2 h-[4px] border border-white bg-black/40 pointer-events-none shadow"
                />
              </div>

              {/* Vertical Alpha / Opacity Strip */}
              {allowAlpha && (
                <div
                  ref={alphaRef}
                  onPointerDown={startDragAlpha}
                  title="Opacidad (Alpha)"
                  style={CHECKER_STYLE}
                  className="relative w-[18px] sm:w-[16px] h-[196px] sm:h-[224px] shrink-0 border border-[var(--studio-hairline)] cursor-ns-resize shadow-inner touch-none"
                >
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background: `linear-gradient(to bottom, rgba(${currentRgb.r}, ${currentRgb.g}, ${currentRgb.b}, 1), rgba(${currentRgb.r}, ${currentRgb.g}, ${currentRgb.b}, 0))`,
                    }}
                  />
                  <div
                    style={{ top: `${(1 - alpha) * 100}%` }}
                    className="absolute left-[-2px] right-[-2px] -translate-y-1/2 h-[4px] border border-white bg-black/50 pointer-events-none shadow"
                  />
                </div>
              )}
            </div>

            {/* Right Panel: Nuevo / Actual Preview + OK/Cancelar + HSB/RGB/CMYK/HEX */}
            <div className="flex-1 min-w-0 flex flex-col gap-2.5">
              {/* Top Row: Split Color Swatch + OK/Cancel */}
              <div className="flex items-start gap-2">
                <div className="flex flex-col items-center gap-0.5 shrink-0">
                  <span className="text-[9px] text-[var(--studio-text-secondary)]">nuevo</span>
                  <div
                    style={CHECKER_STYLE}
                    className="w-[62px] h-[48px] border border-[var(--studio-hairline)] overflow-hidden flex flex-col shadow-inner"
                  >
                    <div className="flex-1" style={{ backgroundColor: previewNewCss }} />
                    <button
                      type="button"
                      title="Restablecer al color anterior"
                      onClick={() => {
                        const trimmed = (originalValueRef.current || '').trim();
                        const parsed = parseMochyColor(originalValueRef.current, fallback);
                        const rgb = hex6ToRgb(parsed.hex6);
                        const hsb = rgbToHsb(rgb.r, rgb.g, rgb.b);
                        const nextAlpha = allowAlpha ? (parsed.isToken ? 1 : parsed.alpha) : 1;
                        const nextToken =
                          parsed.isToken && !trimmed.startsWith('$') ? trimmed : null;
                        const nextVar = trimmed.startsWith('$')
                          ? extractSettingVarInfo(trimmed)?.key || 'glow'
                          : null;
                        setHue(hsb.h);
                        setSat(hsb.s);
                        setBri(hsb.b);
                        setAlpha(nextAlpha);
                        setHexDraft(parsed.hex6.replace('#', ''));
                        setSelectedToken(nextToken);
                        setSettingVarKey(nextVar);
                        onPreview?.(originalValueRef.current ?? '');
                      }}
                      className="flex-1 cursor-pointer"
                      style={{ backgroundColor: previewOldCss }}
                    />
                  </div>
                  <span className="text-[9px] text-[var(--studio-text-muted)]">actual</span>
                </div>

                <div className="flex-1 flex flex-col gap-1.5 pt-3">
                  <button
                    type="button"
                    onClick={handleConfirm}
                    className="w-full h-[24px] rounded-[8px] bg-[#505050] hover:bg-[#5E5E5E] border border-[var(--studio-hairline)] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] text-[11px] font-medium text-white"
                  >
                    OK
                  </button>
                  <button
                    type="button"
                    onClick={handleCancel}
                    className="w-full h-[24px] rounded-[8px] bg-[#434343] hover:bg-[#4F4F4F] border border-[var(--studio-hairline)] text-[11px] text-[var(--studio-text)]"
                  >
                    Cancelar
                  </button>
                  {supportsNativeEyeDropper && (
                    <button
                      type="button"
                      onClick={handleNativeEyeDropper}
                      title="Cuentagotas de pantalla"
                      className="w-full h-[22px] rounded-[8px] bg-[var(--studio-card)] hover:bg-[var(--studio-card)] border border-[var(--studio-hairline)] text-[10px] text-[var(--studio-text-secondary)] flex items-center justify-center gap-1"
                    >
                      <Pipette className="w-3 h-3" />
                      <span>Muestrear</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Numeric Columns: HSB + CMYK readout */}
              <div className="grid grid-cols-2 gap-x-2.5 gap-y-1 text-[11px]">
                {/* H S B */}
                <label className="flex items-center justify-between gap-1">
                  <span className="text-[var(--studio-text-secondary)] w-4">H:</span>
                  <div className="flex items-center flex-1 bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] px-1.5 h-[22px]">
                    <input
                      type="number"
                      min={0}
                      max={360}
                      value={hue}
                      onChange={(e) => applyHsb(Number(e.target.value) || 0, sat, bri)}
                      className="w-full bg-transparent text-[11px] font-mono text-white focus:outline-none"
                    />
                    <span className="text-[10px] text-[var(--studio-text-muted)]">°</span>
                  </div>
                </label>
                <div className="flex items-center justify-between gap-1 text-[11px]">
                  <span className="text-[var(--studio-text-muted)] w-4">C:</span>
                  <div className="flex-1 bg-[var(--studio-deep)] border border-[var(--studio-hairline)] rounded-[6px] px-1.5 h-[22px] flex items-center justify-between font-mono text-[var(--studio-text-secondary)]">
                    <span>{currentCmyk.c}</span>
                    <span className="text-[10px] text-[var(--studio-text-muted)]">%</span>
                  </div>
                </div>

                <label className="flex items-center justify-between gap-1">
                  <span className="text-[var(--studio-text-secondary)] w-4">S:</span>
                  <div className="flex items-center flex-1 bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] px-1.5 h-[22px]">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={sat}
                      onChange={(e) => applyHsb(hue, Number(e.target.value) || 0, bri)}
                      className="w-full bg-transparent text-[11px] font-mono text-white focus:outline-none"
                    />
                    <span className="text-[10px] text-[var(--studio-text-muted)]">%</span>
                  </div>
                </label>
                <div className="flex items-center justify-between gap-1 text-[11px]">
                  <span className="text-[var(--studio-text-muted)] w-4">M:</span>
                  <div className="flex-1 bg-[var(--studio-deep)] border border-[var(--studio-hairline)] rounded-[6px] px-1.5 h-[22px] flex items-center justify-between font-mono text-[var(--studio-text-secondary)]">
                    <span>{currentCmyk.m}</span>
                    <span className="text-[10px] text-[var(--studio-text-muted)]">%</span>
                  </div>
                </div>

                <label className="flex items-center justify-between gap-1">
                  <span className="text-[var(--studio-text-secondary)] w-4">B:</span>
                  <div className="flex items-center flex-1 bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] px-1.5 h-[22px]">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={bri}
                      onChange={(e) => applyHsb(hue, sat, Number(e.target.value) || 0)}
                      className="w-full bg-transparent text-[11px] font-mono text-white focus:outline-none"
                    />
                    <span className="text-[10px] text-[var(--studio-text-muted)]">%</span>
                  </div>
                </label>
                <div className="flex items-center justify-between gap-1 text-[11px]">
                  <span className="text-[var(--studio-text-muted)] w-4">Y:</span>
                  <div className="flex-1 bg-[var(--studio-deep)] border border-[var(--studio-hairline)] rounded-[6px] px-1.5 h-[22px] flex items-center justify-between font-mono text-[var(--studio-text-secondary)]">
                    <span>{currentCmyk.y}</span>
                    <span className="text-[10px] text-[var(--studio-text-muted)]">%</span>
                  </div>
                </div>

                {/* Divider spacer */}
                <div className="col-span-2 h-px bg-[var(--studio-card-soft)] my-0.5" />

                {/* R G B + K / Alpha */}
                <label className="flex items-center justify-between gap-1">
                  <span className="text-[var(--studio-text-secondary)] w-4">R:</span>
                  <div className="flex items-center flex-1 bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] px-1.5 h-[22px]">
                    <input
                      type="number"
                      min={0}
                      max={255}
                      value={currentRgb.r}
                      onChange={(e) => applyRgb(Number(e.target.value) || 0, currentRgb.g, currentRgb.b)}
                      className="w-full bg-transparent text-[11px] font-mono text-white focus:outline-none"
                    />
                  </div>
                </label>
                <div className="flex items-center justify-between gap-1 text-[11px]">
                  <span className="text-[var(--studio-text-muted)] w-4">K:</span>
                  <div className="flex-1 bg-[var(--studio-deep)] border border-[var(--studio-hairline)] rounded-[6px] px-1.5 h-[22px] flex items-center justify-between font-mono text-[var(--studio-text-secondary)]">
                    <span>{currentCmyk.k}</span>
                    <span className="text-[10px] text-[var(--studio-text-muted)]">%</span>
                  </div>
                </div>

                <label className="flex items-center justify-between gap-1">
                  <span className="text-[var(--studio-text-secondary)] w-4">G:</span>
                  <div className="flex items-center flex-1 bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] px-1.5 h-[22px]">
                    <input
                      type="number"
                      min={0}
                      max={255}
                      value={currentRgb.g}
                      onChange={(e) => applyRgb(currentRgb.r, Number(e.target.value) || 0, currentRgb.b)}
                      className="w-full bg-transparent text-[11px] font-mono text-white focus:outline-none"
                    />
                  </div>
                </label>
                {allowAlpha ? (
                  <label className="flex items-center justify-between gap-1">
                    <span className="text-[var(--studio-text-secondary)] w-4" title="Opacidad">
                      A:
                    </span>
                    <div className="flex items-center flex-1 bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] px-1.5 h-[22px]">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={Math.round(alpha * 100)}
                        onChange={(e) => {
                          const pct = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                          const nextAlpha = Number((pct / 100).toFixed(2));
                          setAlpha(nextAlpha);
                          setSelectedToken(null);
                          emitPreview(hue, sat, bri, nextAlpha, null, settingVarKey);
                        }}
                        className="w-full bg-transparent text-[11px] font-mono text-white focus:outline-none"
                      />
                      <span className="text-[10px] text-[var(--studio-text-muted)]">%</span>
                    </div>
                  </label>
                ) : (
                  <div />
                )}

                <label className="flex items-center justify-between gap-1">
                  <span className="text-[var(--studio-text-secondary)] w-4">B:</span>
                  <div className="flex items-center flex-1 bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] px-1.5 h-[22px]">
                    <input
                      type="number"
                      min={0}
                      max={255}
                      value={currentRgb.b}
                      onChange={(e) => applyRgb(currentRgb.r, currentRgb.g, Number(e.target.value) || 0)}
                      className="w-full bg-transparent text-[11px] font-mono text-white focus:outline-none"
                    />
                  </div>
                </label>

                {/* Hex #: Input */}
                <label className="flex items-center justify-between gap-1">
                  <span className="text-[var(--studio-text-secondary)] w-4">#:</span>
                  <div className="flex items-center flex-1 bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] px-1.5 h-[22px]">
                    <input
                      type="text"
                      value={hexDraft}
                      maxLength={8}
                      onChange={(e) => {
                        const raw = e.target.value.replace('#', '').toUpperCase();
                        setHexDraft(raw);
                        if (/^[0-9A-F]{6}$/.test(raw)) {
                          const rgb = hex6ToRgb(`#${raw}`);
                          const hsb = rgbToHsb(rgb.r, rgb.g, rgb.b);
                          setHue(hsb.h);
                          setSat(hsb.s);
                          setBri(hsb.b);
                          setSelectedToken(null);
                          emitPreview(hsb.h, hsb.s, hsb.b, alpha, null, settingVarKey);
                        } else if (allowAlpha && /^[0-9A-F]{8}$/.test(raw)) {
                          const aa = parseInt(raw.slice(0, 2), 16) / 255;
                          const nextAlpha = Number(aa.toFixed(2));
                          const rgb = hex6ToRgb(`#${raw.slice(2)}`);
                          const hsb = rgbToHsb(rgb.r, rgb.g, rgb.b);
                          setHue(hsb.h);
                          setSat(hsb.s);
                          setBri(hsb.b);
                          setAlpha(nextAlpha);
                          setSelectedToken(null);
                          emitPreview(hsb.h, hsb.s, hsb.b, nextAlpha, null, settingVarKey);
                        }
                      }}
                      className="w-full bg-transparent text-[11px] font-mono text-white focus:outline-none uppercase"
                    />
                  </div>
                </label>
              </div>
            </div>
          </div>

          {/* Bottom Swatches Row */}
          <div className="pt-2 border-t border-[#2B2B2B] flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1 flex-wrap">
              {STUDIO_BOTTOM_SWATCHES.map((sw) => {
                const isSelected = !selectedToken && currentHex6 === sw;
                return (
                  <button
                    key={sw}
                    type="button"
                    title={sw}
                    onClick={() => {
                      const rgb = hex6ToRgb(sw);
                      const nextAlpha = alpha === 0 ? 1 : alpha;
                      if (alpha === 0) setAlpha(1);
                      applyRgb(rgb.r, rgb.g, rgb.b, nextAlpha);
                    }}
                    style={{ backgroundColor: sw }}
                    className={`w-[18px] h-[18px] border transition-transform hover:scale-110 ${
                      isSelected ? 'border-white ring-1 ring-[#63A4FF]' : 'border-[var(--studio-hairline)]'
                    }`}
                  />
                );
              })}
              {allowNone && (
                <button
                  type="button"
                  title="Transparente (#00000000)"
                  onClick={() => {
                    setAlpha(0);
                    applyRgb(0, 0, 0, 0);
                  }}
                  style={CHECKER_STYLE}
                  className="px-1.5 h-[18px] border border-[var(--studio-hairline)] text-[10px] text-[var(--studio-text)] hover:border-white"
                >
                  Sin
                </button>
              )}
            </div>

            <span className="text-[10px] font-mono text-[#A6A6A6]">
              {buildOutputString()}
            </span>
          </div>

          {/* Optional Mochy Dynamic Tokens Strip */}
          {allowTokens && (
            <div className="pt-2 border-t border-[#2B2B2B] flex items-center gap-1 flex-wrap">
              <span className="text-[10px] text-[#A2A2A2] mr-1">Tokens Mochy:</span>
              {MOCHY_COLOR_TOKENS.map((t) => (
                <button
                  key={t.token}
                  type="button"
                  onClick={() => {
                    setSettingVarKey(null);
                    setSelectedToken(t.token);
                    emitPreview(hue, sat, bri, alpha, t.token, null);
                  }}
                  className={`px-1.5 py-0.5 rounded-[6px] text-[10px] font-mono border ${
                    selectedToken === t.token
                      ? 'bg-[var(--studio-raised)] border-[#82A7D4] text-[var(--studio-text)]'
                      : 'bg-[var(--studio-bg)] border-[var(--studio-hairline)] text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
              <button
                type="button"
                title="Enlazar con ajuste de skin ($clave|#HEX)"
                onClick={() => {
                  const nextVar = settingVarKey ? null : 'glow';
                  setSelectedToken(null);
                  setSettingVarKey(nextVar);
                  emitPreview(hue, sat, bri, alpha, null, nextVar);
                }}
                className={`px-1.5 py-0.5 rounded-[6px] text-[10px] font-mono border ${
                  settingVarKey
                    ? 'bg-emerald-700/60 border-emerald-400 text-white'
                    : 'bg-[var(--studio-bg)] border-[var(--studio-hairline)] text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)]'
                }`}
              >
                $var
              </button>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
