import type { WorldVector3 } from './physicalWorldCore';

/** Shared authored canteen transform consumed by navigation, Rapier and the 3D projection. */
export const PHYSICAL_HOUSEHOLD_DINING_TABLE_ID = 'basse-rive-cooperative-dining-table';
export const PHYSICAL_HOUSEHOLD_DINING_TABLE_POSITION: WorldVector3 = { x: 6.45, y: -0.08, z: -12 };
export const PHYSICAL_HOUSEHOLD_DINING_TABLE_BOUNDS = Object.freeze({ halfWidth: 2.9, halfDepth: 0.48, halfHeight: 0.48, centerYOffset: 0.48 });
export const PHYSICAL_HOUSEHOLD_DINING_BENCHES = Object.freeze([
  { id: 'basse-rive-dining-bench-north', position: { x: 6.45, y: -0.08, z: -11 }, halfWidth: 2.7, halfDepth: 0.16, halfHeight: 0.28, centerYOffset: 0.28 },
  { id: 'basse-rive-dining-bench-south', position: { x: 6.45, y: -0.08, z: -13 }, halfWidth: 2.7, halfDepth: 0.16, halfHeight: 0.28, centerYOffset: 0.28 },
]);

export interface PhysicalHouseholdDiningSeat {
  id: string;
  side: 'north' | 'south';
  /** Local forward direction faces the shared table. */
  heading: number;
  /** Renderer-only offset from the safe A* approach point to the bench centre. */
  sittingForwardOffset: number;
  /** Table-local plate position used to place the real resident tray ContainerEntity. */
  plateOffset: { x: number; y: number; z: number };
  position: WorldVector3;
}

/** Sixteen authored places let all fifteen Basse-Rive residents eat in one service. */
const SEAT_X = [4.0, 4.7, 5.4, 6.1, 6.8, 7.5, 8.2, 8.9] as const;
export const PHYSICAL_HOUSEHOLD_DINING_SEATS: readonly PhysicalHouseholdDiningSeat[] = Object.freeze([
  ...SEAT_X.map((x, index) => ({
    id: `basse-rive-dining-seat-n-${index + 1}`,
    side: 'north' as const,
    heading: Math.PI,
    sittingForwardOffset: 0.75,
    plateOffset: { x: x - PHYSICAL_HOUSEHOLD_DINING_TABLE_POSITION.x, y: 0.99, z: 0.25 },
    position: { x, y: -0.08, z: -10.25 },
  })),
  ...SEAT_X.map((x, index) => ({
    id: `basse-rive-dining-seat-s-${index + 1}`,
    side: 'south' as const,
    heading: 0,
    sittingForwardOffset: 0.75,
    plateOffset: { x: x - PHYSICAL_HOUSEHOLD_DINING_TABLE_POSITION.x, y: 0.99, z: -0.25 },
    position: { x, y: -0.08, z: -13.75 },
  })),
]);

export function getPhysicalHouseholdDiningSeat(seatId: string): PhysicalHouseholdDiningSeat | undefined {
  return PHYSICAL_HOUSEHOLD_DINING_SEATS.find(seat => seat.id === seatId);
}

/** World-space bench centre reached by the avatar's visual seated offset. */
export function getPhysicalHouseholdDiningSeatedPosition(seat: PhysicalHouseholdDiningSeat): WorldVector3 {
  return {
    x: seat.position.x + Math.sin(seat.heading) * seat.sittingForwardOffset,
    y: seat.position.y,
    z: seat.position.z + Math.cos(seat.heading) * seat.sittingForwardOffset,
  };
}
