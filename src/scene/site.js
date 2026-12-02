import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { kerbX, SITE, STREET_ANGLE } from './dimensions.js';

const ROAD = 0.02;
const WALK = 0.04;
const BIG_LIDS = [[-16.5, 6.5], [-12, 7.8], [-9.6, 5.2]];
const SMALL_LIDS = [[-17.8, 3.2], [-15.2, 4], [-11, 3.8], [-13.2, 5.6], [-10.2, 7.9]];
const ARROWS = [[-9, 7.4], [1, 7.6], [12.4, 1.4]];
const BOLLARDS = [-10.5, -1.2, 5];
const TREE_LINE_END = -40;

const span = (min, max) => [max - min, (min + max) / 2];

const seeded = (seed) => {
  const state = { value: seed };
  return () => {
    state.value = (state.value * 16807) % 2147483647;
    return (state.value - 1) / 2147483646;
  };
};

const streetEdges = ({ leftKerbX }) => ({
  left: (z) => kerbX(leftKerbX, z),
  right: (z) => kerbX(leftKerbX + SITE.streetWidth, z),
});

const strip = (edge, offset, fromZ, toZ) => [
  [edge(fromZ), fromZ],
  [edge(fromZ) + offset, fromZ],
  [edge(toZ) + offset, toZ],
  [edge(toZ), toZ],
];

function ground(kit, M) {
  const { plate, forecourt, sidewalk, avenue, sideStreets } = SITE;
  const [plateWidth, plateX] = span(plate.minX, plate.maxX);
  const [plateDepth, plateZ] = span(plate.minZ, plate.maxZ);
  kit.mesh(new RoundedBoxGeometry(plateWidth, 0.8, plateDepth, 4, 0.3), M.plateBase, [plateX, -0.4, plateZ], { cast: false });

  const lourenco = streetEdges(sideStreets.lourencoPierrotte);
  const maria = streetEdges(sideStreets.mariaBatistaSilva);
  const walkWidth = SITE.streetSidewalk / Math.cos(STREET_ANGLE);
  const near = sidewalk.minZ;
  const far = sidewalk.maxZ;

  kit.slab(
    [[forecourt.minX, forecourt.minZ], [maria.left(forecourt.minZ), forecourt.minZ], [maria.left(near), near], [forecourt.minX, near]],
    ROAD,
    M.concrete,
  );
  [lourenco, maria].forEach((street) =>
    kit.slab(
      [[street.left(plate.minZ), plate.minZ], [street.right(plate.minZ), plate.minZ], [street.right(avenue.minZ), avenue.minZ], [street.left(avenue.minZ), avenue.minZ]],
      ROAD,
      M.asphalt,
    ),
  );

  [
    [[plate.minX, near], [lourenco.left(near), near], [lourenco.left(far), far], [plate.minX, far]],
    [[lourenco.right(near), near], [maria.left(near), near], [maria.left(far), far], [lourenco.right(far), far]],
    [[maria.right(near), near], [plate.maxX, near], [plate.maxX, far], [maria.right(far), far]],
    strip(lourenco.left, -walkWidth, plate.minZ, near),
    strip(lourenco.right, walkWidth, plate.minZ, near),
    strip(maria.right, walkWidth, plate.minZ, near),
    strip(maria.left, -walkWidth, plate.minZ, forecourt.minZ),
  ].forEach((points) => kit.slab(points, WALK, M.pavers));

  const layer = (minX, maxX, minZ, maxZ, material, y, height) => {
    const [width, x] = span(minX, maxX);
    const [depth, z] = span(minZ, maxZ);
    return kit.box(width, height, depth, material, [x, y, z], { cast: false });
  };
  layer(plate.minX, plate.maxX, avenue.minZ, avenue.maxZ, M.asphalt, ROAD / 2, ROAD);
  layer(plate.minX, plate.maxX, avenue.maxZ, plate.maxZ, M.grass, ROAD / 2, ROAD);
  const center = (avenue.minZ + avenue.maxZ) / 2;
  [center - 0.1, center + 0.1].forEach((z) => layer(plate.minX, plate.maxX, z - 0.05, z + 0.05, M.yellowPaint, 0.022, 0.006));

  const kerbAlongAvenue = (minX, maxX, z) =>
    kit.box(maxX - minX, 0.16, 0.18, M.kerb, [(minX + maxX) / 2, 0.08, z], { cast: false, round: 0.03 });
  kerbAlongAvenue(plate.minX, lourenco.left(avenue.minZ), avenue.minZ);
  kerbAlongAvenue(lourenco.right(avenue.minZ), maria.left(avenue.minZ), avenue.minZ);
  kerbAlongAvenue(maria.right(avenue.minZ), plate.maxX, avenue.minZ);
  kerbAlongAvenue(plate.minX, plate.maxX, avenue.maxZ);
  [lourenco.left, lourenco.right, maria.left, maria.right].forEach((edge) =>
    kit.strut([edge(plate.minZ), 0.07, plate.minZ], [edge(avenue.minZ), 0.07, avenue.minZ], 0.16, M.kerb, { cast: false }),
  );
}

