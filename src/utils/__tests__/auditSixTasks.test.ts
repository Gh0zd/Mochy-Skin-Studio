import { describe, expect, it } from 'vitest';
import { DEFAULT_FILTERS, LayerNode, LayerType } from '../../types/mochy';
import {
  DEFAULT_GLITCH_POPUP_BOOT_AGSL,
  DEFAULT_NEON_SCAN_BOOT_AGSL,
  DEFAULT_THEME_CONFIG,
  PRESET_PROJECTS,
} from '../../data/presets';
import JSZip from 'jszip';
import { compileMochyProject, validateAgslShader } from '../mochyCompiler';
import { importMochyZipBuffer } from '../mochyZipImporter';
import { auditExportFidelity } from '../exportFidelityAudit';
import { verifyManifestAgainstMochyDocs } from '../mochyDocVerifier';
import { sanitizeMochyManifest } from '../mochySanitizer';
import {
  getLayerInheritanceItems,
  getTemplatesForLayerType,
} from '../../data/layerStyleTemplates';

function makeLayer(type: LayerType, overrides: Partial<LayerNode> = {}): LayerNode {
  return {
    id: `test_${type}`,
    name: `Test ${type}`,
    type,
    visible: true,
    locked: false,
    x: 40,
    y: 200,
    width: type === 'cover' ? 220 : 180,
    height: type === 'cover' ? 220 : 48,
    rotate: 0,
    rotateX: 0,
    rotateY: 0,
    perspective: 800,
    scale: 1,
    opacity: 1,
    originX: 0.5,
    originY: 0.5,
    corner: 12,
    blendMode: 'source-over',
    when: '',
    part: '',
    animate: '',
    animateClock: 'time',
    enter: '',
    filters: { ...DEFAULT_FILTERS },
    props:
      type === 'button'
        ? { callerType: 'action', action: 'playPause', fillColor: 'chip', color: 'ink' }
        : type === 'text'
        ? { text: 'Hola Mochy', fontSize: 16 }
        : type === 'visualizer'
        ? { vizStyle: 'bars' }
        : type === 'progress'
        ? { barStyle: 'pill' }
        : type === 'volume'
        ? { barStyle: 'pill' }
        : type === 'lyrics'
        ? { lyricsStyle: 'flow' }
        : type === 'queue'
        ? { queueStyle: 'preview' }
        : type === 'shape'
        ? { shapeKind: 'rect', fillColor: '#33FFFFFF' }
        : type === 'path'
        ? { svgPathD: 'M0 0 L24 24', fillColor: '#FFFFFF' }
        : {},
    ...overrides,
  };
}

const TESTED_BLOCK_TYPES: LayerType[] = [
  'cover',
  'box',
  'button',
  'controls',
  'progress',
  'volume',
  'title',
  'artist',
  'album',
  'text',
  'time',
  'lyrics',
  'queue',
  'visualizer',
  'shape',
  'path',
  'blur',
  'bottomBar',
];

function collectAnimObjects(node: unknown, out: Record<string, unknown>[] = []): Record<string, unknown>[] {
  if (!node || typeof node !== 'object') return out;
  if (Array.isArray(node)) {
    for (const item of node) collectAnimObjects(item, out);
    return out;
  }
  const obj = node as Record<string, unknown>;
  if (obj.animate) {
    if (Array.isArray(obj.animate)) {
      for (const a of obj.animate) if (a && typeof a === 'object') out.push(a as Record<string, unknown>);
    } else if (typeof obj.animate === 'object') {
      out.push(obj.animate as Record<string, unknown>);
    }
  }
  if (Array.isArray(obj.blocks)) collectAnimObjects(obj.blocks, out);
  return out;
}

