import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HiddenMarkings, TornRecords } from '../src/components/LuggageArchivePuzzles';
import { ledgerDocumentsMatch, MARK_ORDER, MARKS, marksMatch, PLATES } from '../src/game/luggageArchive';

function analyseAll() {
  for (const lens of ['Violet', 'Amber', 'Cold']) {
    fireEvent.click(screen.getByRole('button', { name: lens }));
    for (let index = 1; index <= PLATES.length; index++) {
      fireEvent.click(screen.getByRole('button', { name: new RegExp(`^Inspect plate ${index}(,|$)`) }));
    }
  }
}

afterEach(() => vi.useRealTimers());

describe('Expanded spectral ledger', () => {
  it('has 24 documents, seven spectral positives and exactly one accepted four-document combination', () => {
    expect(PLATES).toHaveLength(24);
    expect(new Set(PLATES.map(plate => plate.id)).size).toBe(24);
    const candidates = PLATES.filter(plate => !plate.cancelled);
    expect(candidates).toHaveLength(7);
    const combinations: string[][] = [];
    for (let a = 0; a < candidates.length; a++)
      for (let b = a + 1; b < candidates.length; b++)
        for (let c = b + 1; c < candidates.length; c++)
          for (let d = c + 1; d < candidates.length; d++)
            combinations.push([a, b, c, d].map(index => candidates[index].id));
    expect(combinations).toHaveLength(35);
    const accepted = combinations.filter(ledgerDocumentsMatch);
    expect(accepted).toEqual([['a', 'c', 'd', 'f']]);
    expect(ledgerDocumentsMatch(['d', 'f', 'a', 'a'])).toBe(false);
    expect(ledgerDocumentsMatch(['d', 'f', 'a'])).toBe(false);
    expect(ledgerDocumentsMatch(['d', 'f', 'a', 'unknown'])).toBe(false);
    expect(ledgerDocumentsMatch(['a', 'b', 'c', 'd'])).toBe(false);
  });

  it('requires analysis and document selection rather than the first four symbol buttons', () => {
    render(<HiddenMarkings onSolve={vi.fn()} />);
    expect(screen.getAllByRole('button', { name: /^Inspect plate/ })).toHaveLength(24);
    expect(screen.queryByRole('button', { name: /^Add .* symbol/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Authenticate seal/ })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Cold' }));
    fireEvent.click(screen.getByRole('button', { name: /^Inspect plate 1$/ }));
    expect(screen.queryByRole('button', { name: /^Select document/ })).not.toBeInTheDocument();
    analyseAll();
    const candidates = within(screen.getByRole('group', { name: 'Spectrally valid documents' })).getAllByRole('button');
    expect(candidates).toHaveLength(7);
    candidates.slice(0, 4).forEach(button => fireEvent.click(button));
    expect(candidates[4]).toBeDisabled();
    fireEvent.click(candidates[0]);
    expect(candidates[4]).toBeEnabled();
  });

  it('rejects the false positive, preserves all analysis and accepts the true combination on retry', () => {
    vi.useFakeTimers();
    const solve = vi.fn();
    const { container } = render(<HiddenMarkings onSolve={solve} />);
    analyseAll();
    const choose = (years: string[]) => years.forEach(year => fireEvent.click(screen.getByRole('button', { name: new RegExp(`^Select document ${year},`) })));
    choose(['1891', '1897', '1900', '1903']);
    fireEvent.click(screen.getByRole('button', { name: /Authenticate seal/ }));
    expect(solve).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(700));
    act(() => vi.advanceTimersByTime(700));
    expect(container.querySelectorAll('.ha-plate-year')).toHaveLength(24);
    expect(container.querySelectorAll('.ha-plate-valid')).toHaveLength(7);
    expect(screen.getAllByRole('button', { name: /^Select document/ })).toHaveLength(7);
    choose(['1912', '1903', '1897', '1891']);
    fireEvent.click(screen.getByRole('button', { name: /Authenticate seal/ }));
    expect(solve).toHaveBeenCalledOnce();
  });

  describe('Dispatch seal symbols', () => {
    it('renders twelve different glyphs and rejects selecting the first four buttons', () => {
      vi.useFakeTimers();
      const { container } = render(<TornRecords onSolve={vi.fn()} />);
      const buttons = screen.getAllByRole('button', { name: /^Add .* symbol$/ });
      expect(buttons).toHaveLength(12);
      expect(new Set(buttons.map(button => button.querySelector('path')?.getAttribute('d'))).size).toBe(12);
      buttons.slice(0, 4).forEach(button => fireEvent.click(button));
      fireEvent.click(screen.getByRole('button', { name: /Break the seal/ }));
      expect(screen.getByRole('status')).toHaveTextContent('wax seal holds');
      expect(container.querySelector('.ha-board-ghost')).not.toBeNull();
      act(() => vi.advanceTimersByTime(1400));
      for (const mark of MARK_ORDER) fireEvent.click(screen.getByRole('button', { name: `Add ${mark} symbol` }));
      fireEvent.click(screen.getByRole('button', { name: /Break the seal/ }));
      act(() => vi.advanceTimersByTime(1800));
      expect(screen.getByRole('group', { name: 'Torn dispatch fragments' })).toBeInTheDocument();
    });

    it('provides twelve distinct choices without placing the answer in the first four buttons', () => {
      expect(MARKS).toHaveLength(12);
      expect(new Set(MARKS).size).toBe(12);
      expect(marksMatch(MARKS.slice(0, 4))).toBe(false);
      expect(marksMatch(MARK_ORDER)).toBe(true);
      for (const [original, variant] of [
        ['wave', 'single-wave'], ['key', 'split-key'], ['moon', 'dotted-moon'],
        ['eye', 'dotted-eye'], ['star', 'ringed-star'], ['crown', 'notched-crown'],
      ] as const) {
        expect(MARKS).toContain(original);
        expect(MARKS).toContain(variant);
        const position = MARK_ORDER.indexOf(original);
        if (position >= 0) expect(marksMatch(MARK_ORDER.map((mark, index) => index === position ? variant : mark))).toBe(false);
      }
    });
  });
});
