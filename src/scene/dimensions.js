export const CANOPY = {
  width: 25,
  depth: 14.5,
  fasciaTop: 9,
  fasciaHeight: 1.1,
  fasciaDepth: 0.2,
  roofY: 8.72,
  trussBottom: 7.5,
  logoHeight: 0.8,
  columns: [
    { x: -3.2, z: 4.6 },
    { x: 8.5, z: 4.6 },
  ],
  trussX: [-12.25, -8.2, -4.1, 0, 4.1, 8.2, 12.25],
  trussZ: [-7, -1, 4.6, 7],
  lights: { x: [-10.2, -2.05, 6.15], z: [1.8, 5.8] },
  frontLogos: { 1: [0], 2: [-6.25, 6.25] },
};

export const BUILDING = {
  left: -12,
  right: 11.5,
  back: -7.25,
  front: -1.05,
  groundFloor: 3.5,
  slabTop: 3.75,
  top: 6.8,
  balconyDepth: 1.2,
  railingHeight: 1,
  tileHeight: 2.4,
  mosaicHeight: 0.15,
};

export const ISLAND_HEIGHT = 0.2;

export const ISLANDS = [
  {
    x: -3.2,
    z: 4.6,
    length: 7,
    depth: 1.3,
    pumps: [
      { x: -5.2, fuel: 'gasoline' },
      { x: -1.2, fuel: 'ethanol' },
    ],
    signs: [
      { x: -4.15, fuel: 'gasoline' },
      { x: -2.25, fuel: 'ethanol' },
    ],
  },
  {
    x: 8.5,
    z: 4.6,
    length: 6,
    depth: 1.3,
    pumps: [{ x: 7, fuel: 'diesel' }],
    signs: [{ x: 7.6, fuel: 'diesel' }],
    filterX: 9.8,
  },
];

export const OIL_CHANGE = {
  left: -17.4,
  right: -12.9,
  front: 0.5,
  back: -7,
  clearance: 4.4,
  fasciaHeight: 0.9,
};

export const TOTEM = { x: 11.2, z: 8.9 };

export const STREET_SKEW = 0.3;
export const STREET_ANGLE = Math.atan(STREET_SKEW);

export const SITE = {
  plate: { minX: -51, maxX: 40, minZ: -26, maxZ: 28 },
  forecourt: { minX: -19.5, minZ: -8, maxZ: 9.5 },
  sidewalk: { minZ: 9.5, maxZ: 12.4 },
  avenue: { minZ: 12.4, maxZ: 21.4 },
  sideStreets: {
    lourencoPierrotte: { leftKerbX: -37.3 },
    mariaBatistaSilva: { leftKerbX: 18.5 },
  },
  streetWidth: 7.3,
  streetSidewalk: 2,
  planter: { minX: 1.5, maxX: 15, minZ: 8.3, maxZ: 9.5, height: 0.12 },
  palm: { x: 14.6, z: 8.9 },
};

export const kerbX = (frontX, z) => frontX + STREET_SKEW * (z - SITE.sidewalk.minZ);
