import type { Shipment } from './villages';
import { WORLD_HOUR_SECONDS } from './simulationClock';

export interface ShipmentMotionState {
  shipmentId: number;
  routeKey: string;
  observedProgress: number;
  fromProgress: number;
  targetProgress: number;
  segmentStartedAt: number;
  initialized: boolean;
}

export function createShipmentMotionState(): ShipmentMotionState {
  return { shipmentId: -1, routeKey: '', observedProgress: 0, fromProgress: 0, targetProgress: 0, segmentStartedAt: 0, initialized: false };
}

function routeSignature(shipment: Shipment): string {
  return `${shipment.returning ? 'return' : 'loaded'}:${shipment.roadEdgeIds.join('|')}:${shipment.roadDirections.map(value => value ? '1' : '0').join('')}`;
}

/**
 * The economic ledger advances in whole simulated hours. This sampler makes
 * freight movement continuous between those authoritative steps, without
 * modifying the shipment or the save format.
 */
export function sampleShipmentVisualProgress(
  state: ShipmentMotionState,
  shipment: Shipment,
  elapsedSeconds: number,
  secondsPerHour = WORLD_HOUR_SECONDS,
): number {
  const duration = Number.isFinite(shipment.duration) ? Math.max(1, shipment.duration) : 1;
  const progress = Number.isFinite(shipment.progress) ? Math.max(0, Math.min(duration, shipment.progress)) : 0;
  const now = Number.isFinite(elapsedSeconds) ? Math.max(0, elapsedSeconds) : state.segmentStartedAt;
  const tickDuration = Number.isFinite(secondsPerHour) && secondsPerHour > 0 ? secondsPerHour : WORLD_HOUR_SECONDS;
  const signature = routeSignature(shipment);
  const routeChanged = state.routeKey !== signature;

  if (!state.initialized || state.shipmentId !== shipment.id || routeChanged) {
    state.shipmentId = shipment.id;
    state.routeKey = signature;
    state.observedProgress = progress;
    state.fromProgress = progress;
    state.targetProgress = progress;
    state.segmentStartedAt = now;
    state.initialized = true;
    return progress / duration;
  }

  if (progress !== state.observedProgress) {
    const previousAlpha = Math.max(0, Math.min(1, (now - state.segmentStartedAt) / tickDuration));
    const previousVisualProgress = state.fromProgress + (state.targetProgress - state.fromProgress) * previousAlpha;
    const isSingleForwardTick = progress === state.observedProgress + 1;
    // Continue from the exact previous visual position. A clock callback may
    // fire between render frames and slightly before a five-second segment ends.
    state.fromProgress = isSingleForwardTick ? previousVisualProgress : progress;
    state.targetProgress = progress;
    state.observedProgress = progress;
    state.segmentStartedAt = now;
  }

  const alpha = Math.max(0, Math.min(1, (now - state.segmentStartedAt) / tickDuration));
  const interpolated = state.fromProgress + (state.targetProgress - state.fromProgress) * alpha;
  return Math.max(0, Math.min(1, interpolated / duration));
}
