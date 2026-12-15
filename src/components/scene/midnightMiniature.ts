import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

type Position = readonly [number, number, number];

function paintTexture() {
  const data = new Uint8Array(64 * 64 * 4);
  let seed = 1225;
  for (let index = 0; index < data.length; index += 4) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const value = 210 + (seed % 46);
    data.set([value, value, value, 255], index);
  }
  const texture = new THREE.DataTexture(data, 64, 64);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 3);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function materials() {
  const texture = paintTexture();
  const metal = (color: string, roughness = 0.55, metalness = 0.35) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, map: texture });
  return {
    wine: metal('#10243d', 0.35, 0.5), cream: metal('#263c52', 0.4, 0.4),
    brass: metal('#8c836c', 0.32, 0.7), iron: metal('#0c121c', 0.3, 0.6),
    roof: metal('#101925', 0.45),
    wood: metal('#211c1c', 0.95, 0), stone: metal('#090e16', 0.82, 0.05),
    edge: metal('#202833', 0.75, 0.08), green: metal('#254d40', 0.95, 0),
    ribbon: metal('#b34244', 0.8, 0),
    glass: Object.assign(new THREE.MeshStandardMaterial({ color: '#af6b24', emissive: '#ff8b24', emissiveIntensity: 1.1, roughness: 0.32 }), { name: 'train-window-glass' }),
    lamp: new THREE.MeshStandardMaterial({ color: '#fff3cb', emissive: '#ffd691', emissiveIntensity: 3 }),
  };
}

class MiniatureBuilder {
  readonly paint = materials();
  readonly geometry = new Map<string, THREE.BufferGeometry>();

  private shape(key: string, create: () => THREE.BufferGeometry) {
    const cached = this.geometry.get(key);
    if (cached) return cached;
    const geometry = create();
    this.geometry.set(key, geometry);
    return geometry;
  }

  mesh(parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, position: Position) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...position);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  box(parent: THREE.Object3D, size: Position, position: Position, material: THREE.Material, radius = 0.04) {
    const key = `box-${size.join('-')}-${radius}`;
    const geometry = this.shape(key, () => new RoundedBoxGeometry(...size, 2, radius));
    return this.mesh(parent, geometry, material, position);
  }

  cylinder(parent: THREE.Object3D, radius: number, length: number, position: Position, material: THREE.Material) {
    const key = `cylinder-${radius}-${length}`;
    const geometry = this.shape(key, () => new THREE.CylinderGeometry(radius, radius, length, 24));
    return this.mesh(parent, geometry, material, position);
  }

  sphere(parent: THREE.Object3D, radius: number, position: Position, material: THREE.Material) {
    const key = `sphere-${radius}`;
    const geometry = this.shape(key, () => new THREE.SphereGeometry(radius, 12, 8));
    return this.mesh(parent, geometry, material, position);
  }

  pipe(parent: THREE.Object3D, points: Position[], material: THREE.Material, radius = 0.025) {
    const path = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)));
    return this.mesh(parent, new THREE.TubeGeometry(path, 16, radius, 6, false), material, [0, 0, 0]);
  }

  curvedRoof(parent: THREE.Group, length: number, position: Position) {
    const profile = new THREE.Shape();
    profile.moveTo(-1, 0);
    profile.quadraticCurveTo(0, 0.48, 1, 0);
    profile.lineTo(1, -0.1);
    profile.quadraticCurveTo(0, 0.28, -1, -0.1);
    profile.closePath();
    const geometry = new THREE.ExtrudeGeometry(profile, { depth: length, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.025, bevelSegments: 2, steps: 1, curveSegments: 12 });
    geometry.rotateY(Math.PI / 2);
    geometry.translate(-length / 2, 0, 0);
    return this.mesh(parent, geometry, this.paint.roof, position);
  }
}

function wheel(builder: MiniatureBuilder, parent: THREE.Group, x: number, z: number, radius: number) {
  const { iron, brass, wine } = builder.paint;
  const group = new THREE.Group();
  group.name = 'travel-wheel';
  group.userData.radius = radius;
  group.position.set(x, radius + 0.22, z);
  parent.add(group);
  builder.cylinder(group, radius, 0.13, [0, 0, 0], iron).rotation.x = Math.PI / 2;
  builder.cylinder(group, radius * 0.82, 0.15, [0, 0, 0], wine).rotation.x = Math.PI / 2;
  builder.cylinder(group, radius * 0.21, 0.21, [0, 0, 0], brass).rotation.x = Math.PI / 2;
  for (let spoke = 0; spoke < 5; spoke++) {
    const angle = spoke * Math.PI / 5;
    const piece = builder.box(group, [radius * 1.5, 0.045, 0.035], [0, 0, z > 0 ? 0.09 : -0.09], iron, 0.015);
    piece.rotation.z = angle;
  }
}

