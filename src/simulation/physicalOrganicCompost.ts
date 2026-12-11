/**
 * Physical organic-waste recovery and compost maturation for Basse-Rive.
 * Feedstock, compost bags and turning tools remain real ItemEntities. This
 * module stores only process state keyed by the exact compost ItemEntity ID.
 */
import {
  getReservedItemQuantity,
  validatePhysicalWorldInvariants,
  type CommandReceipt,
  type ContainerEntity,
  type ItemDefinition,
  type PhysicalOrganicCompostBatch,
  type PhysicalRecipeDefinition,
  type PhysicalWorldErrorCode,
  type PhysicalWorldEvent,
  type PhysicalWorldState,
  type TransferItemResult,
  type WorldVector3,
} from './physicalWorldCore';
import type { PhysicalWorldDomainContext } from './physicalWorldCommands';
import { HEMP_SEED_PROCESSING_POSITIONS } from './physicalHempIndustry';
import { HEMP_SEED_CHAFF_DEFINITION_ID } from './physicalAgriculture';
import { HEMP_SEED_HULLS_ID, HEMP_SEED_PROCESSING_FINES_ID, HEMP_SEED_KITCHEN_SCRAPS_ID } from './physicalHempIndustry';
import { HEMP_LOGISTICS_DISPATCHER_ID } from './physicalHempIndustry';
import { PHYSICAL_COMPOST_ITEM_ID } from './physicalCompostTypes';
export { PHYSICAL_COMPOST_ITEM_ID } from './physicalCompostTypes';

export const PHYSICAL_COMPOST_STATION_ID = 'basse-rive-organic-composter';
export const PHYSICAL_COMPOST_INPUT_ID = `${PHYSICAL_COMPOST_STATION_ID}-input`;
export const PHYSICAL_COMPOST_OUTPUT_ID = `${PHYSICAL_COMPOST_STATION_ID}-output`;
export const PHYSICAL_COMPOST_ACTOR_ID = `automation:${PHYSICAL_COMPOST_STATION_ID}`;
export const PHYSICAL_COMPOST_GARDEN_TOOL_ID = 'outil_jardin';
export const PHYSICAL_COMPOST_SPOILED_GALETTE_ID = 'galette_chanvre_perimee_compost';
export const PHYSICAL_COMPOST_RECIPE_SPOILED_FOOD = 'organic-composting-spoiled-hemp-food';
export const PHYSICAL_COMPOST_RECIPE_KITCHEN_SCRAPS = 'organic-composting-kitchen-scraps';
export const PHYSICAL_COMPOST_RECIPE_SEED_CHAFF = 'organic-composting-hemp-seed-chaff';
export const PHYSICAL_COMPOST_RECIPE_PROCESSING_FINES = 'organic-composting-hemp-fines';
export const PHYSICAL_COMPOST_RECIPE_HULLS = 'organic-composting-hemp-hulls';
export const PHYSICAL_COMPOST_RECIPE_IDS = [
  PHYSICAL_COMPOST_RECIPE_SPOILED_FOOD,
  PHYSICAL_COMPOST_RECIPE_KITCHEN_SCRAPS,
  PHYSICAL_COMPOST_RECIPE_SEED_CHAFF,
  PHYSICAL_COMPOST_RECIPE_PROCESSING_FINES,
  PHYSICAL_COMPOST_RECIPE_HULLS,
] as const;

const COMPOST_DURATION_TICKS = 24;
const COMPOST_ACTIVE_MOISTURE_MIN = 45;
const COMPOST_ACTIVE_MOISTURE_MAX = 65;
const COMPOST_AERATION_DEBT_LIMIT = 8;
const COMPOST_TURN_READY_DEBT = 5;
const COMPOST_MATURITY_STEP = 4;
const COMPOST_TOOL_WEAR_PER_TURN = 1;
const COMPOST_POSITION = HEMP_SEED_PROCESSING_POSITIONS[PHYSICAL_COMPOST_STATION_ID]
  ?? { x: 8.6, y: -0.08, z: -26.4 };

