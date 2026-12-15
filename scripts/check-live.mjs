#!/usr/bin/env node
/**
 * Probes the LIVE test project from a plain browser-style client, to confirm the deployed rules
 * behave as designed. It only reads, and attempts writes that must be refused. It never changes data.
 * It reads the web config from .env.local (the same values the app uses).
 *
 * Usage: npm run check:live
 */
import { readFileSync } from 'node:fs';
import { deleteApp } from 'firebase/app';
import { collection, doc, getDoc, getDocs, setDoc, updateDoc } from 'firebase/firestore';
import { createServices } from '../src/firebase/services.ts';
import { teamKeyClaimId } from '../src/game/teamKey.ts';

const env = Object.fromEntries(
  readFileSync('.env.local', 'utf8')
    .split(/\r?\n/)
    .filter((line) => line.includes('=') && !line.startsWith('#'))
    .map((line) => [line.slice(0, line.indexOf('=')), line.slice(line.indexOf('=') + 1).trim()]),
);
const config = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
};
if (Object.values(config).some((value) => !value || value.startsWith('PLACEHOLDER'))) {
  console.error('Missing web config in .env.local');
  process.exit(1);
}

const { app, auth, db } = createServices({ config, useEmulator: false, appName: 'live-check' });
const results = [];
const record = (name, ok, detail = '') => results.push({ name, ok, detail });
const code = (error) => error?.code ?? String(error);

async function expectDenied(name, action) {
  try {
    await action();
    record(name, false, 'was allowed, but must be refused');
  } catch (error) {
    record(name, code(error) === 'permission-denied', `refused with ${code(error)}`);
  }
}

console.log(`Live check of project "${config.projectId}"\n`);

try {
  const signedOut = createServices({ config, useEmulator: false, appName: 'live-check-signed-out' });
  await expectDenied('a visitor who is not signed in cannot read the schedule', () => getDoc(doc(signedOut.db, 'config/main')));
  await deleteApp(signedOut.app);

  await auth.authStateReady();
  const { signInAnonymously } = await import('firebase/auth');
  const user = (await signInAnonymously(auth)).user;
  record('anonymous sign-in works', Boolean(user.uid), `uid ${user.uid.slice(0, 6)}...`);

  try {
    const claim = await getDoc(doc(db, 'teamKeyClaims', await teamKeyClaimId('NO-SUCH-KEY-FOR-CHECK')));
    record('a key can be looked up by its exact name', !claim.exists(), claim.exists() ? 'unexpectedly found' : 'no such key, as expected');
  } catch (error) {
    record('a key can be looked up by its exact name', false, `refused with ${code(error)}`);
  }
  try {
    const schedule = await getDoc(doc(db, 'config/main'));
    record('the schedule can be read when signed in', true, schedule.exists() ? 'present' : 'not set yet');
  } catch (error) {
    record('the schedule can be read when signed in', false, `refused with ${code(error)}`);
  }

  await expectDenied('answers cannot be read', () => getDoc(doc(db, 'answers/prologue')));
  await expectDenied('answers cannot be listed', () => getDocs(collection(db, 'answers')));
  await expectDenied('team keys cannot be listed', () => getDocs(collection(db, 'teamKeyClaims')));
  await expectDenied('teams cannot be listed', () => getDocs(collection(db, 'teamState')));
  await expectDenied('a team document cannot be read without belonging to it', () => getDoc(doc(db, 'teamState/anything')));
  await expectDenied('a team document cannot be created', () => setDoc(doc(db, 'teamState/fake'), { teamName: 'x' }));
  await expectDenied('a team cannot be marked solved', () => updateDoc(doc(db, 'teamState/anything'), { solved: ['prologue'] }));
  await expectDenied('the schedule cannot be changed', () => setDoc(doc(db, 'config/main'), { releases: {}, opened: ['network'], held: [] }));
  await expectDenied('the shared journey cannot be changed', () => setDoc(doc(db, 'journey/shared'), { junction: { complete: true } }));
  await expectDenied('the organizer area cannot be read', () => getDoc(doc(db, 'organizer/assignment')));
} finally {
  await deleteApp(app);
}

for (const { name, ok, detail } of results) console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
const failed = results.filter((result) => !result.ok).length;
console.log(failed === 0 ? '\nAll checks passed.' : `\n${failed} check(s) failed.`);
process.exit(failed === 0 ? 0 : 1);
