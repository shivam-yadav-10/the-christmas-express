import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { deleteApp } from 'firebase/app';
import { doc, getDoc, setDoc, Timestamp } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createServices, EMULATOR_CONFIG, type Services } from '../src/firebase/services';
import { createMemorySession } from '../src/firebase/session';
import { createTeamApi } from '../src/firebase/teamApi';
import { compactAnswer, hashAnswer } from '../src/game/answers';
import { LoginError } from '../src/game/teamApi';
import { teamKeyClaimId } from '../src/game/teamKey';
import { emulatorEndpoints } from './support';

const HOUR = 3_600_000;
const RELEASE_KEYS = ['prologue', 'origin', 'junction', 'vanishing', 'bombay', 'missing-coach', 'ghost-station', 'network'];
const TEAM_A = 'team-a-7f3k';
const TEAM_B = 'team-b-9q2m';

let env: RulesTestEnvironment;
const apps: Services[] = [];
let deviceCounter = 0;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: EMULATOR_CONFIG.projectId,
    firestore: { rules: readFileSync(resolve(process.cwd(), 'firestore.rules'), 'utf8') },
  });
});

afterAll(async () => {
  await Promise.all(apps.map((services) => deleteApp(services.app)));
  await env.cleanup();
});

function teamDoc(id: string, name: string, origin: string) {
  return {
    teamId: id,
    teamName: name,
    teamNumber: 1,
    origin,
    active: true,
    assignedUids: [] as string[],
    ticket: { number: '1225-0001', coach: 'B2', seat: '12', routeColour: 'Amber' },
    solved: [] as string[],
    stepTimes: {},
    attempts: {},
    hints: { total: 0, byStep: {} },
    lastSeenAt: null,
  };
}

async function answerDoc(step: string, variants: Record<string, string>) {
  const entries = await Promise.all(
    Object.entries(variants).map(async ([key, answer]) => {
      const salt = `salt-${step}-${key}`;
      return [key, { salt, hashes: [await hashAnswer(salt, compactAnswer(answer))] }] as const;
    }),
  );
  return { step, variants: Object.fromEntries(entries) };
}

async function seed(options: { releases?: Record<string, Timestamp>; sharedJunctionComplete?: boolean } = {}) {
  const open = Object.fromEntries(RELEASE_KEYS.map((key) => [key, Timestamp.fromMillis(Date.now() - HOUR)]));
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, 'config/main'), { releases: options.releases ?? open, opened: [], held: [] });
    await setDoc(doc(db, 'journey/shared'), {
      junction: { complete: options.sharedJunctionComplete ?? true },
      ghost: { revealed: false, teamId: null, reversed: false },
      network: { contributors: [] },
    });
    await setDoc(doc(db, `teamState/${TEAM_A}`), teamDoc(TEAM_A, 'Demo Express One', 'hyderabad'));
    await setDoc(doc(db, `teamState/${TEAM_B}`), teamDoc(TEAM_B, 'Demo Express Two', 'mumbai'));
    await setDoc(doc(db, `teamKeyClaims/${await teamKeyClaimId('DEMO-ONE')}`), { teamId: TEAM_A, active: true });
    await setDoc(doc(db, `teamKeyClaims/${await teamKeyClaimId('DEMO-TWO')}`), { teamId: TEAM_B, active: true });
    await setDoc(doc(db, 'answers/prologue'), await answerDoc('prologue', { all: 'Christmas' }));
    await setDoc(doc(db, 'answers/envelope'), await answerDoc('envelope', { [TEAM_A]: 'AB12345678901234', [TEAM_B]: 'CD12345678901234' }));
    await setDoc(doc(db, 'answers/origin'), await answerDoc('origin', { hyderabad: 'Platform 4', mumbai: '21:15' }));
    await setDoc(doc(db, 'answers/vanishing'), await answerDoc('vanishing', { all: 'Diverted' }));
  });
}

beforeEach(async () => {
  await env.clearFirestore();
  await seed();
});

