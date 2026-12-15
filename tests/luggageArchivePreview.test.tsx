import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LuggageArchivePreview } from '../testing materials/luggage-archive-preview';
import { FRAGMENTS, PIANO_KEYS, PLATES, MARK_ORDER, VAULT_MELODY, fragmentsMatch, marksMatch, melodyMatch, scatterPlates, signalMatch } from '../testing materials/luggage-archive-model';
import { LUGGAGE_CLUES } from '../src/game/luggagePuzzle';
import { HiddenMarkings, MusicalVault, SignalCipher, TornRecords } from '../testing materials/luggage-archive-puzzles';
import { LuggageArchive } from '../src/components/LuggageArchive';

function settleScene() {
  act(() => vi.advanceTimersByTime(320));
  act(() => vi.advanceTimersByTime(600));
}

function addSeal() {
  for (const mark of MARK_ORDER) fireEvent.click(screen.getByRole('button', { name: `Add ${mark} symbol` }));
}

function selectDocuments(years = ['1891', '1897', '1903', '1912']) {
  for (const year of years) fireEvent.click(screen.getByRole('button', { name: new RegExp(`^Select document ${year},`) }));
}

function mockAudio() {
  class AudioMock {
    state = 'running';
    currentTime = 0;
    destination = {};
    sampleRate = 44100;
    async resume() {}
    async close() { this.state = 'closed'; }
    createOscillator() { return { frequency: { value: 0 }, connect: (node: unknown) => node, disconnect: () => {}, start: () => {}, stop: () => {}, onended: null }; }
    createGain() { return { gain: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} }, connect: () => ({}), disconnect: () => {} }; }
    createConvolver() { return { buffer: null, connect: () => ({}), disconnect: () => {} }; }
    createBuffer(channels: number, length: number) {
      const data = Array.from({ length: channels }, () => new Float32Array(length));
      return { getChannelData: (channel: number) => data[channel] };
    }
  }
  vi.stubGlobal('AudioContext', AudioMock);
}

