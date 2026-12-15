import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { Html, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { useGameStore } from '../core/store';
import { agedWoodMaterial, cannabisLeafMaterial, hempcreteMaterial, soilMaterial, stoneMaterial, thatchMaterial } from '../systems/assets/proceduralMaterials';
import { WORLD_SURFACE_Y } from '../systems/assets/scaleContract';
import { ROAD_TEXTURE_PATHS } from '../systems/assets/worldAssetManifest';
import { isWithinWorldLod, WORLD_LOD } from '../systems/diagnostics/worldLod';
import { readBrowserGraphicsHints, selectGraphicsProfile } from '../systems/rendering/graphicsQuality';
import { isObjectHierarchyVisible } from '../systems/camera/cameraOcclusion';
import { PlantField } from './PlantField';
import { HempHouse } from './architecture/HempHouse';
import { cottageWallColliders } from './architecture/houseGeometry';
import type { Resident, VillageKey } from '../simulation/villages';
import { ROAD_EDGES, ROAD_JUNCTIONS, type RoadEdge, type RoadPoint } from '../simulation/roadNetwork';
import { OPEN_WORLD_BOUNDS, WORLD_REGIONS, getWorldRegionCenter, roadPointToWorld } from '../simulation/worldRegions';
import { getRoadProfile, getRoadVisualShoulder } from '../simulation/roadRouting';
import { BASSE_RIVE_WORKSHOPS, VILLAGE_BUILDINGS, VILLAGE_PLOTS, getBuildingEntryPath, getWorkshopEntryPath, getResidentStation } from '../simulation/villageLayout';
import { releaseResidentCrowdActor, resolveResidentCrowdTarget, residentRoutinePose, updateResidentCrowdCorrection } from '../simulation/npcRoutines';
import { advanceResidentJourney, assignResidentWorkSlots, buildResidentJourney, createResidentMotionState } from '../simulation/residentTravel';
import { VillagerAvatar } from '../entities/npcs/VillagerAvatar';
import { createRoadJunctionsGeometry, createRoadRibbonGeometry } from './roadGeometry';
import { createWorldForestLayout } from './forestLayout';
import { createWorldGroundCoverLayout } from './groundCoverLayout';
import { createTerrainVertexColors } from './terrainSurface';
import { createTreeCanopyGeometry, TREE_CANOPY_SPECIES } from './treeCanopyGeometry';

const STONE = new THREE.MeshStandardMaterial({ color: '#777568', roughness: 0.98 });
const DARK_WOOD = new THREE.MeshStandardMaterial({ color: '#443426', roughness: 0.94 });
const GLASS = new THREE.MeshStandardMaterial({ color: '#9bb59a', emissive: '#344b34', emissiveIntensity: 0.22, roughness: 0.25, metalness: 0.08 });
const METAL = new THREE.MeshStandardMaterial({ color: '#5e665d', roughness: 0.48, metalness: 0.72 });
const WATER = new THREE.MeshStandardMaterial({ color: '#426f70', roughness: 0.2, metalness: 0.08, transparent: true, opacity: 0.82, depthWrite: false, side: THREE.DoubleSide });
const BANNER_GREEN = new THREE.MeshStandardMaterial({ color: '#2f5c39', roughness: 0.88, side: THREE.DoubleSide });
const postGeo = new THREE.CylinderGeometry(0.1, 0.13, 2.8, 8);
const treeTrunk = new THREE.CylinderGeometry(0.18, 0.28, 2.6, 9);
const forestTrunkMaterial = new THREE.MeshStandardMaterial({ color: '#594331', roughness: 1 });
const forestCanopyGeometries = TREE_CANOPY_SPECIES.map(species => createTreeCanopyGeometry(species));
const forestCanopyMaterial = new THREE.MeshStandardMaterial({
  color: '#ffffff',
  vertexColors: true,
  roughness: 0.98,
});
const treeLeafMaterial = forestCanopyMaterial;
const forestCanopyGeometry = forestCanopyGeometries[0];

function House({ position, scale = 1, yaw = 0, roof = '#77704d', warm = false, variant = 'farm', playerPosition }: { position: [number, number, number]; scale?: number; yaw?: number; roof?: string; warm?: boolean; variant?: 'farm' | 'artisan' | 'builder'; playerPosition: MutableRefObject<[number, number, number]> }) {
  return <HempHouse position={position} scale={scale} yaw={yaw} roofColor={roof} warm={warm} variant={variant} playerPosition={playerPosition} />;
}

function Field({ center, rows = 7, columns = 8 }: { center: [number, number, number]; rows?: number; columns?: number }) {
  const plants = useMemo(() => Array.from({ length: rows * columns }, (_, index) => ({
    x: center[0] + (index % columns - (columns - 1) / 2) * 0.82,
    z: center[2] + (Math.floor(index / columns) - (rows - 1) / 2) * 0.9,
    scale: 0.82 + (index % 4) * 0.1,
  })), [center[0], center[2], rows, columns]);
  return <>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[center[0], WORLD_SURFACE_Y + 0.002, center[2]]}>
      <planeGeometry args={[columns * 0.82 + 0.9, rows * 0.9 + 0.9]} /><primitive object={soilMaterial} attach="material" />
    </mesh>
    <PlantField plants={plants} floorY={WORLD_SURFACE_Y} />
  </>;
}

type RoadTextureKind = keyof typeof ROAD_TEXTURE_PATHS;

function RoadPbrSurface({ points, width, textureKind, y, tileWorldSize = 4 }: {
  points: readonly RoadPoint[]; width: number; textureKind: RoadTextureKind; y: number; tileWorldSize?: number;
}) {
  const [colorMap, normalMap, roughnessMap] = useTexture([...ROAD_TEXTURE_PATHS[textureKind]]) as [THREE.Texture, THREE.Texture, THREE.Texture];
  const renderer = useThree(state => state.gl);
  const roadProfile = selectGraphicsProfile({
    ...readBrowserGraphicsHints(renderer.getContext()),
    maxTextureSize: renderer.capabilities.maxTextureSize,
    maxAnisotropy: renderer.capabilities.getMaxAnisotropy(),
  });
  const roadAnisotropy = roadProfile.anisotropy;
  const geometry = useMemo(() => createRoadRibbonGeometry(points, width, tileWorldSize), [points, width, tileWorldSize]);
  const material = useMemo(() => new THREE.MeshStandardMaterial({
    map: colorMap,
    normalMap,
    roughnessMap,
    roughness: textureKind === 'stone' ? 0.92 : 0.98,
    metalness: 0,
    normalScale: new THREE.Vector2(0.82, 0.82),
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  }), [colorMap, normalMap, roughnessMap, textureKind]);
  useEffect(() => {
    for (const texture of [colorMap, normalMap, roughnessMap]) {
      texture.wrapS = THREE.RepeatWrapping;
      texture.wrapT = THREE.RepeatWrapping;
    }
    colorMap.colorSpace = THREE.SRGBColorSpace;
    normalMap.colorSpace = THREE.NoColorSpace;
    roughnessMap.colorSpace = THREE.NoColorSpace;
    for (const texture of [colorMap, normalMap, roughnessMap]) {
      texture.anisotropy = roadAnisotropy;
      texture.generateMipmaps = true;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.magFilter = THREE.LinearFilter;
      texture.needsUpdate = true;
    }
  }, [colorMap, normalMap, roughnessMap, roadAnisotropy]);
  useEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);
  return <mesh position={[0, y, 0]} geometry={geometry} material={material} receiveShadow />;
}


