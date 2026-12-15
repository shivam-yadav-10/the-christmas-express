import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createMidnightRain } from '../src/components/scene/midnightRain';
import { createManifestRainSurfaces } from '../src/pages/manifestRainSurfaces';

describe('Manifest rain panel collisions', () => {
  it('projects visible panel tops and creates splashes above their edges', () => {
    const scene = new THREE.Scene();
    const release = createManifestRainSurfaces(scene, [
      new DOMRect(100, 200, 400, 300),
      new DOMRect(700, 500, 300, 200),
      new DOMRect(100, 900, 200, 100),
    ], 1000, 800);
    expect(scene.children).toHaveLength(2);
    const update = createMidnightRain(scene, { count: 1100, originHeight: 22 });
    const rain = scene.getObjectByName('storm-rain');
    const splashes = scene.getObjectByName('storm-rain-impacts');
    if (!(rain instanceof THREE.LineSegments) || !(splashes instanceof THREE.LineSegments)) throw new Error('Missing rain layers');
    expect(rain.geometry.attributes.position.count).toBe(2200);
    try {
      let active = 0;
      for (let time = 0; time < 5; time += 0.1) {
        update(time, false);
        const positions = splashes.geometry.attributes.position;
        const colors = splashes.geometry.attributes.color;
        for (let i = 0; i < positions.count; i++) {
          if (colors.getX(i) === 0) continue;
          const x = positions.getX(i);
          const y = positions.getY(i);
          const first = x >= -9.25 && x <= 0.25 && y >= 13.5 && y <= 13.7;
          const second = x >= 4.25 && x <= 11.5 && y >= 6.75 && y <= 6.95;
          expect(first || second, `splash at ${x}, ${y}`).toBe(true);
          active++;
        }
      }
      expect(active).toBeGreaterThan(20);
      update(0, true);
      expect([...splashes.geometry.attributes.color.array].every((value) => value === 0)).toBe(true);
    } finally {
      release();
      rain.geometry.dispose();
      splashes.geometry.dispose();
      (rain.material as THREE.Material).dispose();
      (splashes.material as THREE.Material).dispose();
    }
  });
});
