import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';

const gpu = vi.hoisted(() => ({ render: vi.fn(), dispose: vi.fn(), lose: vi.fn() }));
vi.mock('three', async (importOriginal) => {
  const actual = await importOriginal<typeof import('three')>();
  return {
    ...actual,
    WebGLRenderer: class {
      domElement = document.createElement('canvas');
      shadowMap = {};
      render = gpu.render;
      dispose = gpu.dispose;
      forceContextLoss = gpu.lose;
      setClearColor() {}
      setPixelRatio() {}
      setSize() {}
    },
  };
});

const { mountMidnightDiorama } = await vi.importActual<typeof import('../src/components/scene/midnightDiorama')>('../src/components/scene/midnightDiorama');
let pendingFrame: FrameRequestCallback | undefined;
let host: HTMLDivElement;

class TestPointerEvent extends MouseEvent {
  readonly pointerType: string;
  constructor(type: string, init: PointerEventInit = {}) {
    super(type, init);
    this.pointerType = init.pointerType ?? 'mouse';
  }
}

beforeEach(() => {
  gpu.render.mockReset();
  gpu.dispose.mockClear();
  gpu.lose.mockClear();
  pendingFrame = undefined;
  vi.stubGlobal('requestAnimationFrame', vi.fn((callback: FrameRequestCallback) => { pendingFrame = callback; return 1; }));
  vi.stubGlobal('cancelAnimationFrame', vi.fn(() => { pendingFrame = undefined; }));
  vi.stubGlobal('PointerEvent', TestPointerEvent);
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} });
  const matchMedia = window.matchMedia;
  vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({ ...matchMedia(query), matches: query.includes('hover: hover') }));
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
  host = document.createElement('div');
  host.className = 'home-hero';
  Object.defineProperties(host, { clientWidth: { value: 1000 }, clientHeight: { value: 600 } });
  host.getBoundingClientRect = () => new DOMRect(0, 0, 1000, 600);
  document.body.appendChild(host);
});

