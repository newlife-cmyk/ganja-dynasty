/**
 * Proportions de la veste de Bud. Les dimensions sont dans le repère local
 * du torse, avant l'échelle globale du personnage.
 */
export const BUD_HOODIE_CHEST = {
  torsoRadiusX: 0.19 * 1.14,
  torsoRadiusZ: 0.19 * 0.94,
  torsoCenterY: 0.405,
  pocketHalfWidth: 0.105,
  pocketTopY: 0.047,
  pocketBottomY: -0.052,
  pocketSurfaceOffset: 0.0045,
  seamSurfaceOffset: 0.007,
  // Upper sleeve and shoulder pivots share one geometric axis. The sleeve
  // is deliberately embedded into the chest so the seam stays closed while
  // the arm swings and the torso breathes.
  upperSleeveRadius: 0.052,
  upperSleeveLength: 0.125,
  upperSleeveScale: [1, 1, 1] as const,
  shoulderPivotX: 0.195,
  shoulderPivotY: 0.53,
  upperSleeveCenterX: 0.008,
  upperSleeveCenterY: -0.095,
  upperSleeveLean: 0.14,
  forearmCenterY: -0.025,
  forearmScale: [0.74, 0.66, 0.74] as const,
} as const;

/** Surface avant de la capsule elliptique du torse, au niveau de la poche. */
export function hoodieChestSurfaceZ(localX: number, offset = 0): number {
  const { torsoRadiusX, torsoRadiusZ } = BUD_HOODIE_CHEST;
  if (!Number.isFinite(localX) || !Number.isFinite(offset)) return 0;
  const normalizedX = Math.max(-0.999, Math.min(0.999, localX / torsoRadiusX));
  return torsoRadiusZ * Math.sqrt(1 - normalizedX * normalizedX) + offset;
}

/** Points du passepoil supérieur, déjà plaqués sur la poitrine arrondie. */
export function getHoodiePocketSeamPoints(): Array<[number, number, number]> {
  const { pocketHalfWidth, seamSurfaceOffset } = BUD_HOODIE_CHEST;
  const half = pocketHalfWidth * 0.82;
  const points: Array<[number, number]> = [
    [-half, 0.036],
    [-half * 0.62, 0.019],
    [-half * 0.28, 0.013],
    [0, 0.012],
    [half * 0.28, 0.013],
    [half * 0.62, 0.019],
    [half, 0.036],
  ];
  return points.map(([x, y]) => [x, y, hoodieChestSurfaceZ(x, seamSurfaceOffset)]);
}

export function getHoodiePocketBounds() {
  const { pocketHalfWidth, pocketTopY, pocketBottomY } = BUD_HOODIE_CHEST;
  return {
    minX: -pocketHalfWidth,
    maxX: pocketHalfWidth,
    minY: pocketBottomY,
    maxY: pocketTopY,
    width: pocketHalfWidth * 2,
    height: pocketTopY - pocketBottomY,
  };
}

/** Physical envelope of one upper sleeve in metres (before global Bud scale). */
export function getUpperSleeveDimensions() {
  const { upperSleeveRadius, upperSleeveLength, upperSleeveScale } = BUD_HOODIE_CHEST;
  return {
    diameter: upperSleeveRadius * 2 * Math.max(upperSleeveScale[0], upperSleeveScale[2]),
    totalLength: (upperSleeveLength + upperSleeveRadius * 2) * upperSleeveScale[1],
  };
}


/**
 * Elbow pivot at the lower end of the upper-sleeve capsule centreline.
 * Keeping this derived from the sleeve dimensions prevents a visible gap
 * when the shoulder rotates.
 */
export function getUpperArmElbowPivot(side: -1 | 1) {
  const halfAxis = (BUD_HOODIE_CHEST.upperSleeveLength / 2 + BUD_HOODIE_CHEST.upperSleeveRadius)
    * BUD_HOODIE_CHEST.upperSleeveScale[1];
  const angle = side * BUD_HOODIE_CHEST.upperSleeveLean;
  return {
    x: side * BUD_HOODIE_CHEST.upperSleeveCenterX + Math.sin(angle) * halfAxis,
    y: BUD_HOODIE_CHEST.upperSleeveCenterY - Math.cos(angle) * halfAxis,
  };
}

/** Positive when the inner edge of the sleeve is buried inside the chest. */
export function getShoulderEmbedDepth(): number {
  const { torsoRadiusX, shoulderPivotX, upperSleeveCenterX, upperSleeveRadius } = BUD_HOODIE_CHEST;
  return torsoRadiusX - (shoulderPivotX + upperSleeveCenterX - upperSleeveRadius);
}

/** Conservative motion envelope; values are radians. */
export const BUD_ARM_MOTION = {
  shoulderSwing: 0.30,
  elbowRest: 0.045,
  elbowFlex: 0.16,
} as const;
