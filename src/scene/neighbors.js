import * as THREE from 'three';
import { kerbX, SITE, STREET_ANGLE } from './dimensions.js';

const X_AXIS = [Math.cos(STREET_ANGLE), -Math.sin(STREET_ANGLE)];
const Z_AXIS = [Math.sin(STREET_ANGLE), Math.cos(STREET_ANGLE)];
const GAP = 2.2;
const { lourencoPierrotte, mariaBatistaSilva } = SITE.sideStreets;
const MARIA_RIGHT = mariaBatistaSilva.leftKerbX + SITE.streetWidth;

const HOUSES = [
  { x: -5.5, z: -15, width: 7, depth: 8 },
  { x: -14, z: -16, width: 7.5, depth: 7 },
  { x: -23.5, z: -15.5, width: 7, depth: 8 },
  { x: -30, z: -22.5, width: 6, depth: 6 },
  { x: 2.5, z: -22.6, width: 7, depth: 6.5 },
];

const STREET_HOUSES = [
  { kerb: lourencoPierrotte.leftKerbX, frontZ: 8.2, width: 6.5, depth: 8 },
  { kerb: lourencoPierrotte.leftKerbX, frontZ: -3, width: 5.5, depth: 7.5 },
];

const onStreet = (kerbFrontX, frontZ, side, width, length) => {
  const cornerX = kerbX(kerbFrontX, frontZ) + side * GAP * X_AXIS[0];
  const cornerZ = frontZ + side * GAP * X_AXIS[1];
  return [
    cornerX + side * (width / 2) * X_AXIS[0] - (length / 2) * Z_AXIS[0],
    0,
    cornerZ + side * (width / 2) * X_AXIS[1] - (length / 2) * Z_AXIS[1],
  ];
};

function house(kit, M, node, width, depth) {
  const wall = 3.1;
  const options = { parent: node, round: 0.04 };
  kit.box(width, wall, depth, M.neighborWhite, [0, wall / 2, 0], options);
  kit.box(width + 0.04, 0.5, depth + 0.04, M.neighborBase, [0, 0.25, 0], options);
  const radius = Math.hypot(width, depth) / 2 + 0.5;
  kit.mesh(new THREE.ConeGeometry(radius, 1.7, 4, 1, false, Math.PI / 4), M.roofTile, [0, wall + 0.85, 0], {
    parent: node,
    scale: [(width + 0.8) / (radius * Math.SQRT2), 1, (depth + 0.8) / (radius * Math.SQRT2)],
  });
}

function warehouse(kit, M) {
  const [width, length] = [11, 17];
  const node = kit.group(onStreet(MARIA_RIGHT, 8.6, 1, width, length), undefined, STREET_ANGLE);
  const options = { parent: node, round: 0.05 };
  kit.box(width, 4.8, length, M.neighborGreen, [0, 2.4, 0], options);
  kit.box(width + 0.04, 1.7, length + 0.04, M.neighborTeal, [0, 5.65, 0], options);
  kit.box(width + 0.6, 0.15, length + 0.6, M.metalRoof, [0, 6.58, 0], { parent: node, rotation: [0, 0, 0.04] });
  kit.box(0.06, 3.4, 4.5, M.dark, [-width / 2 - 0.03, 1.7, 3.5], { parent: node });
  kit.box(0.06, 2.2, 2.4, M.dark, [-width / 2 - 0.03, 1.1, -4], { parent: node });
  kit.box(4.2, 2.6, 0.06, M.glass, [0, 1.5, length / 2 + 0.03], { parent: node });
}

function yellowBuilding(kit, M) {
  const [width, length] = [8.5, 11];
  const node = kit.group(onStreet(MARIA_RIGHT, -10.8, 1, width, length), undefined, STREET_ANGLE);
  kit.box(width, 6.2, length, M.neighborYellow, [0, 3.1, 0], { parent: node, round: 0.05 });
  [[-4.1, 5.35], [0, 5.35], [4.1, 5.35], [-4.1, -5.35], [4.1, -5.35]].forEach(([x, z]) =>
    kit.box(0.3, 2.4, 0.3, M.neighborYellow, [x, 7.4, z], { parent: node, round: 0.03 }),
  );
  kit.box(width + 0.5, 0.15, length + 0.5, M.metalRoof, [0, 8.65, 0], { parent: node });
  [-3, 0.5, 4].forEach((z) =>
    [1.8, 4.6].forEach((y) => kit.box(0.06, 1.1, 1.4, M.glass, [-width / 2 - 0.03, y, z], { parent: node })),
  );
}

function rearBuilding(kit, M) {
  const [width, length] = [9, 9.4];
  const node = kit.group(onStreet(mariaBatistaSilva.leftKerbX, -10.8, -1, width, length), undefined, STREET_ANGLE);
  kit.box(width, 6.4, length, M.neighborWhite, [0, 3.2, 0], { parent: node, round: 0.05 });
  kit.box(width + 0.04, 1.6, length + 0.04, M.neighborYellow, [0, 7.2, 0], { parent: node, round: 0.04 });
  kit.box(width + 0.5, 0.12, length + 0.4, M.metalRoof, [0, 8.06, 0], { parent: node });
  kit.box(0.06, 2.6, 2.8, M.dark, [width / 2 + 0.03, 1.3, 2], { parent: node });
  [-2.5, 1.5].forEach((z) => kit.box(0.06, 1, 1.4, M.glass, [width / 2 + 0.03, 4.6, z], { parent: node }));
}

function shed(kit, M) {
  kit.box(7, 4, 9, M.tarp, [-24.5, 2, -5.5], { round: 0.06 });
  kit.box(7.6, 0.12, 9.6, M.metalRoof, [-24.5, 4.1, -5.5], { rotation: [0.05, 0, 0] });
}

export function buildNeighbors(kit, M) {
  HOUSES.forEach(({ x, z, width, depth }) => house(kit, M, kit.group([x, 0, z]), width, depth));
  STREET_HOUSES.forEach(({ kerb, frontZ, width, depth }) =>
    house(kit, M, kit.group(onStreet(kerb, frontZ, -1, width, depth), undefined, STREET_ANGLE), width, depth),
  );
  warehouse(kit, M);
  yellowBuilding(kit, M);
  rearBuilding(kit, M);
  shed(kit, M);
}
