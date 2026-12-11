import { memo, useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { Html } from '@react-three/drei';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { agedWoodMaterial, hempcreteMaterial, thatchMaterial } from '../systems/assets/proceduralMaterials';
import { isWithinWorldLod, WORLD_LOD } from '../systems/diagnostics/worldLod';
import { WORLD_SURFACE_Y } from '../systems/assets/scaleContract';
import { WORKSHOP_CAMERA_WALLS, workshopWallColliders } from './workshopGeometry';
import { HempHouse } from './architecture/HempHouse';
import { cottageWallColliders } from './architecture/houseGeometry';
import { BASSE_RIVE_WORKSHOPS, VILLAGE_BUILDINGS } from '../simulation/villageLayout';
import { useGameStore } from '../core/store';
import { createWorkshopLoadingBays, type WorkshopLoadingBay } from '../simulation/logisticsYardLayout';

type BuildingKind = 'weaving' | 'rope' | 'bakery' | 'lime';

const STONE = new THREE.MeshStandardMaterial({ color: '#777367', roughness: 0.96 });
const DARK = new THREE.MeshStandardMaterial({ color: '#3e3328', roughness: 0.94 });
const GLASS = new THREE.MeshStandardMaterial({ color: '#9dad8a', emissive: '#314b2d', emissiveIntensity: 0.18, roughness: 0.42 });
const IRON = new THREE.MeshStandardMaterial({ color: '#343b36', metalness: 0.72, roughness: 0.55 });
const ropeCoilGeometry = new THREE.TorusGeometry(.24, .045, 8, 24);
const OVEN = new THREE.MeshStandardMaterial({ color: '#8b583b', roughness: 0.98 });
const FABRIC = new THREE.MeshStandardMaterial({ color: '#9b9b70', roughness: 0.98, side: THREE.DoubleSide });
const CAMERA_PROXY_MATERIAL = new THREE.MeshBasicMaterial({
  color: '#ffffff', transparent: true, opacity: 0, colorWrite: false, depthWrite: false,
  side: THREE.DoubleSide,
});
const MARKET_CANOPY_POSITION: [number, number, number] = [5.0, 0, -1.6];

function WorkshopBuilding({ position, kind, scale = 1, yaw = 0, playerPosition }: { position: [number, number, number]; kind: BuildingKind; scale?: number; yaw?: number; playerPosition: MutableRefObject<[number, number, number]> }) {
  const root = useRef<THREE.Group>(null);
  const roof = useMemo(() => {
    const material = thatchMaterial.clone();
    if (kind === 'bakery') material.color.set('#756044');
    if (kind === 'lime') material.color.set('#77796b');
    if (kind === 'rope') material.color.set('#8b744b');
    return material;
  }, [kind]);
  useEffect(() => () => roof.dispose(), [roof]);
  useFrame(() => {
    const group = root.current;
    if (!group) return;
    const player = playerPosition.current;
    group.visible = isWithinWorldLod(
      { x: position[0], z: position[2] },
      { x: player[0], z: player[2] },
      WORLD_LOD.cottageRadius,
    );
  });
  const title = ({ weaving: 'FILATURE & TISSAGE', rope: 'CORDIER', bakery: 'FOURNEE COMMUNE', lime: 'FOUR A CHAUX' } satisfies Record<BuildingKind, string>)[kind];
  return <group ref={root} position={[position[0], WORLD_SURFACE_Y, position[2]]} rotation={[0, yaw, 0]} scale={scale}>
    <group userData={{ cameraOccluder: true }}>
      {WORKSHOP_CAMERA_WALLS.map(wall => <mesh key={wall.id} position={wall.position} material={CAMERA_PROXY_MATERIAL} dispose={null}><boxGeometry args={wall.size} /></mesh>)}
    </group>
    {/* Stone footing and open-front timber-framed workshop. */}
    {/* Raised stone footings form a perimeter, not a blocking raised slab: the interior stays walkable at ground level. */}
    <mesh position={[0, .1, -2.65]} material={STONE} receiveShadow><boxGeometry args={[7.2, .2, .3]} /></mesh>
    <mesh position={[-3.45, .1, 0]} material={STONE} receiveShadow><boxGeometry args={[.3, .2, 5.6]} /></mesh>
    <mesh position={[3.45, .1, 0]} material={STONE} receiveShadow><boxGeometry args={[.3, .2, 5.6]} /></mesh>
    <mesh position={[-2.2, .1, 2.65]} material={STONE} receiveShadow><boxGeometry args={[2.8, .2, .3]} /></mesh>
    <mesh position={[2.2, .1, 2.65]} material={STONE} receiveShadow><boxGeometry args={[2.8, .2, .3]} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, .014, 0]}><planeGeometry args={[6.75, 5.2]} /><meshStandardMaterial color="#77715f" roughness={1} /></mesh>
    <mesh position={[0, 1.425, -2.65]} material={hempcreteMaterial} castShadow receiveShadow><boxGeometry args={[7, 2.45, .2]} /></mesh>
    <mesh position={[-3.4, 1.425, 0]} material={hempcreteMaterial} castShadow receiveShadow><boxGeometry args={[.2, 2.45, 5.2]} /></mesh>
    <mesh position={[3.4, 1.425, 0]} material={hempcreteMaterial} castShadow receiveShadow><boxGeometry args={[.2, 2.45, 5.2]} /></mesh>
    {[-3.35, -1.15, 1.15, 3.35].map(x => <mesh key={x} position={[x, 1.55, 2.62]} material={agedWoodMaterial} castShadow><boxGeometry args={[.16, 2.85, .16]} /></mesh>)}
    {[-3.35, 0, 3.35].map(x => <mesh key={x} position={[x, 2.93, 2.62]} material={agedWoodMaterial}><boxGeometry args={[.16, .16, .16]} /></mesh>)}
    <mesh position={[0, 2.97, 2.62]} material={agedWoodMaterial}><boxGeometry args={[6.9, .18, .18]} /></mesh>
    <mesh position={[-1.65, 3.38, 0]} rotation={[0, 0, .42]} material={roof} castShadow><boxGeometry args={[3.72, .24, 5.95]} /></mesh>
    <mesh position={[1.65, 3.38, 0]} rotation={[0, 0, -.42]} material={roof} castShadow><boxGeometry args={[3.72, .24, 5.95]} /></mesh>
    <mesh position={[0, 4.12, 0]} rotation={[Math.PI / 2, 0, 0]} material={DARK}><cylinderGeometry args={[.11, .11, 6, 8]} /></mesh>
    <mesh position={[0, .07, 3.05]} material={STONE}><boxGeometry args={[1.6, .14, .8]} /></mesh>
    <mesh position={[0, 2.42, 2.73]} material={DARK}><boxGeometry args={[2.8, .42, .08]} /></mesh>
    <mesh position={[0, 2.43, 2.79]}><planeGeometry args={[2.55, .28]} /><meshStandardMaterial color="#d2c49a" roughness={.96} /></mesh>
    {/* Tall windows admit daylight and make the empty interiors legible from outside. */}
    {[-2.35, 2.35].map(x => <group key={x} position={[x, 1.78, 2.68]}>
      <mesh material={DARK}><boxGeometry args={[.82, .92, .1]} /></mesh>
      <mesh position={[0, 0, .06]} material={GLASS}><boxGeometry args={[.62, .72, .025]} /></mesh>
      <mesh position={[0, 0, .08]} material={agedWoodMaterial}><boxGeometry args={[.055, .76, .07]} /></mesh>
      <mesh position={[0, 0, .08]} material={agedWoodMaterial}><boxGeometry args={[.7, .055, .07]} /></mesh>
    </group>)}
    {kind === 'bakery' && <group position={[2.45, 0, -1.5]}>
      <mesh position={[0, 1.35, 0]} material={STONE} castShadow><boxGeometry args={[1.05, 2.7, 1.1]} /></mesh>
      <mesh position={[0, .72, .57]} material={OVEN}><boxGeometry args={[.66, .72, .1]} /></mesh>
      <mesh position={[0, 2.9, 0]} material={OVEN}><boxGeometry args={[.75, .3, .75]} /></mesh>
    </group>}
    {kind === 'lime' && <group position={[-2.35, 0, -1.35]}>
      <mesh position={[0, .75, 0]} material={STONE} castShadow><cylinderGeometry args={[.85, 1.05, 1.5, 12]} /></mesh>
      <mesh position={[0, 1.55, 0]} material={OVEN}><torusGeometry args={[.66, .17, 8, 18]} /></mesh>
      <mesh position={[0, 1.6, 0]} material={IRON}><torusGeometry args={[.48, .07, 8, 18]} /></mesh>
      <mesh position={[0, 1.6, 0]}><cylinderGeometry args={[.46, .52, .12, 14]} /><meshBasicMaterial color="#ff9a4f" /></mesh>
    </group>}
    <mesh position={[0, 3.02, 2.82]}><boxGeometry args={[2.7, .48, .035]} /><meshStandardMaterial color={kind === 'bakery' ? '#87603d' : '#3f6245'} roughness={.92} /></mesh>
    <mesh position={[0, 3.02, 2.845]}><planeGeometry args={[2.45, .32]} /><meshStandardMaterial color="#e4d7b4" roughness={.98} /></mesh>
    <Html position={[0, 3.5, 3.0]} center distanceFactor={10} style={{ pointerEvents: 'none' }}>
      <div className="workshop-sign"><b>{title}</b><small>APPUIE SUR E · FABRIQUER</small></div>
    </Html>
    <group position={[0, .03, -3.1]}><mesh material={STONE}><boxGeometry args={[2.2, .12, .65]} /></mesh></group>
    {/* Interior workstations are visible through the open facade. */}
    {kind === 'weaving' && <Loom position={[0, .12, -.45]} />}
    {kind === 'rope' && <RopeRack position={[0, .12, -.5]} />}
    {kind === 'bakery' && <BakeryCounter position={[-.3, .12, -.7]} />}
    {kind === 'lime' && <KilnTools position={[.2, .12, -.7]} />}
  </group>;
}