describe('Haunted archive design study', () => {
  beforeEach(() => vi.spyOn(window, 'scrollTo').mockImplementation(() => {}));
  afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

  it('requests exclusive listening only during transmission even with global sound off and releases on departure', async () => {
    mockAudio();
    const focus = vi.fn();
    const { unmount } = render(<LuggageArchive initialCompleted={3} sound={false} reduced onSoundChange={vi.fn()} onMotionChange={vi.fn()} onAudioFocusChange={focus} dossier={<div />} />);
    expect(focus).toHaveBeenLastCalledWith(false);
    await act(async () => fireEvent.click(screen.getByRole('button', { name: /Replay transmission/ })));
    expect(focus).toHaveBeenLastCalledWith(true);
    unmount();
    expect(focus).toHaveBeenLastCalledWith(false);
  });

  it('has coherent bridge clues and checks complete configurations rather than partial progress', () => {
    const chronological = PLATES.filter((plate) => ['a', 'c', 'd', 'f'].includes(plate.id)).sort((a, b) => Number(a.year) - Number(b.year)).map((plate) => plate.mark);
    expect(marksMatch(chronological)).toBe(true);
    expect(marksMatch(chronological.slice(0, 3))).toBe(false);
    expect(fragmentsMatch(FRAGMENTS.map((scrap) => scrap.id), new Set())).toBe(true);
    expect(fragmentsMatch(FRAGMENTS.map((scrap) => scrap.id), new Set(['last']))).toBe(false);
    for (let index = 0; index < FRAGMENTS.length - 1; index += 1) expect(FRAGMENTS[index].right).toBe(FRAGMENTS[index + 1].left);
    expect(signalMatch(['S', 'E', 'M', 'I', 'H', 'C'], 'CHIMES')).toBe(true);
    expect(signalMatch(['S', 'E', 'M', 'I', 'H', 'C'], 'SEMIHC')).toBe(false);
    expect(signalMatch(['C', 'H', 'I', 'M', 'E', 'S'], 'CHIMES')).toBe(false);
    expect(melodyMatch(VAULT_MELODY)).toBe(true);
    expect(melodyMatch([0, 4, 2, 5, 1, 4, 6])).toBe(false);
  });

  it('shows the cinematic opening before the archive and allows skipping without revealing statements', () => {
    vi.useFakeTimers();
    render(<LuggageArchivePreview />);
    expect(screen.getByRole('heading', { name: 'The train jolts.' })).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(6500));
    expect(screen.getByRole('main')).toHaveAttribute('data-transition', 'leaving');
    expect(screen.getByRole('heading', { name: 'The train jolts.' })).toBeInTheDocument();
    settleScene();
    expect(screen.getByRole('heading', { name: 'COACH X-7' })).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(6400));
    settleScene();
    expect(screen.getByRole('heading', { name: 'The spectral ledger' })).toBeInTheDocument();
    for (const statement of LUGGAGE_CLUES) expect(screen.queryByText(statement)).not.toBeInTheDocument();
  });

  it('recovers all four records through the new chain without writing browser or game progress', async () => {
    vi.useFakeTimers();
    mockAudio();
    const save = vi.spyOn(Storage.prototype, 'setItem');
    render(<LuggageArchivePreview />);
    fireEvent.keyDown(window, { key: 'Escape' });
    settleScene();
    for (const lens of ['Violet', 'Amber', 'Cold']) {
      fireEvent.click(screen.getByRole('button', { name: lens }));
      for (let index = 1; index <= PLATES.length; index += 1) fireEvent.click(screen.getByRole('button', { name: new RegExp(`^Inspect plate ${index}(,|$)`) }));
    }
    selectDocuments();
    fireEvent.click(screen.getByRole('button', { name: /Authenticate seal/ }));
    expect(screen.getByRole('heading', { name: 'The spectral ledger' })).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveAttribute('inert');
    settleScene();
    expect(screen.getByRole('heading', { name: 'A record has returned.' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Continue to The last dispatch/ }));
    settleScene();
    addSeal();
    fireEvent.click(screen.getByRole('button', { name: /Break the seal/ }));
    act(() => vi.advanceTimersByTime(1800));
    for (const index of [1, 4, 5]) fireEvent.click(screen.getByRole('button', { name: `Rotate scrap ${index}` }));
    for (const [index, word] of ['RETURN', 'THE', 'SIGNAL', 'FROM', 'LAST', 'TO FIRST'].entries()) {
      fireEvent.click(screen.getByRole('button', { name: new RegExp(`^Select scrap \\d, ${word},`) }));
      fireEvent.click(screen.getByRole('button', { name: new RegExp(`^Dispatch position ${index + 1},`) }));
    }
    fireEvent.click(screen.getByRole('button', { name: /Restore dispatch/ }));
    settleScene();
    expect(screen.getByText('FROM LAST TO FIRST')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Continue to The dead-line cipher/ }));
    settleScene();
    for (const [index, steps] of [18, 4, 12, 8, 7, 2].entries()) {
      for (let step = 0; step < steps; step += 1) fireEvent.click(screen.getByRole('button', { name: `Next decoder letter ${index + 1}` }));
    }
    fireEvent.change(screen.getByLabelText('Restored heading'), { target: { value: 'CHIMES' } });
    fireEvent.click(screen.getByRole('button', { name: /Authenticate heading/ }));
    settleScene();
    fireEvent.click(screen.getByRole('button', { name: /Continue to The acoustic vault/ }));
    settleScene();
    expect(screen.getByRole('button', { name: 'Piano C4, keyboard A' })).toBeEnabled();
    fireEvent.click(screen.getByRole('button', { name: 'Sound off' }));
    for (const note of VAULT_MELODY) await act(async () => { fireEvent.click(screen.getByRole('button', { name: `Piano ${PIANO_KEYS[note].note}, keyboard ${PIANO_KEYS[note].shortcut}` })); });
    for (const statement of LUGGAGE_CLUES) expect(screen.queryByText(statement)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Release the vault/ }));
    expect(screen.getByRole('status')).toHaveTextContent('vault is opening');
    fireEvent.click(screen.getByRole('button', { name: 'Sound on' }));
    act(() => vi.advanceTimersByTime(1500));
    settleScene();
    expect(screen.getByRole('heading', { name: 'The archive remembers.' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Open the recovered manifest/ }));
    settleScene();
    for (const statement of LUGGAGE_CLUES) expect(screen.getByText(statement)).toBeInTheDocument();
    expect(save).not.toHaveBeenCalled();
  });

  it('pauses the opening countdown while the tab is hidden', () => {
    vi.useFakeTimers();
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    render(<LuggageArchivePreview />);
    act(() => vi.advanceTimersByTime(2000));
    hidden.mockReturnValue(true);
    fireEvent(document, new Event('visibilitychange'));
    act(() => vi.advanceTimersByTime(60000));
    expect(screen.getByRole('heading', { name: 'The train jolts.' })).toBeInTheDocument();
    hidden.mockReturnValue(false);
    fireEvent(document, new Event('visibilitychange'));
    act(() => vi.advanceTimersByTime(4499));
    expect(screen.getByRole('heading', { name: 'The train jolts.' })).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    settleScene();
    expect(screen.getByRole('heading', { name: 'COACH X-7' })).toBeInTheDocument();
  });

  it('highlights each melody note in time without entering the answer and resets an incorrect phrase', async () => {
    mockAudio();
    vi.useFakeTimers();
    const solve = vi.fn();
    const { container, unmount } = render(<MusicalVault onSolve={solve} sound />);
    await act(async () => fireEvent.click(screen.getByRole('button', { name: /Replay transmission/ })));
    expect(container.querySelector('.ha-speaker.ha-speaker-playing')).not.toBeNull();
    expect(container.querySelector('.ha-piano-active')).toBeNull();
    expect(screen.getByLabelText(`0 of ${VAULT_MELODY.length} notes recorded`)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Piano C4, keyboard A' })).toBeDisabled();
    act(() => vi.advanceTimersByTime(40));
    for (const [index, note] of VAULT_MELODY.entries()) {
      if (index > 0) act(() => vi.advanceTimersByTime(620));
      expect(screen.getByRole('button', { name: `Piano ${PIANO_KEYS[note].note}, keyboard ${PIANO_KEYS[note].shortcut}` })).toHaveAttribute('aria-pressed', 'true');
      expect(container.querySelectorAll('.ha-piano-active')).toHaveLength(1);
    }
    act(() => vi.advanceTimersByTime(500));
    expect(container.querySelector('.ha-piano-active')).toBeNull();
    expect(screen.getByLabelText(`0 of ${VAULT_MELODY.length} notes recorded`)).toBeInTheDocument();
    for (let index = 0; index < VAULT_MELODY.length; index += 1) await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Piano C4, keyboard A' })));
    fireEvent.click(screen.getByRole('button', { name: /Release the vault/ }));
    expect(screen.getByRole('status')).toHaveTextContent('not recognised');
    expect(container.querySelector('.ha-board-ghost')).not.toBeNull();
    expect(screen.getByRole('button', { name: /Replay transmission/ })).toBeDisabled();
    act(() => vi.advanceTimersByTime(700));
    expect(screen.getByLabelText(`0 of ${VAULT_MELODY.length} notes recorded`)).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(700));
    expect(container.querySelector('.ha-board-ghost')).toBeNull();
    expect(screen.getByRole('button', { name: /Replay transmission/ })).toBeEnabled();
    expect(solve).not.toHaveBeenCalled();
    unmount();
    act(() => vi.runAllTimers());
    expect(solve).not.toHaveBeenCalled();
  });

  it('repeats the apparition and clears selected documents but preserves analysis after each wrong seal', () => {
    vi.useFakeTimers();
    const solve = vi.fn();
    const { container } = render(<HiddenMarkings onSolve={solve} />);
    for (const lens of ['Violet', 'Amber', 'Cold']) {
      fireEvent.click(screen.getByRole('button', { name: lens }));
      for (let index = 1; index <= PLATES.length; index += 1) fireEvent.click(screen.getByRole('button', { name: new RegExp(`^Inspect plate ${index}(,|$)`) }));
    }
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const before = Array.from(container.querySelectorAll('.ha-plate'), (plate) => plate.getAttribute('style'));
      selectDocuments(['1891', '1897', '1900', '1903']);
      fireEvent.click(screen.getByRole('button', { name: /Authenticate seal/ }));
      expect(container.querySelector('.ha-board-ghost')).not.toBeNull();
      expect(screen.getByRole('button', { name: 'Violet' })).toBeDisabled();
      act(() => vi.advanceTimersByTime(700));
      expect(container.querySelectorAll('.ha-plate-found')).toHaveLength(24);
      expect(screen.getAllByRole('button', { name: /^Select document/ }).every(button => button.getAttribute('aria-pressed') === 'false')).toBe(true);
      expect(Array.from(container.querySelectorAll('.ha-plate'), (plate) => plate.getAttribute('style'))).not.toEqual(before);
      expect(screen.getByRole('button', { name: 'Cold' })).toHaveAttribute('aria-pressed', 'true');
      act(() => vi.advanceTimersByTime(700));
      expect(container.querySelector('.ha-board-ghost')).toBeNull();
      expect(screen.getByRole('button', { name: 'Violet' })).toBeEnabled();
    }
    expect(solve).not.toHaveBeenCalled();
  });

  it('supports piano shortcuts and keeps transmission playing when global sound is turned off', async () => {
    mockAudio();
    vi.useFakeTimers();
    const { container, rerender, unmount } = render(<MusicalVault onSolve={vi.fn()} sound />);
    expect(container.querySelectorAll('.ha-piano-white')).toHaveLength(8);
    expect(container.querySelectorAll('.ha-piano-black')).toHaveLength(5);
    const keyboard = screen.getByRole('group', { name: 'Vault piano keyboard' });
    await act(async () => fireEvent.keyDown(keyboard, { key: 'w' }));
    expect(screen.getByRole('button', { name: 'Piano C sharp 4, keyboard W' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByLabelText(`1 of ${VAULT_MELODY.length} notes recorded`)).toBeInTheDocument();
    fireEvent.keyDown(keyboard, { key: 'w', repeat: true });
    expect(screen.getByLabelText(`1 of ${VAULT_MELODY.length} notes recorded`)).toBeInTheDocument();
    await act(async () => fireEvent.click(screen.getByRole('button', { name: /Replay transmission/ })));
    act(() => vi.advanceTimersByTime(40));
    expect(screen.getByRole('button', { name: 'Piano C4, keyboard A' })).toHaveAttribute('aria-pressed', 'true');
    rerender(<MusicalVault onSolve={vi.fn()} sound={false} />);
    act(() => vi.advanceTimersByTime(5000));
    expect(screen.getByRole('button', { name: /Listening/ })).toBeDisabled();
    act(() => vi.advanceTimersByTime(6000));
    expect(container.querySelector('.ha-piano-active')).toBeNull();
    expect(screen.getByRole('button', { name: /Replay transmission/ })).toBeEnabled();
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('requires violet symbols before amber years and amber years before cold validity checks', () => {
    const { container } = render(<HiddenMarkings onSolve={vi.fn()} />);
    const plate = () => screen.getByRole('button', { name: /^Inspect plate 2(,|$)/ });
    fireEvent.click(plate());
    fireEvent.click(screen.getByRole('button', { name: 'Cold' }));
    fireEvent.click(plate());
    expect(plate()).not.toHaveAccessibleName(/1888|star|cancelled/);
    expect(container.querySelectorAll('.ha-plate-year, .ha-plate-void')).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: 'Violet' }));
    fireEvent.click(plate());
    expect(plate()).toHaveAccessibleName('Inspect plate 2, star');
    expect(plate()).not.toHaveTextContent('1888');
    expect(screen.queryByText(/DATE OBSCURED|Violet wakes|Amber dates|oldest memory|violet, then amber/i)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Cold' }));
    fireEvent.click(plate());
    expect(plate()).not.toHaveAccessibleName(/cancelled/);
    fireEvent.click(screen.getByRole('button', { name: 'Amber' }));
    fireEvent.click(plate());
    expect(plate()).toHaveAccessibleName('Inspect plate 2, star, 1888');
    expect(plate()).toHaveTextContent('1888');
    expect(plate()).not.toHaveTextContent('VOID');
    fireEvent.click(screen.getByRole('button', { name: 'Cold' }));
    fireEvent.click(plate());
    expect(plate()).toHaveAccessibleName('Inspect plate 2, star, 1888, cancelled');
    expect(plate()).toHaveTextContent('VOID');
    fireEvent.click(screen.getByRole('button', { name: 'Violet' }));
    fireEvent.click(plate());
    expect(plate()).toHaveTextContent('1888');
    expect(plate()).toHaveTextContent('VOID');
  });

  it('plays the extended melody from window shortcuts without piano focus or duplicate entries', async () => {
    mockAudio();
    vi.useFakeTimers();
    const solve = vi.fn();
    const { unmount } = render(<MusicalVault onSolve={solve} sound />);
    screen.getByRole('button', { name: /Replay transmission/ }).focus();
    for (const [index, note] of VAULT_MELODY.entries()) {
      await act(async () => fireEvent.keyDown(window, { key: PIANO_KEYS[note].shortcut.toLowerCase() }));
      expect(screen.getByLabelText(`${index + 1} of ${VAULT_MELODY.length} notes recorded`)).toBeInTheDocument();
    }
    expect(VAULT_MELODY.length).toBe(16);
    for (const key of PIANO_KEYS.filter((item) => 'boundary' in item)) expect(VAULT_MELODY).toContain(key.index);
    fireEvent.keyDown(window, { key: 'a' });
    expect(screen.getByLabelText(`16 of ${VAULT_MELODY.length} notes recorded`)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Release the vault/ }));
    act(() => vi.advanceTimersByTime(1500));
    expect(solve).toHaveBeenCalledOnce();
    unmount();
    fireEvent.keyDown(window, { key: 'a' });
    expect(vi.getTimerCount()).toBe(0);
  });

  it('does not intercept typing, modified shortcuts or keys during scene transitions', async () => {
    mockAudio();
    const { container } = render(<><input aria-label="Test notebook" /><MusicalVault onSolve={vi.fn()} sound /></>);
    const input = screen.getByLabelText('Test notebook');
    await act(async () => fireEvent.keyDown(input, { key: 'a' }));
    await act(async () => fireEvent.keyDown(window, { key: 'a', ctrlKey: true }));
    const main = document.createElement('main');
    main.className = 'ha-main';
    main.setAttribute('inert', '');
    container.append(main);
    await act(async () => fireEvent.keyDown(window, { key: 'a' }));
    main.remove();
    expect(screen.getByLabelText(`0 of ${VAULT_MELODY.length} notes recorded`)).toBeInTheDocument();
  });

  it('requires cold inspections before documents can be selected', () => {
    vi.useFakeTimers();
    const solve = vi.fn();
    const { container } = render(<HiddenMarkings onSolve={solve} />);
    for (const lens of ['Violet', 'Amber']) {
      fireEvent.click(screen.getByRole('button', { name: lens }));
      for (let index = 1; index <= PLATES.length; index += 1) fireEvent.click(screen.getByRole('button', { name: new RegExp(`^Inspect plate ${index}(,|$)`) }));
    }
    expect(screen.queryByRole('button', { name: /^Select document/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Authenticate seal/ })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: /Authenticate seal/ }));
    expect(solve).not.toHaveBeenCalled();
    expect(container.querySelector('.ha-board-ghost')).toBeNull();
    act(() => vi.advanceTimersByTime(1400));
    expect(container.querySelectorAll('.ha-plate-year')).toHaveLength(24);
  });

  it('always scatters all 24 positions without duplicates, even when randomness preserves the order', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.999);
    const initial = PLATES.map((_, index) => index);
    const first = scatterPlates(initial);
    const next = scatterPlates(first);
    expect(first).not.toEqual(initial);
    expect(next).not.toEqual(first);
    expect([...first].sort((a, b) => a - b)).toEqual(initial);
    expect([...next].sort((a, b) => a - b)).toEqual(initial);
  });

  it('resets incorrect wax seals and scrap arrangements without relocking an opened dispatch', () => {
    vi.useFakeTimers();
    const solve = vi.fn();
    const { container } = render(<TornRecords onSolve={solve} />);
    for (let index = 0; index < 4; index += 1) fireEvent.click(screen.getByRole('button', { name: 'Add star symbol' }));
    fireEvent.click(screen.getByRole('button', { name: /Break the seal/ }));
    expect(container.querySelector('.ha-board-ghost')).not.toBeNull();
    act(() => vi.advanceTimersByTime(1400));
    expect(container.querySelectorAll('.ha-code-slots svg')).toHaveLength(0);
    addSeal();
    fireEvent.click(screen.getByRole('button', { name: /Break the seal/ }));
    act(() => vi.advanceTimersByTime(1800));
    for (const [index, word] of ['RETURN', 'THE', 'SIGNAL', 'FROM', 'LAST', 'TO FIRST'].entries()) {
      fireEvent.click(screen.getByRole('button', { name: new RegExp(`^Select scrap \\d, ${word},`) }));
      fireEvent.click(screen.getByRole('button', { name: new RegExp(`^Dispatch position ${index + 1},`) }));
    }
    fireEvent.click(screen.getByRole('button', { name: /Restore dispatch/ }));
    expect(container.querySelector('.ha-board-ghost')).not.toBeNull();
    act(() => vi.advanceTimersByTime(1400));
    expect(screen.queryByRole('button', { name: /Break the seal/ })).not.toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /^Dispatch position \d, empty/ })).toHaveLength(6);
    expect(container.querySelectorAll('.ha-scrap-face.ha-inverted')).toHaveLength(3);
    expect(solve).not.toHaveBeenCalled();
  });

  it('pairs every reference letter with its own code and clears a wrong cipher submission', () => {
    vi.useFakeTimers();
    const solve = vi.fn();
    const { container, unmount } = render(<SignalCipher onSolve={solve} />);
    fireEvent.click(screen.getByRole('button', { name: /Railway signal alphabet/ }));
    expect(container.querySelectorAll('.ha-morse-key > div')).toHaveLength(26);
    expect(container.querySelector('.ha-morse-key > div')).toHaveTextContent('A.-dot dash');
    fireEvent.click(screen.getByRole('button', { name: 'Next decoder letter 1' }));
    fireEvent.change(screen.getByLabelText('Restored heading'), { target: { value: 'WRONG' } });
    fireEvent.click(screen.getByRole('button', { name: /Authenticate heading/ }));
    expect(container.querySelector('.ha-board-ghost')).not.toBeNull();
    act(() => vi.advanceTimersByTime(1400));
    expect(screen.getByLabelText('Restored heading')).toHaveValue('');
    expect(screen.getAllByRole('button', { name: /^Decoder letter \d: A/ })).toHaveLength(6);
    expect(container.querySelectorAll('.ha-morse-key > div')).toHaveLength(26);
    fireEvent.change(screen.getByLabelText('Restored heading'), { target: { value: 'WRONG' } });
    fireEvent.click(screen.getByRole('button', { name: /Authenticate heading/ }));
    unmount();
    act(() => vi.runAllTimers());
    expect(solve).not.toHaveBeenCalled();
  });

  it('cracks the seal and opens the folder before enabling the dispatch fragments', () => {
    vi.useFakeTimers();
    const solve = vi.fn();
    const { container, unmount } = render(<TornRecords onSolve={solve} />);
    addSeal();
    fireEvent.click(screen.getByRole('button', { name: /Break the seal/ }));
    expect(container.querySelector('.ha-seal-breaking .ha-sealed-folder')).not.toBeNull();
    expect(container.querySelectorAll('.ha-wax-half')).toHaveLength(2);
    expect(screen.getByRole('button', { name: /Opening dispatch/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: /^Select scrap 1,/ })).toBeDisabled();
    act(() => vi.advanceTimersByTime(1799));
    expect(container.querySelector('.ha-sealed-folder')).not.toBeNull();
    expect(screen.getByRole('button', { name: /^Select scrap 1,/ })).toBeDisabled();
    act(() => vi.advanceTimersByTime(1));
    expect(container.querySelector('.ha-sealed-folder')).toBeNull();
    expect(screen.getByRole('button', { name: /^Select scrap 1,/ })).toBeEnabled();
    expect(solve).not.toHaveBeenCalled();
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('opens the dispatch immediately in still mode and cancels opening on departure', () => {
    vi.useFakeTimers();
    const { unmount } = render(<div data-reduced="true"><TornRecords onSolve={vi.fn()} /></div>);
    addSeal();
    fireEvent.click(screen.getByRole('button', { name: /Break the seal/ }));
    expect(screen.getByRole('button', { name: /^Select scrap 1,/ })).toBeEnabled();
    unmount();
    const second = render(<TornRecords onSolve={vi.fn()} />);
    addSeal();
    fireEvent.click(screen.getByRole('button', { name: /Break the seal/ }));
    second.unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('skips scene fading in still mode and finishes a pending fade when still mode is selected', () => {
    vi.useFakeTimers();
    render(<LuggageArchivePreview />);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByRole('main')).toHaveAttribute('data-transition', 'leaving');
    fireEvent.click(screen.getByRole('button', { name: 'Motion on' }));
    expect(screen.getByRole('heading', { name: 'The spectral ledger' })).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveAttribute('data-transition', 'idle');
    expect(screen.getByRole('main')).not.toHaveAttribute('inert');
    fireEvent.click(screen.getByRole('button', { name: 'Review scenes' }));
    fireEvent.click(screen.getByRole('button', { name: '2 / The last dispatch' }));
    expect(screen.getByRole('heading', { name: 'The last dispatch' })).toBeInTheDocument();
  });
});
