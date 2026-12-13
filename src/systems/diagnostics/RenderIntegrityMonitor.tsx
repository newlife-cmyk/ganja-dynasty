import { useLayoutEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { hasUsableMorphTargets, inspectRenderGeometry, sanitizeMorphTargets, sanitizeRenderMaterial, sanitizeGeometryRenderState, synchronizeMorphTargetOwner } from './renderGeometryIntegrity';
import { beginRenderDiagnosticFrame, setLastRenderObjectSnapshot, logDiagnostic } from './gameDiagnostics';

const scanPeriodSeconds = 1.25;
const wrappedObjects = new WeakSet<THREE.Object3D>();
const reportedObjects = new WeakSet<THREE.Object3D>();
const quarantinedObjects = new WeakSet<THREE.Object3D>();
const inspectedGeometries = new WeakMap<THREE.BufferGeometry, ReturnType<typeof inspectRenderGeometry>>();

function repairMorphCollection(geometry: THREE.BufferGeometry) {
  const repair = sanitizeMorphTargets(geometry);
  const morph = geometry.morphAttributes as unknown;
  if ((!morph || typeof morph !== 'object' || Array.isArray(morph)) && repair.removed.length === 0) {
    geometry.morphAttributes = {};
    return { removed: ['morphAttributes'], clearedAll: true };
  }
  return repair;
}

function objectPath(object: THREE.Object3D): string[] {
  const parts: string[] = [];
  let current: THREE.Object3D | null = object;
  while (current && parts.length < 8) {
    parts.unshift(current.name || `${current.type}#${current.id}`);
    current = current.parent;
  }
  return parts;
}

const lastRenderContext: {
  zone: string;
  object: THREE.Object3D | null;
  geometry: THREE.BufferGeometry | null;
  material: THREE.Material | THREE.Material[] | null;
  camera: THREE.Camera | null;
  renderer: THREE.WebGLRenderer | null;
  group: { name: string | null; type: string; uuid: string } | null;
} = { zone: '', object: null, geometry: null, material: null, camera: null, renderer: null, group: null };

function reportMorphOwnerRepair(mesh: RenderableObject, zone: string): void {
  const previousInfluences = mesh.morphTargetInfluences;
  const previousDictionary = mesh.morphTargetDictionary;
  const previousInfluenceState = Array.isArray(previousInfluences) ? `array:${previousInfluences.length}` : typeof previousInfluences;
  const previousDictionaryState = previousDictionary && typeof previousDictionary === 'object'
    ? `keys:${Object.keys(previousDictionary).length}`
    : typeof previousDictionary;
  const repair = synchronizeMorphTargetOwner(mesh);
  if (!repair.repaired) return;
  logDiagnostic('warn', 'render-integrity', 'geometry.morph_owner_initialized', 'Les morph targets étaient présents sur la géométrie mais les poids du mesh n’étaient pas initialisés ; Three.js a été resynchronisé avant le rendu.', {
    zone,
    object: { name: mesh.name || null, uuid: mesh.uuid, path: objectPath(mesh) },
    geometry: { name: mesh.geometry.name || null, uuid: mesh.geometry.uuid },
    morphCollection: repair.collection,
    morphTargetCount: repair.targetCount,
    previousInfluenceState,
    previousDictionaryState,
    updateMorphTargetsCalled: repair.updaterCalled,
  });
}

function installRenderSnapshot(mesh: RenderableObject, zone: string): void {
  if (wrappedObjects.has(mesh)) return;
  wrappedObjects.add(mesh);
  const original = mesh.onBeforeRender;
  mesh.onBeforeRender = function(renderer, scene, camera, geometry, material, group) {
    // This callback runs before WebGLRenderer.renderBufferDirect(). Repair a
    // late-attached/replaced morph geometry here as a final pre-draw safeguard.
    reportMorphOwnerRepair(this as RenderableObject, zone);
    // Reuse one mutable context object: this callback runs for every draw call,
    // so allocating/deep-cloning snapshots here would itself hurt frame time.
    lastRenderContext.object = this;
    lastRenderContext.geometry = geometry;
    lastRenderContext.material = material;
    // Three.js passes the owning render Group here, not a BufferGeometry group entry.
    // Geometry draw groups are captured separately from geometry.groups in gameDiagnostics.
    lastRenderContext.group = group ? { name: group.name || null, type: group.type, uuid: group.uuid } : null;
    lastRenderContext.camera = camera;
    lastRenderContext.renderer = renderer;
    setLastRenderObjectSnapshot(lastRenderContext);
    original.call(this, renderer, scene, camera, geometry, material, group);
  };
}

type RenderableObject = THREE.Object3D & {
  geometry: THREE.BufferGeometry;
  material: THREE.Material | THREE.Material[];
  morphTargetInfluences?: number[];
  morphTargetDictionary?: Record<string, number>;
};

function isRenderableObject(object: THREE.Object3D): object is RenderableObject {
  const candidate = object as THREE.Object3D & { isMesh?: boolean; isLine?: boolean; isPoints?: boolean; geometry?: unknown; material?: unknown };
  return Boolean((candidate.isMesh || candidate.isLine || candidate.isPoints) && candidate.geometry && candidate.material);
}

function inspectMaterials(mesh: RenderableObject, zone: string): void {
  const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  materials.forEach((material, index) => {
    if (!material || typeof material !== 'object') return;
    const clippingPlanes = material.clippingPlanes as unknown;
    const shaderMaterial = material as THREE.Material & { isShaderMaterial?: boolean; isRawShaderMaterial?: boolean; uniformsGroups?: unknown; uniforms?: unknown };
    const repaired = sanitizeRenderMaterial(material);
    if (repaired.repaired.length > 0) {
      material.needsUpdate = true;
      logDiagnostic('warn', 'render-integrity', 'material.renderer_defaults_repaired', 'Un matériau avait une collection renderer invalide ; les valeurs par défaut sûres ont été restaurées.', {
        zone, object: { name: mesh.name || null, uuid: mesh.uuid, path: objectPath(mesh) },
        material: { name: material.name || null, type: material.type, index },
        invalidValueType: typeof clippingPlanes,
        repairedCollections: repaired.repaired,
        shaderMaterial: shaderMaterial.isShaderMaterial === true,
        rawShaderMaterial: shaderMaterial.isRawShaderMaterial === true,
        uniformsGroupsType: Array.isArray(shaderMaterial.uniformsGroups) ? `array:${shaderMaterial.uniformsGroups.length}` : typeof shaderMaterial.uniformsGroups,
      });
    }
  });
}

function inspectMesh(mesh: RenderableObject, zone: string): void {
  if (quarantinedObjects.has(mesh) || !mesh.visible) return;
  inspectMaterials(mesh, zone);
  const geometry = mesh.geometry;
  const geometryRepair = sanitizeGeometryRenderState(geometry);
  if (geometryRepair.repaired.length > 0) {
    // groups/drawRange are CPU-side draw metadata; vertex buffers are intact,
    // so do not dispose/re-upload the shared GPU geometry for this repair.
    logDiagnostic('warn', 'render-integrity', 'geometry.render_state_repaired', 'Les groupes ou limites de dessin d’une géométrie étaient invalides ; les valeurs par défaut de Three.js ont été restaurées.', {
      zone, object: { name: mesh.name || null, uuid: mesh.uuid, path: objectPath(mesh) },
      geometry: { name: geometry.name || null, uuid: geometry.uuid },
      repairedCollections: geometryRepair.repaired,
    });
  }
  let inspection = inspectedGeometries.get(geometry);
  if (!inspection) {
    inspection = inspectRenderGeometry(geometry);
    inspectedGeometries.set(geometry, inspection);
  }

  const morph = geometry.morphAttributes as Record<string, unknown>;
  const influenceCount = Array.isArray(mesh.morphTargetInfluences) ? mesh.morphTargetInfluences.length : 0;
  const hasMeshInfluences = influenceCount > 0;
  const hasRendererMorphCollection = hasUsableMorphTargets(morph);
  const meshMorphMismatch = hasMeshInfluences && !hasRendererMorphCollection;
  if (meshMorphMismatch) {
    const repair = repairMorphCollection(geometry);
    if (repair.removed.length > 0) {
      geometry.dispose();
      inspectedGeometries.delete(geometry);
    }
    mesh.morphTargetInfluences = undefined;
    mesh.morphTargetDictionary = undefined;
    if (!reportedObjects.has(mesh)) {
      reportedObjects.add(mesh);
      logDiagnostic('error', 'render-integrity', 'geometry.morph_owner_repaired', 'Un mesh possédait des influences morph sans tableau morphAttributes.position ; ses morphs ont été désactivés.', {
        zone, object: { name: mesh.name || null, uuid: mesh.uuid, path: objectPath(mesh) },
        geometry: { name: geometry.name || null, uuid: geometry.uuid, morphKeys: Object.keys(morph ?? {}) },
        morphInfluences: influenceCount,
      });
    }
    return;
  }

  // The reverse mismatch matters too: Three's renderer reads
  // object.morphTargetInfluences when the geometry contains morph attributes.
  // If morph data was attached after Mesh construction, the array is undefined
  // until updateMorphTargets() is called.
  if (inspection.morphValid && hasRendererMorphCollection) {
    reportMorphOwnerRepair(mesh, zone);
  }

  if (inspection.valid) return;

  if (!inspection.baseValid) {
    mesh.visible = false;
    quarantinedObjects.add(mesh);
    if (!reportedObjects.has(mesh)) {
      reportedObjects.add(mesh);
      logDiagnostic('error', 'render-integrity', 'geometry.quarantined', 'Un mesh a été masqué car ses attributs GPU sont structurellement invalides.', {
        zone, object: { name: mesh.name || null, uuid: mesh.uuid, path: objectPath(mesh) },
        geometry: { name: geometry.name || null, uuid: geometry.uuid, type: geometry.type },
        issues: inspection.issues,
        attributes: inspection.attributeSummary,
      });
    }
    return;
  }

  const repair = repairMorphCollection(geometry);
  if (!inspection.morphValid && repair.removed.length === 0) {
    geometry.morphAttributes = {};
    repair.removed.push('morphAttributes');
    repair.clearedAll = true;
  }
  if (repair.removed.length > 0) {
    geometry.dispose();
    inspectedGeometries.delete(geometry);
    mesh.morphTargetInfluences = undefined;
    mesh.morphTargetDictionary = undefined;
    if (!reportedObjects.has(mesh)) {
      reportedObjects.add(mesh);
      logDiagnostic('error', 'render-integrity', 'geometry.morph_targets_repaired', 'Des morph targets invalides ont été retirés pour éviter le plantage du rendu WebGL.', {
        zone, object: { name: mesh.name || null, uuid: mesh.uuid, path: objectPath(mesh) },
        geometry: { name: geometry.name || null, uuid: geometry.uuid },
        removedMorphAttributes: repair.removed,
        clearedAllMorphTargets: repair.clearedAll,
        issues: inspection.issues,
      });
    }
  }
}

/**
 * Periodically audits live meshes, lines and points before the next WebGL render. It also
 * records the last object handed to Three so a WebGL TypeError points back to
 * a named scene object instead of only a minified vendor line.
 */
export function RenderIntegrityMonitor({ zone }: { zone: string }) {
  const { scene, gl } = useThree();
  const elapsed = useRef(scanPeriodSeconds);
  const frameNumber = useRef(0);

  useLayoutEffect(() => {
    const rendererPlanes = (gl as THREE.WebGLRenderer & { clippingPlanes?: unknown }).clippingPlanes;
    if (!Array.isArray(rendererPlanes)) {
      (gl as THREE.WebGLRenderer & { clippingPlanes: THREE.Plane[] }).clippingPlanes = [];
      logDiagnostic('warn', 'render-integrity', 'renderer.clipping_planes_repaired', 'Le renderer avait une liste de clipping globale invalide ; un tableau vide a été restauré.', { zone, invalidType: typeof rendererPlanes });
    }
    scene.traverse(object => {
      if (isRenderableObject(object)) {
        const mesh = object;
        installRenderSnapshot(mesh, zone);
        inspectMesh(mesh, zone);
      }
    });
  }, [scene, zone, gl]);

  useFrame((_, delta) => {
    frameNumber.current += 1;
    lastRenderContext.zone = zone;
    beginRenderDiagnosticFrame(zone, frameNumber.current);
    elapsed.current += Math.min(delta, 0.25);
    if (elapsed.current < scanPeriodSeconds) return;
    elapsed.current = 0;

    // Keep the integrity traversal bounded: the browser report already shows
    // a CPU/GPU-bound scene. Once wrapped, a mesh is also checked immediately
    // in onBeforeRender whenever its geometry is replaced at runtime.
    scene.traverse(object => {
      if (!isRenderableObject(object)) return;
      const mesh = object;
      installRenderSnapshot(mesh, zone);
      inspectMesh(mesh, zone);
    });
  });

  return null;
}
