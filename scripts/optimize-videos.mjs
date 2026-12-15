#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ffmpeg from 'ffmpeg-static';

export const VIDEO_ENCODING_VERSION = 2;

/** Build a browser-compatible, fast-start MP4 without modifying the source or adding audio. */
export function encodingArguments(source, target, background) {
  return ['-hide_banner', '-loglevel', 'error', '-nostdin', '-y', '-i', source,
    '-map', '0:v:0', '-an', '-sn', '-dn', '-map_metadata', '-1',
    '-vf', "scale=w='min(3840,iw)':h='min(2160,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2,setsar=1",
    '-c:v', 'libx264', '-preset', 'slow', '-crf', background ? '22' : '20',
    '-maxrate', background ? '8000k' : '12000k', '-bufsize', background ? '16000k' : '24000k',
    '-pix_fmt', 'yuv420p', '-fpsmax', '30', '-g', '60', '-threads', '2',
    '-movflags', '+faststart', target];
}

function encode(args) {
  return new Promise((resolve, reject) => {
    const process = spawn(ffmpeg, args, { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] });
    let errors = '';
    const timeout = setTimeout(() => { process.kill(); reject(new Error('Video encoding exceeded 15 minutes.')); }, 900_000);
    process.stderr.on('data', chunk => { errors = (errors + chunk).slice(-8000); });
    process.once('error', error => { clearTimeout(timeout); reject(error); });
    process.once('close', code => {
      clearTimeout(timeout);
      if (code === 0) resolve();
      else reject(new Error(`FFmpeg failed (${code}): ${errors}`));
    });
  });
}

async function readManifest(path) {
  try { return JSON.parse(await readFile(path, 'utf8')); }
  catch (error) { if (error.code === 'ENOENT') return {}; throw error; }
}

/** Encode changed sources sequentially to limit CPU usage; publish each successful file atomically. */
export async function optimizeVideos(root, force = false) {
  const sourceDir = join(root, 'assets', 'art', 'source');
  const outDir = join(root, 'assets', 'video');
  await mkdir(outDir, { recursive: true });
  const manifestPath = join(outDir, 'manifest.json');
  const previous = await readManifest(manifestPath);
  const manifest = {};
  for (const name of (await readdir(sourceDir)).filter(name => name.endsWith('.mp4')).sort()) {
    const source = join(sourceDir, name);
    const output = join(outDir, name);
    const sourceBytes = await readFile(source);
    const sourceHash = createHash('sha256').update(sourceBytes).digest('hex');
    let outputBytes = 0;
    try { outputBytes = (await stat(output)).size; }
    catch (error) { if (error.code !== 'ENOENT') throw error; }
    const entry = previous[name];
    if (force || !outputBytes || entry?.bytes !== outputBytes || entry?.sourceHash !== sourceHash || entry?.version !== VIDEO_ENCODING_VERSION) {
      const temporary = join(outDir, `${name}.encoding.mp4`);
      try {
        await encode(encodingArguments(source, temporary, !/^(?:trailer-|ghost-station-0|override-trailer-)|^(?:leaving-the-origin|beyond-the-glass|other-trains|the-passenger-copy|the-junction)\./.test(name)));
        await rename(temporary, output);
      } finally { await rm(temporary, { force: true }); }
    }
    manifest[name] = { version: VIDEO_ENCODING_VERSION, sourceHash, sourceBytes: sourceBytes.length, bytes: (await stat(output)).size };
    await writeFile(manifestPath, `${JSON.stringify({ ...previous, ...manifest }, null, 2)}\n`);
    console.log(`${name}: ${(manifest[name].bytes / 1048576).toFixed(2)} MB (${Math.round(100 * (1 - manifest[name].bytes / sourceBytes.length))}% smaller)`);
  }
  await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  const totals = Object.values(manifest).reduce((sum, item) => ({ source: sum.source + item.sourceBytes, output: sum.output + item.bytes }), { source: 0, output: 0 });
  console.log(`Videos: ${(totals.source / 1048576).toFixed(1)} MB -> ${(totals.output / 1048576).toFixed(1)} MB`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  optimizeVideos(fileURLToPath(new URL('..', import.meta.url)), process.argv.includes('--force')).catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
