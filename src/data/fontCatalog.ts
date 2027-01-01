import { MochyProject } from '../types/mochy';
import { registerImportedFontFaces } from '../utils/mochyZipImporter';

export interface FontCatalogPreset {
  id: string;
  label: string;
  subtitle: string;
  formatBadge: 'O' | 'TT' | 'SYS';
  category: 'sans' | 'serif' | 'mono' | 'condensed';
  previewCssFamily: string;
  regularFile?: string;
  boldFile?: string;
  regularUrl?: string;
  boldUrl?: string;
  sampleText: string;
}

export const FONT_CATALOG_PRESETS: FontCatalogPreset[] = [
  {
    id: 'system-default',
    label: 'Sistema Android (Roboto)',
    subtitle: 'Nativa ligera sin peso en ZIP',
    formatBadge: 'SYS',
    category: 'sans',
    previewCssFamily: '"Roboto", "Inter", system-ui, sans-serif',
    sampleText: 'Midnight Telemetry · 24-bit',
  },
  {
    id: 'inter',
    label: 'Inter UI',
    subtitle: 'OpenType moderna de alta legibilidad',
    formatBadge: 'O',
    category: 'sans',
    previewCssFamily: '"StudioCatalogInter", sans-serif',
    regularFile: 'Inter-Regular.otf',
    boldFile: 'Inter-SemiBold.otf',
    regularUrl: '/fonts/Inter-Regular.otf',
    boldUrl: '/fonts/Inter-SemiBold.otf',
    sampleText: 'Midnight Telemetry · 24-bit',
  },
  {
    id: 'noto-sans',
    label: 'Noto Sans',
    subtitle: 'Humanista limpia estilo Android',
    formatBadge: 'TT',
    category: 'sans',
    previewCssFamily: '"StudioCatalogNotoSans", sans-serif',
    regularFile: 'NotoSans-Regular.ttf',
    boldFile: 'NotoSans-Bold.ttf',
    regularUrl: '/fonts/NotoSans-Regular.ttf',
    boldUrl: '/fonts/NotoSans-Bold.ttf',
    sampleText: 'Midnight Telemetry · 24-bit',
  },
  {
    id: 'liberation-sans',
    label: 'Liberation Sans',
    subtitle: 'Geométrica neutra clásica',
    formatBadge: 'TT',
    category: 'sans',
    previewCssFamily: '"StudioCatalogLibSans", sans-serif',
    regularFile: 'LiberationSans-Regular.ttf',
    boldFile: 'LiberationSans-Bold.ttf',
    regularUrl: '/fonts/LiberationSans-Regular.ttf',
    boldUrl: '/fonts/LiberationSans-Bold.ttf',
    sampleText: 'Solstice Echo · Studio',
  },
  {
    id: 'liberation-narrow',
    label: 'Liberation Narrow',
    subtitle: 'Condensada compacta para títulos largos',
    formatBadge: 'TT',
    category: 'condensed',
    previewCssFamily: '"StudioCatalogLibNarrow", sans-serif',
    regularFile: 'LiberationSansNarrow-Regular.ttf',
    boldFile: 'LiberationSansNarrow-Bold.ttf',
    regularUrl: '/fonts/LiberationSansNarrow-Regular.ttf',
    boldUrl: '/fonts/LiberationSansNarrow-Bold.ttf',
    sampleText: 'CONDENSED STUDIO TITLE',
  },
  {
    id: 'dejavu-sans',
    label: 'DejaVu Sans',
    subtitle: 'Ancha clara con alto contraste',
    formatBadge: 'TT',
    category: 'sans',
    previewCssFamily: '"StudioCatalogDejaVuSans", sans-serif',
    regularFile: 'DejaVuSans.ttf',
    boldFile: 'DejaVuSans-Bold.ttf',
    regularUrl: '/fonts/DejaVuSans.ttf',
    boldUrl: '/fonts/DejaVuSans-Bold.ttf',
    sampleText: 'Crystal Clear Audio',
  },
  {
    id: 'dejavu-serif',
    label: 'DejaVu Serif',
    subtitle: 'Editorial clásica con remates',
    formatBadge: 'TT',
    category: 'serif',
    previewCssFamily: '"StudioCatalogDejaVuSerif", serif',
    regularFile: 'DejaVuSerif.ttf',
    boldFile: 'DejaVuSerif-Bold.ttf',
    regularUrl: '/fonts/DejaVuSerif.ttf',
    boldUrl: '/fonts/DejaVuSerif-Bold.ttf',
    sampleText: 'Velvet Analog · Live',
  },
  {
    id: 'liberation-serif',
    label: 'Liberation Serif',
    subtitle: 'Romana formal de alto contraste',
    formatBadge: 'TT',
    category: 'serif',
    previewCssFamily: '"StudioCatalogLibSerif", serif',
    regularFile: 'LiberationSerif-Regular.ttf',
    boldFile: 'LiberationSerif-Bold.ttf',
    regularUrl: '/fonts/LiberationSerif-Regular.ttf',
    boldUrl: '/fonts/LiberationSerif-Bold.ttf',
    sampleText: 'Classical Edition Vol. II',
  },
  {
    id: 'noto-serif',
    label: 'Noto Serif',
    subtitle: 'Serif estilizada y cálida',
    formatBadge: 'TT',
    category: 'serif',
    previewCssFamily: '"StudioCatalogNotoSerif", serif',
    regularFile: 'NotoSerif-Regular.ttf',
    boldFile: 'NotoSerif-Bold.ttf',
    regularUrl: '/fonts/NotoSerif-Regular.ttf',
    boldUrl: '/fonts/NotoSerif-Bold.ttf',
    sampleText: 'Nocturne Acoustics',
  },
  {
    id: 'jetbrains-mono',
    label: 'JetBrains Mono',
    subtitle: 'Monoespaciada técnica para Hi-Fi',
    formatBadge: 'TT',
    category: 'mono',
    previewCssFamily: '"StudioCatalogJetBrains", monospace',
    regularFile: 'JetBrainsMono-Regular.ttf',
    boldFile: 'JetBrainsMono-Bold.ttf',
    regularUrl: '/fonts/JetBrainsMono-Regular.ttf',
    boldUrl: '/fonts/JetBrainsMono-Bold.ttf',
    sampleText: 'FLAC 96.0 kHz · 24-BIT',
  },
  {
    id: 'dejavu-mono',
    label: 'DejaVu Sans Mono',
    subtitle: 'Terminal retro nítida',
    formatBadge: 'TT',
    category: 'mono',
    previewCssFamily: '"StudioCatalogDejaVuMono", monospace',
    regularFile: 'DejaVuSansMono.ttf',
    boldFile: 'DejaVuSansMono-Bold.ttf',
    regularUrl: '/fonts/DejaVuSansMono.ttf',
    boldUrl: '/fonts/DejaVuSansMono-Bold.ttf',
    sampleText: '01:42 / -02:18 LOSSY',
  },
  {
    id: 'liberation-mono',
    label: 'Liberation Mono',
    subtitle: 'Máquina de escribir clásica',
    formatBadge: 'TT',
    category: 'mono',
    previewCssFamily: '"StudioCatalogLibMono", monospace',
    regularFile: 'LiberationMono-Regular.ttf',
    boldFile: 'LiberationMono-Bold.ttf',
    regularUrl: '/fonts/LiberationMono-Regular.ttf',
    boldUrl: '/fonts/LiberationMono-Bold.ttf',
    sampleText: 'TRACK 04 · 1411 KBPS',
  },
];

