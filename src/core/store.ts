import { create } from 'zustand';
import type { Faction, QuestStatus, ZoneId, ConquestData } from './types';
import { meetVillageResident, chooseVillageResponse, type VillageKey, type VillageChoice, type Material } from '../simulation/villages';
import { buildRecruitmentOffice, hireItinerantForPost, hireItinerantAutomatically, setResidentWorkPriority } from '../simulation/villageEmployment';
import { createWorkshopOrder as createWorkshopOrderCommand, changeWorkshopOrderState, type WorkshopOrderAction } from '../simulation/workshopOrders';
import { initialEconomy, advanceEconomyHour, type EconomyState } from '../simulation/economy';
import { defaultBonds, meetNpc, chooseNpcResponse, npcReaction, type NpcBond, type NpcId, type Mood } from '../simulation/social';
import { addInventoryItem, removeInventoryItem } from '../systems/inventory/inventory';
import { executeVillageTrade, MAX_CURRENCY } from '../systems/economy/trade';
import { executeWorkshopCraft, type WorkshopId } from '../systems/inventory/workshopCrafting';
import { depositSettlementMaterial, withdrawSettlementMaterial, reserveMaterial, releaseMaterialReservation, completeWorkshopBatch, type CompleteWorkshopBatchCommand } from '../simulation/materialLedger';
import { executeTransferItem, type PhysicalWorldState } from '../simulation/physicalWorldCore';
import { advancePhysicalWorldWithAutomation } from '../simulation/physicalWorldAutomation';
import { assignBasseRiveScrapCourier } from '../simulation/physicalWorldHauling';
import { executePhysicalWorldDomainCommand } from '../simulation/physicalWorldCommands';
import { createBasseRivePhysicalWorld, BUD_ACTOR_ID, BUD_BACKPACK_ID, GREENHOUSE_CAPSULE_WORLD_ITEM_ID, REPAIR_BENCH_ID, REPAIR_BENCH_INPUT_ID, REPAIR_BENCH_OUTPUT_ID, REPAIR_RECIPE_ID, REPAIR_RELAY_SOCKET_ID, REPAIR_WORK_ORDER_ID, SCRAP_WORLD_ITEM_ID } from '../simulation/physicalWorldFactory';
import { createBasseRivePhysicalCommandContext } from '../simulation/physicalWorldSpatial';
type PlayerPosition = readonly [number, number, number];
const physicalContext = createBasseRivePhysicalCommandContext();
const PHYSICAL_WORLD_ITEM_DEFINITIONS = new Set(['ferraille', 'capsule_graines', 'kit_reparation']);

function movePhysicalActor(world: PhysicalWorldState, position?: PlayerPosition): PhysicalWorldState {
  if (!position || position.length !== 3 || !position.every(Number.isFinite)) return world;
  const actor = world.actors[BUD_ACTOR_ID];
  if (!actor) return world;
  if (Math.hypot(actor.position.x - position[0], actor.position.y - position[1], actor.position.z - position[2]) < 0.015) return world;
  return {
    ...world,
    worldVersion: world.worldVersion + 1,
    actors: { ...world.actors, [BUD_ACTOR_ID]: { ...actor, position: { x: position[0], y: position[1], z: position[2] } } },
  };
}

function nextPhysicalCommandId(world: PhysicalWorldState, action: string): string {
  return `basse-rive:${action}:${world.worldTick}:${world.worldVersion}`;
}

function transferPhysicalQuantity(
  sourceWorld: PhysicalWorldState,
  definitionId: string,
  quantity: number,
  sourceContainerId: string,
  destinationContainerId: string,
  action: string,
): { world: PhysicalWorldState; moved: number } | null {
  let world = sourceWorld;
  let remaining = quantity;
  let moved = 0;
  const initialIds = [...(world.containers[sourceContainerId]?.itemIds ?? [])];
  for (const itemId of initialIds) {
    if (remaining <= 0) break;
    const item = world.items[itemId];
    if (!item || item.definitionId !== definitionId || item.location.kind !== 'container'
        || item.location.containerId !== sourceContainerId) continue;
    const take = Math.min(remaining, item.quantity);
    const command = {
      type: 'transfer-item' as const,
      commandId: nextPhysicalCommandId(world, `${action}:${item.id}`),
      actorId: BUD_ACTOR_ID,
      itemId: item.id,
      quantity: take,
      destinationContainerId,
      expectedWorldVersion: world.worldVersion,
    };
    const result = executeTransferItem(world, command, physicalContext);
    if (!result.ok) return null;
    world = result.state;
    moved += take;
    remaining -= take;
  }
  return remaining === 0 ? { world, moved } : null;
}

