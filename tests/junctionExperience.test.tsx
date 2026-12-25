import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { AppRoutes } from '../src/App';
import { createMemorySession } from '../src/firebase/session';
import { junctionAnswer } from '../src/game/answers';
import { DEPARTURE_LETTERS } from '../src/game/departureDispatch';
import type { OriginId } from '../src/game/origins';
import { createFakeApi, makeTeam, openConfig } from './fakeTeamApi';
import { renderWithProviders } from './render';

async function openJunction(origin: OriginId = 'hyderabad') {
  const team = makeTeam({ origin, solved: ['prologue', 'envelope', 'ticket', 'origin'] });
  const api = createFakeApi({
    keys: { 'DEMO-ONE': team },
    signedInAs: team.teamId,
    config: openConfig(),
    junctionAnswer: junctionAnswer('4', '21:15', 'east', 'green', 'x-7', 'enter'),
  });
  renderWithProviders(<AppRoutes />, { route: '/junction', motion: 'reduce', api, session: createMemorySession(team.teamId) });
  await userEvent.click(await screen.findByRole('button', { name: 'Go to the Junction console' }));
  return api;
}

describe('the Junction dispatches', () => {
  it.each([
    ['hyderabad', 'E'], ['mumbai', 'N'], ['kolkata', 'E'], ['jaipur', 'R'], ['goa', 'T'],
  ] as const)('shows the %s passenger their own reusable ticket stamp', async (origin, letter) => {
    await openJunction(origin);
    expect(DEPARTURE_LETTERS[origin]).toBe(letter);
    expect(within(screen.getByLabelText('Passenger dispatches')).getAllByText(letter, { selector: 'strong' }).length).toBeGreaterThan(0);
  });

  it('offers a deductive backup for the absent Jaipur team without exposing the completed order', async () => {
    await openJunction();
    expect(screen.getByText(/spare telegram/i)).toBeInTheDocument();
    expect(screen.getByText(/red means stop/i)).toBeInTheDocument();
    for (const placeholder of ['4', '21:15', 'EAST', 'GREEN', 'X-7', 'E N T E R']) {
      expect(screen.queryByPlaceholderText(placeholder)).not.toBeInTheDocument();
    }
  });

  it('keeps instrument changes local and never accepts another team’s clearance', async () => {
    const api = await openJunction();
    const calls = [...api.calls];
    await userEvent.click(screen.getByRole('button', { name: 'Increase Departure hour' }));
    await userEvent.click(screen.getByRole('button', { name: 'North' }));
    expect(api.calls).toEqual(calls);
    api.shared.junction.complete = true;
    await userEvent.click(screen.getByRole('button', { name: 'Refresh your team clearance' }));
    expect(screen.queryByRole('button', { name: 'Board the Express' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Submit to the signal box' })).toBeEnabled();
  });

  it('rejects an incorrect order and accepts the assembled five dispatches', async () => {
    const api = await openJunction();
    const user = userEvent.setup();
    fireEvent.change(screen.getByRole('slider', { name: 'Set platform' }), { target: { value: '4' } });
    screen.getByRole('spinbutton', { name: 'Departure hour' }).focus();
    await user.keyboard('{End}{ArrowDown}{ArrowDown}');
    screen.getByRole('spinbutton', { name: 'Departure minute' }).focus();
    await user.keyboard('{ArrowUp>15/}');
    await user.click(screen.getByRole('button', { name: 'East' }));
    await user.click(screen.getByRole('button', { name: 'Yellow' }));
    screen.getByRole('spinbutton', { name: 'Coach letter' }).focus();
    await user.keyboard('{End}{ArrowDown}{ArrowDown}');
    screen.getByRole('spinbutton', { name: 'Coach number' }).focus();
    await user.keyboard('{End}{ArrowDown}{ArrowDown}');
    for (const [index, city] of ['Kolkata', 'Mumbai', 'Goa', 'Hyderabad', 'Jaipur'].entries()) {
      await user.type(screen.getByRole('textbox', { name: `${city} ticket stamp` }), 'enter'[index]);
    }
    await user.click(screen.getByRole('button', { name: 'Submit to the signal box' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('AUTHORIZATION INCOMPLETE');
    expect(api.shared.junction.complete).toBe(false);
    await user.click(screen.getByRole('button', { name: 'Green' }));
    const sharedReads = api.calls.filter(call => call === 'loadShared').length;
    await user.click(screen.getByRole('button', { name: 'Submit to the signal box' }));
    await waitFor(() => expect(api.teams.get('team-a')?.junctionComplete).toBe(true));
    expect(api.shared.junction.complete).toBe(false);
    expect(api.calls.filter(call => call === 'loadShared')).toHaveLength(sharedReads);
    expect(await screen.findByRole('button', { name: 'Board the Express' })).toBeEnabled();
    await user.click(screen.getByRole('button', { name: 'Board the Express' }));
    expect(await screen.findByRole('link', { name: 'Continue to The Vanishing Destination' })).toHaveAttribute('href', '/train/manifest');
    expect(document.querySelector('.midnight-art')).toHaveAttribute('data-weather', 'rain');
  });
});