const compostDefinition: ItemDefinition = {
  id: PHYSICAL_COMPOST_ITEM_ID,
  maxStack: 20,
  unitMassKg: 0.045,
  unitVolumeLitres: 0.04,
  tags: ['material', 'bio', 'soil-amendment', 'agriculture-input', 'compost'],
};

const staleFoodDefinition: ItemDefinition = {
  id: PHYSICAL_COMPOST_SPOILED_GALETTE_ID,
  maxStack: 12,
  unitMassKg: 0.115,
  unitVolumeLitres: 0.15,
  tags: ['material', 'organic-waste', 'food-waste', 'compost-input', 'hemp'],
};

const gardenToolDefinition: ItemDefinition = {
  id: PHYSICAL_COMPOST_GARDEN_TOOL_ID,
  maxStack: 1,
  unitMassKg: 1.1,
  unitVolumeLitres: 1.5,
  tags: ['tool', 'tool:garden', 'household-good'],
};

const recipes: readonly PhysicalRecipeDefinition[] = [
  {
    id: PHYSICAL_COMPOST_RECIPE_SPOILED_FOOD,
    stationTags: ['organic-composting'],
    inputs: [{ definitionId: PHYSICAL_COMPOST_SPOILED_GALETTE_ID, quantity: 1 }],
    outputs: [{ definitionId: PHYSICAL_COMPOST_ITEM_ID, quantity: 2 }],
    durationTicks: COMPOST_DURATION_TICKS,
    massBalance: { mode: 'documented-loss', declaredMassKg: 0.025, reason: 'composting-moisture-and-volatile-loss' },
    outputQualityMode: 'weighted-average', outputMoisturePercent: 58,
  },
  {
    id: PHYSICAL_COMPOST_RECIPE_KITCHEN_SCRAPS,
    stationTags: ['organic-composting'],
    inputs: [{ definitionId: HEMP_SEED_KITCHEN_SCRAPS_ID, quantity: 5 }],
    outputs: [{ definitionId: PHYSICAL_COMPOST_ITEM_ID, quantity: 1 }],
    durationTicks: COMPOST_DURATION_TICKS,
    massBalance: { mode: 'documented-loss', declaredMassKg: 0.005, reason: 'composting-moisture-and-volatile-loss' },
    outputQualityMode: 'weighted-average', outputMoisturePercent: 58,
  },
  {
    id: PHYSICAL_COMPOST_RECIPE_SEED_CHAFF,
    stationTags: ['organic-composting'],
    inputs: [{ definitionId: HEMP_SEED_CHAFF_DEFINITION_ID, quantity: 3 }],
    outputs: [{ definitionId: PHYSICAL_COMPOST_ITEM_ID, quantity: 1 }],
    durationTicks: COMPOST_DURATION_TICKS,
    massBalance: { mode: 'conserved' }, outputQualityMode: 'weighted-average', outputMoisturePercent: 52,
  },
  {
    id: PHYSICAL_COMPOST_RECIPE_PROCESSING_FINES,
    stationTags: ['organic-composting'],
    inputs: [{ definitionId: HEMP_SEED_PROCESSING_FINES_ID, quantity: 9 }],
    outputs: [{ definitionId: PHYSICAL_COMPOST_ITEM_ID, quantity: 1 }],
    durationTicks: COMPOST_DURATION_TICKS,
    massBalance: { mode: 'conserved' }, outputQualityMode: 'weighted-average', outputMoisturePercent: 50,
  },
  {
    id: PHYSICAL_COMPOST_RECIPE_HULLS,
    stationTags: ['organic-composting'],
    inputs: [{ definitionId: HEMP_SEED_HULLS_ID, quantity: 1 }],
    outputs: [{ definitionId: PHYSICAL_COMPOST_ITEM_ID, quantity: 1 }],
    durationTicks: COMPOST_DURATION_TICKS,
    massBalance: { mode: 'conserved' }, outputQualityMode: 'weighted-average', outputMoisturePercent: 55,
  },
];

