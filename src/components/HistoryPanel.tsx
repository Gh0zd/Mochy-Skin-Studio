import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, History, Redo2, Undo2 } from 'lucide-react';
import { HistoryEntry } from '../types/mochy';

interface HistoryPanelProps {
  entries: HistoryEntry[];
  currentIndex: number;
  onJumpTo: (index: number) => void;
  onUndo: () => void;
  onRedo: () => void;
}

interface GroupedHistoryItem {
  key: string;
  label: string;
  indices: number[]; // ascending order
  latestIndex: number;
  latestTimestamp: number;
}

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatTimeFull(ts: number): string {
  return new Date(ts).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export const HistoryPanel: React.FC<HistoryPanelProps> = ({
  entries,
  currentIndex,
  onJumpTo,
  onUndo,
  onRedo,
}) => {
  const [expandedKeys, setExpandedKeys] = useState<Set<string>>(() => new Set());

  const groups = useMemo<GroupedHistoryItem[]>(() => {
    const grouped: GroupedHistoryItem[] = [];
    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i];
      const normalized = entry.label.trim();
      const prev = grouped[grouped.length - 1];
      if (prev && prev.label === normalized) {
        prev.indices.push(i);
        prev.latestIndex = i;
        prev.latestTimestamp = entry.timestamp;
      } else {
        grouped.push({
          key: `${entry.id}`,
          label: normalized,
          indices: [i],
          latestIndex: i,
          latestTimestamp: entry.timestamp,
        });
      }
    }
    return grouped.reverse();
  }, [entries]);

  const toggleExpand = (key: string) => {
    setExpandedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  return (
    <div className="flex flex-col h-full bg-[var(--studio-card)]">
      <div className="px-2.5 py-2 border-b border-[var(--studio-hairline)] bg-[var(--studio-deep)] flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--studio-text)] min-w-0">
          <History className="w-3.5 h-3.5 text-[var(--studio-text-muted)] shrink-0" />
          <span className="truncate">Historial</span>
          <span className="text-[10px] text-[var(--studio-text-muted)] tabular-nums shrink-0">
            ({entries.length})
          </span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            disabled={currentIndex <= 0}
            onClick={onUndo}
            title="Deshacer (Ctrl+Z)"
            className="px-1.5 py-1 rounded-[6px] hover:bg-[var(--studio-hover)] text-[var(--studio-text-secondary)] disabled:opacity-30 flex items-center gap-1 text-[10px]"
          >
            <Undo2 className="w-3 h-3" />
          </button>
          <button
            type="button"
            disabled={currentIndex >= entries.length - 1}
            onClick={onRedo}
            title="Rehacer (Ctrl+Y)"
            className="px-1.5 py-1 rounded-[6px] hover:bg-[var(--studio-hover)] text-[var(--studio-text-secondary)] disabled:opacity-30 flex items-center gap-1 text-[10px]"
          >
            <Redo2 className="w-3 h-3" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto divide-y divide-[#2E2E2E] bg-[var(--studio-card)]">
        {groups.map((grp) => {
          const isGrouped = grp.indices.length > 1;
          const isExpanded = isGrouped && expandedKeys.has(grp.key);
          const containsCurrent = grp.indices.includes(currentIndex);
          const isAllFuture = grp.indices[0] > currentIndex;
          const isCurrentLatest = grp.latestIndex === currentIndex;

          return (
            <div key={grp.key} className="bg-[var(--studio-card)]">
              <div
                className={`flex items-center transition-colors ${
                  containsCurrent
                    ? 'bg-[#465A73] text-white'
                    : isAllFuture
                    ? 'text-[#848484] hover:bg-[var(--studio-hover)]'
                    : 'text-[var(--studio-text)] hover:bg-[var(--studio-hover)]'
                }`}
              >
                {isGrouped ? (
                  <button
                    type="button"
                    onClick={() => toggleExpand(grp.key)}
                    title={isExpanded ? 'Ocultar pasos agrupados' : `Ver ${grp.indices.length} pasos agrupados`}
                    className="pl-2 pr-1 py-2.5 text-[#A8B8CE] hover:text-[var(--studio-text)] shrink-0"
                  >
                    {isExpanded ? (
                      <ChevronDown className="w-3 h-3" />
                    ) : (
                      <ChevronRight className="w-3 h-3" />
                    )}
                  </button>
                ) : (
                  <span className="w-5 shrink-0" />
                )}

                <button
                  type="button"
                  onClick={() => onJumpTo(grp.latestIndex)}
                  title={
                    isGrouped
                      ? `Ir al último cambio de este grupo (#${grp.latestIndex + 1})`
                      : `Ir al paso #${grp.latestIndex + 1} (${formatTimeFull(grp.latestTimestamp)})`
                  }
                  className="flex-1 min-w-0 pr-3 py-2 text-left text-xs flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className={`truncate ${containsCurrent ? 'font-medium' : ''}`}>
                      {grp.label}
                    </span>
                    {isGrouped && (
                      <span
                        className={`px-1.5 py-0.25 rounded-[6px] text-[9.5px] font-mono tabular-nums shrink-0 ${
                          containsCurrent
                            ? 'bg-[#2C3E52] text-[var(--studio-text)] border border-[#6C8DB5]/40'
                            : 'bg-[var(--studio-bg)] text-[var(--studio-text-secondary)] border border-[var(--studio-hairline-strong)]'
                        }`}
                      >
                        ×{grp.indices.length}
                      </span>
                    )}
                    {isCurrentLatest && (
                      <span className="px-1 py-0.25 rounded-[6px] text-[9px] bg-[#2f81f7]/35 text-[#DCEBFF] shrink-0">
                        Actual
                      </span>
                    )}
                  </div>
                  <span
                    className={`text-[10px] font-mono shrink-0 tabular-nums ${
                      containsCurrent ? 'text-[var(--studio-text)]' : 'text-[var(--studio-text-muted)]'
                    }`}
                  >
                    {formatTime(grp.latestTimestamp)}
                  </span>
                </button>
              </div>

              {isExpanded && (
                <div className="bg-[var(--studio-card)] divide-y divide-[#252525] border-t border-[var(--studio-hairline)]">
                  {[...grp.indices].reverse().map((stepIdx) => {
                    const step = entries[stepIdx];
                    const isStepCurrent = stepIdx === currentIndex;
                    const isStepFuture = stepIdx > currentIndex;
                    return (
                      <button
                        key={step.id}
                        type="button"
                        onClick={() => onJumpTo(stepIdx)}
                        className={`w-full pl-8 pr-3 py-1.5 text-left text-[11px] flex items-center justify-between transition-colors ${
                          isStepCurrent
                            ? 'bg-[var(--studio-raised)] text-[var(--studio-text)] font-medium'
                            : isStepFuture
                            ? 'text-[var(--studio-text-muted)] hover:bg-[var(--studio-raised)]'
                            : 'text-[var(--studio-text-secondary)] hover:bg-[var(--studio-card)]'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-[9.5px] font-mono text-[var(--studio-text-muted)] tabular-nums shrink-0">
                            #{stepIdx + 1}
                          </span>
                          <span className="truncate">{step.label}</span>
                          {isStepCurrent && (
                            <span className="text-[9px] px-1 rounded-[6px] bg-[#2f81f7]/40 text-[#DCEBFF] shrink-0">
                              Actual
                            </span>
                          )}
                        </div>
                        <span className="text-[9.5px] font-mono text-[var(--studio-text-muted)] tabular-nums shrink-0">
                          {formatTimeFull(step.timestamp)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {groups.length > 0 && currentIndex < entries.length - 1 && (
        <div className="px-2.5 py-1.5 border-t border-[var(--studio-hairline)] bg-[var(--studio-deep)] text-[10px] text-[var(--studio-text-secondary)]">
          Si realizas un cambio nuevo, se reemplazarán los {entries.length - 1 - currentIndex} pasos posteriores.
        </div>
      )}
    </div>
  );
};

