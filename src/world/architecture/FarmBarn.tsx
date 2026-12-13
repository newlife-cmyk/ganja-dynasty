import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useTexture } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { agedWoodMaterial, stoneMaterial, thatchMaterial } from '../../systems/assets/proceduralMaterials';
import { WORLD_SURFACE_Y } from '../../systems/assets/scaleContract';
import { COTTAGE_GEOMETRY } from './houseGeometry';
import { isWithinWorldLod, WORLD_LOD } from '../../systems/diagnostics/worldLod';
import { logDiagnostic } from '../../systems/diagnostics/gameDiagnostics';
import { BARN_TEXTURE_ASSETS } from '../../systems/assets/worldAssetManifest';

const BARN_HALF_WIDTH = COTTAGE_GEOMETRY.halfWidth;
const BARN_HALF_DEPTH = COTTAGE_GEOMETRY.halfDepth;
const BARN_WALL_HEIGHT = COTTAGE_GEOMETRY.wallCenterHeight * 2;
const BARN_FRONT_Z = BARN_HALF_DEPTH;
const BARN_SIDE_X = BARN_HALF_WIDTH;

const barnFrontGableShape = new THREE.Shape();
barnFrontGableShape.moveTo(-BARN_HALF_WIDTH, 0);
barnFrontGableShape.lineTo(BARN_HALF_WIDTH, 0);
barnFrontGableShape.lineTo(0, 1.22);
barnFrontGableShape.closePath();
const BARN_GABLE_GEOMETRY = new THREE.ShapeGeometry(barnFrontGableShape);

function makePbrMaterial(color: THREE.Texture, normal: THREE.Texture, roughness: THREE.Texture, repeatX: number, repeatY: number) {
  const maps = [color.clone(), normal.clone(), roughness.clone()];
  maps.forEach((texture, index) => {
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeatX, repeatY);
    texture.colorSpace = index === 0 ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
  });
  const material = new THREE.MeshStandardMaterial({
    map: maps[0], normalMap: maps[1], roughnessMap: maps[2], roughness: 0.94, metalness: 0,
  });
  return { material, maps };
}

type BarnMaterialSet = ReturnType<typeof makePbrMaterial>;
type BarnMaterials = { wood: BarnMaterialSet; roof: BarnMaterialSet; stone: BarnMaterialSet; dark: BarnMaterialSet };
// All farm houses use one shared PBR material set. Cloning the 12 maps once per
// building multiplied VRAM use by the number of farms; this cache keeps one set
// for the lifetime of the WebGL renderer.
const sharedBarnMaterials = new WeakMap<THREE.Texture, BarnMaterials>();
function getSharedBarnMaterials(textures: [THREE.Texture, THREE.Texture, THREE.Texture, THREE.Texture, THREE.Texture, THREE.Texture, THREE.Texture, THREE.Texture, THREE.Texture, THREE.Texture, THREE.Texture, THREE.Texture]): BarnMaterials {
  const [woodColor, woodNormal, woodRoughness, roofColor, roofNormal, roofRoughness, stoneColor, stoneNormal, stoneRoughness, darkColor, darkNormal, darkRoughness] = textures;
  const cached = sharedBarnMaterials.get(woodColor);
  if (cached) return cached;
  const result = {
    wood: makePbrMaterial(woodColor, woodNormal, woodRoughness, 2.0, 1.2),
    roof: makePbrMaterial(roofColor, roofNormal, roofRoughness, 2.0, 1.5),
    stone: makePbrMaterial(stoneColor, stoneNormal, stoneRoughness, 1.1, 1.1),
    dark: makePbrMaterial(darkColor, darkNormal, darkRoughness, 1.2, 1.2),
  };
  sharedBarnMaterials.set(woodColor, result);
  return result;
}

/**
 * Real farm/barn visual for the farm plot. The previous farm variant silently
 * reused the generic cottage GLB, so players saw the wrong silhouette. This
 * compact barn uses bundled wood/thatch/stone PBR maps. Its wall planes are
 * aligned to COTTAGE_GEOMETRY, so existing resident routing and colliders stay
 * accurate while the roof receives a small visual overhang.
 */
