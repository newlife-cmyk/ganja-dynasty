import { roadPointToWorld } from './worldRegions';

export interface LimeIndustryBufferLayout {
  position: readonly [number, number];
  interactionPosition: readonly [number, number];
  halfWidth: number;
  halfDepth: number;
}
export interface LimeIndustryStationLayout {
  id: string;
  position: readonly [number, number];
  machineHalfWidth: number;
  machineHalfDepth: number;
  input: LimeIndustryBufferLayout;
  output: LimeIndustryBufferLayout;
}
function world(point: readonly [number, number]): readonly [number, number] {
  return roadPointToWorld('basse_rive', point);
}
function station(id: string, x: number, z: number): LimeIndustryStationLayout {
  return {
    id, position: world([x, z]), machineHalfWidth: .46, machineHalfDepth: .34,
    input: { position: world([x - .88, z + .18]), interactionPosition: world([x - .88, z + 1.02]), halfWidth: .22, halfDepth: .24 },
    output: { position: world([x + .88, z + .18]), interactionPosition: world([x + .88, z + 1.02]), halfWidth: .22, halfDepth: .24 },
  };
}

/** The lime works occupy the eastern quarry apron, separated from the hemp/paper loading lanes. */
export const PHYSICAL_LIME_INDUSTRY_LAYOUT = {
  quarryFace: { position: world([36.0, -20.5]), interactionPosition: world([34.7, -20.5]), halfWidth: .72, halfDepth: .52 },
  toolRack: { position: world([36.4, -22.4]), interactionPosition: world([35.45, -22.4]), halfWidth: .30, halfDepth: .24 },
  quarryOutput: { position: world([37.8, -23.8]), interactionPosition: world([36.85, -23.8]), halfWidth: .46, halfDepth: .35 },
  stations: [
    station('basse-rive-limestone-crusher', 29.5, -27.2),
    station('basse-rive-hydraulic-lime-kiln', 33.0, -27.2),
    station('basse-rive-lime-slaker', 36.5, -27.2),
    station('basse-rive-lime-grinder', 40.0, -27.2),
  ] as readonly LimeIndustryStationLayout[],
  maintenanceStores: { position: world([43.0, -24.7]), interactionPosition: world([42.0, -24.7]), halfWidth: .56, halfDepth: .40 },
  binderOutput: { position: world([41.8, -30.2]), interactionPosition: world([41.0, -30.2]), halfWidth: .42, halfDepth: .32 },
  fuelQuarantine: { position: world([33.0, -31.0]), interactionPosition: world([31.8, -31.0]), halfWidth: .48, halfDepth: .36 },
  fuelDryer: { position: world([36.2, -31.0]), interactionPosition: world([35.1, -31.0]), halfWidth: .62, halfDepth: .42 },
  fuelReject: { position: world([29.8, -31.0]), interactionPosition: world([28.7, -31.0]), halfWidth: .48, halfDepth: .36 },
} as const;

export const PHYSICAL_LIME_INDUSTRY_SOLID_OBSTACLES = [
  { id: 'basse-rive-limestone-quarry-face-solid', position: PHYSICAL_LIME_INDUSTRY_LAYOUT.quarryFace.position, halfWidth: .72, halfDepth: .52, halfHeight: .92, centerYOffset: .92 },
  { id: 'basse-rive-limestone-quarry-tools-solid', position: PHYSICAL_LIME_INDUSTRY_LAYOUT.toolRack.position, halfWidth: .30, halfDepth: .24, halfHeight: .50, centerYOffset: .50 },
  { id: 'basse-rive-limestone-quarry-output-solid', position: PHYSICAL_LIME_INDUSTRY_LAYOUT.quarryOutput.position, halfWidth: .46, halfDepth: .35, halfHeight: .35, centerYOffset: .35 },
  ...PHYSICAL_LIME_INDUSTRY_LAYOUT.stations.flatMap(entry => [
    { id: `${entry.id}-machine-solid`, position: entry.position, halfWidth: entry.machineHalfWidth, halfDepth: entry.machineHalfDepth, halfHeight: .46, centerYOffset: .46 },
    { id: `${entry.id}-input-solid`, position: entry.input.position, halfWidth: entry.input.halfWidth, halfDepth: entry.input.halfDepth, halfHeight: .20, centerYOffset: .20 },
    { id: `${entry.id}-output-solid`, position: entry.output.position, halfWidth: entry.output.halfWidth, halfDepth: entry.output.halfDepth, halfHeight: .20, centerYOffset: .20 },
  ]),
  { id: 'basse-rive-lime-maintenance-stores-solid', position: PHYSICAL_LIME_INDUSTRY_LAYOUT.maintenanceStores.position, halfWidth: .56, halfDepth: .40, halfHeight: .42, centerYOffset: .42 },
  { id: 'basse-rive-local-hydraulic-lime-binder-pallet-solid', position: PHYSICAL_LIME_INDUSTRY_LAYOUT.binderOutput.position, halfWidth: .42, halfDepth: .32, halfHeight: .34, centerYOffset: .34 },
  { id: 'basse-rive-lime-fuel-quarantine-solid', position: PHYSICAL_LIME_INDUSTRY_LAYOUT.fuelQuarantine.position, halfWidth: .48, halfDepth: .36, halfHeight: .38, centerYOffset: .38 },
  { id: 'basse-rive-lime-fuel-dryer-solid', position: PHYSICAL_LIME_INDUSTRY_LAYOUT.fuelDryer.position, halfWidth: .62, halfDepth: .42, halfHeight: .55, centerYOffset: .55 },
  { id: 'basse-rive-lime-fuel-reject-solid', position: PHYSICAL_LIME_INDUSTRY_LAYOUT.fuelReject.position, halfWidth: .48, halfDepth: .36, halfHeight: .38, centerYOffset: .38 },
] as const;
