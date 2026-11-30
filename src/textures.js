import * as THREE from 'three';

export function seededRandom(seed = 1) {
  return function random() {
    seed |= 0;
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvasTexture(canvas, repeatX = 1, repeatY = 1) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.anisotropy = 4;
  return texture;
}

export function makeBlossomTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.translate(64, 64);

  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.rotate((i / 5) * Math.PI * 2 - Math.PI / 2);
    const gradient = ctx.createRadialGradient(0, -17, 3, 0, -25, 34);
    gradient.addColorStop(0, 'rgba(255,252,250,1)');
    gradient.addColorStop(0.58, 'rgba(255,244,246,1)');
    gradient.addColorStop(1, 'rgba(234,190,205,.94)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.bezierCurveTo(-23, -15, -25, -43, -10, -51);
    ctx.quadraticCurveTo(0, -57, 10, -51);
    ctx.bezierCurveTo(25, -43, 23, -15, 0, -4);
    ctx.fill();
    ctx.restore();
  }

  ctx.fillStyle = '#e8c6b2';
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(174,125,113,.65)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 3, Math.sin(a) * 3);
    ctx.lineTo(Math.cos(a) * 11, Math.sin(a) * 11);
    ctx.stroke();
    ctx.fillStyle = '#c79b83';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 11, Math.sin(a) * 11, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  return canvasTexture(canvas);
}

export function makeBlossomCloudTexture() {
  const random = seededRandom(73492);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const haze = ctx.createRadialGradient(128, 128, 8, 128, 128, 122);
  haze.addColorStop(0, 'rgba(248,214,226,.58)');
  haze.addColorStop(0.62, 'rgba(248,214,226,.36)');
  haze.addColorStop(1, 'rgba(248,214,226,0)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, 0, 256, 256);

  const flower = makeBlossomTexture().image;
  for (let i = 0; i < 850; i++) {
    const angle = random() * Math.PI * 2;
    const radius = Math.sqrt(random()) * 113;
    const x = 128 + Math.cos(angle) * radius;
    const y = 128 + Math.sin(angle) * radius;
    const edgeFade = Math.max(0, 1 - radius / 124);
    const size = 4 + random() * 10;
    ctx.globalAlpha = (0.28 + random() * 0.64) * Math.min(1, edgeFade * 2.4);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(random() * Math.PI * 2);
    ctx.drawImage(flower, -size / 2, -size / 2, size, size);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  const texture = canvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping;
  return texture;
}

export function makeSoftTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(32, 32, 2, 32, 32, 31);
  gradient.addColorStop(0, 'rgba(255,255,255,.85)');
  gradient.addColorStop(0.35, 'rgba(255,255,255,.55)');
  gradient.addColorStop(0.72, 'rgba(255,255,255,.18)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  return canvasTexture(canvas);
}

export function makeGravelTexture() {
  const random = seededRandom(1984);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#827876';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 27000; i++) {
    const x = random() * 512;
    const y = random() * 512;
    const light = Math.floor(76 + random() * 78);
    const red = light + Math.floor(random() * 10);
    ctx.fillStyle = `rgba(${red},${light},${light + 2},${0.15 + random() * 0.35})`;
    const size = 0.3 + random() * 1.7;
    ctx.fillRect(x, y, size, size * (0.5 + random()));
  }

  for (let i = 0; i < 120; i++) {
    ctx.strokeStyle = `rgba(49,43,42,${random() * 0.08})`;
    ctx.lineWidth = 0.5 + random();
    ctx.beginPath();
    const x = random() * 512;
    const y = random() * 512;
    ctx.moveTo(x, y);
    ctx.lineTo(x + random() * 18 - 9, y + random() * 18 - 9);
    ctx.stroke();
  }
  return canvasTexture(canvas, 5, 50);
}

export function makeGrassTexture() {
  const random = seededRandom(4421);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#53604b';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 22000; i++) {
    const x = random() * 512;
    const y = random() * 512;
    const green = 56 + Math.floor(random() * 55);
    ctx.strokeStyle = `rgba(${42 + Math.floor(random() * 25)},${green},${38 + Math.floor(random() * 30)},.3)`;
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + random() * 3 - 1.5, y - 2 - random() * 5);
    ctx.stroke();
  }
  return canvasTexture(canvas, 24, 55);
}

export function makeBarkTexture() {
  const random = seededRandom(919);
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#3b3031';
  ctx.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 950; i++) {
    const x = random() * 128;
    const y = random() * 256;
    const shade = 24 + Math.floor(random() * 55);
    ctx.strokeStyle = `rgba(${shade + 8},${shade},${shade + 2},${0.2 + random() * 0.45})`;
    ctx.lineWidth = 0.5 + random() * 2.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x + random() * 5, y + 7, x - random() * 5, y + 14, x + random() * 3, y + 18 + random() * 24);
    ctx.stroke();
  }
  return canvasTexture(canvas, 1.5, 2.5);
}
