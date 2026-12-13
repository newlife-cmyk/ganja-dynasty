import { describe, expect, it } from 'vitest';
import {
  calculateFoodReservePlan,
  getActiveWorkshopIncident,
  getWorkshopIncidentTransitions,
  isWorkshopIncidentSchedule,
  type WorkshopIncident,
} from '../simulation/workshopIncidents';
import { advanceVillageWorld, initialVillageWorld } from '../simulation/villages';

describe('incidents explicites de moulin et de four', () => {
  const incident: WorkshopIncident = {
    id: 'br-bakery-test', village: 'basse_rive', facility: 'bakery',
    startDay: 40, startHour: 7, durationHours: 72, cause: 'mechanical_failure',
  };

  it('valide les fenêtres d’incident, rejette les chevauchements et répare à l’heure prévue', () => {
    expect(isWorkshopIncidentSchedule([incident])).toBe(true);
    expect(isWorkshopIncidentSchedule([incident, { ...incident, id: 'overlap', startHour: 8 }])).toBe(false);
    expect(isWorkshopIncidentSchedule([
      { ...incident, id: 'long-mill', facility: 'mill', startDay: 1, startHour: 0, durationHours: 48 },
      { ...incident, id: 'interleaved-bakery', facility: 'bakery', startDay: 1, startHour: 6, durationHours: 4 },
      { ...incident, id: 'overlap-mill-after-bakery', facility: 'mill', startDay: 1, startHour: 12, durationHours: 2 },
    ])).toBe(false);
    expect(getActiveWorkshopIncident([incident], 'basse_rive', 'bakery', 40, 7)?.id).toBe(incident.id);
    expect(getActiveWorkshopIncident([incident], 'basse_rive', 'bakery', 43, 7)).toBeNull();
    expect(getWorkshopIncidentTransitions([incident], 40, 7)[0]?.transition).toBe('started');
    expect(getWorkshopIncidentTransitions([incident], 43, 7)[0]?.transition).toBe('repaired');
  });

  it('calcule le tampon selon la population, la réparation et les capacités effectives', () => {
    const plan = calculateFoodReservePlan(14, 168, { currentBreadStock: 68 });
    expect(plan.dailyMeals).toBe(42);
    expect(plan.dailyBreadDemand).toBe(12);
    expect(plan.ovenDailyCapacity).toBe(24);
    expect(plan.requiredBreadForBakeryOutage).toBe(96);
    expect(plan.requiredFlourForMillOutage).toBe(10);
    expect(plan.requiredGrainForMillOutage).toBe(20);
    expect(plan.recoveryDaysAfterBakeryRepair).toBe(7);
  });

  it('gèle une tâche réelle pendant l’arrêt puis la reprend après remise en service', () => {
    let world = advanceVillageWorld(initialVillageWorld(), 1, 9);
    const before = world.residents.find(resident => resident.id === 'elio')?.workTask;
    expect(before).not.toBeNull();
    const schedule: WorkshopIncident[] = [{
      id: 'pause-bakery-task', village: 'basse_rive', facility: 'bakery',
      startDay: 1, startHour: 10, durationHours: 2, cause: 'mechanical_failure',
    }];
    world = advanceVillageWorld(world, 1, 10, undefined, schedule);
    expect(world.residents.find(resident => resident.id === 'elio')?.workTask).toEqual(before);
    world = advanceVillageWorld(world, 1, 11, undefined, schedule);
    expect(world.residents.find(resident => resident.id === 'elio')?.workTask).toEqual(before);
    world = advanceVillageWorld(world, 1, 12, undefined, schedule);
    expect(world.events.some(event => event.text.includes('four réparé et remis en service'))).toBe(true);
    world = advanceVillageWorld(world, 1, 13, undefined, schedule);
    expect(world.residents.find(resident => resident.id === 'elio')?.workTask?.stage).not.toBe(before?.stage);
  });
});
