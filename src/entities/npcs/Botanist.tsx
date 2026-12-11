import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../../core/store';
import { hempLinenMaterial } from '../../systems/assets/proceduralMaterials';

const botanistTunic = hempLinenMaterial.clone();
botanistTunic.color.set('#a6a18a');
const botanistSkin = new THREE.MeshStandardMaterial({ color: '#c69b78', roughness: 0.9 });
const botanistCap = hempLinenMaterial.clone();
botanistCap.color.set('#b5c99c');
const botanistHat = hempLinenMaterial.clone();
botanistHat.color.set('#9fb88a');
export function Botanist() {
  const group = useRef<THREE.Group>(null); const meetNpc = useGameStore(s => s.meetNpc);
  // The capsule's original feet began 20.5 cm above the floor; this scale and offset
  // bring the complete stylized villager (including the plant ornament) to ~1.75 m.
  useFrame(({ clock }) => { if (group.current) group.current.position.y = -0.213 + Math.sin(clock.elapsedTime * 1.2) * 0.008; });
  return <group ref={group} position={[-2.8,-0.213, -2.2]} scale={0.647} onClick={e => { e.stopPropagation(); meetNpc('mara'); }}>
    <mesh position={[0,0.9,0]} castShadow material={botanistTunic}><capsuleGeometry args={[0.32,0.75,4,8]} /></mesh>
    <mesh position={[0,1.65,0]} castShadow material={botanistSkin}><sphereGeometry args={[0.28,16,16]} /></mesh>
    <mesh position={[0,1.9,0]} material={botanistCap}><sphereGeometry args={[0.29,12,8]} /></mesh>
    <mesh position={[0,2.25,0]} material={botanistHat}><coneGeometry args={[0.42,0.48,8]} /></mesh>
    <mesh position={[0,2.85,0]}><sphereGeometry args={[0.06,12,12]} /><meshBasicMaterial color="#b6f28a" /></mesh>
  </group>;
}
