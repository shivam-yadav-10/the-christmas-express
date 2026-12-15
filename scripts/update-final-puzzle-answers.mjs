#!/usr/bin/env node
/**
 * Writes only the Last Ticket and Deadman's Brake answers in the allow-listed test project.
 * Usage: node scripts/update-final-puzzle-answers.mjs --key "<external service account>" [--apply]
 * Team progress, shared state and every other answer document are preserved.
 */
import { existsSync, readFileSync } from 'node:fs';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import { cert, deleteApp, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { compactAnswer, hashAnswer, newSalt } from '../src/game/answers.ts';
import { FINAL_PUZZLE_WORDS } from '../src/game/finalPuzzles.ts';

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
  const db = getFirestore(app);
  const updates = await Promise.all(Object.entries(FINAL_PUZZLE_WORDS).map(async ([step, word]) => {
    const salt = newSalt();
    return { reference: db.doc(`answers/${step}`), data: { step, variants: { all: { salt, hashes: [await hashAnswer(salt, compactAnswer(word))] } } } };
  }));
  const before = await Promise.all(updates.map(({ reference }) => reference.get()));
  console.log(`Project: ${credentials.project_id}; writing only ${updates.map(({ reference }) => reference.path).join(' and ')}.`);
  console.log('Preserving all team progress, shared state, and other answer documents.');
  if (!process.argv.includes('--apply')) console.log('Dry run: no changes made. Add --apply to update.');
  else {
    await db.runTransaction(async (transaction) => {
      const current = await transaction.getAll(...updates.map(({ reference }) => reference));
      if (current.some((snapshot, index) => snapshot.exists !== before[index].exists
        || (before[index].exists && !snapshot.updateTime?.isEqual(before[index].updateTime)))) {
        throw new Error('Answer configuration changed during preparation. Retry the update.');
      }
      for (const { reference, data } of updates) transaction.set(reference, data);
    });
    for (const { reference, data } of updates) {
      const actual = (await reference.get()).get('variants.all');
      if (actual?.salt !== data.variants.all.salt || actual?.hashes?.[0] !== data.variants.all.hashes[0]) throw new Error(`${reference.path} verification failed.`);
    }
    console.log('Final puzzle answers verified. No progress was reset.');
  }
} finally {
  await deleteApp(app);
}
