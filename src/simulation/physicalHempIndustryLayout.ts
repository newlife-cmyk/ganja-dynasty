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

export const HEMP_PAPER_WATER_RESERVOIR_LAYOUT = {
  position: [4.8, -31.6] as const,
  interactionPosition: [4.05, -31.6] as const,
  halfWidth: .28,
  halfDepth: .28,
};

export const HEMP_SEED_PROCESSING_LAYOUT: readonly HempIndustryStationLayout[] = [
  // Keep the kitchen and market on the far east apron. This preserves the
  // established internal corridor between the oil press and protein mill.
  station('basse-rive-hemp-seed-kitchen', 7.0, -18.0),
  station('basse-rive-hemp-seed-cleaner', -2.4, -19.2),
  station('basse-rive-hemp-seed-dehuller', 0, -19.2),
  station('basse-rive-hemp-seed-oil-press', 2.4, -19.2),
  station('basse-rive-hemp-seed-butter-mill', -2.4, -22),
  station('basse-rive-hemp-seed-protein-mill', 0, -22),
  station('basse-rive-hemp-seed-hull-mill', 2.4, -22),
  // Stem preparation row: retting, drying, then decortication. Keep the southern
  // apron clear of the compost yard and its well-side maintenance access.
  station('basse-rive-hemp-stalk-retting', -2.4, -25.2),
  station('basse-rive-hemp-stalk-dryer', 0, -25.2),
  station('basse-rive-hemp-stalk-decorticator', 2.4, -25.2),
  // Secondary fibre line. This row stays west of the compost equipment rack and well.
  station('basse-rive-hemp-stalk-scutcher', -2.4, -28.5),
  station('basse-rive-hemp-stalk-hackler', 0, -28.5),
  // Downstream long-fibre line remains west of the compost yard, with clear loading aprons.
  station('basse-rive-hemp-yarn-spinner', 2.4, -28.5),
  station('basse-rive-hemp-cordage-twister', 2.4, -31.2),
  // Short-tow preparation and papermaking occupy a separate southern row.
  station('basse-rive-hemp-tow-carder', -2.4, -34.2),
  station('basse-rive-hemp-paper-pulp-vat', 0, -34.2),
  station('basse-rive-hemp-paper-former', 2.4, -34.2),
  // The compost yard sits south-east of the processing apron, outside the market and worker stations.
  station('basse-rive-organic-composter', 8.6, -26.4),
];

export function getHempSeedStationLayout(id: string): HempIndustryStationLayout | undefined {
  return HEMP_SEED_PROCESSING_LAYOUT.find(entry => entry.id === id);
}
