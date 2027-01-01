import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import { LANGUAGE_OPTIONS } from '../i18n/languages';
import { useI18n } from '../i18n/I18nContext';
import { FlagIcon } from './FlagIcon';

export interface LanguageSelectorProps {
  variant?: 'header' | 'mobile-row';
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  variant = 'header',
}) => {
  const { language, languageOption, setLanguage, t } = useI18n();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [isCompactViewport, setIsCompactViewport] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );
  const activeOptionRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(max-width: 639px)');
    const update = () => setIsCompactViewport(mq.matches);
    update();
    if (mq.addEventListener) {
      mq.addEventListener('change', update);
      return () => mq.removeEventListener('change', update);
    }
    mq.addListener(update);
    return () => mq.removeListener(update);
  }, []);

  const useMobileSheet = variant === 'mobile-row' || isCompactViewport;

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    const scrollTimer = window.setTimeout(() => {
      activeOptionRef.current?.scrollIntoView({ block: 'nearest' });
    }, 60);
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
      window.clearTimeout(scrollTimer);
    };
  }, [open]);

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return LANGUAGE_OPTIONS;
    return LANGUAGE_OPTIONS.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        opt.code.toLowerCase().includes(q) ||
        opt.shortCode.toLowerCase().includes(q) ||
        opt.browserTags.some((tag) => tag.toLowerCase().includes(q))
    );
  }, [query]);

  const handleSelect = (code: (typeof LANGUAGE_OPTIONS)[number]['code']) => {
    setLanguage(code);
    setOpen(false);
  };

  return (
    <div className={variant === 'mobile-row' ? 'w-full' : 'relative shrink-0'}>
      {variant === 'mobile-row' ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={`${t.languageLabel}: ${languageOption.label}`}
          aria-expanded={open}
          aria-haspopup="dialog"
          className="w-full min-h-[48px] px-3.5 py-2.5 rounded-[8px] bg-[var(--studio-card)] border border-[var(--studio-hairline-strong)]/70 hover:border-[#606060] active:bg-[var(--studio-raised)] flex items-center justify-between gap-3 transition-colors"
        >
          <span className="text-xs font-medium text-[var(--studio-text)] shrink-0">
            {t.languageLabel}
          </span>
          <span
            data-no-translate="true"
            className="flex items-center gap-2 min-w-0 text-[var(--studio-text-secondary)]"
          >
            <FlagIcon code={language} className="w-[20px] h-[14px] shrink-0" />
            <span dir="auto" className="text-xs truncate max-w-[140px]">
              {languageOption.label}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-[var(--studio-text-muted)] shrink-0" />
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          title={`${t.languageLabel}: ${languageOption.label}`}
          aria-label={`${t.languageLabel}: ${languageOption.label}`}
          aria-expanded={open}
          aria-haspopup={useMobileSheet ? 'dialog' : 'listbox'}
          className={`h-8 flex items-center gap-1.5 px-2.5 rounded-[8px] border text-xs transition-colors whitespace-nowrap shrink-0 ${
            open
              ? 'bg-[var(--studio-raised)] border-[var(--studio-hairline-strong)] text-[var(--studio-text)]'
              : 'bg-transparent border-[var(--studio-hairline)] hover:bg-[var(--studio-raised)] text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)]'
          }`}
        >
          <FlagIcon code={language} className="w-[18px] h-[12px]" />
          <ChevronDown className="w-3 h-3 text-[var(--studio-text-muted)]" />
        </button>
      )}

      {/* Desktop anchored dropdown */}
      {open && !useMobileSheet && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div
            role="listbox"
            aria-label={t.languageLabel}
            className="absolute right-0 top-10 w-56 max-h-[min(75dvh,500px)] flex flex-col bg-[var(--studio-card)] border border-[var(--studio-hairline-strong)] rounded-[6px] shadow-[0_16px_40px_rgba(0,0,0,0.5)] overflow-hidden z-50"
          >
            <div className="px-3 py-2 border-b border-[var(--studio-hairline)] shrink-0">
              <span className="text-[11px] font-medium text-[var(--studio-text-muted)]">
                {t.languageLabel}
              </span>
            </div>
            <div
              data-no-translate="true"
              className="overflow-y-auto p-1 studio-scroll-area"
            >
              {LANGUAGE_OPTIONS.map((option) => {
                const active = option.code === language;
                return (
                  <button
                    key={option.code}
                    ref={active ? activeOptionRef : undefined}
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => handleSelect(option.code)}
                    className={`w-full px-2.5 py-1.5 [@media(pointer:coarse)]:py-2.5 rounded-[8px] text-left text-xs flex items-center justify-between gap-2 transition-colors ${
                      active
                        ? 'bg-[var(--studio-raised)] text-[var(--studio-text)] font-medium'
                        : 'text-[var(--studio-text-secondary)] hover:bg-[var(--studio-raised)]/60 hover:text-[var(--studio-text)]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <FlagIcon code={option.code} className="w-5 h-3.5 shrink-0" />
                      <span dir="auto" className="truncate">
                        {option.label}
                      </span>
                    </span>
                    {active && (
                      <Check className="w-3.5 h-3.5 text-[var(--studio-accent)] shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* Adaptive mobile sheet rendered in portal so it is never clipped by parent sheets */}
      {useMobileSheet &&
        typeof document !== 'undefined' &&
        createPortal(
          <MotionConfig reducedMotion="user">
            <AnimatePresence>
              {open && (
                <motion.div
                  key="lang-mobile-backdrop"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  onClick={() => setOpen(false)}
                  className="fixed inset-0 z-[90] bg-black/70 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
                >
                  <motion.div
                    key="lang-mobile-sheet"
                    role="dialog"
                    aria-modal="true"
                    aria-label={t.languageLabel}
                    initial={{ y: '100%', opacity: 0.9 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: '100%', opacity: 0.85 }}
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                    onClick={(e) => e.stopPropagation()}
                    className="w-full max-w-md max-h-[82dvh] sm:max-h-[78dvh] flex flex-col bg-[var(--studio-card)] border-t sm:border border-[var(--studio-hairline-strong)] rounded-t-[14px] sm:rounded-[8px] shadow-[0_-12px_40px_rgba(0,0,0,0.55)] overflow-hidden"
                  >
                    {/* Grab handle for portrait bottom sheet */}
                    <div className="pt-2.5 pb-1 flex justify-center sm:hidden shrink-0">
                      <span
                        aria-hidden="true"
                        className="w-10 h-1 rounded-full bg-[var(--studio-hairline)]"
                      />
                    </div>

                    {/* Header */}
                    <div className="px-4 py-2.5 border-b border-[var(--studio-hairline)] flex items-center justify-between gap-2 shrink-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <FlagIcon code={language} className="w-5 h-3.5 shrink-0" />
                        <span className="text-sm font-medium text-[var(--studio-text)] truncate">
                          {t.languageLabel}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setOpen(false)}
                        aria-label={t.cancel}
                        className="w-8 h-8 rounded-[8px] flex items-center justify-center text-[var(--studio-text-muted)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-raised)] transition-colors shrink-0"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Quick filter input */}
                    <div className="px-3.5 pt-2.5 pb-2 border-b border-[var(--studio-hairline)] shrink-0">
                      <div className="relative flex items-center">
                        <Search className="w-3.5 h-3.5 text-[var(--studio-text-muted)] absolute left-3 pointer-events-none" />
                        <input
                          type="text"
                          value={query}
                          onChange={(e) => setQuery(e.target.value)}
                          placeholder="Buscar"
                          className="w-full h-10 pl-8 pr-8 rounded-[8px] bg-[var(--studio-bg)] border border-[var(--studio-hairline)] focus:border-[var(--studio-accent)] focus:outline-none text-sm text-[var(--studio-text)] placeholder-[#85858b]"
                        />
                        {query && (
                          <button
                            type="button"
                            onClick={() => setQuery('')}
                            aria-label="Limpiar"
                            className="absolute right-2 w-6 h-6 rounded-[6px] flex items-center justify-center text-[var(--studio-text-muted)] hover:text-[var(--studio-text)]"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Touch-friendly scrollable list */}
                    <div
                      role="listbox"
                      aria-label={t.languageLabel}
                      data-no-translate="true"
                      className="flex-1 overflow-y-auto overscroll-contain p-2 space-y-0.5 safe-pb studio-scroll-area"
                    >
                      {filteredOptions.map((option) => {
                        const active = option.code === language;
                        return (
                          <button
                            key={option.code}
                            ref={active ? activeOptionRef : undefined}
                            type="button"
                            role="option"
                            aria-selected={active}
                            onClick={() => handleSelect(option.code)}
                            className={`w-full min-h-[44px] px-3 py-2 rounded-[8px] text-left flex items-center justify-between gap-3 transition-colors ${
                              active
                                ? 'bg-[var(--studio-raised)] text-[var(--studio-text)] font-medium'
                                : 'bg-transparent text-[var(--studio-text-secondary)] hover:bg-[var(--studio-raised)]/60 hover:text-[var(--studio-text)]'
                            }`}
                          >
                            <span className="flex items-center gap-3 min-w-0">
                              <FlagIcon
                                code={option.code}
                                className="w-6 h-4 shrink-0"
                              />
                              <span dir="auto" className="text-sm truncate">
                                {option.label}
                              </span>
                            </span>
                            <span className="flex items-center gap-2 shrink-0">
                              <span className="text-[11px] font-mono text-[var(--studio-text-muted)]">
                                {option.shortCode}
                              </span>
                              {active && (
                                <Check className="w-4 h-4 text-[var(--studio-accent)] shrink-0" />
                              )}
                            </span>
                          </button>
                        );
                      })}
                      {filteredOptions.length === 0 && (
                        <div className="py-8 text-center text-xs text-[var(--studio-text-muted)]">
                          —
                        </div>
                      )}
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </MotionConfig>,
          document.body
        )}
    </div>
  );
};