function buffer(
  id: string,
  kind: ContainerEntity['kind'],
  position: WorldVector3,
  interactionPosition: WorldVector3,
  allowedTags: readonly string[],
): ContainerEntity {
  return {
    id, kind, itemIds: [], capacityMassKg: 36, capacityVolumeLitres: 48, maxSlots: 32,
    access: { policy: 'open' }, allowedTags, position: { ...position }, interactionPosition: { ...interactionPosition }, version: 0,
  };
}

function isCompostItem(item: PhysicalWorldState['items'][string] | undefined): boolean {
  return item?.definitionId === PHYSICAL_COMPOST_ITEM_ID;
}

function legacyBatch(itemId: string, item: NonNullable<PhysicalWorldState['items'][string]>, worldTick: number): PhysicalOrganicCompostBatch {
  return {
    itemId, stationId: PHYSICAL_COMPOST_STATION_ID, recipeId: 'legacy-compost-lot', stage: 'mature',
    moisturePercent: item.moisturePercent ?? 35, temperatureC: 25, maturityPercent: 100,
    contaminationGrade: 'clean', contaminationReasons: [], turnCount: 0, aerationDebt: 0,
    startedTick: worldTick, lastUpdatedTick: worldTick, legacy: true, version: 0,
  };
}

/** Additive/idempotent. Adds definitions and empty buffers; never creates waste, tools or compost stock. */
export function ensurePhysicalOrganicCompostInfrastructure(source: PhysicalWorldState): PhysicalWorldState {
  const position = COMPOST_POSITION;
  const layout = {
    inputPosition: { x: position.x - 0.9, y: position.y, z: position.z + 0.2 },
    inputAccess: { x: position.x - 0.9, y: position.y, z: position.z + 0.85 },
    outputPosition: { x: position.x + 0.9, y: position.y, z: position.z + 0.2 },
    outputAccess: { x: position.x + 0.9, y: position.y, z: position.z + 0.85 },
  };
  const definitions = { ...source.definitions };
  definitions[PHYSICAL_COMPOST_ITEM_ID] ??= compostDefinition;
  definitions[PHYSICAL_COMPOST_SPOILED_GALETTE_ID] ??= staleFoodDefinition;
  definitions[PHYSICAL_COMPOST_GARDEN_TOOL_ID] ??= gardenToolDefinition;
  const containers = { ...source.containers };
  containers[PHYSICAL_COMPOST_INPUT_ID] ??= buffer(PHYSICAL_COMPOST_INPUT_ID, 'workbench-input', layout.inputPosition, layout.inputAccess, ['compost-input', 'organic-waste']);
  containers[PHYSICAL_COMPOST_OUTPUT_ID] ??= buffer(PHYSICAL_COMPOST_OUTPUT_ID, 'workbench-output', layout.outputPosition, layout.outputAccess, ['soil-amendment', 'compost']);
  const workstations = { ...(source.workstations ?? {}) };
  const existing = workstations[PHYSICAL_COMPOST_STATION_ID];
  const recipesMap = { ...(source.recipes ?? {}) };
  for (const recipe of recipes) {
    const oldRecipe = recipesMap[recipe.id];
    recipesMap[recipe.id] = oldRecipe ? { ...oldRecipe, outputMoisturePercent: recipe.outputMoisturePercent } : recipe;
  }
  const actor = source.actors[PHYSICAL_COMPOST_ACTOR_ID]
    ?? { id: PHYSICAL_COMPOST_ACTOR_ID, position: { ...position }, interactionRangeMetres: 3.5 };
  workstations[PHYSICAL_COMPOST_STATION_ID] = {
    id: PHYSICAL_COMPOST_STATION_ID,
    tags: ['organic-composting'],
    position: { ...position },
    inputContainerId: PHYSICAL_COMPOST_INPUT_ID,
    outputContainerId: PHYSICAL_COMPOST_OUTPUT_ID,
    access: { policy: 'open' },
    active: existing?.active ?? true,
    condition: existing?.condition ?? 100,
    version: existing?.version ?? 0,
    ...(existing?.lastSupplyRequestedTick !== undefined ? { lastSupplyRequestedTick: existing.lastSupplyRequestedTick } : {}),
    autoSupply: existing?.autoSupply ?? {
      enabled: true,
      recipeId: PHYSICAL_COMPOST_RECIPE_SPOILED_FOOD,
      recipeIds: [...PHYSICAL_COMPOST_RECIPE_IDS],
      targetBatches: 1,
      priority: 58,
      dispatcherActorId: HEMP_LOGISTICS_DISPATCHER_ID,
      sourceContainerKinds: ['shelf', 'chest', 'generic', 'cargo', 'workbench-output', 'market'],
      autoStart: true,
    },
  };

  const batches: Record<string, PhysicalOrganicCompostBatch> = { ...(source.organicCompost?.batches ?? {}) };
  for (const item of Object.values(source.items)) {
    if (isCompostItem(item) && !batches[item.id]) batches[item.id] = legacyBatch(item.id, item, source.worldTick);
  }
  const organicCompost = source.organicCompost ?? { batches };
  const organicCompostNext = source.organicCompost && Object.keys(batches).length !== Object.keys(source.organicCompost.batches).length
    ? { batches } : organicCompost;

  const unchanged = source.definitions[PHYSICAL_COMPOST_ITEM_ID]
    && source.definitions[PHYSICAL_COMPOST_SPOILED_GALETTE_ID]
    && source.definitions[PHYSICAL_COMPOST_GARDEN_TOOL_ID]
    && source.containers[PHYSICAL_COMPOST_INPUT_ID]
    && source.containers[PHYSICAL_COMPOST_OUTPUT_ID]
    && source.workstations?.[PHYSICAL_COMPOST_STATION_ID]
    && source.actors[PHYSICAL_COMPOST_ACTOR_ID]
    && source.organicCompost
    && Object.keys(batches).length === Object.keys(source.organicCompost.batches).length
    && PHYSICAL_COMPOST_RECIPE_IDS.every(id => source.recipes?.[id]?.outputMoisturePercent === recipesMap[id]?.outputMoisturePercent);
  if (unchanged) return source;
  return {
    ...source,
    worldVersion: source.worldVersion + 1,
    definitions,
    containers,
    workstations,
    recipes: recipesMap,
    actors: { ...source.actors, [actor.id]: actor },
    organicCompost: organicCompostNext,
  };
}

