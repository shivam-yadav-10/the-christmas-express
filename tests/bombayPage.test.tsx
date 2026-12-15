import { screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { AppRoutes } from '../src/App';
import { createMemorySession } from '../src/firebase/session';
import { emptySharedState } from '../src/game/model';
import { createFakeApi, makeTeam, openConfig } from './fakeTeamApi';
import { renderWithProviders } from './render';

function renderBombay() {
  const team = makeTeam({ solved: ['prologue', 'envelope', 'ticket', 'origin', 'vanishing'] });
  sessionStorage.setItem(`christmas-express.bombay-switchboard.v2:${team.teamId}`, 'complete');
  const shared = emptySharedState();
  shared.junction.complete = true;
  const api = createFakeApi({ keys: { DEMO: team }, signedInAs: team.teamId, config: openConfig(), shared, answers: { bombay: 'mumbai' } });
  renderWithProviders(<AppRoutes />, { route: '/train/bombay', motion: 'reduce', api, session: createMemorySession(team.teamId) });
  return api;
}

describe('Bombay case file', () => {
  afterEach(() => sessionStorage.clear());
  it('presents the recovered evidence without highlighting the answer', async () => {
    renderBombay();
    expect(await screen.findByRole('heading', { name: 'The Bombay Diversion', level: 1 })).toBeInTheDocument();
    const archive = screen.getByRole('region', { name: 'The poster archive' });
    expect(within(archive).getAllByRole('article')).toHaveLength(4);
    for (const time of ['19:58', '20:12', '20:47', '21:30']) expect(within(archive).getByText(time)).toBeInTheDocument();
    expect(within(archive).getByText('IMPERIAL TRADING HOUSE')).toBeInTheDocument();
    expect(screen.getByLabelText('Hidden identifier')).toHaveAttribute('placeholder', 'Enter your answer');
    expect(screen.queryByText(/timestamped to match the route change exactly/i)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Use a hint/ })).toBeEnabled();
    await userEvent.click(screen.getByRole('button', { name: /Use a hint/ }));
    expect(await screen.findByText(/Try its loose corner/)).toBeInTheDocument();
  });

  it('rejects an incorrect identifier and proceeds after the accepted one', async () => {
    const api = renderBombay();
    await screen.findByRole('heading', { name: 'The Bombay Diversion', level: 1 });
    const input = screen.getByLabelText('Hidden identifier');
    await userEvent.type(input, 'incorrect');
    await userEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('That report was not accepted.');
    await userEvent.clear(input);
    const clock = vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 3000);
    try {
      await userEvent.type(input, 'MUMBAI');
      await userEvent.click(screen.getByRole('button', { name: 'Submit' }));
      expect(await screen.findByRole('heading', { name: 'The train jolts.', level: 1 })).toBeInTheDocument();
      expect(api.calls.filter((call) => call === 'submit:bombay')).toHaveLength(2);
    } finally {
      clock.mockRestore();
    }
  });
});