/**
 * Regional terrain uses the real packed-earth PBR set instead of stretching a
 * tiny procedural swatch across the 760 × 620 m world. 5 m physical tiling,
 * triplanar-like macro colour breakup and anisotropic mipmaps keep the ground
 * detailed in motion without changing the level surface used by Rapier/A*.
 */
function WorldTerrain() {
  const renderer = useThree(state => state.gl);
  const [sourceColor, sourceNormal, sourceRoughness] = useTexture([...ROAD_TEXTURE_PATHS['packed-earth']]) as [THREE.Texture, THREE.Texture, THREE.Texture];
  const terrainProfile = useMemo(() => selectGraphicsProfile({
    ...readBrowserGraphicsHints(renderer.getContext()),
    maxTextureSize: renderer.capabilities.maxTextureSize,
    maxAnisotropy: renderer.capabilities.getMaxAnisotropy(),
  }), [renderer]);
  const material = useMemo(() => {
    const color = sourceColor.clone();
    const normal = sourceNormal.clone();
    const roughness = sourceRoughness.clone();
    const maps = [color, normal, roughness];
    maps.forEach((texture, index) => {
      texture.wrapS = THREE.RepeatWrapping;
      texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.set(OPEN_WORLD_BOUNDS.width / 5, OPEN_WORLD_BOUNDS.depth / 5);
      texture.colorSpace = index === 0 ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      texture.anisotropy = terrainProfile.anisotropy;
      texture.generateMipmaps = true;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.magFilter = THREE.LinearFilter;
      texture.needsUpdate = true;
    });
    const result = new THREE.MeshStandardMaterial({
      map: color,
      normalMap: normal,
      roughnessMap: roughness,
      roughness: 0.98,
      metalness: 0,
      normalScale: new THREE.Vector2(0.52, 0.52),
      vertexColors: true,
    });
    return result;
  }, [sourceColor, sourceNormal, sourceRoughness, terrainProfile.anisotropy]);
  const geometry = useMemo(() => {
    const result = new THREE.PlaneGeometry(
      OPEN_WORLD_BOUNDS.width,
      OPEN_WORLD_BOUNDS.depth,
      terrainProfile.softwareRenderer ? 24 : 96,
      terrainProfile.softwareRenderer ? 20 : 80,
    );
    const positions = result.getAttribute('position');
    result.setAttribute('color', new THREE.BufferAttribute(createTerrainVertexColors(positions.array), 3));
    result.computeVertexNormals();
    return result;
  }, []);
  useEffect(() => () => {
    material.map?.dispose();
    material.normalMap?.dispose();
    material.roughnessMap?.dispose();
    material.dispose();
    geometry.dispose();
  }, [material, geometry]);
  return <mesh geometry={geometry} material={material} rotation={[-Math.PI / 2, 0, 0]} position={[0, WORLD_SURFACE_Y, 0]} receiveShadow />;
}

/**
 * Instanced meadow dressing around settlements and the woodland margin.
 * Scatter is deterministic and excludes road corridors, building footprints,
 * cultivated plots and workshop yards so decoration never obstructs gameplay.
 */
