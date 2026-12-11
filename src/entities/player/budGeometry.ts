import * as THREE from 'three';

/** A gently lobed flower core; smooth shading plus small organic contour variation. */
export function createFlowerCoreGeometry(): THREE.SphereGeometry {
  const geometry = new THREE.SphereGeometry(0.36, 80, 56);
  const positions = geometry.getAttribute('position') as THREE.BufferAttribute;
  const vertex = new THREE.Vector3();
  for (let index = 0; index < positions.count; index += 1) {
    vertex.fromBufferAttribute(positions, index);
    const direction = vertex.clone().normalize();
    const waveA = Math.sin(direction.x * 17 + direction.y * 8) * Math.cos(direction.z * 13 - direction.y * 5);
    const waveB = Math.sin(direction.y * 23 + direction.z * 11) * Math.cos(direction.x * 19);
    const radial = 1 + waveA * 0.012 + waveB * 0.006;
    vertex.multiplyScalar(radial);
    positions.setXYZ(index, vertex.x, vertex.y, vertex.z);
  }
  positions.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

/** Asymmetric calyx cluster with shallow lobes instead of a perfect plastic sphere. */
export function createFlowerClusterGeometry(): THREE.IcosahedronGeometry {
  // Detail 2 keeps the 76 instanced clusters smooth enough at character scale
  // without multiplying each tiny bud into an unnecessarily heavy sculpt.
  const geometry = new THREE.IcosahedronGeometry(1, 2);
  const positions = geometry.getAttribute('position') as THREE.BufferAttribute;
  const vertex = new THREE.Vector3();
  for (let index = 0; index < positions.count; index += 1) {
    vertex.fromBufferAttribute(positions, index);
    const direction = vertex.clone().normalize();
    const lobes = Math.sin(direction.x * 8 + direction.z * 5) * 0.035
      + Math.cos(direction.y * 11 - direction.x * 4) * 0.025
      + Math.sin(direction.z * 13 + direction.y * 3) * 0.018;
    vertex.multiplyScalar(1 + lobes);
    positions.setXYZ(index, vertex.x, vertex.y * 1.14, vertex.z);
  }
  positions.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

/** Pointed, slightly serrated leaflet mesh; length follows local +Y. */
export function createSerratedLeafletGeometry(): THREE.ShapeGeometry {
  const shape = new THREE.Shape();
  const length = 1;
  const halfWidth = 0.155;
  const lobes = 7;
  const right: THREE.Vector2[] = [new THREE.Vector2(0, 0)];
  for (let index = 0; index < lobes; index += 1) {
    const t0 = (index + 0.15) / lobes;
    const t1 = (index + 0.5) / lobes;
    const t2 = (index + 0.86) / lobes;
    const envelope = Math.sin(Math.PI * t1) ** 0.82;
    right.push(
      new THREE.Vector2(halfWidth * envelope * 0.72, length * t0),
      new THREE.Vector2(halfWidth * envelope * 1.08, length * t1),
      new THREE.Vector2(halfWidth * envelope * 0.66, length * t2),
    );
  }
  right.push(new THREE.Vector2(0, length));
  const points = [
    ...right,
    ...right.slice(1, -1).reverse().map((point) => new THREE.Vector2(-point.x, point.y)),
  ];
  shape.moveTo(points[0].x, points[0].y);
  for (let index = 1; index < points.length; index += 1) shape.lineTo(points[index].x, points[index].y);
  shape.closePath();
  const geometry = new THREE.ShapeGeometry(shape, 8);
  const positions = geometry.getAttribute('position') as THREE.BufferAttribute;
  for (let index = 0; index < positions.count; index += 1) {
    const x = positions.getX(index);
    const y = positions.getY(index);
    const curve = Math.sin(Math.PI * Math.min(1, Math.max(0, y))) * 0.008;
    positions.setZ(index, curve - Math.abs(x) * 0.018);
  }
  positions.needsUpdate = true;
  geometry.computeVertexNormals();
  return geometry;
}
