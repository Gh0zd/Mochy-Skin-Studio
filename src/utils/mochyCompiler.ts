import JSZip from 'jszip';
import {
  AndroidCompatibilityFeature,
  AndroidCompatibilityReport,
  BackgroundLayerConfig,
  LayerEventAnimation,
  LayerGroup,
  LayerNode,
  MOCHY_LIMITS,
  MochyCallerFields,
  MochyCallerType,
  MochyEventName,
  MochyProject,
  ValidationIssue,
} from '../types/mochy';
import {
  WIDTHLESS_BLOCK_TYPES,
  doesButtonNeedBoxChromeWrapper,
  normalizeMochyWhen,
  sanitizeMochyManifest,
  sanitizeSvgPathD,
  validateCompiledManifestObject,
} from './mochySanitizer';
import {
  auditExportFidelity,
  fidelityFindingsToValidationIssues,
} from './exportFidelityAudit';
import { buildBarAnimationsManifest } from './barAnimations';
import { generateBarShaderAgsl } from './barShaderGenerator';

export { WIDTHLESS_BLOCK_TYPES };
import {
  DEFAULT_AURORA_AGSL,
  migrateLegacyMiniPlayer,
} from '../data/presets';
import {
  MINI_ALLOWED_BLOCKS,
  MOCHY_SAFE_STATIC_ROUTES_SET,
  findSafeSettingEntry,
} from '../data/mochyCapabilities';
import {
  applyPerspectiveHomographyPng,
  isUnsafeAssetFilename,
  isValidMediaDataUrl,
  MAX_MOCHY_IMAGE_SIDE_PX,
  normalizeSafeAssetSlug,
  transcodeMediaDataUrlForMochy,
} from './imageAssetPipeline';
import {
  resolveBarTabCanonicalRoute,
  verifyManifestAgainstMochyDocs,
} from './mochyDocVerifier';
import {
  getCoverSettingModes,
  resolveCoverMenuSettingForLayer,
} from './coverMediaSetting';
import { limitsDoc } from '../data/mochyRulesData';

const clamp = (val: number, min: number, max: number) => Math.max(min, Math.min(max, val));

const BLOCKED_PWA_KEYS = new Set(['start_url', 'display', 'short_name', 'icons', 'theme_color', 'background_color']);

export const UNPACKABLE_ZIP_EXTENSIONS = new Set<string>(limitsDoc.zip.unpackedExtensions);

