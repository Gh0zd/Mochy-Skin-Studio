import React from 'react';
import { RotateCcw, Link2, Unlink2 } from 'lucide-react';
import { LayerNode, MochyProject } from '../types/mochy';
import {
  getLayerInheritanceItems,
  getTemplatesForLayerType,
  LayerStyleTemplate,
} from '../data/layerStyleTemplates';

interface LayerTemplatesAndInheritanceProps {
  layer: LayerNode;
  project?: MochyProject;
  onUpdateLayer: (id: string, patch: Partial<LayerNode>, label?: string) => void;
}

const renderTemplateThumb = (kind: LayerStyleTemplate['miniatura']['kind']) => {
  switch (kind) {
    case 'cover_rounded':
      return <div className="w-6 h-6 rounded-[5px] bg-gradient-to-br from-sky-400 to-indigo-600 shadow-sm" />;
    case 'cover_vinyl':
      return (
        <div className="w-6 h-6 rounded-full bg-gradient-to-br from-neutral-700 to-neutral-900 border border-white/40 flex items-center justify-center">
          <div className="w-2 h-2 rounded-full bg-sky-400" />
        </div>
      );
    case 'cover_3d':
      return (
        <div
          className="w-6 h-6 rounded-[4px] bg-gradient-to-br from-cyan-400 to-blue-700"
          style={{ transform: 'perspective(80px) rotateY(-20deg) rotateX(10deg)' }}
        />
      );
    case 'cover_square':
      return <div className="w-6 h-6 rounded-none bg-gradient-to-br from-emerald-500 to-teal-700 border border-[var(--studio-hairline)]0" />;
    case 'cover_flat':
      return <div className="w-6 h-6 rounded-[8px] bg-neutral-600" />;
    case 'lyrics_flow':
      return (
        <div className="flex flex-col items-center gap-0.5 w-10">
          <div className="h-[2px] w-7 rounded bg-white/30" />
          <div className="h-[3px] w-9 rounded bg-white" />
          <div className="h-[2px] w-6 rounded bg-white/30" />
        </div>
      );
    case 'lyrics_custom':
      return (
        <div className="flex flex-col items-center gap-0.5 w-10">
          <div className="h-[2px] w-7 rounded bg-sky-400/35" />
          <div className="h-[3px] w-9 rounded bg-sky-300 " />
          <div className="h-[2px] w-6 rounded bg-sky-400/35" />
        </div>
      );
    case 'lyrics_mochy':
      return (
        <div className="flex flex-col items-start gap-0.5 w-9">
          <div className="h-[2.5px] w-8 rounded bg-white/90" />
          <div className="h-[2px] w-6 rounded bg-white/40" />
        </div>
      );
    case 'lyrics_prefix':
      return (
        <div className="font-mono text-[9px] text-emerald-700 dark:text-emerald-300 leading-none">&gt; line</div>
      );
    case 'lyrics_accent':
      return (
        <div className="flex flex-col items-center gap-0.5 w-10">
          <div className="h-[3px] w-9 rounded bg-[var(--studio-accent)]" />
          <div className="h-[2px] w-7 rounded bg-white/40" />
        </div>
      );
    case 'btn_circle':
      return <div className="w-5 h-5 rounded-full bg-white/25 border border-white/20" />;
    case 'btn_plain':
      return <div className="w-3 h-3 rounded-[6px] border border-[var(--studio-hairline)]0" />;
    case 'btn_glass':
      return <div className="w-6 h-5 rounded-[5px] bg-[var(--studio-raised)] border border-white/40 backdrop-blur-sm" />;
    case 'btn_pill':
      return <div className="w-8 h-4 rounded-full bg-[var(--studio-accent)]" />;
    case 'btn_outline':
      return <div className="w-6 h-5 rounded-[4px] border border-[var(--studio-hairline)]0" />;
    case 'vol_pill':
      return (
        <div className="w-10 h-1.5 rounded-full bg-white/20 overflow-hidden">
          <div className="w-6 h-full bg-[var(--studio-accent)] rounded-full" />
        </div>
      );
    case 'vol_thick':
      return (
        <div className="w-10 h-2.5 rounded-[8px] bg-white/20 overflow-hidden">
          <div className="w-6 h-full bg-white rounded-[8px]" />
        </div>
      );
    case 'vol_line':
      return (
        <div className="w-10 h-[2px] bg-white/25">
          <div className="w-6 h-full bg-white" />
        </div>
      );
    case 'vol_thumb':
      return (
        <div className="w-11 flex items-center gap-1">
          <div className="w-1.5 h-1.5 rounded-full bg-[var(--studio-raised)]5 shrink-0" />
          <div className="flex-1 h-1.5 rounded-full bg-white/20 overflow-hidden">
            <div className="w-3/5 h-full bg-[var(--studio-accent)] rounded-full" />
          </div>
          <div className="w-2 h-2 rounded-full bg-[var(--studio-raised)]5 shrink-0" />
        </div>
      );
    case 'text_bold':
      return <span className="text-[11px] font-bold text-white leading-none">Aa</span>;
    case 'text_light':
      return <span className="text-[11px] font-light text-white/90 leading-none">Aa</span>;
    case 'text_accent':
      return <span className="text-[11px] font-semibold text-[var(--studio-text-muted)] leading-none">Aa</span>;
    case 'text_soft':
      return <span className="text-[11px] font-medium text-white/55 leading-none">Aa</span>;
    case 'queue_preview':
    case 'queue_card':
    case 'queue_mochy':
      return (
        <div className="flex flex-col gap-0.5 w-10">
          <div className={`h-1.5 w-full rounded-[6px] ${kind === 'queue_card' ? 'bg-white/25 border border-white/30' : 'bg-white/30'}`} />
          <div className={`h-1.5 w-8 rounded-[6px] ${kind === 'queue_mochy' ? 'bg-white/20' : 'bg-white/20'}`} />
        </div>
      );
    case 'box_glass':
      return <div className="w-8 h-5 rounded-[5px] bg-[var(--studio-raised)] border border-white/40" />;
    case 'box_gradient':
      return <div className="w-8 h-5 rounded-[5px] bg-gradient-to-br from-indigo-500/80 to-purple-700/80" />;
    case 'box_border':
      return <div className="w-8 h-5 rounded-[4px] border border-[#2680eb] bg-[var(--studio-raised)]" />;
    case 'box_dark':
      return <div className="w-8 h-5 rounded-[5px] bg-[#141418] border border-white/20" />;
    default:
      return <div className="w-6 h-4 rounded-[8px] bg-white/20" />;
  }
};

