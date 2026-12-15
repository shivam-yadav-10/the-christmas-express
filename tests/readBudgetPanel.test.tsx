import { describe, expect, it } from 'vitest';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ReadBudgetPanel } from '../src/components/ReadBudgetPanel';
import { ReadCounter } from '../src/firebase/readCounter';

const START = Date.UTC(2026, 11, 24, 7, 0); // 12:30 IST on a December day

describe('the read budget panel', () => {
  it('shows what this page and this tab have cost, broken down', () => {
    const counter = new ReadCounter();
    counter.record({ kind: 'read', label: 'team' });
    counter.record({ kind: 'read', label: 'config' });
    counter.record({ kind: 'rules-read', label: 'solve:origin', count: 2 });
    counter.record({ kind: 'write', label: 'join' });
    render(<ReadBudgetPanel counter={counter} now={START} />);
    const page = screen.getByRole('region', { name: 'This page' });
    expect(within(page).getByText('4')).toBeInTheDocument();
    expect(page).toHaveTextContent('2 direct, 2 by the rules, 0 live updates');
    expect(page).toHaveTextContent('1 writes');
    expect(page).toHaveTextContent('solve:origin: 2');
  });

  it('updates as reads happen', () => {
    const counter = new ReadCounter();
    render(<ReadBudgetPanel counter={counter} now={START} />);
    expect(screen.getByTestId('reads-This page')).toHaveTextContent('0');
    act(() => counter.record({ kind: 'listen-event', label: 'junction' }));
    expect(screen.getByTestId('reads-This page')).toHaveTextContent('1');
    expect(screen.getByRole('region', { name: 'This page' })).toHaveTextContent('1 live updates');
  });

  it('shows the whole-event estimate against its target, and when the free quota resets', () => {
    render(<ReadBudgetPanel counter={new ReadCounter()} now={START} />);
    const estimate = screen.getByRole('region', { name: 'Event estimate' });
    expect(estimate).toHaveTextContent('Total reads');
    expect(estimate).toHaveTextContent('/ 15,000');
    expect(estimate).toHaveTextContent('Before the quota reset');
    expect(estimate).toHaveTextContent('After the quota reset');
    expect(estimate).toHaveTextContent('50,000 reads a day');
    expect(estimate).toHaveTextContent(/resets at 1:30 pm IST/i);
  });

  it('changes the estimate when the assumptions change', () => {
    const { rerender } = render(<ReadBudgetPanel counter={new ReadCounter()} now={START} />);
    const before = screen.getByRole('region', { name: 'Event estimate' }).textContent;
    rerender(<ReadBudgetPanel counter={new ReadCounter()} now={START} assumptions={{ teams: 30 }} />);
    expect(screen.getByRole('region', { name: 'Event estimate' }).textContent).not.toBe(before);
  });

  it('starts the counters again when asked', async () => {
    const counter = new ReadCounter();
    counter.record({ kind: 'read', label: 'team', count: 3 });
    render(<ReadBudgetPanel counter={counter} now={START} />);
    expect(screen.getByTestId('reads-This page')).toHaveTextContent('3');
    await userEvent.click(screen.getByRole('button', { name: 'Reset the counters' }));
    expect(screen.getByTestId('reads-This page')).toHaveTextContent('0');
    expect(screen.getByTestId('reads-This tab')).toHaveTextContent('0');
  });
});
