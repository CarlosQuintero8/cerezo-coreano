import * as THREE from 'three';
import { createCherryTrees } from './trees.js';
import { createLandscape } from './landscape.js';

const PRESETS = {
  day: {
    top: '#c4c8d5', bottom: '#f1dbe1', fog: '#ddcfd3',
    hemiSky: '#fff3f6', hemiGround: '#505247', sun: '#fff0e5',
    sunIntensity: 2.65, hemiIntensity: 2.2, exposure: 1.18, sunPosition: [-18, 32, 16],
  },
  dawn: {
    top: '#9faec5', bottom: '#f1c9cb', fog: '#cdbdc5',
    hemiSky: '#fbe4ee', hemiGround: '#4a4b49', sun: '#ffd2ba',
    sunIntensity: 2.25, hemiIntensity: 1.8, exposure: 1.04, sunPosition: [-28, 14, -12],
  },
  sunset: {
    top: '#777d96', bottom: '#e8b3a5', fog: '#bda1a3',
    hemiSky: '#f3d4d6', hemiGround: '#46463f', sun: '#ffb27f',
    sunIntensity: 3.0, hemiIntensity: 1.55, exposure: 0.98, sunPosition: [26, 12, -25],
  },
};

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));
const easeInOut = (t) => t * t * (3 - 2 * t);

