import { PLAYER_ROOT_SPAWN_Y } from '../systems/assets/worldScaleConstants';

export type VillageDestination = 'basse_rive' | 'val_morne' | 'hautes_tiges';

export interface TravelArrival {
  position: [number, number, number];
  /** Camera yaw in radians; avatar initially faces opposite the camera. */
  cameraYaw: number;
}

/** Safe road-side arrival points, kept separate from render geometry. All values are metres. */
export const VILLAGE_ARRIVALS: Record<VillageDestination, TravelArrival> = {
  basse_rive: { position: [0, PLAYER_ROOT_SPAWN_Y, 2], cameraYaw: 0 },
  val_morne: { position: [-31, PLAYER_ROOT_SPAWN_Y, 12], cameraYaw: Math.PI },
  hautes_tiges: { position: [31, PLAYER_ROOT_SPAWN_Y, -15], cameraYaw: 0 },
};

export function getVillageArrival(destination: VillageDestination): TravelArrival {
  const arrival = VILLAGE_ARRIVALS[destination];
  return { position: [...arrival.position], cameraYaw: arrival.cameraYaw };
}
