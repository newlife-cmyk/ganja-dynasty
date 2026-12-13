import { useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../../core/store';
import { agedWoodMaterial, hempLinenMaterial } from '../../systems/assets/proceduralMaterials';

const scavengerCoat = hempLinenMaterial.clone();
scavengerCoat.color.set('#8d7f69');
const scavengerSkin = new THREE.MeshStandardMaterial({ color: '#b98562', roughness: 0.9 });
const scavengerHair = new THREE.MeshStandardMaterial({ color: '#282b28', roughness: 0.95 });
const scavengerSatchel = agedWoodMaterial.clone();
scavengerSatchel.color.set('#d9bb8d');

const ROUTE: [number, number, number][] = [[5, 0, -1], [6.2, 0, -2.1], [4.3, 0, -3.1], [5, 0, -1]];

/** Ilyes follows a small deterministic patrol loop while the scene is active. */
export function Scavenger({ positionRef }: { positionRef: MutableRefObject<[number, number, number]> }) {
  const group = useRef<THREE.Group>(null);
  const routeIndex = useRef(1);
  const meetNpc = useGameStore(s => s.meetNpc);
  const target = useMemo(() => new THREE.Vector3(), []);
  useFrame((_, dt) => {
    const actor = group.current;
    if (!actor) return;
    const waypoint = ROUTE[routeIndex.current];
    target.set(waypoint[0], waypoint[1], waypoint[2]);
    actor.position.lerp(target, 1 - Math.exp(-dt * 0.7));
    const distance = actor.position.distanceTo(target);
    if (distance < 0.16) routeIndex.current = (routeIndex.current + 1) % ROUTE.length;
    const next = ROUTE[routeIndex.current];
    const dx = next[0] - actor.position.x;
    const dz = next[2] - actor.position.z;
    if (Math.hypot(dx, dz) > 0.02) actor.rotation.y = Math.atan2(dx, dz);
    // Keep the feet grounded; the idle bounce only lifts the model a few millimetres.
    actor.position.y = Math.abs(Math.sin(performance.now() * 0.002)) * 0.008;
    positionRef.current[0] = actor.position.x;
    positionRef.current[1] = actor.position.y;
    positionRef.current[2] = actor.position.z;
  });
  return <group ref={group} position={ROUTE[0]} onClick={event => { event.stopPropagation(); meetNpc('ilyes'); }}>
    <mesh position={[0, 0.52, 0]} castShadow material={scavengerCoat}><capsuleGeometry args={[0.29, 0.62, 4, 8]} /></mesh>
    <mesh position={[0, 1.20, 0]} castShadow material={scavengerSkin}><sphereGeometry args={[0.25, 16, 12]} /></mesh>
    <mesh position={[0, 1.40, 0]} material={scavengerHair}><sphereGeometry args={[0.27, 12, 8]} /></mesh>
    <mesh position={[0.22, 0.58, 0.12]} rotation={[0, 0, -0.3]} material={scavengerSatchel}><boxGeometry args={[0.22, 0.34, 0.16]} /></mesh>
    <mesh position={[0, 1.20, 0.24]}><sphereGeometry args={[0.035, 8, 8]} /><meshBasicMaterial color="#171512" /></mesh>
  </group>;
}