export class CherryExperience {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    this.keys = new Set();
    this.yaw = 0;
    this.pitch = 0.12;
    this.autoWalk = false;
    this.activeView = 'walk';
    this.breeze = 0.35;
    this.dragging = false;
    this.transition = null;
    this.time = 0;
    this.lastTime = performance.now();
    this.mobileMovement = 0;
    this.currentTimePreset = 'day';

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, window.innerWidth < 720 ? 1.35 : 1.75));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = PRESETS.day.exposure;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(PRESETS.day.fog);
    this.scene.fog = new THREE.Fog(PRESETS.day.fog, 25, 142);

    this.camera = new THREE.PerspectiveCamera(window.innerWidth < 720 ? 64 : 52, window.innerWidth / window.innerHeight, 0.08, 280);
    this.camera.rotation.order = 'YXZ';
    this.camera.position.set(0, 1.68, 23);
    this.camera.rotation.set(this.pitch, this.yaw, 0);

    this.createSkyAndLight();
    this.bindControls();
    this.resize = this.resize.bind(this);
    window.addEventListener('resize', this.resize);
  }

  createSkyAndLight() {
    this.skyMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTop: { value: new THREE.Color(PRESETS.day.top) },
        uBottom: { value: new THREE.Color(PRESETS.day.bottom) },
      },
      vertexShader: `
        varying vec3 vWorldPosition;
        void main() {
          vec4 worldPosition = modelMatrix * vec4(position, 1.0);
          vWorldPosition = worldPosition.xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uTop;
        uniform vec3 uBottom;
        varying vec3 vWorldPosition;
        void main() {
          float h = normalize(vWorldPosition).y;
          float blend = smoothstep(-0.12, 0.72, h);
          gl_FragColor = vec4(mix(uBottom, uTop, blend), 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(245, 32, 18), this.skyMaterial);
    this.scene.add(this.sky);

    this.hemisphere = new THREE.HemisphereLight(PRESETS.day.hemiSky, PRESETS.day.hemiGround, PRESETS.day.hemiIntensity);
    this.scene.add(this.hemisphere);

    this.sun = new THREE.DirectionalLight(PRESETS.day.sun, PRESETS.day.sunIntensity);
    this.sun.position.set(...PRESETS.day.sunPosition);
    this.sun.target.position.set(0, 0, -30);
    this.sun.castShadow = true;
    const shadowSize = window.innerWidth < 720 ? 1024 : 2048;
    this.sun.shadow.mapSize.set(shadowSize, shadowSize);
    this.sun.shadow.camera.left = -30;
    this.sun.shadow.camera.right = 30;
    this.sun.shadow.camera.top = 32;
    this.sun.shadow.camera.bottom = -25;
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = 105;
    this.sun.shadow.bias = -0.00035;
    this.sun.shadow.normalBias = 0.035;
    this.scene.add(this.sun, this.sun.target);

    const fill = new THREE.DirectionalLight('#f3cbd8', 0.45);
    fill.position.set(18, 10, -25);
    this.scene.add(fill);
  }

  async init() {
    this.callbacks.onProgress?.(0.22);
    await nextFrame();
    this.landscape = createLandscape();
    this.scene.add(this.landscape.group);
    this.callbacks.onProgress?.(0.48);
    await nextFrame();
    this.trees = createCherryTrees();
    this.scene.add(this.trees.group);
    this.callbacks.onProgress?.(0.84);
    await nextFrame();
    this.resize();
    this.renderer.render(this.scene, this.camera);
    this.callbacks.onProgress?.(1);
    this.lastTime = performance.now();
    this.renderer.setAnimationLoop((now) => this.animate(now));
    return this;
  }

  bindControls() {
    this.canvas.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 && event.pointerType === 'mouse') return;
      this.dragging = true;
      this.lastPointer = { x: event.clientX, y: event.clientY };
      this.canvas.setPointerCapture(event.pointerId);
      this.canvas.classList.add('dragging');
      this.transition = null;
    });

    this.canvas.addEventListener('pointermove', (event) => {
      if (!this.dragging || !this.lastPointer) return;
      const dx = event.clientX - this.lastPointer.x;
      const dy = event.clientY - this.lastPointer.y;
      const sensitivity = event.pointerType === 'touch' ? 0.004 : 0.003;
      this.yaw -= dx * sensitivity;
      this.pitch -= dy * sensitivity;
      this.pitch = THREE.MathUtils.clamp(this.pitch, -1.25, 1.25);
      this.lastPointer = { x: event.clientX, y: event.clientY };
      if (Math.abs(dx) + Math.abs(dy) > 2) this.callbacks.onExplore?.();
    });

    const endDrag = (event) => {
      this.dragging = false;
      this.lastPointer = null;
      this.canvas.classList.remove('dragging');
      if (event.pointerId !== undefined && this.canvas.hasPointerCapture(event.pointerId)) {
        this.canvas.releasePointerCapture(event.pointerId);
      }
    };
    this.canvas.addEventListener('pointerup', endDrag);
    this.canvas.addEventListener('pointercancel', endDrag);

    this.canvas.addEventListener('wheel', (event) => {
      event.preventDefault();
      this.stopTour();
      if (this.activeView !== 'walk') this.setView('walk');
      this.transition = null;
      this.moveAlongPath(-event.deltaY * 0.011);
      this.callbacks.onExplore?.();
    }, { passive: false });

    window.addEventListener('keydown', (event) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLButtonElement || document.querySelector('dialog[open]')) return;
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'].includes(event.code)) {
        event.preventDefault();
        this.keys.add(event.code);
        this.stopTour();
        this.transition = null;
        this.callbacks.onExplore?.();
      }
    });
    window.addEventListener('keyup', (event) => this.keys.delete(event.code));
    window.addEventListener('blur', () => this.keys.clear());
  }

  resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.fov = width < 720 ? 64 : 52;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, width < 720 ? 1.35 : 1.75));
    this.renderer.setSize(width, height);
    const pointScale = this.renderer.domElement.height * 0.5;
    this.trees?.resize(pointScale);
  }

  moveAlongPath(amount, strafe = 0) {
    const forwardX = -Math.sin(this.yaw);
    const forwardZ = -Math.cos(this.yaw);
    const rightX = Math.cos(this.yaw);
    const rightZ = -Math.sin(this.yaw);
    this.camera.position.x += forwardX * amount + rightX * strafe;
    this.camera.position.z += forwardZ * amount + rightZ * strafe;
    this.camera.position.x = THREE.MathUtils.clamp(this.camera.position.x, -3.85, 3.85);
    this.camera.position.z = THREE.MathUtils.clamp(this.camera.position.z, -148, 22);
  }

  animate(now) {
    const delta = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;
    this.time += delta;

    if (this.transition) {
      const transition = this.transition;
      const raw = Math.min((now - transition.started) / transition.duration, 1);
      const t = easeInOut(raw);
      this.camera.position.lerpVectors(transition.fromPosition, transition.toPosition, t);
      this.yaw = THREE.MathUtils.lerp(transition.fromYaw, transition.toYaw, t);
      this.pitch = THREE.MathUtils.lerp(transition.fromPitch, transition.toPitch, t);
      if (raw >= 1) this.transition = null;
    } else {
      let forward = this.mobileMovement;
      let strafe = 0;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) forward += 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) forward -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) strafe += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) strafe -= 1;
      if (forward || strafe) {
        if (this.activeView !== 'walk') this.setView('walk', 600);
        const speed = (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) ? 5.2 : 3.05;
        const norm = Math.max(1, Math.hypot(forward, strafe));
        this.moveAlongPath((forward / norm) * speed * delta, (strafe / norm) * speed * delta);
      }

      if (this.autoWalk) {
        this.camera.position.z -= delta * 1.32;
        this.camera.position.x = THREE.MathUtils.lerp(this.camera.position.x, Math.sin(this.camera.position.z * 0.075) * 0.16, delta * 0.7);
        if (this.camera.position.z < -145) {
          this.camera.position.z = -145;
          this.stopTour();
          this.callbacks.onTourEnd?.();
        }
      }
    }

    const walking = this.autoWalk || this.mobileMovement !== 0 || ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].some((key) => this.keys.has(key));
    const baseHeight = this.activeView === 'walk' && !this.transition ? 1.68 : this.camera.position.y;
    if (this.activeView === 'walk' && !this.transition) {
      this.camera.position.y = baseHeight + (walking ? Math.sin(this.time * 7.2) * 0.018 : Math.sin(this.time * 0.7) * 0.004);
    }
    this.camera.rotation.set(this.pitch, this.yaw, 0);

    this.trees.update(this.time, this.breeze);
    this.landscape.update(this.time, delta, this.breeze);
    this.updateLighting(delta);
    this.sky.position.copy(this.camera.position);
    this.renderer.render(this.scene, this.camera);
  }

  updateLighting(delta) {
    if (!this.lightingTarget) return;
    const amount = 1 - Math.exp(-delta * 2.1);
    const target = this.lightingTarget;
    this.skyMaterial.uniforms.uTop.value.lerp(target.topColor, amount);
    this.skyMaterial.uniforms.uBottom.value.lerp(target.bottomColor, amount);
    this.scene.fog.color.lerp(target.fogColor, amount);
    this.scene.background.lerp(target.fogColor, amount);
    this.hemisphere.color.lerp(target.hemiSkyColor, amount);
    this.hemisphere.groundColor.lerp(target.hemiGroundColor, amount);
    this.sun.color.lerp(target.sunColor, amount);
    this.sun.intensity = THREE.MathUtils.lerp(this.sun.intensity, target.sunIntensity, amount);
    this.hemisphere.intensity = THREE.MathUtils.lerp(this.hemisphere.intensity, target.hemiIntensity, amount);
    this.renderer.toneMappingExposure = THREE.MathUtils.lerp(this.renderer.toneMappingExposure, target.exposure, amount);
    this.sun.position.lerp(target.sunPosition, amount);
  }

  setTimeOfDay(name) {
    const preset = PRESETS[name];
    if (!preset) return;
    this.currentTimePreset = name;
    this.lightingTarget = {
      topColor: new THREE.Color(preset.top),
      bottomColor: new THREE.Color(preset.bottom),
      fogColor: new THREE.Color(preset.fog),
      hemiSkyColor: new THREE.Color(preset.hemiSky),
      hemiGroundColor: new THREE.Color(preset.hemiGround),
      sunColor: new THREE.Color(preset.sun),
      sunPosition: new THREE.Vector3(...preset.sunPosition),
      sunIntensity: preset.sunIntensity,
      hemiIntensity: preset.hemiIntensity,
      exposure: preset.exposure,
    };
  }

  setView(name, duration = 1250) {
    const views = {
      walk: { position: new THREE.Vector3(0, 1.68, 23), yaw: 0, pitch: 0.12 },
      aerial: { position: new THREE.Vector3(0, 18.5, 12), yaw: 0, pitch: -0.68 },
      detail: this.detailView(),
    };
    const view = views[name];
    if (!view) return;
    this.stopTour();
    this.activeView = name;
    this.transition = {
      fromPosition: this.camera.position.clone(),
      toPosition: view.position,
      fromYaw: this.yaw,
      toYaw: view.yaw,
      fromPitch: this.pitch,
      toPitch: view.pitch,
      started: performance.now(),
      duration,
    };
    this.callbacks.onViewChange?.(name);
    if (name === 'walk') this.callbacks.onReset?.();
    else this.callbacks.onExplore?.();
  }

  detailView() {
    const position = new THREE.Vector3(1.3, 3.5, 8.5);
    const target = new THREE.Vector3(4.6, 5.3, 2.5);
    const direction = target.clone().sub(position);
    return {
      position,
      yaw: Math.atan2(-direction.x, -direction.z),
      pitch: Math.asin(direction.y / direction.length()),
    };
  }

  setTour(active) {
    if (active && this.activeView !== 'walk') this.setView('walk', 850);
    this.autoWalk = active;
    if (active) {
      if (this.camera.position.z <= -144) this.camera.position.set(0, 1.68, 23);
      this.transition = null;
      this.callbacks.onExplore?.();
    }
    this.callbacks.onTourChange?.(active);
  }

  stopTour() {
    if (!this.autoWalk) return;
    this.autoWalk = false;
    this.callbacks.onTourChange?.(false);
  }

  setPetals(value) {
    this.landscape?.setIntensity(value);
  }

  setBreeze(value) {
    this.breeze = value;
  }

  setMobileMovement(value) {
    if (value !== 0) {
      this.stopTour();
      if (this.activeView !== 'walk') this.setView('walk', 500);
      this.callbacks.onExplore?.();
    }
    this.mobileMovement = value;
  }

  reset() {
    this.setView('walk');
  }

  async capture() {
    this.renderer.render(this.scene, this.camera);
    return new Promise((resolve, reject) => {
      this.canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('No se pudo crear la imagen')), 'image/png');
    });
  }
}
