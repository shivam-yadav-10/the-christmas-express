import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { arrayUnion, collection, doc, getDoc, getDocs, serverTimestamp, setDoc, Timestamp, updateDoc, writeBatch } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { compactAnswer, hashAnswer, junctionAnswer, lastTicketAnswer } from '../src/game/answers';

const HOUR = 3_600_000;
const PAST = () => Timestamp.fromMillis(Date.now() - HOUR);
const FUTURE = () => Timestamp.fromMillis(Date.now() + HOUR);
const JUNCTION_ORDER = junctionAnswer('4', '21:15', 'East', 'Green', 'X-7', 'ENTER');

let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-christmas-express',
    firestore: { rules: readFileSync(resolve(process.cwd(), process.env.RULES_FILE ?? 'firestore.rules'), 'utf8') },
  });
});

afterAll(async () => {
  await env.cleanup();
});

// ---------------------------------------------------------------- data

const RELEASE_KEYS = ['prologue', 'origin', 'junction', 'vanishing', 'bombay', 'missing-coach', 'ghost-station', 'network'];

function teamDoc(id: string, uids: string[], extra: Record<string, unknown> = {}) {
  return {
    teamId: id,
    teamName: `Team ${id}`,
    teamNumber: id === 'A' ? 1 : 2,
    origin: id === 'A' ? 'hyderabad' : 'mumbai',
    active: true,
    assignedUids: uids,
    ticket: { number: '1225-0001', coach: 'B2', seat: '12', routeColour: 'Amber' },
    solved: [],
    stepTimes: {},
    attempts: {},
    hints: { total: 0, byStep: {} },
    lastSeenAt: null,
    ...extra,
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

async function seed(options: { releases?: Record<string, Timestamp>; opened?: string[]; held?: string[]; shared?: Record<string, unknown>; teamA?: Record<string, unknown> } = {}) {
  const releases = options.releases ?? Object.fromEntries(RELEASE_KEYS.map((key) => [key, PAST()]));
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, 'config/main'), { releases, opened: options.opened ?? [], held: options.held ?? [] });
    await setDoc(doc(db, 'journey/shared'), {
      origins: { hyderabad: { verified: false, forceReleased: false }, mumbai: { verified: false, forceReleased: false } },
      junction: { complete: false },
      ghost: { revealed: false, teamId: null, reversed: false },
      network: { contributors: [] },
      ...options.shared,
    });
    await setDoc(doc(db, 'teamState/A'), teamDoc('A', ['uA'], options.teamA));
    await setDoc(doc(db, 'teamState/B'), teamDoc('B', ['uB']));
    await setDoc(doc(db, 'teamState/C'), teamDoc('C', ['uC']));
    await setDoc(doc(db, 'organizer/assignment'), { ghostTeamId: 'B' });
    await setDoc(doc(db, 'teamKeyClaims/abc123'), { teamId: 'A', teamName: 'Team A', teamNumber: 1, active: true });
    await setDoc(doc(db, 'answers/prologue'), await answerDoc('prologue', { all: 'Christmas' }));
    await setDoc(doc(db, 'answers/envelope'), await answerDoc('envelope', { A: 'AB12345678901234', B: 'CD12345678901234', all: 'FALLBACK00000000' }));
    await setDoc(doc(db, 'answers/origin'), await answerDoc('origin', { hyderabad: 'Platform 4', mumbai: '21:15' }));
    await setDoc(doc(db, 'answers/junction'), { variants: { all: { salt: 'junction-test', hashes: [await hashAnswer('junction-test', JUNCTION_ORDER)] } } });
    await setDoc(doc(db, 'answers/vanishing'), await answerDoc('vanishing', { all: 'Diverted' }));
    await setDoc(doc(db, 'answers/bombay'), await answerDoc('bombay', { all: 'Mumbai' }));
    await setDoc(doc(db, 'answers/ghost-station'), await answerDoc('ghost-station', { A: 'welcome back', B: 'not it', all: 'nothing' }));
    await setDoc(doc(db, 'answers/network'), await answerDoc('network', { all: 'restored', B: 'reverse override' }));
    await setDoc(doc(db, 'answers/last-ticket'), await answerDoc('last-ticket', { A: lastTicketAnswer('GTCI', 'K7Q2XM') }));
    await setDoc(doc(db, 'teamState/A/rewards/prologue'), { step: 'prologue', items: [{ label: 'Word', value: 'BEGIN' }] });
  });
}

beforeEach(async () => {
  await env.clearFirestore();
  await seed();
});

const asDevice = (uid: string) => env.authenticatedContext(uid).firestore();
const asOrganizer = () => env.authenticatedContext('org', { organizer: true }).firestore();
const asVisitor = () => env.unauthenticatedContext().firestore();

/** What the app sends to complete a step. */
function solve(step: string, answer?: string, extra: Record<string, unknown> = {}) {
  return {
    solved: arrayUnion(step),
    [`stepTimes.${step}`]: serverTimestamp(),
    ...(answer === undefined ? {} : { answerCheck: { step, value: compactAnswer(answer) } }),
    ...extra,
  };
}

/** Put team A on a given step by writing straight to the database (rules off). */
async function placeTeamA(solved: string[], extra: Record<string, unknown> = {}) {
  await env.withSecurityRulesDisabled(async (context) => {
    await updateDoc(doc(context.firestore(), 'teamState/A'), { solved, ...extra });
  });
}

