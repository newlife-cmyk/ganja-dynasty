import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { useGameStore } from '../core/store';
import { cannabisLeafMaterial, soilMaterial } from '../systems/assets/proceduralMaterials';
import { WORLD_SURFACE_Y } from '../systems/assets/scaleContract';
import { PlantField } from './PlantField';
import { createLeafletGeometry } from './plantGeometry';
import { crossedPortal, WORLD_PORTALS } from './worldNavigation';
const questLeafGeometry = createLeafletGeometry();
function Plant({ position, scale = 1 }: { position: [number,number,number]; scale?: number }) { return <group position={position} scale={scale}><mesh position={[0,.42,0]} castShadow><cylinderGeometry args={[.035,.07,.85,6]} /><meshStandardMaterial color="#526b38" /></mesh>{[0,1,2,3,4].map(i => <mesh key={i} geometry={questLeafGeometry} material={cannabisLeafMaterial} position={[Math.cos(i*1.25)*.22,.3+i*.14,Math.sin(i*1.25)*.22]} rotation={[0,i*1.25,(i%2?-.7:.7)]} scale={[.52,.68,1]} castShadow />)}</group>; }
export function Greenhouse({ playerPosition, onInteract }: { playerPosition: MutableRefObject<[number, number, number]>; onInteract: (x: number, z: number) => boolean }) {
  const seedPlanted = useGameStore(s => s.flags.serre7_seed_planted === true);
 const interactPressed = useRef(false);
 const exitRequested = useRef(false);
 const physicalCapsule = useGameStore(s => s.physicalWorld.items['serre7-seed-capsule-01']);
 const capsulePosition = physicalCapsule?.location.kind === 'world' ? physicalCapsule.location.position : null;
 const capsuleOnGround = capsulePosition !== null;
 const valveActivated = useGameStore(s => s.flags.valve_activated === true);
 const questState = useGameStore(s => s.quests.serre7_pompe);
 const plants = useMemo(() => Array.from({length:34},(_,i)=>({x:(i%9-4)*1.25,z:Math.floor(i/9)*-1.6-2,scale:.7+(i%4)*.13})),[]);
 const collectCapsule = useGameStore(s=>s.collectGreenhouseCapsule); const activateValve = useGameStore(s=>s.activateGreenhouseValve);
 const setMessage = useGameStore(s=>s.setMessage);
 useEffect(() => {
  const down = (event: KeyboardEvent) => { if (event.code === 'KeyE' && !event.repeat) interactPressed.current = true; };
  window.addEventListener('keydown', down);
  return () => window.removeEventListener('keydown', down);
 }, []);
 useFrame(() => {
  const [x, , z] = playerPosition.current;
  // The illuminated south arch is a real portal: crossing it leaves the tutorial automatically.
  if (crossedPortal({ x, z }, WORLD_PORTALS.greenhouseExit)) {
   interactPressed.current = false;
   if (!exitRequested.current) {
    exitRequested.current = true;
    onInteract(x, z);
   }
   return;
  }
  if (!interactPressed.current) return;
  interactPressed.current = false;
  const capsuleDistance = Math.hypot(x - 2.8, z + 3.8);
  const valveDistance = Math.hypot(x - 4.1, z + 4.9);
  if (capsuleOnGround && capsuleDistance < 1.65) {
   collectCapsule(playerPosition.current);
  } else if (questState === 'active' && !valveActivated && valveDistance < 1.8) {
   activateValve();
  } else {
   const handled = onInteract(x, z);
   if (!handled) setMessage('Rien à portée. Approche-toi d’un objet, de la vanne ou de la sortie balisée.');
  }
 });
 return <>
  <RigidBody type="fixed" colliders={false}>
   <CuboidCollider args={[11,0.12,11]} position={[0,WORLD_SURFACE_Y-.12,0]}/>
   <CuboidCollider args={[9,3,.125]} position={[0,WORLD_SURFACE_Y+3,-8]}/>
   <CuboidCollider args={[.125,2,9]} position={[-8,WORLD_SURFACE_Y+2,0]}/>
   <CuboidCollider args={[.125,2,9]} position={[8,WORLD_SURFACE_Y+2,0]}/>
  </RigidBody>
  <mesh receiveShadow rotation={[-Math.PI/2,0,0]} position={[0,WORLD_SURFACE_Y,0]}><planeGeometry args={[22,22]}/><primitive object={soilMaterial} attach="material"/></mesh>
  <group userData={{ cameraOccluder: true }}>
   <mesh position={[0,WORLD_SURFACE_Y+3,-8]}><boxGeometry args={[18,6,.25]}/><meshStandardMaterial color="#34483a" transparent opacity={.5} depthWrite={false} side={THREE.DoubleSide}/></mesh>
   {[-8,8].map(x=><mesh key={x} position={[x,WORLD_SURFACE_Y+2,0]}><boxGeometry args={[.25,4,18]}/><meshStandardMaterial color="#405347" transparent opacity={.35} depthWrite={false} side={THREE.DoubleSide}/></mesh>)}
  </group>
  {[-7,-3,1,5].map(z=><mesh key={z} position={[0,4.25,z]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.08,.08,16,8]}/><meshStandardMaterial color="#53675a"/></mesh>)}
  <PlantField plants={plants} floorY={WORLD_SURFACE_Y} />
  {seedPlanted && <Plant position={[-2.8,WORLD_SURFACE_Y+.005,-2.2]} scale={.72}/>} 
  {capsuleOnGround && capsulePosition && <group position={[capsulePosition.x,capsulePosition.y,capsulePosition.z]}><mesh castShadow><boxGeometry args={[.48,.42,.48]}/><meshStandardMaterial color="#b8a36a" roughness={.7}/></mesh><mesh position={[0,.31,0]}><sphereGeometry args={[.08,10,10]}/><meshBasicMaterial color="#d7e99a"/></mesh><mesh castShadow position={[-.1,.1,.08]} rotation={[.25,.4,.1]}><capsuleGeometry args={[.07,.18,5,8]}/><meshStandardMaterial color="#a7bd77" roughness={.52}/></mesh><mesh castShadow position={[.1,.1,-.08]} rotation={[-.2,-.35,-.1]}><capsuleGeometry args={[.07,.18,5,8]}/><meshStandardMaterial color="#c3a66c" roughness={.62}/></mesh></group>}
  <group position={[4.1,.05,-4.9]} rotation={[0,0,Math.PI/2]}><mesh castShadow><cylinderGeometry args={[.13,.13,.42,12]}/><meshStandardMaterial color={valveActivated ? '#78c879' : '#9baf9c'} metalness={.65} roughness={.3}/></mesh><mesh rotation={[0,0,Math.PI/2]}><boxGeometry args={[.09,.72,.09]}/><meshStandardMaterial color="#82958a" metalness={.6}/></mesh></group>
  <mesh position={[-2.8,WORLD_SURFACE_Y+.04,-2.2]}><cylinderGeometry args={[.42,.5,.08,16]}/><meshStandardMaterial color="#68796a"/></mesh>
  {/* Open south-facing exit: the doorway is intentionally unblocked and brightly marked. */}
  <group position={[0, WORLD_SURFACE_Y, 8.95]} userData={{ cameraOccluder: true }}>
   <mesh position={[-2.15, 2.05, 0]} castShadow><boxGeometry args={[.28, 4.1, .32]}/><meshStandardMaterial color="#526b56" roughness={.8}/></mesh>
   <mesh position={[2.15, 2.05, 0]} castShadow><boxGeometry args={[.28, 4.1, .32]}/><meshStandardMaterial color="#526b56" roughness={.8}/></mesh>
   <mesh position={[0, 4.0, 0]} castShadow><boxGeometry args={[4.5, .28, .34]}/><meshStandardMaterial color="#526b56" roughness={.8}/></mesh>
   <mesh position={[0, 2.15, -.08]}><boxGeometry args={[3.7, 3.8, .035]}/><meshBasicMaterial color="#a6d68d" transparent opacity={.045} depthWrite={false} side={THREE.DoubleSide}/></mesh>
   <mesh position={[0, .035, .55]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[1.15,1.42,40]}/><meshBasicMaterial color="#b4e88b" transparent opacity={.9} side={2}/></mesh>
   <mesh position={[0, .015, 1.25]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[3.2,4.2]}/><meshStandardMaterial color="#766b52" roughness={1}/></mesh>
   <mesh position={[0, 2.55, .22]}><planeGeometry args={[2.7, .42]}/><meshBasicMaterial color="#b8e99a" transparent opacity={.88} depthWrite={false} side={THREE.DoubleSide}/></mesh>
   <Html position={[0, 4.35, .02]} center distanceFactor={9} style={{ pointerEvents: 'none' }}>
    <div className="village-world-sign"><b>SORTIE · SERRE 7</b><small>BASSE-RIVE · TRAVERSE L’ARCHE</small></div>
   </Html>
  </group>
  {[-6,-2,2,6].map(x => <mesh key={x} position={[x,4.55,0]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.06,.06,18,8]}/><meshStandardMaterial color="#53675a"/></mesh>)}
  <mesh position={[0,4.45,0]}><boxGeometry args={[18,.08,18]}/><meshStandardMaterial color="#9cb79c" transparent opacity={.08} depthWrite={false} side={THREE.DoubleSide}/></mesh>
  <pointLight position={[0,3,-5]} color="#9bdc9a" intensity={6.2} distance={14}/>
 </>;
}
