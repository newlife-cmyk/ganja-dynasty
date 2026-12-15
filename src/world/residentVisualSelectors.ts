import type { useGameStore } from '../core/store';
import { BASSE_RIVE_COURIER_BASKET_ID, BASSE_RIVE_SCRAP_HAUL_JOB_ID } from '../simulation/physicalWorldFactory';
import { PHYSICAL_LIME_QUARRY_PICKAXE_ID } from '../simulation/physicalLimeIndustry';

/**
 * The values returned here are Zustand state references, never freshly-created
 * presentation objects. Components consume them through useShallow so
 * useSyncExternalStore receives a stable snapshot when unrelated state changes.
 */
export type ResidentVisualStoreState = ReturnType<typeof useGameStore.getState>;

export function selectCompostWorkerVisual(state: ResidentVisualStoreState, residentId: string) {
  const job = Object.values(state.physicalWorld.organicCompost?.workerJobs ?? {}).find(candidate =>
    candidate.residentId === residentId
      && ['to-equipment', 'to-well', 'to-compost', 'return-equipment'].includes(candidate.phase));
  if (!job) return null;
  const actor = state.physicalWorld.actors[job.actorId];
  const bag = state.physicalWorld.containers[job.workerContainerId];
  const carriedItem = bag?.itemIds
    .map(id => state.physicalWorld.items[id])
    .find(item => !!item && (item.id === job.toolItemId || item.id === job.waterVesselItemId || item.id === job.waterItemId));
  return actor ? { job, actor, carriedItem: carriedItem ?? null } : null;
}

export function selectConstructionWorkerVisual(state: ResidentVisualStoreState, residentId: string) {
  const job = Object.values(state.physicalWorld.constructionWorkerJobs ?? {}).find(candidate =>
    candidate.residentId === residentId && ['to-staging', 'to-site'].includes(candidate.phase));
  if (!job) return null;
  const actor = state.physicalWorld.actors[job.actorId];
  const bag = state.physicalWorld.containers[job.workerContainerId];
  const carriedItem = bag?.itemIds
    .map(id => state.physicalWorld.items[id])
    .find(item => item?.id === job.itemId);
  return actor ? { job, actor, carriedItem: carriedItem ?? null } : null;
}

export function selectLimeQuarryWorkerVisual(state: ResidentVisualStoreState, residentId: string) {
  const job = Object.values(state.physicalWorld.limeIndustry?.workerJobs ?? {}).find(candidate =>
    candidate.residentId === residentId
      && ['to-tools', 'to-face', 'mining', 'return-tools', 'blocked'].includes(candidate.phase));
  if (!job) return null;
  const actor = state.physicalWorld.actors[job.actorId];
  const bag = state.physicalWorld.containers[job.workerContainerId];
  const carriedItem = bag?.itemIds
    .map(id => state.physicalWorld.items[id])
    .find(item => item?.id === job.toolItemId && item.definitionId === PHYSICAL_LIME_QUARRY_PICKAXE_ID);
  return actor ? { job, actor, carriedItem: carriedItem ?? null } : null;
}

export function selectResidentMealTrayItem(state: ResidentVisualStoreState, residentId: string) {
  const journey = state.physicalWorld.householdFood?.residents[residentId]?.mealJourney;
  if (!journey) return null;
  const tray = state.physicalWorld.containers[journey.trayContainerId];
  return tray?.itemIds
    .map(id => state.physicalWorld.items[id])
    .find(item => !!item) ?? null;
}

export function selectResidentCarriedItem(state: ResidentVisualStoreState, residentId: string) {
  if (residentId !== 'mireille-mendiante') return null;
  const job = state.physicalWorld.haulingJobs?.[BASSE_RIVE_SCRAP_HAUL_JOB_ID];
  const item = job ? state.physicalWorld.items[job.itemId] : undefined;
  return item?.location.kind === 'container' && item.location.containerId === BASSE_RIVE_COURIER_BASKET_ID
    ? item
    : null;
}
