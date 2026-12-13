/** Tiny shared telemetry bridge; values are diagnostic only and never saved. */
let latestPhysicsControllerMs = 0;

export function recordPhysicsControllerCost(milliseconds: number): void {
  if (Number.isFinite(milliseconds) && milliseconds >= 0) {
    latestPhysicsControllerMs = milliseconds;
  }
}

export function readPhysicsControllerCost(): number {
  return latestPhysicsControllerMs;
}