function WorldGroundCover() {
  const detail = useMemo(() => createWorldGroundCoverLayout(), []);
  const grassRef = useRef<THREE.InstancedMesh>(null);
  const shrubRef = useRef<THREE.InstancedMesh>(null);
  const stoneRef = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const dummy = new THREE.Object3D();
    const populate = (mesh: THREE.InstancedMesh | null, items: typeof detail.grass, yOffset: number) => {
      if (!mesh) return;
      items.forEach((item, index) => {
        dummy.position.set(item.x, WORLD_SURFACE_Y + yOffset * item.scale, item.z);
        dummy.rotation.set(0, item.yaw, 0);
        dummy.scale.set(item.scale, item.scale, item.scale);
        dummy.updateMatrix();
        mesh.setMatrixAt(index, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    };
    populate(grassRef.current, detail.grass, 0.2);
    populate(shrubRef.current, detail.shrubs, 0.48);
    populate(stoneRef.current, detail.stones, 0.22);
  }, [detail]);
  return <group userData={{ groundCover: true, grassTufts: detail.grass.length, shrubs: detail.shrubs.length, stones: detail.stones.length }}>
    <instancedMesh ref={grassRef} args={[GROUND_GRASS_GEOMETRY, GROUND_GRASS_MATERIAL, detail.grass.length]} castShadow frustumCulled />
    <instancedMesh ref={shrubRef} args={[GROUND_SHRUB_GEOMETRY, GROUND_SHRUB_MATERIAL, detail.shrubs.length]} castShadow receiveShadow frustumCulled />
    <instancedMesh ref={stoneRef} args={[GROUND_STONE_GEOMETRY, GROUND_STONE_MATERIAL, detail.stones.length]} castShadow receiveShadow frustumCulled />
  </group>;
}

const GROUND_GRASS_GEOMETRY = new THREE.ConeGeometry(0.075, 0.52, 4, 1);
GROUND_GRASS_GEOMETRY.translate(0, 0.26, 0);
const GROUND_SHRUB_GEOMETRY = new THREE.IcosahedronGeometry(0.62, 1);
const GROUND_STONE_GEOMETRY = new THREE.DodecahedronGeometry(0.52, 0);
const GROUND_GRASS_MATERIAL = thatchMaterial.clone();
GROUND_GRASS_MATERIAL.color.set('#a9b47a');
GROUND_GRASS_MATERIAL.side = THREE.DoubleSide;
const GROUND_SHRUB_MATERIAL = cannabisLeafMaterial.clone();
GROUND_SHRUB_MATERIAL.color.set('#a9c28a');
GROUND_SHRUB_MATERIAL.side = THREE.DoubleSide;
const GROUND_STONE_MATERIAL = stoneMaterial.clone();
GROUND_STONE_MATERIAL.color.set('#c0bba7');

/**
 * One continuous road mesh per edge: a compact gravel shoulder under a PBR
 * running surface. The shared graph drives both visuals and transport routing.
 */
function Road({ edge }: { edge: RoadEdge }) {
  const profile = getRoadProfile(edge);
  const shoulder = getRoadVisualShoulder(edge);
  return <group userData={{ roadId: edge.id, roadTier: profile?.tier ?? 'local', roadPriority: profile?.priority ?? 0, cartDirection: profile?.cartDirection ?? 'both' }}>
    <RoadPbrSurface points={edge.points} width={edge.width + shoulder * 2} textureKind="gravel" y={WORLD_SURFACE_Y + 0.002} tileWorldSize={3.5} />
    <RoadPbrSurface points={edge.points} width={edge.width} textureKind={edge.surface} y={WORLD_SURFACE_Y + 0.009} tileWorldSize={4.0} />
  </group>;
}

function RoadNetwork() {
  return <group>{ROAD_EDGES.map(edge => <Road key={edge.id} edge={edge} />)}</group>;
}

/** One shared PBR apron mesh seals the gaps where multiple road ribbons meet. */
function RoadJunctionAprons() {
  const [colorMap, normalMap, roughnessMap] = useTexture([...ROAD_TEXTURE_PATHS.gravel]) as [THREE.Texture, THREE.Texture, THREE.Texture];
  const renderer = useThree(state => state.gl);
  const roadProfile = selectGraphicsProfile({
    ...readBrowserGraphicsHints(),
    maxTextureSize: renderer.capabilities.maxTextureSize,
    maxAnisotropy: renderer.capabilities.getMaxAnisotropy(),
  });
  const roadAnisotropy = roadProfile.anisotropy;
  const shoulderByEdge = useMemo(() => Object.fromEntries(ROAD_EDGES.map(edge => [edge.id, getRoadVisualShoulder(edge)])), []);
  const geometry = useMemo(
    () => createRoadJunctionsGeometry(ROAD_JUNCTIONS, ROAD_EDGES, shoulderByEdge, 3.5),
    [shoulderByEdge],
  );
  const material = useMemo(() => new THREE.MeshStandardMaterial({
    map: colorMap,
    normalMap,
    roughnessMap,
    roughness: 0.98,
    metalness: 0,
    normalScale: new THREE.Vector2(0.82, 0.82),
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  }), [colorMap, normalMap, roughnessMap]);
  useEffect(() => {
    for (const texture of [colorMap, normalMap, roughnessMap]) {
      texture.wrapS = THREE.RepeatWrapping;
      texture.wrapT = THREE.RepeatWrapping;
    }
    colorMap.colorSpace = THREE.SRGBColorSpace;
    normalMap.colorSpace = THREE.NoColorSpace;
    roughnessMap.colorSpace = THREE.NoColorSpace;
    for (const texture of [colorMap, normalMap, roughnessMap]) {
      texture.anisotropy = roadAnisotropy;
      texture.generateMipmaps = true;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.magFilter = THREE.LinearFilter;
      texture.needsUpdate = true;
    }
  }, [colorMap, normalMap, roughnessMap, roadAnisotropy]);
  useEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);
  return <mesh position={[0, WORLD_SURFACE_Y + 0.001, 0]} geometry={geometry} material={material} receiveShadow />;
}

function BuildingEntryPaths() {
  const paths = useMemo(() => [
    ...VILLAGE_BUILDINGS.flatMap(building => {
      const path = getBuildingEntryPath(building);
      if (!path) return [];
      const road = ROAD_EDGES.find(edge => edge.id === path.roadId);
      return [{ id: building.id, points: [path.from, path.to] as RoadPoint[], textureKind: road?.surface === 'stone' ? 'stone' as const : 'packed-earth' as const }];
    }),
    ...BASSE_RIVE_WORKSHOPS.flatMap(building => {
      const path = getWorkshopEntryPath(building);
      if (!path) return [];
      return [{ id: building.id, points: [path.from, path.to] as RoadPoint[], textureKind: 'packed-earth' as const }];
    }),
  ], []);
  return <group>{paths.map(path => <RoadPbrSurface key={`frontage-${path.id}`} points={path.points} width={0.78} textureKind={path.textureKind} y={WORLD_SURFACE_Y + 0.014} tileWorldSize={2.2} />)}</group>;
}

function VillageSign({ position, name, subtitle, color }: { position: [number, number, number]; name: string; subtitle: string; color: string }) {
  return <group position={[position[0], WORLD_SURFACE_Y, position[2]]}>
    <mesh position={[-1.0, 1.28, 0]} castShadow geometry={postGeo} material={agedWoodMaterial} />
    <mesh position={[1.0, 1.28, 0]} castShadow geometry={postGeo} material={agedWoodMaterial} />
    <mesh position={[0, 2.05, 0]} castShadow><boxGeometry args={[2.55, 0.92, 0.18]} /><primitive object={agedWoodMaterial} attach="material" /></mesh>
    <mesh position={[0, 2.05, 0.105]}><boxGeometry args={[2.32, 0.68, 0.025]} /><meshStandardMaterial color={color} roughness={0.9} /></mesh>
    <mesh position={[0, 2.05, 0.125]}><sphereGeometry args={[0.2, 12, 10]} /><meshStandardMaterial color="#c0d29d" emissive="#31472e" emissiveIntensity={0.25} /></mesh>
    <Html position={[0, 2.05, 0.2]} center distanceFactor={13} style={{ pointerEvents: 'none' }}>
      <div className="village-world-sign"><b>{name}</b><small>{subtitle}</small></div>
    </Html>
  </group>;
}

function Windmill({ position }: { position: [number, number, number] }) {
  const sails = useRef<THREE.Group>(null);
  useFrame((_, delta) => { if (sails.current) sails.current.rotation.z += delta * 0.22; });
  return <group position={[position[0], WORLD_SURFACE_Y, position[2]]} userData={{ cameraOccluder: true }}>
    <mesh position={[0, 1.7, 0]} castShadow><cylinderGeometry args={[1.35, 1.75, 3.4, 10]} /><primitive object={hempcreteMaterial} attach="material" /></mesh>
    <mesh position={[0, 3.55, 0]} castShadow><coneGeometry args={[1.58, 1.15, 8]} /><primitive object={thatchMaterial} attach="material" /></mesh>
    <group ref={sails} position={[0, 3.35, 1.3]}>
      <mesh material={DARK_WOOD}><cylinderGeometry args={[0.16, 0.16, 0.34, 10]} /></mesh>
      {[0, 1, 2, 3].map(index => <group key={index} rotation={[0, 0, index * Math.PI / 2]}>
        <mesh position={[0, 1.05, 0]} castShadow material={agedWoodMaterial}><boxGeometry args={[0.2, 2.15, 0.08]} /></mesh>
        <mesh position={[0, 1.32, 0.05]} material={BANNER_GREEN}><boxGeometry args={[0.48, 1.05, 0.04]} /></mesh>
      </group>)}
    </group>
  </group>;
}

