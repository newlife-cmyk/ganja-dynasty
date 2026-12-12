/**
 * Authoritative, renderer-independent crop lifecycle for the first physical
 * hemp parcel. Seeds are consumed as real items; crops persist independently;
 * harvest creates a provenance-bearing world ItemEntity.
 */
import {
  validatePhysicalWorldInvariants,
  type PhysicalAgricultureState,
  type PhysicalCropEntity,
  type PhysicalCropPlot,
  type PhysicalWorldErrorCode,
  type PhysicalWorldEvent,
  type PhysicalWorldState,
  type TransferItemResult,
  type WorldVector3,
} from './physicalWorldCore';
import { executePhysicalWorldDomainCommand, type PhysicalWorldDomainContext } from './physicalWorldCommands';
import { PHYSICAL_COMPOST_ITEM_ID } from './physicalCompostTypes';

const WORLD_SURFACE_Y = -0.08;
// Deliberately distinct from the legacy bulk commodity `chanvre_graine` used
// by oil pressing and settlement markets. This is the selected fibre-cultivar
// seed packet authored for BUD's first field quest, not a duplicate of stock.
export const HEMP_SEED_DEFINITION_ID = 'semence_chanvre_fibre';
export const HEMP_FRESH_STALK_DEFINITION_ID = 'tige_chanvre_fraiche';
/** Harvested stalk lots belong to the communal hemp farm until delivered to retting. */
export const PHYSICAL_HEMP_FARM_OWNER = 'community:basse-rive-hemp-farm';
export const HEMP_RAW_SEED_DEFINITION_ID = 'graine_chanvre_brute';
export const HEMP_CLEANED_SEED_DEFINITION_ID = 'graine_chanvre_nettoyee';
export const HEMP_SEED_CHAFF_DEFINITION_ID = 'menue_paille_chanvre';
export const HEMP_CULTIVAR_ID = 'fibre-val-morne-01';
export const HEMP_SEED_WORLD_ITEM_ID = 'basse-rive-hemp-seed-sack';
export const HEMP_PLOT_ID = 'basse-rive-hemp-pilot-plot';
export const HEMP_SEED_POSITION: WorldVector3 = { x: -4.9, y: WORLD_SURFACE_Y + 0.12, z: -17.2 };
export const HEMP_PLOT_POSITION: WorldVector3 = { x: -4.9, y: WORLD_SURFACE_Y, z: -19.25 };
export const HEMP_PLOT_INTERACTION_POSITION: WorldVector3 = { x: -4.9, y: WORLD_SURFACE_Y, z: -18.25 };
export const HEMP_CROP_MATURITY_TICKS = 60;
export const HEMP_CROP_GRACE_TICKS = 24;

export interface PlantPhysicalCropCommand {
  type: 'plant-physical-crop';
  commandId: string;
  actorId: string;
  plotId: string;
  seedItemId: string;
  sourceContainerId: string;
  cultivarId: string;
  expectedWorldVersion: number;
}

export interface ApplyPhysicalCompostCommand {
  type: 'apply-physical-compost';
  commandId: string;
  actorId: string;
  plotId: string;
  itemId: string;
  sourceContainerId: string;
  expectedWorldVersion: number;
}