let catalogFontsRegistered = false;

export async function ensureCatalogFontsLoaded(): Promise<void> {
  if (catalogFontsRegistered || typeof document === 'undefined' || typeof FontFace === 'undefined') {
    return;
  }
  catalogFontsRegistered = true;
  const tasks: Promise<void>[] = [];
  const registerUrl = (family: string, url: string, weight: string) => {
    tasks.push(
      (async () => {
        try {
          const ff = new FontFace(family, `url(${url})`, { weight });
          await ff.load();
          document.fonts.add(ff);
        } catch {
          // Ignore unavailable font gracefully
        }
      })()
    );
  };

  for (const preset of FONT_CATALOG_PRESETS) {
    const fam = preset.previewCssFamily.match(/"([^"]+)"/)?.[1];
    if (!fam || fam === 'Roboto') continue;
    if (preset.regularUrl) registerUrl(fam, preset.regularUrl, '400');
    if (preset.boldUrl) registerUrl(fam, preset.boldUrl, '700');
  }

  await Promise.all(tasks);
}

function arrayBufferToBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export async function loadCatalogFontPair(presetId: string): Promise<{
  fontRegular?: { name: string; dataBase64: string };
  fontBold?: { name: string; dataBase64: string };
}> {
  const preset = FONT_CATALOG_PRESETS.find((p) => p.id === presetId);
  if (!preset || !preset.regularUrl || !preset.regularFile) {
    return { fontRegular: undefined, fontBold: undefined };
  }

  const regResp = await fetch(preset.regularUrl);
  if (!regResp.ok) throw new Error(`No se pudo cargar ${preset.regularFile}`);
  const regBase64 = arrayBufferToBase64(await regResp.arrayBuffer());
  const fontRegular = { name: preset.regularFile, dataBase64: regBase64 };

  let fontBold: { name: string; dataBase64: string } | undefined;
  if (preset.boldUrl && preset.boldFile) {
    const boldResp = await fetch(preset.boldUrl);
    if (boldResp.ok) {
      fontBold = {
        name: preset.boldFile,
        dataBase64: arrayBufferToBase64(await boldResp.arrayBuffer()),
      };
    }
  }

  await registerImportedFontFaces({ fontRegular, fontBold });
  return { fontRegular, fontBold };
}

