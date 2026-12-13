/** Pure cosmetic pose targets for the shared villager rig. No simulation state is advanced here. */
export interface VillagerMealPose {
  rootYOffset: number;
  rootForwardOffset: number;
  hipPitch: number;
  kneePitch: number;
  torsoLean: number;
  elbowPitch: number;
}

const SEATED_POSE = Object.freeze({
  rootYOffset: 0.065,
  hipPitch: -1.28,
  kneePitch: 1.4,
  torsoLean: 0.09,
  elbowPitch: 0.92,
});

/** Blend a seated pose from 0 (standing) to 1 (seated), using the authored bench offset. */
export function sampleVillagerMealPose(blend: number, sittingForwardOffset: number): VillagerMealPose {
  const amount = Number.isFinite(blend) ? Math.max(0, Math.min(1, blend)) : 0;
  const forwardOffset = Number.isFinite(sittingForwardOffset) ? Math.max(0, sittingForwardOffset) : 0;
  return {
    rootYOffset: SEATED_POSE.rootYOffset * amount,
    rootForwardOffset: forwardOffset * amount,
    hipPitch: SEATED_POSE.hipPitch * amount,
    kneePitch: SEATED_POSE.kneePitch * amount,
    torsoLean: SEATED_POSE.torsoLean * amount,
    elbowPitch: SEATED_POSE.elbowPitch * amount,
  };
}