function Loom({ position }: { position: [number, number, number] }) {
  return <group position={position}>
    <mesh position={[0, .92, 0]} material={agedWoodMaterial}><boxGeometry args={[2.4, .12, .14]} /></mesh>
    {[-1.1, 1.1].map(x => <mesh key={x} position={[x, .85, 0]} material={agedWoodMaterial}><boxGeometry args={[.12, 1.7, .14]} /></mesh>)}
    <mesh position={[0, .2, 0]} material={agedWoodMaterial}><boxGeometry args={[2.5, .15, .95]} /></mesh>
    <mesh position={[0, .72, .16]} material={FABRIC}><boxGeometry args={[1.72, .78, .025]} /></mesh>
    {Array.from({ length: 10 }, (_, index) => <mesh key={index} position={[-.78 + index * .17, .72, .19]} material={index % 2 ? FABRIC : OVEN}><boxGeometry args={[.018, .76, .012]} /></mesh>)}
    <mesh position={[0, .38, -.4]} material={DARK} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[.12, .12, .72, 10]} /></mesh>
  </group>;
}

function RopeRack({ position }: { position: [number, number, number] }) {
  return <group position={position}>
    <mesh position={[-.8, .8, 0]} material={agedWoodMaterial}><boxGeometry args={[.12, 1.5, .12]} /></mesh>
    <mesh position={[.8, .8, 0]} material={agedWoodMaterial}><boxGeometry args={[.12, 1.5, .12]} /></mesh>
    <mesh position={[0, 1.48, 0]} material={agedWoodMaterial}><boxGeometry args={[1.75, .12, .12]} /></mesh>
    {[-.52, 0, .52].map(x => <mesh key={x} position={[x, .72, .1]} geometry={ropeCoilGeometry} material={kindRopeMaterial} />)}
    <mesh position={[0, .12, -.35]} material={agedWoodMaterial}><boxGeometry args={[1.9, .15, .7]} /></mesh>
  </group>;
}

