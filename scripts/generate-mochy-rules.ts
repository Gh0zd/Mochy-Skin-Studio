import fs from 'node:fs';
import path from 'node:path';
import {
  limitsDoc,
  allowedActionsDoc,
  allowedSheetsDoc,
  safeRoutesDoc,
  safeSettingsDoc,
} from '../src/data/mochyRulesData';

const outDir = path.resolve('mochy-rules/machine-readable');
fs.mkdirSync(outDir, { recursive: true });

const files: Record<string, unknown> = {
  'limits.json': limitsDoc,
  'allowed-actions.json': allowedActionsDoc,
  'allowed-sheets.json': allowedSheetsDoc,
  'safe-routes.json': safeRoutesDoc,
  'safe-settings.json': safeSettingsDoc,
};

for (const [name, data] of Object.entries(files)) {
  fs.writeFileSync(path.join(outDir, name), JSON.stringify(data, null, 2) + '\n', 'utf8');
  console.log(`Generated mochy-rules/machine-readable/${name}`);
}
