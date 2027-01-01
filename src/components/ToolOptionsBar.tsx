import React from 'react';
import { LayerNode, MochyProject, ToolId } from '../types/mochy';
import { mochyHexToCss } from '../utils/colorUtils';
import { BLOCK_INSPECTOR_SCHEMAS } from '../data/mochyCapabilities';
import { WIDTHLESS_BLOCK_TYPES } from '../utils/mochySanitizer';
import { RangeNumberInput } from './RangeNumberInput';
import { FontPickerControl } from './FontPickerControl';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  FlipHorizontal,
  FlipVertical,
  Grid,
  Magnet,
  Maximize2,
  Sparkles,
} from 'lucide-react';

export type AlignMode =
  | 'left'
  | 'centerH'
  | 'right'
  | 'top'
  | 'centerV'
  | 'bottom'
  | 'matchSize'
  | 'distributeH'
  | 'distributeV';

interface ToolOptionsBarProps {
  activeTool: ToolId;
  selectedLayer: LayerNode | null;
  selectedLayerIds?: string[];
  onAlignLayers?: (mode: AlignMode) => void;
  onUpdateLayer: (id: string, patch: Partial<LayerNode>, label?: string) => void;
  snapEnabled: boolean;
  onToggleSnap: () => void;
  showGrid: boolean;
  onToggleGrid: () => void;
  zoom: number;
  onChangeZoom: (z: number) => void;
  onFitZoom?: () => void;
  backgroundSummary?: string;
  showBgDrawer?: boolean;
  onToggleBgDrawer?: () => void;
  foregroundColor?: string;
  hasSelection?: boolean;
  onApplyForegroundColor?: () => void;
  designWidth?: number;
  designHeight?: number;
  isFlowChild?: boolean;
  project?: MochyProject;
  onUpdateProject?: (patch: Partial<MochyProject>, historyLabel?: string) => void;
  hoveredFontCssFamily?: string | null;
  onHoverFontChange?: (cssFamily: string | null) => void;
}

const TOOL_HINTS: Partial<Record<ToolId, string>> = {
  hand: 'Mano — arrastra para desplazar la vista del lienzo',
  zoom: 'Zoom — clic para acercar, Alt+clic para alejar (o rueda del ratón)',
  eyedropper: 'Cuentagotas — haz clic sobre cualquier capa o portada para copiar su color',
  cover: 'Portada (cover) — arrastra o haz clic en el lienzo para colocarla',
  box: 'Panel Glass (box) — arrastra o haz clic en el lienzo para crear una tarjeta cristal',
  shape: 'Forma (shape) — arrastra o haz clic en el lienzo para crear una forma',
  path: 'Trazado SVG (path) — haz clic en el lienzo para insertar un icono/vector SVG Mochy',
  text: 'Texto / Token Mochy (text) — haz clic en el lienzo para añadir texto',
  button: 'Botón Mochy (button) — haz clic en el lienzo para crear un botón interactivo',
  visualizer: 'Espectro de Audio (visualizer) — arrastra o haz clic para añadir barras de espectro',
  blur: 'Desenfoque Progresivo (blur) — arrastra para crear un velo de desenfoque Android 12+',
};