const kindRopeMaterial = new THREE.MeshStandardMaterial({ color: '#b59a68', roughness: 1 });

function BakeryCounter({ position }: { position: [number, number, number] }) {
  return <group position={position}>
    <mesh position={[0, .48, 0]} material={agedWoodMaterial}><boxGeometry args={[1.75, .9, .72]} /></mesh>
    {[-.5, 0, .5].map(x => <mesh key={x} position={[x, 1.02, .05]} material={OVEN}><sphereGeometry args={[.16, 12, 10]} /></mesh>)}
    <mesh position={[0, .98, -.28]} material={FABRIC}><boxGeometry args={[1.8, .08, .5]} /></mesh>
  </group>;
}

function KilnTools({ position }: { position: [number, number, number] }) {
  return <group position={position}>
    {[-.55, .55].map(x => <mesh key={x} position={[x, .55, 0]} material={STONE}><cylinderGeometry args={[.28, .34, 1.1, 10]} /></mesh>)}
    <mesh position={[0, 1.1, 0]} material={agedWoodMaterial}><boxGeometry args={[1.5, .12, .5]} /></mesh>
    <mesh position={[0, .16, .35]} material={OVEN}><boxGeometry args={[1.2, .3, .1]} /></mesh>
  </group>;
}


const MarketCanopy = memo(function MarketCanopy({ position, breadStock, textileStock, remedyStock }: {
  position: [number, number, number];
  breadStock: number;
  textileStock: number;
  remedyStock: number;
}) {
  // Presentation proxies only: counts come from authoritative market shelves.
  // This component owns its cloned materials and releases them on zone unmount.
  const materials = useMemo(() => ({
    wood: agedWoodMaterial.clone(),
    dark: DARK.clone(),
    iron: IRON.clone(),
    glass: GLASS.clone(),
    crateWood: CRATE_WOOD.clone(),
    awningGreen: new THREE.MeshStandardMaterial({ color: '#31583d', roughness: 0.96, side: THREE.DoubleSide }),
    awningCream: new THREE.MeshStandardMaterial({ color: '#d8c89f', roughness: 0.98, side: THREE.DoubleSide }),
    bread: new THREE.MeshStandardMaterial({ color: '#b77a3e', roughness: 0.98 }),
    textile: [
      new THREE.MeshStandardMaterial({ color: '#687d55', roughness: 0.98 }),
      new THREE.MeshStandardMaterial({ color: '#b6a17a', roughness: 0.98 }),
      new THREE.MeshStandardMaterial({ color: '#8b6350', roughness: 0.98 }),
    ],
    ceramic: new THREE.MeshStandardMaterial({ color: '#9a8b6b', roughness: 0.78 }),
    cork: new THREE.MeshStandardMaterial({ color: '#684b30', roughness: 0.94 }),
    displayWood: new THREE.MeshStandardMaterial({ color: '#8d6a43', roughness: 0.94 }),
  }), []);
  useEffect(() => () => {
    materials.wood.dispose(); materials.dark.dispose(); materials.iron.dispose();
    materials.glass.dispose(); materials.crateWood.dispose(); materials.awningGreen.dispose();
    materials.awningCream.dispose(); materials.bread.dispose(); materials.textile.forEach(material => material.dispose());
    materials.ceramic.dispose(); materials.cork.dispose(); materials.displayWood.dispose();
  }, [materials]);
  // Bounds are defensive: bad telemetry cannot create an unbounded mesh count.
  const breadCount = Math.min(4, Math.max(0, Number.isFinite(breadStock) ? Math.floor(breadStock) : 0));
  const textileCount = Math.min(3, Math.max(0, Number.isFinite(textileStock) ? Math.floor(textileStock) : 0));
  const remedyCount = Math.min(3, Math.max(0, Number.isFinite(remedyStock) ? Math.floor(remedyStock) : 0));
  const awningStripes = useMemo(() => Array.from({ length: 8 }, (_, index) => index), []);
  const breadSlots = useMemo(() => Array.from({ length: breadCount }, (_, index) => index), [breadCount]);
  const textileSlots = useMemo(() => Array.from({ length: textileCount }, (_, index) => index), [textileCount]);
  const remedySlots = useMemo(() => Array.from({ length: remedyCount }, (_, index) => index), [remedyCount]);
  return <group position={[position[0], WORLD_SURFACE_Y, position[2]]}>
    {/* Four stout posts and a layered striped awning give the market a clear landmark silhouette. */}
    {[-1.05, 1.05].flatMap(x => [-.52, .52].map(z => <mesh key={`post-${x}-${z}`} position={[x, 1.08, z]} material={materials.wood} castShadow><boxGeometry args={[.13, 2.16, .13]} /></mesh>))}
    <mesh position={[0, 2.18, 0]} material={materials.wood}><boxGeometry args={[2.45, .12, 1.42]} /></mesh>
    {awningStripes.map(index => {
      const x = -1.1 + index * 0.315;
      const side = x < 0 ? 1 : -1;
      return <mesh key={`awning-${index}`} position={[x, 2.36, 0]} rotation={[0, 0, side * .13]} material={index % 2 ? materials.awningCream : materials.awningGreen} castShadow>
        <boxGeometry args={[.315, .09, 1.6]} />
      </mesh>;
    })}
    {awningStripes.map(index => <mesh key={`valance-${index}`} position={[-1.1 + index * .315, 2.22, .77]} material={index % 2 ? materials.awningCream : materials.awningGreen}>
      <boxGeometry args={[.315, .22, .055]} />
    </mesh>)}
    {/* Brass-like brackets, hanging sign and a warm lantern detail. */}
    {[-.9, .9].map(x => <mesh key={`bracket-${x}`} position={[x, 1.92, .62]} rotation={[0, 0, x < 0 ? -.28 : .28]} material={materials.iron}><boxGeometry args={[.055, .68, .055]} /></mesh>)}
    <mesh position={[0, 1.72, .66]} material={materials.displayWood} castShadow><boxGeometry args={[1.62, .42, .12]} /></mesh>
    <mesh position={[0, 1.72, .73]} material={materials.dark}><boxGeometry args={[1.43, .28, .025]} /></mesh>
    <Html position={[0, 1.74, .79]} center distanceFactor={9} style={{ pointerEvents: 'none' }}>
      <div className="market-sign"><b>LE COMPTOIR DE BASSE-RIVE</b><small>PRODUITS DU VILLAGE · SECONDE MAIN</small></div>
    </Html>
    {/* Counter and lower storage: all visual props remain inside the existing stall collision footprint. */}
    <mesh position={[0, .62, 0]} material={materials.wood} castShadow><boxGeometry args={[2.0, .16, .92]} /></mesh>
    <mesh position={[0, .73, -.02]} material={materials.displayWood}><boxGeometry args={[1.86, .07, .82]} /></mesh>
    {[-.74, .74].map(x => <mesh key={`crate-${x}`} position={[x, .34, -.12]} material={materials.crateWood}><boxGeometry args={[.44, .48, .62]} /></mesh>)}
    {/* Bread display: each proxy corresponds to an item physically present on the shelf. */}
    <group position={[-.58, .83, .06]}>
      <mesh position={[0, -.04, 0]} material={materials.displayWood}><boxGeometry args={[.62, .08, .48]} /></mesh>
      {breadSlots.map(index => <group key={`bread-${index}`} position={[-.2 + (index % 2) * .4, .1 + Math.floor(index / 2) * .03, -.12 + Math.floor(index / 2) * .24]} rotation={[0, index * .22, 0]}>
        <mesh scale={[1, .62, 1.12]} material={materials.bread} castShadow><sphereGeometry args={[.16, 12, 9]} /></mesh>
        <mesh position={[0, .068, 0]} rotation={[0, 0, .04]} material={materials.awningCream}><boxGeometry args={[.12, .012, .026]} /></mesh>
      </group>)}
    </group>
    {/* Bolts of cloth and folded garments visibly shrink when the shelf sells out. */}
    <group position={[.08, .86, .06]}>
      <mesh position={[0, -.07, 0]} material={materials.displayWood}><boxGeometry args={[.52, .07, .48]} /></mesh>
      {textileSlots.map(index => <group key={`textile-${index}`} position={[-.16 + index * .16, .12, 0]} rotation={[Math.PI / 2, 0, index * .12]}>
        <mesh material={materials.textile[index % materials.textile.length]} castShadow><cylinderGeometry args={[.105, .105, .32, 12]} /></mesh>
        <mesh position={[0, .17, 0]} material={materials.awningCream}><cylinderGeometry args={[.036, .036, .012, 10]} /></mesh>
      </group>)}
    </group>
    {/* Herbal goods are shown as counted jars, not decorative unlimited stock. */}
    <group position={[.7, .84, .06]}>
      <mesh position={[0, -.05, 0]} material={materials.displayWood}><boxGeometry args={[.46, .07, .48]} /></mesh>
      {remedySlots.map(index => <group key={`remedy-${index}`} position={[-.14 + index * .14, .12, 0]}>
        <mesh material={materials.ceramic} castShadow><cylinderGeometry args={[.075, .09, .22, 10]} /></mesh>
        <mesh position={[0, .13, 0]} material={materials.cork}><cylinderGeometry args={[.038, .038, .045, 8]} /></mesh>
      </group>)}
    </group>
    {/* Small category plaques show live shelf counts; they remain readable when a category is empty. */}
    <Html position={[-.58, .52, .52]} center distanceFactor={11} style={{ pointerEvents: 'none' }}>
      <span className="market-item-tag">PAIN · {breadStock}</span>
    </Html>
    <Html position={[.08, .52, .52]} center distanceFactor={11} style={{ pointerEvents: 'none' }}>
      <span className="market-item-tag">TEXTILE · {textileStock}</span>
    </Html>
    <Html position={[.7, .52, .52]} center distanceFactor={11} style={{ pointerEvents: 'none' }}>
      <span className="market-item-tag">SOINS · {remedyStock}</span>
    </Html>
    {/* A small lantern illuminates the seller's counter without adding another point light. */}
    <mesh position={[0, 1.34, -.61]} material={materials.dark}><boxGeometry args={[.2, .28, .2]} /></mesh>
    <mesh position={[0, 1.34, -.61]} material={materials.glass}><boxGeometry args={[.13, .2, .13]} /></mesh>
  </group>;
});