/** A real compost item is consumed once and increases the plot's fertility/humus. */
export function applyPhysicalCompostToPlot(
  source: PhysicalWorldState,
  command: ApplyPhysicalCompostCommand,
  context: PhysicalWorldDomainContext,
): TransferItemResult {
  const fingerprint = JSON.stringify(command);
  const replay = commandReplay(source, command.commandId, fingerprint);
  if (replay) return replay;
  const envelopeFailure = validCommandEnvelope(source, command.commandId, command.actorId, command.expectedWorldVersion);
  if (envelopeFailure) return fail(source, command.commandId, 'INVALID_COMMAND', envelopeFailure);
  const plot = source.agriculture?.plots[command.plotId];
  const item = source.items[command.itemId];
  const definition = item ? source.definitions[item.definitionId] : undefined;
  if (!plot || !source.agriculture) return fail(source, command.commandId, 'WORKSTATION_NOT_FOUND', 'Parcelle agricole introuvable.');
  if (!item || item.definitionId !== PHYSICAL_COMPOST_ITEM_ID || item.location.kind !== 'container'
      || item.location.containerId !== command.sourceContainerId || !definition?.tags.includes('soil-amendment')) {
    return fail(source, command.commandId, 'ITEM_NOT_FOUND', 'Un véritable sac de compost physique doit être présent dans le conteneur source.');
  }
  const compostBatch = source.organicCompost?.batches[item.id]
    ?? (item.parentStackId ? source.organicCompost?.batches[item.parentStackId] : undefined);
  if (compostBatch?.maintenanceJobId) {
    return fail(source, command.commandId, 'ITEM_RESERVED', 'Ce sac est réservé à un villageois chargé de son entretien. Attends la fin de la tâche avant l’épandage.');
  }
  if (compostBatch && compostBatch.stage !== 'mature') {
    const stateLabel = compostBatch.stage === 'quarantined' ? 'mis en quarantaine' : 'encore en maturation';
    return fail(source, command.commandId, 'WORKSTATION_UNAVAILABLE', `Ce compost est ${stateLabel} (${Math.round(compostBatch.maturityPercent)}%). Retourne-le et attends sa maturation complète avant épandage.`);
  }
  if (compostBatch && ['contaminated', 'rejected'].includes(compostBatch.contaminationGrade)) {
    return fail(source, command.commandId, 'WORKSTATION_UNAVAILABLE', 'Ce lot présente une contamination : il ne peut pas être appliqué au sol.');
  }
  const crop = plot.cropId ? source.agriculture.crops[plot.cropId] : undefined;
  if (crop && ['mature', 'withered'].includes(crop.stage)) {
    return fail(source, command.commandId, 'WORKSTATION_UNAVAILABLE', 'Le compost doit être appliqué avant la maturité ou après la récolte.');
  }
  if ((plot.soilQuality >= 99 && (plot.organicMatterPercent ?? 24) >= 99)) {
    return fail(source, command.commandId, 'WORKSTATION_UNAVAILABLE', 'Le sol est déjà saturé en matière organique et en fertilité.');
  }
  const accessFailure = validateActorAtPlot(source, command.actorId, plot, context);
  if (accessFailure) return fail(source, command.commandId, 'OUT_OF_RANGE', accessFailure);
  const consumed = executePhysicalWorldDomainCommand(source, {
    type: 'consume-item', commandId: command.commandId, actorId: command.actorId,
    itemId: item.id, sourceContainerId: command.sourceContainerId, quantity: 1,
    reason: `soil-amendment:${plot.id}`, expectedWorldVersion: command.expectedWorldVersion,
  }, context);
  if (!consumed.ok) return consumed;
  const strength = (item.quality ?? 70) >= 85 ? 10 : 8;
  const nextPlot: PhysicalCropPlot = {
    ...plot,
    soilQuality: Math.min(100, plot.soilQuality + strength),
    organicMatterPercent: Math.min(100, (plot.organicMatterPercent ?? 24) + strength + 2),
    version: plot.version + 1,
  };
  const crops = { ...source.agriculture.crops };
  if (crop && crop.stage !== 'harvested') {
    const quality = Math.min(100, crop.quality + Math.max(2, Math.round(strength * 0.55)));
    crops[crop.id] = {
      ...crop, quality,
      yieldQuantity: Math.max(1, Math.min(12, 2 + Math.floor(quality / 35))),
      seedYieldQuantity: Math.max(6, Math.min(12, 4 + Math.floor(quality / 15))),
      version: crop.version + 1,
    };
  }
  const event: PhysicalWorldEvent = {
    schemaVersion: 1,
    eventId: `event:${command.commandId}:compost`,
    commandId: command.commandId,
    sequence: consumed.state.events.length + 1,
    worldTick: consumed.state.worldTick,
    type: 'CompostApplied',
    actorId: command.actorId,
    itemId: consumed.receipt.movedItemId ?? command.itemId,
    quantity: 1,
    entityIds: [command.plotId, item.id, ...(crop ? [crop.id] : [])],
  };
  const receipt = consumed.state.receipts[command.commandId];
  const nextVersion = consumed.state.worldVersion + 1;
  const nextReceipt = { ...receipt, eventIds: [...receipt.eventIds, event.eventId], resultingWorldVersion: nextVersion,
    commandFingerprint: fingerprint, affectedEntityIds: [...new Set([...(receipt.affectedEntityIds ?? []), command.plotId, item.id, ...(crop ? [crop.id] : [])])] };
  return {
    ok: true,
    state: { ...consumed.state, worldVersion: nextVersion,
      agriculture: { ...source.agriculture, plots: { ...source.agriculture.plots, [plot.id]: nextPlot }, crops },
      events: [...consumed.state.events, event], receipts: { ...consumed.state.receipts, [command.commandId]: nextReceipt } },
    receipt: nextReceipt,
  };
}

