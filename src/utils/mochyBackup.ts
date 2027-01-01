import {
  BackgroundLayerConfig,
  LayerType,
  MochyProject,
} from '../types/mochy';
import { migrateLegacyMiniPlayer } from '../data/presets';

export const BACKUP_FORMAT = 'mochy-skin-studio-backup' as const;
export const BACKUP_FORMAT_VERSION = 1 as const;
export const BACKUP_FILE_EXTENSION = '.mochystudio.json' as const;
export const MAX_BACKUP_FILE_BYTES = 52 * 1024 * 1024; // 52 MB

const VALID_LAYER_TYPES = new Set<LayerType>([
  'raster',
  'cover',
  'title',
  'artist',
  'album',
  'text',
  'time',
  'lyrics',
  'progress',
  'controls',
  'bottomBar',
  'visualizer',
  'button',
  'box',
  'row',
  'column',
  'stack',
  'scroll',
  'shape',
  'path',
  'shader',
  'volume',
  'queue',
  'blur',
]);

const VALID_BACKGROUND_TYPES = new Set<BackgroundLayerConfig['type']>([
  'ambient',
  'blurredCover',
  'coverBlur',
  'darkGradient',
  'solid',
  'tones',
  'color',
  'gradient',
  'image',
  'liveCover',
  'shader',
]);

const VALID_FONT_SCOPES = new Set(['player', 'app']);
const VALID_ALIGNS = new Set(['start', 'center', 'end']);
const VALID_MENU_LAYOUTS = new Set(['stack', 'pill', 'card', 'grid']);
const VALID_MENU_SIDES = new Set(['start', 'end', 'hidden']);
const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export interface MochyStudioBackupEnvelope {
  format: typeof BACKUP_FORMAT;
  formatVersion: typeof BACKUP_FORMAT_VERSION;
  exportedAt: string;
  checksum: string;
  project: MochyProject;
}

export interface BackupMetadata {
  id: string;
  name: string;
  version: string;
  exportedAt: string;
  layerCount: number;
  backgroundCount: number;
}

export type BackupValidationResult =
  | { ok: true; project: MochyProject; meta: BackupMetadata }
  | { ok: false; error: string };

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

/**
 * Synchronous deterministic 128-bit digest (4 independent FNV-1a lanes + length)
 * to detect truncation, bit flips, or manual edits outside the editor.
 */
export function computeBackupChecksum(serializedProject: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x050c5d1f;
  let h3 = 0x9e3779b9;
  let h4 = 0x85ebca6b;

  for (let i = 0; i < serializedProject.length; i++) {
    const ch = serializedProject.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ ((ch + i) & 0xffff), 0x01000193) >>> 0;
    h3 = Math.imul(h3 ^ (ch * 31 + 17), 0x85ebca6b) >>> 0;
    h4 = Math.imul(h4 ^ ((ch << 5) - ch + i), 0xc2b2ae35) >>> 0;
  }

  return [
    h1.toString(16).padStart(8, '0'),
    h2.toString(16).padStart(8, '0'),
    h3.toString(16).padStart(8, '0'),
    h4.toString(16).padStart(8, '0'),
    serializedProject.length.toString(16),
  ].join('-');
}

function hasUnsafeKeys(value: unknown, seen = new WeakSet<object>()): boolean {
  if (!value || typeof value !== 'object') return false;
  if (seen.has(value)) return false;
  seen.add(value);

  if (Array.isArray(value)) {
    for (const item of value) {
      if (hasUnsafeKeys(item, seen)) return true;
    }
    return false;
  }

  const obj = value as Record<string, unknown>;
  for (const key of Object.keys(obj)) {
    if (UNSAFE_KEYS.has(key)) return true;
    if (hasUnsafeKeys(obj[key], seen)) return true;
  }
  return false;
}