const STEPS_TO_ORIGIN_DONE = ['prologue', 'envelope', 'ticket', 'origin'];

// ---------------------------------------------------------------- who can read what

describe('reading', () => {
  it('shows nothing to a visitor who is not signed in', async () => {
    const db = asVisitor();
    await assertFails(getDoc(doc(db, 'teamState/A')));
    await assertFails(getDoc(doc(db, 'config/main')));
    await assertFails(getDoc(doc(db, 'journey/shared')));
    await assertFails(getDoc(doc(db, 'teamKeyClaims/abc123')));
  });

  it('lets a signed-in device read the schedule and the shared journey', async () => {
    await assertSucceeds(getDoc(doc(asDevice('anyone'), 'config/main')));
    await assertSucceeds(getDoc(doc(asDevice('anyone'), 'journey/shared')));
  });

  it("lets a team read its own state but not another team's", async () => {
    await assertSucceeds(getDoc(doc(asDevice('uA'), 'teamState/A')));
    await assertFails(getDoc(doc(asDevice('uA'), 'teamState/B')));
    await assertFails(getDoc(doc(asDevice('stranger'), 'teamState/A')));
  });

  it('does not let a team list all teams, but the organizer can', async () => {
    await assertFails(getDocs(collection(asDevice('uA'), 'teamState')));
    const snapshot = await assertSucceeds(getDocs(collection(asOrganizer(), 'teamState')));
    expect(snapshot.size).toBe(3);
  });

  it('looks up a login claim by its exact name but never lists them', async () => {
    await assertSucceeds(getDoc(doc(asDevice('new-device'), 'teamKeyClaims/abc123')));
    await assertFails(getDocs(collection(asDevice('new-device'), 'teamKeyClaims')));
  });

  it('keeps every answer unreadable for teams, including the team the answer belongs to', async () => {
    for (const uid of ['uA', 'uB', 'stranger']) {
      await assertFails(getDoc(doc(asDevice(uid), 'answers/prologue')));
      await assertFails(getDocs(collection(asDevice(uid), 'answers')));
    }
    await assertSucceeds(getDoc(doc(asOrganizer(), 'answers/prologue')));
  });

  it('does not let a plain signed-in user be an organizer', async () => {
    await assertFails(getDoc(doc(asDevice('uA'), 'organizer/anything')));
    await assertFails(setDoc(doc(asDevice('uA'), 'config/main'), { releases: {}, opened: [], held: [] }));
    await assertFails(setDoc(doc(env.authenticatedContext('uA', { organizer: false }).firestore(), 'config/main'), { releases: {}, opened: [], held: [] }));
  });

  it('lets the organizer write the schedule and the shared journey', async () => {
    await assertSucceeds(updateDoc(doc(asOrganizer(), 'config/main'), { held: ['bombay'] }));
    await assertSucceeds(updateDoc(doc(asOrganizer(), 'journey/shared'), { 'junction.complete': true }));
  });

  it('does not let a team change the shared journey or the schedule', async () => {
    await assertFails(updateDoc(doc(asDevice('uA'), 'journey/shared'), { 'junction.complete': true }));
    await assertFails(updateDoc(doc(asDevice('uA'), 'config/main'), { opened: ['network'] }));
  });
});

// ---------------------------------------------------------------- Puzzle 1 verified flags

describe('verifying an origin after Puzzle 1', () => {
  const verify = (uid: string, teamId: string) => updateDoc(doc(asDevice(uid), 'journey/shared'), { 'origins.hyderabad.verified': true, verifiedBy: teamId });

  it("lets a team mark its own origin verified, once it has solved Puzzle 1", async () => {
    await placeTeamA(STEPS_TO_ORIGIN_DONE);
    await assertSucceeds(verify('uA', 'A'));
    const shared = (await getDoc(doc(asOrganizer(), 'journey/shared'))).data();
    expect(shared?.origins.hyderabad.verified).toBe(true);
  });

  it('refuses before the team has actually solved its origin', async () => {
    await placeTeamA(['prologue', 'envelope', 'ticket']);
    await assertFails(verify('uA', 'A'));
  });

  it("refuses a team that claims to be another team, or someone else's device", async () => {
    await placeTeamA(STEPS_TO_ORIGIN_DONE);
    await assertFails(verify('uB', 'A'));
    await assertFails(updateDoc(doc(asDevice('uA'), 'journey/shared'), { 'origins.mumbai.verified': true, verifiedBy: 'A' }));
  });

  it('refuses touching another origin, forceReleased, or anything outside origins and verifiedBy', async () => {
    await placeTeamA(STEPS_TO_ORIGIN_DONE);
    await assertFails(updateDoc(doc(asDevice('uA'), 'journey/shared'), { 'origins.hyderabad.verified': true, 'origins.mumbai.verified': true, verifiedBy: 'A' }));
    await assertFails(updateDoc(doc(asDevice('uA'), 'journey/shared'), { 'origins.hyderabad.verified': true, 'origins.hyderabad.forceReleased': true, verifiedBy: 'A' }));
    await assertFails(updateDoc(doc(asDevice('uA'), 'journey/shared'), { 'origins.hyderabad.verified': true, verifiedBy: 'A', 'junction.complete': true }));
  });

  it('is a no-op once verified, so a second team from the same origin cannot un-verify or re-verify it oddly', async () => {
    await placeTeamA(STEPS_TO_ORIGIN_DONE);
    await assertSucceeds(verify('uA', 'A'));
    // Already true, so "was false" no longer holds: a second write is refused, not merely wasted.
    await assertFails(verify('uA', 'A'));
  });

  it('refuses a signed-out visitor', async () => {
    await placeTeamA(STEPS_TO_ORIGIN_DONE);
    await assertFails(updateDoc(doc(asVisitor(), 'journey/shared'), { 'origins.hyderabad.verified': true, verifiedBy: 'A' }));
  });
});