export function FarmBarn({
  position, scale = 1, yaw = 0, playerPosition,
}: {
  position: [number, number, number];
  scale?: number;
  yaw?: number;
  playerPosition?: MutableRefObject<[number, number, number]>;
}) {
  const [woodColor, woodNormal, woodRoughness, roofColor, roofNormal, roofRoughness, stoneColor, stoneNormal, stoneRoughness, darkColor, darkNormal, darkRoughness] = useTexture([...BARN_TEXTURE_ASSETS]) as [THREE.Texture, THREE.Texture, THREE.Texture, THREE.Texture, THREE.Texture, THREE.Texture, THREE.Texture, THREE.Texture, THREE.Texture, THREE.Texture, THREE.Texture, THREE.Texture];
  const root = useRef<THREE.Group>(null);
  const materials = useMemo(() => getSharedBarnMaterials([
    woodColor, woodNormal, woodRoughness, roofColor, roofNormal, roofRoughness,
    stoneColor, stoneNormal, stoneRoughness, darkColor, darkNormal, darkRoughness,
  ]), [woodColor, woodNormal, woodRoughness, roofColor, roofNormal, roofRoughness, stoneColor, stoneNormal, stoneRoughness, darkColor, darkNormal, darkRoughness]);

  useEffect(() => {
    logDiagnostic('info', 'assets', 'barn.pbr.ready', 'Les textures PBR partagées de la grange sont chargées.', {
      colorMaps: ['weathered-wood.png', 'thatch.png', 'stone.png', 'dark-wood.png'],
      normalMaps: 4,
      roughnessMaps: 4,
      sharedMaterialSet: true,
      position,
    });
  }, [materials, position[0], position[1], position[2]]);

  useFrame(() => {
    const viewer = playerPosition?.current;
    if (!root.current || !viewer) return;
    root.current.visible = isWithinWorldLod(
      { x: position[0], z: position[2] },
      { x: viewer[0], z: viewer[2] },
      WORLD_LOD.cottageRadius,
    );
  });

  const wall = materials.wood.material;
  const roof = materials.roof.material;
  const stone = materials.stone.material;
  const dark = materials.dark.material;

  return <group ref={root} position={[position[0], position[1] + WORLD_SURFACE_Y, position[2]]} rotation={[0, yaw, 0]} scale={scale} userData={{ buildingType: 'farm-barn', textured: true }}>
    {/* Foundation and timber walls match the existing 4.8 x 4.44 m collision footprint. */}
    <mesh position={[0, 0.2, 0]} material={stone} receiveShadow castShadow><boxGeometry args={[BARN_HALF_WIDTH * 2, 0.4, BARN_HALF_DEPTH * 2]} /></mesh>
    <mesh position={[0, BARN_WALL_HEIGHT / 2, -BARN_FRONT_Z]} material={wall} castShadow receiveShadow><boxGeometry args={[BARN_HALF_WIDTH * 2 - 0.18, BARN_WALL_HEIGHT, 0.18]} /></mesh>
    <mesh position={[-BARN_SIDE_X, BARN_WALL_HEIGHT / 2, 0]} material={wall} castShadow receiveShadow><boxGeometry args={[0.18, BARN_WALL_HEIGHT, BARN_HALF_DEPTH * 2 - 0.18]} /></mesh>
    <mesh position={[BARN_SIDE_X, BARN_WALL_HEIGHT / 2, 0]} material={wall} castShadow receiveShadow><boxGeometry args={[0.18, BARN_WALL_HEIGHT, BARN_HALF_DEPTH * 2 - 0.18]} /></mesh>
    {/* Front wall segments leave the exact 1.20 m doorway used by the colliders. */}
    {[-1, 1].map(side => <mesh key={side} position={[side * COTTAGE_GEOMETRY.frontSegmentCenterX, BARN_WALL_HEIGHT / 2, BARN_FRONT_Z]} material={wall} castShadow receiveShadow>
      <boxGeometry args={[COTTAGE_GEOMETRY.frontSegmentHalfWidth * 2, BARN_WALL_HEIGHT, 0.18]} />
    </mesh>)}

    {/* Gables and roof overhang remain outside the player collision volume. */}
    <mesh geometry={BARN_GABLE_GEOMETRY} material={wall} position={[0, BARN_WALL_HEIGHT, BARN_FRONT_Z + 0.09]} castShadow receiveShadow />
    <mesh geometry={BARN_GABLE_GEOMETRY} material={wall} position={[0, BARN_WALL_HEIGHT, -BARN_FRONT_Z - 0.09]} rotation={[0, Math.PI, 0]} castShadow receiveShadow />
    <mesh position={[-1.19, 3.46, 0]} rotation={[0, 0, 0.47]} material={roof} castShadow receiveShadow><boxGeometry args={[2.78, 0.2, 4.78]} /></mesh>
    <mesh position={[1.19, 3.46, 0]} rotation={[0, 0, -0.47]} material={roof} castShadow receiveShadow><boxGeometry args={[2.78, 0.2, 4.78]} /></mesh>
    <mesh position={[0, 4.18, 0]} material={dark} castShadow><boxGeometry args={[0.16, 0.16, 4.9]} /></mesh>

    {/* Double door, visible braces and timber corner posts. */}
    <mesh position={[-0.3, 1.17, BARN_FRONT_Z + 0.12]} material={dark} castShadow><boxGeometry args={[0.59, 2.28, 0.08]} /></mesh>
    <mesh position={[0.3, 1.17, BARN_FRONT_Z + 0.12]} material={dark} castShadow><boxGeometry args={[0.59, 2.28, 0.08]} /></mesh>
    {[-0.3, 0.3].map(x => <group key={x} position={[x, 1.17, BARN_FRONT_Z + 0.18]}>
      <mesh rotation={[0, 0, -0.56]} material={wall}><boxGeometry args={[0.085, 2.15, 0.06]} /></mesh>
      <mesh position={[0, 0, 0.045]} material={stone}><boxGeometry args={[0.045, 0.18, 0.03]} /></mesh>
    </group>)}
    <mesh position={[0, 2.57, BARN_FRONT_Z + 0.13]} material={dark}><boxGeometry args={[1.2, 0.42, 0.1]} /></mesh>
    <mesh position={[0, 3.15, BARN_FRONT_Z + 0.13]} material={stone}><boxGeometry args={[0.48, 0.16, 0.04]} /></mesh>
    {[-BARN_SIDE_X, BARN_SIDE_X].map(x => [-BARN_FRONT_Z, BARN_FRONT_Z].map(z => <mesh key={`${x}-${z}`} position={[x, BARN_WALL_HEIGHT / 2, z]} material={dark} castShadow><boxGeometry args={[0.13, BARN_WALL_HEIGHT + 0.08, 0.13]} /></mesh>))}
    <mesh position={[0, 0.54, BARN_FRONT_Z + 0.1]} material={stone}><boxGeometry args={[4.55, 0.12, 0.1]} /></mesh>
  </group>;
}