/** A separate browser: its own Firebase app (so its own anonymous user) and its own saved session. */
function newDevice() {
  deviceCounter += 1;
  const services = createServices({ config: EMULATOR_CONFIG, useEmulator: true, emulator: emulatorEndpoints(), appName: `device-${deviceCounter}` });
  apps.push(services);
  const session = createMemorySession(null);
  return { services, session, api: createTeamApi(services, session) };
}

async function readAsOrganizer(path: string) {
  let data: Record<string, unknown> | undefined;
  await env.withSecurityRulesDisabled(async (context) => {
    data = (await getDoc(doc(context.firestore(), path))).data();
  });
  return data;
}

async function loginError(promise: Promise<unknown>): Promise<LoginError> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof LoginError) return error;
    throw error;
  }
  throw new Error('Expected the sign-in to fail.');
}

describe('signing in', () => {
  it('finds the team from its key, joins this device, and remembers the team', async () => {
    const device = newDevice();
    const team = await device.api.signIn('DEMO-ONE');
    expect(team).toMatchObject({ teamId: TEAM_A, teamName: 'Demo Express One', origin: 'hyderabad', solved: [] });
    expect(team.assignedUids).toHaveLength(1);
    expect(team.assignedUids[0]).toBe(device.services.auth.currentUser?.uid);
    expect(device.session.get()).toBe(TEAM_A);
    expect((await readAsOrganizer(`teamState/${TEAM_A}`))?.lastSeenAt).toBeInstanceOf(Timestamp);
  });

  it('accepts the key in any case, with stray spaces', async () => {
    const team = await newDevice().api.signIn('  demo-one ');
    expect(team.teamId).toBe(TEAM_A);
  });

  it('says the key opens no door for an unknown key, and remembers nothing', async () => {
    const device = newDevice();
    const failure = await loginError(device.api.signIn('NOT-A-REAL-KEY'));
    expect(failure.code).toBe('unknown-key');
    expect(failure.message).toBe('That key does not open any door.');
    expect(device.session.get()).toBeNull();
  });

  it('refuses a badly shaped key before it contacts anything', async () => {
    const device = newDevice();
    const failure = await loginError(device.api.signIn('bad key!'));
    expect(failure.code).toBe('bad-format');
    expect(device.services.auth.currentUser).toBeNull();
  });

  it('lets three devices join one team and turns the fourth away', async () => {
    const devices = [newDevice(), newDevice(), newDevice(), newDevice()];
    for (const device of devices.slice(0, 3)) await device.api.signIn('DEMO-ONE');
    const failure = await loginError(devices[3].api.signIn('DEMO-ONE'));
    expect(failure.code).toBe('device-limit');
    expect(devices[3].session.get()).toBeNull();
    const stored = await readAsOrganizer(`teamState/${TEAM_A}`);
    expect(stored?.assignedUids).toHaveLength(3);
  });

  it('does not use up another slot when the same device signs in again', async () => {
    const device = newDevice();
    await device.api.signIn('DEMO-ONE');
    const again = await device.api.signIn('DEMO-ONE');
    expect(again.assignedUids).toHaveLength(1);
  });

  it('keeps two teams apart: a device on team A cannot read team B', async () => {
    const device = newDevice();
    await device.api.signIn('DEMO-ONE');
    await expect(getDoc(doc(device.services.db, `teamState/${TEAM_B}`))).rejects.toMatchObject({ code: 'permission-denied' });
  });
});

describe('refreshing the page', () => {
  it('puts the same team back, from the saved team id and the same anonymous user', async () => {
    const device = newDevice();
    await device.api.signIn('DEMO-ONE');
    // A refresh builds the API again with the same Firebase session and the same saved team id.
    const afterRefresh = createTeamApi(device.services, device.session);
    const restored = await afterRefresh.restore();
    expect(restored?.teamId).toBe(TEAM_A);
  });

  it('returns nothing when no team was saved', async () => {
    expect(await newDevice().api.restore()).toBeNull();
  });

  it('forgets a saved team that this device no longer belongs to', async () => {
    const stranger = newDevice();
    stranger.session.set(TEAM_A);
    expect(await stranger.api.restore()).toBeNull();
    expect(stranger.session.get()).toBeNull();
  });

  it('keeps solved steps after a refresh', async () => {
    const device = newDevice();
    const team = await device.api.signIn('DEMO-ONE');
    const solved = await device.api.submit(team, 'prologue', compactAnswer('Christmas'), 0);
    expect(solved.ok).toBe(true);
    const restored = await createTeamApi(device.services, device.session).restore();
    expect(restored?.solved).toEqual(['prologue']);
    expect(restored?.stepTimes.prologue).toBeGreaterThan(Date.now() - 60_000);
  });

  it("shows a team's progress to a second device of the same team", async () => {
    const first = newDevice();
    const team = await first.api.signIn('DEMO-ONE');
    await first.api.submit(team, 'prologue', compactAnswer('Christmas'), 0);
    const second = newDevice();
    const seen = await second.api.signIn('DEMO-ONE');
    expect(seen.solved).toEqual(['prologue']);
  });
});