function distance(a: WorldVector3, b: WorldVector3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

function stableHash(value: string): string {
  let hash = 0xcbf29ce484222325n;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= BigInt(value.charCodeAt(index));
    hash = BigInt.asUintN(64, hash * 0x100000001b3n);
  }
  return hash.toString(16).padStart(16, '0');
}

function contaminationFromInputs(state: PhysicalWorldState, output: PhysicalWorldState['items'][string]): {
  grade: PhysicalOrganicCompostBatch['contaminationGrade']; reasons: string[];
} {
  const reasons = new Set<string>();
  let grade: PhysicalOrganicCompostBatch['contaminationGrade'] = 'clean';
  for (const entry of output.provenance) {
    if (entry.startsWith('contaminant:rejected') || entry.startsWith('contamination:rejected')) {
      grade = 'rejected'; reasons.add(entry);
    } else if (entry.startsWith('contaminant:contaminated') || entry.startsWith('contamination:contaminated')) {
      if (grade !== 'rejected') grade = 'contaminated';
      reasons.add(entry);
    } else if (entry.startsWith('contaminant:trace') || entry.startsWith('contamination:trace')) {
      if (grade === 'clean') grade = 'trace';
      reasons.add(entry);
    }
    if (entry.startsWith('input:')) {
      const input = state.items[entry.slice('input:'.length)];
      const definition = input ? state.definitions[input.definitionId] : undefined;
      if (definition?.tags.includes('compost-contaminant')) {
        if (grade !== 'rejected') grade = 'contaminated';
        reasons.add(`feedstock:${input?.definitionId ?? 'unknown'}:compost-contaminant`);
      }
      if (definition?.tags.includes('compost-rejected')) {
        grade = 'rejected';
        reasons.add(`feedstock:${input?.definitionId ?? 'unknown'}:compost-rejected`);
      }
      if (input?.provenance.some(value => value.startsWith('contaminant:rejected') || value.startsWith('contamination:rejected'))) {
        grade = 'rejected'; reasons.add(`input:${input.id}:rejected`);
      } else if (input?.provenance.some(value => value.startsWith('contaminant:contaminated') || value.startsWith('contamination:contaminated'))) {
        if (grade !== 'rejected') grade = 'contaminated';
        reasons.add(`input:${input.id}:contaminated`);
      } else if (input?.provenance.some(value => value.startsWith('contaminant:trace') || value.startsWith('contamination:trace'))) {
        if (grade === 'clean') grade = 'trace';
        reasons.add(`input:${input.id}:trace`);
      }
    }
  }
  return { grade, reasons: [...reasons].sort() };
}

