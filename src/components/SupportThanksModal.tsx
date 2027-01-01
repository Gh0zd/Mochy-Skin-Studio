import React from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { X } from 'lucide-react';

interface SupportThanksModalProps {
  open: boolean;
  onClose: () => void;
}

export const SupportThanksModal: React.FC<SupportThanksModalProps> = ({ open, onClose }) => {
  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {open && (
          <motion.div
            key="support-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-2.5 sm:p-4"
            onClick={onClose}
          >
            <motion.div
              key="support-modal-card"
              role="dialog"
              aria-modal="true"
              aria-labelledby="support-thanks-title"
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 6 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className="relative w-full max-w-sm max-h-[90dvh] flex flex-col bg-[#2D2D2D] border border-[#4A4A4A] rounded-[8px] shadow-[0_24px_60px_rgba(0,0,0,0.72)] overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="px-4 py-3 border-b border-[#1E1E1E] bg-[#363636] flex items-center justify-between">
                <div className="flex items-center gap-2 min-w-0">
                  <img
                    src="/brand/taco.svg"
                    alt=""
                    className="w-4.5 h-4.5 shrink-0"
                  />
                  <h3
                    id="support-thanks-title"
                    className="text-[13px] font-semibold text-[#F0F0F0] truncate"
                  >
                    Gracias por usar Mochy Skin Studio
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Cerrar"
                  className="p-1 rounded-[4px] hover:bg-[#494949] text-[#A8A8A8] hover:text-white shrink-0 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Body */}
              <div className="p-6 flex flex-col items-center text-center gap-4 overflow-y-auto bg-gradient-to-b from-[#323232] to-[#262626]">
                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-amber-500/20 via-orange-500/12 to-transparent border border-amber-400/35 shadow-[0_8px_28px_rgba(245,158,11,0.2)] flex items-center justify-center shrink-0">
                  <img
                    src="/brand/taco.svg"
                    alt="Taco"
                    className="gracias-taco-invite w-12 h-12 drop-shadow-[0_6px_12px_rgba(0,0,0,0.45)]"
                  />
                </div>

                {/* Message */}
                <p className="text-[13px] leading-relaxed text-[#CFCFCF] max-w-[280px]">
                  Hecho para la comunidad con mucho amor. Si te es útil, ¡invítame un taco!
                </p>

                {/* Ko-fi CTA button */}
                <motion.a
                  href="https://ko-fi.com/ghozd"
                  target="_blank"
                  rel="noopener noreferrer"
                  data-no-translate="true"
                  whileTap={{ scale: 0.97 }}
                  className="gracias-kofi-btn inline-flex items-center justify-center gap-2.5 h-11 px-6 rounded-[8px] text-white font-semibold text-[13.5px] tracking-wide"
                >
                  <span aria-hidden="true" className="gracias-kofi-sheen" />
                  <img
                    src="/brand/kofi.svg"
                    alt=""
                    className="gracias-kofi-icon w-5 h-4.5 shrink-0 relative z-10"
                  />
                  <span className="relative z-10">Buy me a taco</span>
                </motion.a>

                {/* Subtle external note */}
                <span className="text-[11px] text-[#8F8F8F]">
                  Se abre en Ko-fi en una pestaña nueva.
                </span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
};
