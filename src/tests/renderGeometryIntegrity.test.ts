import { describe, expect, it } from 'vitest';
import { hasUsableMorphTargets, inspectRenderGeometry, sanitizeMorphTargets, sanitizeRenderMaterial, sanitizeGeometryRenderState, synchronizeMorphTargetOwner } from '../systems/diagnostics/renderGeometryIntegrity';

const attribute = (count: number, itemSize: number) => ({
  count,
  itemSize,
  array: new Float32Array(count * itemSize),
});

function validGeometry() {
  const position = attribute(3, 3);
  const normal = attribute(3, 3);
  return {
    attributes: { position, normal },
    index: { count: 3, itemSize: 1, array: new Uint16Array([0, 1, 2]) },
    morphAttributes: {
      position: [attribute(3, 3)],
      normal: [attribute(3, 3)],
    },
  };
}

describe('render geometry integrity', () => {
  it('initializes missing morph weights when morph attributes are attached after mesh creation', () => {
    const owner: {
      geometry: { morphAttributes: Record<string, unknown> };
      morphTargetInfluences?: number[];
      morphTargetDictionary?: Record<string, number>;
    } = {
      geometry: { morphAttributes: { position: [{ name: 'jawOpen' }] } },
    };
    const repair = synchronizeMorphTargetOwner(owner);
    expect(repair).toMatchObject({ repaired: true, targetCount: 1, collection: 'position', updaterCalled: false });
    expect(owner.morphTargetInfluences).toEqual([0]);
    expect(owner.morphTargetDictionary).toEqual({ jawOpen: 0 });
  });

  it('calls Three.js updateMorphTargets and preserves existing weights when resizing', () => {
    const owner: {
      geometry: { morphAttributes: { position: Array<{ name: string }> } };
      morphTargetInfluences: number[];
      morphTargetDictionary: Record<string, number>;
      updateMorphTargets: () => void;
    } = {
      geometry: { morphAttributes: { position: [{ name: 'blink' }, { name: 'smile' }] } },
      morphTargetInfluences: [0.7],
      morphTargetDictionary: { blink: 0 },
      updateMorphTargets() {
        this.morphTargetInfluences = [0, 0];
        this.morphTargetDictionary = { blink: 0, smile: 1 };
      },
    };
    const repair = synchronizeMorphTargetOwner(owner);
    expect(repair).toMatchObject({ repaired: true, targetCount: 2, collection: 'position', updaterCalled: true });
    expect(owner.morphTargetInfluences).toEqual([0.7, 0]);
    expect(owner.morphTargetDictionary).toEqual({ blink: 0, smile: 1 });
  });

  it('does not manufacture morph influences when geometry has no usable morph targets', () => {
    const owner = { geometry: { morphAttributes: { position: [] } } };
    const repair = synchronizeMorphTargetOwner(owner);
    expect(repair.repaired).toBe(false);
    expect('morphTargetInfluences' in owner).toBe(false);
  });

  it('accepts complete position, normal, index, and morph buffers', () => {
    const inspection = inspectRenderGeometry(validGeometry());
    expect(inspection.valid).toBe(true);
    expect(inspection.baseValid).toBe(true);
    expect(inspection.morphValid).toBe(true);
    expect(inspection.attributeSummary.position.count).toBe(3);
  });

  it('detects a morph target property that exists but is undefined', () => {
    const geometry = validGeometry();
    (geometry.morphAttributes as Record<string, unknown>).position = undefined;
    const inspection = inspectRenderGeometry(geometry);
    expect(inspection.valid).toBe(false);
    expect(inspection.baseValid).toBe(true);
    expect(inspection.issues.some(issue => issue.scope === 'morphAttributes' && issue.attribute === 'position')).toBe(true);
  });

  it('removes broken position morph metadata and leaves valid base buffers intact', () => {
    const geometry = validGeometry();
    (geometry.morphAttributes as Record<string, unknown>).position = undefined;
    const repair = sanitizeMorphTargets(geometry);
    expect(repair.removed).toContain('position');
    expect(repair.clearedAll).toBe(true);
    expect(Object.keys(geometry.morphAttributes)).toHaveLength(0);
    expect(inspectRenderGeometry(geometry).baseValid).toBe(true);
  });

  it('accepts normal-only morph targets supported by the renderer', () => {
    expect(hasUsableMorphTargets({ normal: [attribute(3, 3)] })).toBe(true);
    expect(hasUsableMorphTargets({ position: [], normal: [] })).toBe(false);
    expect(hasUsableMorphTargets(undefined)).toBe(false);
  });

  it('does not reject valid instanced attributes with a separate instance count', () => {
    const geometry = validGeometry();
    (geometry.attributes as Record<string, unknown>).instanceColor = {
      count: 2, itemSize: 3, array: new Float32Array(6), isInstancedBufferAttribute: true,
    };
    expect(inspectRenderGeometry(geometry).baseValid).toBe(true);
  });

  it('accepts structurally valid externally owned GL buffer attributes', () => {
    const geometry = {
      attributes: {
        position: { count: 3, itemSize: 3, isGLBufferAttribute: true },
      },
      morphAttributes: {},
    };
    expect(inspectRenderGeometry(geometry).baseValid).toBe(true);
  });

  it('accepts an empty non-indexed geometry without quarantining it', () => {
    const geometry = { attributes: { position: { count: 0, itemSize: 3, array: new Float32Array(0) } }, morphAttributes: {} };
    expect(inspectRenderGeometry(geometry).baseValid).toBe(true);
    expect(inspectRenderGeometry(geometry).valid).toBe(true);
  });

  it('detects missing position and mismatched vertex attribute counts', () => {
    const missingPosition = validGeometry();
    delete (missingPosition.attributes as Record<string, unknown>).position;
    expect(inspectRenderGeometry(missingPosition).baseValid).toBe(false);

    const mismatched = validGeometry();
    (mismatched.attributes as Record<string, unknown>).normal = attribute(2, 3);
    expect(inspectRenderGeometry(mismatched).issues.some(issue => issue.attribute === 'normal')).toBe(true);
  });

  it('detects an index that points outside the position buffer', () => {
    const geometry = validGeometry();
    geometry.index.array[2] = 12;
    expect(inspectRenderGeometry(geometry).issues.some(issue => issue.scope === 'index')).toBe(true);
  });


  it('restores missing shader uniform groups for Three WebGL setProgram', () => {
    const material = { isShaderMaterial: true, uniforms: {}, uniformsGroups: undefined, clippingPlanes: null };
    const result = sanitizeRenderMaterial(material);
    expect(result.repaired).toContain('uniformsGroups');
    expect(material.uniformsGroups).toEqual([]);
  });

  it('restores malformed clipping and shader uniform collections', () => {
    const material = { isRawShaderMaterial: true, uniforms: undefined, uniformsGroups: {}, clippingPlanes: undefined };
    const result = sanitizeRenderMaterial(material);
    expect(result.repaired).toEqual(expect.arrayContaining(['clippingPlanes', 'uniformsGroups', 'uniforms']));
    expect(material.clippingPlanes).toBeNull();
    expect(material.uniformsGroups).toEqual([]);
    expect(material.uniforms).toEqual({});
  });

  it('restores missing geometry groups and drawRange without changing vertex data', () => {
    const geometry = { groups: undefined as unknown, drawRange: undefined as unknown, attributes: { position: attribute(3, 3) } };
    const result = sanitizeGeometryRenderState(geometry);
    expect(result.repaired).toEqual(['groups', 'drawRange']);
    expect(geometry.groups).toEqual([]);
    expect(geometry.drawRange).toEqual({ start: 0, count: Infinity });
    expect(geometry.attributes.position.count).toBe(3);

    geometry.groups = [{ start: -1, count: 3, materialIndex: 0 }];
    const malformedGroup = sanitizeGeometryRenderState(geometry);
    expect(malformedGroup.repaired).toContain('groups');
    expect(geometry.groups).toEqual([]);
  });
});
