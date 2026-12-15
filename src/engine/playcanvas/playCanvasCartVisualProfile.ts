import { SCULTA_MODEL_ASSETS } from '../../systems/assets/scultaModelManifest';

export type PlayCanvasCartVisualProfile = {
  id: string;
  modelScale: number;
  rootVerticalOffset: number;
  cargoScale: number;
  cargoBaseHeight: number;
  cargoLayerSpacing: number;
  cargoColumnSpacing: number;
  cargoRowSpacing: number;
  cargoBoxScale: readonly [number, number, number];
};

/**
 * Renderer-only placement metadata. These profiles must never be used to
 * derive a ContainerEntity, ItemEntity, capacity, collision rule or route.
 *
 * The Sculta handcart is authored in metres, with its GLB pivot on the ground
 * between the wheel contacts and its game-facing axis along -Z. Cargo is
 * projected onto the measured deck height instead of being placed below it.
 */
export const PLAYCANVAS_CART_VISUAL_PROFILES = {
  sculta: {
    id: SCULTA_MODEL_ASSETS.courierHandcart.visualProfileId,
    modelScale: 0.82,
    rootVerticalOffset: 0,
    cargoScale: 0.82,
    cargoBaseHeight: 1.16,
    cargoLayerSpacing: 0.22,
    cargoColumnSpacing: 0.24,
    cargoRowSpacing: 0.52,
    cargoBoxScale: [0.19, 0.18, 0.20],
  },
  legacy: {
    id: 'model-medieval-cart-prototype',
    modelScale: 0.82,
    rootVerticalOffset: 0.10,
    cargoScale: 1,
    cargoBaseHeight: 0.58,
    cargoLayerSpacing: 0.16,
    cargoColumnSpacing: 0.19,
    cargoRowSpacing: 0.22,
    cargoBoxScale: [0.19, 0.18, 0.20],
  },
} as const satisfies Record<'sculta' | 'legacy', PlayCanvasCartVisualProfile>;

export function getPlayCanvasCartCargoVisual(
  index: number,
  profile: PlayCanvasCartVisualProfile,
): { position: [number, number, number]; scale: [number, number, number] } {
  if (!Number.isSafeInteger(index) || index < 0 || index >= 16) {
    throw new RangeError('Un index de cargo PlayCanvas doit correspondre à un des 16 emplacements de charrette.');
  }

  // Physical carts expose exactly 16 slots: 8 per deck layer, 4 columns × 2 rows.
  const slot = index % 8;
  const layer = Math.floor(index / 8);
  const column = slot % 4;
  const row = Math.floor(slot / 4);

  return {
    position: [
      (column - 1.5) * profile.cargoColumnSpacing,
      profile.cargoBaseHeight + layer * profile.cargoLayerSpacing,
      (row - 0.5) * profile.cargoRowSpacing,
    ],
    scale: [...profile.cargoBoxScale],
  };
}