export const ToolOptionsBar: React.FC<ToolOptionsBarProps> = ({
  activeTool,
  selectedLayer,
  selectedLayerIds = [],
  onAlignLayers,
  onUpdateLayer,
  snapEnabled,
  onToggleSnap,
  showGrid,
  onToggleGrid,
  zoom,
  onChangeZoom,
  onFitZoom,
  backgroundSummary,
  showBgDrawer = false,
  onToggleBgDrawer,
  foregroundColor,
  hasSelection = false,
  onApplyForegroundColor,
  designWidth = 390,
  designHeight = 800,
  isFlowChild = false,
  project,
  onUpdateProject,
  hoveredFontCssFamily = null,
  onHoverFontChange,
}) => {
  const isTextLayer = Boolean(
    selectedLayer &&
      (selectedLayer.type === 'text' ||
        selectedLayer.type === 'title' ||
        selectedLayer.type === 'artist' ||
        selectedLayer.type === 'album' ||
        selectedLayer.type === 'time')
  );
  const selectedSchema = selectedLayer ? BLOCK_INSPECTOR_SCHEMAS[selectedLayer.type] : undefined;
  const widthSpec = selectedSchema?.positionFields.width;
  const heightSpec = selectedSchema?.positionFields.height;
  const showWidthControl = Boolean(
    widthSpec && !(isFlowChild && selectedLayer && WIDTHLESS_BLOCK_TYPES.has(selectedLayer.type))
  );

  const safeDesignW = designWidth || 390;
  const safeDesignH = Math.min(800, designHeight || 800);
  const xMin =
    selectedLayer && !isFlowChild
      ? Math.round(safeDesignW / 2 - 400 - selectedLayer.width / 2)
      : -1200;
  const xMax =
    selectedLayer && !isFlowChild
      ? Math.round(safeDesignW / 2 + 400 - selectedLayer.width / 2)
      : 2000;
  const yMin =
    selectedLayer && !isFlowChild
      ? Math.round(safeDesignH / 2 - 400 - selectedLayer.height / 2)
      : -1200;
  const yMax =
    selectedLayer && !isFlowChild
      ? Math.round(safeDesignH / 2 + 400 - selectedLayer.height / 2)
      : 1600;

  return (
    <div className="min-h-10 py-1.5 shrink-0 bg-[var(--studio-raised)] border-b border-[var(--studio-hairline)] px-2 sm:px-3 flex flex-wrap items-center gap-x-2.5 min-[1281px]:gap-x-3.5 gap-y-1.5 text-[12px] text-[var(--studio-text-secondary)]">
      {activeTool === 'move' ? (
        <div className="flex flex-wrap items-center gap-1.5 min-[1281px]:gap-2 min-w-0">
          {isTextLayer && selectedLayer && project && onUpdateProject && (
            <>
              <FontPickerControl
                compact
                project={project}
                onUpdateProject={onUpdateProject}
                fontSize={selectedLayer.props.fontSize || 18}
                fontWeight={selectedLayer.props.fontWeight || 'bold'}
                resolvedPreviewText={selectedLayer.props.text || selectedLayer.name || 'Sample'}
                hoveredFontCssFamily={hoveredFontCssFamily}
                onHoverFontChange={onHoverFontChange}
              />
              <select
                value={selectedLayer.props.fontWeight || 'bold'}
                onChange={(e) =>
                  onUpdateLayer(
                    selectedLayer.id,
                    {
                      props: {
                        ...selectedLayer.props,
                        fontWeight: e.target.value as LayerNode['props']['fontWeight'],
                      },
                    },
                    'Peso fuente'
                  )
                }
                title="Peso tipográfico (Regular o Bold de la skin)"
                className="h-6 bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] px-1.5 text-[11px] text-[var(--studio-text)]"
              >
                <option value="thin">Thin</option>
                <option value="light">Light</option>
                <option value="normal">Regular</option>
                <option value="medium">Medium</option>
                <option value="semibold">SemiBold</option>
                <option value="bold">Bold</option>
                <option value="black">Black</option>
              </select>
              <RangeNumberInput
                label="T"
                compact
                value={Math.round(selectedLayer.props.fontSize || 18)}
                min={8}
                max={72}
                unit="sp"
                defaultValue={18}
                inputWidthClass="w-11"
                onChange={(val) =>
                  onUpdateLayer(
                    selectedLayer.id,
                    { props: { ...selectedLayer.props, fontSize: Math.round(val) } },
                    'Tamaño fuente'
                  )
                }
              />
              <div className="flex items-center bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] p-0.5">
                {(['start', 'center', 'end'] as const).map((al) => {
                  const active = (selectedLayer.props.align || 'center') === al;
                  return (
                    <button
                      key={al}
                      type="button"
                      onClick={() =>
                        onUpdateLayer(
                          selectedLayer.id,
                          { props: { ...selectedLayer.props, align: al } },
                          'Alineación texto'
                        )
                      }
                      title={al === 'start' ? 'Izquierda' : al === 'center' ? 'Centro' : 'Derecha'}
                      className={`p-0.5 rounded-[6px] ${
                        active ? 'bg-[var(--studio-accent)] text-white' : 'text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)]'
                      }`}
                    >
                      {al === 'start' ? (
                        <AlignLeft className="w-3 h-3" />
                      ) : al === 'center' ? (
                        <AlignCenter className="w-3 h-3" />
                      ) : (
                        <AlignRight className="w-3 h-3" />
                      )}
                    </button>
                  );
                })}
              </div>
              <div className="h-4 w-px bg-[var(--studio-raised)]" />
            </>
          )}
          <span className="font-medium text-[var(--studio-text)] whitespace-nowrap">Transformar</span>
          <div className="h-4 w-px bg-[var(--studio-raised)] hidden sm:block" />
          {selectedLayer ? (
            <>
              <RangeNumberInput
                label="X"
                compact
                value={Math.round(selectedLayer.x)}
                min={xMin}
                max={xMax}
                unit="dp"
                defaultValue={Math.round(safeDesignW / 2 - selectedLayer.width / 2)}
                inputWidthClass="w-10 min-[1281px]:w-12"
                onChange={(val) => onUpdateLayer(selectedLayer.id, { x: Math.round(val) }, 'Mover X')}
              />
              <RangeNumberInput
                label="Y"
                compact
                value={Math.round(selectedLayer.y)}
                min={yMin}
                max={yMax}
                unit="dp"
                defaultValue={Math.round(safeDesignH / 2 - selectedLayer.height / 2)}
                inputWidthClass="w-10 min-[1281px]:w-12"
                onChange={(val) => onUpdateLayer(selectedLayer.id, { y: Math.round(val) }, 'Mover Y')}
              />
              {showWidthControl && widthSpec ? (
                <RangeNumberInput
                  label="W"
                  compact
                  value={Math.round(selectedLayer.width)}
                  min={widthSpec.min}
                  max={widthSpec.max}
                  unit="dp"
                  defaultValue={widthSpec.defaultValue}
                  inputWidthClass="w-10 min-[1281px]:w-12"
                  onChange={(val) => onUpdateLayer(selectedLayer.id, { width: Math.round(val) }, 'Ancho')}
                />
              ) : (
                isFlowChild &&
                WIDTHLESS_BLOCK_TYPES.has(selectedLayer.type) && (
                  <div className="text-[10px] font-mono text-[var(--studio-text-muted)] px-1.5 py-0.5 rounded-[6px] bg-[var(--studio-bg)] border border-[var(--studio-hairline)] whitespace-nowrap">
                    W: Auto
                  </div>
                )
              )}
              {heightSpec && (
                <RangeNumberInput
                  label="H"
                  compact
                  value={Math.round(selectedLayer.height)}
                  min={heightSpec.min}
                  max={heightSpec.max}
                  unit="dp"
                  defaultValue={heightSpec.defaultValue}
                  inputWidthClass="w-10 min-[1281px]:w-12"
                  onChange={(val) => onUpdateLayer(selectedLayer.id, { height: Math.round(val) }, 'Alto')}
                />
              )}
              <RangeNumberInput
                label="R°"
                compact
                value={Math.round(selectedLayer.rotate)}
                min={-180}
                max={180}
                unit="°"
                defaultValue={0}
                inputWidthClass="w-9 min-[1281px]:w-11"
                onChange={(val) => onUpdateLayer(selectedLayer.id, { rotate: Math.round(val) }, 'Rotar')}
              />
              <button
                type="button"
                onClick={() =>
                  onUpdateLayer(
                    selectedLayer.id,
                    { rotate: selectedLayer.rotate === 0 ? 180 : 0 },
                    'Rotar 180°'
                  )
                }
                title="Rotar 180°"
                className="p-1 rounded hover:bg-[var(--studio-raised)] text-[var(--studio-text-secondary)]"
              >
                <FlipHorizontal className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onUpdateLayer(selectedLayer.id, { x: 24, y: 100 }, 'Centrar capa')}
                title="Restablecer posición"
                className="p-1 rounded hover:bg-[var(--studio-raised)] text-[var(--studio-text-secondary)]"
              >
                <FlipVertical className="w-3.5 h-3.5" />
              </button>

              {onAlignLayers && (
                <>
                  <div className="h-4 w-px bg-[var(--studio-raised)]" />
                  <div
                    className="flex items-center gap-0.5 bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded px-1 py-0.5"
                    title="Alinear capas (Shift+clic para seleccionar varias)"
                  >
                    {selectedLayerIds.length >= 2 && (
                      <span className="px-1.5 text-[10px] font-mono text-sky-700 dark:text-sky-300 whitespace-nowrap">
                        {selectedLayerIds.length} sel.
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => onAlignLayers('left')}
                      title="Alinear bordes izquierdos"
                      className="p-1 rounded hover:bg-[var(--studio-raised)] text-[var(--studio-text-secondary)] hover:text-sky-700 dark:text-sky-300"
                    >
                      <svg viewBox="0 0 14 14" className="w-3.5 h-3.5" fill="currentColor">
                        <rect x="1" y="1" width="1.5" height="12" rx="0.5" />
                        <rect x="4" y="3" width="8" height="3" rx="0.6" />
                        <rect x="4" y="8" width="5" height="3" rx="0.6" opacity="0.7" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => onAlignLayers('centerH')}
                      title="Centrar horizontalmente"
                      className="p-1 rounded hover:bg-[var(--studio-raised)] text-[var(--studio-text-secondary)] hover:text-sky-700 dark:text-sky-300"
                    >
                      <svg viewBox="0 0 14 14" className="w-3.5 h-3.5" fill="currentColor">
                        <rect x="6.25" y="1" width="1.5" height="12" rx="0.5" />
                        <rect x="2" y="3" width="10" height="3" rx="0.6" />
                        <rect x="3.5" y="8" width="7" height="3" rx="0.6" opacity="0.7" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => onAlignLayers('right')}
                      title="Alinear bordes derechos"
                      className="p-1 rounded hover:bg-[var(--studio-raised)] text-[var(--studio-text-secondary)] hover:text-sky-700 dark:text-sky-300"
                    >
                      <svg viewBox="0 0 14 14" className="w-3.5 h-3.5" fill="currentColor">
                        <rect x="11.5" y="1" width="1.5" height="12" rx="0.5" />
                        <rect x="2" y="3" width="8" height="3" rx="0.6" />
                        <rect x="5" y="8" width="5" height="3" rx="0.6" opacity="0.7" />
                      </svg>
                    </button>
                    <div className="w-px h-3.5 bg-[var(--studio-raised)] mx-0.5" />
                    <button
                      type="button"
                      onClick={() => onAlignLayers('top')}
                      title="Alinear bordes superiores"
                      className="p-1 rounded hover:bg-[var(--studio-raised)] text-[var(--studio-text-secondary)] hover:text-sky-700 dark:text-sky-300"
                    >
                      <svg viewBox="0 0 14 14" className="w-3.5 h-3.5" fill="currentColor">
                        <rect x="1" y="1" width="12" height="1.5" rx="0.5" />
                        <rect x="3" y="4" width="3" height="8" rx="0.6" />
                        <rect x="8" y="4" width="3" height="5" rx="0.6" opacity="0.7" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => onAlignLayers('centerV')}
                      title="Centrar verticalmente"
                      className="p-1 rounded hover:bg-[var(--studio-raised)] text-[var(--studio-text-secondary)] hover:text-sky-700 dark:text-sky-300"
                    >
                      <svg viewBox="0 0 14 14" className="w-3.5 h-3.5" fill="currentColor">
                        <rect x="1" y="6.25" width="12" height="1.5" rx="0.5" />
                        <rect x="3" y="2" width="3" height="10" rx="0.6" />
                        <rect x="8" y="3.5" width="3" height="7" rx="0.6" opacity="0.7" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => onAlignLayers('bottom')}
                      title="Alinear bordes inferiores"
                      className="p-1 rounded hover:bg-[var(--studio-raised)] text-[var(--studio-text-secondary)] hover:text-sky-700 dark:text-sky-300"
                    >
                      <svg viewBox="0 0 14 14" className="w-3.5 h-3.5" fill="currentColor">
                        <rect x="1" y="11.5" width="12" height="1.5" rx="0.5" />
                        <rect x="3" y="2" width="3" height="8" rx="0.6" />
                        <rect x="8" y="5" width="3" height="5" rx="0.6" opacity="0.7" />
                      </svg>
                    </button>

                    {selectedLayerIds.length >= 2 && (
                      <>
                        <div className="w-px h-3.5 bg-[var(--studio-raised)] mx-0.5" />
                        <button
                          type="button"
                          onClick={() => onAlignLayers('matchSize')}
                          title="Igualar ancho y alto (W × H) a la capa principal"
                          className="px-1.5 py-0.5 rounded hover:bg-sky-500/20 text-[10px] font-mono text-sky-700 dark:text-sky-300 whitespace-nowrap"
                        >
                          W×H
                        </button>
                        {selectedLayerIds.length >= 3 && (
                          <>
                            <button
                              type="button"
                              onClick={() => onAlignLayers('distributeH')}
                              title="Distribuir horizontalmente uniforme"
                              className="px-1.5 py-0.5 rounded hover:bg-sky-500/20 text-[10px] font-mono text-[var(--studio-text)] whitespace-nowrap"
                            >
                              Dist H
                            </button>
                            <button
                              type="button"
                              onClick={() => onAlignLayers('distributeV')}
                              title="Distribuir verticalmente uniforme"
                              className="px-1.5 py-0.5 rounded hover:bg-sky-500/20 text-[10px] font-mono text-[var(--studio-text)] whitespace-nowrap"
                            >
                              Dist V
                            </button>
                          </>
                        )}
                      </>
                    )}
                  </div>
                </>
              )}
            </>
          ) : (
            <span className="text-[var(--studio-text-muted)] whitespace-nowrap">
              Selecciona una capa (Shift+clic para varias, flechas para mover 1 dp / Shift+Flecha 10 dp)
            </span>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-3 shrink-0">
          {activeTool === 'text' && project && onUpdateProject && (
            <>
              <FontPickerControl
                compact
                project={project}
                onUpdateProject={onUpdateProject}
                hoveredFontCssFamily={hoveredFontCssFamily}
                onHoverFontChange={onHoverFontChange}
              />
              <div className="h-4 w-px bg-[var(--studio-raised)]" />
            </>
          )}
          <span className="font-medium text-[var(--studio-text)] whitespace-nowrap">
            {TOOL_HINTS[activeTool] || 'Herramienta Mochy'}
          </span>
          {activeTool === 'eyedropper' && foregroundColor && onApplyForegroundColor && (
            <div className="flex items-center gap-1.5">
              <span
                className="w-4 h-4 rounded-[6px] border border-[var(--studio-hairline-strong)] shrink-0"
                style={{ backgroundColor: mochyHexToCss(foregroundColor, foregroundColor) }}
                title={foregroundColor}
              />
              <span className="font-mono text-[11px] text-[var(--studio-text-secondary)]">{foregroundColor}</span>
              <button
                type="button"
                disabled={!hasSelection}
                onClick={onApplyForegroundColor}
                title="Rellenar con color frontal (Alt+Retroceso)"
                className="px-2 py-0.5 rounded-[6px] bg-[var(--studio-accent)] hover:bg-[var(--studio-accent-hover)] disabled:opacity-35 text-[11px] font-medium text-white whitespace-nowrap"
              >
                Aplicar a capa seleccionada
              </button>
            </div>
          )}
        </div>
      )}

      {/* Right side canvas view helpers */}
      <div className="ml-auto flex items-center gap-1.5 shrink-0">
        {onToggleBgDrawer && (
          <button
            type="button"
            onClick={onToggleBgDrawer}
            title={`Configurar fondo animado${backgroundSummary ? ` (${backgroundSummary})` : ''}`}
            className={`flex items-center gap-1.5 h-7 px-2.5 rounded-[7px] transition-colors whitespace-nowrap border text-[12px] ${
              showBgDrawer
                ? 'bg-[var(--studio-raised)] border-[var(--studio-hairline-strong)] text-[var(--studio-text)]'
                : 'bg-[var(--studio-card)] border-[var(--studio-hairline)] text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-raised)]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-[var(--studio-text-muted)] shrink-0" />
            <span>
              Fondo
              {backgroundSummary && (
                <span className="hidden min-[1281px]:inline text-[var(--studio-text-muted)]"> · {backgroundSummary}</span>
              )}
            </span>
          </button>
        )}
        <button
          type="button"
          onClick={onToggleSnap}
          title="Ajuste magnético a guías (Ctrl+;)"
          aria-label="Snap"
          className={`flex items-center gap-1 h-7 px-2 rounded-[6px] border text-[12px] transition-colors whitespace-nowrap ${
            snapEnabled
              ? 'bg-[#52647A] border-[#6B809A] text-white'
              : 'border-transparent text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] hover:bg-[#444444]'
          }`}
        >
          <Magnet className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden min-[1281px]:inline">Snap</span>
        </button>
        <button
          type="button"
          onClick={onToggleGrid}
          title="Mostrar cuadrícula (Ctrl+')"
          aria-label="Rejilla"
          className={`flex items-center gap-1 h-7 px-2 rounded-[6px] border text-[12px] transition-colors whitespace-nowrap ${
            showGrid
              ? 'bg-[#52647A] border-[#6B809A] text-white'
              : 'border-transparent text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] hover:bg-[#444444]'
          }`}
        >
          <Grid className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden min-[1281px]:inline">Rejilla</span>
        </button>
        <div className="h-4 w-px bg-[var(--studio-hairline)]" />
        <div className="flex items-center gap-1" title="Zoom: Ctrl++ / Ctrl+- / Ctrl+0 (Encajar) / Ctrl+1 (100%)">
          <button
            type="button"
            onClick={() => onChangeZoom(Number(Math.max(0.25, zoom - 0.15).toFixed(2)))}
            className="w-6 h-6 rounded-[6px] bg-[var(--studio-card)] border border-[var(--studio-hairline)] hover:bg-[var(--studio-raised)] text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] text-xs flex items-center justify-center transition-colors"
            title="Alejar (Ctrl+-)"
          >
            -
          </button>
          <select
            value={Math.round(zoom * 100)}
            onChange={(e) => onChangeZoom(Number(e.target.value) / 100)}
            aria-label="Nivel de zoom"
            className="h-6 bg-[var(--studio-card)] border border-[var(--studio-hairline)] rounded-[6px] px-1.5 font-mono text-[11px] text-[var(--studio-text)] tabular-nums"
          >
            {Array.from(
              new Set([25, 50, 75, 85, 100, 125, 150, 200, 300, 400, Math.round(zoom * 100)])
            )
              .sort((a, b) => a - b)
              .map((pct) => (
                <option key={pct} value={pct}>
                  {pct}%
                </option>
              ))}
          </select>
          <button
            type="button"
            onClick={() => onChangeZoom(Number(Math.min(4.0, zoom + 0.15).toFixed(2)))}
            className="w-6 h-6 rounded-[6px] bg-[var(--studio-card)] border border-[var(--studio-hairline)] hover:bg-[var(--studio-raised)] text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] text-xs flex items-center justify-center transition-colors"
            title="Acercar (Ctrl++)"
          >
            +
          </button>
          {onFitZoom && (
            <button
              type="button"
              onClick={onFitZoom}
              aria-label="Encajar"
              className="px-2 h-6 rounded-[6px] bg-[var(--studio-card)] border border-[var(--studio-hairline)] hover:bg-[var(--studio-raised)] text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] text-[11px] flex items-center gap-1 whitespace-nowrap transition-colors"
              title="Ajustar lienzo a la pantalla"
            >
              <Maximize2 className="w-3 h-3 text-[var(--studio-text-muted)] shrink-0" />
              <span className="hidden min-[1281px]:inline">Encajar</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
