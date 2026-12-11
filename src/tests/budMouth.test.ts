import { describe, expect, it } from 'vitest';
import {
  BUD_MOUTH_CENTER_Y,
  BUD_MOUTH_HEIGHT,
  BUD_MOUTH_WIDTH,
  createBudMouthApertureGeometry,
  createBudMouthRimGeometry,
  getBudMouthOpenInfluence,
  getBudMouthOpeningTransform,
  isBudMouthGeometryFinite,
} from '../entities/player/budMouth';

describe('bouche de Bud — animation sans morph targets GPU', () => {
  it('crée des géométries valides sans morph targets', () => {
    for (const geometry of [createBudMouthApertureGeometry(), createBudMouthRimGeometry()]) {
      expect(isBudMouthGeometryFinite(geometry)).toBe(true);
      expect(Object.keys(geometry.morphAttributes)).toHaveLength(0);
      expect(geometry.getAttribute('position').count).toBeGreaterThan(0);
      expect(geometry.getAttribute('normal').count).toBe(geometry.getAttribute('position').count);
      geometry.dispose();
    }
  });

  it('ouvre la bouche avec une transformation centrée et bornée', () => {
    const closed = getBudMouthOpeningTransform(0);
    const half = getBudMouthOpeningTransform(0.5);
    const opened = getBudMouthOpeningTransform(1);
    expect(closed.scaleY).toBe(1);
    expect(closed.offsetY).toBe(0);
    expect(half.scaleY).toBe(1.25);
    expect(opened.scaleY).toBe(1.5);
    expect(opened.offsetY).toBeCloseTo(BUD_MOUTH_CENTER_Y * -0.5);
    expect(BUD_MOUTH_HEIGHT).toBeGreaterThan(0);
    expect(BUD_MOUTH_WIDTH).toBeGreaterThan(0);
  });

  it('borne la commande d’ouverture et neutralise les valeurs invalides', () => {
    expect(getBudMouthOpenInfluence(0.12)).toBe(0);
    expect(getBudMouthOpenInfluence(0.22)).toBeCloseTo(0.5);
    expect(getBudMouthOpenInfluence(0.32)).toBe(1);
    expect(getBudMouthOpenInfluence(1)).toBe(1);
    expect(getBudMouthOpenInfluence(-1)).toBe(0);
    expect(getBudMouthOpenInfluence(Number.NaN)).toBe(0);
  });
});