/** Register only output ItemEntities explicitly named by a completed recipe event. */
export function registerPhysicalCompostBatchesFromEvents(
  source: PhysicalWorldState,
  events: readonly PhysicalWorldEvent[],
): PhysicalWorldState {
  const workstation = source.workstations?.[PHYSICAL_COMPOST_STATION_ID];
  const output = workstation ? source.containers[workstation.outputContainerId] : undefined;
  if (!output) return source;
  const batches: Record<string, PhysicalOrganicCompostBatch> = { ...(source.organicCompost?.batches ?? {}) };
  const newEvents: PhysicalWorldEvent[] = [];
  for (const event of events) {
    if (event.type !== 'RecipeCompleted' || !event.recipeId || !event.entityIds?.includes(PHYSICAL_COMPOST_STATION_ID)) continue;
    for (const itemId of event.entityIds) {
      const item = source.items[itemId];
      if (!isCompostItem(item) || !output.itemIds.includes(itemId) || batches[itemId]) continue;
      const contamination = contaminationFromInputs(source, item);
      const moisturePercent = item.moisturePercent ?? 55;
      const quarantined = contamination.grade === 'contaminated' || contamination.grade === 'rejected';
      const batch: PhysicalOrganicCompostBatch = {
        itemId, stationId: PHYSICAL_COMPOST_STATION_ID, recipeId: event.recipeId,
        stage: quarantined ? 'quarantined' : 'active', moisturePercent,
        temperatureC: quarantined ? 25 : 42, maturityPercent: 0,
        contaminationGrade: contamination.grade, contaminationReasons: contamination.reasons,
        turnCount: 0, aerationDebt: 0, startedTick: source.worldTick, lastUpdatedTick: source.worldTick, version: 0,
      };
      batches[itemId] = batch;
      const eventId = `event:compost-register:${stableHash(event.commandId)}:${stableHash(itemId)}`;
      newEvents.push({
        schemaVersion: 1, eventId, commandId: event.commandId, sequence: source.events.length + newEvents.length + 1,
        worldTick: source.worldTick, type: quarantined ? 'CompostBatchQuarantined' : 'CompostBatchRegistered',
        actorId: event.actorId, itemId, entityIds: [itemId, PHYSICAL_COMPOST_STATION_ID], recipeId: event.recipeId,
      });
    }
  }
  if (newEvents.length === 0) return source;
  return {
    ...source, worldVersion: source.worldVersion + 1,
    organicCompost: { batches }, events: [...source.events, ...newEvents],
  };
}