export const LayerTemplatesAndInheritance: React.FC<LayerTemplatesAndInheritanceProps> = ({
  layer,
  project,
  onUpdateLayer,
}) => {
  // Lyrics already renders a dedicated 9-card template grid right below in InspectorPanel.
  const templates =
    layer.type === 'lyrics' ? [] : getTemplatesForLayerType(layer.type);
  const inheritanceItems = getLayerInheritanceItems(layer, project);

  if (templates.length === 0 && inheritanceItems.length === 0) return null;

  const handleReset = () => {
    const patch: Partial<LayerNode> = {};
    for (const item of inheritanceItems) {
      const sub = item.applyGlobal(layer, project);
      if (sub.props) patch.props = { ...layer.props, ...(patch.props || {}), ...sub.props };
      if (sub.filters) patch.filters = { ...layer.filters, ...(patch.filters || {}), ...sub.filters };
    }
    if (layer.type === 'cover') {
      patch.rotateX = 0;
      patch.rotateY = 0;
      patch.animate = '';
    }
    onUpdateLayer(layer.id, patch, 'Restablecer estilo global');
  };

  return (
    <div className="space-y-2 pb-2.5 mb-1 border-b border-[#3D3D3D]">
      {templates.length > 0 && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-[#BDBDBD]">
              Plantillas rápidas
            </span>
            <button
              type="button"
              onClick={handleReset}
              className="px-2 py-0.5 rounded-[4px] bg-[#363636] hover:bg-[#444444] border border-[#464646] text-[10.5px] text-[#BDBDBD] hover:text-[#EAEAEA] flex items-center gap-1 transition-colors"
              title="Restablecer propiedades heredadas a los tokens globales"
            >
              <RotateCcw className="w-2.5 h-2.5" />
              <span>Restablecer</span>
            </button>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {templates.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() =>
                  onUpdateLayer(layer.id, tpl.parche(layer), `Plantilla: ${tpl.nombre}`)
                }
                className="p-2 max-md:py-2.5 rounded-[4px] bg-[#282828] hover:bg-[#383838] border border-[#464646] hover:border-[#606060] flex flex-col items-center justify-center gap-1 transition-colors"
              >
                <div className="h-6 flex items-center justify-center">
                  {renderTemplateThumb(tpl.miniatura.kind)}
                </div>
                <span className="text-[10.5px] text-[#EAEAEA] leading-tight truncate max-w-full">
                  {tpl.nombre}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {inheritanceItems.length > 0 && (
        <div className="space-y-1 pt-0.5">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-medium text-[#BDBDBD]">
              Herencia de tema global
            </span>
            {templates.length === 0 && (
              <button
                type="button"
                onClick={handleReset}
                className="px-2 py-0.5 rounded-[4px] bg-[#363636] hover:bg-[#444444] border border-[#464646] text-[10.5px] text-[#BDBDBD] hover:text-[#EAEAEA] flex items-center gap-1 transition-colors"
                title="Restablecer propiedades heredadas a los tokens globales"
              >
                <RotateCcw className="w-2.5 h-2.5" />
                <span>Restablecer</span>
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1">
            {inheritanceItems.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() =>
                  onUpdateLayer(
                    layer.id,
                    item.usingGlobal ? item.applyCustom(layer, project) : item.applyGlobal(layer, project),
                    item.usingGlobal
                      ? `Personalizar ${item.label}`
                      : `Usar global en ${item.label}`
                  )
                }
                title={
                  item.usingGlobal
                    ? `Usando token global (${item.globalDisplay}). Clic para personalizar.`
                    : `Personalizado. Clic para volver al global (${item.globalDisplay}).`
                }
                className={`px-1.5 py-0.5 rounded-[6px] border text-[10px] flex items-center gap-1 transition-colors ${
                  item.usingGlobal
                    ? 'bg-[#223244] border-[#386088] text-[#9AC9FF]'
                    : 'bg-[#362D1E] border-[#6E5220] text-amber-600 dark:text-[#F6C873]'
                }`}
              >
                {item.usingGlobal ? (
                  <Link2 className="w-2.5 h-2.5 shrink-0" />
                ) : (
                  <Unlink2 className="w-2.5 h-2.5 shrink-0" />
                )}
                <span>{item.label}:</span>
                <span className="font-medium">
                  {item.usingGlobal ? 'Global' : 'Pers.'}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