export interface HarvestPhysicalCropCommand {
  type: 'harvest-physical-crop';
  commandId: string;
  actorId: string;
  plotId: string;
  expectedWorldVersion: number;
}

function fail(state: PhysicalWorldState, commandId: string, code: PhysicalWorldErrorCode, message: string): TransferItemResult {
  return { ok: false, state, error: { commandId, success: false, code, message } };
}

function distance2D(a: WorldVector3, b: WorldVector3): number {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

function stableHash(value: string): string {
  let hash = 0xcbf29ce484222325n;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= BigInt(value.charCodeAt(index));
    hash = BigInt.asUintN(64, hash * 0x100000001b3n);
  }
  return hash.toString(16).padStart(16, '0');
}

function commandReplay(state: PhysicalWorldState, commandId: string, fingerprint: string): TransferItemResult | null {
  const receipt = state.receipts[commandId];
  if (!receipt) return null;
  if (receipt.commandFingerprint !== fingerprint) {
    return fail(state, commandId, 'COMMAND_ID_REUSED', 'Cette clé de commande a déjà été utilisée avec une autre action agricole.');
  }
  return { ok: true, state, receipt: { ...receipt, replayed: true } };
}

export function createDefaultPhysicalAgricultureState(): PhysicalAgricultureState {
  const plot: PhysicalCropPlot = {
    id: HEMP_PLOT_ID,
    zoneId: 'zone_verte',
    position: { ...HEMP_PLOT_POSITION },
    interactionPosition: { ...HEMP_PLOT_INTERACTION_POSITION },
    soilQuality: 76,
    moisturePercent: 72,
    organicMatterPercent: 24,
    version: 0,
  };
  return { seedSourceItemId: HEMP_SEED_WORLD_ITEM_ID, plots: { [plot.id]: plot }, crops: {} };
}

