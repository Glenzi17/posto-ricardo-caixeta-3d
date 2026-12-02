import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const UP = new THREE.Vector3(0, 1, 0);
const TUBE_SEGMENTS = 7;

const faceSizes = (w, h, d) => [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];

function scaleBoxUVs(geometry, w, h, d, [tileU, tileV]) {
  const uv = geometry.attributes.uv;
  const perFace = uv.count / 6;
  faceSizes(w, h, d).forEach(([faceU, faceV], face) => {
    Array.from({ length: perFace }, (_, corner) => face * perFace + corner).forEach((index) => {
      uv.setXY(index, (uv.getX(index) * faceU) / tileU, (uv.getY(index) * faceV) / tileV);
    });
  });
  uv.needsUpdate = true;
}

const boxShape = (w, h, d, round) =>
  round ? new RoundedBoxGeometry(w, h, d, round > 0.06 ? 3 : 2, round) : new THREE.BoxGeometry(w, h, d);

export function createBuilder(root) {
  const geometries = [];
  const track = (geometry) => {
    geometries.push(geometry);
    return geometry;
  };

  const finish = (mesh, [x, y, z] = [0, 0, 0], { parent = root, cast = true, receive = true, rotation, scale } = {}) => {
    mesh.position.set(x, y, z);
    if (rotation) mesh.rotation.set(...rotation);
    if (scale) mesh.scale.set(...scale);
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    parent.add(mesh);
    return mesh;
  };

  const box = (w, h, d, material, position, options = {}) => {
    const geometry = track(boxShape(w, h, d, options.round));
    const tile = material.userData?.tileSize;
    if (tile) scaleBoxUVs(geometry, w, h, d, tile);
    return finish(new THREE.Mesh(geometry, material), position, options);
  };

  const faced = (w, h, d, materials, position, options = {}) =>
    finish(new THREE.Mesh(track(boxShape(w, h, d, options.round)), materials), position, options);

  const cylinder = (radiusTop, radiusBottom, height, material, position, options = {}) =>
    finish(
      new THREE.Mesh(track(new THREE.CylinderGeometry(radiusTop, radiusBottom, height, options.segments ?? 12)), material),
      position,
      options,
    );

  const mesh = (geometry, material, position, options) => finish(new THREE.Mesh(track(geometry), material), position, options);

  const decal = (w, h, material, position, rotationY = 0, parent = root) =>
    finish(new THREE.Mesh(track(new THREE.PlaneGeometry(w, h)), material), position, {
      parent,
      cast: false,
      receive: true,
      rotation: [0, rotationY, 0],
    });

  const strut = (from, to, thickness, material, options = {}) => {
    const start = new THREE.Vector3(...from);
    const end = new THREE.Vector3(...to);
    const direction = end.clone().sub(start);
    const length = direction.length();
    const geometry = options.tube
      ? new THREE.CylinderGeometry(thickness / 2, thickness / 2, length, TUBE_SEGMENTS)
      : new THREE.BoxGeometry(thickness, length, thickness);
    const piece = new THREE.Mesh(track(geometry), material);
    piece.quaternion.setFromUnitVectors(UP, direction.normalize());
    const middle = start.add(end).multiplyScalar(0.5);
    return finish(piece, [middle.x, middle.y, middle.z], options);
  };

  const slab = (points, height, material, base = 0, options = {}) => {
    const outline = new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, -z)));
    const geometry = track(new THREE.ExtrudeGeometry(outline, { depth: height, bevelEnabled: false }));
    const [tileU, tileV] = material.userData?.tileSize ?? [1, 1];
    const uv = geometry.attributes.uv;
    Array.from({ length: uv.count }, (_, i) => i).forEach((i) => uv.setXY(i, uv.getX(i) / tileU, uv.getY(i) / tileV));
    return finish(new THREE.Mesh(geometry, material), [0, base, 0], { cast: false, ...options, rotation: [-Math.PI / 2, 0, 0] });
  };

  const group = (position = [0, 0, 0], parent = root, rotationY = 0) => {
    const node = new THREE.Group();
    node.position.set(...position);
    node.rotation.y = rotationY;
    parent.add(node);
    return node;
  };

  return { box, faced, cylinder, mesh, decal, strut, slab, group, geometries };
}
