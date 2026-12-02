import * as THREE from 'three';

const UP = new THREE.Vector3(0, 1, 0);

const faceSizes = (w, h, d) => [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];

function scaleBoxUVs(geometry, w, h, d, [tileU, tileV]) {
  const uv = geometry.attributes.uv;
  faceSizes(w, h, d).forEach(([faceU, faceV], face) => {
    Array.from({ length: 4 }, (_, corner) => face * 4 + corner).forEach((index) => {
      uv.setXY(index, (uv.getX(index) * faceU) / tileU, (uv.getY(index) * faceV) / tileV);
    });
  });
  uv.needsUpdate = true;
}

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

  const box = (w, h, d, material, position, options) => {
    const geometry = track(new THREE.BoxGeometry(w, h, d));
    const tile = material.userData?.tileSize;
    if (tile) scaleBoxUVs(geometry, w, h, d, tile);
    return finish(new THREE.Mesh(geometry, material), position, options);
  };

  const faced = (w, h, d, materials, position, options) =>
    finish(new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), materials), position, options);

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
    const piece = new THREE.Mesh(track(new THREE.BoxGeometry(thickness, direction.length(), thickness)), material);
    piece.quaternion.setFromUnitVectors(UP, direction.normalize());
    const middle = start.add(end).multiplyScalar(0.5);
    return finish(piece, [middle.x, middle.y, middle.z], options);
  };

  const group = (position = [0, 0, 0], parent = root, rotationY = 0) => {
    const node = new THREE.Group();
    node.position.set(...position);
    node.rotation.y = rotationY;
    parent.add(node);
    return node;
  };

  return { box, faced, cylinder, mesh, decal, strut, group, geometries };
}
