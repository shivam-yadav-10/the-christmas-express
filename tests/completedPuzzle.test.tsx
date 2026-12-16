import { describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppRoutes } from '../src/App';
import { createMemorySession } from '../src/firebase/session';
import { emptySharedState } from '../src/game/model';
import { STEP_ORDER } from '../src/game/steps';
import { createFakeApi, makeTeam } from './fakeTeamApi';
import { renderWithProviders, settleRouteImports } from './render';

describe('completed puzzle revisits', () => {
  it('returns to Home with the journey map unfolded without changing progress', async () => {
    const team = makeTeam({ solved: ['prologue'] });
    const api = createFakeApi({ keys: { DEMO: team }, signedInAs: team.teamId });
    renderWithProviders(<AppRoutes />, { route: '/prologue', motion: 'reduce', api, session: createMemorySession(team.teamId) });
    const link = await screen.findByRole('link', { name: 'Return to your journey map' });
    expect(link).toHaveAttribute('href', '/home?map=open');
    await userEvent.click(link);
    await settleRouteImports();
    expect(await screen.findByRole('dialog', { name: 'The midnight railway.' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /fold map/i }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByRole('button', { name: /unfold your journey/i })).toHaveFocus();
    expect(api.teams.get(team.teamId)?.solved).toEqual(['prologue']);
    expect(api.calls).toEqual(['restore', 'loadSnapshot']);
  });

  function revisit(route: string, motion: 'reduce' | 'full' = 'reduce') {
    const team = makeTeam({ solved: [...STEP_ORDER] });
    const shared = emptySharedState();
    shared.junction.complete = true;
    shared.ghost = { revealed: true, ready: true, teamId: 'other-team', reversed: true };
    const api = createFakeApi({ keys: { DEMO: team }, signedInAs: team.teamId, shared });
    renderWithProviders(<AppRoutes />, { route, motion, api, session: createMemorySession(team.teamId) });
    return api;
  }

  it.each([
    ['/prologue', 'The Boarding Call'],
    ['/envelope', 'Find Your Ticket'],
    ['/origin', 'The Five Departures'],
    ['/junction', 'The Junction'],
    ['/train/manifest', 'The Vanishing Destination'],
    ['/train/bombay', 'The Bombay Diversion'],
    ['/train/luggage', 'The Missing Coach'],
    ['/ghost-station', 'The Ghost Station'],
    ['/network', 'The Great Indian Railway Network'],
    ['/last-ticket', 'The Last Ticket'],
  ])('shows completion instead of an empty puzzle at %s', async (route, title) => {
    const team = makeTeam({ solved: [...STEP_ORDER] });
    const shared = emptySharedState();
    shared.junction.complete = true;
    shared.ghost = { revealed: true, ready: true, teamId: 'other-team', reversed: true };
    shared.network.complete = true;
    const api = createFakeApi({ keys: { DEMO: team }, signedInAs: team.teamId, shared });
    renderWithProviders(<AppRoutes />, { route, motion: 'reduce', api, session: createMemorySession(team.teamId) });
    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Completed');
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /hint|check|verify|submit/i })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'See your arrival' })).toHaveAttribute('href', '/finale');
    expect(api.calls.some((call) => call.startsWith('submit:'))).toBe(false);
  });

  it('lets a returning team leave its completed boarding puzzle for the current objective', async () => {
    const team = makeTeam({ solved: ['prologue'] });
    const api = createFakeApi({ keys: { DEMO: team }, signedInAs: team.teamId });
    renderWithProviders(<AppRoutes />, { route: '/prologue', motion: 'reduce', api, session: createMemorySession(team.teamId) });
    await screen.findByText('Completed');
    await userEvent.click(screen.getByRole('link', { name: 'Continue journey' }));
    expect(await screen.findByRole('heading', { name: 'Find Your Ticket' })).toBeInTheDocument();
    expect(screen.getByLabelText('Deciphered location')).toBeInTheDocument();
  });

  it('replays the boarding trailer and returns focus without updating progress', async () => {
    const api = revisit('/prologue');
    const replay = await screen.findByRole('button', { name: 'Replay the boarding trailer' });
    await userEvent.click(replay);
    await settleRouteImports();
    expect(await screen.findByRole('dialog', { name: 'The Boarding Call trailer' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Skip trailer' }));
    await waitFor(() => expect(replay).toHaveFocus());
    expect(api.calls.some((call) => call.startsWith('submit:'))).toBe(false);
  });

  it('replays the departure and returns to the completed origin', async () => {
    const api = revisit('/origin');
    const replay = await screen.findByRole('button', { name: 'Replay the departure journey' });
    await userEvent.click(replay);
    await settleRouteImports();
    expect(screen.getByRole('dialog', { name: 'Departure journey replay' })).toBeInTheDocument();
    await userEvent.click(await screen.findByRole('button', { name: 'Arrive at the Junction' }));
    await waitFor(() => expect(replay).toHaveFocus());
    expect(screen.getByRole('heading', { name: 'The Five Departures' })).toBeInTheDocument();
    expect(api.calls.some((call) => call.startsWith('submit:'))).toBe(false);
  });

  it('replays the Ghost Station arrival and closes with Escape', async () => {
    const api = revisit('/ghost-station', 'full');
    const replay = await screen.findByRole('button', { name: 'Replay the Ghost Station arrival' });
    await userEvent.click(replay);
    await settleRouteImports();
    expect(await screen.findByRole('region', { name: 'Ghost Station arrival film' })).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => expect(replay).toHaveFocus());
    expect(api.calls.some((call) => call.startsWith('submit:'))).toBe(false);
  });

  it('provides a still summary instead of the Ghost Station film for reduced motion', async () => {
    revisit('/ghost-station');
    const replay = await screen.findByRole('button', { name: 'Replay the Ghost Station arrival' });
    await userEvent.click(replay);
    expect(screen.getByText(/replaced by this summary because reduced motion is enabled/i)).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Ghost Station arrival film' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Close replay' }));
    expect(replay).toHaveFocus();
  });

  it('does not offer a trailer on a puzzle without one', async () => {
    revisit('/train/luggage');
    await screen.findByText('Completed');
    expect(screen.queryByRole('button', { name: /replay/i })).not.toBeInTheDocument();
  });

  it('plays the finished-puzzle background and pauses it while replaying a trailer', async () => {
    revisit('/ghost-station', 'full');
    const replay = await screen.findByRole('button', { name: 'Replay the Ghost Station arrival' });
    const videos = document.querySelectorAll<HTMLVideoElement>('.completed-puzzle-backdrop video');
    expect(videos).toHaveLength(2);
    for (const video of videos) {
      expect(video.src).toContain('puzzle-finished-background.mp4');
      expect(video.muted).toBe(true);
      expect(video.playsInline).toBe(true);
    }
    await userEvent.click(replay);
    expect(document.querySelector('.completed-puzzle-backdrop video')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Close replay' }));
    expect(document.querySelectorAll('.completed-puzzle-backdrop video')).toHaveLength(2);
  });

  it('uses the still background for reduced motion', async () => {
    revisit('/train/luggage');
    await screen.findByText('Completed');
    expect(document.querySelector('.completed-puzzle-backdrop video')).toBeNull();
    expect(screen.getByTestId('last-platform-backdrop')).toBeInTheDocument();
  });

  it('reports playback failures and falls back to still artwork', async () => {
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      revisit('/train/luggage', 'full');
      await screen.findByText('Completed');
      const video = document.querySelector<HTMLVideoElement>('.completed-puzzle-backdrop video');
      expect(video).not.toBeNull();
      fireEvent.error(video!);
      expect(screen.getByText('The background video is unavailable. Showing the still artwork.')).toBeInTheDocument();
      expect(document.querySelector('.completed-puzzle-backdrop video')).toBeNull();
      expect(screen.getByTestId('last-platform-backdrop')).toBeInTheDocument();
    } finally {
      warning.mockRestore();
    }
  });
});