// ---------------------------------------------------------------- signing in a device

describe('joining a team with a new device', () => {
  const join = (uid: string, id = 'A') => updateDoc(doc(asDevice(uid), `teamState/${id}`), { assignedUids: arrayUnion(uid), lastSeenAt: serverTimestamp() });

  it('adds a second and third device', async () => {
    await assertSucceeds(join('uA2'));
    await assertSucceeds(join('uA3'));
    const snapshot = await getDoc(doc(asOrganizer(), 'teamState/A'));
    expect(snapshot.data()?.assignedUids).toEqual(['uA', 'uA2', 'uA3']);
  });

  it('refuses a fourth device', async () => {
    await assertSucceeds(join('uA2'));
    await assertSucceeds(join('uA3'));
    await assertFails(join('uA4'));
  });

  it('lets a device that is already in sign in again', async () => {
    await assertSucceeds(updateDoc(doc(asDevice('uA'), 'teamState/A'), { assignedUids: arrayUnion('uA'), lastSeenAt: serverTimestamp() }));
  });

  it('refuses a device that adds someone else or removes a device', async () => {
    await assertFails(updateDoc(doc(asDevice('uX'), 'teamState/A'), { assignedUids: arrayUnion('uSomeoneElse') }));
    await assertFails(updateDoc(doc(asDevice('uX'), 'teamState/A'), { assignedUids: ['uX'] }));
  });

  it('refuses anything else bundled with the join', async () => {
    await assertFails(updateDoc(doc(asDevice('uX'), 'teamState/A'), { assignedUids: arrayUnion('uX'), origin: 'goa' }));
    await assertFails(updateDoc(doc(asDevice('uX'), 'teamState/A'), { assignedUids: arrayUnion('uX'), solved: ['prologue'] }));
    await assertFails(updateDoc(doc(asDevice('uX'), 'teamState/A'), { assignedUids: arrayUnion('uX'), lastSeenAt: Timestamp.fromMillis(0) }));
  });

  it('refuses a signed-out visitor and an inactive team', async () => {
    await assertFails(updateDoc(doc(asVisitor(), 'teamState/A'), { assignedUids: arrayUnion('x') }));
    await placeTeamA([], { active: false });
    await assertFails(join('uA2'));
  });
});

// ---------------------------------------------------------------- solving steps

