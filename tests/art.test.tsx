import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Art } from '../src/art/Art';
import { ART_ASSETS, artAsset, type ArtAssetId } from '../src/art/manifest';
import { buildArtIndex, resolveArt, resolveFromIndex } from '../src/art/resolve';
import { renderAssetBrief } from '../scripts/asset-brief.mjs';

describe('art manifest', () => {
  it('has unique ids that are safe file names', () => {
    const ids = ART_ASSETS.map((asset) => asset.id);
    expect(new Set(ids).size).toBe(ids.length);
    ids.forEach((id) => expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/));
  });

  it.each(ART_ASSETS.map((asset) => [asset.id, asset] as const))('%s is fully described', (_id, asset) => {
    expect(asset.width).toBeGreaterThan(0);
    expect(asset.height).toBeGreaterThan(0);
    expect(asset.title.length).toBeGreaterThan(0);
    expect(asset.prompt.length).toBeGreaterThan(80);
    expect(asset.usedIn.length).toBeGreaterThan(0);
    expect(Number.isInteger(asset.task)).toBe(true);
    // No lettering in generated art: the prompt must not ask for any.
    expect(asset.prompt.toLowerCase()).not.toMatch(/\b(reading|saying|that says|the word)\b/);
    if (asset.transparent) expect(asset.prompt.toLowerCase()).toContain('transparent');
    if (asset.tileable) expect(asset.prompt.toLowerCase()).toMatch(/seamless|repeat/);
  });

  it('gives every informative image alt text and leaves decorative ones empty', () => {
    const informative = ART_ASSETS.filter((asset) => asset.alt !== '');
    informative.forEach((asset) => expect(asset.alt.length, asset.id).toBeGreaterThan(15));
    // Parallax layers and tiles are decoration, not information.
    ART_ASSETS.filter((asset) => asset.kind === 'tile' || asset.kind === 'texture').forEach((asset) => expect(asset.alt).toBe(''));
  });

  it('covers the origins, the junction, X-7, the parcel, the ghost station and the finale', () => {
    const ids = ART_ASSETS.map((asset) => asset.id);
    ['origin-hyderabad', 'origin-mumbai', 'origin-kolkata', 'origin-jaipur', 'origin-goa', 'junction-station', 'coach-x7', 'package-1225-xmas', 'ghost-station', 'finale-gtci', 'platform-night'].forEach((id) =>
      expect(ids).toContain(id),
    );
  });

  it('keeps docs/asset-brief.md in sync with the manifest (run `npm run art:brief` after editing it)', () => {
    const committed = readFileSync(resolve(process.cwd(), 'docs/asset-brief.md'), 'utf8');
    expect(committed).toBe(renderAssetBrief());
  });
});

describe('finding real art files', () => {
  const files = {
    '/assets/art/platform-night.avif': 'a-2560.avif',
    '/assets/art/platform-night.webp': 'w-2560.webp',
    '/assets/art/platform-night@1280w.avif': 'a-1280.avif',
    '/assets/art/platform-night@1280w.webp': 'w-1280.webp',
    '/assets/art/platform-night@640w.webp': 'w-640.webp',
    '/assets/art/coach-x7.webp': 'x7.webp',
    '/assets/art/readme.txt': 'ignored',
  };

  it('groups files by asset id and ignores everything else', () => {
    const index = buildArtIndex(files);
    expect([...index.keys()].sort()).toEqual(['coach-x7', 'platform-night']);
  });

  it('builds srcsets with AVIF and WebP, smallest first, and a plain fallback', () => {
    const resolved = resolveFromIndex(buildArtIndex(files), 'platform-night');
    expect(resolved?.sources.map((source) => source.type)).toEqual(['image/avif']);
    expect(resolved?.sources[0].srcSet).toBe('a-1280.avif 1280w, a-2560.avif 2560w');
    // The plain <img> uses the largest WebP.
    expect(resolved?.src).toBe('w-2560.webp');
  });

  it('works with a single file and no responsive copies', () => {
    const resolved = resolveFromIndex(buildArtIndex(files), 'coach-x7');
    expect(resolved).toEqual({ src: 'x7.webp', sources: [], width: 2000, height: 800 });
  });

  it('returns null for an asset with no files (the placeholder is used)', () => {
    expect(resolveFromIndex(buildArtIndex(files), 'ghost-station')).toBeNull();
  });

  it('finds real art once it has been added to the repo', () => {
    // All manifest assets now have real files in assets/art.
    expect(resolveArt('platform-night')).not.toBeNull();
  });
});

describe('<Art>', () => {
  it('shows a placeholder at the asset aspect ratio when there is no file', () => {
    const { container } = render(<Art id="platform-night" source={null} />);
    const box = container.querySelector('[data-art="platform-night"]') as HTMLElement;
    expect(box).toHaveAttribute('data-art-state', 'placeholder');
    expect(box.style.aspectRatio).toBe('2560 / 1440');
    expect(screen.getByRole('img', { name: /deserted railway platform/i })).toBeInTheDocument();
  });

  it('hides decorative placeholders from screen readers', () => {
    const { container } = render(<Art id="landscape-town" source={null} />);
    const box = container.querySelector('[data-art="landscape-town"]') as HTMLElement;
    expect(box).toHaveAttribute('aria-hidden', 'true');
    expect(screen.queryByRole('img')).toBeNull();
  });

  it('renders a picture with responsive sources, alt text and lazy loading when art exists', () => {
    const source = resolveFromIndex(buildArtIndex({ '/a/coach-x7.avif': 'x.avif', '/a/coach-x7.webp': 'x.webp', '/a/coach-x7@1000w.webp': 'x1.webp' }), 'coach-x7');
    const { container } = render(<Art id="coach-x7" source={source} />);
    expect(container.querySelector('[data-art]')).toHaveAttribute('data-art-state', 'image');
    // AVIF goes in a <source>; the WebP is the plain <img> file, so it is not repeated.
    expect(container.querySelector('source')).toHaveAttribute('type', 'image/avif');
    expect(screen.getByRole('img', { name: /weathered railway coach/i })).toHaveAttribute('src', 'x.webp');
    const image = screen.getByRole('img', { name: /weathered railway coach/i });
    expect(image).toHaveAttribute('loading', 'lazy');
    expect(image).toHaveAttribute('width', '2000');
    expect(image).toHaveAttribute('height', '800');
  });

  it('loads at once when marked eager, and falls back to the placeholder if the file fails', () => {
    const source = resolveFromIndex(buildArtIndex({ '/a/finale-gtci.webp': 'f.webp' }), 'finale-gtci');
    const { container } = render(<Art id="finale-gtci" source={source} eager />);
    const image = screen.getByRole('img', { name: /grand railway platform/i });
    expect(image).toHaveAttribute('loading', 'eager');
    fireEvent.error(image);
    expect(container.querySelector('[data-art]')).toHaveAttribute('data-art-state', 'placeholder');
  });

  it('renders a placeholder for every asset in the manifest', () => {
    for (const asset of ART_ASSETS) {
      const { container, unmount } = render(<Art id={asset.id as ArtAssetId} source={null} />);
      expect(container.querySelector(`[data-art="${asset.id}"] svg, [data-art="${asset.id}"] div`), asset.id).not.toBeNull();
      unmount();
    }
    expect(artAsset('coach-x7').transparent).toBe(true);
  });
});
