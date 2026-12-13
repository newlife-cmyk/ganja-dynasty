import { describe, expect, it } from 'vitest';
import { createLegacyMaterialLot, transformMaterialLots, validateLotMassBalance, calculateLotMassBalance } from '../simulation/materialLots';
import type { MaterialLot } from '../simulation/materialLots';

const input: MaterialLot = {
  id: 'harvest:001', material: 'tige_chanvre', quantity: 10,
  dryMassGrams: 8000, waterMassGrams: 2000, createdDay: 12,
  origin: 'harvest', provenance: { village: 'basse_rive' }, parentLotIds: [],
};

describe('material lot provenance primitives', () => {
  it('creates legacy lots without inventing provenance', () => {
    const lot = createLegacyMaterialLot({ id: 'legacy:001', material: 'tige_chanvre', quantity: 4, createdDay: 2 });
    expect(lot.origin).toBe('legacy-migration');
    expect(lot.provenance).toEqual({});
    expect(lot.dryMassGrams).toBe(0);
  });

  it('creates traceable children and conserves dry matter and water', () => {
    const children = transformMaterialLots({
      id: 'hemp-breaking:001', day: 13, inputs: [input],
      outputs: [
        { id: 'fibre:001', material: 'fibre', quantity: 3, dryMassGrams: 3000, waterMassGrams: 500, createdDay: 13, provenance: {} },
        { id: 'shiv:001', material: 'chenevotte', quantity: 4, dryMassGrams: 4500, waterMassGrams: 300, createdDay: 13, provenance: {} },
        { id: 'dust:001', material: 'poussiere_chanvre', quantity: 1, dryMassGrams: 500, waterMassGrams: 100, createdDay: 13, provenance: {} },
      ], documentedDryLossGrams: 0, documentedWaterLossGrams: 1100,
    });
    expect(children).toHaveLength(3);
    expect(children.every(lot => lot.parentLotIds.includes(input.id))).toBe(true);
    expect(children.every(lot => lot.transformationId === 'hemp-breaking:001')).toBe(true);
    expect(validateLotMassBalance(calculateLotMassBalance([input], children, 0, 1100))).toEqual([]);
  });

  it('rejects unbalanced transformations instead of silently losing material', () => {
    expect(() => transformMaterialLots({
      id: 'hemp-breaking:bad', day: 13, inputs: [input],
      outputs: [{ id: 'fibre:bad', material: 'fibre', quantity: 3, dryMassGrams: 7999, waterMassGrams: 900, createdDay: 13, provenance: {} }],
      documentedDryLossGrams: 0, documentedWaterLossGrams: 1100,
    })).toThrow(/Unbalanced transformation/);
  });
});
