/* =========================================================
   POSTO RICARDO CAIXETA — maquete 3D (three.js)
   Tudo modelado em código (caixas, cilindros, tubos) e vestido com as
   texturas da marca em public/assets/3d/posto. Sem HDR/PMREM (custava uma
   tarefa longa de ~130 ms no tênis): só luz hemisférica + sol com sombra.
   Desempenho: 30 fps, dpr ≤ 1,75, pausa fora da tela e com a aba oculta;
   com movimento reduzido não gira sozinho.
   Unidades em metros. Frente do posto = +z.
   ========================================================= */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const BASE = '/assets/3d/posto/';
const C = { navy: 0x0c2c91, royal: 0x1e6fe0, cyan: 0x22b8f0, white: 0xf4f6f9, concrete: 0xd9dde3, curb: 0xc4c9d1, dark: 0x1b2333, glass: 0x9fc4e8, grass: 0x8fae7a };

export function createPosto(canvas, { reduced = false, touch = false, standalone = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  // celular: tela densa + GPU fraca → dpr 1,5 basta; com antialias o serrilhado some
  const coarse = window.matchMedia('(hover: none)').matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap; // o PCFSoft saiu do three r18x
  // a maquete é estática e só a câmera se move: a sombra é calculada uma vez, não a cada quadro
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true; // antes do 1º quadro, senão o shader nasce sem o mapa

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 200);
  camera.position.set(22, 12.5, 31);
  const DIST = 46;

  /* ---------- luz ---------- */
  scene.add(new THREE.HemisphereLight(0xeef3ff, 0x9aa3b0, 1.55));
  const sun = new THREE.DirectionalLight(0xfff4e6, 2.6);
  sun.position.set(14, 26, 16);
  sun.castShadow = true;
  sun.shadow.mapSize.set(coarse ? 1024 : 2048, coarse ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 70 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 3;
  scene.add(sun);

  /* ---------- materiais ---------- */
  const loader = new THREE.TextureLoader();
  const disposables = [];
  const tex = (name) => {
    const t = loader.load(BASE + name, () => invalidate());
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    disposables.push(t);
    return t;
  };
  const mat = (color, extra = {}) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0, ...extra });
    disposables.push(m);
    return m;
  };
  const M = {
    navy: mat(C.navy, { roughness: 0.45 }),
    cyan: mat(C.cyan, { roughness: 0.4 }),
    royal: mat(C.royal, { roughness: 0.4 }),
    white: mat(C.white, { roughness: 0.55 }),
    concrete: mat(C.concrete, { roughness: 0.95 }),
    curb: mat(C.curb, { roughness: 0.9 }),
    dark: mat(C.dark, { roughness: 0.6 }),
    paint: mat(0xffffff, { roughness: 0.8 }),
    yellow: mat(0xf2c230, { roughness: 0.7 }),
    grass: mat(C.grass, { roughness: 1 }),
    trunk: mat(0x7a6a58, { roughness: 1 }),
    leaf: mat(0x6f9460, { roughness: 0.9 }),
    glass: mat(C.glass, { roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.55 }),
    rubber: mat(0x111418, { roughness: 0.6 }),
    light: mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.9 }),
    tex: (name, extra) => mat(0xffffff, { map: tex(name), roughness: 0.5, ...extra }),
  };

  const root = new THREE.Group();
  scene.add(root);
  const geos = [];
  const G = (g) => (geos.push(g), g);
  const box = (w, h, d, m, x = 0, y = 0, z = 0, parent = root, { cast = true, receive = true } = {}) => {
    const mesh = new THREE.Mesh(G(new THREE.BoxGeometry(w, h, d)), m);
    mesh.position.set(x, y, z);
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    parent.add(mesh);
    return mesh;
  };
  // caixa com uma textura só na face da frente (+z) e/ou de trás (-z)
  const faced = (w, h, d, side, front, back = side) => {
    // ordem das faces do BoxGeometry: +x, -x, +y, -y, +z, -z
    const mesh = new THREE.Mesh(G(new THREE.BoxGeometry(w, h, d)), [side, side, side, side, front, back]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };

  /* ---------- base da maquete ---------- */
  const slab = new THREE.Mesh(G(new RoundedBoxGeometry(36, 0.8, 32, 4, 0.3)), M.concrete);
  slab.position.set(0, -0.4, -1);
  slab.receiveShadow = true;
  root.add(slab);
  // canteiros de grama nas laterais e no fundo
  box(5, 0.06, 32, M.grass, -15.5, 0.03, -1, root, { cast: false });
  box(5, 0.06, 32, M.grass, 15.5, 0.03, -1, root, { cast: false });
  // faixas de pátio: entrada e saída
  for (const x of [-9, 9]) for (let z = -5; z <= 13; z += 2.2) box(0.14, 0.02, 1.2, M.paint, x, 0.012, z, root, { cast: false });
  // vagas em frente às lojas
  for (let i = 0; i < 9; i++) box(0.1, 0.02, 3.4, M.paint, -11.2 + i * 2.8, 0.012, -7.6, root, { cast: false });

  /* ---------- árvores baixas (maquete) ---------- */
  const tree = (x, z, s = 1) => {
    const t = new THREE.Group();
    box(0.25 * s, 1.4 * s, 0.25 * s, M.trunk, 0, 0.7 * s, 0, t);
    const crown = new THREE.Mesh(G(new THREE.IcosahedronGeometry(1.2 * s, 1)), M.leaf);
    crown.position.y = 2.1 * s;
    crown.castShadow = true;
    t.add(crown);
    t.position.set(x, 0, z);
    root.add(t);
  };
  [[-15.5, -10, 1.1], [-16.2, -3, 0.9], [-15, 8, 1], [15.5, -11, 1], [16, -2, 1.15], [15.3, 9, 0.9]].forEach(([x, z, s]) => tree(x, z, s));

  /* ---------- cobertura ---------- */
  const CW = 15, CD = 10, CY = 5.6, FH = 1.2;
  const canopy = new THREE.Group();
  canopy.position.y = CY;
  root.add(canopy);
  // forro branco com luminárias
  box(CW - 0.1, 0.2, CD - 0.1, M.white, 0, 0, 0, canopy);
  for (const x of [-4.5, -1.5, 1.5, 4.5]) for (const z of [-3, 0, 3]) box(1.3, 0.05, 0.5, M.light, x, -0.12, z, canopy, { cast: false });
  // testeira: frente/trás com o logo, laterais com o monograma
  const tFront = M.tex('testeira.webp');
  const tSide = M.tex('testeira-lado.webp');
  const fasciaFB = faced(CW, FH, 0.18, M.navy, tFront, tFront);
  fasciaFB.position.set(0, FH / 2 - 0.1, CD / 2);
  canopy.add(fasciaFB);
  const fasciaBack = fasciaFB.clone();
  fasciaBack.position.z = -CD / 2;
  fasciaBack.rotation.y = Math.PI; // logo legível também por trás
  canopy.add(fasciaBack);
  for (const s of [-1, 1]) {
    const f = faced(CD, FH, 0.18, M.navy, tSide, tSide);
    f.rotation.y = Math.PI / 2;
    f.position.set(s * CW / 2, FH / 2 - 0.1, 0);
    canopy.add(f);
  }
  // filete ciano sob a testeira (a "mangueira" do logo)
  box(CW + 0.2, 0.1, 0.22, M.cyan, 0, -0.16, CD / 2, canopy);
  box(CW + 0.2, 0.1, 0.22, M.cyan, 0, -0.16, -CD / 2, canopy);
  box(0.22, 0.1, CD + 0.2, M.cyan, CW / 2, -0.16, 0, canopy);
  box(0.22, 0.1, CD + 0.2, M.cyan, -CW / 2, -0.16, 0, canopy);
  // tampa superior
  box(CW, 0.08, CD, M.curb, 0, FH - 0.12, 0, canopy);

  /* ---------- ilhas, pilares e bombas ---------- */
  const pumpFront = M.tex('bomba-frente.webp');
  const pumpSide = M.tex('bomba-lado.webp');
  const pump = (x, z, flip) => {
    const g = new THREE.Group();
    const body = faced(1.05, 2.0, 0.62, M.white, pumpFront, pumpFront);
    body.material = [pumpSide, pumpSide, M.navy, M.white, pumpFront, pumpFront];
    body.position.y = 1.0;
    g.add(body);
    box(1.15, 0.18, 0.7, M.navy, 0, 2.09, 0, g);
    // mangueiras: sai do topo, cai em curva e o bico fica no coldre lateral
    for (const s of [-1, 1]) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.45, 1.85, 0.32),
        new THREE.Vector3(s * 0.7, 1.4, 0.55),
        new THREE.Vector3(s * 0.75, 0.55, 0.5),
        new THREE.Vector3(s * 0.62, 0.95, 0.36),
      ]);
      const hose = new THREE.Mesh(G(new THREE.TubeGeometry(curve, 24, 0.035, 8)), M.rubber);
      hose.castShadow = true;
      g.add(hose);
      const nozzle = box(0.09, 0.32, 0.14, M.navy, s * 0.6, 1.08, 0.33, g);
      nozzle.rotation.z = s * 0.25;
    }
    g.position.set(x, 0.25, z);
    if (flip) g.rotation.y = Math.PI;
    root.add(g);
  };
  for (const x of [-3.6, 3.6]) {
    // ilha de concreto com cantos amarelos
    box(1.6, 0.25, 6.4, M.curb, x, 0.125, 0);
    box(1.62, 0.26, 0.4, M.yellow, x, 0.13, 3.0);
    box(1.62, 0.26, 0.4, M.yellow, x, 0.13, -3.0);
    // pilar revestido: base navy, corpo branco, faixas no topo
    box(0.55, 1.0, 0.55, M.navy, x, 0.75, 0);
    box(0.5, CY - 1.0, 0.5, M.white, x, 1.0 + (CY - 1.0) / 2, 0);
    pump(x, 1.7, false);
    pump(x, -1.7, true);
    // protetores de impacto
    for (const z of [2.75, -2.75]) {
      const post = new THREE.Mesh(G(new THREE.CylinderGeometry(0.08, 0.08, 0.9, 12)), M.yellow);
      post.position.set(x, 0.7, z);
      post.castShadow = true;
      root.add(post);
    }
  }

  /* ---------- lojas (fundo) ---------- */
  const SW = 26, SD = 6, SH = 4.4, SZ = -12.4;
  const store = new THREE.Group();
  store.position.set(0, 0, SZ);
  root.add(store);
  box(SW, SH, SD, M.white, 0, SH / 2, 0, store);
  box(SW + 0.4, 0.3, SD + 0.6, M.navy, 0, SH + 0.15, 0.1, store); // platibanda
  // marquise contínua
  box(SW + 0.4, 0.2, 1.6, M.navy, 0, 3.25, SD / 2 + 0.8, store);
  box(SW + 0.4, 0.08, 0.1, M.cyan, 0, 3.12, SD / 2 + 1.6, store);
  const bay = SW / 4;
  for (let i = 0; i < 4; i++) {
    const cx = -SW / 2 + bay * (i + 0.5);
    // letreiro de cada loja
    const sign = faced(bay - 0.5, 0.95, 0.12, M.white, M.tex(`loja-${i + 1}.webp`), M.white);
    sign.position.set(cx, 3.85, SD / 2 + 0.07);
    store.add(sign);
    // vitrine + porta
    box(bay - 1.0, 2.7, 0.08, M.glass, cx, 1.45, SD / 2 + 0.02, store, { cast: false });
    box(bay - 0.9, 0.12, 0.14, M.dark, cx, 2.84, SD / 2 + 0.04, store);
    for (const dx of [-(bay - 1) / 2, (bay - 1) / 2, 0.55]) box(0.08, 2.7, 0.12, M.dark, cx + dx, 1.45, SD / 2 + 0.05, store);
    // pilarete entre as lojas
    if (i > 0) box(0.35, 3.2, 0.35, M.navy, -SW / 2 + bay * i, 1.6, SD / 2 + 0.15, store);
  }
  // letreiro do posto sobre a platibanda
  const banner = faced(9, 1.1, 0.14, M.white, M.tex('letreiro.webp'), M.white);
  banner.position.set(0, SH + 0.9, SD / 2 - 0.2);
  store.add(banner);
  box(0.12, 0.6, 0.12, M.dark, -3.5, SH + 0.3, SD / 2 - 0.3, store);
  box(0.12, 0.6, 0.12, M.dark, 3.5, SH + 0.3, SD / 2 - 0.3, store);

  /* ---------- totem de preços ---------- */
  const totem = new THREE.Group();
  totem.position.set(-11.4, 0, 11.2);
  totem.rotation.y = 0.35;
  root.add(totem);
  box(2.4, 0.4, 1.0, M.curb, 0, 0.2, 0, totem);
  const panelMat = M.tex('precos.webp');
  const panel = faced(1.9, 3.8, 0.45, M.navy, panelMat, panelMat);
  panel.position.y = 0.4 + 3.6 + 0.35;
  totem.add(panel);
  box(0.7, 3.6, 0.35, M.navy, 0, 0.4 + 1.8, 0, totem);

  /* ---------- câmera e controles ---------- */
  const target = new THREE.Vector3(-1, 2.4, 0);
  const controls = new OrbitControls(camera, canvas);
  controls.target.copy(target);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  // na página do projeto a rolagem continua rolando a página; na janela própria vira zoom
  controls.enableZoom = standalone;
  controls.minDistance = 18;
  controls.maxDistance = 90;
  controls.enablePan = false;
  controls.minPolarAngle = 0.55;
  controls.maxPolarAngle = 1.38;
  controls.rotateSpeed = 0.6;
  controls.autoRotate = !reduced;
  controls.autoRotateSpeed = 0.55;
  controls.enabled = standalone || !touch; // no toque, dentro da página, o arrasto é da rolagem
  controls.update();

  let resume = 0, touched = false;
  controls.addEventListener('start', () => { touched = true; controls.autoRotate = false; clearTimeout(resume); });
  controls.addEventListener('end', () => { if (!reduced) resume = setTimeout(() => { controls.autoRotate = true; }, 2500); });
  controls.addEventListener('change', () => invalidate());


  /* ---------- fusão: ~200 peças viram uma malha por material (poucas chamadas de desenho) ---------- */
  function bake() {
    scene.updateMatrixWorld(true);
    const groups = new Map();
    const victims = [];
    root.traverse((o) => {
      if (!o.isMesh || Array.isArray(o.material) || o.material.transparent) return;
      const key = o.material.uuid + (o.castShadow ? 'c' : '') + (o.receiveShadow ? 'r' : '');
      if (!groups.has(key)) groups.set(key, { mat: o.material, cast: o.castShadow, receive: o.receiveShadow, geos: [] });
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
      g.applyMatrix4(o.matrixWorld);
      groups.get(key).geos.push(g);
      victims.push(o);
    });
    victims.forEach((o) => o.parent.remove(o));
    for (const { mat, cast, receive, geos: list } of groups.values()) {
      const merged = mergeGeometries(list, false);
      list.forEach((g) => g.dispose());
      if (!merged) continue;
      geos.push(merged);
      const mesh = new THREE.Mesh(merged, mat);
      mesh.castShadow = cast;
      mesh.receiveShadow = receive;
      mesh.matrixAutoUpdate = false;
      scene.add(mesh);
    }
  }

  /* ---------- tamanho e laço ---------- */
  let w = 0, h = 0, lastAspect = 0;
  const resize = () => {
    const r = canvas.parentElement.getBoundingClientRect();
    if (!r.width || !r.height) return;
    w = r.width; h = r.height;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // enquadramento: em tela estreita a câmera recua para caber a maquete na largura e,
    // em pé, sobe (vista mais de cima), para a maquete ocupar mais da altura.
    // Só reenquadra quando a proporção muda de verdade: a barra do navegador do celular
    // aparecendo/sumindo não pode desfazer o zoom de quem está olhando.
    const a = camera.aspect;
    if (!lastAspect || Math.abs(a / lastAspect - 1) > 0.15) {
      lastAspect = a;
      const portrait = a < 1;
      const dist = DIST * Math.max(1, (1.7 / a) ** (standalone ? 0.8 : 0.7)) * (portrait ? 0.92 : 1);
      controls.maxDistance = Math.max(90, dist * 1.5);
      const off = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      off.radius = dist;
      if (!touched) off.phi = portrait ? 0.92 : 1.2;
      camera.position.setFromSpherical(off).add(controls.target);
    }
    camera.updateProjectionMatrix();
    controls.update();
    invalidate();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas.parentElement);

  let running = false, raf = 0, dirty = true;
  function invalidate() { dirty = true; if (!running) renderOnce(); }
  function renderOnce() { if (w) renderer.render(scene, camera); dirty = false; }
  // laço na taxa da tela (60/120 Hz): o limite de 30 fps deixava o giro e o arrasto travados.
  // Só desenha quando algo mudou (giro automático, arrasto, inércia do amortecimento).
  let prev = 0;
  const loop = (t) => {
    raf = requestAnimationFrame(loop);
    // passo em segundos: o giro automático tem a mesma velocidade a 60 ou 144 Hz
    const dt = prev ? Math.min((t - prev) / 1000, 0.1) : 1 / 60;
    prev = t;
    const moved = controls.update(dt);
    if (moved || controls.autoRotate || dirty) renderOnce();
  };

  bake();
  resize();
  renderOnce();

  return {
    start() { if (running) return; running = true; prev = 0; raf = requestAnimationFrame(loop); },
    stop() { running = false; cancelAnimationFrame(raf); },
    dispose() {
      this.stop();
      clearTimeout(resume);
      ro.disconnect();
      controls.dispose();
      geos.forEach((g) => g.dispose());
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    },
  };
}
