import type { WorldVector3 } from './physicalWorldCore';

/** Shared authored canteen transform consumed by navigation, Rapier and the 3D projection. */
export const PHYSICAL_HOUSEHOLD_DINING_TABLE_ID = 'basse-rive-cooperative-dining-table';
export const PHYSICAL_HOUSEHOLD_DINING_TABLE_POSITION: WorldVector3 = { x: 6.45, y: -0.08, z: -12 };
export const PHYSICAL_HOUSEHOLD_DINING_TABLE_BOUNDS = Object.freeze({ halfWidth: 2.9, halfDepth: 0.48, halfHeight: 0.48, centerYOffset: 0.48 });
export const PHYSICAL_HOUSEHOLD_DINING_BENCHES = Object.freeze([
  { id: 'basse-rive-dining-bench-north', position: { x: 6.45, y: -0.08, z: -11 }, halfWidth: 2.7, halfDepth: 0.16, halfHeight: 0.28, centerYOffset: 0.28 },
  { id: 'basse-rive-dining-bench-south', position: { x: 6.45, y: -0.08, z: -13 }, halfWidth: 2.7, halfDepth: 0.16, halfHeight: 0.28, centerYOffset: 0.28 },
]);

/** Sixteen authored places let all fifteen Basse-Rive residents eat in one service. */
const SEAT_X = [4.0, 4.7, 5.4, 6.1, 6.8, 7.5, 8.2, 8.9] as const;
export const PHYSICAL_HOUSEHOLD_DINING_SEATS = Object.freeze([
  ...SEAT_X.map((x, index) => ({ id: `basse-rive-dining-seat-n-${index + 1}`, position: { x, y: -0.08, z: -10.25 } })),
  ...SEAT_X.map((x, index) => ({ id: `basse-rive-dining-seat-s-${index + 1}`, position: { x, y: -0.08, z: -13.75 } })),
]);
