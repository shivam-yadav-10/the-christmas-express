import { useEffect, useRef } from 'react';
import { useReducedMotion } from '../settings/settingsContext';
import { remToNumber } from '../lib/units';

type SnowDensity = 'sparse' | 'gentle';

/** Flakes per square rem of canvas area. Deliberately light: snow is an accent, not a blizzard. */
const DENSITY: Record<SnowDensity, number> = { sparse: 0.01, gentle: 0.02 };
const MAX_FLAKES = 160;
const FRAME_INTERVAL_MS = 1000 / 30;

interface Flake {
  x: number;
  y: number;
  radius: number;
  speed: number;
  drift: number;
  phase: number;
  alpha: number;
}

function createFlake(width: number, height: number, unit: number, anywhere: boolean): Flake {
  return {
    x: Math.random() * width,
    y: anywhere ? Math.random() * height : -unit,
    radius: (0.05 + Math.random() * 0.12) * unit,
    speed: (1 + Math.random() * 1.8) * unit,
    drift: (0.2 + Math.random() * 0.5) * unit,
    phase: Math.random() * Math.PI * 2,
    alpha: 0.35 + Math.random() * 0.5,
  };
}

/**
 * Sparse falling snow on a canvas, capped at 30 FPS and paused in hidden tabs.
 * Renders nothing in reduced-motion mode.
 */
export function SnowLayer({ density = 'sparse', className = '' }: { density?: SnowDensity; className?: string }) {
  const reducedMotion = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (reducedMotion) return undefined;
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return undefined;

    const unit = remToNumber(1);
    let width = 0;
    let height = 0;
    let flakes: Flake[] = [];
    let frame = 0;
    let last = 0;

    const resize = () => {
      const bounds = canvas.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = bounds.width;
      height = bounds.height;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      const target = Math.min(MAX_FLAKES, Math.round(((width * height) / (unit * unit)) * DENSITY[density]));
      flakes = flakes.slice(0, target);
      while (flakes.length < target) flakes.push(createFlake(width, height, unit, true));
    };

    const draw = (time: number) => {
      frame = window.requestAnimationFrame(draw);
      if (time - last < FRAME_INTERVAL_MS) return;
      const seconds = Math.min((time - last) / 1000, 0.1);
      last = time;
      context.clearRect(0, 0, width, height);
      context.fillStyle = '#faf3e1';
      for (const flake of flakes) {
        flake.y += flake.speed * seconds;
        flake.phase += seconds;
        const x = flake.x + Math.sin(flake.phase) * flake.drift;
        if (flake.y - flake.radius > height) Object.assign(flake, createFlake(width, height, unit, false));
        context.globalAlpha = flake.alpha;
        context.beginPath();
        context.arc(x, flake.y, flake.radius, 0, Math.PI * 2);
        context.fill();
      }
      context.globalAlpha = 1;
    };

    const start = () => {
      window.cancelAnimationFrame(frame);
      last = performance.now();
      frame = window.requestAnimationFrame(draw);
    };
    const onVisibility = () => (document.hidden ? window.cancelAnimationFrame(frame) : start());

    resize();
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
    observer?.observe(canvas);
    document.addEventListener('visibilitychange', onVisibility);
    if (!document.hidden) start();

    return () => {
      window.cancelAnimationFrame(frame);
      observer?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [reducedMotion, density]);

  if (reducedMotion) return null;
  return <canvas ref={canvasRef} aria-hidden="true" data-testid="snow-layer" className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} />;
}
