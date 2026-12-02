import * as THREE from 'three';

const HOUSES = [
  { x: -5.5, z: -15, width: 7, depth: 8 },
  { x: -14, z: -16, width: 7.5, depth: 7 },
  { x: -23.5, z: -15.5, width: 7, depth: 8 },
  { x: -30, z: -22.5, width: 6, depth: 6 },
  { x: 2.5, z: -21.5, width: 7, depth: 7 },
];

function house(kit, M, { x, z, width, depth }) {
  const wall = 3.1;
  kit.box(width, wall, depth, M.neighborWhite, [x, wall / 2, z]);
  const radius = Math.hypot(width, depth) / 2 + 0.5;
  kit.mesh(new THREE.ConeGeometry(radius, 1.7, 4, 1, false, Math.PI / 4), M.roofTile, [x, wall + 0.85, z], {
    scale: [(width + 0.8) / (radius * Math.SQRT2), 1, (depth + 0.8) / (radius * Math.SQRT2)],
  });
}

function warehouse(kit, M) {
  kit.box(13, 4.8, 18, M.neighborGreen, [30, 2.4, -3]);
  kit.box(13, 1.7, 18, M.neighborTeal, [30, 5.65, -3]);
  kit.box(13.6, 0.15, 18.6, M.metalRoof, [30, 6.58, -3], { rotation: [0, 0, 0.04] });
  kit.box(0.05, 3.4, 4.5, M.dark, [23.48, 1.7, 0.5]);
  kit.box(0.05, 2.2, 2.4, M.dark, [23.48, 1.1, -7]);
}

function yellowBuilding(kit, M) {
  kit.box(8.5, 6.2, 11, M.neighborYellow, [27.8, 3.1, -18.5]);
  [[24, -13.4], [27.8, -13.4], [31.6, -13.4], [24, -23.6], [31.6, -23.6]].forEach(([x, z]) =>
    kit.box(0.3, 2.4, 0.3, M.neighborYellow, [x, 7.4, z]),
  );
  kit.box(9, 0.15, 11.5, M.metalRoof, [27.8, 8.65, -18.5]);
}

function rearBuilding(kit, M) {
  kit.box(10.5, 6.4, 9.4, M.neighborWhite, [10.25, 3.2, -12]);
  kit.box(10.5, 1.6, 9.4, M.neighborYellow, [10.25, 7.2, -12]);
  kit.box(11, 0.12, 9.8, M.metalRoof, [10.25, 8.06, -12]);
  kit.box(0.05, 2.6, 2.8, M.dark, [15.53, 1.3, -10]);
}

function shed(kit, M) {
  kit.box(10, 4, 10, M.tarp, [-29, 2, -6]);
  kit.box(10.6, 0.12, 10.6, M.metalRoof, [-29, 4.1, -6], { rotation: [0.05, 0, 0] });
}

export function buildNeighbors(kit, M) {
  HOUSES.forEach((spec) => house(kit, M, spec));
  warehouse(kit, M);
  yellowBuilding(kit, M);
  rearBuilding(kit, M);
  shed(kit, M);
}
