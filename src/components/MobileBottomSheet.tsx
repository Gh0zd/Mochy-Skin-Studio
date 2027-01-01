import React, { useRef, useState } from 'react';
import { Maximize2, Minimize2, X } from 'lucide-react';

export type MobileSheetHeight = 'half' | 'full';

interface MobileBottomSheetProps {
  open: boolean;
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  height: MobileSheetHeight;
  onChangeHeight: (next: MobileSheetHeight) => void;
  onClose: () => void;
  /** Optional bar placed just above the scrollable body (e.g., sub-tabs) */
  headerExtras?: React.ReactNode;
  /** Space reserved below the sheet for the persistent mobile bottom nav */
  bottomOffsetClass?: string;
  children: React.ReactNode;
}

export const MobileBottomSheet: React.FC<MobileBottomSheetProps> = ({
  open,
  title,
  subtitle,
  icon,
  height,
  onChangeHeight,
  onClose,
  headerExtras,
  bottomOffsetClass = 'bottom-[60px]',
  children,
}) => {
  const [dragDeltaY, setDragDeltaY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartYRef = useRef<number | null>(null);

  if (!open) return null;

  const baseHeightCss = height === 'full' ? '86dvh' : '52dvh';
  const maxHeightCss = 'calc(100dvh - 56px - 60px)';

  const handleDragStart = (e: React.PointerEvent<HTMLDivElement>) => {
    dragStartYRef.current = e.clientY;
    setIsDragging(true);
    setDragDeltaY(0);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture unsupported
    }
  };

  const handleDragMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartYRef.current === null) return;
    const delta = e.clientY - dragStartYRef.current;
    // Allow upward stretch slightly for tactile feel, full downward pull
    setDragDeltaY(Math.max(-140, delta));
  };

  const handleDragEnd = () => {
    if (dragStartYRef.current === null) return;
    const delta = dragDeltaY;
    dragStartYRef.current = null;
    setIsDragging(false);
    setDragDeltaY(0);

    if (delta < -60 && height === 'half') {
      onChangeHeight('full');
    } else if (delta > 110 && height === 'half') {
      onClose();
    } else if (delta > 70 && height === 'full') {
      onChangeHeight('half');
    }
  };

  return (
    <div
      className={`fixed inset-x-0 top-0 ${bottomOffsetClass} z-40 flex flex-col justify-end pointer-events-none`}
      aria-modal="true"
      role="dialog"
      aria-label={title}
    >
      {/* Dimmed backdrop so canvas stays visually readable behind half sheet */}
      <button
        type="button"
        aria-label="Cerrar panel"
        onClick={onClose}
        className={`absolute inset-0 pointer-events-auto transition-opacity duration-200 ${
          height === 'full' ? 'bg-black/65' : 'bg-black/35'
        }`}
      />

      {/* Slide-up sheet surface */}
      <div
        className="mobile-sheet-enter relative w-full bg-[var(--studio-deep)] border-t border-[#4E4E4E] rounded-t-2xl shadow-[0_-12px_36px_rgba(0,0,0,0.55)] flex flex-col overflow-hidden pointer-events-auto"
        style={{
          height: baseHeightCss,
          maxHeight: maxHeightCss,
          transform: dragDeltaY > 0 ? `translateY(${dragDeltaY}px)` : dragDeltaY < 0 ? `translateY(${Math.round(dragDeltaY * 0.2)}px)` : 'translateY(0)',
          transition: isDragging
            ? 'none'
            : 'transform 200ms cubic-bezier(0.16, 1, 0.3, 1), height 220ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle zone */}
        <div
          onPointerDown={handleDragStart}
          onPointerMove={handleDragMove}
          onPointerUp={handleDragEnd}
          onPointerCancel={handleDragEnd}
          onDoubleClick={() => onChangeHeight(height === 'full' ? 'half' : 'full')}
          className="shrink-0 pt-2.5 pb-1.5 flex items-center justify-center cursor-grab active:cursor-grabbing select-none touch-none"
        >
          <span className="w-11 h-1.5 rounded-full bg-[#707070]" />
        </div>

        {/* Sheet header */}
        <div className="shrink-0 px-3.5 pb-2 border-b border-[var(--studio-hairline)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {icon && <span className="shrink-0 text-[var(--studio-accent)]">{icon}</span>}
            <div className="min-w-0">
              <h3 className="text-[13px] font-semibold text-[#F4F4F4] truncate leading-tight">
                {title}
              </h3>
              {subtitle && (
                <p className="text-[10px] text-[var(--studio-text-secondary)] truncate leading-tight mt-0.5">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onChangeHeight(height === 'full' ? 'half' : 'full')}
              title={height === 'full' ? 'Contraer panel' : 'Expandir panel'}
              aria-label={height === 'full' ? 'Contraer panel' : 'Expandir panel'}
              className="w-10 h-10 rounded-lg flex items-center justify-center text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-raised)] active:bg-[var(--studio-raised)] transition-colors"
            >
              {height === 'full' ? (
                <Minimize2 className="w-4 h-4" />
              ) : (
                <Maximize2 className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              title="Cerrar panel"
              aria-label="Cerrar panel"
              className="w-10 h-10 rounded-lg flex items-center justify-center text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-raised)] active:bg-[var(--studio-raised)] transition-colors"
            >
              <X className="w-4.5 h-4.5" />
            </button>
          </div>
        </div>

        {headerExtras && (
          <div className="shrink-0 border-b border-[var(--studio-hairline)] bg-[var(--studio-bg)] px-2.5 py-1.5">
            {headerExtras}
          </div>
        )}

        {/* Scrollable body */}
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden studio-scroll-area bg-[var(--studio-card)] pb-4">
          {children}
        </div>
      </div>
    </div>
  );
};
