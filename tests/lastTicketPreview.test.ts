import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const html = readFileSync(resolve(process.cwd(), 'testing materials', 'last-ticket-preview.html'), 'utf8');
const parsed = new DOMParser().parseFromString(html, 'text/html');
const script = parsed.querySelector('script')!.textContent!;

function click(selector: string) {
  const button = document.querySelector<HTMLButtonElement>(selector);
  if (!button) throw new Error(`Missing button: ${selector}`);
  button.click();
}
function open() { click('#continue'); }
function jump(stage: number) { click(`[data-goto="${stage}"]`); }
function text(selector: string) { return document.querySelector(selector)?.textContent ?? ''; }
function position(board: string) { return document.querySelector(`${board} .player`)?.getAttribute('data-cell'); }
function key(name: string, code = name) {
  document.dispatchEvent(new KeyboardEvent('keydown', { key: name, code, bubbles: true, cancelable: true }));
}
function move(direction: string, count = 1, delay = 0) {
  for (let i = 0; i < count; i++) {
    key({ up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' }[direction]!);
    if (delay) vi.advanceTimersByTime(delay);
  }
}
function dial(id: string, value: number) {
  const input = document.querySelector<HTMLInputElement>(`#${id}`)!;
  input.value = String(value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}
const solution = [[0, 0, 1], [0, 1, 1], [0, 2, 1], [1, 0, 1], [1, 1, 0], [1, 1, 2], [1, 2, 0], [1, 2, 2], [2, 0, 1], [2, 1, 1], [2, 2, 1]];
function build() {
  solution.forEach(block => click(`[data-voxel="${block.join(',')}"]`));
  vi.advanceTimersByTime(1000);
}
const mazeRoute = 'down,down,right,right,down,down,right,right,up,up,right,right,down,down,up,up,left,left,down,down,down,down,down,down,left,left,right,right,down,right,right,right,right,right'.split(',');

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-14T06:00:00Z'));
  window.history.replaceState({}, '', '/testing%20materials/last-ticket-preview.html?debug=true');
  document.body.innerHTML = parsed.body.innerHTML;
  const context = { clearRect: vi.fn(), fillRect: vi.fn(), beginPath: vi.fn(), moveTo: vi.fn(), lineTo: vi.fn(), stroke: vi.fn() };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as unknown as CanvasRenderingContext2D);
  window.eval(script);
});
afterEach(() => {
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.onkeydown = null;
  document.body.innerHTML = '';
});

