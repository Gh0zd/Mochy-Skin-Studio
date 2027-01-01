import React, { useState } from 'react';
import { ChevronRight } from 'lucide-react';

export interface CollapsibleSectionProps {
  title: string;
  summary?: string;
  tooltip?: string;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (next: boolean) => void;
  rightSlot?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  subtle?: boolean;
}

export const CollapsibleSection: React.FC<CollapsibleSectionProps> = ({
  title,
  summary,
  tooltip,
  defaultOpen = false,
  open,
  onOpenChange,
  rightSlot,
  children,
  className = '',
  bodyClassName = '',
  subtle = false,
}) => {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const isControlled = open !== undefined;
  const isOpen = isControlled ? open : internalOpen;

  const toggle = () => {
    const next = !isOpen;
    if (!isControlled) setInternalOpen(next);
    onOpenChange?.(next);
  };

  return (
    <div className={`rounded-[4px] border border-[#424242] bg-[#2E2E2E] overflow-hidden ${className}`}>
      <div
        className={`flex items-center gap-2 px-2.5 py-2 min-w-0 bg-[#323232] hover:bg-[#3A3A3A] transition-colors duration-150 ${
          isOpen ? 'border-b border-[#3D3D3D]' : ''
        }`}
      >
        <button
          type="button"
          onClick={toggle}
          title={tooltip || title}
          aria-expanded={isOpen}
          className="flex-1 min-w-0 flex items-center gap-1.5 text-left cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[#2680EB] rounded-[3px]"
        >
          <ChevronRight
            className={`w-3.5 h-3.5 text-[#9A9A9A] shrink-0 transition-transform duration-150 ${
              isOpen ? 'rotate-90 text-[#ECECEC]' : ''
            }`}
          />
          <span className="text-[11.5px] font-semibold text-[#EAEAEA] truncate">
            {title}
          </span>
          {summary && !isOpen && (
            <span className="ml-auto px-1.5 py-0.5 rounded-[3px] bg-[#242424] border border-[#464646] text-[10px] font-mono tabular-nums text-[#BDBDBD] truncate max-w-[46%]">
              {summary}
            </span>
          )}
        </button>
        {rightSlot && (
          <div className="shrink-0 flex items-center gap-1.5">{rightSlot}</div>
        )}
      </div>

      {isOpen && (
        <div className={`px-2.5 py-2.5 space-y-2.5 bg-[#2B2B2B] ${bodyClassName}`}>
          {children}
        </div>
      )}
    </div>
  );
};
