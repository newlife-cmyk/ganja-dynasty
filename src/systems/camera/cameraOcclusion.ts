import type { Object3D } from 'three';

/**
 * Collect only explicitly tagged architecture roots for third-person camera collision.
 * Decorative foliage, character meshes and InstancedMesh botanical detail are excluded
 * by default; raycasting the whole scene made dense villages disproportionately expensive.
 */
export function isObjectHierarchyVisible(object: Object3D | null): boolean {
  let current = object;
  while (current) {
    if (!current.visible || current.userData.ignoreCameraCollision === true) return false;
    current = current.parent;
  }
  return true;
}

export function collectCameraOccluders(root: Object3D): Object3D[] {
  const occluders: Object3D[] = [];
  const visit = (object: Object3D) => {
    if (object.userData.cameraOccluder === true) {
      occluders.push(object);
      return;
    }
    for (const child of object.children) visit(child);
  };
  visit(root);
  return occluders;
}