describe('Task 1: 3D tilt static pose across all block types', () => {
  for (const type of TESTED_BLOCK_TYPES) {
    it(`emits static 3D pose for "${type}" when rotateX/rotateY != 0 and never emits direct 3D fields`, async () => {
      const base = PRESET_PROJECTS.neonNight();
      const tiltedLayer = makeLayer(type, { rotateX: 15, rotateY: -20, perspective: 800 });
      const compiled = await compileMochyProject({
        ...base,
        layers: [tiltedLayer],
        mini: { ...base.mini!, enabled: false },
      });
      const manifest = JSON.parse(compiled.manifestJson);
      const player = manifest.player as Record<string, unknown>;
      const blocks = player.blocks as Record<string, unknown>[];
      const kfMap = (player.keyframes || {}) as Record<string, Record<string, Record<string, number>>>;

      expect(blocks.length).toBeGreaterThan(0);

      // Direct rotateX, rotateY, perspective must NEVER appear on a block
      const checkNoDirect3D = (b: unknown) => {
        if (!b || typeof b !== 'object') return;
        if (Array.isArray(b)) {
          b.forEach(checkNoDirect3D);
          return;
        }
        const rec = b as Record<string, unknown>;
        expect(rec.rotateX).toBeUndefined();
        expect(rec.rotateY).toBeUndefined();
        expect(rec.perspective).toBeUndefined();
        if (rec.blocks) checkNoDirect3D(rec.blocks);
      };
      checkNoDirect3D(blocks);

      const anims = collectAnimObjects(blocks);
      const perspAnim = anims.find(
        (a) => a.duration === 100 && a.repeat === 'once' && a.run === 'always' && a.keyframes
      );
      expect(perspAnim).toBeDefined();
      const resolvedKf =
        typeof perspAnim!.keyframes === 'string'
          ? kfMap[perspAnim!.keyframes]
          : (perspAnim!.keyframes as Record<string, Record<string, number>>);
      expect(resolvedKf['0%']).toEqual({ rotateX: 15, rotateY: -20 });
      expect(resolvedKf['100%']).toEqual({ rotateX: 15, rotateY: -20 });
    });

    it(`emits NO 3D pose for "${type}" when rotateX/rotateY == 0`, async () => {
      const base = PRESET_PROJECTS.neonNight();
      const flatLayer = makeLayer(type, { rotateX: 0, rotateY: 0 });
      const compiled = await compileMochyProject({
        ...base,
        layers: [flatLayer],
        mini: { ...base.mini!, enabled: false },
      });
      const manifest = JSON.parse(compiled.manifestJson);
      const kfMap = ((manifest.player?.keyframes || {}) as Record<string, unknown>);
      const perspKeys = Object.keys(kfMap).filter((k) => k.startsWith('persp_'));
      expect(perspKeys).toEqual([]);
    });
  }

  it('static raster past ±45° emits native 3D pose (homography only handles ±45°)', async () => {
    const base = PRESET_PROJECTS.neonNight();
    const tinyPng =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    const rasterLayer = makeLayer('raster', {
      rasterDataUrl: tinyPng,
      assetFilename: 'card.png',
      rotateX: 0,
      rotateY: 60,
    });
    const compiled = await compileMochyProject({
      ...base,
      layers: [rasterLayer],
      mini: { ...base.mini!, enabled: false },
    });
    const manifest = JSON.parse(compiled.manifestJson);
    const kfMap = (manifest.player?.keyframes || {}) as Record<string, Record<string, Record<string, number>>>;
    expect(kfMap.persp_rx0_ry60).toBeDefined();
    expect(kfMap.persp_rx0_ry60['0%']).toEqual({ rotateY: 60 });
  });

  it('warns with FIELD_NOT_EXPORTED instead of silently dropping static 3D on a button with 4 animate loops', async () => {
    const base = PRESET_PROJECTS.neonNight();
    const btn = makeLayer('button', {
      rotateX: 15,
      rotateY: -20,
      animate: 'breathe',
      animateLoops: [
        { preset: 'float' },
        { preset: 'sway' },
        { preset: 'pulse' },
      ],
    });
    const compiled = await compileMochyProject({
      ...base,
      layers: [btn],
      mini: { ...base.mini!, enabled: false },
    });
    const warning = compiled.issues.find(
      (i) => i.code === 'FIELD_NOT_EXPORTED' && i.field === 'rotateX/rotateY' && i.layerId === btn.id
    );
    expect(warning).toBeDefined();
  });
});

