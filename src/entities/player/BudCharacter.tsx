import { useEffect, useRef, type RefObject, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  cannabisFlowerMaterial,
  cannabisLeafMaterial,
  darkFabricMaterial,
} from '../../systems/assets/proceduralMaterials';
import { BUD_VISUAL_SCALE } from '../../systems/assets/scaleContract';
import { BudEye } from './BudEye';
import { BUD_ARM_MOTION, BUD_HOODIE_CHEST, getUpperArmElbowPivot } from './budClothing';
import { getBudFacePose } from './budExpression';
import { BUD_LEG_RIG, getBudGaitPose } from './budRig';
import { BUD_MOUTH_CENTER_Y, createBudMouthApertureGeometry, createBudMouthRimGeometry, getBudMouthOpenInfluence, getBudMouthOpeningTransform, getBudMouthTeeth, getBudMouthSurfacePoint } from './budMouth';
import {
  BUD_CALYX_TIPS,
  BUD_FLOWER_CLUSTERS,
  BUD_PISTILS,
  BUD_TRICHOMES,
} from './budBotany';
import {
  createFlowerClusterGeometry,
  createFlowerCoreGeometry,
  createSerratedLeafletGeometry,
} from './budGeometry';

const flowerBaseGeometry = createFlowerCoreGeometry();
const flowerClusterGeometry = createFlowerClusterGeometry();
const calyxTipGeometry = new THREE.ConeGeometry(0.026, 0.07, 9, 2);
const leafGeometry = new THREE.SphereGeometry(1, 24, 16);
const leafletGeometry = createSerratedLeafletGeometry();
const leafStemGeometry = new THREE.TubeGeometry(
  new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.002, 0.1, 0.002),
    new THREE.Vector3(-0.002, 0.21, 0.008),
    new THREE.Vector3(0, 0.31, 0.012),
  ]), 24, 0.0045, 6, false,
);
const mouthGeometry = createBudMouthApertureGeometry();
const mouthRimGeometry = createBudMouthRimGeometry();
const mouthTonguePosition = getBudMouthSurfacePoint(0, BUD_MOUTH_CENTER_Y - 0.021, 0.021);
const mouthTeeth = getBudMouthTeeth();
const torsoGeometry = new THREE.CapsuleGeometry(0.19, 0.25, 8, 24);
const limbGeometry = new THREE.CapsuleGeometry(0.065, 0.19, 5, 16);
const hoodieSleeveGeometry = new THREE.CapsuleGeometry(
  BUD_HOODIE_CHEST.upperSleeveRadius, BUD_HOODIE_CHEST.upperSleeveLength, 8, 20,
);
const hoodieGeometry = new THREE.TorusGeometry(0.34, 0.065, 12, 40, Math.PI * 1.13);
const hoodGeometry = new THREE.SphereGeometry(1, 32, 24);
const pocketGeometry = (() => {
  const shape = new THREE.Shape();
  shape.moveTo(-0.13, -0.045);
  shape.quadraticCurveTo(-0.13, -0.065, -0.105, -0.065);
  shape.lineTo(0.105, -0.065);
  shape.quadraticCurveTo(0.13, -0.065, 0.13, -0.045);
  shape.lineTo(0.112, 0.045);
  shape.quadraticCurveTo(0.11, 0.061, 0.088, 0.061);
  shape.lineTo(-0.088, 0.061);
  shape.quadraticCurveTo(-0.11, 0.061, -0.112, 0.045);
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, { depth: 0.012, bevelEnabled: true, bevelSegments: 3, bevelSize: 0.003, bevelThickness: 0.003, curveSegments: 10 });
})();
const pocketSeamGeometry = new THREE.TubeGeometry(
  new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.112, 0.045, 0.016),
    new THREE.Vector3(-0.065, 0.025, 0.016),
    new THREE.Vector3(0, 0.017, 0.016),
    new THREE.Vector3(0.065, 0.025, 0.016),
    new THREE.Vector3(0.112, 0.045, 0.016),
  ]), 24, 0.003, 5, false,
);
const shoeGeometry = new THREE.SphereGeometry(1, 36, 24);
const soleGeometry = new THREE.SphereGeometry(1, 32, 20);
const shoeToeGeometry = new THREE.SphereGeometry(1, 24, 18);
const shoeTongueGeometry = new THREE.SphereGeometry(1, 24, 18);
const earCupGeometry = new THREE.CylinderGeometry(0.155, 0.155, 0.12, 32, 1);
const earPadGeometry = new THREE.TorusGeometry(0.116, 0.026, 10, 28);
const cordGeometry = new THREE.CylinderGeometry(0.009, 0.009, 0.22, 8);
const toothGeometry = new THREE.SphereGeometry(1, 16, 12);
const createTaperedLegSegment = (length: number, topRadius: number, bottomRadius: number) => new THREE.LatheGeometry([
  new THREE.Vector2(bottomRadius * 0.78, -length * 0.5),
  new THREE.Vector2(bottomRadius, -length * 0.3),
  new THREE.Vector2((topRadius + bottomRadius) * 0.52, 0),
  new THREE.Vector2(topRadius, length * 0.36),
  new THREE.Vector2(topRadius * 0.78, length * 0.5),
], 16);
const upperLegGeometry = createTaperedLegSegment(BUD_LEG_RIG.upperLength, BUD_LEG_RIG.upperRadiusTop, BUD_LEG_RIG.upperRadiusBottom);
const lowerLegGeometry = createTaperedLegSegment(BUD_LEG_RIG.lowerLength, BUD_LEG_RIG.lowerRadiusTop, BUD_LEG_RIG.lowerRadiusBottom);
// Joint caps are intentionally absent: the limb meshes overlap slightly so
// there is no spherical 'button' at knees or ankles during rotation.
const handPalmGeometry = new THREE.SphereGeometry(1, 24, 16);
const fingerGeometry = new THREE.CapsuleGeometry(0.021, 0.055, 4, 10);
const trichomeGeometry = new THREE.SphereGeometry(0.0033, 5, 4);
const pistilGeometry = new THREE.CylinderGeometry(0.0016, 0.0024, 0.064, 6, 1);
const trichomeMaterial = new THREE.MeshStandardMaterial({ color: '#e5e9c7', roughness: 0.52, metalness: 0, emissive: '#343e20', emissiveIntensity: 0.035 });
const amberMaterial = new THREE.MeshStandardMaterial({ color: '#c97836', roughness: 0.72 });