function sanitizeBackupFilename(id: string): string {
  const cleaned = (id || 'mochy-skin')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${cleaned || 'mochy-skin'}${BACKUP_FILE_EXTENSION}`;
}

export function createBackupPayload(project: MochyProject): {
  json: string;
  filename: string;
  bytes: number;
  envelope: MochyStudioBackupEnvelope;
} {
  const cleanProject = JSON.parse(JSON.stringify(project)) as MochyProject;
  const serializedProject = JSON.stringify(cleanProject);
  const envelope: MochyStudioBackupEnvelope = {
    format: BACKUP_FORMAT,
    formatVersion: BACKUP_FORMAT_VERSION,
    exportedAt: new Date().toISOString(),
    checksum: computeBackupChecksum(serializedProject),
    project: cleanProject,
  };
  const json = JSON.stringify(envelope, null, 2);
  const bytes = new TextEncoder().encode(json).length;
  return {
    json,
    filename: sanitizeBackupFilename(cleanProject.id),
    bytes,
    envelope,
  };
}

function validateLayerEntry(entry: unknown, index: number): string | null {
  if (!isPlainObject(entry)) {
    return `La capa #${index + 1} tiene un formato inválido.`;
  }
  if (typeof entry.id !== 'string' || !entry.id.trim()) {
    return `La capa #${index + 1} no tiene un identificador válido.`;
  }
  if (typeof entry.name !== 'string') {
    return `La capa #${index + 1} no tiene un nombre válido.`;
  }
  if (typeof entry.type !== 'string' || !VALID_LAYER_TYPES.has(entry.type as LayerType)) {
    return `La capa "${entry.name || entry.id}" usa un tipo no compatible (${String(entry.type)}).`;
  }
  if (typeof entry.visible !== 'boolean' || typeof entry.locked !== 'boolean') {
    return `La capa "${entry.name || entry.id}" tiene propiedades de visibilidad/bloqueo inválidas.`;
  }
  for (const numKey of ['x', 'y', 'width', 'height', 'opacity'] as const) {
    if (!isFiniteNumber(entry[numKey])) {
      return `La capa "${entry.name || entry.id}" tiene un valor numérico inválido en "${numKey}".`;
    }
  }
  if (!isPlainObject(entry.props)) {
    return `La capa "${entry.name || entry.id}" no contiene sus propiedades (props).`;
  }
  return null;
}

function validateBackgroundEntry(entry: unknown, index: number): string | null {
  if (!isPlainObject(entry)) {
    return `El fondo #${index + 1} tiene un formato inválido.`;
  }
  if (typeof entry.id !== 'string' || !entry.id.trim()) {
    return `El fondo #${index + 1} no tiene un identificador válido.`;
  }
  if (
    typeof entry.type !== 'string' ||
    !VALID_BACKGROUND_TYPES.has(entry.type as BackgroundLayerConfig['type'])
  ) {
    return `El fondo #${index + 1} usa un tipo no compatible (${String(entry.type)}).`;
  }
  return null;
}

