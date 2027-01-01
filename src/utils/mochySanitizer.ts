import {
  LayerGroup,
  LayerNode,
  LayerType,
  MOCHY_LIMITS,
  MochyProject,
  ToolId,
  ValidationIssue,
} from '../types/mochy';
import {
  HEX6_COLOR_REGEX,
  MODULE_CAPABILITIES,
  ModuleContextKind,
  isHexColor,
  isValidColorOrToken,
  validateCallerFields,
  validateLookObject,
  validateSafeHttpsUrl,
  isSafeRoute,
  MOCHY_ACTIONS_SET,
  MOCHY_NATIVE_SHEETS_SET,
  findSafeSettingEntry,
} from '../data/mochyCapabilities';
import { resolveBarTabCanonicalRoute } from './mochyDocVerifier';
import { parseSvgCodeToMochyPath } from './svgIconUtils';
import { getCoverSettingModes, resolveCoverMenuSettingForLayer } from './coverMediaSetting';
import { limitsDoc } from '../data/mochyRulesData';

export type CanvasViewKind = 'player' | 'lyricsPage' | 'queuePage' | 'sheet';

export interface SanitizerDiagnostic {
  id: string;
  layerId?: string;
  field?: string;
  path: string;
  severity: 'error' | 'warning' | 'info';
  code: string;
  message: string;
  autoFixed?: boolean;
  fixCode?: string;
  fixLabel?: string;
}

export const MOCHY_VALID_BLOCK_TYPES = new Set<string>([
  'cover',
  'title',
  'artist',
  'album',
  'lyrics',
  'time',
  'progress',
  'controls',
  'bottomBar',
  'queue',
  'volume',
  'button',
  'text',
  'image',
  'shape',
  'path',
  'blur',
  'visualizer',
  'shader',
  'space',
  'row',
  'column',
  'stack',
  'box',
  'scroll',
  'surface',
]);

export const MOCHY_CONTAINER_TYPES = new Set<string>([
  'row',
  'column',
  'stack',
  'box',
  'scroll',
]);

/**
 * Block types that do NOT accept `width` directly in Mochy Android (`SkinPlayerParser.kt`)
 * and therefore compile inside an explicit `box` wrapper when free-positioned in a `stack`.
 */
export const WIDTHLESS_BLOCK_TYPES = new Set<LayerType>([
  'title',
  'artist',
  'album',
  'text',
  'time',
  'progress',
  'volume',
  'visualizer',
  'controls',
  'lyrics',
  'queue',
  'bottomBar',
]);

/**
 * Returns true if the layer compiles inside a free-positioned `stack` origin
 * (root stack or nested `stack` group), and false if it sits inside a flow container
 * (`row`, `column`, `scroll`) or a flat flow root such as `mini`.
 */
export function isLayerFreePositioned(
  layer: LayerNode,
  groupMap: Map<string, LayerGroup>,
  isFlatFlowRoot = false
): boolean {
  let cur = layer.parentGroupId;
  const seen = new Set<string>();
  while (cur && !seen.has(cur)) {
    seen.add(cur);
    const grp = groupMap.get(cur);
    if (!grp) break;
    const mode = grp.layoutMode;
    if (mode && mode !== 'group') {
      return mode === 'stack';
    }
    cur = grp.parentGroupId;
  }
  return !isFlatFlowRoot;
}

/**
 * Counts how many nested Mochy JSON container nodes (`box`, `row`, `column`, `stack`, `scroll`)
 * a compiled layer creates at or below its own level, including implicit wrappers.
 */
export function doesButtonNeedBoxChromeWrapper(layer: LayerNode): boolean {
  if (layer.type !== 'button') return false;
  const hasLabel = Boolean(layer.props.text && layer.props.text.trim().length > 0);
  const buttonKind =
    layer.props.buttonKind ||
    (layer.props.buttonImage ? 'image' : layer.props.svgPathD ? 'svg' : 'icon');
  if (buttonKind === 'svg' && Boolean(layer.props.svgPathD)) return true;
  if (hasLabel) return true;
  const minDim = Math.round(Math.min(layer.width, layer.height));
  const hasGradient = Boolean(layer.props.gradientColors && layer.props.gradientColors.length >= 2);
  const hasStroke = (layer.props.strokeWidth ?? 0) > 0;
  const hasGlass = (layer.filters?.glassFrost ?? 0) > 0;
  const hasShadow = Boolean(layer.filters?.dropShadow);
  const isNonSquare = Math.abs(layer.width - layer.height) > 2;
  const isIconOnly =
    (layer.props.fillColor === 'none' || layer.props.fillColor === '#00000000' || !layer.props.fillColor) &&
    !hasStroke &&
    !hasGlass &&
    !hasShadow &&
    !hasGradient;
  const isCustomCorner = !isIconOnly && Math.round(layer.corner) < Math.floor(minDim / 2);
  return hasGradient || hasStroke || hasGlass || hasShadow || isNonSquare || isCustomCorner;
}

export function computeLayerOwnExtraContainers(
  layer: LayerNode,
  isFreePositioned: boolean,
  project?: MochyProject
): number {
  if (layer.type === 'cover' && project) {
    const linkedSetting = resolveCoverMenuSettingForLayer(layer, project);
    const modes = linkedSetting ? getCoverSettingModes(linkedSetting) : [];
    const outerWhen = layer.when.trim() ? normalizeMochyWhen(layer.when).value : '';
    if (linkedSetting && modes.length >= 2 && outerWhen) {
      return 1;
    }
    return 0;
  }
  if (
    layer.type === 'box' ||
    layer.type === 'row' ||
    layer.type === 'column' ||
    layer.type === 'stack' ||
    layer.type === 'scroll'
  ) {
    return 1;
  }
  if (layer.type === 'button') {
    const hasLabel = Boolean(layer.props.text && layer.props.text.trim().length > 0);
    const buttonKind =
      layer.props.buttonKind ||
      (layer.props.buttonImage ? 'image' : layer.props.svgPathD ? 'svg' : 'icon');
    if (buttonKind === 'svg' && layer.props.svgPathD) return 2; // box + row
    if (buttonKind === 'image' && hasLabel) return 2; // box + row
    if (hasLabel) return 1; // box
    return doesButtonNeedBoxChromeWrapper(layer) ? 1 : 0; // single box(row) around transparent native button
  }
  if (layer.type === 'raster') {
    const hasChrome =
      (layer.props.strokeWidth !== undefined && layer.props.strokeWidth > 0) ||
      Boolean(layer.filters.dropShadow);
    return hasChrome ? 1 : 0;
  }
  if (layer.type === 'shape') {
    const kind = layer.props.shapeKind || 'rect';
    const hasBoxStroke =
      layer.props.strokeWidth !== undefined &&
      layer.props.strokeWidth > 0 &&
      Boolean(layer.props.strokeColor) &&
      kind !== 'line';
    return hasBoxStroke ? 1 : 0;
  }
  if (
    layer.type === 'progress' &&
    ((layer.props.progressMode === 'images' &&
      (layer.props.trackImageDataUrl ||
        layer.props.progressImageDataUrl ||
        layer.props.progressThumbImageDataUrl)) ||
      (layer.props.progressMode !== 'images' &&
        (layer.props.barStyle === 'dot' ||
          layer.props.barStyle === 'gradient' ||
          layer.props.barStyle === 'glass' ||
          layer.props.barStyle === 'glow' ||
          layer.props.barStyle === 'segments' ||
          layer.props.barStyle === 'wavy')))
  ) {
    // box(width) -> stack (+ optional sibling row if showTimes)
    return 2;
  }
  if (
    layer.type === 'visualizer' &&
    (layer.props.vizStyle === 'gradient' ||
      layer.props.vizStyle === 'glow' ||
      layer.props.vizStyle === 'dual' ||
      layer.props.vizStyle === 'segments')
  ) {
    const needsChrome =
      layer.filters.glassFrost > 0 ||
      (layer.props.strokeWidth !== undefined && layer.props.strokeWidth > 0) ||
      Boolean(layer.filters.dropShadow) ||
      Boolean(layer.props.gradientColors && layer.props.gradientColors.length >= 2) ||
      Boolean(layer.props.fillColor && layer.props.fillColor !== 'none');
    const hasCallerWrapper = Boolean(layer.props.callerType);
    return needsChrome || hasCallerWrapper ? 1 : 0;
  }
  if (WIDTHLESS_BLOCK_TYPES.has(layer.type)) {
    const supportsOwnFill = layer.type === 'controls' || layer.type === 'bottomBar';
    const supportsOwnGlass = layer.type === 'bottomBar';
    const needsChrome =
      (!supportsOwnGlass && layer.filters.glassFrost > 0) ||
      (layer.props.strokeWidth !== undefined && layer.props.strokeWidth > 0) ||
      Boolean(layer.filters.dropShadow) ||
      Boolean(layer.props.gradientColors && layer.props.gradientColors.length >= 2) ||
      (!supportsOwnFill && Boolean(layer.props.fillColor && layer.props.fillColor !== 'none'));
    const hasCallerWrapper = Boolean(layer.props.callerType);
    return isFreePositioned || needsChrome || hasCallerWrapper ? 1 : 0;
  }
  return 0;
}

export const MOCHY_VALID_STACK_ALIGNS = new Set<string>([
  'center',
  'top',
  'bottom',
  'start',
  'end',
]);

export const MOCHY_VALID_CALLER_KEYS = [
  'action',
  'sheet',
  'sheetPage',
  'openSheet',
  'route',
  'toggle',
  'set',
  'toggleSetting',
  'setSetting',
  'link',
  'page',
  'search',
] as const;

export const MOCHY_STATEFUL_ACTIONS = new Set<string>([
  'playPause',
  'like',
  'shuffle',
  'repeat',
  'floatingLyrics',
  'download',
  'pin',
  'library',
]);

export const LYRICS_PAGE_ALLOWED_LAYER_TYPES = new Set<LayerType>(
  MODULE_CAPABILITIES.lyricsPage.allowedBlocks
);

export const QUEUE_PAGE_ALLOWED_LAYER_TYPES = new Set<LayerType>(
  MODULE_CAPABILITIES.queuePage.allowedBlocks
);

const LYRICS_PAGE_MANIFEST_TYPES = new Set<string>([
  'row',
  'column',
  'stack',
  'box',
  'scroll',
  'space',
  'lyrics',
  'text',
  'button',
  'image',
  'shape',
  'path',
  'blur',
]);

const QUEUE_PAGE_MANIFEST_TYPES = new Set<string>([
  'row',
  'column',
  'stack',
  'box',
  'scroll',
  'space',
  'queue',
  'text',
  'button',
  'image',
  'shape',
  'path',
  'blur',
]);

const BLOCKED_PWA_KEYS = new Set([
  'start_url',
  'display',
  'short_name',
  'icons',
  'theme_color',
  'background_color',
]);

export function isLayerAllowedInView(
  type: LayerType,
  viewKind: CanvasViewKind = 'player'
): boolean {
  if (viewKind === 'lyricsPage') return LYRICS_PAGE_ALLOWED_LAYER_TYPES.has(type);
  if (viewKind === 'queuePage') return QUEUE_PAGE_ALLOWED_LAYER_TYPES.has(type);
  return true;
}

export function getBlockTypeDisabledReasonForView(
  type: LayerType,
  viewKind: CanvasViewKind = 'player'
): string | null {
  if (viewKind === 'lyricsPage' && !LYRICS_PAGE_ALLOWED_LAYER_TYPES.has(type)) {
    return `En Página Letras no se permite "${type}". Solo contenedores (row, column, stack, box, scroll) y lyrics, text, button, image, shape, path, blur.`;
  }
  if (viewKind === 'queuePage' && !QUEUE_PAGE_ALLOWED_LAYER_TYPES.has(type)) {
    return `En Página Cola no se permite "${type}". Solo contenedores (row, column, stack, box, scroll) y queue, text, button, image, shape, path, blur.`;
  }
  return null;
}

export function getToolDisabledReasonForView(
  toolId: ToolId,
  viewKind: CanvasViewKind = 'player'
): string | null {
  const toolToLayer: Partial<Record<ToolId, LayerType>> = {
    cover: 'cover',
    text: 'text',
    button: 'button',
    shape: 'shape',
    path: 'path',
    blur: 'blur',
    visualizer: 'visualizer',
    box: 'box',
  };
  const mappedType = toolToLayer[toolId];
  if (!mappedType) return null;
  return getBlockTypeDisabledReasonForView(mappedType, viewKind);
}

const clamp = (val: number, min: number, max: number) => Math.max(min, Math.min(max, val));

