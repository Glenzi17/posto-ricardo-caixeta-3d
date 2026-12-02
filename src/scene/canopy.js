import { CANOPY, ISLAND_HEIGHT } from './dimensions.js';

const CHORD = 0.09;
const WEB = 0.05;
const PANEL = 1.2;
const DECAL_GAP = 0.006;

function fascia(kit, M, decals) {
  const { width, depth, fasciaTop, fasciaHeight, fasciaDepth, logoHeight, frontLogos } = CANOPY;
  const halfWidth = width / 2;
  const halfDepth = depth / 2;
  const centerY = fasciaTop - fasciaHeight / 2;
  const bottomY = fasciaTop - fasciaHeight;
  const outer = fasciaDepth / 2 + DECAL_GAP;

  kit.box(width + fasciaDepth * 2, fasciaHeight, fasciaDepth, M.brandPanel, [0, centerY, halfDepth], { round: 0.035 });
  kit.box(width + fasciaDepth * 2 + 0.1, 0.08, fasciaDepth + 0.12, M.silver, [0, fasciaTop + 0.04, halfDepth], { round: 0.03 });
  kit.box(width + fasciaDepth * 2 + 0.04, 0.05, fasciaDepth + 0.04, M.silver, [0, bottomY - 0.02, halfDepth], { round: 0.02 });
  [-1, 1].forEach((side) => {
    const x = side * halfWidth;
    kit.box(fasciaDepth, fasciaHeight, depth, M.brandPanel, [x, centerY, 0], { round: 0.035 });
    kit.box(fasciaDepth + 0.12, 0.08, depth, M.silver, [x, fasciaTop + 0.04, 0], { round: 0.03 });
    kit.box(fasciaDepth + 0.04, 0.05, depth, M.silver, [x, bottomY - 0.02, 0], { round: 0.02 });
  });

  const logo = decals.logo();
  const logoWidth = logoHeight * decals.logoAspect;
  Object.entries(frontLogos).forEach(([count, positions]) =>
    positions.forEach((x) => {
      const mesh = kit.decal(logoWidth, logoHeight, logo, [x, centerY, halfDepth + outer], 0);
      mesh.userData.variant = `logos:${count}`;
    }),
  );
  kit.decal(logoWidth, logoHeight, logo, [halfWidth + outer, centerY, 0], Math.PI / 2);
  kit.decal(logoWidth, logoHeight, logo, [-halfWidth - outer, centerY, 0], -Math.PI / 2);
}

function girder(kit, M, from, to) {
  const { roofY, trussBottom } = CANOPY;
  const top = roofY - 0.1;
  const span = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const panels = Math.max(2, Math.round(span / PANEL));
  const at = (t, y) => [from[0] + (to[0] - from[0]) * t, y, from[1] + (to[1] - from[1]) * t];
  kit.strut(at(0, top), at(1, top), CHORD, M.truss, { tube: true });
  kit.strut(at(0, trussBottom), at(1, trussBottom), CHORD, M.truss, { tube: true });
  Array.from({ length: panels }, (_, i) => i).forEach((i) => {
    const [a, b] = i % 2 ? [top, trussBottom] : [trussBottom, top];
    kit.strut(at(i / panels, a), at((i + 1) / panels, b), WEB, M.truss, { tube: true });
  });
}

function structure(kit, M) {
  const { width, depth, roofY, trussBottom, columns, trussX, trussZ, lights } = CANOPY;
  const halfWidth = width / 2 - 0.15;
  const halfDepth = depth / 2 - 0.15;

  kit.box(width, 0.06, depth, M.roof, [0, roofY, 0]);
  trussX.forEach((x) => girder(kit, M, [x, -halfDepth], [x, halfDepth]));
  trussZ.forEach((z) => girder(kit, M, [-halfWidth, z], [halfWidth, z]));
  Array.from({ length: 11 }, (_, i) => -halfDepth + 0.3 + (i * (depth - 0.9)) / 10).forEach((z) =>
    kit.box(width - 0.3, 0.05, 0.08, M.truss, [0, roofY - 0.06, z]),
  );

  columns.forEach(({ x, z }) => {
    const height = trussBottom - ISLAND_HEIGHT;
    kit.box(0.42, height, 0.42, M.truss, [x, ISLAND_HEIGHT + height / 2, z], { round: 0.07 });
    kit.box(0.72, 0.55, 0.72, M.islandBlack, [x, ISLAND_HEIGHT + 0.275, z], { round: 0.05 });
    kit.box(0.8, 0.08, 0.8, M.truss, [x, trussBottom + 0.04, z], { round: 0.03 });
  });

  lights.x.forEach((x) =>
    lights.z.forEach((z) => {
      kit.box(1.2, 0.1, 0.5, M.silver, [x, trussBottom - 0.02, z], { cast: false, round: 0.03 });
      kit.box(1.08, 0.02, 0.4, M.light, [x, trussBottom - 0.075, z], { cast: false });
    }),
  );
}

export function buildCanopy(kit, M, decals) {
  fascia(kit, M, decals);
  structure(kit, M);
}