function VillageWell({ position }: { position: [number, number, number] }) {
  return <group position={[position[0], WORLD_SURFACE_Y, position[2]]}>
    <mesh position={[0, .42, 0]} material={STONE} castShadow receiveShadow><cylinderGeometry args={[.72, .82, .82, 16, 1, true]} /></mesh>
    <mesh position={[0, .16, 0]} material={DARK}><cylinderGeometry args={[.63, .63, .08, 16]} /></mesh>
    <mesh position={[0, .82, 0]} material={STONE}><torusGeometry args={[.72, .09, 8, 24]} /></mesh>
    {[-.62, .62].map(x => <mesh key={x} position={[x, 1.46, 0]} material={agedWoodMaterial} castShadow><boxGeometry args={[.13, 1.22, .13]} /></mesh>)}
    <mesh position={[0, 2.08, 0]} material={agedWoodMaterial}><boxGeometry args={[1.48, .13, .16]} /></mesh>
    <mesh position={[0, 1.82, 0]} material={DARK}><cylinderGeometry args={[.055, .055, .43, 8]} /></mesh>
    <mesh position={[0, 1.58, .08]} material={agedWoodMaterial} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[.08, .08, .2, 8]} /></mesh>
    <mesh position={[0, 1.23, .42]} material={agedWoodMaterial}><cylinderGeometry args={[.018, .018, .85, 6]} /></mesh>
    <mesh position={[0, .87, .42]} material={DARK}><boxGeometry args={[.28, .12, .18]} /></mesh>
  </group>;
}