const greenMaterials = [
  new THREE.MeshStandardMaterial({ color: '#315f2f', roughness: 0.92 }),
  new THREE.MeshStandardMaterial({ color: '#477e38', roughness: 0.88 }),
  new THREE.MeshStandardMaterial({ color: '#679347', roughness: 0.9 }),
  new THREE.MeshStandardMaterial({ color: '#8a9b50', roughness: 0.91 }),
];
const leafVeinMaterial = new THREE.MeshStandardMaterial({ color: '#88a85b', roughness: 0.9 });
const hoodieMaterial = darkFabricMaterial;
const hoodieSeamMaterial = new THREE.MeshStandardMaterial({ color: '#303a31', roughness: 0.9 });
const blackRubber = new THREE.MeshStandardMaterial({ color: '#090c0a', roughness: 0.82 });
const shoeMaterial = new THREE.MeshStandardMaterial({ color: '#111714', roughness: 0.72 });
const shoePanelMaterial = new THREE.MeshStandardMaterial({ color: '#202a24', roughness: 0.8 });
const soleMaterial = new THREE.MeshStandardMaterial({ color: '#d2d3c7', roughness: 0.88 });
const neonGreen = new THREE.MeshStandardMaterial({ color: '#68e52b', emissive: '#235d0c', emissiveIntensity: 0.42, roughness: 0.48 });
const mouthMaterial = new THREE.MeshStandardMaterial({ color: '#24100f', roughness: 0.75 });
const mouthRimMaterial = new THREE.MeshStandardMaterial({ color: '#536f39', roughness: 0.86 });
const tongueMaterial = new THREE.MeshStandardMaterial({ color: '#df6671', roughness: 0.56 });
const toothMaterial = new THREE.MeshStandardMaterial({ color: '#fff0d6', roughness: 0.42 });

