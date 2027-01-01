import {
  limitsDoc,
  allowedActionsDoc,
  allowedSheetsDoc,
  safeRoutesDoc,
  safeSettingsDoc,
} from '../data/mochyRulesData';

export interface DocVerificationFinding {
  id: string;
  severity: 'error' | 'warning' | 'info';
  jsonPath: string;
  rule: string;
  message: string;
  fixLabel?: string;
  applyFixToManifest?: (manifest: Record<string, unknown>) => void;
}

const VALID_TOP_LEVEL_KEYS = new Set<string>([
  'id',
  'name',
  'version',
  'description',
  'author',
  'icon',
  'banner',
  'font',
  'look',
  'glass',
  'theme',
  'bar',
  'mini',
  'floating',
  'sheet',
  'sheets',
  'actions',
  'settings',
  'pages',
  'appBackground',
  'player',
]);

const VALID_LOOK_KEYS = new Set<string>([
  'playerStyle',
  'bottomBar',
  'homeStyle',
  'playlistStyle',
  'albumStyle',
  'artistStyle',
  'miniStyle',
  'accentColor',
  'dynamicTheme',
  'pureBlack',
  'thumbnailCornerRadius',
  'lyricsMotionStyle',
  'blur',
  'blurQuality',
  'blurStrengthPx',
  'enableProgressiveBlur',
  'elementBlur',
  'flagshipBackground',
  'playerBackground',
  'ipodTheme',
  'ipodWheelColor',
]);

const VALID_GLASS_KEYS = new Set<string>([
  'shader',
  'blur',
  'margin',
  'outline',
  'shadow',
  'uniforms',
  'fallback',
]);

const VALID_MINI_KEYS = new Set<string>([
  'blocks',
  'background',
  'padding',
  'height',
  'side',
  'align',
  'scale',
  'keyframes',
  'styles',
  'states',
  'on',
]);

const FORBIDDEN_MINI_KEYS = new Set<string>([
  'style',
  'corner',
  'glass',
  'fill',
  'artwork',
  'next',
  'borderColor',
]);

const VALID_FLOATING_KEYS = new Set<string>([
  'bubble',
  'gradient',
  'ink',
  'waiting',
  'soft',
  'progressColor',
  'trackColor',
  'corner',
  'tail',
  'border',
  'borderColor',
  'coverShape',
  'coverCorner',
  'opacity',
  'blur',
  'fontSize',
  'weight',
  'shadow',
  'widthScale',
]);

const VALID_SHEET_STYLE_KEYS = new Set<string>([
  'surface',
  'rowSurface',
  'ink',
  'accent',
  'corner',
  'rowCorner',
  'dim',
  'glass',
  'stroke',
  'strokeColor',
]);

const VALID_OWN_SHEET_KEYS = new Set<string>([
  'look',
  'height',
  'corner',
  'veil',
  'handle',
  'background',
  'dim',
  'padding',
  'align',
  'scroll',
  'blocks',
]);

const VALID_PLAYER_KEYS = new Set<string>([
  'id',
  'name',
  'designWidth',
  'background',
  'dim',
  'padding',
  'align',
  'scroll',
  'handle',
  'menuButton',
  'menuStyle',
  'menu',
  'header',
  'scale',
  'variants',
  'customise',
  'keyframes',
  'styles',
  'states',
  'on',
  'blocks',
  'lyricsPage',
  'queuePage',
]);

const VALID_SUBPAGE_KEYS = new Set<string>([
  'background',
  'dim',
  'padding',
  'align',
  'scroll',
  'blocks',
]);

const VALID_BAR_FIELDS = new Set<string>();
for (const entry of limitsDoc.bar.fieldsInParser) {
  const base = entry.split('(')[0];
  for (const part of base.split('|')) {
    if (part.trim()) VALID_BAR_FIELDS.add(part.trim());
  }
}

const VALID_UNPACKED_EXTS = new Set<string>(limitsDoc.zip.unpackedExtensions);
const NOT_UNPACKED_EXTS = new Set<string>(limitsDoc.video.notUnpacked);

const VALID_ACTIONS_SET = new Set<string>(
  Object.values(allowedActionsDoc.kinds).flat().map((v) => v.toLowerCase())
);
const VALID_NATIVE_SHEETS_SET = new Set<string>(
  Object.values(allowedSheetsDoc.kinds).flat().map((v) => v.toLowerCase().replace(/[_-]/g, ''))
);

const ROUTE_ALIAS_MAP = new Map<string, string>(
  Object.entries(safeRoutesDoc.aliases).map(([k, v]) => [k.toLowerCase(), v.toLowerCase()])
);
const PLAIN_ROUTES_SET = new Set<string>(safeRoutesDoc.plainRoutes.map((r) => r.toLowerCase()));
const BLOCKED_ROUTES_PREFIXES = safeRoutesDoc.sensitivePrefixes_BLOCKED.map((p) => p.toLowerCase());
const SAFE_SETTING_IDS = new Set<string>(safeSettingsDoc.settings.map((s) => s.id.toLowerCase()));
const WIDTHLESS_SET = new Set<string>([...limitsDoc.widthlessBlocks, 'bottomBar']);
const CONTAINER_TYPES = new Set<string>(['box', 'row', 'column', 'stack', 'scroll']);

const NON_FILE_MEDIA_KEYWORDS = new Set<string>(
  limitsDoc.video.mediaFieldValues.filter((v) => !v.startsWith('<')).concat(['live', 'cover', 'still', 'off', 'none'])
);

export function resolveBarTabCanonicalRoute(tabEntry: unknown): string {
  if (typeof tabEntry === 'string') {
    const raw = tabEntry.trim().toLowerCase();
    if (raw === 'search') return 'search_input';
    if (raw === 'settings') return 'mochy_settings';
    return ROUTE_ALIAS_MAP.get(raw) || raw;
  }
  if (tabEntry && typeof tabEntry === 'object') {
    const obj = tabEntry as Record<string, unknown>;
    if (typeof obj.route === 'string' && obj.route.trim()) {
      const norm = obj.route.trim().toLowerCase();
      return ROUTE_ALIAS_MAP.get(norm) || norm;
    }
    if (typeof obj.tab === 'string' && obj.tab.trim()) {
      const t = obj.tab.trim().toLowerCase();
      if (t === 'search') return 'search_input';
      if (t === 'settings') return 'mochy_settings';
      return ROUTE_ALIAS_MAP.get(t) || t;
    }
  }
  return 'home';
}

function getLayoutAllowedMenuKeys(layout: string): Set<string> {
  const ml = limitsDoc.menuLayouts as Record<string, { usesFields?: string[] }>;
  const spec = ml[layout] || ml.stack;
  const set = new Set<string>([
    'layout',
    ...(limitsDoc.menuLayouts.allLayouts || []),
  ]);
  for (const field of spec?.usesFields || []) {
    set.add(field.split('(')[0].trim());
  }
  return set;
}