/** Additive migration for an existing v14 physical-world snapshot. */
export function ensurePhysicalAgricultureInfrastructure(source: PhysicalWorldState): PhysicalWorldState {
  const hasPlot = !!source.agriculture?.plots?.[HEMP_PLOT_ID];
  const hasSeedDefinition = !!source.definitions[HEMP_SEED_DEFINITION_ID];
  const hasStalkDefinition = !!source.definitions[HEMP_FRESH_STALK_DEFINITION_ID];
  const hasRawSeedDefinition = !!source.definitions[HEMP_RAW_SEED_DEFINITION_ID];
  const hasCleanedSeedDefinition = !!source.definitions[HEMP_CLEANED_SEED_DEFINITION_ID];
  const hasSeedChaffDefinition = !!source.definitions[HEMP_SEED_CHAFF_DEFINITION_ID];
  const hasSeedItem = !!source.items[HEMP_SEED_WORLD_ITEM_ID];
  const cropYieldSchemaReady = Object.values(source.agriculture?.crops ?? {}).every(crop => Number.isSafeInteger(crop.seedYieldQuantity));
  const soilSchemaReady = Object.values(source.agriculture?.plots ?? {}).every(plot => Number.isFinite(plot.organicMatterPercent));
  if (hasPlot && soilSchemaReady && hasSeedDefinition && hasStalkDefinition && hasRawSeedDefinition && hasCleanedSeedDefinition && hasSeedChaffDefinition && hasSeedItem && cropYieldSchemaReady) return source;

  const definitions = {
    ...source.definitions,
    ...(hasSeedDefinition ? {} : { [HEMP_SEED_DEFINITION_ID]: {
      id: HEMP_SEED_DEFINITION_ID, maxStack: 30, unitMassKg: 0.025, unitVolumeLitres: 0.035,
      tags: ['bio', 'seed', 'hemp', 'agriculture-input'],
    } }),
    ...(hasStalkDefinition ? {} : { [HEMP_FRESH_STALK_DEFINITION_ID]: {
      id: HEMP_FRESH_STALK_DEFINITION_ID, maxStack: 12, unitMassKg: 0.45, unitVolumeLitres: 0.85,
      tags: ['material', 'bio', 'hemp', 'fresh-biomass', 'harvest'],
    } }),
    ...(hasRawSeedDefinition ? {} : { [HEMP_RAW_SEED_DEFINITION_ID]: {
      id: HEMP_RAW_SEED_DEFINITION_ID, maxStack: 30, unitMassKg: 0.05, unitVolumeLitres: 0.065,
      tags: ['material', 'bio', 'hemp', 'seed', 'food-input', 'harvest'],
    } }),
    ...(hasCleanedSeedDefinition ? {} : { [HEMP_CLEANED_SEED_DEFINITION_ID]: {
      id: HEMP_CLEANED_SEED_DEFINITION_ID, maxStack: 30, unitMassKg: 0.045, unitVolumeLitres: 0.05,
      tags: ['material', 'bio', 'hemp', 'seed', 'food-input', 'agriculture-input'],
    } }),
    ...(hasSeedChaffDefinition ? {} : { [HEMP_SEED_CHAFF_DEFINITION_ID]: {
      id: HEMP_SEED_CHAFF_DEFINITION_ID, maxStack: 30, unitMassKg: 0.015, unitVolumeLitres: 0.04,
      tags: ['material', 'bio', 'hemp', 'byproduct', 'compost-input'],
    } }),
  };
  const items = hasSeedItem || source.agriculture !== undefined ? source.items : {
    ...source.items,
    [HEMP_SEED_WORLD_ITEM_ID]: {
      id: HEMP_SEED_WORLD_ITEM_ID,
      definitionId: HEMP_SEED_DEFINITION_ID,
      quantity: 6,
      location: { kind: 'world' as const, zoneId: 'zone_verte', position: { ...HEMP_SEED_POSITION } },
      interactionPosition: { x: HEMP_SEED_POSITION.x, y: WORLD_SURFACE_Y, z: HEMP_SEED_POSITION.z + 0.72 },
      condition: 100,
      quality: 78,
      lotId: 'lot:basse-rive:starter-hemp-seed',
      provenance: ['quest-supply:basse-rive-hemp-seed-sack', 'cultivar:fibre-val-morne-01'],
      version: 0,
    },
  };
  return {
    ...source,
    worldVersion: source.worldVersion + 1,
    definitions,
    items,
    agriculture: source.agriculture ? {
      seedSourceItemId: source.agriculture.seedSourceItemId,
      plots: Object.fromEntries(Object.entries(source.agriculture.plots).map(([id, plot]) => [id, { ...plot, organicMatterPercent: Number.isFinite(plot.organicMatterPercent) ? plot.organicMatterPercent : 24 }])),
      crops: Object.fromEntries(Object.entries(source.agriculture.crops).map(([id, crop]) => [id, {
        ...crop, seedYieldQuantity: Number.isSafeInteger(crop.seedYieldQuantity) ? crop.seedYieldQuantity : Math.max(6, Math.min(12, 4 + Math.floor(crop.quality / 15))),
      }])),
    } : createDefaultPhysicalAgricultureState(),
  };
}

function validCommandEnvelope(state: PhysicalWorldState, commandId: string, actorId: string, expectedWorldVersion: number): string | null {
  if (!commandId.trim() || commandId.length > 160 || !actorId.trim() || actorId.length > 160
      || !Number.isSafeInteger(expectedWorldVersion) || expectedWorldVersion < 0) return 'Commande agricole invalide.';
  if (expectedWorldVersion !== state.worldVersion) return 'Le monde a changé ; réessaie avec son état actuel.';
  if (!state.actors[actorId]) return 'Acteur agricole introuvable.';
  return null;
}

