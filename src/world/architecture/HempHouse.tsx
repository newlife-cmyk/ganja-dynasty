import { Component, Suspense, useEffect, useMemo, useRef, type MutableRefObject, type ReactNode, type ErrorInfo } from 'react';
import { Clone, useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { WORLD_SURFACE_Y } from '../../systems/assets/scaleContract';
import { agedWoodMaterial, hempcreteMaterial, stoneMaterial, thatchMaterial, villageGlassMaterial } from '../../systems/assets/proceduralMaterials';
import { isPlayerInsideHouse } from './houseCutaway';
import { cottageWallColliders } from './houseGeometry';
import { isWithinWorldLod, WORLD_LOD } from '../../systems/diagnostics/worldLod';
import { logDiagnostic, logException } from '../../systems/diagnostics/gameDiagnostics';
import { FarmBarn, FarmBarnFallback } from './FarmBarn';

const COTTAGE_MODEL = '/models/hemp-village-cottage.glb';
const CAMERA_PROXY_WALLS = cottageWallColliders([0, 0, 0], 1, 0);
const CAMERA_PROXY_MATERIAL = new THREE.MeshBasicMaterial({
  color: '#ffffff', transparent: true, opacity: 0, colorWrite: false, depthWrite: false,
  side: THREE.DoubleSide,
});
const auditedCottageScenes = new WeakSet<THREE.Object3D>();

type HempHouseProps = {
  position: [number, number, number];
  scale?: number;
  yaw?: number;
  roofColor?: string;
  warm?: boolean;
  variant?: 'farm' | 'artisan' | 'builder';
  playerPosition?: MutableRefObject<[number, number, number]>;
};

/**
 * Textured GLB cottage shared by all settlements. When Bud enters the footprint,
 * the roof becomes translucent and is excluded from camera obstruction so the
 * furnished interior remains readable in third-person view.
 */
function LoadedHempHouse({ position, scale = 1, yaw = 0, roofColor = '#77704d', playerPosition }: HempHouseProps) {
  const { scene } = useGLTF(COTTAGE_MODEL);
  const root = useRef<THREE.Group>(null);
  const roofMaterial = useRef<THREE.MeshStandardMaterial>(null);
  const roofMesh = useRef<THREE.Mesh>(null);
  const cutawayActive = useRef(false);

  useEffect(() => {
    if (auditedCottageScenes.has(scene)) return;
    auditedCottageScenes.add(scene);
    const materials = new Map<string, { meshes: number; hasBaseColorMap: boolean; colorSpace: string }>();
    const missing: Array<{ mesh: string; material: string }> = [];
    scene.traverse(object => {
      if (!(object instanceof THREE.Mesh)) return;
      const list = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of list) {
        const name = material.name || 'unnamed-material';
        const previous = materials.get(name) ?? { meshes: 0, hasBaseColorMap: Boolean((material as THREE.MeshStandardMaterial).map), colorSpace: String((material as THREE.MeshStandardMaterial).map?.colorSpace ?? 'none') };
        previous.meshes += 1;
        materials.set(name, previous);
        if (material instanceof THREE.MeshStandardMaterial && !material.map) missing.push({ mesh: object.name || object.uuid, material: name });
      }
    });
    logDiagnostic(missing.length ? 'warn' : 'info', 'assets', missing.length ? 'gltf.materials.missing_textures' : 'gltf.materials.verified', 'Audit des matériaux du bâtiment partagé.', {
      model: COTTAGE_MODEL,
      materials: Array.from(materials.entries()).map(([name, value]) => ({ name, ...value })),
      missingBaseColorMaps: missing,
      expectedEmbeddedImageCount: 24,
    });
  }, [scene]);

  useFrame(() => {
    const group = root.current;
    if (!group) return;
    const viewer = playerPosition?.current;
    const near = !viewer || isWithinWorldLod({ x: position[0], z: position[2] }, { x: viewer[0], z: viewer[2] }, WORLD_LOD.cottageRadius);
    group.visible = near;
    const material = roofMaterial.current;
    if (!near || !material || !viewer) return;
    const inside = isPlayerInsideHouse(viewer, position, scale, WORLD_SURFACE_Y);

    if (inside !== cutawayActive.current) {
      cutawayActive.current = inside;
      material.transparent = inside;
      material.depthWrite = !inside;
      material.needsUpdate = true;
      if (roofMesh.current) roofMesh.current.userData.ignoreCameraCollision = inside;
    }
    material.opacity = inside ? 0.13 : 1;
  });

  return <group ref={root} position={[position[0], position[1] + WORLD_SURFACE_Y, position[2]]} rotation={[0, yaw, 0]} scale={scale}>
    {/* Low-cost invisible raycast proxies match the physical wall footprint.
        Raycasting every GLB submesh made dense village scenes needlessly expensive. */}
    <group userData={{ cameraOccluder: true }}>
      {CAMERA_PROXY_WALLS.map(wall => <mesh key={wall.id} position={wall.position} material={CAMERA_PROXY_MATERIAL} dispose={null}>
        <boxGeometry args={wall.halfExtents.map(value => value * 2) as [number, number, number]} />
      </mesh>)}
    </group>
    <Clone object={scene} castShadow receiveShadow inject={object => {
      if (!(object instanceof THREE.Mesh)) return null;
      const source = Array.isArray(object.material) ? object.material[0] : object.material;
      if (source.name !== 'thatched_roof') return null;
      roofMesh.current = object;
      const pbr = source as THREE.MeshStandardMaterial;
      return <meshStandardMaterial
        ref={roofMaterial}
        map={pbr.map}
        normalMap={pbr.normalMap}
        normalScale={pbr.normalScale}
        roughnessMap={pbr.roughnessMap}
        metalnessMap={pbr.metalnessMap}
        aoMap={pbr.aoMap}
        emissiveMap={pbr.emissiveMap}
        alphaMap={pbr.alphaMap}
        color={roofColor}
        emissive={pbr.emissive}
        emissiveIntensity={pbr.emissiveIntensity}
        roughness={pbr.roughness}
        metalness={pbr.metalness}
        side={pbr.side}
        alphaTest={pbr.alphaTest}
        transparent={pbr.transparent}
        depthWrite={pbr.depthWrite}
      />;
    }} />
  </group>;
}