function HempBales({ position }: { position: [number, number, number] }) {
  return <group position={[position[0], WORLD_SURFACE_Y, position[2]]}>
    {[-.48, .48].map((x, index) => <group key={x} position={[x, .3 + (index ? .12 : 0), 0]} rotation={[0, 0, index ? .05 : -.04]}>
      <mesh material={FABRIC} castShadow><boxGeometry args={[.9, .58, .72]} /></mesh>
      {[-.19, .19].map(y => <mesh key={y} position={[0, y, .37]} material={agedWoodMaterial}><boxGeometry args={[.84, .035, .025]} /></mesh>)}
    </group>)}
  </group>;
}

function StreetLamp({ position }: { position: [number, number, number] }) {
  const glow = useRef<THREE.PointLight>(null);
  useFrame(({ clock }) => { if (glow.current) glow.current.intensity = 2.8 + Math.sin(clock.elapsedTime * 2.1 + position[0]) * .22; });
  return <group position={[position[0], WORLD_SURFACE_Y, position[2]]}>
    <mesh position={[0, 1.7, 0]} material={agedWoodMaterial} castShadow><cylinderGeometry args={[.09, .12, 3.4, 8]} /></mesh>
    <mesh position={[0, 3.35, 0]} material={DARK}><boxGeometry args={[.62, .72, .62]} /></mesh>
    <mesh position={[0, 3.35, 0]} material={GLASS}><boxGeometry args={[.48, .58, .48]} /></mesh>
    <pointLight ref={glow} position={[0, 3.3, 0]} color="#ffcf80" intensity={3} distance={9} />
  </group>;
}

