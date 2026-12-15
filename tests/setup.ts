import '@testing-library/jest-dom/vitest';
import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';

// jsdom cannot create a WebGL context. Real rendering is checked in Chrome.
vi.mock('../src/components/scene/midnightDiorama', () => ({
  mountMidnightDiorama: vi.fn(() => ({ setReducedMotion: vi.fn(), setWeather: vi.fn(), dispose: vi.fn() })),
}));

/** Controls what `prefers-reduced-motion` reports in tests. */
export const mediaState = { reducedMotion: false };

// Some test files run in plain Node (`// @vitest-environment node`) and have no browser globals.
if (typeof window !== 'undefined') {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: query.includes('prefers-reduced-motion') ? mediaState.reducedMotion : false,
      media: query,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
    }),
  });

  // jsdom does not implement media playback.
  HTMLMediaElement.prototype.play = vi.fn(() => Promise.resolve());
  HTMLMediaElement.prototype.pause = vi.fn();
  HTMLMediaElement.prototype.load = vi.fn();

  // jsdom does not implement native modal focus/inert behavior; Chrome covers it.
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); };

  // jsdom has no canvas implementation; the snow layer handles a missing context.
  HTMLCanvasElement.prototype.getContext = vi.fn(() => null) as unknown as HTMLCanvasElement['getContext'];
}

afterEach(() => {
  if (typeof window !== 'undefined') {
    cleanup();
    window.localStorage.clear();
    window.sessionStorage.clear();
    delete document.documentElement.dataset.motion;
  }
  mediaState.reducedMotion = false;
  vi.useRealTimers();
});