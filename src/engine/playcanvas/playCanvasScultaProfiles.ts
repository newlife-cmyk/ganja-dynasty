import { CART_VISUAL } from '../../simulation/cartVisual';

export const SCULTA_COURIER_CART_AUTHORED_WHEEL_RADIUS_METRES = 0.56;
export const SCULTA_COURIER_CART_HANDLE_YAW_OFFSET_RADIANS = Math.PI;
export const SCULTA_COURIER_CART_SLOT_CAPACITY = 16;
export const SCULTA_COURIER_CART_CARGO_MARKER_SIZE_METRES = [0.19, 0.18, 0.20] as const;

// Measured from the top face of deck_plank_1 in courier-handcart.glb.
// Cargo marker centres are lifted by half their world-space height so their
// bottoms sit exactly on this surface after the GLB's inherited scale.
export const SCULTA_COURIER_CART_AUTHORED_DECK_SURFACE_Y_METRES = 1.0975;
export const SCULTA_COURIER_CART_CARGO_SLOT_CENTER_Y_METRES =
  SCULTA_COURIER_CART_AUTHORED_DECK_SURFACE_Y_METRES
  + (SCULTA_COURIER_CART_CARGO_MARKER_SIZE_METRES[1] / 2)
    / (CART_VISUAL.wheelRadius / SCULTA_COURIER_CART_AUTHORED_WHEEL_RADIUS_METRES);

export interface PlayCanvasCartWorldPosition {
  x: number;
  y: number;
  z: number;
}

export interface ScultaCourierCartVisualPose {
  position: PlayCanvasCartWorldPosition;
  scale: number;
  yawRadians: number;
  localGroundOffsetY: number;
}

/**
 * Sculta's source model pivot is the ground plane between the wheels.
 * Its handles are authored toward game -Z; a physical cart trails its owner,
 * so the visual model is turned 180° relative to the courier's travel heading.
 * The scale is derived from the measured 0.56 m wheel radius in the GLB position accessor and the existing
 * game's 0.18 m cart wheel target, not from a guessed overall bounding box.
 */
export function resolveScultaCourierCartVisualPose(
  position: PlayCanvasCartWorldPosition,
  headingRadians: number,
): ScultaCourierCartVisualPose {
  if (![position.x, position.y, position.z, headingRadians].every(Number.isFinite)) {
    throw new RangeError('Sculta cart position and heading must be finite');
  }
  return {
    position: { x: position.x, y: position.y, z: position.z },
    scale: CART_VISUAL.wheelRadius / SCULTA_COURIER_CART_AUTHORED_WHEEL_RADIUS_METRES,
    yawRadians: headingRadians + SCULTA_COURIER_CART_HANDLE_YAW_OFFSET_RADIANS,
    localGroundOffsetY: 0,
  };
}

/**
 * Returns a cargo slot in the unscaled Sculta model's local coordinates.
 * The four-by-four grid sits inside the authored 1.30 × 1.72 m deck.
 * Null indicates an invalid index or a slot beyond the cart's real capacity.
 */
export function getScultaCourierCartCargoLocalPosition(
  index: number,
): [number, number, number] | null {
  if (!Number.isSafeInteger(index) || index < 0 || index >= SCULTA_COURIER_CART_SLOT_CAPACITY) {
    return null;
  }
  const column = index % 4;
  const row = Math.floor(index / 4);
  return [
    (column - 1.5) * 0.24,
    SCULTA_COURIER_CART_CARGO_SLOT_CENTER_Y_METRES,
    (row - 1.5) * 0.36,
  ];
}


export type ScultaIndustrialWorkstationModelKey =
  | 'hempSeedOilPress'
  | 'hempFiberDecorticator'
  | 'hempDryingRack';
export type ScultaIndustrialModelKey =
  | ScultaIndustrialWorkstationModelKey
  | 'hempStorageCrate';

export interface ScultaIndustrialWorkstationReference {
  tags: readonly string[];
  outputContainerId: string;
}

export const SCULTA_INDUSTRIAL_AUTHORED_BOUNDS_METRES: Readonly<Record<
  ScultaIndustrialModelKey,
  readonly [number, number, number]
>> = Object.freeze({
  hempSeedOilPress: [1.62, 2.595, 1.38],
  hempFiberDecorticator: [2.035, 2.17, 1.68],
  hempDryingRack: [2.42, 2.40, 0.495],
  hempStorageCrate: [0.93, 0.72, 0.8625],
});

/**
 * Uniform scales were measured against the authored GLB accessor bounds and
 * the shared machine/apron layout. Machine fronts are authored toward -Z;
 * the established worker approach apron is at +Z, hence a local 180° turn.
 */
export const SCULTA_INDUSTRIAL_VISUAL_PROFILES: Readonly<Record<
  ScultaIndustrialModelKey,
  { scale: number; yawOffsetRadians: number }
>> = Object.freeze({
  hempSeedOilPress: { scale: 0.42, yawOffsetRadians: Math.PI },
  hempFiberDecorticator: { scale: 0.37, yawOffsetRadians: Math.PI },
  hempDryingRack: { scale: 0.34, yawOffsetRadians: Math.PI },
  hempStorageCrate: { scale: 0.66, yawOffsetRadians: Math.PI },
});

export function resolveScultaWorkstationModelKey(
  tags: readonly string[],
): ScultaIndustrialWorkstationModelKey | null {
  if (tags.includes('hemp-seed-press')) return 'hempSeedOilPress';
  if (tags.includes('hemp-stalk-decortication') || tags.includes('hemp-stalk-breaking')) {
    return 'hempFiberDecorticator';
  }
  if (tags.includes('hemp-stalk-drying')) return 'hempDryingRack';
  return null;
}

/** Only existing output ContainerEntity IDs of supported hemp stations receive a crate. */
export function getScultaIndustryOutputContainerIds(
  workstations: readonly ScultaIndustrialWorkstationReference[],
): ReadonlySet<string> {
  const outputIds = new Set<string>();
  for (const workstation of workstations) {
    if (resolveScultaWorkstationModelKey(workstation.tags)) {
      outputIds.add(workstation.outputContainerId);
    }
  }
  return outputIds;
}

/**
 * Cargo markers are children of the uniformly scaled Sculta GLB root.
 * Compensate for that inherited scale so their effective dimensions remain
 * 19 × 18 × 20 cm in world space, just like the legacy cart markers.
 */
export function getScultaCourierCartCargoMarkerLocalScale(
  modelScale: number,
): [number, number, number] {
  if (!Number.isFinite(modelScale) || modelScale <= 0) {
    throw new RangeError('Sculta cart model scale must be finite and greater than zero');
  }
  return [
    SCULTA_COURIER_CART_CARGO_MARKER_SIZE_METRES[0] / modelScale,
    SCULTA_COURIER_CART_CARGO_MARKER_SIZE_METRES[1] / modelScale,
    SCULTA_COURIER_CART_CARGO_MARKER_SIZE_METRES[2] / modelScale,
  ];
}
