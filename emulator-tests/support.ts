import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { deleteApp } from 'firebase/app';
import { doc, getDoc, setDoc, Timestamp } from 'firebase/firestore';
import { createServices, EMULATOR, EMULATOR_CONFIG, type Services } from '../src/firebase/services';
import { createMemorySession } from '../src/firebase/session';
import { createTeamApi } from '../src/firebase/teamApi';
import type { ReadCounter } from '../src/firebase/readCounter';
import { compactAnswer, hashAnswer } from '../src/game/answers';
import { FINAL_PUZZLE_WORDS } from '../src/game/finalPuzzles';
import { teamKeyClaimId } from '../src/game/teamKey';

export const TEAM_A = 'team-a-7f3k';
const HOUR = 3_600_000;
const RELEASE_KEYS = ['prologue', 'origin', 'junction', 'vanishing', 'bombay', 'missing-coach', 'ghost-station', 'network'];

/** The answer for every step that takes one, for team A (a Hyderabad team). */
export const ANSWERS: Record<string, string> = {
  prologue: 'Christmas',
  envelope: 'AB12345678901234',
  origin: 'Platform 4',
  vanishing: 'Diverted',
  bombay: 'Mumbai',
  'missing-coach': 'Beacon',
  'ghost-station': 'Archive',
  network: 'Restored',
  ...FINAL_PUZZLE_WORDS,
};

let env: RulesTestEnvironment | null = null;
const apps: Services[] = [];
let counter = 0;

/** Use the endpoints supplied by firebase emulators:exec, including non-default test ports. */
export function emulatorEndpoints() {
  const firestore = new URL(`http://${process.env.FIRESTORE_EMULATOR_HOST ?? `${EMULATOR.firestoreHost}:${EMULATOR.firestorePort}`}`);
  return {
    auth: `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST ?? new URL(EMULATOR.auth).host}`,
    firestoreHost: firestore.hostname,
    firestorePort: Number(firestore.port),
  };
}

export async function startEnvironment(): Promise<RulesTestEnvironment> {
  env = await initializeTestEnvironment({
    projectId: EMULATOR_CONFIG.projectId,
    firestore: { rules: readFileSync(resolve(process.cwd(), 'firestore.rules'), 'utf8') },
  });
  return env;
}

export async function stopEnvironment(): Promise<void> {
  await Promise.all(apps.map((services) => deleteApp(services.app)));
  await env?.cleanup();
}

async function answerDoc(step: string, variants: Record<string, string>, normalize = compactAnswer) {
  const entries = await Promise.all(
    Object.entries(variants).map(async ([key, answer]) => {
      const salt = `salt-${step}-${key}`;
      return [key, { salt, hashes: [await hashAnswer(salt, normalize(answer))] }] as const;
    }),
  );
  return { step, variants: Object.fromEntries(entries) };
}

/** Everything open, every shared step already done, so one team can walk the complete journey. */
export async function seedFullGame(networkContributors: string[] = [TEAM_A, 'team-other']): Promise<void> {
  if (!env) throw new Error('Call startEnvironment first.');
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    const open = Object.fromEntries(RELEASE_KEYS.map((key) => [key, Timestamp.fromMillis(Date.now() - HOUR)]));
    await setDoc(doc(db, 'config/main'), { releases: open, opened: [], held: [] });
    await setDoc(doc(db, 'journey/shared'), {
      junction: { complete: true },
      ghost: { revealed: true, teamId: 'someone-else', reversed: true },
      network: { contributors: networkContributors },
    });
    await setDoc(doc(db, `teamState/${TEAM_A}`), {
      teamId: TEAM_A,
      teamName: 'Demo Express One',
      teamNumber: 1,
      origin: 'hyderabad',
      active: true,
      assignedUids: [],
      ticket: { number: '1225-0001', coach: 'B2', seat: '12', routeColour: 'Amber' },
      solved: [],
      junctionComplete: true,
      stepTimes: {},
      attempts: {},
      hints: { total: 0, byStep: {} },
      lastSeenAt: null,
    });
    await setDoc(doc(db, `teamKeyClaims/${await teamKeyClaimId('DEMO-ONE')}`), { teamId: TEAM_A, active: true });
    for (const [step, answer] of Object.entries(ANSWERS)) {
      await setDoc(doc(db, `answers/${step}`), await answerDoc(step, step === 'origin' ? { hyderabad: answer } : step === 'envelope' ? { [TEAM_A]: answer } : { all: answer }));
    }
  });
}

/** A separate browser with its own anonymous user, saved session and read counter. */
export function newDevice(readCounter: ReadCounter) {
  counter += 1;
  const services = createServices({ config: EMULATOR_CONFIG, useEmulator: true, emulator: emulatorEndpoints(), appName: `budget-device-${counter}` });
  apps.push(services);
  const session = createMemorySession(null);
  return { services, session, api: createTeamApi(services, session, readCounter) };
}

export async function readAsOrganizer(path: string) {
  let data: Record<string, unknown> | undefined;
  await env?.withSecurityRulesDisabled(async (context) => {
    data = (await getDoc(doc(context.firestore(), path))).data();
  });
  return data;
}

export function organizerDb() {
  if (!env) throw new Error('Call startEnvironment first.');
  return env.authenticatedContext('organizer', { organizer: true }).firestore();
}

export async function writeAsOrganizer(path: string, data: Record<string, unknown>) {
  await env?.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), path), data, { merge: true });
  });
}

export async function writeSeedDocuments(documents: Array<{ path: string; data: Record<string, unknown> }>) {
  if (!env) throw new Error('Call startEnvironment first.');
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    for (const { path, data } of documents) await setDoc(doc(db, path), data);
  });
}
