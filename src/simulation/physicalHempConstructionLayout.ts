import { roadPointToWorld } from './worldRegions';

export interface HempConstructionBufferLayout {
  position: readonly [number, number];
  interactionPosition: readonly [number, number];
  halfWidth: number;
  halfDepth: number;
}
export interface HempConstructionStationLayout {
  id: string;
  position: readonly [number, number];
  machineHalfWidth: number;
  machineHalfDepth: number;
  input: HempConstructionBufferLayout;
  output: HempConstructionBufferLayout;
}

function world(point: readonly [number, number]): readonly [number, number] {
  return roadPointToWorld('basse_rive', point);
}

function station(id: string, x: number): HempConstructionStationLayout {
  const z = -28.2;
  return {
    id, position: world([x, z]), machineHalfWidth: .48, machineHalfDepth: .36,
    input: {
      position: world([x - .9, z + .15]), interactionPosition: world([x - .9, z + 1.05]),
      halfWidth: .22, halfDepth: .24,
    },
    output: {
      position: world([x + .9, z + .15]), interactionPosition: world([x + .9, z + 1.05]),
      halfWidth: .22, halfDepth: .24,
    },
  };
}

/** The hemp-lime production apron is kept beside the Basse-Rive hemp line so the existing local A* dispatcher can serve its field inputs. */
export const HEMP_LIME_CONSTRUCTION_LAYOUT = {
  stations: [
    station('basse-rive-hemp-hurd-cleaner', 13.0),
    station('basse-rive-hemp-lime-mixer', 16.0),
    station('basse-rive-hemp-lime-press', 19.0),
    station('basse-rive-hemp-lime-curing', 22.0),
  ] as readonly HempConstructionStationLayout[],
  waterReservoir: {
    position: world([12.0, -30.5]), interactionPosition: world([12.8, -30.5]), halfWidth: .34, halfDepth: .34,
  },
  binderPallet: {
    position: world([23.0, -30.5]), interactionPosition: world([23.0, -29.6]), halfWidth: .42, halfDepth: .32,
  },
  siteStaging: {
    position: world([26.0, -38.5]), interactionPosition: world([26.0, -37.5]), halfWidth: .58, halfDepth: .42,
  },
  /** A reserved, walk-around footprint for one 4×2 prefabricated hemp-lime partition. */
  sampleWall: {
    position: world([28.0, -38.5]),
    accessPosition: world([28.0, -37.35]),
    blockWidth: .20,
    blockHeight: .15,
    blockDepth: .10,
    columns: 4,
    courses: 2,
    accessHalfWidth: .58,
    accessHalfDepth: .34,
  },
} as const;

export const HEMP_LIME_CONSTRUCTION_SOLID_OBSTACLES = [
  ...HEMP_LIME_CONSTRUCTION_LAYOUT.stations.flatMap(stationLayout => [
    { id: `${stationLayout.id}-machine-solid`, position: stationLayout.position, halfWidth: stationLayout.machineHalfWidth, halfDepth: stationLayout.machineHalfDepth, halfHeight: .46, centerYOffset: .46 },
    { id: `${stationLayout.id}-input-solid`, position: stationLayout.input.position, halfWidth: stationLayout.input.halfWidth, halfDepth: stationLayout.input.halfDepth, halfHeight: .20, centerYOffset: .20 },
    { id: `${stationLayout.id}-output-solid`, position: stationLayout.output.position, halfWidth: stationLayout.output.halfWidth, halfDepth: stationLayout.output.halfDepth, halfHeight: .20, centerYOffset: .20 },
  ]),
  { id: 'basse-rive-hemp-lime-water-reservoir-solid', position: HEMP_LIME_CONSTRUCTION_LAYOUT.waterReservoir.position, halfWidth: HEMP_LIME_CONSTRUCTION_LAYOUT.waterReservoir.halfWidth, halfDepth: HEMP_LIME_CONSTRUCTION_LAYOUT.waterReservoir.halfDepth, halfHeight: .42, centerYOffset: .42 },
  { id: 'basse-rive-hemp-lime-binder-pallet-solid', position: HEMP_LIME_CONSTRUCTION_LAYOUT.binderPallet.position, halfWidth: HEMP_LIME_CONSTRUCTION_LAYOUT.binderPallet.halfWidth, halfDepth: HEMP_LIME_CONSTRUCTION_LAYOUT.binderPallet.halfDepth, halfHeight: .34, centerYOffset: .34 },
  { id: 'basse-rive-hemp-lime-site-staging-solid', position: HEMP_LIME_CONSTRUCTION_LAYOUT.siteStaging.position, halfWidth: HEMP_LIME_CONSTRUCTION_LAYOUT.siteStaging.halfWidth, halfDepth: HEMP_LIME_CONSTRUCTION_LAYOUT.siteStaging.halfDepth, halfHeight: .36, centerYOffset: .36 },
  // The full wall footprint is reserved for navigation from the planned state;
  // residents route around it even while the sockets are still empty.
  { id: 'basse-rive-hemp-lime-wall-site-solid', position: HEMP_LIME_CONSTRUCTION_LAYOUT.sampleWall.position, halfWidth: .42, halfDepth: .065, halfHeight: .30, centerYOffset: .30 },
] as const;