function validateProjectShape(proj: Record<string, unknown>): string | null {
  for (const strKey of ['id', 'name', 'version', 'description', 'author', 'playerName'] as const) {
    if (typeof proj[strKey] !== 'string') {
      return `El respaldo no contiene el campo obligatorio "${strKey}".`;
    }
  }
  if (!(proj.id as string).trim()) {
    return 'El ID del proyecto dentro del respaldo está vacío.';
  }

  if (!isFiniteNumber(proj.designWidth) || proj.designWidth < 200 || proj.designWidth > 1600) {
    return 'El ancho de diseño (designWidth) está fuera de rango (200–1600).';
  }
  if (!isFiniteNumber(proj.designHeight) || proj.designHeight < 200 || proj.designHeight > 800) {
    return 'El alto de diseño (designHeight) está fuera de rango (200–800).';
  }
  if (!isFiniteNumber(proj.playerDim) || proj.playerDim < 0 || proj.playerDim > 1) {
    return 'El oscurecimiento del reproductor (playerDim) es inválido.';
  }
  if (!isFiniteNumber(proj.playerPadding) || proj.playerPadding < 0 || proj.playerPadding > 100) {
    return 'El margen del reproductor (playerPadding) es inválido.';
  }

  if (typeof proj.fontScope !== 'string' || !VALID_FONT_SCOPES.has(proj.fontScope)) {
    return 'El alcance de fuente (fontScope) no es válido.';
  }
  if (typeof proj.playerAlign !== 'string' || !VALID_ALIGNS.has(proj.playerAlign)) {
    return 'La alineación del reproductor (playerAlign) no es válida.';
  }
  if (typeof proj.menuLayout !== 'string' || !VALID_MENU_LAYOUTS.has(proj.menuLayout)) {
    return 'El diseño del menú (menuLayout) no es válido.';
  }
  if (typeof proj.menuSide !== 'string' || !VALID_MENU_SIDES.has(proj.menuSide)) {
    return 'La posición del botón de menú (menuSide) no es válida.';
  }
  if (typeof proj.playerScroll !== 'boolean' || typeof proj.playerHandle !== 'boolean') {
    return 'Las opciones booleanas del reproductor están corruptas.';
  }

  if (proj.includeMenus !== undefined && typeof proj.includeMenus !== 'boolean') {
    return 'La opción includeMenus no es válida.';
  }
  if (proj.includeBackgrounds !== undefined && typeof proj.includeBackgrounds !== 'boolean') {
    return 'La opción includeBackgrounds no es válida.';
  }

  if (!isPlainObject(proj.look)) return 'Falta la configuración de apariencia (look).';
  if (!isPlainObject(proj.glass) || typeof proj.glass.enabled !== 'boolean') {
    return 'Falta o está corrupta la configuración de cristal (glass).';
  }
  if (!isPlainObject(proj.bar) || typeof proj.bar.enabled !== 'boolean' || !Array.isArray(proj.bar.tabs)) {
    return 'Falta o está corrupta la configuración de la barra de navegación (bar).';
  }
  if (!isPlainObject(proj.floating) || typeof proj.floating.enabled !== 'boolean') {
    return 'Falta o está corrupta la configuración flotante (floating).';
  }

  if (!Array.isArray(proj.backgrounds)) {
    return 'La lista de fondos no es válida.';
  }
  for (let i = 0; i < proj.backgrounds.length; i++) {
    const err = validateBackgroundEntry(proj.backgrounds[i], i);
    if (err) return err;
  }

  if (!Array.isArray(proj.layers)) {
    return 'La lista de capas no es válida.';
  }
  for (let i = 0; i < proj.layers.length; i++) {
    const err = validateLayerEntry(proj.layers[i], i);
    if (err) return err;
  }

  if (!Array.isArray(proj.settings)) {
    return 'La lista de opciones (settings) no es válida.';
  }
  for (let i = 0; i < proj.settings.length; i++) {
    const s = proj.settings[i];
    if (!isPlainObject(s) || typeof s.key !== 'string') {
      return `La opción de skin #${i + 1} tiene un formato inválido.`;
    }
  }

  if (!Array.isArray(proj.customShaders)) {
    return 'La lista de shaders personalizados no es válida.';
  }
  for (let i = 0; i < proj.customShaders.length; i++) {
    const sh = proj.customShaders[i];
    if (!isPlainObject(sh) || typeof sh.filename !== 'string' || typeof sh.code !== 'string') {
      return `El shader personalizado #${i + 1} tiene un formato inválido.`;
    }
  }

  if (proj.groups !== undefined && !Array.isArray(proj.groups)) {
    return 'La lista de grupos no es válida.';
  }
  if (proj.menuItems !== undefined && !Array.isArray(proj.menuItems)) {
    return 'La lista de elementos de menú no es válida.';
  }
  if (proj.customSheets !== undefined && !Array.isArray(proj.customSheets)) {
    return 'La lista de hojas personalizadas no es válida.';
  }
  if (proj.actions !== undefined && !Array.isArray(proj.actions)) {
    return 'La lista de acciones no es válida.';
  }
  if (proj.theme !== undefined && !isPlainObject(proj.theme)) {
    return 'La configuración de tema/arranque no es válida.';
  }
  if (proj.mini !== undefined && (!isPlainObject(proj.mini) || !Array.isArray(proj.mini.layers))) {
    return 'La configuración de MiniPlayer no es válida.';
  }
  if (
    proj.lyricsPage !== undefined &&
    (!isPlainObject(proj.lyricsPage) || !Array.isArray(proj.lyricsPage.layers))
  ) {
    return 'La configuración de Página de Letras no es válida.';
  }
  if (
    proj.queuePage !== undefined &&
    (!isPlainObject(proj.queuePage) || !Array.isArray(proj.queuePage.layers))
  ) {
    return 'La configuración de Página de Cola no es válida.';
  }

  return null;
}

