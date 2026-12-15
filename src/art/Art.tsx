import { useState } from 'react';
import { artAsset, type ArtAssetId } from './manifest';
import { ArtPlaceholder } from './placeholders';
import { resolveArt, type ResolvedArt } from './resolve';

export interface ArtProps {
  id: ArtAssetId;
  /**
   * `ratio` reserves the asset's aspect ratio (no layout shift while the image loads).
   * `fill` stretches to the parent, which must be positioned.
   */
  mode?: 'ratio' | 'fill';
  fit?: 'cover' | 'contain';
  /** The `sizes` attribute, so the browser picks the right file. Defaults to the full viewport width. */
  sizes?: string;
  /** Above-the-fold images load at once; everything else is lazy. */
  eager?: boolean;
  className?: string;
  /** Override the resolved file (tests and the style guide). `null` forces the placeholder. */
  source?: ResolvedArt | null;
}

/**
 * Shows an asset from the manifest. A real file in assets/art wins; otherwise the
 * coded placeholder with the same aspect ratio is shown. Decorative assets (empty
 * alt in the manifest) are hidden from screen readers.
 */
export function Art({ id, mode = 'ratio', fit = 'cover', sizes = '100vw', eager = false, className = '', source }: ArtProps) {
  const asset = artAsset(id);
  const resolved = source === undefined ? resolveArt(id) : source;
  const [failed, setFailed] = useState(false);
  const showImage = resolved !== null && !failed;
  const decorative = asset.alt === '';

  const boxClass = mode === 'fill' ? 'absolute inset-0' : 'relative w-full';
  const boxStyle = mode === 'ratio' ? { aspectRatio: `${asset.width} / ${asset.height}` } : undefined;

  return (
    <div
      className={`${boxClass} overflow-hidden ${className}`}
      style={boxStyle}
      data-art={asset.id}
      data-art-state={showImage ? 'image' : 'placeholder'}
      role={!showImage && !decorative ? 'img' : undefined}
      aria-label={!showImage && !decorative ? asset.alt : undefined}
      aria-hidden={!showImage && decorative ? true : undefined}
    >
      {showImage ? (
        <picture>
          {resolved.sources.map((entry) => (
            <source key={entry.type} type={entry.type} srcSet={entry.srcSet} sizes={sizes} />
          ))}
          <img
            src={resolved.src}
            alt={asset.alt}
            width={asset.width}
            height={asset.height}
            sizes={sizes}
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
            onError={() => setFailed(true)}
            className={`h-full w-full ${fit === 'cover' ? 'object-cover' : 'object-contain'}`}
          />
        </picture>
      ) : (
        <ArtPlaceholder asset={asset} />
      )}
    </div>
  );
}
