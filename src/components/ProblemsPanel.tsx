import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  EyeOff,
  Info,
  RotateCcw,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { MOCHY_LIMITS, MochyProject, ValidationIssue } from '../types/mochy';

interface ProblemsPanelProps {
  issues: ValidationIssue[];
  project: MochyProject;
  manifestBytes?: number;
  blockCount?: number;
  maxContainerDepth?: number;
  onSelectLayer?: (layerId: string) => void;
  onApplyFix?: (fixId: string, issue: ValidationIssue) => void;
  fixableCount?: number;
  onFixAll?: () => void;
}

type FilterSeverity = 'all' | 'error' | 'warning' | 'info';

interface FriendlyIssueInfo {
  title: string;
  description: string;
  quickFixId?: string;
  quickFixLabel?: string;
}

function getIssueKey(issue: ValidationIssue): string {
  return `${issue.code}::${issue.layerId || ''}::${issue.field || ''}::${issue.target || ''}`;
}

function describeIssueForUser(issue: ValidationIssue): FriendlyIssueInfo {
  const cleanMsg = issue.message.replace(/^\[[A-Z0-9_]+\]\s*/, '').trim();

  if (issue.code === 'PAGE_NOT_EXPORTED') {
    const isLyrics = (issue.target || '').includes('lyricsPage');
    const isQueue = (issue.target || '').includes('queuePage');
    const pageName = isLyrics ? 'Página Letras' : isQueue ? 'Página Cola' : 'Subpágina';
    return {
      title: `${pageName} desactivada`,
      description: 'Tiene capas creadas, pero no se incluirá en el archivo exportado hasta que la actives.',
      quickFixId: isLyrics ? 'ENABLE_LYRICS_PAGE' : isQueue ? 'ENABLE_QUEUE_PAGE' : undefined,
      quickFixLabel: 'Activar exportación',
    };
  }

  if (issue.code === 'FIELD_NOT_EXPORTED') {
    const targetParts = (issue.target || '').split('.');
    const layerLabel = targetParts.length >= 2 ? targetParts[1] : 'Esta capa';
    if (issue.field === 'perspective') {
      return {
        title: `${layerLabel} · Perspectiva no compatible`,
        description:
          'Mochy usa una cámara fija en Android, así que este ajuste solo cambia la vista previa.',
        quickFixId: issue.layerId ? 'RESET_PERSPECTIVE' : undefined,
        quickFixLabel: 'Quitar ajuste',
      };
    }
    const fieldNameMap: Record<string, string> = {
      block: 'capa',
      opacity: 'opacidad',
      rotate: 'rotación',
      scale: 'escala',
      blur: 'desenfoque',
      animate: 'animación',
      enter: 'entrada',
      states: 'estados',
      glassFrost: 'cristal esmerilado',
      dropShadow: 'sombra',
      vizStyle: 'estilo del visualizador',
      barStyle: 'estilo de la barra',
      rotateX: 'inclinación vertical',
      rotateY: 'inclinación horizontal',
      'rotateX/rotateY': 'inclinación 3D',
    };
    const friendlyField = issue.field ? fieldNameMap[issue.field] || issue.field : 'ajuste';
    return {
      title: `${layerLabel} · ${friendlyField[0].toUpperCase()}${friendlyField.slice(1)} no incluido`,
      description: cleanMsg.replace(/^[^:]+:\s*/, ''),
    };
  }

  if (issue.code === 'OFFSET_OUT_OF_RANGE' || issue.code === 'POSITION_OUT_OF_RANGE') {
    return {
      title: issue.target || 'Capa fuera de rango',
      description: 'Está demasiado lejos del centro (±400 dp). Acércala o agrúpala para que no se desplace al exportar.',
    };
  }

  if (issue.code === 'MAX_BLOCKS_PER_LIST' || issue.code === 'BLOCK_LIMIT') {
    return {
      title: 'Límite de capas alcanzado',
      description: `Mochy permite máximo ${MOCHY_LIMITS.MAX_BLOCKS_PER_LIST} bloques por lista. Agrupa o elimina capas extra.`,
    };
  }

  if (issue.code === 'MAX_GROUP_DEPTH' || issue.code === 'GROUP_DEPTH') {
    return {
      title: 'Demasiados niveles de carpetas',
      description: `Mochy admite hasta ${MOCHY_LIMITS.MAX_GROUP_DEPTH} niveles anidados. Saca una carpeta hacia afuera.`,
    };
  }

  if (issue.code === 'INVALID_WHEN') {
    return {
      title: `${issue.target || 'Condición'} inválida`,
      description: 'Revisa la regla de visibilidad en Opciones avanzadas de la pestaña Animación.',
    };
  }

  if (issue.code === 'LEGACY_MINI') {
    return {
      title: 'Formato antiguo de mini reproductor',
      description: 'Actualízalo al formato moderno para que funcione correctamente en Mochy.',
    };
  }

  if (issue.code === 'MANIFEST_TOO_LARGE') {
    return {
      title: 'Archivo demasiado grande',
      description: `El diseño supera los ${MOCHY_LIMITS.MAX_MANIFEST_BYTES / 1024} KB permitidos por Mochy.`,
    };
  }

  const niceTarget = issue.target
    ? issue.target
        .replace(/^player\./i, '')
        .replace(/^mini\./i, 'Mini · ')
        .replace(/\./g, ' · ')
    : 'Revisión';

  return {
    title: niceTarget,
    description: cleanMsg,
  };
}

