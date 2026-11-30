import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { seededRandom, makeBlossomTexture, makeBlossomCloudTexture, makeBarkTexture } from './textures.js';

const UP = new THREE.Vector3(0, 1, 0);
const FLOWER_PALETTE = ['#fbe3e9', '#f4ccd9', '#eec0d0', '#fff1f2', '#e8b4c7', '#f7d6e0'];
const DENSITY = window.innerWidth < 720 ? 0.62 : 1;

function addVertexColor(geometry, color) {
  const count = geometry.attributes.position.count;
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

function makeBlossomMaterial(texture, soft = false) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: texture },
      uTime: { value: 0 },
      uBreeze: { value: 0.35 },
      uScale: { value: 500 },
      uOpacity: { value: soft ? 0.88 : 1 },
    },
    vertexShader: `
      attribute float aSize;
      uniform float uTime;
      uniform float uBreeze;
      uniform float uScale;
      varying vec3 vColor;
      varying float vRotation;
      void main() {
        vec3 transformed = position;
        float heightFactor = smoothstep(1.0, 7.0, position.y);
        float sway = sin(uTime * 0.72 + position.z * 0.11 + position.y * 0.7) * 0.075 * uBreeze * heightFactor;
        transformed.x += sway;
        transformed.z += cos(uTime * 0.51 + position.x * 0.4) * 0.035 * uBreeze * heightFactor;
        vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        gl_PointSize = clamp(aSize * uScale / max(0.1, -mvPosition.z), 1.0, ${soft ? '320.0' : '58.0'});
        vColor = color;
        vRotation = position.x * 1.37 + position.z * 2.11 + position.y * 0.73;
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform float uOpacity;
      varying vec3 vColor;
      varying float vRotation;
      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float c = cos(vRotation);
        float s = sin(vRotation);
        uv = mat2(c, -s, s, c) * uv + 0.5;
        vec4 texel = texture2D(uMap, uv);
        ${soft ? 'if (texel.a < 0.015) discard;' : 'if (texel.a < 0.28) discard;'}
        float light = 0.94 + (1.0 - uv.y) * 0.10;
        gl_FragColor = vec4(vColor * texel.rgb * light, texel.a * uOpacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: soft,
    depthWrite: !soft,
    depthTest: true,
    vertexColors: true,
    blending: soft ? THREE.NormalBlending : THREE.NoBlending,
  });
}

export function createCherryTrees() {
  const random = seededRandom(20250404);
  const branchGeometries = [];
  const flowerPositions = [];
  const flowerColors = [];
  const flowerSizes = [];
  const cloudPositions = [];
  const cloudColors = [];
  const cloudSizes = [];
  const barkColor = new THREE.Color();
  const tempColor = new THREE.Color();

  const range = (min, max) => min + random() * (max - min);
  const signed = (amount = 1) => (random() * 2 - 1) * amount;

  function segment(start, end, radiusStart, radiusEnd) {
    const direction = end.clone().sub(start);
    const length = direction.length();
    if (length < 0.02) return;
    const geometry = new THREE.CylinderGeometry(radiusEnd, radiusStart, length, 7, 1, false);
    const quaternion = new THREE.Quaternion().setFromUnitVectors(UP, direction.normalize());
    const matrix = new THREE.Matrix4().compose(
      start.clone().add(end).multiplyScalar(0.5),
      quaternion,
      new THREE.Vector3(1, 1, 1),
    );
    geometry.applyMatrix4(matrix);
    barkColor.setHSL(0.94 + signed(0.015), 0.08 + random() * 0.05, 0.48 + random() * 0.12);
    addVertexColor(geometry, barkColor);
    branchGeometries.push(geometry);
  }

  function flowerCluster(center, count, spread, cloudScale = 1) {
    cloudPositions.push(center.x, center.y, center.z);
    tempColor.set(FLOWER_PALETTE[Math.floor(random() * 4)]);
    cloudColors.push(tempColor.r, tempColor.g, tempColor.b);
    cloudSizes.push(range(1.9, 2.9) * cloudScale);

    const blossomCount = Math.max(5, Math.floor(count * DENSITY));
    for (let i = 0; i < blossomCount; i++) {
      const theta = random() * Math.PI * 2;
      const phi = Math.acos(2 * random() - 1);
      const radius = Math.cbrt(random()) * spread;
      const x = center.x + Math.sin(phi) * Math.cos(theta) * radius * 1.18;
      const y = center.y + Math.cos(phi) * radius * 0.63;
      const z = center.z + Math.sin(phi) * Math.sin(theta) * radius;
      flowerPositions.push(x, y, z);
      tempColor.set(FLOWER_PALETTE[Math.floor(random() * FLOWER_PALETTE.length)]);
      tempColor.multiplyScalar(range(0.88, 1.04));
      flowerColors.push(tempColor.r, tempColor.g, tempColor.b);
      flowerSizes.push(range(0.10, 0.215));
    }
  }

  function growBranch(start, direction, length, radius, depth, side) {
    const dir = direction.clone().normalize();
    const middle = start.clone().addScaledVector(dir, length * 0.52);
    middle.x += signed(0.16);
    middle.z += signed(0.20);
    middle.y += signed(0.10);
    const end = start.clone().addScaledVector(dir, length);
    end.x += signed(0.22);
    end.z += signed(0.25);
    end.y += signed(0.13);

    segment(start, middle, radius, radius * 0.76);
    segment(middle, end, radius * 0.76, radius * 0.54);

    if (depth === 2) {
      flowerCluster(middle, 32, 0.78, 0.88);
      flowerCluster(end, 48, 0.92, 1.08);
    }
    if (depth === 1) flowerCluster(end, 30, 0.76, 0.95);
    if (depth === 0) {
      flowerCluster(end, Math.floor(range(95, 132)), range(0.74, 1.10));
      flowerCluster(middle.clone().lerp(end, 0.45), 25, 0.56, 0.72);
      return;
    }

    const children = depth === 2 ? 3 : 3;
    for (let i = 0; i < children; i++) {
      const childDir = dir.clone().multiplyScalar(0.40);
      childDir.x += signed(0.78) - side * 0.06;
      childDir.z += signed(0.82);
      childDir.y = Math.max(0.06, dir.y * 0.38 + range(0.08, 0.56));
      childDir.normalize();
      const childStart = i === 0 ? middle.clone().lerp(end, 0.65) : end;
      growBranch(childStart, childDir, length * range(0.53, 0.69), radius * 0.53, depth - 1, side);
    }
  }

  function createTree(x, z, side, treeIndex) {
    const origin = new THREE.Vector3(x, -0.03, z);
    const inward = -side;
    const height = range(4.8, 6.3);
    const trunkPoints = [origin.clone()];
    const trunkSegments = 6;
    const baseRadius = range(0.38, 0.57);

    for (let i = 1; i <= trunkSegments; i++) {
      const t = i / trunkSegments;
      const point = new THREE.Vector3(
        x + inward * (0.20 * i + 0.08 * i * i) + signed(0.11),
        height * t,
        z + Math.sin(t * 3.7 + treeIndex) * 0.24 + signed(0.10),
      );
      const previous = trunkPoints[i - 1];
      segment(previous, point, baseRadius * (1 - (i - 1) / 7.6), baseRadius * (1 - i / 7.6));
      trunkPoints.push(point);
    }

    // Surface roots make the old trunks feel anchored in the ground.
    for (let r = 0; r < 5; r++) {
      const angle = (r / 5) * Math.PI * 2 + random();
      const rootEnd = origin.clone().add(new THREE.Vector3(Math.cos(angle) * range(0.55, 1.05), 0.04, Math.sin(angle) * range(0.55, 1.05)));
      segment(origin.clone().add(new THREE.Vector3(0, 0.14, 0)), rootEnd, baseRadius * 0.38, 0.035);
    }

    const mainBranches = 10;
    for (let b = 0; b < mainBranches; b++) {
      const trunkIndex = 2 + (b % 5);
      const start = trunkPoints[trunkIndex].clone();
      let direction;
      let length;
      if (b < 4) {
        direction = new THREE.Vector3(inward * range(0.70, 1.08), range(0.38, 0.74), signed(0.62));
        length = range(3.0, 4.25);
      } else if (b < 8) {
        direction = new THREE.Vector3(signed(0.38) + inward * 0.18, range(0.48, 0.84), b % 2 ? 1 : -1);
        length = range(2.6, 3.8);
      } else {
        direction = new THREE.Vector3(side * range(0.65, 1.0), range(0.45, 0.85), signed(0.65));
        length = range(2.3, 3.4);
      }
      growBranch(start, direction, length, baseRadius * range(0.25, 0.38), 2, side);
    }

    // Low, generous clusters close the arch and soften the silhouette of the branches.
    for (let c = 0; c < 6; c++) {
      const center = new THREE.Vector3(
        x + inward * range(0.9, 3.75),
        range(3.7, 6.65),
        z + signed(2.5),
      );
      flowerCluster(center, Math.floor(range(130, 175)), range(1.15, 1.65), 1.5);
    }
    for (let c = 0; c < 4; c++) {
      const center = new THREE.Vector3(
        x + side * range(0.3, 2.2),
        range(3.5, 6.1),
        z + signed(2.3),
      );
      flowerCluster(center, Math.floor(range(105, 145)), range(1.05, 1.55), 1.4);
    }
    flowerCluster(trunkPoints[6].clone(), 130, 1.22, 1.35);
  }

  // Two old, irregular rows frame the path and meet above its centre.
  const rows = 19;
  for (let row = 0; row < rows; row++) {
    const z = 13 - row * 8.25;
    for (const side of [-1, 1]) {
      const x = side * range(5.25, 6.05) + signed(0.18);
      createTree(x, z + signed(0.72), side, row * 2 + (side > 0 ? 1 : 0));
    }
  }

  const group = new THREE.Group();
  group.name = 'Cerezos coreanos';

  const mergedBranches = mergeGeometries(branchGeometries, false);
  branchGeometries.forEach((geometry) => geometry.dispose());
  const barkMaterial = new THREE.MeshStandardMaterial({
    map: makeBarkTexture(),
    color: '#e0d3d3',
    vertexColors: true,
    roughness: 1,
    metalness: 0,
  });
  const branches = new THREE.Mesh(mergedBranches, barkMaterial);
  branches.castShadow = true;
  branches.receiveShadow = true;
  group.add(branches);

  // Translucent, multi-flower billboards form the soft body of each cluster.

  const cloudGeometry = new THREE.BufferGeometry();
  cloudGeometry.setAttribute('position', new THREE.Float32BufferAttribute(cloudPositions, 3));
  cloudGeometry.setAttribute('color', new THREE.Float32BufferAttribute(cloudColors, 3));
  cloudGeometry.setAttribute('aSize', new THREE.Float32BufferAttribute(cloudSizes, 1));
  const cloudMaterial = makeBlossomMaterial(makeBlossomCloudTexture(), true);
  const clouds = new THREE.Points(cloudGeometry, cloudMaterial);
  clouds.renderOrder = 1;
  group.add(clouds);

  const flowerGeometry = new THREE.BufferGeometry();
  flowerGeometry.setAttribute('position', new THREE.Float32BufferAttribute(flowerPositions, 3));
  flowerGeometry.setAttribute('color', new THREE.Float32BufferAttribute(flowerColors, 3));
  flowerGeometry.setAttribute('aSize', new THREE.Float32BufferAttribute(flowerSizes, 1));
  flowerGeometry.computeBoundingSphere();
  const flowerMaterial = makeBlossomMaterial(makeBlossomTexture());
  const flowers = new THREE.Points(flowerGeometry, flowerMaterial);
  flowers.renderOrder = 2;
  group.add(flowers);

  return {
    group,
    flowerCount: flowerSizes.length,
    update(time, breeze) {
      flowerMaterial.uniforms.uTime.value = time;
      cloudMaterial.uniforms.uTime.value = time;
      flowerMaterial.uniforms.uBreeze.value = breeze;
      cloudMaterial.uniforms.uBreeze.value = breeze;
    },
    resize(scale) {
      flowerMaterial.uniforms.uScale.value = scale;
      cloudMaterial.uniforms.uScale.value = scale;
    },
  };
}
