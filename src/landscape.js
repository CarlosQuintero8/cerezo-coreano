import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { seededRandom, makeGrassTexture, makeGravelTexture } from './textures.js';

function transformedBox(width, height, depth, x, y, z, rotationY = 0) {
  const geometry = new THREE.BoxGeometry(width, height, depth);
  geometry.rotateY(rotationY);
  geometry.translate(x, y, z);
  return geometry;
}

function petalGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.055);
  shape.bezierCurveTo(-0.065, -0.018, -0.055, 0.045, -0.009, 0.064);
  shape.quadraticCurveTo(0, 0.055, 0.009, 0.064);
  shape.bezierCurveTo(0.055, 0.045, 0.065, -0.018, 0, -0.055);
  const geometry = new THREE.ShapeGeometry(shape, 3);
  geometry.computeVertexNormals();
  return geometry;
}

export function createLandscape() {
  const group = new THREE.Group();
  group.name = 'Paseo y jardín';
  const random = seededRandom(81723);
  const range = (min, max) => min + random() * (max - min);

  const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(130, 230),
    new THREE.MeshStandardMaterial({ map: makeGrassTexture(), color: '#a9ad99', roughness: 1 }),
  );
  grass.rotation.x = -Math.PI / 2;
  grass.position.set(0, -0.075, -75);
  grass.receiveShadow = true;
  group.add(grass);

  const path = new THREE.Mesh(
    new THREE.PlaneGeometry(9.1, 205, 1, 1),
    new THREE.MeshStandardMaterial({ map: makeGravelTexture(), color: '#c2b6b2', roughness: 0.96 }),
  );
  path.rotation.x = -Math.PI / 2;
  path.position.set(0, 0, -72.5);
  path.receiveShadow = true;
  group.add(path);

  const edgeMaterial = new THREE.MeshStandardMaterial({ color: '#665f58', roughness: 1 });
  for (const side of [-1, 1]) {
    const edge = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 205), edgeMaterial);
    edge.rotation.x = -Math.PI / 2;
    edge.position.set(side * 4.63, -0.008, -72.5);
    edge.receiveShadow = true;
    group.add(edge);
  }

  // Low wooden fences, like those found along Jeju's old village paths.
  const fenceParts = [];
  for (const side of [-1, 1]) {
    const x = side * 7.35;
    for (let i = 0; i < 39; i++) {
      const z = 23 - i * 4.65;
      fenceParts.push(transformedBox(0.14, 1.12, 0.14, x, 0.51, z, signedAngle(random)));
      if (i < 38) {
        fenceParts.push(transformedBox(0.095, 0.10, 4.68, x, 0.43, z - 2.325));
        fenceParts.push(transformedBox(0.095, 0.10, 4.68, x, 0.86, z - 2.325));
      }
    }
  }
  const fenceGeometry = mergeGeometries(fenceParts);
  fenceParts.forEach((part) => part.dispose());
  const fence = new THREE.Mesh(fenceGeometry, new THREE.MeshStandardMaterial({ color: '#4d4140', roughness: 0.94 }));
  fence.castShadow = true;
  fence.receiveShadow = true;
  group.add(fence);

  const benchParts = [];
  const benchStoneParts = [];
  for (const side of [-1, 1]) {
    for (const z of [1, -39, -82, -124]) {
      const x = side * 8.25;
      benchParts.push(transformedBox(0.62, 0.13, 1.95, x, 0.65, z));
      benchParts.push(transformedBox(0.12, 0.52, 1.95, x + side * 0.28, 0.94, z));
      benchStoneParts.push(transformedBox(0.46, 0.58, 0.20, x, 0.30, z - 0.67));
      benchStoneParts.push(transformedBox(0.46, 0.58, 0.20, x, 0.30, z + 0.67));
    }
  }
  const benches = new THREE.Mesh(mergeGeometries(benchParts), new THREE.MeshStandardMaterial({ color: '#554345', roughness: 0.9 }));
  const benchStones = new THREE.Mesh(mergeGeometries(benchStoneParts), new THREE.MeshStandardMaterial({ color: '#77726c', roughness: 1 }));
  benches.castShadow = benchStones.castShadow = true;
  group.add(benches, benchStones);

  const shrubCount = 380;
  const shrubs = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1, 2),
    new THREE.MeshStandardMaterial({ color: '#68705d', roughness: 1, flatShading: false }),
    shrubCount,
  );
  const dummy = new THREE.Object3D();
  const shrubColor = new THREE.Color();
  for (let i = 0; i < shrubCount; i++) {
    const side = i % 2 ? 1 : -1;
    dummy.position.set(side * range(9.5, 29), range(0.18, 0.58), range(-166, 25));
    dummy.rotation.set(random(), random() * Math.PI, random());
    dummy.scale.set(range(0.65, 1.75), range(0.4, 1.0), range(0.65, 1.7));
    dummy.updateMatrix();
    shrubs.setMatrixAt(i, dummy.matrix);
    shrubColor.setHSL(range(0.19, 0.26), range(0.09, 0.22), range(0.28, 0.40));
    shrubs.setColorAt(i, shrubColor);
  }
  shrubs.receiveShadow = true;
  group.add(shrubs);

  const stones = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(0.12, 0),
    new THREE.MeshStandardMaterial({ color: '#817b75', roughness: 1, flatShading: true }),
    300,
  );
  for (let i = 0; i < 300; i++) {
    const side = i % 2 ? 1 : -1;
    dummy.position.set(side * range(4.55, 5.05), range(-0.01, 0.035), range(-168, 27));
    dummy.rotation.set(random() * 3, random() * 3, random() * 3);
    dummy.scale.set(range(0.55, 1.8), range(0.35, 0.9), range(0.65, 1.7));
    dummy.updateMatrix();
    stones.setMatrixAt(i, dummy.matrix);
  }
  stones.receiveShadow = true;
  group.add(stones);

  const geometry = petalGeometry();
  const fallenCount = 2800;
  const fallen = new THREE.InstancedMesh(
    geometry,
    new THREE.MeshStandardMaterial({ color: '#f3d6de', roughness: 0.9, side: THREE.DoubleSide }),
    fallenCount,
  );
  const petalColor = new THREE.Color();
  for (let i = 0; i < fallenCount; i++) {
    dummy.position.set(range(-4.48, 4.48), range(0.012, 0.026), range(-168, 26));
    dummy.rotation.set(-Math.PI / 2 + range(-0.12, 0.12), 0, random() * Math.PI * 2);
    const scale = range(0.65, 1.45);
    dummy.scale.set(scale, scale, scale);
    dummy.updateMatrix();
    fallen.setMatrixAt(i, dummy.matrix);
    petalColor.set(['#f8e1e6', '#e9b9c8', '#fff0ef', '#dcaeba'][i % 4]);
    fallen.setColorAt(i, petalColor);
  }
  fallen.receiveShadow = true;
  group.add(fallen);

  const maxPetals = window.innerWidth < 720 ? 520 : 950;
  const falling = new THREE.InstancedMesh(
    geometry,
    new THREE.MeshStandardMaterial({
      color: '#fff1f3',
      roughness: 0.75,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    }),
    maxPetals,
  );
  falling.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  falling.frustumCulled = false;
  falling.renderOrder = 3;
  const petals = [];
  for (let i = 0; i < maxPetals; i++) {
    petals.push({
      x: range(-11, 11),
      y: range(0.15, 15),
      z: range(-158, 24),
      speed: range(0.32, 0.92),
      phase: random() * Math.PI * 2,
      spin: range(0.45, 1.6),
      scale: range(0.7, 1.35),
    });
    petalColor.set(['#fff3f3', '#f4ccd8', '#ead0d8', '#ffffff'][i % 4]);
    falling.setColorAt(i, petalColor);
  }
  group.add(falling);

  let intensity = 0.65;
  falling.count = Math.floor(maxPetals * intensity);

  return {
    group,
    setIntensity(value) {
      intensity = value;
      falling.count = Math.floor(maxPetals * value);
    },
    update(time, delta, breeze) {
      const activeCount = falling.count;
      for (let i = 0; i < activeCount; i++) {
        const petal = petals[i];
        petal.y -= delta * petal.speed * (0.75 + breeze * 0.45);
        petal.x += delta * (breeze * 0.32 + Math.sin(time * 0.7 + petal.phase) * 0.11);
        petal.z += delta * Math.cos(time * 0.41 + petal.phase) * 0.065;
        if (petal.y < 0.04) {
          petal.y = range(10, 16);
          petal.x = range(-10, 10);
        }
        if (petal.x > 13) petal.x = -13;
        dummy.position.set(
          petal.x + Math.sin(time * 0.85 + petal.phase) * (0.14 + breeze * 0.18),
          petal.y,
          petal.z,
        );
        dummy.rotation.set(
          time * petal.spin + petal.phase,
          Math.sin(time * 0.7 + petal.phase) * 1.3,
          time * petal.spin * 0.55,
        );
        dummy.scale.setScalar(petal.scale);
        dummy.updateMatrix();
        falling.setMatrixAt(i, dummy.matrix);
      }
      falling.instanceMatrix.needsUpdate = true;
    },
  };
}

function signedAngle(random) {
  return (random() - 0.5) * 0.08;
}
