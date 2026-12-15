import * as THREE from 'three';

function randomSource() {
  let state = 1225;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function rainGeometry(scene: THREE.Scene, count: number, name: string) {
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 6);
  const colors = new Float32Array(count * 6);
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3).setUsage(THREE.DynamicDrawUsage));
  const material = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending });
  const lines = new THREE.LineSegments(geometry, material);
  lines.name = name;
  lines.frustumCulled = false;
  scene.add(lines);
  return { geometry, positions, colors };
}

function collisionSurfaces(scene: THREE.Scene) {
  scene.updateMatrixWorld(true);
  const meshes: THREE.Mesh[] = [];
  scene.traverse((object) => {
    if (object instanceof THREE.Mesh && object.visible) meshes.push(object);
  });
  return meshes;
}

function createDrops(scene: THREE.Scene, count: number, originHeight: number) {
  const random = randomSource();
  const meshes = collisionSurfaces(scene);
  const ray = new THREE.Raycaster();
  const normalMatrix = new THREE.Matrix3();
  return Array.from({ length: count }, () => {
    const origin = new THREE.Vector3(random() * 48 - 30, originHeight + random() * 5, random() * 30 - 12);
    const direction = new THREE.Vector3(-0.13 - random() * 0.12, -1, 0.015 + random() * 0.035).normalize();
    ray.set(origin, direction);
    const hit = ray.intersectObjects(meshes, false)[0];
    const distance = hit?.distance ?? (origin.y + 1) / -direction.y;
    const end = origin.clone().addScaledVector(direction, distance);
    const normal = hit?.face ? hit.face.normal.clone().applyNormalMatrix(normalMatrix.getNormalMatrix(hit.object.matrixWorld)) : new THREE.Vector3(0, 1, 0);
    const tangent = new THREE.Vector3().crossVectors(normal, new THREE.Vector3(0, 0, 1)).normalize();
    if (tangent.lengthSq() < 0.1) tangent.set(1, 0, 0);
    const bitangent = new THREE.Vector3().crossVectors(normal, tangent);
    let surface: THREE.Object3D | null = hit?.object ?? null;
    while (surface && surface.name !== 'travel-trackside') surface = surface.parent;
    return {
      origin, direction, distance, end, normal, tangent, bitangent,
      surface, startX: surface?.position.x ?? 0,
      hit: Boolean(hit),
      speed: 9 + random() * 12, length: 0.12 + random() ** 2 * 0.65,
      offset: random() * distance, angle: random() * Math.PI * 2,
      brightness: 0.3 + random() * 0.6,
    };
  });
}

/** Raycasts rain once; trackside rain and impact paths follow their translating surface tiles. */
export function createMidnightRain(scene: THREE.Scene, options: { count?: number; originHeight?: number } = {}) {
  const drops = createDrops(scene, options.count ?? 2400, options.originHeight ?? 16);
  const rain = rainGeometry(scene, drops.length, 'storm-rain');
  const splashes = rainGeometry(scene, drops.length * 3, 'storm-rain-impacts');
  const head = new THREE.Vector3();
  const tail = new THREE.Vector3();
  const point = new THREE.Vector3();
  const color = new THREE.Color('#a9cce9');
  let surfaceOffset = 0;

  function updateSplashes(drop: typeof drops[number], index: number, age: number, reduced: boolean) {
    const life = 0.23;
    const active = drop.hit && age < life && !reduced;
    for (let spray = 0; spray < 3; spray++) {
      const offset = (index * 3 + spray) * 6;
      const angle = drop.angle + spray * Math.PI * 2 / 3;
      for (let vertex = 0; vertex < 2; vertex++) {
        const t = active ? Math.max(0, age - vertex * 0.035) : 0;
        point.copy(drop.end).addScaledVector(drop.normal, 0.015 + Math.max(0, t * 1.8 - t * t * 7.5));
        point.x += surfaceOffset;
        point.addScaledVector(drop.tangent, Math.cos(angle) * t * 0.9);
        point.addScaledVector(drop.bitangent, Math.sin(angle) * t * 0.9);
        point.toArray(splashes.positions, offset + vertex * 3);
        const brightness = active ? (1 - age / life) * 0.55 : 0;
        splashes.colors.set([color.r * brightness, color.g * brightness, color.b * brightness], offset + vertex * 3);
      }
    }
  }

  return (time: number, reduced: boolean, amount = 1) => {
    // Lower amounts keep only the first share of drops, so rain thins to a drizzle without re-raycasting.
    const visibleDrops = drops.length * Math.min(1, Math.max(0, amount));
    const strength = amount > 0 ? 0.55 + 0.45 * Math.min(1, amount) : 0;
    drops.forEach((drop, index) => {
      surfaceOffset = drop.surface ? drop.surface.position.x - drop.startX : 0;
      const travelled = ((reduced ? 0 : time) * drop.speed + drop.offset) % drop.distance;
      head.copy(drop.origin).addScaledVector(drop.direction, travelled);
      tail.copy(drop.origin).addScaledVector(drop.direction, Math.max(0, travelled - drop.length));
      head.x += surfaceOffset;
      tail.x += surfaceOffset;
      head.toArray(rain.positions, index * 6);
      tail.toArray(rain.positions, index * 6 + 3);
      const shown = index < visibleDrops;
      const fade = shown ? Math.min(1, travelled / 1.5) * drop.brightness * strength : 0;
      for (let vertex = 0; vertex < 2; vertex++) {
        const value = fade * (vertex === 0 ? 1 : 0.25);
        rain.colors.set([color.r * value, color.g * value, color.b * value], index * 6 + vertex * 3);
      }
      updateSplashes(drop, index, travelled / drop.speed, reduced || !shown);
    });
    // Fog would tint unlit drops into faint streaks, so hidden drops are left out of the draw entirely.
    const drawn = Math.floor(visibleDrops);
    rain.geometry.setDrawRange(0, drawn * 2);
    splashes.geometry.setDrawRange(0, drawn * 6);
    for (const layer of [rain, splashes]) {
      layer.geometry.attributes.position.needsUpdate = true;
      layer.geometry.attributes.color.needsUpdate = true;
    }
  };
}
