import { describe, expect, it } from 'vitest';
import { initialVillageWorld } from '../simulation/villages';
import { getResidentStation, isVillageWalkablePoint, validateVillageLayout } from '../simulation/villageLayout';
import {
  advanceResidentJourney,
  buildResidentJourney,
  createResidentMotionState,
  getResidentDestination,
  getResidentHomePoint,
  sampleResidentJourney,
} from '../simulation/residentTravel';

describe('resident travel on the settlement road graph', () => {
  it('connects every household to the resident work station without running pathfinding per frame', () => {
    const world = initialVillageWorld();
    const indexes = { val_morne: 0, basse_rive: 0, hautes_tiges: 0 };
    for (const resident of world.residents) {
      const station = getResidentStation(resident.village, indexes[resident.village]++);
      const journey = buildResidentJourney(resident, station.position);
      expect(journey, `${resident.id} (${resident.home} → ${resident.workplace})`).not.toBeNull();
      expect(isVillageWalkablePoint(journey!.home, 0.34)).toBe(true);
      expect(isVillageWalkablePoint(journey!.work, 0.34)).toBe(true);
      expect(journey!.route.points[0]).toEqual(journey!.home);
      expect(journey!.route.points.at(-1)).toEqual(journey!.work);
      expect(journey!.totalLength).toBeGreaterThan(1);
      expect(journey!.route.estimatedSeconds).toBeGreaterThan(0);
      expect(journey!.route.points.every(point => point.every(Number.isFinite))).toBe(true);
    }
  });

  it('keeps real door and work access points clear of roads, houses and plots', () => {
    const world = initialVillageWorld();
    const indexes = { val_morne: 0, basse_rive: 0, hautes_tiges: 0 };
    for (const resident of world.residents) {
      const station = getResidentStation(resident.village, indexes[resident.village]++);
      const journey = buildResidentJourney(resident, station.position)!;
      expect(isVillageWalkablePoint(journey.home, 0.34), `${resident.id} doorway`).toBe(true);
      expect(isVillageWalkablePoint(journey.work, 0.34), `${resident.id} work slot`).toBe(true);
    }
  });

  it('keeps household and station spacing clear after access-path adjustments', () => {
    expect(validateVillageLayout()).toEqual([]);
    const world = initialVillageWorld();
    const indexes = { val_morne: 0, basse_rive: 0, hautes_tiges: 0 };
    for (const resident of world.residents) {
      const station = getResidentStation(resident.village, indexes[resident.village]++);
      expect(getResidentHomePoint(resident)).toHaveLength(2);
      expect(station.position).toHaveLength(2);
    }
  });

  it('separates co-workers assigned to the same field', () => {
    const residents = initialVillageWorld().residents;
    const mara = residents.find(resident => resident.id === 'mara')!;
    const toma = residents.find(resident => resident.id === 'toma')!;
    const maraJourney = buildResidentJourney(mara, getResidentStation('val_morne', 0).position)!;
    const tomaJourney = buildResidentJourney(toma, getResidentStation('val_morne', 1).position)!;
    expect(Math.hypot(maraJourney.work[0] - tomaJourney.work[0], maraJourney.work[1] - tomaJourney.work[1])).toBeGreaterThanOrEqual(1.2);
  });

  it('sends resting and household activities home, while production activities use the work post', () => {
    expect(getResidentDestination('dort chez lui', 'actif')).toBe('home');
    expect(getResidentDestination('rentre et échange avec les voisins', 'actif')).toBe('home');
    expect(getResidentDestination('apprend auprès de Maison des Racines', 'apprenti')).toBe('home');
    expect(getResidentDestination('apprend et joue près du foyer', 'enfant')).toBe('home');
    expect(getResidentDestination('travaille : Moulin des Fibres', 'actif')).toBe('work');
    expect(getResidentDestination('extrait la pierre calcaire à la carrière', 'actif')).toBe('work');
  });

  it('starts at home, follows the cached route to work and reuses it on the return trip', () => {
    const resident = initialVillageWorld().residents[0];
    const journey = buildResidentJourney(resident, getResidentStation(resident.village, 0).position)!;
    const state = createResidentMotionState('dort chez lui', resident.lifeStage, journey);
    const atHome = advanceResidentJourney(state, 'dort chez lui', resident.lifeStage, journey, 1);
    expect(atHome.travelling).toBe(false);
    expect(atHome.pose!.x).toBeCloseTo(journey.home[0]);
    expect(atHome.pose!.z).toBeCloseTo(journey.home[1]);

    const departure = advanceResidentJourney(state, 'travaille : Champs des Tiges', resident.lifeStage, journey, 0.1);
    expect(departure.destination).toBe('work');
    expect(departure.travelling).toBe(true);
    expect(departure.pose!.distance).toBeGreaterThan(0);
    expect(departure.pose!.distance).toBeLessThan(journey.totalLength);

    state.travelled = journey.totalLength;
    const atWork = advanceResidentJourney(state, 'travaille : Champs des Tiges', resident.lifeStage, journey, 0.1);
    expect(atWork.travelling).toBe(false);
    expect(atWork.pose!.x).toBeCloseTo(journey.work[0]);
    expect(atWork.pose!.z).toBeCloseTo(journey.work[1]);

    const returnTrip = advanceResidentJourney(state, 'dort chez lui', resident.lifeStage, journey, 0.1);
    expect(returnTrip.destination).toBe('home');
    expect(returnTrip.travelling).toBe(true);
    expect(returnTrip.pose!.x).toBeCloseTo(journey.work[0], 1);
    expect(returnTrip.pose!.z).toBeCloseTo(journey.work[1], 1);
  });

  it('does not restart a commute when only the activity label changes', () => {
    const resident = initialVillageWorld().residents[0];
    const journey = buildResidentJourney(resident, getResidentStation(resident.village, 0).position)!;
    const state = createResidentMotionState('travaille : Champs des Tiges', resident.lifeStage, journey);
    state.travelled = journey.totalLength * 0.4;
    const previous = state.travelled;
    const pause = advanceResidentJourney(state, 'prend sa pause', resident.lifeStage, journey, 0.1);
    expect(pause.destination).toBe('work');
    expect(state.travelled).toBeGreaterThan(previous);
  });

  it('samples deterministic forward and reverse positions and clamps unsafe time steps', () => {
    const resident = initialVillageWorld().residents[5];
    const journey = buildResidentJourney(resident, getResidentStation(resident.village, 0).position)!;
    const start = sampleResidentJourney(journey, 0, 'work');
    const reverseStart = sampleResidentJourney(journey, 0, 'home');
    expect(start.x).toBeCloseTo(journey.home[0]);
    expect(start.z).toBeCloseTo(journey.home[1]);
    expect(reverseStart.x).toBeCloseTo(journey.work[0]);
    expect(reverseStart.z).toBeCloseTo(journey.work[1]);
    const middle = sampleResidentJourney(journey, journey.totalLength / 2, 'work');
    expect(Number.isFinite(middle.yaw)).toBe(true);
    const state = createResidentMotionState('dort chez lui', resident.lifeStage, journey);
    const step = advanceResidentJourney(state, 'travaille', resident.lifeStage, journey, 5, 9);
    expect(step.pose!.distance).toBeLessThanOrEqual(0.22);
    expect(sampleResidentJourney(journey, Number.NaN, 'work').distance).toBe(0);
    expect(sampleResidentJourney(journey, -5, 'work').distance).toBe(0);
  });
});
