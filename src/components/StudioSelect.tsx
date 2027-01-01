import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';

export interface StudioSelectOption {
  value: string;
  label: string;
  hint?: string;
}

export interface StudioSelectGroup {
  label: string;
  options: StudioSelectOption[];
}

interface StudioSelectProps {
  value: string;
  onChange: (value: string) => void;
  options?: StudioSelectOption[];
  groups?: StudioSelectGroup[];
  placeholder?: string;
  compact?: boolean;
  mono?: boolean;
  accentValue?: boolean;
  className?: string;
  ariaLabel?: string;
}

export const StudioSelect: React.FC<StudioSelectProps> = ({
  value,
  onChange,
  options = [],
  groups = [],
  placeholder = 'Seleccionar...',
  compact = false,
  mono = false,
  accentValue = false,
  className = '',
  ariaLabel,
}) => {
  const [open, setOpen] = useState(false);
  const [menuStyle, setMenuStyle] = useState<{
    top?: number;
    bottom?: number;
    left: number;
    width: number;
    maxHeight: number;
  } | null>(null);

  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const listboxId = useId();

  const flatOptions = useMemo(() => {
    const all: StudioSelectOption[] = [...options];
    for (const g of groups) {
      all.push(...g.options);
    }
    return all;
  }, [options, groups]);

  const selectedOption = flatOptions.find((opt) => opt.value === value);

  const updateMenuPosition = () => {
    const btn = buttonRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const margin = 8;
    const minWidth = Math.max(rect.width, 216);
    const desiredWidth = Math.min(minWidth, viewportW - margin * 2);
    const spaceBelow = viewportH - rect.bottom - margin;
    const spaceAbove = rect.top - margin;
    const openUpward = spaceBelow < 220 && spaceAbove > spaceBelow;
    const availableSpace = Math.max(140, Math.min(340, openUpward ? spaceAbove : spaceBelow));
    const left = Math.max(margin, Math.min(rect.left, viewportW - desiredWidth - margin));

    setMenuStyle(
      openUpward
        ? {
            bottom: viewportH - rect.top + 3,
            left,
            width: desiredWidth,
            maxHeight: availableSpace,
          }
        : {
            top: rect.bottom + 3,
            left,
            width: desiredWidth,
            maxHeight: availableSpace,
          }
    );
  };

  useEffect(() => {
    if (!open) return;
    updateMenuPosition();

    const handlePointerDown = (ev: MouseEvent) => {
      const target = ev.target as Node | null;
      if (
        buttonRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };

    const handleKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };

    const handleScrollOrResize = (ev: Event) => {
      if (menuRef.current && ev.target instanceof Node && menuRef.current.contains(ev.target)) {
        return;
      }
      setOpen(false);
    };

    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [open]);

  const handleSelect = (nextValue: string) => {
    onChange(nextValue);
    setOpen(false);
    buttonRef.current?.focus();
  };

  const renderOptionRow = (opt: StudioSelectOption) => {
    const isSelected = opt.value === value;
    return (
      <button
        key={opt.value}
        type="button"
        role="option"
        aria-selected={isSelected}
        onClick={() => handleSelect(opt.value)}
        className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 text-left transition-colors ${
          isSelected
            ? 'bg-[var(--studio-accent)] text-white'
            : 'text-[var(--studio-text)] hover:bg-[var(--studio-raised)] hover:text-[var(--studio-text)]'
        }`}
      >
        <span className="flex items-center gap-1.5 min-w-0">
          <span className="w-3 h-3 flex items-center justify-center shrink-0">
            {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={2.5} />}
          </span>
          <span className={`truncate text-[11px] ${mono ? 'font-mono' : ''}`}>
            {opt.label}
          </span>
        </span>
        {opt.hint && (
          <span
            className={`shrink-0 font-mono text-[9.5px] ${
              isSelected ? 'text-white/85' : 'text-[var(--studio-text-muted)]'
            }`}
          >
            {opt.hint}
          </span>
        )}
      </button>
    );
  };

  return (
    <div className={`relative ${className}`}>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-label={ariaLabel}
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full flex items-center justify-between gap-1.5 rounded-[6px] border text-left transition-colors focus-visible:outline-none ${
          compact ? 'px-1.5 py-0.5 text-[10.5px]' : 'px-2 py-1 text-[11px]'
        } ${
          open
            ? 'bg-[var(--studio-card-soft)] border-[var(--studio-accent)] text-[var(--studio-text)]'
            : 'bg-[var(--studio-bg)] hover:bg-[var(--studio-bg)] border-[var(--studio-hairline)] hover:border-[#5C5C5C] text-[var(--studio-text)]'
        }`}
      >
        <span
          className={`truncate ${mono ? 'font-mono' : ''} ${
            accentValue ? 'text-[var(--studio-text-muted)]' : selectedOption ? 'text-[var(--studio-text)]' : 'text-[var(--studio-text-muted)]'
          }`}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`w-3 h-3 shrink-0 transition-transform ${
            open ? 'rotate-180 text-[var(--studio-text-muted)]' : 'text-[var(--studio-text-muted)]'
          }`}
        />
      </button>

      {open &&
        menuStyle &&
        createPortal(
          <div
            ref={menuRef}
            id={listboxId}
            role="listbox"
            style={{
              position: 'fixed',
              ...(menuStyle.top !== undefined ? { top: menuStyle.top } : {}),
              ...(menuStyle.bottom !== undefined ? { bottom: menuStyle.bottom } : {}),
              left: menuStyle.left,
              width: menuStyle.width,
              maxHeight: menuStyle.maxHeight,
              zIndex: 9999,
            }}
            className="overflow-y-auto bg-[var(--studio-card)] border border-[var(--studio-hairline-strong)] rounded-[6px] shadow-[var(--studio-shadow-pop)] py-1"
          >
            {options.length > 0 && <div>{options.map(renderOptionRow)}</div>}
            {groups.map((group, gIdx) => {
              if (group.options.length === 0) return null;
              const needsDivider = options.length > 0 || gIdx > 0;
              return (
                <div
                  key={group.label}
                  className={needsDivider ? 'mt-1 pt-1 border-t border-[var(--studio-hairline)]' : ''}
                >
                  <div className="px-2.5 py-1 text-[10px] font-medium text-[var(--studio-text-muted)]">
                    {group.label}
                  </div>
                  <div>{group.options.map(renderOptionRow)}</div>
                </div>
              );
            })}
          </div>,
          document.body
        )}
    </div>
  );
};