describe('the schedule and the shared journey', () => {
  it('reads release times as milliseconds', async () => {
    const device = newDevice();
    const team = await device.api.signIn('DEMO-ONE');
    const { config } = await device.api.loadSnapshot(team);
    expect(config.releases.prologue).toBeLessThan(Date.now());
    expect(config.opened).toEqual([]);
  });

  it('skips the shared journey until the team has solved its origin', async () => {
    const device = newDevice();
    let team = await device.api.signIn('DEMO-ONE');
    // The seeded journey says the Junction is complete, but an early team is not shown it.
    expect((await device.api.loadSnapshot(team)).shared.junction.complete).toBe(false);
    for (const [step, answer] of [['prologue', 'Christmas'], ['envelope', 'AB12345678901234'], ['ticket', undefined], ['origin', 'Platform 4']] as const) {
      const result = await device.api.submit(team, step, answer === undefined ? undefined : compactAnswer(answer), 0);
      if (!result.ok) throw new Error(`Could not solve ${step}`);
      team = result.team;
    }
    expect((await device.api.loadSnapshot(team)).shared.junction.complete).toBe(true);
  });
});

describe('submitting a step', () => {
  it('accepts the right answer, ignoring case and punctuation, and moves the team on', async () => {
    const device = newDevice();
    const team = await device.api.signIn('DEMO-ONE');
    const result = await device.api.submit(team, 'prologue', compactAnswer('  CHRIST-mas! '), 0);
    expect(result).toMatchObject({ ok: true, team: { solved: ['prologue'] } });
    const stored = await readAsOrganizer(`teamState/${TEAM_A}`);
    expect(stored?.solved).toEqual(['prologue']);
    expect((stored?.stepTimes as Record<string, Timestamp>).prologue).toBeInstanceOf(Timestamp);
  });

  it('rejects a wrong answer and changes nothing', async () => {
    const device = newDevice();
    const team = await device.api.signIn('DEMO-ONE');
    const result = await device.api.submit(team, 'prologue', compactAnswer('Easter'), 0);
    expect(result).toEqual({ ok: false, reason: 'rejected' });
    expect((await readAsOrganizer(`teamState/${TEAM_A}`))?.solved).toEqual([]);
  });

  it('refuses a step that is not the current one, without asking the database', async () => {
    const device = newDevice();
    const team = await device.api.signIn('DEMO-ONE');
    expect(await device.api.submit(team, 'origin', compactAnswer('Platform 4'), 0)).toEqual({ ok: false, reason: 'not-current' });
  });

  it('even a hand-built request that skips a step is refused by the database', async () => {
    const device = newDevice();
    await device.api.signIn('DEMO-ONE');
    const fakeCurrent = { ...(await device.api.restore())!, solved: ['prologue', 'envelope', 'ticket'] as never };
    expect(await device.api.submit(fakeCurrent, 'origin', compactAnswer('Platform 4'), 0)).toEqual({ ok: false, reason: 'rejected' });
    expect((await readAsOrganizer(`teamState/${TEAM_A}`))?.solved).toEqual([]);
  });

  it('checks the physical ticket code, then checks the origin answer for this team', async () => {
    const device = newDevice();
    let team = await device.api.signIn('DEMO-ONE');
    for (const step of ['prologue', 'envelope', 'ticket'] as const) {
      const result = await device.api.submit(team, step, step === 'prologue' ? compactAnswer('Christmas') : step === 'envelope' ? compactAnswer('AB12345678901234') : undefined, 0);
      if (!result.ok) throw new Error(`Could not solve ${step}`);
      team = result.team;
    }
    // Mumbai's answer is not valid for a Hyderabad team.
    expect(await device.api.submit(team, 'origin', compactAnswer('21:15'), 0)).toEqual({ ok: false, reason: 'rejected' });
    expect(await device.api.submit(team, 'origin', compactAnswer('Platform 4'), 0)).toMatchObject({ ok: true });
  });

  it('saves the number of wrong guesses together with the solve', async () => {
    const device = newDevice();
    const team = await device.api.signIn('DEMO-ONE');
    await device.api.submit(team, 'prologue', compactAnswer('Christmas'), 3);
    expect((await readAsOrganizer(`teamState/${TEAM_A}`))?.attempts).toEqual({ prologue: 3 });
  });

  it('is refused before the stage opens', async () => {
    await env.clearFirestore();
    const open = Object.fromEntries(RELEASE_KEYS.map((key) => [key, Timestamp.fromMillis(Date.now() - HOUR)]));
    await seed({ releases: { ...open, prologue: Timestamp.fromMillis(Date.now() + HOUR) } });
    const device = newDevice();
    const team = await device.api.signIn('DEMO-ONE');
    expect(await device.api.submit(team, 'prologue', compactAnswer('Christmas'), 0)).toEqual({ ok: false, reason: 'rejected' });
  });

  it('keeps one team from solving for another', async () => {
    const deviceB = newDevice();
    const teamB = await deviceB.api.signIn('DEMO-TWO');
    const aimedAtA = { ...teamB, teamId: TEAM_A };
    expect(await deviceB.api.submit(aimedAtA, 'prologue', compactAnswer('Christmas'), 0)).toEqual({ ok: false, reason: 'rejected' });
    expect((await readAsOrganizer(`teamState/${TEAM_A}`))?.solved).toEqual([]);
  });
});

