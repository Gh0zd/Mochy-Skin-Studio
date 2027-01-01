import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { HexAlphaColorPicker } from 'react-colorful';
import {
  ArrowDown,
  ArrowDownRight,
  ArrowLeftRight,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  CircleDot,
  Minus,
  Pipette,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  formatMochyColor,
  hex6ToRgb,
  isMochyToken,
  mochyHexToCss,
  parseMochyColor,
  rgbToHex6,
} from '../utils/colorUtils';
import { StudioColorPickerModal } from './StudioColorPickerModal';

export type MochyGradientDirection = 'vertical' | 'horizontal' | 'diagonal' | 'radial';

interface VisualGradientEditorProps {
  colors: string[];
  direction?: MochyGradientDirection;
  supportsDirection?: boolean;
  minColors?: number;
  maxColors?: number;
  allowTokens?: boolean;
  compact?: boolean;
  title?: string;
  directionHint?: string;
  onChangeColors: (nextColors: string[]) => void;
  onChangeDirection?: (nextDir: MochyGradientDirection) => void;
  onReset?: () => void;
}

const QUICK_GRADIENT_PRESETS: { label: string; colors: string[] }[] = [
  { label: 'Atardecer', colors: ['#FAD0C4', '#F3A683', '#C4A0E8'] },
  { label: 'Aurora', colors: ['#55FF5FD2', '#00000000', '#4438BDF8'] },
  { label: 'Océano', colors: ['#38BDF8', '#6366F1', '#0F172A'] },
  { label: 'Cristal', colors: ['#44FFFFFF', '#18FFFFFF', '#08FFFFFF'] },
];

const QUICK_STOP_SWATCHES: { label: string; value: string }[] = [
  { label: 'Blanco', value: '#FFFFFF' },
  { label: 'Negro', value: '#000000' },
  { label: 'Transparente', value: '#00000000' },
  { label: 'Cian', value: '#38BDF8' },
  { label: 'Rosa', value: '#FF5FD2' },
  { label: 'Violeta', value: '#A855F7' },
  { label: 'Melocotón', value: '#FAD0C4' },
  { label: 'Lavanda', value: '#C4A0E8' },
];

const QUICK_TOKENS: string[] = ['accent', 'played', 'remaining', 'ink', 'inkSoft', 'cover'];

const DIRECTION_OPTIONS: {
  id: MochyGradientDirection;
  shortLabel: string;
  title: string;
  Icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'vertical', shortLabel: 'Vert', title: 'Lineal Vertical (arriba → abajo)', Icon: ArrowDown },
  { id: 'horizontal', shortLabel: 'Horiz', title: 'Lineal Horizontal (izquierda → derecha)', Icon: ArrowRight },
  { id: 'diagonal', shortLabel: 'Diag', title: 'Lineal Diagonal', Icon: ArrowDownRight },
  { id: 'radial', shortLabel: 'Radial', title: 'Degradado Radial', Icon: CircleDot },
];

function resolvePreviewCssColor(val: string): string {
  const v = (val || '').trim();
  if (!v) return '#FFFFFF';
  if (v === 'ink') return '#FFFFFF';
  if (v === 'inkSoft') return 'rgba(255,255,255,0.68)';
  if (v === 'accent') return '#38BDF8';
  if (v === 'played') return '#FF5FD2';
  if (v === 'remaining') return '#A855F7';
  if (v === 'cover') return '#64748B';
  if (v === 'chip') return 'rgba(255,255,255,0.22)';
  return mochyHexToCss(v, '#38BDF8');
}

export function buildCssGradientString(
  colors: string[],
  dir: MochyGradientDirection = 'vertical',
  resolveFn: (c: string) => string = resolvePreviewCssColor
): string {
  const safe = colors.length > 0 ? colors : ['#38BDF8', '#A855F7'];
  const cssList = safe.map(resolveFn);
  if (cssList.length === 1) return cssList[0];
  if (dir === 'radial') return `radial-gradient(circle, ${cssList.join(', ')})`;
  const angle = dir === 'horizontal' ? '90deg' : dir === 'diagonal' ? '135deg' : '180deg';
  return `linear-gradient(${angle}, ${cssList.join(', ')})`;
}