function YardFence({ position, rotation = 0 }: { position: [number, number, number]; rotation?: number }) {
  return <group position={[position[0], WORLD_SURFACE_Y, position[2]]} rotation={[0, rotation, 0]}>
    {[-2, 0, 2].map(x => <mesh key={x} position={[x, .55, 0]} material={agedWoodMaterial}><boxGeometry args={[.13, 1.1, .13]} /></mesh>)}
    {[.32, .78].map(y => <mesh key={y} position={[0, y, 0]} material={agedWoodMaterial}><boxGeometry args={[4.2, .1, .1]} /></mesh>)}
  </group>;
}


const LOADING_PAD = new THREE.MeshStandardMaterial({ color: '#777568', roughness: 0.98 });
const CRATE_WOOD = new THREE.MeshStandardMaterial({ color: '#765b3d', roughness: 0.96 });
const LOADING_BAYS = createWorkshopLoadingBays();

/** Visible cargo staging pad; props are presentation only and never alter inventory. */
function WorkshopLoadingBayProp({ bay, playerPosition }: { bay: WorkshopLoadingBay; playerPosition: MutableRefObject<[number, number, number]> }) {
  const root = useRef<THREE.Group>(null);
  useFrame(() => {
    const group = root.current;
    if (!group) return;
    const player = playerPosition.current;
    group.visible = isWithinWorldLod(
      { x: bay.position[0], z: bay.position[1] },
      { x: player[0], z: player[2] },
      WORLD_LOD.cottageRadius,
    );
  });
  return <group ref={root} position={[bay.position[0], WORLD_SURFACE_Y + 0.035, bay.position[1]]} rotation={[0, bay.yaw, 0]}>
    <mesh receiveShadow position={[0, 0.025, 0]} material={LOADING_PAD}><boxGeometry args={[1.8, 0.07, 1.4]} /></mesh>
    <mesh castShadow position={[-0.42, 0.29, -0.08]} material={CRATE_WOOD}><boxGeometry args={[0.52, 0.48, 0.48]} /></mesh>
    <mesh castShadow position={[0.38, 0.21, 0.18]} material={agedWoodMaterial}><boxGeometry args={[0.58, 0.32, 0.46]} /></mesh>
    <mesh castShadow position={[0.38, 0.39, 0.18]} material={CRATE_WOOD}><boxGeometry args={[0.6, 0.05, 0.48]} /></mesh>
    <mesh castShadow position={[-0.42, 0.54, -0.08]} material={agedWoodMaterial}><boxGeometry args={[0.56, 0.05, 0.5]} /></mesh>
    <mesh castShadow position={[0.02, 0.1, -0.45]} material={agedWoodMaterial}><boxGeometry args={[0.72, 0.08, 0.22]} /></mesh>
  </group>;
}

