import { describe, expect, it } from "vitest";
import { SCULTA_MODEL_ASSETS } from "../systems/assets/scultaModelManifest";

describe("Sculta model asset manifest", () => {
  it("exposes the starter kit with stable GLB URLs and visual profiles", () => {
    const assets = Object.values(SCULTA_MODEL_ASSETS);
    expect(assets).toHaveLength(5);
    expect(new Set(assets.map((asset) => asset.id)).size).toBe(5);
    expect(new Set(assets.map((asset) => asset.url)).size).toBe(5);
    expect(assets.every((asset) => asset.url.startsWith("/models/sculta/") && asset.url.endsWith(".glb"))).toBe(true);
    expect(assets.every((asset) => asset.visualProfileId.length > 0)).toBe(true);
    expect(assets.every((asset) => asset.gameplayAuthority === "visual-only")).toBe(true);
  });

  it("keeps the courier cart and two hemp-processing machines addressable by stable ids", () => {
    expect(SCULTA_MODEL_ASSETS.courierHandcart.id).toBe("courier-handcart");
    expect(SCULTA_MODEL_ASSETS.hempSeedOilPress.id).toBe("hemp-seed-oil-press");
    expect(SCULTA_MODEL_ASSETS.hempFiberDecorticator.id).toBe("hemp-fiber-decorticator");
  });
});
