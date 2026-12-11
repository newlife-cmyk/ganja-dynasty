import { beforeEach, describe, expect, it } from 'vitest';
import { useGameStore } from '../core/store';
import { initialEconomy } from '../simulation/economy';

describe('interactions du monde atomiques et idempotentes', () => {
  beforeEach(() => {
    const current = useGameStore.getState();
    useGameStore.setState({
      inventory: [],
      currency: 8,
      economy: initialEconomy(),
      conquest: { influence: 0, allied: { val_morne: false, basse_rive: false, hautes_tiges: false } },
      transactionReceipts: [],
      flags: {},
      quests: { ...current.quests, premiers_reperes: 'active', serre7_pompe: 'active', district_relay: 'not_started', conquete_chanvriere: 'active' },
      reputation: { botanistes: 0, reseau: 0, collectif: 0, sanitaire: 0 },
    });
  });

  it('ne donne la capsule qu’une seule fois et complète le premier objectif', () => {
    const store = useGameStore.getState();
    expect(store.collectGreenhouseCapsule()).toBe(true);
    expect(useGameStore.getState().collectGreenhouseCapsule()).toBe(false);
    const after = useGameStore.getState();
    expect(after.inventory).toEqual([{ id: 'capsule_graines', count: 1 }]);
    expect(after.flags.capsule_collected).toBe(true);
    expect(after.quests.premiers_reperes).toBe('complete');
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

  it('ne duplique pas la ferraille lors d’un second déclenchement', () => {
    expect(useGameStore.getState().collectDistrictScrap()).toBe(true);
    expect(useGameStore.getState().collectDistrictScrap()).toBe(false);
    expect(useGameStore.getState().inventory).toEqual([{ id: 'ferraille', count: 2 }]);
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

  it('répare le relais une seule fois et plafonne la récompense monétaire', () => {
    useGameStore.setState({
      currency: 999_998,
      inventory: [{ id: 'kit_reparation', count: 1 }],
      quests: { ...useGameStore.getState().quests, district_relay: 'active' },
    });
    expect(useGameStore.getState().repairRelay()).toBe(true);
    expect(useGameStore.getState().repairRelay()).toBe(false);
    const after = useGameStore.getState();
    expect(after.currency).toBe(999_999);
    expect(after.inventory).toEqual([]);
    expect(after.reputation.reseau).toBe(2);
    expect(after.flags.district_relay_repaired).toBe(true);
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

  it('fabrique le kit en une seule transition et conserve les ingrédients si la recette échoue', () => {
    const store = useGameStore.getState();
    expect(store.craftRepairKit()).toBe(false);
    expect(useGameStore.getState().inventory).toEqual([]);

    useGameStore.setState({ inventory: [
      { id: 'ferraille', count: 2 },
      { id: 'capsule_graines', count: 1 },
    ] });
    expect(useGameStore.getState().craftRepairKit()).toBe(true);
    expect(useGameStore.getState().inventory).toEqual([{ id: 'kit_reparation', count: 1 }]);
  });
});
