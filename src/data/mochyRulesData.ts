import { MOCHY_LIMITS } from '../types/mochy';
import {
  MOCHY_ACTION_GROUPS,
  MOCHY_BLOCKED_ROUTES,
  MOCHY_LOOK_SPEC,
  MOCHY_NATIVE_SHEETS,
  MOCHY_SAFE_ROUTES,
  MOCHY_SAFE_SETTINGS,
} from './mochyCapabilities';

export interface MenuLayoutSpec {
  usesFields: string[];
}

export const limitsDoc = {
  structure: {
    maxBlocksPerList: MOCHY_LIMITS.MAX_BLOCKS_PER_LIST,
    maxGroupDepth: MOCHY_LIMITS.MAX_GROUP_DEPTH,
    maxBarTabs: MOCHY_LIMITS.MAX_BAR_TABS,
    barLabelChars: MOCHY_LIMITS.MAX_BAR_LABEL_LEN,
    maxSheets: MOCHY_LIMITS.MAX_SHEETS,
    maxActions: MOCHY_LIMITS.MAX_ACTIONS,
    actionTitleChars: MOCHY_LIMITS.MAX_ACTION_TITLE_LEN,
    maxMenuItems: MOCHY_LIMITS.MAX_MENU_ITEMS,
    menuItemTitleChars: MOCHY_LIMITS.MAX_MENU_TITLE_LEN,
  },
  zip: {
    unpackedExtensions: ['png', 'jpg', 'jpeg', 'webp', 'gif', 'otf', 'ttf', 'agsl', 'sksl', 'eel'],
  },
  video: {
    notUnpacked: ['webm', 'mp4', 'mkv', 'mov', 'avi', 'm4v'],
    mediaFieldValues: ['auto', 'video', 'animated', 'canvas', 'still', 'off', 'none', '<url>'],
  },
  look: {
    blurQuality: [...MOCHY_LOOK_SPEC.enums.blurQuality] as string[],
    bottomBar: [...MOCHY_LOOK_SPEC.enums.bottomBar] as string[],
  },
  blocks: {
    stack: {
      align: ['center', 'top', 'bottom', 'start', 'end'] as string[],
    },
    scroll: {
      direction: ['column', 'row'] as string[],
    },
  },
  glassShader: {
    customUniformsMax: MOCHY_LIMITS.MAX_SHADER_UNIFORMS,
  },
  bar: {
    fieldsInParser: [
      'tabs',
      'height',
      'side',
      'corner',
      'glass',
      'fill',
      'colors',
      'gradient',
      'iconSize',
      'drag',
      'outline',
      'shadow',
      'labels',
      'color',
      'active',
      'indicator',
      'shader',
      'uniforms',
      'keyframes',
      'press',
      'select',
      'idle',
      'collapse',
      'pillOverflow',
      'settingsInHeader',
      'designWidth',
      'scale',
    ],
    labels: ['never', 'selected', 'always'],
    indicator: ['pill', 'dot', 'line', 'glow', 'none'],
    settingsTabAlwaysKeptUnlessHeader: true,
  },
  mini: {
    align: ['start', 'center', 'end'],
    height: { min: 44, max: 72, default: 64 },
    side: { min: 8, max: 40, default: 24 },
    padding: { min: 0, max: 32, default: 0 },
  },
  menuStyle: {
    layout: ['stack', 'pill', 'card', 'grid'],
  },
  menuLayouts: {
    allLayouts: ['dim', 'backdropBlur', 'atBottom', 'showDefaults', 'triggerIcon'],
    stack: {
      usesFields: [
        'fill',
        'activeFill',
        'ink',
        'labelColor',
        'labelFill',
        'corner',
        'stroke',
        'strokeColor',
        'glass',
        'size',
        'gap',
      ],
    },
    pill: {
      usesFields: [
        'fill',
        'activeFill',
        'ink',
        'labelColor',
        'corner',
        'stroke',
        'strokeColor',
        'glass',
        'size',
        'gap',
      ],
    },
    card: {
      usesFields: [
        'fill',
        'activeFill',
        'ink',
        'labelColor',
        'corner',
        'stroke',
        'strokeColor',
        'glass',
      ],
    },
    grid: {
      usesFields: [
        'columns',
        'fill',
        'activeFill',
        'ink',
        'labelColor',
        'corner',
        'stroke',
        'strokeColor',
        'glass',
        'gap',
      ],
    },
  } as {
    allLayouts: string[];
    stack: MenuLayoutSpec;
    pill: MenuLayoutSpec;
    card: MenuLayoutSpec;
    grid: MenuLayoutSpec;
    [key: string]: MenuLayoutSpec | string[];
  },
  widthlessBlocks: [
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
  ],
};

export const allowedActionsDoc: { kinds: Record<string, string[]> } = {
  kinds: Object.fromEntries(
    MOCHY_ACTION_GROUPS.map((g) => [
      g.id,
      g.entries.flatMap((e) => [e.id, ...(e.aliases || [])]),
    ])
  ),
};

export const allowedSheetsDoc: { kinds: Record<string, string[]> } = {
  kinds: {
    native: MOCHY_NATIVE_SHEETS.flatMap((s) => [s.id, ...(s.aliases || [])]),
  },
};

const routeAliases: Record<string, string> = {};
const plainRoutes: string[] = [];
for (const entry of MOCHY_SAFE_ROUTES) {
  if (!entry.id.includes('{id}')) {
    plainRoutes.push(entry.id);
    if (entry.aliases) {
      for (const alias of entry.aliases) {
        routeAliases[alias] = entry.id;
      }
    }
  }
}

export const safeRoutesDoc: {
  aliases: Record<string, string>;
  plainRoutes: string[];
  sensitivePrefixes_BLOCKED: string[];
  rules: string;
} = {
  aliases: routeAliases,
  plainRoutes,
  sensitivePrefixes_BLOCKED: [...MOCHY_BLOCKED_ROUTES],
  rules:
    'Ruta inválida: no se permiten barras iniciales, "..", "?", "#", "://" ni prefijos bloqueados.',
};

export const safeSettingsDoc: { settings: { id: string }[] } = {
  settings: MOCHY_SAFE_SETTINGS.flatMap((entry) => [
    { id: entry.key },
    ...(entry.aliases || []).map((a) => ({ id: a })),
  ]),
};
