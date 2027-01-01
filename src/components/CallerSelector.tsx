import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Search, X } from 'lucide-react';
import type { MochyCallerFields, MochyCallerType, MochyProject } from '../types/mochy';
import {
  MOCHY_ACTION_GROUPS,
  MOCHY_BLOCKED_ROUTES,
  MOCHY_NATIVE_SHEETS,
  MOCHY_SAFE_ROUTES,
  MOCHY_SAFE_SETTINGS,
  MOCHY_SAFE_SETTINGS_CATEGORIES,
  MODULE_CAPABILITIES,
  ModuleContextKind,
  findSafeSettingEntry,
  isSafeRoute,
  validateCallerFields,
  validateSafeHttpsUrl,
} from '../data/mochyCapabilities';
import { RangeNumberInput } from './RangeNumberInput';

interface CallerSelectorProps {
  value: MochyCallerFields;
  onChange: (next: MochyCallerFields) => void;
  context: ModuleContextKind;
  project?: MochyProject;
  compact?: boolean;
  allowClear?: boolean;
}

const CALLER_TYPE_LABELS: Record<MochyCallerType, string> = {
  action: 'Acción del reproductor (action)',
  sheet: 'Hoja nativa / page:<id> (sheet)',
  openSheet: 'Hoja propia del módulo (openSheet)',
  sheetPage: 'Página en hoja modal (sheetPage)',
  route: 'Ruta de pantalla (route)',
  toggleSetting: 'Alternar preferencia Mochy (toggleSetting)',
  setSetting: 'Fijar preferencia Mochy (setSetting)',
  toggle: 'Alternar setting del módulo (toggle)',
  set: 'Fijar setting del módulo (set)',
  link: 'Enlace HTTPS seguro (link)',
  page: 'Abrir página completa (page)',
  search: 'Búsqueda en Mochy (search)',
};

function inferCallerType(fields: MochyCallerFields, allowed: readonly MochyCallerType[]): MochyCallerType | undefined {
  if (fields.callerType && allowed.includes(fields.callerType)) return fields.callerType;
  if (fields.action) return 'action';
  if (fields.sheet) return 'sheet';
  if (fields.openSheet) return 'openSheet';
  if (fields.sheetPage) return 'sheetPage';
  if (fields.route) return 'route';
  if (fields.toggleSetting) return 'toggleSetting';
  if (fields.setSettingKey) return 'setSetting';
  if (fields.toggle) return 'toggle';
  if (fields.setKey) return 'set';
  if (fields.link) return 'link';
  if (fields.page) return 'page';
  if (fields.search) return 'search';
  return undefined;
}

