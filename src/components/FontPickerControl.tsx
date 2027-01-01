import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Monitor, RotateCcw, Search, Upload } from 'lucide-react';
import { MochyProject } from '../types/mochy';
import {
  FONT_CATALOG_PRESETS,
  convertBlobToFontPayload,
  detectActiveFontPreset,
  ensureCatalogFontsLoaded,
  getLayerPreviewFontFamily,
  loadCatalogFontPair,
  readCustomFontFile,
} from '../data/fontCatalog';
import { registerImportedFontFaces } from '../utils/mochyZipImporter';

interface LocalFontDataLike {
  family: string;
  fullName: string;
  postscriptName: string;
  style: string;
  blob: () => Promise<Blob>;
}

interface LocalFontEntry {
  family: string;
  regular: LocalFontDataLike;
  bold?: LocalFontDataLike;
}

interface FontPickerControlProps {
  project?: MochyProject;
  onUpdateProject?: (patch: Partial<MochyProject>, historyLabel?: string) => void;
  resolvedPreviewText?: string;
  layerTypeLabel?: string;
  fontSize?: number;
  fontWeight?: string;
  color?: string;
  align?: 'start' | 'center' | 'end';
  upper?: boolean;
  letterSpacing?: number;
  lines?: number;
  compact?: boolean;
  hoveredFontCssFamily?: string | null;
  onHoverFontChange?: (cssFamily: string | null) => void;
}

const WEIGHT_MAP: Record<string, number> = {
  thin: 200,
  light: 300,
  normal: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
  black: 900,
};

function FormatGlyphBadge({
  badge,
  active,
}: {
  badge: 'O' | 'TT' | 'SYS';
  active?: boolean;
}) {
  if (badge === 'O') {
    return (
      <span
        className={`w-4 h-4 shrink-0 inline-flex items-center justify-center font-serif italic font-bold text-[12px] leading-none select-none ${
          active ? 'text-white' : 'text-[#4CD4C8]'
        }`}
        title="Fuente OpenType (.otf)"
      >
        O
      </span>
    );
  }
  if (badge === 'TT') {
    return (
      <span
        className={`w-4 h-4 shrink-0 inline-flex items-center justify-center font-serif font-extrabold text-[10px] tracking-tighter leading-none select-none ${
          active ? 'text-white' : 'text-[#62AEFF]'
        }`}
        title="Fuente TrueType (.ttf)"
      >
        <span className="-translate-y-[1px]">T</span>
        <span className="translate-y-[1.5px] -ml-[2px]">T</span>
      </span>
    );
  }
  return (
    <span
      className={`w-4 h-4 shrink-0 inline-flex items-center justify-center font-sans font-bold text-[9.5px] rounded-[6px] border leading-none select-none ${
        active
          ? 'text-[var(--studio-text)] border-[var(--studio-hairline)]0 bg-[var(--studio-raised)]'
          : 'text-[#AAAAAA] border-[var(--studio-hairline-strong)] bg-[var(--studio-hover)]'
      }`}
      title="Tipografía nativa del sistema"
    >
      Aa
    </span>
  );
}