/**
 * Android SkinPlayerParser.kt evaluates `when` strings WITHOUT spaces around `=` and `!=`.
 */
export function normalizeMochyWhen(raw: string | undefined): {
  value: string;
  changed: boolean;
} {
  if (!raw) return { value: '', changed: false };
  const trimmed = raw.trim();
  if (!trimmed) return { value: '', changed: trimmed !== raw };
  const normalized = trimmed.replace(/\s*!=\s*/g, '!=').replace(/\s*=\s*/g, '=');
  return {
    value: normalized,
    changed: normalized !== raw,
  };
}

/**
 * Extracts pure SVG path command `d` string and flags raw `<svg>`/`<path>` tags.
 */
export function sanitizeSvgPathD(raw: string | undefined): {
  d: string;
  viewBox?: string;
  hadXmlTags: boolean;
  isValidVector: boolean;
} {
  const input = (raw || '').trim();
  if (!input) {
    return { d: '', hadXmlTags: false, isValidVector: false };
  }

  let d = input;
  let viewBox: string | undefined;
  const hadXmlTags = /<\s*(svg|path|g|circle|rect|ellipse|line|polyline|polygon)\b/i.test(input);

  if (hadXmlTags || input.includes('<')) {
    const parsedXml = parseSvgCodeToMochyPath(input);
    viewBox = parsedXml.viewBox;
    d = parsedXml.d;
  }

  if (!d) {
    return { d: '', viewBox, hadXmlTags, isValidVector: false };
  }

  const isValidVector =
    /^[Mm]/.test(d) && /^[MmLlHhVvCcSsQqTtAaZz0-9.,+\-\sEe]+$/.test(d);

  return {
    d: d.slice(0, MOCHY_LIMITS.MAX_PATH_D_LEN),
    viewBox,
    hadXmlTags,
    isValidVector,
  };
}

function hasValidManifestCaller(block: Record<string, unknown>): boolean {
  for (const key of MOCHY_VALID_CALLER_KEYS) {
    const val = block[key];
    if (typeof val === 'string' && val.trim().length > 0) return true;
    if (val && typeof val === 'object') {
      const obj = val as Record<string, unknown>;
      if (typeof obj.key === 'string' && obj.key.trim().length > 0) return true;
    }
  }
  return false;
}

function validateManifestCallerObject(
  block: Record<string, unknown>,
  path: string,
  context: ModuleContextKind,
  diagnostics: SanitizerDiagnostic[],
  project?: MochyProject
) {
  let foundKind: string | null = null;
  for (const key of MOCHY_VALID_CALLER_KEYS) {
    if (block[key] !== undefined && block[key] !== null) {
      foundKind = key;
      break;
    }
  }
  if (!foundKind) return;

  const spec = MODULE_CAPABILITIES[context];
  if (!spec.allowedCallers.includes(foundKind as never)) {
    diagnostics.push({
      id: `diag-${diagnostics.length}`,
      path: `${path}.${foundKind}`,
      severity: 'error',
      code: 'DISALLOWED_CALLER_CONTEXT',
      message: `${path}: caller "${foundKind}" no está permitido en ${spec.label}.`,
    });
    return;
  }

  const raw = block[foundKind];
  switch (foundKind) {
    case 'action': {
      const val = typeof raw === 'string' ? raw.trim() : '';
      if (!MOCHY_ACTIONS_SET.has(val)) {
        diagnostics.push({
          id: `diag-${diagnostics.length}`,
          path: `${path}.action`,
          severity: 'error',
          code: 'INVALID_ACTION',
          message: `${path}: la acción "${val}" no existe en el catálogo oficial de Mochy.`,
        });
      }
      break;
    }
    case 'sheet': {
      const val = typeof raw === 'string' ? raw.trim() : '';
      if (val.startsWith('page:')) {
        if (context === 'lyricsPage' || context === 'queuePage') {
          diagnostics.push({
            id: `diag-${diagnostics.length}`,
            path: `${path}.sheet`,
            severity: 'error',
            code: 'DISALLOWED_PAGE_IN_SUBPAGE',
            message: `${path}: no se puede abrir "${val}" desde ${context}.`,
          });
        }
      } else if (!MOCHY_NATIVE_SHEETS_SET.has(val)) {
        diagnostics.push({
          id: `diag-${diagnostics.length}`,
          path: `${path}.sheet`,
          severity: 'error',
          code: 'INVALID_NATIVE_SHEET',
          message: `${path}: hoja nativa "${val}" desconocida en Mochy.`,
        });
      }
      break;
    }
    case 'openSheet': {
      const val = typeof raw === 'string' ? raw.trim() : '';
      if (!val) {
        diagnostics.push({
          id: `diag-${diagnostics.length}`,
          path: `${path}.openSheet`,
          severity: 'error',
          code: 'EMPTY_OPEN_SHEET',
          message: `${path}.openSheet no puede estar vacío.`,
        });
      } else if (project && !(project.customSheets || []).some((s) => s.id === val)) {
        diagnostics.push({
          id: `diag-${diagnostics.length}`,
          path: `${path}.openSheet`,
          severity: 'error',
          code: 'UNKNOWN_CUSTOM_SHEET',
          message: `${path}: openSheet "${val}" no coincide con ninguna hoja en top-level "sheets".`,
        });
      }
      break;
    }
    case 'route': {
      const val = typeof raw === 'string' ? raw.trim() : '';
      const check = isSafeRoute(val);
      if (!check.valid) {
        diagnostics.push({
          id: `diag-${diagnostics.length}`,
          path: `${path}.route`,
          severity: 'error',
          code: 'BLOCKED_OR_INVALID_ROUTE',
          message: `${path}.route ("${val}"): ${check.reason}`,
        });
      }
      break;
    }
    case 'link': {
      const val = typeof raw === 'string' ? raw.trim() : '';
      const check = validateSafeHttpsUrl(val);
      if (!check.valid) {
        diagnostics.push({
          id: `diag-${diagnostics.length}`,
          path: `${path}.link`,
          severity: 'error',
          code: 'UNSAFE_OR_INVALID_LINK',
          message: `${path}.link ("${val}"): ${check.reason}`,
        });
      }
      break;
    }
    case 'toggle': {
      const val = typeof raw === 'string' ? raw.trim() : '';
      if (!val || val.startsWith('$')) {
        diagnostics.push({
          id: `diag-${diagnostics.length}`,
          path: `${path}.toggle`,
          severity: 'error',
          code: 'INVALID_TOGGLE_KEY',
          message: `${path}.toggle ("${val}") debe ser un key directo sin "$".`,
        });
      }
      break;
    }
    case 'set': {
      const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : null;
      const key = obj && typeof obj.key === 'string' ? obj.key.trim() : '';
      if (!key || key.startsWith('$')) {
        diagnostics.push({
          id: `diag-${diagnostics.length}`,
          path: `${path}.set`,
          severity: 'error',
          code: 'INVALID_SET_KEY',
          message: `${path}.set.key ("${key}") debe ser un key directo sin "$".`,
        });
      }
      break;
    }
    case 'toggleSetting': {
      const val = typeof raw === 'string' ? raw.trim() : '';
      if (!findSafeSettingEntry(val)) {
        diagnostics.push({
          id: `diag-${diagnostics.length}`,
          path: `${path}.toggleSetting`,
          severity: 'error',
          code: 'UNSAFE_TOGGLE_SETTING',
          message: `${path}.toggleSetting ("${val}") no está en la lista blanca de ajustes seguros de Mochy.`,
        });
      }
      break;
    }
    case 'setSetting': {
      const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : null;
      const key = obj && typeof obj.key === 'string' ? obj.key.trim() : '';
      if (!findSafeSettingEntry(key)) {
        diagnostics.push({
          id: `diag-${diagnostics.length}`,
          path: `${path}.setSetting`,
          severity: 'error',
          code: 'UNSAFE_SET_SETTING',
          message: `${path}.setSetting.key ("${key}") no está en la lista blanca de ajustes seguros de Mochy.`,
        });
      }
      break;
    }
    default:
      break;
  }
}

function checkNumericRange(
  obj: Record<string, unknown>,
  key: string,
  min: number,
  max: number,
  path: string,
  diagnostics: SanitizerDiagnostic[]
) {
  const raw = obj[key];
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return;
  if (raw < min || raw > max) {
    diagnostics.push({
      id: `diag-${diagnostics.length}`,
      path: `${path}.${key}`,
      severity: 'error',
      code: 'NUMBER_OUT_OF_RANGE',
      message: `${path}.${key} (${raw}) está fuera del rango válido de Mochy (${min}..${max}).`,
    });
  }
}

/**
 * Computes maximum container nesting depth starting at 0 for a root block array.
 * e.g. root stack = depth 0 container (returns >= 1), child container inside root stack = depth 1 (returns >= 2).
 */
export function computeManifestContainerDepth(
  blocks: unknown[],
  currentContainerDepth = 0
): number {
  let maxDepth = currentContainerDepth;
  for (const raw of blocks) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
    const obj = raw as Record<string, unknown>;
    const t = typeof obj.type === 'string' ? obj.type.trim() : '';
    if (MOCHY_CONTAINER_TYPES.has(t)) {
      const thisDepth = currentContainerDepth + 1;
      if (thisDepth > maxDepth) maxDepth = thisDepth;
      if (Array.isArray(obj.blocks)) {
        const nested = computeManifestContainerDepth(obj.blocks, thisDepth);
        if (nested > maxDepth) maxDepth = nested;
      }
    }
  }
  return maxDepth;
}

/**
 * Validates & inspects a single manifest block WITHOUT silently mutating/hiding invalid values.
 * `depth` is 0-indexed container nesting (root list items start at 0; container at depth >= 4 is dropped by Android).
 */
