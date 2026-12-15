import type { ZoneId } from '../../core/types';
import type { GameState } from '../../core/store';
import type {
  ContainerEntity,
  ItemEntity,
  PhysicalActor,
  PhysicalHaulingJob,
  PhysicalWorkstation,
  WorldVector3,
} from '../../simulation/physicalWorldCore';
import type { Profession, Resident, ResidentWorkforceState, Shipment, VillageKey } from '../../simulation/villages';
import { getResidentStation } from '../../simulation/villageLayout';
import { assignResidentWorkSlots, getResidentDestination, getResidentHomePoint } from '../../simulation/residentTravel';

/**
 * Renderer-only projection of authoritative gameplay state.
 *
 * This file deliberately contains no PlayCanvas or Three.js imports. The same
 * snapshot can feed browser renderers, diagnostics and deterministic tests.
 * It never creates IDs, stock, transforms for unpositioned entities or jobs.
 */
export interface PlayCanvasActorSnapshot {
  id: string;
  kind: 'player' | 'resident' | 'automation' | 'other';
  position: WorldVector3;
  heading?: number;
  interactionRangeMetres: number;
}

export interface PlayCanvasWorldItemSnapshot {
  id: string;
  definitionId: string;
  quantity: number;
  zoneId: string;
  position: WorldVector3;
  interactionPosition?: WorldVector3;
  condition: number;
  ownerId?: string;
  lotId?: string;
  quality?: number;
  moisturePercent?: number;
}

export interface PlayCanvasContainerContentSnapshot {
  definitionId: string;
  quantity: number;
  itemIds: readonly string[];
  reservedQuantity: number;
}

export interface PlayCanvasContainerItemSnapshot {
  id: string;
  definitionId: string;
  quantity: number;
  reservedQuantity: number;
  condition: number;
  provenance: readonly string[];
  ownerId?: string;
  lotId?: string;
  quality?: number;
  moisturePercent?: number;
}

export interface PlayCanvasContainerHaulingSnapshot {
  id: string;
  workerActorId: string;
  phase: PhysicalHaulingJob['phase'];
  itemId: string;
  quantity: number;
  blockedReason?: string;
}

export interface PlayCanvasContainerSnapshot {
  id: string;
  kind: ContainerEntity['kind'];
  position: WorldVector3;
  interactionPosition?: WorldVector3;
  ownerActorId?: string;
  heading?: number;
  capacityMassKg: number;
  capacityVolumeLitres: number;
  maxSlots: number;
  itemCount: number;
  quantityTotal: number;
  contents: readonly PlayCanvasContainerContentSnapshot[];
  items: readonly PlayCanvasContainerItemSnapshot[];
  haulingJob?: PlayCanvasContainerHaulingSnapshot;
}

export interface PlayCanvasWorkstationSnapshot {
  id: string;
  position: WorldVector3;
  tags: readonly string[];
  active: boolean;
  condition: number;
  operationalStatus?: PhysicalWorkstation['operationalStatus'];
  inputContainerId: string;
  outputContainerId: string;
  inputItemCount: number;
  outputItemCount: number;
}

export interface PlayCanvasCropSnapshot {
  id: string;
  plotId: string;
  cultivarId: string;
  stage: 'seedling' | 'vegetative' | 'flowering' | 'mature' | 'withered' | 'harvested';
  position: WorldVector3;
  quality: number;
  yieldQuantity: number;
  seedYieldQuantity: number;
}

export interface PlayCanvasResidentSnapshot {
  id: string;
  name: string;
  village: VillageKey;
  profession: Profession;
  lifeStage: Resident['lifeStage'];
  workplace: string;
  home: string;
  activity: string;
  mood: Resident['mood'];
  workforceState?: ResidentWorkforceState;
  workforceReason?: string;
  workTaskStage?: NonNullable<Resident['workTask']>['stage'];
  needs: Readonly<Resident['needs']>;
  professionLevel?: number;
  destination: 'home' | 'work';
  position: WorldVector3;
  homePosition: WorldVector3;
  workPosition: WorldVector3;
  heading: number;
}

export interface PlayCanvasShipmentSnapshot {
  id: string;
  from: VillageKey;
  to: VillageKey;
  good: Shipment['good'];
  amount: number;
  progress: number;
  duration: number;
  returning: boolean;
  roadDistance: number;
  roadEdgeIds: readonly string[];
  roadDirections: readonly boolean[];
}

