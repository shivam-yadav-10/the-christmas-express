import { act, fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../src/App';
import { createMemorySession } from '../src/firebase/session';
import { emptySharedState } from '../src/game/model';
import { STEP_ORDER } from '../src/game/steps';
import { EVIDENCE_CLAIMS, VERDICT_FIELDS } from '../testing materials/override-case';
import { serializeOverrideVerdict } from '../src/game/overrideVerdict';
import { createFakeApi, makeTeam } from './fakeTeamApi';
import { renderWithProviders } from './render';

function openArchive(ghostTeamId: string, ready: boolean, motion: 'full' | 'reduce' = 'reduce', trailerSeen = true) {
  const team = makeTeam({ solved: [...STEP_ORDER.slice(0, 8)] });
  if (trailerSeen) sessionStorage.setItem(`christmas-express.override-trailer.v1:${team.teamId}`, 'seen');
  else sessionStorage.removeItem(`christmas-express.override-trailer.v1:${team.teamId}`);
  const shared = emptySharedState();
  shared.ghost = { revealed: true, ready, teamId: ghostTeamId, reversed: false };
  const evidence = Object.fromEntries(EVIDENCE_CLAIMS.map((claim) => [claim.id, { chapter: claim.expected, page: String(claim.pages[0]) }]));
  const findings = Object.fromEntries(VERDICT_FIELDS.map((field) => [field.id, field.options[0]]));
  const reversalAnswer = serializeOverrideVerdict({
    killer: findings.killer, framed: findings.framed, motive: findings.motive, access: findings.access,
    evidence: evidence as Parameters<typeof serializeOverrideVerdict>[0]['evidence'],
  });
  if (!reversalAnswer) throw new Error('Invalid test verdict.');
  const api = createFakeApi({ keys: { TEAM: team }, signedInAs: team.teamId, shared, reversalAnswer });
  renderWithProviders(<AppRoutes />, { route: '/override', motion, api, session: createMemorySession(team.teamId) });
  return api;
}

describe('live case archive', () => {
  it('opens with a four-clip film once per session, captioned as each clip plays, and skippable', async () => {
    await act(async () => { openArchive('team-a', true, 'full', false); });
    await act(async () => { await vi.dynamicImportSettled(); });
    const film = await screen.findByRole('region', { name: 'Case Archive opening' });
    const clips = film.querySelectorAll('video');
    expect(clips).toHaveLength(4);
    expect(film.querySelector('.ov-trailer-bars')).not.toBeInTheDocument();
    expect(clips[0].src).toContain('override-trailer-01.mp4');
    expect(clips[1].src).toContain('override-trailer-02.mp4');
    expect(clips[2]).not.toHaveAttribute('src');
    expect(clips[3]).not.toHaveAttribute('src');
    expect(film.querySelector('.ov-trailer-film')).toHaveAttribute('data-ready', 'false');
    fireEvent.playing(clips[0]);
    expect(film.querySelector('.ov-trailer-film')).toHaveAttribute('data-ready', 'true');
    expect(film.querySelector('.ov-trailer-film [data-art]')).toBeNull();
    expect(film).toHaveTextContent('Christmas Eve, 1997');
    fireEvent.ended(clips[0]);
    expect(clips[2].src).toContain('override-trailer-03.mp4');
    expect(clips[0]).toHaveAttribute('src');
    fireEvent.playing(clips[1]);
    expect(clips[0]).not.toHaveAttribute('src');
    expect(film).toHaveTextContent('A passenger died before midnight.');
    expect(screen.queryByText('Storybook archive')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Skip/ }));
    expect(await screen.findByText('Storybook archive', {}, { timeout: 2000 })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Case Archive opening' })).not.toBeInTheDocument();
    expect(sessionStorage.getItem('christmas-express.override-trailer.v1:team-a')).toBe('seen');
  });

  it('plays the decorative background video in the archive and keeps it across workspace views', async () => {
    openArchive('team-a', true, 'full');
    await screen.findByText('Storybook archive');
    const backdrop = document.querySelector('.ov-backdrop')!;
    const videos = backdrop.querySelectorAll('video');
    expect(videos).toHaveLength(2);
    expect(videos[0].src).toContain('override-background.mp4');
    expect(videos[0].muted).toBe(true);
    expect(backdrop).toHaveAttribute('aria-hidden', 'true');
    await userEvent.click(screen.getByRole('button', { name: 'Corrected verdict' }));
    expect(backdrop.querySelector('video')).toBe(videos[0]);
  });

  it('shows still art rather than video when reduced motion is enabled', async () => {
    openArchive('team-a', true);
    await screen.findByText('Storybook archive');
    expect(document.querySelector('.ov-backdrop video')).not.toBeInTheDocument();
    expect(document.querySelector('.ov-backdrop [data-art="ghost-station"]')).toBeInTheDocument();
  });

  it('falls back to still art and reports a video failure', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      openArchive('another-team', true, 'full');
      await screen.findByRole('heading', { name: 'The Ghost team needs you.' });
      fireEvent.error(document.querySelector('.ov-backdrop video')!);
      expect(document.querySelector('.ov-backdrop video')).not.toBeInTheDocument();
      expect(document.querySelector('.ov-backdrop [data-art="ghost-station"]')).toBeInTheDocument();
      expect(screen.getByRole('status')).toHaveTextContent('Showing the still artwork');
    } finally {
      warn.mockRestore();
    }
  });

  it('waits until the Ghost team has completed the station', async () => {
    openArchive('another-team', false);
    expect(await screen.findByRole('heading', { name: 'Waiting for the archive.' })).toBeInTheDocument();
    expect(screen.queryByText('The 1998 conviction')).not.toBeInTheDocument();
  });

  it('shows other teams the help request rather than the case', async () => {
    openArchive('another-team', true);
    expect(await screen.findByRole('heading', { name: 'The Ghost team needs you.' })).toBeInTheDocument();
    expect(screen.queryByText('The 1998 conviction')).not.toBeInTheDocument();
  });

  it('pairs each chapter and page and clears its page when the chapter changes', async () => {
    openArchive('team-a', true);
    const user = userEvent.setup();
    await screen.findByText('Storybook archive');
    await user.click(screen.getByRole('button', { name: 'Corrected verdict' }));
    const claim = EVIDENCE_CLAIMS[0];
    const chapter = screen.getByLabelText(claim.label, { exact: true });
    const page = screen.getByLabelText(`Page for ${claim.label}`);
    expect(chapter.closest('.ov-reference-row')).toBe(page.closest('.ov-reference-row'));
    expect(page).toBeDisabled();
    await user.selectOptions(chapter, claim.expected);
    await user.selectOptions(page, String(claim.pages[0]));
    await user.selectOptions(chapter, '');
    expect(page).toBeDisabled();
    expect(page).toHaveValue('');
  });

  it('accepts a supported verdict and opens the Last Ticket without the relay', async () => {
    const api = openArchive('team-a', true);
    const user = userEvent.setup();
    await screen.findByText('Storybook archive');
    await user.click(screen.getByRole('button', { name: 'Corrected verdict' }));
    for (const field of VERDICT_FIELDS) await user.selectOptions(screen.getByLabelText(field.label), field.options[0]);
    for (const claim of EVIDENCE_CLAIMS) {
      await user.selectOptions(screen.getByLabelText(claim.label, { exact: true }), claim.expected);
      await user.selectOptions(screen.getByLabelText(`Page for ${claim.label}`), String(claim.pages[0]));
    }
    await user.click(screen.getByRole('button', { name: 'Transmit corrected verdict' }));
    expect(await screen.findByRole('heading', { name: 'The line has been released.' })).toBeInTheDocument();
    expect(screen.getByText('Corrected verdict accepted')).toBeInTheDocument();
    expect(screen.getByText('The containment order has been revoked. Somewhere down the line, the Guard lowers his lantern. Your final challenge is ready.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Continue to the Last Ticket' }));
    expect(await screen.findByRole('heading', { name: 'The Last Ticket' })).toBeInTheDocument();
    expect(api.calls).not.toContain('complete-network');
  });
});
