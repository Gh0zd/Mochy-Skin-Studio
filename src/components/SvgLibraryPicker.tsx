import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Code2, Loader2, Search, Sparkles, X } from 'lucide-react';
import {
  BUILT_IN_SVG_ICONS,
  FreeIconCollectionFilter,
  parseSvgCodeToMochyPath,
  rasterizeSvgCodeToPngDataUrl,
  searchFreeSvgLibrary,
  SvgLibraryIcon,
} from '../utils/svgIconUtils';
import { RangeNumberInput } from './RangeNumberInput';

interface SvgLibraryPickerProps {
  svgPathD?: string;
  svgRawCode?: string;
  viewBox?: string;
  svgStrokeWidth?: number;
  onChangeSvg: (patch: {
    svgPathD: string;
    svgRawCode?: string;
    viewBox?: string;
    svgStrokeWidth?: number;
  }, label?: string) => void;
  onUseAsPng?: (pngDataUrl: string) => void;
}

const QUICK_SEARCH_TAGS = [
  { label: 'Música', q: 'music' },
  { label: 'Corazón', q: 'heart' },
  { label: 'Estrella', q: 'star' },
  { label: 'Play', q: 'play' },
  { label: 'Vinilo', q: 'disc' },
  { label: 'Fuego', q: 'flame' },
  { label: 'Brillo', q: 'sparkle' },
  { label: 'Luna', q: 'moon' },
  { label: 'Onda', q: 'wave' },
  { label: 'Auricular', q: 'headphones' },
];

const COLLECTIONS: { id: FreeIconCollectionFilter; label: string }[] = [
  { id: 'all', label: 'Todas' },
  { id: 'lucide', label: 'Lucide' },
  { id: 'mdi', label: 'Material' },
  { id: 'solar', label: 'Solar' },
  { id: 'tabler', label: 'Tabler' },
  { id: 'ph', label: 'Phosphor' },
];