/** Advances compost biology once per logical world tick, never per render frame. */
export function advancePhysicalOrganicCompostBatches(source: PhysicalWorldState): PhysicalWorldState {
  const current = source.organicCompost?.batches;
  if (!current || Object.keys(current).length === 0) return source;
  const workstation = source.workstations?.[PHYSICAL_COMPOST_STATION_ID];
  const output = workstation ? source.containers[workstation.outputContainerId] : undefined;
  if (!output) return source;
  const batches: Record<string, PhysicalOrganicCompostBatch> = { ...current };
  const newEvents: PhysicalWorldEvent[] = [];
  let changed = false;
  for (const [itemId, previous] of Object.entries(current)) {
    const item = source.items[itemId];
    const remainsOnMaturationYard = item?.location.kind === 'container'
      && item.location.containerId === output.id && output.itemIds.includes(itemId);
    if (!remainsOnMaturationYard || previous.lastUpdatedTick >= source.worldTick
        || previous.stage === 'mature' || previous.stage === 'quarantined') continue;
    const moistureInRange = previous.moisturePercent >= COMPOST_ACTIVE_MOISTURE_MIN
      && previous.moisturePercent <= COMPOST_ACTIVE_MOISTURE_MAX;
    const aerationReady = previous.aerationDebt <= COMPOST_AERATION_DEBT_LIMIT;
    const canMature = moistureInRange && aerationReady;
    const step = previous.contaminationGrade === 'trace' ? COMPOST_MATURITY_STEP * 0.65 : COMPOST_MATURITY_STEP;
    const maturityPercent = canMature ? Math.min(100, previous.maturityPercent + step) : previous.maturityPercent;
    const stage = maturityPercent >= 100 ? 'mature' : maturityPercent >= 65 ? 'curing' : 'active';
    const temperatureC = stage === 'active'
      ? Math.min(62, 42 + (maturityPercent / 65) * 20)
      : stage === 'curing' ? Math.max(32, 62 - ((maturityPercent - 65) / 35) * 30) : 32;
    const next: PhysicalOrganicCompostBatch = {
      ...previous, stage, maturityPercent: Math.round(maturityPercent * 10) / 10,
      temperatureC: Math.round(temperatureC * 10) / 10,
      aerationDebt: Math.min(12, previous.aerationDebt + 1),
      lastUpdatedTick: source.worldTick, version: previous.version + 1,
    };
    batches[itemId] = next;
    changed = true;
    if (next.stage === 'mature') {
      const shortItemId = stableHash(itemId);
      const commandId = `system:compost-matured:${shortItemId}:${source.worldTick}`;
      newEvents.push({ schemaVersion: 1, eventId: `event:compost-matured:${shortItemId}:${source.worldTick}`, commandId,
        sequence: source.events.length + newEvents.length + 1, worldTick: source.worldTick,
        type: 'CompostBatchMatured', actorId: PHYSICAL_COMPOST_ACTOR_ID, itemId,
        entityIds: [itemId, PHYSICAL_COMPOST_STATION_ID], recipeId: previous.recipeId });
    }
  }
  if (!changed) return source;
  const nextState: PhysicalWorldState = {
    ...source, worldVersion: source.worldVersion + 1,
    organicCompost: { batches }, events: newEvents.length ? [...source.events, ...newEvents] : source.events,
  };
  const invariantErrors = validatePhysicalWorldInvariants(nextState);
  return invariantErrors.length === 0 ? nextState : source;
}

export interface TurnPhysicalCompostCommand {
  type: 'turn-physical-compost';
  commandId: string;
  actorId: string;
  itemId: string;
  toolItemId: string;
  toolContainerId: string;
  expectedWorldVersion: number;
}

function fail(
  state: PhysicalWorldState,
  commandId: string,
  code: PhysicalWorldErrorCode,
  message: string,
): TransferItemResult {
  return { ok: false, state, error: { commandId, success: false, code, message } };
}

function commandReplay(state: PhysicalWorldState, commandId: string, commandFingerprint: string): TransferItemResult | null {
  const receipt = state.receipts[commandId];
  if (!receipt) return null;
  if (receipt.commandFingerprint !== commandFingerprint) {
    return fail(state, commandId, 'COMMAND_ID_REUSED', 'Cette clé de commande a déjà été utilisée avec une autre action de compostage.');
  }
  return { ok: true, state, receipt: { ...receipt, replayed: true } };
}

