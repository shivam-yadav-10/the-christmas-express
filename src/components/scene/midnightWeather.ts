import * as THREE from 'three';
import type { HomeWeather } from '../../game/dashboard';

/** How much of each weather layer is showing. Blended over a few seconds when progress changes. */
export interface WeatherMix {
  snow: number;
  rain: number;
  storm: number;
  sparkle: number;
}

export const WEATHER_MIX: Record<HomeWeather, WeatherMix> = {
  snow: { snow: 1, rain: 0, storm: 0, sparkle: 0 },
  rain: { snow: 0, rain: 1, storm: 1, sparkle: 0 },
  dawn: { snow: 0, rain: 0.2, storm: 0, sparkle: 0 },
  clear: { snow: 0, rain: 0, storm: 0, sparkle: 1 },
};

interface Palette {
  fog: string; fogDensity: number;
  sky: string; ground: string; ambient: number;
  key: string; keyIntensity: number;
  fill: string; fillIntensity: number;
  rim: string; rimIntensity: number;
  windows: number; exposure: number;
}

const PALETTES: Record<HomeWeather, Palette> = {
  snow: { fog: '#1b2836', fogDensity: 0.03, sky: '#9fb4cf', ground: '#0a0f18', ambient: 0.32, key: '#d3e2f5', keyIntensity: 0.6, fill: '#a7b8d4', fillIntensity: 0.15, rim: '#8eb2d4', rimIntensity: 0.9, windows: 1.35, exposure: 1.08 },
  rain: { fog: '#0b171d', fogDensity: 0.027, sky: '#496382', ground: '#010208', ambient: 0.18, key: '#8daed5', keyIntensity: 0.55, fill: '#8395b2', fillIntensity: 0.1, rim: '#527fa0', rimIntensity: 0.85, windows: 1.1, exposure: 1.05 },
  dawn: { fog: '#5e3b4a', fogDensity: 0.026, sky: '#f2a77c', ground: '#1a1020', ambient: 0.4, key: '#ffa66e', keyIntensity: 1.15, fill: '#ffc896', fillIntensity: 0.5, rim: '#ff8f6b', rimIntensity: 0.9, windows: 0.95, exposure: 1.15 },
  clear: { fog: '#a6cdf0', fogDensity: 0.011, sky: '#b8dcff', ground: '#7d8a5c', ambient: 2.1, key: '#fff5e2', keyIntensity: 2.8, fill: '#ffd9a0', fillIntensity: 1, rim: '#cfe6ff', rimIntensity: 1.3, windows: 2.4, exposure: 1.55 },
};

export interface WeatherLights {
  ambient: THREE.HemisphereLight;
  key: THREE.DirectionalLight;
  fill: THREE.DirectionalLight;
  rim: THREE.DirectionalLight;
}

function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function softDot() {
  const size = 32;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const distance = Math.hypot((x - 15.5) / 15.5, (y - 15.5) / 15.5);
    data.set([255, 255, 255, Math.round(Math.max(0, 1 - distance) ** 1.6 * 255)], (y * size + x) * 4);
  }
  const texture = new THREE.DataTexture(data, size, size);
  texture.needsUpdate = true;
  return texture;
}

interface FieldOptions { name: string; count: number; size: number; color: string; opacity: number; speed: [number, number]; sway: number; rise?: boolean; seed: number }