afterEach(() => {
  host.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function tick() {
  const callback = pendingFrame;
  if (!callback) throw new Error('Expected an animation frame');
  callback(performance.now() + 100);
}

function camera() {
  const value: unknown = gpu.render.mock.calls.at(-1)?.[1];
  if (!(value instanceof THREE.OrthographicCamera)) throw new Error('Missing diorama camera');
  return value;
}

describe('midnight renderer controls', () => {
  it('advances travel with active frames and resets it under reduced motion', () => {
    const controller = mountMidnightDiorama(host, { reducedMotion: false, onError: vi.fn() });
    try {
      const scene = gpu.render.mock.calls.at(-1)?.[0];
      if (!(scene instanceof THREE.Scene)) throw new Error('Missing scene');
      const wheel = scene.getObjectByName('travel-wheel');
      const tile = scene.getObjectByName('travel-trackside');
      tick();
      expect(wheel?.rotation.z).toBeLessThan(0);
      expect(tile?.position.x).toBeLessThan(0);
      controller.setReducedMotion(true);
      expect(wheel?.rotation.z).toBe(0);
      expect(tile?.position.x).toBe(0);
      expect(pendingFrame).toBeUndefined();
    } finally { controller.dispose(); }
  });
  it('starts in the requested weather and switches layers when the stage changes', () => {
    const controller = mountMidnightDiorama(host, { reducedMotion: true, weather: 'snow', onError: vi.fn() });
    try {
      const scene = gpu.render.mock.calls.at(-1)?.[0];
      if (!(scene instanceof THREE.Scene)) throw new Error('Missing scene');
      expect(scene.getObjectByName('weather-snow-near')?.visible).toBe(true);
      expect(scene.getObjectByName('weather-sparkle')?.visible).toBe(false);
      controller.setWeather('clear');
      expect(scene.getObjectByName('weather-snow-near')?.visible).toBe(false);
      expect(scene.getObjectByName('weather-sparkle')?.visible).toBe(true);
    } finally { controller.dispose(); }
  });

  it('extends the sky upward without changing the train scale or position above the scene bottom', () => {
    const original = mountMidnightDiorama(host, { reducedMotion: true, onError: vi.fn() });
    const point = new THREE.Vector3(2, 1, 0);
    const originalCamera = camera();
    originalCamera.updateMatrixWorld();
    const before = point.clone().project(originalCamera);
    const originalWidth = originalCamera.right - originalCamera.left;
    original.dispose();

    const skyHost = document.createElement('div');
    Object.defineProperties(skyHost, { clientWidth: { value: 1000 }, clientHeight: { value: 760 } });
    skyHost.getBoundingClientRect = () => new DOMRect(0, -160, 1000, 760);
    host.appendChild(skyHost);
    const extended = mountMidnightDiorama(skyHost, { reducedMotion: true, onError: vi.fn() });
    try {
      const extendedCamera = camera();
      extendedCamera.updateMatrixWorld();
      const after = point.clone().project(extendedCamera);
      expect(extendedCamera.right - extendedCamera.left).toBeCloseTo(originalWidth);
      expect(extendedCamera.top).toBeGreaterThan(originalCamera.top);
      expect(after.x).toBeCloseTo(before.x);
      expect((after.y + 1) * 760 / 2).toBeCloseTo((before.y + 1) * 600 / 2);
    } finally { extended.dispose(); }
  });

  it('keeps reduced motion static, then smoothly responds to a mouse when enabled', () => {
    const controller = mountMidnightDiorama(host, { reducedMotion: true, onError: vi.fn() });
    try {
      const start = camera().position.clone();
      expect(pendingFrame).toBeUndefined();
      controller.setReducedMotion(false);
      host.dispatchEvent(new TestPointerEvent('pointermove', { clientX: 1000, clientY: 0 }));
      tick();
      expect(camera().position.x).toBeGreaterThan(start.x);
      expect(camera().position.x).toBeLessThan(start.x + 0.55);
      controller.setReducedMotion(true);
      expect(camera().position).toEqual(start);
      expect(pendingFrame).toBeUndefined();
    } finally { controller.dispose(); }
  });

  it('leaves touch gestures uncaptured and disposes the canvas and shared GPU resources once', () => {
    const geometryDispose = vi.spyOn(THREE.BufferGeometry.prototype, 'dispose');
    const textureDispose = vi.spyOn(THREE.Texture.prototype, 'dispose');
    const controller = mountMidnightDiorama(host, { reducedMotion: false, onError: vi.fn() });
    const start = camera().position.clone();
    const touch = new TestPointerEvent('pointermove', { pointerType: 'touch', clientX: 1000, clientY: 0, cancelable: true });
    host.dispatchEvent(touch);
    tick();
    expect(touch.defaultPrevented).toBe(false);
    expect(camera().position).toEqual(start);
    controller.dispose();
    controller.dispose();
    const renders = gpu.render.mock.calls.length;
    controller.setReducedMotion(true);
    expect(gpu.render).toHaveBeenCalledTimes(renders);
    expect(host.querySelector('canvas')).toBeNull();
    expect(gpu.dispose).toHaveBeenCalledOnce();
    expect(gpu.lose).toHaveBeenCalledOnce();
    expect(geometryDispose).toHaveBeenCalled();
    expect(textureDispose).toHaveBeenCalled();
    expect(pendingFrame).toBeUndefined();
  });

  it('reports a lost graphics context and stops rendering', () => {
    const onError = vi.fn();
    const controller = mountMidnightDiorama(host, { reducedMotion: false, onError });
    host.querySelector('canvas')?.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ message: 'Miniature WebGL context lost.' }));
    expect(pendingFrame).toBeUndefined();
    expect(host.querySelector('canvas')).toBeNull();
    controller.dispose();
    expect(gpu.dispose).toHaveBeenCalledOnce();
  });

  it('cleans up partial initialization when the first render fails', () => {
    gpu.render.mockImplementationOnce(() => { throw new Error('Render failed'); });
    expect(() => mountMidnightDiorama(host, { reducedMotion: false, onError: vi.fn() })).toThrow('Render failed');
    expect(host.querySelector('canvas')).toBeNull();
    expect(gpu.dispose).toHaveBeenCalledOnce();
  });
});