export function sanitizeManifestBlock(
  rawBlock: unknown,
  path: string,
  depth: number,
  diagnostics: SanitizerDiagnostic[],
  allowedTypes?: Set<string>,
  context: ModuleContextKind = 'player',
  project?: MochyProject
): Record<string, unknown> | null {
  if (!rawBlock || typeof rawBlock !== 'object' || Array.isArray(rawBlock)) {
    diagnostics.push({
      id: `diag-${diagnostics.length}`,
      path,
      severity: 'error',
      code: 'INVALID_BLOCK_OBJECT',
      message: `${path}: bloque inválido (debe ser un objeto JSON) — omitido en Android.`,
    });
    return null;
  }

  const block = { ...(rawBlock as Record<string, unknown>) };
  const type = typeof block.type === 'string' ? block.type.trim() : '';

  if (!type || !MOCHY_VALID_BLOCK_TYPES.has(type)) {
    diagnostics.push({
      id: `diag-${diagnostics.length}`,
      path,
      severity: 'error',
      code: 'UNKNOWN_BLOCK_TYPE',
      message: `${path}: tipo "${type || 'vacío'}" no existe en Mochy — descartado silenciosamente.`,
    });
    return block;
  }

  if (allowedTypes && !allowedTypes.has(type)) {
    diagnostics.push({
      id: `diag-${diagnostics.length}`,
      path,
      severity: 'error',
      code: 'VIEW_INCOMPATIBLE_BLOCK',
      message: `${path}: bloque "${type}" no es compatible en ${context} y Android lo descarta.`,
    });
  }

  if (type === 'surface') {
    diagnostics.push({
      id: `diag-${diagnostics.length}`,
      path,
      severity: 'error',
      code: 'SIGNED_SURFACE_BLOCK',
      message: `${path}: "surface" es exclusivo de módulos firmados de Mochy y no está permitido en skins ZIP.`,
    });
  }

  const isContainer = MOCHY_CONTAINER_TYPES.has(type);
  if (isContainer && depth >= MOCHY_LIMITS.MAX_GROUP_DEPTH) {
    diagnostics.push({
      id: `diag-${diagnostics.length}`,
      path,
      severity: 'error',
      code: 'MAX_CONTAINER_DEPTH',
      message: `${path}: contenedor "${type}" en nivel ${depth} supera el máximo de Mochy (máx. 4 niveles, 0..3) — Android descarta este grupo.`,
    });
  }

  // Stack strict rules (A1)
  if (type === 'stack') {
    if (block.align !== undefined) {
      const a = String(block.align).trim();
      if (!MOCHY_VALID_STACK_ALIGNS.has(a)) {
        diagnostics.push({
          id: `diag-${diagnostics.length}`,
          path: `${path}.align`,
          severity: 'error',
          code: 'INVALID_STACK_ALIGN',
          message: `${path}.align="${a}" no es válido en Mochy stack (solo center, top, bottom, start, end; "topStart" no existe).`,
        });
      }
    }
    if (block.padding !== undefined) {
      diagnostics.push({
        id: `diag-${diagnostics.length}`,
        path: `${path}.padding`,
        severity: 'error',
        code: 'STACK_PADDING_UNSUPPORTED',
        message: `${path}: Mochy ignora "padding" en bloques "stack". Usa x/y en los hijos dentro de -400..400 dp.`,
      });
    }
    if (block.width !== undefined) {
      diagnostics.push({
        id: `diag-${diagnostics.length}`,
        path: `${path}.width`,
        severity: 'error',
        code: 'STACK_WIDTH_UNSUPPORTED',
        message: `${path}: "stack" en Mochy solo admite blocks, align y height (8–800 dp), no "width".`,
      });
    }
    checkNumericRange(block, 'height', 8, 800, path, diagnostics);
  }

  // No 4-side padding arrays anywhere in Mochy
  if (Array.isArray(block.padding)) {
    diagnostics.push({
      id: `diag-${diagnostics.length}`,
      path: `${path}.padding`,
      severity: 'error',
      code: 'PADDING_ARRAY_UNSUPPORTED',
      message: `${path}.padding no puede ser un array [start,top,end,bottom]; Mochy solo acepta número único (0–80 dp).`,
    });
  } else {
    checkNumericRange(block, 'padding', 0, 80, path, diagnostics);
  }

  // Check `when` condition
  if (typeof block.when === 'string') {
    const norm = normalizeMochyWhen(block.when);
    if (norm.changed) {
      diagnostics.push({
        id: `diag-${diagnostics.length}`,
        path: `${path}.when`,
        severity: 'warning',
        code: 'WHEN_WHITESPACE',
        message: `${path}.when ("${block.when}") tiene espacios alrededor de = o !=; Mochy espera "${norm.value}".`,
        autoFixed: true,
      });
      if (norm.value) block.when = norm.value;
      else delete block.when;
    }
  }

  // Required fields & strict block validation
  if (type === 'image') {
    if (typeof block.image !== 'string' || !block.image.trim()) {
      diagnostics.push({
        id: `diag-${diagnostics.length}`,
        path,
        severity: 'error',
        code: 'MISSING_IMAGE_PATH',
        message: `${path}: bloque "image" sin ruta en "image" — Android lo descarta.`,
      });
    } else if (/\.svg(\?|#|$)/i.test(block.image.trim())) {
      diagnostics.push({
        id: `diag-${diagnostics.length}`,
        path: `${path}.image`,
        severity: 'error',
        code: 'SVG_IN_IMAGE_BLOCK',
        message: `${path}.image ("${block.image}") es .svg; Mochy Android solo admite PNG/WebP/JPG/GIF en "image".`,
      });
    }
    checkNumericRange(block, 'width', 8, 600, path, diagnostics);
    checkNumericRange(block, 'height', 8, 600, path, diagnostics);
    checkNumericRange(block, 'corner', 0, 80, path, diagnostics);
  }

  if (type === 'path') {
    const rawD = typeof block.d === 'string' ? block.d : '';
    const svgParsed = sanitizeSvgPathD(rawD);
    if (svgParsed.hadXmlTags) {
      diagnostics.push({
        id: `diag-${diagnostics.length}`,
        path: `${path}.d`,
        severity: 'error',
        code: 'PATH_XML_TAGS',
        message: `${path}.d contiene etiquetas <svg>/<path>; Mochy solo acepta comandos vectoriales puros (M, L, C, Z...).`,
      });
    }
    if (!svgParsed.isValidVector) {
      diagnostics.push({
        id: `diag-${diagnostics.length}`,
        path,
        severity: 'error',
        code: 'INVALID_PATH_D',
        message: `${path}: bloque "path" sin comandos vectoriales "d" válidos — descartado.`,
      });
    }
    if (rawD.length > MOCHY_LIMITS.MAX_PATH_D_LEN) {
      diagnostics.push({
        id: `diag-${diagnostics.length}`,
        path: `${path}.d`,
        severity: 'error',
        code: 'PATH_D_TOO_LONG',
        message: `${path}.d supera ${MOCHY_LIMITS.MAX_PATH_D_LEN} caracteres (${rawD.length}).`,
      });
    }
  }

  if (type === 'text' && typeof block.text === 'string' && block.text.length > MOCHY_LIMITS.MAX_TEXT_LEN) {
    diagnostics.push({
      id: `diag-${diagnostics.length}`,
      path: `${path}.text`,
      severity: 'error',
      code: 'TEXT_TOO_LONG',
      message: `${path}.text supera el máximo de ${MOCHY_LIMITS.MAX_TEXT_LEN} caracteres.`,
    });
  }

  if (type === 'button') {
    if (!hasValidManifestCaller(block)) {
      diagnostics.push({
        id: `diag-${diagnostics.length}`,
        path,
        severity: 'error',
        code: 'BUTTON_MISSING_CALLER',
        message: `${path}: bloque "button" sin caller válido (action, sheet, openSheet, route, etc.).`,
      });
    } else {
      validateManifestCallerObject(block, path, context, diagnostics, project);
    }
    checkNumericRange(block, 'size', 24, 96, path, diagnostics);
  } else if (type === 'box' && hasValidManifestCaller(block)) {
    validateManifestCallerObject(block, path, context, diagnostics, project);
  }

  if (type === 'shader') {
    if (typeof block.shader !== 'string' || !block.shader.trim()) {
      diagnostics.push({
        id: `diag-${diagnostics.length}`,
        path,
        severity: 'error',
        code: 'MISSING_SHADER_PATH',
        message: `${path}: bloque "shader" sin archivo .agsl.`,
      });
    }
  }

  // Color tokens check on common color fields
  for (const ck of ['color', 'fill', 'strokeColor', 'track', 'artistColor', 'active', 'sung', 'icon', 'tint']) {
    const val = block[ck];
    if (typeof val === 'string' && val.trim() && !isValidColorOrToken(val)) {
      diagnostics.push({
        id: `diag-${diagnostics.length}`,
        path: `${path}.${ck}`,
        severity: 'error',
        code: 'INVALID_COLOR_VALUE',
        message: `${path}.${ck}="${val}" no es hex válido (#RRGGBB / #AARRGGBB), token de Mochy ni $setting.`,
      });
    }
  }

  // Range validations (no silent clamping)
  const cornerMax =
    type === 'cover' || type === 'bottomBar' || type === 'image' ? 80 : type === 'queue' ? 36 : 300;
  if (type !== 'cover' && type !== 'image') {
    checkNumericRange(block, 'corner', 0, cornerMax, path, diagnostics);
  } else if (type === 'cover') {
    checkNumericRange(block, 'corner', 0, 80, path, diagnostics);
    checkNumericRange(block, 'width', 16, 600, path, diagnostics);
    checkNumericRange(block, 'height', 16, 800, path, diagnostics);
    checkNumericRange(block, 'spinSpeed', 0.1, 4, path, diagnostics);
  }

  checkNumericRange(block, 'gap', 0, type === 'bottomBar' || type === 'queue' ? 40 : 80, path, diagnostics);
  checkNumericRange(block, 'spacing', -0.1, 1, path, diagnostics);
  if (block.stroke !== undefined && block.stroke !== 0) {
    checkNumericRange(block, 'stroke', 0.5, type === 'shape' || type === 'path' ? 40 : 20, path, diagnostics);
  }
  checkNumericRange(block, 'opacity', 0, 1, path, diagnostics);
  checkNumericRange(block, 'scale', 0, 5, path, diagnostics);
  checkNumericRange(block, 'rotate', -180, 180, path, diagnostics);
  checkNumericRange(block, 'x', -MOCHY_LIMITS.MAX_ROOT_OFFSET, MOCHY_LIMITS.MAX_ROOT_OFFSET, path, diagnostics);
  checkNumericRange(block, 'y', -MOCHY_LIMITS.MAX_ROOT_OFFSET, MOCHY_LIMITS.MAX_ROOT_OFFSET, path, diagnostics);

  if (typeof block.blur === 'number') {
    const blurMax = type === 'lyrics' ? 20 : 60;
    checkNumericRange(block, 'blur', 0, blurMax, path, diagnostics);
  }
  if (type === 'blur') {
    checkNumericRange(block, 'radius', 0, 60, path, diagnostics);
  }
  if (type === 'lyrics') {
    const lStyle = typeof block.style === 'string' ? block.style.trim() : 'expressive';
    if (lStyle === 'mochy') checkNumericRange(block, 'height', 40, 1200, path, diagnostics);
    else if (lStyle === 'flow') checkNumericRange(block, 'height', 16, 800, path, diagnostics);
    else checkNumericRange(block, 'height', 60, 800, path, diagnostics);
    checkNumericRange(block, 'pastBlur', 0, 20, path, diagnostics);
    checkNumericRange(block, 'nextBlur', 0, 20, path, diagnostics);
  }
  if (type === 'visualizer') {
    checkNumericRange(block, 'height', 16, 400, path, diagnostics);
    checkNumericRange(block, 'count', 4, 40, path, diagnostics);
    checkNumericRange(block, 'fill', 0.1, 1, path, diagnostics);
  }
  if (type === 'queue') {
    const qStyle = typeof block.style === 'string' ? block.style.trim() : 'preview';
    checkNumericRange(block, 'height', qStyle === 'mochy' ? 40 : 60, qStyle === 'mochy' ? 1200 : 600, path, diagnostics);
    checkNumericRange(block, 'limit', 1, 20, path, diagnostics);
    checkNumericRange(block, 'coverSize', 24, 72, path, diagnostics);
    if (typeof block.empty === 'string' && block.empty.length > 80) {
      diagnostics.push({
        id: `diag-${diagnostics.length}`,
        path: `${path}.empty`,
        severity: 'error',
        code: 'QUEUE_EMPTY_TOO_LONG',
        message: `${path}.empty supera 80 caracteres (${block.empty.length}).`,
      });
    }
  }
  if (type === 'bottomBar') {
    checkNumericRange(block, 'height', 36, 160, path, diagnostics);
  }
  if (type === 'scroll') {
    checkNumericRange(block, 'height', 40, 1200, path, diagnostics);
  }
  if (type === 'controls') {
    checkNumericRange(block, 'size', 28, 96, path, diagnostics);
  } else if (
    type === 'text' ||
    type === 'title' ||
    type === 'artist' ||
    type === 'album' ||
    type === 'time' ||
    type === 'queue'
  ) {
    checkNumericRange(block, 'size', 8, 72, path, diagnostics);
  }

  if (block.states && typeof block.states === 'object' && !Array.isArray(block.states)) {
    const stateCount = Object.keys(block.states as Record<string, unknown>).length;
    if (stateCount > MOCHY_LIMITS.MAX_STATES_PER_BLOCK) {
      diagnostics.push({
        id: `diag-${diagnostics.length}`,
        path: `${path}.states`,
        severity: 'error',
        code: 'TOO_MANY_STATES',
        message: `${path}.states tiene ${stateCount} condiciones (máximo ${MOCHY_LIMITS.MAX_STATES_PER_BLOCK}).`,
      });
    }
  }

  if (Array.isArray(block.animate) && block.animate.length > MOCHY_LIMITS.MAX_ANIMATE_LOOPS) {
    diagnostics.push({
      id: `diag-${diagnostics.length}`,
      path: `${path}.animate`,
      severity: 'error',
      code: 'TOO_MANY_ANIMATE_LOOPS',
      message: `${path}.animate tiene ${block.animate.length} bucles (máximo ${MOCHY_LIMITS.MAX_ANIMATE_LOOPS}).`,
    });
  }

  if (isContainer && Array.isArray(block.blocks)) {
    const rawChildren = block.blocks;
    if (rawChildren.length > MOCHY_LIMITS.MAX_BLOCKS_PER_LIST) {
      diagnostics.push({
        id: `diag-${diagnostics.length}`,
        path: `${path}.blocks`,
        severity: 'error',
        code: 'TOO_MANY_BLOCKS',
        message: `${path}.blocks tiene ${rawChildren.length} bloques (límite estricto: ${MOCHY_LIMITS.MAX_BLOCKS_PER_LIST}).`,
      });
    }
    const cleanChildren: Record<string, unknown>[] = [];
    const isHorizontalScroll = type === 'scroll' && block.direction === 'row';
    rawChildren.forEach((child, idx) => {
      const sanitized = sanitizeManifestBlock(
        child,
        `${path}.blocks[${idx}]`,
        depth + 1,
        diagnostics,
        allowedTypes,
        context,
        project
      );
      if (sanitized) {
        if (isHorizontalScroll && typeof sanitized.type === 'string' && WIDTHLESS_BLOCK_TYPES.has(sanitized.type as LayerType)) {
          diagnostics.push({
            id: `diag-${diagnostics.length}`,
            path: `${path}.blocks[${idx}]`,
            severity: 'error',
            code: 'SCROLL_ROW_WIDTHLESS_CHILD',
            message: `${path}.blocks[${idx}] ("${sanitized.type}") en un scroll horizontal debe ir envuelto en un "box" con width.`,
          });
        }
        cleanChildren.push(sanitized);
      }
    });
    block.blocks = cleanChildren;
  }

  return block;
}

export function sanitizeBlockArray(
  rawList: unknown,
  path: string,
  depth: number,
  diagnostics: SanitizerDiagnostic[],
  allowedTypes?: Set<string>,
  context: ModuleContextKind = 'player',
  project?: MochyProject
): Record<string, unknown>[] {
  if (!Array.isArray(rawList)) return [];
  if (rawList.length > MOCHY_LIMITS.MAX_BLOCKS_PER_LIST) {
    diagnostics.push({
      id: `diag-${diagnostics.length}`,
      path,
      severity: 'error',
      code: 'TOO_MANY_BLOCKS',
      message: `${path} tiene ${rawList.length} bloques; el máximo de Mochy es ${MOCHY_LIMITS.MAX_BLOCKS_PER_LIST}.`,
    });
  }
  const out: Record<string, unknown>[] = [];
  rawList.forEach((blk, idx) => {
    const clean = sanitizeManifestBlock(
      blk,
      `${path}[${idx}]`,
      depth,
      diagnostics,
      allowedTypes,
      context,
      project
    );
    if (clean) out.push(clean);
  });
  return out;
}

/**
 * Full root manifest.json sanitizer & validator matching Android SkinPlayerParser rules.
 * Never silently truncates invalid arrays or strips invalid callers — reports explicit errors.
 */
export function sanitizeMochyManifest(
  rawManifest: Record<string, unknown>,
  project?: MochyProject
): { manifest: Record<string, unknown>; diagnostics: SanitizerDiagnostic[] } {
  const diagnostics: SanitizerDiagnostic[] = [];
  const manifest: Record<string, unknown> = structuredClone(rawManifest);

  // Check forbidden PWA keys
  for (const k of Object.keys(manifest)) {
    if (BLOCKED_PWA_KEYS.has(k)) {
      diagnostics.push({
        id: `diag-${diagnostics.length}`,
        path: k,
        severity: 'error',
        code: 'FORBIDDEN_PWA_KEY',
        message: `La clave web/PWA "${k}" no pertenece a Mochy manifest.json y está prohibida.`,
      });
    }
  }

  // 1. Glass & Look consistency
  const glassObj =
    manifest.glass && typeof manifest.glass === 'object' && !Array.isArray(manifest.glass)
      ? (manifest.glass as Record<string, unknown>)
      : null;
  const hasValidGlassShader =
    glassObj !== null &&
    typeof glassObj.shader === 'string' &&
    glassObj.shader.trim().length > 0;

  if (manifest.look && typeof manifest.look === 'object' && !Array.isArray(manifest.look)) {
    const look = manifest.look as Record<string, unknown>;
    if (!hasValidGlassShader && look.bottomBar === 'MODULE') {
      diagnostics.push({
        id: `diag-${diagnostics.length}`,
        path: 'look.bottomBar',
        severity: 'warning',
        code: 'BOTTOM_BAR_MODULE_NO_GLASS',
        message: 'look.bottomBar es "MODULE" sin "glass.shader"; Android usará "FROSTED".',
      });
    }
    const lookErrs = validateLookObject(look);
    for (const msg of lookErrs) {
      diagnostics.push({
        id: `diag-${diagnostics.length}`,
        path: 'look',
        severity: 'error',
        code: 'INVALID_LOOK_VALUE',
        message: msg,
      });
    }
  }

  if (hasValidGlassShader && glassObj) {
    checkNumericRange(glassObj, 'blur', 0, 40, 'glass', diagnostics);
    checkNumericRange(glassObj, 'margin', 0, 64, 'glass', diagnostics);
    if (glassObj.uniforms && typeof glassObj.uniforms === 'object' && !Array.isArray(glassObj.uniforms)) {
      const uCount = Object.keys(glassObj.uniforms as Record<string, unknown>).length;
      if (uCount > MOCHY_LIMITS.MAX_SHADER_UNIFORMS) {
        diagnostics.push({
          id: `diag-${diagnostics.length}`,
          path: 'glass.uniforms',
          severity: 'error',
          code: 'TOO_MANY_SHADER_UNIFORMS',
          message: `glass.uniforms tiene ${uCount} parámetros (máximo ${MOCHY_LIMITS.MAX_SHADER_UNIFORMS}).`,
        });
      }
    }
  }

  // 2. Top-level actions (max 12)
  if (Array.isArray(manifest.actions)) {
    if (manifest.actions.length > MOCHY_LIMITS.MAX_ACTIONS) {
      diagnostics.push({
        id: `diag-${diagnostics.length}`,
        path: 'actions',
        severity: 'error',
        code: 'TOO_MANY_ACTIONS',
        message: `actions tiene ${manifest.actions.length} filas; Mochy permite máximo ${MOCHY_LIMITS.MAX_ACTIONS}.`,
      });
    }
    manifest.actions = manifest.actions.map((item, i) => {
      if (!item || typeof item !== 'object') return item;
      const copy = { ...(item as Record<string, unknown>) };
      const title = typeof copy.title === 'string' ? copy.title : '';
      if (!title.trim()) {
        diagnostics.push({
          id: `diag-${diagnostics.length}`,
          path: `actions[${i}].title`,
          severity: 'error',
          code: 'EMPTY_ACTION_TITLE',
          message: `actions[${i}] requiere un título.`,
        });
      } else if (title.length > MOCHY_LIMITS.MAX_ACTION_TITLE_LEN) {
        diagnostics.push({
          id: `diag-${diagnostics.length}`,
          path: `actions[${i}].title`,
          severity: 'error',
          code: 'ACTION_TITLE_TOO_LONG',
          message: `actions[${i}].title supera ${MOCHY_LIMITS.MAX_ACTION_TITLE_LEN} caracteres (${title.length}).`,
        });
      }
      if (!hasValidManifestCaller(copy)) {
        diagnostics.push({
          id: `diag-${diagnostics.length}`,
          path: `actions[${i}]`,
          severity: 'error',
          code: 'ACTION_MISSING_CALLER',
          message: `actions[${i}] no tiene un caller válido.`,
        });
      } else {
        validateManifestCallerObject(copy, `actions[${i}]`, 'actions', diagnostics, project);
      }
      if (typeof copy.when === 'string') {
        const norm = normalizeMochyWhen(copy.when);
        if (norm.changed) {
          diagnostics.push({
            id: `diag-${diagnostics.length}`,
            path: `actions[${i}].when`,
            severity: 'warning',
            code: 'WHEN_WHITESPACE',
            message: `actions[${i}].when normalizado a "${norm.value}".`,
            autoFixed: true,
          });
          if (norm.value) copy.when = norm.value;
          else delete copy.when;
        }
      }
      return copy;
    });
  }

  // 3. Top-level mini player (A2)
  if (manifest.mini !== undefined) {
    if (!manifest.mini || typeof manifest.mini !== 'object' || Array.isArray(manifest.mini)) {
      diagnostics.push({
        id: `diag-${diagnostics.length}`,
        path: 'mini',
        severity: 'error',
        code: 'INVALID_MINI_OBJECT',
        message: '"mini" debe ser un objeto con "blocks".',
      });
    } else {
      const mini = manifest.mini as Record<string, unknown>;
      for (const badKey of ['style', 'corner', 'glass', 'fill', 'artwork', 'next', 'borderColor']) {
        if (mini[badKey] !== undefined) {
          diagnostics.push({
            id: `diag-${diagnostics.length}`,
            path: `mini.${badKey}`,
            severity: 'error',
            code: 'INVALID_MINI_FIELD',
            message: `mini.${badKey} no existe en Mochy; "mini" admite blocks, background, padding (0–32), height (44–72), side (8–40), align (start|center|end), scale, keyframes, styles, states, on.`,
          });
        }
      }
      checkNumericRange(mini, 'padding', 0, 32, 'mini', diagnostics);
      checkNumericRange(mini, 'height', 44, 72, 'mini', diagnostics);
      checkNumericRange(mini, 'side', 8, 40, 'mini', diagnostics);
      if (mini.align !== undefined && !['start', 'center', 'end'].includes(String(mini.align))) {
        diagnostics.push({
          id: `diag-${diagnostics.length}`,
          path: 'mini.align',
          severity: 'error',
          code: 'INVALID_MINI_ALIGN',
          message: `mini.align="${mini.align}" debe ser start, center o end.`,
        });
      }
      if (!Array.isArray(mini.blocks) || mini.blocks.length === 0) {
        diagnostics.push({
          id: `diag-${diagnostics.length}`,
          path: 'mini.blocks',
          severity: 'error',
          code: 'MINI_EMPTY_BLOCKS',
          message: '"mini.blocks" es obligatorio y debe contener al menos 1 bloque.',
        });
      } else {
        mini.blocks = sanitizeBlockArray(
          mini.blocks,
          'mini.blocks',
          0,
          diagnostics,
          undefined,
          'mini',
          project
        );
      }
    }
  }

  // 4. Bar config (A9)
  if (manifest.bar && typeof manifest.bar === 'object' && !Array.isArray(manifest.bar)) {
    const bar = manifest.bar as Record<string, unknown>;
    checkNumericRange(bar, 'height', 40, 72, 'bar', diagnostics);
    checkNumericRange(bar, 'side', 0, 48, 'bar', diagnostics);
    checkNumericRange(bar, 'corner', 0, 40, 'bar', diagnostics);
    checkNumericRange(bar, 'iconSize', 14, 40, 'bar', diagnostics);
    if (Array.isArray(bar.tabs)) {
      if (bar.tabs.length > MOCHY_LIMITS.MAX_BAR_TABS) {
        diagnostics.push({
          id: `diag-${diagnostics.length}`,
          path: 'bar.tabs',
          severity: 'error',
          code: 'TOO_MANY_BAR_TABS',
          message: `bar.tabs tiene ${bar.tabs.length} pestañas (máximo Mochy: ${MOCHY_LIMITS.MAX_BAR_TABS}).`,
        });
      }
      const seenDest = new Map<string, number>();
      let hasSettingsTab = false;
      bar.tabs.forEach((tab, idx) => {
        const dest = resolveBarTabCanonicalRoute(tab);
        if (dest === 'mochy_settings') hasSettingsTab = true;
        const firstIdx = seenDest.get(dest);
        if (firstIdx !== undefined) {
          diagnostics.push({
            id: `diag-${diagnostics.length}`,
            path: `bar.tabs[${idx}]`,
            severity: 'error',
            code: 'BAR_DUPLICATE_TAB_DESTINATION',
            message: `bar.tabs[${idx}] repite el destino "${dest}" de bar.tabs[${firstIdx}]; Mochy descarta pestañas duplicadas en silencio.`,
          });
        } else {
          seenDest.set(dest, idx);
        }
        if (tab && typeof tab === 'object') {
          const tObj = tab as Record<string, unknown>;
          if (typeof tObj.label === 'string' && tObj.label.length > MOCHY_LIMITS.MAX_BAR_LABEL_LEN) {
            diagnostics.push({
              id: `diag-${diagnostics.length}`,
              path: `bar.tabs[${idx}].label`,
              severity: 'error',
              code: 'BAR_LABEL_TOO_LONG',
              message: `bar.tabs[${idx}].label supera ${MOCHY_LIMITS.MAX_BAR_LABEL_LEN} caracteres.`,
            });
          }
          if (typeof tObj.route === 'string' && tObj.route.trim()) {
            const check = isSafeRoute(tObj.route);
            if (!check.valid) {
              diagnostics.push({
                id: `diag-${diagnostics.length}`,
                path: `bar.tabs[${idx}].route`,
                severity: 'error',
                code: 'BLOCKED_OR_INVALID_ROUTE',
                message: `bar.tabs[${idx}].route ("${tObj.route}"): ${check.reason}`,
              });
            }
          }
        }
      });
      if (!hasSettingsTab && bar.tabs.length > 0) {
        diagnostics.push({
          id: `diag-${diagnostics.length}`,
          path: 'bar.tabs',
          severity: 'warning',
          code: 'BAR_MISSING_SETTINGS_TAB',
          message:
            'La barra de navegación no incluye una pestaña "settings"; Mochy añade o reserva acceso a Ajustes automáticamente.',
        });
      }
    }
  }

  // 4B. Floating pill ranges
  if (manifest.floating && typeof manifest.floating === 'object' && !Array.isArray(manifest.floating)) {
    const fl = manifest.floating as Record<string, unknown>;
    checkNumericRange(fl, 'corner', 0, 36, 'floating', diagnostics);
    checkNumericRange(fl, 'coverCorner', 0, 32, 'floating', diagnostics);
    checkNumericRange(fl, 'opacity', 0.45, 1, 'floating', diagnostics);
    checkNumericRange(fl, 'blur', 0, 40, 'floating', diagnostics);
    checkNumericRange(fl, 'fontSize', 11, 20, 'floating', diagnostics);
    checkNumericRange(fl, 'widthScale', 0.8, 1.35, 'floating', diagnostics);
    if (fl.border !== undefined) {
      const bVal = Number(fl.border);
      if (Number.isFinite(bVal) && (bVal < 0 || (bVal > 0 && bVal < 0.5) || bVal > 4)) {
        diagnostics.push({
          id: `diag-${diagnostics.length}`,
          path: 'floating.border',
          severity: 'error',
          code: 'NUMBER_OUT_OF_RANGE',
          message: `floating.border = ${bVal} debe ser 0 o estar entre 0.5 y 4 dp.`,
        });
      }
    }
  }

  // 5. Native `sheet` styling (A7)
  if (manifest.sheet && typeof manifest.sheet === 'object' && !Array.isArray(manifest.sheet)) {
    const sh = manifest.sheet as Record<string, unknown>;
    if (typeof sh.surface === 'string' && /^#[0-9a-fA-F]{8}$/.test(sh.surface.trim())) {
      const alpha = parseInt(sh.surface.trim().slice(1, 3), 16);
      if (alpha < 0xdc) {
        diagnostics.push({
          id: `diag-${diagnostics.length}`,
          path: 'sheet.surface',
          severity: 'warning',
          code: 'SHEET_SURFACE_ALPHA_LOW',
          message: `sheet.surface (${sh.surface}) tiene alfa < 0xDC (86%); Mochy lo eleva automáticamente a mínimo #DC... para legibilidad.`,
        });
      }
    }
    checkNumericRange(sh, 'corner', 0, 48, 'sheet', diagnostics);
    checkNumericRange(sh, 'rowCorner', 0, 32, 'sheet', diagnostics);
    checkNumericRange(sh, 'dim', 0.2, 0.85, 'sheet', diagnostics);
    checkNumericRange(sh, 'glass', 0, 48, 'sheet', diagnostics);
    checkNumericRange(sh, 'stroke', 0, 4, 'sheet', diagnostics);
  }

  // 6. Player blocks, menu, menuStyle, lyricsPage, queuePage
  if (manifest.player && typeof manifest.player === 'object' && !Array.isArray(manifest.player)) {
    const player = manifest.player as Record<string, unknown>;
    if (player.miniPlayer !== undefined) {
      diagnostics.push({
        id: `diag-${diagnostics.length}`,
        path: 'player.miniPlayer',
        severity: 'error',
        code: 'LEGACY_MINI_PLAYER_FIELD',
        message: 'player.miniPlayer NO existe en Mochy Music. El mini player debe exportarse en la clave raíz "mini".',
      });
    }
    checkNumericRange(
      player,
      'designWidth',
      MOCHY_LIMITS.DESIGN_WIDTH_MIN,
      MOCHY_LIMITS.DESIGN_WIDTH_MAX,
      'player',
      diagnostics
    );
    checkNumericRange(player, 'dim', 0, 0.9, 'player', diagnostics);
    checkNumericRange(player, 'padding', 0, 64, 'player', diagnostics);

    if (Array.isArray(player.background)) {
      if (player.background.length > MOCHY_LIMITS.MAX_BG_LAYERS) {
        diagnostics.push({
          id: `diag-${diagnostics.length}`,
          path: 'player.background',
          severity: 'error',
          code: 'TOO_MANY_BGS',
          message: `player.background tiene ${player.background.length} capas (máximo Mochy: ${MOCHY_LIMITS.MAX_BG_LAYERS}).`,
        });
      }
      player.background.forEach((bg, idx) => {
        if (!bg || typeof bg !== 'object') return;
        const b = bg as Record<string, unknown>;
        if (b.type === 'coverBlur') {
          checkNumericRange(b, 'blur', 0, 80, `player.background[${idx}]`, diagnostics);
          checkNumericRange(b, 'dim', 0, 0.9, `player.background[${idx}]`, diagnostics);
        } else if (b.type === 'image') {
          checkNumericRange(b, 'blur', 0, 60, `player.background[${idx}]`, diagnostics);
        }
      });
    } else if (player.background && typeof player.background === 'object') {
      const b = player.background as Record<string, unknown>;
      if (b.type === 'coverBlur') {
        checkNumericRange(b, 'blur', 0, 80, 'player.background', diagnostics);
        checkNumericRange(b, 'dim', 0, 0.9, 'player.background', diagnostics);
      } else if (b.type === 'image') {
        checkNumericRange(b, 'blur', 0, 60, 'player.background', diagnostics);
      }
    }

    if (player.menuStyle && typeof player.menuStyle === 'object' && !Array.isArray(player.menuStyle)) {
      const ms = player.menuStyle as Record<string, unknown>;
      const layout = String(ms.layout || 'stack');
      const mlSpec = (limitsDoc.menuLayouts as Record<string, { usesFields?: string[] }>)[layout];
      if (!mlSpec) {
        diagnostics.push({
          id: `diag-${diagnostics.length}`,
          path: 'player.menuStyle.layout',
          severity: 'error',
          code: 'INVALID_MENU_LAYOUT',
          message: `player.menuStyle.layout="${layout}" inválido (solo stack, pill, card, grid).`,
        });
      } else {
        const allowed = new Set<string>([
          'layout',
          ...(limitsDoc.menuLayouts.allLayouts || []),
          ...(mlSpec.usesFields || []).map((f) => f.split('(')[0].trim()),
        ]);
        for (const mk of Object.keys(ms)) {
          if (!allowed.has(mk)) {
            diagnostics.push({
              id: `diag-${diagnostics.length}`,
              path: `player.menuStyle.${mk}`,
              severity: 'warning',
              code: 'MENU_FIELD_UNUSED_FOR_LAYOUT',
              message: `El layout "${layout}" no usa "${mk}" en Mochy Android.`,
            });
          }
        }
      }
      checkNumericRange(ms, 'columns', 2, 3, 'player.menuStyle', diagnostics);
      checkNumericRange(ms, 'dim', 0, 0.92, 'player.menuStyle', diagnostics);
      checkNumericRange(ms, 'backdropBlur', 0, 60, 'player.menuStyle', diagnostics);
      checkNumericRange(ms, 'glass', 0, 60, 'player.menuStyle', diagnostics);
      checkNumericRange(ms, 'corner', 0, 60, 'player.menuStyle', diagnostics);
      checkNumericRange(ms, 'size', 28, 64, 'player.menuStyle', diagnostics);
      checkNumericRange(ms, 'gap', 4, 28, 'player.menuStyle', diagnostics);
      if (ms.stroke !== undefined) {
        const sv = Number(ms.stroke);
        if (Number.isFinite(sv) && sv > 0 && (sv < 0.5 || sv > 6)) {
          diagnostics.push({
            id: `diag-${diagnostics.length}`,
            path: 'player.menuStyle.stroke',
            severity: 'error',
            code: 'NUMBER_OUT_OF_RANGE',
            message: `player.menuStyle.stroke = ${sv} fuera de rango (0.5..6 dp).`,
          });
        }
      }
    }

    if (player.keyframes && typeof player.keyframes === 'object' && !Array.isArray(player.keyframes)) {
      const kfEntries = Object.entries(player.keyframes as Record<string, unknown>);
      if (kfEntries.length > MOCHY_LIMITS.MAX_KEYFRAME_SETS) {
        diagnostics.push({
          id: `diag-${diagnostics.length}`,
          path: 'player.keyframes',
          severity: 'error',
          code: 'TOO_MANY_KEYFRAMES',
          message: `player.keyframes tiene ${kfEntries.length} conjuntos (máximo Mochy: ${MOCHY_LIMITS.MAX_KEYFRAME_SETS}).`,
        });
      }
      for (const [kName, kDef] of kfEntries) {
        if (kDef && typeof kDef === 'object' && !Array.isArray(kDef)) {
          const stopCount = Object.keys(kDef as Record<string, unknown>).length;
          if (stopCount > MOCHY_LIMITS.MAX_FRAMES_PER_SET) {
            diagnostics.push({
              id: `diag-${diagnostics.length}`,
              path: `player.keyframes.${kName}`,
              severity: 'error',
              code: 'TOO_MANY_KEYFRAME_STOPS',
              message: `Keyframe "${kName}" tiene ${stopCount} pasos (máximo: ${MOCHY_LIMITS.MAX_FRAMES_PER_SET}).`,
            });
          }
        }
      }
    }

    if (Array.isArray(player.menu)) {
      if (player.menu.length > MOCHY_LIMITS.MAX_MENU_ITEMS) {
        diagnostics.push({
          id: `diag-${diagnostics.length}`,
          path: 'player.menu',
          severity: 'error',
          code: 'TOO_MANY_MENU_ITEMS',
          message: `player.menu tiene ${player.menu.length} ítems (máximo Mochy: ${MOCHY_LIMITS.MAX_MENU_ITEMS}).`,
        });
      }
      player.menu = player.menu.map((m, i) => {
        if (!m || typeof m !== 'object') return m;
        const copy = { ...(m as Record<string, unknown>) };
        const title = typeof copy.title === 'string' ? copy.title : '';
        if (!title.trim()) {
          diagnostics.push({
            id: `diag-${diagnostics.length}`,
            path: `player.menu[${i}].title`,
            severity: 'error',
            code: 'EMPTY_MENU_TITLE',
            message: `player.menu[${i}] requiere título.`,
          });
        } else if (title.length > MOCHY_LIMITS.MAX_MENU_TITLE_LEN) {
          diagnostics.push({
            id: `diag-${diagnostics.length}`,
            path: `player.menu[${i}].title`,
            severity: 'error',
            code: 'MENU_TITLE_TOO_LONG',
            message: `player.menu[${i}].title supera ${MOCHY_LIMITS.MAX_MENU_TITLE_LEN} caracteres.`,
          });
        }
        if (copy.accent !== undefined) {
          if (typeof copy.accent !== 'string' || !isValidColorOrToken(copy.accent)) {
            diagnostics.push({
              id: `diag-${diagnostics.length}`,
              path: `player.menu[${i}].accent`,
              severity: 'error',
              code: 'INVALID_MENU_ACCENT_TYPE',
              message: `player.menu[${i}].accent debe ser un string ("accent", "ink" o #RRGGBB/#AARRGGBB), nunca booleano.`,
            });
          }
        }
        if (!hasValidManifestCaller(copy)) {
          diagnostics.push({
            id: `diag-${diagnostics.length}`,
            path: `player.menu[${i}]`,
            severity: 'error',
            code: 'MENU_MISSING_CALLER',
            message: `player.menu[${i}] ("${title || 'sin nombre'}") no tiene caller válido; Android lo oculta.`,
          });
        } else {
          validateManifestCallerObject(copy, `player.menu[${i}]`, 'menu', diagnostics, project);
        }
        if (typeof copy.when === 'string') {
          const norm = normalizeMochyWhen(copy.when);
          if (norm.changed) {
            diagnostics.push({
              id: `diag-${diagnostics.length}`,
              path: `player.menu[${i}].when`,
              severity: 'warning',
              code: 'WHEN_WHITESPACE',
              message: `player.menu[${i}].when normalizado a "${norm.value}".`,
              autoFixed: true,
            });
            if (norm.value) copy.when = norm.value;
            else delete copy.when;
          }
        }
        return copy;
      });
    }

    if (Array.isArray(player.blocks)) {
      player.blocks = sanitizeBlockArray(
        player.blocks,
        'player.blocks',
        0,
        diagnostics,
        undefined,
        'player',
        project
      );
    }

    if (player.lyricsPage && typeof player.lyricsPage === 'object' && !Array.isArray(player.lyricsPage)) {
      const lp = player.lyricsPage as Record<string, unknown>;
      if (
        lp.menu !== undefined ||
        lp.header !== undefined ||
        lp.menuStyle !== undefined ||
        lp.menuButton !== undefined
      ) {
        diagnostics.push({
          id: `diag-${diagnostics.length}`,
          path: 'player.lyricsPage',
          severity: 'error',
          code: 'LYRICS_PAGE_FORBIDDEN_FIELDS',
          message: 'player.lyricsPage no admite "menu", "menuStyle", "menuButton" ni "header".',
        });
      }
      if (Array.isArray(lp.blocks)) {
        lp.blocks = sanitizeBlockArray(
          lp.blocks,
          'player.lyricsPage.blocks',
          0,
          diagnostics,
          LYRICS_PAGE_MANIFEST_TYPES,
          'lyricsPage',
          project
        );
      }
    }

    if (player.queuePage && typeof player.queuePage === 'object' && !Array.isArray(player.queuePage)) {
      const qp = player.queuePage as Record<string, unknown>;
      if (
        qp.menu !== undefined ||
        qp.header !== undefined ||
        qp.menuStyle !== undefined ||
        qp.menuButton !== undefined
      ) {
        diagnostics.push({
          id: `diag-${diagnostics.length}`,
          path: 'player.queuePage',
          severity: 'error',
          code: 'QUEUE_PAGE_FORBIDDEN_FIELDS',
          message: 'player.queuePage no admite "menu", "menuStyle", "menuButton" ni "header".',
        });
      }
      if (Array.isArray(qp.blocks)) {
        qp.blocks = sanitizeBlockArray(
          qp.blocks,
          'player.queuePage.blocks',
          0,
          diagnostics,
          QUEUE_PAGE_MANIFEST_TYPES,
          'queuePage',
          project
        );
      }
    }
  }

  // 7. Custom sheets (max 12)
  if (manifest.sheets && typeof manifest.sheets === 'object' && !Array.isArray(manifest.sheets)) {
    const rawSheets = manifest.sheets as Record<string, unknown>;
    const entries = Object.entries(rawSheets);
    if (entries.length > MOCHY_LIMITS.MAX_SHEETS) {
      diagnostics.push({
        id: `diag-${diagnostics.length}`,
        path: 'sheets',
        severity: 'error',
        code: 'TOO_MANY_SHEETS',
        message: `sheets tiene ${entries.length} hojas; Mochy permite máximo ${MOCHY_LIMITS.MAX_SHEETS}.`,
      });
    }
    const cleanSheets: Record<string, unknown> = {};
    for (const [k, v] of entries) {
      if (!/^[a-z0-9_-]{1,40}$/.test(k)) {
        diagnostics.push({
          id: `diag-${diagnostics.length}`,
          path: `sheets.${k}`,
          severity: 'error',
          code: 'INVALID_SHEET_ID',
          message: `ID de hoja "${k}" inválido; usa solo a-z, 0-9, "-" y "_" (máx. 40 caracteres).`,
        });
      }
      if (v && typeof v === 'object' && !Array.isArray(v)) {
        const sh = { ...(v as Record<string, unknown>) };
        if (sh.menu !== undefined || sh.header !== undefined) {
          diagnostics.push({
            id: `diag-${diagnostics.length}`,
            path: `sheets.${k}`,
            severity: 'error',
            code: 'SHEET_FORBIDDEN_FIELDS',
            message: `sheets.${k} no admite "menu" ni "header".`,
          });
        }
        checkNumericRange(sh, 'height', 0.2, 1, `sheets.${k}`, diagnostics);
        checkNumericRange(sh, 'corner', 0, 60, `sheets.${k}`, diagnostics);
        checkNumericRange(sh, 'veil', 0, 0.9, `sheets.${k}`, diagnostics);
        checkNumericRange(sh, 'padding', 0, 64, `sheets.${k}`, diagnostics);
        checkNumericRange(sh, 'dim', 0, 0.9, `sheets.${k}`, diagnostics);
        if (Array.isArray(sh.blocks)) {
          sh.blocks = sanitizeBlockArray(
            sh.blocks,
            `sheets.${k}.blocks`,
            0,
            diagnostics,
            undefined,
            'sheet',
            project
          );
        }
        cleanSheets[k] = sh;
      }
    }
    manifest.sheets = cleanSheets;
  }

  return { manifest, diagnostics };
}

/**
 * Validates any compiled or manually edited manifest.json object cleanly into ValidationIssue[].
 */
export function validateCompiledManifestObject(
  manifest: Record<string, unknown>,
  project?: MochyProject
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (typeof manifest.id !== 'string' || !manifest.id.trim()) {
    issues.push({ severity: 'error', code: 'MISSING_ID', message: 'El manifest requiere un "id" estable.' });
  }
  if (typeof manifest.name !== 'string' || !manifest.name.trim()) {
    issues.push({ severity: 'error', code: 'MISSING_NAME', message: 'El manifest requiere un "name".' });
  }
  if (typeof manifest.version !== 'string' || !manifest.version.trim()) {
    issues.push({ severity: 'error', code: 'MISSING_VERSION', message: 'El manifest requiere un "version".' });
  }

  const { diagnostics } = sanitizeMochyManifest(manifest, project);
  for (const diag of diagnostics) {
    issues.push({
      severity: diag.severity,
      code: diag.code,
      message: `${diag.path}: ${diag.message}`,
      target: diag.path,
      layerId: diag.layerId,
      field: diag.field,
    });
  }
  return issues;
}

export interface LayerAnalysisResult {
  layerDiagnostics: Record<string, SanitizerDiagnostic[]>;
  globalDiagnostics: SanitizerDiagnostic[];
  droppedLayerIds: Set<string>;
  maxListBlocks: number;
  totalCompilableBlocks: number;
  effectiveClamps: Record<
    string,
    {
      corner: number;
      blur: number;
      opacity: number;
      scale: number;
      rotate: number;
      strokeWidth: number;
      fontSize?: number;
    }
  >;
}

export function resolveOwningContainerListId(
  parentGroupId: string | undefined,
  groupMap: Map<string, LayerGroup>
): string {
  let cur = parentGroupId;
  const seen = new Set<string>();
  while (cur && !seen.has(cur)) {
    seen.add(cur);
    const g = groupMap.get(cur);
    if (!g) break;
    if (g.layoutMode && g.layoutMode !== 'group') {
      return g.id;
    }
    cur = g.parentGroupId;
  }
  return '__root__';
}

function getGroupDepth(
  groupId: string | undefined,
  groupMap: Map<string, LayerGroup>
): number {
  let depth = 0;
  let cur = groupId;
  const seen = new Set<string>();
  while (cur && !seen.has(cur)) {
    seen.add(cur);
    const g = groupMap.get(cur);
    if (!g) break;
    depth++;
    cur = g.parentGroupId;
  }
  return depth;
}

function isValidMediaBinaryUrl(url?: string): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  const commaIdx = trimmed.indexOf(',');
  if (!trimmed.startsWith('data:') || commaIdx < 0) return false;
  const payload = trimmed.slice(commaIdx + 1).trim();
  return payload.length >= 16;
}