export interface PlayCanvasWorldSnapshot {
  schemaVersion: 1;
  zone: ZoneId;
  world: {
    version: number;
    tick: number;
  };
  actors: readonly PlayCanvasActorSnapshot[];
  items: readonly PlayCanvasWorldItemSnapshot[];
  containers: readonly PlayCanvasContainerSnapshot[];
  workstations: readonly PlayCanvasWorkstationSnapshot[];
  crops: readonly PlayCanvasCropSnapshot[];
  residents: readonly PlayCanvasResidentSnapshot[];
  shipments: readonly PlayCanvasShipmentSnapshot[];
  greenhouse: {
    seedPlanted: boolean;
    valveActivated: boolean;
    questActive: boolean;
  };
  metrics: {
    actorCount: number;
    worldItemCount: number;
    positionedContainerCount: number;
    workstationCount: number;
    cropCount: number;
    activeWorkOrderCount: number;
    residentCount: number;
    shipmentCount: number;
    activeHaulingJobCount: number;
    physicalCartCount: number;
    physicalCartCargoItemCount: number;
    physicalCartCargoQuantity: number;
  };
}

const byId = <T extends { id: string }>(left: T, right: T): number => left.id.localeCompare(right.id, 'en');

function actorKind(id: string): PlayCanvasActorSnapshot['kind'] {
  if (id === 'bud') return 'player';
  if (id.startsWith('resident:')) return 'resident';
  if (id.startsWith('automation:')) return 'automation';
  return 'other';
}

function cloneVector(position: WorldVector3): WorldVector3 {
  return { x: position.x, y: position.y, z: position.z };
}

function positionedActors(actors: Readonly<Record<string, PhysicalActor>>): PlayCanvasActorSnapshot[] {
  return Object.values(actors).map(actor => ({
    id: actor.id,
    kind: actorKind(actor.id),
    position: cloneVector(actor.position),
    ...(typeof actor.heading === 'number' ? { heading: actor.heading } : {}),
    interactionRangeMetres: actor.interactionRangeMetres,
  })).sort(byId);
}

function worldItems(items: Readonly<Record<string, ItemEntity>>): PlayCanvasWorldItemSnapshot[] {
  return Object.values(items)
    .filter((item): item is ItemEntity & { location: { kind: 'world'; zoneId: string; position: WorldVector3 } } =>
      item.location.kind === 'world')
    .map(item => ({
      id: item.id,
      definitionId: item.definitionId,
      quantity: item.quantity,
      zoneId: item.location.zoneId,
      position: cloneVector(item.location.position),
      ...(item.interactionPosition ? { interactionPosition: cloneVector(item.interactionPosition) } : {}),
      condition: item.condition,
      ...(item.ownerId ? { ownerId: item.ownerId } : {}),
      ...(item.lotId ? { lotId: item.lotId } : {}),
      ...(item.quality !== undefined ? { quality: item.quality } : {}),
      ...(item.moisturePercent !== undefined ? { moisturePercent: item.moisturePercent } : {}),
    }))
    .sort(byId);
}

function containerContents(
  container: ContainerEntity,
  items: Readonly<Record<string, ItemEntity>>,
  reservations: GameState['physicalWorld']['reservations'],
): PlayCanvasContainerContentSnapshot[] {
  const totals = new Map<string, { quantity: number; itemIds: string[]; reservedQuantity: number }>();
  for (const itemId of container.itemIds) {
    const item = items[itemId];
    if (!item || item.location.kind !== 'container' || item.location.containerId !== container.id) continue;
    const aggregate = totals.get(item.definitionId) ?? { quantity: 0, itemIds: [], reservedQuantity: 0 };
    aggregate.quantity += item.quantity;
    aggregate.itemIds.push(item.id);
    for (const reservation of Object.values(reservations ?? {})) {
      if (reservation.itemId === item.id) aggregate.reservedQuantity += reservation.quantity;
    }
    totals.set(item.definitionId, aggregate);
  }
  return [...totals.entries()]
    .map(([definitionId, value]) => ({
      definitionId,
      quantity: value.quantity,
      itemIds: value.itemIds.sort((a, b) => a.localeCompare(b, 'en')),
      reservedQuantity: value.reservedQuantity,
    }))
    .sort((a, b) => a.definitionId.localeCompare(b.definitionId, 'en'));
}