/** Textured procedural fallback used if one of the barn's external PBR maps fails. */
export function FarmBarnFallback({ position, scale = 1, yaw = 0 }: { position: [number, number, number]; scale?: number; yaw?: number }) {
  return <group position={[position[0], position[1] + WORLD_SURFACE_Y, position[2]]} rotation={[0, yaw, 0]} scale={scale} userData={{ buildingType: 'farm-barn-fallback', textured: 'procedural' }}>
    <mesh position={[0, 0.2, 0]} material={stoneMaterial} castShadow receiveShadow><boxGeometry args={[BARN_HALF_WIDTH * 2, 0.4, BARN_HALF_DEPTH * 2]} /></mesh>
    <mesh position={[0, BARN_WALL_HEIGHT / 2, -BARN_FRONT_Z]} material={agedWoodMaterial} castShadow receiveShadow><boxGeometry args={[BARN_HALF_WIDTH * 2 - 0.18, BARN_WALL_HEIGHT, 0.18]} /></mesh>
    <mesh position={[-BARN_SIDE_X, BARN_WALL_HEIGHT / 2, 0]} material={agedWoodMaterial} castShadow receiveShadow><boxGeometry args={[0.18, BARN_WALL_HEIGHT, BARN_HALF_DEPTH * 2 - 0.18]} /></mesh>
    <mesh position={[BARN_SIDE_X, BARN_WALL_HEIGHT / 2, 0]} material={agedWoodMaterial} castShadow receiveShadow><boxGeometry args={[0.18, BARN_WALL_HEIGHT, BARN_HALF_DEPTH * 2 - 0.18]} /></mesh>
    {[-1, 1].map(side => <mesh key={side} position={[side * COTTAGE_GEOMETRY.frontSegmentCenterX, BARN_WALL_HEIGHT / 2, BARN_FRONT_Z]} material={agedWoodMaterial} castShadow receiveShadow><boxGeometry args={[COTTAGE_GEOMETRY.frontSegmentHalfWidth * 2, BARN_WALL_HEIGHT, 0.18]} /></mesh>)}
    <mesh geometry={BARN_GABLE_GEOMETRY} material={agedWoodMaterial} position={[0, BARN_WALL_HEIGHT, BARN_FRONT_Z + 0.09]} />
    <mesh geometry={BARN_GABLE_GEOMETRY} material={agedWoodMaterial} position={[0, BARN_WALL_HEIGHT, -BARN_FRONT_Z - 0.09]} rotation={[0, Math.PI, 0]} />
    <mesh position={[-1.19, 3.46, 0]} rotation={[0, 0, 0.47]} material={thatchMaterial} castShadow><boxGeometry args={[2.78, 0.2, 4.78]} /></mesh>
    <mesh position={[1.19, 3.46, 0]} rotation={[0, 0, -0.47]} material={thatchMaterial} castShadow><boxGeometry args={[2.78, 0.2, 4.78]} /></mesh>
    <mesh position={[-0.3, 1.17, BARN_FRONT_Z + 0.12]} material={agedWoodMaterial}><boxGeometry args={[0.59, 2.28, 0.08]} /></mesh>
    <mesh position={[0.3, 1.17, BARN_FRONT_Z + 0.12]} material={agedWoodMaterial}><boxGeometry args={[0.59, 2.28, 0.08]} /></mesh>
  </group>;
}
