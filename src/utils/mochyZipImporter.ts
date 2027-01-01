import JSZip from 'jszip';
import {
  AnimateClock,
  AnimateLoopSpec,
  AnimatePreset,
  BackgroundLayerConfig,
  BarIdleAnim,
  BarPressAnim,
  BarSelectAnim,
  ClickAnimationPreset,
  DEFAULT_FILTERS,
  EnterPreset,
  LayerEventAnimation,
  LayerGroup,
  LayerNode,
  LayerStateEntry,
  LayerType,
  MochyActionItem,
  MochyBarTab,
  MochyCallerFields,
  MochyEasingPreset,
  MochyEventName,
  MochyMenuItem,
  MochyProject,
  MochySettingDef,
} from '../types/mochy';
import {
  createBaseLayer,
  DEFAULT_AURORA_AGSL,
  DEFAULT_LIQUID_GLASS_AGSL,
  DEFAULT_LYRICS_PAGE,
  DEFAULT_MENU_ITEMS,
  DEFAULT_MENU_STYLE,
  DEFAULT_MINI_CONFIG,
  DEFAULT_QUEUE_PAGE,
  DEFAULT_SHEETS_CONFIG,
  DEFAULT_SHEET_STYLE,
  DEFAULT_THEME_CONFIG,
  PRESET_PROJECTS,
} from '../data/presets';
import {
  BAR_IDLE_OPTIONS,
  BAR_PRESS_OPTIONS,
  BAR_SELECT_OPTIONS,
  parseBarAnimId,
} from './barAnimations';
import { parseBarShaderConfig } from './barShaderGenerator';

const MIME_BY_EXT: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  ttf: 'font/ttf',
  otf: 'font/otf',
};

const KNOWN_LOOP_PRESETS = new Set<string>([
  'float',
  'sway',
  'breathe',
  'pulse',
  'spin',
  'beat',
  'shake',
  'drift',
  'zoom',
  'jelly',
  'heartbeat',
  'bob',
  'twinkle',
  'orbit',
  'tilt3d',
  'tick',
  'flicker',
]);

const KNOWN_EASINGS = new Set<string>([
  'linear',
  'smooth',
  'easeIn',
  'easeOut',
  'easeInOut',
  'back',
  'bounce',
  'elastic',
]);

const KNOWN_CLOCKS = new Set<string>([
  'time',
  'progress',
  'level',
  'bass',
  'mid',
  'treble',
  'line',
  'word',
]);

function inferMime(path: string): string {
  const ext = path.split('.').pop()?.toLowerCase() || '';
  return MIME_BY_EXT[ext] || 'application/octet-stream';
}

function asString(val: unknown, fallback = ''): string {
  if (typeof val === 'string') return val;
  if (typeof val === 'number' || typeof val === 'boolean') return String(val);
  return fallback;
}

function asNumber(val: unknown, fallback: number): number {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string') {
    const n = Number(val);
    if (Number.isFinite(n)) return n;
  }
  return fallback;
}

function asBool(val: unknown, fallback: boolean): boolean {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'string') {
    if (val.toLowerCase() === 'true') return true;
    if (val.toLowerCase() === 'false') return false;
  }
  return fallback;
}

function parseCallerFields(obj: Record<string, unknown>): MochyCallerFields {
  if (typeof obj.action === 'string') return { callerType: 'action', action: obj.action };
  if (typeof obj.sheet === 'string') return { callerType: 'sheet', sheet: obj.sheet };
  if (typeof obj.sheetPage === 'string') return { callerType: 'sheetPage', sheetPage: obj.sheetPage };
  if (typeof obj.openSheet === 'string') return { callerType: 'openSheet', openSheet: obj.openSheet };
  if (typeof obj.route === 'string') return { callerType: 'route', route: obj.route };
  if (typeof obj.toggle === 'string') return { callerType: 'toggle', toggle: obj.toggle };
  if (obj.set && typeof obj.set === 'object') {
    const s = obj.set as Record<string, unknown>;
    return { callerType: 'set', setKey: asString(s.key), setValue: asString(s.value) };
  }
  if (typeof obj.toggleSetting === 'string') {
    return { callerType: 'toggleSetting', toggleSetting: obj.toggleSetting };
  }
  if (obj.setSetting && typeof obj.setSetting === 'object') {
    const s = obj.setSetting as Record<string, unknown>;
    return {
      callerType: 'setSetting',
      setSettingKey: asString(s.key),
      setSettingValue: asString(s.value),
    };
  }
  if (typeof obj.link === 'string') return { callerType: 'link', link: obj.link };
  if (typeof obj.page === 'string') return { callerType: 'page', page: obj.page };
  if (typeof obj.search === 'string') return { callerType: 'search', search: obj.search };
  return {};
}

function parseSingleLoop(entry: unknown): AnimateLoopSpec | null {
  if (typeof entry === 'string') {
    if (KNOWN_LOOP_PRESETS.has(entry)) {
      return { preset: entry as AnimatePreset };
    }
    return { preset: '', keyframes: entry };
  }
  if (entry && typeof entry === 'object') {
    const o = entry as Record<string, unknown>;
    const rawType = asString(o.type);
    const kfName = asString(o.keyframes);
    const preset = KNOWN_LOOP_PRESETS.has(rawType)
      ? (rawType as AnimatePreset)
      : KNOWN_LOOP_PRESETS.has(kfName)
      ? (kfName as AnimatePreset)
      : '';
    return {
      preset,
      keyframes: kfName || undefined,
      clock: KNOWN_CLOCKS.has(asString(o.clock)) ? (o.clock as AnimateClock) : 'time',
      speed: typeof o.speed === 'number' ? o.speed : undefined,
      amount: typeof o.amount === 'number' ? o.amount : undefined,
      duration: typeof o.duration === 'number' ? o.duration : undefined,
      repeat:
        o.repeat === 'pingpong' || o.repeat === 'once' || o.repeat === 'loop'
          ? o.repeat
          : undefined,
      easing: KNOWN_EASINGS.has(asString(o.easing)) ? (o.easing as MochyEasingPreset) : undefined,
      run: o.run === 'always' ? 'always' : 'playing',
    };
  }
  return null;
}

function parseStatesMap(rawStates: unknown): LayerStateEntry[] | undefined {
  if (!rawStates || typeof rawStates !== 'object' || Array.isArray(rawStates)) return undefined;
  const list: LayerStateEntry[] = [];
  for (const [when, val] of Object.entries(rawStates as Record<string, unknown>)) {
    if (!val || typeof val !== 'object') continue;
    const p = val as Record<string, unknown>;
    list.push({
      when,
      ...(typeof p.scale === 'number' ? { scale: p.scale } : {}),
      ...(typeof p.scaleX === 'number' ? { scaleX: p.scaleX } : {}),
      ...(typeof p.scaleY === 'number' ? { scaleY: p.scaleY } : {}),
      ...(typeof p.opacity === 'number' ? { opacity: p.opacity } : {}),
      ...(typeof p.x === 'number' ? { x: p.x } : {}),
      ...(typeof p.y === 'number' ? { y: p.y } : {}),
      ...(typeof p.rotate === 'number' ? { rotate: p.rotate } : {}),
      ...(typeof p.rotateX === 'number' ? { rotateX: p.rotateX } : {}),
      ...(typeof p.rotateY === 'number' ? { rotateY: p.rotateY } : {}),
      ...(typeof p.blur === 'number' ? { blur: p.blur } : {}),
    });
  }
  return list.length > 0 ? list : undefined;
}

