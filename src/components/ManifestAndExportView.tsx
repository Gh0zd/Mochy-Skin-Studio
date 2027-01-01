import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MochyProject, MOCHY_LIMITS, ValidationIssue } from '../types/mochy';
import {
  auditManifestAssetReferences,
  CompiledMochyOutput,
  compileMochyProject,
  exportMochyZip,
  validateCompiledManifestObject,
} from '../utils/mochyCompiler';
import { sanitizeMochyManifest, SanitizerDiagnostic } from '../utils/mochySanitizer';
import {
  applyDocFix,
  DocVerificationFinding,
  verifyManifestAgainstMochyDocs,
} from '../utils/mochyDocVerifier';
import {
  BackupMetadata,
  createBackupPayload,
  MAX_BACKUP_FILE_BYTES,
  parseAndValidateBackup,
} from '../utils/mochyBackup';
import {
  AlertCircle,
  AlertTriangle,
  Ban,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Download,
  FileArchive,
  FileCode2,
  Layers,
  RotateCcw,
  ShieldCheck,
  Sliders,
  Smartphone,
  Sparkles,
  Upload,
  Wand2,
  Wrench,
} from 'lucide-react';
import {
  DEFAULT_LYRICS_PAGE,
  DEFAULT_MINI_CONFIG,
  DEFAULT_QUEUE_PAGE,
  DEFAULT_THEME_CONFIG,
} from '../data/presets';
import { BarSwitchesPanel } from './BarSwitchesPanel';
import { IncludeModuleToggle } from './IncludeModuleToggle';
import { AgslCodeEditor } from './AgslCodeEditor';
import { useI18n } from '../i18n/I18nContext';

interface ManifestAndExportViewProps {
  project: MochyProject;
  onChangeProject?: (patch: Partial<MochyProject>, historyLabel: string) => void;
  playerBottomBarEnabled: boolean;
  onToggleNavBar: () => void;
  onTogglePlayerBottomBar: () => void;
  onTogglePlayerHandle: () => void;
  onToggleMenuButton: () => void;
  manualManifestJson?: string | null;
  onChangeManualManifest?: (json: string | null) => void;
  onApplyManifestToProject?: (parsed: Record<string, unknown>) => void;
  onImportBackup?: (importedProject: MochyProject, meta: BackupMetadata) => void;
}

