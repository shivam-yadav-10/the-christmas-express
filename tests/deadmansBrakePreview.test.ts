import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const html = readFileSync(resolve(__dirname, '../testing materials/deadmans-brake-preview.html'), 'utf8');
const bodyMarkup = html.slice(html.indexOf('<body>') + 6, html.indexOf('<script>'));
const script = html.slice(html.indexOf('<script>') + 8, html.lastIndexOf('</script>'));

type Spy = { target: EventTarget; calls: unknown[][] };
let spies: Spy[] = [];

function open(debug = false) {
  window.history.replaceState(null, '', debug ? '/?debug=true' : '/');
  document.body.innerHTML = bodyMarkup;
  spies = [document, window].map(target => ({ target, calls: vi.spyOn(target, 'addEventListener').mock.calls }));
  window.eval(`(function(){${script}\n})()`);
}

const $ = (selector: string) => document.querySelector(selector) as HTMLElement;
const click = (selector: string) => {
  const el = $(selector);
  expect(el, selector).toBeTruthy();
  el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
};
const heading = () => document.querySelector('#stage h1, #stage h2')?.textContent;
const key = (type: 'keydown' | 'keyup', k: string, code = k) =>
  document.dispatchEvent(new KeyboardEvent(type, { key: k, code, bubbles: true }));

function chalk(rpm: string, dir: 'CW' | 'CCW') {
  ($('#tagRpm') as HTMLInputElement).value = rpm;
  ($(`input[name=dir][value=${dir}]`) as HTMLInputElement).checked = true;
  $('#tagForm').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
}
const pour = (from: number, to: number) => { click(`[data-cyl="${from}"]`); click(`[data-cyl="${to}"]`); };
const place = (gear: string, stud: string) => { click(`[data-tray="${gear}"]`); click(`[data-stud="${stud}"]`); };

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
});
afterEach(() => {
  spies.forEach(({ target, calls }) =>
    calls.forEach(([type, fn, opts]) =>
      target.removeEventListener(type as string, fn as EventListener, opts as boolean | EventListenerOptions | undefined)));
  spies = [];
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe("Deadman's Brake preview", () => {
  it('opens with a prologue and enters phase one', () => {
    open();
    expect(heading()).toBe("The Guard's brake van");
    click('[data-action="continue"]');
    expect(heading()).toBe("The Guard's manual");
    expect($('[data-goto="0"]')).toHaveAttribute('aria-current', 'step');
  });

  it('rejects a wrong governor tag with a handprint and accepts 12 widdershins plus balanced air', () => {
    open();
    click('[data-action="continue"]');
    chalk('72', 'CW');
    expect(document.querySelectorAll('.hands .hand')).toHaveLength(1);
    expect($('#status').textContent).toMatch(/smears/);
    chalk('12', 'CCW');
    expect($('#lockTag')).toHaveClass('ok');
    [[0, 1], [1, 2], [2, 0], [1, 2], [0, 1], [1, 2], [2, 0], [1, 2], [0, 1], [1, 2], [2, 0]].forEach(([a, b]) => pour(a, b));
    expect($('#lockAir')).toHaveClass('ok');
    vi.advanceTimersByTime(1000);
    expect(heading()).toBe('The iron cover lifts');
    expect($('[data-goto="0"]')).toHaveClass('done');
  });

  it('refuses to vent an empty cylinder and recharges', () => {
    open();
    click('[data-action="continue"]');
    click('[data-cyl="2"]');
    expect($('#status').textContent).toMatch(/empty/);
    pour(0, 1);
    click('[data-action="recharge"]');
    expect($('#valveLog').textContent).toContain('Valve turns: 0');
  });

  it('rejects overlapping gears and keeps them in the tray', () => {
    open();
    click('[data-goto="1"]');
    place('g6', '1,0');
    expect($('#status').textContent).toMatch(/will not seat/);
    expect($('[data-tray="g6"]')).toBeTruthy();
  });

  it('hides the spindle speed until the clutch is pulled', () => {
    open();
    click('[data-goto="1"]');
    place('g4', '0,1');
    expect($('#outDial').textContent).toBe('— RPM ?');
  });

  it('solves the gearbox with the compound stud and parity-correct train', () => {
    open();
    click('[data-goto="1"]');
    place('g4', '0,1');
    place('g5', '1,2');
    place('g0', '1,2');
    place('g6', '2,1');
    place('g1', '3,2');
    click('[data-action="engage"]');
    expect($('#status').textContent).toMatch(/widdershins/);
    expect($('#outDial').textContent).toBe('12 RPM widdershins');
    vi.advanceTimersByTime(2000);
    expect(heading()).toBe('The brakes bite');
  });

  it('costs a strike on a wrong pull and derails after three', () => {
    open();
    click('[data-goto="1"]');
    place('g4', '1,0');
    click('[data-action="engage"]');
    expect($('#status').textContent).toMatch(/never moves.*2 pulls left/);
    expect(document.querySelectorAll('#strikeDots i.spent')).toHaveLength(1);
    click('[data-action="engage"]');
    click('[data-action="engage"]');
    vi.advanceTimersByTime(1500);
    expect(document.querySelector('.stamp')?.textContent).toBe('DERAILED');
    click('[data-action="retry"]');
    expect(heading()).toBe('The brake governor');
  });

  it('falls for the parity trap: right speed, clockwise', () => {
    open();
    click('[data-goto="1"]');
    place('g4', '0,1');
    place('g5', '1,2');
    place('g0', '1,2');
    place('g6', '2,3');
    click('[data-action="engage"]');
    expect($('#status').textContent).toMatch(/12 RPM clockwise.*unwinds/);
    expect($('#outDial').textContent).toBe('last pull: 12 RPM clockwise');
  });

  it('shows live RPM tips only in debug mode', () => {
    open(true);
    click('[data-goto="1"]');
    place('g4', '0,1');
    expect([...document.querySelectorAll('.rpm-tip')].map(t => t.textContent)).toContain('36 RPM widdershins');
  });

  it('holds the deadman lever for five seconds with bleeds and reaches the ending', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    open();
    click('[data-goto="2"]');
    key('keydown', ' ', 'Space');
    for (let i = 0; i < 140 && !$('#holdState')?.textContent?.includes('Standstill'); i++) {
      vi.advanceTimersByTime(50);
      if ($('#pressureWord')?.textContent?.includes('red')) key('keydown', 'b');
    }
    expect($('#holdState').textContent).toBe('Standstill');
    vi.advanceTimersByTime(1600);
    expect(heading()).toBe('The Christmas Express stops');
    expect($('.milestone').textContent).toContain('KHANDALA GORGE');
    expect($('.card').textContent).toContain('Survival rank');
  });

  it('drains progress when the lever is released and punishes an early bleed', () => {
    open();
    click('[data-goto="2"]');
    key('keydown', ' ', 'Space');
    vi.advanceTimersByTime(500);
    key('keyup', ' ', 'Space');
    vi.advanceTimersByTime(400);
    expect($('#holdBar').style.width).toBe('0%');
    key('keydown', 'b');
    expect($('#status').textContent).toMatch(/slip/);
  });

  it('navigates to any phase without marking earlier phases cleared', () => {
    open();
    click('[data-goto="2"]');
    expect(heading()).toBe("The deadman's hold");
    expect($('[data-goto="2"]')).toHaveAttribute('aria-current', 'step');
    expect(document.querySelectorAll('#nav button.done')).toHaveLength(0);
  });
});