/** Physical manual operation: an actor turns one real compost lot using a real garden tool. */
export function turnPhysicalCompostBatch(
  source: PhysicalWorldState,
  command: TurnPhysicalCompostCommand,
  context: PhysicalWorldDomainContext,
): TransferItemResult {
  const commandFingerprint = JSON.stringify(command);
  const replay = commandReplay(source, command.commandId, commandFingerprint);
  if (replay) return replay;
  if (!command.commandId.trim() || command.commandId.length > 160 || !command.actorId.trim()
      || !Number.isSafeInteger(command.expectedWorldVersion) || command.expectedWorldVersion < 0) {
    return fail(source, command.commandId || 'invalid-command', 'INVALID_COMMAND', 'Commande de retournement invalide.');
  }
  if (command.expectedWorldVersion !== source.worldVersion) return fail(source, command.commandId, 'STALE_WORLD_VERSION', 'Le monde a changé ; inspecte de nouveau le compost avant de le retourner.');
  const actor = source.actors[command.actorId];
  if (!actor) return fail(source, command.commandId, 'ACTOR_NOT_FOUND', 'Acteur introuvable.');
  const workstation = source.workstations?.[PHYSICAL_COMPOST_STATION_ID];
  if (!workstation || !workstation.active || workstation.condition <= 0) return fail(source, command.commandId, 'WORKSTATION_UNAVAILABLE', 'Le composteur est hors service.');
  const workstationAccess = workstation.access;
  const hasWorkstationAccess = workstationAccess.policy === 'open'
    || (workstationAccess.policy === 'owner' && workstationAccess.ownerId === actor.id)
    || (workstationAccess.policy === 'allowlist' && workstationAccess.actorIds.includes(actor.id));
  if (!hasWorkstationAccess) return fail(source, command.commandId, 'NO_ACCESS', 'Accès refusé au composteur.');
  if (distance(actor.position, workstation.position) > actor.interactionRangeMetres + 0.035) return fail(source, command.commandId, 'OUT_OF_RANGE', 'Le composteur est hors de portée.');
  if (!context.hasLineOfSightToWorkstation(actor, workstation)) return fail(source, command.commandId, 'NO_LINE_OF_SIGHT', 'Le composteur est masqué ou inaccessible.');
  const batch = source.organicCompost?.batches[command.itemId];
  const compostItem = source.items[command.itemId];
  const output = source.containers[workstation.outputContainerId];
  if (!batch || !compostItem || !isCompostItem(compostItem) || compostItem.location.kind !== 'container'
      || compostItem.location.containerId !== output?.id || !output?.itemIds.includes(compostItem.id)) {
    return fail(source, command.commandId, 'ITEM_NOT_FOUND', 'Ce lot de compost physique n’est plus sur le tas de maturation.');
  }
  if (batch.stage === 'mature') return fail(source, command.commandId, 'WORKSTATION_UNAVAILABLE', 'Ce lot est déjà mûr ; il peut être récupéré pour les parcelles.');
  if (batch.stage === 'quarantined' || batch.contaminationGrade === 'contaminated' || batch.contaminationGrade === 'rejected') {
    return fail(source, command.commandId, 'WORKSTATION_UNAVAILABLE', 'Lot mis en quarantaine : retire les contaminants avant toute valorisation.');
  }
  if (batch.lastTurnTick === source.worldTick) return fail(source, command.commandId, 'WORKSTATION_UNAVAILABLE', 'Ce lot a déjà été retourné pendant ce tick.');
  if (batch.aerationDebt < COMPOST_TURN_READY_DEBT) return fail(source, command.commandId, 'WORKSTATION_UNAVAILABLE', 'Le tas vient d’être aéré. Laisse la fermentation avancer avant le prochain retournement.');
  const toolContainer = source.containers[command.toolContainerId];
  const tool = source.items[command.toolItemId];
  const toolContainerAccess = toolContainer?.access;
  const hasToolContainerAccess = !!toolContainerAccess && (toolContainerAccess.policy === 'open'
    || (toolContainerAccess.policy === 'owner' && toolContainerAccess.ownerId === actor.id)
    || (toolContainerAccess.policy === 'allowlist' && toolContainerAccess.actorIds.includes(actor.id)));
  const toolDefinition = tool ? source.definitions[tool.definitionId] : undefined;
  if (!toolContainer || !hasToolContainerAccess || !tool || tool.location.kind !== 'container' || tool.location.containerId !== toolContainer.id
      || !toolContainer.itemIds.includes(tool.id) || !toolDefinition?.tags.includes('tool:garden')
      || toolDefinition.maxStack !== 1 || tool.quantity !== 1) {
    return fail(source, command.commandId, 'MISSING_TOOL', 'Un outil de jardinage physique (fourche ou aérateur) est nécessaire pour retourner le compost.');
  }
  if (tool.condition < COMPOST_TOOL_WEAR_PER_TURN) return fail(source, command.commandId, 'MISSING_TOOL', 'L’outil de jardinage est trop usé pour retourner le tas.');
  if (getReservedItemQuantity(source, tool.id) > 0) return fail(source, command.commandId, 'ITEM_RESERVED', 'Cet outil est réservé à une autre tâche.');
  if (tool.ownerId && tool.ownerId !== actor.id && !context.canTransferOwnedItem?.(actor, tool, toolContainer)) {
    return fail(source, command.commandId, 'NO_ACCESS', 'Cet outil appartient à un autre acteur.');
  }
  const eventId = `event:compost-turn:${stableHash(command.commandId)}`;
  const nextWorldVersion = source.worldVersion + 1;
  const nextBatch: PhysicalOrganicCompostBatch = {
    ...batch, turnCount: batch.turnCount + 1, aerationDebt: 0, lastTurnTick: source.worldTick,
    temperatureC: Math.min(65, batch.temperatureC + 1.5), version: batch.version + 1,
  };
  const event: PhysicalWorldEvent = {
    schemaVersion: 1, eventId, commandId: command.commandId, sequence: source.events.length + 1,
    worldTick: source.worldTick, type: 'CompostBatchTurned', actorId: actor.id, itemId: compostItem.id,
    quantity: 1, entityIds: [compostItem.id, tool.id, workstation.id], recipeId: batch.recipeId,
  };
  const receipt: CommandReceipt = {
    commandId: command.commandId, success: true, eventIds: [eventId], resultingWorldVersion: nextWorldVersion,
    commandFingerprint, affectedEntityIds: [compostItem.id, tool.id, workstation.id],
  };
  const nextState: PhysicalWorldState = {
    ...source, worldVersion: nextWorldVersion,
    items: { ...source.items, [tool.id]: { ...tool, condition: Math.max(0, tool.condition - COMPOST_TOOL_WEAR_PER_TURN), version: tool.version + 1 } },
    workstations: { ...source.workstations, [workstation.id]: { ...workstation, version: workstation.version + 1 } },
    organicCompost: { batches: { ...source.organicCompost?.batches, [compostItem.id]: nextBatch } },
    events: [...source.events, event], receipts: { ...source.receipts, [command.commandId]: receipt },
  };
  const invariantErrors = validatePhysicalWorldInvariants(nextState);
  if (invariantErrors.length) return fail(source, command.commandId, 'WORLD_INVARIANT_FAILED', invariantErrors.join('; '));
  return { ok: true, state: nextState, receipt };
}

export const PHYSICAL_COMPOST_LAYOUT = Object.freeze({
  position: { ...COMPOST_POSITION },
  machineHalfWidth: 0.42,
  machineHalfDepth: 0.32,
  input: { position: layoutPoint(COMPOST_POSITION, -0.9, 0.2), interactionPosition: layoutPoint(COMPOST_POSITION, -0.9, 0.85), halfWidth: 0.2, halfDepth: 0.22 },
  output: { position: layoutPoint(COMPOST_POSITION, 0.9, 0.2), interactionPosition: layoutPoint(COMPOST_POSITION, 0.9, 0.85), halfWidth: 0.2, halfDepth: 0.22 },
});
function layoutPoint(origin: WorldVector3, dx: number, dz: number): WorldVector3 {
  return { x: origin.x + dx, y: origin.y, z: origin.z + dz };
}
