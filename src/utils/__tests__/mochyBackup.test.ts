import { describe, expect, it } from 'vitest';
import { PRESET_PROJECTS } from '../../data/presets';
import {
  BACKUP_FORMAT,
  BACKUP_FORMAT_VERSION,
  createBackupPayload,
  parseAndValidateBackup,
} from '../mochyBackup';

describe('mochyBackup (strict editor backup export & import)', () => {
  it('round-trips all official presets with intact checksum and fields', () => {
    const presets = [
      PRESET_PROJECTS.blankCanvas(),
      PRESET_PROJECTS.neonNight(),
      PRESET_PROJECTS.cyberHud(),
      PRESET_PROJECTS.retroCrt(),
      PRESET_PROJECTS.liquidGlass(),
    ];

    for (const preset of presets) {
      const { json, filename } = createBackupPayload(preset);
      expect(filename.endsWith('.mochystudio.json')).toBe(true);

      const res = parseAndValidateBackup(json, filename);
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.project.id).toBe(preset.id);
        expect(res.project.layers.length).toBe(preset.layers.length);
        expect(res.project.backgrounds.length).toBe(preset.backgrounds.length);
        expect(res.meta.layerCount).toBe(preset.layers.length);
      }
    }
  });

  it('rejects non-JSON file extensions', () => {
    const { json } = createBackupPayload(PRESET_PROJECTS.neonNight());
    const res = parseAndValidateBackup(json, 'skin.mochyymodule.zip');
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error).toMatch(/no compatible/i);
    }
  });

  it('rejects empty or truncated/corrupt JSON', () => {
    expect(parseAndValidateBackup('', 'backup.mochystudio.json').ok).toBe(false);
    expect(parseAndValidateBackup('{ "format": "broken', 'backup.mochystudio.json').ok).toBe(false);
    expect(parseAndValidateBackup('[1,2,3]', 'backup.mochystudio.json').ok).toBe(false);
  });

  it('detects and rejects a compiled Mochy manifest.json', () => {
    const manifest = JSON.stringify({
      id: 'my-skin',
      name: 'My Skin',
      version: '1.0.0',
      player: { blocks: [] },
    });
    const res = parseAndValidateBackup(manifest, 'manifest.json');
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error).toMatch(/manifest\.json/i);
    }
  });

  it('rejects tampered project payloads (checksum mismatch)', () => {
    const { envelope } = createBackupPayload(PRESET_PROJECTS.neonNight());
    const tampered = {
      ...envelope,
      project: { ...envelope.project, name: 'Hacked Skin' },
    };
    const res = parseAndValidateBackup(JSON.stringify(tampered), 'neon.mochystudio.json');
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error).toMatch(/integridad|dañado|modificado/i);
    }
  });

  it('rejects missing checksum or wrong formatVersion', () => {
    const { envelope } = createBackupPayload(PRESET_PROJECTS.blankCanvas());

    const noChecksum = { ...envelope } as Record<string, unknown>;
    delete noChecksum.checksum;
    expect(parseAndValidateBackup(JSON.stringify(noChecksum), 'a.mochystudio.json').ok).toBe(false);

    const futureVersion = { ...envelope, formatVersion: BACKUP_FORMAT_VERSION + 1 };
    const resFuture = parseAndValidateBackup(JSON.stringify(futureVersion), 'a.mochystudio.json');
    expect(resFuture.ok).toBe(false);
    if (!resFuture.ok) {
      expect(resFuture.error).toMatch(/más nueva/i);
    }

    const wrongFormat = { ...envelope, format: 'other-editor' };
    expect(parseAndValidateBackup(JSON.stringify(wrongFormat), 'a.mochystudio.json').ok).toBe(false);
  });

  it('rejects structurally corrupt project even if checksum matches', () => {
    const project = PRESET_PROJECTS.blankCanvas();
    const badProject = {
      ...project,
      layers: [{ ...project.layers[0], type: 'not-a-real-layer' }],
    };
    const { envelope } = createBackupPayload(badProject as unknown as typeof project);
    expect(envelope.format).toBe(BACKUP_FORMAT);

    const res = parseAndValidateBackup(JSON.stringify(envelope), 'bad.mochystudio.json');
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error).toMatch(/no compatible/i);
    }
  });

  it('rejects payloads containing prototype-pollution keys', () => {
    const raw = `{"format":"${BACKUP_FORMAT}","formatVersion":1,"checksum":"x","project":{"__proto__":{"polluted":true}}}`;
    const res = parseAndValidateBackup(raw, 'evil.mochystudio.json');
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error).toMatch(/no seguras/i);
    }
  });
});