/** Lightweight textured cottage while the detailed GLB is loading or if it fails. */
function ProceduralCottageFallback({ position, scale = 1, yaw = 0, roofColor = '#77704d' }: HempHouseProps) {
  const materials = useMemo(() => {
    const roof = thatchMaterial.clone();
    roof.color.set(roofColor);
    return {
      stone: stoneMaterial.clone(),
      plaster: hempcreteMaterial.clone(),
      wood: agedWoodMaterial.clone(),
      glass: villageGlassMaterial.clone(),
      roof,
    };
  }, [roofColor]);

  return <group position={[position[0], position[1] + WORLD_SURFACE_Y, position[2]]} rotation={[0, yaw, 0]} scale={scale}>
    <mesh position={[0, 0.11, 0]} material={materials.stone} castShadow receiveShadow>
      <boxGeometry args={[4.9, 0.22, 4.55]} />
    </mesh>
    <mesh position={[0, 1.48, -2.18]} material={materials.plaster} castShadow receiveShadow>
      <boxGeometry args={[4.72, 2.5, 0.18]} />
    </mesh>
    <mesh position={[-2.35, 1.48, 0]} material={materials.plaster} castShadow receiveShadow>
      <boxGeometry args={[0.18, 2.5, 4.55]} />
    </mesh>
    <mesh position={[2.35, 1.48, 0]} material={materials.plaster} castShadow receiveShadow>
      <boxGeometry args={[0.18, 2.5, 4.55]} />
    </mesh>
    <mesh position={[-1.62, 1.48, 2.18]} material={materials.plaster} castShadow receiveShadow>
      <boxGeometry args={[1.46, 2.5, 0.18]} />
    </mesh>
    <mesh position={[1.62, 1.48, 2.18]} material={materials.plaster} castShadow receiveShadow>
      <boxGeometry args={[1.46, 2.5, 0.18]} />
    </mesh>
    <mesh position={[0, 1.08, 2.24]} material={materials.wood} castShadow>
      <boxGeometry args={[1.12, 2.06, 0.09]} />
    </mesh>
    <mesh position={[-1.05, 1.72, 2.29]} material={materials.glass}>
      <boxGeometry args={[0.52, 0.62, 0.035]} />
    </mesh>
    <mesh position={[1.05, 1.72, 2.29]} material={materials.glass}>
      <boxGeometry args={[0.52, 0.62, 0.035]} />
    </mesh>
    <mesh position={[-1.25, 3.12, 0]} rotation={[0, 0, 0.48]} material={materials.roof} castShadow receiveShadow>
      <boxGeometry args={[3.2, 0.2, 5.05]} />
    </mesh>
    <mesh position={[1.25, 3.12, 0]} rotation={[0, 0, -0.48]} material={materials.roof} castShadow receiveShadow>
      <boxGeometry args={[3.2, 0.2, 5.05]} />
    </mesh>
    <mesh position={[0, 3.83, 0]} rotation={[Math.PI / 2, 0, 0]} material={materials.wood}>
      <cylinderGeometry args={[0.09, 0.09, 5.1, 8]} />
    </mesh>
    <mesh position={[1.68, 3.2, -1.25]} material={materials.stone}>
      <boxGeometry args={[0.38, 0.92, 0.4]} />
    </mesh>
    <mesh position={[0, 0.56, -0.35]} material={materials.wood}>
      <boxGeometry args={[1.25, 0.12, 0.68]} />
    </mesh>
  </group>;
}

class CottageAssetBoundary extends Component<{ children: ReactNode; fallback: ReactNode; asset: string }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[GANJA DYNASTY] Asset architectural indisponible, utilisation du modèle de secours.', error);
    logException(error, 'assets', 'asset.boundary.failed', { asset: this.props.asset, fallbackShown: true, componentStack: info.componentStack });
  }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

/**
 * A house never blocks the entire game while its GLB is loading. Each instance
 * has its own Suspense and error boundary, with a matching walkable placeholder.
 */
export function HempHouse(props: HempHouseProps) {
  if (props.variant === 'farm') {
    const fallback = <FarmBarnFallback position={props.position} scale={props.scale} yaw={props.yaw} />;
    return <CottageAssetBoundary asset="farm-barn-pbr" fallback={fallback}>
      <Suspense fallback={fallback}>
        <FarmBarn position={props.position} scale={props.scale} yaw={props.yaw} playerPosition={props.playerPosition} />
      </Suspense>
    </CottageAssetBoundary>;
  }
  const fallback = <ProceduralCottageFallback {...props} />;
  return <CottageAssetBoundary asset={COTTAGE_MODEL} fallback={fallback}>
    <Suspense fallback={fallback}>
      <LoadedHempHouse {...props} />
    </Suspense>
  </CottageAssetBoundary>;
}