export function isUnpackableZipExtension(pathOrExt: string): boolean {
  const clean = pathOrExt.trim().toLowerCase();
  const ext = clean.includes('.') ? clean.split('.').pop()?.split(/[?#]/)[0] || '' : clean;
  return UNPACKABLE_ZIP_EXTENSIONS.has(ext);
}

export interface IgnoredAssetEntry {
  path: string;
  reason: string;
  bytes: number;
}

export type MenuLayoutFieldKey =
  | 'columns'
  | 'size'
  | 'gap'
  | 'fill'
  | 'activeFill'
  | 'ink'
  | 'labelColor'
  | 'labelFill'
  | 'stroke'
  | 'strokeColor'
  | 'glass'
  | 'corner';

export function getMenuFieldsForLayout(
  layout: 'stack' | 'pill' | 'card' | 'grid'
): Set<MenuLayoutFieldKey> {
  const ml = limitsDoc.menuLayouts as Record<string, { usesFields?: string[] }>;
  const spec = ml[layout] || ml.stack;
  const set = new Set<MenuLayoutFieldKey>();
  for (const raw of spec.usesFields || []) {
    set.add(raw.split('(')[0].trim() as MenuLayoutFieldKey);
  }
  return set;
}

export function resolveBarTabDestinationKey(
  tab: string | { tab?: string; route?: string; label?: string }
): string {
  return resolveBarTabCanonicalRoute(tab);
}

export function getMochyZipFilename(project: Pick<MochyProject, 'id' | 'name'>): string {
  const slug = sanitizeSlug(project.id || project.name, 48);
  return `${slug}.mochyymodule.zip`;
}

function readPngDimensions(bytes: Uint8Array): { width: number; height: number } | null {
  if (
    bytes.length >= 24 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const width = view.getUint32(16, false);
    const height = view.getUint32(20, false);
    if (width > 0 && height > 0) return { width, height };
  }
  return null;
}

export { validateCompiledManifestObject };

export interface CompiledMochyOutput {
  manifest: Record<string, unknown>;
  manifestJson: string;
  assets: { path: string; data: Uint8Array | string; bytes: number; isImage: boolean }[];
  ignoredAssets: IgnoredAssetEntry[];
  issues: ValidationIssue[];
  compatibility: AndroidCompatibilityReport;
  stats: {
    manifestBytes: number;
    totalFiles: number;
    totalBytes: number;
    blockCount: number;
    shaderCount: number;
  };
}

export function sanitizeZipPath(rawPath: string, fallback = 'assets/file'): string {
  const cleaned = rawPath
    .replace(/\\/g, '/')
    .replace(/^\/+/, '')
    .split('/')
    .filter((seg) => seg && seg !== '.' && seg !== '..' && seg !== '__MACOSX' && seg !== '.DS_Store' && !seg.startsWith('._'))
    .join('/');
  return cleaned || fallback;
}

export const MOCHY_OFFICIAL_AGSL_UNIFORMS = [
  'content',
  'size',
  'time',
  'progress',
  'playing',
  'bass',
  'mid',
  'treble',
  'level',
  'density',
  'margin',
  'radius',
  'quality',
  'chrome',
  'played',
  'remaining',
  'cover',
  'accent',
  'ink',
  'softness',
  'line',
  'lineProgress',
] as const;

const MOCHY_OFFICIAL_AGSL_UNIFORM_SET = new Set<string>(MOCHY_OFFICIAL_AGSL_UNIFORMS);

function lineOfIndex(code: string, index: number | undefined): number {
  if (index === undefined || index < 0) return 1;
  return code.slice(0, index).split(/\r?\n/).length;
}

/**
 * Validates AGSL shaders 100% locally in the browser against Mochy sandbox limits.
 */
export function validateAgslShader(
  code: string,
  filename = 'shader.agsl',
  options?: { requiresContentShader?: boolean; allowedUniforms?: string[] }
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const byteSize = new Blob([code]).size;

  if (byteSize > MOCHY_LIMITS.MAX_SHADER_BYTES) {
    issues.push({
      severity: 'error',
      code: 'SHADER_TOO_LARGE',
      message: `${filename} supera el límite de 64 KB de Mochy (${(byteSize / 1024).toFixed(1)} KB).`,
      target: filename,
    });
  }

  // Detect GLSL / Shadertoy syntax that fails in Android Skia AGSL
  const glslRegex = /\b(iResolution|iTime|iChannel[0-3]|iMouse|gl_FragCoord|fragColor|texture2D|vec[234]|mat[234])\b/g;
  const glslMatches = Array.from(code.matchAll(glslRegex));
  if (glslMatches.length > 0) {
    const firstLine = lineOfIndex(code, glslMatches[0].index);
    const uniqueGlsl = Array.from(new Set(glslMatches.map((m) => m[0]))).slice(0, 5);
    issues.push({
      severity: 'error',
      code: 'SHADER_GLSL_SYNTAX',
      message: `${filename} (Línea ${firstLine}): sintaxis GLSL/Shadertoy incompatible con AGSL (${uniqueGlsl.join(', ')}). Usa float2/float3/float4/half4, size, time y content.eval(p).`,
      target: filename,
    });
  }

  const whileMatch = code.match(/\b(while|do)\s*\(/i);
  if (whileMatch) {
    const line = lineOfIndex(code, whileMatch.index);
    issues.push({
      severity: 'error',
      code: 'SHADER_WHILE_FORBIDDEN',
      message: `${filename} (Línea ${line}): usa while/do; la guardia anti-DoS de Mochy rechaza bucles no acotados (solo for ≤128 iteraciones).`,
      target: filename,
    });
  }

  const dirMatch = Array.from(code.matchAll(/#(include|pragma|extension|version)\b/gi));
  if (dirMatch.length > 0) {
    const line = lineOfIndex(code, dirMatch[0].index);
    issues.push({
      severity: 'error',
      code: 'SHADER_DIRECTIVE_FORBIDDEN',
      message: `${filename} (Línea ${line}): directivas de preprocesador (${dirMatch.map((m) => m[0]).join(', ')}) bloqueadas en Skia/AGSL.`,
      target: filename,
    });
  }

  const forLoops = Array.from(code.matchAll(/\bfor\s*\(/g));
  if (forLoops.length > MOCHY_LIMITS.MAX_SHADER_LOOPS) {
    const extraLine = lineOfIndex(code, forLoops[MOCHY_LIMITS.MAX_SHADER_LOOPS]?.index);
    issues.push({
      severity: 'error',
      code: 'SHADER_TOO_MANY_LOOPS',
      message: `${filename} (Línea ${extraLine}): tiene ${forLoops.length} bucles for (máximo estricto Mochy: ${MOCHY_LIMITS.MAX_SHADER_LOOPS}).`,
      target: filename,
    });
  }

  // Check bounded for loop iteration count hint
  const loopBounds = Array.from(code.matchAll(/\bfor\s*\([^;]*;[^;<]*<=?\s*(\d+)/g));
  for (const m of loopBounds) {
    const bound = Number(m[1]);
    if (Number.isFinite(bound) && bound > MOCHY_LIMITS.MAX_SHADER_LOOP_ITERS) {
      const line = lineOfIndex(code, m.index);
      issues.push({
        severity: 'error',
        code: 'SHADER_LOOP_BOUND_HIGH',
        message: `${filename} (Línea ${line}): bucle for hasta ${bound} iteraciones (límite Mochy: ${MOCHY_LIMITS.MAX_SHADER_LOOP_ITERS}).`,
        target: filename,
      });
      break;
    }
  }

  const evalCalls = Array.from(code.matchAll(/\.eval\s*\(/g));
  if (evalCalls.length > MOCHY_LIMITS.MAX_SHADER_EVALS) {
    const line = lineOfIndex(code, evalCalls[MOCHY_LIMITS.MAX_SHADER_EVALS]?.index);
    issues.push({
      severity: 'error',
      code: 'SHADER_TOO_MANY_EVALS',
      message: `${filename} (Línea ${line}): realiza ${evalCalls.length} llamadas .eval() (máximo Mochy: ${MOCHY_LIMITS.MAX_SHADER_EVALS}).`,
      target: filename,
    });
  }

  if (!/\b(half4|float4)\s+main\s*\(\s*float2\b/.test(code)) {
    issues.push({
      severity: 'warning',
      code: 'SHADER_ENTRY_POINT',
      message: `${filename} (Línea 1): debe declarar "half4 main(float2 p)" o "float4 main(float2 p)" para compatibilidad Android 7–15.`,
      target: filename,
    });
  }

  // Validate declared uniforms against official Mochy runtime uniforms + custom glass uniforms
  const extraAllowed = new Set<string>(options?.allowedUniforms || []);
  const uniformDecls = Array.from(
    code.matchAll(/(?:^|\n)\s*(?:layout\s*\([^)]*\)\s*)?uniform\s+[a-zA-Z_][a-zA-Z0-9_]*\s+([a-zA-Z_][a-zA-Z0-9_]*)\s*;/g)
  );
  if (uniformDecls.length > MOCHY_LIMITS.MAX_SHADER_UNIFORMS) {
    const line = lineOfIndex(code, uniformDecls[MOCHY_LIMITS.MAX_SHADER_UNIFORMS]?.index);
    issues.push({
      severity: 'error',
      code: 'SHADER_TOO_MANY_UNIFORMS',
      message: `${filename} (Línea ${line}): declara ${uniformDecls.length} uniforms (máximo Mochy: ${MOCHY_LIMITS.MAX_SHADER_UNIFORMS}).`,
      target: filename,
    });
  }
  const unknownUniforms: string[] = [];
  let firstUnknownLine = 1;
  for (const m of uniformDecls) {
    const uName = m[1];
    if (!MOCHY_OFFICIAL_AGSL_UNIFORM_SET.has(uName) && !extraAllowed.has(uName)) {
      if (unknownUniforms.length === 0) firstUnknownLine = lineOfIndex(code, m.index);
      unknownUniforms.push(uName);
    }
  }
  if (unknownUniforms.length > 0) {
    issues.push({
      severity: 'warning',
      code: 'SHADER_UNKNOWN_UNIFORM',
      message: `${filename} (Línea ${firstUnknownLine}): declara uniform(s) no oficiales de Mochy (${unknownUniforms.join(', ')}). Si no están en glass.uniforms, Android usará 0.`,
      target: filename,
    });
  }

  if (options?.requiresContentShader === true && !/\buniform\s+shader\s+content\b/.test(code)) {
    issues.push({
      severity: 'warning',
      code: 'SHADER_MISSING_CONTENT',
      message: `${filename} (Línea 1): es un shader de cristal (glass.agsl) y debe declarar "uniform shader content;" para leer el fondo.`,
      target: filename,
    });
  }

  const unexpectedShaderDecl = code.match(/\buniform\s+shader\b/);
  if (options?.requiresContentShader === false && unexpectedShaderDecl) {
    const line = lineOfIndex(code, unexpectedShaderDecl.index);
    issues.push({
      severity: 'error',
      code: 'SHADER_UNEXPECTED_CONTENT',
      message: `${filename} (Línea ${line}): solo glass.agsl recibe "uniform shader content;". Este shader independiente debe generar color propio sin "uniform shader".`,
      target: filename,
    });
  }

  return issues;
}

const IMAGE_REF_KEYS = new Set([
  'icon',
  'iconOn',
  'banner',
  'image',
  'imageOn',
  'imageOpen',
  'frame',
  'triggerIcon',
]);

const GENERIC_ASSET_REF_KEYS = new Set([
  ...IMAGE_REF_KEYS,
  'shader',
  'regular',
  'bold',
  'media',
]);

const NON_FILE_MEDIA_KEYWORDS = new Set([
  'auto',
  'video',
  'animated',
  'live',
  'cover',
  'canvas',
  'still',
  'off',
  'none',
]);

/**
 * Audits every file path referenced across manifest.json against the generated ZIP assets map.
 */
export function auditManifestAssetReferences(
  manifest: Record<string, unknown>,
  assets: { path: string; bytes: number; isImage: boolean }[]
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const assetMap = new Map<string, { path: string; bytes: number; isImage: boolean }>();
  for (const a of assets) {
    assetMap.set(sanitizeZipPath(a.path), a);
  }

  const seenMissing = new Set<string>();

  const checkAssetPath = (rawPath: string, key: string, jsonPath: string) => {
    const val = rawPath.trim();
    if (!val) return;
    if (key === 'media' && /^http:\/\//i.test(val)) {
      const dedupeKey = `http:${jsonPath}:${val}`;
      if (!seenMissing.has(dedupeKey)) {
        seenMissing.add(dedupeKey);
        issues.push({
          severity: 'error',
          code: 'UNSAFE_OR_INVALID_LINK',
          message: `${jsonPath} usa http:// ("${val}"). Mochy exige siempre https://.`,
          target: val,
        });
      }
      return;
    }
    if (key === 'media' && NON_FILE_MEDIA_KEYWORDS.has(val)) {
      return;
    }
    if (key === 'media' && /^https:\/\//i.test(val)) {
      if (/\.webm(\?|#|$)/i.test(val)) {
        const dedupeKey = `webm-warn:${jsonPath}:${val}`;
        if (!seenMissing.has(dedupeKey)) {
          seenMissing.add(dedupeKey);
          issues.push({
            severity: 'warning',
            code: 'WEBM_ALPHA_WARNING',
            message: `${jsonPath} usa "${val}" (.webm por https://). Es válido como video remoto, pero VP9 suele perder canal alfa en Android; para transparencia usa .webp animado o .gif en el ZIP.`,
            target: val,
          });
        }
      }
      return;
    }
    if (/\.(webm|mp4|mov|avi|m3u8)(\?|#|$)/i.test(val)) {
      const dedupeKey = `vidzip:${jsonPath}:${val}`;
      if (!seenMissing.has(dedupeKey)) {
        seenMissing.add(dedupeKey);
        issues.push({
          severity: 'error',
          code: 'VIDEO_NOT_SUPPORTED_IN_ZIP',
          message: `${jsonPath} apunta a "${val}". Mochy Android (SkinFiles.kt) NO desempaqueta .webm/.mp4 del ZIP; usa .webp animado/.gif local o una URL https:// (.mp4/.webm/.m3u8) en media.`,
          target: val,
        });
      }
      return;
    }
    if (IMAGE_REF_KEYS.has(key) && ((val.startsWith('{') && val.endsWith('}')) || val.startsWith('$'))) {
      return;
    }
    const clean = sanitizeZipPath(val);
    if (IMAGE_REF_KEYS.has(key) && /\.svg(\?|#|$)/i.test(clean)) {
      const dedupeKey = `svg:${jsonPath}:${clean}`;
      if (!seenMissing.has(dedupeKey)) {
        seenMissing.add(dedupeKey);
        issues.push({
          severity: 'error',
          code: 'SVG_ASSET_NOT_SUPPORTED',
          message: `${jsonPath} apunta a "${clean}" (.svg). Mochy Android no soporta archivos .svg en bloques de imagen; usa PNG o "path".`,
          target: clean,
        });
      }
      return;
    }

    const found = assetMap.get(clean);
    if (!found || found.bytes <= 0) {
      const dedupeKey = `missing:${jsonPath}:${clean}`;
      if (!seenMissing.has(dedupeKey)) {
        seenMissing.add(dedupeKey);
        issues.push({
          severity: 'error',
          code: 'BROKEN_ASSET_REFERENCE',
          message: `${jsonPath} referencia "${clean}", pero no existe o está vacío (0 bytes) en el paquete .zip.`,
          target: clean,
        });
      }
      return;
    }

    if (isUnsafeAssetFilename(clean.split('/').pop())) {
      const dedupeKey = `unsafe:${clean}`;
      if (!seenMissing.has(dedupeKey)) {
        seenMissing.add(dedupeKey);
        issues.push({
          severity: 'warning',
          code: 'UNSAFE_ASSET_FILENAME',
          message: `El recurso "${clean}" contiene caracteres especiales o mayúsculas; conviene normalizarlo a minúsculas ASCII.`,
          target: clean,
        });
      }
    }
  };

  const walk = (node: unknown, path: string) => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      node.forEach((item, idx) => walk(item, `${path}[${idx}]`));
      return;
    }
    const obj = node as Record<string, unknown>;
    const blockType = typeof obj.type === 'string' ? obj.type.trim() : '';
    for (const [k, v] of Object.entries(obj)) {
      // On `controls` blocks, `icon` is a color/token (e.g. "ink", "accent", #RRGGBB), never a file path.
      if (k === 'icon' && blockType === 'controls') {
        continue;
      }
      const nextPath = path ? `${path}.${k}` : k;
      if (GENERIC_ASSET_REF_KEYS.has(k)) {
        if (typeof v === 'string') {
          checkAssetPath(v, k, nextPath);
        } else if (Array.isArray(v)) {
          v.forEach((item, idx) => {
            if (typeof item === 'string') checkAssetPath(item, k, `${nextPath}[${idx}]`);
          });
        } else if (v && typeof v === 'object') {
          walk(v, nextPath);
        }
      } else if (v && typeof v === 'object') {
        walk(v, nextPath);
      }
    }
  };

  walk(manifest, '');
  return issues;
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const parts = dataUrl.split(',');
  const base64 = parts[1] || '';
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function getExtensionFromDataUrl(
  dataUrl: string
): 'png' | 'webp' | 'jpg' | 'gif' | 'webm' | 'mp4' {
  const header = dataUrl.slice(0, 48).toLowerCase();
  if (header.includes('video/webm')) return 'webm';
  if (header.includes('video/mp4')) return 'mp4';
  if (header.includes('image/webp')) return 'webp';
  if (header.includes('image/jpeg') || header.includes('image/jpg')) return 'jpg';
  if (header.includes('image/gif')) return 'gif';
  return 'png';
}

function sanitizeSlug(str: string, maxLen = 32): string {
  return (
    str
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, maxLen) || 'layer'
  );
}

function buildClickKeyframeDef(preset: string, scale: number): Record<string, Record<string, number | string>> {
  const s = Number(clamp(scale, 1.05, 1.6).toFixed(2));
  switch (preset) {
    case 'bounce':
      return {
        '0%': { scale: 1, y: 0 },
        '35%': { scale: s, y: -6 },
        '70%': { scale: 0.94, y: 2 },
        '100%': { scale: 1, y: 0 },
      };
    case 'pulse':
      return {
        '0%': { scale: 1, opacity: 1 },
        '50%': { scale: s, opacity: 0.65 },
        '100%': { scale: 1, opacity: 1 },
      };
    case 'spin':
      return {
        '0%': { rotate: 0, scale: 1 },
        '50%': { scale: s },
        '100%': { rotate: 360, scale: 1 },
      };
    case 'wobble':
      return {
        '0%': { rotate: 0, scale: 1 },
        '25%': { rotate: -14, scale: s },
        '50%': { rotate: 12, scale: s },
        '75%': { rotate: -6, scale: 1.04 },
        '100%': { rotate: 0, scale: 1 },
      };
    case 'flip':
      return {
        '0%': { rotateY: 0, scale: 1 },
        '50%': { rotateY: 180, scale: s },
        '100%': { rotateY: 360, scale: 1 },
      };
    case 'flipX':
      return {
        '0%': { rotateX: 0, scale: 1 },
        '50%': { rotateX: 180, scale: s },
        '100%': { rotateX: 360, scale: 1 },
      };
    case 'jelly':
      return {
        '0%': { scaleX: 1, scaleY: 1 },
        '25%': { scaleX: Number((s * 1.04).toFixed(2)), scaleY: Number(Math.max(0.65, 2 - s * 1.04).toFixed(2)) },
        '50%': { scaleX: 0.92, scaleY: s },
        '75%': { scaleX: 1.05, scaleY: 0.95 },
        '100%': { scaleX: 1, scaleY: 1 },
      };
    case 'heartbeat':
      return {
        '0%': { scale: 1 },
        '20%': { scale: s },
        '40%': { scale: 1 },
        '60%': { scale: Number((1 + (s - 1) * 0.72).toFixed(2)) },
        '100%': { scale: 1 },
      };
    case 'hop':
      return {
        '0%': { y: 0, scale: 1 },
        '40%': { y: -12, scale: s },
        '75%': { y: 2, scale: 0.96 },
        '100%': { y: 0, scale: 1 },
      };
    case 'kick':
      return {
        '0%': { scale: 1, rotate: 0 },
        '30%': { scale: s, rotate: -4 },
        '65%': { scale: 0.97, rotate: 2 },
        '100%': { scale: 1, rotate: 0 },
      };
    case 'twang':
      return {
        '0%': { scaleX: 1, rotate: 0 },
        '25%': { scaleX: s, rotate: 8 },
        '55%': { scaleX: 0.94, rotate: -6 },
        '100%': { scaleX: 1, rotate: 0 },
      };
    case 'dip':
      return {
        '0%': { scale: 1, y: 0, opacity: 1 },
        '40%': { scale: 0.88, y: 4, opacity: 0.82 },
        '100%': { scale: 1, y: 0, opacity: 1 },
      };
    case 'likePop':
      return {
        '0%': { scale: 1, rotate: 0 },
        '30%': { scale: s, rotate: -10 },
        '60%': { scale: 0.94, rotate: 6 },
        '100%': { scale: 1, rotate: 0 },
      };
    case 'wake':
      return {
        '0%': { scale: 1, rotate: 0 },
        '40%': { scale: s, rotate: -8 },
        '100%': { scale: 1, rotate: 0 },
      };
    case 'needleDrop':
      return {
        '0%': { y: -8, rotate: -12, scale: 1 },
        '45%': { y: 3, rotate: 4, scale: s },
        '100%': { y: 0, rotate: 0, scale: 1 },
      };
    case 'swayKick':
      return {
        '0%': { x: 0, scaleX: 1, rotate: 0 },
        '30%': { x: 12, scaleX: s, rotate: 4 },
        '65%': { x: -4, scaleX: 0.96, rotate: -2 },
        '100%': { x: 0, scaleX: 1, rotate: 0 },
      };
    case 'softpress':
      return {
        '0%': { scale: 1 },
        '35%': { scale: 0.86, easing: 'easeOut' },
        '70%': { scale: 1.06 },
        '100%': { scale: 1 },
      };
    case 'pop':
    default:
      return {
        '0%': { scale: 1 },
        '45%': { scale: s },
        '100%': { scale: 1 },
      };
  }
}

export const COMMUNITY_LOOP_PRESETS = new Set([
  'jelly',
  'heartbeat',
  'bob',
  'twinkle',
  'orbit',
  'tilt3d',
  'tick',
  'flicker',
  'turn',
  'armlift',
  'peek',
  'caseBump',
  'vinylWobble',
  'shatter',
]);

const COMMUNITY_LOOP_DEFAULT_MS: Record<string, number> = {
  jelly: 1200,
  heartbeat: 1100,
  bob: 950,
  twinkle: 1600,
  orbit: 3200,
  tilt3d: 3600,
  tick: 1000,
  flicker: 2200,
  turn: 2600,
  armlift: 2800,
  peek: 2400,
  caseBump: 1050,
  vinylWobble: 3200,
  shatter: 3800,
};

const COMMUNITY_ENTER_PRESETS = new Set([
  'discEnter',
  'glassEnter',
  'textSlide',
  'badgePop',
  'sideL',
  'sideR',
  'webopen',
  'slideUp',
]);

function buildCommunityLoopKeyframeDef(
  preset: string,
  amount = 1
): Record<string, Record<string, number>> {
  const amp = clamp(amount, 0.1, 3);
  switch (preset) {
    case 'jelly': {
      const sx1 = Number((1 + 0.08 * amp).toFixed(2));
      const sy1 = Number(Math.max(0.7, 1 - 0.07 * amp).toFixed(2));
      const sx2 = Number(Math.max(0.7, 1 - 0.06 * amp).toFixed(2));
      const sy2 = Number((1 + 0.08 * amp).toFixed(2));
      return {
        '0%': { scaleX: 1, scaleY: 1 },
        '25%': { scaleX: sx1, scaleY: sy1 },
        '55%': { scaleX: sx2, scaleY: sy2 },
        '80%': { scaleX: Number((1 + 0.03 * amp).toFixed(2)), scaleY: Number((1 - 0.03 * amp).toFixed(2)) },
        '100%': { scaleX: 1, scaleY: 1 },
      };
    }
    case 'heartbeat': {
      const peak = Number((1 + 0.14 * amp).toFixed(2));
      const mid = Number((1 + 0.09 * amp).toFixed(2));
      return {
        '0%': { scale: 1 },
        '18%': { scale: peak },
        '34%': { scale: 1 },
        '52%': { scale: mid },
        '72%': { scale: 1 },
        '100%': { scale: 1 },
      };
    }
    case 'bob': {
      const lift = Number((-8 * amp).toFixed(1));
      return {
        '0%': { y: 0, scaleY: 1 },
        '35%': { y: lift, scaleY: Number((1 + 0.03 * amp).toFixed(2)) },
        '70%': { y: Number((2 * amp).toFixed(1)), scaleY: Number(Math.max(0.85, 1 - 0.03 * amp).toFixed(2)) },
        '100%': { y: 0, scaleY: 1 },
      };
    }
    case 'twinkle': {
      const low = Number(Math.max(0.2, 1 - 0.48 * amp).toFixed(2));
      return {
        '0%': { opacity: 1, scale: 1 },
        '50%': { opacity: low, scale: Number((1 - 0.05 * amp).toFixed(2)) },
        '100%': { opacity: 1, scale: 1 },
      };
    }
    case 'orbit': {
      const r = Number((7 * amp).toFixed(1));
      return {
        '0%': { x: r, y: 0 },
        '25%': { x: 0, y: r },
        '50%': { x: -r, y: 0 },
        '75%': { x: 0, y: -r },
        '100%': { x: r, y: 0 },
      };
    }
    case 'tilt3d': {
      const deg = Number(clamp(10 * amp, 1, 35).toFixed(1));
      return {
        '0%': { rotateX: deg, rotateY: -deg },
        '50%': { rotateX: -deg, rotateY: deg },
        '100%': { rotateX: deg, rotateY: -deg },
      };
    }
    case 'tick': {
      const deg = Number(clamp(6 * amp, 1, 30).toFixed(1));
      return {
        '0%': { rotate: -deg },
        '50%': { rotate: deg },
        '100%': { rotate: -deg },
      };
    }
    case 'flicker': {
      const dim = Number(Math.max(0.25, 1 - 0.55 * amp).toFixed(2));
      return {
        '0%': { opacity: 1 },
        '16%': { opacity: dim },
        '24%': { opacity: 0.96 },
        '58%': { opacity: Number(Math.max(0.35, 1 - 0.4 * amp).toFixed(2)) },
        '66%': { opacity: 1 },
        '100%': { opacity: 1 },
      };
    }
    case 'turn':
      return {
        '0%': { rotate: 0 },
        '100%': { rotate: 360 },
      };
    case 'armlift': {
      const deg = Number(clamp(14 * amp, 2, 36).toFixed(1));
      return {
        '0%': { rotate: 0 },
        '45%': { rotate: deg },
        '82%': { rotate: Number((deg * 0.85).toFixed(1)) },
        '100%': { rotate: 0 },
      };
    }
    case 'peek': {
      const px = Number((10 * amp).toFixed(1));
      const py = Number((-6 * amp).toFixed(1));
      return {
        '0%': { x: 0, y: 0, rotate: 0 },
        '40%': { x: px, y: py, rotate: Number(clamp(4 * amp, 1, 14).toFixed(1)) },
        '78%': { x: Number((px * 0.8).toFixed(1)), y: Number((py * 0.7).toFixed(1)), rotate: 2 },
        '100%': { x: 0, y: 0, rotate: 0 },
      };
    }
    case 'caseBump': {
      return {
        '0%': { scale: 1, y: 0 },
        '25%': { scale: Number((1 + 0.04 * amp).toFixed(2)), y: Number((-4 * amp).toFixed(1)) },
        '60%': { scale: 0.99, y: 1 },
        '100%': { scale: 1, y: 0 },
      };
    }
    case 'vinylWobble': {
      const rx = Number(clamp(3.5 * amp, 1, 15).toFixed(1));
      const ry = Number(clamp(5 * amp, 1, 20).toFixed(1));
      return {
        '0%': { rotateX: rx, rotateY: -ry },
        '50%': { rotateX: -rx, rotateY: ry },
        '100%': { rotateX: rx, rotateY: -ry },
      };
    }
    case 'shatter': {
      const dx = Number((-46 * amp).toFixed(1));
      const dy = Number((110 * amp).toFixed(1));
      return {
        '0%': { x: 0, y: 0, rotate: 0, scale: 1, opacity: 1 },
        '10%': { x: -3, y: 2, rotate: -2, scale: 1, opacity: 1 },
        '28%': { x: dx, y: -24, rotate: -24, scale: 1.03, opacity: 1 },
        '68%': { x: Number((dx * 1.6).toFixed(1)), y: dy, rotate: -64, scale: 0.88, opacity: 0.45 },
        '78%': { x: 0, y: 0, rotate: 0, scale: 0.65, opacity: 0 },
        '100%': { x: 0, y: 0, rotate: 0, scale: 1, opacity: 1 },
      };
    }
    default:
      return {
        '0%': { scale: 1 },
        '50%': { scale: Number((1 + 0.08 * amp).toFixed(2)) },
        '100%': { scale: 1 },
      };
  }
}

function buildEnterKeyframeDef(preset: string): Record<string, Record<string, number>> {
  switch (preset) {
    case 'rise':
      return { from: { y: 24, opacity: 0 }, to: { y: 0, opacity: 1 } };
    case 'drop':
      return { from: { y: -24, opacity: 0 }, to: { y: 0, opacity: 1 } };
    case 'zoom':
      return { from: { scale: 0.72, opacity: 0 }, to: { scale: 1, opacity: 1 } };
    case 'slideStart':
      return { from: { x: -40, opacity: 0 }, to: { x: 0, opacity: 1 } };
    case 'slideEnd':
      return { from: { x: 40, opacity: 0 }, to: { x: 0, opacity: 1 } };
    case 'discEnter':
      return {
        '0%': { scale: 0.9, opacity: 0, blur: 10 },
        '62%': { scale: 1.02, opacity: 1, blur: 0 },
        '100%': { scale: 1, opacity: 1, blur: 0 },
      };
    case 'glassEnter':
      return {
        '0%': { scale: 0.93, opacity: 0 },
        '100%': { scale: 1, opacity: 1 },
      };
    case 'textSlide':
      return {
        '0%': { y: 12, opacity: 0, blur: 6 },
        '100%': { y: 0, opacity: 1, blur: 0 },
      };
    case 'badgePop':
      return {
        '0%': { scale: 0.85, opacity: 0 },
        '60%': { scale: 1.06, opacity: 1 },
        '100%': { scale: 1, opacity: 1 },
      };
    case 'sideL':
      return {
        '0%': { x: 46, opacity: 0, scale: 0.9 },
        '100%': { x: 0, opacity: 1, scale: 1 },
      };
    case 'sideR':
      return {
        '0%': { x: -46, opacity: 0, scale: 0.9 },
        '100%': { x: 0, opacity: 1, scale: 1 },
      };
    case 'webopen':
      return {
        '0%': { scale: 0.4, rotate: -10, opacity: 0 },
        '72%': { scale: 1.05, rotate: 2, opacity: 1 },
        '100%': { scale: 1, rotate: 0, opacity: 1 },
      };
    case 'slideUp':
      return {
        '0%': { y: 46, opacity: 0, blur: 10, scale: 0.96 },
        '100%': { y: 0, opacity: 1, blur: 0, scale: 1 },
      };
    case 'fade':
    default:
      return { from: { opacity: 0 }, to: { opacity: 1 } };
  }
}

/**
 * Ensures sheet surfaces meet Mochy's >= 86% (0xDC) alpha legibility rule without overwriting valid >= 0xDC alpha.
 */
function clampSheetSurfaceAlpha(color: string, issues?: ValidationIssue[]): string {
  const c = color.trim();
  if (/^#[0-9a-fA-F]{8}$/.test(c)) {
    const alpha = parseInt(c.slice(1, 3), 16);
    if (alpha < 0xdc) {
      issues?.push({
        severity: 'warning',
        code: 'SHEET_SURFACE_ALPHA_RAISED',
        message: `sheet.surface (${c}) tenía opacidad inferior a 86%; Mochy la ajusta a #DC${c.slice(3).toUpperCase()} para mantener legibilidad.`,
        target: 'sheet.surface',
      });
      return `#DC${c.slice(3).toUpperCase()}`;
    }
    return c.toUpperCase();
  }
  if (/^#[0-9a-fA-F]{6}$/.test(c)) return c.toUpperCase();
  return '#DC15151C';
}

function buildCallerFields(layer: LayerNode): Record<string, unknown> {
  const p = layer.props;
  const ct: MochyCallerType =
    p.callerType ||
    (p.sheetPage
      ? 'sheetPage'
      : p.openSheet
      ? 'openSheet'
      : p.sheet
      ? 'sheet'
      : p.route
      ? 'route'
      : p.toggle
      ? 'toggle'
      : p.setKey
      ? 'set'
      : p.toggleSetting
      ? 'toggleSetting'
      : p.setSettingKey
      ? 'setSetting'
      : p.link
      ? 'link'
      : p.page
      ? 'page'
      : p.search
      ? 'search'
      : 'action');

  switch (ct) {
    case 'sheet':
      return { sheet: (p.sheet || '').trim() };
    case 'sheetPage':
      return { sheetPage: (p.sheetPage || '').trim() };
    case 'openSheet':
      return { openSheet: (p.openSheet || '').trim() };
    case 'route':
      return { route: (p.route || '').trim() };
    case 'toggle':
      return { toggle: (p.toggle || '').trim().replace(/^\$/, '') };
    case 'set':
      return { set: { key: (p.setKey || '').trim().replace(/^\$/, ''), value: p.setValue ?? 'dark' } };
    case 'toggleSetting': {
      const entry = findSafeSettingEntry(p.toggleSetting);
      return { toggleSetting: entry ? entry.key : (p.toggleSetting || '').trim() };
    }
    case 'setSetting': {
      const entry = findSafeSettingEntry(p.setSettingKey);
      return {
        setSetting: {
          key: entry ? entry.key : (p.setSettingKey || '').trim(),
          value: p.setSettingValue ?? '',
        },
      };
    }
    case 'link':
      return { link: (p.link || '').trim() };
    case 'page':
      return { page: (p.page || '').trim() };
    case 'search':
      return { search: (p.search || '').trim() };
    case 'action':
    default:
      return { action: (p.action || 'like').trim() };
  }
}

function buildCallerFieldsFromConfig(item: MochyCallerFields, legacyTarget?: string): Record<string, unknown> {
  const ct: MochyCallerType =
    item.callerType ||
    (item.sheetPage
      ? 'sheetPage'
      : item.openSheet
      ? 'openSheet'
      : item.sheet
      ? 'sheet'
      : item.route
      ? 'route'
      : item.toggle
      ? 'toggle'
      : item.setKey
      ? 'set'
      : item.toggleSetting
      ? 'toggleSetting'
      : item.setSettingKey
      ? 'setSetting'
      : item.link
      ? 'link'
      : item.page
      ? 'page'
      : item.search
      ? 'search'
      : 'action');

  switch (ct) {
    case 'sheet':
      return { sheet: (item.sheet || legacyTarget || '').trim() };
    case 'sheetPage':
      return { sheetPage: (item.sheetPage || legacyTarget || '').trim() };
    case 'openSheet':
      return { openSheet: (item.openSheet || legacyTarget || '').trim() };
    case 'route':
      return { route: (item.route || legacyTarget || '').trim() };
    case 'toggle':
      return { toggle: (item.toggle || legacyTarget || '').trim().replace(/^\$/, '') };
    case 'set':
      return {
        set: {
          key: (item.setKey || legacyTarget || '').trim().replace(/^\$/, ''),
          value: item.setValue ?? 'dark',
        },
      };
    case 'toggleSetting': {
      const entry = findSafeSettingEntry(item.toggleSetting || legacyTarget);
      return { toggleSetting: entry ? entry.key : (item.toggleSetting || legacyTarget || '').trim() };
    }
    case 'setSetting': {
      const entry = findSafeSettingEntry(item.setSettingKey);
      return {
        setSetting: {
          key: entry ? entry.key : (item.setSettingKey || '').trim(),
          value: item.setSettingValue ?? legacyTarget ?? '',
        },
      };
    }
    case 'link':
      return { link: (item.link || legacyTarget || '').trim() };
    case 'page':
      return { page: (item.page || legacyTarget || '').trim() };
    case 'search':
      return { search: (item.search || legacyTarget || '').trim() };
    case 'action':
    default:
      return { action: (item.action || legacyTarget || '').trim() };
  }
}

function buildMochyBlockFromLayer(
  layer: LayerNode,
  assetPathMap: Map<string, string>,
  buttonImgPathMap: Map<string, string>,
  buttonImgOnPathMap: Map<string, string>,
  coverFramePathMap: Map<string, string>,
  coverMediaPathMap: Map<string, string>,
  keyframesMap: Record<string, unknown>,
  parentOrigin: { cx: number; cy: number } | null,
  issues: ValidationIssue[],
  forceWidthWrapper = false
): Record<string, unknown> | null {
  if (!layer.visible && !layer.when) {
    return null;
  }

  const registerEventAnim = (ev: LayerEventAnimation) => {
    const cScale = clamp(ev.scale ?? 1.2, 1.05, 1.6);
    const cDur = clamp(Math.round(ev.duration ?? 420), 100, 2000);
    const cEase = ev.easing || 'back';
    const kfName = `click_${ev.preset}_${Math.round(cScale * 100)}`;
    if (!keyframesMap[kfName] && Object.keys(keyframesMap).length < MOCHY_LIMITS.MAX_KEYFRAME_SETS) {
      keyframesMap[kfName] = buildClickKeyframeDef(ev.preset, cScale);
    }
    return keyframesMap[kfName]
      ? { keyframes: kfName, duration: cDur, easing: cEase }
      : { keyframes: buildClickKeyframeDef(ev.preset, cScale), duration: cDur, easing: cEase };
  };

  const applyMetaAndPosition = (
    target: Record<string, unknown>,
    skipOffsets = false
  ): Record<string, unknown> => {
    if (!skipOffsets && parentOrigin) {
      const centerX = layer.x + layer.width / 2;
      const centerY = layer.y + layer.height / 2;
      const offsetX = Math.round(centerX - parentOrigin.cx);
      const offsetY = Math.round(centerY - parentOrigin.cy);
      if (
        Math.abs(offsetX) > MOCHY_LIMITS.MAX_ROOT_OFFSET ||
        Math.abs(offsetY) > MOCHY_LIMITS.MAX_ROOT_OFFSET
      ) {
        issues.push({
          severity: 'error',
          code: 'OFFSET_OUT_OF_RANGE',
          layerId: layer.id,
          field: 'position',
          message: `Capa "${layer.name}" necesita desplazamiento (${offsetX}, ${offsetY}) fuera del rango ±400 dp de Mochy; muévela más cerca del centro o agrúpala.`,
          target: layer.name,
        });
      }
      if (offsetX !== 0) target.x = offsetX;
      if (offsetY !== 0) target.y = offsetY;
    }

    if (layer.rotate !== 0) target.rotate = clamp(Math.round(layer.rotate), -180, 180);
    if (layer.scale !== 1) target.scale = Number(clamp(layer.scale, 0, 5).toFixed(2));
    if (layer.opacity !== 1) target.opacity = Number(clamp(layer.opacity, 0, 1).toFixed(2));
    if (layer.filters.blur > 0 && layer.type !== 'blur') {
      target.blur = clamp(Math.round(layer.filters.blur), 0, 60);
    }
    if (layer.originX !== 0.5 || layer.originY !== 0.5) {
      target.originX = Number(clamp(layer.originX, 0, 1).toFixed(2));
      target.originY = Number(clamp(layer.originY, 0, 1).toFixed(2));
    }
    if (layer.when) {
      const nw = normalizeMochyWhen(layer.when).value;
      if (nw) target.when = nw;
    }
    if (layer.part) target.part = sanitizeSlug(layer.part);
    if (layer.styleClass?.trim()) target.class = layer.styleClass.trim();
    if (layer.props.grow) target.grow = true;

    const compileSingleLoop = (spec: {
      preset?: string;
      keyframes?: string;
      clock?: string;
      speed?: number;
      amount?: number;
      duration?: number;
      repeat?: string;
      easing?: string;
      run?: string;
    }): unknown => {
      if (spec.keyframes && keyframesMap[spec.keyframes]) {
        const obj: Record<string, unknown> = {
          keyframes: spec.keyframes,
          duration: clamp(Math.round(spec.duration ?? 1400), 120, 30000),
        };
        if (spec.repeat && spec.repeat !== 'loop') obj.repeat = spec.repeat;
        if (spec.easing && spec.easing !== 'smooth') obj.easing = spec.easing;
        if (spec.clock && spec.clock !== 'time') obj.clock = spec.clock;
        if (spec.run === 'always') obj.run = 'always';
        return obj;
      }
      if (!spec.preset) return null;
      if (COMMUNITY_LOOP_PRESETS.has(spec.preset)) {
        const amt = clamp(spec.amount ?? 1, 0, 3);
        const kfKey = `loop_${spec.preset}_${Math.round(amt * 100)}`;
        if (!keyframesMap[kfKey] && Object.keys(keyframesMap).length < MOCHY_LIMITS.MAX_KEYFRAME_SETS) {
          keyframesMap[kfKey] = buildCommunityLoopKeyframeDef(spec.preset, amt);
        }
        const defaultEase = spec.preset === 'turn' ? 'linear' : 'smooth';
        const chosenEase = spec.easing || defaultEase;
        const obj: Record<string, unknown> = {
          keyframes: keyframesMap[kfKey] ? kfKey : buildCommunityLoopKeyframeDef(spec.preset, amt),
          duration: clamp(Math.round(spec.duration ?? COMMUNITY_LOOP_DEFAULT_MS[spec.preset] ?? 1200), 120, 30000),
        };
        if (spec.repeat && spec.repeat !== 'loop') obj.repeat = spec.repeat;
        if (chosenEase !== 'smooth') obj.easing = chosenEase;
        if (spec.clock && spec.clock !== 'time') obj.clock = spec.clock;
        if (spec.run === 'always') obj.run = 'always';
        return obj;
      }
      const hasCustomAnimate =
        (spec.clock && spec.clock !== 'time') ||
        (spec.speed !== undefined && spec.speed !== 1) ||
        (spec.amount !== undefined && spec.amount !== 1) ||
        spec.duration !== undefined ||
        (spec.repeat && spec.repeat !== 'loop') ||
        (spec.easing && spec.easing !== 'smooth') ||
        spec.run === 'always';
      if (hasCustomAnimate) {
        const animObj: Record<string, unknown> = { type: spec.preset };
        if (spec.clock && spec.clock !== 'time') animObj.clock = spec.clock;
        if (spec.speed !== undefined && spec.speed !== 1) {
          animObj.speed = Number(clamp(spec.speed, 0.1, 4).toFixed(2));
        }
        if (spec.amount !== undefined && spec.amount !== 1) {
          animObj.amount = Number(clamp(spec.amount, 0, 3).toFixed(2));
        }
        if (spec.duration !== undefined) {
          animObj.duration = clamp(Math.round(spec.duration), 120, 30000);
        }
        if (spec.repeat && spec.repeat !== 'loop') animObj.repeat = spec.repeat;
        if (spec.easing && spec.easing !== 'smooth') animObj.easing = spec.easing;
        if (spec.run === 'always') animObj.run = 'always';
        return animObj;
      }
      return spec.preset;
    };

    // Section 1: Continuous loop(s) (`animate`)
    const compiledLoops: unknown[] = [];
    if (layer.animate || layer.animateKeyframeName) {
      const primary = compileSingleLoop({
        preset: layer.animate,
        keyframes: layer.animateKeyframeName,
        clock: layer.animateClock,
        speed: layer.animateSpeed,
        amount: layer.animateAmount,
        duration: layer.animateDuration,
        repeat: layer.animateRepeat,
        easing: layer.animateEasing,
        run: layer.animateRun,
      });
      if (primary) compiledLoops.push(primary);
    }
    if (layer.animateLoops && layer.animateLoops.length > 0) {
      for (const extraLoop of layer.animateLoops) {
        if (compiledLoops.length >= MOCHY_LIMITS.MAX_ANIMATE_LOOPS) break;
        const item = compileSingleLoop(extraLoop);
        if (item) compiledLoops.push(item);
      }
    }
    if (compiledLoops.length === 1) {
      target.animate = compiledLoops[0];
    } else if (compiledLoops.length > 1) {
      target.animate = compiledLoops;
    }

    // Section 1B: Static 3D Tilt (`rotateX` / `rotateY`) as a 2-identical-pose keyframe (`duration: 100`, `repeat: "once"`).
    // Verified in 07-hallazgos-parser-real.md: every block accepts `animate` and poses accept `rotateX`/`rotateY` (-360..360).
    // Static non-GIF, non-dynamic rasters within ±45° keep baked homography PNG and skip the pose to avoid double tilt.
    const trimmedAssetName = layer.assetFilename?.trim() || '';
    const isDynamicTokenRaster =
      layer.type === 'raster' && /^\{[a-zA-Z0-9_]+\}$/.test(trimmedAssetName);
    const isAnimatedGifRaster =
      layer.type === 'raster' &&
      Boolean(layer.rasterDataUrl && /^data:image\/gif/i.test(layer.rasterDataUrl));
    const rawRx = layer.rotateX ?? 0;
    const rawRy = layer.rotateY ?? 0;
    const usesBakedRasterPerspective =
      layer.type === 'raster' &&
      !isAnimatedGifRaster &&
      !isDynamicTokenRaster &&
      Boolean(layer.rasterDataUrl) &&
      Math.abs(rawRx) <= 45 &&
      Math.abs(rawRy) <= 45;
    if (!usesBakedRasterPerspective) {
      const rxBase = clamp(rawRx, -180, 180);
      const ryBase = clamp(rawRy, -180, 180);
      const rxCombined = layer.flipV ? (rxBase > 0 ? rxBase - 180 : rxBase + 180) : rxBase;
      const ryCombined = layer.flipH ? (ryBase > 0 ? ryBase - 180 : ryBase + 180) : ryBase;
      const rx = Number(clamp(rxCombined, -180, 180).toFixed(1));
      const ry = Number(clamp(ryCombined, -180, 180).toFixed(1));
      if (Math.abs(rx) >= 0.5 || Math.abs(ry) >= 0.5) {
        const pose: Record<string, number> = {};
        if (rx !== 0) pose.rotateX = rx;
        if (ry !== 0) pose.rotateY = ry;
        const perspDef = { '0%': { ...pose }, '100%': { ...pose } };
        const fmtKey = (v: number) => {
          const rounded = Number.isInteger(v) ? String(v) : String(v).replace('.', 'p');
          return rounded.replace('-', 'n');
        };
        const perspKey = `persp_rx${fmtKey(rx)}_ry${fmtKey(ry)}`;
        if (
          !keyframesMap[perspKey] &&
          Object.keys(keyframesMap).length < MOCHY_LIMITS.MAX_KEYFRAME_SETS
        ) {
          keyframesMap[perspKey] = perspDef;
        }
        const perspAnim = keyframesMap[perspKey]
          ? { keyframes: perspKey, duration: 100, repeat: 'once', run: 'always' }
          : { keyframes: perspDef, duration: 100, repeat: 'once', run: 'always' };
        if (target.animate) {
          if (Array.isArray(target.animate)) {
            if (target.animate.length >= MOCHY_LIMITS.MAX_ANIMATE_LOOPS) {
              issues.push({
                severity: 'warning',
                code: 'FIELD_NOT_EXPORTED',
                layerId: layer.id,
                field: 'rotateX/rotateY',
                target: layer.name,
                message: `Capa "${layer.name}" ya tiene ${MOCHY_LIMITS.MAX_ANIMATE_LOOPS} bucles animate (límite de Mochy); la inclinación 3D estática no cupo y se omitió.`,
              });
            } else {
              target.animate = [...target.animate, perspAnim];
            }
          } else {
            target.animate = [target.animate, perspAnim];
          }
        } else {
          target.animate = perspAnim;
        }
      }
    }

    // Section 2A: Entrance & Song Change (`enter`)
    const enterType = layer.enter || (layer.enterOnSong ? 'fade' : '');
    if (enterType) {
      const isCommunityEnter = COMMUNITY_ENTER_PRESETS.has(enterType);
      const hasCustomTiming =
        Boolean(layer.enterOnSong) ||
        (layer.enterDuration !== undefined && layer.enterDuration !== 450) ||
        (layer.enterDelay !== undefined && layer.enterDelay > 0);
      const hasCustomEasing = Boolean(layer.enterEasing && layer.enterEasing !== 'smooth');

      if (isCommunityEnter || hasCustomEasing) {
        const kfName = `enter_${enterType}`;
        if (!keyframesMap[kfName] && Object.keys(keyframesMap).length < MOCHY_LIMITS.MAX_KEYFRAME_SETS) {
          keyframesMap[kfName] = buildEnterKeyframeDef(enterType);
        }
        const enterObj: Record<string, unknown> = {
          keyframes: keyframesMap[kfName] ? kfName : buildEnterKeyframeDef(enterType),
        };
        if (layer.enterEasing && layer.enterEasing !== 'smooth') {
          enterObj.easing = layer.enterEasing;
        } else if (enterType === 'webopen') {
          enterObj.easing = 'elastic';
        }
        if (layer.enterDuration !== undefined) enterObj.duration = clamp(Math.round(layer.enterDuration), 100, 3000);
        if (layer.enterDelay && layer.enterDelay > 0) enterObj.delay = clamp(Math.round(layer.enterDelay), 0, 3000);
        if (layer.enterOnSong) enterObj.on = 'song';
        target.enter = enterObj;
      } else if (hasCustomTiming) {
        const enterObj: Record<string, unknown> = { type: enterType };
        if (layer.enterDelay && layer.enterDelay > 0) enterObj.delay = clamp(Math.round(layer.enterDelay), 0, 3000);
        if (layer.enterDuration !== undefined && layer.enterDuration !== 450) {
          enterObj.duration = clamp(Math.round(layer.enterDuration), 100, 3000);
        }
        if (layer.enterOnSong) enterObj.on = 'song';
        target.enter = enterObj;
      } else {
        target.enter = enterType;
      }
    }

    // Section 3: Reactive states (`states` + `transition`)
    const statesObj: Record<string, Record<string, number>> = {};
    if (layer.states && layer.states.length > 0) {
      for (const st of layer.states.slice(0, MOCHY_LIMITS.MAX_STATES_PER_BLOCK)) {
        const cond = normalizeMochyWhen(st.when).value;
        if (!cond) continue;
        const pose: Record<string, number> = {};
        if (st.scale !== undefined && st.scale !== 1) pose.scale = Number(clamp(st.scale, 0, 5).toFixed(2));
        if (st.scaleX !== undefined && st.scaleX !== 1) pose.scaleX = Number(clamp(st.scaleX, 0, 5).toFixed(2));
        if (st.scaleY !== undefined && st.scaleY !== 1) pose.scaleY = Number(clamp(st.scaleY, 0, 5).toFixed(2));
        if (st.opacity !== undefined && st.opacity !== 1) pose.opacity = Number(clamp(st.opacity, 0, 1).toFixed(2));
        if (st.x !== undefined && st.x !== 0) pose.x = clamp(Math.round(st.x), -400, 400);
        if (st.y !== undefined && st.y !== 0) pose.y = clamp(Math.round(st.y), -400, 400);
        if (st.rotate !== undefined && st.rotate !== 0) pose.rotate = clamp(Math.round(st.rotate), -180, 180);
        if (st.rotateX !== undefined && st.rotateX !== 0) pose.rotateX = clamp(Math.round(st.rotateX), -360, 360);
        if (st.rotateY !== undefined && st.rotateY !== 0) pose.rotateY = clamp(Math.round(st.rotateY), -360, 360);
        if (st.blur !== undefined && st.blur > 0) pose.blur = clamp(Math.round(st.blur), 0, 60);
        if (Object.keys(pose).length > 0) {
          statesObj[cond] = pose;
        }
      }
    }
    if (
      !statesObj['@paused'] &&
      (layer.pausedStateScale !== undefined ||
        layer.pausedStateOpacity !== undefined ||
        layer.pausedStateY !== undefined)
    ) {
      const paused: Record<string, number> = {};
      if (layer.pausedStateScale !== undefined) paused.scale = layer.pausedStateScale;
      if (layer.pausedStateOpacity !== undefined) paused.opacity = layer.pausedStateOpacity;
      if (layer.pausedStateY !== undefined) paused.y = layer.pausedStateY;
      statesObj['@paused'] = paused;
    }

    // Section 2B: Events (`on`)
    const onObj: Record<string, unknown> = {};
    if (layer.eventAnimations) {
      (Object.keys(layer.eventAnimations) as MochyEventName[]).forEach((evKey) => {
        const ev = layer.eventAnimations?.[evKey];
        if (ev && ev.preset !== 'none') {
          onObj[evKey] = registerEventAnim(ev);
        }
      });
    }

    if (layer.clickAnimation && layer.clickAnimation !== 'none') {
      const cScale = clamp(layer.clickScale ?? 1.2, 1.05, 1.6);
      const cDur = clamp(Math.round(layer.clickDuration ?? 420), 100, 2000);
      const cEase = layer.clickEasing || 'back';
      const eventAnim = registerEventAnim({
        preset: layer.clickAnimation,
        scale: cScale,
        duration: cDur,
        easing: cEase,
      });

      const action = layer.props.action || '';
      if (layer.type === 'button' || Boolean(layer.props.callerType)) {
        if (action === 'like') {
          if (!onObj.like) onObj.like = eventAnim;
          if (!onObj.unlike) onObj.unlike = eventAnim;
          if (layer.type === 'button' && !statesObj['@liked']) {
            statesObj['@liked'] = { scale: Number(clamp(1 + (cScale - 1) * 0.3, 1, 1.3).toFixed(2)) };
          }
        } else if (action === 'playPause') {
          if (!onObj.play) onObj.play = eventAnim;
          if (!onObj.pause) onObj.pause = eventAnim;
        } else if (action === 'next' || action === 'previous') {
          if (!onObj.song) onObj.song = eventAnim;
        } else if (action === 'queue') {
          if (!onObj.queue) onObj.queue = eventAnim;
          if (!onObj.open) onObj.open = eventAnim;
        } else if (action === 'shuffle') {
          if (!onObj.open) onObj.open = eventAnim;
          if (layer.type === 'button' && !statesObj['@shuffle']) {
            statesObj['@shuffle'] = { scale: Number(clamp(1 + (cScale - 1) * 0.3, 1, 1.3).toFixed(2)) };
          }
        } else if (action === 'repeat') {
          if (!onObj.open) onObj.open = eventAnim;
          if (layer.type === 'button' && !statesObj['@repeat']) {
            statesObj['@repeat'] = { scale: Number(clamp(1 + (cScale - 1) * 0.3, 1, 1.3).toFixed(2)) };
          }
        } else {
          if (!onObj.open) onObj.open = eventAnim;
          if (layer.type === 'button' && !onObj.song) onObj.song = eventAnim;
        }
      } else if (layer.type === 'controls') {
        if (!onObj.play) onObj.play = eventAnim;
        if (!onObj.pause) onObj.pause = eventAnim;
      } else {
        if (!onObj.song) onObj.song = eventAnim;
      }
    }

    if (Object.keys(onObj).length > 0) {
      target.on = onObj;
    }

    if (Object.keys(statesObj).length > 0) {
      target.states = statesObj;
      if (layer.stateTransition === 'instant') {
        target.transition = 0;
      } else if (layer.stateTransition === 'custom') {
        target.transition = {
          duration: clamp(Math.round(layer.stateTransitionDuration ?? 450), 100, 2000),
          easing: layer.stateTransitionEasing || 'smooth',
        };
      } else {
        target.transition = 'spring';
      }
    }

    return target;
  };

  const needsExplicitBoxChrome = (
    supportsOwnFill = false,
    supportsOwnGlass = false
  ): boolean =>
    (!supportsOwnGlass && layer.filters.glassFrost > 0) ||
    (layer.props.strokeWidth !== undefined && layer.props.strokeWidth > 0) ||
    Boolean(layer.filters.dropShadow) ||
    Boolean(layer.props.gradientColors && layer.props.gradientColors.length >= 2) ||
    (!supportsOwnFill && Boolean(layer.props.fillColor && layer.props.fillColor !== 'none'));

  // Mochy Android ignores `width` directly on text/metadata/slider/visualizer/controls/lyrics/queue/bottomBar
  // blocks and children in horizontal `scroll`; wrap them in a `box` with `width` and explicit `corner: 0`
  // (holding `x`/`y`, metadata/animations, and any box-only chrome) so Android does not apply default corner=22.
  const finalizeLeafOrChromeBlock = (
    innerBlock: Record<string, unknown>,
    supportsOwnFill = false,
    supportsOwnGlass = false
  ): Record<string, unknown> => {
    const needsWidthWrapper =
      (parentOrigin !== null || forceWidthWrapper) && WIDTHLESS_BLOCK_TYPES.has(layer.type);
    const needsChrome = needsExplicitBoxChrome(supportsOwnFill, supportsOwnGlass);
    const hasCallerWrapper = Boolean(layer.props.callerType);
    if (!needsWidthWrapper && !needsChrome && !hasCallerWrapper) {
      return applyMetaAndPosition(innerBlock);
    }
    const wrapper: Record<string, unknown> = {
      type: 'box',
      width: clamp(Math.round(layer.width), 8, 600),
      padding: 0,
      gap: 0,
      corner: needsChrome ? clamp(Math.round(layer.corner), 0, 300) : 0,
      ...(hasCallerWrapper ? buildCallerFields(layer) : {}),
      ...(!supportsOwnGlass && layer.filters.glassFrost > 0
        ? { glass: clamp(Math.round(layer.filters.glassFrost), 0, 60) }
        : {}),
      ...(!supportsOwnFill && layer.props.fillColor && layer.props.fillColor !== 'none'
        ? { fill: layer.props.fillColor }
        : {}),
      ...(layer.props.gradientColors && layer.props.gradientColors.length >= 2
        ? {
            colors: layer.props.gradientColors.slice(0, 6),
            gradient: layer.props.gradientDir || 'vertical',
          }
        : {}),
      ...(layer.props.strokeWidth && layer.props.strokeWidth > 0
        ? {
            stroke: clamp(layer.props.strokeWidth, 0.5, 20),
            strokeColor: layer.props.strokeColor || '#33FFFFFF',
          }
        : {}),
      ...(layer.filters.dropShadow ? { shadow: true } : {}),
      blocks: [innerBlock],
    };
    return applyMetaAndPosition(wrapper);
  };

  const finalizeNativeBlock = (block: Record<string, unknown>): Record<string, unknown> => {
    return applyMetaAndPosition(block);
  };

  switch (layer.type) {
    case 'raster': {
      const rawToken = layer.assetFilename?.trim() || '';
      const normalizedToken = rawToken === '{nextCover2}' ? '{next2Cover}' : rawToken;
      const dynamicCoverToken =
        normalizedToken && /^\{[a-zA-Z0-9_]+\}$/.test(normalizedToken)
          ? normalizedToken
          : undefined;
      const imgPath = dynamicCoverToken || assetPathMap.get(layer.id);
      if (!imgPath) return null;
      const w = clamp(Math.round(layer.width), 8, 600);
      const h = clamp(Math.round(layer.height), 8, 600);
      const corner = clamp(Math.round(layer.corner), 0, 80);
      const imgBlock: Record<string, unknown> = {
        type: 'image',
        image: imgPath,
        width: w,
        height: h,
        corner,
        fit: layer.props.coverFit || (dynamicCoverToken ? 'crop' : 'fit'),
        ...(layer.props.color && layer.props.color !== 'none' ? { tint: layer.props.color } : {}),
      };
      const hasCaller = Boolean(layer.props.callerType);
      const needsBoxChrome =
        hasCaller ||
        (layer.props.strokeWidth && layer.props.strokeWidth > 0) ||
        layer.filters.dropShadow;
      if (needsBoxChrome) {
        const chromeBox: Record<string, unknown> = {
          type: 'box',
          width: w,
          height: h,
          padding: 0,
          gap: 0,
          corner,
          ...(hasCaller ? buildCallerFields(layer) : {}),
          ...(layer.props.strokeWidth && layer.props.strokeWidth > 0
            ? {
                stroke: clamp(layer.props.strokeWidth, 0.5, 20),
                strokeColor: layer.props.strokeColor || '#33FFFFFF',
              }
            : {}),
          ...(layer.filters.dropShadow ? { shadow: true } : {}),
          blocks: [imgBlock],
        };
        return applyMetaAndPosition(chromeBox);
      }
      return finalizeNativeBlock(imgBlock);
    }
    case 'cover': {
      const obj: Record<string, unknown> = {
        type: 'cover',
        shape: layer.props.coverShape || 'rounded',
        width: clamp(Math.round(layer.width), 16, 600),
        height: clamp(Math.round(layer.height), 16, 800),
        corner: clamp(Math.round(layer.corner), 0, 80),
      };
      if (layer.props.coverAspect && layer.props.coverAspect !== '1:1') {
        obj.aspect = layer.props.coverAspect;
      }
      if (layer.props.coverFit && layer.props.coverFit !== 'crop') {
        obj.fit = layer.props.coverFit;
      }
      if (layer.props.spin) {
        obj.spin = true;
        if (layer.props.spinSpeed && layer.props.spinSpeed !== 1) {
          obj.spinSpeed = Number(clamp(layer.props.spinSpeed, 0.1, 4).toFixed(2));
        }
      }
      if (layer.props.coverShadow || layer.filters.dropShadow) obj.shadow = true;
      const coverMediaList: string[] = [...(layer.props.media || [])];
      const coverLoopPath = coverMediaPathMap.get(layer.id);
      if (coverLoopPath) coverMediaList.push(coverLoopPath);
      if (layer.props.coverMediaCustomUrl?.trim()) {
        const customUrl = layer.props.coverMediaCustomUrl.trim();
        const isHttps = /^https:\/\//i.test(customUrl);
        const isHttp = /^http:\/\//i.test(customUrl);
        if (isHttp) {
          issues.push({
            severity: 'error',
            code: 'UNSAFE_OR_INVALID_LINK',
            layerId: layer.id,
            message: `Portada "${layer.name}" (${customUrl}): Mochy exige enlaces https:// (http:// no permitido).`,
            target: customUrl,
          });
        } else if (!isHttps && /\.(webm|mp4|mov|avi|m3u8)(\?|#|$)/i.test(customUrl)) {
          issues.push({
            severity: 'error',
            code: 'VIDEO_NOT_SUPPORTED_IN_ZIP',
            layerId: layer.id,
            message: `Portada "${layer.name}" (${customUrl}): Mochy no desempaqueta .webm/.mp4 del ZIP. Usa .webp/.gif local en loops/ o URL https:// (.mp4/.webm/.m3u8).`,
            target: customUrl,
          });
        } else {
          if (isHttps && /\.webm(\?|#|$)/i.test(customUrl)) {
            issues.push({
              severity: 'warning',
              code: 'WEBM_ALPHA_WARNING',
              layerId: layer.id,
              message: `Portada "${layer.name}" (${customUrl}): .webm vía https:// funciona como video remoto, pero VP9 suele perder canal alfa en Android; para overlays transparentes usa .webp animado o .gif.`,
              target: customUrl,
            });
          }
          coverMediaList.push(customUrl);
        }
      }
      if (coverMediaList.length > 4) {
        issues.push({
          severity: 'error',
          code: 'TOO_MANY_MEDIA_ENTRIES',
          layerId: layer.id,
          message: `Portada "${layer.name}" tiene ${coverMediaList.length} fuentes en media; Mochy permite máximo 4.`,
          target: layer.name,
        });
      }
      if (coverMediaList.length > 0) {
        obj.media = coverMediaList.length === 1 ? coverMediaList[0] : coverMediaList;
      }
      const framePath = coverFramePathMap.get(layer.id);
      if (framePath) obj.frame = framePath;
      return finalizeNativeBlock(obj);
    }
    case 'title':
    case 'artist':
    case 'album': {
      return finalizeLeafOrChromeBlock({
        type: layer.type,
        size: clamp(Math.round(layer.props.fontSize || 20), 8, 72),
        weight: layer.props.fontWeight || 'bold',
        color: layer.props.color || 'ink',
        align: layer.props.align || 'center',
        lines: clamp(layer.props.lines || 1, 1, 4),
        ...(layer.props.upper ? { upper: true } : {}),
        ...(layer.props.letterSpacing !== undefined && layer.props.letterSpacing !== 0
          ? { spacing: Number(clamp(layer.props.letterSpacing, -0.1, 1).toFixed(2)) }
          : {}),
      });
    }
    case 'text': {
      return finalizeLeafOrChromeBlock({
        type: 'text',
        text: (layer.props.text || 'Mochy Music').slice(0, MOCHY_LIMITS.MAX_TEXT_LEN),
        size: clamp(Math.round(layer.props.fontSize || 14), 8, 72),
        weight: layer.props.fontWeight || 'medium',
        color: layer.props.color || 'inkSoft',
        align: layer.props.align || 'center',
        lines: clamp(layer.props.lines || 1, 1, 4),
        ...(layer.props.upper ? { upper: true } : {}),
        ...(layer.props.letterSpacing !== undefined && layer.props.letterSpacing !== 0
          ? { spacing: Number(clamp(layer.props.letterSpacing, -0.1, 1).toFixed(2)) }
          : {}),
      });
    }
    case 'time': {
      return finalizeLeafOrChromeBlock({
        type: 'time',
        show: layer.props.timeShow || 'elapsed',
        size: clamp(Math.round(layer.props.fontSize || 13), 8, 72),
        weight: layer.props.fontWeight || 'semibold',
        color: layer.props.color || 'inkSoft',
        align: layer.props.align || 'center',
      });
    }
    case 'lyrics': {
      const style = layer.props.lyricsStyle || 'flow';
      const isMochy = style === 'mochy';
      const isFlow = style === 'flow';
      const obj: Record<string, unknown> = {
        type: 'lyrics',
        style: style === 'expressive' ? undefined : style,
        height: isMochy
          ? clamp(Math.round(layer.height), 40, 1200)
          : isFlow
          ? clamp(Math.round(layer.height), 16, 800)
          : clamp(Math.round(layer.height), 60, 800),
      };
      if (isMochy) {
        if (layer.props.header !== undefined) obj.header = layer.props.header;
      } else {
        obj.size = isFlow
          ? clamp(Math.round(layer.props.fontSize || 14), 8, 60)
          : clamp(Math.round(layer.props.fontSize || 28), 14, 60);
        obj.color = layer.props.color || 'inkSoft';
        obj.align = layer.props.align || 'center';
      }
      if (isFlow || style === 'custom') {
        obj.active = layer.props.activeColor || 'ink';
        if (layer.props.sungColor) obj.sung = layer.props.sungColor;
        if (layer.props.sweep !== undefined) obj.sweep = layer.props.sweep;
        if (layer.props.edgeFade !== undefined) obj.edgeFade = layer.props.edgeFade;
      }
      if (style === 'custom') {
        if (layer.props.lyricsLines !== undefined) {
          obj.lines = clamp(Math.round(layer.props.lyricsLines), 1, 6);
        }
        if (layer.props.lyricsGap !== undefined) {
          obj.gap = clamp(Math.round(layer.props.lyricsGap), 0, 40);
        }
        if (layer.props.lyricsAnchor !== undefined) {
          obj.anchor = Number(clamp(layer.props.lyricsAnchor, 0.1, 0.9).toFixed(2));
        }
      }
      if (isFlow && layer.props.lyricsPrefix?.trim()) {
        obj.prefix = layer.props.lyricsPrefix.slice(0, 8);
      }
      if (layer.props.lyricsBlur && layer.props.lyricsBlur > 0) {
        obj.blur = clamp(Math.round(layer.props.lyricsBlur), 0, 20);
      }
      if (layer.props.pastBlur && layer.props.pastBlur > 0) {
        obj.pastBlur = clamp(Math.round(layer.props.pastBlur), 0, 20);
      }
      if (layer.props.nextBlur && layer.props.nextBlur > 0) {
        obj.nextBlur = clamp(Math.round(layer.props.nextBlur), 0, 20);
      }
      if (layer.props.lyricsFillShaderCode?.trim()) {
        obj.fill = { shader: sanitizeZipPath(layer.props.lyricsFillShaderFile || `shaders/lyrics-fill-${sanitizeSlug(layer.name)}.agsl`) };
      }
      if (layer.props.lyricsEffectShaderCode?.trim()) {
        obj.effect = { shader: sanitizeZipPath(layer.props.lyricsEffectShaderFile || `shaders/lyrics-effect-${sanitizeSlug(layer.name)}.agsl`) };
      }
      Object.keys(obj).forEach((k) => obj[k] === undefined && delete obj[k]);
      return finalizeLeafOrChromeBlock(obj);
    }
    case 'progress': {
      const registerNamedKf = (kfName: string, kfDef: Record<string, unknown>) => {
        if (!keyframesMap[kfName] && Object.keys(keyframesMap).length < MOCHY_LIMITS.MAX_KEYFRAME_SETS) {
          keyframesMap[kfName] = kfDef;
        }
        return keyframesMap[kfName] ? kfName : kfDef;
      };

      const wrapProgressStack = (
        w: number,
        stackH: number,
        stackChildren: Record<string, unknown>[]
      ): Record<string, unknown> => {
        if (layer.props.progressSeek !== false) {
          stackChildren.push({
            type: 'progress',
            style: 'thick',
            color: '#00000000',
            track: '#00000000',
            times: false,
            seek: true,
          });
        }

        const stackBlock: Record<string, unknown> = {
          type: 'stack',
          align: 'center',
          height: stackH,
          blocks: stackChildren,
        };

        const hasTimes = layer.props.showTimes !== false;
        const boxChildren: Record<string, unknown>[] = hasTimes
          ? [
              stackBlock,
              {
                type: 'row',
                gap: 4,
                blocks: [
                  { type: 'time', show: 'elapsed', size: 11, color: layer.props.color || 'inkSoft' },
                  { type: 'space', grow: true },
                  { type: 'time', show: 'remaining', size: 11, color: layer.props.color || 'inkSoft' },
                ],
              },
            ]
          : [stackBlock];

        return finalizeNativeBlock({
          type: 'box',
          width: w,
          padding: 0,
          gap: hasTimes ? 4 : 0,
          corner: 0,
          blocks: boxChildren,
        });
      };

      const trackImg = assetPathMap.get(`${layer.id}:progTrack`);
      const fillImg = assetPathMap.get(`${layer.id}:progFill`);
      const thumbImg = assetPathMap.get(`${layer.id}:progThumb`);
      if (layer.props.progressMode === 'images' && (trackImg || fillImg || thumbImg)) {
        const w = clamp(Math.round(layer.width), 24, 600);
        const barH = clamp(Math.round(layer.props.progressBarHeight ?? 20), 8, 64);
        const thumbSz = clamp(Math.round(layer.props.progressThumbSize ?? 24), 12, 64);
        const stackH = clamp(
          Math.max(
            barH,
            thumbImg || (fillImg && layer.props.progressImageMode === 'slide') ? thumbSz : barH
          ),
          8,
          800
        );
        const imgCorner = clamp(Math.round(layer.corner), 0, 80);
        const stackChildren: Record<string, unknown>[] = [];

        if (trackImg) {
          stackChildren.push({
            type: 'image',
            image: trackImg,
            width: w,
            height: barH,
            corner: imgCorner,
            fit: 'fit',
          });
        }

        const halfW = Math.max(2, Math.round((w - thumbSz) / 2));
        if (fillImg) {
          if (layer.props.progressImageMode === 'slide') {
            const slideRef = registerNamedKf(`prog_slide_${w}_${thumbSz}`, {
              '0%': { x: -halfW },
              '100%': { x: halfW },
            });
            stackChildren.push({
              type: 'image',
              image: fillImg,
              width: thumbSz,
              height: thumbSz,
              corner: imgCorner,
              fit: 'fit',
              animate: { keyframes: slideRef, clock: 'progress', easing: 'linear' },
            });
          } else {
            const growRef = registerNamedKf('prog_grow_0_1', {
              '0%': { scaleX: 0 },
              '100%': { scaleX: 1 },
            });
            stackChildren.push({
              type: 'image',
              image: fillImg,
              width: w,
              height: barH,
              corner: imgCorner,
              fit: 'fit',
              originX: 0,
              originY: 0.5,
              animate: { keyframes: growRef, clock: 'progress', easing: 'linear' },
            });
          }
        }

        if (thumbImg) {
          const slideRef = registerNamedKf(`prog_slide_${w}_${thumbSz}`, {
            '0%': { x: -halfW },
            '100%': { x: halfW },
          });
          stackChildren.push({
            type: 'image',
            image: thumbImg,
            width: thumbSz,
            height: thumbSz,
            corner: Math.min(80, Math.round(thumbSz / 2)),
            fit: 'fit',
            animate: { keyframes: slideRef, clock: 'progress', easing: 'linear' },
          });
        }

        return wrapProgressStack(w, stackH, stackChildren);
      }

      const barStyle = layer.props.barStyle || 'line';
      if (
        barStyle === 'dot' ||
        barStyle === 'gradient' ||
        barStyle === 'glass' ||
        barStyle === 'glow' ||
        barStyle === 'segments' ||
        barStyle === 'wavy'
      ) {
        const w = clamp(Math.round(layer.width), 24, 600);
        const activeCol = layer.props.color || 'accent';
        const trackCol = layer.props.trackColor || 'chip';
        const secondCol = layer.props.activeColor || '#A855F7';
        const defaultH =
          barStyle === 'glass' ? 12 : barStyle === 'segments' ? 10 : barStyle === 'gradient' ? 8 : 6;
        const barH = clamp(Math.round(layer.props.progressBarHeight ?? defaultH), 2, 36);
        const thumbSz = clamp(
          Math.round(layer.props.progressThumbSize ?? (barStyle === 'wavy' ? 28 : 16)),
          10,
          48
        );
        const growRef = registerNamedKf('prog_grow_0_1', {
          '0%': { scaleX: 0 },
          '100%': { scaleX: 1 },
        });
        const pillCorner = Math.min(300, Math.max(1, Math.round(barH / 2)));

        if (barStyle === 'dot') {
          const stackH = clamp(Math.max(barH, thumbSz), 12, 800);
          const halfW = Math.max(2, Math.round((w - thumbSz) / 2));
          const slideRef = registerNamedKf(`prog_slide_${w}_${thumbSz}`, {
            '0%': { x: -halfW },
            '100%': { x: halfW },
          });
          const innerDot = Math.max(4, Math.round(thumbSz * 0.56));
          return wrapProgressStack(w, stackH, [
            {
              type: 'shape',
              shape: 'pill',
              width: w,
              height: barH,
              corner: pillCorner,
              color: trackCol,
            },
            {
              type: 'shape',
              shape: 'pill',
              width: w,
              height: barH,
              corner: pillCorner,
              color: activeCol,
              originX: 0,
              originY: 0.5,
              animate: { keyframes: growRef, clock: 'progress', easing: 'linear' },
            },
            {
              type: 'shape',
              shape: 'circle',
              width: thumbSz,
              height: thumbSz,
              corner: 300,
              color: '#FFFFFFFF',
              animate: { keyframes: slideRef, clock: 'progress', easing: 'linear' },
            },
            {
              type: 'shape',
              shape: 'circle',
              width: innerDot,
              height: innerDot,
              corner: 300,
              color: activeCol,
              animate: { keyframes: slideRef, clock: 'progress', easing: 'linear' },
            },
          ]);
        }

        if (barStyle === 'gradient') {
          const stackH = clamp(Math.max(barH, 10), 10, 800);
          return wrapProgressStack(w, stackH, [
            {
              type: 'shape',
              shape: 'pill',
              width: w,
              height: barH,
              corner: pillCorner,
              color: trackCol,
            },
            {
              type: 'shape',
              shape: 'pill',
              width: w,
              height: barH,
              corner: pillCorner,
              colors: [activeCol, secondCol],
              originX: 0,
              originY: 0.5,
              animate: { keyframes: growRef, clock: 'progress', easing: 'linear' },
            },
          ]);
        }

        if (barStyle === 'glass') {
          const outerH = clamp(Math.max(12, barH + 4), 12, 44);
          const innerH = clamp(Math.max(6, outerH - 4), 6, 40);
          const innerW = clamp(w - 4, 16, 600);
          const outerCorner = Math.min(300, Math.round(outerH / 2));
          const innerCorner = Math.min(300, Math.round(innerH / 2));
          const stackH = clamp(outerH, 12, 800);
          return wrapProgressStack(w, stackH, [
            {
              type: 'blur',
              width: w,
              height: outerH,
              radius: 16,
              direction: 'topToBottom',
              corner: outerCorner,
              tint: trackCol,
            },
            {
              type: 'shape',
              shape: 'pill',
              width: w,
              height: outerH,
              corner: outerCorner,
              color: '#38FFFFFF',
              stroke: 0.75,
            },
            {
              type: 'shape',
              shape: 'pill',
              width: innerW,
              height: innerH,
              corner: innerCorner,
              color: activeCol,
              originX: 0,
              originY: 0.5,
              animate: { keyframes: growRef, clock: 'progress', easing: 'linear' },
            },
          ]);
        }

        if (barStyle === 'glow') {
          const haloH = clamp(Math.max(10, Math.round(barH * 2.5)), 10, 48);
          const midH = clamp(Math.max(6, Math.round(barH * 1.5)), 6, 36);
          const orbHalo = clamp(Math.round(thumbSz * 1.2), 14, 52);
          const orbCore = clamp(Math.round(thumbSz * 0.65), 8, 32);
          const stackH = clamp(Math.max(haloH, orbHalo), 16, 800);
          const halfHaloW = Math.max(2, Math.round((w - orbHalo) / 2));
          const halfCoreW = Math.max(2, Math.round((w - orbCore) / 2));
          const orbHaloSlide = registerNamedKf(`prog_slide_${w}_${orbHalo}`, {
            '0%': { x: -halfHaloW },
            '100%': { x: halfHaloW },
          });
          const orbCoreSlide = registerNamedKf(`prog_slide_${w}_${orbCore}`, {
            '0%': { x: -halfCoreW },
            '100%': { x: halfCoreW },
          });
          return wrapProgressStack(w, stackH, [
            {
              type: 'shape',
              shape: 'pill',
              width: w,
              height: barH,
              corner: pillCorner,
              color: trackCol,
            },
            {
              type: 'shape',
              shape: 'pill',
              width: w,
              height: haloH,
              corner: Math.min(300, Math.round(haloH / 2)),
              color: activeCol,
              opacity: 0.28,
              originX: 0,
              originY: 0.5,
              animate: { keyframes: growRef, clock: 'progress', easing: 'linear' },
            },
            {
              type: 'shape',
              shape: 'pill',
              width: w,
              height: midH,
              corner: Math.min(300, Math.round(midH / 2)),
              color: activeCol,
              opacity: 0.55,
              originX: 0,
              originY: 0.5,
              animate: { keyframes: growRef, clock: 'progress', easing: 'linear' },
            },
            {
              type: 'shape',
              shape: 'pill',
              width: w,
              height: barH,
              corner: pillCorner,
              color: activeCol,
              originX: 0,
              originY: 0.5,
              animate: { keyframes: growRef, clock: 'progress', easing: 'linear' },
            },
            {
              type: 'shape',
              shape: 'circle',
              width: orbHalo,
              height: orbHalo,
              corner: 300,
              color: activeCol,
              opacity: 0.45,
              animate: { keyframes: orbHaloSlide, clock: 'progress', easing: 'linear' },
            },
            {
              type: 'shape',
              shape: 'circle',
              width: orbCore,
              height: orbCore,
              corner: 300,
              color: '#FFFFFFFF',
              animate: { keyframes: orbCoreSlide, clock: 'progress', easing: 'linear' },
            },
          ]);
        }

        if (barStyle === 'segments') {
          const segCount = 20;
          const segParts: string[] = [];
          for (let i = 0; i < segCount; i++) {
            const x0 = i * 12;
            segParts.push(`M${x0} 1H${x0 + 8}V11H${x0}Z`);
          }
          const segD = segParts.join(' ');
          const segH = clamp(Math.max(8, barH), 8, 36);
          const cursorW = 4;
          const cursorH = clamp(Math.max(14, segH + 6), 14, 48);
          const stackH = clamp(cursorH, 14, 800);
          const halfW = Math.max(2, Math.round((w - cursorW) / 2));
          const cursorSlide = registerNamedKf(`prog_slide_${w}_${cursorW}`, {
            '0%': { x: -halfW },
            '100%': { x: halfW },
          });
          return wrapProgressStack(w, stackH, [
            {
              type: 'path',
              d: segD,
              viewBox: '0 0 236 12',
              width: w,
              height: segH,
              fill: trackCol,
            },
            {
              type: 'shape',
              shape: 'pill',
              width: w,
              height: Math.max(3, Math.round(segH * 0.5)),
              corner: Math.min(300, Math.round(segH * 0.25)),
              color: activeCol,
              originX: 0,
              originY: 0.5,
              animate: { keyframes: growRef, clock: 'progress', easing: 'linear' },
            },
            {
              type: 'shape',
              shape: 'pill',
              width: cursorW,
              height: cursorH,
              corner: 4,
              color: '#FFFFFFFF',
              animate: { keyframes: cursorSlide, clock: 'progress', easing: 'linear' },
            },
          ]);
        }

        // wavy (AGSL live sinusoidal shader)
        const wavyShaderPath =
          assetPathMap.get(`${layer.id}:progWavyShader`) ||
          sanitizeZipPath(`shaders/progress-wavy-${sanitizeSlug(layer.name)}.agsl`);
        const stackH = clamp(Math.max(24, thumbSz), 24, 800);
        return wrapProgressStack(w, stackH, [
          {
            type: 'shader',
            shader: wavyShaderPath,
            width: w,
            height: stackH,
            corner: 8,
            fallback: 'chip',
          },
        ]);
      }

      return finalizeLeafOrChromeBlock({
        type: 'progress',
        style: barStyle,
        color: layer.props.color || 'ink',
        track: layer.props.trackColor || 'chip',
        times: layer.props.showTimes !== false,
      });
    }
    case 'volume': {
      return finalizeLeafOrChromeBlock({
        type: 'volume',
        style: layer.props.barStyle || 'line',
        color: layer.props.color || 'ink',
        track: layer.props.trackColor || 'chip',
        ...(layer.props.volumeIcons ? { icons: true } : {}),
      });
    }
    case 'controls': {
      // Strictly conforms to Mochy `controls`: only size, style, color, icon
      return finalizeLeafOrChromeBlock(
        {
          type: 'controls',
          size: clamp(Math.round(layer.props.fontSize || 48), 28, 96),
          style: layer.props.controlsStyle || 'circles',
          ...(layer.props.color ? { color: layer.props.color } : {}),
          ...(layer.props.iconColor ? { icon: layer.props.iconColor } : {}),
        },
        true
      );
    }
    case 'bottomBar': {
      return finalizeLeafOrChromeBlock(
        {
          type: 'bottomBar',
          style: layer.props.bottomBarStyle || 'cards',
          height: clamp(Math.round(layer.height), 36, 160),
          corner: clamp(Math.round(layer.corner), 0, 80),
          ...(layer.props.gap !== undefined ? { gap: clamp(Math.round(layer.props.gap), 0, 40) } : {}),
          ...(layer.filters.glassFrost > 0 ? { glass: clamp(layer.filters.glassFrost, 0, 60) } : {}),
          ...(layer.props.fillColor && layer.props.fillColor !== 'none' ? { fill: layer.props.fillColor } : {}),
          color: layer.props.color || 'ink',
        },
        true,
        true
      );
    }
    case 'visualizer': {
      const vStyle = layer.props.vizStyle || 'bars';
      if (vStyle === 'gradient' || vStyle === 'glow' || vStyle === 'dual' || vStyle === 'segments') {
        const vizShaderPath =
          assetPathMap.get(`${layer.id}:vizShader`) ||
          sanitizeZipPath(`shaders/viz-${vStyle}-${sanitizeSlug(layer.name)}.agsl`);
        const shaderBlock: Record<string, unknown> = {
          type: 'shader',
          shader: vizShaderPath,
          width: clamp(Math.round(layer.width), 8, 600),
          height: clamp(Math.round(layer.height), 16, 400),
          corner: clamp(Math.round(layer.corner), 0, 300),
          fallback: 'chip',
        };
        const needsChrome = needsExplicitBoxChrome(false, false);
        const hasCallerWrapper = Boolean(layer.props.callerType);
        if (needsChrome || hasCallerWrapper) {
          const wrapper: Record<string, unknown> = {
            type: 'box',
            width: clamp(Math.round(layer.width), 8, 600),
            padding: 0,
            gap: 0,
            corner: clamp(Math.round(layer.corner), 0, 300),
            ...(hasCallerWrapper ? buildCallerFields(layer) : {}),
            ...(layer.filters.glassFrost > 0
              ? { glass: clamp(Math.round(layer.filters.glassFrost), 0, 60) }
              : {}),
            ...(layer.props.fillColor && layer.props.fillColor !== 'none'
              ? { fill: layer.props.fillColor }
              : {}),
            ...(layer.props.gradientColors && layer.props.gradientColors.length >= 2
              ? {
                  colors: layer.props.gradientColors.slice(0, 6),
                  gradient: layer.props.gradientDir || 'vertical',
                }
              : {}),
            ...(layer.props.strokeWidth && layer.props.strokeWidth > 0
              ? {
                  stroke: clamp(layer.props.strokeWidth, 0.5, 20),
                  strokeColor: layer.props.strokeColor || '#33FFFFFF',
                }
              : {}),
            ...(layer.filters.dropShadow ? { shadow: true } : {}),
            blocks: [shaderBlock],
          };
          return applyMetaAndPosition(wrapper);
        }
        return finalizeNativeBlock(shaderBlock);
      }
      return finalizeLeafOrChromeBlock({
        type: 'visualizer',
        style: vStyle,
        count: clamp(Math.round(layer.props.vizCount || 24), 4, 40),
        height: clamp(Math.round(layer.height), 16, 400),
        color: layer.props.color || 'ink',
        fill: clamp(layer.props.vizFill ?? 0.6, 0.1, 1),
        round: layer.props.vizRound !== false,
      });
    }
    case 'button': {
      const hasLabel = Boolean(layer.props.text && layer.props.text.trim().length > 0);
      const callerProps = buildCallerFields(layer);

      const buttonKind =
        layer.props.buttonKind ||
        (layer.props.buttonImage ? 'image' : layer.props.svgPathD ? 'svg' : 'icon');
      const imgAsset = buttonImgPathMap.get(layer.id);
      const imgOnAsset = buttonImgOnPathMap.get(layer.id);

      const hasBtnGrad = Boolean(layer.props.gradientColors && layer.props.gradientColors.length >= 2);
      const boxChrome: Record<string, unknown> = {
        ...(layer.filters.glassFrost > 0 ? { glass: clamp(Math.round(layer.filters.glassFrost), 0, 60) } : {}),
        ...(hasBtnGrad
          ? {
              colors: layer.props.gradientColors!.slice(0, 6),
              gradient: layer.props.gradientDir || 'vertical',
            }
          : layer.props.fillColor && layer.props.fillColor !== 'none'
          ? { fill: layer.props.fillColor }
          : { fill: '#00000000' }),
        ...(layer.props.strokeWidth && layer.props.strokeWidth > 0
          ? {
              stroke: clamp(layer.props.strokeWidth, 0.5, 20),
              strokeColor: layer.props.strokeColor || '#33FFFFFF',
            }
          : {}),
        ...(layer.filters.dropShadow ? { shadow: true } : {}),
      };

      const buildLabelBlock = (): Record<string, unknown> => ({
        type: 'text',
        text: (layer.props.text || '').trim().slice(0, 60),
        size: clamp(Math.round(layer.props.fontSize || 13), 10, 32),
        weight: layer.props.fontWeight || 'semibold',
        color: layer.props.color || 'ink',
        align: 'center',
      });

      const wrapNativeButtonInBox = (innerBtn: Record<string, unknown>) =>
        finalizeNativeBlock({
          type: 'box',
          direction: 'row',
          width: clamp(Math.round(layer.width), 24, 600),
          height: clamp(Math.round(layer.height), 24, 240),
          padding: 0,
          gap: 0,
          corner: clamp(Math.round(layer.corner), 0, 120),
          ...callerProps,
          ...boxChrome,
          blocks: [{ type: 'space', grow: true }, innerBtn, { type: 'space', grow: true }],
        });

      const needsBoxChrome = doesButtonNeedBoxChromeWrapper(layer);

      if (buttonKind === 'svg' && layer.props.svgPathD) {
        const parsedSvg = sanitizeSvgPathD(layer.props.svgPathD);
        if (parsedSvg.isValidVector) {
          const iconSize = clamp(Math.round(Math.min(layer.width, layer.height) * (hasLabel ? 0.55 : 0.72)), 12, 240);
          const svgColor = layer.props.color || (layer.props.action === 'like' ? 'accent' : 'ink');
          const svgStroke = layer.props.svgStrokeWidth ?? 0;
          const pathBlock: Record<string, unknown> = {
            type: 'path',
            d: parsedSvg.d,
            viewBox: layer.props.viewBox || parsedSvg.viewBox || '0 0 24 24',
            width: iconSize,
            height: iconSize,
            ...(svgStroke > 0
              ? {
                  fill: 'none',
                  stroke: clamp(svgStroke, 0.5, 40),
                  strokeColor: svgColor,
                }
              : { fill: svgColor }),
          };
          const rowChildren: Record<string, unknown>[] = [
            { type: 'space', grow: true },
            pathBlock,
            ...(hasLabel ? [buildLabelBlock()] : []),
            { type: 'space', grow: true },
          ];
          return finalizeNativeBlock({
            type: 'box',
            width: clamp(Math.round(layer.width), 24, 600),
            height: clamp(Math.round(layer.height), 24, 240),
            padding: 0,
            gap: 0,
            corner: clamp(Math.round(layer.corner), 0, 120),
            ...callerProps,
            ...boxChrome,
            blocks: [
              { type: 'space', grow: true },
              { type: 'row', gap: hasLabel ? 6 : 0, blocks: rowChildren },
              { type: 'space', grow: true },
            ],
          });
        }
      }

      if (buttonKind === 'image' && (imgAsset || imgOnAsset)) {
        if (!hasLabel) {
          const nativeImageBtn: Record<string, unknown> = {
            type: 'button',
            size: clamp(Math.round(Math.min(layer.width, layer.height)), 24, 96),
            color: layer.props.color || 'ink',
            fill: needsBoxChrome
              ? '#00000000'
              : layer.props.fillColor && layer.props.fillColor !== 'none'
              ? layer.props.fillColor
              : '#00000000',
            image: imgAsset || imgOnAsset,
            ...(imgOnAsset ? { imageOn: imgOnAsset } : {}),
            ...(layer.props.buttonImageTint ? { tint: layer.props.color || 'ink' } : {}),
            ...callerProps,
          };
          return needsBoxChrome ? wrapNativeButtonInBox(nativeImageBtn) : finalizeNativeBlock(nativeImageBtn);
        }
        const imgDim = clamp(Math.round(Math.min(layer.width, layer.height) * 0.6), 12, 240);
        const imgBlock: Record<string, unknown> = {
          type: 'image',
          image: imgAsset || imgOnAsset,
          width: imgDim,
          height: imgDim,
          fit: 'fit',
          corner: clamp(Math.round(layer.corner), 0, 80),
          ...(layer.props.buttonImageTint ? { tint: layer.props.color || 'ink' } : {}),
        };
        return finalizeNativeBlock({
          type: 'box',
          width: clamp(Math.round(layer.width), 24, 600),
          height: clamp(Math.round(layer.height), 24, 240),
          padding: 0,
          gap: 0,
          corner: clamp(Math.round(layer.corner), 0, 120),
          ...callerProps,
          ...boxChrome,
          blocks: [
            { type: 'space', grow: true },
            {
              type: 'row',
              gap: 6,
              blocks: [
                { type: 'space', grow: true },
                imgBlock,
                buildLabelBlock(),
                { type: 'space', grow: true },
              ],
            },
            { type: 'space', grow: true },
          ],
        });
      }

      const resolvedBoxOrBtnFill =
        layer.props.fillColor === 'none' || layer.props.fillColor === '#00000000'
          ? '#00000000'
          : layer.props.fillColor;

      if (hasLabel) {
        return finalizeNativeBlock({
          type: 'box',
          width: clamp(Math.round(layer.width), 32, 600),
          height: clamp(Math.round(layer.height), 28, 240),
          padding: 0,
          gap: 0,
          corner: clamp(Math.round(layer.corner), 0, 120),
          ...callerProps,
          ...boxChrome,
          ...(!hasBtnGrad ? { fill: resolvedBoxOrBtnFill || '#22FFFFFF' } : {}),
          blocks: [{ type: 'space', grow: true }, buildLabelBlock(), { type: 'space', grow: true }],
        });
      }

      const nativeIconBtn: Record<string, unknown> = {
        type: 'button',
        size: clamp(Math.round(Math.min(layer.width, layer.height)), 24, 96),
        color: layer.props.color || (layer.props.action === 'like' ? 'accent' : 'ink'),
        fill: needsBoxChrome ? '#00000000' : resolvedBoxOrBtnFill || 'chip',
        ...callerProps,
      };
      return needsBoxChrome ? wrapNativeButtonInBox(nativeIconBtn) : finalizeNativeBlock(nativeIconBtn);
    }
    case 'box': {
      const obj: Record<string, unknown> = {
        type: 'box',
        width: clamp(Math.round(layer.width), 8, 600),
        height: clamp(Math.round(layer.height), 8, 800),
        padding: clamp(Math.round(layer.props.layoutPadding ?? 0), 0, 80),
        gap: clamp(Math.round(layer.props.layoutGap ?? 0), 0, 80),
        corner: clamp(Math.round(layer.corner), 0, 300),
        ...(layer.props.callerType ? buildCallerFields(layer) : {}),
        blocks: [],
      };
      if (layer.filters.glassFrost > 0 || layer.filters.progressiveBlur !== 'none' || layer.filters.glassShaderCode?.trim()) {
        const hasRichGlass =
          layer.filters.progressiveBlur !== 'none' ||
          Boolean(layer.filters.glassShaderCode?.trim()) ||
          Boolean(layer.filters.glassFallbackTint) ||
          Boolean(layer.filters.glassTint);
        if (hasRichGlass) {
          const glassBlurDp =
            layer.filters.progressiveBlur !== 'none' && layer.filters.progressiveBlurRadius > 0
              ? layer.filters.progressiveBlurRadius
              : layer.filters.glassFrost || 20;
          const glassMap: Record<string, unknown> = {
            blur: clamp(Math.round(glassBlurDp), 0, 60),
          };
          if (layer.filters.progressiveBlur !== 'none') {
            glassMap.progressive = layer.filters.progressiveBlur;
            if (layer.filters.glassRamp !== undefined) {
              glassMap.ramp = Number(clamp(layer.filters.glassRamp, 0.1, 1).toFixed(2));
            }
          }
          glassMap.tint = layer.filters.glassTint || layer.props.fillColor || '#26000000';
          if (layer.filters.glassShaderCode?.trim()) {
            glassMap.shader = sanitizeZipPath(
              layer.filters.glassShaderFile || `shaders/box-glass-${sanitizeSlug(layer.name)}.agsl`
            );
          }
          if (layer.filters.glassFallbackTint) {
            glassMap.fallback = { tint: layer.filters.glassFallbackTint };
          }
          obj.glass = glassMap;
        } else {
          obj.glass = clamp(Math.round(layer.filters.glassFrost), 0, 60);
        }
      }
      if (layer.props.fillColor && layer.props.fillColor !== 'none') obj.fill = layer.props.fillColor;
      if (layer.props.gradientColors && layer.props.gradientColors.length >= 2) {
        obj.colors = layer.props.gradientColors.slice(0, 6);
        obj.gradient = layer.props.gradientDir || 'vertical';
      }
      if (layer.props.strokeWidth && layer.props.strokeWidth > 0) {
        obj.stroke = clamp(layer.props.strokeWidth, 0.5, 20);
        obj.strokeColor = layer.props.strokeColor || '#33FFFFFF';
      }
      if (layer.filters.dropShadow) obj.shadow = true;
      return finalizeNativeBlock(obj);
    }
    case 'blur': {
      const obj: Record<string, unknown> = {
        type: 'blur',
        width: clamp(Math.round(layer.width), 8, 600),
        height: clamp(Math.round(layer.height), 8, 800),
        radius: clamp(Math.round(layer.filters.progressiveBlurRadius || layer.filters.blur || 28), 1, 60),
        direction: layer.props.blurDirection || 'topToBottom',
        corner: clamp(Math.round(layer.corner), 0, 300),
      };
      if (layer.props.blurRamp !== undefined) {
        obj.ramp = Number(clamp(layer.props.blurRamp, 0.1, 1).toFixed(2));
      }
      if (layer.props.blurSteps !== undefined) {
        obj.steps = clamp(Math.round(layer.props.blurSteps), 2, 8);
      }
      if (layer.props.gradientColors && layer.props.gradientColors.length >= 2) {
        obj.colors = layer.props.gradientColors.slice(0, 6);
      } else if (layer.props.fillColor && layer.props.fillColor !== 'none') {
        obj.tint = layer.props.fillColor;
      }
      return finalizeNativeBlock(obj);
    }
    case 'shape': {
      const kind = layer.props.shapeKind || 'rect';
      if (
        layer.props.strokeWidth &&
        layer.props.strokeWidth > 0 &&
        layer.props.strokeColor &&
        kind !== 'line'
      ) {
        const cornerVal =
          kind === 'circle' || kind === 'pill' ? 300 : clamp(Math.round(layer.corner), 0, 300);
        return finalizeNativeBlock({
          type: 'box',
          width: clamp(Math.round(layer.width), 8, 600),
          height: clamp(Math.round(layer.height), 8, 600),
          padding: 0,
          corner: cornerVal,
          ...(layer.props.gradientColors && layer.props.gradientColors.length >= 2
            ? {
                colors: layer.props.gradientColors.slice(0, 6),
                gradient: layer.props.gradientDir || 'vertical',
              }
            : { fill: layer.props.fillColor || '#44FFFFFF' }),
          stroke: clamp(layer.props.strokeWidth, 0.5, 20),
          strokeColor: layer.props.strokeColor,
          ...(layer.filters.glassFrost > 0 ? { glass: clamp(Math.round(layer.filters.glassFrost), 0, 60) } : {}),
          ...(layer.filters.dropShadow ? { shadow: true } : {}),
          blocks: [],
        });
      }

      const obj: Record<string, unknown> = {
        type: 'shape',
        shape: kind,
        width: clamp(Math.round(layer.width), 1, 600),
        height: clamp(Math.round(layer.height), 1, 600),
        corner: clamp(Math.round(layer.corner), 0, 300),
      };
      if (layer.props.gradientColors && layer.props.gradientColors.length >= 2) {
        obj.colors = layer.props.gradientColors.slice(0, 6);
      } else {
        obj.color = layer.props.fillColor || '#44FFFFFF';
      }
      if (layer.props.strokeWidth && layer.props.strokeWidth > 0) {
        obj.stroke = clamp(layer.props.strokeWidth, 0.5, 40);
      }
      return finalizeNativeBlock(obj);
    }
    case 'path': {
      const parsedSvg = sanitizeSvgPathD(layer.props.svgPathD);
      if (!parsedSvg.isValidVector) return null;
      const hasPathGradient = Boolean(layer.props.gradientColors && layer.props.gradientColors.length >= 2);
      return finalizeNativeBlock({
        type: 'path',
        d: parsedSvg.d,
        viewBox: layer.props.viewBox || parsedSvg.viewBox || '0 0 24 24',
        width: clamp(Math.round(layer.width), 4, 600),
        height: clamp(Math.round(layer.height), 4, 600),
        ...(hasPathGradient
          ? { colors: layer.props.gradientColors!.slice(0, 8) }
          : { fill: layer.props.fillColor || 'accent' }),
        ...(layer.props.strokeWidth && layer.props.strokeWidth > 0
          ? {
              stroke: clamp(layer.props.strokeWidth, 0.5, 40),
              strokeColor: layer.props.strokeColor || 'ink',
            }
          : {}),
      });
    }
    case 'stack': {
      const validAlign = ['center', 'top', 'bottom', 'start', 'end'].includes(
        layer.props.layoutAlign || ''
      )
        ? layer.props.layoutAlign
        : 'center';
      return finalizeNativeBlock({
        type: 'stack',
        align: validAlign,
        height: clamp(Math.round(layer.height), 8, 800),
        blocks: [],
      });
    }
    case 'row':
    case 'column': {
      const obj: Record<string, unknown> = {
        type: layer.type,
        gap: clamp(Math.round(layer.props.layoutGap ?? 8), 0, 80),
        blocks: [],
      };
      return finalizeNativeBlock(obj);
    }
    case 'scroll': {
      const obj: Record<string, unknown> = {
        type: 'scroll',
        height: clamp(Math.round(layer.height || 220), 40, 1200),
        gap: clamp(Math.round(layer.props.layoutGap ?? 8), 0, 80),
        blocks: [],
      };
      if (parentOrigin !== null) {
        return applyMetaAndPosition({
          type: 'box',
          width: clamp(Math.round(layer.width), 40, 600),
          padding: 0,
          gap: 0,
          corner: 0,
          blocks: [obj],
        });
      }
      return finalizeNativeBlock(obj);
    }
    case 'shader': {
      const sPath = sanitizeZipPath(
        layer.props.shaderFile || `shaders/${sanitizeSlug(layer.name)}.agsl`
      );
      return finalizeNativeBlock({
        type: 'shader',
        shader: sPath,
        width: clamp(Math.round(layer.width), 8, 600),
        height: clamp(Math.round(layer.height), 8, 800),
        corner: clamp(Math.round(layer.corner), 0, 300),
        fallback: layer.props.shaderFallback || 'chip',
      });
    }
    case 'queue': {
      const qStyle = layer.props.queueStyle || 'preview';
      if (qStyle === 'mochy') {
        return finalizeLeafOrChromeBlock({
          type: 'queue',
          style: 'mochy',
          height: clamp(Math.round(layer.height), 40, 1200),
          ...(layer.props.header ? { header: true } : {}),
        });
      }
      return finalizeLeafOrChromeBlock({
        type: 'queue',
        limit: clamp(Math.round(layer.props.queueLimit || 4), 1, 20),
        covers: layer.props.queueCovers !== false,
        ...(layer.props.queueCoverSize ? { coverSize: clamp(Math.round(layer.props.queueCoverSize), 24, 72) } : {}),
        ...(layer.props.queueCorner !== undefined ? { corner: clamp(Math.round(layer.props.queueCorner), 0, 36) } : {}),
        ...(layer.props.queueGap !== undefined ? { gap: clamp(Math.round(layer.props.queueGap), 0, 32) } : {}),
        ...(layer.props.fontSize ? { size: clamp(Math.round(layer.props.fontSize), 8, 72) } : {}),
        ...(layer.props.fontWeight ? { weight: layer.props.fontWeight } : {}),
        ...(layer.props.color ? { color: layer.props.color } : {}),
        ...(layer.props.queueArtistColor ? { artistColor: layer.props.queueArtistColor } : {}),
        ...(layer.props.queueTimes ? { times: true } : {}),
        ...(layer.props.queueNumbers ? { numbers: true } : {}),
        ...(layer.props.queueTap !== undefined
          ? {
              tap:
                (layer.props.queueTap as unknown) === true
                  ? 'play'
                  : (layer.props.queueTap as unknown) === false
                  ? 'none'
                  : layer.props.queueTap,
            }
          : {}),
        ...(layer.props.queueEmpty?.trim() ? { empty: layer.props.queueEmpty.trim().slice(0, 80) } : {}),
        height: clamp(Math.round(layer.height), 60, 600),
      });
    }
    default:
      return {};
  }
}

export function analyzeAndroidCompatibility(project: MochyProject): AndroidCompatibilityReport {
  const features: AndroidCompatibilityFeature[] = [];

  const hasBlockBlur = project.layers.some(
    (l) =>
      l.visible &&
      (l.filters.blur > 0 ||
        l.type === 'blur' ||
        (l.type === 'lyrics' &&
          ((l.props.lyricsBlur ?? 0) > 0 ||
            (l.props.pastBlur ?? 0) > 0 ||
            (l.props.nextBlur ?? 0) > 0)))
  );
  if (hasBlockBlur) {
    const hasBlurBlockFallback = project.layers.some(
      (l) => l.type === 'blur' && ((l.props.gradientColors?.length ?? 0) >= 2 || l.props.fillColor)
    );
    features.push({
      feature: 'Desenfoque de bloques / Blur en letras',
      minAndroid: 'Android 12+',
      hasFallback: hasBlurBlockFallback,
      detail: 'En Android 7–11 el blur nativo de bloque se omite y usa el tinte/degradado de respaldo.',
    });
  }

  const hasFloatingBlur = project.floating.enabled && project.floating.blur > 0;
  if (hasFloatingBlur) {
    features.push({
      feature: 'Blur en píldora de letras flotantes',
      minAndroid: 'Android 12+',
      hasFallback: true,
      detail: 'Android 7–11 muestra el color sólido/degradado de la burbuja sin blur de ventana.',
    });
  }

  const hasBoxGlass = project.layers.some(
    (l) => l.visible && (l.filters.glassFrost > 0 || l.filters.progressiveBlur !== 'none')
  );
  const hasBarGlass = project.glass.enabled && project.glass.shaderCode.trim().length > 0;
  if (hasBarGlass || hasBoxGlass) {
    const hasCustomFallback = Boolean(project.glass.fallbackTint) || project.layers.some((l) => Boolean(l.filters.glassFallbackTint));
    features.push({
      feature: 'Cristal / Glass shader y desenfoque progresivo',
      minAndroid: 'Android 10+',
      hasFallback: hasCustomFallback,
      detail: 'Android 13+ usa Skia AGSL; Android 10–12 usa OpenGL ES 3.0 Dual-Kawase; Android 7–9 usa glass.fallback.',
    });
  }

  const includeBgsForCompat = project.includeBackgrounds !== false;
  const hasShaderBlocksOrBgs =
    (includeBgsForCompat && project.backgrounds.some((b) => b.type === 'shader')) ||
    project.layers.some(
      (l) =>
        l.visible &&
        (l.type === 'shader' ||
          (l.type === 'progress' && l.props.progressMode !== 'images' && l.props.barStyle === 'wavy') ||
          (l.type === 'visualizer' &&
            (l.props.vizStyle === 'gradient' ||
              l.props.vizStyle === 'glow' ||
              l.props.vizStyle === 'dual' ||
              l.props.vizStyle === 'segments')) ||
          Boolean(l.props.lyricsFillShaderCode?.trim()) ||
          Boolean(l.props.lyricsEffectShaderCode?.trim()))
    ) ||
    Boolean(
      (project.theme?.enabled &&
        (project.theme.coverShaderCode?.trim() ||
          project.theme.screenShaderCode?.trim() ||
          project.theme.startup?.shaderCode?.trim())) ||
        (project.theme?.startup?.enabled && project.theme.startup.shaderCode?.trim())
    );

  if (hasShaderBlocksOrBgs) {
    features.push({
      feature: 'Shaders AGSL (Fondos, Bloques, Letras o Tema)',
      minAndroid: 'Android 13+',
      hasFallback: true,
      detail: 'Android 7–12 muestra el fallback estático o portada difuminada sin romper la skin.',
    });
  }

  const hasAnimatedMedia =
    project.layers.some(
      (l) =>
        l.visible &&
        ((l.rasterDataUrl && /^data:image\/(gif|webp)/i.test(l.rasterDataUrl)) ||
          (l.props.coverMediaDataUrl && /^data:image\/(gif|webp)/i.test(l.props.coverMediaDataUrl)))
    ) ||
    (includeBgsForCompat &&
      project.backgrounds.some(
        (b) =>
          (b.imageDataUrl && /^data:image\/(gif|webp)/i.test(b.imageDataUrl)) ||
          (b.mediaDataUrl && /^data:image\/(gif|webp)/i.test(b.mediaDataUrl))
      ));
  if (hasAnimatedMedia) {
    features.push({
      feature: 'GIF / WebP animado',
      minAndroid: 'Android 9+',
      hasFallback: true,
      detail: 'En Android 7–8 se muestra el primer fotograma estático.',
    });
  }

  let minFullAndroid: AndroidCompatibilityReport['minFullAndroid'] = 'Android 7+';
  if (features.some((f) => f.minAndroid === 'Android 13+')) minFullAndroid = 'Android 13+';
  else if (features.some((f) => f.minAndroid === 'Android 12+')) minFullAndroid = 'Android 12+';
  else if (features.some((f) => f.minAndroid === 'Android 10+')) minFullAndroid = 'Android 10+';
  else if (features.some((f) => f.minAndroid === 'Android 9+')) minFullAndroid = 'Android 9+';

  return { minFullAndroid, features };
}

export async function compileMochyProject(rawProject: MochyProject): Promise<CompiledMochyOutput> {
  const project =
    rawProject.miniPlayer && !rawProject.mini
      ? migrateLegacyMiniPlayer(rawProject)
      : rawProject;
  const issues: ValidationIssue[] = [];
  const assets: { path: string; data: Uint8Array | string; bytes: number; isImage: boolean }[] = [];
  const ignoredAssets: IgnoredAssetEntry[] = [];
  const assetPathMap = new Map<string, string>();
  let shaderCount = 0;

  const pushZipAsset = (entry: {
    path: string;
    data: Uint8Array | string;
    bytes: number;
    isImage: boolean;
  }): boolean => {
    const clean = sanitizeZipPath(entry.path);
    if (!isUnpackableZipExtension(clean)) {
      const ext = clean.split('.').pop()?.toLowerCase() || 'desconocida';
      const reason =
        ext === 'webm' || ext === 'mp4'
          ? 'Mochy no desempaqueta .webm/.mp4 del ZIP (solo .png, .jpg, .webp y .gif). Usa GIF/WebP animado local o URL https:// (.mp4/.webm/.m3u8).'
          : `Extensión ".${ext}" ignorada por SkinFiles.kt al desempaquetar el ZIP.`;
      ignoredAssets.push({ path: clean, reason, bytes: entry.bytes });
      issues.push({
        severity: 'error',
        code: ext === 'webm' || ext === 'mp4' ? 'VIDEO_NOT_SUPPORTED_IN_ZIP' : 'ZIP_EXTENSION_IGNORED',
        message: `${clean}: ${reason}`,
        target: clean,
      });
      return false;
    }
    assets.push({ ...entry, path: clean });
    return true;
  };

  if (project.designHeight < MOCHY_LIMITS.DESIGN_HEIGHT_MIN || project.designHeight > MOCHY_LIMITS.DESIGN_HEIGHT_MAX) {
    issues.push({
      severity: 'error',
      code: 'DESIGN_HEIGHT_OUT_OF_RANGE',
      field: 'designHeight',
      message: `El alto de diseño (${project.designHeight} dp) debe estar entre ${MOCHY_LIMITS.DESIGN_HEIGHT_MIN} y ${MOCHY_LIMITS.DESIGN_HEIGHT_MAX} dp.`,
    });
  }
  if (project.designWidth < MOCHY_LIMITS.DESIGN_WIDTH_MIN || project.designWidth > MOCHY_LIMITS.DESIGN_WIDTH_MAX) {
    issues.push({
      severity: 'error',
      code: 'DESIGN_WIDTH_OUT_OF_RANGE',
      field: 'designWidth',
      message: `El ancho de diseño (${project.designWidth} dp) debe estar entre ${MOCHY_LIMITS.DESIGN_WIDTH_MIN} y ${MOCHY_LIMITS.DESIGN_WIDTH_MAX} dp.`,
    });
  }

  const safeId = sanitizeSlug(project.id || project.name);
  if (!project.id.trim()) {
    issues.push({ severity: 'error', code: 'MISSING_ID', message: 'El manifest requiere un "id" estable.' });
  }
  if (!project.name.trim()) {
    issues.push({ severity: 'error', code: 'MISSING_NAME', message: 'El manifest requiere un "name".' });
  }

  // 1 & 2. Transcoded Media Assets -> normalized ASCII paths under assets/ (no .svg/.webm/.mp4 in ZIP)
  const usedNames = new Set<string>();
  const buttonImgPathMap = new Map<string, string>();
  const buttonImgOnPathMap = new Map<string, string>();
  const coverFramePathMap = new Map<string, string>();
  const coverMediaPathMap = new Map<string, string>();
  const keyframesMap: Record<string, unknown> = {};
  if (project.playerKeyframes) {
    for (const [k, v] of Object.entries(project.playerKeyframes)) {
      if (Object.keys(keyframesMap).length >= MOCHY_LIMITS.MAX_KEYFRAME_SETS) break;
      keyframesMap[k] = structuredClone(v);
    }
  }

  const decodeBase64ToUint8 = (b64: string): Uint8Array => {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  };

  const reserveAssetName = (rawStem: string, ext: string, folder = 'assets'): string => {
    const cleanStem = normalizeSafeAssetSlug(rawStem, 'asset');
    let stem = cleanStem;
    let counter = 2;
    while (usedNames.has(`${folder}/${stem}`)) {
      stem = `${cleanStem}_${counter++}`;
    }
    usedNames.add(`${folder}/${stem}`);
    return sanitizeZipPath(`${folder}/${stem}.${ext}`);
  };

  const registerImageBinaryAsset = async (
    dataUrl: string | undefined,
    rawStem: string,
    contextLabel: string,
    folder = 'assets',
    expectedDimensions?: { width: number; height: number },
    perspectiveBake?: {
      rotateX?: number;
      rotateY?: number;
      flipH?: boolean;
      flipV?: boolean;
      perspective?: number;
      layerWidth?: number;
      layerHeight?: number;
    }
  ): Promise<string | undefined> => {
    if (!isValidMediaDataUrl(dataUrl)) {
      issues.push({
        severity: 'error',
        code: 'MISSING_IMAGE_ASSET',
        message: `${contextLabel}: recurso de imagen vacío o inválido; Mochy Android requiere PNG/WebP/JPG/GIF válido.`,
        target: contextLabel,
      });
      return undefined;
    }
    const rawExt = getExtensionFromDataUrl(dataUrl!);
    if (rawExt === 'webm' || rawExt === 'mp4') {
      const approxBytes = dataUrlToUint8Array(dataUrl!).length;
      const ignoredPath = sanitizeZipPath(`${folder}/${normalizeSafeAssetSlug(rawStem, 'media')}.${rawExt}`);
      const reason =
        'Mochy no desempaqueta .webm/.mp4 del ZIP. Usa GIF o WebP animado local (o enlace https:// para liveCover).';
      ignoredAssets.push({ path: ignoredPath, reason, bytes: approxBytes });
      issues.push({
        severity: 'error',
        code: 'VIDEO_NOT_SUPPORTED_IN_ZIP',
        message: `${contextLabel}: ${reason}`,
        target: ignoredPath,
      });
      return undefined;
    }
    const hasPerspectiveBake =
      perspectiveBake &&
      (Math.abs(perspectiveBake.rotateX ?? 0) >= 0.5 ||
        Math.abs(perspectiveBake.rotateY ?? 0) >= 0.5 ||
        Boolean(perspectiveBake.flipH) ||
        Boolean(perspectiveBake.flipV));
    const transcoded = hasPerspectiveBake
      ? await applyPerspectiveHomographyPng(dataUrl!, {
          ...perspectiveBake,
          maxSide: MAX_MOCHY_IMAGE_SIDE_PX,
        })
      : await transcodeMediaDataUrlForMochy(dataUrl!, MAX_MOCHY_IMAGE_SIDE_PX);
    if (!transcoded || transcoded.bytes.length === 0) {
      issues.push({
        severity: 'error',
        code: 'MISSING_IMAGE_ASSET',
        message: `${contextLabel}: no se pudo serializar a PNG/WebP/GIF binario (0 bytes).`,
        target: contextLabel,
      });
      return undefined;
    }
    if (!isUnpackableZipExtension(transcoded.ext)) {
      const ignoredPath = sanitizeZipPath(`${folder}/${normalizeSafeAssetSlug(rawStem, 'asset')}.${transcoded.ext}`);
      const reason = 'Mochy no desempaqueta archivos de video o extensiones no permitidas del ZIP.';
      ignoredAssets.push({ path: ignoredPath, reason, bytes: transcoded.bytes.length });
      issues.push({
        severity: 'error',
        code: 'VIDEO_NOT_SUPPORTED_IN_ZIP',
        message: `${contextLabel}: ${reason}`,
        target: ignoredPath,
      });
      return undefined;
    }
    if (expectedDimensions) {
      const dims = readPngDimensions(transcoded.bytes);
      if (
        dims &&
        (dims.width !== expectedDimensions.width || dims.height !== expectedDimensions.height)
      ) {
        issues.push({
          severity: 'info',
          code: 'RECOMMENDED_IMAGE_DIMENSIONS',
          message: `${contextLabel} mide ${dims.width}×${dims.height} px (Mochy recomienda ${expectedDimensions.width}×${expectedDimensions.height} px).`,
          target: contextLabel,
        });
      }
    }
    const relPath = reserveAssetName(rawStem, transcoded.ext, folder);
    const added = pushZipAsset({
      path: relPath,
      data: transcoded.bytes,
      bytes: transcoded.bytes.length,
      isImage: true,
    });
    return added ? relPath : undefined;
  };

  let iconPath: string | undefined;
  let bannerPath: string | undefined;
  if (project.iconDataUrl) {
    iconPath = await registerImageBinaryAsset(
      project.iconDataUrl,
      'icon',
      'Icono del módulo',
      'assets',
      { width: 512, height: 512 }
    );
  }
  if (project.bannerDataUrl) {
    bannerPath = await registerImageBinaryAsset(
      project.bannerDataUrl,
      'banner',
      'Banner del módulo',
      'assets',
      { width: 1200, height: 600 }
    );
  }

  const resolveGroupChainState = (
    groupId: string | undefined,
    groupMap: Map<string, LayerGroup>
  ): { visible: boolean; opacity: number } => {
    let visible = true;
    let opacity = 1;
    let curId = groupId;
    const seen = new Set<string>();
    while (curId && !seen.has(curId)) {
      seen.add(curId);
      const grp = groupMap.get(curId);
      if (!grp) break;
      if (!grp.visible) visible = false;
      if (grp.opacity !== undefined && grp.opacity < 1) {
        opacity *= clamp(grp.opacity, 0, 1);
      }
      curId = grp.parentGroupId;
    }
    return { visible, opacity };
  };

  const collectAssetsForLayers = async (layers: LayerNode[], groups?: LayerGroup[]) => {
    const groupMap = new Map((groups || []).map((g) => [g.id, g]));
    for (const layer of layers) {
      const grpState = resolveGroupChainState(layer.parentGroupId, groupMap);
      if (!grpState.visible && !layer.when) continue;
      if (layer.type === 'raster' && (layer.visible || layer.when)) {
        const trimmedName = layer.assetFilename?.trim() || '';
        if (/^\{[a-zA-Z0-9_]+\}$/.test(trimmedName)) {
          continue;
        }
        const rawClean = trimmedName ? sanitizeZipPath(trimmedName) : '';
        if (
          !isValidMediaDataUrl(layer.rasterDataUrl) &&
          rawClean &&
          project.importedPackage?.rawFilesBase64[rawClean]
        ) {
          assetPathMap.set(layer.id, rawClean);
          continue;
        }
        const rawStem =
          layer.assetFilename
            ?.replace(/^assets\//i, '')
            .replace(/^images\//i, '')
            .replace(/\.[^.]+$/, '') || `layer_${layer.id}`;
        const isDynOrGif =
          /^\{[a-zA-Z0-9_]+\}$/.test((layer.assetFilename || '').trim()) ||
          /^data:image\/gif/i.test(layer.rasterDataUrl || '');
        const shouldBakePersp =
          !isDynOrGif &&
          Math.abs(layer.rotateX ?? 0) <= 45 &&
          Math.abs(layer.rotateY ?? 0) <= 45;
        const relPath = await registerImageBinaryAsset(
          layer.rasterDataUrl,
          rawStem,
          `Capa "${layer.name}"`,
          'assets',
          undefined,
          shouldBakePersp
            ? {
                rotateX: layer.rotateX,
                rotateY: layer.rotateY,
                flipH: layer.flipH,
                flipV: layer.flipV,
                perspective: layer.perspective,
                layerWidth: layer.width,
                layerHeight: layer.height,
              }
            : undefined
        );
        if (relPath) {
          assetPathMap.set(layer.id, relPath);
        }
      }
      if (layer.type === 'cover' && (layer.visible || layer.when)) {
        if (layer.props.coverFrameDataUrl) {
          const relPath = await registerImageBinaryAsset(
            layer.props.coverFrameDataUrl,
            `cover_frame_${layer.name}`,
            `Marco de "${layer.name}"`
          );
          if (relPath) coverFramePathMap.set(layer.id, relPath);
        }
        if (layer.props.coverMediaDataUrl && !resolveCoverMenuSettingForLayer(layer, project)) {
          const ext = getExtensionFromDataUrl(layer.props.coverMediaDataUrl);
          if (ext === 'webm' || ext === 'mp4') {
            const bytes = dataUrlToUint8Array(layer.props.coverMediaDataUrl);
            const ignoredPath = sanitizeZipPath(`loops/cover_${sanitizeSlug(layer.name)}.${ext}`);
            const reason = 'Mochy no desempaqueta .webm/.mp4 del ZIP en cover.media. Usa GIF/WebP animado local o una URL https:// (.mp4/.webm/.m3u8).';
            ignoredAssets.push({ path: ignoredPath, reason, bytes: bytes.length });
            issues.push({
              severity: 'error',
              code: 'VIDEO_NOT_SUPPORTED_IN_ZIP',
              layerId: layer.id,
              message: `Portada "${layer.name}": ${reason}`,
              target: ignoredPath,
            });
          } else {
            const loopPath = await registerImageBinaryAsset(
              layer.props.coverMediaDataUrl,
              `cover_${sanitizeSlug(layer.name)}`,
              `Loop de portada "${layer.name}"`,
              'loops'
            );
            if (loopPath) coverMediaPathMap.set(layer.id, loopPath);
          }
        }
      }
      if (layer.type === 'button' && (layer.visible || layer.when)) {
        if (layer.props.buttonImage) {
          const relPath = await registerImageBinaryAsset(
            layer.props.buttonImage,
            `btn_${layer.name}`,
            `Botón "${layer.name}" (image)`
          );
          if (relPath) buttonImgPathMap.set(layer.id, relPath);
        }
        if (layer.props.buttonImageOn) {
          const relPath = await registerImageBinaryAsset(
            layer.props.buttonImageOn,
            `btn_${layer.name}_on`,
            `Botón "${layer.name}" (imageOn)`
          );
          if (relPath) buttonImgOnPathMap.set(layer.id, relPath);
        }
      }
      if (layer.type === 'progress' && (layer.visible || layer.when) && layer.props.progressMode === 'images') {
        if (layer.props.trackImageDataUrl) {
          const relPath = await registerImageBinaryAsset(
            layer.props.trackImageDataUrl,
            `prog_track_${layer.name}`,
            `Progreso "${layer.name}" (barra fondo)`
          );
          if (relPath) assetPathMap.set(`${layer.id}:progTrack`, relPath);
        }
        if (layer.props.progressImageDataUrl) {
          const relPath = await registerImageBinaryAsset(
            layer.props.progressImageDataUrl,
            `prog_fill_${layer.name}`,
            `Progreso "${layer.name}" (progreso)`
          );
          if (relPath) assetPathMap.set(`${layer.id}:progFill`, relPath);
        }
        if (layer.props.progressThumbImageDataUrl) {
          const relPath = await registerImageBinaryAsset(
            layer.props.progressThumbImageDataUrl,
            `prog_thumb_${layer.name}`,
            `Progreso "${layer.name}" (puntero)`
          );
          if (relPath) assetPathMap.set(`${layer.id}:progThumb`, relPath);
        }
      }
      if (
        layer.type === 'progress' &&
        (layer.visible || layer.when) &&
        layer.props.progressMode !== 'images' &&
        layer.props.barStyle === 'wavy'
      ) {
        const sPath = sanitizeZipPath(`shaders/progress-wavy-${sanitizeSlug(layer.name)}.agsl`);
        const barH = clamp(Math.round(layer.props.progressBarHeight ?? 6), 2, 36);
        const thumbSz = clamp(Math.round(layer.props.progressThumbSize ?? 28), 10, 48);
        const thFactor = Math.max(1.5, Math.min(7.0, barH * 0.36)).toFixed(2);
        const rFactor = Math.max(4.5, Math.min(13.0, thumbSz * 0.28)).toFixed(2);
        const rawColor = (layer.props.color || '').trim();
        let activeColorExpr = 'accent.rgb';
        const hexMatch = rawColor.match(/^#(?:([0-9a-fA-F]{2}))?([0-9a-fA-F]{2})([0-9a-fA-F]{2})([0-9a-fA-F]{2})$/);
        if (hexMatch) {
          const rr = (parseInt(hexMatch[2], 16) / 255).toFixed(3);
          const gg = (parseInt(hexMatch[3], 16) / 255).toFixed(3);
          const bb = (parseInt(hexMatch[4], 16) / 255).toFixed(3);
          activeColorExpr = `half3(${rr}, ${gg}, ${bb})`;
        } else if (rawColor === 'ink') {
          activeColorExpr = 'half3(1.0, 1.0, 1.0)';
        } else if (rawColor === 'inkSoft') {
          activeColorExpr = 'half3(0.78, 0.80, 0.86)';
        }
        const wavyAgsl = `uniform float2 size;
uniform float time;
uniform float progress;
uniform float playing;
uniform float density;
layout(color) uniform half4 accent;

half4 main(float2 p) {
    float dp = max(density, 1.0);
    float th = ${thFactor} * dp;
    float r = ${rFactor} * dp;
    float x0 = 10.0 * dp;
    float x1 = max(x0 + 4.0, size.x - 10.0 * dp);
    float cy = size.y * 0.5;
    float tx = mix(x0, x1, clamp(progress, 0.0, 1.0));
    float amp = 3.2 * dp * playing;
    float k = 6.2831853 / (24.0 * dp);
    float px = clamp(p.x, x0, tx);
    float yw = cy + amp * sin(k * px - time * 2.6);
    float dActive = length(float2(p.x - px, p.y - yw));
    float dRest = length(float2(p.x - clamp(p.x, tx, x1), p.y - cy));
    float dKnob = length(p - float2(tx, cy));
    half aAct = half(clamp(th - dActive + 0.6, 0.0, 1.0));
    half aRest = half(clamp(th - dRest + 0.6, 0.0, 1.0) * 0.35);
    half aKnob = half(clamp(r - dKnob + 0.6, 0.0, 1.0));
    half a = max(aKnob, max(aAct, aRest));
    half3 col = ${activeColorExpr};
    return half4(col * a, a);
}`;
        shaderCount++;
        issues.push(...validateAgslShader(wavyAgsl, sPath, { requiresContentShader: false }));
        const enc = new TextEncoder().encode(wavyAgsl);
        pushZipAsset({ path: sPath, data: wavyAgsl, bytes: enc.length, isImage: false });
        assetPathMap.set(`${layer.id}:progWavyShader`, sPath);
      }
      if (
        layer.type === 'visualizer' &&
        (layer.visible || layer.when) &&
        (layer.props.vizStyle === 'gradient' ||
          layer.props.vizStyle === 'glow' ||
          layer.props.vizStyle === 'dual' ||
          layer.props.vizStyle === 'segments')
      ) {
        const vStyle = layer.props.vizStyle;
        const sPath = reserveAssetName(`viz_${vStyle}_${layer.name}`, 'agsl', 'shaders');
        const count = clamp(Math.round(layer.props.vizCount || 24), 4, 40);
        const fillRatio = clamp(layer.props.vizFill ?? 0.6, 0.1, 1);
        const isRound = layer.props.vizRound !== false;
        const usedTokens: { accent?: boolean; played?: boolean; remaining?: boolean; ink?: boolean } = {};
        const colorToAgslExpr = (rawColor: string | undefined, defaultHex: string): string => {
          const raw = (rawColor || '').trim();
          if (!raw) return colorToAgslExpr(defaultHex, '#38BDF8');
          if (raw === 'accent') {
            usedTokens.accent = true;
            return 'accent';
          }
          if (raw === 'played') {
            usedTokens.played = true;
            return 'played';
          }
          if (raw === 'remaining') {
            usedTokens.remaining = true;
            return 'remaining';
          }
          if (raw === 'ink') {
            usedTokens.ink = true;
            return 'ink';
          }
          if (raw === 'inkSoft') return 'half4(0.78, 0.80, 0.86, 0.72)';
          if (raw === 'chip') return 'half4(1.0, 1.0, 1.0, 0.20)';
          if (raw === 'none' || raw === 'transparent') return 'half4(0.0, 0.0, 0.0, 0.0)';
          const m = raw.match(
            /^#(?:([0-9a-fA-F]{2}))?([0-9a-fA-F]{2})([0-9a-fA-F]{2})([0-9a-fA-F]{2})$/
          );
          if (m) {
            const a = m[1] ? (parseInt(m[1], 16) / 255).toFixed(3) : '1.0';
            const r = (parseInt(m[2], 16) / 255).toFixed(3);
            const g = (parseInt(m[3], 16) / 255).toFixed(3);
            const b = (parseInt(m[4], 16) / 255).toFixed(3);
            return `half4(${r}, ${g}, ${b}, ${a})`;
          }
          if (defaultHex && defaultHex !== raw) return colorToAgslExpr(defaultHex, '#38BDF8');
          usedTokens.accent = true;
          return 'accent';
        };

        const c1Expr = colorToAgslExpr(layer.props.color || 'played', '#38BDF8');
        const defaultSecond =
          vStyle === 'segments'
            ? '#F43F5E'
            : vStyle === 'glow'
            ? '#22D3EE'
            : vStyle === 'gradient'
            ? '#EC4899'
            : '#A855F7';
        const c2Expr = colorToAgslExpr(layer.props.activeColor || defaultSecond, defaultSecond);
        const cTrackExpr =
          vStyle === 'segments'
            ? colorToAgslExpr(layer.props.trackColor || '#22FFFFFF', '#22FFFFFF')
            : 'half4(0.0)';

        const tokenDecls = [
          usedTokens.accent ? 'layout(color) uniform half4 accent;' : '',
          usedTokens.played ? 'layout(color) uniform half4 played;' : '',
          usedTokens.remaining ? 'layout(color) uniform half4 remaining;' : '',
          usedTokens.ink ? 'layout(color) uniform half4 ink;' : '',
        ]
          .filter(Boolean)
          .join('\n');

        const baseHeader = `uniform float2 size;
uniform float time;
uniform float bass;
uniform float mid;
uniform float treble;
uniform float level;
uniform float playing;
uniform float density;
${tokenDecls}`.trim();

        let vizAgsl = '';
        if (vStyle === 'gradient') {
          vizAgsl = `${baseHeader}

half4 main(float2 p) {
    float dp = max(density, 1.0);
    float n = ${count.toFixed(1)};
    float2 uv = p / max(size, float2(1.0));
    float colIdx = floor(clamp(uv.x, 0.0, 0.9999) * n);
    float t = colIdx / max(n - 1.0, 1.0);
    float band = t < 0.32 ? bass : (t < 0.70 ? mid : treble);
    float ripple = 0.5 + 0.5 * sin(time * 6.2 + colIdx * 0.61) * cos(time * 2.5 - colIdx * 0.29);
    float hNorm = clamp(mix(0.14, 0.14 + ripple * 0.84 * clamp(band * 1.1 + level * 0.2, 0.0, 1.0), playing), 0.10, 0.96);
    float slotW = size.x / n;
    float barW = max(2.0 * dp, slotW * ${fillRatio.toFixed(3)});
    float barH = max(barW, hNorm * size.y);
    float cx = (colIdx + 0.5) * slotW;
    float cy = size.y - barH * 0.5;
    float rad = ${isRound ? 'min(barW * 0.5, barH * 0.5)' : '0.0'};
    float2 d = abs(p - float2(cx, cy)) - float2(max(0.0, barW * 0.5 - rad), max(0.0, barH * 0.5 - rad));
    float dist = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - rad;
    half mask = half(clamp(0.75 - dist, 0.0, 1.0));
    half4 c1 = ${c1Expr};
    half4 c2 = ${c2Expr};
    half4 grad = mix(c2, c1, half(clamp(uv.y, 0.0, 1.0)));
    half a = mask * grad.a;
    return half4(grad.rgb * a, a);
}`;
        } else if (vStyle === 'glow') {
          vizAgsl = `${baseHeader}

float barSdf(float2 p, float colIdx, float n, float dp) {
    float idx = clamp(colIdx, 0.0, n - 1.0);
    float t = idx / max(n - 1.0, 1.0);
    float band = t < 0.32 ? bass : (t < 0.70 ? mid : treble);
    float ripple = 0.5 + 0.5 * sin(time * 6.5 + idx * 0.58) * cos(time * 2.7 - idx * 0.31);
    float hNorm = clamp(mix(0.16, 0.16 + ripple * 0.82 * clamp(band * 1.1 + level * 0.2, 0.0, 1.0), playing), 0.12, 0.94);
    float slotW = size.x / n;
    float barW = max(2.0 * dp, slotW * ${fillRatio.toFixed(3)});
    float barH = max(barW, hNorm * size.y);
    float cx = (idx + 0.5) * slotW;
    float cy = size.y * 0.5;
    float rad = ${isRound ? 'min(barW * 0.5, barH * 0.5)' : '0.0'};
    float2 d = abs(p - float2(cx, cy)) - float2(max(0.0, barW * 0.5 - rad), max(0.0, barH * 0.5 - rad));
    return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - rad;
}

half4 main(float2 p) {
    float dp = max(density, 1.0);
    float n = ${count.toFixed(1)};
    float2 uv = p / max(size, float2(1.0));
    float colIdx = floor(clamp(uv.x, 0.0, 0.9999) * n);
    float d0 = barSdf(p, colIdx, n, dp);
    float dL = barSdf(p, max(0.0, colIdx - 1.0), n, dp);
    float dR = barSdf(p, min(n - 1.0, colIdx + 1.0), n, dp);
    float distGlow = max(0.0, min(d0, min(dL, dR)));
    half coreA = half(clamp(0.75 - d0, 0.0, 1.0));
    half haloA = half(exp(-distGlow * 0.22 / dp) * 0.52);
    half4 c1 = ${c1Expr};
    half4 c2 = ${c2Expr};
    half3 baseCol = mix(c2.rgb, c1.rgb, coreA);
    baseCol = mix(baseCol, half3(1.0), coreA * half(0.28));
    half a = clamp(max(coreA * c1.a, haloA * c2.a), 0.0, 1.0);
    return half4(baseCol * a, a);
}`;
        } else if (vStyle === 'dual') {
          const freq = (1.4 + count * 0.14).toFixed(2);
          const strokeDp = clamp(1.4 + fillRatio * 3.8, 1.4, 5.5).toFixed(2);
          vizAgsl = `${baseHeader}

float waveY1(float u) {
    float energy = mix(bass, treble, u) * 0.65 + mid * 0.35 + level * 0.22;
    float amp = clamp(mix(0.10, 0.40 * clamp(energy, 0.15, 1.0), playing), 0.06, 0.42);
    float env = sin(u * 3.14159265);
    return size.y * (0.5 + amp * env * sin(u * ${freq} * 6.2831853 - time * 3.4));
}

float waveY2(float u) {
    float energy = mix(mid, treble, u) * 0.65 + bass * 0.35 + level * 0.22;
    float amp = clamp(mix(0.08, 0.36 * clamp(energy, 0.15, 1.0), playing), 0.05, 0.38);
    float env = sin(u * 3.14159265);
    return size.y * (0.5 - amp * env * sin(u * ${(Number(freq) * 1.18).toFixed(2)} * 6.2831853 + time * 2.7 + 1.1));
}

half4 main(float2 p) {
    float dp = max(density, 1.0);
    float2 uv = p / max(size, float2(1.0));
    float du = 1.5 / max(size.x, 1.0);
    float y1 = waveY1(uv.x);
    float y1R = waveY1(clamp(uv.x + du, 0.0, 1.0));
    float slope1 = (y1R - y1) / 1.5;
    float d1 = abs(p.y - y1) / sqrt(1.0 + slope1 * slope1);
    float y2 = waveY2(uv.x);
    float y2R = waveY2(clamp(uv.x + du, 0.0, 1.0));
    float slope2 = (y2R - y2) / 1.5;
    float d2 = abs(p.y - y2) / sqrt(1.0 + slope2 * slope2);
    float rStroke = ${strokeDp} * 0.5 * dp;
    float aa = ${isRound ? '1.1' : '0.65'} * dp;
    half a1 = half(clamp(rStroke + aa - d1, 0.0, 1.0));
    half a2 = half(clamp(rStroke * 0.85 + aa - d2, 0.0, 1.0) * 0.9);
    half g1 = half(exp(-d1 * 0.22 / dp) * 0.22);
    half g2 = half(exp(-d2 * 0.22 / dp) * 0.18);
    half4 c1 = ${c1Expr};
    half4 c2 = ${c2Expr};
    half src1A = clamp(max(a1, g1), 0.0, 1.0) * c1.a;
    half src2A = clamp(max(a2, g2), 0.0, 1.0) * c2.a;
    half4 outCol = half4(c2.rgb * src2A, src2A);
    outCol = half4(c1.rgb * src1A + outCol.rgb * (1.0 - src1A), src1A + outCol.a * (1.0 - src1A));
    return outCol;
}`;
        } else {
          // segments: LED matrix
          const rows = Math.max(5, Math.min(12, Math.round((layer.height || 64) / 7)));
          vizAgsl = `${baseHeader}

half4 main(float2 p) {
    float dp = max(density, 1.0);
    float n = ${count.toFixed(1)};
    float rows = ${rows.toFixed(1)};
    float2 uv = p / max(size, float2(1.0));
    float colIdx = floor(clamp(uv.x, 0.0, 0.9999) * n);
    float rowIdx = floor(clamp(1.0 - uv.y, 0.0, 0.9999) * rows);
    float t = colIdx / max(n - 1.0, 1.0);
    float band = t < 0.32 ? bass : (t < 0.70 ? mid : treble);
    float ripple = 0.5 + 0.5 * sin(time * 6.4 + colIdx * 0.55) * cos(time * 2.6 - colIdx * 0.33);
    float hNorm = clamp(mix(0.15, 0.15 + ripple * 0.85 * clamp(band * 1.1 + level * 0.2, 0.0, 1.0), playing), 0.10, 1.0);
    float slotW = size.x / n;
    float slotH = size.y / rows;
    float cellW = max(2.0 * dp, slotW * ${fillRatio.toFixed(3)});
    float cellH = max(2.0 * dp, slotH * 0.70);
    float cx = (colIdx + 0.5) * slotW;
    float cy = size.y - (rowIdx + 0.5) * slotH;
    float rad = ${isRound ? 'min(min(cellW, cellH) * 0.28, 2.5 * dp)' : '0.0'};
    float2 d = abs(p - float2(cx, cy)) - float2(max(0.0, cellW * 0.5 - rad), max(0.0, cellH * 0.5 - rad));
    float dist = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - rad;
    half mask = half(clamp(0.75 - dist, 0.0, 1.0));
    float rowTop = (rowIdx + 0.65) / rows;
    half4 c1 = ${c1Expr};
    half4 c2 = ${c2Expr};
    half4 cTrack = ${cTrackExpr};
    half4 cellCol = hNorm >= rowTop ? (rowIdx >= rows * 0.75 ? c2 : c1) : cTrack;
    half a = mask * cellCol.a;
    return half4(cellCol.rgb * a, a);
}`;
        }

        shaderCount++;
        issues.push(...validateAgslShader(vizAgsl, sPath, { requiresContentShader: false }));
        const enc = new TextEncoder().encode(vizAgsl);
        pushZipAsset({ path: sPath, data: vizAgsl, bytes: enc.length, isImage: false });
        assetPathMap.set(`${layer.id}:vizShader`, sPath);
      }
      if (layer.type === 'shader' && layer.props.shaderCode) {
        const sPath = sanitizeZipPath(layer.props.shaderFile || `shaders/${sanitizeSlug(layer.name)}.agsl`);
        shaderCount++;
        issues.push(...validateAgslShader(layer.props.shaderCode, sPath, { requiresContentShader: false }));
        const enc = new TextEncoder().encode(layer.props.shaderCode);
        pushZipAsset({ path: sPath, data: layer.props.shaderCode, bytes: enc.length, isImage: false });
      }
      if (layer.type === 'box' && layer.filters.glassShaderCode?.trim()) {
        const gPath = sanitizeZipPath(
          layer.filters.glassShaderFile || `shaders/box-glass-${sanitizeSlug(layer.name)}.agsl`
        );
        shaderCount++;
        issues.push(...validateAgslShader(layer.filters.glassShaderCode, gPath, { requiresContentShader: false }));
        const enc = new TextEncoder().encode(layer.filters.glassShaderCode);
        pushZipAsset({ path: gPath, data: layer.filters.glassShaderCode, bytes: enc.length, isImage: false });
      }
      if (layer.type === 'lyrics') {
        if (layer.props.lyricsFillShaderCode?.trim()) {
          const lfPath = sanitizeZipPath(
            layer.props.lyricsFillShaderFile || `shaders/lyrics-fill-${sanitizeSlug(layer.name)}.agsl`
          );
          shaderCount++;
          issues.push(...validateAgslShader(layer.props.lyricsFillShaderCode, lfPath, { requiresContentShader: false }));
          const enc = new TextEncoder().encode(layer.props.lyricsFillShaderCode);
          pushZipAsset({ path: lfPath, data: layer.props.lyricsFillShaderCode, bytes: enc.length, isImage: false });
        }
        if (layer.props.lyricsEffectShaderCode?.trim()) {
          const lePath = sanitizeZipPath(
            layer.props.lyricsEffectShaderFile || `shaders/lyrics-effect-${sanitizeSlug(layer.name)}.agsl`
          );
          shaderCount++;
          issues.push(...validateAgslShader(layer.props.lyricsEffectShaderCode, lePath, { requiresContentShader: false }));
          const enc = new TextEncoder().encode(layer.props.lyricsEffectShaderCode);
          pushZipAsset({ path: lePath, data: layer.props.lyricsEffectShaderCode, bytes: enc.length, isImage: false });
        }
      }
    }
  };

  // If we have an unmodified imported community package, preserve its exact raw assets & manifest 1:1
  if (project.importedPackage && !project.importedPackage.dirty) {
    for (const [rawPath, b64] of Object.entries(project.importedPackage.rawFilesBase64)) {
      const clean = sanitizeZipPath(rawPath);
      if (clean === 'manifest.json' || !isUnpackableZipExtension(clean)) continue;
      const bytes = decodeBase64ToUint8(b64);
      assets.push({
        path: clean,
        data: bytes,
        bytes: bytes.length,
        isImage: /\.(png|jpe?g|webp|gif)$/i.test(clean),
      });
    }

    const exactManifest = structuredClone(project.importedPackage.sourceManifest);
    for (const k of Object.keys(exactManifest)) {
      if (BLOCKED_PWA_KEYS.has(k)) delete exactManifest[k];
    }
    const assetAuditIssues = auditManifestAssetReferences(exactManifest, assets);
    issues.push(...assetAuditIssues);

    const countMaxBlocksPerListInManifest = (node: unknown): number => {
      if (!node || typeof node !== 'object') return 0;
      if (Array.isArray(node)) {
        let best = 0;
        for (const item of node) {
          best = Math.max(best, countMaxBlocksPerListInManifest(item));
        }
        return best;
      }
      const obj = node as Record<string, unknown>;
      let best = Array.isArray(obj.blocks) ? obj.blocks.length : 0;
      for (const v of Object.values(obj)) {
        if (v && typeof v === 'object') {
          best = Math.max(best, countMaxBlocksPerListInManifest(v));
        }
      }
      return best;
    };

    const manifestJson = JSON.stringify(exactManifest, null, 2);
    const manifestBytes = new Blob([manifestJson]).size;
    const totalAssetBytes = assets.reduce((acc, a) => acc + a.bytes, 0);
    const totalBytes = manifestBytes + totalAssetBytes;
    const totalFiles = assets.length + 1;
    const exactMaxListLen = countMaxBlocksPerListInManifest(exactManifest.player);

    return {
      manifest: exactManifest,
      manifestJson,
      assets,
      ignoredAssets,
      issues,
      compatibility: analyzeAndroidCompatibility(project),
      stats: {
        manifestBytes,
        totalFiles,
        totalBytes,
        blockCount: exactMaxListLen,
        shaderCount: assets.filter((a) => /\.(agsl|sksl)$/i.test(a.path)).length,
      },
    };
  }

  const includeMenus = project.includeMenus !== false;
  const includeBackgrounds = project.includeBackgrounds !== false;
  await collectAssetsForLayers(project.layers, project.groups);
  if (project.lyricsPage?.enabled) await collectAssetsForLayers(project.lyricsPage.layers, project.lyricsPage.groups);
  if (project.queuePage?.enabled) await collectAssetsForLayers(project.queuePage.layers, project.queuePage.groups);
  if (project.mini?.enabled) await collectAssetsForLayers(project.mini.layers, project.mini.groups);
  if (includeMenus && project.customSheets) {
    for (const cs of project.customSheets) {
      await collectAssetsForLayers(cs.layers || [], cs.groups);
    }
  }

  const compileBgList = async (bgs: BackgroundLayerConfig[], prefix: string): Promise<Record<string, unknown>[]> => {
    const outList: Record<string, unknown>[] = [];
    for (let idx = 0; idx < bgs.length; idx++) {
      const bg = bgs[idx];
      const rawBg = bg as BackgroundLayerConfig & {
        blurRadius?: number;
        gradientColors?: string[];
      };
      const effType =
        bg.type === 'blurredCover' &&
        (bg.blur !== undefined || rawBg.blurRadius !== undefined || bg.dim !== undefined)
          ? 'coverBlur'
          : bg.type === 'solid' && bg.color
          ? 'color'
          : bg.type;
      const out: Record<string, unknown> = { type: effType };
      if (effType === 'color' && bg.color) out.color = bg.color;
      const gradColors =
        bg.colors && bg.colors.length >= 2
          ? bg.colors
          : rawBg.gradientColors && rawBg.gradientColors.length >= 2
          ? rawBg.gradientColors
          : undefined;
      if (effType === 'gradient' && gradColors) {
        out.colors = gradColors.slice(0, 6);
      }
      if (effType === 'coverBlur') {
        const effBlur = bg.blur !== undefined ? bg.blur : rawBg.blurRadius;
        if (effBlur !== undefined) out.blur = clamp(effBlur, 0, 80);
        if (bg.dim !== undefined) out.dim = clamp(bg.dim, 0, 0.9);
      }
      if (bg.type === 'image') {
        if (!bg.imageDataUrl) {
          issues.push({
            severity: 'error',
            code: 'MISSING_IMAGE_ASSET',
            message: `Fondo "${prefix}-${idx + 1}" de tipo imagen sin archivo cargado.`,
          });
        } else {
          const ext = getExtensionFromDataUrl(bg.imageDataUrl);
          if (ext === 'webm' || ext === 'mp4') {
            const bytes = dataUrlToUint8Array(bg.imageDataUrl);
            const ignoredPath = sanitizeZipPath(`loops/${prefix}_${idx + 1}.${ext}`);
            const reason = 'Mochy no desempaqueta .webm/.mp4 del ZIP; tampoco el bloque image reproduce video local. Usa GIF o WebP animado.';
            ignoredAssets.push({ path: ignoredPath, reason, bytes: bytes.length });
            issues.push({
              severity: 'error',
              code: 'VIDEO_NOT_SUPPORTED_IN_ZIP',
              message: `Fondo "${prefix}-${idx + 1}": ${reason}`,
              target: ignoredPath,
            });
          } else {
            const imgPath = await registerImageBinaryAsset(
              bg.imageDataUrl,
              `${prefix}_${idx + 1}`,
              `Fondo imagen #${idx + 1}`
            );
            if (imgPath) {
              out.image = imgPath;
              if (bg.blur) out.blur = clamp(bg.blur, 0, 60);
              if (bg.edgeBlur) out.edgeBlur = true;
            }
          }
        }
      }
      if (bg.type === 'liveCover') {
        const mediaList: string[] = [...(bg.media && bg.media.length > 0 ? bg.media : ['video', 'animated'])];
        if (bg.mediaDataUrl) {
          const ext = getExtensionFromDataUrl(bg.mediaDataUrl);
          if (ext === 'webm' || ext === 'mp4') {
            const bytes = dataUrlToUint8Array(bg.mediaDataUrl);
            const ignoredPath = sanitizeZipPath(`loops/live_${prefix}_${idx + 1}.${ext}`);
            const reason = 'Mochy no desempaqueta .webm/.mp4 del ZIP en liveCover. Usa GIF/WebP animado local o una URL https:// de video.';
            ignoredAssets.push({ path: ignoredPath, reason, bytes: bytes.length });
            issues.push({
              severity: 'error',
              code: 'VIDEO_NOT_SUPPORTED_IN_ZIP',
              message: `Fondo liveCover #${idx + 1}: ${reason}`,
              target: ignoredPath,
            });
          } else {
            const loopImg = await registerImageBinaryAsset(
              bg.mediaDataUrl,
              `live_${prefix}_${idx + 1}`,
              `Fondo liveCover #${idx + 1}`,
              'loops'
            );
            if (loopImg) mediaList.push(loopImg);
          }
        } else if (bg.mediaCustomUrl && bg.mediaCustomUrl.trim()) {
          const customUrl = bg.mediaCustomUrl.trim();
          const isHttps = /^https:\/\//i.test(customUrl);
          const isHttp = /^http:\/\//i.test(customUrl);
          if (isHttp) {
            issues.push({
              severity: 'error',
              code: 'UNSAFE_OR_INVALID_LINK',
              message: `Fondo liveCover #${idx + 1} (${customUrl}): Mochy exige enlaces https:// (http:// no permitido).`,
              target: customUrl,
            });
          } else if (!isHttps && /\.(webm|mp4|mov|avi|m3u8)(\?|#|$)/i.test(customUrl)) {
            const reason = 'Rutas locales .webm/.mp4 no se desempaquetan del ZIP en Android. Usa .webp/.gif local o URL https:// (.mp4/.webm/.m3u8).';
            ignoredAssets.push({ path: sanitizeZipPath(customUrl), reason, bytes: 0 });
            issues.push({
              severity: 'error',
              code: 'VIDEO_NOT_SUPPORTED_IN_ZIP',
              message: `Fondo liveCover #${idx + 1} (${customUrl}): ${reason}`,
              target: customUrl,
            });
          } else {
            if (isHttps && /\.webm(\?|#|$)/i.test(customUrl)) {
              issues.push({
                severity: 'warning',
                code: 'WEBM_ALPHA_WARNING',
                message: `Fondo liveCover #${idx + 1} (${customUrl}): .webm vía https:// funciona como video remoto, pero VP9 suele perder canal alfa en Android; para transparencia usa .webp animado o .gif local.`,
                target: customUrl,
              });
            }
            mediaList.push(customUrl);
          }
        }
        if (mediaList.length > 4) {
          issues.push({
            severity: 'error',
            code: 'TOO_MANY_MEDIA_ENTRIES',
            message: `Fondo liveCover #${idx + 1} tiene ${mediaList.length} fuentes en media; Mochy permite máximo 4.`,
          });
        }
        out.media = mediaList.length === 1 ? mediaList[0] : mediaList;
        out.fallback = { type: bg.fallbackType || 'blurredCover' };
      }
      if (bg.type === 'shader') {
        const code = bg.shaderCode?.trim() ? bg.shaderCode : DEFAULT_AURORA_AGSL;
        const sPath = sanitizeZipPath(bg.shaderFile || `shaders/${prefix}-${idx + 1}.agsl`);
        shaderCount++;
        issues.push(...validateAgslShader(code, sPath, { requiresContentShader: false }));
        const enc = new TextEncoder().encode(code);
        pushZipAsset({ path: sPath, data: code, bytes: enc.length, isImage: false });
        out.shader = sPath;
        out.fallback = { type: bg.fallbackType || 'blurredCover' };
      }
      if (idx > 0 && bg.opacity !== undefined) out.opacity = clamp(bg.opacity, 0, 1);
      if (idx > 0 && bg.animate) {
        const speed = clamp(bg.animateSpeed ?? (bg.animate === 'drift' || bg.animate === 'zoom' ? 0.5 : 1), 0.1, 4);
        const amount = bg.animateAmount !== undefined ? clamp(bg.animateAmount, 0, 3) : 1;
        out.animate =
          amount !== 1
            ? { type: bg.animate, speed: Number(speed.toFixed(2)), amount: Number(amount.toFixed(2)) }
            : { type: bg.animate, speed: Number(speed.toFixed(2)) };
      }
      outList.push(out);
    }
    return outList;
  };

  // 3. Backgrounds (max 4 per Mochy spec — emit error without silent truncation)
  let compiledBgs: Record<string, unknown>[] = [];
  if (includeBackgrounds) {
    if (project.backgrounds.length > MOCHY_LIMITS.MAX_BG_LAYERS) {
      issues.push({
        severity: 'error',
        code: 'TOO_MANY_BACKGROUNDS',
        message: `Tienes ${project.backgrounds.length} capas de fondo; Mochy permite máximo ${MOCHY_LIMITS.MAX_BG_LAYERS}.`,
      });
    }
    compiledBgs = await compileBgList(project.backgrounds, 'bg');
  }

  // 4. Blocks inside ONE root stack { align: 'center', height } matching CanvasStage center 1:1
  const designW = clamp(
    Math.round(project.designWidth),
    MOCHY_LIMITS.DESIGN_WIDTH_MIN,
    MOCHY_LIMITS.DESIGN_WIDTH_MAX
  );
  const designH = clamp(
    Math.round(project.designHeight),
    MOCHY_LIMITS.DESIGN_HEIGHT_MIN,
    MOCHY_LIMITS.DESIGN_HEIGHT_MAX
  );
  const stackH = designH;

  const compileLayerList = (
    layers: LayerNode[],
    targetH: number,
    groups?: LayerGroup[],
    isFlatFlowRoot = false,
    subPageContext?: 'lyricsPage' | 'queuePage'
  ): Record<string, unknown>[] => {
    const groupMap = new Map((groups || []).map((g) => [g.id, g]));

    const buildGroupBounds = (groupId: string): { minX: number; minY: number; maxX: number; maxY: number } | null => {
      const childGroups = new Set<string>([groupId]);
      let added = true;
      while (added) {
        added = false;
        for (const g of groups || []) {
          if (g.parentGroupId && childGroups.has(g.parentGroupId) && !childGroups.has(g.id)) {
            childGroups.add(g.id);
            added = true;
          }
        }
      }
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      let found = false;
      for (const l of layers) {
        if (l.parentGroupId && childGroups.has(l.parentGroupId) && (l.visible || l.when)) {
          found = true;
          minX = Math.min(minX, l.x);
          minY = Math.min(minY, l.y);
          maxX = Math.max(maxX, l.x + l.width);
          maxY = Math.max(maxY, l.y + l.height);
        }
      }
      return found ? { minX, minY, maxX, maxY } : null;
    };

    type TreeItem =
      | { kind: 'layer'; layer: LayerNode }
      | { kind: 'group'; group: LayerGroup };

    const itemsByParent = new Map<string | undefined, TreeItem[]>();
    const registeredGroups = new Set<string>();

    const ensureParentChain = (groupId: string | undefined): void => {
      if (!groupId || registeredGroups.has(groupId)) return;
      const g = groupMap.get(groupId);
      if (!g) return;
      ensureParentChain(g.parentGroupId);
      registeredGroups.add(groupId);
      const list = itemsByParent.get(g.parentGroupId) || [];
      list.push({ kind: 'group', group: g });
      itemsByParent.set(g.parentGroupId, list);
    };

    for (const layer of layers) {
      const grpState = resolveGroupChainState(layer.parentGroupId, groupMap);
      if (!grpState.visible && !layer.when) continue;
      if (layer.parentGroupId && groupMap.has(layer.parentGroupId)) {
        ensureParentChain(layer.parentGroupId);
        const list = itemsByParent.get(layer.parentGroupId) || [];
        list.push({ kind: 'layer', layer });
        itemsByParent.set(layer.parentGroupId, list);
      } else {
        const list = itemsByParent.get(undefined) || [];
        list.push({ kind: 'layer', layer });
        itemsByParent.set(undefined, list);
      }
    }

    const emitChildren = (
      parentGroupId: string | undefined,
      parentOrigin: { cx: number; cy: number } | null,
      forceWidthWrapper = false
    ): Record<string, unknown>[] => {
      const items = itemsByParent.get(parentGroupId) || [];
      const out: Record<string, unknown>[] = [];
      for (const item of items) {
        if (item.kind === 'layer') {
          const grpState = resolveGroupChainState(item.layer.parentGroupId, groupMap);
          const effectiveLayer =
            grpState.opacity < 1
              ? { ...item.layer, opacity: Number((item.layer.opacity * grpState.opacity).toFixed(2)) }
              : item.layer;

          if (effectiveLayer.type === 'cover' && (effectiveLayer.visible || effectiveLayer.when)) {
            const linkedSetting = resolveCoverMenuSettingForLayer(effectiveLayer, project);
            const modes = linkedSetting ? getCoverSettingModes(linkedSetting) : [];
            if (linkedSetting && modes.length === 1) {
              const singleMode = modes[0];
              const patchedLayer: LayerNode = {
                ...effectiveLayer,
                props: {
                  ...effectiveLayer.props,
                  media: singleMode === 'static' ? ['still'] : [singleMode],
                  coverMediaDataUrl: undefined,
                  coverMediaFileName: undefined,
                  coverMediaCustomUrl: undefined,
                },
              };
              const blk = buildMochyBlockFromLayer(
                patchedLayer,
                assetPathMap,
                buttonImgPathMap,
                buttonImgOnPathMap,
                coverFramePathMap,
                coverMediaPathMap,
                keyframesMap,
                parentOrigin,
                issues,
                forceWidthWrapper
              );
              if (blk) out.push(blk);
              continue;
            }
            if (linkedSetting && modes.length >= 2) {
              const normalizedOuterWhen = effectiveLayer.when?.trim()
                ? normalizeMochyWhen(effectiveLayer.when).value
                : '';
              if (!normalizedOuterWhen) {
                for (const mode of modes) {
                  const variantLayer: LayerNode = {
                    ...effectiveLayer,
                    when: `${linkedSetting.key}=${mode}`,
                    props: {
                      ...effectiveLayer.props,
                      media: mode === 'static' ? ['still'] : [mode],
                      coverMediaDataUrl: undefined,
                      coverMediaFileName: undefined,
                      coverMediaCustomUrl: undefined,
                    },
                  };
                  const blk = buildMochyBlockFromLayer(
                    variantLayer,
                    assetPathMap,
                    buttonImgPathMap,
                    buttonImgOnPathMap,
                    coverFramePathMap,
                    coverMediaPathMap,
                    keyframesMap,
                    parentOrigin,
                    issues,
                    forceWidthWrapper
                  );
                  if (blk) out.push(blk);
                }
                continue;
              }
              const variantBlocks: Record<string, unknown>[] = [];
              for (const mode of modes) {
                const variantLayer: LayerNode = {
                  ...effectiveLayer,
                  when: `${linkedSetting.key}=${mode}`,
                  props: {
                    ...effectiveLayer.props,
                    grow: undefined,
                    media: mode === 'static' ? ['still'] : [mode],
                    coverMediaDataUrl: undefined,
                    coverMediaFileName: undefined,
                    coverMediaCustomUrl: undefined,
                  },
                };
                const blk = buildMochyBlockFromLayer(
                  variantLayer,
                  assetPathMap,
                  buttonImgPathMap,
                  buttonImgOnPathMap,
                  coverFramePathMap,
                  coverMediaPathMap,
                  keyframesMap,
                  null,
                  issues,
                  false
                );
                if (blk) variantBlocks.push(blk);
              }
              if (variantBlocks.length > 0) {
                const wrapperBox: Record<string, unknown> = {
                  type: 'box',
                  width: clamp(Math.round(effectiveLayer.width), 8, 600),
                  height: clamp(Math.round(effectiveLayer.height), 8, 800),
                  padding: 0,
                  gap: 0,
                  corner: 0,
                  when: normalizedOuterWhen,
                  blocks: variantBlocks,
                };
                if (effectiveLayer.props.grow) wrapperBox.grow = true;
                if (parentOrigin) {
                  const cx = effectiveLayer.x + effectiveLayer.width / 2;
                  const cy = effectiveLayer.y + effectiveLayer.height / 2;
                  const ox = Math.round(cx - parentOrigin.cx);
                  const oy = Math.round(cy - parentOrigin.cy);
                  if (
                    Math.abs(ox) > MOCHY_LIMITS.MAX_ROOT_OFFSET ||
                    Math.abs(oy) > MOCHY_LIMITS.MAX_ROOT_OFFSET
                  ) {
                    issues.push({
                      severity: 'error',
                      code: 'OFFSET_OUT_OF_RANGE',
                      layerId: effectiveLayer.id,
                      field: 'position',
                      message: `Capa "${effectiveLayer.name}" necesita desplazamiento (${ox}, ${oy}) fuera del rango ±400 dp de Mochy; muévela más cerca del centro o agrúpala.`,
                      target: effectiveLayer.name,
                    });
                  }
                  if (ox !== 0) wrapperBox.x = ox;
                  if (oy !== 0) wrapperBox.y = oy;
                }
                out.push(wrapperBox);
              }
              continue;
            }
          }

          const blk = buildMochyBlockFromLayer(
            effectiveLayer,
            assetPathMap,
            buttonImgPathMap,
            buttonImgOnPathMap,
            coverFramePathMap,
            coverMediaPathMap,
            keyframesMap,
            parentOrigin,
            issues,
            forceWidthWrapper
          );
          if (blk) out.push(blk);
        } else {
          const g = item.group;
          const mode = g.layoutMode;
          if (!mode || mode === 'group') {
            // Purely organizational folder in editor — flatten children without extra container wrapper
            out.push(...emitChildren(g.id, parentOrigin, forceWidthWrapper));
            continue;
          }
          const isStack = mode === 'stack';
          const isScroll = mode === 'scroll';
          const bounds = buildGroupBounds(g.id);
          const childOrigin = isStack && bounds
            ? { cx: (bounds.minX + bounds.maxX) / 2, cy: (bounds.minY + bounds.maxY) / 2 }
            : null;
          const isHorizontalScroll = isScroll && g.scrollDirection === 'row';
          const children = emitChildren(g.id, childOrigin, isHorizontalScroll);
          if (children.length === 0) continue;

          if (children.length > MOCHY_LIMITS.MAX_BLOCKS_PER_LIST) {
            issues.push({
              severity: 'error',
              code: 'TOO_MANY_BLOCKS',
              message: `Contenedor "${g.name}" tiene ${children.length} bloques; Mochy permite hasta ${MOCHY_LIMITS.MAX_BLOCKS_PER_LIST} bloques por lista.`,
              target: g.name,
            });
          }

          if (subPageContext && mode === 'row' && children.length > MOCHY_LIMITS.MAX_ROW_CHILDREN_PAGE) {
            issues.push({
              severity: 'error',
              code: 'PAGE_ROW_OVER_6_CHILDREN',
              message: `Fila "${g.name}" en ${subPageContext} tiene ${children.length} bloques (máximo Mochy: ${MOCHY_LIMITS.MAX_ROW_CHILDREN_PAGE}).`,
            });
          }

          const containerObj: Record<string, unknown> = isStack
            ? {
                type: 'stack',
                align: ['center', 'top', 'bottom', 'start', 'end'].includes(g.align || '')
                  ? g.align
                  : 'center',
                height: clamp(Math.round(g.height ?? (bounds ? bounds.maxY - bounds.minY : 120)), 8, 800),
                blocks: children,
              }
            : isScroll
            ? {
                type: 'scroll',
                ...(g.height !== undefined
                  ? { height: clamp(Math.round(g.height), 40, 1200) }
                  : parentOrigin !== null && bounds
                  ? { height: clamp(Math.round(bounds.maxY - bounds.minY), 40, 1200) }
                  : {}),
                ...(g.scrollDirection === 'row' ? { direction: 'row' } : {}),
                gap: clamp(Math.round(g.gap ?? 12), 0, 80),
                ...(g.opacity !== undefined && g.opacity < 1
                  ? { opacity: Number(clamp(g.opacity, 0, 1).toFixed(2)) }
                  : {}),
                blocks: children,
              }
            : {
                type: mode,
                gap: clamp(Math.round(g.gap ?? 8), 0, 80),
                ...(g.padding !== undefined && g.padding > 0
                  ? { padding: clamp(Math.round(g.padding), 0, 80) }
                  : {}),
                ...(g.align && (mode === 'row' || mode === 'column') ? { align: g.align } : {}),
                ...(g.opacity !== undefined && g.opacity < 1
                  ? { opacity: Number(clamp(g.opacity, 0, 1).toFixed(2)) }
                  : {}),
                blocks: children,
              };

          if (parentOrigin && bounds) {
            const ox = Math.round((bounds.minX + bounds.maxX) / 2 - parentOrigin.cx);
            const oy = Math.round((bounds.minY + bounds.maxY) / 2 - parentOrigin.cy);
            if (Math.abs(ox) > MOCHY_LIMITS.MAX_ROOT_OFFSET || Math.abs(oy) > MOCHY_LIMITS.MAX_ROOT_OFFSET) {
              issues.push({
                severity: 'error',
                code: 'OFFSET_OUT_OF_RANGE',
                message: `Grupo "${g.name}" requiere desplazamiento (${ox}, ${oy}) fuera de ±400 dp.`,
                target: g.name,
              });
            }
            if (isScroll) {
              const boxW = clamp(
                Math.round(g.scrollDirection === 'row' ? Math.min(designW, bounds.maxX - bounds.minX) : bounds.maxX - bounds.minX),
                40,
                600
              );
              const wrappedScroll: Record<string, unknown> = {
                type: 'box',
                width: boxW,
                padding: 0,
                gap: 0,
                corner: 0,
                ...(ox !== 0 ? { x: ox } : {}),
                ...(oy !== 0 ? { y: oy } : {}),
                blocks: [containerObj],
              };
              out.push(wrappedScroll);
              continue;
            }
            if (ox !== 0) containerObj.x = ox;
            if (oy !== 0) containerObj.y = oy;
          }

          out.push(containerObj);
        }
      }
      return out;
    };

    return emitChildren(
      undefined,
      isFlatFlowRoot ? null : { cx: designW / 2, cy: targetH / 2 }
    );
  };

  const countMaxListLen = (list: Record<string, unknown>[]): number => {
    let best = list.length;
    for (const blk of list) {
      if (Array.isArray(blk.blocks)) {
        best = Math.max(best, countMaxListLen(blk.blocks as Record<string, unknown>[]));
      }
    }
    return best;
  };

  const compiledBlocks = compileLayerList(project.layers, designH, project.groups, false);
  const maxCompiledListLen = countMaxListLen(compiledBlocks);

  if (compiledBlocks.length > MOCHY_LIMITS.MAX_BLOCKS_PER_LIST) {
    issues.push({
      severity: 'error',
      code: 'TOO_MANY_BLOCKS',
      message: `Tienes ${compiledBlocks.length} bloques visibles en la raíz; Mochy permite hasta ${MOCHY_LIMITS.MAX_BLOCKS_PER_LIST} bloques por lista.`,
    });
  }

  // 5. Glass shader for navigation bar / mini player
  let glassObj: Record<string, unknown> | undefined;
  if (project.glass.enabled && project.glass.shaderCode.trim()) {
    const gPath = sanitizeZipPath(project.glass.shaderFile || 'shaders/glass.agsl');
    shaderCount++;
    issues.push(
      ...validateAgslShader(project.glass.shaderCode, gPath, {
        requiresContentShader: true,
        allowedUniforms: Object.keys(project.glass.uniforms || {}),
      })
    );
    const enc = new TextEncoder().encode(project.glass.shaderCode);
    pushZipAsset({ path: gPath, data: project.glass.shaderCode, bytes: enc.length, isImage: false });
    glassObj = {
      shader: gPath,
      blur: clamp(project.glass.blur, 0, 40),
      margin: clamp(project.glass.margin, 0, 64),
      outline: project.glass.outline,
      shadow: project.glass.shadow,
      uniforms: project.glass.uniforms,
      fallback: {
        tint: project.glass.fallbackTint,
        rim: project.glass.fallbackRim,
        sheen: clamp(project.glass.fallbackSheen, 0, 0.4),
      },
    };
  }

  // 6. Custom Font
  let fontObj: Record<string, unknown> | undefined;
  if (project.fontRegular) {
    const fPath = sanitizeZipPath(`fonts/${project.fontRegular.name}`);
    const bin = atob(project.fontRegular.dataBase64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    if (pushZipAsset({ path: fPath, data: bytes, bytes: bytes.length, isImage: false })) {
      fontObj = { regular: fPath, scope: project.fontScope };
      if (project.fontBold) {
        const fbPath = sanitizeZipPath(`fonts/${project.fontBold.name}`);
        const binB = atob(project.fontBold.dataBase64);
        const bytesB = new Uint8Array(binB.length);
        for (let i = 0; i < binB.length; i++) bytesB[i] = binB.charCodeAt(i);
        if (pushZipAsset({ path: fbPath, data: bytesB, bytes: bytesB.length, isImage: false })) {
          fontObj.bold = fbPath;
        }
      }
    }
  }

  // 7. Menu trigger icon, menuButton icons, menu item icons & action icons
  let menuTriggerIconPath: string | undefined;
  if (includeMenus && project.menuStyle?.triggerIconDataUrl) {
    menuTriggerIconPath = await registerImageBinaryAsset(
      project.menuStyle.triggerIconDataUrl,
      'menu_trigger',
      'Icono de menú'
    );
  }

  let menuButtonImgPath: string | undefined;
  let menuButtonImgOpenPath: string | undefined;
  if (project.menuButton?.imageDataUrl) {
    menuButtonImgPath = await registerImageBinaryAsset(
      project.menuButton.imageDataUrl,
      'chevron',
      'Botón menú (cerrado)'
    );
  }
  if (project.menuButton?.imageOpenDataUrl) {
    menuButtonImgOpenPath = await registerImageBinaryAsset(
      project.menuButton.imageOpenDataUrl,
      'chevron_open',
      'Botón menú (abierto)'
    );
  }

  const menuItemIconPathMap = new Map<string, string>();
  if (includeMenus && project.menuItems) {
    for (const m of project.menuItems.slice(0, MOCHY_LIMITS.MAX_MENU_ITEMS)) {
      if (m.iconDataUrl) {
        const relPath = await registerImageBinaryAsset(
          m.iconDataUrl,
          `menu_${m.title}`,
          `Ítem menú "${m.title}"`
        );
        if (relPath) menuItemIconPathMap.set(m.id, relPath);
      }
    }
  }

  const actionIconPathMap = new Map<string, string>();
  if (includeMenus && project.actions) {
    for (const act of project.actions.slice(0, MOCHY_LIMITS.MAX_ACTIONS)) {
      if (act.iconDataUrl) {
        const relPath = await registerImageBinaryAsset(
          act.iconDataUrl,
          `action_${act.title}`,
          `Acción "${act.title}"`
        );
        if (relPath) actionIconPathMap.set(act.id, relPath);
      }
    }
  }

  // 7B. Bottom navigation custom tab icons (`bar.tabs` icon & iconOn)
  const tabIconPathMap = new Map<number, string>();
  const tabIconOnPathMap = new Map<number, string>();
  if (project.bar.enabled && project.bar.tabs) {
    const tabsSlice = project.bar.tabs.slice(0, 6);
    for (let idx = 0; idx < tabsSlice.length; idx++) {
      const t = tabsSlice[idx];
      if (t.iconDataUrl) {
        const relPath = await registerImageBinaryAsset(
          t.iconDataUrl,
          `tab_${idx + 1}_icon`,
          `Pestaña "${t.label}" (icon)`
        );
        if (relPath) tabIconPathMap.set(idx, relPath);
      }
      if (t.iconOnDataUrl) {
        const relPath = await registerImageBinaryAsset(
          t.iconOnDataUrl,
          `tab_${idx + 1}_icon_on`,
          `Pestaña "${t.label}" (iconOn)`
        );
        if (relPath) tabIconOnPathMap.set(idx, relPath);
      }
    }
  }

  // 8. Whole-app `theme` (RetroCRT or standalone `theme.startup` / `theme.motion` / `theme.press`)
  let themeObj: Record<string, unknown> | undefined;
  const hasMotion = Boolean(project.theme?.motion && project.theme.motion !== 'mochy');
  const hasPress = Boolean(project.theme?.press && project.theme.press !== 'mochy');
  const hasScreenShader = Boolean(project.theme?.screenShaderCode?.trim());
  if (project.theme?.enabled || project.theme?.startup?.enabled || hasMotion || hasPress || hasScreenShader) {
    const th = project.theme!;
    const t: Record<string, unknown> = th.enabled
      ? {
          corners: th.corners,
          ...(th.outline > 0 ? { outline: clamp(th.outline, 0, 4) } : {}),
          colors: { ...th.colors },
          ...(th.topBarHidden ? { topBar: 'hidden' } : {}),
          ...(th.disableBlur ? { blur: false } : {}),
          ...(th.disableCoverTint ? { coverTint: false } : {}),
          ...(th.lyricsTerminal ? { lyrics: 'terminal' } : {}),
          ...(th.queueTree ? { queue: 'tree' } : {}),
          ...(th.detailLayout && th.detailLayout !== 'mochy' ? { detailLayout: th.detailLayout } : {}),
          ...(th.dropdownOutlined ? { dropdown: 'outlined' } : {}),
        }
      : {};

    if (hasPress) {
      const pWhen = th.pressWhen?.trim() ? normalizeMochyWhen(th.pressWhen).value : '';
      t.press = pWhen ? { style: th.press, when: pWhen } : th.press;
    }

    if (hasMotion) {
      const mWhen = th.motionWhen?.trim() ? normalizeMochyWhen(th.motionWhen).value : '';
      const hasCustomFps = th.motionFps !== undefined && th.motionFps !== 30;
      t.motion =
        hasCustomFps || mWhen
          ? {
              style: th.motion,
              ...(th.motionFps !== undefined ? { fps: clamp(Math.round(th.motionFps), 6, 30) } : {}),
              ...(mWhen ? { when: mWhen } : {}),
            }
          : th.motion;
    }

    if (th.enabled && th.coverShaderCode?.trim()) {
      const cPath = sanitizeZipPath(th.coverShaderFile || 'shaders/theme-cover.agsl');
      shaderCount++;
      issues.push(...validateAgslShader(th.coverShaderCode, cPath, { requiresContentShader: false }));
      const enc = new TextEncoder().encode(th.coverShaderCode);
      pushZipAsset({ path: cPath, data: th.coverShaderCode, bytes: enc.length, isImage: false });
      t.cover = { shader: cPath };
    }

    if (th.screenShaderCode?.trim()) {
      const scPath = sanitizeZipPath(th.screenShaderFile || 'shaders/screen.agsl');
      shaderCount++;
      issues.push(...validateAgslShader(th.screenShaderCode, scPath, { requiresContentShader: true }));
      const enc = new TextEncoder().encode(th.screenShaderCode);
      pushZipAsset({ path: scPath, data: th.screenShaderCode, bytes: enc.length, isImage: false });
      const sWhen = th.screenWhen?.trim() ? normalizeMochyWhen(th.screenWhen).value : '';
      t.screen = [sWhen ? { shader: scPath, when: sWhen } : { shader: scPath }];
    }

    if (th.startup?.enabled) {
      const st = th.startup;
      const bootObj: Record<string, unknown> = {
        power: clamp(Math.round(st.power), 0, 2500),
        type: clamp(Math.round(st.typeSpeed), 4, 120),
        hold: clamp(Math.round(st.hold), 0, 2000),
        cursor: st.cursor,
        lines: st.lines.slice(0, 12).map((ln) => ln.slice(0, 48)),
      };
      if (st.when?.trim()) {
        const nw = normalizeMochyWhen(st.when).value;
        if (nw) bootObj.when = nw;
      }
      if (st.shaderCode?.trim()) {
        const bPath = sanitizeZipPath(st.shaderFile || 'shaders/boot.agsl');
        shaderCount++;
        issues.push(...validateAgslShader(st.shaderCode, bPath, { requiresContentShader: false }));
        const enc = new TextEncoder().encode(st.shaderCode);
        pushZipAsset({ path: bPath, data: st.shaderCode, bytes: enc.length, isImage: false });
        bootObj.shader = bPath;
      }
      t.startup = bootObj;
    }

    themeObj = t;
  }

  // 9. Native sheet styling (`sheet`) & Custom `sheets`
  let sheetStyleObj: Record<string, unknown> | undefined;
  if (includeMenus && project.sheetStyle?.enabled) {
    const ss = project.sheetStyle;
    sheetStyleObj = {
      surface: clampSheetSurfaceAlpha(ss.surface, issues),
      rowSurface: ss.rowSurface,
      ink: ss.ink,
      accent: ss.accent,
      corner: clamp(Math.round(ss.corner), 0, 48),
      rowCorner: clamp(Math.round(ss.rowCorner), 0, 32),
      dim: Number(clamp(ss.dim, 0.2, 0.85).toFixed(2)),
      ...(ss.glass > 0 ? { glass: clamp(Math.round(ss.glass), 0, 48) } : {}),
      ...(ss.stroke > 0 ? { stroke: clamp(ss.stroke, 0.5, 4), strokeColor: ss.strokeColor } : {}),
    };
  }

  let customSheetsMap: Record<string, unknown> | undefined;
  if (includeMenus && project.customSheets && project.customSheets.length > 0) {
    if (project.customSheets.length > MOCHY_LIMITS.MAX_SHEETS) {
      issues.push({
        severity: 'error',
        code: 'TOO_MANY_SHEETS',
        message: `Tienes ${project.customSheets.length} hojas personalizadas; Mochy permite máximo ${MOCHY_LIMITS.MAX_SHEETS}.`,
      });
    }
    customSheetsMap = {};
    for (const cs of project.customSheets) {
      const sheetKey = (cs.id || cs.title).trim();
      const rawSheetH = cs.height ? Math.round(designH * clamp(cs.height, 0.2, 1)) : Math.round(designH * 0.55);
      const sheetStackH = clamp(rawSheetH, 8, 800);
      const compiledSheetBlocks = compileLayerList(cs.layers || [], sheetStackH, cs.groups, false);
      const compiledSheetBgs =
        cs.look === 'own' && cs.background && cs.background.length > 0
          ? await compileBgList(cs.background, `sheet-${sheetKey}`)
          : undefined;

      customSheetsMap[sheetKey] = {
        look: cs.look,
        ...(cs.height ? { height: Number(cs.height.toFixed(2)) } : {}),
        ...(cs.look === 'own'
          ? {
              corner: Math.round(cs.corner),
              veil: Number(cs.veil.toFixed(2)),
              handle: cs.handle,
              ...(compiledSheetBgs && compiledSheetBgs.length > 0
                ? {
                    background:
                      compiledSheetBgs.length === 1 ? compiledSheetBgs[0] : compiledSheetBgs,
                  }
                : { background: { type: 'blurredCover', blur: 48 } }),
              ...(cs.dim > 0 ? { dim: Number(cs.dim.toFixed(2)) } : {}),
            }
          : {}),
        padding: Math.round(cs.padding),
        ...(cs.align && cs.align !== 'center' ? { align: cs.align } : {}),
        ...(cs.scroll ? { scroll: true } : {}),
        blocks:
          compiledSheetBlocks.length > 0
            ? [
                {
                  type: 'stack',
                  align: 'center',
                  height: sheetStackH,
                  blocks: compiledSheetBlocks,
                },
              ]
            : [{ type: 'text', text: cs.title || sheetKey }],
      };
    }
  }

  // 10. Top-level `actions` (max 12)
  if (includeMenus && project.actions && project.actions.length > MOCHY_LIMITS.MAX_ACTIONS) {
    issues.push({
      severity: 'error',
      code: 'TOO_MANY_ACTIONS',
      message: `Tienes ${project.actions.length} filas en "actions"; Mochy permite máximo ${MOCHY_LIMITS.MAX_ACTIONS}.`,
    });
  }
  const compiledActions =
    includeMenus && project.actions && project.actions.length > 0
      ? project.actions.map((act) => {
          const iconPathAct = actionIconPathMap.get(act.id);
          return {
            title: act.title.trim() || 'Acción',
            ...(act.subtitle?.trim() ? { subtitle: act.subtitle.trim() } : {}),
            ...(iconPathAct ? { icon: iconPathAct } : {}),
            ...buildCallerFieldsFromConfig(act, act.target),
            ...(act.when?.trim() && normalizeMochyWhen(act.when).value
              ? { when: normalizeMochyWhen(act.when).value }
              : {}),
          };
        })
      : undefined;

  // 11. MenuStyle object (strict H1/H2 layout fields & omit Auto/default values)
  const ms = project.menuStyle;
  let compiledMenuStyle: Record<string, unknown> | undefined;
  if (includeMenus) {
    if (ms) {
      const allowed = getMenuFieldsForLayout(ms.layout);
      const dimVal = Number(clamp(ms.dim, 0, 0.92).toFixed(2));
      compiledMenuStyle = {
        layout: ms.layout,
        ...(allowed.has('columns') && ms.columns !== undefined ? { columns: ms.columns === 3 ? 3 : 2 } : {}),
        ...(Math.abs(dimVal - 0.72) >= 0.001 ? { dim: dimVal } : {}),
        ...(ms.backdropBlur > 0 ? { backdropBlur: clamp(Math.round(ms.backdropBlur), 0, 60) } : {}),
        ...(allowed.has('glass') && ms.glass > 0 ? { glass: clamp(Math.round(ms.glass), 0, 60) } : {}),
        ...(allowed.has('fill') && ms.fill ? { fill: [ms.fill] } : {}),
        ...(allowed.has('activeFill') && ms.activeFill ? { activeFill: ms.activeFill } : {}),
        ...(allowed.has('ink') && ms.ink ? { ink: ms.ink } : {}),
        ...(allowed.has('labelColor') && ms.labelColor ? { labelColor: ms.labelColor } : {}),
        ...(allowed.has('labelFill') && ms.labelFill ? { labelFill: ms.labelFill } : {}),
        ...(allowed.has('corner') && ms.corner !== undefined ? { corner: clamp(Math.round(ms.corner), 0, 60) } : {}),
        ...(allowed.has('stroke') && ms.stroke > 0
          ? { stroke: clamp(ms.stroke, 0.5, 6), strokeColor: ms.strokeColor || '#2EFFFFFF' }
          : {}),
        ...(allowed.has('size') && ms.size !== undefined ? { size: clamp(Math.round(ms.size), 28, 64) } : {}),
        ...(allowed.has('gap') && ms.gap !== undefined ? { gap: clamp(Math.round(ms.gap), 4, 28) } : {}),
        ...(ms.atBottom ? { atBottom: true } : {}),
        ...(ms.showDefaults === false ? { showDefaults: false } : {}),
        ...(menuTriggerIconPath ? { triggerIcon: menuTriggerIconPath } : {}),
      };
    } else {
      compiledMenuStyle = { layout: project.menuLayout };
    }
  }

  // 11B. Top-level `mini` player (A2 — replaces legacy player.miniPlayer)
  let miniObj: Record<string, unknown> | undefined;
  if (project.mini?.enabled) {
    for (const ml of project.mini.layers) {
      if ((ml.visible || ml.when) && !MINI_ALLOWED_BLOCKS.includes(ml.type)) {
        issues.push({
          severity: 'error',
          code: 'MINI_INCOMPATIBLE_BLOCK',
          layerId: ml.id,
          message: `El bloque "${ml.type}" (${ml.name}) no está permitido dentro del mini player ("mini").`,
        });
      }
    }
    const miniBgs =
      project.mini.background && project.mini.background.length > 0
        ? await compileBgList(project.mini.background, 'mini-bg')
        : [];
    const miniBlocks = compileLayerList(project.mini.layers, 64, project.mini.groups, true);
    miniObj = {
      ...(miniBgs.length > 0
        ? { background: miniBgs.length === 1 ? miniBgs[0] : miniBgs }
        : {}),
      padding: Math.round(project.mini.padding ?? 0),
      ...(project.mini.height !== undefined
        ? { height: clamp(Math.round(project.mini.height), 44, 72) }
        : {}),
      ...(project.mini.side !== undefined
        ? { side: clamp(Math.round(project.mini.side), 8, 40) }
        : {}),
      align: project.mini.align || 'center',
      ...(project.mini.scale !== undefined && project.mini.scale !== 1
        ? { scale: Number(project.mini.scale.toFixed(2)) }
        : {}),
      blocks: miniBlocks,
    };
  }

  // 12. Floating config
  const fl = project.floating;
  const floatingObj = fl.enabled
    ? {
        ...(!fl.useCoverAuto && fl.bubbleColors.length > 0
          ? {
              bubble:
                fl.bubbleColors.length === 1 ? fl.bubbleColors[0] : fl.bubbleColors.slice(0, 6),
              gradient: fl.gradient,
            }
          : {}),
        ink: fl.ink,
        waiting: fl.waiting,
        ...(fl.soft ? { soft: fl.soft } : {}),
        ...(fl.progressColor ? { progressColor: fl.progressColor } : {}),
        ...(fl.trackColor ? { trackColor: fl.trackColor } : {}),
        corner: clamp(fl.corner, 0, 36),
        tail: fl.tail,
        ...(fl.border > 0 ? { border: clamp(fl.border, 0.5, 4), borderColor: fl.borderColor } : {}),
        coverShape: fl.coverShape,
        coverCorner: clamp(fl.coverCorner, 0, 32),
        opacity: Number(clamp(fl.opacity, 0.45, 1).toFixed(2)),
        blur: clamp(fl.blur, 0, 40),
        ...(fl.fontSize ? { fontSize: clamp(Math.round(fl.fontSize), 11, 20) } : {}),
        ...(fl.weight ? { weight: fl.weight } : {}),
        ...(fl.shadow !== undefined ? { shadow: fl.shadow } : {}),
        ...(fl.widthScale && fl.widthScale !== 1
          ? { widthScale: Number(clamp(fl.widthScale, 0.8, 1.35).toFixed(2)) }
          : {}),
      }
    : undefined;

  // 13. Assemble manifest.json strictly following Mochy Music schema (zero PWA keys)
  const manifest: Record<string, unknown> = {
    id: safeId,
    name: project.name.trim() || 'Mochy Skin',
    version: project.version.trim() || '1.0.0',
    description: project.description.trim() || 'Created with Mochy Skin Studio',
    author: project.author.trim() || 'You',
    ...(iconPath ? { icon: iconPath } : {}),
    ...(bannerPath ? { banner: bannerPath } : {}),
    look: {
      playerStyle: project.look.playerStyle,
      bottomBar: project.look.bottomBar,
      homeStyle: project.look.homeStyle,
      playlistStyle: project.look.playlistStyle,
      accentColor: project.look.accentColor,
      dynamicTheme: String(project.look.dynamicTheme),
      pureBlack: String(project.look.pureBlack),
      thumbnailCornerRadius: String(Math.round(project.look.thumbnailCornerRadius)),
      lyricsMotionStyle: project.look.lyricsMotionStyle,
      blur: String(project.look.blur),
      blurQuality: project.look.blurQuality,
      blurStrengthPx: String(Math.round(project.look.blurStrengthPx)),
      enableProgressiveBlur: String(project.look.enableProgressiveBlur),
      elementBlur: String(project.look.elementBlur),
    },
    ...(fontObj ? { font: fontObj } : {}),
    ...(glassObj ? { glass: glassObj } : {}),
    ...(themeObj ? { theme: themeObj } : {}),
    ...(project.bar.enabled
      ? (() => {
          const seenDestinations = new Map<string, number>();
          let hasSettingsDest = false;
          project.bar.tabs.forEach((t, idx) => {
            const dest = resolveBarTabDestinationKey(t);
            if (dest === 'mochy_settings') hasSettingsDest = true;
            const prevIdx = seenDestinations.get(dest);
            if (prevIdx !== undefined) {
              issues.push({
                severity: 'error',
                code: 'BAR_DUPLICATE_TAB_DESTINATION',
                target: `bar.tabs[${idx}]`,
                message: `La pestaña #${idx + 1} ("${t.label || dest}") apunta al mismo destino "${dest}" que la pestaña #${prevIdx + 1}; Mochy descarta pestañas duplicadas en silencio.`,
              });
            } else {
              seenDestinations.set(dest, idx);
            }
            if ((t.label || '').length > MOCHY_LIMITS.MAX_BAR_LABEL_LEN) {
              issues.push({
                severity: 'error',
                code: 'BAR_LABEL_TOO_LONG',
                target: `bar.tabs[${idx}].label`,
                message: `bar.tabs[${idx}].label supera los ${MOCHY_LIMITS.MAX_BAR_LABEL_LEN} caracteres.`,
              });
            }
          });
          if (project.bar.tabs.length > 0 && !hasSettingsDest) {
            issues.push({
              severity: 'warning',
              code: 'BAR_MISSING_SETTINGS_TAB',
              target: 'bar.tabs',
              message: 'La barra no incluye ninguna pestaña de Ajustes ("settings" / "mochy_settings"); Mochy la añadirá automáticamente al final.',
            });
          }
          const barShaderPreset = project.bar.shaderPreset;
          let barShaderPath: string | undefined;
          if (barShaderPreset && barShaderPreset !== 'none') {
            const code = generateBarShaderAgsl(
              barShaderPreset,
              project.bar.shaderColor,
              project.bar.shaderSecondaryColor,
              project.bar.shaderSpeed
            );
            const path = sanitizeZipPath('shaders/bar.agsl');
            shaderCount++;
            issues.push(
              ...validateAgslShader(code, path, {
                requiresContentShader: false,
              })
            );
            const enc = new TextEncoder().encode(code);
            pushZipAsset({ path, data: code, bytes: enc.length, isImage: false });
            barShaderPath = path;
          }
          return {
            bar: {
              tabs: project.bar.tabs.map((t, idx) => {
                const iconP = tabIconPathMap.get(idx);
                const iconOnP = tabIconOnPathMap.get(idx);
                const validRoute = !t.route || MOCHY_SAFE_STATIC_ROUTES_SET.has(t.route) || t.route.trim().length > 0;
                if ((t.route && validRoute) || iconP || iconOnP) {
                  return {
                    ...(t.route ? { route: t.route.trim() } : { tab: t.tab || 'home' }),
                    label: t.label,
                    ...(iconP ? { icon: iconP } : {}),
                    ...(iconOnP ? { iconOn: iconOnP } : {}),
                  };
                }
                return t.tab || 'home';
              }),
              height: Math.round(project.bar.height),
              side: Math.round(project.bar.side),
              corner: Math.round(project.bar.corner),
              ...(project.bar.glass === false ? { glass: false } : {}),
              ...(project.bar.fill ? { fill: project.bar.fill } : {}),
              ...(project.bar.colors && project.bar.colors.length >= 2 ? { colors: project.bar.colors.slice(0, 6) } : {}),
              ...(project.bar.gradient ? { gradient: project.bar.gradient } : {}),
              ...(project.bar.iconSize !== undefined ? { iconSize: Math.round(project.bar.iconSize) } : {}),
              ...(project.bar.drag === false ? { drag: false } : {}),
              ...(project.bar.outline === false ? { outline: false } : {}),
              ...(project.bar.shadow === false ? { shadow: false } : {}),
              ...(project.bar.settingsInHeader ? { settingsInHeader: true } : {}),
              ...(project.bar.pillOverflow ? { pillOverflow: true } : {}),
              ...(barShaderPath ? { shader: barShaderPath } : {}),
              labels: project.bar.labels,
              color: project.bar.inactiveColor,
              active: project.bar.activeColor,
              indicator: {
                type: project.bar.indicatorType,
                color: project.bar.indicatorColor,
                ...(project.bar.indicatorCorner !== undefined ? { corner: project.bar.indicatorCorner } : {}),
              },
              ...buildBarAnimationsManifest(project.bar),
            },
          };
        })()
      : {}),
    ...(miniObj ? { mini: miniObj } : {}),
    ...(floatingObj ? { floating: floatingObj } : {}),
    ...(sheetStyleObj ? { sheet: sheetStyleObj } : {}),
    ...(customSheetsMap && Object.keys(customSheetsMap).length > 0 ? { sheets: customSheetsMap } : {}),
    ...(compiledActions ? { actions: compiledActions } : {}),
    ...(function () {
      if (!includeMenus) return {};
      const reservedFound = project.settings.filter((s) => s.key === 'quality' || s.key === 'atmos');
      if (reservedFound.length > 0) {
        issues.push({
          severity: 'warning',
          code: 'RESERVED_SETTING_KEY',
          message: `Las claves "quality" y "atmos" están reservadas por Mochy y fueron omitidas de "settings".`,
        });
      }
      const validSettings = project.settings.filter((s) => s.key.trim() && s.key !== 'quality' && s.key !== 'atmos');
      if (validSettings.length === 0) return {};
      return {
        settings: validSettings.map((s) => ({
          key: s.key.trim(),
          label: s.label || s.key.trim(),
          type: s.type,
          default: s.defaultValue,
          ...(s.description?.trim() ? { description: s.description.trim() } : {}),
          ...(s.type === 'text' && s.hint?.trim() ? { hint: s.hint.trim() } : {}),
          ...(s.type === 'toggle' && s.look && Object.keys(s.look).length > 0 ? { look: s.look } : {}),
          ...(s.type === 'toggle' && s.glass && (s.glass.blur !== undefined || s.glass.margin !== undefined || (s.glass.uniforms && Object.keys(s.glass.uniforms).length > 0))
            ? { glass: s.glass }
            : {}),
          ...(s.type === 'select' && s.options
            ? {
                options: s.options.map((opt) => ({
                  value: opt.value,
                  label: opt.label,
                  ...(opt.description?.trim() ? { description: opt.description.trim() } : {}),
                  ...(opt.look && Object.keys(opt.look).length > 0 ? { look: opt.look } : {}),
                  ...(opt.glass && (opt.glass.blur !== undefined || opt.glass.margin !== undefined || (opt.glass.uniforms && Object.keys(opt.glass.uniforms).length > 0))
                    ? { glass: opt.glass }
                    : {}),
                })),
              }
            : {}),
          ...(s.type === 'slider' ? { min: s.min ?? 0, max: s.max ?? 1, ...(s.step !== undefined ? { step: s.step } : {}) } : {}),
        })),
      };
    })(),
    player: {
      id: `${safeId}-player`,
      name: project.playerName || project.name,
      designWidth: designW,
      ...(includeBackgrounds
        ? { background: compiledBgs.length === 1 ? compiledBgs[0] : compiledBgs }
        : {}),
      dim: clamp(project.playerDim, 0, 0.9),
      padding: 0,
      align: project.playerAlign,
      scroll: project.playerScroll,
      handle: project.playerHandle,
      menuButton: (() => {
        const mb = project.menuButton;
        const side = mb?.side || project.menuSide;
        if (side === 'hidden') return 'hidden';
        const hasExtra =
          Boolean(mb?.color) ||
          Boolean(mb?.fill) ||
          Boolean(menuButtonImgPath) ||
          Boolean(menuButtonImgOpenPath) ||
          mb?.size !== undefined ||
          mb?.corner !== undefined ||
          mb?.imageScale !== undefined ||
          mb?.turn !== undefined ||
          (mb?.stroke !== undefined && mb.stroke > 0);
        if (!hasExtra) return { side };
        return {
          side,
          ...(mb?.color ? { color: mb.color } : {}),
          ...(mb?.fill ? { fill: mb.fill } : {}),
          ...(menuButtonImgPath ? { image: menuButtonImgPath } : {}),
          ...(menuButtonImgOpenPath ? { imageOpen: menuButtonImgOpenPath } : {}),
          ...(mb?.size !== undefined ? { size: clamp(Math.round(mb.size), 24, 56) } : {}),
          ...(mb?.corner !== undefined ? { corner: clamp(Math.round(mb.corner), 0, 28) } : {}),
          ...(mb?.imageScale !== undefined ? { imageScale: Number(clamp(mb.imageScale, 0.2, 1).toFixed(2)) } : {}),
          ...(mb?.turn !== undefined ? { turn: mb.turn } : {}),
          ...(mb?.stroke && mb.stroke > 0 ? { stroke: clamp(mb.stroke, 0, 4), ...(mb.strokeColor ? { strokeColor: mb.strokeColor } : {}) } : {}),
        };
      })(),
      ...(includeMenus && compiledMenuStyle ? { menuStyle: compiledMenuStyle } : {}),
      ...(includeMenus && project.menuItems && project.menuItems.length > 0
        ? {
            menu: project.menuItems.map((m) => {
              const iconP = menuItemIconPathMap.get(m.id);
              const accentStr =
                m.accentColor?.trim() ||
                (m.accent === true
                  ? 'accent'
                  : typeof m.accent === 'string' && m.accent.trim()
                  ? m.accent.trim()
                  : undefined);
              return {
                title: m.title.trim() || 'Acción',
                ...buildCallerFieldsFromConfig(m),
                ...(iconP ? { icon: iconP } : {}),
                ...(m.when?.trim() && normalizeMochyWhen(m.when).value
                  ? { when: normalizeMochyWhen(m.when).value }
                  : {}),
                ...(accentStr ? { accent: accentStr } : {}),
              };
            }),
          }
        : {}),
      ...(includeMenus
        ? (function () {
            const customSettings = project.settings.filter(
              (s) => s.inCustomise !== false && s.key.trim() && s.key !== 'quality' && s.key !== 'atmos'
            );
            if (customSettings.length > MOCHY_LIMITS.MAX_CUSTOMISE_SETTINGS) {
              issues.push({
                severity: 'warning',
                code: 'TOO_MANY_CUSTOMISE',
                message: `player.customise admite máximo ${MOCHY_LIMITS.MAX_CUSTOMISE_SETTINGS} ajustes (tienes ${customSettings.length} marcados; los demás siguen en la página del módulo).`,
              });
            }
            if (customSettings.length === 0) return {};
            return {
              customise: {
                title: project.sheets?.customiseTitle?.trim() || project.name || 'Customise',
                settings: customSettings.slice(0, MOCHY_LIMITS.MAX_CUSTOMISE_SETTINGS).map((s) => s.key.trim()),
              },
            };
          })()
        : {}),
      ...(Object.keys(keyframesMap).length > 0 ? { keyframes: keyframesMap } : {}),
      ...(project.playerStyles && Object.keys(project.playerStyles).length > 0
        ? { styles: project.playerStyles }
        : {}),
      blocks:
        compiledBlocks.length > 0
          ? [
              {
                type: 'stack',
                align: 'center',
                height: stackH,
                blocks: compiledBlocks,
              },
            ]
          : [{ type: 'cover' }, { type: 'title' }, { type: 'controls' }],
      ...(project.lyricsPage?.enabled
        ? await (async () => {
            const lp = project.lyricsPage!;
            const lpBgs = await compileBgList(lp.background, 'lyrics-bg');
            const lpBlocks = compileLayerList(lp.layers, designH, lp.groups, false, 'lyricsPage');
            return {
              lyricsPage: {
                ...(lpBgs.length > 0 ? { background: lpBgs.length === 1 ? lpBgs[0] : lpBgs } : { background: { type: 'blurredCover', blur: 60 } }),
                dim: Number(clamp(lp.dim, 0, 0.9).toFixed(2)),
                padding: clamp(Math.round(lp.padding), 0, 64),
                align: lp.align,
                ...(lp.scroll ? { scroll: true } : {}),
                blocks:
                  lpBlocks.length > 0
                    ? [
                        {
                          type: 'stack',
                          align: 'center',
                          height: stackH,
                          blocks: lpBlocks,
                        },
                      ]
                    : [{ type: 'lyrics', style: 'mochy' }],
              },
            };
          })()
        : {}),
      ...(project.queuePage?.enabled
        ? await (async () => {
            const qp = project.queuePage!;
            const qpBgs = await compileBgList(qp.background, 'queue-bg');
            const qpBlocks = compileLayerList(qp.layers, designH, qp.groups, false, 'queuePage');
            return {
              queuePage: {
                ...(qpBgs.length > 0 ? { background: qpBgs.length === 1 ? qpBgs[0] : qpBgs } : { background: { type: 'blurredCover', blur: 50 } }),
                dim: Number(clamp(qp.dim, 0, 0.9).toFixed(2)),
                padding: clamp(Math.round(qp.padding), 0, 64),
                align: qp.align,
                ...(qp.scroll ? { scroll: true } : {}),
                blocks:
                  qpBlocks.length > 0
                    ? [
                        {
                          type: 'stack',
                          align: 'center',
                          height: stackH,
                          blocks: qpBlocks,
                        },
                      ]
                    : [{ type: 'queue', style: 'mochy' }],
              },
            };
          })()
        : {}),
    },
  };

  // Strip any accidental PWA key if ever injected
  for (const k of Object.keys(manifest)) {
    if (BLOCKED_PWA_KEYS.has(k)) delete manifest[k];
  }

  if (!project.lyricsPage?.enabled && (project.lyricsPage?.layers?.length || 0) > 0) {
    issues.push({
      severity: 'warning',
      code: 'PAGE_NOT_EXPORTED',
      target: 'player.lyricsPage',
      message: `Página Letras tiene ${project.lyricsPage!.layers.length} capa(s), pero "Incluir en manifest (player.lyricsPage)" está desactivado y NO se exportará.`,
    });
  }
  if (!project.queuePage?.enabled && (project.queuePage?.layers?.length || 0) > 0) {
    issues.push({
      severity: 'warning',
      code: 'PAGE_NOT_EXPORTED',
      target: 'player.queuePage',
      message: `Página Cola tiene ${project.queuePage!.layers.length} capa(s), pero "Incluir en manifest (player.queuePage)" está desactivado y NO se exportará.`,
    });
  }

  // Preserve any untouched imported raw files (fonts, shaders, icons, textures) when dirty package is re-compiled
  if (project.importedPackage) {
    const existingAssetPaths = new Set(assets.map((a) => sanitizeZipPath(a.path)));
    for (const [rawPath, b64] of Object.entries(project.importedPackage.rawFilesBase64)) {
      const clean = sanitizeZipPath(rawPath);
      if (clean === 'manifest.json' || existingAssetPaths.has(clean) || !isUnpackableZipExtension(clean)) {
        continue;
      }
      const bytes = decodeBase64ToUint8(b64);
      assets.push({
        path: clean,
        data: bytes,
        bytes: bytes.length,
        isImage: /\.(png|jpe?g|webp|gif)$/i.test(clean),
      });
      existingAssetPaths.add(clean);
    }
  }

  // Run final Android SkinPlayerParser.kt strict validation pass 1:1
  const sanitizedPass = sanitizeMochyManifest(manifest, project);
  const finalManifest = sanitizedPass.manifest;
  for (const diag of sanitizedPass.diagnostics) {
    if (!issues.some((iss) => iss.code === diag.code && iss.message === `${diag.path}: ${diag.message}`)) {
      issues.push({
        severity: diag.severity,
        code: diag.code,
        message: `${diag.path}: ${diag.message}`,
        target: diag.path,
        layerId: diag.layerId,
        field: diag.field,
      });
    }
  }

  // Verify every asset path referenced in manifest.json exists in assets[] with > 0 bytes
  const assetAuditIssues = auditManifestAssetReferences(finalManifest, assets);
  for (const ai of assetAuditIssues) {
    if (!issues.some((iss) => iss.code === ai.code && iss.message === ai.message)) {
      issues.push(ai);
    }
  }

  // Export fidelity report: flag any non-default LayerNode fields missing from the compiled manifest
  const fidelityFindings = auditExportFidelity(project, finalManifest);
  const fidelityIssues = fidelityFindingsToValidationIssues(fidelityFindings);
  for (const fi of fidelityIssues) {
    if (!issues.some((iss) => iss.code === fi.code && iss.target === fi.target)) {
      issues.push(fi);
    }
  }

  const manifestJson = JSON.stringify(finalManifest, null, 2);
  const manifestBytes = new Blob([manifestJson]).size;
  const totalAssetBytes = assets.reduce((acc, a) => acc + a.bytes, 0);
  const totalBytes = manifestBytes + totalAssetBytes;
  const totalFiles = assets.length + 1;

  if (manifestBytes > MOCHY_LIMITS.MAX_MANIFEST_BYTES) {
    issues.push({
      severity: 'error',
      code: 'MANIFEST_TOO_LARGE',
      message: `manifest.json pesa ${(manifestBytes / 1024).toFixed(1)} KB (límite Mochy: 256 KB).`,
    });
  }
  if (totalFiles > MOCHY_LIMITS.MAX_FILES_IN_ZIP) {
    issues.push({
      severity: 'error',
      code: 'TOO_MANY_FILES',
      message: `El paquete tiene ${totalFiles} archivos (límite Mochy: 200).`,
    });
  }
  assets.forEach((a) => {
    if (a.isImage && a.bytes > MOCHY_LIMITS.MAX_IMAGE_BYTES) {
      issues.push({
        severity: 'error',
        code: 'IMAGE_OVER_8MB',
        message: `${a.path} supera el límite de 8 MB por imagen de Mochy (${(a.bytes / 1024 / 1024).toFixed(2)} MB).`,
        target: a.path,
      });
    }
    if (a.bytes > MOCHY_LIMITS.MAX_FILE_BYTES) {
      issues.push({
        severity: 'error',
        code: 'FILE_OVER_24MB',
        message: `${a.path} supera el límite estricto de 24 MB por archivo.`,
        target: a.path,
      });
    }
  });
  if (totalBytes > MOCHY_LIMITS.MAX_TOTAL_ZIP_BYTES) {
    issues.push({
      severity: 'error',
      code: 'ZIP_OVER_48MB',
      message: `El total descomprimido supera los 48 MB (${(totalBytes / 1024 / 1024).toFixed(1)} MB).`,
    });
  } else if (totalBytes > MOCHY_LIMITS.MAX_GITHUB_ZIP_BYTES) {
    issues.push({
      severity: 'warning',
      code: 'ZIP_OVER_40MB_GITHUB',
      message: `Supera los 40 MB recomendados para releases de GitHub (${(totalBytes / 1024 / 1024).toFixed(1)} MB).`,
    });
  }

  return {
    manifest: finalManifest,
    manifestJson,
    assets,
    ignoredAssets,
    issues,
    compatibility: analyzeAndroidCompatibility(project),
    stats: {
      manifestBytes,
      totalFiles,
      totalBytes,
      blockCount: maxCompiledListLen,
      shaderCount,
    },
  };
}

export async function exportMochyZip(
  project: MochyProject,
  overrideManifestJson?: string
): Promise<{ blob: Blob; filename: string; compiled: CompiledMochyOutput }> {
  const compiled = await compileMochyProject(project);
  let finalManifestJson = compiled.manifestJson;

  if (overrideManifestJson && overrideManifestJson.trim().length > 0) {
    finalManifestJson = overrideManifestJson;
    try {
      const parsed = JSON.parse(overrideManifestJson) as Record<string, unknown>;
      const manualIssues = validateCompiledManifestObject(parsed, project);
      const assetIssues = auditManifestAssetReferences(parsed, compiled.assets);
      const docFindings = verifyManifestAgainstMochyDocs(parsed).filter(
        (f) => f.severity === 'error'
      );
      const allManualErrors = [
        ...manualIssues,
        ...assetIssues,
      ].filter((iss) => iss.severity === 'error');
      if (allManualErrors.length > 0) {
        throw new Error(allManualErrors[0].message);
      }
      if (docFindings.length > 0) {
        throw new Error(docFindings[0].message);
      }
    } catch (err) {
      throw new Error(
        err instanceof Error ? err.message : 'El manifest.json manual contiene errores.'
      );
    }
  } else {
    const blockingErrors = compiled.issues.filter((i) => i.severity === 'error');
    if (blockingErrors.length > 0) {
      throw new Error(blockingErrors[0].message);
    }
  }

  const zip = new JSZip();
  zip.file('manifest.json', finalManifestJson);
  for (const asset of compiled.assets) {
    const cleanPath = sanitizeZipPath(asset.path);
    if (!isUnpackableZipExtension(cleanPath)) continue;
    zip.file(cleanPath, asset.data);
  }
  const blob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
  if (
    compiled.stats.totalBytes > MOCHY_LIMITS.COMPRESSION_RATIO_MIN_BYTES &&
    blob.size > 0 &&
    compiled.stats.totalBytes / blob.size > MOCHY_LIMITS.MAX_COMPRESSION_RATIO
  ) {
    compiled.issues.push({
      severity: 'warning',
      code: 'HIGH_COMPRESSION_RATIO',
      message: 'Relación de compresión muy alta (>100:1 en paquete >1 MB); Mochy podría rechazarlo como posible zip-bomb.',
    });
  }
  const filename = getMochyZipFilename(project);
  return { blob, filename, compiled };
}
