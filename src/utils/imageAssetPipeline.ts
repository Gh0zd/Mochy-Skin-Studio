import { MOCHY_LIMITS } from '../types/mochy';
import { sanitizeSvgPathD } from './mochySanitizer';

export const MAX_MOCHY_IMAGE_SIDE_PX = 1200;

export function normalizeSafeAssetSlug(raw: string, fallback = 'layer'): string {
  const ascii = (raw || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^[_-]+|[_-]+$/g, '')
    .replace(/_{2,}/g, '_')
    .slice(0, 36);
  return ascii || fallback;
}

export function isUnsafeAssetFilename(name?: string): boolean {
  if (!name) return false;
  const cleaned = name.replace(/^assets\//i, '').replace(/^images\//i, '');
  const stem = cleaned.replace(/\.[^.]+$/, '');
  return (
    cleaned !== cleaned.toLowerCase() ||
    /[^a-z0-9_.-]/i.test(cleaned) ||
    /\s/.test(cleaned) ||
    stem.length === 0
  );
}

export function isValidMediaDataUrl(dataUrl?: string): boolean {
  if (!dataUrl || typeof dataUrl !== 'string') return false;
  const trimmed = dataUrl.trim();
  if (!trimmed.startsWith('data:')) return false;
  const commaIdx = trimmed.indexOf(',');
  if (commaIdx < 0) return false;
  const meta = trimmed.slice(0, commaIdx).toLowerCase();
  const payload = trimmed.slice(commaIdx + 1).trim();
  if (!payload) return false;
  if (meta.includes('image/svg+xml')) return true;
  if (
    meta.includes('image/png') ||
    meta.includes('image/webp') ||
    meta.includes('image/jpeg') ||
    meta.includes('image/jpg') ||
    meta.includes('image/gif') ||
    meta.includes('video/webm') ||
    meta.includes('video/mp4')
  ) {
    return payload.length >= 16;
  }
  return false;
}

export function dataUrlToBytes(dataUrl: string): Uint8Array {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx < 0) return new Uint8Array(0);
  const meta = dataUrl.slice(0, commaIdx).toLowerCase();
  const body = dataUrl.slice(commaIdx + 1);
  if (!body) return new Uint8Array(0);
  if (meta.includes(';base64')) {
    try {
      const bin = atob(body);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return bytes;
    } catch {
      return new Uint8Array(0);
    }
  }
  try {
    return new TextEncoder().encode(decodeURIComponent(body));
  } catch {
    return new TextEncoder().encode(body);
  }
}

export function getMediaExtFromDataUrl(
  dataUrl: string
): 'png' | 'webp' | 'jpg' | 'gif' | 'webm' | 'mp4' {
  const header = dataUrl.slice(0, 64).toLowerCase();
  if (header.includes('video/webm')) return 'webm';
  if (header.includes('video/mp4')) return 'mp4';
  if (header.includes('image/gif')) return 'gif';
  if (header.includes('image/webp')) return 'webp';
  if (header.includes('image/jpeg') || header.includes('image/jpg')) return 'jpg';
  return 'png';
}

export interface TranscodedAssetResult {
  dataUrl: string;
  ext: 'png' | 'gif' | 'webm' | 'mp4';
  bytes: Uint8Array;
  width: number;
  height: number;
  downscaled: boolean;
  wasConvertedToPng: boolean;
}

