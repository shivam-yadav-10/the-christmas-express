#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';

/** Follow static dependencies only: dynamic imports must remain off the startup path. */
export function staticChunks(manifest, entry = 'index.html', seen = new Set()) {
  if (seen.has(entry)) return seen;
  const chunk = manifest[entry];
  if (!chunk) throw new Error(`Missing build manifest entry: ${entry}`);
  seen.add(entry);
  for (const dependency of chunk.imports ?? []) staticChunks(manifest, dependency, seen);
  return seen;
}

/** Check the real production import graph rather than just the size of its entry file. */
export async function checkJsBundles(root) {
  const manifest = JSON.parse(await readFile(join(root, 'dist', '.vite', 'manifest.json'), 'utf8'));
  const initial = staticChunks(manifest);
  const app = await readFile(join(root, 'src', 'App.tsx'), 'utf8');
  const routes = [...app.matchAll(/import\('\.\/(pages\/[^']+)'\)/g)].map(match => `src/${match[1]}.tsx`);
  for (const route of routes.filter(route => !route.endsWith('/StyleGuidePage.tsx'))) {
    if (!manifest[route]?.isDynamicEntry || initial.has(route)) throw new Error(`${route} is not independently lazy-loaded.`);
  }
  for (const key of initial) {
    if (/midnight|manifestRainScene|firebase|preview\.html/i.test(key)) throw new Error(`Heavy deferred module is in the startup graph: ${key}`);
  }
  const buffers = await Promise.all([...initial].map(key => readFile(join(root, 'dist', manifest[key].file))));
  const bytes = buffers.reduce((sum, buffer) => sum + buffer.length, 0);
  const compressed = buffers.reduce((sum, buffer) => sum + gzipSync(buffer).length, 0);
  if (bytes > 500 * 1024) throw new Error(`Initial JavaScript exceeds 500 KiB: ${(bytes / 1024).toFixed(1)} KiB.`);
  console.log(`Initial JavaScript: ${(bytes / 1024).toFixed(1)} KiB (${(compressed / 1024).toFixed(1)} KiB gzip), ${routes.length - 1} deferred routes.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  checkJsBundles(fileURLToPath(new URL('..', import.meta.url))).catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