function mapKeyframesToPreset(name: string): ClickAnimationPreset {
  const low = name.toLowerCase();
  if (low.includes('jelly')) return 'jelly';
  if (low.includes('heart') || low.includes('burst')) return 'heartbeat';
  if (low.includes('hop')) return 'hop';
  if (low.includes('kick')) return 'kick';
  if (low.includes('twang')) return 'twang';
  if (low.includes('dip')) return 'dip';
  if (low.includes('flipx')) return 'flipX';
  if (low.includes('flip')) return 'flip';
  if (low.includes('bounce')) return 'bounce';
  if (low.includes('spin') || low.includes('turn')) return 'spin';
  if (low.includes('wobble') || low.includes('shake') || low.includes('rock')) return 'wobble';
  if (low.includes('softpress')) return 'softpress';
  if (low.includes('pulse')) return 'pulse';
  return 'pop';
}

function parseOnEvents(rawOn: unknown): Partial<Record<MochyEventName, LayerEventAnimation>> | undefined {
  if (!rawOn || typeof rawOn !== 'object' || Array.isArray(rawOn)) return undefined;
  const out: Partial<Record<MochyEventName, LayerEventAnimation>> = {};
  const validEvents = new Set<string>([
    'song',
    'play',
    'pause',
    'like',
    'unlike',
    'open',
    'beat',
    'line',
    'queue',
  ]);
  for (const [evKey, val] of Object.entries(rawOn as Record<string, unknown>)) {
    if (!validEvents.has(evKey)) continue;
    if (typeof val === 'string') {
      out[evKey as MochyEventName] = {
        preset: mapKeyframesToPreset(val),
        duration: 450,
        easing: 'back',
      };
    } else if (val && typeof val === 'object') {
      const o = val as Record<string, unknown>;
      const kf = asString(o.keyframes, asString(o.type, 'pop'));
      out[evKey as MochyEventName] = {
        preset: mapKeyframesToPreset(kf),
        duration: typeof o.duration === 'number' ? o.duration : 450,
        easing: KNOWN_EASINGS.has(asString(o.easing)) ? (o.easing as MochyEasingPreset) : 'back',
      };
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function mapBlockType(rawType: string): LayerType {
  switch (rawType.toLowerCase()) {
    case 'cover':
      return 'cover';
    case 'image':
      return 'raster';
    case 'title':
      return 'title';
    case 'artist':
      return 'artist';
    case 'album':
      return 'album';
    case 'text':
      return 'text';
    case 'time':
      return 'time';
    case 'lyrics':
      return 'lyrics';
    case 'progress':
      return 'progress';
    case 'controls':
      return 'controls';
    case 'bottombar':
      return 'bottomBar';
    case 'visualizer':
      return 'visualizer';
    case 'button':
      return 'button';
    case 'box':
      return 'box';
    case 'row':
      return 'row';
    case 'column':
      return 'column';
    case 'stack':
      return 'stack';
    case 'scroll':
      return 'scroll';
    case 'shape':
      return 'shape';
    case 'path':
    case 'vector':
    case 'svg':
      return 'path';
    case 'shader':
      return 'shader';
    case 'volume':
      return 'volume';
    case 'queue':
      return 'queue';
    case 'blur':
      return 'blur';
    default:
      return 'box';
  }
}

function convertBackgrounds(
  rawBg: unknown,
  zipAssets: Record<string, string>,
  shadersMap: Map<string, string>
): BackgroundLayerConfig[] {
  const list = Array.isArray(rawBg) ? rawBg : rawBg && typeof rawBg === 'object' ? [rawBg] : [];
  const out: BackgroundLayerConfig[] = [];
  list.slice(0, 4).forEach((item, idx) => {
    if (!item || typeof item !== 'object') return;
    const b = item as Record<string, unknown>;
    const rawType = asString(b.type, 'ambient');
    const bgType = (
      [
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
      ].includes(rawType)
        ? rawType
        : 'ambient'
    ) as BackgroundLayerConfig['type'];

    const imgPath = asString(b.image);
    const shaderPath = asString(b.shader);
    const animObj = b.animate;
    let animate: AnimatePreset | undefined;
    let animateSpeed: number | undefined;
    if (typeof animObj === 'string' && KNOWN_LOOP_PRESETS.has(animObj)) {
      animate = animObj as AnimatePreset;
    } else if (animObj && typeof animObj === 'object') {
      const ao = animObj as Record<string, unknown>;
      const t = asString(ao.type);
      if (KNOWN_LOOP_PRESETS.has(t)) animate = t as AnimatePreset;
      if (typeof ao.speed === 'number') animateSpeed = ao.speed;
    }

    out.push({
      id: `imp-bg-${idx}-${Date.now().toString(36)}`,
      type: bgType,
      ...(typeof b.color === 'string' ? { color: b.color } : {}),
      ...(Array.isArray(b.colors) ? { colors: b.colors.map((c) => asString(c)) } : {}),
      ...(typeof b.blur === 'number' ? { blur: b.blur } : {}),
      ...(typeof b.dim === 'number' ? { dim: b.dim } : {}),
      ...(typeof b.opacity === 'number' ? { opacity: b.opacity } : {}),
      ...(animate ? { animate } : {}),
      ...(animateSpeed !== undefined ? { animateSpeed } : {}),
      ...(imgPath
        ? {
            imageName: imgPath,
            imageDataUrl: zipAssets[imgPath] || undefined,
          }
        : {}),
      ...(shaderPath
        ? {
            shaderFile: shaderPath,
            shaderCode: shadersMap.get(shaderPath) || '',
          }
        : {}),
      ...(Array.isArray(b.media)
        ? {
            media: b.media.map((m) => asString(m)) as BackgroundLayerConfig['media'],
          }
        : {}),
    });
  });

  if (out.length === 0) {
    out.push({ id: 'imp-bg-fallback', type: 'ambient', opacity: 1 });
  }
  return out;
}

export interface ImportedPlayerSlice {
  playerName: string;
  playerDim: number;
  playerPadding: number;
  playerAlign: 'start' | 'center' | 'end';
  playerScroll: boolean;
  playerHandle: boolean;
  designWidth: number;
  designHeight: number;
  backgrounds: BackgroundLayerConfig[];
  layers: LayerNode[];
  groups: LayerGroup[];
  playerKeyframes?: Record<string, unknown>;
  playerStyles?: Record<string, Record<string, unknown>>;
}

export function extractPlayerSliceFromRaw(
  rawPlayer: Record<string, unknown>,
  zipAssets: Record<string, string>,
  shadersMap: Map<string, string>,
  defaultDesignW = 390,
  defaultDesignH = 800
): ImportedPlayerSlice {
  const designWidth = Math.max(200, Math.min(1600, asNumber(rawPlayer.designWidth, defaultDesignW)));
  const designHeight = defaultDesignH;
  const playerPadding = Math.max(0, Math.min(64, asNumber(rawPlayer.padding, 24)));
  const playerDim = Math.max(0, Math.min(0.9, asNumber(rawPlayer.dim, 0)));
  const playerAlign =
    rawPlayer.align === 'start' || rawPlayer.align === 'end' ? rawPlayer.align : 'center';
  const playerScroll = asBool(rawPlayer.scroll, false);
  const playerHandle = rawPlayer.handle === undefined ? true : asBool(rawPlayer.handle, true);
  const playerName = asString(rawPlayer.name, 'Imported Player');

  const rawStyles =
    rawPlayer.styles && typeof rawPlayer.styles === 'object' && !Array.isArray(rawPlayer.styles)
      ? (rawPlayer.styles as Record<string, Record<string, unknown>>)
      : undefined;
  const rawKeyframes =
    rawPlayer.keyframes && typeof rawPlayer.keyframes === 'object' && !Array.isArray(rawPlayer.keyframes)
      ? (rawPlayer.keyframes as Record<string, unknown>)
      : undefined;

  const layers: LayerNode[] = [];
  const groups: LayerGroup[] = [];
  let seq = 0;

  const mergeClassAndTagStyles = (block: Record<string, unknown>): Record<string, unknown> => {
    if (!rawStyles) return block;
    const typeKey = asString(block.type);
    const merged: Record<string, unknown> = {};
    if (typeKey && rawStyles[typeKey] && typeof rawStyles[typeKey] === 'object') {
      Object.assign(merged, rawStyles[typeKey]);
    }
    const clsRaw = asString(block.class);
    if (clsRaw) {
      for (const clsPart of clsRaw.split(/\s+/).filter(Boolean)) {
        const dotKey = clsPart.startsWith('.') ? clsPart : `.${clsPart}`;
        const styleEntry = rawStyles[dotKey] || rawStyles[clsPart];
        if (styleEntry && typeof styleEntry === 'object') {
          Object.assign(merged, styleEntry);
        }
      }
    }
    return { ...merged, ...block };
  };

  const estimateBlockSize = (
    b: Record<string, unknown>,
    availW: number,
    availH: number
  ): { w: number; h: number } => {
    const t = asString(b.type).toLowerCase();
    const explicitW = typeof b.width === 'number' ? b.width : undefined;
    const explicitH = typeof b.height === 'number' ? b.height : undefined;
    const explicitSize = typeof b.size === 'number' ? b.size : undefined;

    if (t === 'space') {
      return { w: explicitW ?? (explicitSize ?? 16), h: explicitH ?? (explicitSize ?? 16) };
    }
    if (t === 'cover') {
      const frac = typeof b.size === 'number' && b.size <= 1 ? b.size : 0.78;
      const w = explicitW ?? Math.round(availW * frac);
      const h = explicitH ?? w;
      return { w, h };
    }
    if (t === 'image' || t === 'shape' || t === 'path' || t === 'vector' || t === 'svg') {
      const w = explicitW ?? explicitSize ?? Math.min(availW, 120);
      const h = explicitH ?? explicitSize ?? (t === 'shape' ? 4 : 120);
      return { w, h };
    }
    if (t === 'button') {
      const sz = explicitSize ?? 44;
      return { w: explicitW ?? sz, h: explicitH ?? sz };
    }
    if (t === 'title') {
      const fs = asNumber(b.size, 24);
      return { w: explicitW ?? availW, h: explicitH ?? Math.round(fs * 1.45) };
    }
    if (t === 'artist' || t === 'album' || t === 'text' || t === 'time') {
      const fs = asNumber(b.size, 15);
      return { w: explicitW ?? availW, h: explicitH ?? Math.round(fs * 1.45) };
    }
    if (t === 'progress' || t === 'volume') {
      return { w: explicitW ?? availW, h: explicitH ?? 34 };
    }
    if (t === 'controls') {
      return { w: explicitW ?? Math.min(availW, 280), h: explicitH ?? (asNumber(b.size, 48) + 16) };
    }
    if (t === 'visualizer') {
      return { w: explicitW ?? availW, h: explicitH ?? 76 };
    }
    if (t === 'lyrics') {
      return { w: explicitW ?? availW, h: explicitH ?? 160 };
    }
    if (t === 'queue') {
      return { w: explicitW ?? availW, h: explicitH ?? 180 };
    }
    if (t === 'bottombar') {
      return { w: explicitW ?? availW, h: explicitH ?? 52 };
    }
    if (t === 'shader' || t === 'blur') {
      return { w: explicitW ?? availW, h: explicitH ?? 120 };
    }
    return {
      w: explicitW ?? availW,
      h: explicitH ?? Math.min(availH, 240),
    };
  };

  const walkBlocks = (
    rawList: unknown[],
    parentBox: { x: number; y: number; w: number; h: number },
    layoutKind: 'column' | 'row' | 'stack',
    gap: number,
    parentGroupId?: string
  ) => {
    const mergedList = rawList
      .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
      .map(mergeClassAndTagStyles);

    let cursor = layoutKind === 'row' ? parentBox.x : parentBox.y;

    // Count grow items in column/row to share remaining space cleanly
    const growCount = mergedList.filter((b) => Boolean(b.grow)).length;
    const fixedSum = mergedList.reduce((acc, b, idx) => {
      if (b.grow) return acc;
      const sz = estimateBlockSize(b, parentBox.w, parentBox.h);
      return acc + (layoutKind === 'row' ? sz.w : sz.h) + (idx > 0 ? gap : 0);
    }, 0);
    const growEach =
      growCount > 0
        ? Math.max(8, Math.floor(((layoutKind === 'row' ? parentBox.w : parentBox.h) - fixedSum) / growCount))
        : 0;

    for (const b of mergedList) {
      seq += 1;
      const rawType = asString(b.type, 'box').toLowerCase();
      const baseSz = estimateBlockSize(b, parentBox.w, parentBox.h);
      const w = layoutKind === 'row' && b.grow ? growEach : baseSz.w;
      const h = layoutKind === 'column' && b.grow ? growEach : baseSz.h;

      const offsetX = asNumber(b.x, 0);
      const offsetY = asNumber(b.y, 0);

      let posX = parentBox.x;
      let posY = parentBox.y;
      if (layoutKind === 'column') {
        posX = parentBox.x + Math.round((parentBox.w - w) / 2) + offsetX;
        posY = cursor + offsetY;
        cursor += h + gap;
      } else if (layoutKind === 'row') {
        posX = cursor + offsetX;
        posY = parentBox.y + Math.round((parentBox.h - h) / 2) + offsetY;
        cursor += w + gap;
      } else {
        // stack centers children by default unless align overrides
        const stAlign = asString(b.align, 'center');
        posX =
          stAlign === 'start'
            ? parentBox.x + offsetX
            : stAlign === 'end'
            ? parentBox.x + parentBox.w - w + offsetX
            : parentBox.x + Math.round((parentBox.w - w) / 2) + offsetX;
        posY =
          stAlign === 'top'
            ? parentBox.y + offsetY
            : stAlign === 'bottom'
            ? parentBox.y + parentBox.h - h + offsetY
            : parentBox.y + Math.round((parentBox.h - h) / 2) + offsetY;
      }

      if (rawType === 'space') {
        continue;
      }

      // Container blocks (`stack`, `row`, `column`, `scroll`) recurse cleanly as Mochy LayerGroups
      if (
        (rawType === 'stack' || rawType === 'row' || rawType === 'column' || rawType === 'scroll') &&
        Array.isArray(b.blocks)
      ) {
        const innerGap = asNumber(b.gap, rawType === 'stack' ? 0 : 8);
        const childLayout: 'column' | 'row' | 'stack' =
          rawType === 'row' || (rawType === 'scroll' && b.direction === 'row')
            ? 'row'
            : rawType === 'stack'
            ? 'stack'
            : 'column';
        const childH = rawType === 'stack' ? asNumber(b.height, h) : h;
        const containerId = `imp-g-${seq}`;
        const containerLabel =
          asString(b.part) ||
          (asString(b.when)
            ? `${rawType} (${asString(b.when).slice(0, 20)})`
            : `${rawType} #${groups.length + 1}`);
        const validAlign = ['start', 'center', 'end', 'top', 'bottom'].includes(asString(b.align))
          ? (asString(b.align) as LayerGroup['align'])
          : rawType === 'stack'
          ? 'center'
          : undefined;
        groups.push({
          id: containerId,
          name: containerLabel,
          visible: true,
          locked: false,
          collapsed: groups.length >= 4,
          opacity: typeof b.opacity === 'number' ? b.opacity : 1,
          layoutMode: rawType === 'scroll' ? 'scroll' : childLayout,
          ...(rawType === 'scroll' && b.direction === 'row' ? { scrollDirection: 'row' } : {}),
          gap: innerGap,
          ...(typeof b.padding === 'number' ? { padding: b.padding } : {}),
          ...(validAlign ? { align: validAlign } : {}),
          ...(parentGroupId ? { parentGroupId } : {}),
        });
        walkBlocks(
          b.blocks as unknown[],
          { x: posX, y: posY, w, h: childH },
          childLayout,
          innerGap,
          containerId
        );
        continue;
      }

      const layerId = `imp-l-${seq}`;
      const mappedType = mapBlockType(rawType);
      const rawAnimate = b.animate;
      const animateLoops: AnimateLoopSpec[] = [];
      if (Array.isArray(rawAnimate)) {
        for (const entry of rawAnimate.slice(0, 4)) {
          const parsed = parseSingleLoop(entry);
          if (parsed) animateLoops.push(parsed);
        }
      } else if (rawAnimate !== undefined) {
        const parsed = parseSingleLoop(rawAnimate);
        if (parsed) animateLoops.push(parsed);
      }
      const primaryLoop = animateLoops[0];

      // Parse enter
      let enterPreset: EnterPreset = '';
      let enterDuration: number | undefined;
      let enterDelay: number | undefined;
      let enterEasing: MochyEasingPreset | undefined;
      let enterOnSong = false;
      if (typeof b.enter === 'string') {
        if (['fade', 'rise', 'drop', 'zoom', 'slideStart', 'slideEnd'].includes(b.enter)) {
          enterPreset = b.enter as EnterPreset;
        } else {
          enterPreset = 'fade';
        }
      } else if (b.enter && typeof b.enter === 'object') {
        const eo = b.enter as Record<string, unknown>;
        const et = asString(eo.type, 'fade');
        enterPreset = (
          ['fade', 'rise', 'drop', 'zoom', 'slideStart', 'slideEnd'].includes(et) ? et : 'fade'
        ) as EnterPreset;
        if (typeof eo.duration === 'number') enterDuration = eo.duration;
        if (typeof eo.delay === 'number') enterDelay = eo.delay;
        if (KNOWN_EASINGS.has(asString(eo.easing))) enterEasing = eo.easing as MochyEasingPreset;
        if (eo.on === 'song') enterOnSong = true;
      }

      const imgKey = asString(b.image);
      const imgOnKey = asString(b.imageOn);
      const shaderKey = asString(b.shader);

      const hasBoxChrome =
        rawType === 'box' &&
        (Boolean(b.fill) ||
          (Array.isArray(b.colors) && b.colors.length > 0) ||
          Boolean(b.glass) ||
          asNumber(b.stroke, 0) > 0 ||
          Boolean(b.shadow));

      const shouldEmitBlock = rawType !== 'box' || hasBoxChrome || !Array.isArray(b.blocks);

      if (shouldEmitBlock) {
        const nameHint =
          rawType === 'text'
            ? asString(b.text).slice(0, 22) || 'Texto'
            : rawType === 'image'
            ? imgKey.split('/').pop() || 'Imagen'
            : rawType === 'box'
            ? 'Caja Glass'
            : rawType;

        const layer = createBaseLayer({
          id: layerId,
          name: asString(b.part) || nameHint,
          type: mappedType,
          parentGroupId,
          x: posX,
          y: posY,
          width: Math.max(4, w),
          height: Math.max(2, h),
          rotate: asNumber(b.rotate, 0),
          rotateX: typeof b.rotateX === 'number' ? b.rotateX : 0,
          rotateY: typeof b.rotateY === 'number' ? b.rotateY : 0,
          scale: asNumber(b.scale, 1),
          opacity: asNumber(b.opacity, 1),
          originX: typeof b.originX === 'number' ? b.originX : 0.5,
          originY: typeof b.originY === 'number' ? b.originY : 0.5,
          corner: asNumber(b.corner, rawType === 'box' ? 22 : rawType === 'cover' ? 18 : 0),
          when: asString(b.when),
          part: asString(b.part),
          styleClass: asString(b.class) || undefined,
          animate: primaryLoop?.preset || '',
          animateClock: primaryLoop?.clock || 'time',
          animateSpeed: primaryLoop?.speed,
          animateAmount: primaryLoop?.amount,
          animateDuration: primaryLoop?.duration,
          animateRepeat: primaryLoop?.repeat,
          animateEasing: primaryLoop?.easing,
          animateKeyframeName: primaryLoop?.keyframes,
          animateLoops: animateLoops.length > 0 ? animateLoops : undefined,
          animateRun: primaryLoop?.run || 'playing',
          enter: enterPreset,
          enterDuration,
          enterDelay,
          enterEasing,
          enterOnSong,
          eventAnimations: parseOnEvents(b.on),
          states: parseStatesMap(b.states),
          stateTransition:
            b.transition === 0
              ? 'instant'
              : b.transition && typeof b.transition === 'object'
              ? 'custom'
              : 'spring',
          stateTransitionDuration:
            b.transition && typeof b.transition === 'object'
              ? asNumber((b.transition as Record<string, unknown>).duration, 320)
              : undefined,
          filters: {
            ...DEFAULT_FILTERS,
            blur: asNumber(b.blur, 0),
            dropShadow: asBool(b.shadow, false),
            glassFrost:
              b.glass === true ? 24 : typeof b.glass === 'number' ? b.glass : 0,
            ...(rawType === 'blur'
              ? {
                  progressiveBlur: (asString(b.direction, 'bottomToTop') as LayerNode['filters']['progressiveBlur']),
                  progressiveBlurRadius: asNumber(b.radius, 32),
                  glassRamp: asNumber(b.ramp, 0.65),
                }
              : {}),
          },
          rasterDataUrl:
            mappedType === 'raster'
              ? imgKey.startsWith('{')
                ? undefined
                : zipAssets[imgKey]
              : undefined,
          assetFilename: imgKey || undefined,
          exportAsAsset: Boolean(imgKey && !imgKey.startsWith('{')),
          props: {
            ...(typeof b.text === 'string' ? { text: b.text } : {}),
            ...(typeof b.size === 'number' &&
            ['title', 'artist', 'album', 'text', 'time', 'lyrics', 'controls'].includes(rawType)
              ? { fontSize: b.size }
              : {}),
            ...(typeof b.weight === 'string' ? { fontWeight: b.weight as LayerNode['props']['fontWeight'] } : {}),
            ...(typeof b.color === 'string' ? { color: b.color } : {}),
            ...(typeof b.align === 'string' ? { align: b.align as LayerNode['props']['align'] } : {}),
            ...(typeof b.upper === 'boolean' ? { upper: b.upper } : {}),
            ...(typeof b.lines === 'number' ? { lines: b.lines } : {}),
            ...(typeof b.spacing === 'number' ? { letterSpacing: b.spacing } : {}),
            ...(typeof b.show === 'string' ? { timeShow: b.show as LayerNode['props']['timeShow'] } : {}),
            ...(typeof b.shape === 'string'
              ? rawType === 'cover'
                ? { coverShape: b.shape as LayerNode['props']['coverShape'] }
                : { shapeKind: b.shape as LayerNode['props']['shapeKind'] }
              : {}),
            ...(typeof b.fit === 'string' ? { coverFit: b.fit as LayerNode['props']['coverFit'] } : {}),
            ...(typeof b.aspect === 'string' ? { coverAspect: b.aspect as LayerNode['props']['coverAspect'] } : {}),
            ...(typeof b.spin === 'boolean' ? { spin: b.spin } : {}),
            ...(typeof b.spinSpeed === 'number' ? { spinSpeed: b.spinSpeed } : {}),
            ...(typeof b.media === 'string' && b.media.trim()
              ? { media: [b.media.trim()] as LayerNode['props']['media'] }
              : Array.isArray(b.media)
              ? { media: b.media as LayerNode['props']['media'] }
              : {}),
            ...(typeof b.shadow === 'boolean' && rawType === 'cover' ? { coverShadow: b.shadow } : {}),
            ...(imgKey && imgKey.startsWith('{') ? { coverMediaCustomUrl: imgKey } : {}),
            ...(typeof b.style === 'string'
              ? rawType === 'progress'
                ? { barStyle: b.style as LayerNode['props']['barStyle'] }
                : rawType === 'controls'
                ? { controlsStyle: b.style as LayerNode['props']['controlsStyle'] }
                : rawType === 'visualizer'
                ? { vizStyle: b.style as LayerNode['props']['vizStyle'] }
                : rawType === 'lyrics'
                ? { lyricsStyle: b.style as LayerNode['props']['lyricsStyle'] }
                : rawType === 'bottombar'
                ? { bottomBarStyle: b.style as LayerNode['props']['bottomBarStyle'] }
                : {}
              : {}),
            ...(typeof b.track === 'string' ? { trackColor: b.track } : {}),
            ...(typeof b.times === 'boolean' ? { showTimes: b.times } : {}),
            ...(typeof b.icon === 'string' ? { iconColor: b.icon } : {}),
            ...(typeof b.count === 'number' ? { vizCount: b.count } : {}),
            ...(typeof b.fill === 'number' && rawType === 'visualizer' ? { vizFill: b.fill } : {}),
            ...(typeof b.round === 'boolean' ? { vizRound: b.round } : {}),
            ...(typeof b.fill === 'string' ? { fillColor: b.fill } : {}),
            ...(Array.isArray(b.colors)
              ? { gradientColors: b.colors.map((c) => asString(c)) }
              : {}),
            ...(typeof b.gradient === 'string'
              ? { gradientDir: b.gradient as LayerNode['props']['gradientDir'] }
              : {}),
            ...(typeof b.stroke === 'number' ? { strokeWidth: b.stroke } : {}),
            ...(typeof b.strokeColor === 'string' ? { strokeColor: b.strokeColor } : {}),
            ...(typeof b.d === 'string' ? { svgPathD: b.d } : {}),
            ...(typeof b.viewBox === 'string' ? { viewBox: b.viewBox } : {}),
            ...(shaderKey
              ? {
                  shaderFile: shaderKey,
                  shaderCode: shadersMap.get(shaderKey) || '',
                }
              : {}),
            ...(typeof b.active === 'string' ? { activeColor: b.active } : {}),
            ...(typeof b.sung === 'string' ? { sungColor: b.sung } : {}),
            ...(rawType === 'lyrics' && typeof b.lines === 'number' ? { lyricsLines: b.lines } : {}),
            ...(rawType === 'lyrics' && typeof b.gap === 'number' ? { lyricsGap: b.gap } : {}),
            ...(rawType === 'lyrics' && typeof b.anchor === 'number' ? { lyricsAnchor: b.anchor } : {}),
            ...(rawType === 'lyrics' && typeof b.pastBlur === 'number' ? { pastBlur: b.pastBlur } : {}),
            ...(rawType === 'lyrics' && typeof b.nextBlur === 'number' ? { nextBlur: b.nextBlur } : {}),
            ...(rawType === 'lyrics' &&
            b.past &&
            typeof b.past === 'object' &&
            typeof (b.past as Record<string, unknown>).blur === 'number'
              ? { pastBlur: (b.past as Record<string, unknown>).blur as number }
              : {}),
            ...(rawType === 'lyrics' &&
            b.next &&
            typeof b.next === 'object' &&
            typeof (b.next as Record<string, unknown>).blur === 'number'
              ? { nextBlur: (b.next as Record<string, unknown>).blur as number }
              : {}),
            ...(rawType === 'lyrics' &&
            b.fill &&
            typeof b.fill === 'object' &&
            typeof (b.fill as Record<string, unknown>).shader === 'string'
              ? {
                  lyricsFillShaderFile: (b.fill as Record<string, unknown>).shader as string,
                  lyricsFillShaderCode:
                    shadersMap.get((b.fill as Record<string, unknown>).shader as string) || '',
                }
              : {}),
            ...(typeof b.sweep === 'boolean' ? { sweep: b.sweep } : {}),
            ...(typeof b.edgeFade === 'boolean' ? { edgeFade: b.edgeFade } : {}),
            ...(rawType === 'button' ? parseCallerFields(b) : {}),
            ...(imgKey && rawType === 'button' ? { buttonKind: 'image', buttonImage: zipAssets[imgKey] || imgKey } : {}),
            ...(imgOnKey && rawType === 'button' ? { buttonImageOn: zipAssets[imgOnKey] || imgOnKey } : {}),
          },
        });
        layers.push(layer);
      }

      if (rawType === 'box' && Array.isArray(b.blocks)) {
        const boxPad = typeof b.padding === 'number' ? b.padding : 16;
        const boxGap = typeof b.gap === 'number' ? b.gap : 8;
        const boxDir: 'column' | 'row' = b.direction === 'row' ? 'row' : 'column';
        let boxContainerId = parentGroupId;
        if (b.blocks.length > 0) {
          boxContainerId = `imp-g-${seq}-box`;
          groups.push({
            id: boxContainerId,
            name: asString(b.part) || (asString(b.when) ? `box (${asString(b.when).slice(0, 18)})` : `box #${groups.length + 1}`),
            visible: true,
            locked: false,
            collapsed: groups.length >= 4,
            opacity: typeof b.opacity === 'number' ? b.opacity : 1,
            layoutMode: boxDir,
            gap: boxGap,
            padding: boxPad,
            ...(parentGroupId ? { parentGroupId } : {}),
          });
        }
        walkBlocks(
          b.blocks as unknown[],
          {
            x: posX + boxPad,
            y: posY + boxPad,
            w: Math.max(20, w - boxPad * 2),
            h: Math.max(20, h - boxPad * 2),
          },
          boxDir,
          boxGap,
          boxContainerId
        );
      }
    }
  };

  const rootBlocks = Array.isArray(rawPlayer.blocks) ? (rawPlayer.blocks as unknown[]) : [];
  walkBlocks(
    rootBlocks,
    {
      x: playerPadding,
      y: Math.max(16, playerPadding),
      w: designWidth - playerPadding * 2,
      h: designHeight - playerPadding * 2,
    },
    'column',
    10
  );

  return {
    playerName,
    playerDim,
    playerPadding,
    playerAlign,
    playerScroll,
    playerHandle,
    designWidth,
    designHeight,
    backgrounds: convertBackgrounds(rawPlayer.background, zipAssets, shadersMap),
    layers,
    groups,
    playerKeyframes: rawKeyframes,
    playerStyles: rawStyles,
  };
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export async function registerImportedFontFaces(
  project: Pick<MochyProject, 'fontRegular' | 'fontBold'>
): Promise<void> {
  if (typeof document === 'undefined' || typeof FontFace === 'undefined') return;
  try {
    for (const ff of Array.from(document.fonts)) {
      if (ff.family === 'MochyImportedRegular' || ff.family === 'MochyImportedBold') {
        document.fonts.delete(ff);
      }
    }
    if (project.fontRegular?.dataBase64) {
      const bin = atob(project.fontRegular.dataBase64);
      const buf = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i += 1) buf[i] = bin.charCodeAt(i);
      const ff = new FontFace('MochyImportedRegular', buf);
      await ff.load();
      document.fonts.add(ff);
    }
    if (project.fontBold?.dataBase64) {
      const bin = atob(project.fontBold.dataBase64);
      const buf = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i += 1) buf[i] = bin.charCodeAt(i);
      const ff = new FontFace('MochyImportedBold', buf);
      await ff.load();
      document.fonts.add(ff);
    }
  } catch {
    // Ignore malformed font gracefully
  }
}

export async function importMochyZipBuffer(buffer: ArrayBuffer): Promise<MochyProject> {
  const zip = await JSZip.loadAsync(buffer);
  const entryPaths = Object.keys(zip.files).filter(
    (p) => !zip.files[p].dir && !p.startsWith('__MACOSX') && !p.split('/').some((seg) => seg.startsWith('._'))
  );

  const manifestEntry =
    entryPaths.find((p) => p === 'manifest.json') ||
    entryPaths.find((p) => p.endsWith('/manifest.json'));
  if (!manifestEntry) {
    throw new Error('El archivo ZIP no contiene un manifest.json válido.');
  }

  const rootPrefix = manifestEntry.includes('/')
    ? manifestEntry.slice(0, manifestEntry.lastIndexOf('/') + 1)
    : '';

  const manifestText = await zip.files[manifestEntry].async('string');
  const manifest = JSON.parse(manifestText) as Record<string, unknown>;

  const zipAssets: Record<string, string> = {};
  const rawFilesBase64: Record<string, string> = {};
  const shadersList: { filename: string; code: string }[] = [];
  const shadersMap = new Map<string, string>();

  for (const fullPath of entryPaths) {
    if (fullPath === manifestEntry) continue;
    const relPath =
      rootPrefix && fullPath.startsWith(rootPrefix)
        ? fullPath.slice(rootPrefix.length)
        : fullPath;
    if (!relPath) continue;

    const ext = relPath.split('.').pop()?.toLowerCase() || '';
    const bytes = await zip.files[fullPath].async('uint8array');
    const b64 = uint8ToBase64(bytes);
    rawFilesBase64[relPath] = b64;

    if (ext === 'agsl' || ext === 'sksl') {
      const code = new TextDecoder().decode(bytes);
      shadersList.push({ filename: relPath, code });
      shadersMap.set(relPath, code);
    } else if (['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(ext)) {
      zipAssets[relPath] = `data:${inferMime(relPath)};base64,${b64}`;
    }
  }

  const iconPath = asString(manifest.icon);
  const bannerPath = asString(manifest.banner);
  const iconDataUrl = iconPath ? zipAssets[iconPath] : undefined;
  const bannerDataUrl = bannerPath ? zipAssets[bannerPath] : undefined;

  // Fonts
  const fontObj = manifest.font && typeof manifest.font === 'object' ? (manifest.font as Record<string, unknown>) : null;
  const fontRegPath = fontObj ? asString(fontObj.regular) : '';
  const fontBoldPath = fontObj ? asString(fontObj.bold) : '';
  const fontRegular =
    fontRegPath && rawFilesBase64[fontRegPath]
      ? { name: fontRegPath.split('/').pop() || 'Regular.ttf', dataBase64: rawFilesBase64[fontRegPath] }
      : undefined;
  const fontBold =
    fontBoldPath && rawFilesBase64[fontBoldPath]
      ? { name: fontBoldPath.split('/').pop() || 'Bold.ttf', dataBase64: rawFilesBase64[fontBoldPath] }
      : undefined;

  const baseProject = PRESET_PROJECTS.blankCanvas();

  // Look
  const rawLook = (manifest.look || {}) as Record<string, unknown>;
  const baseLook = baseProject.look;
  const look = {
    ...baseLook,
    ...(typeof rawLook.playerStyle === 'string' ? { playerStyle: rawLook.playerStyle as MochyProject['look']['playerStyle'] } : {}),
    ...(typeof rawLook.bottomBar === 'string' ? { bottomBar: rawLook.bottomBar as MochyProject['look']['bottomBar'] } : {}),
    ...(typeof rawLook.homeStyle === 'string' ? { homeStyle: rawLook.homeStyle as MochyProject['look']['homeStyle'] } : {}),
    ...(typeof rawLook.playlistStyle === 'string' ? { playlistStyle: rawLook.playlistStyle as MochyProject['look']['playlistStyle'] } : {}),
    ...(typeof rawLook.accentColor === 'string' ? { accentColor: rawLook.accentColor } : {}),
    ...(rawLook.dynamicTheme !== undefined ? { dynamicTheme: asBool(rawLook.dynamicTheme, baseLook.dynamicTheme) } : {}),
    ...(rawLook.pureBlack !== undefined ? { pureBlack: asBool(rawLook.pureBlack, baseLook.pureBlack) } : {}),
    ...(rawLook.thumbnailCornerRadius !== undefined ? { thumbnailCornerRadius: asNumber(rawLook.thumbnailCornerRadius, baseLook.thumbnailCornerRadius) } : {}),
    ...(typeof rawLook.lyricsMotionStyle === 'string' ? { lyricsMotionStyle: rawLook.lyricsMotionStyle as MochyProject['look']['lyricsMotionStyle'] } : {}),
    ...(rawLook.blur !== undefined ? { blur: asBool(rawLook.blur, baseLook.blur) } : {}),
    ...(typeof rawLook.blurQuality === 'string' ? { blurQuality: rawLook.blurQuality as 'LOW' | 'HIGH' } : {}),
    ...(rawLook.blurStrengthPx !== undefined ? { blurStrengthPx: asNumber(rawLook.blurStrengthPx, baseLook.blurStrengthPx) } : {}),
    ...(rawLook.enableProgressiveBlur !== undefined ? { enableProgressiveBlur: asBool(rawLook.enableProgressiveBlur, baseLook.enableProgressiveBlur) } : {}),
    ...(rawLook.elementBlur !== undefined ? { elementBlur: asBool(rawLook.elementBlur, baseLook.elementBlur) } : {}),
  };

  // Glass
  const rawGlass = manifest.glass && typeof manifest.glass === 'object' ? (manifest.glass as Record<string, unknown>) : null;
  const glassShaderPath = rawGlass ? asString(rawGlass.shader) : '';
  const glass = rawGlass
    ? {
        ...baseProject.glass,
        enabled: true,
        shaderFile: glassShaderPath || 'shaders/glass.agsl',
        shaderCode: (glassShaderPath && shadersMap.get(glassShaderPath)) || DEFAULT_LIQUID_GLASS_AGSL,
        blur: asNumber(rawGlass.blur, 7),
        margin: asNumber(rawGlass.margin, 22),
        outline: asBool(rawGlass.outline, true),
        shadow: asBool(rawGlass.shadow, true),
        uniforms:
          rawGlass.uniforms && typeof rawGlass.uniforms === 'object'
            ? (rawGlass.uniforms as Record<string, number>)
            : baseProject.glass.uniforms,
      }
    : baseProject.glass;

  // Players list
  const rawPlayersList: Record<string, unknown>[] = Array.isArray(manifest.players)
    ? (manifest.players as Record<string, unknown>[])
    : manifest.player && typeof manifest.player === 'object'
    ? [manifest.player as Record<string, unknown>]
    : [];

  const firstRawPlayer = rawPlayersList[0] || {};
  const firstSlice = extractPlayerSliceFromRaw(firstRawPlayer, zipAssets, shadersMap);

  const importedPlayers = rawPlayersList.map((rp, i) => ({
    id: typeof rp.id === 'string' ? rp.id : undefined,
    name: asString(rp.name, `Player ${i + 1}`),
    rawPlayer: rp,
  }));

  // Settings + player.customise
  const customiseObj =
    (firstRawPlayer.customise && typeof firstRawPlayer.customise === 'object'
      ? (firstRawPlayer.customise as Record<string, unknown>)
      : manifest.customise && typeof manifest.customise === 'object'
      ? (manifest.customise as Record<string, unknown>)
      : null);
  const customiseSet = new Set<string>(
    Array.isArray(customiseObj?.settings)
      ? (customiseObj!.settings as unknown[]).map((s) => asString(s))
      : []
  );

  const rawSettings = Array.isArray(manifest.settings) ? (manifest.settings as Record<string, unknown>[]) : [];
  const settings: MochySettingDef[] = rawSettings.map((s) => ({
    key: asString(s.key),
    label: asString(s.label, asString(s.key)),
    type: (['select', 'toggle', 'text', 'slider'].includes(asString(s.type))
      ? asString(s.type)
      : 'toggle') as MochySettingDef['type'],
    defaultValue: asString(s.default),
    ...(typeof s.description === 'string' ? { description: s.description } : {}),
    ...(typeof s.hint === 'string' ? { hint: s.hint } : {}),
    ...(typeof s.min === 'number' ? { min: s.min } : {}),
    ...(typeof s.max === 'number' ? { max: s.max } : {}),
    ...(typeof s.step === 'number' ? { step: s.step } : {}),
    ...(Array.isArray(s.options)
      ? {
          options: (s.options as Record<string, unknown>[]).map((op) => ({
            value: asString(op.value),
            label: asString(op.label, asString(op.value)),
            ...(typeof op.description === 'string' ? { description: op.description } : {}),
            ...(op.look && typeof op.look === 'object' ? { look: op.look as Record<string, string> } : {}),
            ...(op.glass && typeof op.glass === 'object' ? { glass: op.glass as MochySettingDef['glass'] } : {}),
          })),
        }
      : {}),
    inCustomise: customiseSet.size > 0 ? customiseSet.has(asString(s.key)) : true,
    ...(s.look && typeof s.look === 'object' ? { look: s.look as Record<string, string> } : {}),
    ...(s.glass && typeof s.glass === 'object' ? { glass: s.glass as MochySettingDef['glass'] } : {}),
  }));

  // Menu items & menuButton
  const rawMenu = Array.isArray(firstRawPlayer.menu)
    ? (firstRawPlayer.menu as Record<string, unknown>[])
    : Array.isArray(manifest.menu)
    ? (manifest.menu as Record<string, unknown>[])
    : [];
  const menuItems: MochyMenuItem[] =
    rawMenu.length > 0
      ? rawMenu.map((m, idx) => ({
          id: `imp-menu-${idx}`,
          title: asString(m.title, 'Item'),
          ...parseCallerFields(m),
          ...(typeof m.when === 'string' ? { when: m.when } : {}),
          ...(typeof m.accent === 'string' ? { accent: m.accent } : {}),
          ...(typeof m.icon === 'string' && zipAssets[m.icon] ? { iconDataUrl: zipAssets[m.icon] } : {}),
        }))
      : DEFAULT_MENU_ITEMS();

  const rawMenuBtn = firstRawPlayer.menuButton;
  const menuSide: 'start' | 'end' | 'hidden' =
    rawMenuBtn === 'hidden'
      ? 'hidden'
      : rawMenuBtn && typeof rawMenuBtn === 'object'
      ? asString((rawMenuBtn as Record<string, unknown>).position ?? (rawMenuBtn as Record<string, unknown>).side, 'end') === 'start'
        ? 'start'
        : asString((rawMenuBtn as Record<string, unknown>).side) === 'hidden'
        ? 'hidden'
        : 'end'
      : 'end';

  // Actions
  const rawActions = Array.isArray(manifest.actions) ? (manifest.actions as Record<string, unknown>[]) : [];
  const actions: MochyActionItem[] = rawActions.map((a, idx) => ({
    id: `imp-act-${idx}`,
    title: asString(a.title, 'Acción'),
    ...(typeof a.subtitle === 'string' ? { subtitle: a.subtitle } : {}),
    ...parseCallerFields(a),
    ...(typeof a.when === 'string' ? { when: a.when } : {}),
    ...(typeof a.icon === 'string' && zipAssets[a.icon] ? { iconDataUrl: zipAssets[a.icon] } : {}),
  }));

  // Bar
  const rawBar = manifest.bar && typeof manifest.bar === 'object' ? (manifest.bar as Record<string, unknown>) : null;
  const barShaderPath = rawBar && typeof rawBar.shader === 'string' ? rawBar.shader : '';
  const barShaderCode = barShaderPath ? shadersMap.get(barShaderPath) : undefined;
  const parsedBarShader = barShaderCode ? parseBarShaderConfig(barShaderCode) : null;
  const bar = rawBar
    ? {
        ...baseProject.bar,
        enabled: true,
        height: asNumber(rawBar.height, 64),
        side: asNumber(rawBar.side ?? rawBar.margin, 24),
        corner: asNumber(rawBar.corner, 32),
        glass: rawBar.glass === undefined ? true : asBool(rawBar.glass, true),
        fill: asString(rawBar.fill),
        labels: (asString(rawBar.labels, 'selected') as 'never' | 'selected' | 'always'),
        pillOverflow: rawBar.pillOverflow === true,
        ...(parsedBarShader
          ? {
              shaderPreset: parsedBarShader.preset,
              shaderColor: parsedBarShader.primaryColor,
              shaderSecondaryColor: parsedBarShader.secondaryColor,
              shaderSpeed: parsedBarShader.speed,
            }
          : {}),
        pressAnim: parseBarAnimId<BarPressAnim>(
          rawBar.press,
          'press_',
          BAR_PRESS_OPTIONS.map((o) => o.id)
        ),
        selectAnim: parseBarAnimId<BarSelectAnim>(
          rawBar.select,
          'sel_',
          BAR_SELECT_OPTIONS.map((o) => o.id)
        ),
        idleAnim: parseBarAnimId<BarIdleAnim>(
          rawBar.idle,
          'idle_',
          BAR_IDLE_OPTIONS.map((o) => o.id)
        ),
        tabs: Array.isArray(rawBar.tabs)
          ? (rawBar.tabs as Record<string, unknown>[]).map((t) => ({
              tab: (typeof t.tab === 'string' ? t.tab : undefined) as MochyBarTab['tab'],
              route: typeof t.route === 'string' ? t.route : undefined,
              label: asString(t.label, 'Tab'),
            }))
          : baseProject.bar.tabs,
      }
    : baseProject.bar;

  // Floating
  const rawFloating =
    manifest.floating && typeof manifest.floating === 'object'
      ? (manifest.floating as Record<string, unknown>)
      : null;
  const floating = rawFloating
    ? {
        ...baseProject.floating,
        enabled: true,
        bubbleColors: Array.isArray(rawFloating.colors)
          ? (rawFloating.colors as string[])
          : baseProject.floating.bubbleColors,
        blur: asNumber(rawFloating.blur, 20),
        tail: rawFloating.tail === undefined ? true : asBool(rawFloating.tail, true),
      }
    : baseProject.floating;

  const project: MochyProject = {
    id: asString(manifest.id, 'imported-skin'),
    name: asString(manifest.name, 'Imported Skin'),
    version: asString(manifest.version, '1.0.0'),
    description: asString(manifest.description, 'Imported Mochy Skin'),
    author: asString(manifest.author, 'Autor Mochy'),
    badgeTag: 'Módulo 1:1',
    iconDataUrl,
    bannerDataUrl,
    fontRegular,
    fontBold,
    fontScope: fontObj?.scope === 'app' ? 'app' : 'player',
    designWidth: firstSlice.designWidth,
    designHeight: firstSlice.designHeight,
    playerName: firstSlice.playerName,
    playerDim: firstSlice.playerDim,
    playerPadding: firstSlice.playerPadding,
    playerAlign: firstSlice.playerAlign,
    playerScroll: firstSlice.playerScroll,
    playerHandle: firstSlice.playerHandle,
    menuLayout: 'stack',
    menuSide,
    menuButton: { side: menuSide },
    menuStyle: DEFAULT_MENU_STYLE(),
    menuItems,
    sheetStyle: DEFAULT_SHEET_STYLE(),
    actions,
    mini: (() => {
      const base = DEFAULT_MINI_CONFIG({ enabled: Boolean(manifest.mini) });
      if (!manifest.mini || typeof manifest.mini !== 'object' || Array.isArray(manifest.mini)) {
        return base;
      }
      const rm = manifest.mini as Record<string, unknown>;
      return {
        ...base,
        enabled: true,
        ...(typeof rm.padding === 'number' ? { padding: Math.max(0, Math.min(32, Math.round(rm.padding))) } : {}),
        ...(typeof rm.height === 'number' ? { height: Math.max(44, Math.min(72, Math.round(rm.height))) } : {}),
        ...(typeof rm.side === 'number' ? { side: Math.max(8, Math.min(40, Math.round(rm.side))) } : {}),
        ...(rm.align === 'start' || rm.align === 'center' || rm.align === 'end' ? { align: rm.align } : {}),
        ...(typeof rm.scale === 'number' ? { scale: Math.max(0.5, Math.min(2, rm.scale)) } : {}),
      };
    })(),
    sheets: {
      ...DEFAULT_SHEETS_CONFIG(),
      customiseTitle: asString(customiseObj?.title, asString(manifest.name, 'Personalizar')),
    },
    lyricsPage: DEFAULT_LYRICS_PAGE(),
    queuePage: DEFAULT_QUEUE_PAGE(),
    theme: (() => {
      const defTheme = DEFAULT_THEME_CONFIG();
      const rawTheme =
        manifest.theme && typeof manifest.theme === 'object'
          ? (manifest.theme as Record<string, unknown>)
          : null;
      if (!rawTheme) return defTheme;
      const hasFullTheme = Boolean(
        rawTheme.corners !== undefined ||
          rawTheme.colors !== undefined ||
          rawTheme.outline !== undefined
      );
      const rawPress = rawTheme.press;
      let parsedPress: 'mochy' | 'flicker' = 'mochy';
      let parsedPressWhen: string | undefined;
      if (rawPress === 'flicker') {
        parsedPress = 'flicker';
      } else if (rawPress && typeof rawPress === 'object') {
        const pObj = rawPress as Record<string, unknown>;
        if (pObj.style === 'flicker') parsedPress = 'flicker';
        if (typeof pObj.when === 'string' && pObj.when.trim()) parsedPressWhen = pObj.when.trim();
      }
      const rawMotion = rawTheme.motion;
      let parsedMotion: 'mochy' | 'flicker' | 'glitch' = 'mochy';
      let parsedMotionFps: number | undefined = defTheme.motionFps;
      let parsedMotionWhen: string | undefined;
      if (rawMotion === 'flicker' || rawMotion === 'glitch') {
        parsedMotion = rawMotion;
      } else if (rawMotion && typeof rawMotion === 'object') {
        const mObj = rawMotion as Record<string, unknown>;
        if (mObj.style === 'flicker' || mObj.style === 'glitch') parsedMotion = mObj.style;
        if (mObj.fps !== undefined) parsedMotionFps = asNumber(mObj.fps, 12);
        if (typeof mObj.when === 'string' && mObj.when.trim()) parsedMotionWhen = mObj.when.trim();
      }
      const rawScreen = Array.isArray(rawTheme.screen)
        ? (rawTheme.screen[0] as Record<string, unknown> | undefined)
        : rawTheme.screen && typeof rawTheme.screen === 'object'
        ? (rawTheme.screen as Record<string, unknown>)
        : undefined;
      const screenShaderPath =
        rawScreen && typeof rawScreen.shader === 'string' ? rawScreen.shader : '';
      const screenShaderCode = screenShaderPath
        ? shadersMap.get(screenShaderPath) || ''
        : '';
      const screenShaderWhen =
        rawScreen && typeof rawScreen.when === 'string' && rawScreen.when.trim()
          ? rawScreen.when.trim()
          : '';
      const rawStartup =
        rawTheme.startup && typeof rawTheme.startup === 'object'
          ? (rawTheme.startup as Record<string, unknown>)
          : null;
      const startupShaderPath = rawStartup && typeof rawStartup.shader === 'string' ? rawStartup.shader : '';
      const startupShaderCode = startupShaderPath
        ? shadersList.find((s) => s.filename === startupShaderPath)?.code || ''
        : '';
      return {
        ...defTheme,
        enabled: hasFullTheme,
        press: parsedPress,
        ...(parsedPressWhen ? { pressWhen: parsedPressWhen } : {}),
        motion: parsedMotion,
        motionFps: parsedMotionFps,
        ...(parsedMotionWhen ? { motionWhen: parsedMotionWhen } : {}),
        ...(screenShaderCode
          ? {
              screenShaderFile: screenShaderPath,
              screenShaderCode,
              ...(screenShaderWhen ? { screenWhen: screenShaderWhen } : {}),
            }
          : screenShaderWhen
          ? { screenWhen: screenShaderWhen }
          : {}),
        ...(rawStartup
          ? {
              startup: {
                enabled: true,
                when: typeof rawStartup.when === 'string' ? rawStartup.when : undefined,
                shaderFile: startupShaderPath || 'shaders/boot.agsl',
                shaderCode: startupShaderCode || defTheme.startup?.shaderCode,
                power: asNumber(rawStartup.power, 900),
                typeSpeed: asNumber(rawStartup.type, 24),
                hold: asNumber(rawStartup.hold, 700),
                cursor: rawStartup.cursor === undefined ? true : Boolean(rawStartup.cursor),
                lines: Array.isArray(rawStartup.lines)
                  ? rawStartup.lines.map((l) => String(l))
                  : defTheme.startup?.lines || [],
              },
            }
          : {}),
      };
    })(),
    backgrounds: firstSlice.backgrounds,
    layers: firstSlice.layers,
    groups: firstSlice.groups,
    look,
    glass,
    bar,
    floating,
    settings,
    customShaders:
      shadersList.length > 0
        ? shadersList
        : [{ filename: 'shaders/aurora.agsl', code: DEFAULT_AURORA_AGSL }],
    zipAssets,
    playerKeyframes: firstSlice.playerKeyframes,
    playerStyles: firstSlice.playerStyles,
    importedPlayers: importedPlayers.length > 0 ? importedPlayers : undefined,
    activeImportedPlayerIndex: 0,
    importedPackage: {
      sourceManifest: manifest,
      rawFilesBase64,
      dirty: false,
    },
  };

  await registerImportedFontFaces(project);
  return project;
}
