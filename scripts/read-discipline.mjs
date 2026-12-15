#!/usr/bin/env node
/**
 * Fails if code outside src/firebase/counted.ts reads or writes Firestore documents directly.
 * Every read must go through the counted wrappers, so it shows up in the read budget.
 * Building references (doc, collection, query) and field values (arrayUnion, serverTimestamp) are fine.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const FORBIDDEN = new Set([
  'getDoc',
  'getDocs',
  'getDocFromCache',
  'getDocFromServer',
  'getDocsFromCache',
  'getDocsFromServer',
  'onSnapshot',
  'onSnapshotsInSync',
  'runTransaction',
  'getCountFromServer',
  'getAggregateFromServer',
  'updateDoc',
  'setDoc',
  'addDoc',
  'deleteDoc',
  'writeBatch',
  'loadBundle',
]);

const IMPORT_FROM = /import\s+(type\s+)?([\s\S]*?)\s+from\s+['"]firebase\/firestore(?:\/lite)?['"]/g;
const DYNAMIC_IMPORT = /import\(\s*['"]firebase\/firestore(?:\/lite)?['"]\s*\)/g;

/** The forbidden names a source file imports from Firestore, and any import of the whole module. */
export function findDirectDatabaseCalls(source) {
  const found = [];
  for (const match of source.matchAll(IMPORT_FROM)) {
    if (match[1]) continue; // `import type` brings in no runtime code
    const clause = match[2].trim();
    if (clause.startsWith('*')) {
      found.push('* (the whole module)');
      continue;
    }
    const names = clause
      .replace(/^[^{]*\{/, '')
      .replace(/\}[^}]*$/, '')
      .split(',')
      .map((part) => part.trim())
      .filter((part) => part && !part.startsWith('type '));
    for (const part of names) {
      const imported = part.split(/\s+as\s+/)[0].trim();
      if (FORBIDDEN.has(imported)) found.push(imported);
    }
  }
  if (DYNAMIC_IMPORT.test(source)) found.push('import("firebase/firestore")');
  return found;
}

function collect(directory, files = []) {
  for (const entry of readdirSync(directory)) {
    const path = join(directory, entry);
    if (statSync(path).isDirectory()) collect(path, files);
    else if (/\.(ts|tsx)$/.test(entry)) files.push(path);
  }
  return files;
}

/** Every violation in a folder, as `{ file, names }`. The counted wrappers themselves are allowed. */
export function scan(directory, allowed = ['src/firebase/counted.ts']) {
  const root = process.cwd();
  return collect(directory)
    .map((file) => ({ file: relative(root, file).replaceAll('\\', '/'), names: findDirectDatabaseCalls(readFileSync(file, 'utf8')) }))
    .filter((entry) => entry.names.length > 0 && !allowed.includes(entry.file));
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const violations = scan(fileURLToPath(new URL('../src', import.meta.url)));
  if (violations.length === 0) {
    console.log('check:reads passed: every database read and write goes through the counted wrappers.');
  } else {
    for (const { file, names } of violations) console.error(`${file}: ${names.join(', ')}  (use the counted wrappers in src/firebase/counted.ts)`);
    console.error(`\ncheck:reads failed: ${violations.length} file(s) talk to Firestore directly.`);
    process.exit(1);
  }
}
