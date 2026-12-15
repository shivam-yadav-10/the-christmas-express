import * as THREE from 'three';
import { createMidnightRain } from './midnightRain';

/** Slow, deterministic atmospheric cues. No rapid flashes or surprise full-screen overlays. */
export function stormCues(time: number, reduced: boolean) {
  if (reduced) return { lightning: 0, apparition: 0, lamp: 1 };
  const lightningPhase = (time + 25) % 29;
  const ghostPhase = (time + 17) % 37;
  const lampPhase = time % 13;
  return {
    lightning: lightningPhase < 1.8 ? Math.sin(lightningPhase / 1.8 * Math.PI) ** 2 : 0,
    apparition: ghostPhase < 6 ? Math.sin(ghostPhase / 6 * Math.PI) ** 2 : 0,
    lamp: lampPhase < 2.4 ? 1 - Math.sin(lampPhase / 2.4 * Math.PI) ** 2 * 0.78 : 1,
  };
}

function windowFigures(scene: THREE.Scene) {
  const shape = new THREE.Shape();
  shape.moveTo(-0.2, -0.29);
  shape.quadraticCurveTo(-0.19, 0.02, -0.09, 0.03);
  shape.bezierCurveTo(-0.23, 0.34, 0.23, 0.34, 0.09, 0.03);
  shape.quadraticCurveTo(0.19, 0.02, 0.2, -0.29);
  shape.closePath();
  const geometry = new THREE.ShapeGeometry(shape, 20);
  return [[-6.1, 2.15, 0.975], [-10.19, 2.15, 0.975], [-1.02, 2.23, 0.94]].map((position, index) => {
    const material = new THREE.MeshBasicMaterial({ color: '#09151e', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
    const figure = new THREE.Mesh(geometry, material);
    figure.name = `storm-window-figure-${index}`;
    figure.position.set(position[0], position[1], position[2]);
    figure.visible = false;
    scene.add(figure);
    return figure;
  });
}

function lightningBolt(scene: THREE.Scene) {
  const points = [[0, 6, -3], [0.55, 5.35, -3], [0.15, 5.45, -3], [1, 4.7, -3], [0.6, 4.8, -3], [1.45, 3.7, -3]];
  const geometry = new THREE.BufferGeometry().setFromPoints(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const material = new THREE.LineBasicMaterial({ color: '#d3e6ff', transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
  const bolt = new THREE.Line(geometry, material);
  bolt.name = 'storm-lightning-bolt';
  scene.add(bolt);
  return material;
}

/** Adds scene-owned weather resources and returns an update function in active scene seconds. */
export function createMidnightStorm(scene: THREE.Scene) {
  const rain = createMidnightRain(scene);
  const figures = windowFigures(scene);
  const bolt = lightningBolt(scene);
  const lightning = new THREE.DirectionalLight('#91b9ef', 0);
  lightning.name = 'storm-lightning';
  lightning.position.set(-6, 12, -5);
  scene.add(lightning);
  const lamps: Array<{ object: THREE.PointLight | THREE.SpotLight; intensity: number; phase: number }> = [];
  const glass: Array<{ material: THREE.MeshStandardMaterial; intensity: number }> = [];
  const halos: THREE.SpriteMaterial[] = [];
  scene.traverse((object) => {
    if (object.name === 'storm-lantern-light' && (object instanceof THREE.PointLight || object instanceof THREE.SpotLight)) {
      lamps.push({ object, intensity: object.intensity, phase: (object.position.x + 10) / 5 * 2.9 });
    }
    if (object.name === 'storm-lantern-glass' && object instanceof THREE.Mesh && object.material instanceof THREE.MeshStandardMaterial) {
      glass.push({ material: object.material, intensity: object.material.emissiveIntensity });
    }
    if (object.name === 'storm-lantern-halo' && object instanceof THREE.Sprite) halos.push(object.material);
  });
  /** `rain` thins the rainfall (1 = storm, ~0.2 = drizzle); `storm` scales lightning, flicker and apparitions. */
  return (time: number, reduced: boolean, mix: { rain: number; storm: number } = { rain: 1, storm: 1 }) => {
    const cues = stormCues(time, reduced);
    const flicker = (lamp: number) => 1 - (1 - lamp) * mix.storm;
    rain(time, reduced, mix.rain);
    lightning.intensity = cues.lightning * 5 * mix.storm;
    bolt.opacity = cues.lightning * mix.storm;
    lamps.forEach(({ object, intensity, phase }) => { object.intensity = intensity * flicker(stormCues(time + phase, reduced).lamp); });
    glass.forEach(({ material, intensity }, index) => { material.emissiveIntensity = intensity * flicker(stormCues(time + index * 2.9, reduced).lamp); });
    halos.forEach((material, index) => { material.opacity = 0.9 * flicker(stormCues(time + index * 2.9, reduced).lamp); });
    figures.forEach((figure, index) => {
      const apparition = stormCues(time + index * 11, reduced).apparition * mix.storm;
      figure.visible = apparition > 0.01;
      figure.material.opacity = apparition * 0.8;
    });
  };
}
