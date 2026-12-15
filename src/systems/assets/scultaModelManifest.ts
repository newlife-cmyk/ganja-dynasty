/**
 * Generated-model URL contract for the PlayCanvas runtime.
 * Sculta assets are visual projections only; they never own gameplay entities.
 */
export const SCULTA_MODEL_ASSETS = {
  courierHandcart: {
    id: "courier-handcart",
    url: "/models/sculta/courier-handcart.glb",
    visualProfileId: "sculta-courier-handcart-v1",
    gameplayAuthority: "visual-only",
  },
  hempSeedOilPress: {
    id: "hemp-seed-oil-press",
    url: "/models/sculta/hemp-seed-oil-press.glb",
    visualProfileId: "sculta-hemp-seed-oil-press-v1",
    gameplayAuthority: "visual-only",
  },
  hempFiberDecorticator: {
    id: "hemp-fiber-decorticator",
    url: "/models/sculta/hemp-fiber-decorticator.glb",
    visualProfileId: "sculta-hemp-fiber-decorticator-v1",
    gameplayAuthority: "visual-only",
  },
  hempDryingRack: {
    id: "hemp-drying-rack",
    url: "/models/sculta/hemp-drying-rack.glb",
    visualProfileId: "sculta-hemp-drying-rack-v1",
    gameplayAuthority: "visual-only",
  },
  hempStorageCrate: {
    id: "hemp-storage-crate",
    url: "/models/sculta/hemp-storage-crate.glb",
    visualProfileId: "sculta-hemp-storage-crate-v1",
    gameplayAuthority: "visual-only",
  },
} as const;

export type ScultaModelAssetKey = keyof typeof SCULTA_MODEL_ASSETS;
export type ScultaModelAsset = (typeof SCULTA_MODEL_ASSETS)[ScultaModelAssetKey];
