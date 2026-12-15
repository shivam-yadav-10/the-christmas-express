#!/usr/bin/env node
/**
 * Writes only the organizer-only case answer in the allow-listed test project.
 * Usage: node scripts/update-override-answers.mjs --key "<external service account>" [--apply]
 */
import { existsSync, readFileSync } from 'node:fs';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import { cert, deleteApp, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { buildOverrideAnswerDocument } from './lib/demo-data.mjs';

const keyIndex = process.argv.indexOf('--key');
const keyPath = keyIndex >= 0 ? process.argv[keyIndex + 1] : process.env.GOOGLE_APPLICATION_CREDENTIALS;
if (process.env.FIRESTORE_EMULATOR_HOST || process.env.FIREBASE_AUTH_EMULATOR_HOST) throw new Error('Unset emulator variables before updating the cloud test project.');
if (!keyPath || !existsSync(keyPath)) throw new Error('Supply an external service account with --key.');
const keyRelative = relative(process.cwd(), resolve(keyPath));
if (keyRelative !== '..' && !keyRelative.startsWith(`..${sep}`) && !isAbsolute(keyRelative)) throw new Error('Keep the service account outside the repository.');
const credentials = JSON.parse(readFileSync(keyPath, 'utf8'));
if (credentials.project_id !== 'the-christmas-express') throw new Error('Only the-christmas-express test project is allowed.');

const app = initializeApp({ credential: cert(credentials), projectId: credentials.project_id });
try {
  const reference = getFirestore(app).doc('answers/override');
  const before = await reference.get();
  const answer = await buildOverrideAnswerDocument();
  console.log(`Project: ${credentials.project_id}; ${before.exists ? 'replace' : 'create'} only the case answer configuration.`);
  console.log('Preserving all team progress, shared state, and other answer documents.');
  if (!process.argv.includes('--apply')) console.log('Dry run: no changes made. Add --apply to update.');
  else {
    await reference.firestore.runTransaction(async (transaction) => {
      const current = await transaction.get(reference);
      if (current.exists !== before.exists || (before.exists && !current.updateTime?.isEqual(before.updateTime))) {
        throw new Error('Case answer configuration changed during preparation. Retry the update.');
      }
      transaction.set(reference, answer);
    });
    const after = await reference.get();
    const actual = after.get('variants.all');
    if (actual?.salt !== answer.variants.all.salt || actual?.hashes?.length !== answer.variants.all.hashes.length
      || actual.hashes.some((hash, index) => hash !== answer.variants.all.hashes[index])) throw new Error('Case answer verification failed.');
    console.log('Case answer configuration verified. No progress was reset.');
  }
} finally {
  await deleteApp(app);
}
