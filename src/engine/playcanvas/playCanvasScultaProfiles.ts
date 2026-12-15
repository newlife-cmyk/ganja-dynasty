import { CART_VISUAL } from '../../simulation/cartVisual';

export const SCULTA_COURIER_CART_AUTHORED_WHEEL_RADIUS_METRES = 0.49;
export const SCULTA_COURIER_CART_HANDLE_YAW_OFFSET_RADIANS = Math.PI;
export const SCULTA_COURIER_CART_SLOT_CAPACITY = 16;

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
 * The scale is derived from the authored 0.49 m wheel radius and the existing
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
    1.15,
    (row - 1.5) * 0.36,
  ];
}
