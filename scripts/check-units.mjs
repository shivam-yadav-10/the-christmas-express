#!/usr/bin/env node
/**
 * Fails when app source uses pixel units. The game uses rem everywhere.
 * Scans src/ (ts, tsx, css) and index.html. tailwind.config.ts is the single
 * place that converts Tailwind's pixel defaults to rem, so it is not scanned.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { findPxViolations } from './unit-rules.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const EXTENSIONS = /\.(ts|tsx|css)$/;
/** Files allowed to mention pixel units (for example a canvas sizing helper). Keep this list short. */
// Canvas bitmap coordinates are independent of CSS/root font size.
const ALLOWLIST = new Set(['src/components/posterBurn.ts']);

function collect(directory) {
  return readdirSync(directory).flatMap((entry) => {
    const path = join(directory, entry);
    if (statSync(path).isDirectory()) return collect(path);
    return EXTENSIONS.test(entry) ? [path] : [];
  });
}

const files = [...collect(join(root, 'src')), join(root, 'index.html')];
let total = 0;

for (const file of files) {
  const name = relative(root, file).replaceAll('\\', '/');
  if (ALLOWLIST.has(name)) continue;
  for (const { line, column, match } of findPxViolations(readFileSync(file, 'utf8'))) {
    total += 1;
    console.error(`${name}:${line}:${column}  "${match}"  use rem instead of px`);
  }
}

if (total > 0) {
  console.error(`\ncheck:units failed: ${total} pixel unit(s) found.`);
  process.exit(1);
}
console.log(`check:units passed: ${files.length} file(s), no pixel units.`);