function boiler(builder: MiniatureBuilder, train: THREE.Group) {
  const { wine, brass, iron } = builder.paint;
  builder.cylinder(train, 0.71, 3.5, [1.25, 1.86, 0], wine).rotation.z = Math.PI / 2;
  for (const x of [-0.25, 0.65, 1.65, 2.7]) {
    builder.cylinder(train, 0.73, 0.055, [x, 1.86, 0], brass).rotation.z = Math.PI / 2;
  }
  builder.cylinder(train, 0.73, 0.3, [3, 1.86, 0], iron).rotation.z = Math.PI / 2;
  builder.cylinder(train, 0.64, 0.08, [3.19, 1.86, 0], iron).rotation.z = Math.PI / 2;
  builder.cylinder(train, 0.12, 0.13, [3.26, 1.86, 0], brass).rotation.z = Math.PI / 2;
  for (let rivet = 0; rivet < 16; rivet++) {
    const angle = rivet * Math.PI / 8;
    builder.sphere(train, 0.035, [3.25, 1.86 + Math.cos(angle) * 0.57, Math.sin(angle) * 0.57], brass);
  }
  builder.cylinder(train, 0.19, 0.64, [2.4, 2.72, 0], iron);
  builder.cylinder(train, 0.27, 0.1, [2.4, 3.07, 0], brass);
  builder.sphere(train, 0.25, [0.8, 2.54, 0], brass);
  builder.cylinder(train, 0.22, 0.2, [0.8, 2.5, 0], wine);
  builder.pipe(train, [[-0.4, 2.14, 0.72], [1.9, 2.14, 0.72], [2.5, 1.65, 0.72]], brass);
  builder.pipe(train, [[-0.4, 1.5, 0.66], [0.2, 1.1, 0.8], [2.8, 1.1, 0.8]], iron, 0.06);
}

function cab(builder: MiniatureBuilder, train: THREE.Group) {
  const { wine, cream, brass, glass, iron } = builder.paint;
  builder.box(train, [1.45, 1.72, 1.65], [-1.12, 1.94, 0], wine);
  builder.box(train, [1.5, 0.5, 1.69], [-1.12, 2.35, 0], cream);
  builder.curvedRoof(train, 1.8, [-1.12, 2.85, 0]);
  for (const z of [-0.85, 0.85]) {
    builder.box(train, [0.8, 0.72, 0.06], [-1.02, 2.23, z], brass);
    builder.box(train, [0.65, 0.58, 0.07], [-1.02, 2.23, z * 1.015], glass);
    builder.box(train, [0.035, 0.6, 0.08], [-1.02, 2.23, z * 1.03], cream);
    builder.box(train, [0.4, 0.17, 0.07], [-1.13, 1.46, z * 1.02], brass);
    builder.pipe(train, [[-1.72, 1.1, z], [-1.72, 2.55, z]], brass);
    for (const y of [0.63, 0.85, 1.07]) builder.box(train, [0.6, 0.07, 0.25], [-1.6, y, z], iron);
  }
}

function wreath(builder: MiniatureBuilder, parent: THREE.Group, position: Position) {
  const group = new THREE.Group();
  group.position.set(...position);
  parent.add(group);
  for (let leaf = 0; leaf < 16; leaf++) {
    const angle = leaf * Math.PI / 8;
    builder.sphere(group, 0.105, [0, Math.sin(angle) * 0.4, Math.cos(angle) * 0.4], builder.paint.green);
    if (leaf % 4 === 0) builder.sphere(group, 0.047, [0.1, Math.sin(angle) * 0.4, Math.cos(angle) * 0.4], builder.paint.ribbon);
  }
  for (const sign of [-1, 1]) {
    const bow = builder.box(group, [0.09, 0.12, 0.25], [0.1, -0.35, sign * 0.12], builder.paint.ribbon);
    bow.rotation.x = sign * 0.4;
  }
}