export const ProblemsPanel: React.FC<ProblemsPanelProps> = ({
  issues,
  project,
  manifestBytes = 0,
  blockCount = project.layers.filter((l) => l.visible).length,
  maxContainerDepth = 1,
  onSelectLayer,
  onApplyFix,
  fixableCount = 0,
  onFixAll,
}) => {
  const [filter, setFilter] = useState<FilterSeverity>('all');
  const [showQuotas, setShowQuotas] = useState(false);
  const [dismissedKeys, setDismissedKeys] = useState<Set<string>>(() => new Set());

  const visibleIssues = useMemo(
    () => issues.filter((iss) => iss.severity === 'error' || !dismissedKeys.has(getIssueKey(iss))),
    [issues, dismissedKeys]
  );

  const dismissedCount = Math.max(0, issues.length - visibleIssues.length);

  const counts = useMemo(() => {
    let error = 0;
    let warning = 0;
    let info = 0;
    for (const iss of visibleIssues) {
      if (iss.severity === 'error') error++;
      else if (iss.severity === 'warning') warning++;
      else info++;
    }
    return { all: visibleIssues.length, error, warning, info };
  }, [visibleIssues]);

  const filteredIssues = useMemo(() => {
    const ordered = [...visibleIssues].sort((a, b) => {
      const rank = { error: 0, warning: 1, info: 2 };
      return rank[a.severity] - rank[b.severity];
    });
    if (filter === 'all') return ordered;
    return ordered.filter((i) => i.severity === filter);
  }, [visibleIssues, filter]);

  const manifestKb = manifestBytes / 1024;
  const maxManifestKb = MOCHY_LIMITS.MAX_MANIFEST_BYTES / 1024;

  const quotas = [
    {
      label: 'Capas/lista',
      current: blockCount,
      max: MOCHY_LIMITS.MAX_BLOCKS_PER_LIST,
      unit: '',
    },
    {
      label: 'Niveles',
      current: maxContainerDepth,
      max: MOCHY_LIMITS.MAX_GROUP_DEPTH - 1,
      displayMax: MOCHY_LIMITS.MAX_GROUP_DEPTH,
      unit: '',
    },
    {
      label: 'Menú',
      current: project.menuItems?.length ?? 0,
      max: MOCHY_LIMITS.MAX_MENU_ITEMS,
      unit: '',
    },
    {
      label: 'Acciones',
      current: project.actions?.length ?? 0,
      max: MOCHY_LIMITS.MAX_ACTIONS,
      unit: '',
    },
    ...((project.customSheets?.length ?? 0) > 0
      ? [
          {
            label: 'Hojas',
            current: project.customSheets?.length ?? 0,
            max: MOCHY_LIMITS.MAX_SHEETS,
            unit: '',
          },
        ]
      : []),
    {
      label: 'Pestañas',
      current: project.bar.tabs.length,
      max: MOCHY_LIMITS.MAX_BAR_TABS,
      unit: '',
    },
    {
      label: 'Tamaño',
      current: Number(manifestKb.toFixed(1)),
      max: maxManifestKb,
      unit: ' KB',
    },
  ];

  const hasQuotaWarning = quotas.some((q) => {
    const limitForPct = q.displayMax ?? q.max;
    const isOver = q.displayMax ? q.current >= q.displayMax : q.current > q.max;
    return isOver || q.current / Math.max(1, limitForPct) >= 0.8;
  });

  const dismissIssue = (issue: ValidationIssue) => {
    const key = getIssueKey(issue);
    setDismissedKeys((prev) => {
      const next = new Set(prev);
      next.add(key);
      return next;
    });
  };

  return (
    <div className="flex flex-col h-full bg-[var(--studio-card)] text-[var(--studio-text)] select-none">
      {/* Compact status header + collapsible Mochy limits */}
      <div className="border-b border-[var(--studio-hairline)] bg-[var(--studio-deep)]">
        <div className="px-2.5 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            {counts.error > 0 ? (
              <>
                <AlertCircle className="w-3.5 h-3.5 text-[#dc2626] dark:text-[#e5484d] shrink-0" />
                <span className="text-[11px] font-medium text-[#dc2626] dark:text-[#e5484d] truncate">
                  {counts.error} error{counts.error === 1 ? '' : 'es'} por corregir
                </span>
              </>
            ) : counts.warning > 0 ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-[#16a34a] dark:text-[#4cc38a] shrink-0" />
                <span className="text-[11px] font-medium text-[#16a34a] dark:text-[#4cc38a] truncate">
                  Listo · {counts.warning} aviso{counts.warning === 1 ? '' : 's'}
                </span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-[#16a34a] dark:text-[#4cc38a] shrink-0" />
                <span className="text-[11px] font-medium text-[#16a34a] dark:text-[#4cc38a] truncate">
                  Listo para exportar
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {fixableCount > 0 && onFixAll && (
              <button
                type="button"
                onClick={onFixAll}
                title="Aplicar todas las correcciones automáticas"
                className="px-2 py-0.5 rounded-[6px] bg-[var(--studio-accent)] hover:bg-[var(--studio-accent-hover)] text-white text-[10px] font-medium flex items-center gap-1 whitespace-nowrap"
              >
                <Wrench className="w-2.5 h-2.5" />
                <span>Corregir ({fixableCount})</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowQuotas((v) => !v)}
              title="Ver límites de capacidad de Mochy"
              className={`px-1.5 py-0.5 rounded-[6px] border text-[10px] flex items-center gap-0.5 transition-colors whitespace-nowrap ${
                hasQuotaWarning
                  ? 'bg-[#3A3224] border-[#7A6132] text-amber-600 dark:text-[#F6C873]'
                  : 'bg-[var(--studio-bg)] border-[var(--studio-hairline)] text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)]'
              }`}
            >
              <span>Límites</span>
              {showQuotas ? (
                <ChevronDown className="w-3 h-3" />
              ) : (
                <ChevronRight className="w-3 h-3" />
              )}
            </button>
          </div>
        </div>

        {showQuotas && (
          <div className="px-2.5 pb-2.5 pt-1 grid grid-cols-2 gap-1.5 border-t border-[#292929]">
            {quotas.map((q) => {
              const limitForPct = q.displayMax ?? q.max;
              const pct = Math.min(100, (q.current / Math.max(1, limitForPct)) * 100);
              const isOver = q.displayMax ? q.current >= q.displayMax : q.current > q.max;
              const isNear = !isOver && pct >= 80;
              return (
                <div
                  key={q.label}
                  className={`rounded-[6px] px-2 py-1 border ${
                    isOver
                      ? 'bg-[#3D2626] border-[#7A3B3B]'
                      : isNear
                      ? 'bg-[#3A3224] border-[#7A6132]'
                      : 'bg-[var(--studio-bg)] border-[var(--studio-hairline)]'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-[var(--studio-text-muted)]">{q.label}</span>
                    <span
                      className={`font-mono tabular-nums ${
                        isOver ? 'text-[#dc2626] dark:text-[#e5484d] font-semibold' : isNear ? 'text-amber-600 dark:text-[#F6C873]' : 'text-[var(--studio-text)]'
                      }`}
                    >
                      {q.current}/{limitForPct}
                      {q.unit}
                    </span>
                  </div>
                  <div className="mt-1 h-[3px] w-full bg-[var(--studio-deep)] overflow-hidden">
                    <div
                      className={`h-full transition-colors ${
                        isOver ? 'bg-[#E5534B]' : isNear ? 'bg-[#E5A93B]' : 'bg-[var(--studio-accent)]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Filter Tabs */}
      {counts.all > 0 && (
        <div className="grid grid-cols-4 gap-1 p-1.5 border-b border-[var(--studio-hairline)] bg-[var(--studio-hover)] text-[10px]">
          {(
            [
              { id: 'all', label: `Todos (${counts.all})` },
              { id: 'error', label: `Errores (${counts.error})` },
              { id: 'warning', label: `Avisos (${counts.warning})` },
              { id: 'info', label: `Info (${counts.info})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-1 py-1 rounded-[6px] border font-medium whitespace-nowrap transition-colors ${
                filter === tab.id
                  ? 'bg-[var(--studio-raised)] border-[#666666] text-[var(--studio-text)]'
                  : 'bg-[var(--studio-bg)] border-[var(--studio-hairline)] text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] hover:bg-[var(--studio-raised)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* Issues List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-2 bg-[var(--studio-card)]">
        {filteredIssues.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 px-4 text-center gap-2">
            <CheckCircle2 className="w-7 h-7 text-[#5CC98A]" />
            <div className="text-xs font-medium text-[var(--studio-text)]">
              {counts.all === 0
                ? 'Todo en orden'
                : 'Nada en este filtro'}
            </div>
            <p className="text-[11px] text-[var(--studio-text-muted)] leading-relaxed">
              {counts.all === 0
                ? 'Tu skin cumple con las reglas de exportación de Mochy.'
                : 'Cambia de filtro para ver los demás elementos.'}
            </p>
          </div>
        ) : (
          filteredIssues.map((issue, idx) => {
            const isErr = issue.severity === 'error';
            const isWarn = issue.severity === 'warning';
            const info = describeIssueForUser(issue);
            const effectiveFixId = issue.autoFixId || info.quickFixId;
            const effectiveFixLabel = issue.autoFixId ? 'Corregir' : info.quickFixLabel || 'Corregir';
            const cardCls = isErr
              ? 'bg-[#3A2626] border-[#753B3B] hover:border-[#9E4F4F]'
              : isWarn
              ? 'bg-[#363024] border-[#6B5730] hover:border-[#967A40]'
              : 'bg-[var(--studio-card-soft)] border-[var(--studio-hairline)] hover:border-[var(--studio-hairline)]';

            return (
              <div
                key={`${getIssueKey(issue)}-${idx}`}
                onClick={() => {
                  if (issue.layerId && onSelectLayer) {
                    onSelectLayer(issue.layerId);
                  }
                }}
                className={`rounded-[8px] border p-2.5 transition-colors ${cardCls} ${
                  issue.layerId ? 'cursor-pointer' : ''
                }`}
              >
                <div className="flex items-start gap-2">
                  {isErr ? (
                    <AlertCircle className="w-3.5 h-3.5 text-[#dc2626] dark:text-[#e5484d] shrink-0 mt-0.5" />
                  ) : isWarn ? (
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-[#F6C873] shrink-0 mt-0.5" />
                  ) : (
                    <Info className="w-3.5 h-3.5 text-[var(--studio-text-muted)] shrink-0 mt-0.5" />
                  )}

                  <div className="flex-1 min-w-0 space-y-1">
                    <div
                      className="text-[11px] font-medium text-[#F2F2F2] leading-snug"
                      title={`Código técnico: ${issue.code}`}
                    >
                      {info.title}
                    </div>

                    <p className="text-[10.5px] leading-snug text-[var(--studio-text-secondary)] break-words">
                      {info.description}
                    </p>

                    <div className="flex items-center flex-wrap justify-between gap-1.5 pt-1">
                      <div className="flex items-center gap-2">
                        {issue.layerId && (
                          <span className="text-[10px] text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)]">
                            Ir a capa →
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 ml-auto">
                        {!isErr && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              dismissIssue(issue);
                            }}
                            title="Ocultar este aviso en esta sesión"
                            className="flex items-center gap-1 px-1.5 py-0.5 rounded-[6px] bg-[var(--studio-bg)]/80 hover:bg-[var(--studio-raised)] border border-[var(--studio-hairline-strong)] text-[10px] text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)] shrink-0"
                          >
                            <EyeOff className="w-2.5 h-2.5" />
                            <span>Ignorar</span>
                          </button>
                        )}

                        {effectiveFixId && onApplyFix && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onApplyFix(effectiveFixId, issue);
                            }}
                            className="flex items-center gap-1 px-2 py-0.5 rounded-[6px] bg-[var(--studio-accent)] hover:bg-[var(--studio-accent-hover)] text-[10px] font-medium text-white shrink-0"
                          >
                            <Wrench className="w-2.5 h-2.5" />
                            <span>{effectiveFixLabel}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Footer status / restore ignored */}
      {(dismissedCount > 0 || (counts.error === 0 && visibleIssues.length > 0)) && (
        <div className="px-2.5 py-1.5 border-t border-[var(--studio-hairline)] bg-[var(--studio-deep)] flex items-center justify-between gap-2 text-[10px] text-[var(--studio-text-secondary)]">
          <div className="flex items-center gap-1.5 min-w-0">
            <Sparkles className="w-3 h-3 text-[#5CC98A] shrink-0" />
            <span className="truncate">
              {counts.error === 0
                ? 'Avisos opcionales: puedes exportar.'
                : 'Corrige los errores antes de exportar.'}
            </span>
          </div>
          {dismissedCount > 0 && (
            <button
              type="button"
              onClick={() => setDismissedKeys(new Set())}
              className="flex items-center gap-1 text-[var(--studio-text-muted)] hover:text-[var(--studio-text)] shrink-0"
            >
              <RotateCcw className="w-2.5 h-2.5" />
              <span>Mostrar ({dismissedCount})</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};

