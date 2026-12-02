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

const wrapped = (w, h, x, y, draw) =>
  [-w, 0, w].forEach((dx) => [-h, 0, h].forEach((dy) => draw(x + dx, y + dy)));

const blotches = (ctx, w, h, rand, count, colors, [minR, maxR]) =>
  Array.from({ length: count }).forEach(() => {
    const radius = minR + rand() * (maxR - minR);
    const color = pick(rand, colors);
    wrapped(w, h, rand() * w, rand() * h, (x, y) => {
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
      gradient.addColorStop(0, color);
      gradient.addColorStop(1, color.replace(/[\d.]+\)$/, '0)'));
      ctx.fillStyle = gradient;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    });
  });

const cracks = (ctx, w, h, rand, count, color) =>
  Array.from({ length: count }).forEach(() => {
    const steps = Array.from({ length: 18 }, () => [(rand() - 0.5) * 16, (rand() - 0.5) * 16]);
    wrapped(w, h, rand() * w, rand() * h, (x, y) => {
      ctx.beginPath();
      ctx.moveTo(x, y);
      steps.reduce(([px, py], [dx, dy]) => {
        ctx.lineTo(px + dx, py + dy);
        return [px + dx, py + dy];
      }, [x, y]);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.stroke();
    });
  });

const concrete = (ctx, w, h) => {
  const rand = seeded(11);
  ctx.fillStyle = '#cdc6ba';
  ctx.fillRect(0, 0, w, h);
  blotches(ctx, w, h, rand, 46, ['rgba(255,252,245,0.10)', 'rgba(140,128,110,0.08)', 'rgba(175,160,135,0.09)'], [40, 150]);
  blotches(ctx, w, h, rand, 7, ['rgba(55,50,45,0.16)', 'rgba(70,62,52,0.12)'], [14, 46]);
  speckle(ctx, w, h, rand, 9000, ['rgba(110,100,88,0.16)', 'rgba(255,255,255,0.22)', 'rgba(150,138,118,0.14)'], 1.6);
  cracks(ctx, w, h, rand, 4, 'rgba(95,88,78,0.32)');
  ctx.fillStyle = 'rgba(88,82,72,0.6)';
  ctx.fillRect(0, 0, w, 3);
  ctx.fillRect(0, 0, 3, h);
};

const asphalt = (ctx, w, h) => {
  const rand = seeded(23);
  ctx.fillStyle = '#505357';
  ctx.fillRect(0, 0, w, h);
  blotches(ctx, w, h, rand, 60, ['rgba(255,255,255,0.035)', 'rgba(0,0,0,0.045)', 'rgba(120,112,100,0.05)'], [30, 120]);
  speckle(ctx, w, h, rand, 14000, ['rgba(210,208,200,0.22)', 'rgba(0,0,0,0.22)', 'rgba(140,128,112,0.24)', 'rgba(90,92,96,0.5)'], 1.6);
  cracks(ctx, w, h, rand, 3, 'rgba(25,26,28,0.45)');
};

const grass = (ctx, w, h) => {
  const rand = seeded(37);
  ctx.fillStyle = '#6f9450';
  ctx.fillRect(0, 0, w, h);
  blotches(ctx, w, h, rand, 30, ['rgba(150,190,100,0.16)', 'rgba(60,90,40,0.16)', 'rgba(170,160,90,0.12)'], [30, 110]);
  Array.from({ length: 9000 }).forEach(() => {
    const x = rand() * w;
    const y = rand() * h;
    const angle = rand() * Math.PI * 2;
    const length = 2 + rand() * 5;
    ctx.strokeStyle = pick(rand, ['#5e8743', '#87ae62', '#4f7738', '#9cc174', '#77a052']);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length);
    ctx.stroke();
  });
};

const TILES_PER_SIDE = 3;

const wallTile = (ctx, w, h) => {
  const rand = seeded(53);
  const cell = w / TILES_PER_SIDE;
  ctx.fillStyle = '#d5cfc4';
  ctx.fillRect(0, 0, w, h);
  Array.from({ length: TILES_PER_SIDE * TILES_PER_SIDE }, (_, i) => [i % TILES_PER_SIDE, Math.floor(i / TILES_PER_SIDE)]).forEach(([x, y]) => {
    const tone = 240 + Math.floor(rand() * 10);
    const face = ctx.createLinearGradient(x * cell, y * cell, (x + 1) * cell, (y + 1) * cell);
    face.addColorStop(0, `rgb(${tone + 4},${tone + 4},${tone + 2})`);
    face.addColorStop(1, `rgb(${tone - 6},${tone - 7},${tone - 9})`);
    ctx.fillStyle = face;
    ctx.fillRect(x * cell + 2, y * cell + 2, cell - 3, cell - 3);
  });
};

const stucco = (ctx, w, h) => {
  const rand = seeded(61);
  ctx.fillStyle = '#f4f3ef';
  ctx.fillRect(0, 0, w, h);
  blotches(ctx, w, h, rand, 24, ['rgba(255,255,255,0.18)', 'rgba(150,140,120,0.025)'], [20, 80]);
  speckle(ctx, w, h, rand, 5000, ['rgba(0,0,0,0.035)', 'rgba(255,255,255,0.5)', 'rgba(120,110,95,0.05)'], 1.4);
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
    concrete: canvasTexture(keep, 512, 512, concrete),
    asphalt: canvasTexture(keep, 512, 512, asphalt),
    grass: canvasTexture(keep, 512, 512, grass),
    wallTile: canvasTexture(keep, 192, 192, wallTile),
    stucco: canvasTexture(keep, 256, 256, stucco),
    mosaic: canvasTexture(keep, 128, 128, mosaic),
    corrugated: canvasTexture(keep, 32, 4, corrugated),
    pavers: canvasTexture(keep, paverWidth, paverHeight, pavers),
  };
}
