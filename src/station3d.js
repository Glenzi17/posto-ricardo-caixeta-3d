import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createDecals, DEFAULT_LOGO, loadBrandAssets } from './scene/brandDecals.js';
import { createBuilder } from './scene/builder.js';
import { buildBuilding } from './scene/building.js';
import { buildCanopy } from './scene/canopy.js';
import { buildForecourt } from './scene/forecourt.js';
import { createLighting, TIMES_OF_DAY } from './scene/lighting.js';
import { BAND_COLORS, createMaterials } from './scene/materials.js';
import { buildNeighbors } from './scene/neighbors.js';
import { buildOilChange } from './scene/oilChange.js';
import { buildSite } from './scene/site.js';
import { DEFAULT_VIEW, VIEWS } from './scene/views.js';

const TWEEN_SECONDS = 0.9;
const PORTRAIT_LIFT = 0.08;
const TAU = Math.PI * 2;
const ease = (t) => 1 - (1 - t) ** 3;
const lerp = (a, b, t) => a + (b - a) * t;
const shortestTurn = (from, to) => ((((to - from + Math.PI) % TAU) + TAU) % TAU) - Math.PI;

function bake(scene, root, geometries) {
  scene.updateMatrixWorld(true);
  const groups = new Map();
  const merged = [];
  root.traverse((node) => {
    if (!node.isMesh || Array.isArray(node.material) || node.material.transparent) return;
    const variant = node.userData.variant ?? '';
    const key = node.material.uuid + (node.castShadow ? 'c' : '') + (node.receiveShadow ? 'r' : '') + variant;
    if (!groups.has(key)) groups.set(key, { material: node.material, cast: node.castShadow, receive: node.receiveShadow, variant, list: [] });
    const geometry = node.geometry.index ? node.geometry.toNonIndexed() : node.geometry.clone();
    Object.keys(geometry.attributes)
      .filter((name) => !['position', 'normal', 'uv'].includes(name))
      .forEach((name) => geometry.deleteAttribute(name));
    geometry.applyMatrix4(node.matrixWorld);
    groups.get(key).list.push(geometry);
    merged.push(node);
  });
  merged.forEach((node) => node.parent.remove(node));
  groups.forEach(({ material, cast, receive, variant, list }) => {
    const geometry = mergeGeometries(list, false);
    list.forEach((piece) => piece.dispose());
    if (!geometry) return;
    geometries.push(geometry);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    mesh.matrixAutoUpdate = false;
    if (variant) mesh.userData.variant = variant;
    scene.add(mesh);
  });
}

const LOGO_COUNTS = [1, 2];

