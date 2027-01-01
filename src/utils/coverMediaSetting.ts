import {
  LayerNode,
  MOCHY_LIMITS,
  MochyProject,
  MochySettingDef,
  MochySettingOption,
} from '../types/mochy';

export type CoverMediaMode = 'static' | 'animated' | 'video';

export const COVER_MEDIA_MODE_META: {
  value: CoverMediaMode;
  label: string;
  shortLabel: string;
  description: string;
}[] = [
  {
    value: 'static',
    label: 'Imagen estática',
    shortLabel: 'Estática',
    description: 'Muestra solo la carátula fija de la canción.',
  },
  {
    value: 'animated',
    label: 'Portada animada',
    shortLabel: 'Animada',
    description: 'Reproduce la carátula animada cuando esté disponible.',
  },
  {
    value: 'video',
    label: 'Video',
    shortLabel: 'Video',
    description: 'Reproduce el videoclip de la canción sobre la portada.',
  },
];

export const ALL_COVER_MEDIA_MODES: readonly CoverMediaMode[] = ['static', 'animated', 'video'];

export function isCoverMediaOptionValue(val: string | undefined): val is CoverMediaMode {
  return val === 'static' || val === 'animated' || val === 'video';
}

export function getCoverMediaModeFromProps(props: LayerNode['props']): CoverMediaMode | null {
  if (props.coverMediaDataUrl || props.coverMediaCustomUrl?.trim()) {
    return null;
  }
  const media = props.media || [];
  if (media.length === 0) return 'static';
  if (media.length === 1) {
    if (media[0] === 'still' || media[0] === 'off' || media[0] === 'none') return 'static';
    if (media[0] === 'video') return 'video';
    if (media[0] === 'animated' || media[0] === 'canvas') return 'animated';
  }
  return null;
}

export function hasLegacyCoverMedia(props: LayerNode['props']): boolean {
  if (props.coverMediaDataUrl || props.coverMediaCustomUrl?.trim()) return true;
  const media = props.media || [];
  if (media.length > 1) return true;
  return media.some((m) => m !== 'video' && m !== 'animated' && m !== 'canvas' && m !== 'still' && m !== 'off' && m !== 'none');
}

export function buildCoverMediaLayerPatch(mode: CoverMediaMode): Partial<LayerNode['props']> {
  return {
    media: mode === 'static' ? ['still'] : [mode],
    coverMediaDataUrl: undefined,
    coverMediaFileName: undefined,
    coverMediaCustomUrl: undefined,
  };
}

export function getCoverSettingModes(setting: MochySettingDef | undefined): CoverMediaMode[] {
  if (!setting || setting.type !== 'select' || !Array.isArray(setting.options)) return [];
  const seen = new Set<CoverMediaMode>();
  const out: CoverMediaMode[] = [];
  for (const op of setting.options) {
    if (isCoverMediaOptionValue(op.value) && !seen.has(op.value)) {
      seen.add(op.value);
      out.push(op.value);
    }
  }
  return out;
}

export function isCoverMediaSelectSetting(
  setting: MochySettingDef,
  layers: LayerNode[] = []
): boolean {
  if (setting.type !== 'select') return false;
  if (layers.some((l) => l.type === 'cover' && l.props.coverMenuKey === setting.key)) {
    return true;
  }
  const opts = setting.options || [];
  return opts.length > 0 && opts.every((o) => isCoverMediaOptionValue(o.value));
}

export function buildUniqueCoverModeKey(settings: MochySettingDef[]): string {
  const used = new Set(settings.map((s) => s.key));
  if (!used.has('cover_mode')) return 'cover_mode';
  let idx = 2;
  while (used.has(`cover_mode_${idx}`)) idx++;
  return `cover_mode_${idx}`;
}

export function buildCoverMediaSettingDef(
  key: string,
  defaultMode: CoverMediaMode = 'animated',
  enabledModes: readonly CoverMediaMode[] = ALL_COVER_MEDIA_MODES,
  inCustomise = true
): MochySettingDef {
  const uniqueModes = ALL_COVER_MEDIA_MODES.filter((m) => enabledModes.includes(m));
  const modes = uniqueModes.length > 0 ? uniqueModes : [...ALL_COVER_MEDIA_MODES];
  const safeDefault = modes.includes(defaultMode) ? defaultMode : modes[0];
  const options: MochySettingOption[] = modes.map((m) => {
    const meta = COVER_MEDIA_MODE_META.find((item) => item.value === m)!;
    return { value: meta.value, label: meta.label };
  });

  return {
    key,
    label: 'Modo de portada',
    type: 'select',
    defaultValue: safeDefault,
    description: 'Elige entre imagen estática, portada animada o video.',
    inCustomise,
    options,
  };
}

export function resolveCoverMenuSettingForLayer(
  layer: LayerNode,
  project?: Pick<MochyProject, 'settings' | 'includeMenus'>
): MochySettingDef | undefined {
  if (!project || project.includeMenus === false) return undefined;
  const key = layer.props.coverMenuKey?.trim();
  if (!key) return undefined;
  const st = project.settings.find((s) => s.key === key && s.type === 'select');
  if (!st) return undefined;
  return getCoverSettingModes(st).length > 0 ? st : undefined;
}

export function canAddSettingToCustomise(settings: MochySettingDef[]): boolean {
  const inCustomiseCount = settings.filter(
    (s) => s.inCustomise !== false && s.key !== 'quality' && s.key !== 'atmos'
  ).length;
  return inCustomiseCount < MOCHY_LIMITS.MAX_CUSTOMISE_SETTINGS;
}
