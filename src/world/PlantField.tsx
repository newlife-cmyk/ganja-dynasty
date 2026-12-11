import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { cannabisLeafMaterial } from '../systems/assets/proceduralMaterials';
import { createLeafletGeometry } from './plantGeometry';

// Instance resources are created with each field so React Three Fiber can
// dispose them safely when a scene unloads, without invalidating another field.
const leafColor = new THREE.Color();

export interface PlantPlacement {
  x: number;
  z: number;
  scale: number;
}

/**
 * A whole greenhouse row is rendered as two instanced batches instead of
 * 204+ individual meshes. Matrices and instance colours are generated once.
 */
export function PlantField({ plants, floorY }: { plants: readonly PlantPlacement[]; floorY: number }) {
  const stems = useRef<THREE.InstancedMesh>(null);
  const leaves = useRef<THREE.InstancedMesh>(null);
  const stemGeometry = useMemo(() => new THREE.CylinderGeometry(0.035, 0.07, 0.85, 7, 1), []);
  // Stems keep a restrained solid finish; the leaf atlas is reserved for UV-mapped leaflets.
  const stemMaterial = useMemo(() => new THREE.MeshStandardMaterial({ color: '#536d3c', roughness: 0.97 }), []);
  const leafGeometry = useMemo(() => createLeafletGeometry(), []);
  const foliageMaterial = useMemo(() => {
    const material = cannabisLeafMaterial.clone();
    material.side = THREE.DoubleSide;
    material.color.set('#ffffff');
    material.needsUpdate = true;
    return material;
  }, []);
  const leafCount = plants.length * 5;

  useLayoutEffect(() => {
    const stemBatch = stems.current;
    const leafBatch = leaves.current;
    if (!stemBatch || !leafBatch) return;

    const transform = new THREE.Object3D();
    let leafIndex = 0;

    stemBatch.count = plants.length;
    plants.forEach((plant, plantIndex) => {
      transform.position.set(plant.x, floorY + 0.005 + 0.42 * plant.scale, plant.z);
      transform.rotation.set(0, 0, 0);
      transform.scale.setScalar(plant.scale);
      transform.updateMatrix();
      stemBatch.setMatrixAt(plantIndex, transform.matrix);

      for (let leaf = 0; leaf < 5; leaf += 1) {
        const angle = leaf * 1.25;
        transform.position.set(
          plant.x + Math.cos(angle) * 0.22 * plant.scale,
          floorY + 0.005 + (0.3 + leaf * 0.14) * plant.scale,
          plant.z + Math.sin(angle) * 0.22 * plant.scale,
        );
        transform.rotation.set(0, angle, leaf % 2 ? -0.7 : 0.7);
        transform.scale.set(0.42 * plant.scale, 0.31 * plant.scale, 1);
        transform.updateMatrix();
        leafBatch.setMatrixAt(leafIndex, transform.matrix);
        const hue = 0.265 + ((plantIndex + leaf * 2) % 7) * 0.006;
        const lightness = 0.86 + ((plantIndex * 3 + leaf) % 5) * 0.02;
        leafColor.setHSL(hue, 0.18, lightness);
        leafBatch.setColorAt(leafIndex, leafColor);
        leafIndex += 1;
      }
    });

    stemBatch.instanceMatrix.needsUpdate = true;
    leafBatch.instanceMatrix.needsUpdate = true;
    if (leafBatch.instanceColor) leafBatch.instanceColor.needsUpdate = true;
    leafBatch.count = leafIndex;
    stemBatch.computeBoundingSphere();
    leafBatch.computeBoundingSphere();
  }, [plants, floorY]);

  return (
    <group>
      <instancedMesh ref={stems} args={[stemGeometry, stemMaterial, Math.max(1, plants.length)]} castShadow receiveShadow />
      <instancedMesh ref={leaves} args={[leafGeometry, foliageMaterial, Math.max(1, leafCount)]} castShadow />
    </group>
  );
}