export async function readCustomFontFile(file: File | Blob, originalName?: string): Promise<{
  name: string;
  dataBase64: string;
}> {
  const rawName = originalName || (file instanceof File ? file.name : 'CustomFont.ttf');
  const cleanName = rawName.replace(/[^a-zA-Z0-9._-]/g, '_');
  if (!/\.(ttf|otf)$/i.test(cleanName)) {
    throw new Error('Formato no compatible: selecciona un archivo .ttf o .otf.');
  }
  if (file.size > 4 * 1024 * 1024) {
    throw new Error('La fuente supera 4 MB. Usa un archivo .ttf/.otf más ligero para el ZIP de Mochy.');
  }
  const buf = await file.arrayBuffer();
  return {
    name: cleanName,
    dataBase64: arrayBufferToBase64(buf),
  };
}

export async function convertBlobToFontPayload(blob: Blob, fontFilename: string): Promise<{
  name: string;
  dataBase64: string;
}> {
  const cleanName = fontFilename.replace(/[^a-zA-Z0-9._-]/g, '_');
  const finalName = /\.(ttf|otf)$/i.test(cleanName) ? cleanName : `${cleanName}.ttf`;
  if (blob.size > 4 * 1024 * 1024) {
    throw new Error('Esta fuente del sistema supera 4 MB. Elige otra fuente o un archivo .ttf/.otf más ligero.');
  }
  const buf = await blob.arrayBuffer();
  return {
    name: finalName,
    dataBase64: arrayBufferToBase64(buf),
  };
}

export function detectActiveFontPreset(project?: MochyProject): FontCatalogPreset | null {
  if (!project?.fontRegular) {
    return FONT_CATALOG_PRESETS[0];
  }
  const regName = project.fontRegular.name.toLowerCase();
  const match = FONT_CATALOG_PRESETS.find(
    (p) => p.regularFile && p.regularFile.toLowerCase() === regName
  );
  return match || null;
}

export function isBoldMochyWeight(weight?: string): boolean {
  return weight === 'semibold' || weight === 'bold' || weight === 'black';
}

export function getLayerPreviewFontFamily(
  project?: MochyProject,
  weight?: string,
  overrideCssFamily?: string | null
): string | undefined {
  if (overrideCssFamily) {
    return overrideCssFamily;
  }
  if (!project?.fontRegular && !project?.fontBold) return undefined;
  if (isBoldMochyWeight(weight) && project.fontBold) {
    return "'MochyImportedBold', 'MochyImportedRegular', var(--font-sans)";
  }
  if (project.fontRegular) {
    return "'MochyImportedRegular', var(--font-sans)";
  }
  return "'MochyImportedBold', var(--font-sans)";
}
