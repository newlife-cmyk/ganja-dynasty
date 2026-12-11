import { describe, expect, it } from 'vitest';
import { addInventoryItem, hasInventoryItem, inventoryCount, removeInventoryItem } from '../systems/inventory/inventory';

describe('inventaire déterministe et borné', () => {
  it('regroupe les objets d’un même identifiant sans créer de doublon', () => {
    const first = addInventoryItem([], 'fibre', 4);
    const next = addInventoryItem(first, 'fibre', 3);
    expect(next).toEqual([{ id: 'fibre', count: 7 }]);
  });

  it('répare les doublons hérités avant un ajout ou une suppression valide', () => {
    const duplicated = [{ id: 'fibre', count: 2 }, { id: 'fibre', count: 3 }];
    expect(inventoryCount(duplicated, 'fibre')).toBe(5);
    expect(addInventoryItem(duplicated, 'fibre', 1)).toEqual([{ id: 'fibre', count: 6 }]);
    expect(removeInventoryItem(duplicated, 'fibre', 4)).toEqual([{ id: 'fibre', count: 1 }]);
  });

  it('refuse une suppression partielle quand le stock est insuffisant', () => {
    const inventory = [{ id: 'pain', count: 2 }];
    expect(removeInventoryItem(inventory, 'pain', 3)).toBe(inventory);
    expect(inventoryCount(inventory, 'pain')).toBe(2);
  });

  it('retire exactement la quantité demandée et supprime une pile vide', () => {
    expect(removeInventoryItem([{ id: 'pain', count: 2 }], 'pain', 2)).toEqual([]);
    expect(hasInventoryItem([{ id: 'pain', count: 2 }], 'pain', 2)).toBe(true);
  });

  it('rejette les identifiants invalides et borne les piles', () => {
    expect(addInventoryItem([], '', 1)).toEqual([]);
    expect(addInventoryItem([], 'fibre', 0)).toEqual([]);
    expect(addInventoryItem([{ id: 'fibre', count: 9_998 }], 'fibre', 10)).toEqual([{ id: 'fibre', count: 9_999 }]);
  });
});
