import { create } from 'zustand';
import type { Faction, QuestStatus, ZoneId, ConquestData } from './types';
import { meetVillageResident, chooseVillageResponse, type VillageKey, type VillageChoice, type Material } from '../simulation/villages';
import { buildRecruitmentOffice, hireItinerantForPost, hireItinerantAutomatically, setResidentWorkPriority, BASSE_RIVE_COURIER_POST_ID } from '../simulation/villageEmployment';
import { createWorkshopOrder as createWorkshopOrderCommand, changeWorkshopOrderState, type WorkshopOrderAction } from '../simulation/workshopOrders';
import { initialEconomy, advanceEconomyHour, type EconomyState } from '../simulation/economy';
import { defaultBonds, meetNpc, chooseNpcResponse, npcReaction, type NpcBond, type NpcId, type Mood } from '../simulation/social';
import { addInventoryItem, removeInventoryItem } from '../systems/inventory/inventory';
import { executeVillageTrade, MAX_CURRENCY } from '../systems/economy/trade';
import { executeWorkshopCraft, type WorkshopId } from '../systems/inventory/workshopCrafting';
import { depositSettlementMaterial, withdrawSettlementMaterial, reserveMaterial, releaseMaterialReservation, completeWorkshopBatch, type CompleteWorkshopBatchCommand } from '../simulation/materialLedger';
import { executeTransferItem, getReservedItemQuantity, matchesPhysicalRecipeInput, type PhysicalWorldEvent, type PhysicalWorldState } from '../simulation/physicalWorldCore';
import { advancePhysicalWorldWithAutomation } from '../simulation/physicalWorldAutomation';
import { assignBasseRiveScrapCourier } from '../simulation/physicalWorldHauling';
import { executeConsumeItem, executePhysicalWorldDomainCommand, executePlaceConstructionBlock } from '../simulation/physicalWorldCommands';
import { createBasseRivePhysicalWorld, ensureBasseRiveCourierInfrastructure, provisionBasseRiveCourierCartForResident, BASSE_RIVE_COURIER_RESIDENT_ID, BUD_ACTOR_ID, BUD_BACKPACK_ID, GREENHOUSE_CAPSULE_WORLD_ITEM_ID, REPAIR_BENCH_ID, REPAIR_BENCH_INPUT_ID, REPAIR_BENCH_OUTPUT_ID, REPAIR_RECIPE_ID, REPAIR_RELAY_SOCKET_ID, REPAIR_WORK_ORDER_ID, SCRAP_WORLD_ITEM_ID } from '../simulation/physicalWorldFactory';
import { applyPhysicalCompostToPlot, harvestPhysicalCrop, HEMP_CULTIVAR_ID, HEMP_FRESH_STALK_DEFINITION_ID, HEMP_PLOT_ID, HEMP_RAW_SEED_DEFINITION_ID, HEMP_CLEANED_SEED_DEFINITION_ID, HEMP_SEED_CHAFF_DEFINITION_ID, HEMP_SEED_DEFINITION_ID, HEMP_SEED_WORLD_ITEM_ID, plantPhysicalCrop } from '../simulation/physicalAgriculture';
import { PHYSICAL_COMPOST_ITEM_ID } from '../simulation/physicalCompostTypes';
import { PHYSICAL_COMPOST_EQUIPMENT_CONTAINER_ID, PHYSICAL_COMPOST_GARDEN_TOOL_ID, PHYSICAL_COMPOST_STATION_ID, PHYSICAL_COMPOST_WATER_DRAW_MILLILITRES, PHYSICAL_COMPOST_WATER_ITEM_ID, PHYSICAL_COMPOST_WATER_VESSEL_ID, drawPhysicalCompostWater, hydratePhysicalCompostBatch, turnPhysicalCompostBatch } from '../simulation/physicalOrganicCompost';
import { createBasseRivePhysicalCommandContext } from '../simulation/physicalWorldSpatial';
import { BASSE_RIVE_HEMP_MARKET_ID, buyPhysicalHempListing, getPhysicalHempMarketBalance, sellPhysicalHempItem } from '../simulation/physicalHempCommerce';
import { HEMP_SEED_HEARTS_ID, HEMP_SEED_HULLS_ID, HEMP_SEED_OIL_ID, HEMP_SEED_CAKE_ID, HEMP_SEED_BUTTER_ID, HEMP_SEED_PROTEIN_FLOUR_ID, HEMP_SEED_HULL_FLOUR_ID, HEMP_SEED_PROCESSING_FINES_ID, HEMP_SEED_GALETTE_ID, HEMP_RETTED_STALK_ID, HEMP_DRY_STALK_ID, HEMP_LONG_BAST_FIBRE_ID, HEMP_TOW_FIBRE_ID, HEMP_DECORTICATION_HURD_ID, HEMP_DECORTICATION_DUST_ID, HEMP_FINE_YARN_ID, HEMP_STANDARD_YARN_ID, HEMP_SPINNING_WASTE_ID, HEMP_FINE_CORDAGE_ID, HEMP_STANDARD_CORDAGE_ID, HEMP_CORDAGE_WASTE_ID, HEMP_CARDED_TOW_ID, HEMP_CARDING_FINES_ID, HEMP_WET_PAPER_PULP_ID, HEMP_PAPER_SHEET_ID, HEMP_PAPER_TRIMMINGS_ID, HEMP_PAPER_WATER_RESERVOIR_ID } from '../simulation/physicalHempIndustry';
import { ensurePhysicalHouseholdFoodInfrastructure } from '../simulation/physicalHouseholdFood';
import { ensurePhysicalHouseholdGoodsInfrastructure, BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_ID } from '../simulation/physicalHouseholdGoods';
import { getPhysicalHouseholdGoodsCategory } from '../simulation/physicalHouseholdGoodsPricing';
import { HEMP_LIME_BINDER_ID, HEMP_LIME_BINDER_PALLET_ID, HEMP_LIME_CLEAN_HURD_ID, HEMP_LIME_CLEANING_FINES_ID, HEMP_LIME_CURED_BLOCK_ID, HEMP_LIME_SITE_STAGING_ID, HEMP_LIME_WALL_SITE_ID, HEMP_LIME_WATER_RESERVOIR_ID, HEMP_LIME_WET_BLOCK_ID, HEMP_LIME_WET_MIX_ID } from '../simulation/physicalHempConstruction';
type PlayerPosition = readonly [number, number, number];
const physicalContext = createBasseRivePhysicalCommandContext();
const PHYSICAL_WORLD_ITEM_DEFINITIONS = new Set(['ferraille', 'capsule_graines', 'kit_reparation', HEMP_SEED_DEFINITION_ID, HEMP_RAW_SEED_DEFINITION_ID, HEMP_CLEANED_SEED_DEFINITION_ID, HEMP_SEED_CHAFF_DEFINITION_ID, HEMP_FRESH_STALK_DEFINITION_ID, HEMP_SEED_HEARTS_ID, HEMP_SEED_HULLS_ID, HEMP_SEED_OIL_ID, HEMP_SEED_CAKE_ID, HEMP_SEED_BUTTER_ID, HEMP_SEED_PROTEIN_FLOUR_ID, HEMP_SEED_HULL_FLOUR_ID, HEMP_SEED_PROCESSING_FINES_ID, HEMP_SEED_GALETTE_ID, HEMP_RETTED_STALK_ID, HEMP_DRY_STALK_ID, HEMP_LONG_BAST_FIBRE_ID, HEMP_TOW_FIBRE_ID, HEMP_DECORTICATION_HURD_ID, HEMP_DECORTICATION_DUST_ID, HEMP_FINE_YARN_ID, HEMP_STANDARD_YARN_ID, HEMP_SPINNING_WASTE_ID, HEMP_FINE_CORDAGE_ID, HEMP_STANDARD_CORDAGE_ID, HEMP_CORDAGE_WASTE_ID, HEMP_CARDED_TOW_ID, HEMP_CARDING_FINES_ID, HEMP_WET_PAPER_PULP_ID, HEMP_PAPER_SHEET_ID, HEMP_PAPER_TRIMMINGS_ID, PHYSICAL_COMPOST_ITEM_ID, PHYSICAL_COMPOST_WATER_ITEM_ID, HEMP_LIME_CLEAN_HURD_ID, HEMP_LIME_CLEANING_FINES_ID, HEMP_LIME_BINDER_ID, HEMP_LIME_WET_MIX_ID, HEMP_LIME_WET_BLOCK_ID, HEMP_LIME_CURED_BLOCK_ID]);

function movePhysicalActor(
  world: PhysicalWorldState,
  position?: PlayerPosition,
  minimumDisplacementMetres = 0.015,
): PhysicalWorldState {
  if (!position || position.length !== 3 || !position.every(Number.isFinite)
      || !Number.isFinite(minimumDisplacementMetres) || minimumDisplacementMetres < 0) return world;
  const actor = world.actors[BUD_ACTOR_ID];
  if (!actor) return world;
  if (Math.hypot(actor.position.x - position[0], actor.position.y - position[1], actor.position.z - position[2]) < minimumDisplacementMetres) return world;
  return {
    ...world,
    worldVersion: world.worldVersion + 1,
    actors: { ...world.actors, [BUD_ACTOR_ID]: { ...actor, position: { x: position[0], y: position[1], z: position[2] } } },
  };
}

function nextPhysicalCommandId(world: PhysicalWorldState, action: string): string {
  return `basse-rive:${action}:${world.worldTick}:${world.worldVersion}`;
}