function CannabisLeaf({ position, rotation = [0, 0, 0], scale = 1 }: {
  position: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
}) {
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={leafGeometry} material={neonGreen} scale={[0.035, 0.12, 0.012]} />
      <mesh geometry={leafGeometry} material={neonGreen} position={[-0.048, 0.027, 0]} rotation={[0, 0, -0.48]} scale={[0.032, 0.09, 0.01]} />
      <mesh geometry={leafGeometry} material={neonGreen} position={[0.048, 0.027, 0]} rotation={[0, 0, 0.48]} scale={[0.032, 0.09, 0.01]} />
      <mesh geometry={leafGeometry} material={neonGreen} position={[-0.077, -0.035, 0]} rotation={[0, 0, -0.9]} scale={[0.025, 0.065, 0.01]} />
      <mesh geometry={leafGeometry} material={neonGreen} position={[0.077, -0.035, 0]} rotation={[0, 0, 0.9]} scale={[0.025, 0.065, 0.01]} />
    </group>
  );
}

/** Seven compound crowns, batched into two instanced meshes to keep draw calls low. */
const crownLayout = Array.from({ length: 7 }, (_, index) => {
  const angle = (index / 7) * Math.PI * 2;
  return {
    position: [Math.cos(angle) * 0.115, 0.285 + (index % 3) * 0.022, Math.sin(angle) * 0.085 - 0.025] as [number, number, number],
    rotation: [0.36 + (index % 2) * 0.16, -angle, (index % 2 ? -0.16 : 0.16)] as [number, number, number],
    scale: 0.76 + (index % 4) * 0.09,
  };
});

function CannabisCrown() {
  const group = useRef<THREE.Group>(null);
  const leaflets = useRef<THREE.InstancedMesh>(null);
  const stems = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    const leafletInstances = leaflets.current;
    const stemInstances = stems.current;
    if (!leafletInstances || !stemInstances) return;
    const root = new THREE.Object3D();
    const part = new THREE.Object3D();
    let slot = 0;
    crownLayout.forEach((leaf, leafIndex) => {
      root.position.set(...leaf.position);
      root.rotation.set(...leaf.rotation);
      root.scale.setScalar(leaf.scale);
      root.updateMatrix();
      stemInstances.setMatrixAt(leafIndex, root.matrix);
      stemInstances.setColorAt(leafIndex, new THREE.Color().setHSL(0.26 + leafIndex * 0.004, 0.34, 0.34 + (leafIndex % 3) * 0.035));

      for (let index = 0; index < 6; index += 1) {
        const height = 0.045 + index * 0.036;
        const length = 0.15 - index * 0.012;
        const angle = 0.62 + index * 0.035;
        for (const side of [-1, 1] as const) {
          part.position.set(0, height, 0.003);
          part.rotation.set(0, side * 0.08, side * angle);
          part.scale.set(0.78 + index * 0.025, length, 1);
          part.updateMatrix();
          part.matrix.premultiply(root.matrix);
          leafletInstances.setMatrixAt(slot, part.matrix);
          leafletInstances.setColorAt(slot, new THREE.Color().setHSL(0.265 + leafIndex * 0.003, 0.42, 0.28 + (index % 3) * 0.04));
          slot += 1;
        }
      }
      part.position.set(0, 0.12, 0.004);
      part.rotation.set(0, 0, 0);
      part.scale.set(0.72, 0.205, 1);
      part.updateMatrix();
      part.matrix.premultiply(root.matrix);
      leafletInstances.setMatrixAt(slot, part.matrix);
      leafletInstances.setColorAt(slot, new THREE.Color().setHSL(0.255 + leafIndex * 0.003, 0.4, 0.35));
      slot += 1;
    });
    leafletInstances.instanceMatrix.needsUpdate = true;
    stemInstances.instanceMatrix.needsUpdate = true;
    if (leafletInstances.instanceColor) leafletInstances.instanceColor.needsUpdate = true;
    if (stemInstances.instanceColor) stemInstances.instanceColor.needsUpdate = true;
  }, []);

  useFrame(({ clock }) => {
    if (!group.current) return;
    group.current.rotation.z = Math.sin(clock.elapsedTime * 1.15) * 0.018;
    group.current.rotation.x = Math.sin(clock.elapsedTime * 0.82 + 0.6) * 0.012;
  });

  return (
    <group ref={group}>
      <instancedMesh ref={stems} args={[leafStemGeometry, leafVeinMaterial, crownLayout.length]} frustumCulled={false} />
      <instancedMesh ref={leaflets} args={[leafletGeometry, cannabisLeafMaterial, crownLayout.length * 13]} frustumCulled={false} castShadow />
    </group>
  );
}

