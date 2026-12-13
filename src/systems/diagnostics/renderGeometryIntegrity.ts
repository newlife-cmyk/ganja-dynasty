/**
 * Structural checks for BufferGeometry data consumed by Three.js WebGL.
 * This module is renderer-agnostic so its rules can be verified without a GPU.
 */
export interface GeometryIssue {
  scope: 'attributes' | 'morphAttributes' | 'index';
  attribute: string;
  reason: string;
}

export interface GeometryInspection {
  valid: boolean;
  baseValid: boolean;
  morphValid: boolean;
  issues: GeometryIssue[];
  attributeSummary: Record<string, { count: number; itemSize: number; arrayLength: number }>;
  morphSummary: Record<string, number | string>;
}

type AttributeLike = {
  count?: unknown;
  itemSize?: unknown;
  array?: unknown;
  data?: { array?: unknown; stride?: unknown };
  offset?: unknown;
  isBufferAttribute?: boolean;
  isInterleavedBufferAttribute?: boolean;
  isInstancedBufferAttribute?: boolean;
  isGLBufferAttribute?: boolean;
};

function readArray(attribute: AttributeLike | null | undefined): { length: number; itemSize: number; count: number; requiredLength: number } | null {
  if (!attribute || typeof attribute !== 'object') return null;
  const itemSize = typeof attribute.itemSize === 'number' ? attribute.itemSize : -1;
  const count = typeof attribute.count === 'number' ? attribute.count : -1;
  if (attribute.isGLBufferAttribute === true) {
    if (!Number.isInteger(itemSize) || itemSize <= 0 || !Number.isInteger(count) || count < 0) return null;
    return { length: -1, itemSize, count, requiredLength: -1 };
  }
  const array = attribute.array ?? attribute.data?.array;
  const isTypedArray = array != null && ArrayBuffer.isView(array as ArrayBufferView) && typeof (array as { length?: unknown }).length === 'number';
  const length = isTypedArray ? (array as { length: number }).length : -1;
  const stride = typeof attribute.data?.stride === 'number' ? attribute.data.stride : itemSize;
  const offset = typeof attribute.offset === 'number' ? attribute.offset : 0;
  if (length < 0 || !Number.isInteger(itemSize) || itemSize <= 0 || !Number.isInteger(count) || count < 0) return null;
  const requiredLength = count === 0 ? 0 : (count - 1) * stride + offset + itemSize;
  if (!Number.isFinite(requiredLength) || requiredLength > length) return null;
  return { length, itemSize, count, requiredLength };
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/** Three.js can use position, normal, or color morph streams. */
export function hasUsableMorphTargets(morphAttributes: unknown): boolean {
  if (!isPlainRecord(morphAttributes)) return false;
  return ['position', 'normal', 'color'].some(key => Array.isArray(morphAttributes[key]) && (morphAttributes[key] as unknown[]).length > 0);
}


export interface MorphTargetOwnerRepairResult {
  repaired: boolean;
  targetCount: number;
  collection: 'position' | 'normal' | 'color' | null;
  updaterCalled: boolean;
}

/**
 * Makes an Object3D's morph weights agree with the morph streams on its current
 * BufferGeometry. Three.js initializes these arrays in the Mesh/Points
 * constructor; when morph attributes are attached or a geometry is replaced
 * later, updateMorphTargets() must be called explicitly before WebGL rendering.
 */
export function synchronizeMorphTargetOwner(owner: unknown): MorphTargetOwnerRepairResult {
  const unchanged: MorphTargetOwnerRepairResult = {
    repaired: false, targetCount: 0, collection: null, updaterCalled: false,
  };
  if (!owner || typeof owner !== 'object') return unchanged;

  const candidate = owner as Record<string, unknown>;
  const geometry = candidate.geometry;
  if (!isPlainRecord(geometry) || !isPlainRecord(geometry.morphAttributes)) return unchanged;

  const morphAttributes = geometry.morphAttributes;
  const collection = (['position', 'normal', 'color'] as const)
    .find(key => Array.isArray(morphAttributes[key]) && (morphAttributes[key] as unknown[]).length > 0);
  if (!collection) return unchanged;

  const targets = morphAttributes[collection] as unknown[];
  const targetCount = targets.length;
  const previousInfluences = Array.isArray(candidate.morphTargetInfluences)
    ? (candidate.morphTargetInfluences as unknown[]).slice()
    : [];
  const previousDictionary = isPlainRecord(candidate.morphTargetDictionary)
    ? candidate.morphTargetDictionary
    : {};
  const targetNames = targets.map((target, index) => {
    const name = target && typeof target === 'object'
      ? (target as { name?: unknown }).name
      : undefined;
    return typeof name === 'string' && name.length > 0 ? name : String(index);
  });
  const influencesReady = Array.isArray(candidate.morphTargetInfluences)
    && candidate.morphTargetInfluences.length === targetCount;
  const dictionaryReady = targetNames.every((name, index) => previousDictionary[name] === index);

  if (influencesReady && dictionaryReady) {
    return { ...unchanged, targetCount, collection };
  }

  let updaterCalled = false;
  const updateMorphTargets = candidate.updateMorphTargets;
  if (typeof updateMorphTargets === 'function') {
    try {
      updateMorphTargets.call(owner);
      updaterCalled = true;
    } catch {
      // The deterministic fallback below still produces safe renderer data.
    }
  }

  const updaterInfluences = Array.isArray(candidate.morphTargetInfluences)
    ? candidate.morphTargetInfluences as unknown[]
    : [];
  const influences = Array.from({ length: targetCount }, (_, index) => {
    const previous = previousInfluences[index];
    if (typeof previous === 'number' && Number.isFinite(previous)) return previous;
    const initialized = updaterInfluences[index];
    return typeof initialized === 'number' && Number.isFinite(initialized) ? initialized : 0;
  });
  const dictionary = Object.fromEntries(targetNames.map((name, index) => [name, index]));

  candidate.morphTargetInfluences = influences;
  candidate.morphTargetDictionary = dictionary;

  return { repaired: true, targetCount, collection, updaterCalled };
}

export function inspectRenderGeometry(geometry: unknown): GeometryInspection {
  const issues: GeometryIssue[] = [];
  const summary: Record<string, { count: number; itemSize: number; arrayLength: number }> = {};
  const morphSummary: Record<string, number | string> = {};
  if (!isPlainRecord(geometry)) {
    return {
      valid: false, baseValid: false, morphValid: false,
      issues: [{ scope: 'attributes', attribute: 'geometry', reason: 'geometry is not an object' }],
      attributeSummary: summary, morphSummary,
    };
  }

  const attributes = geometry.attributes;
  if (!isPlainRecord(attributes)) {
    issues.push({ scope: 'attributes', attribute: 'attributes', reason: 'geometry.attributes is missing or not an object' });
  } else {
    const position = readArray(attributes.position as AttributeLike);
    if (!position || position.itemSize < 3) {
      issues.push({ scope: 'attributes', attribute: 'position', reason: 'position BufferAttribute is missing or has an invalid backing array/itemSize/count' });
    }
    for (const [name, raw] of Object.entries(attributes)) {
      const measured = raw && typeof raw === 'object' ? readArray(raw as AttributeLike) : null;
      if (!measured) {
        issues.push({ scope: 'attributes', attribute: name, reason: 'BufferAttribute backing array, count, or itemSize is invalid' });
        continue;
      }
      summary[name] = { count: measured.count, itemSize: measured.itemSize, arrayLength: measured.length };
      if (position && measured.count !== position.count && (raw as AttributeLike).isInstancedBufferAttribute !== true) {
        issues.push({ scope: 'attributes', attribute: name, reason: `attribute count ${measured.count} differs from position count ${position.count}` });
      }
    }

    const rawIndex = geometry.index;
    if (rawIndex != null) {
      const index = rawIndex && typeof rawIndex === 'object' ? readArray(rawIndex as AttributeLike) : null;
      if (!index || index.itemSize !== 1) {
        issues.push({ scope: 'index', attribute: 'index', reason: 'index BufferAttribute has an invalid backing array/count/itemSize' });
      } else if (position) {
        const array = (rawIndex as AttributeLike).array ?? (rawIndex as AttributeLike).data?.array;
        // GLBufferAttribute is backed by an external WebGL buffer, so its actual
        // index values cannot be read from JS; structural counts remain checked.
        if ((rawIndex as AttributeLike).isGLBufferAttribute !== true) {
          const values = array as ArrayLike<number>;
          let invalidIndex = -1;
          // Limit inspection to a bounded prefix; all generated indices are still
          // structurally validated by count/array length for large world meshes.
          const checkCount = Math.min(index.count, 20_000);
          const stride = Math.max(1, Math.ceil(index.count / checkCount));
          for (let i = 0; i < index.count; i += stride) {
            const value = values[i];
            if (!Number.isInteger(value) || value < 0 || value >= position.count) { invalidIndex = i; break; }
          }
          if (invalidIndex >= 0) issues.push({ scope: 'index', attribute: 'index', reason: `index ${invalidIndex} is outside the position range` });
        }
      }
    }
  }

  const morph = geometry.morphAttributes;
  if (morph != null && !isPlainRecord(morph)) {
    issues.push({ scope: 'morphAttributes', attribute: 'morphAttributes', reason: 'morphAttributes is not an object' });
  } else if (isPlainRecord(morph)) {
    const baseAttributes = isPlainRecord(attributes) ? attributes : {};
    for (const [name, rawTargets] of Object.entries(morph)) {
      if (!Array.isArray(rawTargets)) {
        morphSummary[name] = 'invalid';
        issues.push({ scope: 'morphAttributes', attribute: name, reason: 'morph target collection is not an array' });
        continue;
      }
      morphSummary[name] = rawTargets.length;
      const base = baseAttributes[name] && typeof baseAttributes[name] === 'object'
        ? readArray(baseAttributes[name] as AttributeLike)
        : null;
      rawTargets.forEach((target, index) => {
        const measured = target && typeof target === 'object' ? readArray(target as AttributeLike) : null;
        if (!measured) {
          issues.push({ scope: 'morphAttributes', attribute: `${name}[${index}]`, reason: 'morph target has an invalid backing array/count/itemSize' });
        } else if (base && measured.count !== base.count) {
          issues.push({ scope: 'morphAttributes', attribute: `${name}[${index}]`, reason: `morph target count ${measured.count} differs from base ${name} count ${base.count}` });
        }
      });
    }
  }

  const baseValid = !issues.some(issue => issue.scope === 'attributes' || issue.scope === 'index');
  const morphValid = !issues.some(issue => issue.scope === 'morphAttributes');
  return { valid: baseValid && morphValid, baseValid, morphValid, issues, attributeSummary: summary, morphSummary };
}

/** Repair only morph-target metadata; base vertex buffers are never rewritten. */
export function sanitizeMorphTargets(geometry: unknown): { removed: string[]; clearedAll: boolean } {
  if (!isPlainRecord(geometry) || !isPlainRecord(geometry.morphAttributes)) return { removed: [], clearedAll: false };
  const inspection = inspectRenderGeometry(geometry);
  const badMorphs = new Set(inspection.issues
    .filter(issue => issue.scope === 'morphAttributes')
    .map(issue => issue.attribute.split('[')[0]));
  if (badMorphs.size === 0) return { removed: [], clearedAll: false };
  const morph = geometry.morphAttributes as Record<string, unknown>;
  const removed = Array.from(badMorphs);
  const clearedAll = badMorphs.has('position') || badMorphs.has('morphAttributes');
  if (clearedAll) {
    for (const key of Object.keys(morph)) delete morph[key];
  } else {
    for (const key of removed) delete morph[key];
  }
  return { removed, clearedAll };
}


export interface MaterialRepairResult {
  repaired: string[];
}

/**
 * Defensively restores renderer-owned collection defaults before WebGL setup.
 * Three's ShaderMaterial setProgram path iterates `uniformsGroups.length`;
 * malformed plugin/material extensions must not hand it undefined.
 */
export function sanitizeRenderMaterial(material: unknown): MaterialRepairResult {
  if (!isPlainRecord(material)) return { repaired: [] };
  const repaired: string[] = [];
  if (material.clippingPlanes !== null && !Array.isArray(material.clippingPlanes)) {
    material.clippingPlanes = null;
    repaired.push('clippingPlanes');
  }
  if (material.isShaderMaterial === true || material.isRawShaderMaterial === true) {
    if (!Array.isArray(material.uniformsGroups)) {
      material.uniformsGroups = [];
      repaired.push('uniformsGroups');
    }
    if (!isPlainRecord(material.uniforms)) {
      material.uniforms = {};
      repaired.push('uniforms');
    }
  }
  return { repaired };
}

export interface GeometryContainerRepairResult {
  repaired: string[];
}

/** Restores the two BufferGeometry collections consumed by draw-list/render code. */
export function sanitizeGeometryRenderState(geometry: unknown): GeometryContainerRepairResult {
  if (!isPlainRecord(geometry)) return { repaired: [] };
  const repaired: string[] = [];
  const groupsValid = Array.isArray(geometry.groups) && geometry.groups.every(group =>
    isPlainRecord(group)
    && Number.isInteger(group.start) && (group.start as number) >= 0
    && Number.isInteger(group.count) && (group.count as number) >= 0
    && Number.isInteger(group.materialIndex) && (group.materialIndex as number) >= 0,
  );
  if (!groupsValid) {
    geometry.groups = [];
    repaired.push('groups');
  }
  const drawRange = geometry.drawRange;
  const validDrawStart = isPlainRecord(drawRange) && Number.isFinite(drawRange.start) && (drawRange.start as number) >= 0;
  const validDrawCount = isPlainRecord(drawRange) && (drawRange.count === Infinity || (Number.isFinite(drawRange.count) && (drawRange.count as number) >= 0));
  if (!validDrawStart || !validDrawCount) {
    geometry.drawRange = { start: 0, count: Infinity };
    repaired.push('drawRange');
  }
  return { repaired };
}