function positionedContainers(
  containers: Readonly<Record<string, ContainerEntity>>,
  items: Readonly<Record<string, ItemEntity>>,
  reservations: GameState['physicalWorld']['reservations'],
  actors: Readonly<Record<string, PhysicalActor>>,
  haulingJobs: GameState['physicalWorld']['haulingJobs'],
): PlayCanvasContainerSnapshot[] {
  return Object.values(containers)
    .filter((container): container is ContainerEntity & { position: WorldVector3 } => !!container.position)
    .map(container => {
      const contents = containerContents(container, items, reservations);
      const ownerActorId = container.access.policy === 'owner' ? container.access.ownerId : undefined;
      const owner = ownerActorId ? actors[ownerActorId] : undefined;
      const activeHaulingJob = Object.values(haulingJobs ?? {})
        .filter(job => job.workerContainerId === container.id
          && (job.phase === 'to-source' || job.phase === 'to-destination' || job.phase === 'blocked'))
        .sort((a, b) => a.createdTick - b.createdTick || a.id.localeCompare(b.id))[0];
      const containedItems = container.itemIds.flatMap(itemId => {
        const item = items[itemId];
        if (!item || item.location.kind !== 'container' || item.location.containerId !== container.id) return [];
        return [{
          id: item.id,
          definitionId: item.definitionId,
          quantity: item.quantity,
          reservedQuantity: Object.values(reservations ?? {})
            .filter(reservation => reservation.itemId === item.id)
            .reduce((total, reservation) => total + reservation.quantity, 0),
          condition: item.condition,
          provenance: [...item.provenance],
          ...(item.ownerId ? { ownerId: item.ownerId } : {}),
          ...(item.lotId ? { lotId: item.lotId } : {}),
          ...(item.quality !== undefined ? { quality: item.quality } : {}),
          ...(item.moisturePercent !== undefined ? { moisturePercent: item.moisturePercent } : {}),
        }];
      }).sort(byId);
      return {
        id: container.id,
        kind: container.kind,
        position: cloneVector(container.position),
        ...(container.interactionPosition ? { interactionPosition: cloneVector(container.interactionPosition) } : {}),
        ...(ownerActorId ? { ownerActorId } : {}),
        ...(owner?.heading !== undefined ? { heading: owner.heading } : {}),
        capacityMassKg: container.capacityMassKg,
        capacityVolumeLitres: container.capacityVolumeLitres,
        maxSlots: container.maxSlots,
        itemCount: contents.reduce((total, content) => total + content.itemIds.length, 0),
        quantityTotal: contents.reduce((total, content) => total + content.quantity, 0),
        contents,
        items: containedItems,
        ...(activeHaulingJob ? {
          haulingJob: {
            id: activeHaulingJob.id,
            workerActorId: activeHaulingJob.workerActorId,
            phase: activeHaulingJob.phase,
            itemId: activeHaulingJob.itemId,
            quantity: activeHaulingJob.quantity,
            ...(activeHaulingJob.blockedReason ? { blockedReason: activeHaulingJob.blockedReason } : {}),
          },
        } : {}),
      };
    })
    .sort(byId);
}

function workstations(state: GameState): PlayCanvasWorkstationSnapshot[] {
  const world = state.physicalWorld;
  return Object.values(world.workstations ?? {})
    .map(station => ({
      id: station.id,
      position: cloneVector(station.position),
      tags: [...station.tags],
      active: station.active,
      condition: station.condition,
      ...(station.operationalStatus ? { operationalStatus: station.operationalStatus } : {}),
      inputContainerId: station.inputContainerId,
      outputContainerId: station.outputContainerId,
      inputItemCount: world.containers[station.inputContainerId]?.itemIds.length ?? 0,
      outputItemCount: world.containers[station.outputContainerId]?.itemIds.length ?? 0,
    }))
    .sort(byId);
}