function engine(builder: MiniatureBuilder) {
  const train = new THREE.Group();
  const { iron, brass, wine, lamp, cream } = builder.paint;
  train.name = 'Handcrafted midnight locomotive';
  builder.box(train, [5.4, 0.24, 1.5], [0.7, 0.94, 0], iron);
  boiler(builder, train);
  cab(builder, train);
  for (const z of [-0.79, 0.79]) {
    for (const x of [-0.75, 0.4, 1.55]) wheel(builder, train, x, z, 0.57);
    wheel(builder, train, 2.7, z, 0.32);
    const rod = builder.box(train, [2.3, 0.09, 0.07], [0.4, 0.79, z * 1.14], brass);
    rod.name = 'travel-connecting-rod';
    builder.box(train, [4.1, 0.08, 0.28], [0.6, 1.14, z], wine);
    builder.cylinder(train, 0.1, 0.3, [3.5, 0.87, z * 0.7], iron).rotation.z = Math.PI / 2;
  }
  builder.box(train, [0.3, 0.27, 1.9], [3.45, 0.85, 0], wine);
  builder.box(train, [0.5, 0.17, 1.4], [3.52, 0.5, 0], iron);
  builder.cylinder(train, 0.2, 0.23, [3.2, 2.71, 0], brass).rotation.z = Math.PI / 2;
  builder.cylinder(train, 0.15, 0.025, [3.33, 2.71, 0], lamp).rotation.z = Math.PI / 2;
  wreath(builder, train, [3.3, 1.87, 0]);
  builder.box(train, [0.5, 0.18, 1.5], [-2.05, 0.9, 0], iron);
  builder.box(train, [1.5, 0.95, 1.65], [-2.85, 1.45, 0], wine);
  builder.box(train, [1.55, 0.17, 1.7], [-2.85, 1.96, 0], cream);
  for (const z of [-0.8, 0.8]) for (const x of [-3.3, -2.4]) wheel(builder, train, x, z, 0.32);
  const light = new THREE.PointLight('#ffcf89', 8, 6, 2);
  light.position.set(3.65, 2.7, 0);
  train.add(light);
  return train;
}

function carriage(builder: MiniatureBuilder, x: number) {
  const group = new THREE.Group();
  group.position.x = x;
  const { wine, cream, brass, glass, iron } = builder.paint;
  builder.box(group, [4.4, 1.65, 1.75], [0, 1.85, 0], wine, 0.1);
  builder.box(group, [4.45, 0.82, 1.79], [0, 2.13, 0], cream);
  builder.curvedRoof(group, 4.65, [0, 2.8, 0]);
  builder.box(group, [4.25, 0.2, 1.4], [0, 0.97, 0], iron);
  for (const z of [-0.92, 0.92]) {
    builder.box(group, [4.3, 0.04, 0.04], [0, 1.54, z], brass, 0.01);
    for (const window of [-1.62, -0.81, 0, 0.81, 1.62]) {
      builder.box(group, [0.62, 0.69, 0.06], [window, 2.15, z], brass);
      builder.box(group, [0.5, 0.57, 0.07], [window, 2.15, z * 1.02], glass);
      builder.box(group, [0.025, 0.59, 0.08], [window, 2.15, z * 1.03], cream, 0.01);
    }
    for (const wheelX of [-1.5, -0.95, 0.95, 1.5]) wheel(builder, group, wheelX, z * 0.87, 0.3);
  }
  builder.box(group, [0.5, 0.25, 0.4], [2.4, 0.94, 0], iron);
  for (const vent of [-1.3, 0, 1.3]) builder.box(group, [0.3, 0.09, 0.4], [vent, 3.03, 0], iron);
  return group;
}

function track(builder: MiniatureBuilder, scene: THREE.Group) {
  const { wood, iron, brass, stone } = builder.paint;
  builder.box(scene, [24, 0.3, 4], [-5, -0.05, 0], stone, 0.15);
  for (let x = -16; x < 7; x += 0.55) builder.box(scene, [0.17, 0.13, 2.6], [x, 0.13, 0], wood);
  for (const z of [-0.78, 0.78]) {
    builder.box(scene, [24, 0.12, 0.1], [-5, 0.24, z], iron, 0.02);
    builder.box(scene, [24, 0.025, 0.12], [-5, 0.31, z], brass, 0.01);
  }
}

