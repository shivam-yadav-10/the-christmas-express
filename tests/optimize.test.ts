// @vitest-environment node
import { existsSync, mkdirSync, mkdtempSync, rmSync, utimesSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { artStatus, optimizeArt } from '../scripts/optimize-art.mjs';

const ASSETS = [
  { id: 'wide-scene', width: 1600, height: 900, transparent: false },
  { id: 'cut-out', width: 800, height: 400, transparent: true },
];

let root: string;
let sourceDir: string;
let outDir: string;

async function makeSource(name: string, width: number, height: number, alpha = false) {
  await sharp({ create: { width, height, channels: alpha ? 4 : 3, background: alpha ? { r: 200, g: 30, b: 40, alpha: 0.5 } : { r: 10, g: 15, b: 31 } } })
    .png()
    .toFile(join(sourceDir, name));
}

beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), 'art-'));
  sourceDir = join(root, 'source');
  outDir = join(root, 'out');
  mkdirSync(sourceDir, { recursive: true });
});

afterAll(() => rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }));

describe('art optimizer', () => {
  it('makes AVIF and WebP at the full size plus smaller copies', async () => {
    await makeSource('wide-scene.png', 1600, 900);
    const result = await optimizeArt({ sourceDir, outDir, assets: ASSETS });
    expect(result.converted).toEqual(['wide-scene']);
    expect(result.warnings).toEqual([]);
    for (const file of ['wide-scene.avif', 'wide-scene.webp', 'wide-scene@640w.webp', 'wide-scene@1280w.avif']) {
      expect(existsSync(join(outDir, file)), file).toBe(true);
    }
    // Nothing larger than the source is made.
    expect(existsSync(join(outDir, 'wide-scene@1920w.webp'))).toBe(false);
    const full = await sharp(join(outDir, 'wide-scene.webp')).metadata();
    expect([full.width, full.height]).toEqual([1600, 900]);
    const small = await sharp(join(outDir, 'wide-scene@640w.webp')).metadata();
    expect([small.width, small.height]).toEqual([640, 360]);
  });

  it('skips files that are already up to date, and redoes them with force', async () => {
    const second = await optimizeArt({ sourceDir, outDir, assets: ASSETS });
    expect(second.converted).toEqual([]);
    expect(second.skipped).toEqual(['wide-scene']);
    const forced = await optimizeArt({ sourceDir, outDir, assets: ASSETS, force: true });
    expect(forced.converted).toEqual(['wide-scene']);
  });

  it('converts again when the source changes', async () => {
    const later = new Date(Date.now() + 60_000);
    utimesSync(join(sourceDir, 'wide-scene.png'), later, later);
    const result = await optimizeArt({ sourceDir, outDir, assets: ASSETS });
    expect(result.converted).toEqual(['wide-scene']);
  });

  it('keeps transparency and warns when a transparent asset has none', async () => {
    await makeSource('cut-out.png', 800, 400, true);
    const result = await optimizeArt({ sourceDir, outDir, assets: ASSETS });
    expect(result.converted).toContain('cut-out');
    expect((await sharp(join(outDir, 'cut-out.webp')).metadata()).hasAlpha).toBe(true);

    await makeSource('cut-out.png', 800, 400, false);
    const later = new Date(Date.now() + 120_000);
    utimesSync(join(sourceDir, 'cut-out.png'), later, later);
    const flat = await optimizeArt({ sourceDir, outDir, assets: ASSETS });
    expect(flat.warnings.join(' ')).toMatch(/cut-out: needs a transparent background/);
  });

  it('warns about the wrong shape or a small source, and skips unknown ids', async () => {
    await makeSource('wide-scene.png', 900, 900);
    const later = new Date(Date.now() + 180_000);
    utimesSync(join(sourceDir, 'wide-scene.png'), later, later);
    await makeSource('not-in-manifest.png', 100, 100);
    const result = await optimizeArt({ sourceDir, outDir, assets: ASSETS });
    expect(result.unknown).toEqual(['not-in-manifest.png']);
    const text = result.warnings.join('\n');
    expect(text).toMatch(/wide-scene: source is 900x900, the layout expects 1600x900/);
    expect(text).toMatch(/wide-scene: source is only 900 wide/);
  });

  it('reports which assets still need art', () => {
    const status = artStatus({ outDir, assets: ASSETS });
    expect(status.done.sort()).toEqual(['cut-out', 'wide-scene']);
    expect(artStatus({ outDir: join(root, 'nothing'), assets: ASSETS }).missing).toEqual(['wide-scene', 'cut-out']);
  });
});