export const FontPickerControl: React.FC<FontPickerControlProps> = ({
  project,
  onUpdateProject,
  resolvedPreviewText = 'Sample',
  layerTypeLabel = 'Texto',
  fontSize = 18,
  fontWeight = 'bold',
  color = '#FFFFFF',
  align = 'center',
  upper = false,
  letterSpacing,
  lines = 1,
  compact = false,
  hoveredFontCssFamily = null,
  onHoverFontChange,
}) => {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sampleMode, setSampleMode] = useState<'sample' | 'live'>('sample');
  const [hoveredRowId, setHoveredRowId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [localFonts, setLocalFonts] = useState<LocalFontEntry[]>([]);
  const [localFontsBusy, setLocalFontsBusy] = useState(false);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number; width: number }>({
    top: 0,
    left: 0,
    width: 340,
  });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const portalRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const fontInputRef = useRef<HTMLInputElement>(null);

  const supportsLocalFonts =
    typeof window !== 'undefined' &&
    typeof (window as unknown as { queryLocalFonts?: () => Promise<LocalFontDataLike[]> })
      .queryLocalFonts === 'function';

  useEffect(() => {
    void ensureCatalogFontsLoaded();
  }, []);

  useEffect(() => {
    if (project?.fontRegular || project?.fontBold) {
      void registerImportedFontFaces({
        fontRegular: project.fontRegular,
        fontBold: project.fontBold,
      });
    }
  }, [project?.fontRegular, project?.fontBold]);

  const updateMenuPosition = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const desiredWidth = Math.max(330, Math.min(390, compact ? 355 : Math.max(rect.width + 64, 340)));
    const left = Math.max(8, Math.min(window.innerWidth - desiredWidth - 8, rect.left));
    const maxTop = Math.max(8, window.innerHeight - 400);
    const top = Math.min(maxTop, rect.bottom + 4);
    setMenuPos({ top, left, width: desiredWidth });
  };

  useEffect(() => {
    if (!open) {
      setHoveredRowId(null);
      onHoverFontChange?.(null);
      return;
    }
    updateMenuPosition();
    const raf = requestAnimationFrame(() => searchInputRef.current?.focus());

    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target)) return;
      if (portalRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onReposition = () => updateMenuPosition();

    window.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onReposition);
    window.addEventListener('scroll', onReposition, true);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onReposition);
      window.removeEventListener('scroll', onReposition, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, compact]);

  const activePreset = detectActiveFontPreset(project);
  const customFormatBadge: 'O' | 'TT' | 'SYS' = project?.fontRegular?.name
    ? /\.otf$/i.test(project.fontRegular.name)
      ? 'O'
      : 'TT'
    : 'SYS';

  const activeBadge: 'O' | 'TT' | 'SYS' = activePreset
    ? activePreset.formatBadge
    : customFormatBadge;

  const activeLabel = activePreset
    ? activePreset.label
    : project?.fontRegular?.name.replace(/\.(ttf|otf)$/i, '') || 'Personalizada';

  const previewFontFamily =
    getLayerPreviewFontFamily(project, fontWeight, hoveredFontCssFamily) ||
    activePreset?.previewCssFamily ||
    'var(--font-sans)';

  const handleSelectCatalog = async (presetId: string) => {
    if (!onUpdateProject) return;
    setErrorMsg(null);
    setBusyId(presetId);
    try {
      const pair = await loadCatalogFontPair(presetId);
      const label = FONT_CATALOG_PRESETS.find((p) => p.id === presetId)?.label || presetId;
      onHoverFontChange?.(null);
      onUpdateProject(
        {
          fontRegular: pair.fontRegular,
          fontBold: pair.fontBold,
        },
        `Fuente de skin: ${label}`
      );
      setOpen(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo cargar la fuente.');
    } finally {
      setBusyId(null);
    }
  };

  const handleLoadSystemFonts = async () => {
    const queryLocalFonts = (
      window as unknown as { queryLocalFonts?: () => Promise<LocalFontDataLike[]> }
    ).queryLocalFonts;
    if (!queryLocalFonts) return;
    setLocalFontsBusy(true);
    setErrorMsg(null);
    try {
      const list = await queryLocalFonts();
      const map = new Map<string, LocalFontEntry>();
      for (const item of list) {
        if (!item.family) continue;
        const st = (item.style || '').toLowerCase();
        if (st.includes('italic') || st.includes('oblique')) continue;
        const existing = map.get(item.family);
        const isBold = st.includes('bold') || st.includes('black') || st.includes('semibold');
        const isReg = st.includes('regular') || st === 'normal' || st === 'book' || st === '';
        if (!existing) {
          map.set(item.family, { family: item.family, regular: item, bold: isBold ? item : undefined });
        } else {
          if (isBold && !existing.bold) existing.bold = item;
          if (isReg) existing.regular = item;
        }
      }
      const entries = Array.from(map.values())
        .sort((a, b) => a.family.localeCompare(b.family))
        .slice(0, 120);
      setLocalFonts(entries);
    } catch {
      setErrorMsg('El navegador bloqueó el acceso a fuentes locales. Usa Importar .ttf / .otf.');
    } finally {
      setLocalFontsBusy(false);
    }
  };

  const handleSelectLocalFont = async (entry: LocalFontEntry) => {
    if (!onUpdateProject) return;
    setBusyId(`local:${entry.family}`);
    setErrorMsg(null);
    try {
      const regBlob = await entry.regular.blob();
      const fontRegular = await convertBlobToFontPayload(
        regBlob,
        `${entry.family.replace(/\s+/g, '-')}-Regular.ttf`
      );
      let fontBold: { name: string; dataBase64: string } | undefined;
      if (entry.bold && entry.bold !== entry.regular) {
        try {
          const boldBlob = await entry.bold.blob();
          fontBold = await convertBlobToFontPayload(
            boldBlob,
            `${entry.family.replace(/\s+/g, '-')}-Bold.ttf`
          );
        } catch {
          // Optional bold weight
        }
      }
      await registerImportedFontFaces({ fontRegular, fontBold });
      onHoverFontChange?.(null);
      onUpdateProject({ fontRegular, fontBold }, `Fuente local: ${entry.family}`);
      setOpen(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo convertir esta fuente del sistema.');
    } finally {
      setBusyId(null);
    }
  };

  const handleUploadCustomFont = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0 || !onUpdateProject || !project) return;
    setErrorMsg(null);
    setBusyId('custom-upload');
    try {
      const parsedFiles = await Promise.all(files.slice(0, 2).map((f) => readCustomFontFile(f)));
      let nextReg = parsedFiles[0];
      let nextBold: { name: string; dataBase64: string } | undefined;

      if (parsedFiles.length >= 2) {
        const isBoldFile = (name: string) => /(bold|black|heavy|semibold)/i.test(name);
        if (isBoldFile(parsedFiles[0].name) && !isBoldFile(parsedFiles[1].name)) {
          nextReg = parsedFiles[1];
          nextBold = parsedFiles[0];
        } else {
          nextReg = parsedFiles[0];
          nextBold = parsedFiles[1];
        }
      }

      await registerImportedFontFaces({ fontRegular: nextReg, fontBold: nextBold });
      onHoverFontChange?.(null);
      onUpdateProject(
        {
          fontRegular: nextReg,
          fontBold: nextBold,
        },
        `Importar fuente (${nextReg.name})`
      );
      setOpen(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Archivo de fuente inválido.');
    } finally {
      setBusyId(null);
    }
  };

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return FONT_CATALOG_PRESETS;
    return FONT_CATALOG_PRESETS.filter(
      (p) => p.label.toLowerCase().includes(q) || p.category.includes(q)
    );
  }, [searchQuery]);

  const filteredLocalFonts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return localFonts;
    return localFonts.filter((lf) => lf.family.toLowerCase().includes(q));
  }, [localFonts, searchQuery]);

  const rowRightSample =
    sampleMode === 'live' && resolvedPreviewText.trim()
      ? resolvedPreviewText.trim().slice(0, 18)
      : 'Sample';

  const previewTextAlign =
    align === 'start' ? 'left' : align === 'end' ? 'right' : 'center';
  const clampedPreviewSize = Math.max(12, Math.min(28, fontSize || 16));

  const dropdownPortal =
    open && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={portalRef}
            data-font-picker-portal="true"
            style={{
              position: 'fixed',
              top: menuPos.top,
              left: menuPos.left,
              width: menuPos.width,
              zIndex: 9999,
            }}
            className="rounded-[8px] bg-[var(--studio-bg)] border border-[var(--studio-hairline)] shadow-[0_14px_36px_rgba(0,0,0,0.65)] overflow-hidden text-[var(--studio-text)]"
          >
            {/* Header Search + Sample Switcher */}
            <div className="px-2 py-1.5 bg-[var(--studio-bg)] border-b border-[var(--studio-hairline)] flex items-center gap-1.5">
              <div className="relative flex-1">
                <Search className="w-3 h-3 text-[var(--studio-text-muted)] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar tipografía..."
                  className="w-full pl-6 pr-2 py-1 rounded-[6px] bg-[var(--studio-card-soft)] border border-[var(--studio-hairline-strong)] focus:border-[var(--studio-accent)] outline-none text-[11px] text-[var(--studio-text)]"
                />
              </div>
              <button
                type="button"
                onClick={() => setSampleMode((m) => (m === 'sample' ? 'live' : 'sample'))}
                title="Alternar muestra derecha entre 'Sample' y el texto real de tu capa"
                className="px-2 py-1 rounded-[6px] bg-[var(--studio-deep)] hover:bg-[#3D3D3D] border border-[var(--studio-hairline)] text-[10px] text-[var(--studio-text-secondary)] whitespace-nowrap"
              >
                {sampleMode === 'sample' ? 'Sample' : 'Texto real'}
              </button>
            </div>

            {/* Classic 2-Column Scrollable List (Name + Sample in real font, Blue Hover Live Preview) */}
            <div
              className="max-h-72 overflow-y-auto py-0.5"
              onMouseLeave={() => {
                setHoveredRowId(null);
                onHoverFontChange?.(null);
              }}
            >
              {/* User-Imported Custom Font Entry */}
              {!activePreset && project?.fontRegular && (
                <button
                  type="button"
                  onMouseEnter={() => {
                    setHoveredRowId('custom-imported');
                    onHoverFontChange?.("'MochyImportedRegular', var(--font-sans)");
                  }}
                  onClick={() => {
                    onHoverFontChange?.(null);
                    setOpen(false);
                  }}
                  className={`w-full px-2.5 py-1.5 flex items-center justify-between gap-3 text-left transition-colors ${
                    hoveredRowId === 'custom-imported'
                      ? 'bg-[var(--studio-accent)] text-white'
                      : 'bg-[#2f81f7]/18 text-[var(--studio-text)]'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <Check className="w-3 h-3 shrink-0" />
                    <FormatGlyphBadge
                      badge={customFormatBadge}
                      active={hoveredRowId === 'custom-imported'}
                    />
                    <span className="text-[12px] truncate font-medium">
                      {project.fontRegular.name.replace(/\.(ttf|otf)$/i, '')}
                    </span>
                  </div>
                  <span
                    className="text-[14.5px] leading-none shrink-0 max-w-[135px] truncate"
                    style={{ fontFamily: "'MochyImportedRegular', sans-serif" }}
                  >
                    {rowRightSample}
                  </span>
                </button>
              )}

              {filteredCatalog.map((preset) => {
                const isSelected = activePreset?.id === preset.id;
                const isHovered = hoveredRowId === preset.id;
                const isBusy = busyId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    disabled={Boolean(busyId)}
                    onMouseEnter={() => {
                      setHoveredRowId(preset.id);
                      onHoverFontChange?.(preset.previewCssFamily);
                    }}
                    onFocus={() => {
                      setHoveredRowId(preset.id);
                      onHoverFontChange?.(preset.previewCssFamily);
                    }}
                    onClick={() => handleSelectCatalog(preset.id)}
                    className={`w-full px-2.5 py-1.5 flex items-center justify-between gap-3 text-left transition-colors ${
                      isHovered
                        ? 'bg-[var(--studio-accent)] text-white'
                        : isSelected
                        ? 'bg-[#364457] text-white'
                        : 'text-[#DDDDDD]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <span className="w-3 shrink-0 inline-flex items-center justify-center">
                        {isSelected && <Check className="w-3 h-3" />}
                      </span>
                      <FormatGlyphBadge badge={preset.formatBadge} active={isHovered} />
                      <span className="text-[12px] truncate">{preset.label}</span>
                    </div>
                    <span
                      className={`text-[14.5px] leading-none shrink-0 max-w-[140px] truncate ${
                        isHovered ? 'text-white' : 'text-[var(--studio-text)]'
                      }`}
                      style={{ fontFamily: preset.previewCssFamily }}
                    >
                      {isBusy ? 'Cargando...' : rowRightSample}
                    </span>
                  </button>
                );
              })}

              {/* Local PC Installed Fonts (when granted by user via button below) */}
              {filteredLocalFonts.length > 0 && (
                <>
                  <div className="px-2.5 py-1 mt-1 bg-[var(--studio-deep)] border-y border-[var(--studio-hairline)] text-[9.5px] font-medium text-[var(--studio-text-muted)]">
                    Fuentes instaladas en tu equipo
                  </div>
                  {filteredLocalFonts.map((lf) => {
                    const rowId = `local:${lf.family}`;
                    const isHovered = hoveredRowId === rowId;
                    const isBusy = busyId === rowId;
                    const cssFam = `"${lf.family.replace(/"/g, '')}", sans-serif`;
                    return (
                      <button
                        key={lf.family}
                        type="button"
                        disabled={Boolean(busyId)}
                        onMouseEnter={() => {
                          setHoveredRowId(rowId);
                          onHoverFontChange?.(cssFam);
                        }}
                        onClick={() => handleSelectLocalFont(lf)}
                        className={`w-full px-2.5 py-1.5 flex items-center justify-between gap-3 text-left transition-colors ${
                          isHovered ? 'bg-[var(--studio-accent)] text-white' : 'text-[#DDDDDD]'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <span className="w-3 shrink-0" />
                          <FormatGlyphBadge badge="TT" active={isHovered} />
                          <span className="text-[12px] truncate">{lf.family}</span>
                        </div>
                        <span
                          className={`text-[14.5px] leading-none shrink-0 max-w-[140px] truncate ${
                            isHovered ? 'text-white' : 'text-[var(--studio-text)]'
                          }`}
                          style={{ fontFamily: cssFam }}
                        >
                          {isBusy ? 'Importando...' : rowRightSample}
                        </span>
                      </button>
                    );
                  })}
                </>
              )}

              {filteredCatalog.length === 0 && filteredLocalFonts.length === 0 && (
                <div className="px-3 py-4 text-center text-[11px] text-[var(--studio-text-muted)]">
                  Sin coincidencias. Importa cualquier archivo .ttf o .otf abajo.
                </div>
              )}
            </div>

            {/* Footer actions: Import .ttf/.otf + Load PC Fonts */}
            <div className="px-2 py-1.5 bg-[var(--studio-bg)] border-t border-[var(--studio-hairline-strong)] flex items-center justify-between gap-1.5">
              <button
                type="button"
                onClick={() => fontInputRef.current?.click()}
                className="flex-1 px-2 py-1 rounded-[6px] bg-[var(--studio-hover)] hover:bg-[var(--studio-card)] border border-[var(--studio-hairline)] text-[10.5px] text-[var(--studio-text)] flex items-center justify-center gap-1.5 truncate"
              >
                <Upload className="w-3 h-3 text-[var(--studio-text-muted)] shrink-0" />
                <span className="truncate">Importar .ttf / .otf</span>
              </button>
              {supportsLocalFonts && localFonts.length === 0 && (
                <button
                  type="button"
                  disabled={localFontsBusy}
                  onClick={handleLoadSystemFonts}
                  className="px-2 py-1 rounded-[6px] bg-[var(--studio-hover)] hover:bg-[var(--studio-card)] border border-[var(--studio-hairline)] text-[10.5px] text-[var(--studio-text)] flex items-center gap-1 whitespace-nowrap"
                  title="Cargar también las fuentes instaladas en tu computadora"
                >
                  <Monitor className="w-3 h-3 text-[var(--studio-text-muted)] shrink-0" />
                  <span>{localFontsBusy ? 'Cargando...' : 'Fuentes PC'}</span>
                </button>
              )}
            </div>
          </div>,
          document.body
        )
      : null;

  if (compact) {
    return (
      <div className="inline-flex items-center gap-1">
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setOpen((o) => !o)}
          title="Elegir fuente (pasa el ratón por las opciones para previsualizar en tiempo real)"
          className="h-6 px-2 rounded-[6px] bg-[var(--studio-bg)] hover:bg-[var(--studio-card-soft)] border border-[var(--studio-hairline)] focus:border-[var(--studio-accent)] flex items-center gap-1.5 min-w-[140px] max-w-[190px] text-left"
        >
          <FormatGlyphBadge badge={activeBadge} />
          <span className="text-[11.5px] text-[var(--studio-text)] truncate flex-1">{activeLabel}</span>
          <ChevronDown
            className={`w-3 h-3 text-[var(--studio-text-muted)] shrink-0 transition-transform ${
              open ? 'rotate-180' : ''
            }`}
          />
        </button>
        {dropdownPortal}
        <input
          ref={fontInputRef}
          type="file"
          accept=".ttf,.otf"
          multiple
          onChange={handleUploadCustomFont}
          className="hidden"
        />
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {/* Live Specimen Card */}
      <div className="rounded-[8px] bg-[var(--studio-deep)] border border-[var(--studio-hairline)] overflow-hidden">
        <div className="px-2.5 py-1.5 bg-[var(--studio-bg)] border-b border-[#333333] flex items-center justify-between gap-2">
          <span className="text-[10px] font-medium text-[var(--studio-text-secondary)] truncate">
            {hoveredFontCssFamily ? 'Previsualizando al pasar' : `Vista previa · ${layerTypeLabel}`}
          </span>
          <span className="text-[9.5px] font-mono text-[var(--studio-text-muted)] shrink-0">
            {fontSize}sp · {fontWeight}
          </span>
        </div>
        <div
          className="px-3 py-2.5 min-h-[46px] flex items-center"
          style={{
            background:
              'radial-gradient(circle at 20% 20%, rgba(56, 189, 248, 0.08), transparent 65%), #191A1F',
            justifyContent:
              align === 'start'
                ? 'flex-start'
                : align === 'end'
                ? 'flex-end'
                : 'center',
          }}
        >
          <div
            className="w-full leading-tight break-words"
            style={{
              fontFamily: previewFontFamily,
              fontSize: `${clampedPreviewSize}px`,
              fontWeight: WEIGHT_MAP[fontWeight || 'bold'] || 700,
              color: color || '#FFFFFF',
              textAlign: previewTextAlign,
              textTransform: upper ? 'uppercase' : undefined,
              letterSpacing: letterSpacing ? `${letterSpacing}em` : undefined,
              display: '-webkit-box',
              WebkitLineClamp: Math.max(1, Math.min(3, lines)),
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
            title={resolvedPreviewText}
          >
            {resolvedPreviewText || 'Sample'}
          </div>
        </div>
      </div>

      {/* Font Family Dropdown + Regular/Bold Importer */}
      {onUpdateProject && project && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] text-[var(--studio-text-muted)]">Familia tipográfica</span>
            {project.fontRegular && (
              <button
                type="button"
                onClick={() => handleSelectCatalog('system-default')}
                className="flex items-center gap-1 text-[10px] text-[var(--studio-text-muted)] hover:text-[var(--studio-text)]"
                title="Volver a la fuente nativa del sistema"
              >
                <RotateCcw className="w-2.5 h-2.5" />
                <span>Sistema</span>
              </button>
            )}
          </div>

          <button
            ref={triggerRef}
            type="button"
            onClick={() => setOpen((o) => !o)}
            className="w-full px-2.5 py-1.5 rounded-[6px] bg-[var(--studio-bg)] hover:bg-[var(--studio-card-soft)] border border-[var(--studio-hairline)] focus:border-[var(--studio-accent)] flex items-center justify-between gap-2 text-left transition-colors"
          >
            <div className="min-w-0 flex items-center gap-2 flex-1">
              <FormatGlyphBadge badge={activeBadge} />
              <span className="text-[12px] text-[var(--studio-text)] truncate">{activeLabel}</span>
            </div>
            <span
              className="text-[13px] text-[var(--studio-text-muted)] truncate max-w-[95px]"
              style={{ fontFamily: previewFontFamily }}
            >
              Sample
            </span>
            <ChevronDown
              className={`w-3.5 h-3.5 text-[var(--studio-text-muted)] shrink-0 transition-transform ${
                open ? 'rotate-180' : ''
              }`}
            />
          </button>

          {dropdownPortal}

          {/* Single TTF/OTF importer button */}
          <button
            type="button"
            onClick={() => fontInputRef.current?.click()}
            className="w-full px-2.5 py-1.5 rounded-[6px] bg-[var(--studio-bg)] hover:bg-[var(--studio-deep)] border border-[var(--studio-hairline-strong)] text-[10.5px] text-[var(--studio-text)] flex items-center justify-center gap-1.5 truncate transition-colors"
            title="Importar archivo .ttf o .otf (opcionalmente selecciona Regular y Bold a la vez)"
          >
            <Upload className="w-3 h-3 text-[var(--studio-text-muted)] shrink-0" />
            <span className="truncate">
              {busyId === 'custom-upload' ? 'Importando...' : 'Importar fuente (.ttf / .otf)'}
            </span>
          </button>

          <input
            ref={fontInputRef}
            type="file"
            accept=".ttf,.otf"
            multiple
            onChange={handleUploadCustomFont}
            className="hidden"
          />

          <div className="flex items-center justify-between gap-2 pt-0.5">
            <span className="text-[10px] text-[var(--studio-text-muted)]">Alcance (font.scope)</span>
            <select
              value={project.fontScope || 'player'}
              onChange={(e) =>
                onUpdateProject(
                  { fontScope: e.target.value as 'player' | 'app' },
                  'Alcance de fuente'
                )
              }
              className="bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-0.5 text-[10.5px] text-[var(--studio-text)]"
            >
              <option value="player">Solo Reproductor (player)</option>
              <option value="app">Toda la App (app)</option>
            </select>
          </div>

          {errorMsg && (
            <div className="px-2 py-1 rounded bg-rose-50 dark:bg-rose-950/60 border border-rose-500/40 text-[10px] text-rose-800 dark:text-rose-200">
              {errorMsg}
            </div>
          )}

          <div className="text-[9.5px] text-[var(--studio-text-muted)] leading-snug">
            Pasa el cursor sobre cualquier fuente para previsualizar en vivo en el lienzo; haz clic para aplicarla a toda la skin.
          </div>
        </div>
      )}
    </div>
  );
};
