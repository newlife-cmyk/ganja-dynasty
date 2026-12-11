import { create } from 'zustand';
import type { Faction, QuestStatus, ZoneId, ConquestData } from './types';
import { meetVillageResident, chooseVillageResponse, type VillageKey, type VillageChoice, type Material } from '../simulation/villages';
import { buildRecruitmentOffice, hireItinerantForPost, hireItinerantAutomatically, setResidentWorkPriority } from '../simulation/villageEmployment';
import { createWorkshopOrder as createWorkshopOrderCommand, changeWorkshopOrderState, type WorkshopOrderAction } from '../simulation/workshopOrders';
import { initialEconomy, advanceEconomyHour, type EconomyState } from '../simulation/economy';
import { defaultBonds, meetNpc, chooseNpcResponse, npcReaction, type NpcBond, type NpcId, type Mood } from '../simulation/social';
import { addInventoryItem, inventoryCount, removeInventoryItem } from '../systems/inventory/inventory';
import { executeVillageTrade, MAX_CURRENCY } from '../systems/economy/trade';
import { executeWorkshopCraft, type WorkshopId } from '../systems/inventory/workshopCrafting';
import { depositSettlementMaterial, withdrawSettlementMaterial, reserveMaterial, releaseMaterialReservation, completeWorkshopBatch, type CompleteWorkshopBatchCommand } from '../simulation/materialLedger';
interface GameState {
  stress: number; currency: number; zone: ZoneId; economy: EconomyState; conquest: ConquestData; npcBonds: Record<NpcId, NpcBond>; activeNpc: NpcId | null; activeNpcMood: Mood | null; activeNpcLine: string; attributes: { densite: number; aura: number; vivacite: number; empathie: number; debrouillardise: number };
  inventory: { id: string; count: number }[]; transactionReceipts: string[];
  quests: Record<string, QuestStatus>; reputation: Record<Faction, number>;
  activeResident: string | null; flags: Record<string, boolean>; dialogue: string | null; message: string;
  addItem: (id: string, count?: number) => void; removeItem: (id: string, count?: number) => void;
  collectGreenhouseCapsule: () => boolean; activateGreenhouseValve: () => boolean;
  collectDistrictScrap: () => boolean; craftRepairKit: () => boolean; craftAtWorkshop: (workshop: WorkshopId, transactionId: string) => boolean;
  setFlag: (id: string, value: boolean) => void; signVillagePact: (id: VillageKey) => boolean; constructEmploymentOffice: (village: VillageKey) => boolean; hireResidentForPost: (village: VillageKey, postId: string) => boolean; hireResidentAutomatically: (village: VillageKey) => boolean; setWorkPriority: (residentId: string, priority: number) => boolean; createWorkshopOrder: (residentId: string, recipeId: string, targetBatches: number, priority: number) => boolean; setWorkshopOrderAction: (orderId: string, action: WorkshopOrderAction) => boolean; meetResident:(id:string)=>void; chooseResident:(choice:VillageChoice)=>void; tradeVillage:(transactionId:string,village:VillageKey,good:Material,side:'buy'|'sell')=>boolean;
  depositVillageStock:(transactionId:string,village:VillageKey,locationId:string,material:Material,amount:number)=>boolean;
  withdrawVillageStock:(transactionId:string,village:VillageKey,locationId:string,material:Material,amount:number)=>boolean;
  reservePhysicalMaterial:(reservationId:string,locationId:string,material:Material,amount:number,purpose:string)=>boolean;
  releasePhysicalMaterial:(reservationId:string)=>boolean;
  completeWorkshopBatch:(command:CompleteWorkshopBatchCommand)=>boolean;
  setZone: (zone: ZoneId) => void; repairRelay: () => boolean; useItem: (id: string) => boolean;
  startQuest: (id: string) => void; completeQuest: (id: string) => void; advanceWorldHour: () => void; meetNpc: (id: NpcId) => void; chooseNpc: (choice: 'help'|'honest'|'trade'|'rude'|'promise') => void;
  setDialogue: (id: string | null) => void; applyChoice: (effect?: string, next?: string) => void;
  setMessage: (message: string) => void; hydrate: (data: Partial<GameState>) => void;
}
export const useGameStore = create<GameState>((set, get) => ({
  stress: 12, currency: 8, zone: 'serre7', economy: initialEconomy(), conquest:{influence:0,allied:{val_morne:false,basse_rive:false,hautes_tiges:false}}, npcBonds: defaultBonds(), activeNpc: null, activeNpcMood: null, activeNpcLine: '', attributes: { densite: 1, aura: 1, vivacite: 1, empathie: 1, debrouillardise: 1 }, inventory: [], transactionReceipts: [],
  quests: { serre7_pompe: 'not_started', premiers_reperes: 'active', district_relay: 'not_started', conquete_chanvriere:'active' },
  reputation: { botanistes: 0, reseau: 0, collectif: 0, sanitaire: 0 },
  activeResident:null, flags: {}, dialogue: null, message: 'Serre 7 · Quelque chose remue dans les feuilles…',
  addItem: (id, count = 1) => set(s => ({ inventory: addInventoryItem(s.inventory, id, count) })),
  removeItem: (id, count = 1) => set(s => ({ inventory: removeInventoryItem(s.inventory, id, count) })),
  setFlag: (id, value) => set(s => ({ flags: { ...s.flags, [id]: value } })),
  collectGreenhouseCapsule: () => {
    let collected = false;
    set(s => {
      if (s.flags.capsule_collected) return { message: 'La capsule a déjà été récupérée.' };
      const inventory = addInventoryItem(s.inventory, 'capsule_graines', 1);
      if (inventoryCount(inventory, 'capsule_graines') !== inventoryCount(s.inventory, 'capsule_graines') + 1) {
        return { message: 'Inventaire saturé : impossible de récupérer la capsule.' };
      }
      collected = true;
      return {
        inventory,
        flags: { ...s.flags, capsule_collected: true },
        quests: { ...s.quests, premiers_reperes: 'complete' },
        message: 'Capsule de graines récupérée · Objectif accompli.',
      };
    });
    return collected;
  },
  activateGreenhouseValve: () => {
    let activated = false;
    set(s => {
      if (s.flags.valve_activated) return { message: 'La vanne est déjà réarmée.' };
      if (s.quests.serre7_pompe !== 'active') return { message: 'Mara doit d’abord te confier la remise en route de la pompe.' };
      activated = true;
      return {
        flags: { ...s.flags, valve_activated: true },
        quests: { ...s.quests, serre7_pompe: 'complete' },
        reputation: { ...s.reputation, botanistes: s.reputation.botanistes + 5 },
        message: 'Vanne réarmée · La pompe reprend vie · +5 réputation Botanistes.',
      };
    });
    return activated;
  },
  collectDistrictScrap: () => {
    let collected = false;
    set(s => {
      if (s.flags.district_scrap_collected) return { message: 'La ferraille a déjà été récupérée.' };
      const inventory = addInventoryItem(s.inventory, 'ferraille', 2);
      if (inventoryCount(inventory, 'ferraille') !== inventoryCount(s.inventory, 'ferraille') + 2) {
        return { message: 'Inventaire saturé : impossible de récupérer la ferraille.' };
      }
      collected = true;
      return {
        inventory,
        flags: { ...s.flags, district_scrap_collected: true },
        message: 'Deux morceaux de ferraille récupérés. La station de bricolage est près de l’étal.',
      };
    });
    return collected;
  },
  craftRepairKit: () => {
    let crafted = false;
    set(s => {
      if (inventoryCount(s.inventory, 'ferraille') < 2 || inventoryCount(s.inventory, 'capsule_graines') < 1) {
        return { message: 'Recette : 2 ferrailles + 1 capsule de graines. Il te manque des matériaux.' };
      }
      const withoutScrap = removeInventoryItem(s.inventory, 'ferraille', 2);
      const withoutIngredients = removeInventoryItem(withoutScrap, 'capsule_graines', 1);
      const inventory = addInventoryItem(withoutIngredients, 'kit_reparation', 1);
      if (inventoryCount(inventory, 'kit_reparation') !== inventoryCount(s.inventory, 'kit_reparation') + 1) {
        return { message: 'Fabrication refusée : la pile de kits est pleine.' };
      }
      crafted = true;
      return { inventory, message: 'Fabrication réussie · Kit de réparation ajouté à tes poches.' };
    });
    return crafted;
  },
  craftAtWorkshop: (workshop, transactionId) => {
    const current = get();
    const result = executeWorkshopCraft({ inventory: current.inventory, transactionReceipts: current.transactionReceipts }, { workshop, transactionId });
    if (!result.success || result.duplicate) { set({ message: result.message }); return result.success; }
    set({ inventory: result.inventory, transactionReceipts: result.transactionReceipts, message: result.message });
    return true;
  },
  constructEmploymentOffice: village => {
    let success = false;
    set(state => {
      const result = buildRecruitmentOffice(state.economy.community, village, state.economy.day);
      if (!result.success) return { message: result.message };
      success = true;
      return { economy: { ...state.economy, community: result.world }, message: result.message };
    });
    return success;
  },
  hireResidentForPost: (village, postId) => {
    let success = false;
    set(state => {
      const result = hireItinerantForPost(state.economy.community, village, postId, state.economy.day);
      if (!result.success) return { message: result.message };
      success = true;
      return { economy: { ...state.economy, community: result.world }, message: result.message };
    });
    return success;
  },
  hireResidentAutomatically: village => {
    let success = false;
    set(state => {
      const result = hireItinerantAutomatically(state.economy.community, village, state.economy.day);
      if (!result.success) return { message: result.message };
      success = true;
      return { economy: { ...state.economy, community: result.world }, message: result.message };
    });
    return success;
  },
  setWorkPriority: (residentId, priority) => {
    let success = false;
    set(state => {
      const result = setResidentWorkPriority(state.economy.community, residentId, priority);
      if (!result.success) return { message: result.message };
      success = true;
      return { economy: { ...state.economy, community: result.world }, message: result.message };
    });
    return success;
  },
  createWorkshopOrder: (residentId, recipeId, targetBatches, priority) => {
    let success = false;
    set(state => {
      const community = state.economy.community;
      const worker = community.residents.find(resident => resident.id === residentId);
      if (!worker || worker.residentType === 'itinerant' || worker.profession === 'habitant' || worker.profession === 'mendiant') {
        return { message: 'Ordre refusé : aucun employé permanent admissible pour cet atelier.' };
      }
      const result = createWorkshopOrderCommand(community.workshopOrders, community.nextWorkshopOrderId, {
        village: worker.village, workplace: worker.workplace, profession: worker.profession,
        recipeId, targetBatches, priority, day: state.economy.day, hour: state.economy.hour,
      });
      if (!result.success) return { message: result.message };
      success = true;
      return {
        economy: { ...state.economy, community: { ...community, workshopOrders: result.orders, nextWorkshopOrderId: result.nextOrderId } },
        message: result.message,
      };
    });
    return success;
  },
  setWorkshopOrderAction: (orderId, action) => {
    let success = false;
    set(state => {
      const community = state.economy.community;
      const result = changeWorkshopOrderState(community.workshopOrders, orderId, action, state.economy.day, state.economy.hour);
      if (!result.success) return { message: result.message };
      success = true;
      return { economy: { ...state.economy, community: { ...community, workshopOrders: result.orders } }, message: result.message };
    });
    return success;
  },
  meetResident:id=>set(s=>{const result=meetVillageResident(s.economy.community,id);return {economy:{...s.economy,community:result.world},activeResident:id,message:result.line};}),
  chooseResident:choice=>set(s=>{if(!s.activeResident)return {};const result=chooseVillageResponse(s.economy.community,s.activeResident,choice);return {economy:{...s.economy,community:result.world},message:result.line};}),
  tradeVillage:(transactionId,village,good,side)=>{
    const current=get();
    const result=executeVillageTrade({
      economy:current.economy,
      inventory:current.inventory,
      currency:current.currency,
      transactionReceipts:current.transactionReceipts,
    },{transactionId,village,good,side});
    if (!result.success || result.duplicate) {
      set({message:result.message});
      return result.success;
    }
    set({
      economy:result.economy,
      inventory:result.inventory,
      currency:result.currency,
      transactionReceipts:result.transactionReceipts,
      message:result.message,
    });
    return true;
  },
  depositVillageStock: (transactionId, village, locationId, material, amount) => {
    let moved = false;
    set(current => {
      const settlement = current.economy.community.settlements[village];
      const location = current.economy.logistics.locations[locationId];
      if (!settlement || !location || location.village !== village) {
        return { message: 'Dépôt refusé : village ou emplacement incompatible.' };
      }
      const result = depositSettlementMaterial(current.economy.logistics, {
        transactionId, locationId, material, amount,
      });
      if (!result.success) return { message: result.message };
      if (result.duplicate) { moved = true; return { message: result.message }; }
      if (!Number.isSafeInteger(amount) || amount <= 0 || settlement.stock[material] < amount) {
        return { message: 'Dépôt refusé : quantité invalide ou stock communal insuffisant.' };
      }
      moved = true;
      return {
        economy: {
          ...current.economy,
          community: {
            ...current.economy.community,
            settlements: {
              ...current.economy.community.settlements,
              [village]: {
                ...settlement,
                stock: { ...settlement.stock, [material]: settlement.stock[material] - amount },
              },
            },
          },
          logistics: result.state,
        },
        message: result.message,
      };
    });
    return moved;
  },
  withdrawVillageStock: (transactionId, village, locationId, material, amount) => {
    let moved = false;
    set(current => {
      const settlement = current.economy.community.settlements[village];
      const location = current.economy.logistics.locations[locationId];
      if (!settlement || !location || location.village !== village) {
        return { message: 'Retrait refusé : village ou emplacement incompatible.' };
      }
      const result = withdrawSettlementMaterial(current.economy.logistics, {
        transactionId, locationId, material, amount,
      });
      if (!result.success) return { message: result.message };
      if (result.duplicate) { moved = true; return { message: result.message }; }
      if (!Number.isSafeInteger(amount) || amount <= 0
        || settlement.stock[material] + amount > 9_999) {
        return { message: 'Retrait refusé : quantité invalide ou capacité communale dépassée.' };
      }
      moved = true;
      return {
        economy: {
          ...current.economy,
          community: {
            ...current.economy.community,
            settlements: {
              ...current.economy.community.settlements,
              [village]: {
                ...settlement,
                stock: { ...settlement.stock, [material]: settlement.stock[material] + amount },
              },
            },
          },
          logistics: result.state,
        },
        message: result.message,
      };
    });
    return moved;
  },
  reservePhysicalMaterial: (reservationId, locationId, material, amount, purpose) => {
    let reserved = false;
    set(current => {
      const result = reserveMaterial(current.economy.logistics, { reservationId, locationId, material, amount, purpose });
      if (!result.success) return { message: result.message };
      reserved = true;
      if (result.duplicate) return { message: result.message };
      return { economy: { ...current.economy, logistics: result.state }, message: result.message };
    });
    return reserved;
  },
  releasePhysicalMaterial: reservationId => {
    let released = false;
    set(current => {
      const result = releaseMaterialReservation(current.economy.logistics, reservationId);
      if (!result.success) return { message: result.message };
      released = true;
      if (result.duplicate) return { message: result.message };
      return { economy: { ...current.economy, logistics: result.state }, message: result.message };
    });
    return released;
  },
  completeWorkshopBatch: command => {
    let completed = false;
    set(current => {
      const result = completeWorkshopBatch(current.economy.logistics, command);
      if (!result.success) return { message: result.message };
      completed = true;
      if (result.duplicate) return { message: result.message };
      return { economy: { ...current.economy, logistics: result.state }, message: result.message };
    });
    return completed;
  },
  signVillagePact: id => {
    let signed = false;
    set(current => {
      const village = current.economy.community.settlements[id];
      if (!village) return { message: 'Pacte refusé : village inconnu.' };
      if (current.conquest.allied[id]) return { message: `${village.name} est déjà allié à ta bannière.` };
      if (current.currency < 5) return { message: 'Il faut 5 jetons pour financer le pacte et ses premières réserves.' };
      if (village.prosperity < 30) return { message: `La prospérité de ${village.name} est trop basse. Aide le village à sortir de la pénurie avant de négocier.` };

      signed = true;
      const allied = { ...current.conquest.allied, [id]: true };
      const completed = Object.values(allied).every(Boolean);
      const community = {
        ...current.economy.community,
        settlements: {
          ...current.economy.community.settlements,
          [id]: {
            ...village,
            prosperity: Math.min(100, village.prosperity + 4),
            stock: {
              ...village.stock,
              eau: village.stock.eau + 4,
              pain: village.stock.pain + 2,
              chanvre_graine: village.stock.chanvre_graine + 2,
            },
          },
        },
      };
      return {
        currency: current.currency - 5,
        economy: { ...current.economy, community },
        conquest: { influence: Math.min(1_000, current.conquest.influence + 10), allied },
        quests: completed ? { ...current.quests, conquete_chanvriere: 'complete' } : current.quests,
        reputation: { ...current.reputation, collectif: Math.min(1_000, current.reputation.collectif + 2) },
        message: completed
          ? 'Les trois villages ont rejoint ta bannière. Le Bud devient le nouveau seigneur des Terres Chanvrières. · +30 influence'
          : `Pacte signé avec ${village.name} · +10 influence · +2 réputation Collectif. Une réserve commune est financée.`,
      };
    });
    return signed;
  },
  setZone: zone => set({ zone }),
  useItem: id => {
    const state = get();
    if (id === 'capsule_graines') {
      if (state.zone !== 'serre7') { set({ message: 'Les capsules se plantent dans un bac de culture de la Serre 7.' }); return false; }
      if (state.flags.serre7_seed_planted) { set({ message: 'Tu as déjà planté une capsule dans ce bac.' }); return false; }
      if (!(state.inventory.find(item => item.id === id)?.count)) { set({ message: 'Tu n’as pas de capsule de graines.' }); return false; }
      set(current => ({ inventory: current.inventory.flatMap(item => item.id !== id ? [item] : item.count > 1 ? [{ ...item, count: item.count - 1 }] : []), flags: { ...current.flags, serre7_seed_planted: true }, reputation: { ...current.reputation, botanistes: current.reputation.botanistes + 1 }, attributes: { ...current.attributes, empathie: current.attributes.empathie + 1 }, message: 'Capsule plantée · +1 réputation Botanistes · +1 Empathie. Une pousse prendra racine ici.' }));
      return true;
    }
    set({ message: 'Cet objet doit être utilisé auprès d’un équipement adapté.' });
    return false;
  },
  repairRelay: () => {
    let repaired = false;
    set(current => {
      if (current.flags.district_relay_repaired) {
        return { message: 'Le relais fonctionne déjà. Sa balise pulse au-dessus du quartier.' };
      }
      if (current.quests.district_relay !== 'active') {
        return { message: 'Nora doit d’abord te confier cette réparation. Va lui parler.' };
      }
      if (inventoryCount(current.inventory, 'kit_reparation') < 1) {
        return { message: 'Le relais est hors service. Il faut un kit de réparation.' };
      }
      repaired = true;
      return {
        inventory: removeInventoryItem(current.inventory, 'kit_reparation', 1),
        flags: { ...current.flags, district_relay_repaired: true },
        quests: { ...current.quests, district_relay: 'complete' },
        reputation: { ...current.reputation, reseau: Math.min(1_000, current.reputation.reseau + 2) },
        currency: Math.min(MAX_CURRENCY, current.currency + 5),
        message: 'Relais rétabli · +2 réputation Réseau · +5 jetons. Une nouvelle balise s’allume au loin.',
      };
    });
    return repaired;
  },
  startQuest: id => set(s => ({ quests: { ...s.quests, [id]: 'active' } })),
  advanceWorldHour: () => set(s => {
    const economy = advanceEconomyHour(s.economy);
    const newDay = economy.day > s.economy.day;
    return { economy, currency: newDay ? Math.min(MAX_CURRENCY, s.currency + 1) : s.currency };
  }),
  meetNpc: id => set(s => { const result=meetNpc(s.npcBonds,id,s.economy.hour); return { npcBonds:result.bonds, activeNpc:id, activeNpcMood:result.mood, activeNpcLine:result.line, dialogue:`personality_${id}` }; }),
  chooseNpc: choice => set(s => { if(!s.activeNpc) return {}; const id=s.activeNpc; const bonds=chooseNpcResponse(s.npcBonds,id,choice); const result=meetNpc(bonds,id,s.economy.hour); const response=npcReaction(id,choice); return { npcBonds:bonds, activeNpcMood:result.mood, activeNpcLine:response, message:response, dialogue:null }; }),
  completeQuest: id => set(s => ({ quests: { ...s.quests, [id]: 'complete' } })),
  setDialogue: dialogue => set({ dialogue }),
  setMessage: message => set({ message }),
  applyChoice: (effect, next) => {
    if (!effect && next) { set({ dialogue: next }); return; }
    if (effect === 'accept_greenhouse') { get().startQuest('serre7_pompe'); set({ dialogue: 'accepted', message: 'Nouvelle quête · Le cœur de la serre' }); }
    else if (effect === 'thank_botanist') {
      set(s => s.flags.botanist_thanked
        ? { dialogue: null, message: 'Tu as déjà remercié Mara pour son aide.' }
        : { flags: { ...s.flags, botanist_thanked: true }, reputation: { ...s.reputation, botanistes: Math.min(1_000, s.reputation.botanistes + 1) }, dialogue: null });
    }
    else if (effect === 'decline') set({ dialogue: 'declined' });
    else if (effect === 'help_scavenger') set({ dialogue: 'ilyes_helped', message: 'Ilyes semble apprécier ton aide.' });
    else if (effect === 'decline_scavenger') set({ dialogue: 'ilyes_declined' });
    else if (effect === 'thank_scavenger') {
      set(s => s.flags.scavenger_thanked
        ? { dialogue: null, message: 'Tu as déjà remercié Ilyes.' }
        : { flags: { ...s.flags, scavenger_thanked: true }, reputation: { ...s.reputation, reseau: Math.min(1_000, s.reputation.reseau + 1) }, dialogue: null, message: '+1 réputation Réseau.' });
    }
    else if (effect === 'start_district_quest') { get().startQuest('district_relay'); set({ dialogue: null, message: 'Nouvelle quête · Le signal perdu. Nora t’indique un relais en panne au nord-est.' }); }
    else if (effect === 'district_trade') {
      set(s => {
        if (s.flags.district_trade_completed) return { dialogue: null, message: 'Cet échange a déjà été conclu.' };
        if (s.currency < 3) return { dialogue: 'district_poor' };
        return {
          currency: s.currency - 3,
          flags: { ...s.flags, district_trade_completed: true },
          reputation: { ...s.reputation, reseau: Math.min(1_000, s.reputation.reseau + 1) },
          dialogue: null,
          message: 'Échange conclu · -3 jetons · +1 réputation Réseau.',
        };
      });
    }
    else set({ dialogue: null });
  },
  hydrate: data => set(s => ({ ...s, ...data, dialogue: null, activeResident:null, economy: data.economy ?? s.economy, npcBonds: data.npcBonds ?? s.npcBonds, conquest:data.conquest ?? s.conquest, transactionReceipts:data.transactionReceipts ?? s.transactionReceipts })),
}));
