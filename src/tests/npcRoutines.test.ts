import { describe, expect, it } from 'vitest';
import { distanceToRoadNetwork } from '../simulation/roadNetwork';
import { isVillageWalkablePoint, RESIDENT_STATIONS } from '../simulation/villageLayout';
import {
  releaseResidentCrowdActor,
  residentRoutinePose,
  updateResidentCrowdCorrection,
} from '../simulation/npcRoutines';

describe('navigation locale des habitants', () => {
  it('garde les 37 postes permanents hors des routes, bâtiments, ateliers et parcelles', () => {
    for (const [village, stations] of Object.entries(RESIDENT_STATIONS)) {
      for (const station of stations) {
        expect(isVillageWalkablePoint(station.position, 0.34), `${village}/${station.id}`).toBe(true);
      }
    }
  });

  it('projette les routines de travail sur une zone marchable pendant leurs cycles', () => {
    for (const village of ['val_morne', 'basse_rive', 'hautes_tiges'] as const) {
      for (const station of RESIDENT_STATIONS[village]) {
        for (let time = 0; time <= 48; time += 0.5) {
          const pose = residentRoutinePose(station.position, village, station.id, time, 'travaille à son poste');
          expect(isVillageWalkablePoint([pose.x, pose.z], 0.34), `${station.id} à ${time}s`).toBe(true);
          expect(distanceToRoadNetwork([pose.x, pose.z])).toBeGreaterThanOrEqual(0.34);
        }
      }
    }
  });

  it('maintient une distance minimale avec une paire superposée et libère les acteurs sortis du LOD', () => {
    releaseResidentCrowdActor('crowd-a');
    releaseResidentCrowdActor('crowd-b');
    updateResidentCrowdCorrection('crowd-a', 0, 0, 1.08);
    updateResidentCrowdCorrection('crowd-b', 0, 0, 1.08);
    const a = updateResidentCrowdCorrection('crowd-a', 0, 0, 1.08);
    const b = updateResidentCrowdCorrection('crowd-b', 0, 0, 1.08);
    expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeCloseTo(1.08, 6);
    releaseResidentCrowdActor('crowd-a');
    releaseResidentCrowdActor('crowd-b');
  });
});
