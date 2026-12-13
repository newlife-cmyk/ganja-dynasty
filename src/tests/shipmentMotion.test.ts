import { describe, expect, it } from 'vitest';
import type { Shipment } from '../simulation/villages';
import { createShipmentMotionState, sampleShipmentVisualProgress } from '../simulation/shipmentMotion';

function shipment(overrides: Partial<Shipment> = {}): Shipment {
  return {
    id: 12, from: 'val_morne', to: 'basse_rive', good: 'tige_chanvre', amount: 4,
    progress: 0, duration: 8, returning: false,
    roadEdgeIds: ['br-west-val-morne'], roadDirections: [true], roadDistance: 56,
    ...overrides,
  };
}

describe('visualisation continue des convois', () => {
  it('initialise à la progression économique sans décalage', () => {
    const state = createShipmentMotionState();
    expect(sampleShipmentVisualProgress(state, shipment({ progress: 3 }), 20)).toBeCloseTo(3 / 8, 8);
  });

  it('interpole une heure économique sur cinq secondes réelles sans muter le colis', () => {
    const state = createShipmentMotionState();
    const first = shipment();
    expect(sampleShipmentVisualProgress(state, first, 0)).toBe(0);
    expect(sampleShipmentVisualProgress(state, first, 4.9)).toBe(0);
    const nextHour = { ...first, progress: 1 };
    expect(sampleShipmentVisualProgress(state, nextHour, 5)).toBe(0);
    expect(sampleShipmentVisualProgress(state, nextHour, 7.5)).toBeCloseTo(0.5 / 8, 8);
    expect(sampleShipmentVisualProgress(state, nextHour, 10)).toBeCloseTo(1 / 8, 8);
    expect(nextHour.progress).toBe(1);
  });

  it('reprend au point visuel courant lorsque le timer arrive entre deux frames', () => {
    const state = createShipmentMotionState();
    const first = shipment();
    sampleShipmentVisualProgress(state, first, 0);
    sampleShipmentVisualProgress(state, { ...first, progress: 1 }, 5);
    const before = sampleShipmentVisualProgress(state, { ...first, progress: 1 }, 9.9);
    const after = sampleShipmentVisualProgress(state, { ...first, progress: 2 }, 9.9);
    expect(after).toBeCloseTo(before, 10);
    expect(sampleShipmentVisualProgress(state, { ...first, progress: 2 }, 12.45)).toBeCloseTo(1.5002 / 8, 8);
  });

  it('recale la route de retour vide sans repasser sur le corridor aller', () => {
    const state = createShipmentMotionState();
    sampleShipmentVisualProgress(state, shipment({ progress: 5 }), 25);
    const returning = shipment({ progress: 0, returning: true, roadEdgeIds: ['br-east-hautes-tiges'], roadDirections: [false] });
    expect(sampleShipmentVisualProgress(state, returning, 25.1)).toBe(0);
    expect(sampleShipmentVisualProgress(state, returning, 27.5)).toBe(0);
    expect(sampleShipmentVisualProgress(state, { ...returning, progress: 1 }, 30)).toBe(0);
    expect(sampleShipmentVisualProgress(state, { ...returning, progress: 1 }, 32.5)).toBeCloseTo(0.5 / 8, 8);
  });

  it('borne les valeurs invalides et saute proprement les ticks manqués', () => {
    const state = createShipmentMotionState();
    expect(sampleShipmentVisualProgress(state, shipment({ progress: 99 }), Number.NaN)).toBe(1);
    expect(sampleShipmentVisualProgress(state, shipment({ progress: -4 }), 2)).toBe(0);
    expect(sampleShipmentVisualProgress(state, shipment({ duration: 0 }), 4)).toBe(0);
    const missed = createShipmentMotionState();
    sampleShipmentVisualProgress(missed, shipment(), 0);
    expect(sampleShipmentVisualProgress(missed, shipment({ progress: 3 }), 15)).toBeCloseTo(3 / 8, 8);
  });
});