function syncBudPhysicalPurse(world: PhysicalWorldState, currency: number): PhysicalWorldState {
  if (!world.commerce) return world;
  const balanceMinorUnits = Math.max(0, Math.min(99_999_900, Math.round(currency * 100)));
  if (world.commerce.walletsMinorUnits[BUD_ACTOR_ID] === balanceMinorUnits) return world;
  return {
    ...world,
    worldVersion: world.worldVersion + 1,
    commerce: { ...world.commerce, walletsMinorUnits: { ...world.commerce.walletsMinorUnits, [BUD_ACTOR_ID]: balanceMinorUnits } },
  };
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

export interface GameState {
  stress: number; satiety: number; currency: number; zone: ZoneId; economy: EconomyState; conquest: ConquestData; npcBonds: Record<NpcId, NpcBond>; activeNpc: NpcId | null; activeNpcMood: Mood | null; activeNpcLine: string; attributes: { densite: number; aura: number; vivacite: number; empathie: number; debrouillardise: number };
  inventory: { id: string; count: number }[]; physicalWorld: PhysicalWorldState; transactionReceipts: string[];
  quests: Record<string, QuestStatus>; reputation: Record<Faction, number>;
  activeResident: string | null; activePhysicalPantryId: string | null; activePhysicalCartId: string | null; flags: Record<string, boolean>; dialogue: string | null; message: string;
  addItem: (id: string, count?: number) => void; removeItem: (id: string, count?: number) => void;
  collectWorldItem: (itemId: string, position?: PlayerPosition, commandId?: string) => boolean;
  collectGreenhouseCapsule: (position?: PlayerPosition) => boolean; activateGreenhouseValve: () => boolean;
  collectHempSeeds: (position?: PlayerPosition) => boolean; collectHarvestedHempSeeds: (position?: PlayerPosition) => boolean;
  sellPhysicalHempItem: (itemId: string, quantity: number, position?: PlayerPosition) => boolean;
  buyPhysicalHempListing: (listingId: string, quantity: number, position?: PlayerPosition) => boolean;
  eatPhysicalHempFood: (itemId: string, position?: PlayerPosition) => boolean;
  collectHempIndustryProduct: (workstationId: string, position?: PlayerPosition) => boolean;
  turnPhysicalCompost: (position?: PlayerPosition) => boolean;
  stockPhysicalCompostEquipment: (position?: PlayerPosition) => boolean;
  stockPhysicalPaperWaterReservoir: (position?: PlayerPosition) => boolean;
  stockPhysicalHempLimeSupplies: (position?: PlayerPosition) => boolean;
  placePhysicalHempLimeWallBlock: (position?: PlayerPosition) => boolean;
  drawPhysicalCompostWater: (position?: PlayerPosition) => boolean;
  hydratePhysicalCompost: (position?: PlayerPosition) => boolean;
  depositHempIndustryInput: (workstationId: string, position?: PlayerPosition) => boolean;
  plantHempSeed: (position?: PlayerPosition) => boolean; harvestHempCrop: (position?: PlayerPosition) => boolean; harvestHempCropAtPlot: (plotId: string, position?: PlayerPosition) => boolean; applyCompostToHempPlot: (position?: PlayerPosition) => boolean; collectHempStalks: (position?: PlayerPosition) => boolean;
  collectDistrictScrap: (position?: PlayerPosition) => boolean; craftRepairKit: (position?: PlayerPosition) => boolean; craftAtWorkshop: (workshop: WorkshopId, transactionId: string) => boolean;
  openPhysicalHouseholdPantry: (containerId: string, position?: PlayerPosition) => boolean; closePhysicalHouseholdPantry: () => void;
  openPhysicalCartInventory: (containerId: string) => boolean; closePhysicalCartInventory: () => void;
  transferPhysicalCartItem: (itemId: string, quantity: number, direction: 'to-cart' | 'to-backpack') => boolean;
  setHouseholdShoppingMode: (containerId: string, mode: 'paid-market' | 'cooperative-ration') => boolean; setFlag: (id: string, value: boolean) => void; signVillagePact: (id: VillageKey) => boolean; constructEmploymentOffice: (village: VillageKey) => boolean; hireResidentForPost: (village: VillageKey, postId: string) => boolean; hireResidentAutomatically: (village: VillageKey) => boolean; setWorkPriority: (residentId: string, priority: number) => boolean; createWorkshopOrder: (residentId: string, recipeId: string, targetBatches: number, priority: number) => boolean; setWorkshopOrderAction: (orderId: string, action: WorkshopOrderAction) => boolean; meetResident:(id:string)=>void; chooseResident:(choice:VillageChoice)=>void; tradeVillage:(transactionId:string,village:VillageKey,good:Material,side:'buy'|'sell')=>boolean;
  depositVillageStock:(transactionId:string,village:VillageKey,locationId:string,material:Material,amount:number)=>boolean;
  withdrawVillageStock:(transactionId:string,village:VillageKey,locationId:string,material:Material,amount:number)=>boolean;
  reservePhysicalMaterial:(reservationId:string,locationId:string,material:Material,amount:number,purpose:string)=>boolean;
  releasePhysicalMaterial:(reservationId:string)=>boolean;
  completeWorkshopBatch:(command:CompleteWorkshopBatchCommand)=>boolean;
  setPlayerPosition: (position: PlayerPosition) => void;
  setZone: (zone: ZoneId) => void; repairRelay: (position?: PlayerPosition) => boolean; useItem: (id: string, position?: PlayerPosition) => boolean;
  startQuest: (id: string) => void; completeQuest: (id: string) => void; advanceWorldHour: () => void; meetNpc: (id: NpcId) => void; chooseNpc: (choice: 'help'|'honest'|'trade'|'rude'|'promise') => void;
  setDialogue: (id: string | null) => void; applyChoice: (effect?: string, next?: string) => void;
  setMessage: (message: string) => void; hydrate: (data: Partial<GameState>) => void;
}
const initialEconomyState = initialEconomy();
const initialFoodWorld = ensurePhysicalHouseholdFoodInfrastructure(createBasseRivePhysicalWorld().state, initialEconomyState.community.residents);
const initialPhysicalWorld = ensurePhysicalHouseholdGoodsInfrastructure(initialFoodWorld);

export const useGameStore = create<GameState>((set, get) => ({
  stress: 12, satiety: 70, currency: 8, zone: 'serre7', economy: initialEconomyState, conquest:{influence:0,allied:{val_morne:false,basse_rive:false,hautes_tiges:false}}, npcBonds: defaultBonds(), activeNpc: null, activeNpcMood: null, activeNpcLine: '', attributes: { densite: 1, aura: 1, vivacite: 1, empathie: 1, debrouillardise: 1 }, inventory: [], physicalWorld: initialPhysicalWorld, transactionReceipts: [],
  quests: { serre7_pompe: 'not_started', premiers_reperes: 'active', district_relay: 'not_started', conquete_chanvriere:'active' },
  reputation: { botanistes: 0, reseau: 0, collectif: 0, sanitaire: 0 },
  activeResident:null, activePhysicalPantryId: null, activePhysicalCartId: null, flags: {}, dialogue: null, message: 'Serre 7 · Quelque chose remue dans les feuilles…',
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
  collectWorldItem: (itemId, position, commandId) => {
    let collected = false;
    set(s => {
      // A caller retrying a completed interaction must reach the core receipt
      // before checking the item's current location or moving Bud again.
      const previousReceipt = commandId ? s.physicalWorld.receipts[commandId] : undefined;
      if (previousReceipt) {
        const matchingPickupEvent = s.physicalWorld.events.some(event =>
          event.commandId === previousReceipt.commandId
          && event.type === 'ItemPickedUp'
          && event.itemId === itemId
          && previousReceipt.eventIds.includes(event.eventId),
        );
        if (!matchingPickupEvent) {
          return { message: 'Cette clé ne correspond pas à un reçu de ramassage pour cet objet.' };
        }
        const replay = executeTransferItem(s.physicalWorld, {
          type: 'transfer-item',
          commandId: previousReceipt.commandId,
          actorId: BUD_ACTOR_ID,
          itemId,
          quantity: previousReceipt.movedQuantity ?? 1,
          destinationContainerId: BUD_BACKPACK_ID,
          expectedWorldVersion: previousReceipt.resultingWorldVersion - 1,
        }, physicalContext);
        if (!replay.ok) {
          return { message: `Impossible de rejouer cette commande : ${replay.error.message}` };
        }
        if (!replay.receipt.replayed) {
          return { message: 'La commande n’a pas été reconnue comme un rejeu.' };
        }
        collected = true;
        return { message: 'Commande de ramassage déjà appliquée · aucun transfert supplémentaire.' };
      }

      const world = movePhysicalActor(s.physicalWorld, position);
      const item = world.items[itemId];
      if (!item) return { message: 'Objet physique introuvable.' };
      if (item.location.kind !== 'world') {
        return { message: 'Cet objet n’est plus disponible au sol. Vérifie ton sac ou son emplacement.' };
      }
      const transfer = executeTransferItem(world, {
        type: 'transfer-item',
        commandId: commandId ?? nextPhysicalCommandId(world, `collect-world-item:${item.id}`),
        actorId: BUD_ACTOR_ID,
        itemId: item.id,
        quantity: item.quantity,
        destinationContainerId: BUD_BACKPACK_ID,
        expectedWorldVersion: world.worldVersion,
      }, physicalContext);
      if (!transfer.ok) {
        return {
          ...(world !== s.physicalWorld ? { physicalWorld: world } : {}),
          message: `Impossible de ramasser cet objet : ${transfer.error.message}`,
        };
      }
      collected = true;
      return {
        physicalWorld: transfer.state,
        message: `Objet récupéré · ${item.quantity} unité(s) de ${item.definitionId} dans la sacoche.`,
      };
    });
    return collected;
  },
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
  collectHempSeeds: position => {
    let collected = false;
    set(s => {
      let world = movePhysicalActor(s.physicalWorld, position);
      const seeds = world.items[HEMP_SEED_WORLD_ITEM_ID];
      if (!seeds || seeds.location.kind !== 'world') return { physicalWorld: world, message: 'Le sac de semences a déjà été récupéré. Vérifie ta sacoche.' };
      const result = executeTransferItem(world, {
        type: 'transfer-item', commandId: nextPhysicalCommandId(world, 'collect-hemp-seeds'), actorId: BUD_ACTOR_ID,
        itemId: seeds.id, quantity: seeds.quantity, destinationContainerId: BUD_BACKPACK_ID, expectedWorldVersion: world.worldVersion,
      }, physicalContext);
      if (!result.ok) return { physicalWorld: world, message: `Impossible de récupérer les semences : ${result.error.message}` };
      collected = true;
      return { physicalWorld: result.state, message: `Semences de chanvre récupérées · ${seeds.quantity} graines physiques dans la sacoche. Approche-toi de la parcelle pilote pour en planter une.` };
    });
    return collected;
  },
  collectHarvestedHempSeeds: position => {
    let collected = false;
    set(s => {
      let world = movePhysicalActor(s.physicalWorld, position);
      const actor = world.actors[BUD_ACTOR_ID];
      const candidates = Object.values(world.items).filter(item => item.definitionId === HEMP_RAW_SEED_DEFINITION_ID && item.location.kind === 'world')
        .map(item => ({ item, point: item.interactionPosition ?? (item.location.kind === 'world' ? item.location.position : actor.position) }))
        .sort((a, b) => Math.hypot(a.point.x - actor.position.x, a.point.z - actor.position.z) - Math.hypot(b.point.x - actor.position.x, b.point.z - actor.position.z) || a.item.id.localeCompare(b.item.id));
      const candidate = candidates.find(entry => Math.hypot(entry.point.x - actor.position.x, entry.point.z - actor.position.z) <= actor.interactionRangeMetres + 0.035);
      if (!candidate) return { physicalWorld: world, message: 'Aucun lot de graines brutes à portée. Les graines peuvent aussi être ramassées automatiquement par la logistique.' };
      const transfer = executeTransferItem(world, {
        type: 'transfer-item', commandId: nextPhysicalCommandId(world, `collect-hemp-grain:${candidate.item.id}`),
        actorId: BUD_ACTOR_ID, itemId: candidate.item.id, quantity: candidate.item.quantity,
        destinationContainerId: BUD_BACKPACK_ID, expectedWorldVersion: world.worldVersion,
      }, physicalContext);
      if (!transfer.ok) return { physicalWorld: world, message: `Les graines ne peuvent pas être transportées : ${transfer.error.message}` };
      collected = true;
      world = transfer.state;
      return { physicalWorld: world, message: `Graines de chanvre récupérées · ${candidate.item.quantity} unités brutes, lot ${candidate.item.lotId ?? 'sans identifiant'}. Elles doivent être séchées et nettoyées avant le pressage ou le semis.` };
    });
    return collected;
  },
  depositHempIndustryInput: (workstationId, position) => {
    let deposited = false;
    set(s => {
      let world = movePhysicalActor(s.physicalWorld, position);
      const workstation = world.workstations?.[workstationId];
      const input = workstation ? world.containers[workstation.inputContainerId] : undefined;
      const recipeIds = workstation?.autoSupply?.recipeIds?.length
        ? workstation.autoSupply.recipeIds
        : [workstation?.autoSupply?.recipeId ?? (workstation ? Object.values(world.recipes ?? {}).find(candidate => candidate.stationTags.some(tag => workstation.tags.includes(tag)))?.id : undefined)].filter((id): id is string => !!id);
      const recipes = recipeIds.map(id => world.recipes?.[id]).filter((recipe): recipe is NonNullable<typeof recipe> => !!recipe);
      if (!workstation || !input || recipes.length === 0) return { physicalWorld: world, message: 'Atelier ou recette introuvable.' };
      const activeOrder = Object.values(world.workOrders ?? {}).find(order => order.workstationId === workstationId
        && order.status !== 'completed' && order.status !== 'cancelled');
      if (activeOrder) return { physicalWorld: world, message: `Un ordre ${activeOrder.status} réserve déjà cette machine.` };
      for (const recipe of recipes) for (const requirement of recipe.inputs) {
        const buffered = input.itemIds.reduce((sum, id) => {
          const item = world.items[id];
          return sum + (item?.definitionId === requirement.definitionId && matchesPhysicalRecipeInput(item, requirement)
            && item.location.kind === 'container' && item.location.containerId === input.id ? item.quantity : 0);
        }, 0);
        const inbound = Object.values(world.haulingJobs ?? {}).reduce((sum, job) => {
          if (job.destinationContainerId !== input.id || !['to-source', 'to-destination', 'blocked'].includes(job.phase)) return sum;
          const reservedItem = world.items[job.itemId];
          return sum + (reservedItem?.definitionId === requirement.definitionId && matchesPhysicalRecipeInput(reservedItem, requirement) ? job.quantity : 0);
        }, 0);
        const missing = Math.max(0, requirement.quantity - buffered - inbound);
        if (missing <= 0) continue;
        const itemId = world.containers[BUD_BACKPACK_ID]?.itemIds.find(id => {
          const item = world.items[id];
          return item?.definitionId === requirement.definitionId && matchesPhysicalRecipeInput(item, requirement);
        });
        if (!itemId) continue;
        const item = world.items[itemId];
        const quantity = Math.min(item.quantity, missing);
        const transfer = executeTransferItem(world, {
          type: 'transfer-item', commandId: nextPhysicalCommandId(world, `deposit-hemp-input:${workstationId}:${itemId}`),
          actorId: BUD_ACTOR_ID, itemId, quantity, destinationContainerId: input.id, expectedWorldVersion: world.worldVersion,
        }, physicalContext);
        if (!transfer.ok) return { physicalWorld: world, message: `Dépôt refusé : ${transfer.error.message}` };
        deposited = true;
        world = transfer.state;
        return { physicalWorld: world, message: `Intrant livré à l'atelier · ${item.definitionId} × ${quantity}. Le contrôleur démarrera la recette si tous les ingrédients et les capacités sont disponibles.` };
      }
      const requested = recipes.flatMap(recipe => recipe.inputs.map(requirement => {
        const total = input.itemIds.reduce((sum, id) => {
          const item = world.items[id];
          return sum + (item?.definitionId === requirement.definitionId && matchesPhysicalRecipeInput(item, requirement) ? item.quantity : 0);
        }, 0);
        return `${requirement.definitionId}: ${Math.max(0, requirement.quantity - total)} manquant(s)`;
      })).join(' · ');
      return { physicalWorld: world, message: `Aucun intrant compatible dans ta sacoche ou les besoins sont déjà couverts. ${requested}` };
    });
    return deposited;
  },
  collectHempIndustryProduct: (workstationId, position) => {
    let collected = false;
    set(s => {
      let world = movePhysicalActor(s.physicalWorld, position);
      const workstation = world.workstations?.[workstationId];
      const output = workstation ? world.containers[workstation.outputContainerId] : undefined;
      if (!workstation || !output) return { physicalWorld: world, message: 'Atelier de transformation introuvable.' };
      const itemId = output.itemIds.find(id => {
        const item = world.items[id];
        if (!item || item.location.kind !== 'container' || item.location.containerId !== output.id) return false;
        if (workstationId !== PHYSICAL_COMPOST_STATION_ID || item.definitionId !== PHYSICAL_COMPOST_ITEM_ID) return true;
        const batch = world.organicCompost?.batches[item.id];
        return batch?.stage === 'mature' && !['contaminated', 'rejected'].includes(batch.contaminationGrade);
      });
      if (!itemId) {
        const running = Object.values(world.workOrders ?? {}).find(order => order.workstationId === workstationId && order.status === 'running');
        const pending = world.containers[workstation.inputContainerId]?.itemIds.length ?? 0;
        if (workstationId === PHYSICAL_COMPOST_STATION_ID) {
          const batches = output.itemIds.flatMap(id => {
            const batch = world.organicCompost?.batches[id];
            return batch ? [batch] : [];
          });
          const quarantined = batches.find(batch => batch.stage === 'quarantined');
          const active = batches.find(batch => batch.stage === 'active' || batch.stage === 'curing');
          if (quarantined) return { physicalWorld: world, message: `Lot en quarantaine · ${quarantined.contaminationGrade}. Le sac reste isolé et ne peut pas être épandu.` };
          if (active) return { physicalWorld: world, message: `Compost en ${active.stage === 'active' ? 'fermentation active' : 'maturation finale'} · ${Math.round(active.maturityPercent)}% · humidité ${Math.round(active.moisturePercent)}% · ${Math.round(active.temperatureC)} °C. Retourne le tas avec un outil de jardinage, puis attends sa maturité.` };
        }
        return { physicalWorld: world, message: running
          ? `Machine en production · échéance dans ${Math.max(0, running.dueTick - world.worldTick)} ticks de simulation.`
          : pending ? 'La matière est dans le bac d’entrée ; le contrôleur va démarrer la recette si les outils et la capacité de sortie sont disponibles.'
            : 'Aucun produit fini. La machine attend la matière première ou un transporteur.' };
      }
      const item = world.items[itemId];
      const transfer = executeTransferItem(world, {
        type: 'transfer-item', commandId: nextPhysicalCommandId(world, `collect-hemp-product:${workstationId}:${itemId}`),
        actorId: BUD_ACTOR_ID, itemId, quantity: item.quantity,
        destinationContainerId: BUD_BACKPACK_ID, expectedWorldVersion: world.worldVersion,
      }, physicalContext);
      if (!transfer.ok) return { physicalWorld: world, message: `Produit non récupéré : ${transfer.error.message}` };
      collected = true;
      return { physicalWorld: transfer.state, message: `Produit physique récupéré · ${item.definitionId} × ${item.quantity} · lot ${item.lotId ?? 'sans lot'} conservé dans ta sacoche.` };
    });
    return collected;
  },
  sellPhysicalHempItem: (itemId, quantity, position) => {
    let sold = false;
    set(s => {
      const world = movePhysicalActor(s.physicalWorld, position);
      const category = getPhysicalHouseholdGoodsCategory(world.definitions[world.items[itemId]?.definitionId ?? '']);
      const marketId = category ? BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_ID : BASSE_RIVE_HEMP_MARKET_ID;
      const result = sellPhysicalHempItem(world, {
        transactionId: nextPhysicalCommandId(world, `market-sell:${itemId}`),
        actorId: BUD_ACTOR_ID,
        itemId,
        quantity,
        sourceContainerId: BUD_BACKPACK_ID,
        marketId,
        expectedWorldVersion: world.worldVersion,
        dayOfYear: s.economy.day,
      }, physicalContext);
      if (!result.ok) return { physicalWorld: world, message: `Vente refusée : ${result.error.message}` };
      sold = true;
      const balance = getPhysicalHempMarketBalance(result.state, BUD_ACTOR_ID);
      const marketLabel = category ? 'le magasin des foyers' : 'le comptoir coopératif du chanvre';
      return { physicalWorld: result.state, currency: balance / 100, message: `Vente physique enregistrée · ${result.receipt.movedQuantity ?? quantity} unité(s) · ${(balance / 100).toFixed(2)} jetons disponibles. Le même lot est maintenant sur ${marketLabel}.` };
    });
    return sold;
  },
  buyPhysicalHempListing: (listingId, quantity, position) => {
    let bought = false;
    set(s => {
      const world = movePhysicalActor(s.physicalWorld, position);
      const result = buyPhysicalHempListing(world, {
        transactionId: nextPhysicalCommandId(world, `market-buy:${listingId}`),
        actorId: BUD_ACTOR_ID,
        listingId,
        quantity,
        destinationContainerId: BUD_BACKPACK_ID,
        expectedWorldVersion: world.worldVersion,
      }, physicalContext);
      if (!result.ok) return { physicalWorld: world, message: `Achat refusé : ${result.error.message}` };
      bought = true;
      const balance = getPhysicalHempMarketBalance(result.state, BUD_ACTOR_ID);
      return { physicalWorld: result.state, currency: balance / 100, message: `Achat physique effectué · ${result.receipt.movedQuantity ?? quantity} unité(s) et lot conservé dans ta sacoche. Solde : ${(balance / 100).toFixed(2)} jetons.` };
    });
    return bought;
  },
  eatPhysicalHempFood: (itemId, position) => {
    let eaten = false;
    set(s => {
      const world = movePhysicalActor(s.physicalWorld, position);
      const item = world.items[itemId];
      const definition = item ? world.definitions[item.definitionId] : undefined;
      if (!item || item.location.kind !== 'container' || item.location.containerId !== BUD_BACKPACK_ID
          || !definition?.tags.includes('food')) return { physicalWorld: world, message: 'Repas impossible · cet objet alimentaire doit être dans ta sacoche.' };
      if (s.satiety >= 99.5) return { physicalWorld: world, message: 'Tu es déjà rassasié. Garde ce repas pour plus tard.' };
      const result = executeConsumeItem(world, {
        type: 'consume-item', commandId: nextPhysicalCommandId(world, `eat:${itemId}`), actorId: BUD_ACTOR_ID,
        itemId, sourceContainerId: BUD_BACKPACK_ID, quantity: 1, reason: 'meal-consumed', expectedWorldVersion: world.worldVersion,
      }, physicalContext);
      if (!result.ok) return { physicalWorld: world, message: `Repas impossible : ${result.error.message}` };
      eaten = true;
      const satiety = Math.min(100, s.satiety + (item.definitionId === HEMP_SEED_GALETTE_ID ? 28 : 20));
      const consumedItemId = result.receipt.movedItemId ?? item.id;
      const event: PhysicalWorldEvent = {
        schemaVersion: 1,
        eventId: `event:${result.receipt.commandId}:food`,
        commandId: result.receipt.commandId,
        sequence: result.state.events.length + 1,
        worldTick: result.state.worldTick,
        type: 'FoodConsumed',
        actorId: BUD_ACTOR_ID,
        itemId: consumedItemId,
        quantity: 1,
        entityIds: [consumedItemId],
      };
      const receipt = result.state.receipts[result.receipt.commandId];
      const foodWorld: PhysicalWorldState = {
        ...result.state,
        worldVersion: result.state.worldVersion + 1,
        events: [...result.state.events, event],
        receipts: { ...result.state.receipts, [result.receipt.commandId]: {
          ...receipt, eventIds: [...receipt.eventIds, event.eventId], resultingWorldVersion: result.state.worldVersion + 1,
        } },
      };
      return { physicalWorld: foodWorld, satiety, message: `Repas consommé · ${definition.id.replaceAll('_', ' ')} · satiété ${Math.round(satiety)}%. Le même objet est marqué consommé dans le registre physique.` };
    });
    return eaten;
  },
  openPhysicalHouseholdPantry: (containerId, position) => {
    let opened = false;
    set(s => {
      const world = movePhysicalActor(s.physicalWorld, position);
      const household = Object.values(world.householdFood?.households ?? {})
        .find(candidate => candidate.pantryContainerId === containerId);
      const pantry = world.containers[containerId];
      const actor = world.actors[BUD_ACTOR_ID];
      if (!household || !pantry || pantry.kind !== 'shelf' || !actor) {
        return { physicalWorld: world, activePhysicalPantryId: null, message: 'Garde-manger introuvable ou non autorisé.' };
      }
      const approach = pantry.interactionPosition ?? pantry.position;
      if (!approach || Math.hypot(actor.position.x - approach.x, actor.position.y - approach.y, actor.position.z - approach.z) > actor.interactionRangeMetres + 0.08) {
        return { physicalWorld: world, activePhysicalPantryId: null, message: 'Approche-toi de la porte pour inspecter le garde-manger.' };
      }
      opened = true;
      return { physicalWorld: world, activePhysicalPantryId: containerId,
        message: `${household.homeName} · garde-manger inspecté. Les quantités affichées proviennent des mêmes lots physiques que ceux livrés par les habitants.` };
    });
    return opened;
  },
  closePhysicalHouseholdPantry: () => set({ activePhysicalPantryId: null }),
  openPhysicalCartInventory: containerId => {
    let opened = false;
    set(state => {
      const world = state.physicalWorld;
      const cart = world.containers[containerId];
      const actor = world.actors[BUD_ACTOR_ID];
      const cartOwnerId = cart?.access.policy === 'owner' ? cart.access.ownerId : undefined;
      const cartOwnerResidentId = cartOwnerId?.startsWith('resident:') ? cartOwnerId.slice('resident:'.length) : undefined;
      const cartOwnerName = cartOwnerResidentId
        ? state.economy.community.residents.find(resident => resident.id === cartOwnerResidentId)?.name
        : undefined;
      const hasAccess = cart?.access.policy === 'owner'
        && (cart.access.ownerId === BUD_ACTOR_ID || cart.access.actorIds?.includes(BUD_ACTOR_ID) === true);
      const approach = cart?.interactionPosition ?? cart?.position;
      if (state.zone !== 'zone_verte' || !cart || cart.kind !== 'cart' || !actor || !hasAccess) {
        return { activePhysicalCartId: null, message: 'Cette charrette est absente, hors zone ou ne t’est pas accessible.' };
      }
      if (!approach || Math.hypot(actor.position.x - approach.x, actor.position.y - approach.y, actor.position.z - approach.z)
          > actor.interactionRangeMetres + 0.08) {
        return { activePhysicalCartId: null, message: 'Approche-toi de la charrette pour inspecter sa cargaison.' };
      }
      opened = true;
      return {
        activePhysicalCartId: containerId,
        message: `Charrette de ${cartOwnerName ?? 'l’équipe logistique'} · inventaire physique ouvert. Les quantités et réservations reflètent les mêmes ItemEntity que les transports.`,
      };
    });
    return opened;
  },
  closePhysicalCartInventory: () => set({ activePhysicalCartId: null }),
  transferPhysicalCartItem: (itemId, quantity, direction) => {
    let transferred = false;
    set(state => {
      const world = state.physicalWorld;
      const cartId = state.activePhysicalCartId;
      const cart = cartId ? world.containers[cartId] : undefined;
      const backpack = world.containers[BUD_BACKPACK_ID];
      const actor = world.actors[BUD_ACTOR_ID];
      const approach = cart?.interactionPosition ?? cart?.position;
      const hasAccess = cart?.access.policy === 'owner'
        && (cart.access.ownerId === BUD_ACTOR_ID || cart.access.actorIds?.includes(BUD_ACTOR_ID) === true);
      if (state.zone !== 'zone_verte' || !cart || cart.kind !== 'cart' || !backpack
          || backpack.kind !== 'backpack' || !actor || !approach || !hasAccess) {
        return { activePhysicalCartId: null, message: 'La charrette ou la sacoche n’est plus disponible.' };
      }
      if (Math.hypot(actor.position.x - approach.x, actor.position.y - approach.y, actor.position.z - approach.z)
          > actor.interactionRangeMetres + 0.08) {
        return { activePhysicalCartId: null, message: 'Tu es trop loin de la charrette : inventaire fermé.' };
      }
      if (!Number.isSafeInteger(quantity) || quantity < 1 || typeof itemId !== 'string' || itemId.length === 0
          || !['to-cart', 'to-backpack'].includes(direction)) {
        return { message: 'Quantité, direction ou identifiant d’objet invalide.' };
      }
      const sourceContainerId = direction === 'to-cart' ? backpack.id : cart.id;
      const destinationContainerId = direction === 'to-cart' ? cart.id : backpack.id;
      const source = world.containers[sourceContainerId];
      const item = world.items[itemId];
      if (!source || !item || item.location.kind !== 'container'
          || item.location.containerId !== sourceContainerId || !source.itemIds.includes(itemId)) {
        return { message: 'Cet objet ne se trouve plus dans le conteneur attendu.' };
      }
      if (item.ownerId && item.ownerId !== BUD_ACTOR_ID) return { message: 'Cet objet appartient à un autre résident ou collectif.' };
      const reservedQuantity = getReservedItemQuantity(world, itemId);
      const activeHaul = Object.values(world.haulingJobs ?? {}).some(job =>
        job.workerContainerId === cart.id && job.itemId === itemId
        && ['to-source', 'to-destination', 'blocked'].includes(job.phase));
      if (activeHaul || quantity > item.quantity - reservedQuantity) {
        return { message: activeHaul
          ? 'Cet objet est verrouillé par un transport autonome.'
          : `Quantité disponible insuffisante : ${Math.max(0, item.quantity - reservedQuantity)} libre(s), ${reservedQuantity} réservée(s).` };
      }
      const result = executeTransferItem(world, {
        type: 'transfer-item',
        commandId: nextPhysicalCommandId(world, `cart-transfer:${direction}:${itemId}`),
        actorId: BUD_ACTOR_ID,
        itemId,
        quantity,
        destinationContainerId,
        expectedWorldVersion: world.worldVersion,
      }, physicalContext);
      if (!result.ok) return { message: `Transfert refusé · ${result.error.message}` };
      transferred = true;
      return {
        physicalWorld: result.state,
        message: direction === 'to-cart'
          ? `${quantity} unité(s) transférée(s) dans la charrette.`
          : `${quantity} unité(s) reprise(s) dans ta sacoche.`,
      };
    });
    return transferred;
  },
  setHouseholdShoppingMode: (containerId, mode) => {
    let updated = false;
    set(s => {
      if (s.activePhysicalPantryId !== containerId || !s.physicalWorld.householdFood) return {};
      const household = Object.values(s.physicalWorld.householdFood.households).find(candidate => candidate.pantryContainerId === containerId);
      if (!household || household.shoppingMode === mode) return {};
      if (household.shoppingTrip) {
        return { message: `${household.homeName} · une course physique est déjà en cours ; le mode changera une fois le résident revenu au foyer.` };
      }
      updated = true;
      return {
        physicalWorld: {
          ...s.physicalWorld,
          worldVersion: s.physicalWorld.worldVersion + 1,
          householdFood: { ...s.physicalWorld.householdFood, households: {
            ...s.physicalWorld.householdFood.households,
            [household.id]: { ...household, shoppingMode: mode, version: household.version + 1 },
          } },
        },
        message: mode === 'paid-market'
          ? `${household.homeName} · achats autonomes activés. Les habitants paieront leurs commandes avec la bourse commune.`
          : `${household.homeName} · ration coopérative activée. Les livraisons disponibles seront distribuées sans débit du foyer.`,
      };
    });
    return updated;
  },
  plantHempSeed: position => {
    let planted = false;
    set(s => {
      const world = movePhysicalActor(s.physicalWorld, position);
      const seedId = world.containers[BUD_BACKPACK_ID]?.itemIds.find(id => {
        const item = world.items[id];
        return (item?.definitionId === HEMP_SEED_DEFINITION_ID || item?.definitionId === HEMP_CLEANED_SEED_DEFINITION_ID)
          && item.location.kind === 'container' && item.location.containerId === BUD_BACKPACK_ID;
      });
      if (!seedId) return { physicalWorld: world, message: 'Aucune semence de chanvre utilisable dans ta sacoche. Récupère le sachet de départ ou nettoie un lot de graines récoltées.' };
      const result = plantPhysicalCrop(world, {
        type: 'plant-physical-crop', commandId: nextPhysicalCommandId(world, 'plant-hemp-seed'), actorId: BUD_ACTOR_ID,
        plotId: HEMP_PLOT_ID, seedItemId: seedId, sourceContainerId: BUD_BACKPACK_ID,
        cultivarId: HEMP_CULTIVAR_ID, expectedWorldVersion: world.worldVersion,
      }, physicalContext);
      if (!result.ok) return { physicalWorld: world, message: `Plantation impossible : ${result.error.message}` };
      planted = true;
      return { physicalWorld: result.state, message: 'Semence plantée dans la parcelle pilote · la graine a été consommée et la plante possède maintenant son identité, sa provenance, sa qualité et sa croissance persistantes.' };
    });
    return planted;
  },
  drawPhysicalCompostWater: position => {
    let drawn = false;
    set(s => {
      const world = movePhysicalActor(s.physicalWorld, position);
      const result = drawPhysicalCompostWater(world, {
        type: 'draw-physical-compost-water', commandId: nextPhysicalCommandId(world, 'draw-compost-water'),
        actorId: BUD_ACTOR_ID, destinationContainerId: BUD_BACKPACK_ID,
        quantityMillilitres: PHYSICAL_COMPOST_WATER_DRAW_MILLILITRES, expectedWorldVersion: world.worldVersion,
      }, physicalContext);
      if (!result.ok) return { physicalWorld: world, message: `Puisage impossible · ${result.error.message}` };
      drawn = true;
      return { physicalWorld: result.state, message: `Puits rempli · ${PHYSICAL_COMPOST_WATER_DRAW_MILLILITRES} ml d’eau réelle dans la sacoche (${(PHYSICAL_COMPOST_WATER_DRAW_MILLILITRES / 1000).toFixed(1)} L). La réserve naturelle a été débitée.` };
    });
    return drawn;
  },
  hydratePhysicalCompost: position => {
    let hydrated = false;
    set(s => {
      const world = movePhysicalActor(s.physicalWorld, position);
      const workstation = world.workstations?.[PHYSICAL_COMPOST_STATION_ID];
      const output = workstation ? world.containers[workstation.outputContainerId] : undefined;
      if (!workstation || !output) return { physicalWorld: world, message: 'Composteur organique introuvable.' };
      const batch = output.itemIds.map(itemId => world.organicCompost?.batches[itemId])
        .filter((candidate): candidate is NonNullable<typeof candidate> => !!candidate && (candidate.stage === 'active' || candidate.stage === 'curing'))
        .sort((a, b) => a.moisturePercent - b.moisturePercent)[0];
      if (!batch) return { physicalWorld: world, message: 'Aucun lot actif à arroser. Les lots mûrs ou contaminés ne sont pas modifiables.' };
      const waterItemId = world.containers[BUD_BACKPACK_ID]?.itemIds.find(id => {
        const item = world.items[id];
        return item?.definitionId === PHYSICAL_COMPOST_WATER_ITEM_ID && item.quantity > 0
          && item.location.kind === 'container' && item.location.containerId === BUD_BACKPACK_ID;
      });
      if (!waterItemId) return { physicalWorld: world, message: `Humidité du lot ${Math.round(batch.moisturePercent)}% · aucune eau physique disponible dans la sacoche. Va en prélever au puits voisin.` };
      const result = hydratePhysicalCompostBatch(world, {
        type: 'hydrate-physical-compost-batch', commandId: nextPhysicalCommandId(world, `hydrate-compost:${batch.itemId}`),
        actorId: BUD_ACTOR_ID, itemId: batch.itemId, waterItemId, waterContainerId: BUD_BACKPACK_ID,
        expectedWorldVersion: world.worldVersion,
      }, physicalContext);
      if (!result.ok) return { physicalWorld: world, message: `Arrosage refusé · ${result.error.message}` };
      hydrated = true;
      const updated = result.state.organicCompost?.batches[batch.itemId];
      const used = result.state.events[result.state.events.length - 1]?.quantity ?? 0;
      return { physicalWorld: result.state, message: `Lot arrosé · ${used} ml transférés depuis l’eau transportée · humidité ${Math.round(batch.moisturePercent)}% → ${Math.round(updated?.moisturePercent ?? batch.moisturePercent)}% · masse du même sac augmentée de ${(used / 1000).toFixed(3)} kg.` };
    });
    return hydrated;
  },
  turnPhysicalCompost: position => {
    let turned = false;
    set(s => {
      const world = movePhysicalActor(s.physicalWorld, position);
      const workstation = world.workstations?.[PHYSICAL_COMPOST_STATION_ID];
      const output = workstation ? world.containers[workstation.outputContainerId] : undefined;
      if (!workstation || !output) return { physicalWorld: world, message: 'Composteur organique introuvable.' };
      const batch = output.itemIds.map(itemId => world.organicCompost?.batches[itemId])
        .find(candidate => candidate && (candidate.stage === 'active' || candidate.stage === 'curing'));
      if (!batch) return { physicalWorld: world, message: 'Aucun lot actif à retourner. Le compost mûr peut être récupéré ; les lots contaminés restent en quarantaine.' };
      const backpack = world.containers[BUD_BACKPACK_ID];
      const toolItemId = backpack?.itemIds.find(id => {
        const item = world.items[id];
        const definition = item ? world.definitions[item.definitionId] : undefined;
        return !!item && item.definitionId === PHYSICAL_COMPOST_GARDEN_TOOL_ID && item.quantity === 1 && item.condition >= 1 && !!definition?.tags.includes('tool:garden');
      });
      if (!toolItemId) return { physicalWorld: world, message: 'Retournement impossible · il faut une fourche ou un aérateur de compost physique dans la sacoche. Aucun outil n’est créé automatiquement.' };
      const result = turnPhysicalCompostBatch(world, {
        type: 'turn-physical-compost', commandId: nextPhysicalCommandId(world, `turn-compost:${batch.itemId}`),
        actorId: BUD_ACTOR_ID, itemId: batch.itemId, toolItemId, toolContainerId: BUD_BACKPACK_ID,
        expectedWorldVersion: world.worldVersion,
      }, physicalContext);
      if (!result.ok) {
        const waitTicks = Math.max(0, 5 - batch.aerationDebt);
        return { physicalWorld: world, message: result.error.code === 'WORKSTATION_UNAVAILABLE' && batch.aerationDebt < 5
          ? `Le tas n’a pas encore besoin d’être retourné · humidité ${Math.round(batch.moisturePercent)}% · maturité ${Math.round(batch.maturityPercent)}% · attends encore ${waitTicks} tick(s).`
          : `Retournement refusé · ${result.error.message}` };
      }
      turned = true;
      const updated = result.state.organicCompost?.batches[batch.itemId];
      const moistureHint = updated && (updated.moisturePercent < 45 || updated.moisturePercent > 65)
        ? ' Humidité hors cible 45–65% : l’aération seule ne corrige pas l’eau du lot.' : '';
      return { physicalWorld: result.state, message: `Compost retourné · tour ${updated?.turnCount ?? batch.turnCount + 1} · maturité ${Math.round(updated?.maturityPercent ?? batch.maturityPercent)}% · humidité ${Math.round(updated?.moisturePercent ?? batch.moisturePercent)}% · température ${Math.round(updated?.temperatureC ?? batch.temperatureC)} °C.${moistureHint}` };
    });
    return turned;
  },
  stockPhysicalPaperWaterReservoir: position => {
    let stocked = false;
    set(s => {
      let world = movePhysicalActor(s.physicalWorld, position);
      const reservoir = world.containers[HEMP_PAPER_WATER_RESERVOIR_ID];
      const backpack = world.containers[BUD_BACKPACK_ID];
      const approach = reservoir?.interactionPosition ?? reservoir?.position;
      if (!reservoir || !backpack || !approach || !position
          || Math.hypot(position[0] - approach.x, position[2] - approach.z) > 1.7) {
        return { physicalWorld: world, message: 'Réservoir de la papeterie hors de portée.' };
      }
      const eligible = backpack.itemIds.map(id => world.items[id]).filter(item => item
        && item.definitionId === PHYSICAL_COMPOST_WATER_ITEM_ID
        && item.location.kind === 'container' && item.location.containerId === backpack.id
        && getReservedItemQuantity(world, item.id) === 0);
      if (!eligible.length) return { physicalWorld: world, message: 'Aucune eau réelle dans la sacoche. Va puiser au puits avant de remplir la réserve de la papeterie.' };
      let movedMillilitres = 0;
      for (const item of eligible) {
        const transfer = executeTransferItem(world, {
          type: 'transfer-item', commandId: nextPhysicalCommandId(world, `stock-paper-water:${item.id}`),
          actorId: BUD_ACTOR_ID, itemId: item.id, quantity: item.quantity,
          destinationContainerId: reservoir.id, expectedWorldVersion: world.worldVersion,
        }, physicalContext);
        if (!transfer.ok) continue;
        world = {
          ...transfer.state, worldVersion: transfer.state.worldVersion + 1,
          items: { ...transfer.state.items, [item.id]: { ...transfer.state.items[item.id], ownerId: 'community:basse-rive-paper-mill', version: transfer.state.items[item.id].version + 1 } },
        };
        const eventCommandId = nextPhysicalCommandId(world, `paper-water-stocked:${item.id}`);
        const event: PhysicalWorldEvent = {
          schemaVersion: 1, eventId: `event:${eventCommandId}`, commandId: eventCommandId, sequence: world.events.length + 1,
          worldTick: world.worldTick, type: 'PaperMillWaterStocked', actorId: BUD_ACTOR_ID,
          itemId: item.id, quantity: item.quantity, entityIds: [item.id, backpack.id, reservoir.id],
        };
        world = { ...world, worldVersion: world.worldVersion + 1, events: [...world.events, event] };
        movedMillilitres += item.quantity;
      }
      if (movedMillilitres <= 0) return { physicalWorld: world, message: 'Dépôt d’eau refusé · vérifie le filtre, la capacité et les réservations du réservoir.' };
      stocked = true;
      return { physicalWorld: world, message: `Réserve de la papeterie remplie · ${movedMillilitres} ml d’eau réellement puisée. Le dispatcher pourra alimenter la cuve.` };
    });
    return stocked;
  },
  stockPhysicalHempLimeSupplies: position => {
    let stocked = false;
    set(s => {
      let world = movePhysicalActor(s.physicalWorld, position);
      const backpack = world.containers[BUD_BACKPACK_ID];
      if (!backpack || !position) return { physicalWorld: world, message: 'Sacoche ou position du joueur introuvable.' };
      const water = world.containers[HEMP_LIME_WATER_RESERVOIR_ID];
      const binder = world.containers[HEMP_LIME_BINDER_PALLET_ID];
      const targets = [
        { container: water, definitionId: PHYSICAL_COMPOST_WATER_ITEM_ID, ownerId: 'community:basse-rive-hemp-lime-yard', label: 'eau' },
        { container: binder, definitionId: HEMP_LIME_BINDER_ID, ownerId: 'community:basse-rive-hemp-lime-yard', label: 'chaux hydraulique' },
      ];
      let moved = 0;
      for (const target of targets) {
        const approach = target.container?.interactionPosition ?? target.container?.position;
        if (!target.container || !approach || Math.hypot(position[0] - approach.x, position[2] - approach.z) > 1.8) continue;
        const eligible = backpack.itemIds.map(id => world.items[id]).filter(item => item
          && item.definitionId === target.definitionId && item.location.kind === 'container'
          && item.location.containerId === backpack.id && getReservedItemQuantity(world, item.id) === 0);
        for (const item of eligible) {
          const transfer = executeTransferItem(world, {
            type: 'transfer-item', commandId: nextPhysicalCommandId(world, `stock-hemp-lime:${item.id}`),
            actorId: BUD_ACTOR_ID, itemId: item.id, quantity: item.quantity,
            destinationContainerId: target.container.id, expectedWorldVersion: world.worldVersion,
          }, physicalContext);
          if (!transfer.ok) continue;
          world = { ...transfer.state, worldVersion: transfer.state.worldVersion + 1,
            items: { ...transfer.state.items, [item.id]: { ...transfer.state.items[item.id], ownerId: target.ownerId, version: transfer.state.items[item.id].version + 1 } } };
          const commandId = nextPhysicalCommandId(world, `hemp-lime-stocked:${item.id}`);
          const event: PhysicalWorldEvent = {
            schemaVersion: 1, eventId: `event:${commandId}`, commandId, sequence: world.events.length + 1,
            worldTick: world.worldTick, type: target.definitionId === PHYSICAL_COMPOST_WATER_ITEM_ID ? 'HempLimeWaterStocked' : 'HempLimeBinderStocked',
            actorId: BUD_ACTOR_ID, itemId: item.id, quantity: item.quantity, entityIds: [item.id, backpack.id, target.container.id],
          };
          world = { ...world, worldVersion: world.worldVersion + 1, events: [...world.events, event] };
          moved += item.quantity;
        }
      }
      if (moved <= 0) return { physicalWorld: world, message: 'Aucun intrant compatible à portée · apporte de l’eau réellement puisée ou un lot de chaux hydraulique.' };
      stocked = true;
      return { physicalWorld: world, message: `Intrants chanvre-chaux déposés · ${moved} unité(s) physique(s) transférée(s).` };
    });
    return stocked;
  },
  placePhysicalHempLimeWallBlock: position => {
    let placed = false;
    set(s => {
      let world = movePhysicalActor(s.physicalWorld, position);
      const site = world.constructionSites?.[HEMP_LIME_WALL_SITE_ID];
      const staging = world.containers[HEMP_LIME_SITE_STAGING_ID];
      if (!site || !staging || !position) return { physicalWorld: world, message: 'Chantier chanvre-chaux ou position du joueur introuvable.' };
      const socketId = site.placementSocketIds.find(id => !world.installSockets?.[id]?.installedItemId);
      if (!socketId) return { physicalWorld: world, message: 'Le module de mur est terminé : tous ses emplacements sont occupés.' };
      const itemId = staging.itemIds.find(id => {
        const item = world.items[id];
        return !!item && item.definitionId === HEMP_LIME_CURED_BLOCK_ID
          && item.location.kind === 'container' && item.location.containerId === staging.id;
      });
      if (!itemId) return { physicalWorld: world, message: 'Aucun bloc chanvre-chaux curé dans le dépôt de chantier. La pose ne crée jamais de matériau.' };
      const result = executePlaceConstructionBlock(world, {
        type: 'place-construction-block',
        commandId: nextPhysicalCommandId(world, `place-hemp-lime-wall:${itemId}:${socketId}`),
        actorId: BUD_ACTOR_ID, itemId, sourceContainerId: staging.id,
        constructionSiteId: site.id, placementSlotId: socketId,
        expectedWorldVersion: world.worldVersion,
      }, physicalContext);
      if (!result.ok) return { physicalWorld: world, message: `Pose refusée : ${result.error.message}` };
      placed = true;
      const nextSite = result.state.constructionSites?.[site.id];
      return {
        physicalWorld: result.state,
        message: nextSite?.status === 'complete'
          ? `Mur chanvre-chaux terminé · ${nextSite.installedBlockCount}/${nextSite.requiredBlockCount} blocs physiques installés.`
          : `Bloc posé · ${nextSite?.installedBlockCount ?? 0}/${nextSite?.requiredBlockCount ?? site.requiredBlockCount}. Le même objet physique est maintenant installé dans le mur.`,
      };
    });
    return placed;
  },
  stockPhysicalCompostEquipment: position => {
    let stocked = false;
    set(s => {
      let world = movePhysicalActor(s.physicalWorld, position);
      const rack = world.containers[PHYSICAL_COMPOST_EQUIPMENT_CONTAINER_ID];
      const backpack = world.containers[BUD_BACKPACK_ID];
      if (!rack || !backpack) return { physicalWorld: world, message: 'Râtelier de compost ou sacoche introuvable.' };
      const eligible = backpack.itemIds.map(id => world.items[id]).filter(item => {
        const definition = item ? world.definitions[item.definitionId] : undefined;
        return !!item && item.location.kind === 'container' && item.location.containerId === backpack.id
          && item.quantity === 1 && item.condition >= 1 && getReservedItemQuantity(world, item.id) === 0
          && (item.definitionId === PHYSICAL_COMPOST_GARDEN_TOOL_ID || item.definitionId === PHYSICAL_COMPOST_WATER_VESSEL_ID)
          && !!definition?.tags.some(tag => rack.allowedTags?.includes(tag));
      });
      if (!eligible.length) return { physicalWorld: world, message: 'Aucun outil de jardinage ou récipient d’eau compatible dans ta sacoche. Le râtelier reste vide ; aucun équipement n’est créé.' };
      const stockedIds: string[] = [];
      for (const item of eligible) {
        const result = executeTransferItem(world, {
          type: 'transfer-item', commandId: nextPhysicalCommandId(world, `stock-compost-equipment:${item.id}`),
          actorId: BUD_ACTOR_ID, itemId: item.id, quantity: 1,
          destinationContainerId: rack.id, expectedWorldVersion: world.worldVersion,
        }, physicalContext);
        if (!result.ok) continue;
        world = {
          ...result.state, worldVersion: result.state.worldVersion + 1,
          items: { ...result.state.items, [item.id]: { ...result.state.items[item.id], ownerId: 'community:compost-yard', version: result.state.items[item.id].version + 1 } },
        };
        const commandId = nextPhysicalCommandId(world, `compost-equipment-stocked:${item.id}`);
        const event: PhysicalWorldEvent = {
          schemaVersion: 1, eventId: `event:${commandId}`, commandId, sequence: world.events.length + 1,
          worldTick: world.worldTick, type: 'CompostEquipmentStocked', actorId: BUD_ACTOR_ID,
          itemId: item.id, entityIds: [item.id, backpack.id, rack.id],
        };
        world = { ...world, worldVersion: world.worldVersion + 1, events: [...world.events, event] };
        stockedIds.push(item.id);
      }
      if (!stockedIds.length) return { physicalWorld: world, message: 'Dépôt refusé · vérifie la portée, la ligne de vue, les réservations et la capacité du râtelier.' };
      stocked = true;
      return { physicalWorld: world, message: `Matériel communal rangé au râtelier · ${stockedIds.length} objet(s) réel(s) · ${stockedIds.join(', ')}. Les villageois pourront les emprunter et les rendre après leur tâche.` };
    });
    return stocked;
  },
  applyCompostToHempPlot: position => {
    let applied = false;
    set(s => {
      const world = movePhysicalActor(s.physicalWorld, position);
      const itemId = world.containers[BUD_BACKPACK_ID]?.itemIds.find(id => world.items[id]?.definitionId === PHYSICAL_COMPOST_ITEM_ID);
      if (!itemId) return { physicalWorld: world, message: 'Aucun amendement disponible dans ta sacoche. Fais composter les déchets organiques puis récupère un sac de compost.' };
      const result = applyPhysicalCompostToPlot(world, {
        type: 'apply-physical-compost', commandId: nextPhysicalCommandId(world, 'apply-hemp-compost'),
        actorId: BUD_ACTOR_ID, plotId: HEMP_PLOT_ID, itemId, sourceContainerId: BUD_BACKPACK_ID,
        expectedWorldVersion: world.worldVersion,
      }, physicalContext);
      if (!result.ok) return { physicalWorld: world, message: `Amendement impossible : ${result.error.message}` };
      const plot = result.state.agriculture?.plots[HEMP_PLOT_ID];
      if (!plot) return { physicalWorld: result.state, message: 'Le compost a été consommé mais la parcelle n’est plus disponible. Le journal d’événements conserve la transaction.' };
      applied = true;
      return { physicalWorld: result.state, message: `Compost appliqué · fertilité ${Math.round(plot.soilQuality)}% · matière organique ${Math.round(plot.organicMatterPercent ?? 24)}%. Le même sac physique a été consommé et tracé.` };
    });
    return applied;
  },
  harvestHempCrop: position => {
    let harvested = false;
    set(s => {
      const world = movePhysicalActor(s.physicalWorld, position);
      const result = harvestPhysicalCrop(world, {
        type: 'harvest-physical-crop', commandId: nextPhysicalCommandId(world, 'harvest-hemp-crop'),
        actorId: BUD_ACTOR_ID, plotId: HEMP_PLOT_ID, expectedWorldVersion: world.worldVersion,
      }, physicalContext);
      if (!result.ok) return { physicalWorld: world, message: `Récolte impossible : ${result.error.message}` };
      harvested = true;
      return { physicalWorld: result.state, message: `Récolte effectuée · ${result.receipt.movedQuantity ?? 0} unités de tiges fraîches déposées au sol. Elles peuvent maintenant être ramassées ou prises en charge par la logistique.` };
    });
    return harvested;
  },
  harvestHempCropAtPlot: (plotId, position) => {
    let harvested = false;
    set(s => {
      const world = movePhysicalActor(s.physicalWorld, position);
      const result = harvestPhysicalCrop(world, {
        type: 'harvest-physical-crop',
        commandId: nextPhysicalCommandId(world, `harvest-hemp-plot:${plotId}`),
        actorId: BUD_ACTOR_ID,
        plotId,
        expectedWorldVersion: world.worldVersion,
      }, physicalContext);
      if (!result.ok) {
        return { physicalWorld: world, message: `Récolte impossible : ${result.error.message}` };
      }
      harvested = true;
      return {
        physicalWorld: result.state,
        message: `Récolte effectuée · parcelle ${plotId} · ${result.receipt.movedQuantity ?? 0} unités de tiges fraîches créées en lots physiques traçables.`,
      };
    });
    return harvested;
  },
  collectHempStalks: position => {
    let collected = false;
    set(s => {
      let world = movePhysicalActor(s.physicalWorld, position);
      const actor = world.actors[BUD_ACTOR_ID];
      const candidates = Object.values(world.items).filter(item => item.definitionId === HEMP_FRESH_STALK_DEFINITION_ID && item.location.kind === 'world')
        .map(item => ({ item, point: item.interactionPosition ?? (item.location.kind === 'world' ? item.location.position : actor.position) }))
        .sort((a, b) => Math.hypot(a.point.x - actor.position.x, a.point.z - actor.position.z) - Math.hypot(b.point.x - actor.position.x, b.point.z - actor.position.z) || a.item.id.localeCompare(b.item.id));
      const candidate = candidates.find(entry => Math.hypot(entry.point.x - actor.position.x, entry.point.z - actor.position.z) <= actor.interactionRangeMetres + 0.035);
      if (!candidate) return { physicalWorld: world, message: 'Aucune botte de tiges fraîches à portée.' };
      const transfer = executeTransferItem(world, {
        type: 'transfer-item', commandId: nextPhysicalCommandId(world, `collect-hemp-stalks:${candidate.item.id}`),
        actorId: BUD_ACTOR_ID, itemId: candidate.item.id, quantity: candidate.item.quantity,
        destinationContainerId: BUD_BACKPACK_ID, expectedWorldVersion: world.worldVersion,
      }, physicalContext);
      if (!transfer.ok) return { physicalWorld: world, message: `La botte ne peut pas être transportée : ${transfer.error.message}` };
      collected = true;
      world = transfer.state;
      return { physicalWorld: world, message: `Botte récupérée · ${candidate.item.quantity} tiges fraîches et leur lot de qualité sont maintenant dans la sacoche.` };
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
      if (!result.success || !result.residentId) return { message: result.message };
      const hiredResident = result.world.residents.find(resident => resident.id === result.residentId);
      if (!hiredResident) return { message: 'Contrat signé mais résident introuvable : transaction physique annulée.' };
      const needsCourierCart = postId === BASSE_RIVE_COURIER_POST_ID
        && hiredResident.id !== BASSE_RIVE_COURIER_RESIDENT_ID;
      const physicalWorld = needsCourierCart
        ? provisionBasseRiveCourierCartForResident(state.physicalWorld, hiredResident)
        : state.physicalWorld;
      if (!physicalWorld) return { message: 'Contrat refusé : impossible de provisionner une charrette cohérente pour ce coursier.' };
      success = true;
      return {
        economy: { ...state.economy, community: result.world },
        ...(physicalWorld !== state.physicalWorld ? { physicalWorld } : {}),
        message: result.message,
      };
    });
    return success;
  },
  hireResidentAutomatically: village => {
    let success = false;
    set(state => {
      const result = hireItinerantAutomatically(state.economy.community, village, state.economy.day);
      if (!result.success || !result.residentId) return { message: result.message };
      const hiredResident = result.world.residents.find(resident => resident.id === result.residentId);
      if (!hiredResident) return { message: 'Contrat signé mais résident introuvable : transaction physique annulée.' };
      const needsCourierCart = result.post?.id === BASSE_RIVE_COURIER_POST_ID
        && hiredResident.id !== BASSE_RIVE_COURIER_RESIDENT_ID;
      const physicalWorld = needsCourierCart
        ? provisionBasseRiveCourierCartForResident(state.physicalWorld, hiredResident)
        : state.physicalWorld;
      if (!physicalWorld) return { message: 'Contrat refusé : impossible de provisionner une charrette cohérente pour ce coursier.' };
      success = true;
      return {
        economy: { ...state.economy, community: result.world },
        ...(physicalWorld !== state.physicalWorld ? { physicalWorld } : {}),
        message: result.message,
      };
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
      physicalWorld:syncBudPhysicalPurse(current.physicalWorld, result.currency),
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
        physicalWorld: syncBudPhysicalPurse(current.physicalWorld, current.currency - 5),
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
  setPlayerPosition: position => {
    const current = get();
    const currentWorld = current.physicalWorld;
    const nextWorld = movePhysicalActor(currentWorld, position, 0.06);
    if (current.activePhysicalCartId) {
      const cart = nextWorld.containers[current.activePhysicalCartId];
      const actor = nextWorld.actors[BUD_ACTOR_ID];
      const approach = cart?.interactionPosition ?? cart?.position;
      const outOfRange = !actor || !approach || Math.hypot(actor.position.x - approach.x, actor.position.y - approach.y, actor.position.z - approach.z)
        > actor.interactionRangeMetres + 0.12;
      if (current.zone !== 'zone_verte' || cart?.kind !== 'cart' || outOfRange) {
        set({ physicalWorld: nextWorld, activePhysicalCartId: null,
          message: 'Inventaire de la charrette fermé : tu as quitté sa portée ou la zone active.' });
        return;
      }
    }
    if (nextWorld !== currentWorld) set({ physicalWorld: nextWorld });
  },
  setZone: zone => set({ zone, ...(zone === 'zone_verte' ? {} : { activePhysicalCartId: null }) }),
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
        physicalWorld: syncBudPhysicalPurse(result.state, Math.min(MAX_CURRENCY, current.currency + 5)),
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
    const nextHour = (s.economy.hour + 1) % 24;
    const unavailableResidentIds = s.economy.community.residents.filter(resident =>
      resident.lifeStage === 'enfant' || !!resident.workTask
      || ['commuting', 'working', 'hauling', 'waiting_inputs', 'waiting_order', 'blocked', 'paused', 'recovering'].includes(resident.workforceState ?? 'unassigned'),
    ).map(resident => resident.id);
    const automation = advancePhysicalWorldWithAutomation(s.physicalWorld, physicalContext, { activeQuestIds, worldHourOfDay: nextHour, unavailableResidentIds });
    const economyAdvanced = advanceEconomyHour(s.economy, undefined, { physicalFoodVillages: ['basse_rive'] });
    const newDay = economyAdvanced.day > s.economy.day;
    const courierStateByActorId = new Map<string, {
      workforceState: 'hauling' | 'blocked' | 'off_shift';
      activity: string;
      workforceReason: string;
    }>();
    const latestCourierJobs = Object.values(automation.state.haulingJobs ?? {})
      .filter(job => job.workerActorId.startsWith('resident:'))
      .sort((a, b) => a.updatedTick - b.updatedTick || a.version - b.version || a.id.localeCompare(b.id));
    for (const job of latestCourierJobs) {
      const isLegacyQuestDelivery = job.id === 'basse-rive-scrap-courier-job';
      if (job.phase === 'to-source' || job.phase === 'to-destination') {
        courierStateByActorId.set(job.workerActorId, {
          workforceState: 'hauling',
          activity: job.phase === 'to-source'
            ? (isLegacyQuestDelivery ? 'marche vers la palette de ferraille' : 'rejoint le point de collecte')
            : (isLegacyQuestDelivery ? 'transporte la ferraille vers l’établi' : 'transporte une marchandise vers sa destination'),
          workforceReason: 'Course physique suivie par la simulation et les itinéraires piétons.',
        });
      } else if (job.phase === 'blocked') {
        courierStateByActorId.set(job.workerActorId, {
          workforceState: 'blocked',
          activity: 'cherche à dégager le transport',
          workforceReason: job.blockedReason ?? 'Trajet bloqué.',
        });
      } else if (job.phase === 'completed' || job.phase === 'cancelled') {
        courierStateByActorId.set(job.workerActorId, {
          workforceState: 'off_shift',
          activity: isLegacyQuestDelivery ? 'a livré la ferraille à l’établi' : 'a terminé sa livraison physique',
          workforceReason: job.phase === 'completed'
            ? 'Course terminée ; les objets sont déposés dans le conteneur physique de destination.'
            : 'Course annulée ; aucune marchandise ne reste en transit pour ce travail.',
        });
      }
    }
    const foodNeeds = automation.state.householdFood?.residents ?? {};
    const economyWithPhysicalFood = automation.state.householdFood ? {
      ...economyAdvanced,
      community: { ...economyAdvanced.community, residents: economyAdvanced.community.residents.map(resident => {
        const need = foodNeeds[resident.id];
        if (!need) return resident;
        return {
          ...resident,
          needs: { ...resident.needs, hunger: need.hunger, health: need.health },
          meals: need.mealsConsumed,
          ...(need.lastMealItemId && need.lastMealTick === automation.state.worldTick ? { lastEvent: 'a consommé un repas physique livré à son foyer' } : {}),
        };
      }) },
    } : economyAdvanced;
    const economy = courierStateByActorId.size > 0 ? {
      ...economyWithPhysicalFood,
      community: {
        ...economyWithPhysicalFood.community,
        residents: economyWithPhysicalFood.community.residents.map(resident => {
          if (resident.profession !== 'coursier') return resident;
          const courierState = courierStateByActorId.get(`resident:${resident.id}`);
          return courierState ? { ...resident, ...courierState } : resident;
        }),
      },
    } : economyWithPhysicalFood;
    const satiety = Math.max(0, s.satiety - 1.25);
    const currency = newDay ? Math.min(MAX_CURRENCY, s.currency + 1) : s.currency;
    return { economy, physicalWorld: syncBudPhysicalPurse(automation.state, currency), satiety, stress: satiety <= 0 ? Math.min(100, s.stress + 0.35) : s.stress, currency,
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
          physicalWorld: syncBudPhysicalPurse(s.physicalWorld, s.currency - 3),
          flags: { ...s.flags, district_trade_completed: true },
          reputation: { ...s.reputation, reseau: Math.min(1_000, s.reputation.reseau + 1) },
          dialogue: null,
          message: 'Échange conclu · -3 jetons · +1 réputation Réseau.',
        };
      });
    }
    else set({ dialogue: null });
  },
  hydrate: data => set(s => {
    const economy = data.economy ?? s.economy;
    const courierReadyWorld = ensureBasseRiveCourierInfrastructure(data.physicalWorld ?? s.physicalWorld);
    const foodReadyWorld = ensurePhysicalHouseholdFoodInfrastructure(courierReadyWorld, economy.community.residents);
    const physicalWorld = ensurePhysicalHouseholdGoodsInfrastructure(foodReadyWorld);
    return {
      ...s, ...data, dialogue: null, activeResident: null, activePhysicalPantryId: null,
      activePhysicalCartId: null, economy,
      npcBonds: data.npcBonds ?? s.npcBonds,
      conquest: data.conquest ?? s.conquest,
      transactionReceipts: data.transactionReceipts ?? s.transactionReceipts,
      physicalWorld,
    };
  }),
}));