function residents(source: readonly Resident[]): PlayCanvasResidentSnapshot[] {
  const byVillage = new Map<VillageKey, Resident[]>();
  for (const resident of source) {
    const group = byVillage.get(resident.village) ?? [];
    group.push(resident);
    byVillage.set(resident.village, group);
  }

  const output: PlayCanvasResidentSnapshot[] = [];
  for (const [village, group] of [...byVillage.entries()].sort(([a], [b]) => a.localeCompare(b, 'en'))) {
    group.sort(byId);
    // Match GreenDistrict/RegionalVillages: stable roster order -> authored fallback
    // station -> validated workplace slot allocation. These are real simulation
    // placement contracts, not renderer-generated offsets.
    const fallbackStations = new Map(group.map((resident, index) => [
      resident.id,
      getResidentStation(village, index).position,
    ] as const));
    const assignments = assignResidentWorkSlots(group, fallbackStations);

    for (let index = 0; index < group.length; index += 1) {
      const resident = group[index];
      const station = getResidentStation(village, index);
      const home = getResidentHomePoint(resident);
      const assignment = assignments.get(resident.id);
      const work = assignment?.position ?? fallbackStations.get(resident.id) ?? station.position;
      const destination = getResidentDestination(resident.activity, resident.lifeStage);
      const active = destination === 'home' ? home : work;
      output.push({
        id: resident.id,
        name: resident.name,
        village: resident.village,
        profession: resident.profession,
        lifeStage: resident.lifeStage,
        workplace: resident.workplace,
        home: resident.home,
        activity: resident.activity,
        mood: resident.mood,
        ...(resident.workforceState ? { workforceState: resident.workforceState } : {}),
        ...(resident.workforceReason ? { workforceReason: resident.workforceReason } : {}),
        ...(resident.workTask?.stage ? { workTaskStage: resident.workTask.stage } : {}),
        needs: { ...resident.needs },
        ...(resident.professionLevel !== undefined ? { professionLevel: resident.professionLevel } : {}),
        destination,
        position: { x: active[0], y: 0, z: active[1] },
        homePosition: { x: home[0], y: 0, z: home[1] },
        workPosition: { x: work[0], y: 0, z: work[1] },
        heading: station.heading,
      });
    }
  }
  return output.sort(byId);
}

function crops(world: GameState['physicalWorld']): PlayCanvasCropSnapshot[] {
  const agriculture = world.agriculture;
  if (!agriculture) return [];
  return Object.values(agriculture.crops).flatMap(crop => {
    const plot = agriculture.plots[crop.plotId];
    if (!plot) return [];
    return [{
      id: crop.id,
      plotId: crop.plotId,
      cultivarId: crop.cultivarId,
      stage: crop.stage,
      position: cloneVector(plot.position),
      quality: crop.quality,
      yieldQuantity: crop.yieldQuantity,
      seedYieldQuantity: crop.seedYieldQuantity,
    }];
  }).sort(byId);
}

function shipments(source: readonly Shipment[]): PlayCanvasShipmentSnapshot[] {
  return source.map(shipment => ({
    id: String(shipment.id),
    from: shipment.from,
    to: shipment.to,
    good: shipment.good,
    amount: shipment.amount,
    progress: shipment.progress,
    duration: shipment.duration,
    returning: shipment.returning,
    roadDistance: shipment.roadDistance,
    roadEdgeIds: [...shipment.roadEdgeIds],
    roadDirections: [...shipment.roadDirections],
  })).sort(byId);
}

/** Build a stable, renderer-neutral view of the currently authoritative world state. */
export function buildPlayCanvasWorldSnapshot(state: GameState): PlayCanvasWorldSnapshot {
  const world = state.physicalWorld;
  const actors = positionedActors(world.actors);
  const items = worldItems(world.items);
  const containers = positionedContainers(world.containers, world.items, world.reservations, world.actors, world.haulingJobs);
  const positionedWorkstations = workstations(state);
  const cropSnapshots = crops(world);
  const residentSnapshots = residents(state.economy.community.residents);
  const shipmentSnapshots = shipments(state.economy.community.shipments);
  const activeWorkOrderCount = Object.values(world.workOrders ?? {}).filter(order => order.status === 'running').length;
  const activeHaulingJobCount = Object.values(world.haulingJobs ?? {}).filter(job => job.phase === 'to-source' || job.phase === 'to-destination' || job.phase === 'blocked').length;
  const physicalCarts = containers.filter(container => container.kind === 'cart');

  return {
    schemaVersion: 1,
    zone: state.zone,
    world: { version: world.worldVersion, tick: world.worldTick },
    actors,
    items,
    containers,
    workstations: positionedWorkstations,
    crops: cropSnapshots,
    residents: residentSnapshots,
    shipments: shipmentSnapshots,
    greenhouse: {
      seedPlanted: state.flags.serre7_seed_planted === true,
      valveActivated: state.flags.valve_activated === true,
      questActive: state.quests.serre7_pompe === 'active',
    },
    metrics: {
      actorCount: actors.length,
      worldItemCount: items.length,
      positionedContainerCount: containers.length,
      workstationCount: positionedWorkstations.length,
      cropCount: cropSnapshots.length,
      activeWorkOrderCount,
      residentCount: residentSnapshots.length,
      shipmentCount: shipmentSnapshots.length,
      activeHaulingJobCount,
      physicalCartCount: physicalCarts.length,
      physicalCartCargoItemCount: physicalCarts.reduce((total, cart) => total + cart.items.length, 0),
      physicalCartCargoQuantity: physicalCarts.reduce((total, cart) => total + cart.items.reduce((quantity, item) => quantity + item.quantity, 0), 0),
    },
  };
}
