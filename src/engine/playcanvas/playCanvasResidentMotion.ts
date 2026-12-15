import {
  advanceResidentJourney,
  buildResidentJourney,
  createResidentMotionState,
  type ResidentJourney,
  type ResidentMotionState,
} from '../../simulation/residentTravel';
import type { PlayCanvasResidentSnapshot } from './playCanvasWorldSnapshot';

export type PlayCanvasResidentVisualState =
  | 'walking'
  | 'carrying'
  | 'working'
  | 'resting'
  | 'blocked'
  | 'idle';

export interface PlayCanvasResidentMotion {
  signature: string;
  journey: ResidentJourney | null;
  state: ResidentMotionState;
}

export interface PlayCanvasResidentPose {
  x: number;
  z: number;
  yaw: number;
  travelling: boolean;
  visualState: PlayCanvasResidentVisualState;
}

function routeSignature(resident: PlayCanvasResidentSnapshot): string {
  return [
    resident.id,
    resident.village,
    resident.home,
    resident.workplace,
    resident.homePosition.x,
    resident.homePosition.z,
    resident.workPosition.x,
    resident.workPosition.z,
  ].join('|');
}

function resolveVisualState(
  resident: PlayCanvasResidentSnapshot,
  travelling: boolean,
): PlayCanvasResidentVisualState {
  if (resident.workforceState === 'blocked'
      || resident.workforceState === 'waiting_inputs'
      || resident.workforceState === 'waiting_order') return 'blocked';
  if (travelling) return 'walking';
  if (resident.workforceState === 'off_shift'
      || resident.workforceState === 'paused'
      || /pause|mange|dort|repose|discute|échange|foyer/.test(resident.activity.toLocaleLowerCase('fr'))) return 'resting';
  if (resident.workforceState === 'hauling'
      || resident.workTaskStage === 'collecting'
      || resident.workTaskStage === 'hauling_in'
      || resident.workTaskStage === 'hauling_out') return 'carrying';
  if (resident.workTaskStage === 'operating'
      || resident.workforceState === 'working'
      || /travaille|entretient|inspecte/.test(resident.activity.toLocaleLowerCase('fr'))) return 'working';
  return 'idle';
}

/** Build one cached, obstacle-audited route for this resident. Never searches from the frame loop. */
export function createPlayCanvasResidentMotion(
  resident: PlayCanvasResidentSnapshot,
): PlayCanvasResidentMotion {
  const workPoint: [number, number] = [resident.workPosition.x, resident.workPosition.z];
  const journey = buildResidentJourney(resident, workPoint, workPoint);
  return {
    signature: routeSignature(resident),
    journey,
    state: createResidentMotionState(resident.activity, resident.lifeStage, journey),
  };
}

/**
 * Advance only the renderer pose along the shared resident road route.
 * The resident snapshot remains read-only and no task, item or economy state is changed.
 */
export function advancePlayCanvasResidentMotion(
  motion: PlayCanvasResidentMotion,
  resident: PlayCanvasResidentSnapshot,
  deltaSeconds: number,
): PlayCanvasResidentPose {
  const signature = routeSignature(resident);
  if (signature !== motion.signature) {
    const next = createPlayCanvasResidentMotion(resident);
    motion.signature = next.signature;
    motion.journey = next.journey;
    motion.state = next.state;
  }

  // Off-shift is authoritative over a stale production label: the resident
  // returns home. Blocked/waiting workers hold their current route position.
  const workBound = resident.workforceState === 'working'
    || resident.workforceState === 'hauling'
    || resident.workforceState === 'waiting_inputs'
    || resident.workforceState === 'waiting_order'
    || resident.workforceState === 'blocked';
  const activity = resident.workforceState === 'off_shift'
    ? 'dort chez lui'
    : workBound
      ? `travaille : ${resident.workplace}`
      : resident.activity;
  const delta = resident.workforceState === 'blocked'
      || resident.workforceState === 'waiting_inputs'
      || resident.workforceState === 'waiting_order'
    ? 0
    : deltaSeconds;
  const commute = advanceResidentJourney(
    motion.state,
    activity,
    resident.lifeStage,
    motion.journey,
    delta,
  );
  const fallback = commute.destination === 'home' ? resident.homePosition : resident.workPosition;
  return {
    x: commute.pose?.x ?? fallback.x,
    z: commute.pose?.z ?? fallback.z,
    yaw: commute.pose?.yaw ?? resident.heading,
    travelling: commute.travelling,
    visualState: resolveVisualState(resident, commute.travelling),
  };
}
