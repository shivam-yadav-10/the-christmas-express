#!/usr/bin/env node
/**
 * Updates only Ghost Station answer hashes in the allow-listed test project.
 * Usage: node scripts/update-ghost-station-answers.mjs --key "<external service account>" [--apply]
 * Existing progress, tickets, shared reveal and all other answers are preserved.
 */
import { existsSync, readFileSync } from 'node:fs';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import { cert, deleteApp, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { compactAnswer, hashAnswer, newSalt } from '../src/game/answers.ts';
import { TEAM_WORDS, ghostStationVariant } from '../src/game/ghostStation.ts';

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
  const teams = await db.collection('teamState').orderBy('__name__').limit(401).get();
  if (teams.empty || teams.size > 400) throw new Error('Expected 1–400 test teams. No changes were made.');
  const reference = db.doc('answers/ghost-station');
  const before = await reference.get();
  if (!before.exists) throw new Error('Ghost Station answer document is missing. No changes were made.');
  const variants = {};
  for (const team of teams.docs) {
    const word = TEAM_WORDS[ghostStationVariant(team.get('teamNumber'))];
    const salt = newSalt();
    variants[team.id] = { salt, hashes: [await hashAnswer(salt, compactAnswer(word))] };
  }
  console.log(`Project: ${credentials.project_id}; updating Ghost Station hashes for ${teams.size} teams only.`);
  console.log('Preserving progress, shared reveal, tickets, keys, devices, assignment and all other answers.');
  if (!process.argv.includes('--apply')) console.log('Dry run: no changes made. Add --apply to update.');
  else {
    await db.runTransaction(async transaction => {
      const current = await transaction.getAll(reference, ...teams.docs.map(team => team.ref));
      if (!current[0].updateTime?.isEqual(before.updateTime)
        || teams.docs.some((team, index) => !current[index + 1].updateTime?.isEqual(team.updateTime))) {
        throw new Error('Teams or answers changed during preparation. Retry the update.');
      }
      transaction.update(reference, { step: 'ghost-station', variants });
    });
    const after = await reference.get();
    if (JSON.stringify(after.get('variants')) !== JSON.stringify(variants)) {
      // Firestore may reorder map keys; compare each hash explicitly.
      const actual = after.get('variants');
      if (!actual || Object.keys(actual).length !== teams.size || Object.entries(variants).some(([id, value]) =>
        actual[id]?.salt !== value.salt || actual[id]?.hashes?.[0] !== value.hashes[0])) throw new Error('Answer update verification failed.');
    }
    console.log(`Verified ${teams.size} team-specific Ghost Station answers. No progress was reset.`);
  }
} finally {
  await deleteApp(app);
}
