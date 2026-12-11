import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { readAdaptiveGraphicsState } from './adaptiveGraphics';
import { updateRegisteredNpcAnimations } from './npcAnimationRegistry';
import { VisualAnimationScheduler } from './visualAnimationScheduler';

/** One frame subscriber batches cosmetic resident animation for the whole scene. */
export function NpcAnimationSystem() {
  const scheduler = useRef(new VisualAnimationScheduler());

  useFrame(({ clock }, delta) => {
    const tier = readAdaptiveGraphicsState().adaptiveTier;
    if (!scheduler.current.shouldUpdate(delta, tier)) return;
    updateRegisteredNpcAnimations(clock.elapsedTime);
  });

  return null;
}
