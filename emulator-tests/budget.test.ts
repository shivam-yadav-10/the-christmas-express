import { collection, doc } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { countedGetDocs, countedOnSnapshot } from '../src/firebase/counted';
import { ReadCounter, type CounterSnapshot } from '../src/firebase/readCounter';
import { compactAnswer, hashAnswer, junctionAnswer } from '../src/game/answers';
import { ACTION_BUDGETS, ruleReadsForFullRun, ruleReadsForStep, solveBudget } from '../src/game/readBudget';
import type { TeamState } from '../src/game/model';
import { STEP_ORDER, stepNeedsAnswer, type StepId } from '../src/game/steps';
import { ANSWERS, TEAM_A, newDevice, organizerDb, seedFullGame, startEnvironment, stopEnvironment, writeAsOrganizer } from './support';

/**
 * Holds the real app code to the read budget. Each test runs a real action against the emulator and
 * compares what it cost, as counted by the counter, with the budget in src/game/readBudget.ts.
 */
beforeAll(async () => {
  await startEnvironment();
});

afterAll(async () => {
  await stopEnvironment();
});

beforeEach(async () => {
  await seedFullGame();
});

function cost(after: CounterSnapshot, before: CounterSnapshot) {
  return { reads: after.reads - before.reads, rulesReads: after.rulesReads - before.rulesReads, writes: after.writes - before.writes };
}

/** The normalized answer the app sends for a step. */
function answerFor(step: StepId): string | undefined {
  if (!stepNeedsAnswer(step)) return undefined;
  return compactAnswer(ANSWERS[step]);
}

async function solveUpTo(device: ReturnType<typeof newDevice>, team: TeamState, count: number): Promise<TeamState> {
  let current = team;
  for (const step of STEP_ORDER.slice(0, count)) {
    const result = await device.api.submit(current, step, answerFor(step), 0);
    if (!result.ok) throw new Error(`Could not solve ${step}`);
    current = result.team;
  }
  return current;
}

describe('signing in', () => {
  it('clears only its own Junction with one write and two rule reads, without reading progress back', async () => {
    const counter = new ReadCounter();
    const device = newDevice(counter);
    const team = await device.api.signIn('DEMO-ONE');
    const order = junctionAnswer('4', '21:15', 'East', 'Green', 'X-7', 'ENTER');
    await writeAsOrganizer(`teamState/${TEAM_A}`, { solved: ['prologue', 'envelope', 'ticket', 'origin'], junctionComplete: false });
    await writeAsOrganizer('answers/junction', { variants: { all: { salt: 'junction-budget', hashes: [await hashAnswer('junction-budget', order)] } } });
    const before = counter.snapshot();
    expect(await device.api.completeJunction(team, order)).toBe(true);
    expect(cost(counter.snapshot(), before)).toEqual(ACTION_BUDGETS.completeJunction);
  });

  it('stays within its budget: 2 reads and 1 write', async () => {
    const counter = new ReadCounter();
    const device = newDevice(counter);
    await device.api.signIn('DEMO-ONE');
    expect(cost(counter.snapshot(), counter.snapshot())).toEqual({ reads: 0, rulesReads: 0, writes: 0 });
    expect(counter.snapshot()).toMatchObject({ reads: 2, rulesReads: 0, writes: 1, billableReads: 2 });
    expect(counter.snapshot().byLabel).toEqual({ claim: 1, join: 1, team: 1 });
    expect(2).toBeLessThanOrEqual(ACTION_BUDGETS.signIn.reads);
  });

  it('costs the same when the same device signs in again, and uses no extra device slot', async () => {
    const counter = new ReadCounter();
    const device = newDevice(counter);
    await device.api.signIn('DEMO-ONE');
    const before = counter.snapshot();
    const team = await device.api.signIn('DEMO-ONE');
    expect(cost(counter.snapshot(), before)).toEqual({ reads: ACTION_BUDGETS.signIn.reads, rulesReads: 0, writes: ACTION_BUDGETS.signIn.writes });
    expect(team.assignedUids).toHaveLength(1);
  });

  it('costs 4 reads and 1 write with transport warm-up and a fresh schedule', async () => {
    const counter = new ReadCounter();
    const device = newDevice(counter);
    await device.api.prepareSignIn();
    const team = await device.api.signIn('DEMO-ONE');
    await device.api.loadSnapshot(team);
    expect(counter.snapshot()).toMatchObject({ reads: ACTION_BUDGETS.loginInApp.reads, rulesReads: 0, writes: ACTION_BUDGETS.loginInApp.writes });
    expect(counter.snapshot().byLabel).toEqual({ 'login-warmup': 1, claim: 1, join: 1, team: 1, config: 1 });
  });

  it('costs nothing for a key that is badly shaped', async () => {
    const counter = new ReadCounter();
    await expect(newDevice(counter).api.signIn('bad key!')).rejects.toThrow();
    expect(counter.snapshot().billableReads).toBe(0);
  });
});

