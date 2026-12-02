import * as THREE from 'three';
import { createSurfaces, PAVER_TILE } from './surfaces.js';

export const BAND_COLORS = { royal: 0x1a37c2, navy: 0x0d2c91 };
export const PARTNER_COLORS = { mercadoLivre: 0xffe600 };

export function createMaterials(keep) {
  const surfaces = createSurfaces(keep);
  const make = (color, extra = {}, tileSize = null) => {
    const material = keep(new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0, ...extra }));
    if (tileSize) material.userData.tileSize = tileSize;
    return material;
  };

  return {
    brandPanel: make(BAND_COLORS.royal, { roughness: 0.38, emissive: BAND_COLORS.royal, emissiveIntensity: 0 }),
    mercadoLivrePanel: make(PARTNER_COLORS.mercadoLivre, { roughness: 0.45, emissive: PARTNER_COLORS.mercadoLivre, emissiveIntensity: 0 }),
    stripeWhite: make(0xffffff, { roughness: 0.45 }),
    silver: make(0xd3d7dc, { roughness: 0.32, metalness: 0.55 }),
    paint: make(0xf4f3ee, { map: surfaces.stucco, roughness: 0.88 }, [2, 2]),
    slab: make(0xf0efea, { map: surfaces.stucco, roughness: 0.88 }, [2, 2]),
    wallTile: make(0xffffff, { map: surfaces.wallTile, roughness: 0.3 }, [0.45, 0.45]),
    mosaic: make(0xffffff, { map: surfaces.mosaic, roughness: 0.3 }, [0.3, 0.3]),
    cream: make(0xece4cc, { roughness: 0.6 }),
    creamShade: make(0xd8cfb4, { roughness: 0.6 }),
    glass: make(0x2b333b, { roughness: 0.08, metalness: 0.4, emissive: 0xffd49a, emissiveIntensity: 0 }),
    dark: make(0x26292e, { roughness: 0.8 }),
    bars: make(0xf0f0ec, { roughness: 0.5 }),
    railing: make(0xe8e8e3, { roughness: 0.5 }),
    shutter: make(0xc9cdd2, { roughness: 0.4, metalness: 0.3 }),
    shutterShade: make(0xa9aeb4, { roughness: 0.5 }),
    awning: make(0x2b45a5, { roughness: 0.8 }),
    plaque: make(0x2d4aa8, { roughness: 0.5 }),
    meter: make(0xb9bdc2, { roughness: 0.6 }),
    cladding: make(0xdcc46a, { map: surfaces.corrugated, roughness: 0.75 }, [0.2, 1]),
    roof: make(0xdcdedd, { map: surfaces.corrugated, roughness: 0.6, metalness: 0.2 }, [0.2, 1]),
    truss: make(0xebebe6, { roughness: 0.55 }),
    light: make(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.9 }),
    islandBlack: make(0x1c1d20, { roughness: 0.55 }),
    pumpSilver: make(0xc6cacf, { roughness: 0.35, metalness: 0.5 }),
    pumpDark: make(0x22262b, { roughness: 0.6 }),
    hose: make(0x15171a, { roughness: 0.6 }),
    filterRed: make(0xc42a2c, { roughness: 0.45 }),
    postYellow: make(0xd6ad35, { roughness: 0.6 }),
    postBrown: make(0x5b3424, { roughness: 0.7 }),
    trussRed: make(0x6b2f25, { roughness: 0.7 }),
    liftBlue: make(0x2c4ea3, { roughness: 0.5 }),
    lowWall: make(0xbba684, { roughness: 1 }),
    plateBase: make(0xcac3b8, { roughness: 0.95 }),
    concrete: make(0xffffff, { map: surfaces.concrete, roughness: 0.92 }, [4, 4]),
    asphalt: make(0xffffff, { map: surfaces.asphalt, roughness: 0.95 }, [6, 6]),
    pavers: make(0xffffff, { map: surfaces.pavers, roughness: 0.95 }, PAVER_TILE),
    grass: make(0xffffff, { map: surfaces.grass, roughness: 1 }, [3, 3]),
    kerb: make(0xc2bdb3, { roughness: 0.9 }),
    yellowPaint: make(0xe2b326, { roughness: 0.8 }),
    lid: make(0x1d1f22, { roughness: 0.5, metalness: 0.2 }),
    lidRim: make(0x5d6064, { roughness: 0.4, metalness: 0.5 }),
    fence: make(0x9a9a94, { roughness: 0.8 }),
    trunk: make(0x9b8b74, { roughness: 1 }),
    trunkPaint: make(0xf1f1ec, { roughness: 0.9 }),
    palmLeaf: make(0x4d7c3c, { roughness: 0.9, side: THREE.DoubleSide }),
    foliage: make(0x4f7a3e, { roughness: 0.95 }),
    neighborGreen: make(0x9fd0a6, { roughness: 0.9 }),
    neighborTeal: make(0x2f6a64, { roughness: 0.9 }),
    neighborYellow: make(0xe0c26e, { roughness: 0.9 }),
    neighborWhite: make(0xe6e3dc, { map: surfaces.stucco, roughness: 0.9 }, [2, 2]),
    neighborBase: make(0x9a958b, { roughness: 0.95 }),
    tarp: make(0x3b4656, { roughness: 0.8 }),
    roofTile: make(0xb4583c, { roughness: 0.9 }),
    metalRoof: make(0xa9aeb3, { roughness: 0.6, metalness: 0.3 }),
  };
}
