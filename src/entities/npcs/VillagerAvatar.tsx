import { memo, useCallback, useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { isObjectHierarchyVisible } from '../../systems/camera/cameraOcclusion';
import { agedWoodMaterial, hempLinenMaterial } from '../../systems/assets/proceduralMaterials';
import { createNpcWorkMotionBuffer, getNpcWorkMotion } from '../../simulation/npcWorkMotion';
import { registerNpcAnimation } from '../../systems/rendering/npcAnimationRegistry';
import { readAdaptiveGraphicsState } from '../../systems/rendering/adaptiveGraphics';
import { selectVillagerVisualDetail } from '../../systems/rendering/villagerVisualLod';
import { sampleVillagerMealPose } from './villagerMealPose';

const SKIN_TONES = ['#b77f61', '#d2a27e', '#95664f', '#dfb28d', '#a9795e'];
const HAIR_TONES = ['#302820', '#493528', '#6d533a', '#a18a62', '#262522'];
const TROUSERS = hempLinenMaterial.clone();
TROUSERS.color.set('#667052');
const BOOTS = agedWoodMaterial.clone();
BOOTS.color.set('#c8a07b');
const SKIN_MATERIALS = SKIN_TONES.map(color => new THREE.MeshStandardMaterial({ color, roughness: 0.9 }));
const HAIR_MATERIALS = HAIR_TONES.map(color => new THREE.MeshStandardMaterial({ color, roughness: 0.95 }));
const EYE_WHITE = new THREE.MeshStandardMaterial({ color: '#e8e1d0', roughness: 0.65 });
const EYE_DARK = new THREE.MeshStandardMaterial({ color: '#28241f', roughness: 0.5 });
const METAL = new THREE.MeshStandardMaterial({ color: '#5b6258', metalness: 0.65, roughness: 0.52 });
const WOOD = agedWoodMaterial.clone();
WOOD.color.set('#fff0d4');
const DARK_WOOD = agedWoodMaterial.clone();
DARK_WOOD.color.set('#bea07d');
const LINEN = hempLinenMaterial.clone();
LINEN.color.set('#ffffff');
const LEATHER = agedWoodMaterial.clone();
LEATHER.color.set('#d5b18c');
const HEMP_LIME_BLOCK_MATERIAL = new THREE.MeshStandardMaterial({ color: '#c9b995', roughness: 0.96 });
const GALETTE_OUTER_MATERIAL = new THREE.MeshStandardMaterial({ color: '#bf9652', roughness: 0.94 });
const GALETTE_INNER_MATERIAL = new THREE.MeshStandardMaterial({ color: '#e0c486', roughness: 0.9 });

// Shared, deliberately coarse geometry for residents outside the close-up
// radius. This replaces dozens of face/finger/clothing/tool draw calls per NPC
// while leaving their simulation, collision, routing and job state untouched.
const FAR_TORSO_GEOMETRY = new THREE.CapsuleGeometry(0.255, 0.48, 2, 7);
const FAR_LEGS_GEOMETRY = new THREE.BoxGeometry(0.34, 0.52, 0.22);
const FAR_HEAD_GEOMETRY = new THREE.SphereGeometry(0.19, 9, 7);
const FAR_HAIR_GEOMETRY = new THREE.SphereGeometry(0.195, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.52);


// Full-detail body and role-prop geometry is shared across every resident.
// Previously JSX primitive geometries were instantiated once per avatar,
// including the hidden full-detail rig of distant residents. With 40 NPCs this
// added hundreds of redundant GPU geometries on every zone mount.
const AVATAR_GEOMETRY = {
  pelvis: new THREE.CapsuleGeometry(0.19, 0.36, 4, 10),
  torso: new THREE.CapsuleGeometry(0.275, 0.56, 5, 12),
  belt: new THREE.BoxGeometry(0.47, 0.075, 0.31),
  buckle: new THREE.BoxGeometry(0.11, 0.09, 0.025),
  collar: new THREE.BoxGeometry(0.25, 0.16, 0.31),
  satchel: new THREE.BoxGeometry(0.16, 0.2, 0.11),
  satchelClasp: new THREE.BoxGeometry(0.09, 0.08, 0.018),
  neck: new THREE.CylinderGeometry(0.085, 0.1, 0.2, 10),
  upperArm: new THREE.CapsuleGeometry(0.095, 0.31, 4, 9),
  forearm: new THREE.CapsuleGeometry(0.075, 0.29, 4, 8),
  hand: new THREE.SphereGeometry(0.085, 12, 10),
  finger: new THREE.CapsuleGeometry(0.015, 0.065, 3, 5),
  thumb: new THREE.CapsuleGeometry(0.018, 0.06, 3, 5),
  cuff: new THREE.TorusGeometry(0.082, 0.018, 5, 10),
  upperLeg: new THREE.CapsuleGeometry(0.105, 0.32, 4, 9),
  lowerLeg: new THREE.CapsuleGeometry(0.085, 0.25, 4, 8),
  boot: new THREE.BoxGeometry(0.19, 0.16, 0.32),
  bootStrap: new THREE.BoxGeometry(0.15, 0.035, 0.22),
  head: new THREE.SphereGeometry(0.225, 20, 16),
  hair: new THREE.SphereGeometry(0.222, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
  eye: new THREE.SphereGeometry(0.047, 10, 8),
  pupil: new THREE.SphereGeometry(0.021, 8, 8),
  nose: new THREE.SphereGeometry(0.035, 8, 7),
  mouth: new THREE.BoxGeometry(0.075, 0.018, 0.018),
  ear: new THREE.SphereGeometry(0.052, 9, 8),
  hatBrim: new THREE.CylinderGeometry(0.22, 0.2, 0.07, 16),
  hatCrown: new THREE.ConeGeometry(0.15, 0.2, 12),
  masonHat: new THREE.BoxGeometry(0.43, 0.1, 0.35),
  bakerHat: new THREE.SphereGeometry(0.21, 14, 10),
  toolHandle: new THREE.CylinderGeometry(0.025, 0.035, 0.88, 7),
  toolHead: new THREE.BoxGeometry(0.28, 0.07, 0.055),
  hammerHandle: new THREE.CylinderGeometry(0.03, 0.035, 0.48, 7),
  hammerHead: new THREE.BoxGeometry(0.24, 0.09, 0.09),
  spool: new THREE.CylinderGeometry(0.11, 0.11, 0.14, 10),
  spoolRing: new THREE.TorusGeometry(0.075, 0.022, 5, 12),
  teillerHandle: new THREE.CylinderGeometry(0.024, 0.03, 0.82, 7),
  teillerHead: new THREE.BoxGeometry(0.23, 0.18, 0.12),
  paper: new THREE.BoxGeometry(0.24, 0.31, 0.025),
  paperRuler: new THREE.BoxGeometry(0.17, 0.02, 0.012),
  merchantBox: new THREE.BoxGeometry(0.23, 0.24, 0.18),
  merchantHandle: new THREE.TorusGeometry(0.12, 0.025, 5, 12),
  carriedBundle: new THREE.BoxGeometry(0.46, 0.24, 0.34),
  carriedStrap: new THREE.BoxGeometry(0.5, 0.045, 0.38),
  carriedScrapBar: new THREE.BoxGeometry(0.34, 0.07, 0.07),
  carriedHempLimeBlock: new THREE.BoxGeometry(0.31, 0.19, 0.23),
  carriedGalette: new THREE.CylinderGeometry(0.105, 0.11, 0.035, 14),
  carriedGaletteCenter: new THREE.CylinderGeometry(0.077, 0.079, 0.012, 12),
} satisfies Record<string, THREE.BufferGeometry>;

const PROFESSION_COLORS: Record<string, string> = {
  cultivateur: '#6f8553', teilleur: '#82905a', papetier: '#a18c67', meunier: '#8b7757', boulanger: '#9a6848', fileuse: '#8b7660',
  tisserand: '#586e60', cordier: '#8b815e', tailleur: '#76677a', carrier: '#70695b',
  macon: '#827a69', tavernier: '#76513e', marchand: '#65796a', herboriste: '#647a55',
  pressier: '#a28a62', artisan: '#566b61', mendiant: '#796d5d',
};
const SHIRT_MATERIALS = Object.fromEntries(Object.entries(PROFESSION_COLORS).map(([key, color]) => {
  const material = hempLinenMaterial.clone();
  material.color.set(color);
  return [key, material];
})) as Record<string, THREE.MeshStandardMaterial>;
const DEFAULT_SHIRT = hempLinenMaterial.clone();
DEFAULT_SHIRT.color.set('#6b765d');

function seededIndex(seed: string, length: number) {
  let value = 0;
  for (let i = 0; i < seed.length; i += 1) value = (value * 31 + seed.charCodeAt(i)) | 0;
  return Math.abs(value) % length;
}

type VillagerAvatarProps = {
  profession: string;
  activity?: string;
  seed: string;
  scale?: number;
  movementSpeed?: MutableRefObject<number>;
  workActive?: MutableRefObject<boolean>;
  carrying?: MutableRefObject<boolean>;
  eating?: MutableRefObject<boolean>;
  seated?: MutableRefObject<boolean>;
  sittingForwardOffset?: number;
  playerPosition?: MutableRefObject<[number, number, number]>;
  carriedItem?: { itemId: string; definitionId: string; quantity: number };
};

/** Lightweight hierarchical villager rig: articulated shoulders, elbows, hips and knees;
 * procedural motion avoids one AnimationMixer/SkinnedMesh upload per resident. */
export const VillagerAvatar = memo(function VillagerAvatar({ profession, activity = '', seed, scale = 1, movementSpeed, workActive, carrying, eating, seated, sittingForwardOffset = 0, carriedItem, playerPosition }: VillagerAvatarProps) {
  const root = useRef<THREE.Group>(null);
  const fullDetail = useRef<THREE.Group>(null);
  const farDetail = useRef<THREE.Group>(null);
  const farTorso = useRef<THREE.Group>(null);
  const farHead = useRef<THREE.Group>(null);
  const worldPosition = useMemo(() => new THREE.Vector3(), []);
  const leftArm = useRef<THREE.Group>(null);
  const rightArm = useRef<THREE.Group>(null);
  const leftElbow = useRef<THREE.Group>(null);
  const rightElbow = useRef<THREE.Group>(null);
  const leftLeg = useRef<THREE.Group>(null);
  const rightLeg = useRef<THREE.Group>(null);
  const leftKnee = useRef<THREE.Group>(null);
  const rightKnee = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const torso = useRef<THREE.Group>(null);
  const seatedBlend = useRef(0);
  const previousAnimationTime = useRef<number | null>(null);
  const phase = seededIndex(seed, 1000) / 100;
  const workMotionBuffer = useMemo(() => createNpcWorkMotionBuffer(), []);
  const shirtMaterial = SHIRT_MATERIALS[profession] ?? DEFAULT_SHIRT;
  const skinMaterial = SKIN_MATERIALS[seededIndex(seed, SKIN_MATERIALS.length)];
  const hairMaterial = HAIR_MATERIALS[seededIndex(`${seed}-hair`, HAIR_MATERIALS.length)];
  const normalizedActivity = activity.toLocaleLowerCase('fr');
  const working = /travaille|prépare|fabrique|alimente|actionne|inspecte|entretient|récolte|sépare|extrait|répare/.test(normalizedActivity);
  const activityResting = /dort|repose|pause|mange|discute|échange/.test(normalizedActivity);

  const updateAnimation = useCallback((elapsedTime: number) => {
    if (!root.current) return;
    const previousTime = previousAnimationTime.current;
    const delta = previousTime === null ? 0 : Math.max(0, Math.min(0.1, elapsedTime - previousTime));
    previousAnimationTime.current = elapsedTime;
    const eatingNow = (eating?.current ?? false) || /mange à la table commune/.test(normalizedActivity);
    const resting = eatingNow || activityResting;
    const seatedTarget = (seated?.current ?? false) || eatingNow;
    const blendAlpha = 1 - Math.exp(-delta * 7.5);
    seatedBlend.current += ((seatedTarget ? 1 : 0) - seatedBlend.current) * blendAlpha;
    const mealPose = sampleVillagerMealPose(seatedBlend.current, sittingForwardOffset);
    root.current.position.y = mealPose.rootYOffset;
    root.current.position.z = mealPose.rootForwardOffset;
    if (!isObjectHierarchyVisible(root.current)) return;
    if (playerPosition) {
      const viewer = playerPosition.current;
      root.current.getWorldPosition(worldPosition);
      const distance = Math.hypot(worldPosition.x - viewer[0], worldPosition.z - viewer[2]);
      const detail = selectVillagerVisualDetail(distance, readAdaptiveGraphicsState().adaptiveTier);
      const showFarDetail = detail === 'far';
      if (fullDetail.current) fullDetail.current.visible = !showFarDetail;
      if (farDetail.current) farDetail.current.visible = showFarDetail;
    }
    const performingWork = working && (workActive?.current ?? true);
    const carryingLoad = carrying?.current ?? false;
    const t = elapsedTime * (resting ? 0.65 : performingWork ? 2.1 : 1.35) + phase;
    if (farDetail.current?.visible) {
      // Distant residents need only a tiny silhouette sway. Skip all detailed
      // limb, finger, face and profession-specific work-pose calculations.
      if (farTorso.current) farTorso.current.position.y = 0.96 + Math.sin(t * 1.7) * (resting ? 0.008 : 0.014);
      if (farHead.current) farHead.current.rotation.y = Math.sin(t * 0.3) * 0.09;
      return;
    }
    const swing = resting ? 0.025 : performingWork ? 0.24 : 0.19;
    const workMotion = performingWork ? getNpcWorkMotion(profession, elapsedTime, phase, workMotionBuffer) : null;
    const walkArm = Math.sin(t) * swing;
    const oppositeWalkArm = Math.sin(t + Math.PI) * swing;
    const leftArmPose = eatingNow ? -0.42 + Math.sin(t * 2.2) * 0.075
      : workMotion ? workMotion.leftArm + walkArm * 0.18 : carryingLoad ? -0.32 + walkArm * 0.12 : walkArm;
    const rightArmPose = eatingNow ? -0.58 + Math.sin(t * 2.8 + .7) * 0.12
      : workMotion ? workMotion.rightArm + oppositeWalkArm * 0.18 : carryingLoad ? -0.32 + oppositeWalkArm * 0.12 : oppositeWalkArm;
    const gait = resting ? 0 : Math.max(0, Math.min(1, (movementSpeed?.current ?? 0) / 0.34));
    const legSwing = gait * 0.17;
    const kneeSwing = gait * 0.31;
    const standingBlend = 1 - seatedBlend.current;
    if (leftArm.current) leftArm.current.rotation.x = leftArmPose;
    if (rightArm.current) rightArm.current.rotation.x = rightArmPose;
    const restingElbow = eatingNow ? 0.22 : carryingLoad ? 0.48 : 0.08;
    if (leftElbow.current) leftElbow.current.rotation.x = (workMotion ? workMotion.leftElbow : restingElbow + Math.max(0, Math.sin(t + 0.6)) * 0.15) * standingBlend + mealPose.elbowPitch;
    if (rightElbow.current) rightElbow.current.rotation.x = (workMotion ? workMotion.rightElbow : restingElbow + Math.max(0, Math.sin(t + Math.PI + 0.6)) * 0.15) * standingBlend + mealPose.elbowPitch;
    if (leftLeg.current) leftLeg.current.rotation.x = Math.sin(t + Math.PI) * legSwing * standingBlend + mealPose.hipPitch;
    if (rightLeg.current) rightLeg.current.rotation.x = Math.sin(t) * legSwing * standingBlend + mealPose.hipPitch;
    if (leftKnee.current) leftKnee.current.rotation.x = Math.max(0, Math.sin(t + Math.PI)) * kneeSwing * standingBlend + mealPose.kneePitch;
    if (rightKnee.current) rightKnee.current.rotation.x = Math.max(0, Math.sin(t)) * kneeSwing * standingBlend + mealPose.kneePitch;
    if (head.current) {
      head.current.rotation.z = Math.sin(t * 0.48) * 0.035;
      head.current.rotation.y = workMotion?.headYaw ?? Math.sin(t * 0.3) * 0.09;
      head.current.rotation.x = eatingNow ? -.17 + Math.sin(t * 2.4) * .055 : workMotion?.headPitch ?? (carryingLoad ? -0.07 : 0);
    }
    if (torso.current) {
      const contactImpulse = workMotion?.impact ?? 0;
      torso.current.position.y = 0.96 + Math.sin(t * 1.7) * (resting ? 0.008 : 0.014) + (workMotion?.weightShift ?? 0) * 0.12 + contactImpulse * 0.006;
      torso.current.rotation.x = (eatingNow ? .045 : workMotion?.torsoLean ?? 0) * standingBlend + mealPose.torsoLean - contactImpulse * 0.025;
      torso.current.rotation.y = workMotion?.torsoTwist ?? 0;
    }
  }, [activityResting, carrying, eating, movementSpeed, phase, playerPosition, profession, seated, sittingForwardOffset, workActive, workMotionBuffer, working, worldPosition]);

  useEffect(() => registerNpcAnimation(updateAnimation), [updateAnimation]);

  return <group ref={root} scale={scale * 0.93} dispose={null}>
    <group ref={farDetail} visible={false}>
      <group ref={farTorso} position={[0, 0.96, 0]}>
        <mesh geometry={FAR_TORSO_GEOMETRY} material={shirtMaterial} />
      </group>
      <mesh geometry={FAR_LEGS_GEOMETRY} position={[0, 0.4, 0]} material={TROUSERS} />
      <group ref={farHead} position={[0, 1.66, 0.025]}>
        <mesh geometry={FAR_HEAD_GEOMETRY} material={skinMaterial} />
        <mesh geometry={FAR_HAIR_GEOMETRY} position={[0, 0.015, -0.005]} material={hairMaterial} />
      </group>
      {carriedItem && <mesh geometry={AVATAR_GEOMETRY.carriedBundle} material={METAL} position={[0, 1.16, 0.23]} scale={0.78} />}
    </group>
    <group ref={fullDetail}>
    {/* Pelvis, tunic and collar */}
    <mesh position={[0, 0.67, 0]} material={TROUSERS} geometry={AVATAR_GEOMETRY.pelvis} />
    <group ref={torso} position={[0, 0.96, 0]}>
      <mesh position={[0, 0.03, 0]} castShadow material={shirtMaterial} geometry={AVATAR_GEOMETRY.torso} />
      <mesh position={[0, -0.29, 0.018]} material={LEATHER} geometry={AVATAR_GEOMETRY.belt} />
      <mesh position={[0, -0.29, 0.185]} material={METAL} geometry={AVATAR_GEOMETRY.buckle} />
      <mesh position={[0, 0.28, 0.02]} material={LEATHER} geometry={AVATAR_GEOMETRY.collar} />
      {carriedItem && <group position={[0, -0.035, 0.48]} userData={{ itemId: carriedItem.itemId, visualRole: 'resident-carried-physical-item' }}>
        <mesh castShadow geometry={AVATAR_GEOMETRY.carriedBundle} material={LEATHER} />
        <mesh position={[0, 0.13, 0]} geometry={AVATAR_GEOMETRY.carriedStrap} material={METAL} />
        {carriedItem.definitionId === 'ferraille' && <>
          <mesh position={[-0.12, 0.17, 0]} rotation={[0.12, 0.1, -0.14]} geometry={AVATAR_GEOMETRY.carriedScrapBar} material={METAL} />
          <mesh position={[0.08, 0.19, 0.035]} rotation={[-0.08, -0.2, 0.18]} geometry={AVATAR_GEOMETRY.carriedScrapBar} material={METAL} />
        </>}
        {carriedItem.definitionId === 'bloc_chanvrelime_cure_physique' && <mesh castShadow receiveShadow position={[0, 0.16, 0.035]} geometry={AVATAR_GEOMETRY.carriedHempLimeBlock} material={HEMP_LIME_BLOCK_MATERIAL} />}
        {carriedItem.definitionId === 'galette_chanvre' && <>
          <mesh position={[0, 0.12, 0.055]} rotation={[Math.PI / 2, 0, 0]}
            geometry={AVATAR_GEOMETRY.carriedGalette} material={GALETTE_OUTER_MATERIAL} />
          <mesh position={[0.015, 0.143, 0.056]} rotation={[Math.PI / 2, 0, 0]}
            geometry={AVATAR_GEOMETRY.carriedGaletteCenter} material={GALETTE_INNER_MATERIAL} />
        </>}
      </group>}
      <mesh position={[-0.19, -0.04, 0.22]} material={LEATHER} geometry={AVATAR_GEOMETRY.satchel} />
      <mesh position={[-0.19, -0.03, 0.28]} material={METAL} geometry={AVATAR_GEOMETRY.satchelClasp} />
      {/* Neck */}
      <mesh position={[0, 0.36, 0]} material={skinMaterial} geometry={AVATAR_GEOMETRY.neck} />
      {/* Shoulders inherit the torso's subtle bob; local Y keeps the pivots aligned. */}
      {([-1, 1] as const).map(side => <group key={side} ref={side < 0 ? leftArm : rightArm} position={[side * 0.31, 0.36, 0]} rotation={[0, 0, side * -0.08]}>
        <mesh position={[0, -0.18, 0]} castShadow material={shirtMaterial} geometry={AVATAR_GEOMETRY.upperArm} />
        <group ref={side < 0 ? leftElbow : rightElbow} position={[0, -0.36, 0]} rotation={[0.08, 0, 0]}>
          <mesh position={[0, -0.16, 0]} castShadow material={shirtMaterial} geometry={AVATAR_GEOMETRY.forearm} />
          <mesh position={[0, -0.37, 0.015]} material={skinMaterial} geometry={AVATAR_GEOMETRY.hand} />
          {[-0.048, -0.016, 0.016, 0.048].map(finger => <mesh key={finger} position={[finger, -0.445, 0.03]} material={skinMaterial} geometry={AVATAR_GEOMETRY.finger} />)}
          <mesh position={[0.09, -0.38, 0]} rotation={[0, 0, -0.65]} material={skinMaterial} geometry={AVATAR_GEOMETRY.thumb} />
        </group>
        <mesh position={[0, -0.28, 0.018]} material={LEATHER} geometry={AVATAR_GEOMETRY.cuff} />
      </group>)}
    </group>
    {/* Hip and knee pivots with separate boots */}
    {([-1, 1] as const).map(side => <group key={side} ref={side < 0 ? leftLeg : rightLeg} position={[side * 0.13, 0.68, 0]}>
      <mesh position={[0, -0.17, 0]} castShadow material={TROUSERS} geometry={AVATAR_GEOMETRY.upperLeg} />
      <group ref={side < 0 ? leftKnee : rightKnee} position={[0, -0.32, 0]}>
        <mesh position={[0, -0.14, 0]} material={TROUSERS} geometry={AVATAR_GEOMETRY.lowerLeg} />
        <mesh position={[0, -0.28, 0.075]} castShadow material={BOOTS} geometry={AVATAR_GEOMETRY.boot} />
        <mesh position={[0, -0.195, 0.075]} material={LEATHER} geometry={AVATAR_GEOMETRY.bootStrap} />
      </group>
    </group>)}
    {/* Face: eyes, pupils, nose, mouth, ears and hair */}
    <group ref={head} position={[0, 1.66, 0.025]}>
      <mesh castShadow material={skinMaterial} geometry={AVATAR_GEOMETRY.head} />
      <mesh position={[0, 0.135, -0.005]} material={hairMaterial} geometry={AVATAR_GEOMETRY.hair} />
      {[-1, 1].map(side => <group key={side} position={[side * 0.086, 0.015, 0.185]}>
        <mesh material={EYE_WHITE} geometry={AVATAR_GEOMETRY.eye} />
        <mesh position={[0, -0.003, 0.034]} material={EYE_DARK} geometry={AVATAR_GEOMETRY.pupil} />
      </group>)}
      <mesh position={[0, -0.045, 0.215]} material={skinMaterial} geometry={AVATAR_GEOMETRY.nose} />
      <mesh position={[0, -0.112, 0.192]} material={DARK_WOOD} geometry={AVATAR_GEOMETRY.mouth} />
      {[-1, 1].map(side => <mesh key={side} position={[side * 0.22, -0.015, 0]} material={skinMaterial} geometry={AVATAR_GEOMETRY.ear} />)}
      {/* Job-specific headwear */}
      {['cultivateur', 'carrier', 'meunier'].includes(profession) && <group position={[0, 0.19, 0]}>
        <mesh position={[0, 0.018, 0]} material={LEATHER} geometry={AVATAR_GEOMETRY.hatBrim} />
        <mesh position={[0, 0.115, 0]} material={LEATHER} geometry={AVATAR_GEOMETRY.hatCrown} />
      </group>}
      {profession === 'macon' && <mesh position={[0, 0.19, 0]} material={METAL} geometry={AVATAR_GEOMETRY.masonHat} />}
      {profession === 'boulanger' && <mesh position={[0, 0.18, 0]} material={LINEN} geometry={AVATAR_GEOMETRY.bakerHat} />}
    </group>
    {/* Role props: rake, hammer, spool or basket carried beside the hip. */}
    {profession === 'cultivateur' && <group position={[0.43, 0.55, -0.04]} rotation={[0, 0, -0.22]}>
      <mesh material={WOOD} geometry={AVATAR_GEOMETRY.toolHandle} />
      <mesh position={[0, 0.42, 0]} material={METAL} geometry={AVATAR_GEOMETRY.toolHead} />
    </group>}
    {profession === 'macon' && <group position={[0.42, 0.68, 0.02]} rotation={[0, 0, -0.3]}>
      <mesh material={WOOD} geometry={AVATAR_GEOMETRY.hammerHandle} />
      <mesh position={[0, 0.23, 0]} material={METAL} geometry={AVATAR_GEOMETRY.hammerHead} />
    </group>}
    {['fileuse', 'tisserand', 'cordier', 'tailleur'].includes(profession) && <group position={[0.39, 0.64, 0.05]}>
      <mesh material={WOOD} rotation={[Math.PI / 2, 0, 0]} geometry={AVATAR_GEOMETRY.spool} />
      <mesh position={[0, 0, 0.08]} material={LINEN} geometry={AVATAR_GEOMETRY.spoolRing} />
    </group>}
    {profession === 'teilleur' && <group position={[0.42, 0.6, -0.02]} rotation={[0, 0, -0.18]}>
      <mesh material={WOOD} geometry={AVATAR_GEOMETRY.teillerHandle} />
      <mesh position={[0, 0.39, 0]} material={LINEN} geometry={AVATAR_GEOMETRY.teillerHead} />
    </group>}
    {profession === 'papetier' && <group position={[0.37, 0.72, 0.05]} rotation={[0.08, 0, 0.12]}>
      <mesh material={LINEN} geometry={AVATAR_GEOMETRY.paper} />
      <mesh position={[0, 0.02, 0.018]} material={agedWoodMaterial} geometry={AVATAR_GEOMETRY.paperRuler} />
    </group>}
    {profession === 'marchand' && <group position={[0.42, 0.62, 0]}>
      <mesh material={WOOD} geometry={AVATAR_GEOMETRY.merchantBox} />
      <mesh position={[0, 0.15, 0]} material={LEATHER} geometry={AVATAR_GEOMETRY.merchantHandle} />
    </group>}
    </group>
  </group>;
});
