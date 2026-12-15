#!/usr/bin/env node
/**
 * Turns raw generated images into the files the app loads.
 *
 *   assets/art/source/<id>.png|jpg|webp   (raw, not committed)
 *     -> assets/art/<id>.avif, <id>.webp                (largest size the manifest asks for)
 *     -> assets/art/<id>@640w / @1280w / @1920w / @2560w .avif and .webp  (smaller copies)
 *
 * `npm run art:optimize` converts new or changed sources. `npm run art:status` lists
 * which assets still show a placeholder.
 */
import { existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { ART_ASSETS } from '../src/art/manifest.ts';

// Windows locks files that sharp's cache still holds open, which breaks re-running over existing output.
sharp.cache(false);

const WIDTHS = [640, 1280, 1920, 2560];
const SOURCE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp']);
const ENCODERS = {
  webp: (pipeline) => pipeline.webp({ quality: 82, effort: 5 }),
  avif: (pipeline) => pipeline.avif({ quality: 55, effort: 4 }),
};

function isFresh(output, source) {
  return existsSync(output) && statSync(output).mtimeMs >= statSync(source).mtimeMs;
}

/**
 * @param {{ sourceDir: string, outDir: string, assets?: readonly any[], force?: boolean, log?: (line: string) => void }} options
 * @returns {Promise<{ converted: string[], skipped: string[], unknown: string[], warnings: string[] }>}
 */
export async function optimizeArt({ sourceDir, outDir, assets = ART_ASSETS, force = false, log = () => {} }) {
  const result = { converted: [], skipped: [], unknown: [], warnings: [] };
  if (!existsSync(sourceDir)) return result;
  mkdirSync(outDir, { recursive: true });
  const byId = new Map(assets.map((asset) => [asset.id, asset]));

  for (const file of readdirSync(sourceDir).sort()) {
    if (!SOURCE_EXTENSIONS.has(extname(file).toLowerCase())) continue;
    const id = basename(file, extname(file));
    const asset = byId.get(id);
    if (!asset) {
      result.unknown.push(file);
      log(`? ${file}: no asset with that id in the manifest, skipped`);
      continue;
    }

    const source = join(sourceDir, file);
    const metadata = await sharp(source).metadata();
    const sourceWidth = metadata.width ?? 0;
    const sourceHeight = metadata.height ?? 0;

    const drift = Math.abs(sourceWidth / sourceHeight - asset.width / asset.height) / (asset.width / asset.height);
    if (drift > 0.03) {
      result.warnings.push(`${id}: source is ${sourceWidth}x${sourceHeight}, the layout expects ${asset.width}x${asset.height}. It will be cropped to fit.`);
    }
    if (asset.transparent && !metadata.hasAlpha) {
      result.warnings.push(`${id}: needs a transparent background but the source has no alpha channel.`);
    }
    if (sourceWidth < asset.width * 0.75) {
      result.warnings.push(`${id}: source is only ${sourceWidth} wide; ${asset.width} is recommended.`);
    }

    // The full-size file, then smaller copies that are not bigger than the source.
    const fullWidth = Math.min(asset.width, sourceWidth);
    const targets = [{ suffix: '', width: fullWidth }, ...WIDTHS.filter((width) => width < fullWidth).map((width) => ({ suffix: `@${width}w`, width }))];

    let wrote = false;
    for (const target of targets) {
      const height = Math.round((target.width * asset.height) / asset.width);
      for (const [format, encode] of Object.entries(ENCODERS)) {
        const output = join(outDir, `${id}${target.suffix}.${format}`);
        if (!force && isFresh(output, source)) continue;
        await encode(sharp(source).resize({ width: target.width, height, fit: 'cover', position: 'centre' })).toFile(output);
        wrote = true;
      }
    }
    (wrote ? result.converted : result.skipped).push(id);
    log(`${wrote ? '✓' : '·'} ${id}${wrote ? '' : ' (up to date)'}`);
  }
  return result;
}

/** Which manifest assets have real files, and which still show a placeholder. */
export function artStatus({ outDir, assets = ART_ASSETS }) {
  const files = existsSync(outDir) ? readdirSync(outDir) : [];
  const present = new Set(files.map((file) => /^(.+?)(?:@\d+w)?\.(avif|webp|png|jpe?g)$/i.exec(file)?.[1]).filter(Boolean));
  return {
    done: assets.filter((asset) => present.has(asset.id)).map((asset) => asset.id),
    missing: assets.filter((asset) => !present.has(asset.id)).map((asset) => asset.id),
  };
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const outDir = join(root, 'assets', 'art');
  if (process.argv.includes('--status')) {
    const { done, missing } = artStatus({ outDir });
    console.log(`Real art: ${done.length} of ${ART_ASSETS.length}`);
    if (done.length) console.log(`  done:    ${done.join(', ')}`);
    console.log(`  missing: ${missing.join(', ') || 'none'}`);
  } else {
    const result = await optimizeArt({ sourceDir: join(outDir, 'source'), outDir, force: process.argv.includes('--force'), log: console.log });
    result.warnings.forEach((warning) => console.warn(`! ${warning}`));
    console.log(`\n${result.converted.length} converted, ${result.skipped.length} up to date, ${result.unknown.length} not in the manifest.`);
    if (result.converted.length + result.skipped.length === 0) console.log('Put raw images in assets/art/source/<id>.png first (see docs/asset-brief.md).');
  }
}
