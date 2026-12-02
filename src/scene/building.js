import { BUILDING, CANOPY } from './dimensions.js';

const GROUND_OPENINGS = [
  { kind: 'gate', x: [-11.6, -10.7], y: [0, 2.2] },
  { kind: 'gate', x: [-10, -8.4], y: [0, 2.2] },
  { kind: 'window', x: [-7.5, -6.7], y: [1.25, 2.1], grid: [2, 2] },
  { kind: 'window', x: [-5.65, -5.15], y: [0, 2.25], grid: [2, 8] },
  { kind: 'door', x: [-5.15, -4.2], y: [0, 2.25] },
  { kind: 'window', x: [-4.2, -3.7], y: [0, 2.25], grid: [2, 8] },
  { kind: 'window', x: [-2.9, -2], y: [1.25, 2.1], grid: [2, 2] },
  { kind: 'door', x: [-1.6, -0.8], y: [0, 2.15] },
  { kind: 'window', x: [0.25, 2.2], y: [1, 2.05], grid: [4, 2], awning: true },
  { kind: 'window', x: [2.75, 4.45], y: [0, 2.3], grid: [4, 4] },
  { kind: 'shutter', x: [6, 7.6], y: [0.95, 2.05], awning: true },
];

const UPPER_OPENINGS = [
  { kind: 'dark', x: [-9.5, -8.6], y: [0, 2.2] },
  { kind: 'window', x: [-5.6, -4.6], y: [1.05, 2.05], grid: [2, 2] },
  { kind: 'window', x: [-2.75, -2.35], y: [1.35, 1.85], grid: [1, 1] },
  { kind: 'window', x: [-1.75, -1.35], y: [1.35, 1.85], grid: [1, 1] },
  { kind: 'window', x: [-0.6, -0.2], y: [1.35, 1.85], grid: [1, 1] },
  { kind: 'window', x: [0.5, 2.2], y: [0, 2.25], grid: [4, 5] },
  { kind: 'window', x: [3.3, 4.8], y: [1.3, 1.9], grid: [4, 2] },
  { kind: 'window', x: [5.8, 7.3], y: [0, 2.25], grid: [4, 5] },
  { kind: 'window', x: [8.1, 9.4], y: [1.3, 1.9], grid: [4, 2] },
];

const SIGNS = [
  { text: 'VESTIÁRIO', x: -4.7, width: 3.1 },
  { text: 'ESCRITÓRIO', x: 3.6, width: 2.3 },
  { partner: 'mercadoLivre', x: 6.95, width: 2.6 },
];

const SIGN_HEIGHT = 0.62;
const SIGN_Y = 2.95;
const PLAQUES = [-11.15, -9.2, -1.2];
const SLAB_BEAMS = [-6.4, -0.95, 2.45, 5.35, 9.3];
const SIDE_WINDOWS = [-1.9, -2.7, -3.5, -4.3];
const FRAME = 0.06;
const MULLION = 0.035;

function glazing(kit, M, { x0, x1, y0, y1, z, grid: [columns, rows] }) {
  const width = x1 - x0;
  const height = y1 - y0;
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  kit.box(width, height, 0.03, M.glass, [cx, cy, z + 0.015]);
  kit.box(width, FRAME, 0.06, M.cream, [cx, y1 - FRAME / 2, z + 0.03]);
  kit.box(width, FRAME, 0.06, M.cream, [cx, y0 + FRAME / 2, z + 0.03]);
  kit.box(FRAME, height, 0.06, M.cream, [x0 + FRAME / 2, cy, z + 0.03]);
  kit.box(FRAME, height, 0.06, M.cream, [x1 - FRAME / 2, cy, z + 0.03]);
  Array.from({ length: columns - 1 }, (_, i) => x0 + ((i + 1) * width) / columns).forEach((x) =>
    kit.box(MULLION, height, 0.05, M.cream, [x, cy, z + 0.03]),
  );
  Array.from({ length: rows - 1 }, (_, i) => y0 + ((i + 1) * height) / rows).forEach((y) =>
    kit.box(width, MULLION, 0.05, M.cream, [cx, y, z + 0.03]),
  );
}

function awning(kit, M, cx, y, width, z) {
  kit.box(width, 0.04, 0.55, M.awning, [cx, y, z + 0.27], { rotation: [0.35, 0, 0], round: 0.015 });
  kit.box(width, 0.22, 0.02, M.awning, [cx, y - 0.2, z + 0.53]);
}

function opening(kit, M, spec, floorY, z) {
  const [x0, x1] = spec.x;
  const [y0, y1] = spec.y.map((value) => value + floorY);
  const width = x1 - x0;
  const height = y1 - y0;
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const builders = {
    gate: () => {
      kit.box(width, height, 0.02, M.dark, [cx, cy, z + 0.01]);
      const bars = Math.max(3, Math.round(width / 0.11));
      Array.from({ length: bars }, (_, i) => x0 + 0.04 + (i * (width - 0.08)) / (bars - 1)).forEach((x) =>
        kit.box(0.03, height, 0.03, M.bars, [x, cy, z + 0.035]),
      );
      [y0 + 0.05, y1 - 0.05, cy].forEach((y) => kit.box(width, 0.04, 0.04, M.bars, [cx, y, z + 0.04]));
    },
    door: () => {
      kit.box(width, height, 0.04, M.cream, [cx, cy, z + 0.02]);
      Array.from({ length: 5 }, (_, i) => x0 + ((i + 1) * width) / 6).forEach((x) =>
        kit.box(0.015, height - 0.12, 0.01, M.creamShade, [x, cy, z + 0.045]),
      );
    },
    dark: () => kit.box(width, height, 0.03, M.dark, [cx, cy, z + 0.015]),
    window: () => glazing(kit, M, { x0, x1, y0, y1, z, grid: spec.grid }),
    shutter: () => {
      kit.box(width, height, 0.04, M.shutter, [cx, cy, z + 0.02]);
      Array.from({ length: Math.floor(height / 0.09) }, (_, i) => y0 + 0.045 + i * 0.09).forEach((y) =>
        kit.box(width, 0.012, 0.01, M.shutterShade, [cx, y, z + 0.045]),
      );
      kit.box(width + 0.15, 0.05, 0.14, M.dark, [cx, y0 - 0.025, z + 0.07]);
    },
  };
  builders[spec.kind]();
  if (spec.awning) awning(kit, M, cx, y1 + 0.24, width + 0.3, z);
}