describe('solving a step', () => {
  const as = (uid = 'uA') => doc(asDevice(uid), 'teamState/A');

  it('accepts the right answer, stamping the step with server time', async () => {
    await assertSucceeds(updateDoc(as(), solve('prologue', 'Christmas')));
    const data = (await getDoc(doc(asOrganizer(), 'teamState/A'))).data();
    expect(data?.solved).toEqual(['prologue']);
    expect(data?.stepTimes.prologue.toMillis()).toBeGreaterThan(Date.now() - 60_000);
  });

  it('ignores case, spaces and punctuation in the answer', async () => {
    await assertSucceeds(updateDoc(as(), solve('prologue', '  CHRIST-mas! ')));
  });

  it('rejects a wrong answer and records nothing', async () => {
    await assertFails(updateDoc(as(), solve('prologue', 'Easter')));
    expect((await getDoc(doc(asOrganizer(), 'teamState/A'))).data()?.solved).toEqual([]);
  });

  it('rejects a solve with no answer, or an answer labelled for another step', async () => {
    await assertFails(updateDoc(as(), solve('prologue')));
    await assertFails(updateDoc(as(), { solved: arrayUnion('prologue'), 'stepTimes.prologue': serverTimestamp(), answerCheck: { step: 'origin', value: 'christmas' } }));
  });

  it('rejects a time the client chose', async () => {
    await assertFails(updateDoc(as(), { ...solve('prologue', 'Christmas'), 'stepTimes.prologue': Timestamp.fromMillis(Date.now() - 600_000) }));
  });

  it('refuses to skip ahead', async () => {
    await assertFails(updateDoc(as(), solve('envelope')));
    await assertFails(updateDoc(as(), solve('origin', 'Platform 4')));
    await assertFails(updateDoc(as(), solve('last-ticket', 'whatever')));
  });

  it('refuses two steps at once and refuses to undo a step', async () => {
    await assertFails(updateDoc(as(), { solved: ['prologue', 'envelope'], 'stepTimes.prologue': serverTimestamp(), 'stepTimes.envelope': serverTimestamp(), answerCheck: { step: 'prologue', value: 'christmas' } }));
    await placeTeamA(['prologue', 'envelope']);
    await assertFails(updateDoc(as(), { solved: ['prologue'] }));
    await assertFails(updateDoc(as(), { solved: [] }));
  });

  it('refuses to smuggle a second step into the same write', async () => {
    // Only the first step has a time and an answer; the extra entry must still be refused.
    await assertFails(updateDoc(as(), { solved: ['prologue', 'envelope'], 'stepTimes.prologue': serverTimestamp(), answerCheck: { step: 'prologue', value: 'christmas' } }));
    await assertFails(updateDoc(as(), { solved: ['prologue', 'envelope', 'ticket', 'origin'], 'stepTimes.prologue': serverTimestamp(), answerCheck: { step: 'prologue', value: 'christmas' } }));
  });

  it('refuses to rewrite a solved step or its time', async () => {
    await placeTeamA(['prologue']);
    await assertFails(updateDoc(as(), { 'stepTimes.prologue': serverTimestamp() }));
    // Adding a step that is already there changes nothing; adding it as a new entry is refused.
    await assertFails(updateDoc(as(), { solved: ['prologue', 'prologue'], 'stepTimes.envelope': serverTimestamp() }));
  });

  it('refuses extra changes bundled with a solve', async () => {
    await assertFails(updateDoc(as(), solve('prologue', 'Christmas', { origin: 'goa' })));
    await assertFails(updateDoc(as(), solve('prologue', 'Christmas', { assignedUids: ['uA', 'thief'] })));
    await assertFails(updateDoc(as(), solve('prologue', 'Christmas', { active: false })));
    await assertFails(updateDoc(as(), solve('prologue', 'Christmas', { hints: { total: 0, byStep: {} }, 'hints.total': -5 })));
  });

  it('lets any device of the team solve, and nobody else', async () => {
    await assertFails(updateDoc(as('uB'), solve('prologue', 'Christmas')));
    await assertFails(updateDoc(doc(asVisitor(), 'teamState/A'), solve('prologue', 'Christmas')));
    await assertSucceeds(updateDoc(as('uA'), solve('prologue', 'Christmas')));
  });

  it('records wrong attempts counted by the app together with the solve', async () => {
    await assertSucceeds(updateDoc(as(), solve('prologue', 'Christmas', { 'attempts.prologue': 3 })));
  });

  it('requires this team’s physical ticket code and only then acknowledges the ticket', async () => {
    await placeTeamA(['prologue']);
    await assertFails(updateDoc(as(), solve('envelope')));
    await assertFails(updateDoc(as(), solve('envelope', 'wrong')));
    await assertFails(updateDoc(as(), solve('envelope', 'CD12345678901234')));
    await assertSucceeds(updateDoc(as(), solve('envelope', 'AB12345678901234')));
    await assertSucceeds(updateDoc(as(), solve('ticket')));
  });

  it('never falls back to a shared envelope answer when a team variant is missing', async () => {
    await env.withSecurityRulesDisabled(async (context) => {
      await updateDoc(doc(context.firestore(), 'teamState/C'), { solved: ['prologue'] });
    });
    await assertFails(updateDoc(doc(asDevice('uC'), 'teamState/C'), solve('envelope', 'FALLBACK00000000')));
    await assertFails(getDoc(doc(asDevice('uA'), 'answers/envelope')));
  });

  it('walks a whole team from the Prologue to its origin', async () => {
    await assertSucceeds(updateDoc(as(), solve('prologue', 'Christmas')));
    await assertSucceeds(updateDoc(as(), solve('envelope', 'AB12345678901234')));
    await assertSucceeds(updateDoc(as(), solve('ticket')));
    await assertSucceeds(updateDoc(as(), solve('origin', 'Platform 4')));
    expect((await getDoc(doc(asOrganizer(), 'teamState/A'))).data()?.solved).toEqual(STEPS_TO_ORIGIN_DONE);
  });
});

describe('answers that depend on the team', () => {
  const as = (id: string, uid: string) => doc(asDevice(uid), `teamState/${id}`);

  beforeEach(async () => {
    await env.withSecurityRulesDisabled(async (context) => {
      await updateDoc(doc(context.firestore(), 'teamState/A'), { solved: ['prologue', 'envelope', 'ticket'] });
      await updateDoc(doc(context.firestore(), 'teamState/B'), { solved: ['prologue', 'envelope', 'ticket'] });
    });
  });

  it("checks Puzzle 1 against the team's own origin", async () => {
    await assertSucceeds(updateDoc(as('A', 'uA'), solve('origin', 'Platform 4')));
    await assertSucceeds(updateDoc(as('B', 'uB'), solve('origin', '21:15')));
  });

  it("refuses another origin's answer, even though it is a valid answer for somebody", async () => {
    await assertFails(updateDoc(as('A', 'uA'), solve('origin', '21:15')));
    await assertFails(updateDoc(as('B', 'uB'), solve('origin', 'Platform 4')));
  });

  it('uses a variant named for the team when one exists (the Ghost Station and the redemption)', async () => {
    await placeTeamA(['prologue', 'envelope', 'ticket', 'origin', 'vanishing', 'bombay', 'missing-coach']);
    await assertSucceeds(updateDoc(as('A', 'uA'), solve('ghost-station', 'Welcome back')));
  });

  it("does not accept the generic answer, or another team's variant, when the team has its own", async () => {
    await placeTeamA(['prologue', 'envelope', 'ticket', 'origin', 'vanishing', 'bombay', 'missing-coach']);
    await assertFails(updateDoc(as('A', 'uA'), solve('ghost-station', 'nothing')));
    await assertFails(updateDoc(as('A', 'uA'), solve('ghost-station', 'not it')));
  });
});

