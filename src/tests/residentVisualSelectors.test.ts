import { describe, expect, it } from 'vitest';
import { shallow } from 'zustand/shallow';
import { BASSE_RIVE_COURIER_BASKET_ID, BASSE_RIVE_SCRAP_HAUL_JOB_ID } from '../simulation/physicalWorldFactory';
import { PHYSICAL_LIME_QUARRY_PICKAXE_ID } from '../simulation/physicalLimeIndustry';
import type { ResidentVisualStoreState } from '../world/residentVisualSelectors';
import {
  selectCompostWorkerVisual,
  selectConstructionWorkerVisual,
  selectLimeQuarryWorkerVisual,
  selectResidentMealTrayItem,
  selectResidentCarriedItem,
} from '../world/residentVisualSelectors';

function createState() {
  const residents = {
    compost: 'resident-compost',
    construction: 'resident-construction',
    quarry: 'resident-quarry',
    meal: 'resident-meal',
    courier: 'mireille-mendiante',
  };
  const makeItem = (id: string, definitionId: string, containerId: string) => ({
    id,
    definitionId,
    quantity: 1,
    location: { kind: 'container' as const, containerId },
  });
  const items = {
    'compost-tool': makeItem('compost-tool', 'outil_compost', 'compost-bag'),
    'construction-block': makeItem('construction-block', 'bloc_chanvre_chaux', 'construction-bag'),
    'quarry-pickaxe': makeItem('quarry-pickaxe', PHYSICAL_LIME_QUARRY_PICKAXE_ID, 'quarry-bag'),
    'meal-item': makeItem('meal-item', 'repas', 'meal-tray'),
    'courier-scrap': makeItem('courier-scrap', 'ferraille', BASSE_RIVE_COURIER_BASKET_ID),
  };
  const makeActor = (id: string) => ({ id, position: { x: 1, y: 0, z: 2 }, heading: 0, interactionRangeMetres: 1 });
  const actors = {
    'actor-compost': makeActor('actor-compost'),
    'actor-construction': makeActor('actor-construction'),
    'actor-quarry': makeActor('actor-quarry'),
  };
  const compostJob = {
    residentId: residents.compost, phase: 'to-compost', actorId: 'actor-compost',
    workerContainerId: 'compost-bag', toolItemId: items['compost-tool'].id,
    waterVesselItemId: 'not-carried', waterItemId: 'not-carried',
  };
  const constructionJob = {
    residentId: residents.construction, phase: 'to-site', actorId: 'actor-construction',
    workerContainerId: 'construction-bag', itemId: items['construction-block'].id,
  };
  const quarryJob = {
    residentId: residents.quarry, phase: 'mining', actorId: 'actor-quarry',
    workerContainerId: 'quarry-bag', toolItemId: items['quarry-pickaxe'].id,
  };
  const state = {
    message: 'initial',
    physicalWorld: {
      organicCompost: { workerJobs: { 'compost-job': compostJob } },
      constructionWorkerJobs: { 'construction-job': constructionJob },
      limeIndustry: { workerJobs: { 'quarry-job': quarryJob } },
      householdFood: { residents: { [residents.meal]: { mealJourney: { trayContainerId: 'meal-tray' } } } },
      haulingJobs: { [BASSE_RIVE_SCRAP_HAUL_JOB_ID]: { itemId: items['courier-scrap'].id } },
      actors,
      containers: {
        'compost-bag': { id: 'compost-bag', itemIds: [items['compost-tool'].id] },
        'construction-bag': { id: 'construction-bag', itemIds: [items['construction-block'].id] },
        'quarry-bag': { id: 'quarry-bag', itemIds: [items['quarry-pickaxe'].id] },
        'meal-tray': { id: 'meal-tray', itemIds: [items['meal-item'].id] },
        [BASSE_RIVE_COURIER_BASKET_ID]: { id: BASSE_RIVE_COURIER_BASKET_ID, itemIds: [items['courier-scrap'].id] },
      },
      items,
    },
  } as unknown as ResidentVisualStoreState;

  return { state, residents, actors, items };
}

describe('physical resident visual selectors', () => {
  it('returns the original physical entity references instead of allocating render snapshots', () => {
    const { state, residents, actors, items } = createState();

    expect(selectCompostWorkerVisual(state, residents.compost)).toEqual({
      job: expect.any(Object),
      actor: actors['actor-compost'],
      carriedItem: items['compost-tool'],
    });
    expect(selectConstructionWorkerVisual(state, residents.construction)?.carriedItem).toBe(items['construction-block']);
    expect(selectLimeQuarryWorkerVisual(state, residents.quarry)?.carriedItem).toBe(items['quarry-pickaxe']);
    expect(selectResidentMealTrayItem(state, residents.meal)).toBe(items['meal-item']);
    expect(selectResidentCarriedItem(state, residents.courier)).toBe(items['courier-scrap']);
  });

  it('is shallow-equal after unrelated Zustand state updates', () => {
    const { state, residents } = createState();
    const unrelatedUpdate = { ...state, message: 'unrelated UI feedback' } as ResidentVisualStoreState;
    const selectors = [
      (source: ResidentVisualStoreState) => selectCompostWorkerVisual(source, residents.compost),
      (source: ResidentVisualStoreState) => selectConstructionWorkerVisual(source, residents.construction),
      (source: ResidentVisualStoreState) => selectLimeQuarryWorkerVisual(source, residents.quarry),
      (source: ResidentVisualStoreState) => selectResidentMealTrayItem(source, residents.meal),
      (source: ResidentVisualStoreState) => selectResidentCarriedItem(source, residents.courier),
    ];

    for (const select of selectors) {
      expect(shallow(select(state), select(unrelatedUpdate))).toBe(true);
    }
  });

  it('changes the selected snapshot when a physical worker actor actually changes', () => {
    const { state, residents, actors } = createState();
    const before = selectCompostWorkerVisual(state, residents.compost);
    const movedActor = { ...actors['actor-compost'], position: { x: 7, y: 0, z: 3 } };
    const next = {
      ...state,
      physicalWorld: {
        ...state.physicalWorld,
        actors: { ...state.physicalWorld.actors, 'actor-compost': movedActor },
      },
    } as ResidentVisualStoreState;

    expect(shallow(before, selectCompostWorkerVisual(next, residents.compost))).toBe(false);
  });
});
