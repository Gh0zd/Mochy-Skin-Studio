import { describe, expect, it } from 'vitest';
import {
  compileMochyProject,
  exportMochyZip,
  getMenuFieldsForLayout,
  resolveBarTabDestinationKey,
  UNPACKABLE_ZIP_EXTENSIONS,
  validateAgslShader,
  validateCompiledManifestObject,
} from '../mochyCompiler';
import { applyDocFix, verifyManifestAgainstMochyDocs } from '../mochyDocVerifier';
import { processUploadedMediaFile } from '../imageAssetPipeline';
import {
  analyzeEditorLayers,
  computeLayerOwnExtraContainers,
  doesButtonNeedBoxChromeWrapper,
  sanitizeMochyManifest,
} from '../mochySanitizer';
import fs from 'node:fs';
import path from 'node:path';
import JSZip from 'jszip';
import {
  COMMUNITY_AGSL_PRESETS,
  DEFAULT_MOONRISE_BOOT_AGSL,
  DEFAULT_THEME_CONFIG,
  GLASS_PRESETS,
  PRISM_RAINBOW_COLORS,
  LYRICS_AGSL_PRESETS,
  PRESET_PROJECTS,
  createBaseLayer,
  migrateLegacyMiniPlayer,
} from '../../data/presets';
import { importMochyZipBuffer } from '../mochyZipImporter';
import {
  buildCoverMediaLayerPatch,
  buildCoverMediaSettingDef,
  getCoverMediaModeFromProps,
} from '../coverMediaSetting';
import {
  getLayerAnimationCapabilities,
  getLayerAppearanceCapabilities,
} from '../blockControllerCapabilities';
import { DEFAULT_FILTERS, LayerGroup, LayerNode, MOCHY_LIMITS } from '../../types/mochy';