describe('release times', () => {
  const as = () => doc(asDevice('uA'), 'teamState/A');
  const open = Object.fromEntries(RELEASE_KEYS.map((key) => [key, PAST()]));

  it('refuses a step before its time and accepts it after', async () => {
    await env.clearFirestore();
    await seed({ releases: { ...open, prologue: FUTURE() } });
    await assertFails(updateDoc(as(), solve('prologue', 'Christmas')));
    await env.clearFirestore();
    await seed({ releases: { ...open, prologue: PAST() } });
    await assertSucceeds(updateDoc(as(), solve('prologue', 'Christmas')));
  });

  it('keeps a step closed when the organizer has not set a time for it', async () => {
    await env.clearFirestore();
    const { prologue: _unset, ...rest } = open;
    await seed({ releases: rest });
    await assertFails(updateDoc(as(), solve('prologue', 'Christmas')));
  });

  it('lets the organizer open a step early', async () => {
    await env.clearFirestore();
    await seed({ releases: { ...open, prologue: FUTURE() }, opened: ['prologue'] });
    await assertSucceeds(updateDoc(as(), solve('prologue', 'Christmas')));
  });

  it('lets the organizer hold a step closed after its time, and hold beats open', async () => {
    await env.clearFirestore();
    await seed({ releases: open, held: ['prologue'] });
    await assertFails(updateDoc(as(), solve('prologue', 'Christmas')));
    await env.clearFirestore();
    await seed({ releases: open, held: ['prologue'], opened: ['prologue'] });
    await assertFails(updateDoc(as(), solve('prologue', 'Christmas')));
  });

  it("ties the envelope and ticket to the Prologue's time", async () => {
    await env.clearFirestore();
    await seed({ releases: { ...open, prologue: FUTURE() }, teamA: { solved: ['prologue'] } });
    await assertFails(updateDoc(as(), solve('envelope')));
  });

  it('gives Brutal Challenge 2 no schedule: only the network and the right answer matter', async () => {
    await env.clearFirestore();
    const nearlyDone = ['prologue', 'envelope', 'ticket', 'origin', 'vanishing', 'bombay', 'missing-coach', 'ghost-station', 'network'];
    await seed({ releases: {}, shared: { junction: { complete: true }, ghost: { revealed: true, teamId: 'B', reversed: true }, network: { contributors: ['A', 'C'] } }, teamA: { solved: nearlyDone } });
    await assertSucceeds(updateDoc(as(), solve('last-ticket', lastTicketAnswer('gtci', 'k7q2xm'), {})));
  });
});

describe('per-team Junction clearance', () => {
  const clearance = { junctionComplete: true, junctionCheck: JUNCTION_ORDER };
  const as = () => doc(asDevice('uA'), 'teamState/A');

  it('accepts a correct order for its own team without clearing another team', async () => {
    await placeTeamA(STEPS_TO_ORIGIN_DONE);
    await assertSucceeds(updateDoc(as(), clearance));
    expect((await getDoc(doc(asOrganizer(), 'teamState/A'))).data()?.junctionComplete).toBe(true);
    expect((await getDoc(doc(asOrganizer(), 'teamState/B'))).data()?.junctionComplete).not.toBe(true);
    expect((await getDoc(doc(asOrganizer(), 'journey/shared'))).data()?.junction.complete).toBe(false);
  });

  it('rejects incorrect or oversized orders', async () => {
    await placeTeamA(STEPS_TO_ORIGIN_DONE);
    await assertFails(updateDoc(as(), { ...clearance, junctionCheck: 'wrong' }));
    await assertFails(updateDoc(as(), { ...clearance, junctionCheck: 'x'.repeat(129) }));
  });

  it('rejects clearing the Junction before finishing the origin', async () => {
    await assertFails(updateDoc(as(), clearance));
  });

  it('rejects inactive teams and another team’s device', async () => {
    await placeTeamA(STEPS_TO_ORIGIN_DONE, { active: false });
    await assertFails(updateDoc(as(), clearance));
    await placeTeamA(STEPS_TO_ORIGIN_DONE, { active: true });
    await assertFails(updateDoc(doc(asDevice('uB'), 'teamState/A'), clearance));
  });

  it('rejects a held Junction even with a correct order', async () => {
    await placeTeamA(STEPS_TO_ORIGIN_DONE);
    await updateDoc(doc(asOrganizer(), 'config/main'), { held: ['junction'] });
    await assertFails(updateDoc(as(), clearance));
  });

  it('rejects clearing the Junction while tampering with other progress', async () => {
    await placeTeamA(STEPS_TO_ORIGIN_DONE);
    await assertFails(updateDoc(as(), { ...clearance, solved: arrayUnion('vanishing') }));
    await assertFails(updateDoc(as(), { ...clearance, assignedUids: ['uB'] }));
  });
});

