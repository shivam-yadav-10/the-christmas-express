import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, waitFor } from '@testing-library/react';
import { createMemorySession } from '../src/firebase/session';
import { useGame, type GameApi } from '../src/game/gameContext';
import { compactAnswer } from '../src/game/answers';
import { STEP_ORDER, type StepId } from '../src/game/steps';
import { emptySharedState } from '../src/game/model';
import { createFakeApi, makeTeam } from './fakeTeamApi';
import { renderWithProviders } from './render';

const KEY = 'DEMO-ONE';

afterEach(() => vi.restoreAllMocks());

/** Renders the provider and hands back the game API as it changes. */
async function startGame(options: { solved?: number; answers?: Record<string, string>; shared?: ReturnType<typeof emptySharedState> } = {}) {
  const team = makeTeam({ solved: STEP_ORDER.slice(0, options.solved ?? 0) as StepId[] });
  const api = createFakeApi({ keys: { [KEY]: team }, answers: options.answers ?? { prologue: compactAnswer('Christmas'), origin: compactAnswer('Platform 4') }, shared: options.shared });
  const latest: { current: GameApi | null } = { current: null };
  function Probe() {
    latest.current = useGame();
    return null;
  }
  renderWithProviders(<Probe />, { api, session: createMemorySession(null) });
  await act(async () => latest.current!.signIn(KEY));
  api.calls.length = 0;
  return { api, game: () => latest.current! };
}

describe('submitting a step', () => {
  it('moves the team on and forgets earlier wrong guesses', async () => {
    const { api, game } = await startGame();
    let outcome = await act(async () => game().submit('prologue', compactAnswer('Christmas')));
    expect(outcome).toEqual({ ok: true });
    expect(game().team?.solved).toEqual(['prologue']);
    expect(api.calls).toEqual(['submit:prologue']);
  });

  it('holds back a second guess straight after a wrong one, with a longer wait each time', async () => {
    const clock = vi.spyOn(Date, 'now');
    let now = 1_000_000;
    clock.mockImplementation(() => now);
    const { game } = await startGame();

    expect(await act(async () => game().submit('prologue', 'easter'))).toEqual({ ok: false, reason: 'rejected', waitMs: 2000 });
    expect(await act(async () => game().submit('prologue', 'easter'))).toMatchObject({ ok: false, reason: 'wait' });
    expect(game().guessWaitMs('prologue')).toBeGreaterThan(0);

    now += 2000;
    expect(game().guessWaitMs('prologue')).toBe(0);
    expect(await act(async () => game().submit('prologue', 'easter'))).toEqual({ ok: false, reason: 'rejected', waitMs: 4000 });
    now += 4000;
    expect(await act(async () => game().submit('prologue', compactAnswer('Christmas')))).toEqual({ ok: true });
  });

  it('does not contact the database while a guess is being held back', async () => {
    const { api, game } = await startGame();
    await act(async () => game().submit('prologue', 'easter'));
    api.calls.length = 0;
    await act(async () => game().submit('prologue', 'easter again'));
    expect(api.calls).toEqual([]);
  });

  it('saves how many wrong guesses it took together with the solve', async () => {
    const clock = vi.spyOn(Date, 'now');
    let now = 5_000_000;
    clock.mockImplementation(() => now);
    const { game } = await startGame();
    await act(async () => game().submit('prologue', 'nope'));
    now += 2000;
    await act(async () => game().submit('prologue', 'nope again'));
    now += 4000;
    await act(async () => game().submit('prologue', compactAnswer('Christmas')));
    expect(game().team?.attempts).toEqual({ prologue: 2 });
  });

  it('keeps wrong guesses for one step from slowing the next step', async () => {
    const { game } = await startGame({ solved: 3, answers: { origin: compactAnswer('Platform 4') } });
    expect(game().guessWaitMs('origin')).toBe(0);
    await act(async () => game().submit('origin', 'wrong'));
    expect(game().guessWaitMs('origin')).toBeGreaterThan(0);
    expect(game().guessWaitMs('prologue')).toBe(0);
  });

  it('refuses a step that is not the current one without asking the database', async () => {
    const { api, game } = await startGame();
    expect(await act(async () => game().submit('origin', compactAnswer('Platform 4')))).toEqual({ ok: false, reason: 'not-current' });
    expect(api.calls).toEqual(['submit:origin']);
    expect(game().team?.solved).toEqual([]);
  });
});

describe('the shared journey', () => {
  it('is loaded by itself, one read, when Puzzle 1 is solved', async () => {
    const shared = emptySharedState();
    shared.junction.complete = true;
    const { api, game } = await startGame({ solved: 3, shared });
    expect(game().shared.junction.complete).toBe(false);
    await act(async () => game().submit('origin', compactAnswer('Platform 4')));
    expect(api.calls).toEqual(['submit:origin', 'verify-origin', 'loadShared']);
    expect(game().shared.junction.complete).toBe(true);
    expect(game().shared.origins.hyderabad.verified).toBe(true);
    // It does not read the schedule again.
    expect(api.calls).not.toContain('loadSnapshot');
  });

  it('is not loaded for any other step', async () => {
    const { api, game } = await startGame();
    await act(async () => game().submit('prologue', compactAnswer('Christmas')));
    expect(api.calls).toEqual(['submit:prologue']);
  });

  it('retries marking the origin verified on the next load, if it was missed earlier', async () => {
    const team = makeTeam({ solved: STEP_ORDER.slice(0, 4) as StepId[], origin: 'hyderabad' });
    const api = createFakeApi({ keys: { [KEY]: team }, signedInAs: team.teamId });
    expect(api.shared.origins.hyderabad.verified).toBe(false);
    const latest: { current: GameApi | null } = { current: null };
    function Probe() {
      latest.current = useGame();
      return null;
    }
    renderWithProviders(<Probe />, { api, session: createMemorySession(team.teamId) });
    await waitFor(() => expect(latest.current?.status).toBe('ready'));
    await waitFor(() => expect(api.shared.origins.hyderabad.verified).toBe(true));
    await waitFor(() => expect(latest.current!.shared.origins.hyderabad.verified).toBe(true));
  });
});

describe('rewards', () => {
  it('loads the reward for a step the team has solved, and nothing for one it has not', async () => {
    const team = makeTeam({ solved: STEP_ORDER.slice(0, 4) as StepId[] });
    const reward = { step: 'origin' as const, items: [{ label: 'Hidden word', value: 'BEGIN' }] };
    const api = createFakeApi({ keys: { [KEY]: team }, signedInAs: team.teamId, rewards: { origin: reward } });
    const latest: { current: GameApi | null } = { current: null };
    function Probe() {
      latest.current = useGame();
      return null;
    }
    renderWithProviders(<Probe />, { api, session: createMemorySession(team.teamId) });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(await latest.current!.loadReward('origin')).toEqual(reward);
    expect(await latest.current!.loadReward('vanishing')).toBeNull();
  });
});
