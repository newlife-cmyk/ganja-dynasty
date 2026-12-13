import { describe, expect, it } from 'vitest';
import { useGameStore } from '../core/store';
import { initialEconomy } from '../simulation/economy';
import { BACKUP_KEY, SAVE_KEY, TEMP_KEY, migrateSave, writeSaveRecoverably, type StoragePort } from '../systems/save/saveGame';
import { BUD_BACKPACK_ID, GREENHOUSE_CAPSULE_WORLD_ITEM_ID, SCRAP_WORLD_ITEM_ID } from '../simulation/physicalWorldFactory';
import { validatePhysicalWorldInvariants } from '../simulation/physicalWorldCore';
import type { SaveData } from '../core/types';

class MemoryStorage implements StoragePort {
  values = new Map<string, string>();
  failOnSetKey: string | null = null;
  getItem(key: string) { return this.values.get(key) ?? null; }
  setItem(key: string, value: string) {
    if (this.failOnSetKey === key) throw new Error(`Storage denied for ${key}`);
    this.values.set(key, value);
  }
  removeItem(key: string) { this.values.delete(key); }
}

const sampleSave = (): SaveData => {
  const player = { x: 1, y: 0.65, z: 2, stress: 12, satiety: 70, attributes: { densite: 1, aura: 1, vivacite: 1, empathie: 1, debrouillardise: 1 } };
  return {
    version: 9,
    worldUnitsPerMeter: 1,
    transactionReceipts: [],
    savedAt: '2026-12-06T00:00:00.000Z',
    zone: 'serre7',
    player,
    inventory: [],
    quests: { premiers_reperes: 'active' },
    reputation: { botanistes: 0, reseau: 0, collectif: 0, sanitaire: 0 },
    flags: {},
    currency: 8,
    economy: useGameStore.getState().economy,
    npcBonds: useGameStore.getState().npcBonds,
    conquest: useGameStore.getState().conquest,
  };
};

