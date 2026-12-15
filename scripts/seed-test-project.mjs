#!/usr/bin/env node
/**
 * Writes the demo teams, answers and schedule into the CLOUD TEST project using the Admin SDK.
 *
 *   node scripts/seed-test-project.mjs --key "<path to service account json>"            (dry run)
 *   node scripts/seed-test-project.mjs --key "<path to service account json>" --manifest "<private path>" --apply
 *
 * Safety:
 *  - It only runs against projects on the allow-list below, never the Diwali or any event project.
 *  - The key file must be outside this repository and is never printed.
 *  - It refuses to run while emulator variables are set, so it cannot write to the wrong place.
 *  - Without --apply it only prints what it would write.
 *  - Writing resets the four demo teams, their claims, shared journey, envelope answers and winner.
 *    It preserves the schedule, other answer documents, assignment and legacy team documents.
 */
import { existsSync, readFileSync } from 'node:fs';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import { buildDemoDocuments, DEMO_HELP } from './lib/demo-data.mjs';
import { generateTicketCodes, writeTicketManifest } from './lib/ticket-manifest.mjs';

const ALLOWED_PROJECTS = ['the-christmas-express'];
const FORBIDDEN_PROJECTS = ['the-lost-light-db'];

function fail(message) {
  console.error(`\n${message}`);
  process.exit(1);
}

function argument(name) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

const keyPath = argument('--key') ?? process.env.GOOGLE_APPLICATION_CREDENTIALS;
const apply = process.argv.includes('--apply');

if (process.env.FIRESTORE_EMULATOR_HOST || process.env.FIREBASE_AUTH_EMULATOR_HOST) {
  fail('Emulator variables are set (FIRESTORE_EMULATOR_HOST). Unset them so this cannot write to the wrong place.');
}
if (!keyPath || !existsSync(keyPath)) fail('Pass the service account file with --key "<path>".');
const keyRelative = relative(process.cwd(), resolve(keyPath));
if (keyRelative !== '..' && !keyRelative.startsWith(`..${sep}`) && !isAbsolute(keyRelative)) fail('The key file is inside this repository. Keep it outside, and never commit it.');

const credentials = JSON.parse(readFileSync(keyPath, 'utf8'));
const projectId = credentials.project_id;
if (FORBIDDEN_PROJECTS.includes(projectId) || !ALLOWED_PROJECTS.includes(projectId)) {
  fail(`Refusing to write to "${projectId}". Allowed: ${ALLOWED_PROJECTS.join(', ')}.`);
}

const ticketCodes = generateTicketCodes();
const allDocuments = await buildDemoDocuments({ timestamp: (millis) => Timestamp.fromMillis(millis), ticketCodes });
const documents = allDocuments.filter(({ path }) => path === 'journey/shared' || path === 'answers/envelope' || /^teamState\/[^/]+$/.test(path) || path.startsWith('teamKeyClaims/'));
console.log(`Project: ${projectId}`);
console.log(`Documents: ${documents.length}`);
console.log('Previous finale winner will be removed.');
console.log('Schedule, other answers, Ghost assignment and legacy teams will be preserved.');
for (const { path } of documents) console.log(`  ${path}`);

if (!apply) {
  console.log('\nDry run: nothing was written. Add --apply to write these documents.');
  process.exit(0);
}

const manifestPath = writeTicketManifest(argument('--manifest'), ticketCodes);
console.log(`Private ticket manifest created: ${manifestPath}`);
const app = initializeApp({ credential: cert(credentials), projectId });
const db = getFirestore(app);
let batch = db.batch();
let pending = 0;
batch.delete(db.doc('finale/winner'));
pending += 1;
for (const { path, data } of documents) {
  batch.set(db.doc(path), data);
  pending += 1;
  if (pending === 400) {
    await batch.commit();
    batch = db.batch();
    pending = 0;
  }
}
if (pending > 0) await batch.commit();

console.log(`\nWrote ${documents.length} documents to ${projectId}.\n`);
console.log(DEMO_HELP);