describe('refreshing the page', () => {
  it('costs 2 reads before Puzzle 1 is solved: the team and the schedule', async () => {
    const counter = new ReadCounter();
    const device = newDevice(counter);
    await device.api.signIn('DEMO-ONE');
    const before = counter.snapshot();
    const team = await device.api.restore();
    await device.api.loadSnapshot(team!);
    expect(cost(counter.snapshot(), before)).toEqual({ reads: ACTION_BUDGETS.refreshEarly.reads, rulesReads: 0, writes: 0 });
  });

  it('costs 3 reads once the team has solved its origin: it also needs the shared journey', async () => {
    const counter = new ReadCounter();
    const device = newDevice(counter);
    const signedIn = await device.api.signIn('DEMO-ONE');
    await solveUpTo(device, signedIn, 4);
    const before = counter.snapshot();
    const team = await device.api.restore();
    const { shared } = await device.api.loadSnapshot(team!);
    expect(cost(counter.snapshot(), before)).toEqual({ reads: ACTION_BUDGETS.refreshLater.reads, rulesReads: 0, writes: 0 });
    expect(shared.junction.complete).toBe(true);
  });

  it('costs 1 read to load only the shared journey after Puzzle 1', async () => {
    const counter = new ReadCounter();
    const device = newDevice(counter);
    await device.api.signIn('DEMO-ONE');
    const before = counter.snapshot();
    await device.api.loadShared();
    expect(cost(counter.snapshot(), before)).toEqual({ reads: ACTION_BUDGETS.loadShared.reads, rulesReads: 0, writes: 0 });
  });
});

describe('solving a step', () => {
  it.each(STEP_ORDER.map((step, index) => [step, index] as const))('%s costs what the budget says: one write and its rule reads, no direct reads', async (step, index) => {
    const counter = new ReadCounter();
    const device = newDevice(counter);
    const signedIn = await device.api.signIn('DEMO-ONE');
    const team = await solveUpTo(device, signedIn, index);
    const before = counter.snapshot();
    const result = await device.api.submit(team, step, answerFor(step), 0);
    expect(result.ok).toBe(true);
    expect(cost(counter.snapshot(), before)).toEqual(solveBudget(step));
    expect(counter.snapshot().byLabel[`solve:${step}`]).toBeGreaterThanOrEqual(1 + ruleReadsForStep(step));
  });

  it('reads nothing back: the team is updated in the app from the answer it sent', async () => {
    const counter = new ReadCounter();
    const device = newDevice(counter);
    const signedIn = await device.api.signIn('DEMO-ONE');
    const before = counter.snapshot();
    await device.api.submit(signedIn, 'prologue', answerFor('prologue'), 0);
    expect(counter.snapshot().reads - before.reads).toBe(0);
  });

  it('is charged the worst case for a wrong guess, and still reads nothing directly', async () => {
    const counter = new ReadCounter();
    const device = newDevice(counter);
    const team = await device.api.signIn('DEMO-ONE');
    const before = counter.snapshot();
    const result = await device.api.submit(team, 'prologue', compactAnswer('Easter'), 0);
    expect(result).toEqual({ ok: false, reason: 'rejected' });
    expect(cost(counter.snapshot(), before)).toEqual({ reads: 0, rulesReads: ruleReadsForStep('prologue'), writes: 1 });
  });

  it('costs nothing for a step that is not the current one', async () => {
    const counter = new ReadCounter();
    const device = newDevice(counter);
    const team = await device.api.signIn('DEMO-ONE');
    const before = counter.snapshot();
    expect(await device.api.submit(team, 'origin', answerFor('origin'), 0)).toEqual({ ok: false, reason: 'not-current' });
    expect(counter.snapshot()).toEqual(before);
  });
});

