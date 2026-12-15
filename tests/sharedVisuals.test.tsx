import { createRef } from 'react';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { JourneyHeader } from '../src/components/layout/JourneyHeader';
import { PageHeading } from '../src/components/PageHeading';
import { SceneBackdrop } from '../src/components/SceneBackdrop';
import { SettingsControls } from '../src/components/SettingsControls';
import { SplitFlapBoard } from '../src/components/SplitFlapBoard';
import { EmbeddedPuzzle } from '../src/components/puzzle/EmbeddedPuzzle';
import { createMemorySession } from '../src/firebase/session';
import { livePuzzleConfig, liveSrcdoc, withBackdrop } from '../src/game/finalPuzzles';
import { createFakeApi, makeTeam } from './fakeTeamApi';
import { renderWithProviders } from './render';

const DOCUMENT = '<html lang="en"><head><title>Puzzle</title></head><body><h1>Puzzle</h1><script>start();</script></body></html>';

describe('shared journey presentation', () => {
  it('keeps long split-flap rows in a keyboard-scrollable region instead of widening the page', () => {
    renderWithProviders(<SplitFlapBoard label="Destination display" rows={['FINAL DESTINATION UNKNOWN']} columns={24} />);
    const board = screen.getByRole('region', { name: 'Destination display' });
    expect(board).toHaveAttribute('tabindex', '0');
    expect(board).toHaveClass('max-w-full', 'overflow-x-auto');
    expect(board).toHaveTextContent('FINAL DESTINATION UNKNOWN');
  });

  it('uses the same brand and home navigation for puzzle headers', () => {
    renderWithProviders(<JourneyHeader />);
    expect(screen.getByRole('link', { name: 'Christmas Express home' })).toHaveAttribute('href', '/home');
    expect(screen.getByRole('navigation', { name: 'Journey navigation' })).toContainElement(
      screen.getByRole('link', { name: /Journey home/ }),
    );
  });

  it('lets home supply passenger controls without duplicating return navigation', () => {
    renderWithProviders(<JourneyHeader className="home-header"><nav aria-label="Passenger controls"><SettingsControls /></nav></JourneyHeader>);
    expect(screen.getByRole('navigation', { name: 'Passenger controls' })).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Journey navigation' })).not.toBeInTheDocument();
    expect(screen.getByRole('banner')).toHaveClass('home-header');
  });

  it('keeps heading semantics and cinematic focus targets', () => {
    const ref = createRef<HTMLHeadingElement>();
    renderWithProviders(<PageHeading kicker="Platform 0" headingRef={ref}>The Ghost Station</PageHeading>);
    expect(screen.getByText('Platform 0')).toHaveClass('journey-kicker');
    expect(ref.current).toBe(screen.getByRole('heading', { level: 1, name: 'The Ghost Station' }));
    expect(ref.current).toHaveAttribute('tabindex', '-1');
  });

  it('uses still artwork for reduced motion on custom scene backgrounds', () => {
    const { container } = renderWithProviders(<SceneBackdrop src="/arrival.mp4" artId="finale-gtci" />, { motion: 'reduce' });
    expect(container.querySelector('.scene-backdrop')).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('video')).toBeNull();
    expect(container.querySelector('[data-art="finale-gtci"]')).toBeInTheDocument();
  });

  it('announces scene playback failures outside the decorative hidden region', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const { container } = renderWithProviders(<SceneBackdrop src="/arrival.mp4" artId="finale-gtci" />, { motion: 'full' });
      fireEvent.error(container.querySelector('video')!);
      const status = screen.getByRole('status');
      expect(status).toHaveTextContent('Showing the still artwork');
      expect(status.closest('[aria-hidden="true"]')).toBeNull();
      expect(container.querySelector('video')).toBeNull();
    } finally { warn.mockRestore(); }
  });

  it('injects the shared fonts, controls and live-only chrome styling ahead of puzzle code', () => {
    const config = livePuzzleConfig('last-ticket', 'visual-team');
    const html = liveSrcdoc(DOCUMENT, config);
    expect(html).toContain('<html data-live-puzzle lang="en">');
    expect(html).toContain('data-journey-theme');
    expect(html).toContain('--journey-font-body');
    expect(html).toContain('.hint-card');
    expect(html).toContain('.masthead');
    expect(html).toContain('@font-face');
    expect(html.indexOf('data-journey-theme')).toBeLessThan(html.indexOf('window.__LIVE__='));
    expect(html).toContain('<script>start();</script>');
    expect(withBackdrop(html)).toContain('background:transparent');
  });

  it('rejects malformed puzzle documents rather than silently omitting the live theme', () => {
    const config = livePuzzleConfig('last-ticket', 'visual-team');
    expect(() => liveSrcdoc('<html></html>', config)).toThrow('no script');
    expect(() => liveSrcdoc('<html><script>start();</script></html>', config)).toThrow('no head');
  });

  it('updates embedded motion preferences without reloading puzzle progress', async () => {
    const team = makeTeam();
    const api = createFakeApi({ keys: { TEAM: team }, signedInAs: team.teamId });
    const loadDocument = vi.fn(async () => DOCUMENT);
    renderWithProviders(<><SettingsControls /><EmbeddedPuzzle step="last-ticket" title="The Last Ticket" loadDocument={loadDocument} /></>, {
      api, session: createMemorySession(team.teamId), motion: 'full',
    });
    const iframe = await screen.findByTitle('The Last Ticket') as HTMLIFrameElement;
    fireEvent.load(iframe);
    const before = iframe.srcdoc;
    const calls = loadDocument.mock.calls.length;
    expect(iframe.contentDocument?.documentElement).toHaveAttribute('data-motion', 'full');
    fireEvent.change(screen.getByLabelText('Animation preference'), { target: { value: 'reduce' } });
    await waitFor(() => expect(iframe.contentDocument?.documentElement).toHaveAttribute('data-motion', 'reduce'));
    expect(iframe.srcdoc).toBe(before);
    expect(loadDocument).toHaveBeenCalledTimes(calls);
  });
});
