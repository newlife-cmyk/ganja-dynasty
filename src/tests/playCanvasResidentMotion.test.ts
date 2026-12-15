import { describe, expect, it } from 'vitest';
import { useGameStore } from '../core/store';
import { buildPlayCanvasWorldSnapshot } from '../engine/playcanvas/playCanvasWorldSnapshot';
import {
  advancePlayCanvasResidentMotion,
  createPlayCanvasResidentMotion,
} from '../engine/playcanvas/playCanvasResidentMotion';

describe('PlayCanvas resident commute projection', () => {
  it('keeps a resident at home while resting, then advances the same cached route toward work', () => {
    const snapshot = buildPlayCanvasWorldSnapshot(useGameStore.getState());
    const resident = snapshot.residents.find(entry => entry.village === 'basse_rive');
    expect(resident).toBeDefined();
    if (!resident) return;

    const resting = { ...resident, activity: 'dort chez lui' };
    const motion = createPlayCanvasResidentMotion(resting);
    const atHome = advancePlayCanvasResidentMotion(motion, resting, 0.1);

    expect(atHome).toMatchObject({
      travelling: false,
      visualState: 'resting',
      x: resident.homePosition.x,
      z: resident.homePosition.z,
    });

    const commuting = {
      ...resident,
      activity: 'travaille : ' + resident.workplace,
      workforceState: 'commuting' as const,
    };
    const step = advancePlayCanvasResidentMotion(motion, commuting, 0.1);

    expect(step.travelling).toBe(true);
    expect(step.visualState).toBe('walking');
    expect(step.x).not.toBe(resident.homePosition.x);
    expect(Number.isFinite(step.yaw)).toBe(true);
  });

  it('maps persisted hauling and operating phases to visual-only states', () => {
    const snapshot = buildPlayCanvasWorldSnapshot(useGameStore.getState());
    const resident = snapshot.residents.find(entry => entry.village === 'basse_rive');
    expect(resident).toBeDefined();
    if (!resident) return;

    const motion = createPlayCanvasResidentMotion(resident);
    motion.state.travelled = motion.journey?.totalLength ?? 0;

    const hauling = advancePlayCanvasResidentMotion(motion, {
      ...resident,
      activity: 'transporte des matériaux',
      workforceState: 'hauling',
      workTaskStage: 'hauling_in',
    }, 1 / 30);
    expect(hauling.visualState).toBe('carrying');
    expect(hauling.travelling).toBe(false);

    const operating = advancePlayCanvasResidentMotion(motion, {
      ...resident,
      activity: 'travaille : ' + resident.workplace,
      workforceState: 'working',
      workTaskStage: 'operating',
    }, 1 / 30);
    expect(operating.visualState).toBe('working');
    expect(operating.travelling).toBe(false);
  });

  it('keeps blocked and off-shift states explicit without changing simulation data', () => {
    const state = useGameStore.getState();
    const snapshot = buildPlayCanvasWorldSnapshot(state);
    const resident = snapshot.residents[0];
    const motion = createPlayCanvasResidentMotion(resident);
    const blocked = advancePlayCanvasResidentMotion(motion, {
      ...resident,
      workforceState: 'blocked',
      workforceReason: 'Accès atelier encombré',
    }, 1 / 30);
    const offShift = advancePlayCanvasResidentMotion(motion, {
      ...resident,
      activity: 'se repose au foyer',
      workforceState: 'off_shift',
    }, 1 / 30);

    expect(blocked.visualState).toBe('blocked');
    expect(offShift.visualState).toBe('resting');
    expect(useGameStore.getState()).toBe(state);
  });
});
