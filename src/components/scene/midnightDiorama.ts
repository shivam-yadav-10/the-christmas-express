import * as THREE from 'three';
import { createMidnightMiniature, createMidnightTravel } from './midnightMiniature';
import { createMidnightStorm } from './midnightStorm';
import { createMidnightWeather, type WeatherLights } from './midnightWeather';
import type { HomeWeather } from '../../game/dashboard';

export interface DioramaController {
  setReducedMotion(reduced: boolean): void;
  /** Blends to a new sky over a few seconds (instantly under reduced motion). */
  setWeather(weather: HomeWeather): void;
  dispose(): void;
}

interface DioramaOptions {
  reducedMotion: boolean;
  weather?: HomeWeather;
  onError: (error: Error) => void;
}

function steamTexture() {
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const distance = Math.hypot((x - 32) / 32, (y - 32) / 32);
    const ripple = 0.8 + Math.sin(x * 0.7 + Math.cos(y * 0.4) * 2) * 0.15;
    const alpha = Math.max(0, 1 - distance) ** 2 * ripple;
    data.set([195, 205, 200, Math.round(alpha * 180)], (y * size + x) * 4);
  }
  const texture = new THREE.DataTexture(data, size, size);
  texture.needsUpdate = true;
  return texture;
}

function addSteam(scene: THREE.Scene) {
  const material = new THREE.SpriteMaterial({ map: steamTexture(), transparent: true, opacity: 0.3, depthWrite: false });
  const puffs = Array.from({ length: 10 }, () => {
    const sprite = new THREE.Sprite(material);
    scene.add(sprite);
    return sprite;
  });
  return (time: number) => puffs.forEach((puff, index) => {
    const phase = ((time * 0.085 + index / puffs.length) % 1);
    puff.position.set(2.4 - phase * 3, 3.2 + phase * 4, Math.sin(index * 2) * phase * 0.7);
    const size = 0.9 + phase * 3.4;
    puff.scale.set(size, size, 1);
  });
}

function lighting(scene: THREE.Scene): WeatherLights {
  const ambient = new THREE.HemisphereLight('#496382', '#010208', 0.18);
  scene.add(ambient);
  const moon = new THREE.DirectionalLight('#8daed5', 0.55);
  moon.position.set(-3, 9, 5);
  moon.castShadow = true;
  moon.shadow.mapSize.set(1024, 1024);
  Object.assign(moon.shadow.camera, { left: -14, right: 12, top: 10, bottom: -10, near: 0.5, far: 40 });
  moon.shadow.camera.updateProjectionMatrix();
  moon.shadow.normalBias = 0.04;
  scene.add(moon);
  const warm = new THREE.DirectionalLight('#8395b2', 0.1);
  warm.position.set(6, 5, -4);
  scene.add(warm);
  const rim = new THREE.DirectionalLight('#527fa0', 0.85);
  rim.position.set(-8, 3, -6);
  scene.add(rim);
  const fixtures: THREE.Object3D[] = [];
  scene.traverse((object) => { if (object.name === 'storm-lantern-glass') fixtures.push(object); });
  for (const fixture of fixtures) {
    const glow = new THREE.SpriteMaterial({ map: steamTexture(), color: '#ffad4d', opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const halo = new THREE.Sprite(glow);
    halo.position.copy(fixture.position);
    halo.scale.set(2.6, 2.6, 1);
    halo.name = 'storm-lantern-halo';
    fixture.parent?.add(halo);
  }
  return { ambient, key: moon, fill: warm, rim };
}

function releaseScene(scene: THREE.Scene) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  scene.traverse((object) => {
    if (object instanceof THREE.Mesh || object instanceof THREE.Line) geometries.add(object.geometry);
    if (object instanceof THREE.Mesh || object instanceof THREE.Sprite || object instanceof THREE.Line) {
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
        materials.add(material);
        for (const value of Object.values(material)) if (value instanceof THREE.Texture) textures.add(value);
      }
    }
    if (object instanceof THREE.DirectionalLight || object instanceof THREE.PointLight || object instanceof THREE.SpotLight) object.shadow.dispose();
  });
  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((material) => material.dispose());
  textures.forEach((texture) => texture.dispose());
  scene.clear();
}

class MidnightDiorama implements DioramaController {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.OrthographicCamera(-8, 8, 4, -4, 0.1, 100);
  private readonly pointer = new THREE.Vector2();
  private readonly cameraOffset = new THREE.Vector2();
  private readonly interactionSurface: Element;
  private readonly hover = window.matchMedia('(hover: hover) and (pointer: fine)');
  private readonly updateSteam = addSteam(this.scene);
  private updateStorm?: ReturnType<typeof createMidnightStorm>;
  private updateTravel?: ReturnType<typeof createMidnightTravel>;
  private weather?: ReturnType<typeof createMidnightWeather>;
  private resizeObserver?: ResizeObserver;
  private intersectionObserver?: IntersectionObserver;
  private frame = 0;
  private disposed = false;
  private reduced: boolean;
  private visible = true;
  private lastTime = 0;
  private elapsed = 0;

  constructor(private readonly host: HTMLElement, private readonly options: DioramaOptions) {
    this.reduced = options.reducedMotion;
    this.interactionSurface = host.closest('.home-hero') ?? host;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    try {
      this.setup();
      this.observe();
      this.resize();
      this.resume();
    } catch (error) {
      this.dispose();
      throw error;
    }
  }