describe('taking a hint', () => {
  it('costs one write and no reads of any kind', async () => {
    const counter = new ReadCounter();
    const device = newDevice(counter);
    const signedIn = await device.api.signIn('DEMO-ONE');
    const before = counter.snapshot();
    const result = await device.api.takeHint(signedIn, 'prologue');
    expect(result.ok).toBe(true);
    expect(cost(counter.snapshot(), before)).toEqual(ACTION_BUDGETS.hint);
    expect(counter.snapshot().byLabel['hint:prologue']).toBeGreaterThanOrEqual(1);
  });

  it('refuses a fourth hint on the same step without even writing, since the limit is already known locally', async () => {
    const counter = new ReadCounter();
    const device = newDevice(counter);
    let team = await device.api.signIn('DEMO-ONE');
    for (let count = 0; count < 3; count += 1) {
      const result = await device.api.takeHint(team, 'prologue');
      expect(result.ok).toBe(true);
      if (result.ok) team = result.team;
    }
    const before = counter.snapshot();
    const refused = await device.api.takeHint(team, 'prologue');
    expect(refused).toEqual({ ok: false, reason: 'rejected' });
    expect(cost(counter.snapshot(), before)).toEqual({ reads: 0, rulesReads: 0, writes: 0 });
  });

  it('refuses a hint for a step the team has already moved past', async () => {
    const counter = new ReadCounter();
    const device = newDevice(counter);
    const signedIn = await device.api.signIn('DEMO-ONE');
    const team = await solveUpTo(device, signedIn, 1);
    const before = counter.snapshot();
    expect(await device.api.takeHint(team, 'prologue')).toEqual({ ok: false, reason: 'not-current' });
    expect(counter.snapshot()).toEqual(before);
  });
});

describe('a whole team', () => {
  it('completes every step within its share of the budget', async () => {
    const counter = new ReadCounter();
    const device = newDevice(counter);
    const signedIn = await device.api.signIn('DEMO-ONE');
    const finished = await solveUpTo(device, signedIn, STEP_ORDER.length);
    expect(finished.solved).toEqual(STEP_ORDER);

    const total = counter.snapshot();
    expect(total.rulesReads).toBe(ruleReadsForFullRun());
    expect(total.writes).toBe(1 + STEP_ORDER.length); // joining the device, then one write per step
    expect(total.reads).toBe(ACTION_BUDGETS.signIn.reads);
    // A team's own share of the 15,000-read event budget, with the shared journey and a refresh at each end.
    const withExtras = total.billableReads + ACTION_BUDGETS.loadShared.reads + 2 * ACTION_BUDGETS.refreshLater.reads;
    expect(withExtras).toBeLessThan(40);
  });
});

describe('recording a Network contribution', () => {
  it('uses one write and two rule reads, with completion derived from the contributor list', async () => {
    await seedFullGame([]);
    await writeAsOrganizer('organizer/assignment', { ghostTeamId: 'someone-else' });
    const counter = new ReadCounter();
    const device = newDevice(counter);
    const signedIn = await device.api.signIn('DEMO-ONE');
    const networkReady = await solveUpTo(device, signedIn, STEP_ORDER.indexOf('network') + 1);
    const before = counter.snapshot();

    await device.api.completeNetwork(networkReady);
    expect(cost(counter.snapshot(), before)).toEqual({ reads: 0, rulesReads: 2, writes: 1 });
    const shared = await device.api.loadShared();
    expect(shared.network.contributors).toEqual([TEAM_A]);
    expect(shared.network.complete).toBe(false);
  });
});

describe('live updates and queries', () => {
  async function waitFor(condition: () => boolean, what: string) {
    for (let attempt = 0; attempt < 200; attempt += 1) {
      if (condition()) return;
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    throw new Error(`Timed out waiting for ${what}`);
  }

  it('counts the first delivery and each update from the server as one read each', async () => {
    const counter = new ReadCounter();
    const device = newDevice(counter);
    await device.api.signIn('DEMO-ONE');
    counter.reset();
    let received = 0;
    const stop = countedOnSnapshot(doc(device.services.db, 'journey/shared'), 'junction', () => void (received += 1), undefined, counter);
    await waitFor(() => received >= 1, 'the first delivery');
    for (let update = 1; update <= 3; update += 1) {
      await writeAsOrganizer('journey/shared', { 'junction.updates': update });
      await waitFor(() => received >= 1 + update, `update ${update}`);
    }
    stop();
    expect(received).toBe(4);
    expect(counter.snapshot()).toMatchObject({ listenEvents: 4, billableReads: 4, reads: 0 });
    expect(counter.snapshot().byLabel).toEqual({ junction: 4 });
  });

  it('counts a query as one read per document it returns, and at least one', async () => {
    const counter = new ReadCounter();
    const db = organizerDb();
    const teams = await countedGetDocs(collection(db, 'teamState'), 'teams', counter);
    expect(teams.size).toBe(1);
    expect(counter.snapshot().reads).toBe(1);
    const none = await countedGetDocs(collection(db, 'organizer'), 'private', counter);
    expect(none.size).toBe(0);
    expect(counter.snapshot().reads).toBe(2); // an empty result still costs one read
  });
});
