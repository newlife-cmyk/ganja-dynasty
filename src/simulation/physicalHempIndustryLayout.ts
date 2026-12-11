/** Shared machine + loading-apron layout for navmesh, Rapier and visual props. Basse-Rive uses world/local coordinates 1:1. */
export interface HempIndustryBufferLayout {
  position: readonly [number, number];
  interactionPosition: readonly [number, number];
  halfWidth: number;
  halfDepth: number;
}
export interface HempIndustryStationLayout {
  id: string;
  position: readonly [number, number];
  machineHalfWidth: number;
  machineHalfDepth: number;
  input: HempIndustryBufferLayout;
  output: HempIndustryBufferLayout;
}

function station(id: string, x: number, z: number): HempIndustryStationLayout {
  return {
    id, position: [x, z], machineHalfWidth: .42, machineHalfDepth: .32,
    input: { position: [x - .9, z + .2], interactionPosition: [x - .9, z + .85], halfWidth: .2, halfDepth: .22 },
    output: { position: [x + .9, z + .2], interactionPosition: [x + .9, z + .85], halfWidth: .2, halfDepth: .22 },
  };
}

export const HEMP_SEED_PROCESSING_LAYOUT: readonly HempIndustryStationLayout[] = [
  station('basse-rive-hemp-seed-cleaner', -2.4, -19.2),
  station('basse-rive-hemp-seed-dehuller', 0, -19.2),
  station('basse-rive-hemp-seed-oil-press', 2.4, -19.2),
  station('basse-rive-hemp-seed-butter-mill', -2.4, -22),
  station('basse-rive-hemp-seed-protein-mill', 0, -22),
  station('basse-rive-hemp-seed-hull-mill', 2.4, -22),
];

export function getHempSeedStationLayout(id: string): HempIndustryStationLayout | undefined {
  return HEMP_SEED_PROCESSING_LAYOUT.find(entry => entry.id === id);
}