  private setup() {
    const renderer = this.renderer;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    renderer.setClearColor('#0b171d', 0);
    renderer.domElement.setAttribute('aria-hidden', 'true');
    renderer.domElement.style.pointerEvents = 'none';
    this.host.appendChild(renderer.domElement);
    this.scene.fog = new THREE.FogExp2('#0b171d', 0.027);
    const miniature = createMidnightMiniature();
    this.scene.add(miniature);
    this.updateTravel = createMidnightTravel(miniature);
    const lights = lighting(this.scene);
    this.updateStorm = createMidnightStorm(this.scene);
    this.weather = createMidnightWeather(this.scene, lights, renderer, this.options.weather ?? 'rain');
    this.updateWeather(0, this.reduced);
    this.updateSteam(0);
  }

  private observe() {
    this.resizeObserver = new ResizeObserver(this.resize);
    this.resizeObserver.observe(this.host);
    this.intersectionObserver = new IntersectionObserver(([entry]) => { this.visible = entry.isIntersecting; this.resume(); });
    this.intersectionObserver.observe(this.host);
    this.interactionSurface.addEventListener('pointermove', this.move, { passive: true });
    this.interactionSurface.addEventListener('pointerleave', this.resetPointer);
    document.addEventListener('visibilitychange', this.resume);
    this.renderer.domElement.addEventListener('webglcontextlost', this.lostContext);
  }

  private draw() {
    this.camera.position.set(11.5 + this.cameraOffset.x, 6.8 + this.cameraOffset.y, 13);
    this.camera.lookAt(this.host.clientWidth < 700 ? 0.6 : -2.4, 1.65, 0);
    this.renderer.render(this.scene, this.camera);
  }

  private resize = () => {
    if (this.disposed || this.host.clientWidth === 0 || this.host.clientHeight === 0) return;
    const skyExtension = Math.max(0, Math.min(this.host.clientHeight - 1, this.interactionSurface.getBoundingClientRect().top - this.host.getBoundingClientRect().top));
    const baseHeight = this.host.clientHeight - skyExtension;
    const aspect = this.host.clientWidth / baseHeight;
    const height = this.host.clientWidth < 700 ? 6.2 : 7.7;
    this.camera.left = -height * aspect / 2;
    this.camera.right = height * aspect / 2;
    // Reveal extra sky above the hero without moving or scaling the train below it.
    this.camera.top = height / 2 + skyExtension * height / baseHeight;
    this.camera.bottom = -height / 2;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(this.host.clientWidth, this.host.clientHeight);
    this.draw();
  };

  private animate = (time: number) => {
    if (this.disposed || this.reduced || !this.visible || document.hidden) { this.frame = 0; return; }
    this.frame = requestAnimationFrame(this.animate);
    if (time - this.lastTime < 33) return;
    const delta = Math.min((time - this.lastTime) / 1000, 0.1);
    this.lastTime = time;
    this.elapsed += delta;
    this.cameraOffset.lerp(this.pointer, 1 - Math.exp(-delta * 3));
    this.updateSteam(this.elapsed);
    this.updateTravel?.(this.elapsed, false);
    this.renderer.shadowMap.needsUpdate = true;
    this.weather?.settle(1 - Math.exp(-delta * 0.7));
    this.updateWeather(this.elapsed, false);
    this.draw();
  };

  private updateWeather(time: number, reduced: boolean) {
    this.updateStorm?.(time, reduced, this.weather?.mix);
    this.weather?.update(time, reduced);
  }

  private resume = () => {
    if (this.disposed || this.frame || this.reduced || !this.visible || document.hidden) return;
    this.lastTime = performance.now();
    this.frame = requestAnimationFrame(this.animate);
  };

  private move = (event: Event) => {
    if (!(event instanceof PointerEvent) || event.pointerType === 'touch' || this.reduced || !this.hover.matches) return;
    const bounds = this.interactionSurface.getBoundingClientRect();
    this.pointer.set(((event.clientX - bounds.left) / bounds.width - 0.5) * 1.1, -((event.clientY - bounds.top) / bounds.height - 0.5) * 0.55);
  };

  private resetPointer = () => { this.pointer.set(0, 0); };
  private lostContext = (event: Event) => {
    event.preventDefault();
    this.dispose();
    this.options.onError(new Error('Miniature WebGL context lost.'));
  };

  setReducedMotion(value: boolean) {
    if (this.disposed) return;
    this.reduced = value;
    this.pointer.set(0, 0);
    if (this.reduced) {
      cancelAnimationFrame(this.frame);
      this.frame = 0;
      this.cameraOffset.set(0, 0);
      this.updateSteam(0);
      this.updateTravel?.(0, true);
      this.renderer.shadowMap.needsUpdate = true;
      this.weather?.settle(1);
      this.updateWeather(0, true);
      this.draw();
    } else this.resume();
  }

  setWeather(value: HomeWeather) {
    if (this.disposed || !this.weather) return;
    this.weather.setWeather(value);
    if (this.reduced) {
      this.weather.settle(1);
      this.updateWeather(0, true);
      this.draw();
    } else this.resume();
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    cancelAnimationFrame(this.frame);
    this.resizeObserver?.disconnect();
    this.intersectionObserver?.disconnect();
    this.interactionSurface.removeEventListener('pointermove', this.move);
    this.interactionSurface.removeEventListener('pointerleave', this.resetPointer);
    document.removeEventListener('visibilitychange', this.resume);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.lostContext);
    releaseScene(this.scene);
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }
}

/**
 * Mounts the decorative miniature in a measured host. Touch scrolling is never captured.
 * Returns motion controls and a disposer; throws when WebGL setup fails.
 */
export function mountMidnightDiorama(host: HTMLElement, options: DioramaOptions): DioramaController {
  return new MidnightDiorama(host, options);
}
