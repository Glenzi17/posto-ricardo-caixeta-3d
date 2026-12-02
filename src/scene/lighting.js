import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CANOPY, OIL_CHANGE } from './dimensions.js';

export const TIMES_OF_DAY = {
  day: {
    sky: 0xeaf1ff,
    ground: 0xa49c8e,
    hemisphere: 0.85,
    sun: 0xfff0db,
    sunIntensity: 2.6,
    environment: 0.5,
    lamps: 0,
    panels: 0.9,
    glow: 0,
    band: 0,
    windows: 0,
  },
  night: {
    sky: 0x3a4f86,
    ground: 0x10131b,
    hemisphere: 0.32,
    sun: 0x9fb6ff,
    sunIntensity: 0.22,
    environment: 0.05,
    lamps: 70,
    panels: 5,
    glow: 1.15,
    band: 0.3,
    windows: 0.4,
  },
};

export function createLighting(renderer, scene, M, decals, { coarse }) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, 0.04).texture;
  room.dispose();
  pmrem.dispose();
  scene.environment = environment;

  const hemisphere = new THREE.HemisphereLight();
  scene.add(hemisphere);

  const sun = new THREE.DirectionalLight();
  sun.position.set(22, 34, 28);
  sun.castShadow = true;
  sun.shadow.mapSize.set(coarse ? 1024 : 2048, coarse ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -44, right: 44, top: 40, bottom: -40, near: 1, far: 120 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 3;
  scene.add(sun);

  const canopyLamps = CANOPY.lights.x.flatMap((x) => CANOPY.lights.z.map((z) => [x, CANOPY.trussBottom - 0.35, z]));
  const oilLamp = [(OIL_CHANGE.left + OIL_CHANGE.right) / 2, OIL_CHANGE.clearance - 0.3, (OIL_CHANGE.front + OIL_CHANGE.back) / 2];
  const lamps = [...canopyLamps, oilLamp].map(([x, y, z]) => {
    const lamp = new THREE.PointLight(0xfff1dc, 0, 22, 2);
    lamp.position.set(x, y, z);
    scene.add(lamp);
    return lamp;
  });

  const apply = (name) => {
    const preset = TIMES_OF_DAY[name] ?? TIMES_OF_DAY.day;
    hemisphere.color.setHex(preset.sky);
    hemisphere.groundColor.setHex(preset.ground);
    hemisphere.intensity = preset.hemisphere;
    sun.color.setHex(preset.sun);
    sun.intensity = preset.sunIntensity;
    scene.environmentIntensity = preset.environment;
    lamps.forEach((lamp) => (lamp.intensity = preset.lamps));
    M.light.emissiveIntensity = preset.panels;
    M.brandPanel.emissiveIntensity = preset.band;
    M.mercadoLivrePanel.emissiveIntensity = preset.band;
    M.glass.emissiveIntensity = preset.windows;
    decals.setGlow(preset.glow);
  };

  return { apply, dispose: () => environment.dispose() };
}