function TreeCluster({ center, count = 12 }: { center: [number, number, number]; count?: number }) {
  const trunks = useRef<THREE.InstancedMesh>(null);
  const crowns = useRef<THREE.InstancedMesh>(null);
  const placements = useMemo(() => Array.from({ length: count }, (_, index) => ({
    x: center[0] + Math.sin(index * 2.14) * (5 + (index % 3) * 1.4),
    z: center[2] + Math.cos(index * 1.71) * (5 + (index % 4) * 1.1),
    scale: 0.78 + (index % 5) * 0.13,
    yaw: index * 2.399963,
  })), [center[0], center[2], count]);
  // One organic canopy instance per tree; no additional physics bodies or scene nodes.
  useEffect(() => {
    const object = new THREE.Object3D();
    const tint = new THREE.Color();
    placements.forEach((tree, index) => {
      if (trunks.current) {
        object.position.set(tree.x, WORLD_SURFACE_Y + 1.3 * tree.scale, tree.z);
        object.scale.set(tree.scale, tree.scale, tree.scale);
        object.updateMatrix();
        trunks.current.setMatrixAt(index, object.matrix);
      }
      if (crowns.current) {
        object.position.set(tree.x, WORLD_SURFACE_Y, tree.z);
        object.rotation.set(0, tree.yaw, 0);
        object.scale.setScalar(tree.scale);
        object.updateMatrix();
        crowns.current.setMatrixAt(index, object.matrix);
        tint.setHSL(0.27 + (index % 4) * 0.008, 0.24, 0.86 + (index % 5) * 0.018);
        crowns.current.setColorAt(index, tint);
      }
    });
    if (trunks.current) { trunks.current.instanceMatrix.needsUpdate = true; trunks.current.computeBoundingSphere(); }
    if (crowns.current) {
      crowns.current.instanceMatrix.needsUpdate = true;
      if (crowns.current.instanceColor) crowns.current.instanceColor.needsUpdate = true;
      crowns.current.computeBoundingSphere();
    }
  }, [placements, count]);
  return <group>
    <instancedMesh ref={trunks} args={[treeTrunk, agedWoodMaterial, count]} castShadow receiveShadow />
    <instancedMesh ref={crowns} args={[forestCanopyGeometry, treeLeafMaterial, count]} castShadow />
  </group>;
}




/** Species-specific organic canopies use three static instanced batches plus one trunk batch. */
function WorldForestBelt() {
  const placements = useMemo(() => createWorldForestLayout(), []);
  const bySpecies = useMemo(
    () => TREE_CANOPY_SPECIES.map(species => placements.filter(tree => tree.species === species)),
    [placements],
  );
  const trunks = useRef<THREE.InstancedMesh>(null);
  const canopies = useRef<Array<THREE.InstancedMesh | null>>([]);
  useEffect(() => {
    const object = new THREE.Object3D();
    const tint = new THREE.Color();
    placements.forEach(tree => {
      object.position.set(tree.x, WORLD_SURFACE_Y + 1.25 * tree.scale, tree.z);
      object.rotation.set(0, tree.yaw, 0);
      object.scale.setScalar(tree.scale);
      object.updateMatrix();
      trunks.current?.setMatrixAt(tree.id, object.matrix);
    });
    bySpecies.forEach((speciesTrees, species) => {
      const canopy = canopies.current[species];
      if (!canopy) return;
      speciesTrees.forEach((tree, index) => {
        object.position.set(tree.x, WORLD_SURFACE_Y, tree.z);
        object.rotation.set(0, tree.yaw, 0);
        object.scale.setScalar(tree.scale);
        object.updateMatrix();
        canopy.setMatrixAt(index, object.matrix);
        const hue = [0.285, 0.275, 0.31][species] + ((tree.id % 5) - 2) * 0.002;
        tint.setHSL(hue, 0.22 + (tree.id % 3) * 0.025, 0.86 + (tree.id % 7) * 0.012);
        canopy.setColorAt(index, tint);
      });
      canopy.count = speciesTrees.length;
      canopy.instanceMatrix.needsUpdate = true;
      if (canopy.instanceColor) canopy.instanceColor.needsUpdate = true;
      canopy.computeBoundingSphere();
    });
    if (trunks.current) {
      trunks.current.count = placements.length;
      trunks.current.instanceMatrix.needsUpdate = true;
      trunks.current.computeBoundingSphere();
    }
  }, [placements, bySpecies]);
  return <group userData={{ worldBiome: 'temperate-woodland', forestTreeCount: placements.length, forestSpeciesBatches: 3 }}>
    <instancedMesh ref={trunks} args={[treeTrunk, forestTrunkMaterial, placements.length]} castShadow receiveShadow />
    {TREE_CANOPY_SPECIES.map(species => <instancedMesh
      key={species}
      ref={node => { canopies.current[species] = node; }}
      args={[forestCanopyGeometries[species], forestCanopyMaterial, bySpecies[species].length]}
      castShadow
      frustumCulled
    />)}
  </group>;
}