const WORKSHOP_KIND_BY_ID: Readonly<Record<string, BuildingKind>> = {
  'br-weaving-workshop': 'weaving',
  'br-rope-workshop': 'rope',
  'br-bakery-workshop': 'bakery',
  'br-lime-workshop': 'lime',
};

function rotateLocalPoint(origin: [number, number], local: [number, number], yaw: number): [number, number] {
  const c = Math.cos(yaw); const s = Math.sin(yaw);
  return [origin[0] + c * local[0] + s * local[1], origin[1] - s * local[0] + c * local[1]];
}

export function BasseRiveQuarter({ playerPosition }: { playerPosition: MutableRefObject<[number, number, number]> }) {
  const homes = VILLAGE_BUILDINGS.filter(building => building.kind === 'home' && building.village === 'basse_rive');
  const marketBreadStock = useGameStore(state => state.economy.community.settlements.basse_rive.marketStock?.pain ?? 0);
  const marketTextileStock = useGameStore(state => {
    const shelf = state.economy.community.settlements.basse_rive.marketStock;
    return (shelf?.toile ?? 0) + (shelf?.fil ?? 0) + (shelf?.vetement ?? 0) + (shelf?.vetement_occasion ?? 0);
  });
  const marketRemedyStock = useGameStore(state => {
    const shelf = state.economy.community.settlements.basse_rive.marketStock;
    return (shelf?.savon ?? 0) + (shelf?.baume ?? 0);
  });
  const workshops = BASSE_RIVE_WORKSHOPS.map(building => ({ ...building, scale: building.id === 'br-weaving-workshop' ? 1.04 : building.id === 'br-rope-workshop' ? .96 : building.id === 'br-bakery-workshop' ? .88 : .92 }));
  const householdProps = homes.map((building, index) => ({ building, variant: index === 0 || index === 2 ? 'artisan' as const : 'farm' as const }));
  return <>
    <group>
      {/* Homes now share the same frontage plan as roads, door paths and NPC home addresses. */}
      {householdProps.map(({ building, variant }, index) => <HempHouse
        key={building.id}
        position={[building.position[0], 0, building.position[1]]}
        scale={building.scale}
        yaw={building.yaw}
        roofColor={['#756b4b', '#817657', '#6e7652', '#8a7754', '#6c7253'][index]}
        warm={index === 0 || index === 2}
        variant={variant}
        playerPosition={playerPosition}
      />)}
      {/* Artisan buildings are aligned to their actual cart-loading spurs, not a fixed global north. */}
      {workshops.map(building => <WorkshopBuilding
        key={building.id}
        position={[building.position[0], 0, building.position[1]]}
        kind={WORKSHOP_KIND_BY_ID[building.id]}
        scale={building.scale}
        yaw={building.yaw}
        playerPosition={playerPosition}
      />)}
      {LOADING_BAYS.map(bay => <WorkshopLoadingBayProp key={bay.id} bay={bay} playerPosition={playerPosition} />)}
      <StreetLamp position={[-7, 0, -1]} />
      <StreetLamp position={[7, 0, -1]} />
      <StreetLamp position={[-7, 0, 9]} />
      <StreetLamp position={[7, 0, 9]} />
      <YardFence position={[-20, 0, 3]} rotation={Math.PI / 2} />
      <YardFence position={[20, 0, 3]} rotation={Math.PI / 2} />
      <MarketCanopy position={MARKET_CANOPY_POSITION} breadStock={marketBreadStock} textileStock={marketTextileStock} remedyStock={marketRemedyStock} />
      <VillageWell position={[5.0, 0, 4.1]} />
      <HempBales position={[10.2, 0, 3.2]} />
      {[-19, -17.8, -16.6].map((x, index) => <group key={x} position={[x, WORLD_SURFACE_Y, 12 + index * .18]}>
        <mesh position={[0, .18, 0]} material={FABRIC}><boxGeometry args={[.8, .36, 1.1]} /></mesh>
        <mesh position={[0, .42, 0]} material={agedWoodMaterial}><boxGeometry args={[.82, .07, 1.12]} /></mesh>
      </group>)}
      {[-18, -16].map(x => <mesh key={x} position={[x, WORLD_SURFACE_Y + .2, -9]} rotation={[0, 0, .08]} material={agedWoodMaterial}><boxGeometry args={[2.6, .24, .24]} /></mesh>)}
    </group>
    <RigidBody type="fixed" colliders={false}>
      {/* Workshops: transform their local wall boxes into oriented world-space cuboids. */}
      {workshops.map(building => <group key={`collider-${building.id}`}>
        {workshopWallColliders([0, WORLD_SURFACE_Y, 0], building.scale, WORLD_SURFACE_Y).map(wall => {
          const [x, z] = rotateLocalPoint([building.position[0], building.position[1]], [wall.position[0], wall.position[2]], building.yaw);
          return <CuboidCollider key={wall.id} args={wall.halfExtents} position={[x, wall.position[1], z]} rotation={[0, building.yaw, 0]} />;
        })}
      </group>)}
      {/* Cottage collision shells rotate with their visible doors and GLB geometry. */}
      {homes.map(building => <group key={`house-collider-${building.id}`}>
        {cottageWallColliders([0, 0, 0], building.scale, WORLD_SURFACE_Y).map(wall => {
          const [x, z] = rotateLocalPoint([building.position[0], building.position[1]], [wall.position[0], wall.position[2]], building.yaw);
          return <CuboidCollider key={wall.id} args={wall.halfExtents} position={[x, wall.position[1], z]} rotation={[0, building.yaw, 0]} />;
        })}
      </group>)}
      <CuboidCollider args={[.78, .46, .78]} position={[5.0, WORLD_SURFACE_Y + .46, 4.1]} />
      <CuboidCollider args={[1.02, .38, .48]} position={[5.0, WORLD_SURFACE_Y + .38, -1.6]} />
      {[-1.05, 1.05].flatMap(x => [-.52, .52].map(z => <CuboidCollider key={x + z} args={[.07, 1.08, .07]} position={[5.0 + x, WORLD_SURFACE_Y + 1.08, -1.6 + z]} />))}
    </RigidBody>
  </>;
}
