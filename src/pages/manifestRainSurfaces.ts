import * as THREE from 'three';

/** Project visible panel top edges into the rain camera's orthographic scene. */
export function createManifestRainSurfaces(scene: THREE.Scene, panels: readonly DOMRect[], width: number, height: number) {
  const surfaces: THREE.Mesh[] = [];
  const material = new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide });
  const unitsPerPixel = 18 / height;
  for (const rect of panels) {
    if (rect.top < 0 || rect.top > height || rect.right <= 0 || rect.left >= width || rect.width <= 0) continue;
    const geometry = new THREE.PlaneGeometry(rect.width * unitsPerPixel, 40);
    const roof = new THREE.Mesh(geometry, material);
    roof.rotation.x = -Math.PI / 2;
    roof.position.set((rect.left + rect.width / 2 - width / 2) * unitsPerPixel, 18 - rect.top * unitsPerPixel, 0);
    scene.add(roof);
    surfaces.push(roof);
  }
  return () => {
    surfaces.forEach((surface) => {
      scene.remove(surface);
      surface.geometry.dispose();
    });
    material.dispose();
  };
}
