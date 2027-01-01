import { AndroidPreviewVersion, LayerFilters } from '../types/mochy';

export function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const clean = hex.replace('#', '');
  if (clean.length === 6) {
    return {
      r: parseInt(clean.slice(0, 2), 16),
      g: parseInt(clean.slice(2, 4), 16),
      b: parseInt(clean.slice(4, 6), 16),
    };
  }
  if (clean.length === 8) {
    return {
      r: parseInt(clean.slice(2, 4), 16),
      g: parseInt(clean.slice(4, 6), 16),
      b: parseInt(clean.slice(6, 8), 16),
    };
  }
  return null;
}

/**
 * Computes browser preview CSS filter/backdrop values strictly from Mochy-native
 * LayerFilters and the selected simulated Android OS version.
 */
export function buildMochyFilterCss(
  filters: LayerFilters,
  androidVersion: AndroidPreviewVersion = '14+'
): {
  elementFilter: string;
  backdropBlurPx: number;
  dropShadowCss?: string;
} {
  const supportsElementBlur = androidVersion === '14+';
  const supportsGlassBlur = androidVersion === '14+' || androidVersion === '11';

  const blurPx =
    supportsElementBlur && filters.blur > 0 ? Number((filters.blur * 0.5).toFixed(1)) : 0;

  const dropShadowCss = filters.dropShadow
    ? 'drop-shadow(0px 8px 16px rgba(0,0,0,0.48))'
    : undefined;

  const filterParts: string[] = [];
  if (blurPx > 0) filterParts.push(`blur(${blurPx}px)`);
  if (dropShadowCss) filterParts.push(dropShadowCss);

  const rawGlass = filters.glassFrost > 0 ? filters.glassFrost : 0;
  const backdropBlurPx = supportsGlassBlur
    ? Number((rawGlass * (androidVersion === '11' ? 0.5 : 0.72)).toFixed(1))
    : 0;

  return {
    elementFilter: filterParts.length > 0 ? filterParts.join(' ') : 'none',
    backdropBlurPx,
    dropShadowCss,
  };
}