/** Rounded layered sneaker: rubber foxing, textile upper, toe cap, tongue and crossed laces. */
function BudSneaker({ side }: { side: -1 | 1 }) {
  return (
    <group>
      <mesh geometry={soleGeometry} material={blackRubber} position={[side * -0.018, -0.061, 0.07]} scale={[0.122, 0.026, 0.198]} />
      <mesh geometry={soleGeometry} material={soleMaterial} position={[side * -0.018, -0.047, 0.07]} scale={[0.119, 0.021, 0.193]} />
      <mesh geometry={shoeGeometry} material={shoeMaterial} position={[side * -0.018, 0, 0.07]} scale={[0.112, 0.073, 0.19]} castShadow receiveShadow />
      <mesh geometry={shoeToeGeometry} material={shoePanelMaterial} position={[side * -0.018, -0.006, 0.186]} scale={[0.087, 0.047, 0.073]} />
      <mesh geometry={shoeTongueGeometry} material={shoePanelMaterial} position={[side * -0.018, 0.052, 0.074]} scale={[0.043, 0.035, 0.082]} />
      <mesh geometry={leafGeometry} material={neonGreen} position={[side * 0.073, 0.002, 0.075]} scale={[0.016, 0.034, 0.1]} />
      {[-0.043, -0.015, 0.015, 0.043].map((x, index) => (
        <mesh
          key={`lace-${index}`}
          geometry={cordGeometry}
          material={soleMaterial}
          position={[side * -0.018 + x, 0.073 - index * 0.002, 0.052 + index * 0.025]}
          rotation={[0, 0, Math.PI / 2 + (index % 2 ? 0.12 : -0.12)]}
          scale={[0.4, 0.55, 0.4]}
        />
      ))}
      <mesh geometry={leafGeometry} material={neonGreen} position={[side * -0.018, 0.044, 0.19]} scale={[0.045, 0.031, 0.012]} />
    </group>
  );
}

function BudArm({
  side, armRef, elbowRef,
}: {
  side: -1 | 1;
  armRef: RefObject<THREE.Group | null>;
  elbowRef: RefObject<THREE.Group | null>;
}) {
  const elbow = getUpperArmElbowPivot(side);
  const lean = side * BUD_HOODIE_CHEST.upperSleeveLean;
  return (
    <group ref={armRef} position={[side * BUD_HOODIE_CHEST.shoulderPivotX, BUD_HOODIE_CHEST.shoulderPivotY, 0]}>
      {/* The sleeve sinks slightly into the hoodie chest: no floating shoulder seam. */}
      {/* The overlapping sleeve is not a shadow caster/receiver: this avoids
          shadow-map acne at the tight shoulder-to-chest intersection. */}
      <mesh
        geometry={hoodieSleeveGeometry}
        material={hoodieMaterial}
        position={[side * BUD_HOODIE_CHEST.upperSleeveCenterX, BUD_HOODIE_CHEST.upperSleeveCenterY, 0]}
        rotation={[0, 0, lean]}
        castShadow={false}
        receiveShadow={false}
      />
      <group ref={elbowRef} position={[elbow.x, elbow.y, -0.01]} rotation={[0, 0, lean]}>
        <mesh
          geometry={limbGeometry}
          material={greenMaterials[1]}
          position={[0, BUD_HOODIE_CHEST.forearmCenterY, 0]}
          scale={BUD_HOODIE_CHEST.forearmScale}
        />
        {/* A compact anatomical palm replaces the old unit-scale flower cluster.
            The previous 0.78 scale on a radius-1 cluster created a huge green
            calyx-like bulb at the wrist, mistaken for an articulation pustule. */}
        <mesh
          geometry={handPalmGeometry}
          material={greenMaterials[1]}
          position={[0, -0.145, 0.045]}
          scale={[0.039, 0.052, 0.027]}
          castShadow
        />
        {[-1.5, -0.5, 0.5, 1.5].map((finger) => (
          <mesh
            key={finger}
            geometry={fingerGeometry}
            material={greenMaterials[1]}
            position={[finger * 0.035, -0.19, 0.085]}
            rotation={[0.08, 0, finger * 0.09]}
            scale={[0.9, 0.85, 0.9]}
          />
        ))}
        <mesh
          geometry={fingerGeometry}
          material={greenMaterials[1]}
          position={[side * 0.075, -0.155, 0.06]}
          rotation={[0.15, 0, side * 0.72]}
          scale={[0.92, 0.78, 0.92]}
        />
      </group>
    </group>
  );
}

