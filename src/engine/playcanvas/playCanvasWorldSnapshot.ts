import type { ZoneId } from '../../core/types';
import type { GameState } from '../../core/store';
import type {
  ContainerEntity,
  ItemEntity,
  PhysicalActor,
  PhysicalWorkstation,
  WorldVector3,
} from '../../simulation/physicalWorldCore';
import type { Profession, Resident, ResidentWorkforceState, Shipment, VillageKey } from '../../simulation/villages';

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

export interface PlayCanvasContainerSnapshot {
  id: string;
  kind: ContainerEntity['kind'];
  position: WorldVector3;
  interactionPosition?: WorldVector3;
  capacityMassKg: number;
  capacityVolumeLitres: number;
  maxSlots: number;
  itemCount: number;
  quantityTotal: number;
  contents: readonly PlayCanvasContainerContentSnapshot[];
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
  needs: Readonly<Resident['needs']>;
  professionLevel?: number;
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
  residents: readonly PlayCanvasResidentSnapshot[];
  shipments: readonly PlayCanvasShipmentSnapshot[];
  metrics: {
    actorCount: number;
    worldItemCount: number;
    positionedContainerCount: number;
    workstationCount: number;
    activeWorkOrderCount: number;
    residentCount: number;
    shipmentCount: number;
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
): PlayCanvasContainerSnapshot[] {
  return Object.values(containers)
    .filter((container): container is ContainerEntity & { position: WorldVector3 } => !!container.position)
    .map(container => {
      const contents = containerContents(container, items, reservations);
      return {
        id: container.id,
        kind: container.kind,
        position: cloneVector(container.position),
        ...(container.interactionPosition ? { interactionPosition: cloneVector(container.interactionPosition) } : {}),
        capacityMassKg: container.capacityMassKg,
        capacityVolumeLitres: container.capacityVolumeLitres,
        maxSlots: container.maxSlots,
        itemCount: contents.reduce((total, content) => total + content.itemIds.length, 0),
        quantityTotal: contents.reduce((total, content) => total + content.quantity, 0),
        contents,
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
  return source.map(resident => ({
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
    needs: { ...resident.needs },
    ...(resident.professionLevel !== undefined ? { professionLevel: resident.professionLevel } : {}),
  })).sort(byId);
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
  const containers = positionedContainers(world.containers, world.items, world.reservations);
  const positionedWorkstations = workstations(state);
  const residentSnapshots = residents(state.economy.community.residents);
  const shipmentSnapshots = shipments(state.economy.community.shipments);
  const activeWorkOrderCount = Object.values(world.workOrders ?? {}).filter(order => order.status === 'running').length;

  return {
    schemaVersion: 1,
    zone: state.zone,
    world: { version: world.worldVersion, tick: world.worldTick },
    actors,
    items,
    containers,
    workstations: positionedWorkstations,
    residents: residentSnapshots,
    shipments: shipmentSnapshots,
    metrics: {
      actorCount: actors.length,
      worldItemCount: items.length,
      positionedContainerCount: containers.length,
      workstationCount: positionedWorkstations.length,
      activeWorkOrderCount,
      residentCount: residentSnapshots.length,
      shipmentCount: shipmentSnapshots.length,
    },
  };
}
