import { describe, expect, it } from 'vitest';
import { executeWorkshopCraft } from '../systems/inventory/workshopCrafting';

describe('ateliers de Basse-Rive', () => {
  it('transforme la fibre en toile de façon atomique', () => {
    const before = { inventory: [{ id: 'fibre', count: 3 }], transactionReceipts: [] };
    const result = executeWorkshopCraft(before, { workshop: 'weaving', transactionId: 'weave-0001' });
    expect(result.success).toBe(true);
    expect(result.inventory).toEqual([{ id: 'toile', count: 1 }]);
    expect(result.transactionReceipts).toContain('weave-0001');
  });

  it('refuse une recette sans consommer partiellement les ingrédients', () => {
    const before = { inventory: [{ id: 'chenevotte', count: 2 }, { id: 'chaux', count: 1 }], transactionReceipts: [] };
    const result = executeWorkshopCraft(before, { workshop: 'lime', transactionId: 'lime-0001' });
    expect(result.success).toBe(false);
    expect(result.inventory).toEqual(before.inventory);
    expect(result.transactionReceipts).toEqual([]);
  });

  it('ignore le rejeu du même identifiant de transaction', () => {
    const before = { inventory: [{ id: 'farine', count: 4 }], transactionReceipts: [] };
    const command = { workshop: 'bakery' as const, transactionId: 'bread-0001' };
    const first = executeWorkshopCraft(before, command);
    const replay = executeWorkshopCraft(first, command);
    expect(first.success).toBe(true);
    expect(replay.success).toBe(true);
    expect(replay.duplicate).toBe(true);
    expect(replay.inventory).toEqual([{ id: 'farine', count: 2 }, { id: 'pain', count: 1 }]);
  });

  it('fabrique un bloc de chanvrelime avec les trois ingrédients requis', () => {
    const before = { inventory: [{ id: 'chenevotte', count: 2 }, { id: 'chaux', count: 1 }, { id: 'eau', count: 1 }], transactionReceipts: [] };
    const result = executeWorkshopCraft(before, { workshop: 'lime', transactionId: 'mortar-0001' });
    expect(result.success).toBe(true);
    expect(result.inventory).toEqual([{ id: 'bloc_chanvre', count: 1 }]);
  });
});
