import React from 'react';

interface IncludeModuleToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  checkedLabel?: string;
  uncheckedLabel?: string;
  compact?: boolean;
  title?: string;
}

export const IncludeModuleToggle: React.FC<IncludeModuleToggleProps> = ({
  checked,
  onChange,
  label,
  checkedLabel = 'Incluir en el ZIP',
  uncheckedLabel = 'No incluir (omitido)',
  compact = false,
  title,
}) => {
  const displayText = label
    ? `${label}: ${checked ? 'Sí' : 'No'}`
    : checked
      ? checkedLabel
      : uncheckedLabel;

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      title={
        title ||
        (checked
          ? 'Activado: se incluirá al exportar tu skin'
          : 'Desactivado: no se incluirá al exportar (tus cambios se guardan)')
      }
      onClick={() => onChange(!checked)}
      className={`group inline-flex items-center gap-2 rounded-[8px] border transition-colors duration-150 shrink-0 select-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2f81f7]/60 active:scale-[0.98] ${
        compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1.5 text-[12px]'
      } ${
        checked
          ? 'bg-[var(--studio-raised)] hover:bg-[var(--studio-hover)] border-[var(--studio-hairline-strong)] text-[var(--studio-text)]'
          : 'bg-[var(--studio-bg)] hover:bg-[var(--studio-card)] border-[var(--studio-hairline)] text-[var(--studio-text-muted)] hover:text-[var(--studio-text)]'
      }`}
    >
      <span
        aria-hidden="true"
        className={`relative inline-flex items-center rounded-full border transition-colors duration-150 shrink-0 ${
          compact ? 'w-7 h-4' : 'w-8 h-[18px]'
        } ${
          checked
            ? 'bg-[#2680EB] border-[#4EA1FF] shadow-[0_0_8px_rgba(38,128,235,0.35)]'
            : 'bg-[#232323] border-[#525252] group-hover:border-[#6A6A6A]'
        }`}
      >
        <span
          className={`inline-block rounded-full transition-transform duration-150 ${
            compact ? 'w-3 h-3' : 'w-3.5 h-3.5'
          } ${
            checked
              ? compact
                ? 'translate-x-[13px] bg-white'
                : 'translate-x-[15px] bg-white'
              : 'translate-x-[1px] bg-[#A8A8A8] group-hover:bg-white'
          }`}
        />
      </span>
      <span className="font-medium whitespace-nowrap leading-none">{displayText}</span>
    </button>
  );
};