export async function createStation(
  canvas,
  { reduced = false, touch = false, standalone = false, view = null, band = null, logo = DEFAULT_LOGO, logos = 1, time = 'day' } = {},
) {
  const assets = await loadBrandAssets();
  const coarse = window.matchMedia('(hover: none)').matches;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 400);

  const disposables = [];
  const keep = (item) => {
    disposables.push(item);
    return item;
  };
  const root = new THREE.Group();
  scene.add(root);
  const kit = createBuilder(root);
  const M = createMaterials(keep);
  const decals = createDecals(assets, keep);
  [buildSite, buildBuilding, buildCanopy, buildForecourt, buildOilChange, buildNeighbors].forEach((build) => build(kit, M, decals));
  const lighting = createLighting(renderer, scene, M, decals, { coarse });
  const paintBand = (name) => {
    const color = BAND_COLORS[name] ?? BAND_COLORS.royal;
    M.brandPanel.color.setHex(color);
    M.brandPanel.emissive.setHex(color);
  };
  const showLogos = (count) =>
    scene.traverse((node) => {
      if (node.userData.variant?.startsWith('logos:')) node.visible = node.userData.variant === `logos:${count}`;
    });
  paintBand(band);
  decals.setLogo(logo);

  const pinned = Boolean(VIEWS[view]);
  const controls = new OrbitControls(camera, canvas);
  Object.assign(controls, {
    enableDamping: true,
    dampingFactor: 0.08,
    enableZoom: standalone,
    minDistance: 12,
    maxDistance: 160,
    enablePan: false,
    minPolarAngle: 0.35,
    maxPolarAngle: 1.54,
    rotateSpeed: 0.6,
    autoRotate: !reduced && !pinned,
    autoRotateSpeed: 0.45,
    enabled: standalone || !touch,
  });

  const state = { fit: 1, tween: null, resume: 0, running: false, raf: 0, dirty: true, prev: 0, width: 0, height: 0, lastAspect: 0 };

  const renderOnce = () => {
    if (state.width) renderer.render(scene, camera);
    state.dirty = false;
  };
  const invalidate = () => {
    state.dirty = true;
    if (!state.running) renderOnce();
  };

  const placeView = (name, animate) => {
    const preset = VIEWS[name] ?? VIEWS[DEFAULT_VIEW];
    const target = new THREE.Vector3(...preset.target);
    const offset = new THREE.Vector3(...preset.position).sub(target).multiplyScalar(state.fit);
    if (animate) {
      state.tween = {
        t: 0,
        fromTarget: controls.target.clone(),
        toTarget: target,
        from: new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target)),
        to: new THREE.Spherical().setFromVector3(offset),
      };
      invalidate();
      return;
    }
    state.tween = null;
    controls.target.copy(target);
    camera.position.copy(target).add(offset);
    controls.update();
    invalidate();
  };

  const stepTween = (dt) => {
    const { tween } = state;
    if (!tween) return false;
    tween.t = Math.min(1, tween.t + dt / TWEEN_SECONDS);
    const k = ease(tween.t);
    controls.target.lerpVectors(tween.fromTarget, tween.toTarget, k);
    const spherical = new THREE.Spherical(
      lerp(tween.from.radius, tween.to.radius, k),
      lerp(tween.from.phi, tween.to.phi, k),
      tween.from.theta + shortestTurn(tween.from.theta, tween.to.theta) * k,
    );
    camera.position.setFromSpherical(spherical).add(controls.target);
    if (tween.t === 1) state.tween = null;
    return true;
  };

  controls.addEventListener('start', () => {
    state.tween = null;
    controls.autoRotate = false;
    clearTimeout(state.resume);
  });
  controls.addEventListener('end', () => {
    if (!reduced) state.resume = setTimeout(() => (controls.autoRotate = true), 2500);
  });
  controls.addEventListener('change', invalidate);

  bake(scene, root, kit.geometries);
  showLogos(LOGO_COUNTS.includes(logos) ? logos : 1);
  lighting.apply(TIMES_OF_DAY[time] ? time : 'day');
  placeView(pinned ? view : DEFAULT_VIEW, false);

  const fitFor = (aspect) => Math.max(1, (1.6 / aspect) ** (standalone ? 0.8 : 0.7)) * (aspect < 1 ? 0.92 : 1);
  const resize = () => {
    const rect = canvas.parentElement.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    state.width = rect.width;
    state.height = rect.height;
    renderer.setSize(rect.width, rect.height, false);
    camera.aspect = rect.width / rect.height;
    if (!state.lastAspect || Math.abs(camera.aspect / state.lastAspect - 1) > 0.15) {
      state.lastAspect = camera.aspect;
      const nextFit = fitFor(camera.aspect);
      const offset = camera.position.clone().sub(controls.target).multiplyScalar(nextFit / state.fit);
      state.fit = nextFit;
      controls.maxDistance = Math.max(160, offset.length() * 1.5);
      camera.position.copy(controls.target).add(offset);
    }
    if (camera.aspect < 1) camera.setViewOffset(rect.width, rect.height, 0, rect.height * PORTRAIT_LIFT, rect.width, rect.height);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    controls.update();
    invalidate();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas.parentElement);
  resize();

  const loop = (time) => {
    state.raf = requestAnimationFrame(loop);
    const dt = state.prev ? Math.min((time - state.prev) / 1000, 0.1) : 1 / 60;
    state.prev = time;
    const animating = stepTween(dt);
    const moved = controls.update(dt);
    if (animating || moved || controls.autoRotate || state.dirty) renderOnce();
  };

  return {
    start() {
      if (state.running) return;
      state.running = true;
      state.prev = 0;
      state.raf = requestAnimationFrame(loop);
    },
    stop() {
      state.running = false;
      cancelAnimationFrame(state.raf);
    },
    setView(name) {
      controls.autoRotate = false;
      clearTimeout(state.resume);
      placeView(name, !reduced && state.running);
    },
    setBandColor(name) {
      paintBand(name);
      invalidate();
    },
    setLogo(name) {
      decals.setLogo(name);
      invalidate();
    },
    setLogoCount(count) {
      showLogos(LOGO_COUNTS.includes(count) ? count : 1);
      invalidate();
    },
    setTimeOfDay(name) {
      lighting.apply(name);
      invalidate();
    },
    renderInfo: () => ({ ...renderer.info.render }),
    dispose() {
      this.stop();
      clearTimeout(state.resume);
      observer.disconnect();
      controls.dispose();
      kit.geometries.forEach((geometry) => geometry.dispose());
      disposables.forEach((item) => item.dispose());
      lighting.dispose();
      renderer.dispose();
    },
  };
}