export function parseAndValidateBackup(
  rawText: string,
  fileName?: string
): BackupValidationResult {
  if (fileName && !fileName.toLowerCase().endsWith('.json')) {
    return {
      ok: false,
      error: `Archivo no compatible ("${fileName}"). Selecciona un respaldo ${BACKUP_FILE_EXTENSION}.`,
    };
  }

  if (!rawText || !rawText.trim()) {
    return {
      ok: false,
      error: 'El archivo seleccionado está vacío.',
    };
  }

  const byteLen = new TextEncoder().encode(rawText).length;
  if (byteLen > MAX_BACKUP_FILE_BYTES) {
    return {
      ok: false,
      error: 'El archivo supera el límite máximo de 52 MB para respaldos.',
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      ok: false,
      error: 'El archivo no es un JSON válido o está cortado/corrupto.',
    };
  }

  if (!isPlainObject(parsed)) {
    return {
      ok: false,
      error: 'Formato inválido: la raíz del respaldo debe ser un objeto JSON.',
    };
  }

  if (hasUnsafeKeys(parsed)) {
    return {
      ok: false,
      error: 'El archivo contiene claves no seguras y fue rechazado.',
    };
  }

  // Catch users accidentally trying to import a compiled Mochy manifest.json
  if (!('format' in parsed) && 'player' in parsed && 'id' in parsed) {
    return {
      ok: false,
      error:
        'Este archivo parece ser un manifest.json compilado para Mochy, no un respaldo editable del estudio (.mochystudio.json). No se aplicaron cambios.',
    };
  }

  if (parsed.format !== BACKUP_FORMAT) {
    return {
      ok: false,
      error:
        'Este archivo no es un respaldo compatible de Mochy Skin Studio (.mochystudio.json). No se aplicaron cambios.',
    };
  }

  if (typeof parsed.formatVersion !== 'number' || !Number.isInteger(parsed.formatVersion)) {
    return {
      ok: false,
      error: 'La versión del formato de respaldo es inválida.',
    };
  }

  if (parsed.formatVersion !== BACKUP_FORMAT_VERSION) {
    return {
      ok: false,
      error:
        parsed.formatVersion > BACKUP_FORMAT_VERSION
          ? `Este respaldo usa una versión más nueva (v${parsed.formatVersion}) que este editor.`
          : `Versión de respaldo no compatible (v${parsed.formatVersion}).`,
    };
  }

  if (typeof parsed.checksum !== 'string' || !parsed.checksum.trim()) {
    return {
      ok: false,
      error: 'El respaldo no incluye firma de integridad (checksum) y fue rechazado.',
    };
  }

  if (!isPlainObject(parsed.project)) {
    return {
      ok: false,
      error: 'El respaldo no contiene datos de proyecto válidos.',
    };
  }

  const expectedChecksum = computeBackupChecksum(JSON.stringify(parsed.project));
  if (parsed.checksum !== expectedChecksum) {
    return {
      ok: false,
      error:
        'El respaldo está dañado o fue modificado fuera del editor (la verificación de integridad falló). No se aplicaron cambios.',
    };
  }

  const shapeError = validateProjectShape(parsed.project);
  if (shapeError) {
    return {
      ok: false,
      error: `Respaldo rechazado: ${shapeError} No se aplicaron cambios.`,
    };
  }

  const migrated = migrateLegacyMiniPlayer(
    JSON.parse(JSON.stringify(parsed.project)) as MochyProject
  );

  const exportedAt =
    typeof parsed.exportedAt === 'string' && !Number.isNaN(Date.parse(parsed.exportedAt))
      ? parsed.exportedAt
      : '';

  return {
    ok: true,
    project: migrated,
    meta: {
      id: migrated.id,
      name: migrated.name || migrated.id,
      version: migrated.version || '1.0.0',
      exportedAt,
      layerCount: migrated.layers.length,
      backgroundCount: migrated.backgrounds.length,
    },
  };
}