function shell(kit, M) {
  const { left, right, back, front, top, tileHeight, mosaicHeight } = BUILDING;
  const width = right - left;
  const depth = front - back;
  const cx = (left + right) / 2;
  const cz = (front + back) / 2;
  kit.box(width, top, depth, M.paint, [cx, top / 2, cz], { round: 0.06 });
  kit.box(width, tileHeight, 0.03, M.wallTile, [cx, tileHeight / 2, front + 0.015]);
  kit.box(width, mosaicHeight, 0.035, M.mosaic, [cx, tileHeight + mosaicHeight / 2, front + 0.0175]);
  [left - 0.015, right + 0.015].forEach((x) => {
    kit.box(0.03, tileHeight, depth, M.wallTile, [x, tileHeight / 2, cz]);
    kit.box(0.035, mosaicHeight, depth, M.mosaic, [x, tileHeight + mosaicHeight / 2, cz]);
  });
  const claddingHeight = CANOPY.roofY - top;
  const claddingY = (top + CANOPY.roofY) / 2;
  kit.box(CANOPY.width, claddingHeight, 0.03, M.cladding, [0, claddingY, back - 0.045]);
  kit.box(CANOPY.width, claddingHeight, 0.03, M.slab, [0, claddingY, back - 0.015]);
  SIDE_WINDOWS.forEach((z) => {
    kit.box(0.03, 0.5, 0.6, M.glass, [left - 0.015, 5.35, z]);
    kit.box(0.05, 0.05, 0.6, M.cream, [left - 0.025, 5.6, z]);
    kit.box(0.05, 0.05, 0.6, M.cream, [left - 0.025, 5.1, z]);
  });
}

function balcony(kit, M) {
  const { left, right, front, groundFloor, slabTop, balconyDepth, railingHeight } = BUILDING;
  const length = right - left;
  const cx = (left + right) / 2;
  const slabHeight = slabTop - groundFloor;
  const edge = front + balconyDepth - 0.05;
  const railTop = slabTop + railingHeight;
  const balusterHeight = railingHeight - 0.1;
  const balusterY = slabTop + 0.1 + balusterHeight / 2;

  kit.box(length + 0.2, slabHeight, balconyDepth, M.slab, [cx, groundFloor + slabHeight / 2, front + balconyDepth / 2], { round: 0.05 });
  SLAB_BEAMS.forEach((x) => kit.box(0.22, 0.3, balconyDepth, M.slab, [x, groundFloor - 0.15, front + balconyDepth / 2], { round: 0.04 }));

  const along = { segments: 10, rotation: [0, 0, Math.PI / 2] };
  const across = { segments: 10, rotation: [Math.PI / 2, 0, 0] };
  const baluster = (x, z) => kit.cylinder(0.011, 0.011, balusterHeight, M.railing, [x, balusterY, z], { segments: 6 });
  kit.cylinder(0.03, 0.03, length, M.railing, [cx, railTop, edge], along);
  kit.cylinder(0.018, 0.018, length, M.railing, [cx, slabTop + 0.1, edge], along);
  const count = Math.round(length / 0.12);
  Array.from({ length: count + 1 }, (_, i) => left + (i * length) / count).forEach((x) => baluster(x, edge));
  [left, right].forEach((x) => {
    kit.cylinder(0.03, 0.03, balconyDepth, M.railing, [x, railTop, front + balconyDepth / 2], across);
    Array.from({ length: 9 }, (_, i) => front + 0.1 + i * 0.12).forEach((z) => baluster(x, z));
  });
}

function signage(kit, M, decals, z) {
  SIGNS.forEach(({ text, partner, x, width }) => {
    const aspect = width / SIGN_HEIGHT;
    const panel = partner ? M[`${partner}Panel`] : M.brandPanel;
    const face = partner ? decals[partner](aspect) : decals.sign(text, aspect);
    kit.box(width, SIGN_HEIGHT, 0.1, panel, [x, SIGN_Y, z + 0.05], { round: 0.025 });
    kit.decal(width, SIGN_HEIGHT, face, [x, SIGN_Y, z + 0.106], 0);
  });
  PLAQUES.forEach((x) => kit.box(0.42, 0.14, 0.02, M.plaque, [x, 2.3, z + 0.01]));
  [8.6, 9.05].forEach((x) => kit.box(0.35, 0.45, 0.12, M.meter, [x, 1.6, z + 0.06], { round: 0.02 }));
}

export function buildBuilding(kit, M, decals) {
  const groundFace = BUILDING.front + 0.03;
  shell(kit, M);
  balcony(kit, M);
  GROUND_OPENINGS.forEach((spec) => opening(kit, M, spec, 0, groundFace));
  UPPER_OPENINGS.forEach((spec) => opening(kit, M, spec, BUILDING.slabTop, BUILDING.front));
  signage(kit, M, decals, groundFace);
}
