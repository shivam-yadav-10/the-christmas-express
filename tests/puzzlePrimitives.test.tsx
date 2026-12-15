import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemorySession } from '../src/firebase/session';
import { useGame } from '../src/game/gameContext';
import { MAX_STEP_HINTS, MAX_TEAM_HINTS } from '../src/game/model';
import { HintSection } from '../src/components/puzzle/HintSection';
import { PuzzleShell } from '../src/components/puzzle/PuzzleShell';
import { AnswerForm } from '../src/components/puzzle/AnswerForm';
import { createFakeApi, makeTeam, openConfig } from './fakeTeamApi';
import { renderWithProviders } from './render';

const KEY = 'DEMO-ONE';

function signedIn(overrides: Partial<ReturnType<typeof makeTeam>> = {}) {
  const team = makeTeam({ solved: ['prologue'], ...overrides });
  const api = createFakeApi({ keys: { [KEY]: team }, signedInAs: team.teamId, config: openConfig(), answers: { prologue: 'christmas' } });
  return { api, session: createMemorySession(team.teamId) };
}

/** A sample puzzle screen that never navigates, so the hint UI can be exercised in isolation. */
function SamplePuzzle() {
  return (
    <PuzzleShell kicker="Sample" title="Sample Puzzle" summary="A test fixture, not a real step." action={<HintSection step="prologue" />} />
  );
}

describe('PuzzleShell', () => {
  it('renders the kicker, title and summary beside the visual and action columns', () => {
    renderWithProviders(
      <PuzzleShell kicker="Stop 1" title="A Puzzle" summary="Setting the scene." visual={<p>Board</p>} action={<p>Answer area</p>} />,
      { motion: 'reduce' },
    );
    expect(screen.getByRole('heading', { level: 1, name: 'A Puzzle' })).toBeInTheDocument();
    expect(screen.getByText('Stop 1')).toBeInTheDocument();
    expect(screen.getByText('Setting the scene.')).toBeInTheDocument();
    expect(screen.getByText('Board')).toBeInTheDocument();
    expect(screen.getByText('Answer area')).toBeInTheDocument();
  });

  it('renders without a visual when a puzzle has none', () => {
    renderWithProviders(<PuzzleShell title="A Puzzle" action={<p>Answer area</p>} />, { motion: 'reduce' });
    expect(screen.getByText('Answer area')).toBeInTheDocument();
  });
});

describe('AnswerForm', () => {
  it('submits the normalized answer and lets a correct one move the team on', async () => {
    const { api, session } = signedIn({ solved: [] });
    function Probe() {
      const game = useGame();
      return <p>Solved: {game.team?.solved.join(',') ?? 'none'}</p>;
    }
    renderWithProviders(
      <>
        <AnswerForm step="prologue" label="Decoded word" rejectedMessage="Not quite." />
        <Probe />
      </>,
      { motion: 'reduce', api, session },
    );
    await userEvent.type(screen.getByLabelText('Decoded word'), 'christmas');
    await userEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(await screen.findByText('Solved: prologue')).toBeInTheDocument();
  });

  it('shows the rejected message for a wrong answer, without moving the team on', async () => {
    const { api, session } = signedIn({ solved: [] });
    renderWithProviders(<AnswerForm step="prologue" label="Decoded word" rejectedMessage="Not quite, try again." />, { motion: 'reduce', api, session });
    await userEvent.type(screen.getByLabelText('Decoded word'), 'wrong answer');
    await userEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Not quite, try again.');
  });
});

describe('HintSection', () => {
  it('renders nothing for a step with no hint text', () => {
    renderWithProviders(<HintSection step="ticket" />, { motion: 'reduce', ...signedIn() });
    expect(screen.queryByText('Hints')).toBeNull();
  });

  it('reveals a hint and shows it as already used after a refresh', async () => {
    const { api, session } = signedIn({ solved: [], hints: { total: 0, byStep: {} } });
    renderWithProviders(<SamplePuzzle />, { motion: 'reduce', api, session });
    const button = await screen.findByRole('button', { name: /use a hint \(0\/3 used here\)/i });

    await userEvent.click(button);
    expect(await screen.findByText(/running fast, the same way the station clock is/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /use a hint \(1\/3 used here\)/i })).toBeInTheDocument();
  });

  it('stops offering hints once the per-step limit is reached', async () => {
    const { api, session } = signedIn({ solved: [], hints: { total: MAX_STEP_HINTS, byStep: { prologue: MAX_STEP_HINTS } } });
    renderWithProviders(<SamplePuzzle />, { motion: 'reduce', api, session });
    // All of this step's hints are shown, and the button explains there are no more for this step.
    expect(await screen.findByRole('button', { name: 'No more hints for this step' })).toBeDisabled();
    expect(screen.getAllByRole('listitem')).toHaveLength(MAX_STEP_HINTS);
  });

  it('stops offering hints once the whole-team limit is reached, even on a fresh step', async () => {
    const { api, session } = signedIn({ solved: [], hints: { total: MAX_TEAM_HINTS, byStep: {} } });
    renderWithProviders(<SamplePuzzle />, { motion: 'reduce', api, session });
    expect(await screen.findByRole('button', { name: 'No hints left for this team' })).toBeDisabled();
  });
});
