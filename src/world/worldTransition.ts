/**
 * Deferred, single-flight zone transitions.
 * Do not mount/unmount Rapier colliders from inside useFrame/useBeforePhysicsStep:
 * the physics world may still be locked while stepping.
 */
export interface WorldTransitionGate {
  pending: boolean;
}

export function createWorldTransitionGate(): WorldTransitionGate {
  return { pending: false };
}

export function requestWorldTransition(
  gate: WorldTransitionGate,
  schedule: (task: () => void) => unknown,
  transition: () => void,
): boolean {
  if (gate.pending) return false;
  gate.pending = true;
  try {
    schedule(() => {
      try {
        transition();
      } catch (error) {
        gate.pending = false;
        throw error;
      }
    });
    return true;
  } catch (error) {
    gate.pending = false;
    throw error;
  }
}

/** Release only after the new zone has been committed by React. */
export function releaseWorldTransition(gate: WorldTransitionGate): void {
  gate.pending = false;
}
