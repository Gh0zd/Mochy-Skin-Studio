import { LayerNode, LayerType, MochyProject, ValidationIssue } from '../types/mochy';

export interface ExportFidelityFinding {
  code: 'FIELD_NOT_EXPORTED';
  severity: 'warning';
  view: 'player' | 'mini' | 'lyricsPage' | 'queuePage';
  layerId: string;
  layerName: string;
  layerType: LayerType;
  field: string;
  reason: string;
}

type AnyBlock = Record<string, unknown>;

const TYPE_MAP_TO_MOCHY: Partial<Record<LayerType, string[]>> = {
  cover: ['cover'],
  raster: ['image'],
  box: ['box'],
  shape: ['box', 'row', 'column', 'line'],
  path: ['path', 'image'],
  button: ['button', 'box'],
  title: ['title'],
  artist: ['artist'],
  album: ['album'],
  text: ['text'],
  time: ['time'],
  progress: ['progress', 'slider'],
  volume: ['volume', 'slider'],
  visualizer: ['visualizer', 'spectrum', 'shader', 'box'],
  controls: ['controls'],
  lyrics: ['lyrics'],
  queue: ['queue'],
  bottomBar: ['bottomBar', 'row', 'box', 'volume'],
  blur: ['blur', 'box'],
  shader: ['shader', 'box'],
  row: ['row'],
  column: ['column'],
  stack: ['stack'],
  scroll: ['scroll'],
};

interface IndexedBlock {
  block: AnyBlock;
  /** Enclosing single-child `box` wrapper(s) emitted by finalizeLeafOrChromeBlock. */
  wrappers: AnyBlock[];
}

function flattenManifestBlocks(rootBlocks: unknown): IndexedBlock[] {
  const out: IndexedBlock[] = [];
  const visit = (list: unknown, ancestorWrappers: AnyBlock[]) => {
    if (!Array.isArray(list)) return;
    for (const item of list) {
      if (!item || typeof item !== 'object') continue;
      const b = item as AnyBlock;
      out.push({ block: b, wrappers: ancestorWrappers });
      const nestedBlocks = Array.isArray(b.blocks) ? b.blocks : null;
      const nestedChildren = Array.isArray(b.children) ? b.children : null;
      const isSingleChildBoxWrapper =
        b.type === 'box' && nestedBlocks !== null && nestedBlocks.length === 1 && !nestedChildren;
      const nextWrappers = isSingleChildBoxWrapper
        ? [...ancestorWrappers, b]
        : [];
      if (nestedBlocks) visit(nestedBlocks, nextWrappers);
      if (nestedChildren) visit(nestedChildren, []);
    }
  };
  visit(rootBlocks, []);
  return out;
}

function collectPosePropsFromBlock(
  block: AnyBlock,
  keyframesMap: Record<string, unknown>
): Set<string> {
  const props = new Set<string>();
  const scanPose = (pose: unknown) => {
    if (!pose || typeof pose !== 'object') return;
    for (const [k, v] of Object.entries(pose as Record<string, unknown>)) {
      if (v !== undefined && v !== null) props.add(k);
    }
  };
  const scanKeyframeDef = (kf: unknown) => {
    if (typeof kf === 'string') {
      const resolved = keyframesMap[kf];
      if (resolved && typeof resolved === 'object') {
        for (const frame of Object.values(resolved as Record<string, unknown>)) {
          scanPose(frame);
        }
      }
      return;
    }
    if (kf && typeof kf === 'object') {
      for (const frame of Object.values(kf as Record<string, unknown>)) {
        scanPose(frame);
      }
    }
  };
  const scanAnimateEntry = (entry: unknown) => {
    if (!entry) return;
    if (Array.isArray(entry)) {
      entry.forEach(scanAnimateEntry);
      return;
    }
    if (typeof entry === 'object') {
      const e = entry as Record<string, unknown>;
      if (e.keyframes) scanKeyframeDef(e.keyframes);
    }
  };
  scanAnimateEntry(block.animate);
  scanAnimateEntry(block.enter);
  if (block.states && typeof block.states === 'object') {
    for (const st of Object.values(block.states as Record<string, unknown>)) {
      scanPose(st);
    }
  }
  return props;
}

function isStaticBakedRaster(layer: LayerNode): boolean {
  if (layer.type !== 'raster' || !layer.rasterDataUrl) return false;
  if (/^data:image\/gif/i.test(layer.rasterDataUrl)) return false;
  if (/^\{[a-zA-Z0-9_]+\}$/.test((layer.assetFilename || '').trim())) return false;
  return Math.abs(layer.rotateX ?? 0) <= 45 && Math.abs(layer.rotateY ?? 0) <= 45;
}