function platformLamp(builder: MiniatureBuilder, parent: THREE.Group, x: number) {
  const { iron, brass, glass, roof } = builder.paint;
  const z = -2.6;
  builder.box(parent, [0.5, 0.2, 0.5], [x, 0.6, z], iron);
  builder.cylinder(parent, 0.055, 3.4, [x, 2.4, z], iron);
  builder.cylinder(parent, 0.12, 0.12, [x, 3.8, z], brass);
  const lanternMaterial = glass.clone();
  lanternMaterial.emissive.set('#ffb95e');
  lanternMaterial.emissiveIntensity = 5;
  const lantern = builder.box(parent, [0.32, 0.48, 0.32], [x, 4.12, z], lanternMaterial);
  lantern.name = 'storm-lantern-glass';
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.33, 0.25, 4), roof);
  cap.position.set(x, 4.48, z);
  cap.rotation.y = Math.PI / 4;
  parent.add(cap);
  const light = new THREE.PointLight('#ffc37a', 18, 4, 2);
  light.name = 'storm-lantern-light';
  light.position.set(x, 3.9, z);
  parent.add(light);
  const pool = new THREE.SpotLight('#ffbb68', 38, 4.5, Math.PI / 7, 0.95, 2);
  pool.name = 'storm-lantern-light';
  pool.position.set(x, 3.95, z);
  pool.target.position.set(x, 0.4, z);
  parent.add(pool, pool.target);
}

function station(builder: MiniatureBuilder, parent: THREE.Group) {
  const { stone, edge, wood, roof, cream, green } = builder.paint;
  builder.box(parent, [24, 0.6, 3.2], [-5, 0.12, -3.1], stone, 0.12);
  builder.box(parent, [24, 0.12, 0.25], [-5, 0.46, -1.62], edge);
  for (let x = -15; x < 7; x += 1.2) {
    builder.box(parent, [0.025, 0.01, 2.85], [x, 0.43, -3.15], wood, 0.005);
  }
  for (const x of [-10, -5, 0, 5]) platformLamp(builder, parent, x);
  builder.box(parent, [7, 2.7, 2.3], [-9, 1.77, -4.8], cream, 0.06);
  const roofPanel = builder.box(parent, [7.6, 0.2, 3.1], [-9, 3.35, -4.8], roof);
  roofPanel.rotation.x = 0.12;
  for (const x of [-11, -9, -7]) {
    builder.box(parent, [0.9, 1.3, 0.08], [x, 1.8, -3.61], wood);
    builder.box(parent, [0.7, 1.1, 0.09], [x, 1.8, -3.55], builder.paint.glass);
  }
  builder.pipe(parent, [[-12.5, 3.1, -3.2], [-10, 2.9, -3.2], [-8, 3.1, -3.2], [-5.5, 2.9, -3.2]], green, 0.09);
  for (const x of [-12, -11, -10, -9, -8, -7, -6]) builder.sphere(parent, 0.045, [x, 3, -3.07], builder.paint.lamp);
}

/** Builds an original model in world units; all geometry, materials and textures belong to the caller. */
export function createMidnightMiniature() {
  const builder = new MiniatureBuilder();
  const world = new THREE.Group();
  world.name = 'Christmas Express handcrafted miniature';
  for (const offset of [0, -24, 24]) {
    const scenery = new THREE.Group();
    scenery.name = 'travel-trackside';
    scenery.position.x = offset;
    scenery.userData.startX = offset;
    track(builder, scenery);
    station(builder, scenery);
    world.add(scenery);
  }
  world.add(engine(builder));
  world.add(carriage(builder, -6.1), carriage(builder, -11));
  const floor = builder.box(world, [200, 0.2, 200], [0, -0.4, 0], builder.paint.stone, 0);
  floor.receiveShadow = true;
  return world;
}

/** Camera-relative travel: scenery passes the tracked train in a seamless 24-unit loop. */
export function createMidnightTravel(model: THREE.Group) {
  const wheels: THREE.Object3D[] = [];
  const rods: Array<{ object: THREE.Object3D; origin: THREE.Vector3 }> = [];
  const tiles: THREE.Object3D[] = [];
  model.traverse((object) => {
    if (object.name === 'travel-wheel') wheels.push(object);
    if (object.name === 'travel-connecting-rod') rods.push({ object, origin: object.position.clone() });
    if (object.name === 'travel-trackside') tiles.push(object);
  });
  return (time: number, reduced: boolean) => {
    const distance = reduced ? 0 : time * 0.42;
    wheels.forEach((object) => { object.rotation.z = reduced ? 0 : -distance / object.userData.radius; });
    rods.forEach(({ object, origin }) => {
      const angle = -distance / 0.57;
      object.position.set(origin.x + Math.sin(angle) * 0.12, origin.y + (Math.cos(angle) - 1) * 0.12, origin.z);
    });
    tiles.forEach((object) => {
      const start = object.userData.startX;
      object.position.x = reduced ? start : ((start - distance + 36) % 72 + 72) % 72 - 36;
    });
    model.updateMatrixWorld(true);
  };
}