function isRouteSafeDoc(rawRoute: string): { valid: boolean; reason?: string } {
  const r = rawRoute.trim();
  if (!r) return { valid: false, reason: 'Ruta vacía.' };
  if (r.length > 220) return { valid: false, reason: 'Ruta supera 220 caracteres.' };
  if (r.startsWith('/') || r.includes('..') || r.includes('?') || r.includes('#') || r.includes('://') || r.includes('\\')) {
    return { valid: false, reason: safeRoutesDoc.rules };
  }
  if ((r.match(/\//g) || []).length > 1) {
    return { valid: false, reason: 'Solo se permite como máximo una "/" en la ruta.' };
  }
  const lower = r.toLowerCase();
  const base = lower.split('/')[0];
  if (BLOCKED_ROUTES_PREFIXES.includes(base) || BLOCKED_ROUTES_PREFIXES.includes(lower)) {
    // plainRoutes intentionally allow modules / module_browser unless sensitive login/backup etc.; align with plainRoutes
    if (!PLAIN_ROUTES_SET.has(lower) && !ROUTE_ALIAS_MAP.has(lower)) {
      return { valid: false, reason: `Prefijo "${base}" bloqueado por safe-routes.json.` };
    }
  }
  const canonical = ROUTE_ALIAS_MAP.get(lower) || lower;
  if (PLAIN_ROUTES_SET.has(canonical)) return { valid: true };
  if (/^(album|artist|local_playlist|online_playlist)\/[a-zA-Z0-9_-]+$/i.test(canonical)) return { valid: true };
  if (/^auto_playlist\/(liked|downloaded|uploaded)$/i.test(canonical)) return { valid: true };
  if (/^cache_playlist\/(cached|all)$/i.test(canonical)) return { valid: true };
  const topMatch = canonical.match(/^top_playlist\/(\d+)$/i);
  if (topMatch) {
    const n = Number(topMatch[1]);
    if (n >= 10 && n <= 500) return { valid: true };
    return { valid: false, reason: 'top_playlist/<10..500> fuera de rango.' };
  }
  return { valid: false, reason: `Ruta "${rawRoute}" no está en safe-routes.json.` };
}

function toFiniteNumber(val: unknown): number | null {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string' && val.trim() !== '') {
    const n = Number(val);
    if (Number.isFinite(n)) return n;
  }
  return null;
}

export function applyDocFix(
  manifest: Record<string, unknown>,
  finding: DocVerificationFinding
): Record<string, unknown> {
  const clone = structuredClone(manifest);
  finding.applyFixToManifest?.(clone);
  return clone;
}

export function verifyManifestAgainstMochyDocs(
  manifest: Record<string, unknown>
): DocVerificationFinding[] {
  const findings: DocVerificationFinding[] = [];
  let seq = 1;
  const push = (entry: Omit<DocVerificationFinding, 'id'>) => {
    findings.push({ id: `doc-${seq++}`, ...entry });
  };

  const checkRange = (
    obj: Record<string, unknown>,
    key: string,
    min: number,
    max: number,
    jsonPath: string,
    rule: string,
    allowZero = false
  ) => {
    const raw = obj[key];
    if (raw === undefined) return;
    const n = toFiniteNumber(raw);
    if (n === null) return;
    if (allowZero && n === 0) return;
    if (n < min || n > max) {
      const clamped = Math.min(max, Math.max(min, n));
      push({
        severity: 'error',
        jsonPath: `${jsonPath}.${key}`,
        rule,
        message: `${jsonPath}.${key} = ${n} fuera del rango documentado [${min}, ${max}].`,
        fixLabel: `Ajustar a ${clamped}`,
        applyFixToManifest: (root) => {
          const target = navigateToObject(root, jsonPath);
          if (target) {
            target[key] = typeof obj[key] === 'string' ? String(clamped) : clamped;
          }
        },
      });
    }
  };

  // 1. Top-level keys
  for (const key of Object.keys(manifest)) {
    if (!VALID_TOP_LEVEL_KEYS.has(key)) {
      push({
        severity: 'error',
        jsonPath: key,
        rule: 'limits.json (esquema raíz)',
        message: `Clave raíz desconocida "${key}"; Mochy la ignorará o rechazará.`,
        fixLabel: `Eliminar "${key}"`,
        applyFixToManifest: (root) => {
          delete root[key];
        },
      });
    }
  }

  // 2. Scan unpackable asset paths across manifest
  const IMAGE_AND_ASSET_KEYS = new Set([
    'icon',
    'iconOn',
    'banner',
    'image',
    'imageOn',
    'imageOpen',
    'frame',
    'triggerIcon',
    'shader',
    'regular',
    'bold',
    'media',
  ]);
  const scanAssets = (node: unknown, path: string) => {
    if (Array.isArray(node)) {
      node.forEach((item, idx) => scanAssets(item, `${path}[${idx}]`));
      return;
    }
    if (!node || typeof node !== 'object') return;
    for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
      if (IMAGE_AND_ASSET_KEYS.has(k)) {
        const vals = Array.isArray(v) ? v : [v];
        vals.forEach((item, i) => {
          if (typeof item !== 'string') return;
          const trimmed = item.trim();
          if (!trimmed) return;
          if (/^http:\/\//i.test(trimmed)) {
            const p = Array.isArray(v) ? `${path}.${k}[${i}]` : `${path}.${k}`;
            push({
              severity: 'error',
              jsonPath: p,
              rule: 'mochy-modulos-completo (Siempre https)',
              message: `La URL "${trimmed}" usa http:// inseguro; Mochy exige https://.`,
            });
            return;
          }
          if (k === 'media' && /^https:\/\//i.test(trimmed)) {
            if (/\.webm(\?|#|$)/i.test(trimmed)) {
              const p = Array.isArray(v) ? `${path}.${k}[${i}]` : `${path}.${k}`;
              push({
                severity: 'warning',
                jsonPath: p,
                rule: 'limits.json -> video.alphaWebmOnAndroid',
                message: `URL remota "${trimmed}" (.webm) funciona vía https:// en media, pero VP9 suele perder canal alfa en Android. Usa .webp animado en ZIP para overlays transparentes.`,
              });
            }
            return;
          }
          if (/\.webm(\?|#|$)/i.test(trimmed)) {
            const p = Array.isArray(v) ? `${path}.${k}[${i}]` : `${path}.${k}`;
            push({
              severity: 'error',
              jsonPath: p,
              rule: 'limits.json -> zip.unpackedExtensions',
              message: `Archivo local "${trimmed}" (.webm) NO se desempaqueta del ZIP en Android (solo: ${limitsDoc.zip.unpackedExtensions.join(', ')}). Usa GIF/WebP animado local o una URL https:// (.mp4/.webm/.m3u8).`,
            });
            return;
          }
          if (/^https:\/\//i.test(trimmed)) return;
          if (k === 'media' && NON_FILE_MEDIA_KEYWORDS.has(trimmed)) return;
          const extMatch = trimmed.match(/\.([a-z0-9]+)(?:\?|#|$)/i);
          if (extMatch) {
            const ext = extMatch[1].toLowerCase();
            if (NOT_UNPACKED_EXTS.has(ext) || !VALID_UNPACKED_EXTS.has(ext)) {
              const p = Array.isArray(v) ? `${path}.${k}[${i}]` : `${path}.${k}`;
              push({
                severity: 'error',
                jsonPath: p,
                rule: 'limits.json -> zip.unpackedExtensions',
                message: `Archivo "${trimmed}" (.${ext}) NO se desempaqueta del ZIP en Android (solo: ${limitsDoc.zip.unpackedExtensions.join(', ')}). Usa GIF/WebP animado local o URL https:// (.mp4/.webm/.m3u8).`,
              });
            }
          }
        });
      } else if (v && typeof v === 'object') {
        scanAssets(v, `${path}.${k}`);
      }
    }
  };
  scanAssets(manifest, 'manifest');

  // 3. Look
  if (manifest.look && typeof manifest.look === 'object' && !Array.isArray(manifest.look)) {
    const look = manifest.look as Record<string, unknown>;
    for (const k of Object.keys(look)) {
      if (!VALID_LOOK_KEYS.has(k)) {
        push({
          severity: 'error',
          jsonPath: `look.${k}`,
          rule: 'limits.json -> look',
          message: `Clave desconocida en look: "${k}".`,
          fixLabel: `Eliminar look.${k}`,
          applyFixToManifest: (root) => {
            if (root.look && typeof root.look === 'object') {
              delete (root.look as Record<string, unknown>)[k];
            }
          },
        });
      }
    }
    const accent = look.accentColor;
    if (typeof accent === 'string' && !/^#[0-9A-Fa-f]{6}$/.test(accent.trim())) {
      const hex8 = accent.trim().match(/^#[0-9A-Fa-f]{2}([0-9A-Fa-f]{6})$/);
      push({
        severity: 'error',
        jsonPath: 'look.accentColor',
        rule: 'limits.json -> look.accentColor',
        message: `look.accentColor ("${accent}") debe ser #RRGGBB exacto (sin alfa).`,
        ...(hex8
          ? {
              fixLabel: `Convertir a #${hex8[1]}`,
              applyFixToManifest: (root) => {
                if (root.look && typeof root.look === 'object') {
                  (root.look as Record<string, unknown>).accentColor = `#${hex8[1]}`;
                }
              },
            }
          : {}),
      });
    }
    if (typeof look.blurQuality === 'string' && !limitsDoc.look.blurQuality.includes(look.blurQuality)) {
      push({
        severity: 'error',
        jsonPath: 'look.blurQuality',
        rule: 'limits.json -> look.blurQuality',
        message: `look.blurQuality ("${look.blurQuality}") debe ser LOW o HIGH.`,
        fixLabel: 'Usar HIGH',
        applyFixToManifest: (root) => {
          if (root.look && typeof root.look === 'object') (root.look as Record<string, unknown>).blurQuality = 'HIGH';
        },
      });
    }
    if (typeof look.bottomBar === 'string' && !limitsDoc.look.bottomBar.includes(look.bottomBar)) {
      push({
        severity: 'error',
        jsonPath: 'look.bottomBar',
        rule: 'limits.json -> look.bottomBar',
        message: `look.bottomBar ("${look.bottomBar}") debe ser FROSTED o MODULE.`,
      });
    }
    checkRange(look, 'thumbnailCornerRadius', 0, 45, 'look', 'limits.json -> look.thumbnailCornerRadius');
    checkRange(look, 'blurStrengthPx', 10, 50, 'look', 'limits.json -> look.blurStrengthPx');
  }

  // 4. Glass
  if (manifest.glass && typeof manifest.glass === 'object' && !Array.isArray(manifest.glass)) {
    const glass = manifest.glass as Record<string, unknown>;
    for (const k of Object.keys(glass)) {
      if (!VALID_GLASS_KEYS.has(k)) {
        push({
          severity: 'error',
          jsonPath: `glass.${k}`,
          rule: 'limits.json -> glassShader',
          message: `Clave desconocida en glass: "${k}".`,
          fixLabel: `Eliminar glass.${k}`,
          applyFixToManifest: (root) => {
            if (root.glass && typeof root.glass === 'object') {
              delete (root.glass as Record<string, unknown>)[k];
            }
          },
        });
      }
    }
    checkRange(glass, 'blur', 0, 40, 'glass', 'limits.json -> glass.blur');
    checkRange(glass, 'margin', 0, 64, 'glass', 'limits.json -> glass.margin');
    if (glass.uniforms && typeof glass.uniforms === 'object' && !Array.isArray(glass.uniforms)) {
      const uniforms = glass.uniforms as Record<string, unknown>;
      const keys = Object.keys(uniforms);
      if (keys.length > limitsDoc.glassShader.customUniformsMax) {
        push({
          severity: 'error',
          jsonPath: 'glass.uniforms',
          rule: 'limits.json -> glassShader.customUniformsMax',
          message: `glass.uniforms tiene ${keys.length} entradas (máximo ${limitsDoc.glassShader.customUniformsMax}).`,
        });
      }
      const bevel = toFiniteNumber(uniforms.bevel);
      if (bevel !== null && bevel > 0 && bevel < 4) {
        push({
          severity: 'warning',
          jsonPath: 'glass.uniforms.bevel',
          rule: 'limits.json -> glassShader.unitsDp',
          message: `glass.uniforms.bevel = ${bevel} es menor de 4 dp; Mochy usa dp (preset: 18 dp). Valores 0–1 dejan el cristal casi plano.`,
          fixLabel: 'Ajustar a 18 dp',
          applyFixToManifest: (root) => {
            const g = root.glass as Record<string, any> | undefined;
            if (g?.uniforms) g.uniforms.bevel = 18;
          },
        });
      }
      const strength = toFiniteNumber(uniforms.strength);
      if (strength !== null && strength > 0 && strength < 4) {
        push({
          severity: 'warning',
          jsonPath: 'glass.uniforms.strength',
          rule: 'limits.json -> glassShader.unitsDp',
          message: `glass.uniforms.strength = ${strength} es menor de 4 dp; Mochy usa dp (preset: 14 dp). Valores 0–1 apenas refractan.`,
          fixLabel: 'Ajustar a 14 dp',
          applyFixToManifest: (root) => {
            const g = root.glass as Record<string, any> | undefined;
            if (g?.uniforms) g.uniforms.strength = 14;
          },
        });
      }
      checkRange(uniforms, 'bevel', 0, 40, 'glass.uniforms', 'limits.json -> glassShader.suggestedRange.bevel');
      checkRange(uniforms, 'strength', 0, 40, 'glass.uniforms', 'limits.json -> glassShader.suggestedRange.strength');
    }
  }

  // 5. Bar
  if (manifest.bar && typeof manifest.bar === 'object' && !Array.isArray(manifest.bar)) {
    const bar = manifest.bar as Record<string, unknown>;
    for (const k of Object.keys(bar)) {
      if (!VALID_BAR_FIELDS.has(k)) {
        push({
          severity: 'error',
          jsonPath: `bar.${k}`,
          rule: 'limits.json -> bar.fieldsInParser',
          message: `bar.${k} no existe en SkinBarParser.`,
          fixLabel: `Eliminar bar.${k}`,
          applyFixToManifest: (root) => {
            if (root.bar && typeof root.bar === 'object') delete (root.bar as Record<string, unknown>)[k];
          },
        });
      }
    }
    checkRange(bar, 'height', 40, 72, 'bar', 'limits.json -> bar.height');
    checkRange(bar, 'side', 0, 48, 'bar', 'limits.json -> bar.side');
    checkRange(bar, 'corner', 0, 40, 'bar', 'limits.json -> bar.corner');
    checkRange(bar, 'iconSize', 14, 40, 'bar', 'limits.json -> bar.iconSize');
    if (typeof bar.labels === 'string' && !limitsDoc.bar.labels.includes(bar.labels)) {
      push({
        severity: 'error',
        jsonPath: 'bar.labels',
        rule: 'limits.json -> bar.labels',
        message: `bar.labels="${bar.labels}" debe ser ${limitsDoc.bar.labels.join(' | ')}.`,
      });
    }
    if (bar.indicator && typeof bar.indicator === 'object' && !Array.isArray(bar.indicator)) {
      const ind = bar.indicator as Record<string, unknown>;
      const validIndKeys = new Set(['type', 'color', 'corner']);
      for (const ik of Object.keys(ind)) {
        if (!validIndKeys.has(ik)) {
          push({
            severity: 'error',
            jsonPath: `bar.indicator.${ik}`,
            rule: '03-interfaz-y-personalizacion-total.md -> bar.indicator',
            message: `bar.indicator.${ik} no está documentado en Mochy (solo type, color, corner).`,
            fixLabel: `Eliminar bar.indicator.${ik}`,
            applyFixToManifest: (root) => {
              const b = root.bar as Record<string, unknown> | undefined;
              if (b?.indicator && typeof b.indicator === 'object') {
                delete (b.indicator as Record<string, unknown>)[ik];
              }
            },
          });
        }
      }
      if (typeof ind.type === 'string' && !limitsDoc.bar.indicator.includes(ind.type)) {
        push({
          severity: 'error',
          jsonPath: 'bar.indicator.type',
          rule: 'limits.json -> bar.indicator',
          message: `bar.indicator.type="${ind.type}" debe ser ${limitsDoc.bar.indicator.join(' | ')}.`,
        });
      }
    }
    if (Array.isArray(bar.tabs)) {
      if (bar.tabs.length > limitsDoc.structure.maxBarTabs) {
        push({
          severity: 'error',
          jsonPath: 'bar.tabs',
          rule: 'limits.json -> structure.maxBarTabs',
          message: `bar.tabs tiene ${bar.tabs.length} pestañas (máximo ${limitsDoc.structure.maxBarTabs}).`,
        });
      }
      const seenDest = new Map<string, number>();
      let hasSettings = false;
      bar.tabs.forEach((tab, idx) => {
        const dest = resolveBarTabCanonicalRoute(tab);
        if (dest === 'mochy_settings') hasSettings = true;
        const firstIdx = seenDest.get(dest);
        if (firstIdx !== undefined) {
          push({
            severity: 'error',
            jsonPath: `bar.tabs[${idx}]`,
            rule: 'limits.json -> bar.duplicateTabsDropped',
            message: `bar.tabs[${idx}] repite el destino "${dest}" ya usado en bar.tabs[${firstIdx}]; Mochy descarta pestañas duplicadas.`,
            fixLabel: `Eliminar duplicada #${idx + 1}`,
            applyFixToManifest: (root) => {
              const b = root.bar as Record<string, unknown> | undefined;
              if (b && Array.isArray(b.tabs)) b.tabs.splice(idx, 1);
            },
          });
        } else {
          seenDest.set(dest, idx);
        }
        if (tab && typeof tab === 'object') {
          const tObj = tab as Record<string, unknown>;
          if (typeof tObj.label === 'string' && tObj.label.length > limitsDoc.structure.barLabelChars) {
            push({
              severity: 'error',
              jsonPath: `bar.tabs[${idx}].label`,
              rule: 'limits.json -> structure.barLabelChars',
              message: `Etiqueta "${tObj.label}" supera ${limitsDoc.structure.barLabelChars} caracteres.`,
              fixLabel: 'Recortar a 20 chars',
              applyFixToManifest: (root) => {
                const b = root.bar as Record<string, any> | undefined;
                if (b?.tabs?.[idx]) b.tabs[idx].label = String(tObj.label).slice(0, 20);
              },
            });
          }
          if (typeof tObj.route === 'string' && tObj.route.trim()) {
            const rc = isRouteSafeDoc(tObj.route);
            if (!rc.valid) {
              push({
                severity: 'error',
                jsonPath: `bar.tabs[${idx}].route`,
                rule: 'safe-routes.json',
                message: rc.reason || 'Ruta no válida en Mochy.',
              });
            }
          }
        }
      });
      if (bar.tabs.length > 0 && !hasSettings) {
        push({
          severity: 'warning',
          jsonPath: 'bar.tabs',
          rule: 'limits.json -> bar.settingsTabAlwaysKept',
          message: 'Falta una pestaña "settings" / "mochy_settings"; Mochy la añade automáticamente al final.',
        });
      }
    }
  }

  // 6. Mini
  if (manifest.mini && typeof manifest.mini === 'object' && !Array.isArray(manifest.mini)) {
    const mini = manifest.mini as Record<string, unknown>;
    for (const k of Object.keys(mini)) {
      if (FORBIDDEN_MINI_KEYS.has(k) || !VALID_MINI_KEYS.has(k)) {
        push({
          severity: 'error',
          jsonPath: `mini.${k}`,
          rule: 'limits.json -> mini',
          message: `mini.${k} no existe en el schema de Mochy.`,
          fixLabel: `Eliminar mini.${k}`,
          applyFixToManifest: (root) => {
            if (root.mini && typeof root.mini === 'object') delete (root.mini as Record<string, unknown>)[k];
          },
        });
      }
    }
    checkRange(mini, 'padding', 0, 32, 'mini', 'limits.json -> mini.padding');
    checkRange(mini, 'height', 44, 72, 'mini', '07-hallazgos-parser-real.md -> mini.height');
    checkRange(mini, 'side', 8, 40, 'mini', '07-hallazgos-parser-real.md -> mini.side');
    if (mini.align !== undefined && !limitsDoc.mini.align.includes(String(mini.align))) {
      push({
        severity: 'error',
        jsonPath: 'mini.align',
        rule: 'limits.json -> mini.align',
        message: `mini.align="${mini.align}" debe ser start, center o end.`,
      });
    }
    if (!Array.isArray(mini.blocks) || mini.blocks.length === 0) {
      push({
        severity: 'error',
        jsonPath: 'mini.blocks',
        rule: 'limits.json -> mini.needsAtLeastOneBlock',
        message: 'mini.blocks debe contener al menos 1 bloque.',
      });
    } else {
      verifyBlockList(mini.blocks, 'mini.blocks', 0, push);
    }
  }

  // 7. Floating
  if (manifest.floating && typeof manifest.floating === 'object' && !Array.isArray(manifest.floating)) {
    const fl = manifest.floating as Record<string, unknown>;
    for (const k of Object.keys(fl)) {
      if (!VALID_FLOATING_KEYS.has(k)) {
        push({
          severity: 'error',
          jsonPath: `floating.${k}`,
          rule: 'limits.json -> floating',
          message: `Clave desconocida en floating: "${k}".`,
        });
      }
    }
    checkRange(fl, 'corner', 0, 36, 'floating', 'limits.json -> floating.corner');
    checkRange(fl, 'border', 0.5, 4, 'floating', 'limits.json -> floating.border', true);
    checkRange(fl, 'coverCorner', 0, 32, 'floating', 'limits.json -> floating.coverCorner');
    checkRange(fl, 'opacity', 0.45, 1, 'floating', 'limits.json -> floating.opacity');
    checkRange(fl, 'blur', 0, 40, 'floating', 'limits.json -> floating.blur');
    checkRange(fl, 'fontSize', 11, 20, 'floating', 'limits.json -> floating.fontSize');
    checkRange(fl, 'widthScale', 0.8, 1.35, 'floating', 'limits.json -> floating.widthScale');
  }

  // 8. Native Sheet (`sheet`)
  if (manifest.sheet && typeof manifest.sheet === 'object' && !Array.isArray(manifest.sheet)) {
    const sh = manifest.sheet as Record<string, unknown>;
    for (const k of Object.keys(sh)) {
      if (!VALID_SHEET_STYLE_KEYS.has(k)) {
        push({
          severity: 'error',
          jsonPath: `sheet.${k}`,
          rule: 'limits.json -> nativeSheetStyle(sheet)',
          message: `Clave desconocida en sheet: "${k}".`,
        });
      }
    }
    checkRange(sh, 'corner', 0, 48, 'sheet', 'limits.json -> nativeSheetStyle.corner');
    checkRange(sh, 'rowCorner', 0, 32, 'sheet', 'limits.json -> nativeSheetStyle.rowCorner');
    checkRange(sh, 'dim', 0.2, 0.85, 'sheet', 'limits.json -> nativeSheetStyle.dim');
    checkRange(sh, 'glass', 0, 48, 'sheet', 'limits.json -> nativeSheetStyle.glass');
    checkRange(sh, 'stroke', 0.5, 4, 'sheet', 'limits.json -> nativeSheetStyle.stroke', true);
  }

  // 9. Own Sheets (`sheets`)
  const customSheetIds = new Set<string>();
  if (manifest.sheets && typeof manifest.sheets === 'object' && !Array.isArray(manifest.sheets)) {
    const entries = Object.entries(manifest.sheets as Record<string, unknown>);
    if (entries.length > limitsDoc.structure.maxSheets) {
      push({
        severity: 'error',
        jsonPath: 'sheets',
        rule: 'limits.json -> structure.maxSheets',
        message: `Hay ${entries.length} hojas (máximo ${limitsDoc.structure.maxSheets}).`,
      });
    }
    for (const [id, rawSheet] of entries) {
      customSheetIds.add(id);
      if (!rawSheet || typeof rawSheet !== 'object' || Array.isArray(rawSheet)) continue;
      const sh = rawSheet as Record<string, unknown>;
      for (const k of Object.keys(sh)) {
        if (!VALID_OWN_SHEET_KEYS.has(k)) {
          push({
            severity: 'error',
            jsonPath: `sheets.${id}.${k}`,
            rule: 'limits.json -> ownSheet(sheets[])',
            message: k === 'menu' || k === 'header'
              ? `sheets.${id} no admite "${k}" (noMenuNoHeader).`
              : `Clave desconocida "${k}" en sheets.${id}.`,
            fixLabel: `Eliminar ${k}`,
            applyFixToManifest: (root) => {
              const s = (root.sheets as Record<string, any>)?.[id];
              if (s) delete s[k];
            },
          });
        }
      }
      checkRange(sh, 'height', 0.2, 1, `sheets.${id}`, 'limits.json -> ownSheet.height');
      checkRange(sh, 'corner', 0, 60, `sheets.${id}`, 'limits.json -> ownSheet.corner');
      checkRange(sh, 'veil', 0, 0.9, `sheets.${id}`, 'limits.json -> ownSheet.veil');
      checkRange(sh, 'padding', 0, 64, `sheets.${id}`, 'limits.json -> ownSheet.padding');
      checkRange(sh, 'dim', 0, 0.9, `sheets.${id}`, 'limits.json -> ownSheet.dim');
      if (Array.isArray(sh.blocks)) {
        verifyBlockList(sh.blocks, `sheets.${id}.blocks`, 0, push, customSheetIds);
      }
    }
  }

  // 10. Actions
  if (Array.isArray(manifest.actions)) {
    if (manifest.actions.length > limitsDoc.structure.maxActions) {
      push({
        severity: 'error',
        jsonPath: 'actions',
        rule: 'limits.json -> structure.maxActions',
        message: `actions tiene ${manifest.actions.length} ítems (máximo ${limitsDoc.structure.maxActions}).`,
      });
    }
    manifest.actions.forEach((act, idx) => {
      if (!act || typeof act !== 'object') return;
      const a = act as Record<string, unknown>;
      if (typeof a.title === 'string' && a.title.length > limitsDoc.structure.actionTitleChars) {
        push({
          severity: 'error',
          jsonPath: `actions[${idx}].title`,
          rule: 'limits.json -> structure.actionTitleChars',
          message: `actions[${idx}].title supera ${limitsDoc.structure.actionTitleChars} caracteres.`,
        });
      }
      verifyCaller(a, `actions[${idx}]`, customSheetIds, push);
    });
  }

  // 11. Player
  if (manifest.player && typeof manifest.player === 'object' && !Array.isArray(manifest.player)) {
    const player = manifest.player as Record<string, unknown>;
    if (player.miniPlayer !== undefined) {
      push({
        severity: 'error',
        jsonPath: 'player.miniPlayer',
        rule: 'limits.json -> mini',
        message: 'player.miniPlayer no existe; usa la clave raíz "mini".',
        fixLabel: 'Eliminar player.miniPlayer',
        applyFixToManifest: (root) => {
          if (root.player && typeof root.player === 'object') delete (root.player as Record<string, unknown>).miniPlayer;
        },
      });
    }
    for (const k of Object.keys(player)) {
      if (!VALID_PLAYER_KEYS.has(k)) {
        push({
          severity: 'error',
          jsonPath: `player.${k}`,
          rule: 'limits.json -> playerObject',
          message: `Clave desconocida en player: "${k}".`,
        });
      }
    }
    checkRange(player, 'dim', 0, 0.9, 'player', 'limits.json -> playerObject.dim');
    checkRange(player, 'padding', 0, 64, 'player', 'limits.json -> playerObject.padding');

    // menuStyle layout rules
    if (player.menuStyle && typeof player.menuStyle === 'object' && !Array.isArray(player.menuStyle)) {
      const ms = player.menuStyle as Record<string, unknown>;
      const layout = String(ms.layout || 'stack');
      if (!limitsDoc.menuStyle.layout.includes(layout)) {
        push({
          severity: 'error',
          jsonPath: 'player.menuStyle.layout',
          rule: 'limits.json -> menuStyle.layout',
          message: `Layout "${layout}" inválido (solo stack, pill, card, grid).`,
        });
      } else {
        const allowedKeys = getLayoutAllowedMenuKeys(layout);
        for (const mk of Object.keys(ms)) {
          if (!allowedKeys.has(mk)) {
            push({
              severity: 'warning',
              jsonPath: `player.menuStyle.${mk}`,
              rule: `limits.json -> menuLayouts.${layout}.usesFields`,
              message: `El layout "${layout}" ignora "${mk}" en Mochy Android.`,
              fixLabel: `Omitir ${mk}`,
              applyFixToManifest: (root) => {
                const p = root.player as Record<string, any> | undefined;
                if (p?.menuStyle) delete p.menuStyle[mk];
              },
            });
          }
        }
      }
      checkRange(ms, 'columns', 2, 3, 'player.menuStyle', 'limits.json -> menuStyle.columns');
      checkRange(ms, 'dim', 0, 0.92, 'player.menuStyle', 'limits.json -> menuStyle.dim');
      checkRange(ms, 'backdropBlur', 0, 60, 'player.menuStyle', 'limits.json -> menuStyle.backdropBlur');
      checkRange(ms, 'glass', 0, 60, 'player.menuStyle', 'limits.json -> menuStyle.glass');
      checkRange(ms, 'corner', 0, 60, 'player.menuStyle', 'limits.json -> menuStyle.corner');
      checkRange(ms, 'stroke', 0.5, 6, 'player.menuStyle', 'limits.json -> menuStyle.stroke', true);
      checkRange(ms, 'size', 28, 64, 'player.menuStyle', 'limits.json -> menuStyle.size');
      checkRange(ms, 'gap', 4, 28, 'player.menuStyle', 'limits.json -> menuStyle.gap');
    }

    // player.menu
    if (Array.isArray(player.menu)) {
      if (player.menu.length > limitsDoc.structure.maxMenuItems) {
        push({
          severity: 'error',
          jsonPath: 'player.menu',
          rule: 'limits.json -> structure.maxMenuItems',
          message: `player.menu tiene ${player.menu.length} ítems (máximo ${limitsDoc.structure.maxMenuItems}).`,
        });
      }
      player.menu.forEach((m, idx) => {
        if (!m || typeof m !== 'object') return;
        const item = m as Record<string, unknown>;
        if (typeof item.title === 'string' && item.title.length > limitsDoc.structure.menuItemTitleChars) {
          push({
            severity: 'error',
            jsonPath: `player.menu[${idx}].title`,
            rule: 'limits.json -> structure.menuItemTitleChars',
            message: `Título supera ${limitsDoc.structure.menuItemTitleChars} caracteres.`,
          });
        }
        verifyCaller(item, `player.menu[${idx}]`, customSheetIds, push);
      });
    }

    if (Array.isArray(player.blocks)) {
      verifyBlockList(player.blocks, 'player.blocks', 0, push, customSheetIds);
    }

    for (const subName of ['lyricsPage', 'queuePage'] as const) {
      const sub = player[subName];
      if (sub && typeof sub === 'object' && !Array.isArray(sub)) {
        const subObj = sub as Record<string, unknown>;
        for (const k of Object.keys(subObj)) {
          if (!VALID_SUBPAGE_KEYS.has(k)) {
            push({
              severity: 'error',
              jsonPath: `player.${subName}.${k}`,
              rule: 'limits.json -> subpages',
              message: `player.${subName} no admite "${k}".`,
              fixLabel: `Eliminar ${k}`,
              applyFixToManifest: (root) => {
                const p = root.player as Record<string, any> | undefined;
                if (p?.[subName]) delete p[subName][k];
              },
            });
          }
        }
        checkRange(subObj, 'dim', 0, 0.9, `player.${subName}`, 'limits.json -> background.dim');
        checkRange(subObj, 'padding', 0, 64, `player.${subName}`, 'limits.json -> playerObject.padding');
        if (Array.isArray(subObj.blocks)) {
          verifyBlockList(subObj.blocks, `player.${subName}.blocks`, 0, push, customSheetIds);
        }
      }
    }
  }

  return findings;
}

function navigateToObject(root: Record<string, unknown>, path: string): Record<string, unknown> | null {
  const parts = path.split('.').filter(Boolean);
  let cur: any = root;
  for (const part of parts) {
    const arrMatch = part.match(/^(.+)\[(\d+)\]$/);
    if (arrMatch) {
      cur = cur?.[arrMatch[1]]?.[Number(arrMatch[2])];
    } else {
      cur = cur?.[part];
    }
    if (!cur || typeof cur !== 'object') return null;
  }
  return cur as Record<string, unknown>;
}

function verifyCaller(
  obj: Record<string, unknown>,
  path: string,
  customSheetIds: Set<string>,
  push: (entry: Omit<DocVerificationFinding, 'id'>) => void
) {
  if (typeof obj.action === 'string' && !VALID_ACTIONS_SET.has(obj.action.trim().toLowerCase())) {
    push({
      severity: 'error',
      jsonPath: `${path}.action`,
      rule: 'allowed-actions.json',
      message: `Acción "${obj.action}" no existe en allowed-actions.json; Mochy la descartará.`,
    });
  }
  if (typeof obj.sheet === 'string') {
    const raw = obj.sheet.trim();
    const norm = raw.toLowerCase().replace(/[_-]/g, '');
    if (!raw.startsWith('page:') && !VALID_NATIVE_SHEETS_SET.has(norm) && !customSheetIds.has(raw)) {
      push({
        severity: 'error',
        jsonPath: `${path}.sheet`,
        rule: 'allowed-sheets.json',
        message: `Hoja "${obj.sheet}" no es una hoja nativa ni existe en sheets.*/page:.`,
      });
    }
  }
  if (typeof obj.route === 'string') {
    const rc = isRouteSafeDoc(obj.route);
    if (!rc.valid) {
      push({
        severity: 'error',
        jsonPath: `${path}.route`,
        rule: 'safe-routes.json',
        message: rc.reason || `Ruta "${obj.route}" inválida.`,
      });
    }
  }
  for (const skKey of ['toggleSetting', 'setSetting'] as const) {
    if (typeof obj[skKey] === 'string' && !SAFE_SETTING_IDS.has(obj[skKey].trim().toLowerCase())) {
      push({
        severity: 'error',
        jsonPath: `${path}.${skKey}`,
        rule: 'safe-settings.json',
        message: `Ajuste seguro "${obj[skKey]}" no está en safe-settings.json.`,
      });
    }
  }
}

function verifyBlockList(
  rawList: unknown[],
  path: string,
  depth: number,
  push: (entry: Omit<DocVerificationFinding, 'id'>) => void,
  customSheetIds?: Set<string>
) {
  if (rawList.length > limitsDoc.structure.maxBlocksPerList) {
    push({
      severity: 'error',
      jsonPath: path,
      rule: 'limits.json -> structure.maxBlocksPerList',
      message: `${path} tiene ${rawList.length} bloques (máximo ${limitsDoc.structure.maxBlocksPerList}).`,
    });
  }
  rawList.forEach((rawBlk, idx) => {
    if (!rawBlk || typeof rawBlk !== 'object' || Array.isArray(rawBlk)) return;
    const blk = rawBlk as Record<string, unknown>;
    const blkPath = `${path}[${idx}]`;
    const type = String(blk.type || '');

    if (type === 'surface') {
      push({
        severity: 'error',
        jsonPath: blkPath,
        rule: 'limits.json -> blocks.surface.FORBIDDEN',
        message: 'El bloque "surface" requiere firma de Mochy y está prohibido en módulos.',
      });
      return;
    }

    if (WIDTHLESS_SET.has(type) && blk.width !== undefined) {
      push({
        severity: 'error',
        jsonPath: `${blkPath}.width`,
        rule: `limits.json -> blocks.${type}.acceptsWidth`,
        message: `El bloque "${type}" no acepta "width" directamente (envuélvelo en un box con padding:0, gap:0).`,
        fixLabel: 'Quitar width',
        applyFixToManifest: (root) => {
          const t = navigateToObject(root, blkPath);
          if (t) delete t.width;
        },
      });
    }

    if (type === 'stack') {
      for (const bad of ['padding', 'width', 'gap'] as const) {
        if (blk[bad] !== undefined) {
          push({
            severity: 'error',
            jsonPath: `${blkPath}.${bad}`,
            rule: 'limits.json -> blocks.stack.ignored',
            message: `"stack" ignora "${bad}" en Mochy Android.`,
            fixLabel: `Quitar ${bad}`,
            applyFixToManifest: (root) => {
              const t = navigateToObject(root, blkPath);
              if (t) delete t[bad];
            },
          });
        }
      }
      if (blk.align !== undefined && !limitsDoc.blocks.stack.align.includes(String(blk.align))) {
        push({
          severity: 'error',
          jsonPath: `${blkPath}.align`,
          rule: 'limits.json -> blocks.stack.align',
          message: `stack.align="${blk.align}" inválido (solo ${limitsDoc.blocks.stack.align.join(', ')}).`,
        });
      }
      const h = toFiniteNumber(blk.height);
      if (h !== null && (h < 8 || h > 800)) {
        push({
          severity: 'error',
          jsonPath: `${blkPath}.height`,
          rule: 'limits.json -> blocks.stack.height',
          message: `stack.height = ${h} fuera de 8..800 dp.`,
        });
      }
    }

    if (type === 'scroll') {
      if (!Array.isArray(blk.blocks) || blk.blocks.length === 0) {
        push({
          severity: 'warning',
          jsonPath: `${blkPath}.blocks`,
          rule: 'limits.json -> blocks.scroll.needsAtLeastOneChild',
          message: 'Un bloque "scroll" sin hijos se descarta en Mochy Android.',
        });
      }
      const sh = toFiniteNumber(blk.height);
      if (sh !== null && (sh < 40 || sh > 1200)) {
        push({
          severity: 'error',
          jsonPath: `${blkPath}.height`,
          rule: 'limits.json -> blocks.scroll.height',
          message: `scroll.height = ${sh} fuera de 40..1200 dp.`,
        });
      }
      const sg = toFiniteNumber(blk.gap);
      if (sg !== null && (sg < 0 || sg > 80)) {
        push({
          severity: 'error',
          jsonPath: `${blkPath}.gap`,
          rule: 'limits.json -> blocks.scroll.gap',
          message: `scroll.gap = ${sg} fuera de 0..80 dp.`,
        });
      }
      if (blk.direction !== undefined && !limitsDoc.blocks.scroll.direction.includes(String(blk.direction))) {
        push({
          severity: 'error',
          jsonPath: `${blkPath}.direction`,
          rule: 'limits.json -> blocks.scroll.direction',
          message: `scroll.direction="${blk.direction}" inválido (solo row o column).`,
        });
      }
      if (blk.direction === 'row' && Array.isArray(blk.blocks)) {
        blk.blocks.forEach((child, cIdx) => {
          if (child && typeof child === 'object' && !Array.isArray(child)) {
            const cType = String((child as Record<string, unknown>).type || '');
            if (cType !== 'button' && WIDTHLESS_SET.has(cType)) {
              push({
                severity: 'error',
                jsonPath: `${blkPath}.blocks[${cIdx}]`,
                rule: '02-blocks.md (scroll horizontal requiere box con width)',
                message: `El bloque "${cType}" dentro de un scroll horizontal debe envolverse en un box con width.`,
              });
            }
          }
        });
      }
    }

    if (type === 'cover') {
      const cw = toFiniteNumber(blk.width);
      if (cw !== null && (cw < 16 || cw > 600)) {
        push({
          severity: 'error',
          jsonPath: `${blkPath}.width`,
          rule: 'limits.json -> blocks.cover.width',
          message: `cover.width = ${cw} fuera de 16..600 dp.`,
        });
      }
      const ch = toFiniteNumber(blk.height);
      if (ch !== null && (ch < 16 || ch > 800)) {
        push({
          severity: 'error',
          jsonPath: `${blkPath}.height`,
          rule: 'limits.json -> blocks.cover.height',
          message: `cover.height = ${ch} fuera de 16..800 dp.`,
        });
      }
      const cc = toFiniteNumber(blk.corner);
      if (cc !== null && (cc < 0 || cc > 80)) {
        push({
          severity: 'error',
          jsonPath: `${blkPath}.corner`,
          rule: 'limits.json -> blocks.cover.corner',
          message: `cover.corner = ${cc} fuera de 0..80 dp.`,
        });
      }
      const cs = toFiniteNumber(blk.spinSpeed);
      if (cs !== null && (cs < 0.1 || cs > 4)) {
        push({
          severity: 'error',
          jsonPath: `${blkPath}.spinSpeed`,
          rule: 'limits.json -> blocks.cover.spinSpeed',
          message: `cover.spinSpeed = ${cs} fuera de 0.1..4.`,
        });
      }
    }

    if (type === 'visualizer') {
      const vh = toFiniteNumber(blk.height);
      if (vh !== null && (vh < 16 || vh > 400)) {
        push({
          severity: 'error',
          jsonPath: `${blkPath}.height`,
          rule: 'limits.json -> blocks.visualizer.height',
          message: `visualizer.height = ${vh} fuera de 16..400 dp.`,
        });
      }
      const vc = toFiniteNumber(blk.count);
      if (vc !== null && (vc < 4 || vc > 40)) {
        push({
          severity: 'error',
          jsonPath: `${blkPath}.count`,
          rule: 'limits.json -> blocks.visualizer.count',
          message: `visualizer.count = ${vc} fuera de 4..40.`,
        });
      }
      const vf = toFiniteNumber(blk.fill);
      if (vf !== null && (vf < 0.1 || vf > 1)) {
        push({
          severity: 'error',
          jsonPath: `${blkPath}.fill`,
          rule: 'limits.json -> blocks.visualizer.fill',
          message: `visualizer.fill = ${vf} fuera de 0.1..1.`,
        });
      }
    }

    if (type === 'lyrics') {
      const ls = typeof blk.style === 'string' ? blk.style.trim() : 'expressive';
      const lh = toFiniteNumber(blk.height);
      const minH = ls === 'mochy' ? 40 : ls === 'flow' ? 16 : 60;
      const maxH = ls === 'mochy' ? 1200 : 800;
      if (lh !== null && (lh < minH || lh > maxH)) {
        push({
          severity: 'error',
          jsonPath: `${blkPath}.height`,
          rule: `limits.json -> blocks.lyrics.height(${ls})`,
          message: `lyrics.height = ${lh} fuera de ${minH}..${maxH} dp para estilo "${ls}".`,
        });
      }
      for (const bk of ['blur', 'pastBlur', 'nextBlur'] as const) {
        const bv = toFiniteNumber(blk[bk]);
        if (bv !== null && (bv < 0 || bv > 20)) {
          push({
            severity: 'error',
            jsonPath: `${blkPath}.${bk}`,
            rule: 'limits.json -> blocks.lyrics.blur',
            message: `lyrics.${bk} = ${bv} fuera de 0..20 dp.`,
          });
        }
      }
    }

    if (type === 'queue') {
      const qs = typeof blk.style === 'string' ? blk.style.trim() : 'preview';
      const qh = toFiniteNumber(blk.height);
      const minH = qs === 'mochy' ? 40 : 60;
      const maxH = qs === 'mochy' ? 1200 : 600;
      if (qh !== null && (qh < minH || qh > maxH)) {
        push({
          severity: 'error',
          jsonPath: `${blkPath}.height`,
          rule: 'limits.json -> blocks.queue.height',
          message: `queue.height = ${qh} fuera de ${minH}..${maxH} dp.`,
        });
      }
      const ql = toFiniteNumber(blk.limit);
      if (ql !== null && (ql < 1 || ql > 20)) {
        push({
          severity: 'error',
          jsonPath: `${blkPath}.limit`,
          rule: 'limits.json -> blocks.queue.limit',
          message: `queue.limit = ${ql} fuera de 1..20.`,
        });
      }
      const qcs = toFiniteNumber(blk.coverSize);
      if (qcs !== null && (qcs < 24 || qcs > 72)) {
        push({
          severity: 'error',
          jsonPath: `${blkPath}.coverSize`,
          rule: 'limits.json -> blocks.queue.coverSize',
          message: `queue.coverSize = ${qcs} fuera de 24..72 dp.`,
        });
      }
      if (typeof blk.empty === 'string' && blk.empty.length > 80) {
        push({
          severity: 'error',
          jsonPath: `${blkPath}.empty`,
          rule: 'limits.json -> blocks.queue.emptyChars',
          message: `queue.empty supera 80 caracteres (${blk.empty.length}).`,
        });
      }
    }

    if (type === 'bottomBar') {
      const bh = toFiniteNumber(blk.height);
      if (bh !== null && (bh < 36 || bh > 160)) {
        push({
          severity: 'error',
          jsonPath: `${blkPath}.height`,
          rule: 'limits.json -> blocks.bottomBar.height',
          message: `bottomBar.height = ${bh} fuera de 36..160 dp.`,
        });
      }
      const bc = toFiniteNumber(blk.corner);
      if (bc !== null && (bc < 0 || bc > 80)) {
        push({
          severity: 'error',
          jsonPath: `${blkPath}.corner`,
          rule: 'limits.json -> blocks.bottomBar.corner',
          message: `bottomBar.corner = ${bc} fuera de 0..80 dp.`,
        });
      }
      const bg = toFiniteNumber(blk.gap);
      if (bg !== null && (bg < 0 || bg > 40)) {
        push({
          severity: 'error',
          jsonPath: `${blkPath}.gap`,
          rule: 'limits.json -> blocks.bottomBar.gap',
          message: `bottomBar.gap = ${bg} fuera de 0..40 dp.`,
        });
      }
    }

    if (blk.stroke !== undefined) {
      const s = toFiniteNumber(blk.stroke);
      if (s !== null && s > 0 && s < 0.5) {
        push({
          severity: 'error',
          jsonPath: `${blkPath}.stroke`,
          rule: `limits.json -> blocks.${type}.stroke`,
          message: `stroke = ${s} dp está entre 0 y 0.5 dp (mínimo visible 0.5 dp o 0 para desactivar).`,
        });
      }
    }

    if ((type === 'button' || type === 'box') && customSheetIds) {
      verifyCaller(blk, blkPath, customSheetIds, push);
    }

    if (CONTAINER_TYPES.has(type)) {
      if (depth >= limitsDoc.structure.maxGroupDepth) {
        push({
          severity: 'error',
          jsonPath: blkPath,
          rule: 'limits.json -> structure.maxGroupDepth',
          message: `Contenedor "${type}" en profundidad ${depth} (>= ${limitsDoc.structure.maxGroupDepth}); Android descartará este nivel.`,
        });
      }
      if (Array.isArray(blk.blocks)) {
        verifyBlockList(blk.blocks, `${blkPath}.blocks`, depth + 1, push, customSheetIds);
      }
    }
  });
}