function blockHasFieldAnywhere(block: AnyBlock, predicate: (b: AnyBlock) => boolean): boolean {
  if (predicate(block)) return true;
  if (Array.isArray(block.blocks)) {
    for (const child of block.blocks) {
      if (child && typeof child === 'object' && blockHasFieldAnywhere(child as AnyBlock, predicate)) {
        return true;
      }
    }
  }
  return false;
}

function findMatchingBlocks(
  layer: LayerNode,
  candidates: IndexedBlock[]
): IndexedBlock[] {
  const expectedTypes = TYPE_MAP_TO_MOCHY[layer.type] || [layer.type];
  const byType = candidates.filter(
    ({ block }) => typeof block.type === 'string' && expectedTypes.includes(block.type)
  );
  if (byType.length === 0) return [];
  if (layer.part) {
    const byPart = byType.filter(
      ({ block, wrappers }) =>
        block.part === layer.part || wrappers.some((w) => w.part === layer.part)
    );
    if (byPart.length > 0) return byPart;
  }
  if (layer.type === 'text' && layer.props.text) {
    const txt = layer.props.text.trim();
    const byText = byType.filter(
      ({ block }) => typeof block.text === 'string' && block.text.trim() === txt
    );
    if (byText.length > 0) return byText;
  }
  return byType;
}

function auditLayerList(
  layers: LayerNode[],
  view: ExportFidelityFinding['view'],
  rootBlocks: unknown,
  keyframesMap: Record<string, unknown>,
  findings: ExportFidelityFinding[]
) {
  const allBlocks = flattenManifestBlocks(rootBlocks);
  const allKeyframesText = JSON.stringify(keyframesMap);

  const push = (layer: LayerNode, field: string, reason: string) => {
    findings.push({
      code: 'FIELD_NOT_EXPORTED',
      severity: 'warning',
      view,
      layerId: layer.id,
      layerName: layer.name,
      layerType: layer.type,
      field,
      reason,
    });
  };

  for (const layer of layers) {
    if (!layer.visible && !layer.when) continue;

    const matchedEntries = findMatchingBlocks(layer, allBlocks);
    if (matchedEntries.length === 0) {
      push(
        layer,
        'block',
        `La capa "${layer.name}" (${layer.type}) no tiene un bloque equivalente en ${view}.blocks del manifest.`
      );
      continue;
    }
    const matches = matchedEntries.flatMap(({ block, wrappers }) => [block, ...wrappers]);

    const anyMatch = (fn: (b: AnyBlock) => boolean) =>
      matches.some((b) => blockHasFieldAnywhere(b, fn));

    // Check scalar transforms
    if (Math.abs((layer.opacity ?? 1) - 1) > 0.01) {
      if (!anyMatch((b) => typeof b.opacity === 'number')) {
        push(layer, 'opacity', `Opacidad (${layer.opacity}) no apareció en el bloque exportado.`);
      }
    }
    if (Math.abs(layer.rotate ?? 0) >= 1) {
      if (!anyMatch((b) => typeof b.rotate === 'number')) {
        push(layer, 'rotate', `Rotación 2D (${layer.rotate}°) no apareció en el bloque exportado.`);
      }
    }
    if (Math.abs((layer.scale ?? 1) - 1) > 0.02) {
      if (!anyMatch((b) => typeof b.scale === 'number')) {
        push(layer, 'scale', `Escala (${layer.scale}x) no apareció en el bloque exportado.`);
      }
    }
    if ((layer.filters?.blur ?? 0) > 0 && layer.type !== 'blur') {
      if (!anyMatch((b) => typeof b.blur === 'number' && b.blur > 0)) {
        push(layer, 'blur', `Desenfoque (${layer.filters.blur} dp) no apareció en el bloque exportado.`);
      }
    }

    // Check 3D tilt (rotateX / rotateY)
    const hasRx = Math.abs(layer.rotateX ?? 0) >= 0.5;
    const hasRy = Math.abs(layer.rotateY ?? 0) >= 0.5;
    if ((hasRx || hasRy) && !isStaticBakedRaster(layer)) {
      const hasPoseInMatch = matches.some((b) => {
        const poseProps = collectPosePropsFromBlock(b, keyframesMap);
        return (!hasRx || poseProps.has('rotateX')) && (!hasRy || poseProps.has('rotateY'));
      });
      if (!hasPoseInMatch) {
        const rxOk = !hasRx || allKeyframesText.includes('"rotateX"');
        const ryOk = !hasRy || allKeyframesText.includes('"rotateY"');
        if (!rxOk || !ryOk) {
          push(
            layer,
            hasRx && hasRy ? 'rotateX/rotateY' : hasRx ? 'rotateX' : 'rotateY',
            'Inclinación 3D configurada, pero no se encontró pose rotateX/rotateY en animate/keyframes del manifest.'
          );
        }
      }
    }

    // Check non-exportable `perspective` on dynamic/non-baked blocks
    if (
      (hasRx || hasRy) &&
      !isStaticBakedRaster(layer) &&
      layer.perspective !== undefined &&
      Math.round(layer.perspective) !== 800
    ) {
      push(
        layer,
        'perspective',
        `El campo perspective (${Math.round(layer.perspective)} px) no existe en Mochy (cámara fija 14 * density); solo afecta a rasters estáticos horneados o la vista previa.`
      );
    }

    // Check animations
    if (layer.animate) {
      if (!anyMatch((b) => Boolean(b.animate))) {
        push(
          layer,
          'animate',
          `Animación "${layer.animate}" configurada pero el bloque exportado no tiene campo animate.`
        );
      }
    }

    // Check enter transition
    if (layer.enter || layer.enterOnSong) {
      if (!anyMatch((b) => Boolean(b.enter))) {
        push(
          layer,
          'enter',
          `Entrada "${layer.enter || 'fade'}" configurada pero el bloque exportado no tiene campo enter.`
        );
      }
    }

    // Check states
    if (layer.states && layer.states.length > 0) {
      if (!anyMatch((b) => Boolean(b.states && typeof b.states === 'object'))) {
        push(
          layer,
          'states',
          `${layer.states.length} estado(s) configurado(s) pero el bloque exportado no incluye states.`
        );
      }
    }

    // Check glass frost
    if ((layer.filters?.glassFrost ?? 0) > 0) {
      if (!anyMatch((b) => b.glass !== undefined || b.blur !== undefined)) {
        push(
          layer,
          'glassFrost',
          `Cristal esmerilado (${layer.filters.glassFrost} dp) no se reflejó en glass/blur del bloque exportado.`
        );
      }
    }

    // Check dropShadow
    if (layer.filters?.dropShadow) {
      if (!anyMatch((b) => Boolean(b.shadow))) {
        push(
          layer,
          'dropShadow',
          'Sombra (dropShadow) activada pero no se exportó en shadow del bloque.'
        );
      }
    }

    // Check type-specific styles
    if (layer.type === 'visualizer' && layer.props.vizStyle) {
      const style = layer.props.vizStyle;
      const isAgsl = style === 'gradient' || style === 'glow' || style === 'dual' || style === 'segments';
      const styleFound = anyMatch((b) =>
        isAgsl ? typeof b.shader === 'string' : b.style === style || b.type === 'visualizer'
      );
      if (!styleFound) {
        push(layer, 'vizStyle', `Estilo de visualizador "${style}" no encontrado en el bloque exportado.`);
      }
    }

    if (layer.type === 'progress' && layer.props.barStyle) {
      const style = layer.props.barStyle;
      const isAgsl =
        style === 'gradient' ||
        style === 'glass' ||
        style === 'glow' ||
        style === 'segments' ||
        style === 'wavy';
      const ok = anyMatch((b) =>
        isAgsl ? Boolean(b.shader || b.track || b.progress || b.type === 'progress') : Boolean(b.style || b.type === 'progress')
      );
      if (!ok) {
        push(layer, 'barStyle', `Estilo de progreso "${style}" no encontrado en el bloque exportado.`);
      }
    }
  }
}

