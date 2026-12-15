import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createMidnightRain } from '../src/components/scene/midnightRain';

function layer(scene: THREE.Scene, name: string) {
  const object = scene.getObjectByName(name);
  if (!(object instanceof THREE.LineSegments)) throw new Error(`Missing ${name}`);
  return object;
}

function release(scene: THREE.Scene) {
  scene.traverse((object) => {
    if (!(object instanceof THREE.Mesh || object instanceof THREE.Line)) return;
    object.geometry.dispose();
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) material.dispose();
  });
}

describe('volumetric rain', () => {
  it('keeps trackside rain and impact contacts attached to moving scenery', () => {
    const scene = new THREE.Scene();
    const tile = new THREE.Group();
    tile.name = 'travel-trackside';
    const roof = new THREE.Mesh(new THREE.BoxGeometry(200, 1, 200), new THREE.MeshBasicMaterial());
    roof.position.y = 2.5;
    tile.add(roof);
    scene.add(tile);
    const update = createMidnightRain(scene);
    try {
      update(0, false);
      const rain = layer(scene, 'storm-rain').geometry.attributes.position;
      const impacts = layer(scene, 'storm-rain-impacts').geometry.attributes.position;
      const rainX = rain.getX(0);
      const impactX = impacts.getX(0);
      tile.position.x = -2;
      update(0, false);
      expect(rain.getX(0)).toBeCloseTo(rainX - 2);
      expect(impacts.getX(0)).toBeCloseTo(impactX - 2);
      expect(rain.getY(0)).toBeGreaterThanOrEqual(3);
    } finally { release(scene); }
  });
  it('scatters drops independently across depth with varied streak lengths and angles', () => {
    const scene = new THREE.Scene();
    const update = createMidnightRain(scene);
    try {
      update(0, false);
      const positions = layer(scene, 'storm-rain').geometry.attributes.position;
      const lengths = new Set<number>();
      const angles = new Set<number>();
      const xs: number[] = [];
      const zs: number[] = [];
      for (let index = 0; index < positions.count; index += 2) {
        const head = new THREE.Vector3().fromBufferAttribute(positions, index);
        const tail = new THREE.Vector3().fromBufferAttribute(positions, index + 1);
        const delta = head.clone().sub(tail);
        xs.push(head.x); zs.push(head.z);
        lengths.add(Math.round(delta.length() * 100));
        if (delta.y) angles.add(Math.round(delta.x / delta.y * 1000));
      }
      expect(lengths.size).toBeGreaterThan(45);
      expect(angles.size).toBeGreaterThan(75);
      expect(Math.max(...zs) - Math.min(...zs)).toBeGreaterThan(28);
      const meanX = xs.reduce((sum, value) => sum + value, 0) / xs.length;
      const meanZ = zs.reduce((sum, value) => sum + value, 0) / zs.length;
      let covariance = 0; let varianceX = 0; let varianceZ = 0;
      xs.forEach((value, index) => {
        covariance += (value - meanX) * (zs[index] - meanZ);
        varianceX += (value - meanX) ** 2;
        varianceZ += (zs[index] - meanZ) ** 2;
      });
      expect(Math.abs(covariance / Math.sqrt(varianceX * varianceZ))).toBeLessThan(0.08);
    } finally { release(scene); }
  });

  it('ends drops at the roof surface and creates splashes above it, never through it', () => {
    const scene = new THREE.Scene();
    const roof = new THREE.Mesh(new THREE.BoxGeometry(200, 1, 200), new THREE.MeshBasicMaterial());
    roof.position.y = 2.5;
    scene.add(roof);
    const update = createMidnightRain(scene);
    try {
      let impacts = 0;
      for (const time of [0, 0.3, 1, 2.7, 7.5]) {
        update(time, false);
        const rain = layer(scene, 'storm-rain').geometry.attributes.position;
        for (let index = 0; index < rain.count; index++) expect(rain.getY(index)).toBeGreaterThanOrEqual(3);
        const splashes = layer(scene, 'storm-rain-impacts').geometry;
        for (let index = 0; index < splashes.attributes.position.count; index++) {
          expect(splashes.attributes.position.getY(index)).toBeGreaterThan(3);
          if (splashes.attributes.color.getX(index) > 0) impacts++;
        }
      }
      expect(impacts).toBeGreaterThan(100);
      update(100, true);
      const colors = layer(scene, 'storm-rain-impacts').geometry.attributes.color.array;
      expect([...colors].every((value) => value === 0)).toBe(true);
    } finally { release(scene); }
  });
});