export const CallerSelector: React.FC<CallerSelectorProps> = ({
  value,
  onChange,
  context,
  project,
  compact = false,
  allowClear = false,
}) => {
  const cap = MODULE_CAPABILITIES[context];
  const allowedCallers = cap.allowedCallers;
  const activeType = inferCallerType(value, allowedCallers) || (allowClear ? undefined : allowedCallers[0]);

  const [actionFilter, setActionFilter] = useState('');
  const [settingFilter, setSettingFilter] = useState('');

  const validation = useMemo(() => {
    if (!activeType && allowClear) {
      return { valid: true };
    }
    return validateCallerFields(
      { ...value, callerType: activeType },
      context,
      project
    );
  }, [value, activeType, context, project, allowClear]);

  const switchCallerType = (nextType: MochyCallerType | '') => {
    const cleared: MochyCallerFields = {
      callerType: nextType === '' ? undefined : nextType,
      action: undefined,
      sheet: undefined,
      sheetPage: undefined,
      openSheet: undefined,
      route: undefined,
      toggle: undefined,
      setKey: undefined,
      setValue: undefined,
      toggleSetting: undefined,
      setSettingKey: undefined,
      setSettingValue: undefined,
      link: undefined,
      page: undefined,
      search: undefined,
    };
    if (nextType === 'action') cleared.action = value.action || 'playPause';
    else if (nextType === 'sheet') cleared.sheet = value.sheet || 'playerMenu';
    else if (nextType === 'openSheet') cleared.openSheet = value.openSheet || project?.customSheets?.[0]?.id || '';
    else if (nextType === 'sheetPage') cleared.sheetPage = value.sheetPage || '';
    else if (nextType === 'route') cleared.route = value.route || 'home';
    else if (nextType === 'toggleSetting') cleared.toggleSetting = value.toggleSetting || 'blur';
    else if (nextType === 'setSetting') {
      const defKey = value.setSettingKey || 'blurStrength';
      cleared.setSettingKey = defKey;
      cleared.setSettingValue = value.setSettingValue || '24';
    } else if (nextType === 'toggle') cleared.toggle = value.toggle || project?.settings?.[0]?.key || '';
    else if (nextType === 'set') {
      cleared.setKey = value.setKey || project?.settings?.[0]?.key || '';
      cleared.setValue = value.setValue || '';
    } else if (nextType === 'link') cleared.link = value.link || 'https://';
    else if (nextType === 'page') cleared.page = value.page || '';
    else if (nextType === 'search') cleared.search = value.search || '{artist} {title}';

    onChange(cleared);
  };

  const filteredActionGroups = useMemo(() => {
    const q = actionFilter.trim().toLowerCase();
    if (!q) return MOCHY_ACTION_GROUPS;
    return MOCHY_ACTION_GROUPS.map((grp) => ({
      ...grp,
      entries: grp.entries.filter(
        (e) =>
          e.id.toLowerCase().includes(q) ||
          e.label.toLowerCase().includes(q) ||
          e.description.toLowerCase().includes(q)
      ),
    })).filter((g) => g.entries.length > 0);
  }, [actionFilter]);

  const filteredSafeSettings = useMemo(() => {
    const q = settingFilter.trim().toLowerCase();
    return MOCHY_SAFE_SETTINGS.filter((s) => {
      if (activeType === 'toggleSetting' && s.kind !== 'toggle') return false;
      if (!q) return true;
      return (
        s.key.toLowerCase().includes(q) ||
        s.label.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q)
      );
    });
  }, [settingFilter, activeType]);

  const activeSafeSettingEntry = findSafeSettingEntry(
    activeType === 'toggleSetting' ? value.toggleSetting : value.setSettingKey
  );

  const isSheetPagePrefix = activeType === 'sheet' && (value.sheet || '').startsWith('page:');

  const routeCheck = activeType === 'route' ? isSafeRoute(value.route) : { valid: true };
  const linkCheck = activeType === 'link' ? validateSafeHttpsUrl(value.link) : { valid: true };

  return (
    <div className="space-y-2 rounded-[6px] bg-[var(--studio-card-soft)] border border-[var(--studio-hairline)] p-2">
      {/* Caller Type Dropdown */}
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <label className="text-[10px] font-medium text-[var(--studio-text-muted)]">
            Tipo de caller
          </label>
          {allowClear && activeType && (
            <button
              type="button"
              onClick={() => switchCallerType('')}
              className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-[6px] bg-[var(--studio-raised)] hover:bg-[#5A2D2D] border border-[var(--studio-hairline)] text-[10px] text-[var(--studio-text)] hover:text-[#F8B4B4]"
            >
              <X className="w-2.5 h-2.5" />
              Quitar caller
            </button>
          )}
        </div>
        <select
          value={activeType ?? ''}
          onChange={(e) => switchCallerType(e.target.value as MochyCallerType | '')}
          className="w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] px-2 py-1 text-[11px] text-[var(--studio-text)] focus:border-[var(--studio-accent)] focus:outline-none"
        >
          {allowClear && <option value="">Sin acción al tocar (solo visual)</option>}
          {allowedCallers.map((c) => (
            <option key={c} value={c}>
              {CALLER_TYPE_LABELS[c]}
            </option>
          ))}
        </select>
      </div>

      {/* ACTION (56 grouped actions with search) */}
      {activeType === 'action' && (
        <div className="space-y-1.5">
          {!compact && (
            <div className="relative">
              <Search className="w-3 h-3 text-[var(--studio-text-muted)] absolute left-2 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={actionFilter}
                onChange={(e) => setActionFilter(e.target.value)}
                placeholder="Buscar entre 56 acciones…"
                className="w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] pl-6 pr-2 py-1 text-[11px] text-[var(--studio-text)] placeholder:text-[var(--studio-text-muted)] focus:border-[var(--studio-accent)] focus:outline-none"
              />
            </div>
          )}
          <select
            value={value.action ?? ''}
            onChange={(e) => onChange({ ...value, callerType: 'action', action: e.target.value })}
            className="w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded px-2 py-1 text-[11px] text-[var(--studio-text)] focus:border-[var(--studio-accent)] focus:outline-none"
          >
            <option value="">Selecciona una acción…</option>
            {filteredActionGroups.map((grp) => (
              <optgroup key={grp.id} label={grp.label}>
                {grp.entries.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.label} ({entry.id})
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
      )}

      {/* SHEET (23 native sheets + page:<id>) */}
      {activeType === 'sheet' && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[10px] text-[var(--studio-text-muted)]">
            <span>Hoja destino</span>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...value,
                  callerType: 'sheet',
                  sheet: isSheetPagePrefix ? 'playerMenu' : 'page:mi_pagina',
                })
              }
              className="text-sky-400 hover:text-sky-700 dark:text-sky-300 underline"
            >
              {isSheetPagePrefix ? 'Usar hoja nativa' : 'Usar prefijo page:<id>'}
            </button>
          </div>
          {isSheetPagePrefix ? (
            <input
              type="text"
              value={value.sheet ?? ''}
              onChange={(e) => onChange({ ...value, callerType: 'sheet', sheet: e.target.value })}
              placeholder="page:mi_pagina"
              className="w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded px-2 py-1 text-[11px] font-mono text-[var(--studio-text)] focus:border-[var(--studio-accent)] focus:outline-none"
            />
          ) : (
            <select
              value={value.sheet ?? ''}
              onChange={(e) => onChange({ ...value, callerType: 'sheet', sheet: e.target.value })}
              className="w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded px-2 py-1 text-[11px] text-[var(--studio-text)] focus:border-[var(--studio-accent)] focus:outline-none"
            >
              <option value="">Selecciona hoja nativa (23)…</option>
              {MOCHY_NATIVE_SHEETS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label} ({s.id})
                </option>
              ))}
            </select>
          )}
        </div>
      )}

      {/* OPENSHEET (module custom sheets) */}
      {activeType === 'openSheet' && (
        <div className="space-y-1">
          {project?.customSheets && project.customSheets.length > 0 ? (
            <select
              value={value.openSheet ?? ''}
              onChange={(e) => onChange({ ...value, callerType: 'openSheet', openSheet: e.target.value })}
              className="w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded px-2 py-1 text-[11px] text-[var(--studio-text)] focus:border-[var(--studio-accent)] focus:outline-none"
            >
              <option value="">Selecciona hoja propia…</option>
              {project.customSheets.map((cs) => (
                <option key={cs.id} value={cs.id}>
                  {cs.title || cs.id} ({cs.id})
                </option>
              ))}
            </select>
          ) : (
            <div className="space-y-1">
              <input
                type="text"
                value={value.openSheet ?? ''}
                onChange={(e) => onChange({ ...value, callerType: 'openSheet', openSheet: e.target.value })}
                placeholder="id_de_hoja"
                className="w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded px-2 py-1 text-[11px] font-mono text-[var(--studio-text)] focus:border-[var(--studio-accent)] focus:outline-none"
              />
              <p className="text-[10px] text-amber-400">
                No hay hojas propias definidas en el manifest actual; usa "Hoja nativa" o "Acción".
              </p>
            </div>
          )}
        </div>
      )}

      {/* ROUTE (safe whitelist + validation warning/error on blocked routes) */}
      {activeType === 'route' && (
        <div className="space-y-1.5">
          <select
            value={MOCHY_SAFE_ROUTES.some((r) => r.id === value.route) ? value.route : '__custom__'}
            onChange={(e) => {
              const v = e.target.value;
              if (v !== '__custom__') {
                onChange({ ...value, callerType: 'route', route: v });
              }
            }}
            className="w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded px-2 py-1 text-[11px] text-[var(--studio-text)] focus:border-[var(--studio-accent)] focus:outline-none"
          >
            <optgroup label="Explorar y biblioteca">
              {MOCHY_SAFE_ROUTES.filter((r) => r.group === 'browse').map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label} ({r.id})
                </option>
              ))}
            </optgroup>
            <optgroup label="Listas inteligentes">
              {MOCHY_SAFE_ROUTES.filter((r) => r.group === 'smart').map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label} ({r.id})
                </option>
              ))}
            </optgroup>
            <optgroup label="Ajustes seguros">
              {MOCHY_SAFE_ROUTES.filter((r) => r.group === 'settings').map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label} ({r.id})
                </option>
              ))}
            </optgroup>
            <option value="__custom__">Ruta dinámica / manual…</option>
          </select>

          <input
            type="text"
            value={value.route ?? ''}
            onChange={(e) => onChange({ ...value, callerType: 'route', route: e.target.value })}
            placeholder="ej. home, library/songs, album/123"
            className={`w-full rounded px-2 py-1 text-[11px] font-mono focus:outline-none border ${
              routeCheck.valid
                ? 'bg-[var(--studio-bg)] border-[var(--studio-hairline)] text-[var(--studio-text)] focus:border-[var(--studio-accent)]'
                : 'bg-red-950/40 border-red-500 text-red-800 dark:text-red-200'
            }`}
          />
          <p className="text-[10px] text-[var(--studio-text-muted)]">
            Bloqueadas por seguridad: {MOCHY_BLOCKED_ROUTES.slice(0, 5).join(', ')}…
          </p>
        </div>
      )}

      {/* TOGGLESETTING / SETSETTING (70+ safe settings across 9 categories) */}
      {(activeType === 'toggleSetting' || activeType === 'setSetting') && (
        <div className="space-y-1.5">
          {!compact && (
            <div className="relative">
              <Search className="w-3 h-3 text-[var(--studio-text-muted)] absolute left-2 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={settingFilter}
                onChange={(e) => setSettingFilter(e.target.value)}
                placeholder="Filtrar preferencias de Mochy…"
                className="w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded-[6px] pl-6 pr-2 py-1 text-[11px] text-[var(--studio-text)] placeholder:text-[var(--studio-text-muted)] focus:border-[var(--studio-accent)] focus:outline-none"
              />
            </div>
          )}
          <select
            value={activeType === 'toggleSetting' ? value.toggleSetting ?? '' : value.setSettingKey ?? ''}
            onChange={(e) => {
              const key = e.target.value;
              if (activeType === 'toggleSetting') {
                onChange({ ...value, callerType: 'toggleSetting', toggleSetting: key });
              } else {
                const entry = findSafeSettingEntry(key);
                let defaultVal = 'true';
                if (entry?.kind === 'choice' && entry.choices?.[0]) defaultVal = entry.choices[0];
                else if (entry?.kind === 'slider') defaultVal = String(entry.min ?? 10);
                onChange({
                  ...value,
                  callerType: 'setSetting',
                  setSettingKey: key,
                  setSettingValue: defaultVal,
                });
              }
            }}
            className="w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded px-2 py-1 text-[11px] text-[var(--studio-text)] focus:border-[var(--studio-accent)] focus:outline-none"
          >
            <option value="">Selecciona preferencia segura…</option>
            {MOCHY_SAFE_SETTINGS_CATEGORIES.map((cat) => {
              const items = filteredSafeSettings.filter((s) => s.category === cat.id);
              if (items.length === 0) return null;
              return (
                <optgroup key={cat.id} label={cat.label}>
                  {items.map((item) => (
                    <option key={item.key} value={item.key}>
                      {item.label} ({item.key})
                    </option>
                  ))}
                </optgroup>
              );
            })}
          </select>

          {activeType === 'setSetting' && activeSafeSettingEntry && (
            <div className="pt-0.5">
              {activeSafeSettingEntry.kind === 'toggle' && (
                <select
                  value={value.setSettingValue ?? 'true'}
                  onChange={(e) =>
                    onChange({ ...value, callerType: 'setSetting', setSettingValue: e.target.value })
                  }
                  className="w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded px-2 py-1 text-[11px] font-mono text-[var(--studio-text)]"
                >
                  <option value="true">true (Activado)</option>
                  <option value="false">false (Desactivado)</option>
                </select>
              )}
              {activeSafeSettingEntry.kind === 'choice' && activeSafeSettingEntry.choices && (
                <select
                  value={value.setSettingValue ?? activeSafeSettingEntry.choices[0]}
                  onChange={(e) =>
                    onChange({ ...value, callerType: 'setSetting', setSettingValue: e.target.value })
                  }
                  className="w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded px-2 py-1 text-[11px] font-mono text-[var(--studio-text)]"
                >
                  {activeSafeSettingEntry.choices.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              )}
              {activeSafeSettingEntry.kind === 'slider' && (
                <RangeNumberInput
                  label="Valor"
                  value={Number(value.setSettingValue ?? activeSafeSettingEntry.min ?? 0)}
                  min={activeSafeSettingEntry.min ?? 0}
                  max={activeSafeSettingEntry.max ?? 100}
                  step={activeSafeSettingEntry.max && activeSafeSettingEntry.max <= 5 ? 0.1 : 1}
                  onChange={(num) =>
                    onChange({ ...value, callerType: 'setSetting', setSettingValue: String(num) })
                  }
                />
              )}
            </div>
          )}
        </div>
      )}

      {/* TOGGLE / SET (module setting) */}
      {(activeType === 'toggle' || activeType === 'set') && (
        <div className="space-y-1.5">
          {project?.settings && project.settings.length > 0 && (
            <select
              value={activeType === 'toggle' ? value.toggle ?? '' : value.setKey ?? ''}
              onChange={(e) => {
                if (activeType === 'toggle') {
                  onChange({ ...value, callerType: 'toggle', toggle: e.target.value });
                } else {
                  onChange({ ...value, callerType: 'set', setKey: e.target.value });
                }
              }}
              className="w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded px-2 py-1 text-[11px] text-[var(--studio-text)]"
            >
              <option value="">Elegir setting definido…</option>
              {project.settings.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label} ({s.key})
                </option>
              ))}
            </select>
          )}
          <input
            type="text"
            value={activeType === 'toggle' ? value.toggle ?? '' : value.setKey ?? ''}
            onChange={(e) => {
              if (activeType === 'toggle') {
                onChange({ ...value, callerType: 'toggle', toggle: e.target.value });
              } else {
                onChange({ ...value, callerType: 'set', setKey: e.target.value });
              }
            }}
            placeholder="key_del_setting (sin $)"
            className="w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded px-2 py-1 text-[11px] font-mono text-[var(--studio-text)]"
          />
          {activeType === 'set' && (
            <input
              type="text"
              value={value.setValue ?? ''}
              onChange={(e) => onChange({ ...value, callerType: 'set', setValue: e.target.value })}
              placeholder="Valor a asignar"
              className="w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded px-2 py-1 text-[11px] font-mono text-[var(--studio-text)]"
            />
          )}
        </div>
      )}

      {/* LINK (HTTPS only) */}
      {activeType === 'link' && (
        <div className="space-y-1">
          <input
            type="url"
            value={value.link ?? ''}
            onChange={(e) => onChange({ ...value, callerType: 'link', link: e.target.value })}
            placeholder="https://genius.com/{artist}-{title}"
            className={`w-full rounded px-2 py-1 text-[11px] font-mono focus:outline-none border ${
              linkCheck.valid
                ? 'bg-[var(--studio-bg)] border-[var(--studio-hairline)] text-[var(--studio-text)] focus:border-[var(--studio-accent)]'
                : 'bg-red-950/40 border-red-500 text-red-800 dark:text-red-200'
            }`}
          />
          <p className="text-[10px] text-[var(--studio-text-muted)]">
            Solo HTTPS público. Admite {'{artist}'}, {'{title}'}, {'{album}'}.
          </p>
        </div>
      )}

      {/* PAGE / SHEETPAGE / SEARCH */}
      {(activeType === 'page' || activeType === 'sheetPage' || activeType === 'search') && (
        <div className="space-y-1">
          <input
            type="text"
            value={
              activeType === 'page'
                ? value.page ?? ''
                : activeType === 'sheetPage'
                ? value.sheetPage ?? ''
                : value.search ?? ''
            }
            onChange={(e) => {
              const v = e.target.value;
              if (activeType === 'page') onChange({ ...value, callerType: 'page', page: v });
              else if (activeType === 'sheetPage') onChange({ ...value, callerType: 'sheetPage', sheetPage: v });
              else onChange({ ...value, callerType: 'search', search: v });
            }}
            placeholder={
              activeType === 'search'
                ? 'Ej. {artist} live'
                : 'ID de página definida en pages'
            }
            className="w-full bg-[var(--studio-bg)] border border-[var(--studio-hairline)] rounded px-2 py-1 text-[11px] font-mono text-[var(--studio-text)]"
          />
        </div>
      )}

      {/* Inline Validation Banner */}
      {!validation.valid && validation.reason ? (
        <div className="flex items-start gap-1.5 rounded bg-red-950/50 border border-red-500/60 px-2 py-1 text-[10px] text-red-700 dark:text-red-300">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-red-400" />
          <span>{validation.reason}</span>
        </div>
      ) : activeType ? (
        <div className="flex items-center gap-1 text-[10px] text-emerald-400/90">
          <CheckCircle2 className="w-3 h-3 shrink-0" />
          <span>Caller válido para {cap.label}</span>
        </div>
      ) : null}
    </div>
  );
};
