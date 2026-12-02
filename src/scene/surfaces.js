import * as THREE from 'three';

const seeded = (seed) => {
  const state = { value: seed };
  return () => {
    state.value = (state.value + 0x6d2b79f5) | 0;
    const a = Math.imul(state.value ^ (state.value >>> 15), 1 | state.value);
    const b = (a + Math.imul(a ^ (a >>> 7), 61 | a)) ^ a;
    return ((b ^ (b >>> 14)) >>> 0) / 4294967296;
  };
};

const pick = (rand, list) => list[Math.floor(rand() * list.length)];

const speckle = (ctx, w, h, rand, count, palette, size) =>
  Array.from({ length: count }).forEach(() => {
    const s = size * (0.4 + rand());
    ctx.fillStyle = pick(rand, palette);
    ctx.fillRect(rand() * w, rand() * h, s, s);
  });

const canvasTexture = (keep, width, height, draw) => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = keep(new THREE.CanvasTexture(canvas));
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
};

const concrete = (ctx, w, h) => {
  const rand = seeded(11);
  ctx.fillStyle = '#d2cbc0';
  ctx.fillRect(0, 0, w, h);
  speckle(ctx, w, h, rand, 2600, ['rgba(120,110,95,0.10)', 'rgba(255,255,255,0.18)', 'rgba(150,135,110,0.12)'], 2);
  Array.from({ length: 5 }).forEach(() => {
    const x = rand() * w;
    const y = rand() * h;
    const stain = ctx.createRadialGradient(x, y, 0, x, y, 30 + rand() * 50);
    stain.addColorStop(0, 'rgba(150,125,95,0.16)');
    stain.addColorStop(1, 'rgba(150,125,95,0)');
    ctx.fillStyle = stain;
    ctx.fillRect(0, 0, w, h);
  });
  ctx.fillStyle = 'rgba(95,88,78,0.55)';
  ctx.fillRect(0, 0, w, 2);
  ctx.fillRect(0, 0, 2, h);
};

const asphalt = (ctx, w, h) => {
  const rand = seeded(23);
  ctx.fillStyle = '#5b5e62';
  ctx.fillRect(0, 0, w, h);
  speckle(ctx, w, h, rand, 3200, ['rgba(255,255,255,0.10)', 'rgba(0,0,0,0.16)', 'rgba(120,110,100,0.18)'], 2);
};

const grass = (ctx, w, h) => {
  const rand = seeded(37);
  ctx.fillStyle = '#7ba05b';
  ctx.fillRect(0, 0, w, h);
  speckle(ctx, w, h, rand, 3000, ['#6c934f', '#8db46a', '#5f8746', '#95b874'], 3);
};

const wallTile = (ctx, w, h) => {
  ctx.fillStyle = '#f3f2ee';
  ctx.fillRect(0, 0, w, h);
  const cell = w / 16;
  Array.from({ length: 256 }, (_, i) => [i % 16, Math.floor(i / 16)])
    .filter(([x, y]) => (x + y) % 2 === 0)
    .forEach(([x, y]) => {
      ctx.fillStyle = '#ebeae5';
      ctx.fillRect(x * cell, y * cell, cell, cell);
    });
  ctx.fillStyle = '#d6ccbd';
  ctx.fillRect(0, 0, w, 3);
  ctx.fillRect(0, 0, 3, h);
};

const mosaic = (ctx, w, h) => {
  const rand = seeded(41);
  const cell = w / 12;
  ctx.fillStyle = '#e8ebf2';
  ctx.fillRect(0, 0, w, h);
  Array.from({ length: 144 }, (_, i) => [i % 12, Math.floor(i / 12)]).forEach(([x, y]) => {
    ctx.fillStyle = pick(rand, ['#34499b', '#3f57a9', '#4b64b4', '#2d418f', '#5a70bb']);
    ctx.fillRect(x * cell + 1, y * cell + 1, cell - 2, cell - 2);
  });
};

const corrugated = (ctx, w, h) => {
  const rib = ctx.createLinearGradient(0, 0, w, 0);
  rib.addColorStop(0, '#f4f4f2');
  rib.addColorStop(0.45, '#d9dad8');
  rib.addColorStop(0.55, '#c8c9c7');
  rib.addColorStop(1, '#f4f4f2');
  ctx.fillStyle = rib;
  ctx.fillRect(0, 0, w, h);
};

const HEX_COLUMNS = 8;
const HEX_ROWS = 7;

const pavers = (ctx, w, h) => {
  const radius = w / (HEX_COLUMNS * 1.5);
  const rowHeight = Math.sqrt(3) * radius;
  ctx.fillStyle = '#6f7259';
  ctx.fillRect(0, 0, w, h);
  const hexagon = (cx, cy, r) => {
    ctx.beginPath();
    Array.from({ length: 6 }, (_, i) => (Math.PI / 3) * i).forEach((angle, i) => {
      const x = cx + r * Math.cos(angle);
      const y = cy + r * Math.sin(angle);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fill();
  };
  const tones = ['#aaa297', '#b4aca1', '#9e978c', '#a59c8f', '#b9b1a6'];
  Array.from({ length: (HEX_COLUMNS + 2) * (HEX_ROWS + 2) }, (_, i) => [(i % (HEX_COLUMNS + 2)) - 1, Math.floor(i / (HEX_COLUMNS + 2)) - 1]).forEach(
    ([column, row]) => {
      const wrappedColumn = (column + HEX_COLUMNS) % HEX_COLUMNS;
      const wrappedRow = (row + HEX_ROWS) % HEX_ROWS;
      const rand = seeded(wrappedColumn * 31 + wrappedRow * 7 + 5);
      ctx.fillStyle = pick(rand, tones);
      const offset = wrappedColumn % 2 ? rowHeight / 2 : 0;
      hexagon(column * 1.5 * radius, row * rowHeight + offset, radius * 0.9);
    },
  );
};

export const PAVER_TILE = (() => {
  const radius = 0.22;
  return [HEX_COLUMNS * 1.5 * radius, HEX_ROWS * Math.sqrt(3) * radius];
})();

export function createSurfaces(keep) {
  const paverWidth = 512;
  const paverHeight = Math.round((paverWidth / (HEX_COLUMNS * 1.5)) * Math.sqrt(3) * HEX_ROWS);
  return {
    concrete: canvasTexture(keep, 256, 256, concrete),
    asphalt: canvasTexture(keep, 256, 256, asphalt),
    grass: canvasTexture(keep, 256, 256, grass),
    wallTile: canvasTexture(keep, 128, 128, wallTile),
    mosaic: canvasTexture(keep, 128, 128, mosaic),
    corrugated: canvasTexture(keep, 32, 4, corrugated),
    pavers: canvasTexture(keep, paverWidth, paverHeight, pavers),
  };
}
