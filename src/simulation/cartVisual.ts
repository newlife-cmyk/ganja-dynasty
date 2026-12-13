/**
 * Stable wheel/body dimensions for freight carts.
 *
 * The root origin is the road contact plane. Wheel groups are placed at the
 * two axles and each wheel spins around its lateral axle; the wheel centres
 * never orbit the cart root (the previous parent-group rotation made carts
 * appear to jump or fly).
 */
export const CART_VISUAL = Object.freeze({
  wheelRadius: 0.18,
  wheelWidth: 0.12,
  wheelTrack: 0.88,
  axleSpacing: 0.52,
  wheelCenterY: 0.19,
  bodyCenterY: 0.34,
  bodyHeight: 0.16,
  bodyWidth: 0.9,
  bodyLength: 0.62,
});

export interface CartWheelPlacement {
  id: string;
  side: -1 | 1;
  axle: -1 | 1;
  position: [number, number, number];
  /** Cylinder meshes are rotated so their axle is local X. */
  axleAxis: 'x';
}

export function createCartWheelLayout(): CartWheelPlacement[] {
  const placements: CartWheelPlacement[] = [];
  for (const side of [-1, 1] as const) {
    for (const axle of [-1, 1] as const) {
      placements.push({
        id: `${side < 0 ? 'left' : 'right'}-${axle < 0 ? 'rear' : 'front'}`,
        side,
        axle,
        position: [side * CART_VISUAL.wheelTrack / 2, CART_VISUAL.wheelCenterY, axle * CART_VISUAL.axleSpacing / 2],
        axleAxis: 'x',
      });
    }
  }
  return placements;
}

/** A cart root sits exactly on the common physical road/terrain plane. */
export function cartRootHeight(surfaceY: number): number {
  if (!Number.isFinite(surfaceY)) throw new RangeError('Cart surface height must be finite');
  return surfaceY;
}

/** Converts linear travel speed to wheel angular speed without moving the wheel pivot. */
export function cartWheelAngularSpeed(linearSpeed: number, radius: number = CART_VISUAL.wheelRadius): number {
  if (!Number.isFinite(linearSpeed) || !Number.isFinite(radius) || radius <= 0) {
    throw new RangeError('Cart speed and wheel radius must be finite; radius must be positive');
  }
  return linearSpeed / radius;
}

/** Runtime-safe speed input for animated wheels (invalid/negative speed means stopped). */
export function safeCartWheelAngularSpeed(linearSpeed: number, radius = CART_VISUAL.wheelRadius): number {
  if (!Number.isFinite(linearSpeed)) return 0;
  return cartWheelAngularSpeed(Math.max(0, linearSpeed), radius);
}