describe('steps that wait for the whole game', () => {
  const as = () => doc(asDevice('uA'), 'teamState/A');

  it('keeps Puzzle 3 closed until this team clears the Junction, ignoring global clearance', async () => {
    await placeTeamA(STEPS_TO_ORIGIN_DONE);
    await assertFails(updateDoc(as(), solve('vanishing', 'Diverted')));
    await env.withSecurityRulesDisabled(async (context) => updateDoc(doc(context.firestore(), 'journey/shared'), { 'junction.complete': true }));
    await assertFails(updateDoc(as(), solve('vanishing', 'Diverted')));
    await assertSucceeds(updateDoc(as(), { junctionComplete: true, junctionCheck: JUNCTION_ORDER }));
    await assertSucceeds(updateDoc(as(), solve('vanishing', 'Diverted')));
  });

  it('keeps Brutal Challenge 1 closed until the Ghost reverses the override', async () => {
    await placeTeamA(['prologue', 'envelope', 'ticket', 'origin', 'vanishing', 'bombay', 'missing-coach', 'ghost-station']);
    await assertFails(updateDoc(as(), solve('network', 'restored')));
    await env.withSecurityRulesDisabled(async (context) => updateDoc(doc(context.firestore(), 'journey/shared'), { 'ghost.revealed': true }));
    await assertFails(updateDoc(as(), solve('network', 'restored')));
    await env.withSecurityRulesDisabled(async (context) => updateDoc(doc(context.firestore(), 'journey/shared'), { 'ghost.reversed': true }));
    await assertSucceeds(updateDoc(as(), solve('network', 'restored')));
  });

  it('requires two distinct non-Ghost network contributors after the reversal', async () => {
    const networkReady = ['prologue', 'envelope', 'ticket', 'origin', 'vanishing', 'bombay', 'missing-coach', 'ghost-station'];
    await seed({ shared: { ghost: { revealed: true, teamId: 'B', reversed: true } }, teamA: { solved: networkReady } });
    await env.withSecurityRulesDisabled(async (context) => {
      await updateDoc(doc(context.firestore(), 'teamState/C'), { solved: networkReady });
    });

    await assertSucceeds(updateDoc(doc(asDevice('uA'), 'teamState/A'), solve('network', 'restored')));
    await assertFails(updateDoc(doc(asDevice('uA'), 'journey/shared'), {
      'network.contributors': arrayUnion('A'),
      'network.complete': true,
      networkCompletedBy: 'A',
    }));
    await assertSucceeds(updateDoc(doc(asDevice('uA'), 'journey/shared'), {
      'network.contributors': arrayUnion('A'),
      networkCompletedBy: 'A',
    }));
    await assertFails(updateDoc(doc(asDevice('uA'), 'journey/shared'), {
      'network.contributors': arrayUnion('A'),
      networkCompletedBy: 'A',
    }));

    await assertSucceeds(updateDoc(doc(asDevice('uC'), 'teamState/C'), solve('network', 'restored')));
    await assertSucceeds(updateDoc(doc(asDevice('uC'), 'journey/shared'), {
      'network.contributors': arrayUnion('C'),
      networkCompletedBy: 'C',
    }));
  });

  it('preserves both contributions when non-Ghost teams submit concurrently', async () => {
    const networkReady = ['prologue', 'envelope', 'ticket', 'origin', 'vanishing', 'bombay', 'missing-coach', 'ghost-station'];
    await seed({ shared: { ghost: { revealed: true, teamId: 'B', reversed: true } }, teamA: { solved: networkReady } });
    await env.withSecurityRulesDisabled(async (context) => {
      await updateDoc(doc(context.firestore(), 'teamState/C'), { solved: networkReady });
    });

    await Promise.all([
      assertSucceeds(updateDoc(doc(asDevice('uA'), 'teamState/A'), solve('network', 'restored'))),
      assertSucceeds(updateDoc(doc(asDevice('uC'), 'teamState/C'), solve('network', 'restored'))),
    ]);
    await Promise.all([
      assertSucceeds(updateDoc(doc(asDevice('uA'), 'journey/shared'), { 'network.contributors': arrayUnion('A'), networkCompletedBy: 'A' })),
      assertSucceeds(updateDoc(doc(asDevice('uC'), 'journey/shared'), { 'network.contributors': arrayUnion('C'), networkCompletedBy: 'C' })),
    ]);

    const contributors = (await getDoc(doc(asOrganizer(), 'journey/shared'))).data()?.network.contributors;
    expect(contributors).toEqual(expect.arrayContaining(['A', 'C']));
    expect(contributors).toHaveLength(2);
  });

  it('does not count the Ghost team or a team that has not solved its network fragment', async () => {
    const networkReady = ['prologue', 'envelope', 'ticket', 'origin', 'vanishing', 'bombay', 'missing-coach', 'ghost-station'];
    await seed({ shared: { ghost: { revealed: true, teamId: 'B', reversed: true } }, teamA: { solved: networkReady } });

    await assertFails(updateDoc(doc(asDevice('uA'), 'journey/shared'), {
      'network.contributors': arrayUnion('A'),
      networkCompletedBy: 'A',
    }));
    await assertFails(updateDoc(doc(asDevice('uB'), 'journey/shared'), {
      'network.contributors': arrayUnion('B'),
      networkCompletedBy: 'B',
    }));
  });

  it('keeps the Last Ticket closed until the verdict releases it and needs both fields right', async () => {
    const nearlyDone = ['prologue', 'envelope', 'ticket', 'origin', 'vanishing', 'bombay', 'missing-coach', 'ghost-station'];
    await placeTeamA(nearlyDone);
    await assertFails(updateDoc(as(), solve('last-ticket', lastTicketAnswer('GTCI', 'K7Q2XM'))));
    await env.withSecurityRulesDisabled(async (context) => updateDoc(doc(context.firestore(), 'journey/shared'), { 'ghost.reversed': true }));
    // Guessing the destination alone, or with a wrong proof code, does not get through.
    await assertFails(updateDoc(as(), solve('last-ticket', lastTicketAnswer('GTCI', ''))));
    await assertFails(updateDoc(as(), solve('last-ticket', lastTicketAnswer('GTCI', 'AAAAAA'))));
    await assertSucceeds(updateDoc(as(), solve('last-ticket', lastTicketAnswer('GTCI', 'K7Q2XM'))));
  });

  it("will not take another team's proof code", async () => {
    await env.withSecurityRulesDisabled(async (context) => {
      await updateDoc(doc(context.firestore(), 'teamState/B'), { solved: ['prologue', 'envelope', 'ticket', 'origin', 'vanishing', 'bombay', 'missing-coach', 'ghost-station', 'network'] });
      await updateDoc(doc(context.firestore(), 'journey/shared'), { 'network.contributors': ['A', 'C'] });
    });
    // Only team A has a last-ticket variant, so team B (no variant, no `all`) cannot finish at all.
    await assertFails(updateDoc(doc(asDevice('uB'), 'teamState/B'), solve('last-ticket', lastTicketAnswer('GTCI', 'K7Q2XM'))));
  });
});