/** Convert Mochy #AARRGGBB / #RRGGBB / token to react-colorful #rrggbbaa */
function mochyToRgbaHex8(val: string): string {
  const trimmed = (val || '').trim();
  if (isMochyToken(trimmed)) {
    if (trimmed === 'accent') return '#38bdf8ff';
    if (trimmed === 'played') return '#ff5fd2ff';
    if (trimmed === 'remaining') return '#a855f7ff';
    if (trimmed === 'ink') return '#ffffffff';
    if (trimmed === 'inkSoft') return '#ffffffad';
    if (trimmed === 'cover') return '#64748bff';
    return '#38bdf8ff';
  }
  const parsed = parseMochyColor(trimmed, '#FFFFFF');
  const alphaByte = Math.round(Math.max(0, Math.min(1, parsed.isNone ? 0 : parsed.alpha)) * 255)
    .toString(16)
    .padStart(2, '0');
  return `${parsed.hex6.toLowerCase()}${alphaByte}`;
}

/** Convert react-colorful #rrggbb / #rrggbbaa to Mochy #AARRGGBB or #RRGGBB */
function rgbaHex8ToMochy(cssHex: string): string {
  const clean = cssHex.trim().replace(/^#/, '');
  const rrggbb = clean.slice(0, 6).padEnd(6, '0');
  const aaHex = clean.length >= 8 ? clean.slice(6, 8) : 'ff';
  const alpha = parseInt(aaHex, 16) / 255;
  return formatMochyColor(`#${rrggbb.toUpperCase()}`, Number.isFinite(alpha) ? alpha : 1);
}

function blendHexAtRatio(colA: string, colB: string, t: number): string {
  const a = parseMochyColor(colA, '#38BDF8');
  const b = parseMochyColor(colB, '#A855F7');
  const rgbA = hex6ToRgb(a.hex6);
  const rgbB = hex6ToRgb(b.hex6);
  const clamped = Math.max(0, Math.min(1, t));
  const r = rgbA.r + (rgbB.r - rgbA.r) * clamped;
  const g = rgbA.g + (rgbB.g - rgbA.g) * clamped;
  const bl = rgbA.b + (rgbB.b - rgbA.b) * clamped;
  const alpha = a.alpha + (b.alpha - a.alpha) * clamped;
  return formatMochyColor(rgbToHex6(r, g, bl), alpha);
}

function getStopPercent(index: number, total: number): number {
  if (total <= 1) return 50;
  return Math.round((index / (total - 1)) * 100);
}

function getAxisCoords(dir: MochyGradientDirection): { x1: number; y1: number; x2: number; y2: number } {
  if (dir === 'horizontal') return { x1: 8, y1: 50, x2: 92, y2: 50 };
  if (dir === 'diagonal') return { x1: 8, y1: 8, x2: 92, y2: 92 };
  if (dir === 'radial') return { x1: 50, y1: 50, x2: 90, y2: 50 };
  return { x1: 50, y1: 8, x2: 50, y2: 92 };
}

export const VisualGradientEditor: React.FC<VisualGradientEditorProps> = ({
  colors,
  direction = 'vertical',
  supportsDirection = true,
  minColors = 2,
  maxColors = 6,
  allowTokens = false,
  compact = false,
  title = 'Editor visual de degradado',
  directionHint,
  onChangeColors,
  onChangeDirection,
  onReset,
}) => {
  const safeColors = useMemo(
    () => (colors.length > 0 ? colors.slice(0, maxColors) : ['#55FF5FD2', '#4438BDF8']),
    [colors, maxColors]
  );

  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const [inlinePickerOpen, setInlinePickerOpen] = useState<boolean>(false);
  const [modalPickerIdx, setModalPickerIdx] = useState<number | null>(null);
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
  const [dragRatio, setDragRatio] = useState<number | null>(null);
  const [hexDrafts, setHexDrafts] = useState<Record<number, string>>({});
  const [alphaDrafts, setAlphaDrafts] = useState<Record<number, string>>({});

  const previewRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const dragSourceRef = useRef<'preview' | 'bar' | null>(null);
  const dragStartPosRef = useRef<{ x: number; y: number } | null>(null);
  const dragMovedRef = useRef<boolean>(false);
  const colorsRef = useRef<string[]>(safeColors);
  colorsRef.current = safeColors;
  const onChangeColorsRef = useRef(onChangeColors);
  onChangeColorsRef.current = onChangeColors;
  const activeIdxRef = useRef<number>(selectedIdx);
  activeIdxRef.current = Math.min(selectedIdx, Math.max(0, safeColors.length - 1));

  useEffect(() => {
    if (selectedIdx >= safeColors.length) {
      setSelectedIdx(Math.max(0, safeColors.length - 1));
    }
  }, [safeColors.length, selectedIdx]);

  useEffect(() => {
    setHexDrafts({});
    setAlphaDrafts({});
  }, [safeColors]);

  const effectiveDir: MochyGradientDirection = supportsDirection ? direction : 'vertical';
  const cssGradient2D = useMemo(
    () => buildCssGradientString(safeColors, effectiveDir),
    [safeColors, effectiveDir]
  );
  const cssGradientBar = useMemo(
    () => buildCssGradientString(safeColors, 'horizontal'),
    [safeColors]
  );

  const reorderDraggedStopToRatio = useCallback((ratio: number) => {
    const list = colorsRef.current;
    const curIdx = activeIdxRef.current;
    if (list.length <= 1 || curIdx < 0 || curIdx >= list.length) return;
    const targetIdx = Math.max(0, Math.min(list.length - 1, Math.round(ratio * (list.length - 1))));
    if (targetIdx === curIdx) return;
    const next = [...list];
    const [moved] = next.splice(curIdx, 1);
    next.splice(targetIdx, 0, moved);
    colorsRef.current = next;
    activeIdxRef.current = targetIdx;
    setSelectedIdx(targetIdx);
    setDraggingIdx(targetIdx);
    onChangeColorsRef.current(next);
  }, []);

  useEffect(() => {
    if (draggingIdx === null) return;
    const handleMove = (ev: PointerEvent) => {
      if (dragStartPosRef.current) {
        const dx = ev.clientX - dragStartPosRef.current.x;
        const dy = ev.clientY - dragStartPosRef.current.y;
        if (dx * dx + dy * dy > 9) {
          dragMovedRef.current = true;
        }
      }
      if (dragSourceRef.current === 'bar' && barRef.current) {
        const rect = barRef.current.getBoundingClientRect();
        const r = Math.max(0, Math.min(1, (ev.clientX - rect.left) / Math.max(1, rect.width)));
        setDragRatio(r);
        reorderDraggedStopToRatio(r);
      } else if (dragSourceRef.current === 'preview' && previewRef.current) {
        const rect = previewRef.current.getBoundingClientRect();
        const ax = getAxisCoords(effectiveDir);
        const axX1 = (ax.x1 / 100) * rect.width;
        const axY1 = (ax.y1 / 100) * rect.height;
        const axX2 = (ax.x2 / 100) * rect.width;
        const axY2 = (ax.y2 / 100) * rect.height;
        const vx = axX2 - axX1;
        const vy = axY2 - axY1;
        const lenSq = vx * vx + vy * vy || 1;
        const px = ev.clientX - rect.left - axX1;
        const py = ev.clientY - rect.top - axY1;
        const r = Math.max(0, Math.min(1, (px * vx + py * vy) / lenSq));
        setDragRatio(r);
        reorderDraggedStopToRatio(r);
      }
    };
    const handleUp = () => {
      const wasClick = !dragMovedRef.current;
      const clickedIdx = activeIdxRef.current;
      setDraggingIdx(null);
      setDragRatio(null);
      dragSourceRef.current = null;
      dragStartPosRef.current = null;
      if (wasClick) {
        setSelectedIdx(clickedIdx);
        setInlinePickerOpen(true);
      }
      window.setTimeout(() => {
        dragMovedRef.current = false;
      }, 0);
    };
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [draggingIdx, effectiveDir, reorderDraggedStopToRatio]);

  const moveStopByStep = (idx: number, delta: -1 | 1) => {
    const targetIdx = idx + delta;
    if (targetIdx < 0 || targetIdx >= safeColors.length) return;
    const next = [...safeColors];
    const [moved] = next.splice(idx, 1);
    next.splice(targetIdx, 0, moved);
    setSelectedIdx(targetIdx);
    onChangeColors(next);
  };

  const updateStopColor = (idx: number, nextColor: string) => {
    const next = safeColors.map((c, i) => (i === idx ? nextColor : c));
    onChangeColors(next);
  };

  const handleAddStopAt = (ratio?: number) => {
    if (safeColors.length >= maxColors) return;
    if (ratio === undefined || safeColors.length < 2) {
      const last = safeColors[safeColors.length - 1] || '#38BDF8';
      const first = safeColors[0] || '#FF5FD2';
      const newColor = safeColors.length === 1 ? '#4438BDF8' : blendHexAtRatio(first, last, 0.5);
      const insertAt = safeColors.length;
      onChangeColors([...safeColors, newColor]);
      setSelectedIdx(insertAt);
      setInlinePickerOpen(true);
      return;
    }
    const clampedR = Math.max(0, Math.min(1, ratio));
    const scaled = clampedR * (safeColors.length - 1);
    const leftIdx = Math.min(safeColors.length - 2, Math.floor(scaled));
    const localT = scaled - leftIdx;
    const blended = blendHexAtRatio(safeColors[leftIdx], safeColors[leftIdx + 1], localT);
    const insertIdx = leftIdx + 1;
    const next = [...safeColors.slice(0, insertIdx), blended, ...safeColors.slice(insertIdx)];
    onChangeColors(next);
    setSelectedIdx(insertIdx);
    setInlinePickerOpen(true);
  };

  const handleRemoveStop = (idx: number) => {
    if (safeColors.length <= minColors) return;
    const next = safeColors.filter((_, i) => i !== idx);
    onChangeColors(next);
    setSelectedIdx((prev) => Math.max(0, Math.min(next.length - 1, prev >= idx ? prev - 1 : prev)));
  };

  const handleReverse = () => {
    if (safeColors.length < 2) return;
    const next = [...safeColors].reverse();
    onChangeColors(next);
    setSelectedIdx((prev) => safeColors.length - 1 - prev);
  };

  const axis = getAxisCoords(effectiveDir);
  const activeColor = safeColors[selectedIdx] ?? safeColors[0] ?? '#FFFFFF';
  const activeParsed = parseMochyColor(activeColor, '#FFFFFF');
  const activeAlphaPct = Math.round((activeParsed.isNone ? 0 : activeParsed.alpha) * 100);
  const activeColorfulHex = useMemo(() => mochyToRgbaHex8(activeColor), [activeColor]);

  return (
    <div className="p-3 rounded-[4px] bg-[var(--studio-bg)] border border-[var(--studio-hairline)] space-y-3 text-xs">
      {/* Header + quick presets */}
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--studio-hairline)]">
        <span className="text-[11px] font-semibold text-[var(--studio-text)] truncate">{title}</span>
        <div className="flex items-center gap-1.5 shrink-0">
          {QUICK_GRADIENT_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              title={`Aplicar degradado: ${preset.label}`}
              onClick={() => onChangeColors(preset.colors.slice(0, maxColors))}
              className="w-4 h-4 rounded-[6px] border border-white/25 hover:border-white hover:scale-110 transition-transform"
              style={{ background: buildCssGradientString(preset.colors, effectiveDir) }}
            />
          ))}
          {onReset && (
            <button
              type="button"
              onClick={onReset}
              title="Restablecer / quitar degradado"
              className="ml-0.5 p-1 rounded-[6px] text-[var(--studio-text-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-raised)] transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Main layout: balanced 2-column in wide panels, single compact column in Inspector sidebar */}
      <div
        className={
          compact
            ? 'space-y-3'
            : 'grid grid-cols-1 md:grid-cols-[214px_minmax(0,1fr)] gap-4 items-start'
        }
      >
        {/* Left / Top: Square 2D Preview + Direction Controls + Interactive Gradient Bar */}
        <div className="space-y-2.5">
          {/* Square 2D Gradient Canvas (Figma-style proportion) */}
          <div
            ref={previewRef}
            className={`relative w-full ${
              compact ? 'max-w-[200px]' : 'max-w-[214px]'
            } aspect-square mx-auto rounded-[6px] border border-[#474747] overflow-hidden select-none touch-none shadow-inner checkerboard-bg`}
          >
            <div className="absolute inset-0" style={{ background: cssGradient2D }} />

            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full pointer-events-none"
            >
              {effectiveDir === 'radial' && (
                <circle
                  cx={50}
                  cy={50}
                  r={40}
                  fill="none"
                  stroke="rgba(255,255,255,0.45)"
                  strokeWidth={1}
                  strokeDasharray="3 3"
                />
              )}
              <line
                x1={axis.x1}
                y1={axis.y1}
                x2={axis.x2}
                y2={axis.y2}
                stroke="rgba(255,255,255,0.9)"
                strokeWidth={1.3}
                strokeDasharray="3.5 3"
              />
            </svg>

            {safeColors.map((col, idx) => {
              const baseT = safeColors.length <= 1 ? 0.5 : idx / (safeColors.length - 1);
              const isDraggingThis = draggingIdx === idx && dragRatio !== null;
              const t = isDraggingThis && dragSourceRef.current === 'preview' ? dragRatio : baseT;
              const leftPct = axis.x1 + (axis.x2 - axis.x1) * t;
              const topPct = axis.y1 + (axis.y2 - axis.y1) * t;
              const isSelected = selectedIdx === idx;
              return (
                <button
                  key={`axis-node-${idx}`}
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    try {
                      e.currentTarget.setPointerCapture(e.pointerId);
                    } catch {
                      // Ignore environments where pointer capture is unavailable
                    }
                    dragSourceRef.current = 'preview';
                    dragStartPosRef.current = { x: e.clientX, y: e.clientY };
                    dragMovedRef.current = false;
                    activeIdxRef.current = idx;
                    setSelectedIdx(idx);
                    setDraggingIdx(idx);
                    setDragRatio(baseT);
                  }}
                  title={`Parada #${idx + 1} (${getStopPercent(idx, safeColors.length)}%) — Clic para editar color, arrastra sobre otro punto para reordenar`}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full touch-none shadow-none ${
                    isDraggingThis
                      ? 'cursor-grabbing ring-2 ring-[#5CA8FF] border-2 border-white scale-125 z-30 transition-none'
                      : isSelected
                      ? 'cursor-grab ring-2 ring-[#2f81f7] border-2 border-white scale-120 z-20 transition-transform'
                      : 'cursor-grab border-2 border-white/95 hover:scale-110 z-10 transition-transform'
                  }`}
                  style={{
                    left: `${leftPct}%`,
                    top: `${topPct}%`,
                    backgroundColor: resolvePreviewCssColor(col),
                  }}
                />
              );
            })}
          </div>

          {/* Direction Controls + Reverse Button */}
          <div className="flex items-center justify-between gap-1.5">
            {supportsDirection && onChangeDirection ? (
              <div className="flex-1 min-w-0 flex items-center bg-[var(--studio-deep)] border border-[var(--studio-hairline)] rounded-[8px] p-0.5 gap-0.5">
                {DIRECTION_OPTIONS.map(({ id, shortLabel, title: dirTitle, Icon }) => {
                  const active = direction === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onChangeDirection(id)}
                      title={dirTitle}
                      className={`flex-1 min-w-0 px-1 py-1 rounded-[6px] flex items-center justify-center gap-1 text-[10.5px] font-medium whitespace-nowrap transition-colors ${
                        active
                          ? 'bg-[var(--studio-accent)] text-white'
                          : 'text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-raised)]'
                      }`}
                    >
                      <Icon className="w-3 h-3 shrink-0" />
                      {!compact && <span className="truncate">{shortLabel}</span>}
                    </button>
                  );
                })}
              </div>
            ) : (
              <span className="flex-1 min-w-0 text-[11px] text-[var(--studio-text-secondary)] truncate">
                {directionHint || 'Vertical · arriba → abajo'}
              </span>
            )}

            <button
              type="button"
              onClick={handleReverse}
              disabled={safeColors.length < 2}
              title="Invertir orden de los colores"
              className="px-2 py-1 rounded-[8px] bg-[var(--studio-card-soft)] hover:bg-[var(--studio-deep)] border border-[var(--studio-hairline-strong)] disabled:opacity-35 text-[#E5E5E5] flex items-center gap-1 text-[11px] whitespace-nowrap shrink-0 transition-colors"
            >
              <ArrowLeftRight className="w-3.5 h-3.5 text-[var(--studio-text-muted)]" />
              <span>Invertir</span>
            </button>
          </div>

          {/* Interactive Gradient Track Slider */}
          <div className="px-1.5 pt-1 space-y-1.5">
            <div
              ref={barRef}
              onClick={(e) => {
                if (dragMovedRef.current || safeColors.length >= maxColors) return;
                const targetEl = e.target as HTMLElement;
                if (targetEl.closest('button')) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const ratio = (e.clientX - rect.left) / Math.max(1, rect.width);
                handleAddStopAt(ratio);
              }}
              title={
                safeColors.length < maxColors
                  ? 'Clic en la barra para añadir color · Arrastra un punto sobre otro para cambiar su orden'
                  : 'Clic en un punto para editar su color o arrastra sobre otro para reordenar'
              }
              className="relative h-3.5 rounded-full border border-[#4E4E4E] cursor-pointer select-none touch-none shadow-inner checkerboard-bg"
            >
              <div
                data-track="true"
                className="absolute inset-0 rounded-full"
                style={{ background: cssGradientBar }}
              />

              {safeColors.map((col, idx) => {
                const basePct = getStopPercent(idx, safeColors.length);
                const isDraggingThis = draggingIdx === idx && dragRatio !== null;
                const pct =
                  isDraggingThis && dragSourceRef.current === 'bar'
                    ? dragRatio * 100
                    : basePct;
                const isSelected = selectedIdx === idx;
                return (
                  <button
                    key={`bar-node-${idx}`}
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      try {
                        e.currentTarget.setPointerCapture(e.pointerId);
                      } catch {
                        // Ignore environments where pointer capture is unavailable
                      }
                      dragSourceRef.current = 'bar';
                      dragStartPosRef.current = { x: e.clientX, y: e.clientY };
                      dragMovedRef.current = false;
                      activeIdxRef.current = idx;
                      setSelectedIdx(idx);
                      setDraggingIdx(idx);
                      setDragRatio(basePct / 100);
                    }}
                    className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full touch-none shadow-none ${
                      isDraggingThis
                        ? 'cursor-grabbing ring-2 ring-[#5CA8FF] border-2 border-white scale-125 z-30 transition-none'
                        : isSelected
                        ? 'cursor-grab ring-2 ring-[#2f81f7] border-2 border-white scale-115 z-20 transition-transform'
                        : 'cursor-grab border-2 border-white/95 hover:scale-110 z-10 transition-transform'
                    }`}
                    style={{
                      left: `${pct}%`,
                      backgroundColor: resolvePreviewCssColor(col),
                    }}
                  />
                );
              })}
            </div>

            {safeColors.length >= 2 && (
              <div className="text-[10px] leading-snug text-[#949DA8]">
                {draggingIdx !== null
                  ? `Reordenando parada #${draggingIdx + 1} → posición ${getStopPercent(draggingIdx, safeColors.length)}%`
                  : `Mochy reparte los colores de forma uniforme (${safeColors
                      .map((_, i) => `${getStopPercent(i, safeColors.length)}%`)
                      .join(' · ')}); arrastra un punto sobre otro o usa ↑↓ para cambiar el orden.`}
              </div>
            )}
          </div>
        </div>

        {/* Right / Bottom: Stops List + Instant react-colorful Picker */}
        <div className="space-y-2.5 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-[#DFDFDF] whitespace-nowrap">
              Paradas ({safeColors.length}/{maxColors})
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setInlinePickerOpen((prev) => !prev)}
                className={`px-2 py-0.5 rounded-[6px] text-[11px] font-medium whitespace-nowrap transition-colors ${
                  inlinePickerOpen
                    ? 'bg-[var(--studio-accent)] text-white'
                    : 'bg-[var(--studio-card-soft)] text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)]'
                }`}
              >
                {inlinePickerOpen ? 'Ocultar paleta' : 'Editar color'}
              </button>
              {safeColors.length < maxColors && (
                <button
                  type="button"
                  onClick={() => handleAddStopAt()}
                  className="flex items-center gap-1 px-2 py-0.5 rounded-[6px] text-[11px] font-medium text-[var(--studio-text-muted)] hover:bg-[#2680eb]/20 whitespace-nowrap transition-colors"
                >
                  <Plus className="w-3 h-3" />
                  <span>Añadir</span>
                </button>
              )}
            </div>
          </div>

          <div className="space-y-1">
            {safeColors.map((col, idx) => {
              const pct = getStopPercent(idx, safeColors.length);
              const parsed = parseMochyColor(col, '#FFFFFF');
              const alphaPct = Math.round((parsed.isNone ? 0 : parsed.alpha) * 100);
              const isSelected = selectedIdx === idx;
              const hexDisplay =
                hexDrafts[idx] !== undefined
                  ? hexDrafts[idx]
                  : parsed.isToken
                  ? col.trim()
                  : parsed.hex6;
              const alphaDisplay =
                alphaDrafts[idx] !== undefined ? alphaDrafts[idx] : String(alphaPct);

              return (
                <div
                  key={`stop-row-${idx}`}
                  onClick={() => setSelectedIdx(idx)}
                  className={`flex items-center gap-1.5 p-1 rounded-[8px] border transition-colors ${
                    isSelected
                      ? 'bg-[#2B3544] border-[#2680eb]/65'
                      : 'bg-[var(--studio-card-soft)] border-[var(--studio-hairline)] hover:border-[#494949]'
                  }`}
                >
                  {/* Position % */}
                  <span
                    className="w-11 text-center py-1 rounded-[6px] bg-[#272727] border border-[var(--studio-hairline)] font-mono text-[10.5px] text-[#D6D6D6] tabular-nums shrink-0"
                    title="Mochy asigna % uniformes automáticamente; mueve la parada ↑↓ para cambiar su lugar"
                  >
                    {pct}%
                  </span>

                  {/* Swatch + Hex/Token + Opacity % */}
                  <div className="flex-1 min-w-0 flex items-center bg-[var(--studio-card-soft)] border border-[var(--studio-hairline-strong)] rounded-[6px] overflow-hidden">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedIdx(idx);
                        setInlinePickerOpen(true);
                      }}
                      title="Abrir selector rápido de color y opacidad"
                      className="relative w-6 h-6 shrink-0 border-r border-[var(--studio-hairline-strong)] overflow-hidden checkerboard-bg"
                    >
                      <span
                        className="absolute inset-0 block"
                        style={{ backgroundColor: resolvePreviewCssColor(col) }}
                      />
                    </button>

                    <input
                      type="text"
                      value={hexDisplay}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => {
                        const raw = e.target.value;
                        setHexDrafts((prev) => ({ ...prev, [idx]: raw }));
                        const t = raw.trim();
                        if (
                          /^#[0-9a-fA-F]{6}$/.test(t) ||
                          /^#[0-9a-fA-F]{8}$/.test(t) ||
                          (allowTokens && isMochyToken(t))
                        ) {
                          if (/^#[0-9a-fA-F]{6}$/.test(t)) {
                            updateStopColor(idx, formatMochyColor(t.toUpperCase(), parsed.alpha));
                          } else {
                            updateStopColor(idx, t);
                          }
                        }
                      }}
                      onBlur={() => {
                        setHexDrafts((prev) => {
                          const copy = { ...prev };
                          delete copy[idx];
                          return copy;
                        });
                      }}
                      spellCheck={false}
                      className="flex-1 min-w-0 bg-transparent px-1.5 py-0.5 font-mono text-[11px] text-[#F2F2F2] focus:outline-none"
                    />

                    {!parsed.isToken && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="flex items-center border-l border-[var(--studio-hairline)] px-1.5 shrink-0"
                        title="Opacidad de esta parada (0–100%)"
                      >
                        <input
                          type="text"
                          inputMode="numeric"
                          value={alphaDisplay}
                          onChange={(e) => {
                            const digits = e.target.value.replace(/[^0-9]/g, '');
                            setAlphaDrafts((prev) => ({ ...prev, [idx]: digits }));
                            if (digits !== '') {
                              const nextPct = Math.max(0, Math.min(100, parseInt(digits, 10)));
                              updateStopColor(idx, formatMochyColor(parsed.hex6, nextPct / 100));
                            }
                          }}
                          onBlur={() => {
                            setAlphaDrafts((prev) => {
                              const copy = { ...prev };
                              delete copy[idx];
                              return copy;
                            });
                          }}
                          className="w-8 bg-transparent text-right font-mono text-[11px] text-[#E4E4E4] focus:outline-none tabular-nums"
                        />
                        <span className="text-[10.5px] text-[#949494] ml-0.5 shrink-0">%</span>
                      </div>
                    )}
                  </div>

                  {/* Quick up/down reorder */}
                  {safeColors.length >= 2 && (
                    <div className="flex flex-col shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={(e) => {
                          e.stopPropagation();
                          moveStopByStep(idx, -1);
                        }}
                        title="Subir color en el degradado"
                        className="p-0.5 leading-none rounded-[6px] text-[var(--studio-text-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-raised)] disabled:opacity-20 disabled:pointer-events-none"
                      >
                        <ChevronUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === safeColors.length - 1}
                        onClick={(e) => {
                          e.stopPropagation();
                          moveStopByStep(idx, 1);
                        }}
                        title="Bajar color en el degradado"
                        className="p-0.5 leading-none rounded-[6px] text-[var(--studio-text-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-raised)] disabled:opacity-20 disabled:pointer-events-none"
                      >
                        <ChevronDown className="w-3 h-3" />
                      </button>
                    </div>
                  )}

                  {/* Remove stop */}
                  <button
                    type="button"
                    disabled={safeColors.length <= minColors}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemoveStop(idx);
                    }}
                    title={
                      safeColors.length <= minColors
                        ? `Mínimo ${minColors} colores`
                        : 'Quitar parada'
                    }
                    className="p-1 rounded-[6px] text-[var(--studio-text-muted)] hover:text-rose-700 dark:text-rose-300 hover:bg-rose-500/15 disabled:opacity-25 disabled:pointer-events-none transition-colors shrink-0"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Instant React-Colorful Interactive Color + Alpha Studio for the Selected Stop */}
          {inlinePickerOpen && safeColors[selectedIdx] !== undefined && (
            <div className="pt-2.5 mt-1 border-t border-[var(--studio-hairline)] space-y-2.5 mochy-colorful">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-[var(--studio-text)] truncate">
                  Parada #{selectedIdx + 1} · {getStopPercent(selectedIdx, safeColors.length)}%
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setModalPickerIdx(selectedIdx)}
                    title="Abrir selector avanzado ($var / CMYK / HSB)"
                    className="px-1.5 py-0.5 rounded-[6px] bg-[var(--studio-deep)] hover:bg-[var(--studio-deep)] border border-[var(--studio-hairline-strong)] text-[10.5px] text-[var(--studio-text-secondary)] flex items-center gap-1 whitespace-nowrap"
                  >
                    <Pipette className="w-3 h-3 text-[var(--studio-text-muted)]" />
                    <span>Avanzado</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setInlinePickerOpen(false)}
                    title="Cerrar paleta"
                    className="p-0.5 rounded-[6px] text-[var(--studio-text-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-raised)]"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <HexAlphaColorPicker
                color={activeColorfulHex}
                onChange={(nextCssHex8) => {
                  updateStopColor(selectedIdx, rgbaHex8ToMochy(nextCssHex8));
                }}
              />

              {/* Direct opacity slider for effortless alpha control */}
              <div className="flex items-center gap-2">
                <span className="text-[10.5px] text-[var(--studio-text-secondary)] whitespace-nowrap shrink-0">
                  Opacidad
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={activeAlphaPct}
                  onChange={(e) => {
                    const pctVal = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                    updateStopColor(selectedIdx, formatMochyColor(activeParsed.hex6, pctVal / 100));
                  }}
                  className="studio-slider flex-1 min-w-0"
                />
                <span className="w-9 text-right font-mono text-[10.5px] text-[var(--studio-text)] tabular-nums shrink-0">
                  {activeAlphaPct}%
                </span>
              </div>

              {/* Quick swatches & optional Mochy tokens */}
              <div className="flex flex-wrap items-center gap-1.5">
                {QUICK_STOP_SWATCHES.map((sw) => (
                  <button
                    key={sw.value}
                    type="button"
                    title={sw.label}
                    onClick={() => updateStopColor(selectedIdx, sw.value)}
                    className="relative w-5 h-5 rounded-[8px] border border-white/25 hover:border-white hover:scale-110 transition-transform overflow-hidden checkerboard-bg"
                  >
                    <span
                      className="absolute inset-0 block"
                      style={{ backgroundColor: resolvePreviewCssColor(sw.value) }}
                    />
                  </button>
                ))}
                {allowTokens &&
                  QUICK_TOKENS.map((tok) => (
                    <button
                      key={tok}
                      type="button"
                      onClick={() => updateStopColor(selectedIdx, tok)}
                      className={`px-1.5 py-0.5 rounded-[6px] text-[10px] font-mono border whitespace-nowrap transition-colors ${
                        activeColor.trim() === tok
                          ? 'bg-[var(--studio-accent)] border-[#2680eb] text-white'
                          : 'bg-[var(--studio-deep)] border-[var(--studio-hairline-strong)] text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] hover:border-[var(--studio-hairline-strong)]'
                      }`}
                    >
                      {tok}
                    </button>
                  ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Advanced Studio Color Picker Modal (for $var, CMYK, HSB) */}
      {modalPickerIdx !== null && safeColors[modalPickerIdx] !== undefined && (
        <StudioColorPickerModal
          open={true}
          title={`Color parada #${modalPickerIdx + 1}`}
          value={safeColors[modalPickerIdx]}
          fallback="#FFFFFF"
          allowAlpha={true}
          allowTokens={allowTokens}
          allowNone={false}
          onConfirm={(nextCol) => {
            updateStopColor(modalPickerIdx, nextCol);
            setModalPickerIdx(null);
          }}
          onClose={() => setModalPickerIdx(null)}
        />
      )}
    </div>
  );
};