describe('The Last Ticket standalone preview', () => {
  it('starts recording with arrow keys and preserves board, controls, and focus between ticks', () => {
    expect(text('h1')).toBe('The last ticket.');
    expect(document.querySelector('#debug')?.hasAttribute('hidden')).toBe(false);
    open();
    const button = document.querySelector<HTMLButtonElement>('[data-move="up"]')!;
    const cell = document.querySelector('#floor [data-cell="0,6"]');
    button.focus();
    key('ArrowUp');
    expect(position('#floor')).toBe('0,6');
    expect(text('#air-status')).toContain('RECORDING');
    vi.advanceTimersByTime(1000);
    expect(document.activeElement).toBe(button);
    expect(document.querySelector('#floor [data-cell="0,6"]')).toBe(cell);
    expect(text('#air-time')).toBe('11.0 S');
    key('d');
    expect(position('#floor')).toBe('1,6');
  });

  it('records plate A, rewinds, spawns safely at H2, opens the door, and continues after its interlude', () => {
    open();
    move('up', 5, 250); move('right', 2, 250);
    vi.advanceTimersByTime(10250);
    expect(text('#air-status')).toBe('REWINDING');
    expect(document.querySelector<HTMLElement>('#rewind-overlay')!.hidden).toBe(false);
    expect(document.querySelector('#floor [data-cell="0,7"]')?.classList.contains('trail')).toBe(false);
    vi.advanceTimersByTime(1500);
    expect(text('#air-status')).toContain('ECHO REPLAY');
    expect(position('#floor')).toBe('7,7');
    vi.advanceTimersByTime(2500);
    move('up', 5, 250); move('left', 2, 250);
    expect(text('#air-door')).toBe('OPEN');
    move('right', 2, 250); move('up', 2, 250);
    expect(text('h1')).toBe('The bulkhead gives way.');
    expect(text('.story')).toContain('2 TEMPORAL LOOPS');
    expect(document.querySelectorAll('#nav button.done')).toHaveLength(1);
    click('#continue');
    expect(text('h1')).toBe('Sonar in the dark');
  });

  it('clearly distinguishes an unsuccessful recording from an expired second loop', () => {
    open(); click('#record'); vi.advanceTimersByTime(12000);
    expect(text('#air-message')).toContain('Recording ended away from A');
    expect(text('#air-status')).toBe('AWAITING RECORDING');
    move('up', 5); move('right', 2);
    vi.advanceTimersByTime(12000 + 1500);
    expect(position('#floor')).toBe('7,7');
    vi.advanceTimersByTime(12000);
    expect(text('#air-message')).toContain('Loop 2 expired');
    expect(document.querySelectorAll('#nav button.done')).toHaveLength(0);
  });

  it('lights the three switches along the original maze route and reaches the lift', () => {
    open(); jump(1);
    mazeRoute.forEach(direction => move(direction));
    expect(text('h1')).toBe('Power restored');
    expect(text('.story')).toContain('Top / cross');
    expect(document.querySelector('[data-goto="1"]')?.classList.contains('done')).toBe(true);
    click('#continue');
    expect(text('h1')).toBe('The three silhouettes');
  });

  it('accepts the verified eleven-block sculpture and shows Shadows aligned', () => {
    open(); jump(2);
    build();
    expect(text('h1')).toBe('Shadows aligned');
    expect(text('.story')).toContain('11 BLOCKS PLACED');
    click('#continue');
    expect(text('h1')).toBe('The final broadcast');
  });

  it('freezes the trace, resets a broken lock, transmits after three seconds, and restarts from the ending', () => {
    open(); jump(3);
    click('#freeze'); expect(text('#freeze')).toBe('Resume trace');
    dial('amp', 75); dial('freq', 4.5); dial('phase', 180);
    vi.advanceTimersByTime(1500);
    expect(text('#wave-band')).toBe('LOCKING');
    expect(document.querySelector<HTMLProgressElement>('#lock')!.value).toBeGreaterThan(1);
    dial('phase', 0); vi.advanceTimersByTime(200);
    expect(document.querySelector<HTMLProgressElement>('#lock')!.value).toBe(0);
    dial('phase', 180); vi.advanceTimersByTime(3100);
    expect(text('h1')).toBe('Transmission sent');
    click('#continue');
    expect(text('#screen')).toContain('Survival telemetry summary');
    expect(text('#screen')).toContain('FINAL SIGNAL INTEGRITY');
    click('#restart');
    expect(text('h1')).toBe('The last ticket.');
    expect(document.querySelectorAll('#nav button.done')).toHaveLength(0);
  });

  it('blocks movement during sonar, reveals walls with distance delay, then resumes without rebuilding cells', () => {
    open(); jump(1);
    const cell = document.querySelector('#maze-board [data-cell="0,0"]');
    key(' ', 'Space');
    expect(text('#maze-pings')).toBe('3 / 4');
    expect(document.querySelectorAll('.ping-ring')).toHaveLength(2);
    move('down');
    expect(position('#maze-board')).toBe('0,0');
    expect(text('#maze-message')).toContain('Hold still');
    vi.advanceTimersByTime(500);
    expect(document.querySelectorAll('#maze-board .wall.revealed').length).toBeGreaterThan(0);
    vi.advanceTimersByTime(1300);
    move('down');
    expect(position('#maze-board')).toBe('0,1');
    expect(document.querySelector('#maze-board [data-cell="0,0"]')).toBe(cell);
    expect(document.querySelectorAll('#maze-board .wall.revealed')).toHaveLength(0);
  });

  it('shows the shared ghost on the hidden trap and scrambles reachable tunnels while remembering discoveries', () => {
    open(); jump(1);
    move('down', 2); move('right', 2);
    expect(document.querySelectorAll('#switches .on')).toHaveLength(1);
    expect(document.querySelectorAll('#maze-board .trap')).toHaveLength(0);
    const originalWalls = [...document.querySelectorAll('#maze-board .wall')].map(e => e.getAttribute('data-cell'));
    move('left', 2); move('down', 3);
    expect(position('#maze-board')).toBe('0,5');
    expect(document.querySelector('.puzzle-ghost svg')).not.toBeNull();
    expect(document.querySelector('#maze-board')?.classList.contains('scramble')).toBe(true);
    vi.advanceTimersByTime(650);
    expect(position('#maze-board')).toBe('0,0');
    expect(text('#maze-layout')).toBe('LAYOUT 02');
    expect(text('#maze-pings')).toBe('4 / 4');
    expect(text('#maze-traps')).toBe('1 / 4');
    expect(document.querySelectorAll('#switches .on')).toHaveLength(0);
    expect(document.querySelectorAll('#switches .found')).toHaveLength(1);
    expect(document.querySelector('#maze-board [data-cell="2,2"]')?.classList.contains('fuse')).toBe(true);
    expect(document.querySelector('#maze-board [data-cell="0,5"]')?.classList.contains('trap')).toBe(true);
    const walls = new Set([...document.querySelectorAll('#maze-board .wall')].map(e => e.getAttribute('data-cell')));
    expect([...walls]).not.toEqual(originalWalls);
    const blocked = new Set([...walls, '8,1', '0,5', '2,6', '8,6']);
    const seen = new Set(['0,0']); const queue = [[0, 0]];
    for (let i = 0; i < queue.length; i++) {
      for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        const [x, y] = [queue[i][0] + dx, queue[i][1] + dy]; const k = `${x},${y}`;
        if (x >= 0 && x < 10 && y >= 0 && y < 10 && !blocked.has(k) && !seen.has(k)) { seen.add(k); queue.push([x, y]); }
      }
    }
    ['2,2', '6,4', '2,8', '9,9', '9,0'].forEach(k => expect(seen.has(k)).toBe(true));
    vi.advanceTimersByTime(750);
    expect(document.querySelector('.puzzle-ghost')).toBeNull();
  });

  it('jumps freely without claiming earlier stages were cleared, while retaining real solved stages', () => {
    open(); jump(3);
    expect(document.querySelector('[data-goto="3"]')?.getAttribute('aria-current')).toBe('step');
    expect(document.querySelectorAll('#nav button.done')).toHaveLength(0);
    jump(2); build();
    jump(0); jump(3);
    expect(document.querySelectorAll('#nav button.done')).toHaveLength(1);
    expect(text('[data-goto="2"]')).toContain('✓ CLEARED');
    expect(text('[data-goto="0"]')).not.toContain('CLEARED');
  });

  it('keeps exact target dial values out of all calibration, hint, and recovered-item text', () => {
    open(); jump(3);
    const clues = text('.instrument') + text('#hints');
    for (const value of ['75', '4.5', '180']) expect(clues).not.toContain(value);
    expect(clues).toContain('third ruled line');
    expect(clues).toContain('nine times');
    expect(clues).toContain('upside down');
    jump(2); build();
    for (const value of ['75', '4.5', '180']) expect(text('.story')).not.toContain(value);
  });

  it('enforces the twelve-block limit and allows removal before adding another', () => {
    open(); jump(2);
    const buttons = [...document.querySelectorAll<HTMLButtonElement>('[data-voxel]')];
    buttons.slice(0, 12).forEach(button => button.click());
    expect(text('#voxel-count')).toBe('12 / 12 BLOCKS');
    buttons[12].click();
    expect(text('#voxel-message')).toContain('Block limit reached');
    expect(document.querySelectorAll('[data-voxel][aria-pressed="true"]')).toHaveLength(12);
    buttons[0].click(); buttons[12].click();
    expect(buttons[12].getAttribute('aria-pressed')).toBe('true');
    expect(text('#voxel-count')).toBe('12 / 12 BLOCKS');
  });
  it('edits one shared block through Depth 1, 2 and 3 tabs and marks cells shadowed from other depths', () => {
    open(); jump(2);
    const tabs = [...document.querySelectorAll<HTMLButtonElement>('[role="tab"][data-depth]')];
    expect(tabs.map(t => t.textContent?.slice(0, 7))).toEqual(['Depth 1', 'Depth 2', 'Depth 3']);
    expect(document.querySelectorAll('[data-slice]:not([hidden])')).toHaveLength(1);
    click('[data-voxel="1,1,0"]');
    tabs[2].click();
    expect(tabs[2].getAttribute('aria-selected')).toBe('true');
    expect(document.querySelector('[data-slice="2"]')?.hasAttribute('hidden')).toBe(false);
    expect(document.querySelector('[data-slice="0"]')?.hasAttribute('hidden')).toBe(true);
    expect(document.querySelector('[data-voxel="1,1,2"]')?.classList.contains('shadowed')).toBe(true);
    click('[data-voxel="1,1,2"]');
    expect(text('#depth-count-2')).toContain('1');
    expect(document.querySelectorAll('#sculpture .vx')).toHaveLength(2);
    tabs[2].focus();
    tabs[2].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
    expect(document.activeElement).toBe(tabs[0]);
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');
  });

  it('plays the recording backwards during the rewind before the echo replays from H1', () => {
    open();
    move('up', 5, 250); move('right', 2, 250);
    vi.advanceTimersByTime(10250);
    expect(document.querySelector('#floor')?.classList.contains('rewinding')).toBe(true);
    expect(document.querySelector('#floor .echo')?.getAttribute('data-cell')).toBe('2,2');
    vi.advanceTimersByTime(800);
    const mid = document.querySelector('#floor .echo')?.getAttribute('data-cell');
    expect(mid).not.toBe('2,2');
    expect(mid).not.toBe('0,7');
    expect(document.querySelector('#rewind-bar')?.getAttribute('style')).toMatch(/width: [1-9]/);
    vi.advanceTimersByTime(700);
    expect(document.querySelector('#floor')?.classList.contains('rewinding')).toBe(false);
    expect(document.querySelector<HTMLElement>('#tok-player')?.dataset.at).toBe('7,7');
  });
});