function countPhysicalItems(world: PhysicalWorldState, containerId: string, definitionId: string): number {
  const container = world.containers[containerId];
  if (!container) return 0;
  return container.itemIds.reduce((total, id) => {
    const item = world.items[id];
    return total + (item?.definitionId === definitionId && item.location.kind === 'container' && item.location.containerId === containerId ? item.quantity : 0);
  }, 0);
}

interface GameState {
  stress: number; currency: number; zone: ZoneId; economy: EconomyState; conquest: ConquestData; npcBonds: Record<NpcId, NpcBond>; activeNpc: NpcId | null; activeNpcMood: Mood | null; activeNpcLine: string; attributes: { densite: number; aura: number; vivacite: number; empathie: number; debrouillardise: number };
  inventory: { id: string; count: number }[]; physicalWorld: PhysicalWorldState; transactionReceipts: string[];
  quests: Record<string, QuestStatus>; reputation: Record<Faction, number>;
  activeResident: string | null; flags: Record<string, boolean>; dialogue: string | null; message: string;
  addItem: (id: string, count?: number) => void; removeItem: (id: string, count?: number) => void;
  collectGreenhouseCapsule: (position?: PlayerPosition) => boolean; activateGreenhouseValve: () => boolean;
  collectDistrictScrap: (position?: PlayerPosition) => boolean; craftRepairKit: (position?: PlayerPosition) => boolean; craftAtWorkshop: (workshop: WorkshopId, transactionId: string) => boolean;
  setFlag: (id: string, value: boolean) => void; signVillagePact: (id: VillageKey) => boolean; constructEmploymentOffice: (village: VillageKey) => boolean; hireResidentForPost: (village: VillageKey, postId: string) => boolean; hireResidentAutomatically: (village: VillageKey) => boolean; setWorkPriority: (residentId: string, priority: number) => boolean; createWorkshopOrder: (residentId: string, recipeId: string, targetBatches: number, priority: number) => boolean; setWorkshopOrderAction: (orderId: string, action: WorkshopOrderAction) => boolean; meetResident:(id:string)=>void; chooseResident:(choice:VillageChoice)=>void; tradeVillage:(transactionId:string,village:VillageKey,good:Material,side:'buy'|'sell')=>boolean;
  depositVillageStock:(transactionId:string,village:VillageKey,locationId:string,material:Material,amount:number)=>boolean;
  withdrawVillageStock:(transactionId:string,village:VillageKey,locationId:string,material:Material,amount:number)=>boolean;
  reservePhysicalMaterial:(reservationId:string,locationId:string,material:Material,amount:number,purpose:string)=>boolean;
  releasePhysicalMaterial:(reservationId:string)=>boolean;
  completeWorkshopBatch:(command:CompleteWorkshopBatchCommand)=>boolean;
  setZone: (zone: ZoneId) => void; repairRelay: (position?: PlayerPosition) => boolean; useItem: (id: string, position?: PlayerPosition) => boolean;
  startQuest: (id: string) => void; completeQuest: (id: string) => void; advanceWorldHour: () => void; meetNpc: (id: NpcId) => void; chooseNpc: (choice: 'help'|'honest'|'trade'|'rude'|'promise') => void;
  setDialogue: (id: string | null) => void; applyChoice: (effect?: string, next?: string) => void;
  setMessage: (message: string) => void; hydrate: (data: Partial<GameState>) => void;
}
export const useGameStore = create<GameState>((set, get) => ({
  stress: 12, currency: 8, zone: 'serre7', economy: initialEconomy(), conquest:{influence:0,allied:{val_morne:false,basse_rive:false,hautes_tiges:false}}, npcBonds: defaultBonds(), activeNpc: null, activeNpcMood: null, activeNpcLine: '', attributes: { densite: 1, aura: 1, vivacite: 1, empathie: 1, debrouillardise: 1 }, inventory: [], physicalWorld: createBasseRivePhysicalWorld().state, transactionReceipts: [],
  quests: { serre7_pompe: 'not_started', premiers_reperes: 'active', district_relay: 'not_started', conquete_chanvriere:'active' },
  reputation: { botanistes: 0, reseau: 0, collectif: 0, sanitaire: 0 },
  activeResident:null, flags: {}, dialogue: null, message: 'Serre 7 · Quelque chose remue dans les feuilles…',
  addItem: (id, count = 1) => {
    if (PHYSICAL_WORLD_ITEM_DEFINITIONS.has(id)) {
      set({ message: `« ${id} » est un objet physique : utilise une interaction du monde, pas un compteur d'inventaire.` });
      return;
    }
    set(s => ({ inventory: addInventoryItem(s.inventory, id, count) }));
  },
  removeItem: (id, count = 1) => {
    if (PHYSICAL_WORLD_ITEM_DEFINITIONS.has(id)) {
      set({ message: `« ${id} » est un objet physique : sa quantité ne peut changer que par une commande du monde.` });
      return;
    }
    set(s => ({ inventory: removeInventoryItem(s.inventory, id, count) }));
  },
  setFlag: (id, value) => set(s => ({ flags: { ...s.flags, [id]: value } })),
  collectGreenhouseCapsule: position => {
    let collected = false;
    set(s => {
      if (s.flags.capsule_collected) return { message: 'La capsule a déjà été récupérée.' };
      let world = movePhysicalActor(s.physicalWorld, position);
      const capsule = world.items[GREENHOUSE_CAPSULE_WORLD_ITEM_ID];
      if (!capsule || capsule.location.kind !== 'world') return { message: 'La capsule n’est plus dans son logement. Vérifie ton sac.' };
      const result = executeTransferItem(world, {
        type: 'transfer-item', commandId: nextPhysicalCommandId(world, 'collect-greenhouse-capsule'),
        actorId: BUD_ACTOR_ID, itemId: capsule.id, quantity: capsule.quantity,
        destinationContainerId: BUD_BACKPACK_ID, expectedWorldVersion: world.worldVersion,
      }, physicalContext);
      if (!result.ok) return { message: result.error.message };
      collected = true;
      return {
        physicalWorld: result.state,
        flags: { ...s.flags, capsule_collected: true },
        quests: { ...s.quests, premiers_reperes: 'complete' },
        message: `Capsule de graines récupérée · ${capsule.quantity} unités réelles dans la sacoche · Objectif accompli.`,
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
  collectDistrictScrap: position => {
    let collected = false;
    set(s => {
      let world = movePhysicalActor(s.physicalWorld, position);
      const scrap = world.items[SCRAP_WORLD_ITEM_ID];
      if (!scrap || scrap.location.kind !== 'world') {
        return { message: 'La palette est vide. La ferraille récupérée doit déjà se trouver dans ton sac ou à l’atelier.' };
      }
      const result = executeTransferItem(world, {
        type: 'transfer-item', commandId: nextPhysicalCommandId(world, 'collect-scrap'),
        actorId: BUD_ACTOR_ID, itemId: scrap.id, quantity: scrap.quantity,
        destinationContainerId: BUD_BACKPACK_ID, expectedWorldVersion: world.worldVersion,
      }, physicalContext);
      if (!result.ok) return { message: result.error.message };
      collected = true;
      return {
        physicalWorld: result.state,
        flags: { ...s.flags, district_scrap_collected: true },
        message: `Ferraille récupérée · ${scrap.quantity} pièces physiques dans ton sac. Prochaine étape : les déposer sur l’établi.`,
      };
    });
    return collected;
  },
  craftRepairKit: position => {
    let success = false;
    set(s => {
      if (s.quests.district_relay !== 'active') return { message: 'Nora doit d’abord te confier la réparation du relais.' };
      let world = movePhysicalActor(s.physicalWorld, position);
      const output = world.containers[REPAIR_BENCH_OUTPUT_ID];
      const existingKit = output?.itemIds.find(id => world.items[id]?.definitionId === 'kit_reparation');
      if (existingKit) {
        const pickup = executeTransferItem(world, {
          type: 'transfer-item', commandId: nextPhysicalCommandId(world, 'take-repair-kit'),
          actorId: BUD_ACTOR_ID, itemId: existingKit, quantity: 1,
          destinationContainerId: BUD_BACKPACK_ID, expectedWorldVersion: world.worldVersion,
        }, physicalContext);
        if (!pickup.ok) return { physicalWorld: world, message: `Le kit est prêt sur l’établi, mais ton sac ne peut pas le recevoir : ${pickup.error.message}` };
        success = true;
        return { physicalWorld: pickup.state, message: 'Kit récupéré sur l’établi. Il est maintenant dans ton sac : approche-toi du relais et appuie sur E.' };
      }

      const runningJob = Object.values(world.workOrders ?? {}).find(job => job.workstationId === REPAIR_BENCH_ID && job.status === 'running');
      if (runningJob) {
        return { physicalWorld: world, message: `L’établi exécute son ordre automatiquement · ${Math.max(0, runningJob.dueTick - world.worldTick)} heure(s) de simulation restante(s). Le travail ne dépend pas de la présence de BUD.` };
      }

      const backpack = world.containers[BUD_BACKPACK_ID];
      const inputScrap = countPhysicalItems(world, REPAIR_BENCH_INPUT_ID, 'ferraille');
      const carriedScrap = countPhysicalItems(world, BUD_BACKPACK_ID, 'ferraille');
      const inputCapsules = countPhysicalItems(world, REPAIR_BENCH_INPUT_ID, 'capsule_graines');
      const carriedCapsules = countPhysicalItems(world, BUD_BACKPACK_ID, 'capsule_graines');
      const totalScrap = inputScrap + carriedScrap;
      const totalCapsules = inputCapsules + carriedCapsules;
      if (totalScrap < 2 || totalCapsules < 1) {
        return { physicalWorld: world, message: `L’établi attend ses intrants physiques : ferraille ${Math.min(2, totalScrap)}/2 (Mireille peut la livrer) · capsule ${Math.min(1, totalCapsules)}/1 (à récupérer à Serre 7). Rien n’est consommé tant que la recette ne peut pas démarrer.` };
      }
      if (!backpack) return { message: 'Sac introuvable.' };
      // Prefer the courier-delivered scrap already deposited in the bench. Only
      // top up from BUD's backpack when the player collected the pallet first.
      if (inputScrap < 2) {
        const scrapTransfer = transferPhysicalQuantity(world, 'ferraille', 2 - inputScrap, BUD_BACKPACK_ID, REPAIR_BENCH_INPUT_ID, 'feed-scrap');
        if (!scrapTransfer) return { physicalWorld: s.physicalWorld, message: 'Impossible de compléter le buffer avec les pièces de ferraille manquantes.' };
        world = scrapTransfer.world;
      }
      // A seed capsule carried by BUD is physically delivered to the same bench;
      // a capsule already in the input buffer is never recreated or duplicated.
      if (inputCapsules < 1) {
        const capsuleTransfer = transferPhysicalQuantity(world, 'capsule_graines', 1 - inputCapsules, BUD_BACKPACK_ID, REPAIR_BENCH_INPUT_ID, 'feed-seed-capsule');
        if (!capsuleTransfer) return { physicalWorld: s.physicalWorld, message: 'La capsule n’a pas pu rejoindre l’établi ; aucun intrant n’a été déplacé.' };
        world = capsuleTransfer.world;
      }
      const jobId = `${REPAIR_WORK_ORDER_ID}-${world.worldVersion}`;
      const started = executePhysicalWorldDomainCommand(world, {
        type: 'start-work-order', commandId: nextPhysicalCommandId(world, 'start-repair-kit'),
        actorId: BUD_ACTOR_ID, workstationId: REPAIR_BENCH_ID, recipeId: REPAIR_RECIPE_ID,
        jobId, batchCount: 1, expectedWorldVersion: world.worldVersion,
      }, physicalContext);
      if (!started.ok) {
        // The actor state and all transfers are rolled back together. No partial deposit remains.
        return { physicalWorld: s.physicalWorld, message: `L’atelier refuse de démarrer : ${started.error.message}` };
      }
      success = true;
      return { physicalWorld: started.state, message: 'Ordre de travail créé · ferraille et capsule réservées · clé mécanique immobilisée dans l’établi. Reviens après deux heures de simulation.' };
    });
    return success;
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
  useItem: (id, position) => {
    const state = get();
    if (id === 'capsule_graines') {
      if (state.zone !== 'serre7') { set({ message: 'La capsule se plante dans le bac de culture de la Serre 7.' }); return false; }
      if (state.flags.serre7_seed_planted) { set({ message: 'Tu as déjà planté une capsule dans ce bac.' }); return false; }
      if (!position || Math.hypot(position[0] + 2.8, position[2] + 2.2) > 1.8) {
        set({ message: 'Approche-toi du bac de culture pour planter cette capsule.' }); return false;
      }
      let consumed = false;
      set(current => {
        let world = movePhysicalActor(current.physicalWorld, position);
        const capsuleId = world.containers[BUD_BACKPACK_ID]?.itemIds.find(itemId => world.items[itemId]?.definitionId === 'capsule_graines');
        if (!capsuleId) return { message: 'Aucune capsule physique dans ton sac.' };
        const result = executePhysicalWorldDomainCommand(world, {
          type: 'consume-item', commandId: nextPhysicalCommandId(world, 'plant-seed-capsule'), actorId: BUD_ACTOR_ID,
          itemId: capsuleId, sourceContainerId: BUD_BACKPACK_ID, quantity: 1,
          reason: 'planted:serre7-grow-tray', expectedWorldVersion: world.worldVersion,
        }, physicalContext);
        if (!result.ok) return { message: result.error.message };
        consumed = true;
        return {
          physicalWorld: result.state,
          flags: { ...current.flags, serre7_seed_planted: true },
          reputation: { ...current.reputation, botanistes: current.reputation.botanistes + 1 },
          attributes: { ...current.attributes, empathie: current.attributes.empathie + 1 },
          message: 'Capsule plantée et consommée dans le bac · +1 réputation Botanistes · +1 Empathie. Une pousse prendra racine ici.',
        };
      });
      return consumed;
    }
    set({ message: 'Cet objet doit être utilisé auprès d’un équipement adapté.' });
    return false;
  },
  repairRelay: position => {
    let repaired = false;
    set(current => {
      if (current.flags.district_relay_repaired || current.physicalWorld.installSockets?.[REPAIR_RELAY_SOCKET_ID]?.installedItemId) {
        return { message: 'Le relais fonctionne déjà. Son noyau physique est installé et sa balise pulse au-dessus du quartier.' };
      }
      if (current.quests.district_relay !== 'active') return { message: 'Nora doit d’abord te confier cette réparation. Va lui parler.' };
      let world = movePhysicalActor(current.physicalWorld, position);
      const kitId = world.containers[BUD_BACKPACK_ID]?.itemIds.find(itemId => world.items[itemId]?.definitionId === 'kit_reparation');
      if (!kitId) return { physicalWorld: world, message: 'Le relais est hors service. Récupère d’abord le kit terminé sur l’établi.' };
      const result = executePhysicalWorldDomainCommand(world, {
        type: 'install-item', commandId: nextPhysicalCommandId(world, 'install-relay-kit'), actorId: BUD_ACTOR_ID,
        itemId: kitId, sourceContainerId: BUD_BACKPACK_ID, socketId: REPAIR_RELAY_SOCKET_ID,
        expectedWorldVersion: world.worldVersion,
      }, physicalContext);
      if (!result.ok) return { physicalWorld: world, message: `Installation impossible : ${result.error.message}` };
      repaired = true;
      return {
        physicalWorld: result.state,
        flags: { ...current.flags, district_relay_repaired: true },
        quests: { ...current.quests, district_relay: 'complete' },
        reputation: { ...current.reputation, reseau: Math.min(1_000, current.reputation.reseau + 2) },
        currency: Math.min(MAX_CURRENCY, current.currency + 5),
        message: 'Noyau du kit installé dans le socket du relais · circuit rétabli · +2 réputation Réseau · +5 jetons. La balise s’allume au loin.',
      };
    });
    return repaired;
  },
  startQuest: id => set(s => {
    if (id !== 'district_relay') return { quests: { ...s.quests, [id]: 'active' } };
    if (s.quests[id] === 'complete') return {};
    const previousCourierJob = s.physicalWorld.haulingJobs?.basse_rive_scrap_courier_job;
    const alreadySuppliedScrap = countPhysicalItems(s.physicalWorld, BUD_BACKPACK_ID, 'ferraille')
      + countPhysicalItems(s.physicalWorld, REPAIR_BENCH_INPUT_ID, 'ferraille') >= 2
      || previousCourierJob?.phase === 'completed';
    const assignment = alreadySuppliedScrap
      ? { ok: true as const, state: s.physicalWorld, alreadyAssigned: true }
      : assignBasseRiveScrapCourier(s.physicalWorld, physicalContext);
    const courierResidents = s.economy.community.residents.map(resident => resident.id !== 'mireille-mendiante' ? resident : ({
      ...resident,
      ...(alreadySuppliedScrap ? {} : { workplace: 'Atelier de réparation de Basse-Rive' }),
      activity: alreadySuppliedScrap ? (previousCourierJob?.phase === 'completed' ? 'a déjà livré la ferraille à l’établi' : 'la ferraille est déjà acheminée vers l’établi')
        : assignment.ok ? 'prépare le transport de ferraille vers l’établi' : resident.activity,
      workforceState: alreadySuppliedScrap ? 'off_shift' as const : assignment.ok ? 'hauling' as const : 'blocked' as const,
      workforceReason: alreadySuppliedScrap ? (previousCourierJob?.phase === 'completed' ? 'La course physique a déjà été livrée.' : 'La ferraille requise est déjà dans le sac de BUD ou le buffer de l’établi.')
        : assignment.ok ? 'Course physique assignée par le magasinier de Basse-Rive.' : assignment.error ?? 'Transport non disponible.',
    }));
    const economy = assignment.ok ? { ...s.economy, community: { ...s.economy.community, residents: courierResidents } } : s.economy;
    return {
      quests: { ...s.quests, [id]: 'active' },
      physicalWorld: assignment.state,
      economy,
      message: alreadySuppliedScrap
        ? (previousCourierJob?.phase === 'completed' ? 'Mission logistique · Mireille a déjà livré la ferraille. Récupère une capsule à Serre 7 puis apporte-la à l’atelier.' : 'Mission logistique · la ferraille a déjà été récupérée et attend dans le sac ou à l’établi. Récupère une capsule à Serre 7 puis apporte-la à l’atelier.')
        : assignment.ok
          ? (assignment.alreadyAssigned ? 'Mireille a déjà reçu la course de ferraille ; elle poursuit son trajet.' : 'Mission logistique confiée à Mireille · elle va récupérer la ferraille et la porter à l’établi. Suis son trajet dans le village.')
          : `Nora t’a confié le relais, mais le transport autonome n’a pas pu être planifié : ${assignment.error}`,
    };
  }),
  advanceWorldHour: () => set(s => {
    const activeQuestIds = Object.entries(s.quests).filter(([, status]) => status === 'active').map(([questId]) => questId);
    const automation = advancePhysicalWorldWithAutomation(s.physicalWorld, physicalContext, { activeQuestIds });
    const economyAdvanced = advanceEconomyHour(s.economy);
    const newDay = economyAdvanced.day > s.economy.day;
    const courierJob = Object.values(automation.state.haulingJobs ?? {}).find(job => job.id === 'basse-rive-scrap-courier-job');
    const courierResidentState = courierJob?.phase === 'to-source' || courierJob?.phase === 'to-destination'
      ? { workforceState: 'hauling' as const, activity: courierJob.phase === 'to-source' ? 'marche vers la palette de ferraille' : 'transporte la ferraille vers l’établi', workforceReason: 'Course physique suivie par la simulation et les itinéraires piétons.' }
      : courierJob?.phase === 'blocked'
        ? { workforceState: 'blocked' as const, activity: 'cherche à dégager le transport', workforceReason: courierJob.blockedReason ?? 'Trajet bloqué.' }
        : courierJob?.phase === 'completed'
          ? { workforceState: 'off_shift' as const, activity: 'a livré la ferraille à l’établi', workforceReason: 'Course terminée ; les objets sont déposés dans le buffer réel de l’atelier.' }
          : null;
    const economy = courierResidentState ? {
      ...economyAdvanced,
      community: { ...economyAdvanced.community, residents: economyAdvanced.community.residents.map(resident =>
        resident.id === 'mireille-mendiante' ? { ...resident, ...courierResidentState } : resident) },
    } : economyAdvanced;
    return { economy, physicalWorld: automation.state, currency: newDay ? Math.min(MAX_CURRENCY, s.currency + 1) : s.currency,
      ...(automation.failures.length ? { message: `Logistique / atelier bloqué : ${automation.failures[0].message}` } : {}) };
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
  hydrate: data => set(s => ({ ...s, ...data, dialogue: null, activeResident:null, economy: data.economy ?? s.economy, npcBonds: data.npcBonds ?? s.npcBonds, conquest:data.conquest ?? s.conquest, transactionReceipts:data.transactionReceipts ?? s.transactionReceipts, physicalWorld:data.physicalWorld ?? s.physicalWorld })),
}));