function RegionalPerson({ resident, villageIndex, workPoint, playerPosition }: { resident: Resident; villageIndex: number; workPoint: RoadPoint; playerPosition: MutableRefObject<[number, number, number]> }) {
  const ref = useRef<THREE.Group>(null);
  const locomotion = useRef(0);
  const workActive = useRef(false);
  const carrying = useRef(false);
  const taskMotion = useRef({ key: '', startedAt: 0 });
  const stage = resident.workTask?.stage;
  const activityPaused = /pause|mange|dort|repose|discute|échange/.test(resident.activity.toLocaleLowerCase('fr'));
  const workActivityReady = !activityPaused && (stage === 'operating' || (!resident.workTask && /travaille|entretient|inspecte/.test(resident.activity.toLocaleLowerCase('fr'))));
  const carryingReady = !activityPaused && (stage === 'collecting' || stage === 'hauling_in' || stage === 'hauling_out');
  const meetResident = useGameStore(state => state.meetResident);
  useEffect(() => () => releaseResidentCrowdActor(resident.id), [resident.id]);
  const station = getResidentStation(resident.village, villageIndex);
  const journey = useMemo(() => buildResidentJourney(resident, station.position, workPoint), [resident.id, resident.home, resident.village, resident.workplace, station.id, workPoint[0], workPoint[1]]);
  const motion = useMemo(() => createResidentMotionState(resident.activity, resident.lifeStage, journey), [journey]);
  const start = journey?.home ?? station.position;
  const [x, z] = start;
  useFrame(({ clock }, delta) => {
    const actor = ref.current;
    if (!actor) return;
    const player = playerPosition.current;
    const near = isWithinWorldLod({ x: actor.position.x, z: actor.position.z }, { x: player[0], z: player[2] }, WORLD_LOD.residentRadius);
    actor.visible = near;
    if (!near) { locomotion.current = 0; releaseResidentCrowdActor(resident.id); return; }
    const taskKey = resident.workTask ? `${resident.workTask.id}:${resident.workTask.stage}` : '';
    if (taskMotion.current.key !== taskKey) {
      taskMotion.current.key = taskKey;
      taskMotion.current.startedAt = clock.elapsedTime;
    }
    const taskElapsedSeconds = Math.max(0, clock.elapsedTime - taskMotion.current.startedAt);
    const commute = advanceResidentJourney(motion, resident.activity, resident.lifeStage, journey, delta);
    workActive.current = !commute.travelling && workActivityReady;
    carrying.current = !commute.travelling && carryingReady;
    const pose = !journey
      ? residentRoutinePose(workPoint, resident.village, resident.id, clock.elapsedTime, resident.activity, resident.profession, taskElapsedSeconds)
      : commute.travelling && commute.pose
        ? { ...commute.pose, speed: 0.92 }
        : commute.destination === 'work'
          ? residentRoutinePose(workPoint, resident.village, resident.id, clock.elapsedTime, resident.activity, resident.profession, taskElapsedSeconds)
          : { x: journey.home[0], z: journey.home[1], yaw: station.heading, speed: 0 };
    const correction = updateResidentCrowdCorrection(resident.id, pose.x, pose.z, 1.08, clock.elapsedTime);
    const target = resolveResidentCrowdTarget([pose.x, pose.z], correction, 0.34);
    locomotion.current = Math.hypot(target[0] - actor.position.x, target[1] - actor.position.z) < 0.025 ? 0 : pose.speed;
    const smoothing = 1 - Math.exp(-delta * 5.5);
    actor.position.x += (target[0] - actor.position.x) * smoothing;
    actor.position.z += (target[1] - actor.position.z) * smoothing;
    actor.position.y = WORLD_SURFACE_Y + Math.min(.012, locomotion.current * .012);
    const travelX = target[0] - actor.position.x;
    const travelZ = target[1] - actor.position.z;
    const travelYaw = Math.hypot(travelX, travelZ) > 0.035 ? Math.atan2(travelX, travelZ) : pose.yaw;
    const angleDelta = Math.atan2(Math.sin(travelYaw - actor.rotation.y), Math.cos(travelYaw - actor.rotation.y));
    actor.rotation.y += angleDelta * (1 - Math.exp(-delta * 7));
  });
  return <group ref={ref} position={[x, WORLD_SURFACE_Y, z]} onClick={event => { if (!ref.current?.visible || !isObjectHierarchyVisible(event.object)) return; event.stopPropagation(); meetResident(resident.id); }}>
    <VillagerAvatar profession={resident.profession} activity={resident.activity} seed={resident.id} movementSpeed={locomotion} workActive={workActive} carrying={carrying} playerPosition={playerPosition} />
  </group>;
}

function RegionalResidents({ playerPosition }: { playerPosition: MutableRefObject<[number, number, number]> }) {
  const allResidents = useGameStore(state => state.economy.community.residents);
  const residents = useMemo(
    () => allResidents.filter(resident => resident.village !== 'basse_rive')
      .sort((a, b) => a.village.localeCompare(b.village, 'en') || a.id.localeCompare(b.id, 'en')),
    [allResidents],
  );
  const rosterKey = residents.map(resident => `${resident.id}:${resident.village}:${resident.workplace}`).join('|');
  const fallbackStations = useMemo(() => {
    const indexes = new Map<string, number>();
    return new Map(residents.map(resident => {
      const index = indexes.get(resident.village) ?? 0;
      indexes.set(resident.village, index + 1);
      return [resident.id, getResidentStation(resident.village, index).position] as const;
    }));
  }, [rosterKey]);
  const workAssignments = useMemo(() => assignResidentWorkSlots(residents, fallbackStations), [rosterKey, fallbackStations]);
  const indexes = new Map<string, number>();
  return <group>{residents.map(resident => {
    const index = indexes.get(resident.village) ?? 0;
    indexes.set(resident.village, index + 1);
    return <RegionalPerson key={resident.id} resident={resident} villageIndex={index}
      workPoint={workAssignments.get(resident.id)?.position ?? fallbackStations.get(resident.id)!}
      playerPosition={playerPosition} />;
  })}</group>;
}

function DistantHills({ origin = [0, 0] as RoadPoint }: { origin?: RoadPoint }) {
  const hillMaterial = useMemo(() => new THREE.MeshStandardMaterial({ color: '#697d5d', roughness: 1 }), []);
  const hills = useMemo(() => [
    [-48, -4, -38, 24, 8, 14], [-19, -4, -43, 18, 7, 12], [18, -4, -42, 22, 9, 15], [48, -4, -30, 21, 8, 15],
    [-51, -4, 31, 23, 8, 18], [-22, -3.5, 43, 20, 7, 12], [23, -4, 42, 22, 9, 17], [51, -4, 23, 24, 8, 17],
  ], []);
  return <group position={[origin[0], 0, origin[1]]}>
    {hills.map(([x, y, z, sx, sy, sz], index) => <mesh key={index} position={[x, y, z]} scale={[sx, sy, sz]} material={hillMaterial}><sphereGeometry args={[1, 18, 12]} /></mesh>)}
  </group>;
}


/** Backwards-compatible lookup; positions now come from the complete station roster. */
export function regionalResidentAnchor(village: 'val_morne' | 'hautes_tiges', index: number): [number, number] {
  const station = getResidentStation(village, index);
  return [station.position[0], station.position[1]];
}

const REGIONAL_HOUSES = VILLAGE_BUILDINGS.filter(building => building.kind === 'home' && building.village !== 'basse_rive');

function SettlementWalls() {
  return <RigidBody type="fixed" colliders={false}>
    {REGIONAL_HOUSES.map(building => <group key={building.id}>
      {cottageWallColliders([0, 0, 0], building.scale, WORLD_SURFACE_Y).map(wall => {
        const c = Math.cos(building.yaw); const s = Math.sin(building.yaw);
        const x = building.position[0] + c * wall.position[0] + s * wall.position[2];
        const z = building.position[1] - s * wall.position[0] + c * wall.position[2];
        return <CuboidCollider key={wall.id} args={wall.halfExtents} position={[x, wall.position[1], z]} rotation={[0, building.yaw, 0]} />;
      })}
    </group>)}
  </RigidBody>;
}

