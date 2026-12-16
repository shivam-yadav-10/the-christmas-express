#!/usr/bin/env node
/**
 * Resets all team progress in the allow-listed test project, preserving tickets,
 * keys, devices, reward definitions, answers, assignment and schedule.
 * Usage: node scripts/reset-test-progress.mjs --key "<external service account>" [--apply]
 */
import { existsSync, readFileSync } from 'node:fs';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { cert, deleteApp, initializeApp } from 'firebase-admin/app';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';

const keyIndex = process.argv.indexOf('--key');
const keyPath = keyIndex >= 0 ? process.argv[keyIndex + 1] : process.env.GOOGLE_APPLICATION_CREDENTIALS;
if (process.env.FIRESTORE_EMULATOR_HOST || process.env.FIREBASE_AUTH_EMULATOR_HOST) throw new Error('Unset emulator variables before resetting the cloud test project.');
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
  const sharedRef = db.doc('journey/shared');
  const winnerRef = db.doc('finale/winner');
  const [shared, winner] = await db.getAll(sharedRef, winnerRef);
  const attemptRefs = teams.docs.map((team) => db.doc(`overrideAttempts/${team.id}`));
  const attempts = await db.getAll(...attemptRefs);
  if (teams.size + attempts.filter((attempt) => attempt.exists).length + 2 > 500) throw new Error('Reset exceeds the atomic write limit. No changes were made.');
  if (!shared.exists) throw new Error('Shared journey is missing. No changes were made.');
  const reset = { solved: [], junctionComplete: false, stepTimes: {}, attempts: {}, hints: { total: 0, byStep: {} }, lastSeenAt: null };
  const nextShared = {
    origins: {},
    junction: { complete: false, lettersAccepted: false, accepted: {} },
    ghost: { revealed: false, ready: false, teamId: null, reversed: false },
    network: { contributors: [] },
  };
  console.log(`Project: ${credentials.project_id}; teams: ${teams.size}; teams with progress: ${teams.docs.filter((team) => team.get('solved')?.length).length}`);
  console.log(`Shared journey will reset; previous winner ${winner.exists ? 'will be cleared' : 'is already absent'}.`);
  console.log('Preserving identities, keys, devices, tickets, reward definitions, answers, assignment and schedule.');
  if (!process.argv.includes('--apply')) {
    console.log('Dry run: no changes made. Add --apply to reset.');
  } else {
    await db.runTransaction(async (transaction) => {
      const current = await transaction.getAll(...teams.docs.map((team) => team.ref), sharedRef, winnerRef, ...attemptRefs);
      if (teams.docs.some((team, index) => !current[index].updateTime?.isEqual(team.updateTime))
        || !current[teams.size].updateTime?.isEqual(shared.updateTime)
        || (winner.exists !== current[teams.size + 1].exists)
        || (winner.exists && !current[teams.size + 1].updateTime?.isEqual(winner.updateTime))
        || attempts.some((attempt, index) => attempt.exists !== current[teams.size + 2 + index].exists
          || (attempt.exists && !current[teams.size + 2 + index].updateTime?.isEqual(attempt.updateTime)))) {
        throw new Error('Progress changed during preparation. No reset was performed; retry after players stop.');
      }
      for (const team of teams.docs) transaction.update(team.ref, { ...reset, answerCheck: FieldValue.delete(), junctionCheck: FieldValue.delete() });
      transaction.set(sharedRef, nextShared);
      transaction.delete(winnerRef);
      for (const attempt of attempts) if (attempt.exists) transaction.delete(attempt.ref);
    });
    const after = await db.getAll(...teams.docs.map((team) => team.ref), sharedRef, winnerRef, ...attemptRefs);
    for (const [index, team] of teams.docs.entries()) {
      const expected = { ...team.data(), ...reset };
      delete expected.answerCheck;
      delete expected.junctionCheck;
      if (!isDeepStrictEqual(after[index].data(), expected)) throw new Error('Team reset verification failed.');
    }
    if (!isDeepStrictEqual(after[teams.size].data(), nextShared) || after[teams.size + 1].exists || after.slice(teams.size + 2).some((attempt) => attempt.exists)) throw new Error('Shared reset verification failed.');
    console.log(`Verified: all ${teams.size} teams have empty progress and hint/attempt counters; identities and device/ticket data unchanged. Shared journey reset; winner absent.`);
  }
} finally {
  await deleteApp(app);
}
