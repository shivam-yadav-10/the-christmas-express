import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createMidnightStorm, stormCues } from '../src/components/scene/midnightStorm';
import { createMidnightMiniature } from '../src/components/scene/midnightMiniature';

function release(scene: THREE.Scene) {
  scene.traverse((object) => {
    if (object instanceof THREE.Mesh || object instanceof THREE.Line) {
      object.geometry.dispose();
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach((material) => {
        if (material instanceof THREE.MeshStandardMaterial) material.map?.dispose();
        material.dispose();
      });
    }
  });
}

describe('midnight storm', () => {
  it('disables lightning, flicker and apparitions under reduced motion at every cue', () => {
    for (let time = 0; time < 100; time += 0.1) expect(stormCues(time, true)).toEqual({ lightning: 0, apparition: 0, lamp: 1 });
  });

  it('spaces single smooth lightning pulses at least 27 seconds apart without a strobe', () => {
    const starts: number[] = [];
    let active = false;
    for (let time = 0; time < 100; time += 0.01) {
      const value = stormCues(time, false).lightning;
      if (value > 0 && !active) starts.push(time);
      active = value > 0;
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(1);
    }
    expect(starts.length).toBeGreaterThan(2);
    starts.slice(1).forEach((start, index) => expect(start - starts[index]).toBeGreaterThan(27));
    expect(stormCues(4.9, false).lightning).toBeCloseTo(1);
    expect(stormCues(0, false).lightning).toBe(0);
  });

  it('briefly fades figures in and out with long empty intervals', () => {
    expect(stormCues(20, false).apparition).toBe(0);
    expect(stormCues(23, false).apparition).toBeCloseTo(1);
    expect(stormCues(27, false).apparition).toBe(0);
    expect(stormCues(35, false).apparition).toBe(0);
  });

  it('moves heavy rain through 3D space and resets all effects when reduced motion is enabled', () => {
    const scene = new THREE.Scene();
    scene.add(createMidnightMiniature());
    const update = createMidnightStorm(scene);
    try {
      update(0, false);
      const rain = scene.getObjectByName('storm-rain');
      if (!(rain instanceof THREE.LineSegments)) throw new Error('Missing rain field');
      const before = [...rain.geometry.attributes.position.array];
      expect(before).toHaveLength(14400);
      update(23, false);
      expect([...rain.geometry.attributes.position.array]).not.toEqual(before);
      const figure = scene.getObjectByName('storm-window-figure-0');
      expect(figure?.visible).toBe(true);
      const lightning = scene.getObjectByName('storm-lightning');
      if (!(lightning instanceof THREE.DirectionalLight)) throw new Error('Missing lightning');
      update(4.9, false);
      expect(lightning.intensity).toBe(5);
      const bolt = scene.getObjectByName('storm-lightning-bolt');
      if (!(bolt instanceof THREE.Line)) throw new Error('Missing bolt');
      const camera = new THREE.OrthographicCamera(-7.01, 7.01, 3.85, -3.85, 0.1, 100);
      camera.position.set(11.5, 6.8, 13);
      camera.lookAt(-2.4, 1.65, 0);
      camera.updateMatrixWorld();
      const vertices = bolt.geometry.attributes.position;
      const visible = Array.from({ length: vertices.count }, (_, index) => new THREE.Vector3().fromBufferAttribute(vertices, index).project(camera));
      expect(visible.filter((point) => Math.abs(point.x) < 1 && Math.abs(point.y) < 1).length).toBeGreaterThanOrEqual(4);
      update(99, true);
      expect(lightning.intensity).toBe(0);
      expect(figure?.visible).toBe(false);
      expect([...rain.geometry.attributes.position.array]).toEqual(before);
      scene.traverse((object) => {
        if (object.name === 'storm-lantern-light' && object instanceof THREE.PointLight) expect(object.intensity).toBe(18);
        if (object.name === 'storm-lantern-light' && object instanceof THREE.SpotLight) expect(object.intensity).toBe(38);
      });
    } finally { release(scene); }
  });

  it('calms the storm outside the rain stages: no lightning, flicker or figures, and only a drizzle', () => {
    const scene = new THREE.Scene();
    scene.add(createMidnightMiniature());
    const update = createMidnightStorm(scene);
    try {
      update(23, false, { rain: 0.2, storm: 0 });
      expect(scene.getObjectByName('storm-window-figure-0')?.visible).toBe(false);
      update(4.9, false, { rain: 0.2, storm: 0 });
      const lightning = scene.getObjectByName('storm-lightning');
      if (!(lightning instanceof THREE.DirectionalLight)) throw new Error('Missing lightning');
      expect(lightning.intensity).toBe(0);
      const rain = scene.getObjectByName('storm-rain');
      if (!(rain instanceof THREE.LineSegments)) throw new Error('Missing rain field');
      const colors = rain.geometry.attributes.color.array;
      const lit = Array.from({ length: colors.length / 6 }, (_, drop) => colors[drop * 6] + colors[drop * 6 + 1] + colors[drop * 6 + 2] > 0).filter(Boolean).length;
      expect(lit).toBeGreaterThan(0);
      expect(lit).toBeLessThanOrEqual(2400 * 0.2);
    } finally { release(scene); }
  });
});