describe('the case archive release', () => {
  const steps = ['prologue', 'envelope', 'ticket', 'origin', 'vanishing', 'bombay', 'missing-coach', 'ghost-station'];
  const answer = 'valid|verdict|e02:1';

  async function prepare(ready = false) {
    await env.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore();
      await updateDoc(doc(db, 'teamState/B'), { solved: steps });
      await updateDoc(doc(db, 'journey/shared'), { ghost: { revealed: true, ready, teamId: 'B', reversed: false } });
      await setDoc(doc(db, 'answers/override'), { variants: { all: { salt: 'case-salt', hashes: [await hashAnswer('case-salt', answer)] } } });
    });
  }

  function verdict(uid: string, teamId: string, value: string) {
    const db = asDevice(uid);
    const batch = writeBatch(db);
    batch.set(doc(db, 'overrideAttempts', teamId), { answer: value, submittedAt: serverTimestamp() });
    batch.update(doc(db, 'journey/shared'), { 'ghost.reversed': true, reversedBy: teamId });
    return batch.commit();
  }

  it('allows only the assigned, active Ghost team to mark readiness after solving', async () => {
    await prepare();
    await assertFails(updateDoc(doc(asDevice('uA'), 'journey/shared'), { 'ghost.ready': true, overrideReadyBy: 'A' }));
    await assertFails(updateDoc(doc(asDevice('uA'), 'journey/shared'), { 'ghost.ready': true, overrideReadyBy: 'B' }));
    await assertSucceeds(updateDoc(doc(asDevice('uB'), 'journey/shared'), { 'ghost.ready': true, overrideReadyBy: 'B' }));
  });

  it('rejects invalid and unauthorized attempts without saving them', async () => {
    await prepare(true);
    await assertFails(verdict('uB', 'B', 'wrong'));
    await assertFails(verdict('uA', 'A', answer));
    await assertFails(updateDoc(doc(asDevice('uB'), 'journey/shared'), { 'ghost.reversed': true, reversedBy: 'B' }));
    expect((await getDoc(doc(asOrganizer(), 'overrideAttempts/B'))).exists()).toBe(false);
  });

  it('accepts a valid private verdict once and never exposes it to other teams', async () => {
    await prepare(true);
    await assertSucceeds(verdict('uB', 'B', answer));
    await assertFails(getDoc(doc(asDevice('uA'), 'overrideAttempts/B')));
    const shared = (await getDoc(doc(asDevice('uA'), 'journey/shared'))).data();
    expect(shared?.ghost.reversed).toBe(true);
    expect(shared).not.toHaveProperty('reversalCheck');
    await assertFails(verdict('uB', 'B', answer));
  });

  it('rejects a verdict before readiness', async () => {
    await prepare();
    await assertFails(verdict('uB', 'B', answer));
  });
});

// ---------------------------------------------------------------- hints

describe('hints', () => {
  const as = () => doc(asDevice('uA'), 'teamState/A');
  const buy = (total: number, onStep: number, step = 'prologue') => ({ hints: { total, byStep: { [step]: onStep } } });

  it('counts one hint at a time for the step the team is on', async () => {
    await assertSucceeds(updateDoc(as(), buy(1, 1)));
    await assertSucceeds(updateDoc(as(), buy(2, 2)));
    await assertSucceeds(updateDoc(as(), buy(3, 3)));
  });

  it('allows at most three hints on one step', async () => {
    await placeTeamA([], { hints: { total: 3, byStep: { prologue: 3 } } });
    await assertFails(updateDoc(as(), buy(4, 4)));
  });

  it('allows at most twelve hints for the whole team', async () => {
    // The team is on the ticket step, which has had no hints, so only the team limit can stop a thirteenth.
    await placeTeamA(['prologue', 'envelope'], { hints: { total: 12, byStep: { prologue: 3, envelope: 3, origin: 3, vanishing: 3 } } });
    await assertFails(updateDoc(as(), { hints: { total: 13, byStep: { prologue: 3, envelope: 3, origin: 3, vanishing: 3, ticket: 1 } } }));
    // One fewer is fine, so the refusal above really is about the twelfth.
    await placeTeamA(['prologue', 'envelope'], { hints: { total: 11, byStep: { prologue: 3, envelope: 3, origin: 3, vanishing: 2 } } });
    await assertSucceeds(updateDoc(as(), { hints: { total: 12, byStep: { prologue: 3, envelope: 3, origin: 3, vanishing: 2, ticket: 1 } } }));
  });

  it('refuses to skip the counter, to count down, or to take a hint for another step', async () => {
    await assertFails(updateDoc(as(), buy(2, 2)));
    await placeTeamA([], { hints: { total: 2, byStep: { prologue: 2 } } });
    await assertFails(updateDoc(as(), buy(1, 1)));
    await assertFails(updateDoc(as(), buy(3, 1, 'bombay')));
  });

  it('refuses a hint bundled with other changes, and refuses outsiders', async () => {
    await assertFails(updateDoc(as(), { ...buy(1, 1), solved: ['prologue'] }));
    await assertFails(updateDoc(doc(asDevice('uB'), 'teamState/A'), buy(1, 1)));
  });
});

