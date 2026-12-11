import { beforeEach, describe, expect, it } from 'vitest';
import { useGameStore } from '../core/store';
import { initialEconomy } from '../simulation/economy';
import { createBasseRivePhysicalWorld, BUD_BACKPACK_ID, REPAIR_RELAY_SOCKET_ID } from '../simulation/physicalWorldFactory';
import { validatePhysicalWorldInvariants } from '../simulation/physicalWorldCore';

const freshPhysicalWorld = () => createBasseRivePhysicalWorld().state;
const itemCount = (definitionId: string) => {
  const state = useGameStore.getState().physicalWorld;
  const bag = state.containers[BUD_BACKPACK_ID];
  return (bag?.itemIds ?? []).reduce((total, id) => total + (state.items[id]?.definitionId === definitionId ? state.items[id].quantity : 0), 0);
};

describe('interactions du monde atomiques et idempotentes', () => {
  beforeEach(() => {
    const current = useGameStore.getState();
    useGameStore.setState({
      inventory: [],
      physicalWorld: freshPhysicalWorld(),
      zone: 'serre7',
      currency: 8,
      economy: initialEconomy(),
      conquest: { influence: 0, allied: { val_morne: false, basse_rive: false, hautes_tiges: false } },
      transactionReceipts: [],
      flags: {},
      quests: { ...current.quests, premiers_reperes: 'active', serre7_pompe: 'active', district_relay: 'not_started', conquete_chanvriere: 'active' },
      reputation: { botanistes: 0, reseau: 0, collectif: 0, sanitaire: 0 },
    });
  });

  it('déplace la capsule physique de la serre dans le sac et complète le premier objectif', () => {
    const store = useGameStore.getState();
    expect(store.collectGreenhouseCapsule([2.8, 0.65, -3.8])).toBe(true);
    expect(useGameStore.getState().collectGreenhouseCapsule([2.8, 0.65, -3.8])).toBe(false);
    const after = useGameStore.getState();
    expect(after.inventory).toEqual([]);
    expect(itemCount('capsule_graines')).toBe(2);
    expect(Object.values(after.physicalWorld.items).find(item => item.id === 'serre7-seed-capsule-01')?.location).toEqual({ kind: 'container', containerId: BUD_BACKPACK_ID });
    expect(after.flags.capsule_collected).toBe(true);
    expect(after.quests.premiers_reperes).toBe('complete');
    expect(validatePhysicalWorldInvariants(after.physicalWorld)).toEqual([]);
  });

  it('attribue la récompense de vanne une seule fois', () => {
    const store = useGameStore.getState();
    expect(store.activateGreenhouseValve()).toBe(true);
    expect(useGameStore.getState().activateGreenhouseValve()).toBe(false);
    const after = useGameStore.getState();
    expect(after.reputation.botanistes).toBe(5);
    expect(after.quests.serre7_pompe).toBe('complete');
    expect(after.flags.valve_activated).toBe(true);
  });

  it('déplace la ferraille du monde vers le sac sans créer un compteur parallèle', () => {
    expect(useGameStore.getState().collectDistrictScrap([5, 0.65, 1])).toBe(true);
    expect(useGameStore.getState().collectDistrictScrap([5, 0.65, 1])).toBe(false);
    const after = useGameStore.getState();
    expect(after.inventory).toEqual([]);
    expect(itemCount('ferraille')).toBe(2);
    expect(after.physicalWorld.items['basse-rive-scrap-pile-01']?.location).toEqual({ kind: 'container', containerId: BUD_BACKPACK_ID });
    expect(validatePhysicalWorldInvariants(after.physicalWorld)).toEqual([]);
  });



  it('ne signe un pacte villageois et ne distribue sa réserve qu’une fois', () => {
    expect(useGameStore.getState().signVillagePact('val_morne')).toBe(true);
    expect(useGameStore.getState().signVillagePact('val_morne')).toBe(false);
    const after = useGameStore.getState();
    expect(after.currency).toBe(3);
    expect(after.conquest.influence).toBe(10);
    expect(after.reputation.collectif).toBe(2);
    expect(after.conquest.allied.val_morne).toBe(true);
    expect(after.economy.community.settlements.val_morne.stock.eau).toBe(44);
  });

  it('installe le kit physique dans le socket du relais et verse la récompense une seule fois', () => {
    const physicalWorld = createBasseRivePhysicalWorld({ legacyInventory: [{ id: 'kit_reparation', count: 1 }] }).state;
    useGameStore.setState({
      physicalWorld, currency: 999_998, inventory: [],
      quests: { ...useGameStore.getState().quests, district_relay: 'active' },
    });
    expect(useGameStore.getState().repairRelay([9, 0.65, 0])).toBe(true);
    expect(useGameStore.getState().repairRelay([9, 0.65, 0])).toBe(false);
    const after = useGameStore.getState();
    expect(after.currency).toBe(999_999);
    expect(after.inventory).toEqual([]);
    expect(itemCount('kit_reparation')).toBe(0);
    expect(after.physicalWorld.installSockets?.[REPAIR_RELAY_SOCKET_ID]?.installedItemId).toBeTruthy();
    expect(after.reputation.reseau).toBe(2);
    expect(after.flags.district_relay_repaired).toBe(true);
    expect(validatePhysicalWorldInvariants(after.physicalWorld)).toEqual([]);
  });

  it('ne permet pas de répéter les remerciements et petits échanges récompensés', () => {
    const applyChoice = useGameStore.getState().applyChoice;
    applyChoice('thank_botanist');
    applyChoice('thank_botanist');
    applyChoice('thank_scavenger');
    applyChoice('thank_scavenger');
    applyChoice('district_trade');
    applyChoice('district_trade');
    const after = useGameStore.getState();
    expect(after.reputation.botanistes).toBe(1);
    expect(after.reputation.reseau).toBe(2);
    expect(after.currency).toBe(5);
    expect(after.flags.botanist_thanked).toBe(true);
    expect(after.flags.scavenger_thanked).toBe(true);
    expect(after.flags.district_trade_completed).toBe(true);
  });

  it('fait suivre les mêmes items du ramassage à la fabrication puis à l’installation du relais', () => {
    useGameStore.setState({ quests: { ...useGameStore.getState().quests, district_relay: 'active' } });
    const store = useGameStore.getState();
    expect(store.collectDistrictScrap([5, 0.65, 1])).toBe(true);
    expect(useGameStore.getState().collectGreenhouseCapsule([2.8, 0.65, -3.8])).toBe(true);

    expect(useGameStore.getState().craftRepairKit([2, 0.65, 2])).toBe(true);
    let state = useGameStore.getState();
    const running = Object.values(state.physicalWorld.workOrders ?? {}).find(job => job.status === 'running');
    expect(running).toBeDefined();
    expect(itemCount('ferraille')).toBe(0);
    expect(itemCount('capsule_graines')).toBe(1);
    expect(state.physicalWorld.containers['basse-rive-repair-bench-input']?.itemIds).toHaveLength(2);

    state.advanceWorldHour();
    state = useGameStore.getState();
    state.advanceWorldHour();
    state = useGameStore.getState();
    const completed = Object.values(state.physicalWorld.workOrders ?? {}).find(job => job.status === 'completed');
    expect(completed).toBeDefined();
    expect(state.physicalWorld.containers['basse-rive-repair-bench-output']?.itemIds).toHaveLength(1);

    // Picking up is a separate player interaction; finishing the recipe was automatic.
    expect(useGameStore.getState().craftRepairKit([2, 0.65, 2])).toBe(true);
    state = useGameStore.getState();
    expect(itemCount('kit_reparation')).toBe(1);
    const kitId = state.physicalWorld.containers[BUD_BACKPACK_ID]?.itemIds.find(id => state.physicalWorld.items[id]?.definitionId === 'kit_reparation');
    expect(kitId).toBeTruthy();
    expect(state.repairRelay([9, 0.65, 0])).toBe(true);
    state = useGameStore.getState();
    expect(state.physicalWorld.installSockets?.[REPAIR_RELAY_SOCKET_ID]?.installedItemId).toBe(kitId);
    expect(itemCount('kit_reparation')).toBe(0);
    expect(state.quests.district_relay).toBe('complete');
    expect(validatePhysicalWorldInvariants(state.physicalWorld)).toEqual([]);
  });
});