export const SvgLibraryPicker: React.FC<SvgLibraryPickerProps> = ({
  svgPathD,
  svgRawCode,
  viewBox,
  svgStrokeWidth,
  onChangeSvg,
  onUseAsPng,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [collection, setCollection] = useState<FreeIconCollectionFilter>('all');
  const [remoteIcons, setRemoteIcons] = useState<SvgLibraryIcon[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [convertingPng, setConvertingPng] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const codeDisplay = svgRawCode !== undefined ? svgRawCode : svgPathD || '';
  const parsedPreview = useMemo(() => parseSvgCodeToMochyPath(codeDisplay), [codeDisplay]);

  const effectiveD = svgPathD || parsedPreview.d || '';
  const effectiveVb = viewBox || parsedPreview.viewBox || '0 0 24 24';
  const effectiveStroke = svgStrokeWidth ?? 0;

  // Debounced Iconify live search (zero API key required)
  useEffect(() => {
    if (!modalOpen) return;
    const clean = query.trim();
    if (!clean) {
      setRemoteIcons(null);
      setErrorMsg(null);
      setLoading(false);
      return;
    }

    const timer = window.setTimeout(async () => {
      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      setLoading(true);
      setErrorMsg(null);
      try {
        const res = await searchFreeSvgLibrary(clean, collection, ctrl.signal);
        setRemoteIcons(res.icons);
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return;
        setErrorMsg('Sin conexión a la biblioteca online; mostrando iconos locales.');
        setRemoteIcons(null);
      } finally {
        setLoading(false);
      }
    }, 280);

    return () => {
      window.clearTimeout(timer);
    };
  }, [query, collection, modalOpen]);

  const displayedIcons = useMemo(() => {
    if (remoteIcons !== null) return remoteIcons;
    const q = query.trim().toLowerCase();
    if (!q) return BUILT_IN_SVG_ICONS;
    return BUILT_IN_SVG_ICONS.filter(
      (ic) => ic.label.toLowerCase().includes(q) || ic.category.toLowerCase().includes(q)
    );
  }, [remoteIcons, query]);

  const handleSelectIcon = (ic: SvgLibraryIcon) => {
    onChangeSvg(
      {
        svgPathD: ic.d,
        svgRawCode: ic.svgCode,
        viewBox: ic.viewBox,
        svgStrokeWidth: ic.strokeWidth ?? 0,
      },
      `SVG ${ic.label}`
    );
    setModalOpen(false);
  };

  const handleCodeChange = (raw: string) => {
    const parsed = parseSvgCodeToMochyPath(raw);
    onChangeSvg(
      {
        svgPathD: parsed.d,
        svgRawCode: raw,
        viewBox: parsed.viewBox || viewBox || '0 0 24 24',
        svgStrokeWidth:
          parsed.isXml && parsed.svgStrokeWidth !== undefined
            ? parsed.svgStrokeWidth
            : parsed.isXml
            ? 0
            : svgStrokeWidth,
      },
      'Editar código SVG'
    );
  };

  const handleConvertComplexPng = async () => {
    if (!onUseAsPng || !codeDisplay.includes('<svg')) return;
    setConvertingPng(true);
    try {
      const png = await rasterizeSvgCodeToPngDataUrl(codeDisplay, 256);
      if (png) onUseAsPng(png);
    } finally {
      setConvertingPng(false);
    }
  };

  return (
    <div className="space-y-2 p-2 rounded-[6px] bg-[var(--studio-bg)] border border-[var(--studio-hairline)]">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] text-[var(--studio-text-secondary)] flex items-center gap-1">
          <Code2 className="w-3 h-3 text-[var(--studio-text-muted)]" />
          Código <span className="font-mono text-[var(--studio-text-secondary)]">&lt;svg&gt;</span> o path{' '}
          <span className="font-mono text-[var(--studio-text-secondary)]">d="..."</span>
        </span>
        {effectiveD && (
          <div className="w-6 h-6 rounded bg-[var(--studio-card-soft)] border border-[var(--studio-hairline)] flex items-center justify-center shrink-0">
            <svg viewBox={effectiveVb} className="w-4 h-4 text-sky-700 dark:text-sky-300 overflow-visible">
              <path
                d={effectiveD}
                fill={effectiveStroke > 0 ? 'none' : 'currentColor'}
                stroke={effectiveStroke > 0 ? 'currentColor' : undefined}
                strokeWidth={effectiveStroke > 0 ? effectiveStroke : undefined}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        )}
      </div>

      <textarea
        rows={3}
        spellCheck={false}
        placeholder={'Pega aquí <svg viewBox="0 0 24 24">...</svg> o d="M12 2..."'}
        value={codeDisplay}
        onChange={(e) => handleCodeChange(e.target.value)}
        className="w-full bg-[var(--studio-deep)] border border-[var(--studio-hairline)] focus:border-[var(--studio-accent)] focus:outline-none rounded p-1.5 font-mono text-[10px] text-[var(--studio-text)] leading-relaxed"
      />

      {codeDisplay.trim().length > 0 && !effectiveD && (
        <div className="p-1.5 rounded bg-rose-50 dark:bg-rose-950/50 border border-rose-500/40 text-[10px] text-rose-800 dark:text-rose-200">
          No se encontraron trazos vectoriales válidos en este SVG.
        </div>
      )}

      {parsedPreview.hasComplexFeatures && onUseAsPng && (
        <div className="p-1.5 rounded bg-amber-50 dark:bg-amber-950/45 border border-amber-500/40 space-y-1">
          <div className="text-[10px] text-amber-800 dark:text-amber-200 leading-snug">
            Este SVG tiene degradados o varios colores. Mochy solo exporta un color en{' '}
            <code>path</code>; también puedes convertirlo a imagen PNG transparente:
          </div>
          <button
            type="button"
            disabled={convertingPng}
            onClick={handleConvertComplexPng}
            className="w-full py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-[10px] font-medium text-amber-900 dark:text-amber-100"
          >
            {convertingPng ? 'Convirtiendo...' : 'Convertir SVG multi-color a PNG para Mochy'}
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-1.5 items-center">
        <div className="flex rounded-[6px] bg-[var(--studio-deep)] border border-[var(--studio-hairline-strong)] p-0.5 text-[10px]">
          <button
            type="button"
            onClick={() =>
              onChangeSvg(
                {
                  svgPathD: effectiveD,
                  svgRawCode,
                  viewBox: effectiveVb,
                  svgStrokeWidth: 0,
                },
                'SVG relleno sólido'
              )
            }
            className={`flex-1 py-0.5 rounded-[1px] transition-colors ${
              effectiveStroke <= 0
                ? 'bg-[var(--studio-accent)] text-white'
                : 'text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)]'
            }`}
          >
            Relleno
          </button>
          <button
            type="button"
            onClick={() =>
              onChangeSvg(
                {
                  svgPathD: effectiveD,
                  svgRawCode,
                  viewBox: effectiveVb,
                  svgStrokeWidth: effectiveStroke > 0 ? effectiveStroke : 2,
                },
                'SVG contorno'
              )
            }
            className={`flex-1 py-0.5 rounded-[1px] transition-colors ${
              effectiveStroke > 0
                ? 'bg-[var(--studio-accent)] text-white'
                : 'text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)]'
            }`}
          >
            Contorno
          </button>
        </div>

        <label className="flex items-center gap-1 text-[10px] text-[var(--studio-text-secondary)]">
          <span className="shrink-0">VB</span>
          <input
            type="text"
            value={effectiveVb}
            onChange={(e) =>
              onChangeSvg(
                {
                  svgPathD: effectiveD,
                  svgRawCode,
                  viewBox: e.target.value,
                  svgStrokeWidth,
                },
                'ViewBox SVG'
              )
            }
            className="w-full min-w-0 bg-[var(--studio-deep)] border border-[var(--studio-hairline)] rounded-[6px] px-1.5 py-0.5 font-mono text-[10px] text-[var(--studio-text)]"
          />
        </label>
      </div>

      {effectiveStroke > 0 && (
        <RangeNumberInput
          label="Grosor contorno"
          value={effectiveStroke}
          min={0.5}
          max={8}
          step={0.5}
          unit="dp"
          defaultValue={2}
          showSlider
          compact
          inputWidthClass="w-11"
          onChange={(val) =>
            onChangeSvg(
              {
                svgPathD: effectiveD,
                svgRawCode,
                viewBox: effectiveVb,
                svgStrokeWidth: val,
              },
              'Grosor contorno SVG'
            )
          }
        />
      )}

      {/* Quick built-in presets strip */}
      <div className="flex items-center gap-1 flex-wrap">
        {BUILT_IN_SVG_ICONS.slice(0, 6).map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => handleSelectIcon(p)}
            title={p.label}
            className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--studio-raised)] hover:bg-sky-500/20 text-[10px] text-[var(--studio-text)] transition-colors"
          >
            <svg viewBox={p.viewBox} className="w-3 h-3 shrink-0 overflow-visible">
              <path
                d={p.d}
                fill={p.strokeWidth ? 'none' : 'currentColor'}
                stroke={p.strokeWidth ? 'currentColor' : undefined}
                strokeWidth={p.strokeWidth}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>{p.label.split(' ')[0]}</span>
          </button>
        ))}
      </div>

      {/* Button to open full Free SVG Library (Iconify keyless + Local) */}
      <button
        type="button"
        onClick={() => setModalOpen(true)}
        className="w-full py-1.5 px-2.5 rounded-[6px] bg-[#2D3D4F] hover:bg-[#38506A] border border-[#4B7099] text-[#E4F1FF] text-[11px] font-medium flex items-center justify-center gap-1.5 transition-colors"
      >
        <Sparkles className="w-3.5 h-3.5 text-[var(--studio-text-muted)]" />
        <span>Biblioteca SVG gratis (+200,000 iconos)</span>
      </button>

      {modalOpen && (
        <div
          className="fixed inset-0 z-[120] bg-black/75 backdrop-blur-xs flex items-center justify-center p-3"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-xl max-h-[85vh] bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-md shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-4 py-2.5 bg-[var(--studio-card)] border-b border-[var(--studio-hairline)] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[var(--studio-text-muted)]" />
                <span className="text-xs font-semibold text-white">
                  Biblioteca SVG Gratis (sin API Key)
                </span>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 rounded hover:bg-[var(--studio-hover)] text-[var(--studio-text-secondary)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Search & Collections */}
            <div className="p-3 bg-[var(--studio-bg)] border-b border-[var(--studio-hairline)] space-y-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[var(--studio-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Busca iconos gratis (ej: music, heart, disc, flame, arrow, cat...)"
                  className="w-full bg-[var(--studio-card-soft)] border border-[var(--studio-hairline)] focus:border-[var(--studio-accent)] focus:outline-none rounded pl-8 pr-8 py-1.5 text-xs text-[var(--studio-text)]"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--studio-text-muted)] hover:text-[var(--studio-text)]"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1 flex-wrap">
                {COLLECTIONS.map((col) => (
                  <button
                    key={col.id}
                    type="button"
                    onClick={() => setCollection(col.id)}
                    className={`px-2 py-0.5 rounded-[6px] text-[10.5px] border transition-colors ${
                      collection === col.id
                        ? 'bg-[var(--studio-accent)] border-[#2680eb] text-white font-medium'
                        : 'bg-[var(--studio-card-soft)] border-[var(--studio-hairline-strong)] text-[var(--studio-text-secondary)] hover:bg-[var(--studio-raised)]'
                    }`}
                  >
                    {col.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 flex-wrap">
                <span className="text-[10px] text-[var(--studio-text-muted)] mr-1">Búsquedas rápidas:</span>
                {QUICK_SEARCH_TAGS.map((tag) => (
                  <button
                    key={tag.q}
                    type="button"
                    onClick={() => setQuery(tag.q)}
                    className="px-1.5 py-0.5 rounded bg-[var(--studio-raised)] hover:bg-sky-500/20 text-[10px] text-sky-800 dark:text-sky-200"
                  >
                    {tag.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Grid */}
            <div className="flex-1 overflow-y-auto p-3">
              {loading && (
                <div className="py-10 flex items-center justify-center gap-2 text-xs text-[var(--studio-text-secondary)]">
                  <Loader2 className="w-4 h-4 animate-spin text-sky-400" />
                  <span>Buscando iconos SVG gratis...</span>
                </div>
              )}

              {errorMsg && (
                <div className="mb-2 p-2 rounded bg-amber-500/12 border border-amber-500/35 text-[10.5px] text-amber-800 dark:text-amber-200">
                  {errorMsg}
                </div>
              )}

              {!loading && displayedIcons.length === 0 && (
                <div className="py-10 text-center text-xs text-[var(--studio-text-muted)]">
                  No se encontraron iconos para "{query}". Prueba otra palabra (en inglés da más resultados, ej. "star", "vinyl", "headphones").
                </div>
              )}

              {!loading && displayedIcons.length > 0 && (
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                  {displayedIcons.map((ic) => (
                    <button
                      key={ic.id}
                      type="button"
                      onClick={() => handleSelectIcon(ic)}
                      title={ic.label}
                      className="p-2 rounded bg-[var(--studio-deep)] hover:bg-[#2F455C] border border-[var(--studio-hairline)] hover:border-[#2680eb] flex flex-col items-center justify-center gap-1.5 transition-colors group"
                    >
                      <svg
                        viewBox={ic.viewBox}
                        className="w-6 h-6 text-[var(--studio-text)] group-hover:text-[var(--studio-text)] overflow-visible"
                      >
                        <path
                          d={ic.d}
                          fill={ic.strokeWidth ? 'none' : 'currentColor'}
                          stroke={ic.strokeWidth ? 'currentColor' : undefined}
                          strokeWidth={ic.strokeWidth}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                      <span className="text-[9.5px] text-[var(--studio-text-secondary)] truncate w-full text-center">
                        {ic.label}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="px-3 py-2 bg-[var(--studio-bg)] border-t border-[var(--studio-hairline)] flex items-center justify-between text-[10px] text-[var(--studio-text-muted)]">
              <span>Iconos vectoriales open-source compatibles con Mochy Android</span>
              <span>Clic en cualquier icono para aplicarlo</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
