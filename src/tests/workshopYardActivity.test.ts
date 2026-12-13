import { describe, expect, it } from 'vitest';
import { deriveWorkshopYardActivities } from '../simulation/workshopYardActivity';
import type { Resident } from '../simulation/villages';

function resident(id: string, profession: Resident['profession'], village: Resident['village'] = 'basse_rive', stage?: NonNullable<Resident['workTask']>['stage']): Resident {
  return {
    id, name: id, village, profession, lifeStage: 'actif', workplace: 'atelier', home: 'maison',
    traits: { patience: 5, generosity: 5, ambition: 5, sociability: 5, honesty: 5 },
    needs: { hunger: 0, rest: 0, social: 0, health: 100, clothing: 100 },
    activity: 'travaille', mood: 'content', relationships: {},
    playerBond: { trust: 0, respect: 0, affinity: 0, meetings: 0, memory: [] },
    meals: 0, workHours: 0, lastEvent: '', wallet: 5, unpaidWages: 0,
    workTask: stage ? {
      id: `${id}-task`, recipeId: 'test', label: 'test', stage,
      inputs: {}, outputs: {}, target: 'warehouse', startedDay: 1, startedHour: 8,
    } : null,
  };
}

describe('workshop yard activity projection', () => {
  it('reflects persisted work stages without creating inventory', () => {
    const activities = deriveWorkshopYardActivities([
      resident('yuna', 'fileuse', 'basse_rive', 'operating'),
      resident('bram', 'tisserand', 'basse_rive', 'hauling_in'),
    ]);
    expect(activities['br-weaving-workshop']).toMatchObject({
      status: 'active', assignedWorkers: 2, activeWorkers: 2, stage: 'hauling_in',
    });
    expect(activities['br-rope-workshop']).toMatchObject({status:'unassigned',assignedWorkers:0,activeWorkers:0});
    expect(activities['br-bakery-workshop']).toMatchObject({status:'unassigned',assignedWorkers:0,activeWorkers:0});
    expect(activities['br-lime-workshop']).toMatchObject({status:'unassigned',assignedWorkers:0,activeWorkers:0});
  });

  it('does not count workers from another village or unrelated professions', () => {
    const activities = deriveWorkshopYardActivities([
      resident('remote', 'fileuse', 'val_morne', 'operating'),
      resident('local', 'marchand'),
    ]);
    expect(activities['br-weaving-workshop'].status).toBe('unassigned');
    expect(activities['br-weaving-workshop'].activeWorkers).toBe(0);
  });

  it('reports an assigned but currently idle crew as waiting', () => {
    const activities = deriveWorkshopYardActivities([resident('edda', 'cordier')]);
    expect(activities['br-rope-workshop']).toMatchObject({
      status: 'waiting', assignedWorkers: 1, activeWorkers: 0, stage: null,
    });
  });
});
