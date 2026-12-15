import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createMidnightMiniature, createMidnightTravel } from '../src/components/scene/midnightMiniature';

function release(model: THREE.Group) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  model.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    geometries.add(object.geometry);
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) materials.add(material);
  });
  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((material) => {
    if (material instanceof THREE.MeshStandardMaterial) material.map?.dispose();
    material.dispose();
  });
}

describe('original midnight miniature', () => {
  it('tracks a fixed train while turning wheels, cycling rods and moving evenly spaced scenery', () => {
    const model = createMidnightMiniature();
    const update = createMidnightTravel(model);
    try {
      const locomotive = model.getObjectByName('Handcrafted midnight locomotive');
      const wheel = model.getObjectByName('travel-wheel');
      const rod = model.getObjectByName('travel-connecting-rod');
      if (!locomotive || !wheel || !rod) throw new Error('Missing travel parts');
      const rodStart = rod.position.clone();
      update(10, false);
      expect(locomotive.position.x).toBe(0);
      expect(wheel.rotation.z).toBeCloseTo(-4.2 / 0.57);
      expect(rod.position).not.toEqual(rodStart);
      for (const time of [0, 45, 100, 255, 1000]) {
        update(time, false);
        const positions = model.children.filter((part) => part.name === 'travel-trackside').map((part) => part.position.x).sort((a, b) => a - b);
        expect(positions[1] - positions[0]).toBeCloseTo(24);
        expect(positions[2] - positions[1]).toBeCloseTo(24);
      }
      update(1000, true);
      expect(wheel.rotation.z).toBe(0);
      expect(rod.position).toEqual(rodStart);
      expect(model.children[0].position.x).toBe(0);
    } finally { release(model); }
  });
  it('builds a dimensional locomotive with warm windows, midnight-blue paint and reusable geometry', () => {
    const model = createMidnightMiniature();
    try {
      const engine = model.getObjectByName('Handcrafted midnight locomotive');
      if (!engine) throw new Error('Missing locomotive');
      const size = new THREE.Box3().setFromObject(engine).getSize(new THREE.Vector3());
      expect(size.x).toBeGreaterThan(7);
      expect(size.y).toBeGreaterThan(2.5);
      expect(size.z).toBeGreaterThan(1.7);
      const meshes: THREE.Mesh[] = [];
      model.traverse((object) => { if (object instanceof THREE.Mesh) meshes.push(object); });
      expect(meshes.length).toBeGreaterThan(100);
      expect(new Set(meshes.map((mesh) => mesh.geometry)).size).toBeLessThan(meshes.length / 2);
      const paints = meshes.flatMap((mesh) => Array.isArray(mesh.material) ? mesh.material : [mesh.material]);
      expect(paints.some((material) => material instanceof THREE.MeshStandardMaterial && material.color.getHexString() === '10243d')).toBe(true);
      expect(paints.some((material) => material instanceof THREE.MeshStandardMaterial && material.color.getHexString() === '090e16' && material.roughness >= 0.8)).toBe(true);
      expect(paints.some((material) => material instanceof THREE.MeshStandardMaterial && material.emissive.getHexString() === 'ff8b24')).toBe(true);
    } finally { release(model); }
  });

  it('creates its tactile texture deterministically without external image requests', () => {
    const first = createMidnightMiniature();
    const second = createMidnightMiniature();
    try {
      const texture = (model: THREE.Group) => {
        const mesh = model.children[0].children[0];
        if (!(mesh instanceof THREE.Mesh) || !(mesh.material instanceof THREE.MeshStandardMaterial)) throw new Error('Missing platform material');
        const map = mesh.material.map;
        if (!(map instanceof THREE.DataTexture)) throw new Error('Missing procedural texture');
        return map;
      };
      expect(texture(first)).toBeInstanceOf(THREE.DataTexture);
      expect(texture(first)?.image.data).toEqual(texture(second)?.image.data);
    } finally { release(first); release(second); }
  });
});
