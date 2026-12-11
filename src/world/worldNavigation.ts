/** Pure world-space interaction gates. All coordinates use metres, Y-up, +Z south. */
export type WorkshopId = 'weaving' | 'rope' | 'bakery' | 'lime';

export interface WorldXZ {
  x: number;
  z: number;
}

export const WORLD_PORTALS = {
  greenhouseExit: { centerX: 0, minZ: 8.55, halfWidth: 1.85 },
  villageReturn: { centerX: 0, minZ: 10.1, halfWidth: 1.65 },
} as const;

export const WORKSHOP_APPROACHES: ReadonlyArray<{
  id: WorkshopId;
  x: number;
  z: number;
  radius: number;
}> = [
  { id: 'weaving', x: -15, z: -2.4, radius: 3.2 },
  { id: 'rope', x: 15, z: -2.4, radius: 3.2 },
  { id: 'bakery', x: -14, z: 15.3, radius: 3.0 },
  { id: 'lime', x: 15, z: 15.3, radius: 3.0 },
];

export function crossedPortal(position: WorldXZ, portal: typeof WORLD_PORTALS[keyof typeof WORLD_PORTALS]): boolean {
  return Number.isFinite(position.x)
    && Number.isFinite(position.z)
    && position.z >= portal.minZ
    && Math.abs(position.x - portal.centerX) <= portal.halfWidth;
}

export function workshopAt(position: WorldXZ): WorkshopId | null {
  if (!Number.isFinite(position.x) || !Number.isFinite(position.z)) return null;
  for (const approach of WORKSHOP_APPROACHES) {
    if (Math.hypot(position.x - approach.x, position.z - approach.z) <= approach.radius) {
      return approach.id;
    }
  }
  return null;
}

/** Safe reset positions for legacy/corrupt coordinates that strand the player outside the world. */
export function isSafeSavedPosition(zone: 'serre7' | 'zone_verte', position: [number, number, number]): boolean {
  const [x, y, z] = position;
  if (![x, y, z].every(Number.isFinite) || y < -1 || y > 8) return false;
  if (zone === 'serre7') return Math.abs(x) < 7.2 && z > -7.3 && z < 8.25;
  return Math.abs(x) < 58.5 && z > -48.5 && z < 48.5;
}