function hasUnsafeFilename(name?: string): boolean {
  if (!name) return false;
  const cleaned = name.replace(/^assets\//i, '').replace(/^images\//i, '');
  const stem = cleaned.replace(/\.[^.]+$/, '');
  return (
    cleaned !== cleaned.toLowerCase() ||
    /[^a-z0-9_.-]/i.test(cleaned) ||
    /\s/.test(cleaned) ||
    stem.length === 0
  );
}

/**
 * Analyzes editor layers & project config against Mochy's real rules so Preview and UI match 1:1.
 */
export function analyzeEditorLayers(
  project: MochyProject,
  layers: LayerNode[],
  groups: LayerGroup[] = [],
  viewKind: CanvasViewKind = 'player'
): LayerAnalysisResult {
  const layerDiagnostics: Record<string, SanitizerDiagnostic[]> = {};
  const globalDiagnostics: SanitizerDiagnostic[] = [];
  const droppedLayerIds = new Set<string>();
  const effectiveClamps: LayerAnalysisResult['effectiveClamps'] = {};
  const groupMap = new Map(groups.map((g) => [g.id, g]));

  const pushLayerDiag = (
    layerId: string,
    diag: Omit<SanitizerDiagnostic, 'id' | 'layerId'>
  ) => {
    const entry: SanitizerDiagnostic = {
      ...diag,
      id: `ld-${layerId}-${(layerDiagnostics[layerId]?.length || 0) + 1}`,
      layerId,
    };
    if (!layerDiagnostics[layerId]) layerDiagnostics[layerId] = [];
    layerDiagnostics[layerId].push(entry);
    globalDiagnostics.push(entry);
  };

  if (
    project.designHeight < MOCHY_LIMITS.DESIGN_HEIGHT_MIN ||
    project.designHeight > MOCHY_LIMITS.DESIGN_HEIGHT_MAX
  ) {
    globalDiagnostics.push({
      id: 'global-design-height',
      path: 'player.designHeight',
      field: 'designHeight',
      severity: 'error',
      code: 'DESIGN_HEIGHT_OUT_OF_RANGE',
      message: `El alto de diseño (${project.designHeight} dp) debe estar entre ${MOCHY_LIMITS.DESIGN_HEIGHT_MIN} y ${MOCHY_LIMITS.DESIGN_HEIGHT_MAX} dp (límite de stack en Mochy).`,
      fixCode: 'CLAMP_DESIGN_DIMS',
      fixLabel: 'Ajustar a 800 dp',
    });
  }

  if (
    project.designWidth < MOCHY_LIMITS.DESIGN_WIDTH_MIN ||
    project.designWidth > MOCHY_LIMITS.DESIGN_WIDTH_MAX
  ) {
    globalDiagnostics.push({
      id: 'global-design-width',
      path: 'player.designWidth',
      field: 'designWidth',
      severity: 'error',
      code: 'DESIGN_WIDTH_OUT_OF_RANGE',
      message: `El ancho de diseño (${project.designWidth} dp) debe estar entre ${MOCHY_LIMITS.DESIGN_WIDTH_MIN} y ${MOCHY_LIMITS.DESIGN_WIDTH_MAX} dp.`,
      fixCode: 'CLAMP_DESIGN_DIMS',
      fixLabel: 'Ajustar ancho',
    });
  }

  if (project.look.accentColor && !HEX6_COLOR_REGEX.test(project.look.accentColor.trim())) {
    globalDiagnostics.push({
      id: 'global-look-accent',
      path: 'look.accentColor',
      field: 'accentColor',
      severity: 'error',
      code: 'INVALID_LOOK_ACCENT_HEX6',
      message: `look.accentColor ("${project.look.accentColor}") debe ser #RRGGBB de 6 dígitos (sin canal alfa).`,
      fixCode: 'FIX_LOOK_ACCENT',
      fixLabel: 'Convertir a #RRGGBB',
    });
  }

  if (!project.glass.enabled && project.look.bottomBar === 'MODULE') {
    globalDiagnostics.push({
      id: 'global-glass-bottombar',
      path: 'look.bottomBar',
      severity: 'warning',
      code: 'GLASS_OFF_FROSTED',
      message:
        'Liquid Glass está desactivado: "look.bottomBar" usará "FROSTED" y se omitirá "glass".',
      autoFixed: true,
      fixCode: 'FORCE_FROSTED',
      fixLabel: 'Ajustar a FROSTED',
    });
  }

  if (project.miniPlayer) {
    globalDiagnostics.push({
      id: 'global-legacy-mini',
      path: 'mini',
      severity: 'warning',
      code: 'LEGACY_MINI_PLAYER_PRESENT',
      message: 'El proyecto conserva un formato antiguo de miniPlayer; se migrará a la clave raíz "mini".',
      fixCode: 'MIGRATE_MINI',
      fixLabel: 'Migrar ahora',
    });
  }

  for (const grp of groups) {
    if (grp.gap !== undefined && (grp.gap < 0 || grp.gap > 80)) {
      globalDiagnostics.push({
        id: `grp-gap-${grp.id}`,
        path: grp.name,
        severity: 'error',
        code: 'GROUP_GAP_RANGE',
        message: `Carpeta "${grp.name}": gap (${grp.gap}) fuera de rango 0..80 dp.`,
        fixCode: 'CLAMP_RANGES',
        fixLabel: 'Ajustar rango',
      });
    }
    if (grp.padding !== undefined && (grp.padding < 0 || grp.padding > 80)) {
      globalDiagnostics.push({
        id: `grp-pad-${grp.id}`,
        path: grp.name,
        severity: 'error',
        code: 'GROUP_PADDING_RANGE',
        message: `Carpeta "${grp.name}": padding (${grp.padding}) fuera de rango 0..80 dp.`,
        fixCode: 'CLAMP_RANGES',
        fixLabel: 'Ajustar rango',
      });
    }
    if (grp.layoutMode === 'stack' && grp.align && !MOCHY_VALID_STACK_ALIGNS.has(grp.align)) {
      globalDiagnostics.push({
        id: `grp-align-${grp.id}`,
        path: grp.name,
        severity: 'error',
        code: 'INVALID_STACK_ALIGN',
        message: `Contenedor stack "${grp.name}": align "${grp.align}" no es válido en Mochy.`,
      });
    }
    if (grp.layoutMode === 'scroll') {
      if (grp.height !== undefined && (grp.height < 40 || grp.height > 1200)) {
        globalDiagnostics.push({
          id: `grp-scroll-h-${grp.id}`,
          path: grp.name,
          severity: 'error',
          code: 'SCROLL_HEIGHT_RANGE',
          message: `Contenedor scroll "${grp.name}": alto (${grp.height} dp) debe estar entre 40 y 1200 dp.`,
          fixCode: 'CLAMP_RANGES',
          fixLabel: 'Ajustar rango',
        });
      }
      const hasVisibleDescendant = layers.some((l) => {
        if (!l.visible && !l.when.trim()) return false;
        let cur = l.parentGroupId;
        const seen = new Set<string>();
        while (cur && !seen.has(cur)) {
          if (cur === grp.id) return true;
          seen.add(cur);
          cur = groupMap.get(cur)?.parentGroupId;
        }
        return false;
      });
      if (!hasVisibleDescendant) {
        globalDiagnostics.push({
          id: `grp-scroll-empty-${grp.id}`,
          path: grp.name,
          severity: 'warning',
          code: 'EMPTY_SCROLL_GROUP',
          message: `La carpeta scroll "${grp.name}" no tiene capas dentro; Mochy descarta un scroll sin hijos. Arrastra capas dentro en el panel Capas.`,
        });
      }
    }
  }

  const listCounts = new Map<string, number>();
  const countedContainers = new Set<string>();
  let totalCompilableBlocks = 0;
  const callerContext: ModuleContextKind =
    viewKind === 'lyricsPage'
      ? 'lyricsPage'
      : viewKind === 'queuePage'
      ? 'queuePage'
      : viewKind === 'sheet'
      ? 'sheet'
      : 'player';

  const effDesignW = clamp(
    Math.round(project.designWidth),
    MOCHY_LIMITS.DESIGN_WIDTH_MIN,
    MOCHY_LIMITS.DESIGN_WIDTH_MAX
  );
  const effDesignH = clamp(
    Math.round(project.designHeight),
    MOCHY_LIMITS.DESIGN_HEIGHT_MIN,
    MOCHY_LIMITS.DESIGN_HEIGHT_MAX
  );

  for (const layer of layers) {
    let grpVisible = true;
    let curG = layer.parentGroupId;
    const seenG = new Set<string>();
    while (curG && !seenG.has(curG)) {
      seenG.add(curG);
      const grp = groupMap.get(curG);
      if (!grp) break;
      if (!grp.visible) grpVisible = false;
      curG = grp.parentGroupId;
    }

    const willCompile = (layer.visible && grpVisible) || Boolean(layer.when.trim());

    if (!isLayerAllowedInView(layer.type, viewKind)) {
      droppedLayerIds.add(layer.id);
      const viewPrefix =
        viewKind === 'lyricsPage'
          ? 'player.lyricsPage.'
          : viewKind === 'queuePage'
          ? 'player.queuePage.'
          : '';
      pushLayerDiag(layer.id, {
        path: `${viewPrefix}${layer.name}`,
        severity: 'error',
        code: 'VIEW_INCOMPATIBLE_BLOCK',
        message: `El bloque "${layer.type}" no está permitido en ${
          viewKind === 'lyricsPage' ? 'Página Letras' : 'Página Cola'
        } y Android lo ignorará.`,
        fixCode: 'REMOVE_INCOMPATIBLE',
        fixLabel: 'Quitar bloque',
      });
    }

    const cornerMax =
      layer.type === 'cover' || layer.type === 'bottomBar' || layer.type === 'raster'
        ? 80
        : layer.type === 'queue'
        ? 36
        : 300;
    const strokeMax = layer.type === 'shape' || layer.type === 'path' ? 40 : 20;
    const rawStroke = layer.props.strokeWidth ?? 0;
    const blurMax = layer.type === 'lyrics' ? 20 : 60;
    const clampedCorner = Math.round(clamp(layer.corner, 0, cornerMax));
    const clampedBlur = Math.round(clamp(layer.filters.blur, 0, blurMax));
    const clampedOpacity = Number(clamp(layer.opacity, 0, 1).toFixed(2));
    const clampedScale = Number(clamp(layer.scale, 0, 5).toFixed(2));
    const clampedRotate = Math.round(clamp(layer.rotate, -180, 180));
    const clampedStroke =
      rawStroke === 0 ? 0 : Number(clamp(rawStroke, 0.5, strokeMax).toFixed(2));
    const clampedFontSize =
      layer.props.fontSize !== undefined
        ? layer.type === 'controls'
          ? Math.round(clamp(layer.props.fontSize, 28, 96))
          : Math.round(clamp(layer.props.fontSize, 8, 72))
        : undefined;

    effectiveClamps[layer.id] = {
      corner: clampedCorner,
      blur: clampedBlur,
      opacity: clampedOpacity,
      scale: clampedScale,
      rotate: clampedRotate,
      strokeWidth: clampedStroke,
      fontSize: clampedFontSize,
    };

    if (rawStroke < 0 || (rawStroke > 0 && rawStroke < 0.5) || rawStroke > strokeMax) {
      pushLayerDiag(layer.id, {
        path: layer.name,
        field: 'strokeWidth',
        severity: 'error',
        code: 'CLAMP_STROKE',
        message: `Grosor de borde (${rawStroke} dp) inválido; debe ser 0 (sin borde) o 0.5–${strokeMax} dp.`,
        fixCode: 'CLAMP_RANGES',
        fixLabel: 'Ajustar rango',
      });
    }

    // Range errors (never silently ignore invalid values)
    if (layer.corner < 0 || layer.corner > cornerMax) {
      pushLayerDiag(layer.id, {
        path: layer.name,
        field: 'corner',
        severity: 'error',
        code: 'CLAMP_CORNER',
        message: `Esquina (${layer.corner} dp) fuera de rango permitido (0–${cornerMax} dp).`,
        fixCode: 'CLAMP_RANGES',
        fixLabel: 'Ajustar rango',
      });
    }

    if (layer.filters.blur < 0 || layer.filters.blur > blurMax) {
      pushLayerDiag(layer.id, {
        path: layer.name,
        field: 'blur',
        severity: 'error',
        code: 'CLAMP_BLUR',
        message: `Desenfoque (${layer.filters.blur} dp) fuera de rango permitido (0–${blurMax} dp).`,
        fixCode: 'CLAMP_RANGES',
        fixLabel: 'Ajustar rango',
      });
    }

    if (
      layer.type === 'blur' &&
      (layer.filters.progressiveBlurRadius < 0 || layer.filters.progressiveBlurRadius > 60)
    ) {
      pushLayerDiag(layer.id, {
        path: layer.name,
        field: 'progressiveBlurRadius',
        severity: 'error',
        code: 'CLAMP_BLUR_RADIUS',
        message: `Radio de blur (${layer.filters.progressiveBlurRadius} dp) fuera de rango (0–60 dp).`,
        fixCode: 'CLAMP_RANGES',
        fixLabel: 'Ajustar rango',
      });
    }

    if (layer.type === 'lyrics') {
      const ls = layer.props.lyricsStyle || 'flow';
      const minH = ls === 'mochy' ? 40 : ls === 'flow' ? 16 : 60;
      const maxH = ls === 'mochy' ? 1200 : 800;
      if (layer.height < minH || layer.height > maxH) {
        pushLayerDiag(layer.id, {
          path: layer.name,
          field: 'height',
          severity: 'error',
          code: 'CLAMP_HEIGHT',
          message: `Alto de letras (${Math.round(layer.height)} dp) fuera de rango (${minH}–${maxH} dp para "${ls}").`,
        });
      }
      if (
        (layer.props.lyricsBlur !== undefined && (layer.props.lyricsBlur < 0 || layer.props.lyricsBlur > 20)) ||
        (layer.props.pastBlur !== undefined && (layer.props.pastBlur < 0 || layer.props.pastBlur > 20)) ||
        (layer.props.nextBlur !== undefined && (layer.props.nextBlur < 0 || layer.props.nextBlur > 20))
      ) {
        pushLayerDiag(layer.id, {
          path: layer.name,
          field: 'blur',
          severity: 'error',
          code: 'CLAMP_BLUR',
          message: 'El desenfoque de líneas en letras debe estar entre 0 y 20 dp.',
        });
      }
    } else if (layer.type === 'visualizer' && (layer.height < 16 || layer.height > 400)) {
      pushLayerDiag(layer.id, {
        path: layer.name,
        field: 'height',
        severity: 'error',
        code: 'CLAMP_HEIGHT',
        message: `Alto del visualizador (${Math.round(layer.height)} dp) fuera de rango (16–400 dp).`,
      });
    } else if (layer.type === 'queue') {
      const qs = layer.props.queueStyle || 'preview';
      const minH = qs === 'mochy' ? 40 : 60;
      const maxH = qs === 'mochy' ? 1200 : 600;
      if (layer.height < minH || layer.height > maxH) {
        pushLayerDiag(layer.id, {
          path: layer.name,
          field: 'height',
          severity: 'error',
          code: 'CLAMP_HEIGHT',
          message: `Alto de cola (${Math.round(layer.height)} dp) fuera de rango (${minH}–${maxH} dp).`,
        });
      }
    } else if (layer.type === 'bottomBar' && (layer.height < 36 || layer.height > 160)) {
      pushLayerDiag(layer.id, {
        path: layer.name,
        field: 'height',
        severity: 'error',
        code: 'CLAMP_HEIGHT',
        message: `Alto de barra inferior (${Math.round(layer.height)} dp) fuera de rango (36–160 dp).`,
      });
    }

    if (layer.opacity < 0 || layer.opacity > 1) {
      pushLayerDiag(layer.id, {
        path: layer.name,
        field: 'opacity',
        severity: 'error',
        code: 'CLAMP_OPACITY',
        message: `Opacidad (${layer.opacity}) fuera de rango (0–1).`,
        fixCode: 'CLAMP_RANGES',
        fixLabel: 'Ajustar rango',
      });
    }

    if (layer.rotate < -180 || layer.rotate > 180) {
      pushLayerDiag(layer.id, {
        path: layer.name,
        field: 'rotate',
        severity: 'error',
        code: 'CLAMP_ROTATE',
        message: `Rotación (${layer.rotate}°) fuera de rango (-180..180°).`,
        fixCode: 'CLAMP_RANGES',
        fixLabel: 'Ajustar rango',
      });
    }

    if (layer.scale < 0 || layer.scale > 5) {
      pushLayerDiag(layer.id, {
        path: layer.name,
        field: 'scale',
        severity: 'error',
        code: 'CLAMP_SCALE',
        message: `Escala (${layer.scale}) fuera de rango (0–5).`,
        fixCode: 'CLAMP_RANGES',
        fixLabel: 'Ajustar rango',
      });
    }

    // Center-relative X / Y offset inside root stack or nested stack (-400..400 dp)
    const isFreePositioned = isLayerFreePositioned(layer, groupMap);

    if (isFreePositioned && willCompile) {
      const cx = layer.x + layer.width / 2;
      const cy = layer.y + layer.height / 2;
      const offsetX = Math.round(cx - effDesignW / 2);
      const offsetY = Math.round(cy - effDesignH / 2);
      if (
        Math.abs(offsetX) > MOCHY_LIMITS.MAX_ROOT_OFFSET ||
        Math.abs(offsetY) > MOCHY_LIMITS.MAX_ROOT_OFFSET
      ) {
        pushLayerDiag(layer.id, {
          path: layer.name,
          field: 'position',
          severity: 'error',
          code: 'OFFSET_OUT_OF_RANGE',
          message: `Capa "${layer.name}" requiere desplazamiento (${offsetX}, ${offsetY}) fuera de ±400 dp respecto al centro; muévela más cerca del centro o agrúpala.`,
        });
      }
    }

    if (layer.blendMode && layer.blendMode !== 'source-over') {
      pushLayerDiag(layer.id, {
        path: layer.name,
        severity: 'warning',
        code: 'BLEND_MODE_UNSUPPORTED',
        message: `Modo de fusión "${layer.blendMode}" no soportado en Mochy Android; se renderizará como Normal.`,
        fixCode: 'RESET_BLEND_MODE',
        fixLabel: 'Cambiar a Normal',
      });
    }

    if (Math.round(layer.width) > 360) {
      pushLayerDiag(layer.id, {
        path: layer.name,
        severity: 'warning',
        code: 'WIDTH_OVER_360DP',
        message: `Ancho fijo (${Math.round(layer.width)} dp) supera 360 dp y puede recortarse en pantallas compactas.`,
        fixCode: 'CLAMP_WIDTH_360',
        fixLabel: 'Ajustar a 360 dp',
      });
    }

    // Container nesting check (0-indexed: root stack is at depth 0, so its children are at depth 1)
    let containerDepth = 1; // inside root stack
    let walk = layer.parentGroupId;
    const walked = new Set<string>();
    while (walk && !walked.has(walk)) {
      walked.add(walk);
      const grp = groupMap.get(walk);
      if (!grp) break;
      if (grp.layoutMode && grp.layoutMode !== 'group') {
        containerDepth++;
        // Free-positioned scroll containers wrap inside an implicit box(width, padding:0, gap:0, corner:0)
        if (grp.layoutMode === 'scroll') {
          let parentMode: string | undefined;
          let pWalk = grp.parentGroupId;
          const pSeen = new Set<string>();
          while (pWalk && !pSeen.has(pWalk)) {
            pSeen.add(pWalk);
            const pGrp = groupMap.get(pWalk);
            if (!pGrp) break;
            if (pGrp.layoutMode && pGrp.layoutMode !== 'group') {
              parentMode = pGrp.layoutMode;
              break;
            }
            pWalk = pGrp.parentGroupId;
          }
          if (!parentMode || parentMode === 'stack') {
            containerDepth++;
          }
        }
      }
      walk = grp.parentGroupId;
    }

    const ownExtraContainers = computeLayerOwnExtraContainers(layer, isFreePositioned, project);

    // If highest container depth >= MAX_GROUP_DEPTH (4), Android discards that container
    const maxContainerLevelUsed = containerDepth + ownExtraContainers - 1;
    if (maxContainerLevelUsed >= MOCHY_LIMITS.MAX_GROUP_DEPTH) {
      droppedLayerIds.add(layer.id);
      pushLayerDiag(layer.id, {
        path: layer.name,
        severity: 'error',
        code: 'DEPTH_EXCEEDED',
        message: `Capa "${layer.name}" supera los ${MOCHY_LIMITS.MAX_GROUP_DEPTH} niveles de contenedor (alcanza nivel ${maxContainerLevelUsed}); Android descartará este grupo.`,
      });
    }

    if (layer.type === 'scroll') {
      pushLayerDiag(layer.id, {
        path: layer.name,
        severity: 'warning',
        code: 'EMPTY_SCROLL_LEAF',
        message: `El bloque "${layer.name}" es una capa vacía sin hijos y Mochy la descartará. Conviértelo en carpeta Scroll para meter capas dentro.`,
        fixCode: 'CONVERT_SCROLL_TO_GROUP',
        fixLabel: 'Convertir en carpeta Scroll',
      });
    }

    const folderDepth = getGroupDepth(layer.parentGroupId, groupMap);
    if (folderDepth > MOCHY_LIMITS.MAX_GROUP_DEPTH) {
      pushLayerDiag(layer.id, {
        path: layer.name,
        severity: 'warning',
        code: 'FOLDER_DEPTH_HIGH',
        message: `Anidamiento de carpetas (${folderDepth}) supera 4 niveles.`,
      });
    }

    if (willCompile) {
      let expandedBlockCount = 1;
      let expandedInSameList = 1;
      if (layer.type === 'cover') {
        const linkedSetting = resolveCoverMenuSettingForLayer(layer, project);
        const modes = linkedSetting ? getCoverSettingModes(linkedSetting) : [];
        if (linkedSetting && modes.length >= 2) {
          const outerWhen = layer.when.trim() ? normalizeMochyWhen(layer.when).value : '';
          if (outerWhen) {
            expandedInSameList = 1;
            expandedBlockCount = 1 + modes.length;
          } else {
            expandedInSameList = modes.length;
            expandedBlockCount = modes.length;
          }
        }
      }
      totalCompilableBlocks += expandedBlockCount;
      // Register ancestor container groups once inside their owning parent list (top-down)
      const ancestorContainers: LayerGroup[] = [];
      let cgWalk = layer.parentGroupId;
      const cgSeen = new Set<string>();
      while (cgWalk && !cgSeen.has(cgWalk)) {
        cgSeen.add(cgWalk);
        const cg = groupMap.get(cgWalk);
        if (!cg) break;
        if (cg.layoutMode && cg.layoutMode !== 'group') {
          ancestorContainers.push(cg);
        }
        cgWalk = cg.parentGroupId;
      }
      ancestorContainers.reverse();
      for (const cg of ancestorContainers) {
        if (countedContainers.has(cg.id)) continue;
        countedContainers.add(cg.id);
        const parentListId = resolveOwningContainerListId(cg.parentGroupId, groupMap);
        const nextParentCount = (listCounts.get(parentListId) || 0) + 1;
        listCounts.set(parentListId, nextParentCount);
        if (nextParentCount > MOCHY_LIMITS.MAX_BLOCKS_PER_LIST) {
          globalDiagnostics.push({
            id: `grp-over40-${cg.id}`,
            path: cg.name,
            severity: 'error',
            code: 'OVER_40_BLOCKS',
            message: `Contenedor "${cg.name}" ocupa la posición #${nextParentCount} y supera el límite de ${MOCHY_LIMITS.MAX_BLOCKS_PER_LIST} bloques por lista.`,
            fixCode: 'AUTO_SPLIT_OVER_40',
            fixLabel: 'Agrupar en contenedores (≤40)',
          });
        }
      }

      const owningListId = resolveOwningContainerListId(layer.parentGroupId, groupMap);
      const countInList = (listCounts.get(owningListId) || 0) + expandedInSameList;
      listCounts.set(owningListId, countInList);
      if (countInList > MOCHY_LIMITS.MAX_BLOCKS_PER_LIST) {
        droppedLayerIds.add(layer.id);
        const ownerName =
          owningListId === '__root__'
            ? 'la raíz'
            : `"${groupMap.get(owningListId)?.name || 'contenedor'}"`;
        pushLayerDiag(layer.id, {
          path: layer.name,
          severity: 'error',
          code: 'OVER_40_BLOCKS',
          message: `Bloque #${countInList} en ${ownerName}: supera el límite de ${MOCHY_LIMITS.MAX_BLOCKS_PER_LIST} bloques por lista (usa contenedores stack/column/row).`,
          fixCode: 'AUTO_SPLIT_OVER_40',
          fixLabel: 'Dividir en contenedores (≤40)',
        });
      }
    }

    if (layer.type === 'raster') {
      const trimmedAssetName = layer.assetFilename?.trim() || '';
      const isDynamicImageToken = /^\{[a-zA-Z0-9_]+\}$/.test(trimmedAssetName);
      if (!isDynamicImageToken) {
        if (!isValidMediaBinaryUrl(layer.rasterDataUrl)) {
          droppedLayerIds.add(layer.id);
          pushLayerDiag(layer.id, {
            path: layer.name,
            severity: 'error',
            code: 'MISSING_IMAGE_ASSET',
            message: 'Capa imagen sin binario PNG/GIF/WebM válido; Android la omite.',
            fixCode: 'REMOVE_INCOMPATIBLE',
            fixLabel: 'Eliminar capa rota',
          });
        } else if (
          hasUnsafeFilename(layer.assetFilename) ||
          /\.svg$/i.test(layer.assetFilename || '')
        ) {
          pushLayerDiag(layer.id, {
            path: layer.name,
            severity: 'warning',
            code: 'UNSAFE_ASSET_FILENAME',
            message: `Nombre "${layer.assetFilename}" conviene normalizarlo a minúsculas ASCII sin .svg ni espacios.`,
            fixCode: 'NORMALIZE_FILENAME',
            fixLabel: 'Normalizar nombre',
          });
        }
      }
    }

    if (layer.type === 'path') {
      const parsed = sanitizeSvgPathD(layer.props.svgPathD);
      if (parsed.hadXmlTags) {
        pushLayerDiag(layer.id, {
          path: layer.name,
          field: 'svgPathD',
          severity: 'error',
          code: 'SVG_XML_STRIPPED',
          message: 'Etiquetas <svg>/<path> en "d"; Mochy solo acepta comandos vectoriales puros.',
          fixCode: 'STRIP_SVG_XML',
          fixLabel: 'Limpiar XML',
        });
      }
      if (!parsed.isValidVector) {
        droppedLayerIds.add(layer.id);
        pushLayerDiag(layer.id, {
          path: layer.name,
          field: 'svgPathD',
          severity: 'error',
          code: 'INVALID_SVG_D',
          message: 'Trazado "path" sin comandos SVG válidos (M, L, C, Z...); Android lo ignora.',
        });
      }
    }

    if (layer.type === 'button') {
      const callerCheck = validateCallerFields(layer.props, callerContext, project);
      if (!callerCheck.valid) {
        droppedLayerIds.add(layer.id);
        pushLayerDiag(layer.id, {
          path: layer.name,
          field: 'caller',
          severity: 'error',
          code: 'BUTTON_INVALID_CALLER',
          message: callerCheck.reason || 'Botón sin caller válido.',
          fixCode: 'FIX_BUTTON_CALLER',
          fixLabel: 'Asignar caller válido',
        });
      }
      if (
        layer.props.buttonKind === 'image' &&
        !isValidMediaBinaryUrl(layer.props.buttonImage) &&
        !isValidMediaBinaryUrl(layer.props.buttonImageOn)
      ) {
        pushLayerDiag(layer.id, {
          path: layer.name,
          severity: 'warning',
          code: 'BUTTON_NO_IMAGE',
          message: 'Modo imagen seleccionado sin archivo PNG/GIF cargado; usará icono nativo.',
        });
      }
      if (layer.props.buttonKind === 'svg') {
        const parsed = sanitizeSvgPathD(layer.props.svgPathD);
        if (!parsed.isValidVector) {
          pushLayerDiag(layer.id, {
            path: layer.name,
            field: 'svgPathD',
            severity: 'error',
            code: 'BUTTON_INVALID_SVG',
            message: 'Botón en modo SVG sin trazado "d" válido.',
          });
        }
      }
    }

    if ((layer.type === 'box' || layer.type === 'raster' || layer.type === 'artist') && layer.props.callerType) {
      const callerCheck = validateCallerFields(layer.props, callerContext, project);
      if (!callerCheck.valid) {
        pushLayerDiag(layer.id, {
          path: layer.name,
          field: 'caller',
          severity: 'error',
          code: 'BOX_INVALID_CALLER',
          message: callerCheck.reason || 'Caller inválido en bloque.',
        });
      }
    }

    if (layer.when) {
      const norm = normalizeMochyWhen(layer.when);
      if (norm.changed) {
        pushLayerDiag(layer.id, {
          path: layer.name,
          field: 'when',
          severity: 'warning',
          code: 'WHEN_WHITESPACE',
          message: `Condición "${layer.when}" tiene espacios en =/!=; Mochy exige "${norm.value}".`,
          autoFixed: true,
          fixCode: 'FIX_WHEN',
          fixLabel: 'Normalizar when',
        });
      }
    }

    if (layer.props.color && !isValidColorOrToken(layer.props.color)) {
      pushLayerDiag(layer.id, {
        path: layer.name,
        field: 'color',
        severity: 'error',
        code: 'INVALID_COLOR',
        message: `Color "${layer.props.color}" inválido; usa #RRGGBB, #AARRGGBB, token o $setting.`,
      });
    }
    if (layer.props.fillColor && !isValidColorOrToken(layer.props.fillColor)) {
      pushLayerDiag(layer.id, {
        path: layer.name,
        field: 'fillColor',
        severity: 'error',
        code: 'INVALID_FILL_COLOR',
        message: `Color de relleno "${layer.props.fillColor}" inválido.`,
      });
    }
    if (layer.props.strokeColor && !isHexColor(layer.props.strokeColor) && !isValidColorOrToken(layer.props.strokeColor)) {
      pushLayerDiag(layer.id, {
        path: layer.name,
        field: 'strokeColor',
        severity: 'error',
        code: 'INVALID_STROKE_COLOR',
        message: `Color de borde "${layer.props.strokeColor}" inválido.`,
      });
    }
  }

  let maxListBlocks = 0;
  listCounts.forEach((cnt) => {
    if (cnt > maxListBlocks) maxListBlocks = cnt;
  });

  return {
    layerDiagnostics,
    globalDiagnostics,
    droppedLayerIds,
    maxListBlocks,
    totalCompilableBlocks,
    effectiveClamps,
  };
}
