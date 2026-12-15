#!/usr/bin/env node
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

/** Reject unbounded payloads and MP4s whose index cannot be read before their video data. */
export function checkVideo(buffer, name) {
  if (buffer.length > 16 * 1048576) throw new Error(`${name}: exceeds the 16 MiB video budget.`);
  const boxes = [];
  for (let offset = 0; offset < buffer.length;) {
    if (offset + 8 > buffer.length) throw new Error(`${name}: truncated MP4 header.`);
    const size = buffer.readUInt32BE(offset);
    if (size < 8 || offset + size > buffer.length) throw new Error(`${name}: invalid MP4 box size.`);
    boxes.push(buffer.toString('ascii', offset + 4, offset + 8));
    offset += size;
  }
  if (!boxes.includes('moov') || !boxes.includes('mdat') || boxes.indexOf('moov') > boxes.indexOf('mdat')) {
    throw new Error(`${name}: missing fast-start MP4 index.`);
  }
}

/** Check committed derivatives without needing the ignored masters or an encoder. */
export async function checkVideos(root) {
  const directory = join(root, 'assets', 'video');
  const manifest = JSON.parse(await readFile(join(directory, 'manifest.json'), 'utf8'));
  let total = 0;
  for (const [name, entry] of Object.entries(manifest)) {
    if (!/^[\w-]+\.mp4$/.test(name)) throw new Error(`Invalid video filename: ${name}`);
    const buffer = await readFile(join(directory, name));
    checkVideo(buffer, name);
    if (buffer.length !== entry.bytes) throw new Error(`${name}: stale video manifest; run npm run video:optimize.`);
    total += buffer.length;
  }
  async function checkImports(directory) {
    for (const item of await readdir(directory, { withFileTypes: true })) {
      const path = join(directory, item.name);
      if (item.isDirectory()) await checkImports(path);
      else if (/\.[jt]sx?$/.test(item.name)) {
        const source = await readFile(path, 'utf8');
        if (/assets\/art\/source\/[^'"]+\.mp4/.test(source)) throw new Error(`${path}: imports a video master.`);
        for (const match of source.matchAll(/assets\/video\/([\w-]+\.mp4)\?url/g)) {
          if (!manifest[match[1]]) throw new Error(`${path}: video missing from manifest: ${match[1]}`);
        }
      }
    }
  }
  await checkImports(join(root, 'src'));
  if (total > 400 * 1048576) throw new Error('Videos exceed the combined 400 MiB budget.');
  console.log(`${Object.keys(manifest).length} fast-start videos: ${(total / 1048576).toFixed(1)} MiB (budget: 400 MiB).`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  checkVideos(fileURLToPath(new URL('..', import.meta.url))).catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