function HempDecorticator({ position, yaw = 0 }: { position: [number, number]; yaw?: number }) {
  const rollers = useRef<THREE.Group>(null);
  useFrame((_, delta) => { if (rollers.current) rollers.current.rotation.x += delta * .42; });
  return <group position={[position[0], WORLD_SURFACE_Y, position[1]]} rotation={[0, yaw, 0]} userData={{ cameraOccluder: true }}>
    <mesh position={[0, 1.25, 0]} castShadow receiveShadow><boxGeometry args={[5.2, 2.5, 4.1]} /><primitive object={hempcreteMaterial} attach="material" /></mesh>
    <mesh position={[0, 2.72, 0]} castShadow><coneGeometry args={[3.45, .92, 4]} /><primitive object={thatchMaterial} attach="material" /></mesh>
    <mesh position={[0, .48, 2.08]} castShadow><boxGeometry args={[2.8, .9, .18]} /><primitive object={agedWoodMaterial} attach="material" /></mesh>
    <group ref={rollers} position={[0, 1.0, 2.2]}>
      {[-.62, .62].map(x => <mesh key={x} position={[x, 0, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[.28, .28, .56, 14]} /><meshStandardMaterial color="#76604a" roughness={.7} /></mesh>)}
      <mesh position={[0, -.38, .08]}><boxGeometry args={[1.65, .12, .72]} /><primitive object={agedWoodMaterial} attach="material" /></mesh>
    </group>
    <mesh position={[2.9, .42, 1.55]} castShadow><boxGeometry args={[1.1, .84, .75]} /><primitive object={agedWoodMaterial} attach="material" /></mesh>
    <mesh position={[-2.8, .55, 1.45]}><cylinderGeometry args={[.34, .42, 1.05, 10]} /><primitive object={METAL} attach="material" /></mesh>
  </group>;
}

function HempDryingYard({ position, yaw = 0 }: { position: [number, number]; yaw?: number }) {
  return <group position={[position[0], WORLD_SURFACE_Y, position[1]]} rotation={[0, yaw, 0]}>
    <mesh position={[0, .12, 0]} receiveShadow><boxGeometry args={[8.4, .22, 5.2]} /><primitive object={agedWoodMaterial} attach="material" /></mesh>
    {[-3.4, 0, 3.4].map(x => <group key={x} position={[x, 0, 0]}>
      {[-2, 2].map(z => <mesh key={z} position={[0, 2.0, z]} castShadow><cylinderGeometry args={[.075, .095, 4.0, 8]} /><primitive object={agedWoodMaterial} attach="material" /></mesh>)}
      {[1.1, 2.0, 2.9].map(y => <mesh key={y} position={[0, y, 0]} castShadow><boxGeometry args={[.13, .13, 4.1]} /><primitive object={agedWoodMaterial} attach="material" /></mesh>)}
      {[-1.3, 0, 1.3].map(z => <group key={z} position={[0, 2.0, z]} rotation={[.04, 0, .12]}><mesh castShadow><cylinderGeometry args={[.095, .12, 1.65, 7]} /><meshStandardMaterial color="#a2a46d" roughness={1} /></mesh><mesh position={[0, .18, .04]} rotation={[0, 0, .55]}><coneGeometry args={[.13, .42, 5]} /><meshStandardMaterial color="#72874c" /></mesh></group>)}
    </group>)}
    <mesh position={[0, 3.42, 0]} castShadow><boxGeometry args={[9.0, .18, 5.8]} /><primitive object={thatchMaterial} attach="material" /></mesh>
    {[-4.0, 4.0].map(x => <mesh key={x} position={[x, 1.72, 0]} castShadow><boxGeometry args={[.15, 3.35, .15]} /><primitive object={agedWoodMaterial} attach="material" /></mesh>)}
    <mesh position={[0, .35, 3.05]}><boxGeometry args={[2.2, .5, .7]} /><primitive object={agedWoodMaterial} attach="material" /></mesh>
  </group>;
}

function PaperMillWorkshop({ position, yaw = 0 }: { position: [number, number]; yaw?: number }) {
  const wheel = useRef<THREE.Group>(null);
  useFrame((_, delta) => { if (wheel.current) wheel.current.rotation.x += delta * .3; });
  return <group position={[position[0], WORLD_SURFACE_Y, position[1]]} rotation={[0, yaw, 0]} userData={{ cameraOccluder: true }}>
    <mesh position={[0, 1.45, 0]} castShadow receiveShadow><boxGeometry args={[5.8, 2.9, 4.7]} /><primitive object={hempcreteMaterial} attach="material" /></mesh>
    <mesh position={[0, 3.06, 0]} castShadow><coneGeometry args={[3.6, .9, 4]} /><primitive object={thatchMaterial} attach="material" /></mesh>
    <mesh position={[0, 1.05, 2.38]}><boxGeometry args={[2.45, 1.95, .08]} /><primitive object={agedWoodMaterial} attach="material" /></mesh>
    <group ref={wheel} position={[2.98, 1.0, 2.48]} rotation={[Math.PI / 2, 0, 0]}>
      <mesh material={DARK_WOOD}><torusGeometry args={[.78, .11, 8, 22]} /></mesh>
      {Array.from({ length: 10 }, (_, index) => <mesh key={index} rotation={[0, 0, index * Math.PI / 5]} material={agedWoodMaterial}><boxGeometry args={[.12, 1.5, .16]} /></mesh>)}
      <mesh material={METAL}><cylinderGeometry args={[.11, .11, .45, 10]} /></mesh>
    </group>
    {[-2.2, -.8, .8].map(x => <group key={x} position={[x, .35, 3.0]}><mesh position={[0, .45, 0]} castShadow><boxGeometry args={[1.0, .9, .12]} /><primitive object={agedWoodMaterial} attach="material" /></mesh><mesh position={[0, .92, .08]}><boxGeometry args={[.86, .035, .03]} /><meshStandardMaterial color="#e2d6ae" roughness={.92} /></mesh></group>)}
    <mesh position={[-2.75, .48, -1.6]}><cylinderGeometry args={[.5, .58, .92, 10]} /><meshStandardMaterial color="#756f59" roughness={.95} /></mesh>
  </group>;
}

function HempLimeYard({ position, yaw = 0 }: { position: [number, number]; yaw?: number }) {
  return <group position={[position[0], WORLD_SURFACE_Y, position[1]]} rotation={[0, yaw, 0]} userData={{ cameraOccluder: true }}>
    <mesh position={[0, .1, 0]}><boxGeometry args={[7.6, .2, 5.8]} /><primitive object={agedWoodMaterial} attach="material" /></mesh>
    {[-2.2, 0, 2.2].map((x, index) => <group key={x} position={[x, 0, -1.0]}>
      <mesh position={[0, .78, 0]} castShadow><cylinderGeometry args={[.68, .84, 1.52, 12]} /><primitive object={index === 1 ? STONE : hempcreteMaterial} attach="material" /></mesh>
      <mesh position={[0, 1.56, 0]}><torusGeometry args={[.66, .08, 8, 16]} /><primitive object={agedWoodMaterial} attach="material" /></mesh>
      <mesh position={[0, 2.05, 0]} castShadow><cylinderGeometry args={[.32, .42, .65, 10]} /><meshStandardMaterial color="#776d58" roughness={.96} /></mesh>
    </group>)}
    <mesh position={[0, .72, 2.2]} castShadow><boxGeometry args={[2.8, 1.15, 1.0]} /><primitive object={agedWoodMaterial} attach="material" /></mesh>
    {[-2.5, 2.5].map(x => <group key={x} position={[x, .24, 2.15]}><mesh castShadow><boxGeometry args={[1.1, .48, .9]} /><meshStandardMaterial color="#a2a073" roughness={1} /></mesh><mesh position={[0, .26, 0]}><cylinderGeometry args={[.48, .48, .08, 10]} /><primitive object={agedWoodMaterial} attach="material" /></mesh></group>)}
  </group>;
}

const EMPLOYMENT_HALL_PLACEMENTS: Readonly<Record<VillageKey, RoadPoint>> = {
  val_morne: [-55, 28],
  basse_rive: [-20, 30],
  hautes_tiges: [45, -7],
};

function EmploymentHall({ village, localPoint }: { village: VillageKey; localPoint: RoadPoint }) {
  const level = useGameStore(state => state.economy.community.employmentOffices?.[village]?.level ?? 0);
  const position = roadPointToWorld(village, localPoint);
  if (level < 1) return null;
  return <group position={[position[0], WORLD_SURFACE_Y, position[1]]} userData={{ cameraOccluder: true }}>
    <mesh position={[0, .18, 0]} receiveShadow><boxGeometry args={[5.4, .36, 4.2]} /><primitive object={STONE} attach="material" /></mesh>
    <mesh position={[0, 1.48, 0]} castShadow receiveShadow><boxGeometry args={[4.7, 2.55, 3.5]} /><primitive object={hempcreteMaterial} attach="material" /></mesh>
    <mesh position={[0, 2.95, 0]} rotation={[0, Math.PI / 4, 0]} castShadow><coneGeometry args={[3.55, 1.45, 4]} /><primitive object={thatchMaterial} attach="material" /></mesh>
    <mesh position={[0, .96, 1.77]} castShadow><boxGeometry args={[1.18, 1.75, .12]} /><primitive object={agedWoodMaterial} attach="material" /></mesh>
    <mesh position={[-1.35, 1.72, 1.79]}><boxGeometry args={[.72, .72, .1]} /><primitive object={GLASS} attach="material" /></mesh>
    <mesh position={[1.35, 1.72, 1.79]}><boxGeometry args={[.72, .72, .1]} /><primitive object={GLASS} attach="material" /></mesh>
    <mesh position={[0, 3.95, 1.35]} castShadow><boxGeometry args={[2.8, .12, .12]} /><primitive object={agedWoodMaterial} attach="material" /></mesh>
    <Html position={[0, 3.65, 1.95]} center distanceFactor={18}>
      <div className="workshop-sign"><b>MAISON DES MÉTIERS</b><small>{village.replaceAll('_', ' ').toUpperCase()} · NIVEAU {level}</small></div>
    </Html>
    <pointLight position={[0, 1.45, 2.05]} color="#e8bd76" intensity={level >= 3 ? .45 : .24} distance={5} />
  </group>;
}

function EmploymentHallBuildings() {
  return <>
    {(Object.keys(EMPLOYMENT_HALL_PLACEMENTS) as VillageKey[]).map(village =>
      <EmploymentHall key={village} village={village} localPoint={EMPLOYMENT_HALL_PLACEMENTS[village]} />)}
  </>;
}

function RegionalIndustry() {
  const placement = (kind: 'teilleuse' | 'drying' | 'paper' | 'hemp-lime') => VILLAGE_BUILDINGS.find(building => building.kind === kind)!;
  const decorticator = placement('teilleuse'); const drying = placement('drying'); const paper = placement('paper'); const lime = placement('hemp-lime');
  return <>
    <HempDecorticator position={[decorticator.position[0], decorticator.position[1]]} yaw={decorticator.yaw} />
    <HempDryingYard position={[drying.position[0], drying.position[1]]} yaw={drying.yaw} />
    <PaperMillWorkshop position={[paper.position[0], paper.position[1]]} yaw={paper.yaw} />
    <HempLimeYard position={[lime.position[0], lime.position[1]]} yaw={lime.yaw} />
  </>;
}

export function RegionalVillages({ playerPosition }: { playerPosition: MutableRefObject<[number, number, number]> }) {
  const setMessage = useGameStore(state => state.setMessage);
  const region = useRef('');
  useFrame(() => {
    const [x, , z] = playerPosition.current;
    const locations = [
      { id: 'val_morne', ...WORLD_REGIONS.val_morne.worldCenter, name: 'Val-Morne', text: 'Terres agricoles · semences, cultures et meunerie.' },
      { id: 'basse_rive', ...WORLD_REGIONS.basse_rive.worldCenter, name: 'Basse-Rive', text: 'Village artisanal · filature, tissage, marché et auberge.' },
      { id: 'hautes_tiges', ...WORLD_REGIONS.hautes_tiges.worldCenter, name: 'Hautes-Tiges', text: 'Village des bâtisseurs · chanvrelime, panneaux et matériaux.' },
    ];
    let nearest = locations[0]; let distance = Number.POSITIVE_INFINITY;
    for (const candidate of locations) {
      const d = Math.hypot(x - candidate[0], z - candidate[1]);
      if (d < distance) { nearest = candidate; distance = d; }
    }
    if (distance < 10 && region.current !== nearest.id) {
      region.current = nearest.id;
      setMessage(`${nearest.name} · ${nearest.text}`);
    }
  });

  return <>
    {/* One continuous terrain sheet now covers all three settlements and the regional corridors. */}
    <WorldTerrain />
    <WorldGroundCover />
    <DistantHills origin={getWorldRegionCenter('basse_rive')} />
    <DistantHills origin={getWorldRegionCenter('val_morne')} />
    <DistantHills origin={getWorldRegionCenter('hautes_tiges')} />
    <SettlementWalls />
    <WorldForestBelt />
    {/* One shared graph drives the visual roads, junction aprons and transport routes. */}
    <RoadNetwork />
    <RoadJunctionAprons />
    <BuildingEntryPaths />
    <mesh position={[-21.5, WORLD_SURFACE_Y + 0.005, 13]} receiveShadow><boxGeometry args={[3.3, 0.16, 29]} /><primitive object={WATER} attach="material" /></mesh>
    <mesh position={[-21.5, WORLD_SURFACE_Y + 0.12, 12.5]} castShadow receiveShadow><boxGeometry args={[5.1, 0.22, 4.8]} /><primitive object={agedWoodMaterial} attach="material" /></mesh>
    {Array.from({ length: 8 }, (_, index) => <mesh key={index} position={[-23.8 + index * 0.66, WORLD_SURFACE_Y + 0.28, 12.5]} castShadow material={DARK_WOOD}><boxGeometry args={[0.58, 0.12, 4.8]} /></mesh>)}
    {[-1, 1].map(side => <group key={side} position={[-21.5, WORLD_SURFACE_Y + 0.75, 12.5 + side * 2.0]}>
      <mesh position={[-2.3, 0, 0]} material={agedWoodMaterial}><boxGeometry args={[0.12, 1.4, 0.12]} /></mesh>
      <mesh position={[2.3, 0, 0]} material={agedWoodMaterial}><boxGeometry args={[0.12, 1.4, 0.12]} /></mesh>
      <mesh material={agedWoodMaterial}><boxGeometry args={[4.7, 0.12, 0.12]} /></mesh>
    </group>)}
    {VILLAGE_PLOTS.filter(plot => plot.village !== 'basse_rive').map(plot => <Field key={plot.id} center={[plot.center[0], 0, plot.center[1]]} rows={plot.rows} columns={plot.columns} />)}
    {REGIONAL_HOUSES.map((building, index) => <House key={building.id} position={[building.position[0], 0, building.position[1]]} scale={building.scale} yaw={building.yaw}
      roof={building.village === 'val_morne' ? ['#7b7652', '#8a7650', '#6f7650', '#77694a', '#8b7954'][index] ?? '#7b7652' : ['#77705b', '#706c58', '#8a7858'][index - 5] ?? '#77705b'}
      warm={building.village === 'val_morne'} variant={building.village === 'val_morne' ? 'farm' : 'builder'} playerPosition={playerPosition} />)}
    <Windmill position={[...roadPointToWorld('val_morne', [-25, 15]).map((value, index) => index === 0 ? value : 0), roadPointToWorld('val_morne', [-25, 15])[1]] as [number, number, number]} />
    <VillageSign position={[...roadPointToWorld('val_morne', [-31, 11]).map((value, index) => index === 0 ? value : 0), roadPointToWorld('val_morne', [-31, 11])[1]] as [number, number, number]} name="VAL-MORNE" subtitle="AGRICULTURE · TEILLAGE · SÉCHAGE" color="#536c3d" />
    <RegionalIndustry />
    <EmploymentHallBuildings />
    <VillageSign position={[...roadPointToWorld('hautes_tiges', [31, -12]).map((value, index) => index === 0 ? value : 0), roadPointToWorld('hautes_tiges', [31, -12])[1]] as [number, number, number]} name="HAUTES-TIGES" subtitle="CHANVRELIME · CONSTRUCTION" color="#665f49" />
    <group position={[...roadPointToWorld('hautes_tiges', [36, -28]).map((value, index) => index === 0 ? value : WORLD_SURFACE_Y), roadPointToWorld('hautes_tiges', [36, -28])[1]] as [number, number, number]}> 
      {[-1.2, 0, 1.2].map((x, index) => <group key={x} position={[x, 0, 0]}>
        <mesh position={[0, 0.52, 0]} castShadow><cylinderGeometry args={[0.52, 0.62, 0.92, 12]} /><primitive object={index === 1 ? STONE : hempcreteMaterial} attach="material" /></mesh>
        <mesh position={[0, 1.0, 0]}><torusGeometry args={[0.49, 0.065, 8, 18]} /><primitive object={agedWoodMaterial} attach="material" /></mesh>
        <mesh position={[0, 1.42, 0]}><cylinderGeometry args={[0.09, 0.1, 0.32, 10]} /><primitive object={METAL} attach="material" /></mesh>
      </group>)}
      <mesh position={[0, 2.1, -0.5]} castShadow><boxGeometry args={[3.6, 0.16, 1.7]} /><primitive object={agedWoodMaterial} attach="material" /></mesh>
    </group>
    <TreeCluster center={[...roadPointToWorld('val_morne', [-46, 3]).map((value, index) => index === 0 ? value : 0), roadPointToWorld('val_morne', [-46, 3])[1]] as [number, number, number]} count={14} />
    <TreeCluster center={[...roadPointToWorld('hautes_tiges', [47, 4]).map((value, index) => index === 0 ? value : 0), roadPointToWorld('hautes_tiges', [47, 4])[1]] as [number, number, number]} count={12} />
    <TreeCluster center={[0, 0, -39]} count={14} />
    <VillageSign position={[-11, 0, 0]} name="BASSE-RIVE" subtitle="ARTISANAT · MARCHÉ · TISSAGE" color="#42684b" />
    <RegionalResidents playerPosition={playerPosition} />
    {/* Open-world collision bounds use the same metre contract as the road graph. */}
    <RigidBody type="fixed" colliders={false}>
      <CuboidCollider args={[OPEN_WORLD_BOUNDS.width / 2, 0.15, OPEN_WORLD_BOUNDS.depth / 2]} position={[0, WORLD_SURFACE_Y - 0.15, 0]} />
      <CuboidCollider args={[OPEN_WORLD_BOUNDS.width / 2, 3, 0.35]} position={[0, WORLD_SURFACE_Y + 3, OPEN_WORLD_BOUNDS.minZ]} />
      <CuboidCollider args={[OPEN_WORLD_BOUNDS.width / 2, 3, 0.35]} position={[0, WORLD_SURFACE_Y + 3, OPEN_WORLD_BOUNDS.maxZ]} />
      <CuboidCollider args={[0.35, 3, OPEN_WORLD_BOUNDS.depth / 2]} position={[OPEN_WORLD_BOUNDS.minX, WORLD_SURFACE_Y + 3, 0]} />
      <CuboidCollider args={[0.35, 3, OPEN_WORLD_BOUNDS.depth / 2]} position={[OPEN_WORLD_BOUNDS.maxX, WORLD_SURFACE_Y + 3, 0]} />
    </RigidBody>
  </>;
}
