import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ISLAND_HEIGHT, ISLANDS, SITE, TOTEM } from './dimensions.js';

const FUELS = {
  gasoline: { label: 'GASOLINA', letter: 'G', lines: ['GASOLINA'] },
  ethanol: { label: 'ETANOL', letter: 'E', lines: ['ETANOL', 'DIESEL S-10'] },
  diesel: { label: 'DIESEL', letter: 'D', lines: ['DIESEL'] },
};

const FUEL_BOX = { width: 1.35, height: 0.42, depth: 0.22, y: 4.4 };
const TOTEM_PANEL = { width: 1.45, height: 2.45, legHeight: 0.7 };

function hose(kit, M, parent, side) {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(side * 0.5, 1.95, 0),
    new THREE.Vector3(side * 0.68, 1.45, 0.06),
    new THREE.Vector3(side * 0.72, 0.4, 0.12),
    new THREE.Vector3(side * 0.64, 0.22, 0.1),
    new THREE.Vector3(side * 0.56, 0.95, 0.04),
  ]);
  kit.mesh(new THREE.TubeGeometry(curve, 32, 0.03, 8), M.hose, [0, 0, 0], { parent });
  kit.box(0.09, 0.3, 0.14, M.pumpDark, [side * 0.55, 1.05, 0], { parent, rotation: [0, 0, side * 0.2], round: 0.03 });
}

function pump(kit, M, decals, x, z, fuel) {
  const node = kit.group([x, ISLAND_HEIGHT, z]);
  const body = decals.pumpBody();
  const head = decals.pumpHead(FUELS[fuel].label);
  const sides = [M.pumpSilver, M.pumpSilver, M.pumpSilver, M.pumpSilver];
  kit.box(1.04, 0.08, 0.6, M.pumpDark, [0, 0.04, 0], { parent: node, round: 0.02 });
  kit.faced(1, 1.32, 0.55, [...sides, body, body], [0, 0.74, 0], { parent: node, round: 0.035 });
  [-1, 1].forEach((side) => kit.box(0.07, 0.24, 0.5, M.pumpSilver, [side * 0.465, 1.52, 0], { parent: node, round: 0.02 }));
  kit.faced(1, 0.5, 0.5, [...sides, head, head], [0, 1.89, 0], { parent: node, round: 0.035 });
  kit.box(1.04, 0.05, 0.58, M.pumpDark, [0, 2.16, 0], { parent: node, round: 0.02 });
  [-1, 1].forEach((side) => hose(kit, M, node, side));
}

function fuelBox(kit, M, decals, x, z, fuel) {
  const { width, height, depth, y } = FUEL_BOX;
  const decal = decals.fuelBox(FUELS[fuel], width / height);
  kit.box(width, height, depth, M.brandPanel, [x, y, z], { round: 0.03 });
  kit.box(width + 0.04, 0.03, depth + 0.02, M.silver, [x, y + height / 2, z], { round: 0.012 });
  kit.box(width + 0.04, 0.03, depth + 0.02, M.silver, [x, y - height / 2, z], { round: 0.012 });
  kit.decal(width, height, decal, [x, y, z + depth / 2 + 0.006], 0);
  kit.decal(width, height, decal, [x, y, z - depth / 2 - 0.006], Math.PI);
}

function filter(kit, M, x, z) {
  const base = ISLAND_HEIGHT;
  Array.from({ length: 3 }, (_, i) => (i * Math.PI * 2) / 3).forEach((angle) =>
    kit.strut([x + Math.cos(angle) * 0.35, base, z + Math.sin(angle) * 0.35], [x, base + 0.7, z], 0.05, M.filterRed, { tube: true }),
  );
  kit.cylinder(0.2, 0.2, 0.9, M.filterRed, [x, base + 1.15, z], { segments: 24 });
  kit.mesh(new THREE.SphereGeometry(0.2, 24, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M.filterRed, [x, base + 0.7, z]);
  kit.cylinder(0.24, 0.24, 0.06, M.filterRed, [x, base + 1.63, z], { segments: 24 });
}

function totem(kit, M, decals) {
  const { x, z } = TOTEM;
  const { width, height, legHeight } = TOTEM_PANEL;
  const base = SITE.planter.height;
  const centerY = base + 0.15 + legHeight + (height + 0.3) / 2;
  [-0.5, 0.5].forEach((dx) => {
    kit.box(0.5, 0.15, 0.45, M.islandBlack, [x + dx, base + 0.075, z], { round: 0.03 });
    kit.box(0.28, legHeight, 0.22, M.silver, [x + dx, base + 0.15 + legHeight / 2, z], { round: 0.04 });
  });
  kit.mesh(new RoundedBoxGeometry(width + 0.3, height + 0.3, 0.3, 3, 0.12), M.silver, [x, centerY, z]);
  kit.box(width, height, 0.32, M.brandPanel, [x, centerY, z], { round: 0.03 });
  const decal = decals.totem(width / height);
  kit.decal(width, height, decal, [x, centerY, z + 0.166], 0);
  kit.decal(width, height, decal, [x, centerY, z - 0.166], Math.PI);
}

export function buildForecourt(kit, M, decals) {
  ISLANDS.forEach((island) => {
    kit.box(island.length, ISLAND_HEIGHT, island.depth, M.islandBlack, [island.x, ISLAND_HEIGHT / 2, island.z], { round: 0.06 });
    island.pumps.forEach(({ x, fuel }) => pump(kit, M, decals, x, island.z, fuel));
    island.signs.forEach(({ x, fuel }) => fuelBox(kit, M, decals, x, island.z, fuel));
    if (island.filterX) filter(kit, M, island.filterX, island.z);
  });
  totem(kit, M, decals);
}