describe('Task 2: Export fidelity audit (FIELD_NOT_EXPORTED)', () => {
  it('flags non-default perspective on tilted non-raster layer as FIELD_NOT_EXPORTED', async () => {
    const base = PRESET_PROJECTS.neonNight();
    const cover = makeLayer('cover', { rotateX: 12, rotateY: -10, perspective: 450 });
    const compiled = await compileMochyProject({
      ...base,
      layers: [cover],
      mini: { ...base.mini!, enabled: false },
    });
    const perspWarn = compiled.issues.find(
      (i) => i.code === 'FIELD_NOT_EXPORTED' && i.field === 'perspective'
    );
    expect(perspWarn).toBeDefined();
  });

  it('runs round-trip fidelity audit cleanly on Neon Night preset without blocking errors', async () => {
    const preset = PRESET_PROJECTS.neonNight();
    const compiled = await compileMochyProject(preset);
    const errors = compiled.issues.filter((i) => i.severity === 'error');
    expect(errors).toEqual([]);
    const manifest = JSON.parse(compiled.manifestJson);
    const findings = auditExportFidelity(preset, manifest);
    expect(Array.isArray(findings)).toBe(true);
  });
});

describe('Task 3: Per-layer style templates & global inheritance', () => {
  it('provides templates for cover, lyrics, button, volume, title, artist, queue, box', () => {
    for (const t of ['cover', 'lyrics', 'button', 'volume', 'title', 'artist', 'queue', 'box'] as LayerType[]) {
      expect(getTemplatesForLayerType(t).length).toBeGreaterThanOrEqual(3);
    }
  });

  it('toggles global inheritance using only official Mochy tokens', () => {
    const preset = PRESET_PROJECTS.neonNight();
    const title = makeLayer('title', { props: { color: 'ink' } });
    const items = getLayerInheritanceItems(title, preset);
    const inkItem = items.find((i) => i.key === 'ink');
    expect(inkItem?.usingGlobal).toBe(true);
    const customPatch = inkItem!.applyCustom(title, preset);
    expect(customPatch.props?.color).toBe('#FFFFFF');
  });
});

describe('Task 4 & 5: Mini height/side and bar.settingsInHeader', () => {
  it('compiles and verifies mini.height (44-72) and mini.side (8-40) without errors', async () => {
    const preset = PRESET_PROJECTS.neonNight();
    const proj = {
      ...preset,
      mini: {
        ...(preset.mini!),
        enabled: true,
        height: 58,
        side: 16,
      },
      bar: {
        ...preset.bar,
        settingsInHeader: true,
      },
    };
    const compiled = await compileMochyProject(proj);
    const manifest = JSON.parse(compiled.manifestJson);
    expect(manifest.mini.height).toBe(58);
    expect(manifest.mini.side).toBe(16);
    expect(manifest.bar.settingsInHeader).toBe(true);

    const sanitized = sanitizeMochyManifest(manifest, proj);
    const miniErrors = sanitized.diagnostics.filter((d) => d.path.startsWith('mini') && d.severity === 'error');
    expect(miniErrors).toEqual([]);

    const docFindings = verifyManifestAgainstMochyDocs(manifest);
    const docMiniErrors = docFindings.filter((f) => f.jsonPath.startsWith('mini') && f.severity === 'error');
    expect(docMiniErrors).toEqual([]);
  });

  it('rejects out-of-range mini.height', () => {
    const manifest = {
      id: 'bad-mini',
      name: 'Bad Mini',
      version: '1.0.0',
      mini: {
        height: 120,
        blocks: [{ type: 'title' }],
      },
    };
    const findings = verifyManifestAgainstMochyDocs(manifest);
    expect(findings.some((f) => f.jsonPath === 'mini.height' && f.severity === 'error')).toBe(true);
  });
});

