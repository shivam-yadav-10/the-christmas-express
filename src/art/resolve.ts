import { artAsset, type ArtAssetDefinition, type ArtAssetId } from './manifest';

export type ImageFormat = 'avif' | 'webp' | 'png' | 'jpg';

export interface ResolvedArt {
  /** URL for the plain `<img src>`: the best widely supported file. */
  src: string;
  /** `srcset` strings per format, best first (AVIF, then WebP), when more than one size exists. */
  sources: ReadonlyArray<{ type: string; srcSet: string }>;
  /** Intrinsic size of the largest file the manifest expects. */
  width: number;
  height: number;
}

const MIME: Record<ImageFormat, string> = {
  avif: 'image/avif',
  webp: 'image/webp',
  png: 'image/png',
  jpg: 'image/jpeg',
};

const EXTENSIONS: Record<string, ImageFormat> = { avif: 'avif', webp: 'webp', png: 'png', jpg: 'jpg', jpeg: 'jpg' };

interface Variant {
  format: ImageFormat;
  /** Width in image pixels, or null for the base file (the manifest's full width). */
  width: number | null;
  url: string;
}

/** `assets/art/<id>.webp` -> {id, width: null}; `assets/art/<id>@1280w.webp` -> {id, width: 1280}. */
function parseFileName(path: string): { id: string; width: number | null; format: ImageFormat } | null {
  const file = path.split('/').pop() ?? '';
  const match = /^(.+?)(?:@(\d+)w)?\.(avif|webp|png|jpe?g)$/i.exec(file);
  if (!match) return null;
  return { id: match[1], width: match[2] ? Number(match[2]) : null, format: EXTENSIONS[match[3].toLowerCase()] };
}

/** Group discovered files by asset id. Pure, so it can be tested without real images. */
export function buildArtIndex(files: Readonly<Record<string, string>>): ReadonlyMap<string, readonly Variant[]> {
  const index = new Map<string, Variant[]>();
  for (const [path, url] of Object.entries(files)) {
    const parsed = parseFileName(path);
    if (!parsed) continue;
    const list = index.get(parsed.id) ?? [];
    list.push({ format: parsed.format, width: parsed.width, url });
    index.set(parsed.id, list);
  }
  return index;
}

function srcSetFor(variants: readonly Variant[], format: ImageFormat, fullWidth: number): string | null {
  const own = variants.filter((variant) => variant.format === format);
  if (own.length === 0) return null;
  return [...own]
    .map((variant) => ({ ...variant, w: variant.width ?? fullWidth }))
    .sort((left, right) => left.w - right.w)
    .map((variant) => `${variant.url} ${variant.w}w`)
    .join(', ');
}

/** Turn the discovered files for one asset into what `<picture>` needs, or null if there are none. */
export function resolveFromIndex(index: ReadonlyMap<string, readonly Variant[]>, id: ArtAssetId, asset: ArtAssetDefinition = artAsset(id)): ResolvedArt | null {
  const variants = index.get(id);
  if (!variants || variants.length === 0) return null;

  const largest = (format: ImageFormat) =>
    variants.filter((variant) => variant.format === format).sort((left, right) => (right.width ?? asset.width) - (left.width ?? asset.width))[0];

  // Plain <img>: prefer PNG/JPEG, then WebP, then AVIF, taking the largest file of that format.
  const fallback = (['png', 'jpg', 'webp', 'avif'] as const).map(largest).find(Boolean);
  if (!fallback) return null;

  const sources: Array<{ type: string; srcSet: string }> = [];
  for (const format of ['avif', 'webp'] as const) {
    const srcSet = srcSetFor(variants, format, asset.width);
    if (srcSet && format !== fallback.format) sources.push({ type: MIME[format], srcSet });
  }
  return { src: fallback.url, sources, width: asset.width, height: asset.height };
}

const discovered = import.meta.glob<string>('../../assets/art/*.{avif,webp,png,jpg,jpeg}', {
  eager: true,
  query: '?url',
  import: 'default',
});
const artIndex = buildArtIndex(discovered);

/** The real image for an asset if its file exists in assets/art, otherwise null (use the placeholder). */
export function resolveArt(id: ArtAssetId): ResolvedArt | null {
  return resolveFromIndex(artIndex, id);
}

/** Ids that have at least one real file. Used by the style guide and the optimizer report. */
export function artIdsWithFiles(): string[] {
  return [...artIndex.keys()];
}