export function auditExportFidelity(
  project: MochyProject,
  manifest: Record<string, unknown>
): ExportFidelityFinding[] {
  const findings: ExportFidelityFinding[] = [];
  const player = (manifest.player || {}) as Record<string, unknown>;
  const keyframesMap = {
    ...((player.keyframes && typeof player.keyframes === 'object'
      ? player.keyframes
      : {}) as Record<string, unknown>),
  };

  if (Array.isArray(player.blocks)) {
    auditLayerList(project.layers || [], 'player', player.blocks, keyframesMap, findings);
  }

  if (project.mini?.enabled && manifest.mini && typeof manifest.mini === 'object') {
    const mini = manifest.mini as Record<string, unknown>;
    const miniKf = {
      ...keyframesMap,
      ...((mini.keyframes && typeof mini.keyframes === 'object'
        ? mini.keyframes
        : {}) as Record<string, unknown>),
    };
    auditLayerList(project.mini.layers || [], 'mini', mini.blocks, miniKf, findings);
  }

  return findings;
}

export function fidelityFindingsToValidationIssues(
  findings: ExportFidelityFinding[]
): ValidationIssue[] {
  return findings.map((f) => ({
    severity: 'warning',
    code: f.code,
    layerId: f.layerId,
    field: f.field,
    target: `${f.view}.${f.layerName}.${f.field}`,
    message: `[${f.code}] ${f.layerName} (${f.field}): ${f.reason}`,
  }));
}