describe('Mochy Skin Studio Compiler & Sanitizer (1:1 Android compliance)', () => {
  it('compiles Neon Night preset with 0 errors and valid 1:1 Android structure', async () => {
    const project = PRESET_PROJECTS.neonNight();
    const compiled = await compileMochyProject(project);

    const errors = compiled.issues.filter((i) => i.severity === 'error');
    expect(errors).toEqual([]);

    const manifest = compiled.manifest as Record<string, any>;
    expect(manifest.id).toBe('neon-night-studio');
    expect(manifest.look?.accentColor).toBe('#FF5FD2');

    // A1: Root player.blocks has single stack with align 'center' and height <= 800
    expect(Array.isArray(manifest.player?.blocks)).toBe(true);
    expect(manifest.player.blocks).toHaveLength(1);
    const rootStack = manifest.player.blocks[0];
    expect(rootStack.type).toBe('stack');
    expect(rootStack.align).toBe('center');
    expect(rootStack.height).toBeLessThanOrEqual(800);
    expect(rootStack.padding).toBeUndefined();
    expect(rootStack.width).toBeUndefined();

    // No topStart or stack padding anywhere, and root child offsets stay within [-400, 400]
    for (const blk of rootStack.blocks || []) {
      if (blk.x !== undefined) {
        expect(Math.abs(blk.x)).toBeLessThanOrEqual(MOCHY_LIMITS.MAX_ROOT_OFFSET);
      }
      if (blk.y !== undefined) {
        expect(Math.abs(blk.y)).toBeLessThanOrEqual(MOCHY_LIMITS.MAX_ROOT_OFFSET);
      }
      expect(blk.align).not.toBe('topStart');
      if (blk.type === 'box' && Array.isArray(blk.blocks) && blk.blocks.length === 1) {
        const inner = blk.blocks[0];
        if (
          ['title', 'artist', 'album', 'text', 'time', 'progress', 'volume', 'visualizer', 'controls', 'lyrics', 'queue'].includes(
            inner.type
          )
        ) {
          expect(typeof blk.width).toBe('number');
          expect(blk.padding).toBe(0);
          expect(blk.gap).toBe(0);
          expect(inner.x).toBeUndefined();
          expect(inner.y).toBeUndefined();
        }
      }
    }

    // A2: Root mini exported, no legacy player.miniPlayer
    expect(manifest.player?.miniPlayer).toBeUndefined();
    expect(manifest.mini).toBeDefined();
    expect(Array.isArray(manifest.mini.blocks)).toBe(true);
    expect(manifest.mini.blocks.length).toBeGreaterThan(0);

    // String-only menu[].accent
    if (Array.isArray(manifest.player?.menu)) {
      for (const item of manifest.player.menu) {
        if (item.accent !== undefined) {
          expect(typeof item.accent).toBe('string');
        }
      }
    }

    // Passes strict post-manifest validation cleanly
    const postIssues = validateCompiledManifestObject(manifest, project);
    expect(postIssues.filter((i) => i.severity === 'error')).toEqual([]);
  });

  it('blocks export with OFFSET_OUT_OF_RANGE when a root layer exceeds ±400 dp from center', async () => {
    const project = PRESET_PROJECTS.blankCanvas();
    project.designWidth = 1400; // Center is at x=700
    project.layers = [
      createBaseLayer({
        id: 'far-layer',
        name: 'Capa Lejana',
        type: 'text',
        x: 10, // Center x=50 => offsetX = -650 (|offsetX| > 400)
        y: 350,
        width: 80,
        height: 40,
        props: { text: 'Edge' },
      }),
    ];

    const compiled = await compileMochyProject(project);
    const offsetErrors = compiled.issues.filter(
      (i) => i.severity === 'error' && (i.code === 'OFFSET_OUT_OF_RANGE' || i.code === 'NUMBER_OUT_OF_RANGE')
    );
    expect(offsetErrors.length).toBeGreaterThan(0);

    await expect(exportMochyZip(project)).rejects.toThrow();
  });

  it('rejects container nesting reaching depth >= 4 (0-indexed)', async () => {
    const project = PRESET_PROJECTS.blankCanvas();
    const groups: LayerGroup[] = [
      { id: 'g1', name: 'Row 1', visible: true, locked: false, layoutMode: 'row' },
      { id: 'g2', name: 'Col 2', visible: true, locked: false, layoutMode: 'column', parentGroupId: 'g1' },
      { id: 'g3', name: 'Stack 3', visible: true, locked: false, layoutMode: 'stack', parentGroupId: 'g2' },
    ];
    project.groups = groups;
    // Root stack is level 0 -> g1 is level 1 -> g2 is level 2 -> g3 is level 3 -> box child is level 4 (>= 4!)
    project.layers = [
      createBaseLayer({
        id: 'deep-box',
        name: 'Caja Nivel 4',
        type: 'box',
        parentGroupId: 'g3',
        x: 50,
        y: 300,
        width: 200,
        height: 100,
        props: { fillColor: '#22FFFFFF' },
      }),
    ];

    const compiled = await compileMochyProject(project);
    const depthErrors = compiled.issues.filter(
      (i) => i.severity === 'error' && (i.code === 'DEPTH_EXCEEDED' || i.code === 'MAX_CONTAINER_DEPTH')
    );
    expect(depthErrors.length).toBeGreaterThan(0);
  });

  it('rejects block lists exceeding 40 visible blocks', async () => {
    const project = PRESET_PROJECTS.blankCanvas();
    project.layers = Array.from({ length: 41 }, (_, idx) =>
      createBaseLayer({
        id: `blk-${idx}`,
        name: `Bloque ${idx + 1}`,
        type: 'text',
        x: 100,
        y: 380,
        width: 190,
        height: 24,
        props: { text: `Item ${idx + 1}` },
      })
    );

    const compiled = await compileMochyProject(project);
    const countErrors = compiled.issues.filter(
      (i) => i.severity === 'error' && (i.code === 'OVER_40_BLOCKS' || i.code === 'TOO_MANY_BLOCKS')
    );
    expect(countErrors.length).toBeGreaterThan(0);
  });

  it('rejects blocked routes, non-HTTPS/private link URLs, and 8-digit look.accentColor without silent rewriting', async () => {
    const project = PRESET_PROJECTS.blankCanvas();
    project.look.accentColor = '#AAFF5FD2'; // Invalid 8-digit ARGB for look.accentColor
    project.layers = [
      createBaseLayer({
        id: 'btn-bad-route',
        name: 'Ruta Bloqueada',
        type: 'button',
        x: 100,
        y: 300,
        width: 48,
        height: 48,
        props: { callerType: 'route', route: 'youtube_login' },
      }),
      createBaseLayer({
        id: 'btn-bad-link',
        name: 'Enlace Inseguro',
        type: 'button',
        x: 180,
        y: 300,
        width: 48,
        height: 48,
        props: { callerType: 'link', link: 'http://127.0.0.1/test' },
      }),
    ];

    const compiled = await compileMochyProject(project);
    const errorCodes = new Set(
      compiled.issues.filter((i) => i.severity === 'error').map((i) => i.code)
    );

    expect(errorCodes.has('INVALID_LOOK_VALUE') || errorCodes.has('INVALID_LOOK_ACCENT_HEX6')).toBe(true);
    expect(errorCodes.has('BLOCKED_OR_INVALID_ROUTE')).toBe(true);
    expect(errorCodes.has('UNSAFE_OR_INVALID_LINK')).toBe(true);
  });

  it('rejects >8 MB images with IMAGE_OVER_8MB and blocks invalid AGSL shaders', async () => {
    const project = PRESET_PROJECTS.blankCanvas();
    // ~9 MB base64 PNG payload
    const largeRaw = new Uint8Array(8.5 * 1024 * 1024);
    largeRaw[0] = 0x89;
    largeRaw[1] = 0x50;
    largeRaw[2] = 0x4e;
    largeRaw[3] = 0x47;
    let bin = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < largeRaw.length; i += chunkSize) {
      bin += String.fromCharCode(...largeRaw.subarray(i, i + chunkSize));
    }
    const hugePngDataUrl = `data:image/png;base64,${btoa(bin)}`;

    project.layers = [
      createBaseLayer({
        id: 'huge-img',
        name: 'Imagen Pesada',
        type: 'raster',
        x: 45,
        y: 250,
        width: 300,
        height: 300,
        rasterDataUrl: hugePngDataUrl,
        assetFilename: 'huge.png',
      }),
    ];

    const compiled = await compileMochyProject(project);
    expect(compiled.issues.some((i) => i.severity === 'error' && i.code === 'IMAGE_OVER_8MB')).toBe(true);

    const badShaderIssues = validateAgslShader(
      `#include <foo>\nuniform float2 size;\nhalf4 main(float2 p) { while (true) {} return half4(1.0); }`,
      'shaders/bad.agsl'
    );
    const shaderCodes = new Set(badShaderIssues.filter((i) => i.severity === 'error').map((i) => i.code));
    expect(shaderCodes.has('SHADER_WHILE_FORBIDDEN')).toBe(true);
    expect(shaderCodes.has('SHADER_DIRECTIVE_FORBIDDEN')).toBe(true);
  });

  it('migrates legacy player.miniPlayer into root mini.blocks with warnings', () => {
    const base = PRESET_PROJECTS.blankCanvas();
    const legacyProject = {
      ...base,
      designHeight: 844,
      mini: undefined,
      miniPlayer: {
        enabled: true,
        style: 'capsule' as const,
        height: 58,
        corner: 28,
        sideMargin: 12,
        glass: true,
        fill: '#CC14161D',
        borderColor: '#2EFFFFFF',
        showArtwork: true,
        coverCorner: 18,
        showProgress: true,
        showNext: true,
        showLike: true,
      },
    };

    const migrated = migrateLegacyMiniPlayer(legacyProject);
    expect(migrated.miniPlayer).toBeUndefined();
    expect(migrated.designHeight).toBe(800);
    expect(migrated.mini?.enabled).toBe(true);
    expect(migrated.mini?.layers.some((l) => l.props.action === 'like')).toBe(true);
    expect(migrated.mini?.layers.some((l) => l.props.action === 'next')).toBe(true);
    expect((migrated.legacyMiniMigrationWarnings || []).length).toBeGreaterThan(0);
  });

  it('rejects PWA keys, topStart stack align, array padding, surface blocks, and boolean menu.accent', () => {
    const badManifest: Record<string, unknown> = {
      id: 'bad-manifest',
      name: 'Bad Manifest',
      version: '1.0.0',
      start_url: '/',
      icons: [],
      player: {
        menu: [{ title: 'Test', action: 'like', accent: true }],
        blocks: [
          {
            type: 'stack',
            align: 'topStart',
            padding: [10, 20, 0, 0],
            width: 390,
            height: 900,
            blocks: [{ type: 'surface', text: 'invalid' }],
          },
        ],
      },
    };

    const { diagnostics } = sanitizeMochyManifest(badManifest);
    const codes = new Set(diagnostics.filter((d) => d.severity === 'error').map((d) => d.code));

    expect(codes.has('FORBIDDEN_PWA_KEY')).toBe(true);
    expect(codes.has('INVALID_MENU_ACCENT_TYPE')).toBe(true);
    expect(codes.has('INVALID_STACK_ALIGN')).toBe(true);
    expect(codes.has('PADDING_ARRAY_UNSUPPORTED') || codes.has('STACK_PADDING_UNSUPPORTED')).toBe(true);
    expect(codes.has('STACK_WIDTH_UNSUPPORTED')).toBe(true);
    expect(codes.has('SIGNED_SURFACE_BLOCK')).toBe(true);
  });

  it('T1: wraps free-positioned widthless blocks in box(width, padding:0, gap:0) while keeping flow children unwrapped', async () => {
    const project = PRESET_PROJECTS.blankCanvas();
    const rowGroup: LayerGroup = {
      id: 'g-row',
      name: 'Fila flujo',
      visible: true,
      locked: false,
      layoutMode: 'row',
    };
    const stackGroup: LayerGroup = {
      id: 'g-stack',
      name: 'Pila libre',
      visible: true,
      locked: false,
      layoutMode: 'stack',
    };
    project.groups = [rowGroup, stackGroup];
    project.layers = [
      createBaseLayer({
        id: 'free-title',
        name: 'Título libre',
        type: 'title',
        x: 32,
        y: 220,
        width: 310,
        height: 36,
      }),
      createBaseLayer({
        id: 'stack-prog',
        name: 'Progreso en stack',
        type: 'progress',
        parentGroupId: 'g-stack',
        x: 40,
        y: 380,
        width: 280,
        height: 28,
      }),
      createBaseLayer({
        id: 'row-artist',
        name: 'Artista en row',
        type: 'artist',
        parentGroupId: 'g-row',
        x: 20,
        y: 120,
        width: 200,
        height: 28,
      }),
    ];
    project.lyricsPage = {
      ...(project.lyricsPage || {
        background: [],
        dim: 0,
        padding: 0,
        align: 'center' as const,
        scroll: false,
      }),
      enabled: true,
      layers: [
        createBaseLayer({
          id: 'lp-text',
          name: 'Cabecera letras',
          type: 'text',
          x: 45,
          y: 80,
          width: 300,
          height: 30,
          props: { text: '{title}' },
        }),
      ],
      groups: [],
    };
    project.mini = {
      ...(project.mini || {
        align: 'center' as const,
        padding: 8,
        scale: 1,
        background: [],
      }),
      enabled: true,
      layers: [
        createBaseLayer({
          id: 'mini-title',
          name: 'Mini Título',
          type: 'title',
          x: 0,
          y: 0,
          width: 180,
          height: 24,
        }),
      ],
    };

    const compiled = await compileMochyProject(project);
    expect(compiled.issues.filter((i) => i.severity === 'error')).toEqual([]);

    const manifest = compiled.manifest as Record<string, any>;
    const rootStack = manifest.player.blocks[0];
    const titleWrapper = rootStack.blocks[0];
    expect(titleWrapper.type).toBe('box');
    expect(titleWrapper.width).toBe(310);
    expect(titleWrapper.padding).toBe(0);
    expect(titleWrapper.gap).toBe(0);
    expect(typeof titleWrapper.x).toBe('number');
    expect(typeof titleWrapper.y).toBe('number');
    expect(titleWrapper.blocks).toHaveLength(1);
    expect(titleWrapper.blocks[0].type).toBe('title');
    expect(titleWrapper.blocks[0].x).toBeUndefined();
    expect(titleWrapper.blocks[0].y).toBeUndefined();

    const rowOut = rootStack.blocks.find((b: Record<string, any>) => b.type === 'row');
    expect(rowOut).toBeDefined();
    expect(rowOut.blocks[0].type).toBe('artist');

    const stackOut = rootStack.blocks.find((b: Record<string, any>) => b.type === 'stack');
    expect(stackOut).toBeDefined();
    expect(stackOut.blocks[0].type).toBe('box');
    expect(stackOut.blocks[0].width).toBe(280);
    expect(stackOut.blocks[0].blocks[0].type).toBe('progress');

    const lpStack = manifest.player.lyricsPage.blocks[0];
    expect(lpStack.blocks[0].type).toBe('box');
    expect(lpStack.blocks[0].width).toBe(300);
    expect(lpStack.blocks[0].blocks[0].type).toBe('text');

    expect(manifest.mini.blocks[0].type).toBe('title');
  });

  it('T2: warns PAGE_NOT_EXPORTED when subpage has layers while disabled, and exports image assets when enabled', async () => {
    const project = PRESET_PROJECTS.blankCanvas();
    const tinyPng =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

    project.lyricsPage = {
      ...(project.lyricsPage || {
        background: [],
        dim: 0,
        padding: 0,
        align: 'center' as const,
        scroll: false,
      }),
      enabled: false,
      layers: [
        createBaseLayer({
          id: 'lp-img-disabled',
          name: 'Imagen oculta',
          type: 'raster',
          x: 95,
          y: 250,
          width: 200,
          height: 200,
          rasterDataUrl: tinyPng,
          assetFilename: 'lp_hidden.png',
        }),
      ],
      groups: [],
    };
    project.queuePage = {
      ...(project.queuePage || {
        background: [],
        dim: 0,
        padding: 0,
        align: 'center' as const,
        scroll: false,
      }),
      enabled: true,
      layers: [
        createBaseLayer({
          id: 'qp-img-enabled',
          name: 'Logo cola',
          type: 'raster',
          x: 95,
          y: 200,
          width: 200,
          height: 150,
          rasterDataUrl: tinyPng,
          assetFilename: 'qp_logo.png',
        }),
      ],
      groups: [],
    };

    const compiled = await compileMochyProject(project);
    expect(compiled.issues.some((i) => i.code === 'PAGE_NOT_EXPORTED' && i.severity === 'warning')).toBe(true);

    const manifest = compiled.manifest as Record<string, any>;
    expect(manifest.player?.lyricsPage).toBeUndefined();
    expect(manifest.player?.queuePage).toBeDefined();
    const qpStack = manifest.player.queuePage.blocks[0];
    expect(qpStack.blocks[0].type).toBe('image');
    expect(qpStack.blocks[0].image).toContain('qp_logo.png');
    expect(compiled.assets.some((a) => a.path.includes('qp_logo.png'))).toBe(true);
  });

  it('T3: blocks disallowed blocks, menu/header, and page-opening callers inside lyricsPage and queuePage', async () => {
    const project = PRESET_PROJECTS.blankCanvas();
    const lpLayers = [
      createBaseLayer({
        id: 'lp-bad-cover',
        name: 'Portada prohibida',
        type: 'cover',
        x: 95,
        y: 200,
        width: 200,
        height: 200,
      }),
      createBaseLayer({
        id: 'lp-bad-caller',
        name: 'Botón abre hoja',
        type: 'button',
        x: 170,
        y: 450,
        width: 48,
        height: 48,
        props: { callerType: 'openSheet', openSheet: 'sheet-1' },
      }),
    ];
    project.lyricsPage = {
      ...(project.lyricsPage || {
        background: [],
        dim: 0,
        padding: 0,
        align: 'center' as const,
        scroll: false,
      }),
      enabled: true,
      layers: lpLayers,
      groups: [],
    };

    const editorDiag = analyzeEditorLayers(project, lpLayers, [], 'lyricsPage');
    expect(
      (editorDiag.layerDiagnostics['lp-bad-cover'] || []).some(
        (d) =>
          d.code === 'VIEW_INCOMPATIBLE_BLOCK' &&
          d.severity === 'error' &&
          d.path.startsWith('player.lyricsPage.')
      )
    ).toBe(true);

    const badSubpageManifest: Record<string, unknown> = {
      id: 'bad-subpage',
      name: 'Bad Subpage',
      version: '1.0.0',
      player: {
        lyricsPage: {
          menu: [{ title: 'Item', action: 'like' }],
          header: true,
          blocks: [
            {
              type: 'stack',
              align: 'center',
              blocks: [
                { type: 'button', page: 'queue' },
                { type: 'button', sheet: 'page:queue' },
                { type: 'cover', width: 120, height: 120 },
              ],
            },
          ],
        },
        queuePage: {
          menuStyle: { blur: 10 },
          menuButton: { size: 32 },
          blocks: [
            {
              type: 'stack',
              align: 'center',
              blocks: [{ type: 'button', sheetPage: 'lyrics' }, { type: 'lyrics' }],
            },
          ],
        },
      },
    };

    const { diagnostics } = sanitizeMochyManifest(badSubpageManifest);
    const errors = diagnostics.filter((d) => d.severity === 'error');
    expect(
      errors.some((d) => d.path === 'player.lyricsPage' && d.code === 'LYRICS_PAGE_FORBIDDEN_FIELDS')
    ).toBe(true);
    expect(
      errors.some((d) => d.path === 'player.queuePage' && d.code === 'QUEUE_PAGE_FORBIDDEN_FIELDS')
    ).toBe(true);
    expect(
      errors.some((d) => d.code === 'DISALLOWED_CALLER_CONTEXT' && d.path.startsWith('player.lyricsPage.'))
    ).toBe(true);
    expect(
      errors.some((d) => d.code === 'DISALLOWED_PAGE_IN_SUBPAGE' && d.path.startsWith('player.lyricsPage.'))
    ).toBe(true);
    expect(
      errors.some((d) => d.code === 'DISALLOWED_CALLER_CONTEXT' && d.path.startsWith('player.queuePage.'))
    ).toBe(true);
  });

  it('T4: counts implicit T1/chrome wrapper boxes when validating final Android depth >= 4', async () => {
    const project = PRESET_PROJECTS.blankCanvas();
    const groups: LayerGroup[] = [
      { id: 'g1', name: 'Row 1', visible: true, locked: false, layoutMode: 'row' },
      { id: 'g2', name: 'Col 2', visible: true, locked: false, layoutMode: 'column', parentGroupId: 'g1' },
      { id: 'g3', name: 'Stack 3', visible: true, locked: false, layoutMode: 'stack', parentGroupId: 'g2' },
    ];
    project.groups = groups;
    // Root stack(0) -> row(1) -> column(2) -> stack(3) -> T1 box wrapper(4!) -> title(5)
    project.layers = [
      createBaseLayer({
        id: 'deep-title',
        name: 'Título Nivel 4 por wrapper',
        type: 'title',
        parentGroupId: 'g3',
        x: 50,
        y: 300,
        width: 240,
        height: 36,
      }),
    ];

    const analysis = analyzeEditorLayers(project, project.layers, project.groups, 'player');
    expect(
      (analysis.layerDiagnostics['deep-title'] || []).some(
        (d) => d.severity === 'error' && (d.code === 'MAX_CONTAINER_DEPTH' || d.code === 'DEPTH_EXCEEDED')
      )
    ).toBe(true);

    const compiled = await compileMochyProject(project);
    expect(
      compiled.issues.some(
        (i) => i.severity === 'error' && (i.code === 'DEPTH_EXCEEDED' || i.code === 'MAX_CONTAINER_DEPTH')
      )
    ).toBe(true);
  });

  it('T6: accepts scale=0 and stroke=0, while rejecting fractional stroke between 0 and 0.5 dp', () => {
    const project = PRESET_PROJECTS.blankCanvas();
    project.layers = [
      createBaseLayer({
        id: 'valid-zero',
        name: 'Caja válida 0',
        type: 'box',
        x: 60,
        y: 250,
        width: 240,
        height: 120,
        scale: 0,
        props: { strokeWidth: 0, fillColor: '#22FFFFFF' },
      }),
      createBaseLayer({
        id: 'bad-stroke',
        name: 'Caja borde inválido',
        type: 'box',
        x: 60,
        y: 400,
        width: 240,
        height: 120,
        props: { strokeWidth: 0.2, fillColor: '#22FFFFFF' },
      }),
    ];

    const analysis = analyzeEditorLayers(project, project.layers, [], 'player');
    expect(analysis.layerDiagnostics['valid-zero'] || []).toEqual([]);
    expect(
      (analysis.layerDiagnostics['bad-stroke'] || []).some(
        (d) => d.severity === 'error' && d.code === 'CLAMP_STROKE'
      )
    ).toBe(true);
  });

  it('M1/M2: filters menuStyle fields per layout and omits Auto (undefined) corner/size/fill & default dim=0.72', async () => {
    expect(getMenuFieldsForLayout('stack').has('labelFill')).toBe(true);
    expect(getMenuFieldsForLayout('stack').has('size')).toBe(true);
    expect(getMenuFieldsForLayout('stack').has('columns')).toBe(false);

    expect(getMenuFieldsForLayout('pill').has('labelFill')).toBe(false);
    expect(getMenuFieldsForLayout('pill').has('gap')).toBe(true);

    expect(getMenuFieldsForLayout('card').has('size')).toBe(false);
    expect(getMenuFieldsForLayout('card').has('gap')).toBe(false);
    expect(getMenuFieldsForLayout('card').has('labelFill')).toBe(false);

    expect(getMenuFieldsForLayout('grid').has('columns')).toBe(true);
    expect(getMenuFieldsForLayout('grid').has('size')).toBe(false);

    const project = PRESET_PROJECTS.blankCanvas();
    project.includeMenus = true;
    project.menuItems = [{ id: 'm1', title: 'Test', callerType: 'action', action: 'like' }];
    project.menuStyle = {
      layout: 'card',
      columns: 3,
      size: 46,
      gap: 14,
      labelFill: '#FF0000',
      fill: undefined,
      corner: undefined,
      dim: 0.72,
      backdropBlur: 0,
      glass: 24,
      activeFill: '#2680EB',
      ink: '#FFFFFF',
      labelColor: '#FFFFFF',
      stroke: 0,
      strokeColor: '#FFFFFF',
      atBottom: false,
      showDefaults: true,
    };

    const compiled = await compileMochyProject(project);
    const ms = (compiled.manifest as Record<string, any>).player?.menuStyle;
    expect(ms).toBeDefined();
    expect(ms.layout).toBe('card');
    expect(ms.columns).toBeUndefined();
    expect(ms.size).toBeUndefined();
    expect(ms.gap).toBeUndefined();
    expect(ms.labelFill).toBeUndefined();
    expect(ms.fill).toBeUndefined();
    expect(ms.corner).toBeUndefined();
    expect(ms.dim).toBeUndefined();
  });

  it('M3/H8: validates AGSL uniform shader content strictly with line numbers and keeps glass uniforms in 0-40 dp', () => {
    const coverBad = validateAgslShader(
      'uniform shader content;\nuniform float2 size;\nhalf4 main(float2 p) { return content.eval(p); }',
      'shaders/cover.agsl',
      { requiresContentShader: false }
    );
    const unexpected = coverBad.find((i) => i.code === 'SHADER_UNEXPECTED_CONTENT');
    expect(unexpected).toBeDefined();
    expect(unexpected?.severity).toBe('error');
    expect(unexpected?.message).toContain('Línea 1');

    const glassOk = validateAgslShader(
      'uniform shader content;\nuniform float2 size;\nuniform float bevel;\nuniform float strength;\nhalf4 main(float2 p) { return content.eval(p); }',
      'shaders/glass.agsl',
      { requiresContentShader: true }
    );
    expect(glassOk.filter((i) => i.severity === 'error')).toEqual([]);
  });

  it('M4: blocks local .webm/.mp4 in ZIP, allows https:// .webm with VP9-alpha warning, and compiles cover.media', async () => {
    expect(UNPACKABLE_ZIP_EXTENSIONS.has('webp')).toBe(true);
    expect(UNPACKABLE_ZIP_EXTENSIONS.has('gif')).toBe(true);
    expect(UNPACKABLE_ZIP_EXTENSIONS.has('webm')).toBe(false);
    expect(UNPACKABLE_ZIP_EXTENSIONS.has('mp4')).toBe(false);

    const project = PRESET_PROJECTS.blankCanvas();
    project.layers = [
      createBaseLayer({
        id: 'bad-webm',
        name: 'Loop WebM',
        type: 'raster',
        x: 60,
        y: 250,
        width: 240,
        height: 240,
        rasterDataUrl: 'data:video/webm;base64,GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibQ==',
        assetFilename: 'overlay.webm',
      }),
    ];

    const compiled = await compileMochyProject(project);
    expect(compiled.assets.some((a) => a.path.endsWith('.webm'))).toBe(false);
    expect(compiled.ignoredAssets.some((ig) => ig.path.endsWith('.webm'))).toBe(true);
    expect(compiled.issues.some((i) => i.severity === 'error' && i.code === 'VIDEO_NOT_SUPPORTED_IN_ZIP')).toBe(true);
    await expect(exportMochyZip(project)).rejects.toThrow();

    const webmFile = new File(['dummy'], 'overlay.webm', { type: 'video/webm' });
    const uploadRes = await processUploadedMediaFile(webmFile);
    expect(uploadRes.ok).toBe(false);
    if (!uploadRes.ok) {
      expect(uploadRes.error).toContain('.webp');
    }

    const bgHttpsWebmProj = PRESET_PROJECTS.blankCanvas();
    bgHttpsWebmProj.includeBackgrounds = true;
    bgHttpsWebmProj.backgrounds = [
      {
        id: 'bg-webm-url',
        type: 'liveCover',
        media: ['video'],
        mediaCustomUrl: 'https://cdn.example.com/loop.webm',
      },
    ];
    const bgHttpsCompiled = await compileMochyProject(bgHttpsWebmProj);
    expect(bgHttpsCompiled.issues.some((i) => i.severity === 'error')).toBe(false);
    expect(bgHttpsCompiled.issues.some((i) => i.severity === 'warning' && i.code === 'WEBM_ALPHA_WARNING')).toBe(true);

    const bgHttpProj = PRESET_PROJECTS.blankCanvas();
    bgHttpProj.includeBackgrounds = true;
    bgHttpProj.backgrounds = [
      {
        id: 'bg-http-url',
        type: 'liveCover',
        media: ['video'],
        mediaCustomUrl: 'http://cdn.example.com/loop.mp4',
      },
    ];
    const bgHttpCompiled = await compileMochyProject(bgHttpProj);
    expect(bgHttpCompiled.issues.some((i) => i.severity === 'error' && i.code === 'UNSAFE_OR_INVALID_LINK')).toBe(true);

    const docFindingsWebm = verifyManifestAgainstMochyDocs({
      id: 'webm-check',
      name: 'WebM Check',
      version: '1.0',
      player: {
        background: { type: 'liveCover', media: ['https://cdn.example.com/loop.webm', 'loops/idle.webm'] },
        blocks: [{ type: 'stack', align: 'center', blocks: [] }],
      },
    });
    expect(docFindingsWebm.filter((f) => f.severity === 'error' && f.message.includes('loops/idle.webm')).length).toBe(1);
    expect(docFindingsWebm.filter((f) => f.severity === 'warning' && f.message.includes('VP9')).length).toBe(1);

    const coverLoopProj = PRESET_PROJECTS.blankCanvas();
    coverLoopProj.layers = [
      createBaseLayer({
        id: 'cover-vinyl',
        name: 'Vinyl',
        type: 'cover',
        x: 65,
        y: 120,
        width: 260,
        height: 260,
        props: {
          coverShape: 'circle',
          spin: true,
          media: ['animated'],
          coverMediaDataUrl:
            'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
          coverMediaFileName: 'vinyl.png',
        },
      }),
    ];
    const coverCompiled = await compileMochyProject(coverLoopProj);
    expect(coverCompiled.issues.filter((i) => i.severity === 'error')).toEqual([]);
    const coverBlk = (coverCompiled.manifest as any).player.blocks[0].blocks[0];
    expect(Array.isArray(coverBlk.media)).toBe(true);
    expect(coverBlk.media[0]).toBe('animated');
    expect(coverBlk.media[1]).toMatch(/^loops\/cover_vinyl\./);
  });

  it('M5: detects canonical duplicate bar tab destinations and omits true bar boolean defaults', async () => {
    expect(resolveBarTabDestinationKey('search')).toBe('search_input');
    expect(resolveBarTabDestinationKey({ route: 'search' })).toBe('search_input');
    expect(resolveBarTabDestinationKey('settings')).toBe('mochy_settings');

    const project = PRESET_PROJECTS.neonNight();
    project.bar = {
      ...(project.bar!),
      enabled: true,
      glass: true,
      drag: true,
      outline: true,
      shadow: false,
      tabs: [
        { tab: 'home', label: 'Inicio' },
        { tab: 'search', label: 'Buscar' },
        { tab: 'home', route: 'search', label: 'Explorar' },
      ],
    };

    const compiled = await compileMochyProject(project);
    expect(
      compiled.issues.some((i) => i.severity === 'error' && i.code === 'BAR_DUPLICATE_TAB_DESTINATION')
    ).toBe(true);

    const barObj = (compiled.manifest as Record<string, any>).bar;
    expect(barObj.glass).toBeUndefined();
    expect(barObj.drag).toBeUndefined();
    expect(barObj.outline).toBeUndefined();
    expect(barObj.shadow).toBe(false);
  });

  it('M6: validates all built-in presets against mochyDocVerifier with zero error findings and supports applyDocFix', async () => {
    for (const [presetKey, factory] of Object.entries(PRESET_PROJECTS)) {
      const proj = factory();
      const compiled = await compileMochyProject(proj);
      const findings = verifyManifestAgainstMochyDocs(compiled.manifest);
      const errors = findings.filter((f) => f.severity === 'error');
      expect(errors, `Preset "${presetKey}" had doc verifier errors`).toEqual([]);
    }

    const brokenManifest: Record<string, unknown> = {
      id: 'fix-test',
      name: 'Fix Test',
      version: '1.0.0',
      unknownExtraRootKey: true,
      player: {
        blocks: [
          {
            type: 'stack',
            align: 'center',
            padding: 12,
            blocks: [],
          },
        ],
      },
    };
    const findings = verifyManifestAgainstMochyDocs(brokenManifest);
    const paddingFinding = findings.find((f) => f.jsonPath.endsWith('.padding'));
    expect(paddingFinding?.applyFixToManifest).toBeDefined();
    const fixed = applyDocFix(brokenManifest, paddingFinding!);
    expect((fixed.player as any).blocks[0].padding).toBeUndefined();
  });

  it('M7: compiles nowPlayingHub and cyberHud presets cleanly with zero compiler or doc-verifier errors', async () => {
    const hub = await compileMochyProject(PRESET_PROJECTS.nowPlayingHub());
    expect(hub.issues.filter((i) => i.severity === 'error')).toEqual([]);
    const hubFindings = verifyManifestAgainstMochyDocs(hub.manifest);
    expect(hubFindings.filter((f) => f.severity === 'error' || f.severity === 'warning')).toEqual([]);
    expect(JSON.stringify(hub.manifest)).toContain('"route":"history"');

    const hud = await compileMochyProject(PRESET_PROJECTS.cyberHud());
    expect(hud.issues.filter((i) => i.severity === 'error')).toEqual([]);
    const hudFindings = verifyManifestAgainstMochyDocs(hud.manifest);
    expect(hudFindings.filter((f) => f.severity === 'error' || f.severity === 'warning')).toEqual([]);
    expect(JSON.stringify(hud.manifest)).toContain('"type":"path"');
    expect(JSON.stringify(hud.manifest)).toContain('"type":"spin"');
  });

  it('M8: compiles 3D perspective on song covers to native Mochy pose keyframes without invented keys', async () => {
    const proj = PRESET_PROJECTS.blankCanvas();
    proj.layers = [
      createBaseLayer({
        id: 'cover-persp-1',
        name: 'Portada 3D',
        type: 'cover',
        x: 65,
        y: 120,
        width: 260,
        height: 260,
        rotateX: 16,
        rotateY: -24,
        perspective: 700,
      }),
      createBaseLayer({
        id: 'cover-persp-loop',
        name: 'Portada 3D Flotante',
        type: 'cover',
        x: 90,
        y: 420,
        width: 180,
        height: 180,
        rotateX: -12,
        rotateY: 18,
        perspective: 800,
        animate: 'float',
      }),
    ];

    const compiled = await compileMochyProject(proj);
    expect(compiled.issues.filter((i) => i.severity === 'error')).toEqual([]);

    const manifest = compiled.manifest as Record<string, any>;
    const validation = validateCompiledManifestObject(manifest);
    expect(validation.filter((i) => i.severity === 'error')).toEqual([]);

    const docFindings = verifyManifestAgainstMochyDocs(manifest);
    expect(docFindings.filter((f) => f.severity === 'error')).toEqual([]);

    const keyframesMap = manifest.player?.keyframes || {};
    const perspKey = Object.keys(keyframesMap).find((k) => k.startsWith('persp_'));
    expect(perspKey).toBeDefined();
    expect(keyframesMap[perspKey!]['0%']).toEqual({ rotateX: 16, rotateY: -24 });
    expect(keyframesMap[perspKey!]['100%']).toEqual({ rotateX: 16, rotateY: -24 });

    const rootBlocks = manifest.player?.blocks?.[0]?.blocks || [];
    const firstCover = rootBlocks[0]?.type === 'box' ? rootBlocks[0].blocks[0] : rootBlocks[0];
    expect(firstCover.rotateX).toBeUndefined();
    expect(firstCover.rotateY).toBeUndefined();
    expect(firstCover.perspective).toBeUndefined();
    expect(firstCover.animate).toEqual({
      keyframes: perspKey,
      duration: 100,
      repeat: 'once',
      run: 'always',
    });

    const secondCover = rootBlocks[1]?.type === 'box' ? rootBlocks[1].blocks[0] : rootBlocks[1];
    expect(Array.isArray(secondCover.animate)).toBe(true);
    expect(secondCover.animate).toHaveLength(2);
    expect(secondCover.animate[0]).toBe('float');
    expect(secondCover.animate[1].repeat).toBe('once');
  });

  it('imports community skins 1:1 and compiles unmodified packages verbatim without false >40 total errors', async () => {
    const packSkinDirToArrayBuffer = async (dirPath: string): Promise<ArrayBuffer> => {
      const zip = new JSZip();
      const walk = (cur: string, relBase: string) => {
        for (const entry of fs.readdirSync(cur, { withFileTypes: true })) {
          const full = path.join(cur, entry.name);
          const rel = relBase ? `${relBase}/${entry.name}` : entry.name;
          if (entry.isDirectory()) {
            walk(full, rel);
          } else {
            zip.file(rel, fs.readFileSync(full));
          }
        }
      };
      walk(dirPath, '');
      const u8 = await zip.generateAsync({ type: 'uint8array' });
      return new Uint8Array(u8).buffer;
    };

    const cassetteDir = path.resolve(process.cwd(), 'skins/cassette-queue_mochymodule_v2_9_16');
    if (fs.existsSync(cassetteDir)) {
      const cassetteProj = await importMochyZipBuffer(
        await packSkinDirToArrayBuffer(cassetteDir)
      );
      expect(cassetteProj.importedPlayers?.length).toBeGreaterThanOrEqual(4);
      expect(cassetteProj.importedPackage?.dirty).toBe(false);

      const compiledExact = await compileMochyProject(cassetteProj);
      expect(compiledExact.issues.filter((i) => i.severity === 'error')).toEqual([]);
      expect((compiledExact.manifest as Record<string, any>).id).toBe(
        (cassetteProj.importedPackage?.sourceManifest as Record<string, any>).id
      );

      const cassetteAnalysis = analyzeEditorLayers(
        cassetteProj,
        cassetteProj.layers,
        cassetteProj.groups || [],
        'player'
      );
      expect(cassetteAnalysis.maxListBlocks).toBeLessThanOrEqual(MOCHY_LIMITS.MAX_BLOCKS_PER_LIST);
      expect(
        cassetteAnalysis.globalDiagnostics.filter((d) => d.code === 'OVER_40_BLOCKS')
      ).toEqual([]);
    }

    const cdArchiveDir = path.resolve(process.cwd(), 'skins/cd-archive_mochyymodule_v4_3');
    if (fs.existsSync(cdArchiveDir)) {
      const cdArchiveProj = await importMochyZipBuffer(
        await packSkinDirToArrayBuffer(cdArchiveDir)
      );
      expect(cdArchiveProj.layers.length).toBeGreaterThan(40);
      const cdAnalysis = analyzeEditorLayers(
        cdArchiveProj,
        cdArchiveProj.layers,
        cdArchiveProj.groups || [],
        'player'
      );
      expect(cdAnalysis.maxListBlocks).toBeLessThanOrEqual(MOCHY_LIMITS.MAX_BLOCKS_PER_LIST);
      expect(
        cdAnalysis.globalDiagnostics.filter((d) => d.code === 'OVER_40_BLOCKS')
      ).toEqual([]);
    }
  });

  it('compiles {prevCover}/{nextCover} tokens, community loops, and 3D state transforms', async () => {
    const proj = PRESET_PROJECTS.blankCanvas();
    proj.layers = [
      createBaseLayer({
        id: 'prev-cover-img',
        name: 'Anterior',
        type: 'raster',
        x: 30,
        y: 220,
        width: 110,
        height: 110,
        assetFilename: '{prevCover}',
        exportAsAsset: false,
        animate: 'jelly',
        animateDuration: 900,
        animateRepeat: 'pingpong',
        animateEasing: 'easeIn',
        animateLoops: [
          {
            id: 'extra-tilt',
            preset: 'tilt3d',
            clock: 'time',
            speed: 1,
            amount: 1,
          },
        ],
        clickAnimation: 'kick',
        states: [{ when: '@paused', scaleX: 0.9, scaleY: 0.95, rotateX: 180, rotateY: -22 }],
      }),
      createBaseLayer({
        id: 'next2-cover-img',
        name: '2da Siguiente',
        type: 'raster',
        x: 240,
        y: 220,
        width: 110,
        height: 110,
        corner: 14,
        assetFilename: '{next2Cover}',
        when: '@hasNext',
        exportAsAsset: false,
        rotateY: -42,
        props: { callerType: 'action', action: 'next', coverFit: 'crop' },
      }),
    ];

    const compiled = await compileMochyProject(proj);
    expect(compiled.issues.filter((i) => i.severity === 'error')).toEqual([]);
    const manifest = compiled.manifest as Record<string, any>;
    const rootBlocks = manifest.player?.blocks?.[0]?.blocks || [];
    const block = rootBlocks[0];
    expect(block.type).toBe('image');
    expect(block.image).toBe('{prevCover}');
    expect(Array.isArray(block.animate)).toBe(true);
    expect(block.animate.length).toBe(2);
    expect(block.on?.song).toBeDefined();
    expect(block.states?.['@paused']?.scaleX).toBe(0.9);
    expect(block.states?.['@paused']?.rotateX).toBe(180);
    expect(block.states?.['@paused']?.rotateY).toBe(-22);

    const next2Box = rootBlocks[1];
    expect(next2Box.type).toBe('box');
    expect(next2Box.action).toBe('next');
    expect(next2Box.when).toBe('@hasNext');
    expect(next2Box.blocks?.[0]?.type).toBe('image');
    expect(next2Box.blocks?.[0]?.image).toBe('{next2Cover}');
    expect(next2Box.animate).toBeDefined();
  });

  it('allows >40 total layers when distributed across containers with <=40 blocks per list', async () => {
    const project = PRESET_PROJECTS.blankCanvas();
    project.groups = [
      { id: 'g1', name: 'Pila 1', visible: true, locked: false, layoutMode: 'stack', align: 'center' },
      { id: 'g2', name: 'Pila 2', visible: true, locked: false, layoutMode: 'stack', align: 'center' },
    ];
    project.layers = Array.from({ length: 56 }, (_, idx) =>
      createBaseLayer({
        id: `split-blk-${idx}`,
        name: `Bloque ${idx + 1}`,
        type: 'shape',
        parentGroupId: idx < 28 ? 'g1' : 'g2',
        x: 60 + (idx % 4) * 20,
        y: 220 + (idx % 5) * 20,
        width: 24,
        height: 24,
        props: { shapeKind: 'rect', fillColor: '#FFFFFFFF' },
      })
    );

    const analysis = analyzeEditorLayers(project, project.layers, project.groups, 'player');
    expect(analysis.maxListBlocks).toBe(28);
    expect(analysis.totalCompilableBlocks).toBe(56);
    expect(
      analysis.globalDiagnostics.filter((d) => d.code === 'OVER_40_BLOCKS')
    ).toEqual([]);

    const compiled = await compileMochyProject(project);
    expect(
      compiled.issues.filter(
        (i) => i.severity === 'error' && (i.code === 'OVER_40_BLOCKS' || i.code === 'TOO_MANY_BLOCKS')
      )
    ).toEqual([]);
    expect(compiled.stats.blockCount).toBe(28);
  });

  it('compiles community-learned entrances, loop presets, and click animations with valid keyframes', async () => {
    const proj = PRESET_PROJECTS.blankCanvas();
    proj.layers = [
      createBaseLayer({
        id: 'comm-disc',
        name: 'Vinilo DiscEnter',
        type: 'cover',
        x: 75,
        y: 120,
        width: 240,
        height: 240,
        enter: 'discEnter',
        enterOnSong: true,
        animate: 'turn',
      }),
      createBaseLayer({
        id: 'comm-arm',
        name: 'Brazo Turntable',
        type: 'shape',
        x: 240,
        y: 110,
        width: 40,
        height: 140,
        enter: 'webopen',
        enterOnSong: true,
        animate: 'armlift',
        props: { shapeKind: 'rect', fillColor: '#FFCCCCCC' },
      }),
      createBaseLayer({
        id: 'comm-btn',
        name: 'Like Pop',
        type: 'button',
        x: 160,
        y: 520,
        width: 48,
        height: 48,
        animate: 'shatter',
        clickAnimation: 'likePop',
        props: { callerType: 'action', action: 'like' },
      }),
    ];

    const compiled = await compileMochyProject(proj);
    expect(compiled.issues.filter((i) => i.severity === 'error')).toEqual([]);
    const manifest = compiled.manifest as Record<string, any>;
    const docFindings = verifyManifestAgainstMochyDocs(manifest);
    expect(docFindings.filter((f) => f.severity === 'error')).toEqual([]);
    expect(Object.keys(manifest.player?.keyframes || {}).length).toBeGreaterThanOrEqual(4);
  });

  it('validates all COMMUNITY_AGSL_PRESETS with 0 errors and 0 warnings', () => {
    expect(COMMUNITY_AGSL_PRESETS.length).toBeGreaterThanOrEqual(4);
    for (const preset of COMMUNITY_AGSL_PRESETS) {
      const issues = validateAgslShader(preset.code, preset.filename, {
        requiresContentShader: false,
      });
      expect(issues).toEqual([]);
    }
  });

  it('supports player-only export by omitting menus, mini, bar, floating, lyricsPage, and queuePage when excluded', async () => {
    const base = PRESET_PROJECTS.neonNight();
    const playerOnly = {
      ...base,
      includeMenus: false,
      bar: { ...base.bar, enabled: false },
      mini: {
        ...(base.mini || {
          enabled: false,
          align: 'center' as const,
          padding: 0,
          background: [],
          layers: [],
        }),
        enabled: false,
      },
      floating: { ...base.floating, enabled: false },
      lyricsPage: { ...(base.lyricsPage || { enabled: false, dim: 0.3, padding: 16, align: 'center' as const, scroll: false, background: [], layers: [] }), enabled: false },
      queuePage: { ...(base.queuePage || { enabled: false, dim: 0.3, padding: 16, align: 'center' as const, scroll: false, background: [], layers: [] }), enabled: false },
    };

    const compiled = await compileMochyProject(playerOnly);
    expect(compiled.issues.filter((i) => i.severity === 'error')).toEqual([]);

    const manifest = compiled.manifest as Record<string, any>;
    expect(manifest.player?.blocks?.length).toBe(1);
    expect(manifest.bar).toBeUndefined();
    expect(manifest.mini).toBeUndefined();
    expect(manifest.floating).toBeUndefined();
    expect(manifest.sheet).toBeUndefined();
    expect(manifest.sheets).toBeUndefined();
    expect(manifest.actions).toBeUndefined();
    expect(manifest.settings).toBeUndefined();
    expect(manifest.player?.menu).toBeUndefined();
    expect(manifest.player?.menuStyle).toBeUndefined();
    expect(manifest.player?.customise).toBeUndefined();
    expect(manifest.player?.lyricsPage).toBeUndefined();
    expect(manifest.player?.queuePage).toBeUndefined();

    const docFindings = verifyManifestAgainstMochyDocs(manifest);
    expect(docFindings.filter((f) => f.severity === 'error')).toEqual([]);
  });

  it('compiles all 6 GLASS_PRESETS as select options with valid settings[].options[].glass overrides', async () => {
    const project = PRESET_PROJECTS.neonNight();
    expect(GLASS_PRESETS).toHaveLength(6);

    project.glass = {
      ...project.glass,
      enabled: true,
    };
    project.look = {
      ...project.look,
      bottomBar: 'MODULE',
    };
    project.settings = [
      {
        key: 'glassStyle',
        label: 'Estilo de cristal',
        type: 'select',
        defaultValue: GLASS_PRESETS[0].id,
        options: GLASS_PRESETS.map((preset) => ({
          value: preset.id,
          label: preset.label,
          glass: {
            blur: preset.blur,
            margin: preset.margin,
            uniforms: { ...preset.uniforms },
          },
        })),
      },
    ];

    const compiled = await compileMochyProject(project);
    expect(compiled.issues.filter((i) => i.severity === 'error')).toEqual([]);

    const manifest = compiled.manifest as Record<string, any>;
    expect(Array.isArray(manifest.settings)).toBe(true);
    const glassSetting = manifest.settings.find((s: any) => s.key === 'glassStyle');
    expect(glassSetting).toBeDefined();
    expect(glassSetting.options).toHaveLength(6);
    for (const opt of glassSetting.options) {
      expect(opt.glass).toBeDefined();
      expect(opt.glass.uniforms.bevel).toBeGreaterThanOrEqual(4);
      expect(opt.glass.uniforms.strength).toBeGreaterThanOrEqual(4);
    }

    const docFindings = verifyManifestAgainstMochyDocs(manifest);
    expect(docFindings.filter((f) => f.severity === 'error')).toEqual([]);
    expect(docFindings.filter((f) => f.severity === 'warning')).toEqual([]);
  });

  it('compiles LayerGroup with layoutMode=scroll (vertical & horizontal) cleanly into valid Mochy scroll blocks', async () => {
    const project = PRESET_PROJECTS.blankCanvas();
    project.groups = [
      {
        id: 'scroll-v',
        name: 'Scroll Vertical',
        visible: true,
        locked: false,
        layoutMode: 'scroll',
        scrollDirection: 'column',
        height: 220,
        gap: 12,
      },
      {
        id: 'scroll-h',
        name: 'Scroll Horizontal',
        visible: true,
        locked: false,
        layoutMode: 'scroll',
        scrollDirection: 'row',
        height: 84,
        gap: 10,
      },
    ];
    project.layers = [
      createBaseLayer({
        id: 'sv-title',
        name: 'Título en scroll',
        type: 'title',
        parentGroupId: 'scroll-v',
        x: 24,
        y: 360,
        width: 300,
        height: 36,
      }),
      createBaseLayer({
        id: 'sv-lyrics',
        name: 'Letras en scroll',
        type: 'lyrics',
        parentGroupId: 'scroll-v',
        x: 24,
        y: 410,
        width: 300,
        height: 240,
      }),
      createBaseLayer({
        id: 'sh-chip-1',
        name: 'Botón 1',
        type: 'button',
        parentGroupId: 'scroll-h',
        x: 24,
        y: 660,
        width: 120,
        height: 44,
        props: { callerType: 'action', action: 'like' },
      }),
      createBaseLayer({
        id: 'sh-chip-2',
        name: 'Botón 2',
        type: 'button',
        parentGroupId: 'scroll-h',
        x: 156,
        y: 660,
        width: 120,
        height: 44,
        props: { callerType: 'action', action: 'shuffle' },
      }),
    ];

    const compiled = await compileMochyProject(project);
    expect(compiled.issues.filter((i) => i.severity === 'error')).toEqual([]);

    const manifest = compiled.manifest as Record<string, any>;
    const rootStackChildren = manifest.player?.blocks?.[0]?.blocks || [];
    expect(rootStackChildren).toHaveLength(2);

    // Free-positioned scroll inside root stack must wrap in a box(width, padding:0, gap:0, corner:0)
    const firstWrapper = rootStackChildren[0];
    expect(firstWrapper.type).toBe('box');
    expect(firstWrapper.padding).toBe(0);
    expect(firstWrapper.gap).toBe(0);
    expect(firstWrapper.corner).toBe(0);
    const vScroll = firstWrapper.blocks[0];
    expect(vScroll.type).toBe('scroll');
    expect(vScroll.height).toBe(220);
    expect(vScroll.gap).toBe(12);
    expect(vScroll.direction).toBeUndefined();
    expect(vScroll.blocks).toHaveLength(2);

    const secondWrapper = rootStackChildren[1];
    expect(secondWrapper.type).toBe('box');
    const hScroll = secondWrapper.blocks[0];
    expect(hScroll.type).toBe('scroll');
    expect(hScroll.height).toBe(84);
    expect(hScroll.gap).toBe(10);
    expect(hScroll.direction).toBe('row');
    expect(hScroll.blocks).toHaveLength(2);

    const docFindings = verifyManifestAgainstMochyDocs(manifest);
    expect(docFindings.filter((f) => f.severity === 'error')).toEqual([]);
    expect(docFindings.filter((f) => f.severity === 'warning')).toEqual([]);
  });

  it('compiles image-based Progress Seek Bar (barra + progreso + puntero), SVG stroke button, and custom keyframes into valid Mochy JSON', async () => {
    const { parseSvgCodeToMochyPath } = await import('../svgIconUtils');

    const parsedPrimitiveSvg = parseSvgCodeToMochyPath(
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><rect x="8" y="8" width="8" height="8"/></svg>'
    );
    expect(parsedPrimitiveSvg.isXml).toBe(true);
    expect(parsedPrimitiveSvg.d).toContain('M');
    expect(parsedPrimitiveSvg.svgStrokeWidth).toBe(2);

    const project = PRESET_PROJECTS.blankCanvas();
    project.playerKeyframes = {
      reboteCustom: {
        '0%': { scale: 1, y: 0 },
        '50%': { scale: 1.12, y: -6 },
        '100%': { scale: 1, y: 0 },
      },
    };
    const tinyPng =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

    project.layers = [
      createBaseLayer({
        id: 'img-prog',
        name: 'Barra Imagen',
        type: 'progress',
        x: 24,
        y: 520,
        width: 342,
        height: 44,
        props: {
          progressMode: 'images',
          trackImageDataUrl: tinyPng,
          progressImageDataUrl: tinyPng,
          progressThumbImageDataUrl: tinyPng,
          progressImageMode: 'scale',
          progressBarHeight: 16,
          progressThumbSize: 22,
          progressSeek: true,
          showTimes: true,
        },
      }),
      createBaseLayer({
        id: 'svg-btn',
        name: 'Botón SVG Contorno',
        type: 'button',
        x: 160,
        y: 620,
        width: 54,
        height: 54,
        animateKeyframeName: 'reboteCustom',
        animateDuration: 1200,
        animateRepeat: 'loop',
        props: {
          callerType: 'action',
          action: 'like',
          buttonKind: 'svg',
          svgPathD: parsedPrimitiveSvg.d,
          viewBox: '0 0 24 24',
          svgStrokeWidth: 2,
          color: 'accent',
        },
      }),
    ];

    const compiled = await compileMochyProject(project);
    expect(compiled.issues.filter((i) => i.severity === 'error')).toEqual([]);

    const manifest = compiled.manifest as Record<string, any>;
    expect(manifest.player?.keyframes?.reboteCustom).toBeDefined();
    expect(manifest.player?.keyframes?.prog_grow_0_1).toEqual({
      '0%': { scaleX: 0 },
      '100%': { scaleX: 1 },
    });
    expect(manifest.player?.keyframes?.prog_slide_342_22).toBeDefined();

    const rootChildren = manifest.player?.blocks?.[0]?.blocks || [];
    const progOuterBox = rootChildren[0];
    expect(progOuterBox.type).toBe('box');
    const progStack = progOuterBox.blocks[0];
    expect(progStack.type).toBe('stack');
    expect(progStack.blocks.some((b: any) => b.type === 'image')).toBe(true);
    expect(progStack.blocks.some((b: any) => b.type === 'progress' && b.seek === true)).toBe(true);
    expect(progOuterBox.blocks.some((b: any) => b.type === 'row')).toBe(true);

    const svgBtnBlock = rootChildren[1];
    expect(svgBtnBlock.type).toBe('box');
    expect(svgBtnBlock.action).toBe('like');
    expect(svgBtnBlock.animate?.keyframes).toBe('reboteCustom');
    const innerRow = svgBtnBlock.blocks?.find((b: any) => b.type === 'row');
    const innerPath = innerRow?.blocks?.find((b: any) => b.type === 'path');
    expect(innerPath).toBeDefined();
    expect(innerPath.type).toBe('path');
    expect(innerPath.fill).toBe('none');
    expect(innerPath.stroke).toBe(2);
    expect(innerPath.strokeColor).toBe('accent');

    const docFindings = verifyManifestAgainstMochyDocs(manifest);
    expect(docFindings.filter((f) => f.severity === 'error')).toEqual([]);
    expect(docFindings.filter((f) => f.severity === 'warning')).toEqual([]);
  });

  it('compiles icon-only buttons (fillColor none or #00000000) without circle background for both icon and svg modes', async () => {
    const project = PRESET_PROJECTS.blankCanvas();
    project.layers = [
      createBaseLayer({
        id: 'icon-only-native',
        name: 'Icono sin fondo',
        type: 'button',
        x: 60,
        y: 580,
        width: 48,
        height: 48,
        corner: 24,
        props: {
          callerType: 'action',
          action: 'next',
          buttonKind: 'icon',
          fillColor: 'none',
          strokeWidth: 0,
          color: 'ink',
        },
      }),
      createBaseLayer({
        id: 'icon-only-svg',
        name: 'SVG sin fondo',
        type: 'button',
        x: 160,
        y: 580,
        width: 59,
        height: 59,
        corner: 30,
        props: {
          callerType: 'action',
          action: 'like',
          buttonKind: 'svg',
          svgPathD: 'M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z',
          fillColor: '#00000000',
          strokeWidth: 0,
          color: 'ink',
        },
      }),
    ];

    const compiled = await compileMochyProject(project);
    expect(compiled.issues.filter((i) => i.severity === 'error')).toEqual([]);

    const manifest = compiled.manifest as Record<string, any>;
    const rootChildren = manifest.player?.blocks?.[0]?.blocks || [];
    expect(rootChildren[0].type).toBe('button');
    expect(rootChildren[0].fill).toBe('#00000000');

    expect(rootChildren[1].type).toBe('box');
    expect(rootChildren[1].fill).toBe('#00000000');
    expect(rootChildren[1].stroke).toBeUndefined();
    expect(rootChildren[1].glass).toBeUndefined();

    const docFindings = verifyManifestAgainstMochyDocs(manifest);
    expect(docFindings.filter((f) => f.severity === 'error')).toEqual([]);
    expect(docFindings.filter((f) => f.severity === 'warning')).toEqual([]);
  });

  it('starts every built-in preset with separated playback & bottom-action buttons (no fused controls/bottomBar) and compiles cleanly', async () => {
    for (const [key, buildPreset] of Object.entries(PRESET_PROJECTS)) {
      const proj = buildPreset();
      expect(proj.layers.some((l) => l.type === 'controls')).toBe(false);
      expect(proj.layers.some((l) => l.type === 'bottomBar')).toBe(false);
      const actions = proj.layers
        .filter((l) => l.type === 'button')
        .map((l) => l.props.action);
      expect(actions).toContain('previous');
      expect(actions).toContain('playPause');
      expect(actions).toContain('next');
      if (key === 'neonNight' || key === 'liquidGlass' || key === 'retroCrt') {
        expect(actions).toContain('lyrics');
        expect(actions).toContain('queue');
      }

      const compiled = await compileMochyProject(proj);
      expect(compiled.issues.filter((i) => i.severity === 'error'), `preset ${key} errors`).toEqual([]);
      const docFindings = verifyManifestAgainstMochyDocs(compiled.manifest as Record<string, any>);
      expect(docFindings.filter((f) => f.severity === 'error'), `preset ${key} doc errors`).toEqual([]);
    }
  });

  it('compiles all 6 new progress bar styles (dot, gradient, glass, glow, segments, wavy) with 0 errors and valid Mochy blocks', async () => {
    const styles = ['dot', 'gradient', 'glass', 'glow', 'segments', 'wavy'] as const;
    for (const barStyle of styles) {
      const project = PRESET_PROJECTS.blankCanvas();
      project.groups = [
        { id: 'grp-card', name: 'Card', visible: true, locked: false, layoutMode: 'stack', align: 'center' },
      ];
      project.layers = [
        createBaseLayer({
          id: `prog-${barStyle}`,
          name: `Progreso ${barStyle}`,
          type: 'progress',
          parentGroupId: 'grp-card',
          x: 32,
          y: 500,
          width: 320,
          height: 36,
          props: {
            barStyle,
            color: '#38BDF8',
            activeColor: '#EC4899',
            trackColor: '#33FFFFFF',
            showTimes: true,
            progressSeek: true,
            progressBarHeight: 8,
            progressThumbSize: 18,
          },
        }),
      ];

      const analysis = analyzeEditorLayers(project, project.layers, project.groups, 'player');
      expect(analysis.globalDiagnostics.filter((d) => d.severity === 'error')).toEqual([]);

      const compiled = await compileMochyProject(project);
      expect(compiled.issues.filter((i) => i.severity === 'error'), `style ${barStyle} errors`).toEqual([]);

      const manifest = compiled.manifest as Record<string, any>;
      const validation = validateCompiledManifestObject(manifest);
      expect(validation.filter((i) => i.severity === 'error'), `style ${barStyle} validation`).toEqual([]);

      const docFindings = verifyManifestAgainstMochyDocs(manifest);
      expect(docFindings.filter((f) => f.severity === 'error'), `style ${barStyle} doc errors`).toEqual([]);
      expect(docFindings.filter((f) => f.severity === 'warning'), `style ${barStyle} doc warnings`).toEqual([]);

      if (barStyle === 'wavy') {
        expect(compiled.assets.some((a) => a.path.endsWith('.agsl'))).toBe(true);
      }
    }
  });

  it('compiles single cover media modes (static emits still, animated & video emit media string) with 0 errors', async () => {
    for (const mode of ['static', 'animated', 'video'] as const) {
      const project = PRESET_PROJECTS.blankCanvas();
      project.layers = [
        createBaseLayer({
          id: `cover-${mode}`,
          name: `Portada ${mode}`,
          type: 'cover',
          x: 45,
          y: 90,
          width: 300,
          height: 300,
          corner: 28,
          props: {
            ...buildCoverMediaLayerPatch(mode),
          },
        }),
      ];

      expect(getCoverMediaModeFromProps(project.layers[0].props)).toBe(mode);

      const compiled = await compileMochyProject(project);
      expect(compiled.issues.filter((i) => i.severity === 'error')).toEqual([]);
      const manifest = compiled.manifest as Record<string, any>;
      const block = manifest.player?.blocks?.[0]?.blocks?.[0];
      expect(block?.type).toBe('cover');
      if (mode === 'static') {
        expect(block?.media).toBe('still');
      } else {
        expect(block?.media).toBe(mode);
      }

      const docFindings = verifyManifestAgainstMochyDocs(manifest);
      expect(docFindings.filter((f) => f.severity === 'error')).toEqual([]);
      expect(docFindings.filter((f) => f.severity === 'warning')).toEqual([]);
    }
  });

  it('expands cover linked via coverMenuKey into conditional Mochy cover blocks and settings/customise options with 0 errors & 0 warnings', async () => {
    const project = PRESET_PROJECTS.blankCanvas();
    project.includeMenus = true;
    project.settings = [
      buildCoverMediaSettingDef('cover_mode', 'animated', ['static', 'animated', 'video'], true),
    ];
    project.layers = [
      createBaseLayer({
        id: 'cover-linked',
        name: 'Portada Dinámica',
        type: 'cover',
        x: 45,
        y: 80,
        width: 300,
        height: 300,
        corner: 24,
        props: {
          coverMenuKey: 'cover_mode',
          media: ['animated'],
          coverShadow: true,
        },
      }),
    ];

    const analysis = analyzeEditorLayers(project, project.layers, project.groups, 'player');
    expect(analysis.globalDiagnostics.filter((d) => d.severity === 'error')).toEqual([]);
    expect(analysis.totalCompilableBlocks).toBe(3);

    const compiled = await compileMochyProject(project);
    expect(compiled.issues.filter((i) => i.severity === 'error')).toEqual([]);

    const manifest = compiled.manifest as Record<string, any>;
    expect(manifest.settings).toHaveLength(1);
    expect(manifest.settings[0].key).toBe('cover_mode');
    expect(manifest.settings[0].options.map((o: any) => o.value)).toEqual(['static', 'animated', 'video']);
    expect(manifest.player?.customise?.settings).toContain('cover_mode');

    const rootChildren = manifest.player?.blocks?.[0]?.blocks || [];
    expect(rootChildren).toHaveLength(3);
    expect(rootChildren[0]).toMatchObject({ type: 'cover', when: 'cover_mode=static', media: 'still' });
    expect(rootChildren[1]).toMatchObject({ type: 'cover', when: 'cover_mode=animated', media: 'animated' });
    expect(rootChildren[2]).toMatchObject({ type: 'cover', when: 'cover_mode=video', media: 'video' });

    const docFindings = verifyManifestAgainstMochyDocs(manifest);
    expect(docFindings.filter((f) => f.severity === 'error')).toEqual([]);
    expect(docFindings.filter((f) => f.severity === 'warning')).toEqual([]);

    // Also verify cover with outer `when` condition wraps cleanly in a transparent box
    project.layers[0] = { ...project.layers[0], when: '!@lyrics' };
    const analysisWrapped = analyzeEditorLayers(project, project.layers, project.groups, 'player');
    expect(analysisWrapped.globalDiagnostics.filter((d) => d.severity === 'error')).toEqual([]);

    const compiledWrapped = await compileMochyProject(project);
    expect(compiledWrapped.issues.filter((i) => i.severity === 'error')).toEqual([]);
    const wrappedManifest = compiledWrapped.manifest as Record<string, any>;
    const wrappedRoot = wrappedManifest.player?.blocks?.[0]?.blocks || [];
    expect(wrappedRoot).toHaveLength(1);
    expect(wrappedRoot[0].type).toBe('box');
    expect(wrappedRoot[0].when).toBe('!@lyrics');
    expect(wrappedRoot[0].blocks).toHaveLength(3);
    expect(wrappedRoot[0].blocks[0].x).toBeUndefined();
    expect(wrappedRoot[0].blocks[0].when).toBe('cover_mode=static');
    expect(wrappedRoot[0].blocks[1].when).toBe('cover_mode=animated');
    expect(wrappedRoot[0].blocks[2].when).toBe('cover_mode=video');

    const wrappedDocFindings = verifyManifestAgainstMochyDocs(wrappedManifest);
    expect(wrappedDocFindings.filter((f) => f.severity === 'error')).toEqual([]);
    expect(wrappedDocFindings.filter((f) => f.severity === 'warning')).toEqual([]);
  });

  it('derives distinct, Mochy-coherent animation and appearance capabilities per block type, sub-option, and viewContext', () => {
    // 1. Cover: rounded supports corner, circle hides corner & promotes spin/turn; both support 3D + native shadow
    const coverRounded = createBaseLayer({
      id: 'cap-cov-round',
      name: 'Cover Rounded',
      type: 'cover',
      x: 40,
      y: 80,
      width: 260,
      height: 260,
      props: { coverShape: 'rounded' },
    });
    const coverCircle = createBaseLayer({
      id: 'cap-cov-circle',
      name: 'Cover Circle',
      type: 'cover',
      x: 40,
      y: 80,
      width: 260,
      height: 260,
      props: { coverShape: 'circle' },
    });
    expect(getLayerAppearanceCapabilities(coverRounded).supportsCorner).toBe(true);
    expect(getLayerAppearanceCapabilities(coverCircle).supportsCorner).toBe(false);
    expect(getLayerAppearanceCapabilities(coverRounded).supportsShadow).toBe(true);
    expect(getLayerAnimationCapabilities(coverRounded).allow3DTilt).toBe(true);
    expect(getLayerAnimationCapabilities(coverCircle).allowedPresetIds[1]).toBe('turn');

    // 2. Visualizer: bars disallow rotation/spin, ring allows rotation/spin; neither allows click or 3D
    const vizBars = createBaseLayer({
      id: 'cap-viz-bars',
      name: 'Viz Bars',
      type: 'visualizer',
      x: 30,
      y: 420,
      width: 300,
      height: 48,
      props: { vizStyle: 'bars' },
    });
    const vizRing = createBaseLayer({
      id: 'cap-viz-ring',
      name: 'Viz Ring',
      type: 'visualizer',
      x: 100,
      y: 100,
      width: 180,
      height: 180,
      props: { vizStyle: 'ring' },
    });
    const vizBarsAnim = getLayerAnimationCapabilities(vizBars);
    const vizRingAnim = getLayerAnimationCapabilities(vizRing);
    expect(vizBarsAnim.allowRotate).toBe(false);
    expect(vizBarsAnim.allowedLoopPresets).not.toContain('spin');
    expect(vizBarsAnim.allowedStarterIds).not.toContain('song_spin');
    expect(vizRingAnim.allowRotate).toBe(true);
    expect(vizRingAnim.allowedLoopPresets).toContain('spin');
    expect(vizRingAnim.allowedPresetIds).toContain('turn');
    expect(vizRingAnim.allow3DTilt).toBe(true);
    expect(vizRingAnim.allowClickAnimation).toBe(false);

    // 3. Shape: rect allows corner & stroke; line disallows corner, stroke, and 3D tilt
    const shapeRect = createBaseLayer({
      id: 'cap-shp-rect',
      name: 'Rect',
      type: 'shape',
      x: 20,
      y: 20,
      width: 100,
      height: 60,
      props: { shapeKind: 'rect', fillColor: '#44FFFFFF' },
    });
    const shapeLine = createBaseLayer({
      id: 'cap-shp-line',
      name: 'Line',
      type: 'shape',
      x: 20,
      y: 20,
      width: 160,
      height: 3,
      props: { shapeKind: 'line', fillColor: '#44FFFFFF' },
    });
    expect(getLayerAppearanceCapabilities(shapeRect).supportsCorner).toBe(true);
    expect(getLayerAppearanceCapabilities(shapeRect).supportsStroke).toBe(true);
    expect(getLayerAnimationCapabilities(shapeRect).allow3DTilt).toBe(true);
    expect(getLayerAppearanceCapabilities(shapeLine).supportsCorner).toBe(false);
    expect(getLayerAppearanceCapabilities(shapeLine).supportsStroke).toBe(false);
    expect(getLayerAnimationCapabilities(shapeLine).allow3DTilt).toBe(true);
    expect(getLayerAnimationCapabilities(shapeLine).allowedStarterIds).toContain('card_3d');

    // 4. Button: native icon-only vs box-compiled SVG & stateful vs one-shot caller
    const btnIconOnly = createBaseLayer({
      id: 'cap-btn-icon',
      name: 'Next Icon Only',
      type: 'button',
      x: 100,
      y: 500,
      width: 48,
      height: 48,
      props: { callerType: 'action', action: 'next', buttonKind: 'icon', fillColor: 'none' },
    });
    const btnSvgLike = createBaseLayer({
      id: 'cap-btn-svg-like',
      name: 'Like SVG',
      type: 'button',
      x: 160,
      y: 500,
      width: 52,
      height: 52,
      props: {
        callerType: 'action',
        action: 'like',
        buttonKind: 'svg',
        svgPathD: 'M12 21s-7-4.4-9.5-9',
        fillColor: '#33FFFFFF',
      },
    });
    const btnIconCaps = getLayerAppearanceCapabilities(btnIconOnly);
    expect(btnIconCaps.isButtonIconOnly).toBe(true);
    expect(btnIconCaps.isButtonBoxCompiled).toBe(false);
    expect(btnIconCaps.supportsCorner).toBe(false);
    expect(btnIconCaps.supportsStroke).toBe(false);
    expect(btnIconCaps.supportsGlass).toBe(false);
    expect(btnIconCaps.isStatefulButtonCaller).toBe(false);

    const btnSvgCaps = getLayerAppearanceCapabilities(btnSvgLike);
    expect(btnSvgCaps.isButtonBoxCompiled).toBe(true);
    expect(btnSvgCaps.supportsCorner).toBe(true);
    expect(btnSvgCaps.supportsStroke).toBe(true);
    expect(btnSvgCaps.supportsGlass).toBe(true);
    expect(btnSvgCaps.isStatefulButtonCaller).toBe(true);
    expect(getLayerAnimationCapabilities(btnSvgLike).allowClickAnimation).toBe(true);
    expect(getLayerAnimationCapabilities(btnSvgLike).allowedPresetIds).toContain('neon');

    // 5. Box: click animation enabled ONLY when a caller is configured; rich glass strictly on box
    const staticBox = createBaseLayer({
      id: 'cap-box-static',
      name: 'Glass Card',
      type: 'box',
      x: 20,
      y: 400,
      width: 340,
      height: 220,
    });
    const clickableBox = createBaseLayer({
      id: 'cap-box-click',
      name: 'Clickable Card',
      type: 'box',
      x: 20,
      y: 400,
      width: 340,
      height: 220,
      props: { callerType: 'action', action: 'lyrics' },
    });
    expect(getLayerAnimationCapabilities(staticBox).allowClickAnimation).toBe(false);
    expect(getLayerAnimationCapabilities(clickableBox).allowClickAnimation).toBe(true);
    expect(getLayerAppearanceCapabilities(staticBox).supportsRichGlass).toBe(true);

    // 6. Blur block disallows self-blur filter & 3D tilt, and limits presets/starters cleanly
    const blurBlk = createBaseLayer({
      id: 'cap-blur',
      name: 'Prog Blur',
      type: 'blur',
      x: 0,
      y: 0,
      width: 390,
      height: 120,
    });
    expect(getLayerAppearanceCapabilities(blurBlk).supportsSelfBlur).toBe(false);
    expect(getLayerAnimationCapabilities(blurBlk).allowSelfBlur).toBe(false);
    expect(getLayerAnimationCapabilities(blurBlk).allow3DTilt).toBe(true);

    // 7. Lyrics styles + viewContext coherence (line blur only on flow/custom; AGSL only on custom; no line/word clocks on queuePage)
    const lyricsExp = createBaseLayer({
      id: 'cap-lyr-exp',
      name: 'Lyrics Expressive',
      type: 'lyrics',
      x: 20,
      y: 120,
      width: 350,
      height: 400,
      props: { lyricsStyle: 'expressive' },
    });
    const lyricsFlow = createBaseLayer({
      id: 'cap-lyr-flow',
      name: 'Lyrics Flow',
      type: 'lyrics',
      x: 20,
      y: 120,
      width: 350,
      height: 400,
      props: { lyricsStyle: 'flow' },
    });
    const lyricsCustom = createBaseLayer({
      id: 'cap-lyr-custom',
      name: 'Lyrics Custom',
      type: 'lyrics',
      x: 20,
      y: 120,
      width: 350,
      height: 400,
      props: { lyricsStyle: 'custom' },
    });
    expect(getLayerAppearanceCapabilities(lyricsExp).supportsLyricsLineBlur).toBe(false);
    expect(getLayerAppearanceCapabilities(lyricsExp).supportsLyricsAgsl).toBe(false);
    expect(getLayerAppearanceCapabilities(lyricsFlow).supportsLyricsLineBlur).toBe(true);
    expect(getLayerAppearanceCapabilities(lyricsFlow).supportsLyricsAgsl).toBe(false);
    expect(getLayerAppearanceCapabilities(lyricsCustom).supportsLyricsLineBlur).toBe(true);
    expect(getLayerAppearanceCapabilities(lyricsCustom).supportsLyricsAgsl).toBe(true);
    expect(getLayerAnimationCapabilities(lyricsFlow, 'lyricsPage').allowLyricsClocks).toBe(true);
    expect(getLayerAnimationCapabilities(vizBars, 'queuePage').allowLyricsClocks).toBe(false);
    expect(getLayerAnimationCapabilities(vizBars, 'queuePage').recommendedEvents).not.toContain('line');

    // 8. Progress, bottomBar(volume), controls
    const progBlk = createBaseLayer({
      id: 'cap-prog',
      name: 'Seekbar',
      type: 'progress',
      x: 24,
      y: 520,
      width: 340,
      height: 36,
    });
    const progAnim = getLayerAnimationCapabilities(progBlk);
    expect(progAnim.allowRotate).toBe(false);
    expect(progAnim.allow3DTilt).toBe(true);
    expect(progAnim.allowClickAnimation).toBe(false);
    expect(progAnim.allowedStarterIds).toEqual(['slide_fade', 'soft_pulse']);

    const volBar = createBaseLayer({
      id: 'cap-bbar-vol',
      name: 'Volume Bar',
      type: 'bottomBar',
      x: 20,
      y: 720,
      width: 350,
      height: 54,
      props: { bottomBarStyle: 'volume' },
    });
    expect(getLayerAppearanceCapabilities(volBar).supportsCorner).toBe(false);
    expect(getLayerAppearanceCapabilities(volBar).supportsGlass).toBe(false);
  });

  it('compiles box and shape gradientColors + gradientDir into valid Mochy colors + gradient props with 0 doc errors', async () => {
    const project = PRESET_PROJECTS.blankCanvas();
    project.layers = [
      createBaseLayer({
        id: 'grad-box',
        name: 'Box Degradado',
        type: 'box',
        x: 20,
        y: 100,
        width: 340,
        height: 160,
        corner: 20,
        props: {
          gradientColors: ['#FAD0C4', '#80F3A683', '#C4A0E8'],
          gradientDir: 'diagonal',
        },
      }),
      createBaseLayer({
        id: 'grad-shape',
        name: 'Shape Degradado',
        type: 'shape',
        x: 40,
        y: 300,
        width: 120,
        height: 120,
        props: {
          shapeKind: 'circle',
          gradientColors: ['#38BDF8', '#A855F7'],
        },
      }),
    ];

    const compiled = await compileMochyProject(project);
    const errors = compiled.issues.filter((i) => i.severity === 'error');
    expect(errors).toEqual([]);

    const manifest = compiled.manifest as Record<string, any>;
    const blocks = manifest.player.blocks[0].blocks;
    const boxOut = blocks.find((b: Record<string, any>) => b.type === 'box');
    const shapeWrapper = blocks.find((b: Record<string, any>) => b.blocks?.[0]?.type === 'shape');
    const shapeOut = shapeWrapper ? shapeWrapper.blocks[0] : blocks.find((b: Record<string, any>) => b.type === 'shape');

    expect(boxOut.colors).toEqual(['#FAD0C4', '#80F3A683', '#C4A0E8']);
    expect(boxOut.gradient).toBe('diagonal');
    expect(shapeOut.colors).toEqual(['#38BDF8', '#A855F7']);

    const docIssues = verifyManifestAgainstMochyDocs(manifest);
    expect(docIssues.filter((i) => i.severity === 'error')).toEqual([]);
  });

  it('wraps visualizer, bottomBar, and horizontal scroll widthless children with explicit corner:0 and preserves string media on ZIP import', async () => {
    const project = PRESET_PROJECTS.blankCanvas();
    const rowScrollGroup: LayerGroup = {
      id: 'grp-hscroll',
      name: 'Scroll Horizontal',
      visible: true,
      locked: false,
      layoutMode: 'scroll',
      scrollDirection: 'row',
      height: 120,
      gap: 12,
    };
    project.groups = [rowScrollGroup];
    project.layers = [
      createBaseLayer({
        id: 'viz-wrap',
        name: 'Visualizer',
        type: 'visualizer',
        x: 35,
        y: 360,
        width: 320,
        height: 48,
        corner: 18,
      }),
      createBaseLayer({
        id: 'bbar-wrap',
        name: 'Bottom Bar',
        type: 'bottomBar',
        x: 24,
        y: 680,
        width: 342,
        height: 64,
        corner: 24,
        filters: {
          ...DEFAULT_FILTERS,
          glassFrost: 18,
        },
        props: {
          bottomBarStyle: 'cards',
          fillColor: '#22FFFFFF',
        },
      }),
      createBaseLayer({
        id: 'scroll-title',
        name: 'Título Scroll',
        type: 'title',
        parentGroupId: rowScrollGroup.id,
        x: 20,
        y: 220,
        width: 240,
        height: 36,
        corner: 14,
      }),
      createBaseLayer({
        id: 'cov-vid',
        name: 'Cover Video',
        type: 'cover',
        x: 75,
        y: 40,
        width: 240,
        height: 240,
        corner: 24,
        props: {
          ...buildCoverMediaLayerPatch('video'),
        },
      }),
    ];

    const compiled = await compileMochyProject(project);
    expect(compiled.issues.filter((i) => i.severity === 'error')).toEqual([]);

    const rootChildren = (compiled.manifest as Record<string, any>).player.blocks[0].blocks as Record<string, any>[];
    const vizWrapper = rootChildren.find((b) => b.blocks?.[0]?.type === 'visualizer');
    expect(vizWrapper?.type).toBe('box');
    expect(vizWrapper?.corner).toBe(0);
    expect(vizWrapper?.width).toBe(320);

    const bbarWrapper = rootChildren.find((b) => b.blocks?.[0]?.type === 'bottomBar');
    expect(bbarWrapper?.type).toBe('box');
    expect(bbarWrapper?.corner).toBe(0);
    expect(bbarWrapper?.width).toBe(342);
    expect(bbarWrapper?.glass).toBeUndefined();
    expect(bbarWrapper?.blocks?.[0]?.glass).toBe(18);
    expect(bbarWrapper?.blocks?.[0]?.corner).toBe(24);

    const scrollWrapper = rootChildren.find((b) => b.blocks?.[0]?.type === 'scroll');
    const scrollNode = scrollWrapper?.blocks?.[0];
    expect(scrollNode?.type).toBe('scroll');
    expect(scrollNode?.direction).toBe('row');
    expect(scrollNode?.blocks?.[0]?.type).toBe('box');
    expect(scrollNode?.blocks?.[0]?.width).toBe(240);
    expect(scrollNode?.blocks?.[0]?.corner).toBe(0);
    expect(scrollNode?.blocks?.[0]?.blocks?.[0]?.type).toBe('title');

    const docIssues = verifyManifestAgainstMochyDocs(compiled.manifest as Record<string, unknown>);
    expect(docIssues.filter((i) => i.severity === 'error')).toEqual([]);

    // Re-import compiled ZIP and confirm string media ('video') is preserved
    const zip = new JSZip();
    zip.file('manifest.json', compiled.manifestJson);
    const buf = await zip.generateAsync({ type: 'arraybuffer' });
    const importedProject = await importMochyZipBuffer(buf);
    const importedCover = importedProject.layers.find((l) => l.type === 'cover');
    expect(importedCover).toBeDefined();
    expect(getCoverMediaModeFromProps(importedCover!.props)).toBe('video');

    // Manual JSON with doc-breaking widthless block width must be rejected on export
    const brokenManifest = structuredClone(compiled.manifest as Record<string, any>);
    brokenManifest.player.blocks[0].blocks.push({ type: 'title', width: 200 });
    await expect(
      exportMochyZip(project, JSON.stringify(brokenManifest))
    ).rejects.toThrow();
  });

  it('Spectral parity: dynamic cover tokens have 0 asset errors, Prism AGSL presets pass validation, and path gradients / custom lyrics round-trip', async () => {
    // 1. Cover Flow dynamic raster tokens produce 0 MISSING_IMAGE_ASSET / UNSAFE_ASSET_FILENAME errors
    const coverFlowProject = PRESET_PROJECTS.blankCanvas();
    coverFlowProject.layers = [
      createBaseLayer({
        id: 'cf-prev',
        name: 'Anterior ({prevCover})',
        type: 'raster',
        x: 24,
        y: 160,
        width: 120,
        height: 120,
        assetFilename: '{prevCover}',
      }),
      createBaseLayer({
        id: 'cf-next',
        name: 'Siguiente ({nextCover})',
        type: 'raster',
        x: 228,
        y: 160,
        width: 120,
        height: 120,
        assetFilename: '{nextCover}',
      }),
      createBaseLayer({
        id: 'cf-next2',
        name: '2.ª Siguiente ({next2Cover})',
        type: 'raster',
        x: 270,
        y: 168,
        width: 112,
        height: 112,
        assetFilename: '{next2Cover}',
      }),
      createBaseLayer({
        id: 'cf-cur',
        name: 'Carátula ({cover})',
        type: 'raster',
        x: 75,
        y: 120,
        width: 240,
        height: 240,
        assetFilename: '{cover}',
      }),
    ];

    const analysis = analyzeEditorLayers(
      coverFlowProject,
      coverFlowProject.layers,
      coverFlowProject.groups || []
    );
    for (const lid of ['cf-prev', 'cf-next', 'cf-next2', 'cf-cur']) {
      const diags = analysis.layerDiagnostics[lid] || [];
      expect(diags.filter((d) => d.code === 'MISSING_IMAGE_ASSET' || d.code === 'UNSAFE_ASSET_FILENAME')).toEqual([]);
    }

    // 2. All COMMUNITY_AGSL_PRESETS & LYRICS_AGSL_PRESETS pass validateAgslShader with 0 errors and 0 warnings
    for (const preset of COMMUNITY_AGSL_PRESETS) {
      const issues = validateAgslShader(preset.code, preset.filename, { requiresContentShader: false });
      expect(issues).toEqual([]);
    }
    for (const lyricsPreset of LYRICS_AGSL_PRESETS) {
      const issues = validateAgslShader(lyricsPreset.code, lyricsPreset.filename, { requiresContentShader: false });
      expect(issues).toEqual([]);
    }

    // 3. Prism multi-color path (colors[]) and custom lyrics (sung, lines, gap, anchor, fill.shader) compile cleanly & re-import
    const prismProj = PRESET_PROJECTS.blankCanvas();
    prismProj.layers = [
      createBaseLayer({
        id: 'prism-play-path',
        name: 'Play Arcoíris',
        type: 'path',
        x: 160,
        y: 520,
        width: 64,
        height: 64,
        props: {
          svgPathD: 'M8 5v14l11-7z',
          viewBox: '0 0 24 24',
          fillColor: '#FFFFFF',
          gradientColors: [...PRISM_RAINBOW_COLORS],
        },
      }),
      createBaseLayer({
        id: 'prism-lyrics',
        name: 'Letras Prisma',
        type: 'lyrics',
        x: 20,
        y: 80,
        width: 350,
        height: 260,
        props: {
          lyricsStyle: 'custom',
          fontSize: 22,
          color: 'inkSoft',
          activeColor: 'ink',
          sungColor: 'accent',
          lyricsLines: 4,
          lyricsGap: 14,
          lyricsAnchor: 0.4,
          pastBlur: 6,
          nextBlur: 4,
          lyricsFillShaderFile: LYRICS_AGSL_PRESETS[0].filename,
          lyricsFillShaderCode: LYRICS_AGSL_PRESETS[0].code,
        },
      }),
    ];

    const compiled = await compileMochyProject(prismProj);
    expect(compiled.issues.filter((i) => i.severity === 'error')).toEqual([]);
    const rootChildren = (compiled.manifest as Record<string, any>).player.blocks[0].blocks as Record<string, any>[];

    const pathBlk = rootChildren.find((b) => b.type === 'path');
    expect(pathBlk).toBeDefined();
    expect(pathBlk?.colors).toEqual(PRISM_RAINBOW_COLORS);
    expect(pathBlk?.fill).toBeUndefined();

    const lyricsWrapper = rootChildren.find((b) => b.blocks?.[0]?.type === 'lyrics');
    const lyricsBlk = lyricsWrapper?.blocks?.[0];
    expect(lyricsBlk).toBeDefined();
    expect(lyricsBlk?.style).toBe('custom');
    expect(lyricsBlk?.sung).toBe('accent');
    expect(lyricsBlk?.lines).toBe(4);
    expect(lyricsBlk?.gap).toBe(14);
    expect(lyricsBlk?.anchor).toBe(0.4);
    expect(lyricsBlk?.fill?.shader).toBe(LYRICS_AGSL_PRESETS[0].filename);

    const zip = new JSZip();
    zip.file('manifest.json', compiled.manifestJson);
    for (const asset of compiled.assets) {
      zip.file(asset.path, asset.data);
    }
    const buf = await zip.generateAsync({ type: 'arraybuffer' });
    const reimported = await importMochyZipBuffer(buf);

    const rePath = reimported.layers.find((l) => l.type === 'path');
    expect(rePath?.props.gradientColors).toEqual(PRISM_RAINBOW_COLORS);

    const reLyrics = reimported.layers.find((l) => l.type === 'lyrics');
    expect(reLyrics?.props.lyricsStyle).toBe('custom');
    expect(reLyrics?.props.sungColor).toBe('accent');
    expect(reLyrics?.props.lyricsLines).toBe(4);
    expect(reLyrics?.props.lyricsGap).toBe(14);
    expect(reLyrics?.props.lyricsAnchor).toBe(0.4);
    expect(reLyrics?.props.lyricsFillShaderFile).toBe(LYRICS_AGSL_PRESETS[0].filename);
  });

  it('generates and round-trips customizable Domo Prisma AGSL across all dome positions with 0 shader issues', async () => {
    const {
      DEFAULT_PRISM_DOME_CONFIG,
      generatePrismDomeAgsl,
      isPrismDomeShader,
      parsePrismDomeConfig,
    } = await import('../prismDomeGenerator');

    for (const position of ['bottom', 'top', 'both', 'center'] as const) {
      const cfg = {
        ...DEFAULT_PRISM_DOME_CONFIG,
        colors: ['#FF2E93', '#A855F7', '#38BDF8', '#22D3EE'] as [string, string, string, string],
        baseColor: '#04050B',
        position,
        height: 0.62,
        spread: 1.25,
        intensity: 1.4,
        softness: 0.85,
        speed: 1.75,
        audioReact: 1.5,
        coreGlow: 0.9,
      };
      const code = generatePrismDomeAgsl(cfg);
      expect(isPrismDomeShader('shaders/prism_dome.agsl', code)).toBe(true);
      expect(validateAgslShader(code, 'shaders/prism_dome.agsl', { requiresContentShader: false })).toEqual([]);

      const reparsed = parsePrismDomeConfig(code);
      expect(reparsed).toEqual(cfg);
    }

    const bgProj = PRESET_PROJECTS.blankCanvas();
    bgProj.includeBackgrounds = true;
    const customCode = generatePrismDomeAgsl({
      ...DEFAULT_PRISM_DOME_CONFIG,
      position: 'both',
      height: 0.55,
    });
    bgProj.backgrounds = [
      {
        id: 'bg-prism-custom',
        type: 'shader',
        shaderFile: 'shaders/prism_dome.agsl',
        shaderCode: customCode,
      },
    ];
    const compiled = await compileMochyProject(bgProj);
    expect(compiled.issues.filter((i) => i.severity === 'error')).toEqual([]);
    const shaderAsset = compiled.assets.find((a) => a.path === 'shaders/prism_dome.agsl');
    expect(shaderAsset).toBeDefined();
  });

  it('starts blankCanvas with only the player enabled and all optional modules off by default', () => {
    const blank = PRESET_PROJECTS.blankCanvas();
    expect(blank.includeMenus).toBe(false);
    expect(blank.includeBackgrounds).toBe(false);
    expect(blank.mini?.enabled).toBe(false);
    expect(blank.bar.enabled).toBe(false);
    expect(blank.glass.enabled).toBe(false);
    expect(blank.floating.enabled).toBe(false);
    expect(blank.lyricsPage?.enabled).toBe(false);
    expect(blank.queuePage?.enabled).toBe(false);
    expect(blank.theme?.enabled).toBe(false);
    expect(Boolean(blank.theme?.startup?.enabled)).toBe(false);
  });

  it('wraps artist in box with action:"artist" & softpress when enabled, while keeping text-only artist flat', async () => {
    const project = PRESET_PROJECTS.blankCanvas();
    const interactiveArtist = createBaseLayer({
      id: 'artist-action-1',
      name: 'Interactive Artist',
      type: 'artist',
      x: 32,
      y: 498,
      width: 260,
      height: 26,
      clickAnimation: 'softpress',
      clickDuration: 340,
      props: {
        fontSize: 16,
        fontWeight: 'medium',
        color: 'inkSoft',
        align: 'start',
        callerType: 'action',
        action: 'artist',
      },
    });
    const plainArtist = createBaseLayer({
      id: 'artist-plain-2',
      name: 'Plain Artist',
      type: 'artist',
      x: 32,
      y: 530,
      width: 260,
      height: 24,
      props: {
        fontSize: 14,
        fontWeight: 'normal',
        color: 'inkSoft',
        align: 'start',
      },
    });
    project.layers = [interactiveArtist, plainArtist];

    const analysis = analyzeEditorLayers(project, project.layers, project.groups, 'player');
    expect(analysis.layerDiagnostics['artist-action-1']?.filter((d) => d.severity === 'error') ?? []).toEqual([]);

    const compiled = await compileMochyProject(project);
    expect(compiled.issues.filter((i) => i.severity === 'error')).toEqual([]);
    const manifest = compiled.manifest as Record<string, any>;
    expect(verifyManifestAgainstMochyDocs(manifest).filter((f) => f.severity === 'error')).toEqual([]);

    const rootChildren = manifest.player?.blocks?.[0]?.blocks as Array<Record<string, any>>;
    const wrapped = rootChildren.find((b) => b.type === 'box' && b.action === 'artist');
    expect(wrapped).toBeDefined();
    expect(wrapped?.blocks?.[0]?.type).toBe('artist');
    const kfKey = wrapped?.on?.open?.keyframes as string;
    expect(kfKey).toContain('softpress');
    expect(manifest.player?.keyframes?.[kfKey]?.['35%']?.scale).toBe(0.86);

    const plainArtistWrapper = rootChildren.find(
      (b) => b.type === 'box' && !b.action && b.blocks?.[0]?.type === 'artist'
    );
    expect(plainArtistWrapper).toBeDefined();
    expect(plainArtistWrapper?.on).toBeUndefined();
    expect(plainArtistWrapper?.blocks?.[0]?.action).toBeUndefined();
  });

  it('compiles and round-trips standalone theme.startup without requiring full RetroCRT chrome', async () => {
    const project = PRESET_PROJECTS.blankCanvas();
    project.theme = {
      ...DEFAULT_THEME_CONFIG(),
      enabled: false,
      startup: {
        enabled: true,
        power: 1150,
        typeSpeed: 34,
        hold: 650,
        cursor: false,
        lines: ['MOON LIGHTS', 'simple, clean, perfect?'],
        shaderFile: 'shaders/boot.agsl',
        shaderCode: DEFAULT_MOONRISE_BOOT_AGSL,
      },
    };

    const compiled = await compileMochyProject(project);
    expect(compiled.issues.filter((i) => i.severity === 'error')).toEqual([]);
    const manifest = compiled.manifest as Record<string, any>;
    expect(manifest.theme).toBeDefined();
    expect(manifest.theme.corners).toBeUndefined();
    expect(manifest.theme.colors).toBeUndefined();
    expect(manifest.theme.startup?.shader).toBe('shaders/boot.agsl');
    expect(manifest.theme.startup?.cursor).toBe(false);
    expect(verifyManifestAgainstMochyDocs(manifest).filter((f) => f.severity === 'error')).toEqual([]);

    const zip = new JSZip();
    zip.file('manifest.json', compiled.manifestJson);
    for (const asset of compiled.assets) {
      zip.file(asset.path, asset.data);
    }
    const buf = await zip.generateAsync({ type: 'arraybuffer' });
    const reimported = await importMochyZipBuffer(buf);
    expect(reimported.theme?.enabled).toBe(false);
    expect(reimported.theme?.startup?.enabled).toBe(true);
    expect(reimported.theme?.startup?.shaderFile).toBe('shaders/boot.agsl');
    expect(reimported.theme?.startup?.lines).toEqual(['MOON LIGHTS', 'simple, clean, perfect?']);
  });

  it('compiles Moon Lights Minimal preset & validates Moon Lights reference manifest with 0 doc errors', async () => {
    const preset = PRESET_PROJECTS.moonLights();
    const compiled = await compileMochyProject(preset);
    expect(compiled.issues.filter((i) => i.severity === 'error')).toEqual([]);
    expect(verifyManifestAgainstMochyDocs(compiled.manifest as Record<string, any>).filter((f) => f.severity === 'error')).toEqual([]);

    const refDir = path.resolve(process.cwd(), 'Skin/moon_lights_2_22_14');
    const refPath = path.join(refDir, 'manifest.json');
    if (fs.existsSync(refPath)) {
      const refManifest = JSON.parse(fs.readFileSync(refPath, 'utf-8')) as Record<string, unknown>;
      const unknownSchemaErrors = verifyManifestAgainstMochyDocs(refManifest).filter(
        (f) => f.severity === 'error' && /header|pages|startup/i.test(f.jsonPath)
      );
      expect(unknownSchemaErrors).toEqual([]);

      const zip = new JSZip();
      const walk = (cur: string, relBase: string) => {
        for (const entry of fs.readdirSync(cur, { withFileTypes: true })) {
          const full = path.join(cur, entry.name);
          const rel = relBase ? `${relBase}/${entry.name}` : entry.name;
          if (entry.isDirectory()) walk(full, rel);
          else zip.file(rel, fs.readFileSync(full));
        }
      };
      walk(refDir, '');
      const u8 = await zip.generateAsync({ type: 'uint8array' });
      const imported = await importMochyZipBuffer(new Uint8Array(u8).buffer);
      expect(imported.theme?.startup?.enabled).toBe(true);
      expect(imported.theme?.startup?.shaderFile).toBe('shaders/boot.agsl');
      expect(imported.fontRegular?.name).toBe('Inter-Regular.otf');
      expect(imported.fontBold?.name).toBe('Inter-SemiBold.otf');
    }
  });

  it('keeps button capabilities coherent between presets and scratch UI and compiles box chrome for filled/chromed icon buttons', async () => {
    const hubHistoryBtn = createBaseLayer({
      id: 'hub-history-btn',
      name: 'Botón Ant. escuchada',
      type: 'button',
      x: 30,
      y: 582,
      width: 46,
      height: 46,
      corner: 16,
      filters: { glassFrost: 14, blur: 0, dropShadow: true, progressiveBlur: 'none', progressiveBlurRadius: 24 },
      props: {
        callerType: 'route',
        route: 'history',
        buttonKind: 'icon',
        color: '#FFFFFF',
        fillColor: '#2EFFFFFF',
        strokeWidth: 0.75,
        strokeColor: '#44FFFFFF',
      },
    });

    const caps = getLayerAppearanceCapabilities(hubHistoryBtn);
    expect(caps.isButtonIconOnly).toBe(false);
    expect(caps.isButtonBoxCompiled).toBe(true);
    expect(caps.supportsCorner).toBe(true);
    expect(caps.supportsStroke).toBe(true);
    expect(caps.supportsGlass).toBe(true);
    expect(caps.supportsShadow).toBe(true);
    expect(doesButtonNeedBoxChromeWrapper(hubHistoryBtn)).toBe(true);
    expect(computeLayerOwnExtraContainers(hubHistoryBtn, true)).toBe(1);

    const flatChipBtn = createBaseLayer({
      id: 'flat-chip-btn',
      name: 'Botón Circular Simple',
      type: 'button',
      x: 170,
      y: 620,
      width: 48,
      height: 48,
      corner: 24,
      props: {
        callerType: 'action',
        action: 'next',
        buttonKind: 'icon',
        fillColor: '#24FFFFFF',
      },
    });
    const flatCaps = getLayerAppearanceCapabilities(flatChipBtn);
    expect(flatCaps.isButtonIconOnly).toBe(false);
    expect(flatCaps.isButtonBoxCompiled).toBe(true);
    expect(flatCaps.supportsCorner).toBe(true);
    expect(doesButtonNeedBoxChromeWrapper(flatChipBtn)).toBe(false);
    expect(computeLayerOwnExtraContainers(flatChipBtn, true)).toBe(0);

    const gradientBtn = createBaseLayer({
      id: 'grad-icon-btn',
      name: 'Botón Degradado',
      type: 'button',
      x: 240,
      y: 620,
      width: 52,
      height: 44,
      corner: 14,
      props: {
        callerType: 'action',
        action: 'songDetails',
        buttonKind: 'icon',
        gradientColors: ['#6638BDF8', '#66A855F7'],
        gradientDir: 'diagonal',
      },
    });
    expect(doesButtonNeedBoxChromeWrapper(gradientBtn)).toBe(true);

    const project = PRESET_PROJECTS.blankCanvas();
    project.layers = [hubHistoryBtn, flatChipBtn, gradientBtn];
    const compiled = await compileMochyProject(project);
    expect(compiled.issues.filter((i) => i.severity === 'error')).toEqual([]);

    const manifest = compiled.manifest as Record<string, any>;
    expect(verifyManifestAgainstMochyDocs(manifest).filter((f) => f.severity === 'error')).toEqual([]);

    const blocks = (manifest.player?.blocks?.[0]?.blocks || []) as Record<string, any>[];
    expect(blocks[0].type).toBe('box');
    expect(blocks[0].direction).toBe('row');
    expect(blocks[0].corner).toBe(16);
    expect(blocks[0].glass).toBe(14);
    expect(blocks[0].stroke).toBe(0.75);
    expect(blocks[0].strokeColor).toBe('#44FFFFFF');
    expect(blocks[0].shadow).toBe(true);
    expect(blocks[0].route).toBe('history');
    expect(blocks[0].blocks[1].type).toBe('button');
    expect(blocks[0].blocks[1].fill).toBe('#00000000');

    expect(blocks[1].type).toBe('button');
    expect(blocks[1].fill).toBe('#24FFFFFF');

    expect(blocks[2].type).toBe('box');
    expect(blocks[2].direction).toBe('row');
    expect(blocks[2].colors).toEqual(['#6638BDF8', '#66A855F7']);
    expect(blocks[2].gradient).toBe('diagonal');
    expect(blocks[2].action).toBe('songDetails');
  });

  it('compila los 9 estilos de visualizador (5 nativos + 4 AGSL) con 0 errores y personalizacion intacta', async () => {
    const styles = [
      'bars',
      'mirror',
      'wave',
      'dots',
      'ring',
      'gradient',
      'glow',
      'dual',
      'segments',
    ] as const;

    const layers: LayerNode[] = styles.map((st, idx) =>
      createBaseLayer({
        id: `viz-9-${st}`,
        name: `Espectro ${st}`,
        type: 'visualizer',
        x: 24,
        y: 60 + idx * 72,
        width: st === 'ring' ? 96 : 310,
        height: st === 'ring' ? 96 : 64,
        corner: 12,
        props: {
          vizStyle: st,
          vizCount: st === 'ring' ? 24 : 20,
          vizFill: 0.72,
          vizRound: st !== 'segments',
          color: idx % 2 === 0 ? 'played' : '#38BDF8',
          activeColor: '#EC4899',
          trackColor: '#22FFFFFF',
        },
      })
    );

    const project = PRESET_PROJECTS.blankCanvas();
    project.layers = layers;
    const compiled = await compileMochyProject(project);
    expect(compiled.issues.filter((i) => i.severity === 'error')).toEqual([]);
    expect(
      compiled.issues.filter((i) => i.code === 'SHADER_UNKNOWN_UNIFORM' || i.code === 'SHADER_GLSL_SYNTAX')
    ).toEqual([]);

    const manifest = compiled.manifest as Record<string, any>;
    expect(verifyManifestAgainstMochyDocs(manifest).filter((f) => f.severity === 'error')).toEqual([]);

    const blocks = (manifest.player?.blocks?.[0]?.blocks || []) as Record<string, any>[];
    expect(blocks).toHaveLength(9);

    // First 5 compile to native Mochy visualizer wrapped with width in stack
    for (let i = 0; i < 5; i++) {
      expect(blocks[i].type).toBe('box');
      expect(blocks[i].blocks[0].type).toBe('visualizer');
      expect(blocks[i].blocks[0].style).toBe(styles[i]);
      expect(blocks[i].blocks[0].fill).toBe(0.72);
      expect(blocks[i].blocks[0].round).toBe(true);
    }

    // Last 4 compile directly to valid AGSL shader blocks + matching shaders/*.agsl ZIP assets
    const shaderAssets = compiled.assets.filter((a) => a.path.startsWith('shaders/viz_'));
    expect(shaderAssets).toHaveLength(4);
    for (let i = 5; i < 9; i++) {
      expect(blocks[i].type).toBe('shader');
      expect(typeof blocks[i].shader).toBe('string');
      expect(blocks[i].width).toBe(310);
      expect(blocks[i].height).toBe(64);
      expect(blocks[i].corner).toBe(12);
      const asset = compiled.assets.find((a) => a.path === blocks[i].shader);
      expect(asset).toBeDefined();
      const shaderSrc = String(asset?.data || '');
      expect(shaderSrc).toContain('half4 main(float2 p)');
      expect(validateAgslShader(shaderSrc, blocks[i].shader, { requiresContentShader: false })).toEqual([]);
    }

    // Capability checks: rich AGSL visualizers support corner editing
    expect(getLayerAppearanceCapabilities(layers[5]).supportsCorner).toBe(true);
    expect(getLayerAppearanceCapabilities(layers[0]).supportsCorner).toBe(false);
    expect(computeLayerOwnExtraContainers(layers[5], true)).toBe(0);
    expect(computeLayerOwnExtraContainers(layers[0], true)).toBe(1);
  });
});
