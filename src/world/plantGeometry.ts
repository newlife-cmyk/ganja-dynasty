import * as THREE from 'three';

/** A pointed hemp leaflet, folded along its midrib and UV-mapped for PBR leaf textures. */
export function createLeafletGeometry(): THREE.BufferGeometry {
  const lengthSegments = 12;
  const widthSegments = 6;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let row = 0; row <= lengthSegments; row += 1) {
    const t = row / lengthSegments;
    const envelope = Math.pow(Math.max(0, Math.sin(Math.PI * t)), 0.78);
    const halfWidth = 0.17 * envelope;
    for (let column = 0; column <= widthSegments; column += 1) {
      const across = (column / widthSegments) * 2 - 1;
      const x = across * halfWidth;
      const y = t - 0.5;
      const ridge = (1 - Math.abs(across)) * 0.026 * envelope;
      positions.push(x, y, ridge);
      uvs.push(column / widthSegments, t);
    }
  }

  const stride = widthSegments + 1;
  for (let row = 0; row < lengthSegments; row += 1) {
    for (let column = 0; column < widthSegments; column += 1) {
      const a = row * stride + column;
      const b = a + stride;
      // Winding faces +Z; DoubleSide keeps the leaflet visible when rotated away.
      indices.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}