export async function transcodeMediaDataUrlForMochy(
  dataUrl: string,
  maxSide = MAX_MOCHY_IMAGE_SIDE_PX
): Promise<TranscodedAssetResult | null> {
  if (!isValidMediaDataUrl(dataUrl)) return null;
  const rawExt = getMediaExtFromDataUrl(dataUrl);

  // Preserve animated GIF / WebM / MP4 binaries untouched so loops work on Android
  if (rawExt === 'gif' || rawExt === 'webm' || rawExt === 'mp4') {
    const bytes = dataUrlToBytes(dataUrl);
    if (bytes.length === 0) return null;

    if (rawExt === 'gif' && typeof Image !== 'undefined') {
      const dims = await new Promise<{ w: number; h: number }>((resolve) => {
        const img = new Image();
        img.onload = () => resolve({ w: img.naturalWidth || 240, h: img.naturalHeight || 240 });
        img.onerror = () => resolve({ w: 240, h: 240 });
        img.src = dataUrl;
      });
      return {
        dataUrl,
        ext: 'gif',
        bytes,
        width: dims.w,
        height: dims.h,
        downscaled: false,
        wasConvertedToPng: false,
      };
    }

    return {
      dataUrl,
      ext: rawExt,
      bytes,
      width: 240,
      height: 240,
      downscaled: false,
      wasConvertedToPng: false,
    };
  }

  // Static bitmap or SVG -> decode and serialize as normalized binary PNG <= maxSide
  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    const bytes = dataUrlToBytes(dataUrl);
    if (bytes.length === 0) return null;
    return {
      dataUrl,
      ext: 'png',
      bytes,
      width: 240,
      height: 240,
      downscaled: false,
      wasConvertedToPng: rawExt !== 'png',
    };
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const natW = Math.max(1, img.naturalWidth || img.width || 240);
      const natH = Math.max(1, img.naturalHeight || img.height || 240);
      const largest = Math.max(natW, natH);
      const ratio = largest > maxSide ? maxSide / largest : 1;
      const outW = Math.max(1, Math.round(natW * ratio));
      const outH = Math.max(1, Math.round(natH * ratio));
      const downscaled = ratio < 1;

      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        const bytes = dataUrlToBytes(dataUrl);
        resolve(
          bytes.length > 0
            ? {
                dataUrl,
                ext: 'png',
                bytes,
                width: natW,
                height: natH,
                downscaled: false,
                wasConvertedToPng: false,
              }
            : null
        );
        return;
      }
      ctx.clearRect(0, 0, outW, outH);
      ctx.drawImage(img, 0, 0, outW, outH);
      const pngDataUrl = canvas.toDataURL('image/png');
      const bytes = dataUrlToBytes(pngDataUrl);
      if (bytes.length === 0) {
        resolve(null);
        return;
      }
      resolve({
        dataUrl: pngDataUrl,
        ext: 'png',
        bytes,
        width: outW,
        height: outH,
        downscaled,
        wasConvertedToPng: rawExt !== 'png',
      });
    };
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

function solveLinear8(A: number[][], b: number[]): number[] | null {
  const n = 8;
  const M = A.map((row, r) => [...row, b[r]]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(M[r][col]) > Math.abs(M[pivot][col])) pivot = r;
    }
    if (Math.abs(M[pivot][col]) < 1e-10) return null;
    if (pivot !== col) {
      const tmp = M[col];
      M[col] = M[pivot];
      M[pivot] = tmp;
    }
    const div = M[col][col];
    for (let j = col; j <= n; j++) M[col][j] /= div;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = M[r][col];
      if (factor === 0) continue;
      for (let j = col; j <= n; j++) M[r][j] -= factor * M[col][j];
    }
  }
  return M.map((row) => row[n]);
}

function computePlanarHomography(
  srcPts: [number, number][],
  dstPts: [number, number][]
): number[] | null {
  const A: number[][] = [];
  const b: number[] = [];
  for (let i = 0; i < 4; i++) {
    const [sx, sy] = srcPts[i];
    const [dx, dy] = dstPts[i];
    A.push([sx, sy, 1, 0, 0, 0, -dx * sx, -dx * sy]);
    b.push(dx);
    A.push([0, 0, 0, sx, sy, 1, -dy * sx, -dy * sy]);
    b.push(dy);
  }
  const h = solveLinear8(A, b);
  if (!h) return null;
  return [...h, 1];
}

/**
 * Bakes 3D CSS-equivalent perspective (rotateX / rotateY / focal distance) into a crisp
 * transparent PNG using inverse 3x3 planar homography + bilinear sampling.
 * Keeps animated GIF / video assets untouched (falls back to transcodeMediaDataUrlForMochy).
 */
