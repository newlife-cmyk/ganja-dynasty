import { BASSE_RIVE_SOLID_OBSTACLES } from './villageLayout';
import { isPedestrianSegmentClear } from './localPedestrianNavigation';
// Mirrors WORLD_SURFACE_Y from scaleContract without pulling Three.js into the pure validator.
const WORLD_SURFACE_Y = -0.08;
import { OPEN_WORLD_BOUNDS } from './worldRegions';
import { BASSE_RIVE_LOGISTICS_DISPATCHER_ID, BUD_BACKPACK_ID, REPAIR_BENCH_AUTOMATION_ACTOR_ID, REPAIR_BENCH_INPUT_ID, SCRAP_WORLD_ITEM_ID } from './physicalWorldFactory';
import { HEMP_PAPER_WATER_RESERVOIR_ID, HEMP_STALK_RETTING_ID, HEMP_STALK_RETTING_INPUT_ID, PHYSICAL_HEMP_HAUL_DESTINATION_IDS } from './physicalHempIndustry';
import { HEMP_FRESH_STALK_DEFINITION_ID, PHYSICAL_HEMP_FARM_OWNER } from './physicalAgriculture';
import { HEMP_LIME_BINDER_PALLET_ID, HEMP_LIME_CONSTRUCTION_HAUL_DESTINATION_IDS, HEMP_LIME_SITE_STAGING_ID, HEMP_LIME_WALL_SITE_ID, HEMP_LIME_WATER_RESERVOIR_ID } from './physicalHempConstruction';
import { PHYSICAL_COMPOST_EQUIPMENT_CONTAINER_ID } from './physicalOrganicCompost';
import { PHYSICAL_LIME_HAUL_DESTINATION_IDS, PHYSICAL_LIME_QUARRY_OUTPUT_ID, PHYSICAL_LIME_QUARRY_OWNER, PHYSICAL_LIME_QUARRY_TOOLS_ID, PHYSICAL_LIME_MAINTENANCE_STORES_ID, PHYSICAL_LIME_CRUSHER_ID, PHYSICAL_LIME_CRUSHER_INPUT_ID, PHYSICAL_LIME_SLACKER_ID, PHYSICAL_LIME_SLACKER_INPUT_ID, PHYSICAL_LIME_YARD_OWNER } from './physicalLimeIndustry';
import type { PhysicalWorldDomainContext } from './physicalWorldCommands';
import type { ItemEntity, PhysicalActor, PhysicalInstallSocket, PhysicalWorkstation, WorldVector3 } from './physicalWorldCore';

const HEMP_LIME_LEGACY_COMMUNITY_OWNER = 'community:basse-rive-hemp-lime-yard';
function isHempLimeCommunityOwner(ownerId: string | undefined): boolean {
  // Earlier preview saves stored some lime-yard outputs under a separate owner key.
  // Accept both keys at the specific physical transfer boundaries below so
  // existing saves and newly produced local binder/water remain transferable.
  return ownerId === HEMP_LIME_LEGACY_COMMUNITY_OWNER || ownerId === PHYSICAL_LIME_YARD_OWNER;
}

function lineOfSightClear(from: WorldVector3, to: WorldVector3, ignoredObstacleId?: string): boolean {
  const distance = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
  const samples = Math.max(2, Math.ceil(distance / 0.18));
  for (let index = 1; index < samples; index += 1) {
    const t = index / samples;
    const x = from.x + (to.x - from.x) * t;
    const y = from.y + (to.y - from.y) * t;
    const z = from.z + (to.z - from.z) * t;
    for (const obstacle of BASSE_RIVE_SOLID_OBSTACLES) {
      if (obstacle.id === ignoredObstacleId) continue;
      if (Math.abs(x - obstacle.position[0]) > obstacle.halfWidth + 0.025
          || Math.abs(z - obstacle.position[1]) > obstacle.halfDepth + 0.025) continue;
      const bottom = WORLD_SURFACE_Y + obstacle.centerYOffset - obstacle.halfHeight;
      const top = WORLD_SURFACE_Y + obstacle.centerYOffset + obstacle.halfHeight;
      if (y >= bottom - 0.025 && y <= top + 0.025) return false;
    }
  }
  return true;
}

function targetObstacleForItem(item: ItemEntity): string | undefined {
  return item.id === SCRAP_WORLD_ITEM_ID ? 'br-scrap-pallet' : undefined;
}

function lineOfSightToContainer(actor: PhysicalActor, container: { id: string; position?: WorldVector3; interactionPosition?: WorldVector3 }): boolean {
  const controllerStationId = actor.id.startsWith('automation:') ? actor.id.slice('automation:'.length) : undefined;
  if (controllerStationId && container.id.startsWith(`${controllerStationId}-`)) return true;
  if (actor.id === REPAIR_BENCH_AUTOMATION_ACTOR_ID) return true;
  const interactionPosition = container.interactionPosition ?? container.position;
  if (!interactionPosition) return true;
  const ignoredObstacleId = container.id === REPAIR_BENCH_INPUT_ID || container.id.toLowerCase().includes('repair')
    ? 'br-repair-workbench' : container.id === PHYSICAL_COMPOST_EQUIPMENT_CONTAINER_ID
      ? 'br-compost-equipment-rack' : `${container.id}-solid`;
  return lineOfSightClear(actor.position, interactionPosition, ignoredObstacleId);
}