describe('verifying an origin (Puzzle 1)', () => {
  async function solveToOrigin(device: ReturnType<typeof newDevice>, key: string, answer: string) {
    let team = await device.api.signIn(key);
    const ticketCode = team.teamId === TEAM_A ? 'AB12345678901234' : 'CD12345678901234';
    for (const [step, value] of [['prologue', 'Christmas'], ['envelope', ticketCode], ['ticket', undefined], ['origin', answer]] as const) {
      const result = await device.api.submit(team, step, value === undefined ? undefined : compactAnswer(value), 0);
      if (!result.ok) throw new Error(`Could not solve ${step}`);
      team = result.team;
    }
    return team;
  }

  async function sharedOrigins(): Promise<Record<string, { verified: boolean }> | undefined> {
    const shared = await readAsOrganizer('journey/shared');
    return shared?.origins as Record<string, { verified: boolean }> | undefined;
  }

  it('marks the shared journey once a team solves its own origin', async () => {
    const device = newDevice();
    const team = await solveToOrigin(device, 'DEMO-ONE', 'Platform 4');
    expect(await sharedOrigins()).toBeUndefined();
    await device.api.verifyOrigin(team);
    expect((await sharedOrigins())?.hyderabad.verified).toBe(true);
  });

  it('never throws, even when called for a team that has not solved its origin yet', async () => {
    const device = newDevice();
    const team = await device.api.signIn('DEMO-ONE');
    await expect(device.api.verifyOrigin(team)).resolves.toBeUndefined();
    expect(await sharedOrigins()).toBeUndefined();
  });

  it("does not let one origin's verify touch another origin's flag", async () => {
    const deviceA = newDevice();
    const teamA = await solveToOrigin(deviceA, 'DEMO-ONE', 'Platform 4');
    await deviceA.api.verifyOrigin(teamA);
    const deviceB = newDevice();
    const teamB = await solveToOrigin(deviceB, 'DEMO-TWO', '21:15');
    await deviceB.api.verifyOrigin(teamB);
    const origins = await sharedOrigins();
    expect(origins?.hyderabad.verified).toBe(true);
    expect(origins?.mumbai.verified).toBe(true);
  });
});
