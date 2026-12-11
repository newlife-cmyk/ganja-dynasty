import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { collectCameraOccluders, isObjectHierarchyVisible } from '../systems/camera/cameraOcclusion';

describe('camera occlusion whitelist', () => {
  it('rejects ray hits beneath any invisible ancestor', () => {
    const parent = new THREE.Group();
    const child = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
    parent.add(child);
    expect(isObjectHierarchyVisible(child)).toBe(true);
    parent.visible = false;
    expect(isObjectHierarchyVisible(child)).toBe(false);
    parent.visible = true;
    child.userData.ignoreCameraCollision = true;
    expect(isObjectHierarchyVisible(child)).toBe(false);
  });

  it('collects only marked architecture roots and skips their descendants as duplicate roots', () => {
    const scene = new THREE.Scene();
    const house = new THREE.Group();
    house.userData.cameraOccluder = true;
    house.add(new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2)));
    scene.add(house);
    scene.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1)));
    const vegetation = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), 12);
    scene.add(vegetation);

    const result = collectCameraOccluders(scene);
    expect(result).toHaveLength(1);
    expect(result[0]).toBe(house);
  });
});