function validateActorAtPlot(
  state: PhysicalWorldState,
  actorId: string,
  plot: PhysicalCropPlot,
  context: PhysicalWorldDomainContext,
): string | null {
  const actor = state.actors[actorId];
  if (distance2D(actor.position, plot.interactionPosition) > actor.interactionRangeMetres + 0.035) return 'La parcelle est hors de portée.';
  if (!context.hasLineOfSightToPosition(actor, plot.interactionPosition)) return 'La parcelle est masquée ou inaccessible.';
  return null;
}

/** Planting consumes one physical seed and records the crop in the same returned transaction. */
export function plantPhysicalCrop(
  source: PhysicalWorldState,
  command: PlantPhysicalCropCommand,
  context: PhysicalWorldDomainContext,
): TransferItemResult {
  const fingerprint = JSON.stringify(command);
  const replay = commandReplay(source, command.commandId, fingerprint);
  if (replay) return replay;
  const envelopeFailure = validCommandEnvelope(source, command.commandId, command.actorId, command.expectedWorldVersion);
  if (envelopeFailure) return fail(source, command.commandId, 'INVALID_COMMAND', envelopeFailure);
  const agriculture = source.agriculture;
  const plot = agriculture?.plots[command.plotId];
  if (!plot) return fail(source, command.commandId, 'WORKSTATION_NOT_FOUND', 'Parcelle agricole introuvable.');
  if (plot.cropId) return fail(source, command.commandId, 'WORKSTATION_UNAVAILABLE', 'Cette parcelle est déjà occupée.');
  if (!Number.isFinite(plot.soilQuality) || plot.soilQuality < 15 || plot.moisturePercent < 20) {
    return fail(source, command.commandId, 'WORKSTATION_UNAVAILABLE', 'Le sol est trop pauvre ou trop sec pour planter.');
  }
  if (command.cultivarId !== HEMP_CULTIVAR_ID) return fail(source, command.commandId, 'INVALID_COMMAND', 'Variété de semence inconnue.');
  const accessFailure = validateActorAtPlot(source, command.actorId, plot, context);
  if (accessFailure) return fail(source, command.commandId, 'OUT_OF_RANGE', accessFailure);
  const seed = source.items[command.seedItemId];
  const isStarterSeed = seed?.definitionId === HEMP_SEED_DEFINITION_ID;
  const isCleanedSeed = seed?.definitionId === HEMP_CLEANED_SEED_DEFINITION_ID
    && seed.provenance.includes(`cultivar:${command.cultivarId}`);
  if (!seed || (!isStarterSeed && !isCleanedSeed) || seed.location.kind !== 'container'
      || seed.location.containerId !== command.sourceContainerId) {
    return fail(source, command.commandId, 'ITEM_NOT_FOUND', 'Il faut une semence de départ ou une graine nettoyée traçable dans le conteneur indiqué.');
  }

  const consumed = executePhysicalWorldDomainCommand(source, {
    type: 'consume-item',
    commandId: command.commandId,
    actorId: command.actorId,
    itemId: command.seedItemId,
    sourceContainerId: command.sourceContainerId,
    quantity: 1,
    reason: `planted:${plot.id}`,
    expectedWorldVersion: command.expectedWorldVersion,
  }, context);
  if (!consumed.ok) return consumed;

  const seedItemId = consumed.receipt.movedItemId ?? command.seedItemId;
  const cropId = `crop:${stableHash(`${plot.id}|${command.commandId}`)}`;
  const quality = Math.max(0, Math.min(100, Math.round(plot.soilQuality * 0.65 + plot.moisturePercent * 0.25 + (plot.organicMatterPercent ?? 24) * 0.1)));
  const crop: PhysicalCropEntity = {
    id: cropId,
    plotId: plot.id,
    cultivarId: command.cultivarId,
    seedItemId,
    plantedByActorId: command.actorId,
    plantedTick: source.worldTick,
    lastGrowthTick: source.worldTick,
    growthTicks: 0,
    stressTicks: 0,
    stage: 'seedling',
    quality,
    yieldQuantity: Math.max(1, Math.min(12, 2 + Math.floor(quality / 35))),
    seedYieldQuantity: Math.max(6, Math.min(12, 4 + Math.floor(quality / 15))),
    version: 0,
  };
  const event: PhysicalWorldEvent = {
    schemaVersion: 1,
    eventId: `event:${command.commandId}:1`,
    commandId: command.commandId,
    sequence: consumed.state.events.length + 1,
    worldTick: consumed.state.worldTick,
    type: 'CropPlanted',
    actorId: command.actorId,
    itemId: seedItemId,
    quantity: 1,
    entityIds: [crop.id, plot.id, seedItemId],
  };
  const priorReceipt = consumed.state.receipts[command.commandId];
  const receipt = {
    ...priorReceipt,
    commandFingerprint: fingerprint,
    eventIds: [...priorReceipt.eventIds, event.eventId],
    affectedEntityIds: [...new Set([...(priorReceipt.affectedEntityIds ?? []), crop.id, plot.id])],
  };
  const state: PhysicalWorldState = {
    ...consumed.state,
    agriculture: {
      seedSourceItemId: agriculture!.seedSourceItemId,
      plots: { ...agriculture!.plots, [plot.id]: { ...plot, cropId, version: plot.version + 1 } },
      crops: { ...agriculture!.crops, [crop.id]: crop },
    },
    receipts: { ...consumed.state.receipts, [command.commandId]: receipt },
    events: [...consumed.state.events, event],
  };
  const invariantErrors = validatePhysicalWorldInvariants(state);
  if (invariantErrors.length) return fail(source, command.commandId, 'WORLD_INVARIANT_FAILED', invariantErrors.join('; '));
  return { ok: true, state, receipt };
}