describe('Export fidelity parity for backgrounds, glass, and effects', () => {
  it('exports progressiveBlurRadius for progressive glass boxes and preserves glassTint on uniform glass', async () => {
    const preset = PRESET_PROJECTS.neonNight();
    const progBox = makeLayer('box', {
      id: 'prog-glass-box',
      name: 'Progressive Glass Box',
      part: 'progGlass',
      filters: {
        blur: 0,
        dropShadow: false,
        glassFrost: 10,
        progressiveBlur: 'topToBottom',
        progressiveBlurRadius: 48,
        glassRamp: 0.7,
        glassTint: '#3300AAFF',
      },
    });
    const tintedBox = makeLayer('box', {
      id: 'tinted-glass-box',
      name: 'Tinted Glass Box',
      part: 'tintedGlass',
      filters: {
        blur: 0,
        dropShadow: false,
        glassFrost: 18,
        progressiveBlur: 'none',
        progressiveBlurRadius: 0,
        glassTint: '#44FF00AA',
      },
    });
    const strokedGlassShape = makeLayer('shape', {
      id: 'stroked-glass-shape',
      name: 'Stroked Glass Shape',
      part: 'strokedGlass',
      props: { shapeKind: 'rect', fillColor: '#22FFFFFF', strokeWidth: 2, strokeColor: '#88FFFFFF' },
      filters: {
        blur: 0,
        dropShadow: false,
        glassFrost: 14,
        progressiveBlur: 'none',
        progressiveBlurRadius: 0,
      },
    });

    const proj = {
      ...preset,
      backgrounds: [
        { id: 'bg-0', type: 'blurredCover' as const, opacity: 0.3, animate: 'drift' as const },
        { id: 'bg-1', type: 'color' as const, color: '#44FF0088', opacity: 0.5, animate: 'pulse' as const },
      ],
      layers: [progBox, tintedBox, strokedGlassShape],
    };

    const compiled = await compileMochyProject(proj);
    const manifest = JSON.parse(compiled.manifestJson);

    const rootBlocks = manifest.player.blocks[0].blocks as Array<Record<string, unknown>>;
    const progOut = rootBlocks.find((b) => b.part === 'progglass');
    const tintedOut = rootBlocks.find((b) => b.part === 'tintedglass');
    const shapeOut = rootBlocks.find((b) => b.part === 'strokedglass');

    expect(progOut?.glass).toEqual({
      blur: 48,
      progressive: 'topToBottom',
      ramp: 0.7,
      tint: '#3300AAFF',
    });
    expect(tintedOut?.glass).toEqual({
      blur: 18,
      tint: '#44FF00AA',
    });
    expect(shapeOut?.type).toBe('box');
    expect(shapeOut?.glass).toBe(14);

    // Background layer 0 must not emit opacity or animate; layer 1 must emit both
    expect(manifest.player.background).toHaveLength(2);
    expect(manifest.player.background[0].opacity).toBeUndefined();
    expect(manifest.player.background[0].animate).toBeUndefined();
    expect(manifest.player.background[1].opacity).toBe(0.5);
    expect(manifest.player.background[1].animate).toEqual({ type: 'pulse', speed: 1 });
  });
});