function CannabisHead({ headRef, mouthRef, mouthApertureRef, mouthRimRef, mouthTongueRef, clusterRef, calyxRef, trichomeRef, pistilRef, motion }: {
  headRef: RefObject<THREE.Group | null>;
  mouthRef: RefObject<THREE.Group | null>;
  mouthApertureRef: RefObject<THREE.Mesh | null>;
  mouthRimRef: RefObject<THREE.Mesh | null>;
  mouthTongueRef: RefObject<THREE.Mesh | null>;
  clusterRef: RefObject<THREE.InstancedMesh | null>;
  calyxRef: RefObject<THREE.InstancedMesh | null>;
  trichomeRef: RefObject<THREE.InstancedMesh | null>;
  pistilRef: RefObject<THREE.InstancedMesh | null>;
  motion: MutableRefObject<number>;
}) {
  useEffect(() => {
    const dummy = new THREE.Object3D();
    const up = new THREE.Vector3(0, 1, 0);
    const normal = new THREE.Vector3();
    const clusterInstances = clusterRef.current;
    if (clusterInstances) {
      BUD_FLOWER_CLUSTERS.forEach((point, index) => {
        dummy.position.set(...point.position).addScaledVector(normal.set(...point.normal), 0.004);
        normal.set(...point.normal).normalize();
        dummy.quaternion.setFromUnitVectors(up, normal);
        dummy.rotateY(point.phase);
        const size = point.size;
        dummy.scale.set(0.073 * size, 0.096 * size, 0.074 * size);
        dummy.updateMatrix();
        clusterInstances.setMatrixAt(index, dummy.matrix);
        const hue = 0.245 + point.tint * 0.055;
        const lightness = 0.29 + point.tint * 0.15;
        clusterInstances.setColorAt(index, new THREE.Color().setHSL(hue, 0.34 + point.tint * 0.18, lightness));
      });
      clusterInstances.instanceMatrix.needsUpdate = true;
      if (clusterInstances.instanceColor) clusterInstances.instanceColor.needsUpdate = true;
    }

    const calyxInstances = calyxRef.current;
    if (calyxInstances) {
      BUD_CALYX_TIPS.forEach((point, index) => {
        normal.set(...point.normal).normalize();
        dummy.position.set(...point.position);
        dummy.quaternion.setFromUnitVectors(up, normal);
        dummy.rotateY(index * 0.63);
        dummy.scale.setScalar(point.size);
        dummy.updateMatrix();
        calyxInstances.setMatrixAt(index, dummy.matrix);
        const tint = (index % 9) / 9;
        calyxInstances.setColorAt(index, new THREE.Color().setHSL(0.235 + tint * 0.055, 0.36, 0.3 + tint * 0.16));
      });
      calyxInstances.instanceMatrix.needsUpdate = true;
      if (calyxInstances.instanceColor) calyxInstances.instanceColor.needsUpdate = true;
    }

    const instances = trichomeRef.current;
    if (instances) BUD_TRICHOMES.forEach((point, index) => {
      normal.set(...point.normal).normalize();
      dummy.position.set(...point.position).addScaledVector(normal, 0.0025);
      dummy.quaternion.setFromUnitVectors(up, normal);
      dummy.rotateY(point.phase);
      dummy.scale.setScalar(0.52 + point.size * 0.5);
      dummy.updateMatrix();
      instances.setMatrixAt(index, dummy.matrix);
    });
    if (instances) instances.instanceMatrix.needsUpdate = true;

    const pistils = pistilRef.current;
    if (pistils) BUD_PISTILS.forEach((point, index) => {
      normal.set(...point.normal).normalize();
      dummy.position.set(...point.position).addScaledVector(normal, 0.002);
      dummy.quaternion.setFromUnitVectors(up, normal);
      dummy.rotateY(point.phase);
      dummy.rotateX(Math.sin(point.phase) * 0.19);
      dummy.scale.set(0.7 + point.size * 0.3, 0.65 + point.size * 0.72, 0.7 + point.size * 0.3);
      dummy.updateMatrix();
      pistils.setMatrixAt(index, dummy.matrix);
    });
    if (pistils) pistils.instanceMatrix.needsUpdate = true;
  }, [clusterRef, calyxRef, trichomeRef, pistilRef]);

  return (
    <group ref={headRef} position={[0, 0.82, 0]}>
      <mesh geometry={flowerBaseGeometry} material={cannabisFlowerMaterial} scale={[1.02, 1.06, 0.9]} castShadow receiveShadow />
      <instancedMesh ref={clusterRef} args={[flowerClusterGeometry, cannabisFlowerMaterial, BUD_FLOWER_CLUSTERS.length]} castShadow receiveShadow frustumCulled={false} />
      <instancedMesh ref={calyxRef} args={[calyxTipGeometry, cannabisFlowerMaterial, BUD_CALYX_TIPS.length]} castShadow frustumCulled={false} />
      <instancedMesh ref={trichomeRef} args={[trichomeGeometry, trichomeMaterial, BUD_TRICHOMES.length]} frustumCulled={false} />
      <instancedMesh ref={pistilRef} args={[pistilGeometry, amberMaterial, BUD_PISTILS.length]} frustumCulled={false} />
      <CannabisCrown />

      {/* Eyes are separate assemblies fitted to the flower's ellipsoid surface. */}
      <BudEye side={-1} motion={motion} />
      <BudEye side={1} motion={motion} />
      <group ref={mouthRef}>
        {/* The aperture and lip band are curved meshes projected onto the flower's
            lobed surface; neither floats on a flat torus nor changes scale per frame. */}
        <mesh ref={mouthApertureRef} geometry={mouthGeometry} material={mouthMaterial} renderOrder={2} />
        <mesh ref={mouthRimRef} geometry={mouthRimGeometry} material={mouthRimMaterial} renderOrder={3} />
        <mesh ref={mouthTongueRef} geometry={toothGeometry} material={tongueMaterial} position={mouthTonguePosition} scale={[0.075, 0.018, 0.009]} renderOrder={4} />
        {mouthTeeth.map((position, index) => (
          <mesh key={index} geometry={toothGeometry} material={toothMaterial} position={position} scale={[0.023, 0.019, 0.011]} renderOrder={5} />
        ))}
      </group>
      <mesh geometry={leafGeometry} material={greenMaterials[2]} position={[0, -0.075, 0.326]} scale={[0.055, 0.032, 0.035]} />

      {/* Thick black over-ear headphones with green cannabis emblems. */}
      <mesh geometry={hoodieGeometry} material={blackRubber} rotation={[0, 0, Math.PI]} position={[0, 0.035, -0.015]} />
      {[-1, 1].map((side) => (
        <group key={`headphone-${side}`} position={[side * 0.375, -0.015, 0.005]} rotation={[0, 0, Math.PI / 2]}>
          <mesh geometry={earCupGeometry} material={blackRubber} castShadow />
          <mesh geometry={earPadGeometry} material={hoodieSeamMaterial} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.068]} />
          <mesh geometry={earCupGeometry} material={hoodieSeamMaterial} position={[0, 0, 0.067]} scale={[0.78, 0.78, 0.2]} />
          <group position={[0, 0, 0.089]} rotation={[0, 0, Math.PI / 2]} scale={0.88}>
            <CannabisLeaf position={[0, 0, 0]} scale={1.16} />
          </group>
        </group>
      ))}
    </group>
  );
}

