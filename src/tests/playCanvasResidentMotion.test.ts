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

    const resting = { ...resident, activity: 'dort chez lui', workforceState: 'off_shift' as const };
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
    expect(Math.hypot(step.x - resident.homePosition.x, step.z - resident.homePosition.z)).toBeGreaterThan(0);
    expect(Number.isFinite(step.yaw)).toBe(true);
  });

  it('maps persisted hauling and operating phases to visual-only states', () => {
    const snapshot = buildPlayCanvasWorldSnapshot(useGameStore.getState());
    const resident = snapshot.residents.find(entry => entry.village === 'basse_rive');
    expect(resident).toBeDefined();
    if (!resident) return;

    const workingResident = { ...resident, activity: 'travaille : ' + resident.workplace };
    const motion = createPlayCanvasResidentMotion(workingResident);
    motion.state.travelled = motion.journey?.totalLength ?? 0;

    const hauling = advancePlayCanvasResidentMotion(motion, {
      ...workingResident,
      activity: 'transporte des matériaux',
      workforceState: 'hauling',
      workTaskStage: 'hauling_in',
    }, 1 / 30);
    expect(hauling.visualState).toBe('carrying');
    expect(hauling.travelling).toBe(false);

    const operating = advancePlayCanvasResidentMotion(motion, {
      ...workingResident,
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
    const workingResident = { ...resident, activity: 'travaille : ' + resident.workplace };
    const motion = createPlayCanvasResidentMotion(workingResident);
    motion.state.travelled = motion.journey?.totalLength ?? 0;
    const blocked = advancePlayCanvasResidentMotion(motion, {
      ...workingResident,
      workforceState: 'blocked',
      workforceReason: 'Accès atelier encombré',
    }, 1 / 30);
    const offShift = advancePlayCanvasResidentMotion(motion, {
      ...workingResident,
      activity: 'se repose au foyer',
      workforceState: 'off_shift',
    }, 1 / 30);

    const offShiftDuringOldWorkLabel = advancePlayCanvasResidentMotion(motion, {
      ...workingResident,
      activity: 'travaille : ' + resident.workplace,
      workforceState: 'off_shift',
    }, 1 / 30);

    expect(blocked.visualState).toBe('blocked');
    expect(blocked.x).toBeCloseTo(resident.workPosition.x, 3);
    expect(offShift.visualState).toBe('walking');
    expect(offShiftDuringOldWorkLabel.visualState).toBe('walking');
    expect(Math.hypot(offShiftDuringOldWorkLabel.x - resident.workPosition.x, offShiftDuringOldWorkLabel.z - resident.workPosition.z)).toBeGreaterThan(0);
    expect(useGameStore.getState()).toBe(state);
  });
  it('uses the persisted working state when the activity label is stale', () => {
    const snapshot = buildPlayCanvasWorldSnapshot(useGameStore.getState());
    const resident = snapshot.residents.find(entry => entry.village === 'basse_rive');
    expect(resident).toBeDefined();
    if (!resident) return;

    const staleHomeLabel = { ...resident, activity: 'dort chez lui', workforceState: 'working' as const };
    const motion = createPlayCanvasResidentMotion({ ...staleHomeLabel, workforceState: undefined });
    const pose = advancePlayCanvasResidentMotion(motion, staleHomeLabel, 0.1);

    expect(pose.visualState).toBe('walking');
    expect(pose.travelling).toBe(true);
    expect(Math.hypot(pose.x - resident.homePosition.x, pose.z - resident.homePosition.z)).toBeGreaterThan(0);
  });

  it('projects the persisted workshop task stage without manufacturing a task', () => {
    const state = useGameStore.getState();
    const sourceResident = state.economy.community.residents[0];
    const task = {
      id: 'playcanvas-resident-stage-test',
      recipeId: 'hemp_breaking',
      label: 'Défibrage du chanvre',
      stage: 'hauling_in' as const,
      inputs: {},
      outputs: {},
      target: 'warehouse' as const,
      startedDay: 0,
      startedHour: 8,
    };
    const changedState = {
      ...state,
      economy: {
        ...state.economy,
        community: {
          ...state.economy.community,
          residents: state.economy.community.residents.map(resident =>
            resident.id === sourceResident.id ? { ...resident, workTask: task } : resident,
          ),
        },
      },
    };
    const snapshot = buildPlayCanvasWorldSnapshot(changedState);
    expect(snapshot.residents.find(resident => resident.id === sourceResident.id)?.workTaskStage).toBe('hauling_in');
    expect(useGameStore.getState()).toBe(state);
  });

});
