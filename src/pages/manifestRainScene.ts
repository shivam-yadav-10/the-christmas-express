import * as THREE from 'three';
import { createMidnightRain } from '../components/scene/midnightRain';
import { DURATION } from '../theme/motion';
import { createManifestRainSurfaces } from './manifestRainSurfaces';

export interface ManifestRainController {
  setReducedMotion(reduced: boolean): void;
  setSurfacesVisible(visible: boolean): void;
  dispose(): void;
}

/** Renders a lighter version of the homepage rain against the visible panel edges. */
export function mountManifestRain(host: HTMLElement, reducedMotion: boolean, surfacesVisible = true): ManifestRainController {
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-12, 12, 9, -9, 0.1, 100);
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  let frame = 0;
  let elapsed = 0;
  let previous = 0;
  let reduced = reducedMotion;
  let showSurfaces = surfacesVisible;
  let disposed = false;
  let rain: ReturnType<typeof createMidnightRain>;
  let clearSurfaces = () => {};
  let refreshTimer = 0;
  let entranceTimer = 0;
  const panels = Array.from(host.closest('.manifest-page')?.querySelectorAll('.manifest-panel') ?? []);
  const observer = new ResizeObserver(scheduleRefresh);

  function clearRain() {
    for (const name of ['storm-rain', 'storm-rain-impacts']) {
      const layer = scene.getObjectByName(name);
      if (layer instanceof THREE.LineSegments) {
        scene.remove(layer);
        layer.geometry.dispose();
        if (Array.isArray(layer.material)) layer.material.forEach((material) => material.dispose());
        else layer.material.dispose();
      }
    }
  }

  function refreshSurfaces() {
    if (disposed) return;
    clearRain();
    clearSurfaces();
    clearSurfaces = createManifestRainSurfaces(scene, showSurfaces ? panels.map((panel) => panel.getBoundingClientRect()) : [], window.innerWidth, window.innerHeight);
    rain = createMidnightRain(scene, { count: 1100, originHeight: 22 });
    draw();
  }

  function scheduleRefresh() {
    window.clearTimeout(refreshTimer);
    refreshTimer = window.setTimeout(refreshSurfaces, 120);
  }

  function draw() {
    rain(elapsed, reduced);
    renderer.render(scene, camera);
  }

  function resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    camera.left = -9 * width / height;
    camera.right = 9 * width / height;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height);
    draw();
    scheduleRefresh();
  }

  function animate(time: number) {
    if (disposed || reduced || document.hidden) { frame = 0; return; }
    if (previous && time - previous < 33) {
      frame = window.requestAnimationFrame(animate);
      return;
    }
    if (previous) elapsed += Math.min((time - previous) / 1000, 0.1);
    previous = time;
    draw();
    frame = window.requestAnimationFrame(animate);
  }

  function resume() {
    previous = 0;
    if (!disposed && !reduced && !document.hidden && !frame) frame = window.requestAnimationFrame(animate);
  }

  function lostContext(event: Event) {
    event.preventDefault();
    console.warn('Manifest rain could not be displayed: graphics context was lost.');
    dispose();
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    window.cancelAnimationFrame(frame);
    window.clearTimeout(refreshTimer);
    window.clearTimeout(entranceTimer);
    observer.disconnect();
    window.removeEventListener('resize', resize);
    window.removeEventListener('scroll', scheduleRefresh);
    document.removeEventListener('visibilitychange', resume);
    renderer.domElement.removeEventListener('webglcontextlost', lostContext);
    clearRain();
    clearSurfaces();
    renderer.dispose();
    renderer.domElement.remove();
  }

  try {
    camera.position.set(0, 9, 35);
    camera.lookAt(0, 9, 0);
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.setAttribute('aria-hidden', 'true');
    renderer.domElement.addEventListener('webglcontextlost', lostContext);
    host.appendChild(renderer.domElement);
    clearSurfaces = createManifestRainSurfaces(scene, showSurfaces ? panels.map((panel) => panel.getBoundingClientRect()) : [], window.innerWidth, window.innerHeight);
    rain = createMidnightRain(scene, { count: 1100, originHeight: 22 });
    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('scroll', scheduleRefresh, { passive: true });
    document.addEventListener('visibilitychange', resume);
    panels.forEach((panel) => observer.observe(panel));
    entranceTimer = window.setTimeout(scheduleRefresh, DURATION.base * 1000);
    resume();
  } catch (error) {
    dispose();
    throw error;
  }

  return {
    setSurfacesVisible(value) {
      if (showSurfaces === value || disposed) return;
      showSurfaces = value;
      refreshSurfaces();
    },
    setReducedMotion(value) {
      reduced = value;
      if (reduced) {
        window.cancelAnimationFrame(frame);
        frame = 0;
        draw();
      } else resume();
    },
    dispose,
  };
}