export async function applyPerspectiveHomographyPng(
  dataUrl: string,
  options: {
    rotateX?: number;
    rotateY?: number;
    flipH?: boolean;
    flipV?: boolean;
    perspective?: number;
    layerWidth?: number;
    layerHeight?: number;
    maxSide?: number;
  }
): Promise<TranscodedAssetResult | null> {
  const rxDeg = Math.max(-45, Math.min(45, options.rotateX ?? 0));
  const ryDeg = Math.max(-45, Math.min(45, options.rotateY ?? 0));
  const flipH = Boolean(options.flipH);
  const flipV = Boolean(options.flipV);
  const maxSide = options.maxSide ?? MAX_MOCHY_IMAGE_SIDE_PX;

  const hasTilt = Math.abs(rxDeg) >= 0.5 || Math.abs(ryDeg) >= 0.5;
  if (!hasTilt && !flipH && !flipV) {
    return transcodeMediaDataUrlForMochy(dataUrl, maxSide);
  }

  const rawExt = getMediaExtFromDataUrl(dataUrl);
  if (
    rawExt === 'gif' ||
    rawExt === 'webm' ||
    rawExt === 'mp4' ||
    typeof document === 'undefined' ||
    typeof Image === 'undefined'
  ) {
    return transcodeMediaDataUrlForMochy(dataUrl, maxSide);
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = async () => {
      const natW = Math.max(2, img.naturalWidth || img.width || 240);
      const natH = Math.max(2, img.naturalHeight || img.height || 240);
      const largest = Math.max(natW, natH);
      const ratio = largest > maxSide ? maxSide / largest : 1;
      const srcW = Math.max(2, Math.round(natW * ratio));
      const srcH = Math.max(2, Math.round(natH * ratio));

      const srcCanvas = document.createElement('canvas');
      srcCanvas.width = srcW;
      srcCanvas.height = srcH;
      const srcCtx = srcCanvas.getContext('2d');
      if (!srcCtx) {
        resolve(await transcodeMediaDataUrlForMochy(dataUrl, maxSide));
        return;
      }
      srcCtx.clearRect(0, 0, srcW, srcH);
      srcCtx.save();
      if (flipH || flipV) {
        srcCtx.translate(flipH ? srcW : 0, flipV ? srcH : 0);
        srcCtx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
      }
      srcCtx.drawImage(img, 0, 0, srcW, srcH);
      srcCtx.restore();
      if (!hasTilt) {
        const flippedPng = srcCanvas.toDataURL('image/png');
        const bytes = dataUrlToBytes(flippedPng);
        if (bytes.length === 0) {
          resolve(await transcodeMediaDataUrlForMochy(dataUrl, maxSide));
          return;
        }
        resolve({
          dataUrl: flippedPng,
          ext: 'png',
          bytes,
          width: srcW,
          height: srcH,
          downscaled: ratio < 1,
          wasConvertedToPng: true,
        });
        return;
      }
      const srcImgData = srcCtx.getImageData(0, 0, srcW, srcH);
      const srcPixels = srcImgData.data;

      // Scale CSS perspective distance from layer dp space into image pixel space
      const refLayerSide = Math.max(16, options.layerWidth ?? srcW, options.layerHeight ?? srcH);
      const focalCss = Math.max(220, Math.min(2000, options.perspective ?? 800));
      const focalPx = Math.max(srcW * 0.65, focalCss * (Math.max(srcW, srcH) / refLayerSide));

      const rx = (rxDeg * Math.PI) / 180;
      const ry = (ryDeg * Math.PI) / 180;
      const cosX = Math.cos(rx);
      const sinX = Math.sin(rx);
      const cosY = Math.cos(ry);
      const sinY = Math.sin(ry);

      const hw = srcW / 2;
      const hh = srcH / 2;
      const localCorners: [number, number][] = [
        [-hw, -hh],
        [hw, -hh],
        [hw, hh],
        [-hw, hh],
      ];

      // CSS transform: perspective(P) rotateX(rx) rotateY(ry)
      const projected = localCorners.map(([cx, cy]): [number, number] => {
        // 1. rotateY(ry)
        const x1 = cx * cosY;
        const y1 = cy;
        const z1 = -cx * sinY;
        // 2. rotateX(rx)
        const x2 = x1;
        const y2 = y1 * cosX - z1 * sinX;
        const z2 = y1 * sinX + z1 * cosX;
        const denom = Math.max(focalPx * 0.2, focalPx - z2);
        const s = focalPx / denom;
        return [x2 * s, y2 * s];
      });

      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      for (const [px, py] of projected) {
        if (px < minX) minX = px;
        if (px > maxX) maxX = px;
        if (py < minY) minY = py;
        if (py > maxY) maxY = py;
      }

      const rawOutW = Math.max(2, Math.ceil(maxX - minX + 4));
      const rawOutH = Math.max(2, Math.ceil(maxY - minY + 4));
      const outLargest = Math.max(rawOutW, rawOutH);
      const outScale = outLargest > maxSide ? maxSide / outLargest : 1;
      const outW = Math.max(2, Math.round(rawOutW * outScale));
      const outH = Math.max(2, Math.round(rawOutH * outScale));

      const dstPts: [number, number][] = projected.map(([px, py]) => [
        (px - minX) * outScale + 2 * outScale,
        (py - minY) * outScale + 2 * outScale,
      ]);
      const srcPts: [number, number][] = [
        [0, 0],
        [srcW - 1, 0],
        [srcW - 1, srcH - 1],
        [0, srcH - 1],
      ];

      // Inverse homography maps destination pixels (dx, dy) -> source pixels (sx, sy)
      const Hinv = computePlanarHomography(dstPts, srcPts);
      if (!Hinv) {
        resolve(await transcodeMediaDataUrlForMochy(dataUrl, maxSide));
        return;
      }

      const dstCanvas = document.createElement('canvas');
      dstCanvas.width = outW;
      dstCanvas.height = outH;
      const dstCtx = dstCanvas.getContext('2d');
      if (!dstCtx) {
        resolve(await transcodeMediaDataUrlForMochy(dataUrl, maxSide));
        return;
      }
      const dstImg = dstCtx.createImageData(outW, outH);
      const dst = dstImg.data;

      const [h0, h1, h2, h3, h4, h5, h6, h7, h8] = Hinv;
      for (let dy = 0; dy < outH; dy++) {
        for (let dx = 0; dx < outW; dx++) {
          const w = h6 * dx + h7 * dy + h8;
          if (Math.abs(w) < 1e-8) continue;
          const sx = (h0 * dx + h1 * dy + h2) / w;
          const sy = (h3 * dx + h4 * dy + h5) / w;
          if (sx < -0.5 || sx > srcW - 0.5 || sy < -0.5 || sy > srcH - 0.5) continue;

          // Edge AA weight at quad boundary
          const edgeX = Math.min(sx + 0.5, srcW - 0.5 - sx, 1);
          const edgeY = Math.min(sy + 0.5, srcH - 0.5 - sy, 1);
          const edgeAlpha = Math.max(0, Math.min(1, Math.min(edgeX, edgeY)));
          if (edgeAlpha <= 0) continue;

          const clampedX = Math.max(0, Math.min(srcW - 1, sx));
          const clampedY = Math.max(0, Math.min(srcH - 1, sy));
          const x0 = Math.floor(clampedX);
          const y0 = Math.floor(clampedY);
          const x1 = Math.min(srcW - 1, x0 + 1);
          const y1 = Math.min(srcH - 1, y0 + 1);
          const fx = clampedX - x0;
          const fy = clampedY - y0;

          const i00 = (y0 * srcW + x0) * 4;
          const i10 = (y0 * srcW + x1) * 4;
          const i01 = (y1 * srcW + x0) * 4;
          const i11 = (y1 * srcW + x1) * 4;

          const w00 = (1 - fx) * (1 - fy);
          const w10 = fx * (1 - fy);
          const w01 = (1 - fx) * fy;
          const w11 = fx * fy;

          const oIdx = (dy * outW + dx) * 4;
          dst[oIdx] = Math.round(
            srcPixels[i00] * w00 +
              srcPixels[i10] * w10 +
              srcPixels[i01] * w01 +
              srcPixels[i11] * w11
          );
          dst[oIdx + 1] = Math.round(
            srcPixels[i00 + 1] * w00 +
              srcPixels[i10 + 1] * w10 +
              srcPixels[i01 + 1] * w01 +
              srcPixels[i11 + 1] * w11
          );
          dst[oIdx + 2] = Math.round(
            srcPixels[i00 + 2] * w00 +
              srcPixels[i10 + 2] * w10 +
              srcPixels[i01 + 2] * w01 +
              srcPixels[i11 + 2] * w11
          );
          dst[oIdx + 3] = Math.round(
            (srcPixels[i00 + 3] * w00 +
              srcPixels[i10 + 3] * w10 +
              srcPixels[i01 + 3] * w01 +
              srcPixels[i11 + 3] * w11) *
              edgeAlpha
          );
        }
      }

      dstCtx.putImageData(dstImg, 0, 0);
      const pngDataUrl = dstCanvas.toDataURL('image/png');
      const bytes = dataUrlToBytes(pngDataUrl);
      if (bytes.length === 0) {
        resolve(await transcodeMediaDataUrlForMochy(dataUrl, maxSide));
        return;
      }
      resolve({
        dataUrl: pngDataUrl,
        ext: 'png',
        bytes,
        width: outW,
        height: outH,
        downscaled: ratio < 1 || outScale < 1,
        wasConvertedToPng: true,
      });
    };
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

export interface ParsedSvgImport {
  kind: 'path' | 'raster';
  d?: string;
  viewBox?: string;
  width?: number;
  height?: number;
}

export function inspectSvgForVectorImport(svgText: string): ParsedSvgImport {
  const trimmed = (svgText || '').trim();
  if (!trimmed.includes('<svg')) {
    return { kind: 'raster' };
  }

  // Complex SVGs with gradients, filters, masks, text, or embedded bitmaps should be rasterized to PNG
  if (
    /<(image|linearGradient|radialGradient|filter|mask|clipPath|text|foreignObject|use)\b/i.test(
      trimmed
    )
  ) {
    return { kind: 'raster' };
  }

  // Non-path geometric primitives (circle/rect/polygon/ellipse/line) -> rasterize cleanly to PNG unless simple path
  if (/<(circle|rect|polygon|polyline|ellipse)\b/i.test(trimmed)) {
    return { kind: 'raster' };
  }

  const parsed = sanitizeSvgPathD(trimmed);
  if (!parsed.isValidVector || !parsed.d) {
    return { kind: 'raster' };
  }

  // Check if multiple paths have conflicting fill colors
  const fillMatches = Array.from(trimmed.matchAll(/\bfill=["']([^"']+)["']/gi))
    .map((m) => m[1].trim().toLowerCase())
    .filter((f) => f !== 'none' && f !== 'currentcolor');
  const uniqueFills = new Set(fillMatches);
  if (uniqueFills.size > 1) {
    return { kind: 'raster' };
  }

  let viewBox = parsed.viewBox;
  let width = 48;
  let height = 48;

  if (viewBox) {
    const nums = viewBox
      .trim()
      .split(/[\s,]+/)
      .map(Number);
    if (nums.length === 4 && nums.every((n) => Number.isFinite(n))) {
      width = Math.max(8, Math.round(nums[2] || 48));
      height = Math.max(8, Math.round(nums[3] || 48));
    }
  } else {
    const wMatch = trimmed.match(/\bwidth=["']([0-9.]+)/i);
    const hMatch = trimmed.match(/\bheight=["']([0-9.]+)/i);
    if (wMatch && hMatch) {
      const w = Math.max(8, Math.round(Number(wMatch[1])));
      const h = Math.max(8, Math.round(Number(hMatch[1])));
      width = w;
      height = h;
      viewBox = `0 0 ${w} ${h}`;
    } else {
      viewBox = '0 0 24 24';
    }
  }

  return {
    kind: 'path',
    d: parsed.d,
    viewBox,
    width,
    height,
  };
}

export type ProcessedUploadResult =
  | { ok: false; error: string }
  | {
      ok: true;
      kind: 'path';
      baseName: string;
      d: string;
      viewBox: string;
      width: number;
      height: number;
    }
  | {
      ok: true;
      kind: 'raster';
      baseName: string;
      assetFilename: string;
      dataUrl: string;
      ext: 'png' | 'gif' | 'webm' | 'mp4';
      width: number;
      height: number;
      downscaled: boolean;
      overRecommendedSize: boolean;
    };

export async function processUploadedMediaFile(
  file: File,
  maxSide = MAX_MOCHY_IMAGE_SIDE_PX
): Promise<ProcessedUploadResult> {
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  if (ext === 'webm' || ext === 'mp4' || ext === 'mov' || ext === 'avi') {
    return {
      ok: false,
      error: `Mochy no es compatible con archivos .${ext} en el ZIP (solo .png, .jpg, .webp y .gif). Convierte tu animación a WebP animado (mantiene transparencia) o GIF.`,
    };
  }
  if (!['png', 'webp', 'jpg', 'jpeg', 'gif', 'svg'].includes(ext)) {
    return {
      ok: false,
      error: `Formato .${ext || '?'} no soportado. Usa PNG, WebP (estático o animado), JPG, GIF o SVG.`,
    };
  }
  if (file.size <= 0) {
    return { ok: false, error: `${file.name} está vacío (0 bytes).` };
  }
  if (file.size > MOCHY_LIMITS.MAX_FILE_BYTES) {
    return {
      ok: false,
      error: `${file.name} supera el límite máximo de 24 MB por archivo en Mochy.`,
    };
  }

  const baseName = file.name.replace(/\.[^.]+$/, '') || 'media';
  const safeBase = normalizeSafeAssetSlug(baseName, 'media');
  const overRecommendedSize = file.size > MOCHY_LIMITS.MAX_IMAGE_BYTES;

  if (ext === 'svg') {
    const svgText = await file.text();
    const vec = inspectSvgForVectorImport(svgText);
    if (vec.kind === 'path' && vec.d) {
      return {
        ok: true,
        kind: 'path',
        baseName,
        d: vec.d,
        viewBox: vec.viewBox || '0 0 24 24',
        width: Math.min(300, Math.max(24, vec.width || 64)),
        height: Math.min(300, Math.max(24, vec.height || 64)),
      };
    }

    // Complex SVG -> rasterize cleanly to PNG
    const svgBlob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
    const objUrl = URL.createObjectURL(svgBlob);
    try {
      const transcoded = await new Promise<TranscodedAssetResult | null>((resolve) => {
        const img = new Image();
        img.onload = async () => {
          const natW = Math.max(64, img.naturalWidth || 512);
          const natH = Math.max(64, img.naturalHeight || 512);
          const largest = Math.max(natW, natH);
          const ratio = largest > maxSide ? maxSide / largest : 1;
          const outW = Math.max(1, Math.round(natW * ratio));
          const outH = Math.max(1, Math.round(natH * ratio));
          const canvas = document.createElement('canvas');
          canvas.width = outW;
          canvas.height = outH;
          const ctx = canvas.getContext('2d');
          if (!ctx) return resolve(null);
          ctx.drawImage(img, 0, 0, outW, outH);
          const pngDataUrl = canvas.toDataURL('image/png');
          const bytes = dataUrlToBytes(pngDataUrl);
          if (bytes.length === 0) return resolve(null);
          resolve({
            dataUrl: pngDataUrl,
            ext: 'png',
            bytes,
            width: outW,
            height: outH,
            downscaled: ratio < 1,
            wasConvertedToPng: true,
          });
        };
        img.onerror = () => resolve(null);
        img.src = objUrl;
      });
      if (!transcoded) {
        return { ok: false, error: `No se pudo rasterizar el archivo SVG ${file.name}.` };
      }
      return {
        ok: true,
        kind: 'raster',
        baseName,
        assetFilename: `assets/${safeBase}.png`,
        dataUrl: transcoded.dataUrl,
        ext: 'png',
        width: transcoded.width,
        height: transcoded.height,
        downscaled: transcoded.downscaled,
        overRecommendedSize,
      };
    } finally {
      URL.revokeObjectURL(objUrl);
    }
  }

  const rawDataUrl = await new Promise<string | null>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });

  if (!rawDataUrl) {
    return { ok: false, error: `No se pudo leer ${file.name}.` };
  }

  const transcoded = await transcodeMediaDataUrlForMochy(rawDataUrl, maxSide);
  if (!transcoded) {
    return { ok: false, error: `No se pudo decodificar la imagen ${file.name}.` };
  }

  return {
    ok: true,
    kind: 'raster',
    baseName,
    assetFilename: `assets/${safeBase}.${transcoded.ext}`,
    dataUrl: transcoded.dataUrl,
    ext: transcoded.ext,
    width: transcoded.width,
    height: transcoded.height,
    downscaled: transcoded.downscaled,
    overRecommendedSize: overRecommendedSize || transcoded.bytes.length > MOCHY_LIMITS.MAX_IMAGE_BYTES,
  };
}