describe('Standalone startup & tab transitions (theme.motion, theme.press, theme.startup)', () => {
  it('validates DEFAULT_GLITCH_POPUP_BOOT_AGSL and DEFAULT_NEON_SCAN_BOOT_AGSL with zero errors', () => {
    const glitchIssues = validateAgslShader(DEFAULT_GLITCH_POPUP_BOOT_AGSL, 'shaders/boot.agsl', {
      requiresContentShader: false,
    });
    const neonIssues = validateAgslShader(DEFAULT_NEON_SCAN_BOOT_AGSL, 'shaders/boot.agsl', {
      requiresContentShader: false,
    });
    expect(glitchIssues.filter((i) => i.severity === 'error')).toEqual([]);
    expect(neonIssues.filter((i) => i.severity === 'error')).toEqual([]);
  });

  it('compiles and round-trips standalone motion, press, and startup without enabling full RetroCRT theme chrome', async () => {
    const preset = PRESET_PROJECTS.neonNight();
    const project = {
      ...preset,
      theme: {
        ...DEFAULT_THEME_CONFIG(),
        enabled: false,
        motion: 'glitch' as const,
        motionFps: 12,
        motionWhen: 'fx_motion',
        press: 'flicker' as const,
        pressWhen: 'fx_press',
        startup: {
          enabled: true,
          when: 'boot_screen',
          power: 1100,
          typeSpeed: 22,
          hold: 700,
          cursor: true,
          lines: ['capri@player: ~ // tty1', '> MUSIC.SYS CORRUPTED :)'],
          shaderFile: 'shaders/boot.agsl',
          shaderCode: DEFAULT_GLITCH_POPUP_BOOT_AGSL,
        },
      },
    };

    const compiled = await compileMochyProject(project);
    const errors = compiled.issues.filter((i) => i.severity === 'error');
    expect(errors).toEqual([]);

    const manifest = JSON.parse(compiled.manifestJson);
    expect(manifest.theme.corners).toBeUndefined();
    expect(manifest.theme.colors).toBeUndefined();
    expect(manifest.theme.motion).toEqual({ style: 'glitch', fps: 12, when: 'fx_motion' });
    expect(manifest.theme.press).toEqual({ style: 'flicker', when: 'fx_press' });
    expect(manifest.theme.startup.shader).toBe('shaders/boot.agsl');
    expect(verifyManifestAgainstMochyDocs(manifest).filter((f) => f.severity === 'error')).toEqual([]);

    const zip = new JSZip();
    zip.file('manifest.json', compiled.manifestJson);
    for (const asset of compiled.assets) {
      zip.file(asset.path, asset.data);
    }
    const buf = await zip.generateAsync({ type: 'arraybuffer' });
    const reimported = await importMochyZipBuffer(buf);
    expect(reimported.theme?.enabled).toBe(false);
    expect(reimported.theme?.motion).toBe('glitch');
    expect(reimported.theme?.motionFps).toBe(12);
    expect(reimported.theme?.motionWhen).toBe('fx_motion');
    expect(reimported.theme?.press).toBe('flicker');
    expect(reimported.theme?.pressWhen).toBe('fx_press');
    expect(reimported.theme?.startup?.enabled).toBe(true);
    expect(reimported.theme?.startup?.when).toBe('boot_screen');
    expect(reimported.theme?.startup?.lines).toEqual(['capri@player: ~ // tty1', '> MUSIC.SYS CORRUPTED :)']);
  });

  it('compiles and round-trips theme.screen[0].when toggle for screen effects', async () => {
    const project = PRESET_PROJECTS.retroCrt();
    expect(project.theme?.screenWhen).toBe('fx_screen');
    expect(project.settings.some((s) => s.key === 'fx_screen' && s.type === 'toggle')).toBe(true);

    const compiled = await compileMochyProject(project);
    const manifest = JSON.parse(compiled.manifestJson);
    expect(manifest.theme.screen).toEqual([{ shader: 'shaders/crt_screen.agsl', when: 'fx_screen' }]);
    expect(verifyManifestAgainstMochyDocs(manifest).filter((f) => f.severity === 'error')).toEqual([]);

    const zip = new JSZip();
    zip.file('manifest.json', compiled.manifestJson);
    for (const asset of compiled.assets) {
      zip.file(asset.path, asset.data);
    }
    const buf = await zip.generateAsync({ type: 'arraybuffer' });
    const reimported = await importMochyZipBuffer(buf);
    expect(reimported.theme?.screenWhen).toBe('fx_screen');
  });
});