/**
 * Advances crop state from logical world time. Moisture is consumed gradually;
 * dry soil pauses growth and sustained drought eventually withers the plant.
 */
export function advancePhysicalAgriculture(source: PhysicalWorldState): PhysicalWorldState {
  const agriculture = source.agriculture;
  if (!agriculture || !Object.keys(agriculture.crops).length) return source;
  let changed = false;
  const crops: Record<string, PhysicalCropEntity> = { ...agriculture.crops };
  const plots: Record<string, PhysicalCropPlot> = { ...agriculture.plots };
  const pendingCropEvents: PhysicalWorldEvent[] = [];

  for (const initialCrop of Object.values(agriculture.crops).sort((a, b) => a.id.localeCompare(b.id))) {
    if (initialCrop.stage === 'harvested' || initialCrop.stage === 'withered' || initialCrop.lastGrowthTick >= source.worldTick) continue;
    const plot = plots[initialCrop.plotId];
    if (!plot) continue;
    let moisture = plot.moisturePercent;
    let growthTicks = initialCrop.growthTicks;
    let stressTicks = initialCrop.stressTicks;
    let stage: PhysicalCropEntity['stage'] = initialCrop.stage;
    let maturedAtTick = initialCrop.maturedAtTick;
    for (let tick = initialCrop.lastGrowthTick + 1; tick <= source.worldTick; tick += 1) {
      if (tick % 12 === 0) moisture = Math.max(0, moisture - 1);
      if (moisture >= 25) {
        growthTicks = Math.min(HEMP_CROP_MATURITY_TICKS, growthTicks + 1);
        stressTicks = 0;
      } else {
        stressTicks += 1;
      }
      if (growthTicks >= HEMP_CROP_MATURITY_TICKS) {
        if (maturedAtTick === undefined) maturedAtTick = tick;
        stage = tick - maturedAtTick >= HEMP_CROP_GRACE_TICKS ? 'withered' : 'mature';
      } else if (stressTicks >= 36) {
        stage = 'withered';
      } else if (growthTicks >= 42) stage = 'flowering';
      else if (growthTicks >= 12) stage = 'vegetative';
      else stage = 'seedling';
      if (stage === 'withered') break;
    }
    const nextCrop: PhysicalCropEntity = {
      ...initialCrop,
      growthTicks,
      stressTicks,
      stage,
      lastGrowthTick: source.worldTick,
      ...(maturedAtTick !== undefined ? { maturedAtTick } : {}),
      version: initialCrop.version + 1,
    };
    crops[nextCrop.id] = nextCrop;
    plots[plot.id] = { ...plot, moisturePercent: moisture, ...(stage === 'withered' ? { cropId: undefined } : {}), version: plot.version + 1 };
    changed = true;
    if (initialCrop.stage !== 'mature' && stage === 'mature') {
      pendingCropEvents.push({
        schemaVersion: 1,
        eventId: `event:crop-matured:${nextCrop.id}:${source.worldTick}`,
        commandId: `crop-matured:${nextCrop.id}:${source.worldTick}`,
        sequence: 0,
        worldTick: source.worldTick,
        type: 'CropMatured',
        actorId: nextCrop.plantedByActorId,
        entityIds: [nextCrop.id, plot.id],
      });
    }
    if (stage === 'withered') {
      // The crop record is retained for inspection; only its plot becomes reusable.
      const actorId = source.actors[nextCrop.plantedByActorId] ? nextCrop.plantedByActorId : Object.keys(source.actors)[0];
      const event: PhysicalWorldEvent = {
        schemaVersion: 1,
        eventId: `event:crop-withered:${nextCrop.id}:${source.worldTick}`,
        commandId: `crop-withered:${nextCrop.id}:${source.worldTick}`,
        sequence: 0,
        worldTick: source.worldTick,
        type: 'CropWithered',
        actorId,
        entityIds: [nextCrop.id, plot.id],
      };
      // Events are appended below after all crop states have been calculated.
      pendingCropEvents.push(event);
    }
  }
  if (!changed) return source;
  const sequenceStart = source.events.length;
  const events = [...source.events, ...pendingCropEvents.map((event, index) => ({ ...event, sequence: sequenceStart + index + 1 }))];
  return { ...source, agriculture: { seedSourceItemId: agriculture.seedSourceItemId, plots, crops }, events };
}

