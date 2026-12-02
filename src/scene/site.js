import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { SITE } from './dimensions.js';

const LAYER = 0.02;
const BIG_LIDS = [[-16.5, 6.5], [-12, 7.8], [-9.6, 5.2]];
const SMALL_LIDS = [[-17.8, 3.2], [-15.2, 4], [-11, 3.8], [-13.2, 5.6], [-10.2, 7.9]];
const ARROWS = [[-9, 6.3], [1, 6.6], [12, 1.4]];
const BOLLARDS = [-10.5, -1.2, 5];
const TREE_LINE_END = -24;

const span = (min, max) => [max - min, (min + max) / 2];

const seeded = (seed) => {
  const state = { value: seed };
  return () => {
    state.value = (state.value * 16807) % 2147483647;
    return (state.value - 1) / 2147483646;
  };
};

function ground(kit, M) {
  const { plate, forecourt, sidewalk, avenue, sideStreet, planter } = SITE;
  const [plateWidth, plateX] = span(plate.minX, plate.maxX);
  const [plateDepth, plateZ] = span(plate.minZ, plate.maxZ);
  kit.mesh(new RoundedBoxGeometry(plateWidth, 0.8, plateDepth, 4, 0.3), M.plateBase, [plateX, -0.4, plateZ], { cast: false });

  const layer = (minX, maxX, minZ, maxZ, material, y = LAYER / 2, height = LAYER) => {
    const [width, x] = span(minX, maxX);
    const [depth, z] = span(minZ, maxZ);
    return kit.box(width, height, depth, material, [x, y, z], { cast: false });
  };
  layer(forecourt.minX, forecourt.maxX, forecourt.minZ, forecourt.maxZ, M.concrete);
  layer(plate.minX, sideStreet.minX, sidewalk.minZ, sidewalk.maxZ, M.pavers, 0.015, 0.03);
  layer(sideStreet.maxX, plate.maxX, sidewalk.minZ, sidewalk.maxZ, M.pavers, 0.015, 0.03);
  layer(plate.minX, plate.maxX, avenue.minZ, avenue.maxZ, M.asphalt);
  layer(sideStreet.minX, sideStreet.maxX, plate.minZ, avenue.minZ, M.asphalt);
  layer(plate.minX, plate.maxX, avenue.maxZ, plate.maxZ, M.grass);

  const kerb = (minX, maxX, minZ, maxZ) => layer(minX, maxX, minZ, maxZ, M.kerb, 0.07, 0.14);
  kerb(plate.minX, sideStreet.minX, avenue.minZ - 0.09, avenue.minZ + 0.09);
  kerb(sideStreet.maxX, plate.maxX, avenue.minZ - 0.09, avenue.minZ + 0.09);
  kerb(sideStreet.minX - 0.18, sideStreet.minX, plate.minZ, forecourt.minZ);
  kerb(sideStreet.maxX, sideStreet.maxX + 0.18, plate.minZ, avenue.minZ);
  const center = (avenue.minZ + avenue.maxZ) / 2;
  [center - 0.1, center + 0.1].forEach((z) => layer(plate.minX, plate.maxX, z - 0.05, z + 0.05, M.yellowPaint, 0.022, 0.006));

  layer(planter.minX, planter.maxX, planter.minZ, planter.maxZ, M.grass, planter.height / 2, planter.height);
  [planter.minZ, planter.maxZ].forEach((z) => layer(planter.minX, planter.maxX, z - 0.06, z + 0.06, M.yellowPaint, 0.08, 0.16));
  [planter.minX, planter.maxX].forEach((x) => layer(x - 0.06, x + 0.06, planter.minZ, planter.maxZ, M.yellowPaint, 0.08, 0.16));
  layer(-16, 15, 9.12, 9.38, M.dark, 0.012, 0.024);
}

function forecourtMarks(kit, M) {
  BIG_LIDS.forEach(([x, z]) => kit.cylinder(0.9, 0.9, 0.03, M.lid, [x, 0.025, z], { cast: false, segments: 32 }));
  SMALL_LIDS.forEach(([x, z]) => kit.cylinder(0.33, 0.33, 0.03, M.lid, [x, 0.025, z], { cast: false, segments: 20 }));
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
  BOLLARDS.forEach((x) => kit.cylinder(0.06, 0.06, 0.9, M.dark, [x, 0.45, 9.05]));
}

function palm(kit, M) {
  const { x, z } = SITE.palm;
  const base = SITE.planter.height;
  const height = 7.5;
  kit.cylinder(0.17, 0.24, height, M.trunk, [x, base + height / 2, z], { segments: 10 });
  kit.cylinder(0.25, 0.25, 1, M.trunkPaint, [x, base + 0.5, z], { segments: 10 });
  Array.from({ length: 11 }, (_, i) => (i * Math.PI * 2) / 11).forEach((angle, i) => {
    const frond = kit.group([x, base + height, z], undefined, angle);
    kit.box(0.55, 0.02, 3, M.palmLeaf, [0, -0.45, 1.4], { parent: frond, rotation: [0.32 + (i % 3) * 0.12, 0, 0] });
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
      const crown = kit.mesh(new THREE.IcosahedronGeometry(radius, 1), M.foliage, [x + rand() - 0.5, 1.6 + radius, z]);
      crown.scale.set(1, 1.35, 1);
    });
  Array.from({ length: 27 }, (_, i) => plate.minX + 0.5 + i * 2.6).forEach((x) =>
    kit.box(0.08, 1.6, 0.08, M.fence, [x, 0.8, avenue.maxZ + 1]),
  );
  [0.6, 1.3].forEach((y) => kit.box(plate.maxX - plate.minX - 1, 0.02, 0.02, M.fence, [0, y, avenue.maxZ + 1]));
}

export function buildSite(kit, M) {
  ground(kit, M);
  forecourtMarks(kit, M);
  palm(kit, M);
  treeLine(kit, M);
}