describe('sauvegarde v12 récupérable', () => {
  it('migre séquentiellement les sauvegardes v1 à v11 vers le contrat économique v12', () => {
    for (let version = 1; version <= 11; version += 1) {
      const migrated = migrateSave({
        version,
        player: { x: 0, y: 0.65, z: 0, stress: 9, attributes: { aura: 4 } },
        inventory: [{ id: 'fibre', count: 1 }],
      });
      expect(migrated?.version).toBe(14);
      expect(migrated?.worldUnitsPerMeter).toBe(1);
      expect(migrated?.transactionReceipts).toEqual([]);
      expect(migrated?.inventory).toEqual([{ id: 'fibre', count: 1 }]);
    }
  });

  it('ajoute les comptes monétaires aux sauvegardes v10 sans toucher aux stocks', () => {
    const world = initialEconomy().community as any;
    const bread = world.settlements.basse_rive.stock.pain;
    delete world.regionalTreasury;
    for (const settlement of Object.values(world.settlements) as any[]) delete settlement.treasury;
    for (const resident of world.residents) { delete resident.wallet; delete resident.unpaidWages; }
    const migrated = migrateSave({ version: 10, player: { x: 0, y: 0.65, z: 0 }, inventory: [], economy: { ...initialEconomy(), community: world } });
    expect(migrated?.version).toBe(14);
    expect(migrated?.economy?.community.settlements.basse_rive.stock.pain).toBe(bread);
    expect(migrated?.economy?.community.settlements.basse_rive.treasury).toBeGreaterThan(0);
    expect(migrated?.economy?.community.regionalTreasury).toBe(250000);
  });

  it('préserve les reçus de transaction lors de la migration v7 vers v8', () => {
    const migrated = migrateSave({
      version: 7, worldUnitsPerMeter: 1,
      player: { x: 0, y: 0.65, z: 0 }, inventory: [],
      transactionReceipts: ['purchase-bread-0001', 'purchase-bread-0001', 'x'],
    });
    expect(migrated?.transactionReceipts).toEqual(['purchase-bread-0001']);
  });

  it('rejette les sauvegardes futures et les coordonnées invalides', () => {
    expect(migrateSave({ version: 99, player: { x: 0, y: 0, z: 0 }, inventory: [] })).toBeNull();
    expect(migrateSave({ version: 11, player: { x: Infinity, y: 0, z: 0 }, inventory: [] })).toBeNull();
  });

  it('regroupe et borne les entrées d’inventaire lors de la migration', () => {
    const migrated = migrateSave({
      version: 9,
      player: { x: 0, y: 0.65, z: 0 },
      inventory: [{ id: 'fibre', count: 4 }, { id: 'fibre', count: 5 }, { id: 'bad', count: -1 }],
    });
    expect(migrated?.inventory).toEqual([{ id: 'fibre', count: 9 }]);
  });


  it('migre v13 vers v14 en ajoutant une file vide sans toucher aux stocks ni aux tâches en cours', () => {
    const economy = initialEconomy();
    economy.community.residents.find(resident => resident.id === 'yuna')!.workTask = null;
    const bread = economy.community.settlements.basse_rive.stock.pain;
    const migrated = migrateSave({
      version: 13,
      savedAt: '2026-12-09T00:00:00.000Z',
      player: { x: 0, y: 0.65, z: 0, stress: 12, attributes: { densite: 1, aura: 1, vivacite: 1, empathie: 1, debrouillardise: 1 } },
      zone: 'serre7', inventory: [], quests: {}, reputation: {}, flags: {}, currency: 8,
      economy,
    });
    expect(migrated?.version).toBe(14);
    expect(migrated?.economy?.community.workshopOrders).toEqual([]);
    expect(migrated?.economy?.community.nextWorkshopOrderId).toBe(1);
    expect(migrated?.economy?.community.settlements.basse_rive.stock.pain).toBe(bread);
  });

  it('conserve une copie de secours valide avant le remplacement de la sauvegarde', () => {
    const storage = new MemoryStorage();
    const previous = JSON.stringify(sampleSave());
    storage.setItem(SAVE_KEY, previous);
    writeSaveRecoverably(storage, sampleSave());
    expect(storage.getItem(BACKUP_KEY)).toBe(previous);
    expect(storage.getItem(SAVE_KEY)).not.toBeNull();
    expect(storage.getItem(TEMP_KEY)).toBeNull();
  });

  it('restaure la sauvegarde principale si le commit échoue', () => {
    const storage = new MemoryStorage();
    const previous = JSON.stringify(sampleSave());
    storage.setItem(SAVE_KEY, previous);
    storage.failOnSetKey = SAVE_KEY;
    expect(() => writeSaveRecoverably(storage, sampleSave())).toThrow();
    expect(storage.getItem(SAVE_KEY)).toBe(previous);
  });

  it('supprime le temporaire si le premier commit échoue sans sauvegarde précédente', () => {
    const storage = new MemoryStorage();
    storage.failOnSetKey = SAVE_KEY;
    expect(() => writeSaveRecoverably(storage, sampleSave())).toThrow();
    expect(storage.getItem(SAVE_KEY)).toBeNull();
    expect(storage.getItem(TEMP_KEY)).toBeNull();
  });
  it('crée le registre logistique v12 sans dupliquer les stocks communaux v11', () => {
    const economy = { ...useGameStore.getState().economy } as any;
    const bread = economy.community.settlements.basse_rive.stock.pain;
    delete economy.logistics;
    const migrated = migrateSave({
      version: 11,
      player: { x: 0, y: 0.65, z: 0 },
      inventory: [],
      economy,
    });
    expect(migrated?.version).toBe(14);
    expect(migrated?.economy?.community.settlements.basse_rive.stock.pain).toBe(bread);
    expect(migrated?.economy?.logistics.locations['basse_rive-warehouse']).toMatchObject({
      village: 'basse_rive', kind: 'warehouse', capacity: 500, stock: {},
    });
  });



  it('migrates version-14 inventory items into one authoritative physical backpack', () => {
    const migrated = migrateSave({
      version: 14,
      zone: 'zone_verte',
      player: { x: 1.5, y: 0.65, z: 2, stress: 10, attributes: {} },
      inventory: [
        { id: 'ferraille', count: 2 },
        { id: 'capsule_graines', count: 1 },
        { id: 'kit_reparation', count: 1 },
        { id: 'fibre', count: 3 },
      ],
      flags: { district_scrap_collected: true, capsule_collected: true },
      quests: { district_relay: 'active' },
    });
    expect(migrated).not.toBeNull();
    expect(migrated?.inventory).toEqual([{ id: 'fibre', count: 3 }]);
    expect(migrated?.physicalWorld?.containers[BUD_BACKPACK_ID].itemIds).toHaveLength(3);
    expect(migrated?.physicalWorld?.items[SCRAP_WORLD_ITEM_ID]).toBeUndefined();
    expect(migrated?.physicalWorld && validatePhysicalWorldInvariants(migrated.physicalWorld)).toEqual([]);
  });

  it('adds physical world nodes when migrating a version-14 save that has not collected them', () => {
    const migrated = migrateSave({
      version: 14,
      zone: 'serre7',
      player: { x: 0, y: 0.65, z: 5.2, stress: 10, attributes: {} },
      inventory: [],
      flags: {},
    });
    expect(migrated?.physicalWorld?.items[SCRAP_WORLD_ITEM_ID]?.location.kind).toBe('world');
    expect(migrated?.physicalWorld?.items[GREENHOUSE_CAPSULE_WORLD_ITEM_ID]?.location.kind).toBe('world');
    expect(migrated?.version).toBe(14);
  });

  it('migre la satiété et synchronise la bourse physique avec la monnaie historique', () => {
    const migrated = migrateSave({
      version: 14,
      player: { x: 0, y: 0.65, z: 0, stress: 10, satiety: 42, attributes: {} },
      inventory: [], flags: {}, currency: 17,
    });
    expect(migrated?.player.satiety).toBe(42);
    expect(migrated?.physicalWorld?.commerce?.walletsMinorUnits.bud).toBe(1700);
    expect(migrated?.currency).toBe(17);
  });

  it('ajoute une satiété sûre aux anciennes sauvegardes sans ce champ', () => {
    const migrated = migrateSave({ version: 14, player: { x: 0, y: 0.65, z: 0, stress: 10, attributes: {} }, inventory: [], flags: {} });
    expect(migrated?.player.satiety).toBe(70);
  });

  it('migre les stacks partiels sans dupliquer le reliquat du node dans le monde', () => {
    const migrated = migrateSave({
      version: 14,
      player: { x: 0, y: 0.65, z: 5.2, stress: 10, attributes: {} },
      inventory: [{ id: 'ferraille', count: 1 }, { id: 'capsule_graines', count: 1 }],
      flags: {},
    });
    expect(migrated?.inventory).toEqual([]);
    const physical = migrated?.physicalWorld;
    expect(physical?.items[SCRAP_WORLD_ITEM_ID]?.quantity).toBe(1);
    expect(physical?.items[GREENHOUSE_CAPSULE_WORLD_ITEM_ID]?.quantity).toBe(1);
    expect(migrated?.flags.district_scrap_collected).not.toBe(true);
    expect(migrated?.flags.capsule_collected).not.toBe(true);
    expect(migrated?.quests.premiers_reperes).toBe('active');
  });

  it('reconnaît les anciennes collectes complètes depuis les piles legacy et valide l’objectif', () => {
    const migrated = migrateSave({
      version: 14,
      player: { x: 0, y: 0.65, z: 5.2, stress: 10, attributes: {} },
      inventory: [{ id: 'ferraille', count: 2 }, { id: 'capsule_graines', count: 2 }],
      flags: {},
    });
    expect(migrated?.physicalWorld?.items[SCRAP_WORLD_ITEM_ID]).toBeUndefined();
    expect(migrated?.physicalWorld?.items[GREENHOUSE_CAPSULE_WORLD_ITEM_ID]).toBeUndefined();
    expect(migrated?.flags.district_scrap_collected).toBe(true);
    expect(migrated?.flags.capsule_collected).toBe(true);
    expect(migrated?.quests.premiers_reperes).toBe('complete');
  });

  it('rejects corrupted physical snapshots instead of loading duplicated or orphaned items', () => {
    const base = migrateSave({
      version: 14, player: { x: 0, y: 0.65, z: 0 }, inventory: [], flags: {},
    });
    expect(base?.physicalWorld).toBeDefined();
    const corrupted = JSON.parse(JSON.stringify(base));
    corrupted.physicalWorld.containers[BUD_BACKPACK_ID].itemIds.push('ghost-item');
    expect(migrateSave(corrupted)).toBeNull();
  });
});