type AdvancedTab = 'bars' | 'details' | 'json';

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export const ManifestAndExportView: React.FC<ManifestAndExportViewProps> = ({
  project,
  onChangeProject,
  playerBottomBarEnabled,
  onToggleNavBar,
  onTogglePlayerBottomBar,
  onTogglePlayerHandle,
  onToggleMenuButton,
  manualManifestJson = null,
  onChangeManualManifest,
  onApplyManifestToProject,
  onImportBackup,
}) => {
  const { t, language } = useI18n();
  const [compiled, setCompiled] = useState<CompiledMochyOutput | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [advancedTab, setAdvancedTab] = useState<AdvancedTab>('details');
  const backupInputRef = useRef<HTMLInputElement | null>(null);
  const [backupError, setBackupError] = useState<string | null>(null);
  const [backupSuccess, setBackupSuccess] = useState<string | null>(null);
  const [pendingBackup, setPendingBackup] = useState<{
    project: MochyProject;
    meta: BackupMetadata;
  } | null>(null);

  useEffect(() => {
    let active = true;
    compileMochyProject(project).then((res) => {
      if (active) setCompiled(res);
    });
    return () => {
      active = false;
    };
  }, [project]);

  const activeManifestText = manualManifestJson ?? compiled?.manifestJson ?? '';
  const isManualOverride = manualManifestJson !== null;

  const jsonValidation = useMemo(() => {
    if (!activeManifestText.trim()) {
      return {
        valid: false,
        error: 'El archivo manifest.json no puede estar vacío.',
        parsed: null as Record<string, unknown> | null,
        sanitized: null as Record<string, unknown> | null,
        diagnostics: [] as SanitizerDiagnostic[],
        strictIssues: [] as ValidationIssue[],
      };
    }
    try {
      const parsed = JSON.parse(activeManifestText);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return {
          valid: false,
          error: 'La raíz de manifest.json debe ser un objeto JSON { ... }.',
          parsed: null,
          sanitized: null,
          diagnostics: [] as SanitizerDiagnostic[],
          strictIssues: [] as ValidationIssue[],
        };
      }
      const parsedObj = parsed as Record<string, unknown>;
      const { manifest: sanitized, diagnostics } = sanitizeMochyManifest(parsedObj, project);
      const strictIssues = validateCompiledManifestObject(parsedObj, project);
      return {
        valid: true,
        error: null,
        parsed: parsedObj,
        sanitized,
        diagnostics,
        strictIssues,
      };
    } catch (err) {
      return {
        valid: false,
        error: err instanceof Error ? err.message : 'Error de sintaxis JSON',
        parsed: null,
        sanitized: null,
        diagnostics: [] as SanitizerDiagnostic[],
        strictIssues: [] as ValidationIssue[],
      };
    }
  }, [activeManifestText, project]);

  const assetRefIssues = useMemo(() => {
    if (!jsonValidation.parsed || !compiled?.assets) return [];
    return auditManifestAssetReferences(jsonValidation.parsed, compiled.assets);
  }, [jsonValidation.parsed, compiled?.assets]);

  const docFindings = useMemo(() => {
    if (!jsonValidation.parsed) return [];
    return verifyManifestAgainstMochyDocs(jsonValidation.parsed);
  }, [jsonValidation.parsed]);

  const docErrors = docFindings.filter((f) => f.severity === 'error');
  const docWarnings = docFindings.filter((f) => f.severity !== 'error');

  const errorIssues = compiled?.issues.filter((i) => i.severity === 'error') || [];
  const warnIssues = compiled?.issues.filter((i) => i.severity === 'warning') || [];
  const fidelityWarnings = warnIssues.filter((i) => i.code === 'FIELD_NOT_EXPORTED');
  const nonFidelityWarnings = warnIssues.filter((i) => i.code !== 'FIELD_NOT_EXPORTED');
  const manifestErrorDiags = jsonValidation.diagnostics.filter((d) => d.severity === 'error');
  const strictErrorIssues = jsonValidation.strictIssues.filter((i) => i.severity === 'error');
  const strictWarnIssues = jsonValidation.strictIssues.filter((i) => i.severity === 'warning');
  const assetRefErrors = assetRefIssues.filter((i) => i.severity === 'error');
  const assetRefWarnings = assetRefIssues.filter((i) => i.severity === 'warning');

  const hasBlockingExportErrors =
    !jsonValidation.valid ||
    errorIssues.length > 0 ||
    strictErrorIssues.length > 0 ||
    manifestErrorDiags.length > 0 ||
    assetRefErrors.length > 0 ||
    docErrors.length > 0;

  const activeManifestBytes = useMemo(
    () => new Blob([activeManifestText]).size,
    [activeManifestText]
  );

  const baseAssetsBytes = (compiled?.assets || []).reduce((acc, a) => acc + a.bytes, 0);
  const totalBytes = activeManifestBytes + baseAssetsBytes;
  const maxMochyBytes = MOCHY_LIMITS.MAX_TOTAL_ZIP_BYTES;
  const githubBytes = MOCHY_LIMITS.MAX_GITHUB_ZIP_BYTES;
  const zipPct = Math.min(100, (totalBytes / maxMochyBytes) * 100);
  const overGithub = totalBytes > githubBytes;
  const overMochy = totalBytes > maxMochyBytes;

  const includeMenus = project.includeMenus !== false;
  const includeBackgrounds = project.includeBackgrounds !== false;
  const includeStartup = Boolean(project.theme?.startup?.enabled);
  const activeExtras = [
    Boolean(project.mini?.enabled),
    Boolean(project.bar.enabled),
    includeMenus,
    includeBackgrounds,
    includeStartup,
    Boolean(project.lyricsPage?.enabled),
    Boolean(project.queuePage?.enabled),
  ].filter(Boolean).length;
  const exportScopeLabel =
    activeExtras === 0
      ? t.playerOnly
      : activeExtras === 7
      ? t.fullTheme
      : `${t.tabPlayer} + ${activeExtras}`;

  const errTotal =
    errorIssues.length +
    strictErrorIssues.length +
    manifestErrorDiags.length +
    assetRefErrors.length +
    docErrors.length +
    (jsonValidation.valid ? 0 : 1);

  const warnTotal =
    warnIssues.length +
    strictWarnIssues.length +
    assetRefWarnings.length +
    docWarnings.length;

  const handleExportZip = async () => {
    if (hasBlockingExportErrors || overMochy) return;
    setBusy('zip');
    try {
      const { blob, filename } = await exportMochyZip(
        project,
        manualManifestJson ?? undefined
      );
      triggerDownload(blob, filename);
    } finally {
      setBusy(null);
    }
  };

  const handleExportBackup = () => {
    setBackupError(null);
    setPendingBackup(null);
    try {
      const { json, filename } = createBackupPayload(project);
      const blob = new Blob([json], { type: 'application/json' });
      triggerDownload(blob, filename);
      setBackupSuccess(`Respaldo guardado: ${filename}`);
    } catch {
      setBackupError('No se pudo generar el respaldo editable del proyecto actual.');
    }
  };

  const handleBackupFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setBackupError(null);
    setBackupSuccess(null);
    setPendingBackup(null);

    if (!file.name.toLowerCase().endsWith('.json')) {
      setBackupError(
        `Archivo no compatible ("${file.name}"). Selecciona únicamente un respaldo .mochystudio.json generado por este editor.`
      );
      return;
    }

    if (file.size === 0) {
      setBackupError('El archivo seleccionado está vacío.');
      return;
    }

    if (file.size > MAX_BACKUP_FILE_BYTES) {
      setBackupError('El archivo supera el límite máximo permitido (52 MB).');
      return;
    }

    setBusy('backup-import');
    try {
      const rawText = await file.text();
      const result = parseAndValidateBackup(rawText, file.name);
      if (result.ok === false) {
        setBackupError(result.error);
        return;
      }
      setPendingBackup({ project: result.project, meta: result.meta });
    } catch {
      setBackupError('No se pudo leer el archivo seleccionado. Verifica que no esté dañado.');
    } finally {
      setBusy(null);
    }
  };

  const handleConfirmImportBackup = () => {
    if (!pendingBackup || !onImportBackup) return;
    const { project: nextProject, meta } = pendingBackup;
    onImportBackup(nextProject, meta);
    setPendingBackup(null);
    setBackupError(null);
    setBackupSuccess(
      `Respaldo cargado: ${meta.name} (v${meta.version} · ${meta.layerCount} capas)`
    );
  };

  const handleCopyManifest = () => {
    if (!activeManifestText) return;
    navigator.clipboard.writeText(activeManifestText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleFormatJson = () => {
    if (!jsonValidation.valid || !jsonValidation.parsed) return;
    onChangeManualManifest?.(JSON.stringify(jsonValidation.parsed, null, 2));
  };

  const handleSanitizeJson = () => {
    if (!jsonValidation.valid || !jsonValidation.sanitized) return;
    onChangeManualManifest?.(JSON.stringify(jsonValidation.sanitized, null, 2));
  };

  const handleResetToAuto = () => {
    onChangeManualManifest?.(null);
  };

  const handleApplyDocFix = (finding: DocVerificationFinding) => {
    if (!jsonValidation.parsed || !finding.applyFixToManifest) return;
    const fixed = applyDocFix(jsonValidation.parsed, finding);
    onChangeManualManifest?.(JSON.stringify(fixed, null, 2));
  };

  const readinessChecks = useMemo(
    () => [
      {
        label: 'ID de módulo válido (sin espacios)',
        ok: /^[a-z0-9][a-z0-9._-]*$/i.test((project.id || '').trim()),
      },
      {
        label: 'Nombre y versión definidos',
        ok: Boolean(project.name.trim() && project.version.trim()),
      },
      {
        label: 'Icono del módulo (opcional)',
        ok: Boolean(project.iconDataUrl),
      },
      {
        label: 'Archivos y rutas verificados',
        ok: Boolean(compiled) && assetRefErrors.length === 0,
      },
      {
        label: 'Sin errores críticos para Mochy',
        ok: !hasBlockingExportErrors,
      },
    ],
    [
      project.id,
      project.name,
      project.version,
      project.iconDataUrl,
      compiled,
      assetRefErrors.length,
      hasBlockingExportErrors,
    ]
  );

  const manifestLines = useMemo(
    () => activeManifestText.split('\n'),
    [activeManifestText]
  );

  const hasTransitionsFx =
    Boolean(project.theme?.motion && project.theme.motion !== 'mochy') ||
    Boolean(project.theme?.press && project.theme.press !== 'mochy');

  return (
    <div className="flex-1 overflow-y-auto bg-[var(--studio-bg)] p-3 sm:p-6">
      <div className="max-w-3xl mx-auto space-y-4">
        {/* 1. Primary Export Card (Simple & Direct) */}
        <section className="bg-[var(--studio-card)] border border-[var(--studio-hairline)] rounded-[8px] overflow-hidden shadow-none">
          <div className="p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h1 className="text-base font-semibold text-white flex items-center gap-2">
                  <FileArchive className="w-4 h-4 text-[var(--studio-text-muted)] shrink-0" />
                  <span>{t.exportTitle}</span>
                </h1>
                <p className="text-[11.5px] text-[var(--studio-text-secondary)] mt-0.5 truncate">
                  {project.name || project.id || 'Mi Skin'} · v{project.version || '1.0.0'} ·{' '}
                  <span className="text-[#8CC4FF]">{exportScopeLabel}</span>
                </p>
              </div>
              <span
                className={`px-2.5 py-1 rounded-[6px] text-[11px] font-medium border ${
                  hasBlockingExportErrors || overMochy
                    ? 'bg-[#4C262B] border-[#7A3D46] text-[#F8B4B4]'
                    : warnTotal > 0
                    ? 'bg-[#383324] border-[#594E2C] text-amber-600 dark:text-[#F6C873]'
                    : 'bg-[#26382C] border-[#385E45] text-[#16a34a] dark:text-[#4cc38a]'
                }`}
              >
                {hasBlockingExportErrors || overMochy
                  ? `${errTotal || 1} ${t.problems}`
                  : warnTotal > 0
                  ? `${t.readyWithWarnings} (${warnTotal})`
                  : t.readyToDownload}
              </span>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                disabled={busy !== null || overMochy || hasBlockingExportErrors}
                onClick={handleExportZip}
                className="w-full py-3 px-4 rounded-[6px] bg-[var(--studio-accent)] hover:bg-[var(--studio-accent)] disabled:bg-[var(--studio-raised)] disabled:text-[var(--studio-text-muted)] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors border border-[#1E6BC8] disabled:border-[var(--studio-hairline)]"
              >
                <FileArchive className="w-4 h-4" />
                <span>
                  {busy === 'zip'
                    ? t.packagingZip
                    : hasBlockingExportErrors
                    ? t.fixErrorsBeforeExport
                    : isManualOverride
                    ? t.downloadZipEdited
                    : t.downloadZip}
                </span>
              </button>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={handleExportBackup}
                  className="w-full py-2 px-3 rounded-[6px] bg-[var(--studio-bg)] hover:bg-[var(--studio-hover)] disabled:opacity-50 border border-[var(--studio-hairline)] text-[var(--studio-text)] text-xs font-medium flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Download className="w-3.5 h-3.5 text-[var(--studio-text-muted)]" />
                  <span>{t.saveBackup}</span>
                </button>

                {onImportBackup && (
                  <>
                    <input
                      ref={backupInputRef}
                      type="file"
                      accept=".mochystudio.json,.json,application/json"
                      onChange={handleBackupFileSelected}
                      className="hidden"
                      aria-label={t.importBackup}
                    />
                    <button
                      type="button"
                      disabled={busy !== null}
                      onClick={() => backupInputRef.current?.click()}
                      className="w-full py-2 px-3 rounded-[6px] bg-[var(--studio-bg)] hover:bg-[var(--studio-hover)] disabled:opacity-50 border border-[var(--studio-hairline)] text-[var(--studio-text)] text-xs font-medium flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Upload className="w-3.5 h-3.5 text-[var(--studio-text-muted)]" />
                      <span>
                        {busy === 'backup-import' ? t.verifying : t.importBackup}
                      </span>
                    </button>
                  </>
                )}
              </div>

              {backupError && (
                <div className="p-2.5 rounded-[6px] bg-[#2E2023] border border-[#66363D] text-rose-800 dark:text-rose-200 text-[11px] flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-700 dark:text-rose-300" />
                  <span className="flex-1">{backupError}</span>
                </div>
              )}

              {pendingBackup && (
                <div className="p-3 rounded-[6px] bg-[#25313E] border border-[#3C5C7E] text-[#E6F1FC] text-[11px] space-y-2">
                  <div className="flex items-start gap-2">
                    <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-[var(--studio-text-muted)]" />
                    <div className="space-y-0.5">
                      <div className="font-semibold text-white">
                        {t.backupVerifiedTitle}
                      </div>
                      <div className="text-[#C7DCF0]">
                        {pendingBackup.meta.name} · v{pendingBackup.meta.version} ·{' '}
                        {pendingBackup.meta.layerCount} ·{' '}
                        {pendingBackup.meta.backgroundCount}
                        {pendingBackup.meta.exportedAt
                          ? ` · ${new Date(pendingBackup.meta.exportedAt).toLocaleDateString(language)}`
                          : ''}
                      </div>
                      <div className="text-[10.5px] text-[#9BB8D4]">
                        {t.backupReplaceHint}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setPendingBackup(null)}
                      className="px-2.5 py-1 rounded-[6px] bg-[var(--studio-bg)] hover:bg-[var(--studio-hover)] border border-[var(--studio-hairline)] text-[var(--studio-text)] text-[11px]"
                    >
                      {t.cancel}
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmImportBackup}
                      className="px-3 py-1 rounded-[6px] bg-[var(--studio-accent)] hover:bg-[var(--studio-accent)] border border-[#1E6BC8] text-white text-[11px] font-medium"
                    >
                      {t.loadBackup}
                    </button>
                  </div>
                </div>
              )}

              {backupSuccess && !backupError && !pendingBackup && (
                <div className="p-2 rounded-[6px] bg-[#243429] border border-[#385E45] text-[#8DE2AC] text-[11px] flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{backupSuccess}</span>
                </div>
              )}
            </div>

            {/* Compact ZIP Size Bar */}
            {compiled && (
              <div className="space-y-1 text-[10.5px]">
                <div className="flex items-center justify-between text-[var(--studio-text-secondary)]">
                  <span>{t.packageSize}</span>
                  <span className="font-mono tabular-nums">
                    {(totalBytes / (1024 * 1024)).toFixed(2)} MB / 48 MB
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-[6px] bg-[var(--studio-bg)] overflow-hidden border border-[var(--studio-hairline)]">
                  <div
                    className={`h-full transition-colors ${
                      overMochy ? 'bg-[#E5534B]' : overGithub ? 'bg-[#E5A93B]' : 'bg-[var(--studio-accent)]'
                    }`}
                    style={{ width: `${Math.max(2, zipPct)}%` }}
                  />
                </div>
              </div>
            )}

            <p className="text-[11px] text-[var(--studio-text-secondary)]">
              {t.installHintPrefix} <strong className="text-[var(--studio-text)]">{t.installHintPath}</strong>.
            </p>
          </div>
        </section>

        {/* 2. What to Include */}
        {onChangeProject && (
          <section className="bg-[var(--studio-card)] border border-[var(--studio-hairline)] rounded-[8px] overflow-hidden">
            <div className="px-4 py-2.5 bg-[var(--studio-deep)] border-b border-[var(--studio-hairline)] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[var(--studio-text-muted)]" />
                <h2 className="text-xs font-semibold text-white">{t.whatToInclude}</h2>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const baseTheme = project.theme || DEFAULT_THEME_CONFIG();
                    const baseStartup = baseTheme.startup || DEFAULT_THEME_CONFIG().startup!;
                    onChangeProject(
                      {
                        includeMenus: false,
                        includeBackgrounds: false,
                        bar: { ...project.bar, enabled: false },
                        mini: { ...(project.mini || DEFAULT_MINI_CONFIG({ enabled: false })), enabled: false },
                        floating: { ...project.floating, enabled: false },
                        lyricsPage: { ...(project.lyricsPage || DEFAULT_LYRICS_PAGE()), enabled: false },
                        queuePage: { ...(project.queuePage || DEFAULT_QUEUE_PAGE()), enabled: false },
                        theme: {
                          ...baseTheme,
                          startup: { ...baseStartup, enabled: false },
                        },
                      },
                      'Exportar solo reproductor'
                    );
                  }}
                  className="px-2 py-0.5 rounded-[6px] bg-[var(--studio-bg)] hover:bg-[var(--studio-hover)] border border-[var(--studio-hairline)] text-[10.5px] text-[var(--studio-text)]"
                >
                  {t.playerOnly}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const baseTheme = project.theme || DEFAULT_THEME_CONFIG();
                    const baseStartup = baseTheme.startup || DEFAULT_THEME_CONFIG().startup!;
                    onChangeProject(
                      {
                        includeMenus: true,
                        includeBackgrounds: true,
                        bar: { ...project.bar, enabled: true },
                        mini: { ...(project.mini || DEFAULT_MINI_CONFIG({ enabled: true })), enabled: true },
                        floating: { ...project.floating, enabled: false },
                        lyricsPage: { ...(project.lyricsPage || DEFAULT_LYRICS_PAGE()), enabled: true },
                        queuePage: { ...(project.queuePage || DEFAULT_QUEUE_PAGE()), enabled: true },
                        theme: {
                          ...baseTheme,
                          startup: { ...baseStartup, enabled: true },
                        },
                      },
                      'Incluir todos los módulos'
                    );
                  }}
                  className="px-2 py-0.5 rounded-[6px] bg-[var(--studio-bg)] hover:bg-[var(--studio-hover)] border border-[var(--studio-hairline)] text-[10.5px] text-[var(--studio-text)]"
                >
                  {t.includeAll}
                </button>
              </div>
            </div>

            <div className="p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
              {[
                {
                  label: t.modMiniPlayer,
                  checked: Boolean(project.mini?.enabled),
                  onToggle: (next: boolean) =>
                    onChangeProject(
                      { mini: { ...(project.mini || DEFAULT_MINI_CONFIG({ enabled: next })), enabled: next } },
                      next ? 'Incluir MiniPlayer' : 'Excluir MiniPlayer'
                    ),
                },
                {
                  label: t.modNavBar,
                  checked: Boolean(project.bar.enabled),
                  onToggle: (next: boolean) =>
                    onChangeProject(
                      { bar: { ...project.bar, enabled: next } },
                      next ? 'Incluir barra nav' : 'Excluir barra nav'
                    ),
                },
                {
                  label: t.modMenus,
                  checked: includeMenus,
                  onToggle: (next: boolean) =>
                    onChangeProject(
                      { includeMenus: next },
                      next ? 'Incluir menús y opciones' : 'Excluir menús y opciones'
                    ),
                },
                {
                  label: t.modLyricsPage,
                  checked: Boolean(project.lyricsPage?.enabled),
                  onToggle: (next: boolean) =>
                    onChangeProject(
                      { lyricsPage: { ...(project.lyricsPage || DEFAULT_LYRICS_PAGE()), enabled: next } },
                      next ? 'Incluir Página Letras' : 'Excluir Página Letras'
                    ),
                },
                {
                  label: t.modQueuePage,
                  checked: Boolean(project.queuePage?.enabled),
                  onToggle: (next: boolean) =>
                    onChangeProject(
                      { queuePage: { ...(project.queuePage || DEFAULT_QUEUE_PAGE()), enabled: next } },
                      next ? 'Incluir Página Cola' : 'Excluir Página Cola'
                    ),
                },
                {
                  label: t.modBackgrounds,
                  checked: includeBackgrounds,
                  onToggle: (next: boolean) =>
                    onChangeProject(
                      { includeBackgrounds: next },
                      next ? 'Incluir fondos' : 'Excluir fondos'
                    ),
                },
                {
                  label: t.modStartup,
                  checked: includeStartup,
                  onToggle: (next: boolean) => {
                    const baseTheme = project.theme || DEFAULT_THEME_CONFIG();
                    const baseStartup = baseTheme.startup || DEFAULT_THEME_CONFIG().startup!;
                    onChangeProject(
                      {
                        theme: {
                          ...baseTheme,
                          startup: { ...baseStartup, enabled: next },
                        },
                      },
                      next ? 'Incluir pantalla de arranque' : 'Excluir pantalla de arranque'
                    );
                  },
                },
                {
                  label: t.modGlassShader,
                  checked: Boolean(project.glass.enabled),
                  onToggle: (next: boolean) =>
                    onChangeProject(
                      {
                        glass: { ...project.glass, enabled: next },
                        ...(!next && project.look.bottomBar === 'MODULE'
                          ? { look: { ...project.look, bottomBar: 'FROSTED' } }
                          : {}),
                      },
                      next ? 'Activar glass shader' : 'Desactivar glass shader'
                    ),
                },
              ].map((mod) => (
                <div
                  key={mod.label}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-[6px] bg-[var(--studio-bg)] border border-[var(--studio-hairline)]"
                >
                  <span className="font-medium text-[var(--studio-text)] truncate">{mod.label}</span>
                  <IncludeModuleToggle
                    compact
                    checked={mod.checked}
                    onChange={mod.onToggle}
                    checkedLabel={t.included}
                    uncheckedLabel={t.notIncluded}
                  />
                </div>
              ))}
            </div>

            {hasTransitionsFx && (
              <div className="px-4 pb-3 text-[10.5px] text-[var(--studio-text-muted)]">
                {t.autoTransitionsNotePrefix} <strong className="text-[var(--studio-text)]">{t.autoTransitionsNoteBold}</strong>.
              </div>
            )}
          </section>
        )}

        {/* 3. Quick Status / Actionable Warnings Only */}
        <section className="bg-[var(--studio-card)] border border-[var(--studio-hairline)] rounded-[8px] px-4 py-3 text-xs space-y-2">
          {errTotal === 0 && warnTotal === 0 ? (
            <div className="flex items-center gap-2 text-[#16a34a] dark:text-[#4cc38a]">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{t.allReadyMessage}</span>
            </div>
          ) : (
            <div className="space-y-2">
              {!jsonValidation.valid && (
                <div className="flex items-start gap-2 text-rose-700 dark:text-rose-300 text-[11px]">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>Error en manifest.json: {jsonValidation.error}</span>
                </div>
              )}

              {errorIssues.map((iss, idx) => (
                <div key={`err-${idx}`} className="flex items-start gap-2 text-rose-700 dark:text-rose-300 text-[11px]">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{iss.message}</span>
                </div>
              ))}

              {assetRefErrors.map((iss, idx) => (
                <div key={`aerr-${idx}`} className="flex items-start gap-2 text-rose-700 dark:text-rose-300 text-[11px]">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{iss.message}</span>
                </div>
              ))}

              {docFindings.map((finding) => {
                const isErr = finding.severity === 'error';
                return (
                  <div
                    key={finding.id}
                    className={`p-2 rounded-[6px] border flex items-start justify-between gap-2 text-[11px] ${
                      isErr
                        ? 'bg-[#2E2023] border-[#66363D] text-rose-800 dark:text-rose-200'
                        : 'bg-[#2E2A20] border-[#5B4E2A] text-amber-800 dark:text-amber-200'
                    }`}
                  >
                    <span>{finding.message}</span>
                    {finding.applyFixToManifest && (
                      <button
                        type="button"
                        onClick={() => handleApplyDocFix(finding)}
                        className="px-2 py-0.5 rounded-[6px] bg-[var(--studio-accent)] hover:bg-[var(--studio-accent)] text-white text-[10px] font-medium flex items-center gap-1 shrink-0"
                      >
                        <Wrench className="w-2.5 h-2.5" />
                        <span>{finding.fixLabel || 'Arreglar'}</span>
                      </button>
                    )}
                  </div>
                );
              })}

              {nonFidelityWarnings.map((iss, idx) => (
                <div key={`warn-${idx}`} className="flex items-start gap-2 text-amber-800 dark:text-amber-200 text-[11px]">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{iss.message}</span>
                </div>
              ))}

              {assetRefWarnings.map((iss, idx) => (
                <div key={`awarn-${idx}`} className="flex items-start gap-2 text-amber-800 dark:text-amber-200 text-[11px]">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{iss.message}</span>
                </div>
              ))}

              {fidelityWarnings.map((fw, idx) => (
                <div key={`fid-${idx}`} className="flex items-start gap-2 text-amber-800 dark:text-amber-200 text-[11px]">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{fw.message}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 4. Collapsible Advanced Section (All Power Features Preserved) */}
        <section className="bg-[var(--studio-deep)] border border-[var(--studio-hairline)] rounded-[8px] overflow-hidden">
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="w-full px-4 py-2.5 flex items-center justify-between text-xs text-[var(--studio-text)] hover:bg-[var(--studio-card)] transition-colors"
          >
            <span className="font-medium">{t.advancedTitle}</span>
            <ChevronDown className={`w-4 h-4 text-[var(--studio-text-muted)] transition-transform ${showAdvanced ? 'rotate-180' : ''}`} />
          </button>

          {showAdvanced && (
            <div className="border-t border-[var(--studio-hairline)] bg-[var(--studio-card)] p-3.5 space-y-3.5">
              <div className="grid grid-cols-3 gap-1 bg-[var(--studio-deep)] p-0.5 rounded-[6px] border border-[var(--studio-hairline)] text-[11px]">
                <button
                  type="button"
                  onClick={() => setAdvancedTab('details')}
                  className={`py-1.5 rounded-[6px] flex items-center justify-center gap-1.5 ${
                    advancedTab === 'details' ? 'bg-[var(--studio-accent)] text-white font-medium' : 'text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)]'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{t.techDetails}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAdvancedTab('bars')}
                  className={`py-1.5 rounded-[6px] flex items-center justify-center gap-1.5 ${
                    advancedTab === 'bars' ? 'bg-[var(--studio-accent)] text-white font-medium' : 'text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)]'
                  }`}
                >
                  <Sliders className="w-3.5 h-3.5" />
                  <span>{t.visibleBars}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAdvancedTab('json')}
                  className={`py-1.5 rounded-[6px] flex items-center justify-center gap-1.5 ${
                    advancedTab === 'json' ? 'bg-[var(--studio-accent)] text-white font-medium' : 'text-[var(--studio-text-secondary)] hover:text-[var(--studio-text)]'
                  }`}
                >
                  <FileCode2 className="w-3.5 h-3.5" />
                  <span>manifest.json</span>
                </button>
              </div>

              {advancedTab === 'bars' && (
                <div className="p-3 rounded-[6px] bg-[var(--studio-card)] border border-[var(--studio-hairline)]">
                  <BarSwitchesPanel
                    project={project}
                    playerBottomBarEnabled={playerBottomBarEnabled}
                    onToggleNavBar={onToggleNavBar}
                    onTogglePlayerBottomBar={onTogglePlayerBottomBar}
                    onTogglePlayerHandle={onTogglePlayerHandle}
                    onToggleMenuButton={onToggleMenuButton}
                    previewLayout="bottom"
                  />
                </div>
              )}

              {advancedTab === 'details' && (
                <div className="space-y-3 text-[11px]">
                  {/* Quotas */}
                  {compiled && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <div className="p-2 rounded-[6px] bg-[var(--studio-bg)] border border-[var(--studio-hairline)]">
                        <div className="text-[10px] text-[var(--studio-text-muted)]">manifest.json</div>
                        <div className="font-mono font-semibold text-white">
                          {(activeManifestBytes / 1024).toFixed(1)} / 256 KB
                        </div>
                      </div>
                      <div className="p-2 rounded-[6px] bg-[var(--studio-bg)] border border-[var(--studio-hairline)]">
                        <div className="text-[10px] text-[var(--studio-text-muted)]">Archivos ZIP</div>
                        <div className="font-mono font-semibold text-white">
                          {compiled.stats.totalFiles} / {MOCHY_LIMITS.MAX_FILES_IN_ZIP}
                        </div>
                      </div>
                      <div className="p-2 rounded-[6px] bg-[var(--studio-bg)] border border-[var(--studio-hairline)]">
                        <div className="text-[10px] text-[var(--studio-text-muted)]">Bloques Player</div>
                        <div className="font-mono font-semibold text-white">
                          {compiled.stats.blockCount} / {MOCHY_LIMITS.MAX_BLOCKS_PER_LIST}
                        </div>
                      </div>
                      <div className="p-2 rounded-[6px] bg-[var(--studio-bg)] border border-[var(--studio-hairline)]">
                        <div className="text-[10px] text-[var(--studio-text-muted)]">Shaders AGSL</div>
                        <div className="font-mono font-semibold text-white">
                          {compiled.stats.shaderCount} incluidos
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Checklist */}
                  <div className="p-3 rounded-[6px] bg-[var(--studio-card)] border border-[var(--studio-hairline)] space-y-1.5">
                    <div className="text-[11px] font-semibold text-white mb-1">Verificación previa</div>
                    {readinessChecks.map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between gap-2">
                        <span className={item.ok ? 'text-[var(--studio-text)]' : 'text-amber-600 dark:text-[#F6C873]'}>{item.label}</span>
                        {item.ok ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#5CC98A] shrink-0" />
                        ) : (
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-[#F6C873] shrink-0" />
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Android Compatibility */}
                  {compiled?.compatibility && (
                    <div className="p-3 rounded-[6px] bg-[var(--studio-card)] border border-[var(--studio-hairline)] space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-white flex items-center gap-1.5">
                          <Smartphone className="w-3.5 h-3.5 text-[var(--studio-text-muted)]" />
                          Compatibilidad Android
                        </span>
                        <span className="font-mono text-[10px] text-[var(--studio-text-muted)]">
                          Full: {compiled.compatibility.minFullAndroid}
                        </span>
                      </div>
                      {compiled.compatibility.features.length === 0 ? (
                        <p className="text-[#16a34a] dark:text-[#4cc38a]">Funciona de forma nativa en Android 7+.</p>
                      ) : (
                        <div className="space-y-1.5">
                          {compiled.compatibility.features.map((feat, idx) => (
                            <div key={idx} className="p-2 rounded-[6px] bg-[var(--studio-bg)] border border-[var(--studio-hairline)]">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[var(--studio-text)] font-medium">{feat.feature}</span>
                                <span className="font-mono text-[10px] text-[var(--studio-text-muted)]">{feat.minAndroid}</span>
                              </div>
                              <div className="text-[10.5px] text-[var(--studio-text-muted)]">{feat.detail}</div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* ZIP File Listing */}
                  {compiled && (
                    <div className="p-3 rounded-[6px] bg-[var(--studio-card)] border border-[var(--studio-hairline)] space-y-2">
                      <div className="font-semibold text-white">
                        Contenido del ZIP ({compiled.stats.totalFiles} archivos)
                      </div>
                      <div className="divide-y divide-[#2A2A2A] max-h-48 overflow-y-auto font-mono text-[10.5px]">
                        <div className="py-1 flex items-center justify-between">
                          <span className="text-[var(--studio-text-muted)]">manifest.json {isManualOverride ? '(editado)' : ''}</span>
                          <span className="text-[var(--studio-text-muted)]">{(activeManifestBytes / 1024).toFixed(1)} KB</span>
                        </div>
                        {compiled.assets.map((a) => (
                          <div key={a.path} className="py-1 flex items-center justify-between">
                            <span className="text-[var(--studio-text-secondary)] truncate pr-2">{a.path}</span>
                            <span className="text-[var(--studio-text-muted)] shrink-0">{(a.bytes / 1024).toFixed(1)} KB</span>
                          </div>
                        ))}
                      </div>

                      {compiled.ignoredAssets && compiled.ignoredAssets.length > 0 && (
                        <div className="pt-2 border-t border-[var(--studio-hairline)] space-y-1">
                          <div className="flex items-center gap-1 text-[10px] font-semibold text-[#dc2626] dark:text-[#e5484d]">
                            <Ban className="w-3 h-3" />
                            <span>Excluidos (no soportados por Android)</span>
                          </div>
                          {compiled.ignoredAssets.map((ig) => (
                            <div key={ig.path} className="text-[10px] text-[#D8A8A8] font-mono">
                              {ig.path} — {ig.reason}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {advancedTab === 'json' && (
                <div className="rounded-[6px] border border-[var(--studio-hairline)] bg-[var(--studio-card)] overflow-hidden flex flex-col">
                  <div className="px-3 py-2 border-b border-[var(--studio-hairline)] bg-[var(--studio-deep)] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-[11px] font-mono text-[var(--studio-text)]">
                      <span>manifest.json ({manifestLines.length} líneas)</span>
                      <span className={isManualOverride ? 'text-amber-600 dark:text-[#F6C873]' : 'text-[#16a34a] dark:text-[#4cc38a]'}>
                        {isManualOverride ? '● Editado' : '● Sincronizado'}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1">
                      <button
                        type="button"
                        disabled={!jsonValidation.valid}
                        onClick={handleFormatJson}
                        className="flex items-center gap-1 px-2 py-1 rounded-[6px] bg-[var(--studio-bg)] hover:bg-[var(--studio-hover)] border border-[var(--studio-hairline)] disabled:opacity-40 text-[10.5px] text-[var(--studio-text)]"
                      >
                        <Wand2 className="w-3 h-3" />
                        <span>{t.format}</span>
                      </button>
                      <button
                        type="button"
                        disabled={!jsonValidation.valid}
                        onClick={handleSanitizeJson}
                        className="flex items-center gap-1 px-2 py-1 rounded-[6px] bg-[#2B3E55] hover:bg-[#364F6C] border border-[#49729E] disabled:opacity-40 text-[10.5px] text-[var(--studio-text)]"
                      >
                        <Sparkles className="w-3 h-3 text-[var(--studio-text-muted)]" />
                        <span>{t.sanitize}</span>
                      </button>
                      {isManualOverride && jsonValidation.valid && jsonValidation.sanitized && onApplyManifestToProject && (
                        <button
                          type="button"
                          onClick={() => onApplyManifestToProject(jsonValidation.sanitized!)}
                          className="px-2 py-1 rounded-[6px] bg-[#2D6A4F] hover:bg-[#388060] text-[10.5px] text-white"
                        >
                          {t.applyToStudio}
                        </button>
                      )}
                      {isManualOverride && (
                        <button
                          type="button"
                          onClick={handleResetToAuto}
                          className="flex items-center gap-1 px-2 py-1 rounded-[6px] bg-[#4C262B] hover:bg-[#613037] text-[10.5px] text-rose-800 dark:text-rose-200"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>{t.restore}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleCopyManifest}
                        className="flex items-center gap-1 px-2 py-1 rounded-[6px] bg-[var(--studio-bg)] hover:bg-[var(--studio-hover)] border border-[var(--studio-hairline)] text-[10.5px] text-[var(--studio-text)]"
                      >
                        {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3 text-[var(--studio-accent)]" />}
                        <span>{copied ? t.copied : t.copy}</span>
                      </button>
                    </div>
                  </div>
                  <div className="h-[min(460px,62dvh)] flex flex-col">
                    <AgslCodeEditor
                      language="json"
                      showHeader={false}
                      value={activeManifestText}
                      onChange={(nextJson) => onChangeManualManifest?.(nextJson)}
                      filename="manifest.json"
                      placeholder="// Compilando manifest.json..."
                      ariaLabel="Editor de código manifest.json"
                      minHeightClass="min-h-[260px]"
                      className="flex-1 rounded-none border-0"
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