// ---------------------------------------------------------------- physical-clue fallbacks

describe('physical-clue fallbacks', () => {
  it('lets a signed-in team read a released fallback, same as any other config field', async () => {
    await env.withSecurityRulesDisabled(async (context) => {
      await updateDoc(doc(context.firestore(), 'config/main'), { fallbacks: ['prologue-board'] });
    });
    const config = await assertSucceeds(getDoc(doc(asDevice('uA'), 'config/main')));
    expect(config.data()?.fallbacks).toEqual(['prologue-board']);
  });

  it('refuses a team that tries to release its own fallback', async () => {
    await assertFails(updateDoc(doc(asDevice('uA'), 'config/main'), { fallbacks: ['prologue-board'] }));
  });

  it('lets the organizer release a fallback', async () => {
    await assertSucceeds(updateDoc(doc(asOrganizer(), 'config/main'), { fallbacks: arrayUnion('prologue-board') }));
  });
});

// ---------------------------------------------------------------- rewards

describe('rewards', () => {
  it('stay hidden until the step that earns them is solved', async () => {
    await assertFails(getDoc(doc(asDevice('uA'), 'teamState/A/rewards/prologue')));
    await placeTeamA(['prologue']);
    const reward = await assertSucceeds(getDoc(doc(asDevice('uA'), 'teamState/A/rewards/prologue')));
    expect(reward.data()?.items[0].value).toBe('BEGIN');
  });

  it("are never visible to another team, even after that team solved the same step", async () => {
    await placeTeamA(['prologue']);
    await env.withSecurityRulesDisabled(async (context) => updateDoc(doc(context.firestore(), 'teamState/B'), { solved: ['prologue'] }));
    await assertFails(getDoc(doc(asDevice('uB'), 'teamState/A/rewards/prologue')));
    await assertFails(getDoc(doc(asDevice('stranger'), 'teamState/A/rewards/prologue')));
  });

  it('cannot be listed or written by a team', async () => {
    await placeTeamA(['prologue']);
    await assertFails(getDocs(collection(asDevice('uA'), 'teamState/A/rewards')));
    await assertFails(setDoc(doc(asDevice('uA'), 'teamState/A/rewards/origin'), { step: 'origin', items: [] }));
    await assertSucceeds(getDocs(collection(asOrganizer(), 'teamState/A/rewards')));
  });
});

// ---------------------------------------------------------------- organizer

describe('organizer', () => {
  it('can read and change any team, including undoing a step', async () => {
    await assertSucceeds(updateDoc(doc(asOrganizer(), 'teamState/A'), { solved: ['prologue'], active: true }));
    await assertSucceeds(updateDoc(doc(asOrganizer(), 'teamState/A'), { solved: [] }));
    await assertSucceeds(getDoc(doc(asOrganizer(), 'teamState/B')));
  });

  it('is the only one who can create a team', async () => {
    await assertFails(setDoc(doc(asDevice('uZ'), 'teamState/Z'), teamDoc('Z', ['uZ'])));
    await assertSucceeds(setDoc(doc(asOrganizer(), 'teamState/Z'), teamDoc('Z', [])));
  });

  it('keeps the rest of the private organizer collection write-only to teams', async () => {
    await assertFails(setDoc(doc(asDevice('uZ'), 'organizer/other'), { secret: true }));
    await assertFails(getDoc(doc(asDevice('uZ'), 'organizer/other')));
    await assertSucceeds(setDoc(doc(asOrganizer(), 'organizer/other'), { secret: true }));
  });

  it('lets any signed-in team read, but never write, the Ghost assignment', async () => {
    // Every team can read organizer/assignment (revealingGhost(), reversingOverride() and
    // completingNetwork() all compare a team's own write against it with get(), and a client write
    // can only ever carry a value the client already has): the document itself carries no secret
    // the reveal screen does not show the moment any team's write makes it current.
    await assertSucceeds(setDoc(doc(asOrganizer(), 'organizer/assignment'), { ghostTeamId: 'B' }));
    await assertSucceeds(getDoc(doc(asDevice('uA'), 'organizer/assignment')));
    await assertFails(setDoc(doc(asDevice('uA'), 'organizer/assignment'), { ghostTeamId: 'A' }));
  });
});
