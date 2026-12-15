import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SceneStage, type SceneBeat } from '../src/components/SceneStage';
import { SignalLamp } from '../src/components/SignalLamp';
import { SnowLayer } from '../src/components/SnowLayer';
import { SplitFlapBoard, flipPath } from '../src/components/SplitFlapBoard';
import { TicketCard } from '../src/components/TicketCard';
import { JourneyStatusBar } from '../src/components/JourneyStatusBar';
import { renderWithProviders } from './render';

const BEATS: SceneBeat[] = [
  { id: 'one', text: 'The station clock has stopped.' },
  { id: 'two', tone: 'announcement', text: 'Yaatrigan kripya dhyaan dein…' },
];

function cellText(container: HTMLElement) {
  return Array.from(container.querySelectorAll('[data-char]'))
    .map((cell) => cell.getAttribute('data-char'))
    .join('');
}

describe('SplitFlapBoard', () => {
  it('limits long flips and ends on the target character', () => {
    const path = flipPath('A', '9');
    expect(path.length).toBeLessThanOrEqual(7);
    expect(path.at(-1)).toBe('9');
    expect(flipPath('A', 'A')).toEqual([]);
    expect(flipPath('A', '★')).toEqual(['★']);
  });

  it('shows the final text at once in reduced-motion mode', () => {
    const { container } = renderWithProviders(<SplitFlapBoard label="Board" rows={['PLATFORM 4']} startBlank />, { motion: 'reduce' });
    expect(cellText(container)).toBe('PLATFORM 4');
    expect(container.querySelector('.flap-half--falling')).toBeNull();
    expect(screen.getByRole('region', { name: 'Board' })).toHaveTextContent('PLATFORM 4');
  });

  it('flips from blank to the target with full motion', () => {
    vi.useFakeTimers();
    const { container } = renderWithProviders(<SplitFlapBoard label="Board" rows={['X-7']} startBlank />, { motion: 'full' });
    expect(cellText(container).trim()).toBe('');
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(cellText(container)).toBe('X-7');
  });
});

describe('SignalLamp', () => {
  it('describes the aspect in text, not only colour', () => {
    renderWithProviders(<SignalLamp aspect="green" />);
    expect(screen.getByRole('img', { name: 'Signal green: proceed' })).toHaveTextContent(/green · proceed/i);
  });
});

describe('TicketCard', () => {
  it('renders ticket details, route colour as text and punched positions', () => {
    const { container } = renderWithProviders(
      <TicketCard teamName="Team A" origin="Mumbai" seat="12" routeColour={{ name: 'Red', swatchClass: 'bg-rail' }} punches={[9, 2, 9]} stamp="Boarded" />,
      { motion: 'reduce' },
    );
    const ticket = screen.getByRole('article', { name: 'Railway ticket' });
    expect(ticket).toHaveTextContent('Team A');
    expect(ticket).toHaveTextContent('Mumbai');
    expect(ticket).toHaveTextContent('Red');
    expect(ticket).toHaveTextContent('Punched positions: 2, 9');
    expect(ticket).toHaveTextContent('Keep this ticket');
    expect(container.querySelectorAll('[data-punched]')).toHaveLength(2);
  });
});

describe('SnowLayer', () => {
  it('renders nothing in reduced-motion mode', () => {
    renderWithProviders(<SnowLayer />, { motion: 'reduce' });
    expect(screen.queryByTestId('snow-layer')).toBeNull();
  });

  it('renders a decorative canvas with full motion', () => {
    renderWithProviders(<SnowLayer />, { motion: 'full' });
    expect(screen.getByTestId('snow-layer')).toHaveAttribute('aria-hidden', 'true');
  });
});

describe('SceneStage', () => {
  it('shows every beat and a Continue button in reduced-motion mode', async () => {
    const onComplete = vi.fn();
    renderWithProviders(<SceneStage label="Prologue" beats={BEATS} onComplete={onComplete} />, { motion: 'reduce' });
    const scene = screen.getByRole('region', { name: 'Prologue' });
    expect(scene).toHaveTextContent('The station clock has stopped.');
    expect(scene).toHaveTextContent('Yaatrigan kripya dhyaan dein…');
    await userEvent.click(screen.getByRole('button', { name: 'Continue' }));
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('can be skipped with the button or Escape while playing', async () => {
    const onComplete = vi.fn();
    renderWithProviders(<SceneStage label="Prologue" beats={BEATS} onComplete={onComplete} />, { motion: 'full' });
    await userEvent.click(screen.getByRole('button', { name: /skip/i }));
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onComplete).toHaveBeenCalledTimes(2);
  });
});

describe('JourneyStatusBar', () => {
  it('marks the current stage and the stages already passed', () => {
    renderWithProviders(<JourneyStatusBar current="junction" />);
    const nav = screen.getByRole('navigation', { name: 'Journey progress' });
    expect(nav.querySelector('[aria-current="step"]')).toHaveTextContent('The Junction (current)');
    expect(nav.querySelectorAll('[data-state="passed"]')).toHaveLength(2);
    expect(nav).toHaveTextContent('Now: The Junction');
  });
});