function planter(kit, M) {
  const { minX, maxX, minZ, maxZ, height } = SITE.planter;
  const [width, x] = span(minX, maxX);
  const [depth, z] = span(minZ, maxZ);
  kit.box(width, height, depth, M.grass, [x, height / 2, z], { cast: false });
  [minZ, maxZ].forEach((edge) => kit.box(width + 0.12, 0.18, 0.12, M.yellowPaint, [x, 0.09, edge], { cast: false, round: 0.03 }));
  [minX, maxX].forEach((edge) => kit.box(0.12, 0.18, depth, M.yellowPaint, [edge, 0.09, z], { cast: false, round: 0.03 }));
  kit.box(31, 0.024, 0.26, M.dark, [-0.5, 0.012, 9.25], { cast: false });
}

function forecourtMarks(kit, M) {
  BIG_LIDS.forEach(([x, z]) => {
    kit.cylinder(0.92, 0.92, 0.03, M.lidRim, [x, 0.022, z], { cast: false, segments: 40 });
    kit.cylinder(0.84, 0.84, 0.034, M.lid, [x, 0.024, z], { cast: false, segments: 40 });
  });
  SMALL_LIDS.forEach(([x, z]) => kit.cylinder(0.33, 0.33, 0.03, M.lid, [x, 0.025, z], { cast: false, segments: 24 }));
  [[-19, -8, 1.6, 1.6], [-19, -8, 9, 9], [-19, -19, 1.6, 9], [-8, -8, 1.6, 9]].forEach(([x0, x1, z0, z1]) => {
    const [width, x] = span(x0 - 0.03, x1 + 0.03);
    const [depth, z] = span(z0 - 0.03, z1 + 0.03);
    kit.box(width, 0.012, depth, M.dark, [x, 0.024, z], { cast: false });
  });

  const arrow = new THREE.Shape();
  [[-1.1, -0.17], [0.4, -0.17], [0.4, -0.45], [1.1, 0], [0.4, 0.45], [0.4, 0.17], [-1.1, 0.17]].forEach(([x, y], i) =>
    i === 0 ? arrow.moveTo(x, y) : arrow.lineTo(x, y),
  );
  ARROWS.forEach(([x, z]) =>
    kit.mesh(new THREE.ShapeGeometry(arrow), M.yellowPaint, [x, 0.023, z], { cast: false, rotation: [-Math.PI / 2, 0, 0] }),
  );
  BOLLARDS.forEach((x) => {
    kit.cylinder(0.06, 0.06, 0.9, M.dark, [x, 0.45, 9.05], { segments: 10 });
    kit.cylinder(0.065, 0.065, 0.12, M.yellowPaint, [x, 0.78, 9.05], { segments: 10 });
  });
}

function palm(kit, M) {
  const { x, z } = SITE.palm;
  const base = SITE.planter.height;
  const height = 7.5;
  kit.cylinder(0.17, 0.24, height, M.trunk, [x, base + height / 2, z], { segments: 12 });
  kit.cylinder(0.25, 0.25, 1, M.trunkPaint, [x, base + 0.5, z], { segments: 12 });
  Array.from({ length: 13 }, (_, i) => (i * Math.PI * 2) / 13).forEach((angle, i) => {
    const frond = kit.group([x, base + height, z], undefined, angle);
    const droop = 0.3 + (i % 3) * 0.14;
    kit.box(0.5, 0.02, 1.7, M.palmLeaf, [0, -0.2, 0.8], { parent: frond, rotation: [droop, 0, 0] });
    kit.box(0.36, 0.02, 1.5, M.palmLeaf, [0, -0.78, 2.15], { parent: frond, rotation: [droop + 0.5, 0, 0] });
  });
}

function treeLine(kit, M) {
  const { plate, avenue } = SITE;
  const rand = seeded(97);
  Array.from({ length: 23 }, (_, i) => plate.minX + 1 + i * 2.95)
    .filter((x) => x < TREE_LINE_END)
    .forEach((x) => {
      const radius = 1.5 + rand() * 0.8;
      const z = avenue.maxZ + 2.8 + rand() * 2.2;
      kit.cylinder(0.14, 0.18, 1.8, M.trunk, [x, 0.9, z], { segments: 8 });
      const crown = kit.mesh(new THREE.IcosahedronGeometry(radius, 2), M.foliage, [x + rand() - 0.5, 1.6 + radius, z]);
      crown.scale.set(1, 1.2, 1);
    });
  Array.from({ length: 35 }, (_, i) => plate.minX + 0.5 + i * 2.6).forEach((x) =>
    kit.cylinder(0.04, 0.04, 1.6, M.fence, [x, 0.8, avenue.maxZ + 1], { segments: 8 }),
  );
  [0.6, 1.3].forEach((y) =>
    kit.cylinder(0.012, 0.012, plate.maxX - plate.minX - 1, M.fence, [(plate.minX + plate.maxX) / 2, y, avenue.maxZ + 1], {
      segments: 6,
      rotation: [0, 0, Math.PI / 2],
    }),
  );
}

export function buildSite(kit, M) {
  ground(kit, M);
  planter(kit, M);
  forecourtMarks(kit, M);
  palm(kit, M);
  treeLine(kit, M);
}