/** Harvests a mature crop into a new physical world lot at the plot's edge. */
export function harvestPhysicalCrop(
  source: PhysicalWorldState,
  command: HarvestPhysicalCropCommand,
  context: PhysicalWorldDomainContext,
): TransferItemResult {
  const fingerprint = JSON.stringify(command);
  const replay = commandReplay(source, command.commandId, fingerprint);
  if (replay) return replay;
  const envelopeFailure = validCommandEnvelope(source, command.commandId, command.actorId, command.expectedWorldVersion);
  if (envelopeFailure) return fail(source, command.commandId, 'INVALID_COMMAND', envelopeFailure);
  const plot = source.agriculture?.plots[command.plotId];
  const crop = plot?.cropId ? source.agriculture?.crops[plot.cropId] : undefined;
  if (!plot || !crop) return fail(source, command.commandId, 'WORKSTATION_NOT_FOUND', 'Aucune plante vivante n’occupe cette parcelle.');
  if (crop.stage !== 'mature') return fail(source, command.commandId, 'WORKSTATION_UNAVAILABLE', 'La plante n’est pas encore mûre pour la récolte.');
  const accessFailure = validateActorAtPlot(source, command.actorId, plot, context);
  if (accessFailure) return fail(source, command.commandId, 'OUT_OF_RANGE', accessFailure);
  const definition = source.definitions[HEMP_FRESH_STALK_DEFINITION_ID];
  const seedDefinition = source.definitions[HEMP_RAW_SEED_DEFINITION_ID];
  if (!definition || !seedDefinition) return fail(source, command.commandId, 'DEFINITION_NOT_FOUND', 'Définition des tiges ou des graines brutes absente.');
  const outputId = `harvest:${stableHash(`${crop.id}|${command.commandId}|stalks`)}`;
  const seedOutputId = `harvest:${stableHash(`${crop.id}|${command.commandId}|seeds`)}`;
  if (source.items[outputId] || source.items[seedOutputId]) return fail(source, command.commandId, 'ITEM_ID_CONFLICT', 'Cette récolte possède déjà un lot de sortie.');
  const position = { x: plot.position.x + 0.42, y: WORLD_SURFACE_Y + 0.12, z: plot.position.z + 0.18 };
  const seedPosition = { x: plot.position.x - 0.38, y: WORLD_SURFACE_Y + 0.10, z: plot.position.z + 0.26 };
  if (!context.canPlaceItem(plot.zoneId, position, definition.id) || !context.canPlaceItem(plot.zoneId, seedPosition, seedDefinition.id)) {
    return fail(source, command.commandId, 'WORLD_INVARIANT_FAILED', 'Aucun espace autorisé pour déposer les lots récoltés.');
  }
  const item = {
    id: outputId,
    definitionId: definition.id,
    quantity: crop.yieldQuantity,
    location: { kind: 'world' as const, zoneId: plot.zoneId, position },
    interactionPosition: { ...plot.interactionPosition },
    condition: 100,
    ownerId: PHYSICAL_HEMP_FARM_OWNER,
    quality: crop.quality,
    moisturePercent: 64,
    lotId: `lot:${stableHash(`${crop.id}|${command.commandId}|hemp-stalks`)}`,
    provenance: [`crop:${crop.id}`, `plot:${plot.id}`, `seed:${crop.seedItemId}`, `cultivar:${crop.cultivarId}`, `harvest:${command.commandId}`],
    version: 0,
  };
  const seedItem = {
    id: seedOutputId, definitionId: seedDefinition.id, quantity: crop.seedYieldQuantity,
    location: { kind: 'world' as const, zoneId: plot.zoneId, position: seedPosition },
    interactionPosition: { ...plot.interactionPosition }, condition: 100, quality: crop.quality, moisturePercent: 24,
    lotId: `lot:${stableHash(`${crop.id}|${command.commandId}|hemp-seeds`)}`,
    provenance: [`crop:${crop.id}`, `plot:${plot.id}`, `seed:${crop.seedItemId}`, `cultivar:${crop.cultivarId}`, `harvest:${command.commandId}`, 'product-stream:hemp-grain'],
    version: 0,
  };
  const event: PhysicalWorldEvent = {
    schemaVersion: 1,
    eventId: `event:${command.commandId}:0`,
    commandId: command.commandId,
    sequence: source.events.length + 1,
    worldTick: source.worldTick,
    type: 'CropHarvested',
    actorId: command.actorId,
    itemId: item.id,
    quantity: item.quantity,
    entityIds: [crop.id, plot.id, item.id, seedItem.id],
    to: { kind: 'world', zoneId: plot.zoneId, position },
  };
  const nextCrop: PhysicalCropEntity = { ...crop, stage: 'harvested', harvestedItemId: item.id, harvestedSeedItemId: seedItem.id, harvestedTick: source.worldTick, version: crop.version + 1 };
  const nextPlot: PhysicalCropPlot = { ...plot, cropId: undefined, version: plot.version + 1 };
  const nextWorldVersion = source.worldVersion + 1;
  const receipt = {
    commandId: command.commandId,
    success: true as const,
    eventIds: [event.eventId],
    resultingWorldVersion: nextWorldVersion,
    commandFingerprint: fingerprint,
    movedItemId: item.id,
    movedQuantity: item.quantity,
    affectedEntityIds: [item.id, seedItem.id, crop.id, plot.id],
  };
  const state: PhysicalWorldState = {
    ...source,
    worldVersion: nextWorldVersion,
    items: { ...source.items, [item.id]: item, [seedItem.id]: seedItem },
    agriculture: {
      seedSourceItemId: source.agriculture!.seedSourceItemId,
      plots: { ...source.agriculture!.plots, [plot.id]: nextPlot },
      crops: { ...source.agriculture!.crops, [crop.id]: nextCrop },
    },
    receipts: { ...source.receipts, [command.commandId]: receipt },
    events: [...source.events, event],
  };
  const invariantErrors = validatePhysicalWorldInvariants(state);
  if (invariantErrors.length) return fail(source, command.commandId, 'WORLD_INVARIANT_FAILED', invariantErrors.join('; '));
  return { ok: true, state, receipt };
}