export function BudCharacter({ motion }: { motion: MutableRefObject<number> }) {
  const head = useRef<THREE.Group>(null);
  const mouth = useRef<THREE.Group>(null);
  const mouthAperture = useRef<THREE.Mesh>(null);
  const mouthRim = useRef<THREE.Mesh>(null);
  const mouthTongue = useRef<THREE.Mesh>(null);
  const clusters = useRef<THREE.InstancedMesh>(null);
  const calyxes = useRef<THREE.InstancedMesh>(null);
  const trichomes = useRef<THREE.InstancedMesh>(null);
  const pistils = useRef<THREE.InstancedMesh>(null);
  const torso = useRef<THREE.Group>(null);
  const leftArm = useRef<THREE.Group>(null);
  const rightArm = useRef<THREE.Group>(null);
  const leftElbow = useRef<THREE.Group>(null);
  const rightElbow = useRef<THREE.Group>(null);
  const leftLeg = useRef<THREE.Group>(null);
  const rightLeg = useRef<THREE.Group>(null);
  const leftKnee = useRef<THREE.Group>(null);
  const rightKnee = useRef<THREE.Group>(null);
  const leftFoot = useRef<THREE.Group>(null);
  const rightFoot = useRef<THREE.Group>(null);
  const hoodieHem = useRef<THREE.Mesh>(null);

  const chestLeaf: [number, number, number] = [0, 0.44, 0.202];

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    const intensity = THREE.MathUtils.clamp(motion.current, 0, 1);
    const stride = Math.sin(time * (intensity > 0.08 ? 10 : 2.2)) * intensity;
    const breath = Math.sin(time * 2.1) * 0.008;
    const facePose = getBudFacePose(time, intensity);
    if (head.current) {
      head.current.position.y = 0.82 + breath + Math.abs(stride) * 0.012;
      head.current.rotation.z = Math.sin(time * 1.5) * 0.018 + stride * 0.035 + facePose.headTilt;
      head.current.rotation.x = Math.sin(time * 1.1) * 0.012 + facePose.gazeY * 0.22;
    }
    if (mouth.current) mouth.current.rotation.x = Math.sin(time * 1.1) * 0.0025;
    const jawOpening = getBudMouthOpenInfluence(facePose.mouthOpen);
    const mouthTransform = getBudMouthOpeningTransform(jawOpening);
    if (mouthAperture.current) {
      mouthAperture.current.scale.y = mouthTransform.scaleY;
      mouthAperture.current.position.y = mouthTransform.offsetY;
    }
    if (mouthRim.current) {
      mouthRim.current.scale.y = mouthTransform.scaleY;
      mouthRim.current.position.y = mouthTransform.offsetY;
    }
    if (mouthTongue.current) {
      mouthTongue.current.position.y = mouthTonguePosition[1] - jawOpening * 0.012;
      mouthTongue.current.scale.y = 0.018 * (1 + jawOpening * 0.24);
    }
    if (torso.current) torso.current.scale.y = 1 + breath * 0.75;
    if (leftArm.current) leftArm.current.rotation.x = stride * BUD_ARM_MOTION.shoulderSwing;
    if (rightArm.current) rightArm.current.rotation.x = -stride * BUD_ARM_MOTION.shoulderSwing;
    const leftGait = getBudGaitPose(time, intensity, -1);
    const rightGait = getBudGaitPose(time, intensity, 1);
    if (leftLeg.current) leftLeg.current.rotation.x = leftGait.hip;
    if (rightLeg.current) rightLeg.current.rotation.x = rightGait.hip;
    if (leftElbow.current) leftElbow.current.rotation.x = BUD_ARM_MOTION.elbowRest + Math.max(0, stride) * BUD_ARM_MOTION.elbowFlex;
    if (rightElbow.current) rightElbow.current.rotation.x = BUD_ARM_MOTION.elbowRest + Math.max(0, -stride) * BUD_ARM_MOTION.elbowFlex;
    if (leftKnee.current) leftKnee.current.rotation.x = leftGait.knee;
    if (rightKnee.current) rightKnee.current.rotation.x = rightGait.knee;
    if (leftFoot.current) leftFoot.current.rotation.x = leftGait.foot;
    if (rightFoot.current) rightFoot.current.rotation.x = rightGait.foot;
    if (hoodieHem.current) hoodieHem.current.rotation.z = Math.sin(time * 2.4) * 0.018;
    // Keep animation independent of render frequency; delta is intentionally read here.
  });

  return (
    <group scale={BUD_VISUAL_SCALE} dispose={null}>
      {/* Compact hoodie body: deliberately small under the oversized flower head. */}
      <group ref={torso}>
        <mesh geometry={torsoGeometry} material={hoodieMaterial} position={[0, 0.405, 0]} scale={[1.14, 1.28, 0.94]} castShadow receiveShadow />
        {/* Folded hood and neck opening give the sweatshirt a real layered silhouette. */}
        <mesh geometry={hoodGeometry} material={hoodieMaterial} position={[0, 0.59, -0.13]} scale={[0.235, 0.235, 0.145]} castShadow />
        <mesh geometry={hoodieGeometry} material={hoodieSeamMaterial} position={[0, 0.605, -0.012]} rotation={[0.14, 0, 0]} scale={[0.72, 0.68, 0.72]} />
        <mesh ref={hoodieHem} geometry={leafGeometry} material={hoodieMaterial} position={[0, 0.25, 0]} scale={[0.235, 0.075, 0.19]} />
        <mesh geometry={pocketGeometry} material={hoodieSeamMaterial} position={[0, 0.29, 0.178]} castShadow />
        <mesh geometry={pocketSeamGeometry} material={blackRubber} position={[0, 0.29, 0.178]} />
        <CannabisLeaf position={chestLeaf} scale={0.74} />
        {[-1, 1].map((side) => (
          <group key={`cord-${side}`} position={[side * 0.105, 0.57, 0.19]}>
            <mesh geometry={cordGeometry} material={hoodieSeamMaterial} rotation={[0.13, 0, side * 0.13]} position={[0, -0.105, 0]} />
            <mesh geometry={leafGeometry} material={soleMaterial} position={[0, -0.22, 0]} scale={[0.012, 0.027, 0.012]} />
          </group>
        ))}
        {/* Arms are children of the torso so shoulder sockets follow its micro-motion. */}
        <BudArm side={-1} armRef={leftArm} elbowRef={leftElbow} />
        <BudArm side={1} armRef={rightArm} elbowRef={rightElbow} />
      </group>

      {/* Legs: hip, knee and ankle pivots; shoes stay as a rigid separate piece. */}
      <group ref={leftLeg} position={[-BUD_LEG_RIG.hipSpacing, BUD_LEG_RIG.hipY, 0]}>
        <mesh geometry={upperLegGeometry} material={greenMaterials[1]} position={[0, -BUD_LEG_RIG.upperLength * 0.5, 0]} castShadow receiveShadow />
        <group ref={leftKnee} position={[0, -BUD_LEG_RIG.upperLength, 0]}>
          {/* Slightly buried segment ends hide the knee seam without a bulb. */}
          <mesh geometry={lowerLegGeometry} material={greenMaterials[1]} position={[0, -BUD_LEG_RIG.lowerLength * 0.5 + BUD_LEG_RIG.jointOverlap, 0]} castShadow receiveShadow />
          <group ref={leftFoot} position={[0, -BUD_LEG_RIG.lowerLength, 0.03]}>
            <BudSneaker side={-1} />
          </group>
        </group>
      </group>
      <group ref={rightLeg} position={[BUD_LEG_RIG.hipSpacing, BUD_LEG_RIG.hipY, 0]}>
        <mesh geometry={upperLegGeometry} material={greenMaterials[1]} position={[0, -BUD_LEG_RIG.upperLength * 0.5, 0]} castShadow receiveShadow />
        <group ref={rightKnee} position={[0, -BUD_LEG_RIG.upperLength, 0]}>
          {/* Slightly buried segment ends hide the knee seam without a bulb. */}
          <mesh geometry={lowerLegGeometry} material={greenMaterials[1]} position={[0, -BUD_LEG_RIG.lowerLength * 0.5 + BUD_LEG_RIG.jointOverlap, 0]} castShadow receiveShadow />
          <group ref={rightFoot} position={[0, -BUD_LEG_RIG.lowerLength, 0.03]}>
            <BudSneaker side={1} />
          </group>
        </group>
      </group>

      <CannabisHead
        headRef={head}
        mouthRef={mouth}
        mouthApertureRef={mouthAperture}
        mouthRimRef={mouthRim}
        mouthTongueRef={mouthTongue}
        clusterRef={clusters}
        calyxRef={calyxes}
        trichomeRef={trichomes}
        pistilRef={pistils}
        motion={motion}
      />
    </group>
  );
}
