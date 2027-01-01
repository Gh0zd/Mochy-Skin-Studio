import fs from 'node:fs';
import path from 'node:path';

const rulesDir = path.resolve('mochy-rules/machine-readable');
const limitesPath = path.resolve('mochy-modulos/LIMITES.md');

const requiredFiles = [
  'limits.json',
  'allowed-actions.json',
  'allowed-sheets.json',
  'safe-routes.json',
  'safe-settings.json',
];

const errors = [];
const assert = (cond, msg) => {
  if (!cond) errors.push(msg);
};

for (const f of requiredFiles) {
  assert(fs.existsSync(path.join(rulesDir, f)), `Falta archivo requerido: mochy-rules/machine-readable/${f}`);
}
assert(fs.existsSync(limitesPath), 'Falta mochy-modulos/LIMITES.md');

if (errors.length === 0) {
  const limits = JSON.parse(fs.readFileSync(path.join(rulesDir, 'limits.json'), 'utf8'));
  const actions = JSON.parse(fs.readFileSync(path.join(rulesDir, 'allowed-actions.json'), 'utf8'));
  const sheets = JSON.parse(fs.readFileSync(path.join(rulesDir, 'allowed-sheets.json'), 'utf8'));
  const routes = JSON.parse(fs.readFileSync(path.join(rulesDir, 'safe-routes.json'), 'utf8'));
  const settings = JSON.parse(fs.readFileSync(path.join(rulesDir, 'safe-settings.json'), 'utf8'));

  // Numeric checks against mochy-modulos/LIMITES.md
  assert(limits.structure?.maxBlocksPerList === 40, 'structure.maxBlocksPerList debe ser 40 (LIMITES.md)');
  assert(limits.structure?.maxGroupDepth === 4, 'structure.maxGroupDepth debe ser 4 (LIMITES.md)');
  assert(limits.structure?.maxBarTabs === 6, 'structure.maxBarTabs debe ser 6 (LIMITES.md)');
  assert(limits.structure?.maxSheets === 12, 'structure.maxSheets debe ser 12 (LIMITES.md)');
  assert(limits.structure?.maxActions === 12, 'structure.maxActions debe ser 12 (LIMITES.md)');

  // 07-hallazgos-parser-real.md checks
  assert(
    Array.isArray(limits.bar?.labels) &&
      limits.bar.labels.includes('never') &&
      limits.bar.labels.includes('selected') &&
      limits.bar.labels.includes('always') &&
      !limits.bar.labels.includes('none'),
    'bar.labels debe ser ["never","selected","always"] (sin "none")'
  );
  assert(
    Array.isArray(limits.bar?.indicator) && limits.bar.indicator.includes('glow'),
    'bar.indicator debe incluir "glow"'
  );
  assert(
    Array.isArray(limits.bar?.fieldsInParser) && limits.bar.fieldsInParser.includes('settingsInHeader'),
    'bar.fieldsInParser debe incluir "settingsInHeader"'
  );
  assert(
    limits.mini?.height?.min === 44 && limits.mini?.height?.max === 72 && limits.mini?.height?.default === 64,
    'mini.height debe ser 44..72 (default 64) según 07-hallazgos-parser-real.md'
  );
  assert(
    limits.mini?.side?.min === 8 && limits.mini?.side?.max === 40 && limits.mini?.side?.default === 24,
    'mini.side debe ser 8..40 (default 24) según 07-hallazgos-parser-real.md'
  );
  assert(
    Array.isArray(limits.zip?.unpackedExtensions) && limits.zip.unpackedExtensions.includes('eel'),
    'zip.unpackedExtensions debe incluir "eel"'
  );

  // Blocked routes sanity check
  const blockedRequired = [
    'youtube_login',
    'backup',
    'proxy_settings',
    'cipher_settings',
    'discord',
    'scrobble_service',
    'experimental_settings',
  ];
  for (const r of blockedRequired) {
    assert(
      Array.isArray(routes.sensitivePrefixes_BLOCKED) && routes.sensitivePrefixes_BLOCKED.includes(r),
      `safe-routes.json debe bloquear "${r}"`
    );
    assert(
      !(Array.isArray(routes.plainRoutes) && routes.plainRoutes.includes(r)),
      `safe-routes.json NO debe incluir la ruta sensible "${r}" en plainRoutes`
    );
  }

  assert(Object.keys(actions.kinds || {}).length > 0, 'allowed-actions.json no debe estar vacío');
  assert(Array.isArray(sheets.kinds?.native) && sheets.kinds.native.length > 0, 'allowed-sheets.json no debe estar vacío');
  assert(Array.isArray(settings.settings) && settings.settings.length > 0, 'safe-settings.json no debe estar vacío');
}

if (errors.length > 0) {
  console.error('❌ Validación de mochy-rules fallida:');
  for (const err of errors) console.error('  -', err);
  process.exit(1);
}

console.log('✅ mochy-rules/machine-readable/*.json validados correctamente contra LIMITES.md y 07-hallazgos-parser-real.md.');
