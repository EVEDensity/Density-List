import { CanvasTexture, MathUtils } from 'three';

const WIDTH = 1024;
const HEIGHT = 274;

function paperField(stepX, stepY, random) {
  const columns = Math.ceil(WIDTH / stepX) + 1;
  const rows = Math.ceil(HEIGHT / stepY) + 1;
  const grid = Float32Array.from({ length: columns * rows }, () => random());
  return (x, y) => {
    const gx = x / stepX;
    const gy = y / stepY;
    const col = Math.floor(gx);
    const row = Math.floor(gy);
    const at = row * columns + col;
    const tx = MathUtils.smoothstep(gx - col, 0, 1);
    const ty = MathUtils.smoothstep(gy - row, 0, 1);
    const top = MathUtils.lerp(grid[at], grid[at + 1], tx);
    const bottom = MathUtils.lerp(grid[at + columns], grid[at + columns + 1], tx);
    return MathUtils.lerp(top, bottom, ty);
  };
}

export function makeTapePaper(anisotropy) {
  const canvas = document.createElement('canvas');
  const heightMap = document.createElement('canvas');
  canvas.width = heightMap.width = WIDTH;
  canvas.height = heightMap.height = HEIGHT;
  const color = canvas.getContext('2d');
  const surface = heightMap.getContext('2d');
  const ink = color.createImageData(WIDTH, HEIGHT);
  const relief = surface.createImageData(WIDTH, HEIGHT);
  const random = MathUtils.seededRandom;
  random(6271);
  const cloud = paperField(129, 73, random);
  const pulp = paperField(28, 19, random);
  const fibers = paperField(9, 4, random);

  for (let y = 0; y < HEIGHT; y += 1) {
    for (let x = 0; x < WIDTH; x += 1) {
      const edgeX = Math.min(x, WIDTH - 1 - x);
      const edgeY = Math.min(y, HEIGHT - 1 - y);
      const edge = Math.min(edgeX, edgeY);
      const cloudiness = cloud(x, y);
      const pulpDensity = pulp(x, y);
      const fiber = fibers(x, y) - 0.5;
      const speckle = random() - 0.5;
      const corner = Math.exp(-((edgeX / 65) ** 2 + (edgeY / 42) ** 2));
      const wornWidth = 2 + (7 + corner * 19) * pulpDensity * pulpDensity;
      const rim = 1 - MathUtils.smoothstep(edge, 0, wornWidth);
      const rubbed = corner * (0.2 + cloudiness * 0.8);
      const age = Math.max(0, cloudiness - 0.26) * 25 + rim * (14 + pulpDensity * 24) + rubbed * 15;
      const shade = (pulpDensity - 0.5) * 15 + fiber * 14 + speckle * 10;
      const i = (y * WIDTH + x) * 4;
      ink.data[i] = 203 + shade - age * 0.82;
      ink.data[i + 1] = 193 + shade - age;
      ink.data[i + 2] = 173 + shade - age * 1.08;
      ink.data[i + 3] = 255;
      const depth = 128 + (pulpDensity - 0.5) * 26 + fiber * 78 + speckle * 24 - rim * 28;
      relief.data[i] = relief.data[i + 1] = relief.data[i + 2] = depth;
      relief.data[i + 3] = 255;
    }
  }
  color.putImageData(ink, 0, 0);
  surface.putImageData(relief, 0, 0);

  for (let i = 0; i < 1900; i += 1) {
    const x = random() * WIDTH;
    const y = random() * HEIGHT;
    const length = 1.5 + random() ** 2 * 11;
    const drift = (random() - 0.5) * length * 0.75;
    const strength = 0.08 + 0.17 * pulp(x, y);
    const pale = i % 3 === 0;
    color.strokeStyle = pale ? `rgba(239, 224, 192, ${strength})` : `rgba(92, 70, 43, ${strength})`;
    surface.strokeStyle = pale ? 'rgba(227, 227, 227, 0.54)' : 'rgba(36, 36, 36, 0.38)';
    const width = 0.35 + random() * 0.75;
    for (const ctx of [color, surface]) {
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + length * 0.55, y + drift * 0.2, x + length, y + drift);
      ctx.stroke();
    }
  }

  const texture = new CanvasTexture(heightMap);
  texture.anisotropy = anisotropy;
  return { canvas, relief: texture };
}
