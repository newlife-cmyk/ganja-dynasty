export type NpcAnimationUpdater = (elapsedTimeSeconds: number) => void;

const updaters = new Set<NpcAnimationUpdater>();

/** Register one cosmetic avatar updater and return a lifecycle-safe disposer. */
export function registerNpcAnimation(updater: NpcAnimationUpdater): () => void {
  updaters.add(updater);
  return () => { updaters.delete(updater); };
}

/** Called once by NpcAnimationSystem, not once per avatar. */
export function updateRegisteredNpcAnimations(elapsedTimeSeconds: number): number {
  updaters.forEach(updater => updater(elapsedTimeSeconds));
  return updaters.size;
}

export function readRegisteredNpcAnimationCount(): number {
  return updaters.size;
}

/** Isolated-test hook; production scene code should use register/dispose. */
export function clearRegisteredNpcAnimations(): void {
  updaters.clear();
}