/**
 * Server-authoritative-style spatial context for the authored Basse-Rive repair
 * slice. It uses the same static obstacle catalogue as Rapier/nav; it is not a
 * client-supplied visibility boolean and is intentionally scoped to this slice.
 */
export function createBasseRivePhysicalCommandContext(): PhysicalWorldDomainContext {
  return {
    hasLineOfSight: (actor, item) => item.location.kind === 'world'
      && (item.location.zoneId === 'serre7' || lineOfSightClear(actor.position, item.location.position, targetObstacleForItem(item))),
    hasLineOfSightToContainer: lineOfSightToContainer,
    canPlaceItem: (zoneId, position) => zoneId === 'zone_verte'
      && position.x >= OPEN_WORLD_BOUNDS.minX && position.x <= OPEN_WORLD_BOUNDS.maxX
      && position.z >= OPEN_WORLD_BOUNDS.minZ && position.z <= OPEN_WORLD_BOUNDS.maxZ,
    hasLineOfSightToPosition: (actor, position) => lineOfSightClear(actor.position, position),
    hasLineOfSightToSocket: (actor, socket: PhysicalInstallSocket) =>
      lineOfSightClear(actor.position, socket.position, socket.targetEntityId === HEMP_LIME_WALL_SITE_ID
        ? 'basse-rive-hemp-lime-wall-site-solid' : 'br-relay-post'),
    hasLineOfSightToWorkstation: (actor, workstation: PhysicalWorkstation) =>
      lineOfSightClear(actor.position, workstation.position, workstation.id === 'basse-rive-repair-bench'
        ? 'br-repair-workbench' : `${workstation.id}-machine-solid`),
    canManageReservation: (actor, reservation) => reservation.actorId === actor.id,
    canManageWorkOrder: (actor, workOrder) => workOrder.actorId === actor.id
      || actor.id === `automation:${workOrder.workstationId}`,
    canCommitWorkOrder: (_jobId, actor, workstation, _recipe, worldTick) =>
      (actor.id === 'bud' || actor.id === `automation:${workstation.id}` || actor.id === REPAIR_BENCH_AUTOMATION_ACTOR_ID) && worldTick >= 0,
    canTransferOwnedItem: (actor, item, source, destination) => !item.ownerId || item.ownerId === actor.id
      || (actor.id === 'bud' && source?.id === HEMP_LIME_SITE_STAGING_ID && isHempLimeCommunityOwner(item.ownerId))
      || (actor.id.startsWith('resident:') && source?.id === PHYSICAL_COMPOST_EQUIPMENT_CONTAINER_ID && item.ownerId === 'community:compost-yard')
      || (actor.id.startsWith('resident:') && source?.id === HEMP_PAPER_WATER_RESERVOIR_ID && item.ownerId === 'community:basse-rive-paper-mill')
      || (actor.id.startsWith('resident:') && source?.id === HEMP_LIME_WATER_RESERVOIR_ID && isHempLimeCommunityOwner(item.ownerId))
      || (actor.id.startsWith('resident:') && source?.id === HEMP_LIME_BINDER_PALLET_ID && isHempLimeCommunityOwner(item.ownerId))
      || (actor.id.startsWith('resident:') && source?.id === HEMP_LIME_SITE_STAGING_ID && isHempLimeCommunityOwner(item.ownerId))
      || (actor.id.startsWith('resident:') && source?.id === PHYSICAL_LIME_MAINTENANCE_STORES_ID
        && item.ownerId === PHYSICAL_LIME_YARD_OWNER)
      || (actor.id.startsWith('resident:') && source?.id === REPAIR_BENCH_INPUT_ID
        && isHempLimeCommunityOwner(item.ownerId))
      || (actor.id.startsWith('resident:') && (source?.id === PHYSICAL_LIME_QUARRY_OUTPUT_ID || source?.id === PHYSICAL_LIME_QUARRY_TOOLS_ID)
        && (item.ownerId === PHYSICAL_LIME_QUARRY_OWNER || item.ownerId === 'community:basse-rive-lime-yard'))
      || (actor.id.startsWith('resident:') && source?.access.policy === 'owner' && source.access.ownerId === actor.id
        && ['basket', 'backpack', 'cart'].includes(source.kind) && item.ownerId === PHYSICAL_LIME_QUARRY_OWNER)
      // Fresh stalks are harvested as communal farm-owned world items. Delegate only this
      // definition to a resident's own bag and from that bag to the retting input.
      || (actor.id === 'bud' && item.ownerId === PHYSICAL_HEMP_FARM_OWNER && item.definitionId === HEMP_FRESH_STALK_DEFINITION_ID
        && !source && destination?.id === BUD_BACKPACK_ID)
      || (actor.id.startsWith('resident:') && item.ownerId === PHYSICAL_HEMP_FARM_OWNER && item.definitionId === HEMP_FRESH_STALK_DEFINITION_ID
        && !source && destination?.access.policy === 'owner' && destination.access.ownerId === actor.id
        && ['basket', 'backpack', 'cart'].includes(destination.kind))
      || (actor.id.startsWith('resident:') && item.ownerId === PHYSICAL_HEMP_FARM_OWNER && item.definitionId === HEMP_FRESH_STALK_DEFINITION_ID
        && source?.access.policy === 'owner' && source.access.ownerId === actor.id
        && ['basket', 'backpack', 'cart'].includes(source.kind) && destination?.id === HEMP_STALK_RETTING_INPUT_ID)
      || (actor.id.startsWith('resident:') && source?.id.startsWith('resident-goods-bag:') === true && isHempLimeCommunityOwner(item.ownerId))
      || (actor.id.startsWith('resident:') && source?.access.policy === 'owner' && source.access.ownerId === actor.id && item.ownerId === 'community:basse-rive-paper-mill')
      || (actor.id.startsWith('resident:') && source?.access.policy === 'owner' && source.access.ownerId === actor.id && isHempLimeCommunityOwner(item.ownerId))
      || (actor.id.startsWith('resident:') && source?.id.startsWith('resident-goods-bag:') === true && item.ownerId === 'community:compost-yard')
      || (actor.id.startsWith('resident:') && source?.kind === 'market' && item.ownerId.startsWith('market:'))
      || (actor.id.startsWith('resident:') && source?.access.policy === 'owner' && source.access.ownerId === actor.id && item.ownerId.startsWith('market:'))
      || (actor.id.startsWith('resident:') && source?.id.startsWith('household-food-pantry:') === true && item.ownerId.startsWith('household-food:'))
      || (actor.id === REPAIR_BENCH_AUTOMATION_ACTOR_ID && source?.id === REPAIR_BENCH_INPUT_ID && item.ownerId === 'bud')
      || (actor.id === `automation:${PHYSICAL_LIME_CRUSHER_ID}` && source?.id === PHYSICAL_LIME_CRUSHER_INPUT_ID
        && item.ownerId === PHYSICAL_LIME_QUARRY_OWNER)
      || (actor.id === `automation:${PHYSICAL_LIME_SLACKER_ID}` && source?.id === PHYSICAL_LIME_SLACKER_INPUT_ID
        && isHempLimeCommunityOwner(item.ownerId))
      || (actor.id === `automation:${HEMP_STALK_RETTING_ID}` && source?.id === HEMP_STALK_RETTING_INPUT_ID
        && item.ownerId === PHYSICAL_HEMP_FARM_OWNER)
      || (actor.id.startsWith('automation:') && source?.id === `${actor.id.slice('automation:'.length)}-input`
        && (item.ownerId === 'bud' || item.ownerId.startsWith('market:') || item.ownerId === 'community:basse-rive-paper-mill' || isHempLimeCommunityOwner(item.ownerId))),
    canAssignHaulJob: (dispatcher, worker, item, workerContainer, destination, sourcePath, destinationPath, sourceContainer) => {
      if (dispatcher.id !== BASSE_RIVE_LOGISTICS_DISPATCHER_ID || !worker.id.startsWith('resident:')
          || workerContainer.access.policy !== 'owner' || workerContainer.access.ownerId !== worker.id
          || !['basket', 'backpack', 'cart'].includes(workerContainer.kind)
          || (destination.id !== REPAIR_BENCH_INPUT_ID && !PHYSICAL_HEMP_HAUL_DESTINATION_IDS.has(destination.id)
            && !HEMP_LIME_CONSTRUCTION_HAUL_DESTINATION_IDS.has(destination.id)
            && !PHYSICAL_LIME_HAUL_DESTINATION_IDS.has(destination.id)
            && !destination.id.startsWith('household-food-pantry:'))
          || (item.location.kind !== 'world' && item.location.kind !== 'container')) return false;
      const pathIsClear = (path: readonly WorldVector3[]) => path.length >= 2
        && path.slice(1).every((point, index) => isPedestrianSegmentClear(
          [path[index].x, path[index].z], [point.x, point.z], 0.34, 0.12));
      const sourcePosition = item.location.kind === 'world'
        ? (item.interactionPosition ?? item.location.position)
        : (sourceContainer?.interactionPosition ?? sourceContainer?.position);
      return !!sourcePosition && pathIsClear(sourcePath) && pathIsClear(destinationPath)
        && Math.hypot(sourcePath[sourcePath.length - 1].x - sourcePosition.x,
          sourcePath[sourcePath.length - 1].z - sourcePosition.z) <= worker.interactionRangeMetres
        && !!(destination.interactionPosition ?? destination.position)
        && Math.hypot(destinationPath[destinationPath.length - 1].x - (destination.interactionPosition ?? destination.position)!.x,
          destinationPath[destinationPath.length - 1].z - (destination.interactionPosition ?? destination.position)!.z) <= worker.interactionRangeMetres;
    },
  };
}