/** A drifting field of soft points (snowflakes, or rising festive sparks). Deterministic so reduced motion stays still. */
function particleField(scene: THREE.Scene, texture: THREE.Texture, options: FieldOptions) {
  const random = seeded(options.seed);
  const bottom = -1;
  const height = 17;
  const flakes = Array.from({ length: options.count }, () => ({
    x: random() * 48 - 30, z: random() * 30 - 12, offset: random() * height,
    speed: options.speed[0] + random() * (options.speed[1] - options.speed[0]),
    phase: random() * Math.PI * 2, wobble: 0.4 + random() * 0.8,
  }));
  const positions = new Float32Array(flakes.length * 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
  const material = new THREE.PointsMaterial({ map: texture, color: options.color, size: options.size, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const points = new THREE.Points(geometry, material);
  points.name = options.name;
  points.frustumCulled = false;
  points.visible = false;
  scene.add(points);
  return (time: number, reduced: boolean, amount: number) => {
    points.visible = amount > 0.01;
    material.opacity = options.opacity * amount;
    if (!points.visible) return;
    const clock = reduced ? 0 : time;
    flakes.forEach((flake, index) => {
      const travelled = (clock * flake.speed + flake.offset) % height;
      const y = options.rise ? bottom + travelled : bottom + height - travelled;
      const drift = Math.sin(clock * flake.wobble + flake.phase) * options.sway;
      positions.set([flake.x + drift - travelled * 0.12, y, flake.z + Math.cos(clock * flake.wobble * 0.7 + flake.phase) * options.sway * 0.5], index * 3);
    });
    geometry.attributes.position.needsUpdate = true;
  };
}

/** Adds snow and celebration layers and returns a per-frame updater plus a palette blender. */
export function createMidnightWeather(scene: THREE.Scene, lights: WeatherLights, renderer: THREE.WebGLRenderer, initial: HomeWeather) {
  const texture = softDot();
  const snowNear = particleField(scene, texture, { name: 'weather-snow-near', count: 900, size: 10, color: '#f4f8ff', opacity: 1, speed: [0.7, 1.3], sway: 0.45, seed: 25 });
  const snowFar = particleField(scene, texture, { name: 'weather-snow-far', count: 1400, size: 5.5, color: '#dce7f7', opacity: 0.85, speed: [0.45, 0.9], sway: 0.3, seed: 1225 });
  const sparkle = particleField(scene, texture, { name: 'weather-sparkle', count: 320, size: 5.5, color: '#ffd98a', opacity: 0.9, speed: [0.25, 0.6], sway: 0.6, rise: true, seed: 2412 });
  const windows: THREE.MeshStandardMaterial[] = [];
  scene.traverse((object) => {
    if (object instanceof THREE.Mesh && object.material instanceof THREE.MeshStandardMaterial && object.material.name === 'train-window-glass' && !windows.includes(object.material)) windows.push(object.material);
  });
  const fog = scene.fog instanceof THREE.FogExp2 ? scene.fog : null;
  const mix: WeatherMix = { ...WEATHER_MIX[initial] };
  const current = { ...PALETTES[initial] };
  const colors = {
    fog: new THREE.Color(current.fog), sky: new THREE.Color(current.sky), ground: new THREE.Color(current.ground),
    key: new THREE.Color(current.key), fill: new THREE.Color(current.fill), rim: new THREE.Color(current.rim),
  };
  const target = new THREE.Color();
  let weather = initial;

  function apply() {
    if (fog) { fog.color.copy(colors.fog); fog.density = current.fogDensity; }
    lights.ambient.color.copy(colors.sky);
    lights.ambient.groundColor.copy(colors.ground);
    lights.ambient.intensity = current.ambient;
    lights.key.color.copy(colors.key);
    lights.key.intensity = current.keyIntensity;
    lights.fill.color.copy(colors.fill);
    lights.fill.intensity = current.fillIntensity;
    lights.rim.color.copy(colors.rim);
    lights.rim.intensity = current.rimIntensity;
    windows.forEach((material) => { material.emissiveIntensity = current.windows; });
    renderer.toneMappingExposure = current.exposure;
  }

  /** Moves every layer toward the chosen weather; `blend` of 1 snaps. */
  function settle(blend: number) {
    const goal = PALETTES[weather];
    const goalMix = WEATHER_MIX[weather];
    (Object.keys(mix) as (keyof WeatherMix)[]).forEach((key) => { mix[key] += (goalMix[key] - mix[key]) * blend; });
    (['fogDensity', 'ambient', 'keyIntensity', 'fillIntensity', 'rimIntensity', 'windows', 'exposure'] as const).forEach((key) => { current[key] += (goal[key] - current[key]) * blend; });
    (Object.keys(colors) as (keyof typeof colors)[]).forEach((key) => colors[key].lerp(target.set(goal[key]), blend));
    apply();
  }

  apply();
  return {
    mix,
    setWeather(next: HomeWeather) { weather = next; },
    settle,
    update(time: number, reduced: boolean) {
      snowNear(time, reduced, mix.snow);
      snowFar(time, reduced, mix.snow);
      sparkle(time, reduced, mix.sparkle);
    },
  };
}
