import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { useGameStore } from '../core/store';
import type { Resident, Shipment } from '../simulation/villages';
import { pointOnRoadPath, type RoadPoint } from '../simulation/roadNetwork';
import { createShipmentMotionState, sampleShipmentVisualProgress } from '../simulation/shipmentMotion';
import { WORLD_HOUR_SECONDS } from '../simulation/simulationClock';
import { findVillageRoadPath } from '../simulation/roadRouting';
import { BASSE_RIVE_SOLID_OBSTACLES, VILLAGE_BUILDINGS, VILLAGE_PLOTS, getResidentStation } from '../simulation/villageLayout';
import { releaseResidentCrowdActor, resolveResidentCrowdTarget, residentRoutinePose, updateResidentCrowdCorrection } from '../simulation/npcRoutines';
import { advanceResidentJourney, assignResidentWorkSlots, buildResidentJourney, createResidentMotionState } from '../simulation/residentTravel';
import { agedWoodMaterial, hempcreteMaterial, soilMaterial, thatchMaterial } from '../systems/assets/proceduralMaterials';
import { WORLD_SURFACE_Y } from '../systems/assets/scaleContract';
import { isWithinWorldLod, WORLD_LOD } from '../systems/diagnostics/worldLod';
import { isObjectHierarchyVisible } from '../systems/camera/cameraOcclusion';
import { PlantField } from './PlantField';
import { RegionalVillages, regionalResidentAnchor } from './RegionalVillages';
import { BasseRiveQuarter } from './BasseRiveQuarter';
import { CART_VISUAL, cartRootHeight, safeCartWheelAngularSpeed, createCartWheelLayout } from '../simulation/cartVisual';
import { VillagerAvatar } from '../entities/npcs/VillagerAvatar';
import { crossedPortal, WORLD_PORTALS, workshopAt } from './worldNavigation';
import { BUD_BACKPACK_ID, BASSE_RIVE_COURIER_ACTOR_ID, BASSE_RIVE_COURIER_BASKET_ID, BASSE_RIVE_SCRAP_HAUL_JOB_ID, REPAIR_BENCH_INPUT_ID, REPAIR_BENCH_OUTPUT_ID, REPAIR_BENCH_TOOLS_ID, REPAIR_RELAY_SOCKET_ID, REPAIR_WRENCH_ITEM_ID, SCRAP_WORLD_ITEM_ID } from '../simulation/physicalWorldFactory';
import { HEMP_FRESH_STALK_DEFINITION_ID, HEMP_PLOT_ID, HEMP_RAW_SEED_DEFINITION_ID, HEMP_SEED_WORLD_ITEM_ID } from '../simulation/physicalAgriculture';
import {
  HEMP_SEED_PROCESSING_POSITIONS, HEMP_SEED_CLEANER_ID, HEMP_SEED_DEHULLER_ID, HEMP_SEED_OIL_PRESS_ID,
  HEMP_SEED_BUTTER_MILL_ID, HEMP_SEED_PROTEIN_MILL_ID, HEMP_SEED_HULL_MILL_ID, HEMP_SEED_KITCHEN_ID,
  HEMP_SEED_OIL_ID, HEMP_SEED_BUTTER_ID, HEMP_SEED_PROTEIN_FLOUR_ID, HEMP_SEED_GALETTE_ID, HEMP_PAPER_WATER_RESERVOIR_ID,
  HEMP_STALK_RETTING_ID, HEMP_STALK_DRYER_ID, HEMP_STALK_DECORTICATOR_ID, HEMP_STALK_SCUTCHER_ID, HEMP_STALK_HACKLER_ID,
  HEMP_YARN_SPINNER_ID, HEMP_CORDAGE_TWISTER_ID, HEMP_TOW_CARDER_ID, HEMP_PAPER_PULP_VAT_ID, HEMP_PAPER_FORMER_ID,
  HEMP_RETTED_STALK_ID, HEMP_DRY_STALK_ID, HEMP_TOW_FIBRE_ID,
  HEMP_DECORTICATION_HURD_ID,
} from '../simulation/physicalHempIndustry';
import { HEMP_LIME_BINDER_PALLET_ID, HEMP_LIME_HURD_CLEANER_ID, HEMP_LIME_MIXER_ID, HEMP_LIME_PRESS_ID, HEMP_LIME_CURING_ID, HEMP_LIME_WATER_RESERVOIR_ID, HEMP_LIME_SITE_STAGING_ID, HEMP_LIME_WALL_SITE_ID, HEMP_LIME_WET_BLOCK_ID, HEMP_LIME_CURED_BLOCK_ID } from '../simulation/physicalHempConstruction';
import { HEMP_LIME_CONSTRUCTION_LAYOUT } from '../simulation/physicalHempConstructionLayout';
import { PHYSICAL_LIME_QUARRY_PICKAXE_ID, PHYSICAL_LIME_QUARRY_TOOLS_ID, PHYSICAL_LIME_QUARRY_OUTPUT_ID, PHYSICAL_LIME_CRUSHER_ID, PHYSICAL_LIME_KILN_ID, PHYSICAL_LIME_SLACKER_ID, PHYSICAL_LIME_GRINDER_ID, PHYSICAL_LIME_FUEL_QUARANTINE_ID, PHYSICAL_LIME_FUEL_DRYER_ID, PHYSICAL_LIME_FUEL_REJECT_ID, PHYSICAL_LIME_MAINTENANCE_STORES_ID } from '../simulation/physicalLimeIndustry';
import { PHYSICAL_LIME_INDUSTRY_LAYOUT } from '../simulation/physicalLimeIndustryLayout';
import { BASSE_RIVE_HEMP_MARKET_CONTAINER_ID, BASSE_RIVE_HEMP_MARKET_POSITION } from '../simulation/physicalHempCommerce';
import { BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_CONTAINER_ID, BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_POSITION } from '../simulation/physicalHouseholdGoods';
import { getHempSeedStationLayout } from '../simulation/physicalHempIndustryLayout';
import { PHYSICAL_COMPOST_EQUIPMENT_CONTAINER_ID, PHYSICAL_COMPOST_EQUIPMENT_INTERACTION_POSITION, PHYSICAL_COMPOST_EQUIPMENT_POSITION, PHYSICAL_COMPOST_ITEM_ID, PHYSICAL_COMPOST_STATION_ID, PHYSICAL_COMPOST_TARGET_MOISTURE_PERCENT, PHYSICAL_COMPOST_WATER_ITEM_ID, PHYSICAL_COMPOST_WATER_VESSEL_ID } from '../simulation/physicalOrganicCompost';
import { getPhysicalHouseholdPantryLayout } from '../simulation/physicalHouseholdPantryLayout';
import { getPhysicalHouseholdDiningSeat, PHYSICAL_HOUSEHOLD_DINING_BENCHES, PHYSICAL_HOUSEHOLD_DINING_TABLE_BOUNDS, PHYSICAL_HOUSEHOLD_DINING_TABLE_POSITION } from '../simulation/physicalHouseholdDiningLayout';


const CART_WHEELS = createCartWheelLayout();
const CART_WHEEL_GEOMETRY = new THREE.CylinderGeometry(CART_VISUAL.wheelRadius, CART_VISUAL.wheelRadius, CART_VISUAL.wheelWidth, 14);
const CART_CARAVAN_BODY_GEOMETRY = new THREE.BoxGeometry(1.15, CART_VISUAL.bodyHeight, 0.72);
const CART_BODY_GEOMETRY = new THREE.BoxGeometry(CART_VISUAL.bodyWidth, CART_VISUAL.bodyHeight, CART_VISUAL.bodyLength);
const CART_RAIL_GEOMETRY = new THREE.BoxGeometry(0.84, 0.07, 0.58);
const CART_CARGO_RAIL_GEOMETRY = new THREE.BoxGeometry(0.62, 0.035, 0.52);
const CART_CARGO_SIDE_RAIL_GEOMETRY = new THREE.BoxGeometry(0.035, 0.38, 0.025);
const CART_HUB_GEOMETRY = new THREE.CylinderGeometry(0.062, 0.062, CART_VISUAL.wheelWidth + 0.025, 10);
const CART_TIRE_MATERIAL = new THREE.MeshStandardMaterial({ color: '#24231f', roughness: 0.98 });
const CART_HUB_MATERIAL = new THREE.MeshStandardMaterial({ color: '#805b39', roughness: 0.88 });
const CART_BODY_MATERIAL = new THREE.MeshStandardMaterial({ color: '#61482f', roughness: 0.96 });
const CART_RAIL_MATERIAL = new THREE.MeshStandardMaterial({ color: '#715638', roughness: 0.95 });
const DINING_PLATE_MATERIAL = new THREE.MeshStandardMaterial({ color: '#e5d8bd', roughness: 0.82 });
const DINING_FOOD_MATERIAL = new THREE.MeshStandardMaterial({ color: '#b98342', roughness: 0.94 });
const DINING_FOOD_TOP_MATERIAL = new THREE.MeshStandardMaterial({ color: '#d8b978', roughness: 0.9 });

/** Each wheel has its own axle pivot; wheel positions remain fixed relative to the chassis. */
function CartWheels({ linearSpeed }: { linearSpeed: number }) {
  const wheelPivots = useRef<Array<THREE.Group | null>>([]);
  useFrame((_, delta) => {
    const rotation = safeCartWheelAngularSpeed(linearSpeed);
    for (const pivot of wheelPivots.current) {
      if (pivot) pivot.rotation.x -= rotation * delta;
    }
  });
  return <group dispose={null}>
    {CART_WHEELS.map((wheel, index) => <group
      key={wheel.id}
      ref={node => { wheelPivots.current[index] = node; }}
      position={wheel.position}
    >
      <mesh geometry={CART_WHEEL_GEOMETRY} material={CART_TIRE_MATERIAL} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow dispose={null} />
      <mesh geometry={CART_HUB_GEOMETRY} material={CART_HUB_MATERIAL} rotation={[0, 0, Math.PI / 2]} castShadow dispose={null} />
    </group>)}
  </group>;
}

function CaravanVisual() {
  const group = useRef<THREE.Group>(null);
  const started = useRef(0);
  const routeKey = useRef('');
  const caravan = useGameStore(state => state.economy.caravan);
  const roadCondition = useGameStore(state => state.economy.community.roadCondition);
  const route = useMemo(() => findVillageRoadPath(caravan.from, caravan.to, roadCondition ?? {}, { mode: 'cart' }), [caravan.from, caravan.to, roadCondition]);
  useFrame(({ clock }) => {
    const cart = group.current;
    if (!cart) return;
    if (!caravan.active || !route || route.legs.length === 0) { cart.visible = false; routeKey.current = ''; return; }
    const key = `${caravan.from}-${caravan.to}-${caravan.good}-${caravan.trips}`;
    if (key !== routeKey.current) { routeKey.current = key; started.current = clock.elapsedTime; }
    const progress = Math.min(1, (clock.elapsedTime - started.current) / 5.2);
    const point = pointOnRoadPath(route.edgeIds, progress, route.legs.map(leg => leg.forward));
    if (!point) { cart.visible = false; return; }
    cart.position.set(point.x, cartRootHeight(WORLD_SURFACE_Y), point.z);
    cart.rotation.y = point.yaw;
    cart.visible = true;
  });
  const wheelLinearSpeed = route?.distance ? route.distance / 5.2 : 0.58;
  return <group ref={group} visible={false}>
    <mesh castShadow receiveShadow position={[0, CART_VISUAL.bodyCenterY, 0]} geometry={CART_CARAVAN_BODY_GEOMETRY} material={CART_BODY_MATERIAL} dispose={null} />
    <mesh castShadow position={[0, .79, 0]}>
      <boxGeometry args={[.78, .5, .56]} />
      <meshStandardMaterial color={caravan.good === 'ble' ? '#c5a45f' : '#b98754'} roughness={.95} />
    </mesh>
    <CartWheels linearSpeed={wheelLinearSpeed} />
  </group>;
}

function VillageTradeCart({ shipment, playerPosition }: { shipment: Shipment; playerPosition: MutableRefObject<[number, number, number]> }) {
  const ref = useRef<THREE.Group>(null);
  const cargo = useRef<THREE.Group>(null);
  const motion = useRef(createShipmentMotionState());
  const initialCargoScale = useRef(shipment.returning ? 0 : 1).current;
  const cargoColor = shipment.good.includes('chanvre') || shipment.good === 'fibre' || shipment.good === 'chenevotte'
    ? '#9aa76a'
    : shipment.good === 'papier' || shipment.good === 'toile'
      ? '#d0c7a6'
      : '#bd9562';
  const wheelLinearSpeed = shipment.roadDistance > 0 && shipment.duration > 0
    ? shipment.roadDistance / (shipment.duration * WORLD_HOUR_SECONDS)
    : 0.54;
  useFrame(({ clock }, delta) => {
    const cart = ref.current;
    if (!cart) return;
    const progress = sampleShipmentVisualProgress(motion.current, shipment, clock.elapsedTime, WORLD_HOUR_SECONDS);
    const point = pointOnRoadPath(shipment.roadEdgeIds, progress, shipment.roadDirections);
    if (!point) { cart.visible = false; return; }
    const viewer = playerPosition.current;
    const near = isWithinWorldLod({ x: point.x, z: point.z }, { x: viewer[0], z: viewer[2] }, WORLD_LOD.shipmentRadius);
    cart.visible = near;
    if (!near) return;
    // Road height is the shared world contact plane. No bobbing or negative root offset:
    // neither the hull nor the wheels can acquire a fake vertical impulse.
    cart.position.set(point.x, cartRootHeight(WORLD_SURFACE_Y), point.z);
    cart.rotation.y = point.yaw;
    if (cargo.current) {
      const targetScale = shipment.returning ? 0 : 1;
      const currentScale = cargo.current.scale.y;
      cargo.current.scale.set(1, currentScale + (targetScale - currentScale) * (1 - Math.exp(-delta * 9)), 1);
      cargo.current.visible = cargo.current.scale.y > .025;
    }
  });
  return <group ref={ref}>
    <mesh castShadow receiveShadow position={[0, CART_VISUAL.bodyCenterY, 0]} geometry={CART_BODY_GEOMETRY} material={CART_BODY_MATERIAL} dispose={null} />
    <mesh position={[0, .25, 0]} geometry={CART_RAIL_GEOMETRY} material={CART_RAIL_MATERIAL} dispose={null} />
    <group ref={cargo} position={[0, .65, 0]} scale={[1, initialCargoScale, 1]} visible={initialCargoScale > 0}>
      <mesh castShadow>
        <boxGeometry args={[.58, .36, .48]} />
        <meshStandardMaterial color={cargoColor} roughness={.95} />
      </mesh>
      <mesh position={[0, .19, 0]} geometry={CART_CARGO_RAIL_GEOMETRY} material={CART_RAIL_MATERIAL} dispose={null} />
      <mesh position={[0, .02, .25]} geometry={CART_CARGO_SIDE_RAIL_GEOMETRY} material={CART_RAIL_MATERIAL} dispose={null} />
    </group>
    <CartWheels linearSpeed={wheelLinearSpeed} />
  </group>;
}
function VillageConvoys({ playerPosition }: { playerPosition: MutableRefObject<[number, number, number]> }) {
  const shipments = useGameStore(state => state.economy.community.shipments);
  return <group>{shipments.map(shipment => <VillageTradeCart key={shipment.id} shipment={shipment} playerPosition={playerPosition} />)}</group>;
}

function HempField({ position = [-9, 0, -19], rows = 5, columns = 7 }: { position?: [number, number, number]; rows?: number; columns?: number }) {
  const plants = useMemo(() => Array.from({ length: rows * columns }, (_, index) => ({
    x: (index % columns - (columns - 1) / 2) * 0.82,
    z: (Math.floor(index / columns) - (rows - 1) / 2) * 0.9,
    scale: 0.82 + (index % 4) * 0.1,
  })), [rows, columns]);
  return <group position={position}>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, WORLD_SURFACE_Y + .002, 0]}>
      <planeGeometry args={[columns * .82 + .9, rows * .9 + .9]} />
      <primitive object={soilMaterial} attach="material" />
    </mesh>
    <PlantField plants={plants} floorY={WORLD_SURFACE_Y} />
  </group>;
}

function BudBanner(){return <group position={[0,WORLD_SURFACE_Y,-1.2]}>
 <mesh castShadow position={[0,1.8,0]}><cylinderGeometry args={[.045,.065,3.6,8]}/><meshStandardMaterial color="#70553a" roughness={1}/></mesh>
 <mesh castShadow position={[.62,2.95,0]}><boxGeometry args={[1.25,.86,.055]}/><meshStandardMaterial color="#315d3b" roughness={.9} side={THREE.DoubleSide}/></mesh>
 <mesh position={[.62,2.95,.04]}><sphereGeometry args={[.2,12,10]}/><meshStandardMaterial color="#c3d99a" emissive="#567b3d" emissiveIntensity={.3}/></mesh>
 <mesh position={[.62,2.95,.07]} rotation={[0,0,.7]}><coneGeometry args={[.1,.42,5]}/><meshStandardMaterial color="#c3d99a"/></mesh>
 </group>;}
function MarketStall(){return <group position={[-3,0,-2]}>
 <mesh castShadow position={[0,.62,0]}><boxGeometry args={[2.1,.18,1.05]}/><primitive object={agedWoodMaterial} attach="material"/></mesh>
 {[-.86,.86].flatMap(x=>[-.39,.39].map(z=><mesh key={`${x}-${z}`} castShadow position={[x,.225,z]}><boxGeometry args={[.09,.61,.09]}/><primitive object={agedWoodMaterial} attach="material"/></mesh>))}
 {[-.86,.86].map(x=><mesh key={x} position={[x,.95,0]}><cylinderGeometry args={[.045,.055,.7,6]}/><primitive object={agedWoodMaterial} attach="material"/></mesh>)}
 <mesh position={[0,1.34,0]} rotation={[0,0,.03]}><boxGeometry args={[2.35,.13,1.25]}/><primitive object={thatchMaterial} attach="material"/></mesh>
 <mesh position={[0,.77,.56]}><boxGeometry args={[1.8,.26,.04]}/><primitive object={agedWoodMaterial} attach="material"/></mesh>
 </group>;}
function HempWorkshopProps(){return <group>
 <group position={[3.8,-.135,-5.6]}>
  <mesh castShadow position={[0,.38,0]}><cylinderGeometry args={[.52,.62,.65,10]}/><primitive object={hempcreteMaterial} attach="material"/></mesh>
  <mesh position={[0,.76,0]}><torusGeometry args={[.48,.06,8,18]}/><primitive object={agedWoodMaterial} attach="material"/></mesh>
  <mesh position={[0,1.05,0]}><cylinderGeometry args={[.06,.06,.65,8]}/><primitive object={agedWoodMaterial} attach="material"/></mesh>
 </group>
 {[-1,0,1].map((x,i)=><group key={x} position={[10+x*.5,.22,3.5]} rotation={[0,0,.1*i]}><mesh rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.22,.22,.85,10]}/><primitive object={agedWoodMaterial} attach="material"/></mesh><mesh rotation={[0,0,Math.PI/2]}><torusGeometry args={[.22,.035,6,12]}/><primitive object={agedWoodMaterial} attach="material"/></mesh><mesh position={[0,-.26,0]}><boxGeometry args={[.9,.08,.56]}/><primitive object={agedWoodMaterial} attach="material"/></mesh></group>)}
 </group>;}

function AnimatedVillager({ resident, index, workPoint, playerPosition }: { resident: Resident; index: number; workPoint: RoadPoint; playerPosition: MutableRefObject<[number, number, number]> }) {
  const ref = useRef<THREE.Group>(null);
  const locomotion = useRef(0);
  const workActive = useRef(false);
  const carrying = useRef(false);
  const eatingPose = useRef(false);
  const taskMotion = useRef({ key: '', startedAt: 0 });
  const stage = resident.workTask?.stage;
  const activityPaused = /pause|mange|dort|repose|discute|échange/.test(resident.activity.toLocaleLowerCase('fr'));
  const workActivityReady = !activityPaused && (stage === 'operating' || (!resident.workTask && /travaille|entretient|inspecte/.test(resident.activity.toLocaleLowerCase('fr'))));
  const carryingReady = !activityPaused && (stage === 'collecting' || stage === 'hauling_in' || stage === 'hauling_out');
  const meetResident = useGameStore(state => state.meetResident);
  const courierActor = useGameStore(state => resident.id === 'mireille-mendiante' ? state.physicalWorld.actors[BASSE_RIVE_COURIER_ACTOR_ID] ?? null : null);
  const courierJob = useGameStore(state => resident.id === 'mireille-mendiante' ? state.physicalWorld.haulingJobs?.[BASSE_RIVE_SCRAP_HAUL_JOB_ID] ?? null : null);
  const mealJourney = useGameStore(state => state.physicalWorld.householdFood?.residents[resident.id]?.mealJourney ?? null);
  const mealSeat = mealJourney ? getPhysicalHouseholdDiningSeat(mealJourney.seatId) : undefined;
  const mealActor = useGameStore(state => state.physicalWorld.actors[`resident:${resident.id}`] ?? null);
  const compostWorker = useGameStore(state => {
    const job = Object.values(state.physicalWorld.organicCompost?.workerJobs ?? {}).find(candidate =>
      candidate.residentId === resident.id && ['to-equipment', 'to-well', 'to-compost', 'return-equipment'].includes(candidate.phase));
    if (!job) return null;
    const actor = state.physicalWorld.actors[job.actorId];
    const bag = state.physicalWorld.containers[job.workerContainerId];
    const carried = bag?.itemIds.map(id => state.physicalWorld.items[id]).find(item =>
      !!item && (item.id === job.toolItemId || item.id === job.waterVesselItemId || item.id === job.waterItemId));
    return actor ? { job, actor, carriedItem: carried ? {
      itemId: carried.id, definitionId: carried.definitionId, quantity: carried.quantity,
    } : null } : null;
  });
  const constructionWorker = useGameStore(state => {
    const job = Object.values(state.physicalWorld.constructionWorkerJobs ?? {}).find(candidate =>
      candidate.residentId === resident.id && ['to-staging', 'to-site'].includes(candidate.phase));
    if (!job) return null;
    const actor = state.physicalWorld.actors[job.actorId];
    const bag = state.physicalWorld.containers[job.workerContainerId];
    const carried = bag?.itemIds.map(id => state.physicalWorld.items[id]).find(item => item?.id === job.itemId);
    return actor ? { job, actor, carriedItem: carried ? {
      itemId: carried.id, definitionId: carried.definitionId, quantity: carried.quantity,
    } : null } : null;
  });
  const limeQuarryWorker = useGameStore(state => {
    const job = Object.values(state.physicalWorld.limeIndustry?.workerJobs ?? {}).find(candidate =>
      candidate.residentId === resident.id && ['to-tools', 'to-face', 'mining', 'return-tools', 'blocked'].includes(candidate.phase));
    if (!job) return null;
    const actor = state.physicalWorld.actors[job.actorId];
    const bag = state.physicalWorld.containers[job.workerContainerId];
    const carried = bag?.itemIds.map(id => state.physicalWorld.items[id]).find(item => item?.id === job.toolItemId
      && item.definitionId === PHYSICAL_LIME_QUARRY_PICKAXE_ID);
    return actor ? { job, actor, carriedItem: carried ? {
      itemId: carried.id, definitionId: carried.definitionId, quantity: carried.quantity,
    } : null } : null;
  });
  const mealTrayItem = useGameStore(state => {
    const journey = state.physicalWorld.householdFood?.residents[resident.id]?.mealJourney;
    if (!journey) return null;
    const tray = state.physicalWorld.containers[journey.trayContainerId];
    const item = tray?.itemIds.map(id => state.physicalWorld.items[id]).find(candidate => !!candidate);
    return item ? { itemId: item.id, definitionId: item.definitionId, quantity: item.quantity } : null;
  });
  const carriedItem = useGameStore(state => {
    if (resident.id !== 'mireille-mendiante') return null;
    const job = state.physicalWorld.haulingJobs?.[BASSE_RIVE_SCRAP_HAUL_JOB_ID];
    const item = job ? state.physicalWorld.items[job.itemId] : undefined;
    return item?.location.kind === 'container' && item.location.containerId === BASSE_RIVE_COURIER_BASKET_ID
      ? { itemId: item.id, definitionId: item.definitionId, quantity: item.quantity }
      : null;
  });
  const initialCourierPosition = useRef<[number, number] | null>(null);
  if (courierActor && initialCourierPosition.current === null) initialCourierPosition.current = [courierActor.position.x, courierActor.position.z];
  useEffect(() => () => releaseResidentCrowdActor(resident.id), [resident.id]);
  const station = getResidentStation('basse_rive', index);
  const journey = useMemo(() => buildResidentJourney(resident, station.position, workPoint), [resident.id, resident.home, resident.village, resident.workplace, station.id, workPoint[0], workPoint[1]]);
  const motion = useMemo(() => createResidentMotionState(resident.activity, resident.lifeStage, journey), [journey]);
  const start = resident.id === 'mireille-mendiante' ? (initialCourierPosition.current ?? journey?.home ?? station.position) : (journey?.home ?? station.position);
  const [x, z] = start;
  useFrame(({ clock }, delta) => {
    const actor = ref.current;
    if (!actor) return;
    const player = playerPosition.current;
    const near = isWithinWorldLod({ x: actor.position.x, z: actor.position.z }, { x: player[0], z: player[2] }, WORLD_LOD.residentRadius);
    actor.visible = near;
    if (!near) { locomotion.current = 0; releaseResidentCrowdActor(resident.id); return; }
    if (mealJourney && mealActor) {
      releaseResidentCrowdActor(resident.id);
      const dx = mealActor.position.x - actor.position.x;
      const dz = mealActor.position.z - actor.position.z;
      const distance = Math.hypot(dx, dz);
      const moving = mealJourney.status !== 'eating' && distance > 0.035;
      const smoothing = 1 - Math.exp(-delta * (mealJourney.status === 'eating' ? 3.5 : 7));
      actor.position.x += dx * smoothing;
      actor.position.z += dz * smoothing;
      actor.position.y = WORLD_SURFACE_Y + (moving ? .008 : 0);
      locomotion.current = moving ? Math.min(1.25, Math.max(.45, distance / Math.max(.001, delta) * .22)) : 0;
      carrying.current = !!mealTrayItem && mealJourney.status !== 'eating';
      workActive.current = false;
      eatingPose.current = mealJourney.status === 'eating';
      const yaw = mealJourney.status === 'eating' ? (mealSeat?.heading ?? mealActor.heading ?? actor.rotation.y)
        : distance > .035 ? Math.atan2(dx, dz) : (mealActor.heading ?? actor.rotation.y);
      const angleDelta = Math.atan2(Math.sin(yaw - actor.rotation.y), Math.cos(yaw - actor.rotation.y));
      actor.rotation.y += angleDelta * (1 - Math.exp(-delta * 7));
      return;
    }
    eatingPose.current = false;
    if (limeQuarryWorker) {
      releaseResidentCrowdActor(resident.id);
      const dx = limeQuarryWorker.actor.position.x - actor.position.x;
      const dz = limeQuarryWorker.actor.position.z - actor.position.z;
      const distance = Math.hypot(dx, dz);
      const moving = distance > 0.035;
      const smoothing = 1 - Math.exp(-delta * 7);
      actor.position.x += dx * smoothing;
      actor.position.z += dz * smoothing;
      actor.position.y = WORLD_SURFACE_Y + (moving ? .008 : 0);
      locomotion.current = moving ? Math.min(1.25, Math.max(.45, distance / Math.max(.001, delta) * .22)) : 0;
      carrying.current = !!limeQuarryWorker.carriedItem;
      workActive.current = !moving && limeQuarryWorker.job.phase === 'mining';
      eatingPose.current = false;
      const yaw = moving ? Math.atan2(dx, dz) : (limeQuarryWorker.actor.heading ?? actor.rotation.y);
      const angleDelta = Math.atan2(Math.sin(yaw - actor.rotation.y), Math.cos(yaw - actor.rotation.y));
      actor.rotation.y += angleDelta * (1 - Math.exp(-delta * 7));
      return;
    }
    if (constructionWorker) {
      releaseResidentCrowdActor(resident.id);
      const dx = constructionWorker.actor.position.x - actor.position.x;
      const dz = constructionWorker.actor.position.z - actor.position.z;
      const distance = Math.hypot(dx, dz);
      const moving = distance > 0.035;
      const smoothing = 1 - Math.exp(-delta * 7);
      actor.position.x += dx * smoothing;
      actor.position.z += dz * smoothing;
      actor.position.y = WORLD_SURFACE_Y + (moving ? .008 : 0);
      locomotion.current = moving ? Math.min(1.25, Math.max(.45, distance / Math.max(.001, delta) * .22)) : 0;
      carrying.current = !!constructionWorker.carriedItem;
      workActive.current = false;
      eatingPose.current = false;
      const yaw = moving ? Math.atan2(dx, dz) : (constructionWorker.actor.heading ?? actor.rotation.y);
      const angleDelta = Math.atan2(Math.sin(yaw - actor.rotation.y), Math.cos(yaw - actor.rotation.y));
      actor.rotation.y += angleDelta * (1 - Math.exp(-delta * 7));
      return;
    }
    if (compostWorker) {
      releaseResidentCrowdActor(resident.id);
      const dx = compostWorker.actor.position.x - actor.position.x;
      const dz = compostWorker.actor.position.z - actor.position.z;
      const distance = Math.hypot(dx, dz);
      const moving = distance > 0.035;
      const smoothing = 1 - Math.exp(-delta * 7);
      actor.position.x += dx * smoothing;
      actor.position.z += dz * smoothing;
      actor.position.y = WORLD_SURFACE_Y + (moving ? .008 : 0);
      locomotion.current = moving ? Math.min(1.25, Math.max(.45, distance / Math.max(.001, delta) * .22)) : 0;
      carrying.current = !!compostWorker.carriedItem;
      workActive.current = !moving && compostWorker.job.phase === 'to-compost';
      eatingPose.current = false;
      const yaw = moving ? Math.atan2(dx, dz) : (compostWorker.actor.heading ?? actor.rotation.y);
      const angleDelta = Math.atan2(Math.sin(yaw - actor.rotation.y), Math.cos(yaw - actor.rotation.y));
      actor.rotation.y += angleDelta * (1 - Math.exp(-delta * 7));
      return;
    }
    if (resident.id === 'mireille-mendiante' && courierActor) {
      releaseResidentCrowdActor(resident.id);
      const dx = courierActor.position.x - actor.position.x;
      const dz = courierActor.position.z - actor.position.z;
      const distance = Math.hypot(dx, dz);
      const moving = (courierJob?.phase === 'to-source' || courierJob?.phase === 'to-destination') && distance > 0.035;
      const step = moving ? Math.min(distance, Math.max(0, delta) * 0.9) : 0;
      if (step > 0 && distance > 1e-5) {
        actor.position.x += dx / distance * step;
        actor.position.z += dz / distance * step;
      }
      actor.position.y = WORLD_SURFACE_Y + (moving ? 0.008 : 0);
      locomotion.current = moving ? 0.9 : 0;
      carrying.current = !!carriedItem;
      workActive.current = false;
      const yaw = distance > 0.035 ? Math.atan2(dx, dz) : (courierActor.heading ?? actor.rotation.y);
      const angleDelta = Math.atan2(Math.sin(yaw - actor.rotation.y), Math.cos(yaw - actor.rotation.y));
      actor.rotation.y += angleDelta * (1 - Math.exp(-delta * 7));
      return;
    }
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
      ? residentRoutinePose(workPoint, 'basse_rive', resident.id, clock.elapsedTime, resident.activity, resident.profession, taskElapsedSeconds)
      : commute.travelling && commute.pose
        ? { ...commute.pose, speed: 0.92 }
        : commute.destination === 'work'
          ? residentRoutinePose(workPoint, 'basse_rive', resident.id, clock.elapsedTime, resident.activity, resident.profession, taskElapsedSeconds)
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
    <VillagerAvatar profession={resident.profession} activity={limeQuarryWorker ? (limeQuarryWorker.job.phase === 'mining' ? 'extrait du calcaire' : 'travaille à la carrière') : constructionWorker ? (constructionWorker.job.phase === 'to-site' ? 'transporte un bloc chanvre-chaux' : 'va chercher un bloc au dépôt') : compostWorker ? 'entretient le compost' : mealJourney?.status === 'eating' ? 'mange à la table commune' : mealJourney ? 'rejoint la table commune avec son repas' : resident.activity}
      seed={resident.id} movementSpeed={locomotion} workActive={workActive} carrying={carrying}
      eating={eatingPose} seated={eatingPose} sittingForwardOffset={mealSeat?.sittingForwardOffset ?? 0}
      carriedItem={limeQuarryWorker?.carriedItem ?? constructionWorker?.carriedItem ?? compostWorker?.carriedItem ?? (mealJourney?.status === 'eating' ? undefined : mealTrayItem ?? carriedItem ?? undefined)}
      playerPosition={playerPosition} />
  </group>;
}

function ExtraVillagers({ playerPosition }: { playerPosition: MutableRefObject<[number, number, number]> }) {
  const allResidents = useGameStore(state => state.economy.community.residents);
  const residents = useMemo(() => allResidents.filter(resident => resident.village === 'basse_rive')
    .sort((a, b) => a.id.localeCompare(b.id, 'en')), [allResidents]);
  const rosterKey = residents.map(resident => `${resident.id}:${resident.village}:${resident.workplace}`).join('|');
  const fallbackStations = useMemo(
    () => new Map(residents.map((resident, index) => [resident.id, getResidentStation('basse_rive', index).position] as const)),
    [rosterKey],
  );
  const workAssignments = useMemo(() => assignResidentWorkSlots(residents, fallbackStations), [rosterKey, fallbackStations]);
  return <group>{residents.map((resident, index) => <AnimatedVillager key={resident.id} resident={resident} index={index}
    workPoint={workAssignments.get(resident.id)?.position ?? fallbackStations.get(resident.id)!}
    playerPosition={playerPosition} />)}</group>;
}

function Crate({ position }: { position: [number, number, number] }) {
  return <group position={[position[0], position[1]-.08, position[2]]}>
    <mesh castShadow position={[0, .45, 0]}><boxGeometry args={[1, .9, .8]} /><primitive object={agedWoodMaterial} attach="material" /></mesh>
    <mesh position={[0, .45, .405]}><boxGeometry args={[.9, .08, .025]} /><primitive object={agedWoodMaterial} attach="material" /></mesh>
  </group>;
}

/**
 * Fixed collision volumes for the legacy tavern/yard props only.
 * Homes and workshops are owned by BasseRiveQuarter; declaring them here as
 * well used to double their Rapier wall shells and made doorways feel blocked.
 */
function VillageSolids() {
  return <RigidBody type="fixed" colliders={false}>
    {BASSE_RIVE_SOLID_OBSTACLES.map(obstacle => <CuboidCollider key={obstacle.id}
      args={[obstacle.halfWidth, obstacle.halfHeight, obstacle.halfDepth]}
      position={[obstacle.position[0], WORLD_SURFACE_Y + obstacle.centerYOffset, obstacle.position[1]]} />)}
    {/* Elevated lintel does not affect ground-plane pedestrian navigation. */}
    <CuboidCollider args={[.55, .08, .07]} position={[0, WORLD_SURFACE_Y + 2.62, -6.45]} />
  </RigidBody>;
}

/** Shared 3D canteen table; seat targets and its solid footprint come from the same dining layout module. */
function CooperativeDiningTable() {
  const residentNeeds = useGameStore(state => state.physicalWorld.householdFood?.residents);
  const physicalItems = useGameStore(state => state.physicalWorld.items);
  const physicalContainers = useGameStore(state => state.physicalWorld.containers);
  const tableMeals = useMemo(() => Object.values(residentNeeds ?? {}).flatMap(need => {
    const journey = need.mealJourney;
    if (journey?.status !== 'eating') return [];
    const seat = getPhysicalHouseholdDiningSeat(journey.seatId);
    const tray = physicalContainers[journey.trayContainerId];
    const item = physicalItems[journey.itemId];
    if (!seat || !tray || !item || !tray.itemIds.includes(item.id)
        || item.location.kind !== 'container' || item.location.containerId !== tray.id) return [];
    return [{ itemId: item.id, definitionId: item.definitionId, trayContainerId: tray.id, seat, position: tray.position ?? PHYSICAL_HOUSEHOLD_DINING_TABLE_POSITION }];
  }), [physicalContainers, physicalItems, residentNeeds]);
  return <group position={[PHYSICAL_HOUSEHOLD_DINING_TABLE_POSITION.x, WORLD_SURFACE_Y, PHYSICAL_HOUSEHOLD_DINING_TABLE_POSITION.z]}
    userData={{ entityId: 'basse-rive-cooperative-dining-table', affordances: ['inspect', 'dine'], label: 'Table commune de Basse-Rive' }}>
    <mesh castShadow receiveShadow position={[0, .88, 0]}><boxGeometry args={[PHYSICAL_HOUSEHOLD_DINING_TABLE_BOUNDS.halfWidth * 2, .16, PHYSICAL_HOUSEHOLD_DINING_TABLE_BOUNDS.halfDepth * 2]} /><primitive object={agedWoodMaterial} attach="material" /></mesh>
    <mesh position={[0, .79, 0]}><boxGeometry args={[5.25, .08, .66]} /><meshStandardMaterial color="#806347" roughness={.94} /></mesh>
    {[-2.62, 2.62].flatMap(x => [-.36, .36].map(z => <mesh key={`${x}:${z}`} castShadow position={[x, .42, z]}>
      <boxGeometry args={[.15, .84, .15]} /><primitive object={agedWoodMaterial} attach="material" />
    </mesh>))}
    {PHYSICAL_HOUSEHOLD_DINING_BENCHES.map(bench => {
      const z = bench.position.z - PHYSICAL_HOUSEHOLD_DINING_TABLE_POSITION.z;
      return <group key={bench.id} position={[0, 0, z]}>
        <mesh castShadow receiveShadow position={[0, .49, 0]}><boxGeometry args={[bench.halfWidth * 2, .14, bench.halfDepth * 2]} /><meshStandardMaterial color="#76563a" roughness={.96} /></mesh>
        {[-bench.halfWidth + .22, bench.halfWidth - .22].map(x => <mesh key={x} castShadow position={[x, .25, 0]}>
          <boxGeometry args={[.12, .5, .26]} /><primitive object={agedWoodMaterial} attach="material" />
        </mesh>)}
      </group>;
    })}
    {tableMeals.map(meal => <group key={meal.itemId} position={[meal.position.x - PHYSICAL_HOUSEHOLD_DINING_TABLE_POSITION.x, meal.position.y - WORLD_SURFACE_Y, meal.position.z - PHYSICAL_HOUSEHOLD_DINING_TABLE_POSITION.z]}
      userData={{ entityId: meal.itemId, itemId: meal.itemId, trayContainerId: meal.trayContainerId, seatId: meal.seat.id, visualRole: 'resident-meal-on-table' }}>
      <mesh castShadow receiveShadow><cylinderGeometry args={[.19, .2, .025, 18]} /><primitive object={DINING_PLATE_MATERIAL} attach="material" /></mesh>
      {meal.definitionId === 'galette_chanvre' ? <>
        <mesh castShadow position={[0, .035, 0]}><cylinderGeometry args={[.135, .14, .045, 18]} /><primitive object={DINING_FOOD_MATERIAL} attach="material" /></mesh>
        <mesh position={[0, .061, 0]}><cylinderGeometry args={[.096, .1, .012, 16]} /><primitive object={DINING_FOOD_TOP_MATERIAL} attach="material" /></mesh>
      </> : <mesh castShadow position={[0, .055, 0]}><sphereGeometry args={[.105, 12, 8]} /><primitive object={DINING_FOOD_MATERIAL} attach="material" /></mesh>}
    </group>)}
  </group>;
}
export function GreenDistrict({ playerPosition, onReturn }: { playerPosition: MutableRefObject<[number, number, number]>; onReturn: () => void }) {
  const pressed = useRef(false);
  const returnRequested = useRef(false);
  const wrenchVisual = useRef<THREE.Group>(null);
  const physicalWorld = useGameStore(s => s.physicalWorld);
  const scrapItem = physicalWorld.items[SCRAP_WORLD_ITEM_ID];
  const scrapPosition = scrapItem?.location.kind === 'world' ? scrapItem.location.position : null;
  const scrapOnGround = scrapPosition !== null;
  const hempPlot = physicalWorld.agriculture?.plots[HEMP_PLOT_ID];
  const hempCrop = hempPlot?.cropId ? physicalWorld.agriculture?.crops[hempPlot.cropId] : undefined;
  const hempSeedItem = physicalWorld.items[HEMP_SEED_WORLD_ITEM_ID];
  const hempSeedPosition = hempSeedItem?.location.kind === 'world' ? hempSeedItem.location.position : null;
  const hempStalkItems = Object.values(physicalWorld.items).filter(item => item.definitionId === HEMP_FRESH_STALK_DEFINITION_ID && item.location.kind === 'world');
  const hempRawSeedItems = Object.values(physicalWorld.items).filter(item => item.definitionId === HEMP_RAW_SEED_DEFINITION_ID && item.location.kind === 'world');
  const collectHarvestedHempSeeds = useGameStore(s => s.collectHarvestedHempSeeds);
  const benchInputIds = physicalWorld.containers[REPAIR_BENCH_INPUT_ID]?.itemIds ?? [];
  const benchOutputIds = physicalWorld.containers[REPAIR_BENCH_OUTPUT_ID]?.itemIds ?? [];
  const benchToolIds = physicalWorld.containers[REPAIR_BENCH_TOOLS_ID]?.itemIds ?? [];
  const benchHasWrench = benchToolIds.includes(REPAIR_WRENCH_ITEM_ID) && !!physicalWorld.items[REPAIR_WRENCH_ITEM_ID];
  const benchWorkOrder = Object.values(physicalWorld.workOrders ?? {}).find(job => job.workstationId === 'basse-rive-repair-bench' && job.status === 'running');
  const benchIsWorking = !!benchWorkOrder;
  const relayRepaired = !!physicalWorld.installSockets?.[REPAIR_RELAY_SOCKET_ID]?.installedItemId;
  const setMessage = useGameStore(s => s.setMessage);
  const setFlag = useGameStore(s => s.setFlag);
  const meetNpc = useGameStore(s => s.meetNpc);
  const collectScrap = useGameStore(s => s.collectDistrictScrap);
  const collectHempSeeds = useGameStore(s => s.collectHempSeeds);
  const collectHempIndustryProduct = useGameStore(s => s.collectHempIndustryProduct);
  const turnPhysicalCompost = useGameStore(s => s.turnPhysicalCompost);
  const stockPhysicalCompostEquipment = useGameStore(s => s.stockPhysicalCompostEquipment);
  const stockPhysicalPaperWaterReservoir = useGameStore(s => s.stockPhysicalPaperWaterReservoir);
  const stockPhysicalHempLimeSupplies = useGameStore(s => s.stockPhysicalHempLimeSupplies);
  const depositHempIndustryInput = useGameStore(s => s.depositHempIndustryInput);
  const plantHempSeed = useGameStore(s => s.plantHempSeed);
  const applyCompostToHempPlot = useGameStore(s => s.applyCompostToHempPlot);
  const harvestHempCrop = useGameStore(s => s.harvestHempCrop);
  const collectHempStalks = useGameStore(s => s.collectHempStalks);
  const drawPhysicalCompostWater = useGameStore(s => s.drawPhysicalCompostWater);
  const hydratePhysicalCompost = useGameStore(s => s.hydratePhysicalCompost);
  const craftRepairKit = useGameStore(s => s.craftRepairKit);
  const craftAtWorkshop = useGameStore(s => s.craftAtWorkshop);
  const repairRelay = useGameStore(s => s.repairRelay);
  const openPhysicalHouseholdPantry = useGameStore(s => s.openPhysicalHouseholdPantry);

  const allCommunityResidents = useGameStore(s => s.economy.community.residents);
  const communityResidents = useMemo(
    () => allCommunityResidents.filter(resident => resident.village !== 'basse_rive'),
    [allCommunityResidents],
  );
  const meetResident = useGameStore(s => s.meetResident);

  useEffect(() => {
    const down = (event: KeyboardEvent) => { if (event.code === 'KeyE' && !event.repeat) pressed.current = true; };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, []);

  useFrame(({ clock }) => {
    if (wrenchVisual.current) {
      wrenchVisual.current.visible = benchHasWrench;
      wrenchVisual.current.rotation.z = benchIsWorking ? Math.sin(clock.elapsedTime * 13) * 0.42 : -0.35;
      wrenchVisual.current.rotation.y = benchIsWorking ? clock.elapsedTime * 4.5 : 0.15;
      wrenchVisual.current.position.y = 1.08 + (benchIsWorking ? Math.sin(clock.elapsedTime * 9) * 0.035 : 0);
    }
    const [x, , z] = playerPosition.current;
    // Walk through the south return arch; E remains an optional fallback.
    if (crossedPortal({ x, z }, WORLD_PORTALS.villageReturn)) {
      if (!returnRequested.current) { returnRequested.current = true; onReturn(); }
      return;
    }
    if (!pressed.current) return;
    pressed.current = false;
    const nearbyPantry = Object.values(physicalWorld.householdFood?.households ?? {})
      .flatMap(household => {
        const container = physicalWorld.containers[household.pantryContainerId];
        if (!container?.position) return [];
        const approach = container.interactionPosition ?? container.position;
        return [{ household, container, distance: Math.hypot(x - approach.x, z - approach.z) }];
      })
      .filter(entry => entry.distance < 1.95)
      .sort((a, b) => a.distance - b.distance || a.household.id.localeCompare(b.household.id))[0];
    if (nearbyPantry) {
      openPhysicalHouseholdPantry(nearbyPantry.container.id, playerPosition.current);
      return;
    }
    const compostEquipment = physicalWorld.containers[PHYSICAL_COMPOST_EQUIPMENT_CONTAINER_ID];
    if (compostEquipment && Math.hypot(x - PHYSICAL_COMPOST_EQUIPMENT_INTERACTION_POSITION.x, z - PHYSICAL_COMPOST_EQUIPMENT_INTERACTION_POSITION.z) < 1.65) {
      stockPhysicalCompostEquipment(playerPosition.current);
      return;
    }
    const compostWaterSource = physicalWorld.organicCompost?.waterSource;
    if (compostWaterSource && Math.hypot(x - compostWaterSource.interactionPosition.x, z - compostWaterSource.interactionPosition.z) < 1.75) {
      drawPhysicalCompostWater(playerPosition.current);
      return;
    }
    const limeWaterReservoir = physicalWorld.containers[HEMP_LIME_WATER_RESERVOIR_ID];
    const limeWaterApproach = limeWaterReservoir?.interactionPosition ?? limeWaterReservoir?.position;
    const limeBinderPallet = physicalWorld.containers[HEMP_LIME_BINDER_PALLET_ID];
    const limeBinderApproach = limeBinderPallet?.interactionPosition ?? limeBinderPallet?.position;
    if ((limeWaterApproach && Math.hypot(x - limeWaterApproach.x, z - limeWaterApproach.z) < 1.8)
        || (limeBinderApproach && Math.hypot(x - limeBinderApproach.x, z - limeBinderApproach.z) < 1.8)) {
      stockPhysicalHempLimeSupplies(playerPosition.current);
      return;
    }
    const paperWaterReservoir = physicalWorld.containers[HEMP_PAPER_WATER_RESERVOIR_ID];
    const paperWaterApproach = paperWaterReservoir?.interactionPosition ?? paperWaterReservoir?.position;
    if (paperWaterApproach && Math.hypot(x - paperWaterApproach.x, z - paperWaterApproach.z) < 1.7) {
      stockPhysicalPaperWaterReservoir(playerPosition.current);
      return;
    }
    if (Math.hypot(x - BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_POSITION.x, z - BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_POSITION.z) < 2.0) {
      setFlag('physical_household_goods_market_open', true);
      setMessage('Magasin des foyers ouvert · outils, vêtements, matériaux et dérivés du chanvre.');
      return;
    }
    if (Math.hypot(x - BASSE_RIVE_HEMP_MARKET_POSITION.x, z - BASSE_RIVE_HEMP_MARKET_POSITION.z) < 2.0) {
      setFlag('physical_hemp_market_open', true);
      setMessage('Comptoir coopératif ouvert · les produits déposés ici restent des lots physiques vendables et traçables.');
      return;
    }
    const hempLimeStations = [HEMP_LIME_HURD_CLEANER_ID, HEMP_LIME_MIXER_ID, HEMP_LIME_PRESS_ID, HEMP_LIME_CURING_ID]
      .map(id => ({ id, point: HEMP_LIME_CONSTRUCTION_LAYOUT.stations.find(station => station.id === id)?.position }))
      .filter((entry): entry is { id: string; point: readonly [number, number] } => !!entry.point);
    const hempStation = [HEMP_SEED_CLEANER_ID, HEMP_SEED_DEHULLER_ID, HEMP_SEED_OIL_PRESS_ID, HEMP_SEED_BUTTER_MILL_ID, HEMP_SEED_PROTEIN_MILL_ID, HEMP_SEED_HULL_MILL_ID, HEMP_SEED_KITCHEN_ID, HEMP_STALK_RETTING_ID, HEMP_STALK_DRYER_ID, HEMP_STALK_DECORTICATOR_ID, HEMP_STALK_SCUTCHER_ID, HEMP_STALK_HACKLER_ID, HEMP_YARN_SPINNER_ID, HEMP_CORDAGE_TWISTER_ID, HEMP_TOW_CARDER_ID, HEMP_PAPER_PULP_VAT_ID, HEMP_PAPER_FORMER_ID, PHYSICAL_COMPOST_STATION_ID]
      .map(id => ({ id, point: HEMP_SEED_PROCESSING_POSITIONS[id] }))
      .filter((entry): entry is { id: string; point: { x: number; y: number; z: number } } => !!entry.point)
      .concat(hempLimeStations.map(entry => ({ id: entry.id, point: { x: entry.point[0], y: WORLD_SURFACE_Y, z: entry.point[1] } })))
      .find(entry => Math.hypot(x - entry.point.x, z - entry.point.z) < 1.85);
    if (hempStation) {
      const workstation = physicalWorld.workstations[hempStation.id];
      const output = workstation ? physicalWorld.containers[workstation.outputContainerId] : undefined;
      if (hempStation.id === PHYSICAL_COMPOST_STATION_ID && output?.itemIds.length) {
        const compostBatches = output.itemIds.flatMap(itemId => {
          const batch = physicalWorld.organicCompost?.batches[itemId];
          return batch ? [batch] : [];
        });
        const mature = compostBatches.some(batch => batch.stage === 'mature' && !['contaminated', 'rejected'].includes(batch.contaminationGrade));
        const activeBatch = compostBatches.filter(batch => batch.stage === 'active' || batch.stage === 'curing')
          .sort((a, b) => a.moisturePercent - b.moisturePercent)[0];
        const quarantined = compostBatches.some(batch => batch.stage === 'quarantined');
        const backpackItems = physicalWorld.containers[BUD_BACKPACK_ID]?.itemIds ?? [];
        const hasCompostWater = backpackItems.some(itemId => physicalWorld.items[itemId]?.definitionId === PHYSICAL_COMPOST_WATER_ITEM_ID);
        if (mature) collectHempIndustryProduct(hempStation.id, playerPosition.current);
        else if (activeBatch && hasCompostWater && activeBatch.moisturePercent < PHYSICAL_COMPOST_TARGET_MOISTURE_PERCENT) hydratePhysicalCompost(playerPosition.current);
        else if (activeBatch && activeBatch.moisturePercent < 45) setMessage(`Compost trop sec · ${Math.round(activeBatch.moisturePercent)}% · remplis un seau au puits puis arrose le lot avant de le retourner.`);
        else if (activeBatch) turnPhysicalCompost(playerPosition.current);
        else if (quarantined) setMessage('Compost en quarantaine · le lot contaminé est conservé séparément et ne peut pas être épandu.');
        else collectHempIndustryProduct(hempStation.id, playerPosition.current);
      } else if (output?.itemIds.length) collectHempIndustryProduct(hempStation.id, playerPosition.current);
      else depositHempIndustryInput(hempStation.id, playerPosition.current);
      return;
    }
    if (hempSeedPosition && Math.hypot(x - hempSeedPosition.x, z - hempSeedPosition.z) < 1.8) {
      collectHempSeeds(playerPosition.current);
      return;
    }
    if (hempPlot && Math.hypot(x - hempPlot.interactionPosition.x, z - hempPlot.interactionPosition.z) < 1.9) {
      const backpackItems = physicalWorld.containers[BUD_BACKPACK_ID]?.itemIds ?? [];
      if (backpackItems.some(id => physicalWorld.items[id]?.definitionId === PHYSICAL_COMPOST_ITEM_ID)
          && (!hempCrop || !['mature', 'withered'].includes(hempCrop.stage))) {
        applyCompostToHempPlot(playerPosition.current);
        return;
      }
      const seedAtPlot = hempRawSeedItems.some(item => item.location.kind === 'world'
        && Math.hypot(item.location.position.x - hempPlot.position.x, item.location.position.z - hempPlot.position.z) < 2.2);
      if (seedAtPlot) { collectHarvestedHempSeeds(playerPosition.current); return; }
      const stalkAtPlot = hempStalkItems.some(item => item.location.kind === 'world'
        && Math.hypot(item.location.position.x - hempPlot.position.x, item.location.position.z - hempPlot.position.z) < 2.2);
      if (stalkAtPlot) {
        collectHempStalks(playerPosition.current);
      } else if (hempCrop?.stage === 'mature') {
        harvestHempCrop(playerPosition.current);
      } else if (hempCrop) {
        const stageLabel = hempCrop.stage === 'seedling' ? 'jeune pousse' : hempCrop.stage === 'vegetative' ? 'croissance végétative' : hempCrop.stage === 'flowering' ? 'floraison' : hempCrop.stage === 'withered' ? 'plante fanée' : 'récoltée';
        setMessage(`Parcelle pilote · ${stageLabel} · ${hempCrop.growthTicks}/${60} heures de croissance utile · qualité estimée ${hempCrop.quality}/100.`);
      } else {
        plantHempSeed(playerPosition.current);
      }
      return;
    }
    if (Math.hypot(x - 5, z - 1) < 1.8 && scrapOnGround) {
      collectScrap(playerPosition.current);
      return;
    }
    if (Math.hypot(x - 2, z - 2) < 2) {
      craftRepairKit(playerPosition.current);
      return;
    }
    if (Math.hypot(x - 9, z) < 2.1) {
      repairRelay(playerPosition.current);
      return;
    }
    const workshop = workshopAt({ x, z });
    if (workshop) {
      const transactionId = `atelier-${workshop}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      craftAtWorkshop(workshop, transactionId);
      return;
    }
    if (Math.hypot(x + 3, z + 2) < 2.2) {
      meetNpc('nora');
      return;
    }
    if (Math.hypot(x - 3, z + 6) < 1.8) { meetNpc('abel'); return; }
    if (Math.hypot(x + 6, z - 4) < 1.8) { meetNpc('sana'); return; }
    if (Math.hypot(x, z - 8.5) < 2.2) {
      if (!returnRequested.current) { returnRequested.current = true; onReturn(); }
      return;
    }
    const villageIndex = { val_morne: 0, hautes_tiges: 0 } as Record<'val_morne' | 'hautes_tiges', number>;
    for (const resident of communityResidents) {
      const village = resident.village as 'val_morne' | 'hautes_tiges';
      const index = villageIndex[village]++;
      const [rx, rz] = regionalResidentAnchor(village, index);
      if (Math.hypot(x - rx, z - rz) < 2.2) { meetResident(resident.id); return; }
    }
    setMessage('Rien à portée. Essaie les ateliers (filature, cordier, four, chaux), le marché, les habitants ou le relais.');
  });

  return <>
    <RegionalVillages playerPosition={playerPosition} />
    <CaravanVisual />
    <VillageConvoys playerPosition={playerPosition} />
    <VillageSolids />
    <CooperativeDiningTable />
    <BasseRiveQuarter playerPosition={playerPosition} />
    {VILLAGE_PLOTS.filter(plot => plot.village === 'basse_rive').map(plot => <HempField key={plot.id} position={[plot.center[0], 0, plot.center[1]]} rows={plot.rows} columns={plot.columns} />)}
    {hempPlot && <group>
      <mesh receiveShadow userData={{ entityId: HEMP_PLOT_ID, affordances: ['inspect', 'plant', 'harvest'] }} position={[hempPlot.position.x, WORLD_SURFACE_Y + .018, hempPlot.position.z]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.25, 1.45]} /><meshStandardMaterial color="#493d2c" roughness={1} />
      </mesh>
      <mesh castShadow position={[hempPlot.position.x, WORLD_SURFACE_Y + .04, hempPlot.position.z - .73]}>
        <boxGeometry args={[1.34, .12, .08]} /><meshStandardMaterial color="#806143" roughness={.96} />
      </mesh>
      <mesh castShadow position={[hempPlot.position.x, WORLD_SURFACE_Y + .04, hempPlot.position.z + .73]}>
        <boxGeometry args={[1.34, .12, .08]} /><meshStandardMaterial color="#806143" roughness={.96} />
      </mesh>
      {hempCrop && !['harvested', 'withered'].includes(hempCrop.stage) && <group userData={{ entityId: hempCrop.id, plotId: hempPlot.id, affordances: ['inspect', ...(hempCrop.stage === 'mature' ? ['harvest'] : [])] }}>
        <PlantField
          plants={[{ x: hempPlot.position.x, z: hempPlot.position.z, scale: hempCrop.stage === 'seedling' ? .24 : hempCrop.stage === 'vegetative' ? .48 : hempCrop.stage === 'flowering' ? .76 : .96 }]}
          floorY={WORLD_SURFACE_Y}
        />
      </group>}
      {hempSeedPosition && <group position={[hempSeedPosition.x, hempSeedPosition.y, hempSeedPosition.z]} rotation={[0, .22, -.08]}>
        <mesh castShadow receiveShadow userData={{ entityId: HEMP_SEED_WORLD_ITEM_ID, affordances: ['pickup'] }}><boxGeometry args={[.34, .24, .28]} /><meshStandardMaterial color="#8b6742" roughness={.98} /></mesh>
        <mesh position={[0, .13, 0]}><boxGeometry args={[.25, .025, .21]} /><meshStandardMaterial color="#c5ab76" roughness={.95} /></mesh>
        <mesh position={[0, .15, .145]}><boxGeometry args={[.12, .075, .018]} /><meshStandardMaterial color="#486847" roughness={.9} /></mesh>
      </group>}
      {hempRawSeedItems.map(item => item.location.kind === 'world' ? <group key={item.id} userData={{ entityId: item.id, affordances: ['pickup', 'inspect'] }} position={[item.location.position.x, item.location.position.y, item.location.position.z]} rotation={[0, .25, 0]}>
        <mesh castShadow receiveShadow><sphereGeometry args={[.12, 9, 7]} /><meshStandardMaterial color="#9e8961" roughness={.95} /></mesh>
        <mesh position={[.12, .01, .02]} castShadow><sphereGeometry args={[.075, 8, 6]} /><meshStandardMaterial color="#b6a174" roughness={.95} /></mesh>
      </group> : null)}
      {hempStalkItems.map(item => item.location.kind === 'world' ? <group key={item.id} userData={{ entityId: item.id, affordances: ['pickup', 'inspect'] }} position={[item.location.position.x, item.location.position.y, item.location.position.z]} rotation={[.08, .35, .12]}>
        {[0, 1, 2].map(index => <mesh key={index} castShadow receiveShadow position={[(index - 1) * .12, .035 + index * .012, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[.035, .05, .72, 7]} /><meshStandardMaterial color={item.quality && item.quality < 45 ? '#7b7651' : '#8e9960'} roughness={.98} />
        </mesh>)}
      </group> : null)}
    </group>}
    <BudBanner/>
    <MarketStall/>
    <PhysicalHempMarketStall world={physicalWorld} />
    <PhysicalHouseholdGoodsMarketStall world={physicalWorld} />
    <PhysicalHouseholdPantries world={physicalWorld} />
    <PhysicalHouseholdGoodsChests world={physicalWorld} />
    <HempWorkshopProps/>
    <PhysicalHempIndustryProps world={physicalWorld} />
    <PhysicalHempConstructionProps world={physicalWorld} />
    <PhysicalLimeIndustryProps world={physicalWorld} />
    <group position={[0, WORLD_SURFACE_Y, -8]} userData={{ cameraOccluder: true }}>
      <mesh position={[0,1.35,-1.55]} castShadow receiveShadow><boxGeometry args={[4.2,2.7,.12]}/><primitive object={hempcreteMaterial} attach="material"/></mesh>
      <mesh position={[-2.05,1.35,0]} castShadow receiveShadow><boxGeometry args={[.12,2.7,3.2]}/><primitive object={hempcreteMaterial} attach="material"/></mesh>
      <mesh position={[2.05,1.35,0]} castShadow receiveShadow><boxGeometry args={[.12,2.7,3.2]}/><primitive object={hempcreteMaterial} attach="material"/></mesh>
      <mesh position={[-1.325,1.35,1.55]} castShadow><boxGeometry args={[1.55,2.7,.12]}/><primitive object={hempcreteMaterial} attach="material"/></mesh>
      <mesh position={[1.325,1.35,1.55]} castShadow><boxGeometry args={[1.55,2.7,.12]}/><primitive object={hempcreteMaterial} attach="material"/></mesh>
      <mesh position={[0,2.62,1.55]}><boxGeometry args={[1.1,.16,.12]}/><primitive object={agedWoodMaterial} attach="material"/></mesh>
      <group position={[-.55,0,1.58]} rotation={[0,-.85,0]}><mesh position={[.55,1.05,0]}><boxGeometry args={[1.1,2.1,.08]}/><primitive object={agedWoodMaterial} attach="material"/></mesh></group>
      <mesh position={[0,2.9,0]} castShadow><coneGeometry args={[2.8,.9,4]}/><primitive object={thatchMaterial} attach="material"/></mesh>
      <mesh position={[0,2.12,1.66]}><boxGeometry args={[1.7,.3,.1]}/><meshStandardMaterial color="#c0a76e"/></mesh>
      <mesh position={[-1.15,1.6,1.63]}><boxGeometry args={[.7,.8,.08]}/><meshStandardMaterial color="#a1b58d" emissive="#354a30" emissiveIntensity={.15}/></mesh>
      <mesh position={[1.15,1.6,1.63]}><boxGeometry args={[.7,.8,.08]}/><meshStandardMaterial color="#a1b58d" emissive="#354a30" emissiveIntensity={.15}/></mesh>
      <mesh position={[0,.08,2.05]} material={agedWoodMaterial}><boxGeometry args={[1.35,.16,.65]}/></mesh>
      <mesh position={[1.78,2.5,-1.1]} material={agedWoodMaterial}><boxGeometry args={[.55,1.3,.55]}/></mesh>
    </group>
    <group position={[2, WORLD_SURFACE_Y, 2]}>
      <mesh castShadow receiveShadow position={[0, .82, 0]}><boxGeometry args={[1.75, .14, 1.12]} /><meshStandardMaterial color="#6f5238" roughness={.91} /></mesh>
      {[-.72, .72].flatMap(x => [-.43, .43].map(z => <mesh key={`${x}:${z}`} castShadow position={[x, .4, z]}><boxGeometry args={[.12, .78, .12]} /><meshStandardMaterial color="#58412e" roughness={.95} /></mesh>))}
      <mesh castShadow position={[0, .93, -.08]}><boxGeometry args={[.56, .08, .36]} /><meshStandardMaterial color="#78817d" metalness={.78} roughness={.5} /></mesh>
      <mesh castShadow position={[.42, .97, .12]} rotation={[0, 0, .35]}><torusGeometry args={[.13, .025, 6, 10]} /><meshStandardMaterial color="#a58b60" metalness={.78} roughness={.45} /></mesh>
      <group ref={wrenchVisual} position={[0, 1.08, .22]}>
        <mesh castShadow rotation={[0, 0, Math.PI / 2]} position={[0, .12, 0]}><cylinderGeometry args={[.035, .035, .42, 8]} /><meshStandardMaterial color="#aeb7b3" metalness={.88} roughness={.32} emissive="#617a6b" emissiveIntensity={benchIsWorking ? .45 : 0} /></mesh>
        <mesh castShadow position={[0, .34, 0]}><torusGeometry args={[.075, .026, 6, 10, Math.PI * 1.55]} /><meshStandardMaterial color="#9da9a4" metalness={.9} roughness={.3} /></mesh>
        <mesh castShadow position={[0, -.09, 0]}><cylinderGeometry args={[.055, .052, .14, 8]} /><meshStandardMaterial color="#4a594f" metalness={.28} roughness={.76} /></mesh>
      </group>
      {benchInputIds.map((itemId, index) => {
        const item = physicalWorld.items[itemId];
        if (!item) return null;
        const color = item.definitionId === 'capsule_graines' ? '#a8b978' : '#9b9f99';
        return <mesh key={itemId} castShadow position={[-.38 + index * .24, 1.06, -.18]} rotation={[.1, index * .35, .08]}><boxGeometry args={[.18, .07, .13]} /><meshStandardMaterial color={color} metalness={item.definitionId === 'ferraille' ? .65 : .08} roughness={.72} /></mesh>;
      })}
      {benchOutputIds.map((itemId) => {
        const item = physicalWorld.items[itemId];
        if (!item) return null;
        return <group key={itemId} position={[.18, 1.12, .12]}>
          <mesh castShadow receiveShadow><boxGeometry args={[.48, .2, .34]} /><meshStandardMaterial color="#546e53" metalness={.22} roughness={.58} /></mesh>
          <mesh position={[0, .12, 0]}><boxGeometry args={[.3, .035, .2]} /><meshStandardMaterial color="#a9b9a0" metalness={.55} roughness={.42} /></mesh>
        </group>;
      })}
    </group>
    <Crate position={[5, 0, 1]} />
    <Crate position={[6.1, 0, 1.2]} />
    {scrapOnGround && scrapPosition && <group position={[scrapPosition.x, scrapPosition.y, scrapPosition.z]}>
      <mesh castShadow receiveShadow rotation={[.08, .28, .12]} position={[-.16, .05, -.04]}><boxGeometry args={[.42, .11, .22]} /><meshStandardMaterial color="#78817d" metalness={.82} roughness={.48} /></mesh>
      <mesh castShadow receiveShadow rotation={[.02, -.42, .28]} position={[.16, .13, .06]}><boxGeometry args={[.31, .09, .18]} /><meshStandardMaterial color="#9a8f78" metalness={.72} roughness={.62} /></mesh>
      <mesh castShadow rotation={[.2, .75, -.16]} position={[0, .19, -.12]}><torusGeometry args={[.11, .035, 6, 10]} /><meshStandardMaterial color="#4e5a55" metalness={.86} roughness={.4} /></mesh>
    </group>}
    <group position={[9, WORLD_SURFACE_Y, 0]}>
      <mesh castShadow position={[0, 1.15, 0]}><boxGeometry args={[.45, 2.3, .45]} /><meshStandardMaterial color={relayRepaired ? '#597d62' : '#59615b'} metalness={.5} /></mesh>
      <mesh castShadow position={[0, 2.45, 0]}><octahedronGeometry args={[.42, 0]} /><meshStandardMaterial color={relayRepaired ? '#9dff9c' : '#8b6550'} emissive={relayRepaired ? '#43ff62' : '#000000'} emissiveIntensity={relayRepaired ? 2.5 : 0} /></mesh>
      <mesh position={[0, 2.45, 0]}><sphereGeometry args={[.62, 12, 8]} /><meshBasicMaterial color={relayRepaired ? '#8cff9a' : '#b68b65'} wireframe transparent opacity={.35} /></mesh>
    </group>
    <ExtraVillagers playerPosition={playerPosition}/>
    <group position={[0, WORLD_SURFACE_Y, 9.5]}>
      <mesh position={[-1.85, 1.9, 0]} castShadow><boxGeometry args={[.22, 3.8, .26]} /><primitive object={agedWoodMaterial} attach="material" /></mesh>
      <mesh position={[1.85, 1.9, 0]} castShadow><boxGeometry args={[.22, 3.8, .26]} /><primitive object={agedWoodMaterial} attach="material" /></mesh>
      <mesh position={[0, 3.75, 0]} castShadow><boxGeometry args={[4.0, .24, .3]} /><primitive object={agedWoodMaterial} attach="material" /></mesh>
      <mesh position={[0, .035, .22]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[1.1, 1.42, 32]} /><meshBasicMaterial color="#a9dd88" transparent opacity={.8} side={2} /></mesh>
    </group>
    <pointLight position={[2, 3, 2]} color={benchIsWorking ? '#d0b678' : '#8f8065'} intensity={benchIsWorking ? 5.2 : 2.1} distance={10} />
    {relayRepaired && <pointLight position={[9, 2.5, 0]} color="#79ff91" intensity={6.5} distance={12} />} 
  </>;
}


/** Compact visible proxies for the persisted physical hemp-processing stations. */
function PhysicalHempIndustryProps({ world }: { world: ReturnType<typeof useGameStore.getState>['physicalWorld'] }) {
  const waterSource = world.organicCompost?.waterSource;
  const waterFraction = waterSource ? Math.max(0, Math.min(1, waterSource.availableMillilitres / waterSource.capacityMillilitres)) : 0;
  const paperWaterReservoir = world.containers[HEMP_PAPER_WATER_RESERVOIR_ID];
  const paperWaterMillilitres = (paperWaterReservoir?.itemIds ?? []).reduce((sum, id) => {
    const item = world.items[id];
    return item?.definitionId === PHYSICAL_COMPOST_WATER_ITEM_ID && item.location.kind === 'container'
      && item.location.containerId === paperWaterReservoir.id ? sum + item.quantity : sum;
  }, 0);
  const paperWaterFraction = Math.max(0, Math.min(1, paperWaterMillilitres / 12_000));
  const stations = [
    { id: HEMP_SEED_KITCHEN_ID, label: 'Cuisine chanvrière', tint: '#9c7049', kind: 'kitchen' },
    { id: PHYSICAL_COMPOST_STATION_ID, label: 'Composteur organique', tint: '#586044', kind: 'composter' },
    { id: HEMP_SEED_CLEANER_ID, label: 'Nettoyage & séchage des graines', tint: '#a78b62', kind: 'cleaner' },
    { id: HEMP_SEED_DEHULLER_ID, label: 'Décortiqueuse', tint: '#807967', kind: 'dehuller' },
    { id: HEMP_SEED_OIL_PRESS_ID, label: 'Presse à huile', tint: '#8e7745', kind: 'press' },
    { id: HEMP_SEED_BUTTER_MILL_ID, label: 'Broyeur alimentaire', tint: '#9a8a69', kind: 'mill' },
    { id: HEMP_SEED_PROTEIN_MILL_ID, label: 'Moulin à tourteaux', tint: '#776b55', kind: 'mill' },
    { id: HEMP_SEED_HULL_MILL_ID, label: 'Moulin à coques', tint: '#776b55', kind: 'mill' },
    { id: HEMP_STALK_RETTING_ID, label: 'Aire de rouissage à la rosée', tint: '#8b7651', kind: 'retting' },
    { id: HEMP_STALK_DRYER_ID, label: 'Séchoir à tiges', tint: '#a58a60', kind: 'dryer' },
    { id: HEMP_STALK_DECORTICATOR_ID, label: 'Rouleaux de cassage des tiges', tint: '#77766b', kind: 'breaker' },
    { id: HEMP_STALK_SCUTCHER_ID, label: 'Teilleuse à lames · scutching', tint: '#8b806e', kind: 'scutcher' },
    { id: HEMP_STALK_HACKLER_ID, label: 'Peigne mécanique · hackling', tint: '#8f866f', kind: 'hackler' },
    { id: HEMP_YARN_SPINNER_ID, label: 'Rouet mécanique · filature', tint: '#947c5c', kind: 'spinner' },
    { id: HEMP_CORDAGE_TWISTER_ID, label: 'Banc de retordage · cordage', tint: '#84725a', kind: 'twister' },
    { id: HEMP_TOW_CARDER_ID, label: 'Cardeuse de fibres courtes', tint: '#8b795d', kind: 'carder' },
    { id: HEMP_PAPER_PULP_VAT_ID, label: 'Cuve de mise en pâte à papier', tint: '#596e61', kind: 'pulp-vat' },
    { id: HEMP_PAPER_FORMER_ID, label: 'Formeuse et séchoir à papier', tint: '#9d8c6d', kind: 'paper-former' },
  ] as const;
  return <group>
    {paperWaterReservoir?.position && <group position={[paperWaterReservoir.position.x, WORLD_SURFACE_Y, paperWaterReservoir.position.z]}
      userData={{ entityId: HEMP_PAPER_WATER_RESERVOIR_ID, containerId: HEMP_PAPER_WATER_RESERVOIR_ID,
        affordances: ['inspect', 'deposit'], label: `Réserve d’eau de la papeterie · ${paperWaterMillilitres} ml` }}>
      <mesh castShadow receiveShadow position={[0, .43, 0]}><cylinderGeometry args={[.34, .38, .82, 12]} /><meshStandardMaterial color="#71543a" roughness={.92} /></mesh>
      <mesh castShadow position={[0, .87, 0]}><cylinderGeometry args={[.35, .35, .07, 12]} /><meshStandardMaterial color="#5c4632" roughness={.9} /></mesh>
      <mesh position={[0, .12 + paperWaterFraction * .56, 0]}><cylinderGeometry args={[.30, .30, Math.max(.015, paperWaterFraction * .56), 12]} /><meshStandardMaterial color="#6f9a9b" transparent opacity={.76} roughness={.24} metalness={.08} /></mesh>
      {[-.18, .18].map(x => <mesh key={x} castShadow position={[x, .43, 0]}><boxGeometry args={[.035, .88, .72]} /><meshStandardMaterial color="#9b825e" roughness={.9} /></mesh>)}
      <mesh position={[0, .91, 0]}><torusGeometry args={[.29, .025, 6, 12]} /><meshStandardMaterial color="#b49b73" roughness={.82} /></mesh>
    </group>}
    {stations.map(station => {
      const point = HEMP_SEED_PROCESSING_POSITIONS[station.id];
      const active = !!world.workstations?.[station.id]?.active;
      const running = Object.values(world.workOrders ?? {}).some(order => order.workstationId === station.id && order.status === 'running');
      const input = Object.values(world.items).filter(item => item.location.kind === 'container'
        && item.location.containerId === world.workstations?.[station.id]?.inputContainerId);
      const output = Object.values(world.items).filter(item => item.location.kind === 'container'
        && item.location.containerId === world.workstations?.[station.id]?.outputContainerId);
      const compostBatches = output.flatMap(item => {
        const batch = world.organicCompost?.batches[item.id];
        return batch ? [batch] : [];
      });
      const compostQuarantined = compostBatches.some(batch => batch.stage === 'quarantined');
      const compostMature = compostBatches.some(batch => batch.stage === 'mature');
      const layout = getHempSeedStationLayout(station.id);
      const inputOffset = layout ? [layout.input.position[0] - point.x, 0, layout.input.position[1] - point.z] as [number, number, number] : [-.9, 0, .2] as [number, number, number];
      const outputOffset = layout ? [layout.output.position[0] - point.x, 0, layout.output.position[1] - point.z] as [number, number, number] : [.9, 0, .2] as [number, number, number];
      return <group key={station.id} position={[point.x, point.y, point.z]} userData={{ entityId: station.id, affordances: ['inspect', 'operate', 'maintenance'], label: station.label }}>
        {station.kind === 'composter' ? <group>
          <mesh castShadow receiveShadow position={[0, .32, 0]}><boxGeometry args={[.92, .56, .76]} /><meshStandardMaterial color="#5b4b35" roughness={.98} /></mesh>
          {[-.36, .36].flatMap(x => [-.29, .29].map(z => <mesh key={`${x}:${z}`} castShadow position={[x, .38, z]}><boxGeometry args={[.08, .72, .08]} /><primitive object={agedWoodMaterial} attach="material" /></mesh>))}
          {[-.20, 0, .20].map(z => <mesh key={z} castShadow position={[0, .22, z]}><boxGeometry args={[.82, .07, .035]} /><primitive object={agedWoodMaterial} attach="material" /></mesh>)}
          <mesh castShadow position={[0, .64, 0]} rotation={[.08, .2, .04]}><coneGeometry args={[.33, .22, 9]} /><meshStandardMaterial color="#332c20" roughness={1} /></mesh>
          <mesh position={[0, .79, 0]}><torusGeometry args={[.17, .025, 6, 12]} /><meshStandardMaterial color="#87916a" roughness={1} /></mesh>
        </group> : station.kind === 'retting' ? <group>
          <mesh receiveShadow position={[0, .12, 0]}><boxGeometry args={[1.05, .18, .86]} /><meshStandardMaterial color="#70634b" roughness={1} /></mesh>
          {[-.3, -.1, .1, .3].map(z => <mesh key={z} castShadow position={[0, .24, z]} rotation={[0, 0, .02]}><cylinderGeometry args={[.055, .055, .94, 8]} /><meshStandardMaterial color="#a18b5e" roughness={.96} /></mesh>)}
          {[-.38, .38].map(x => <mesh key={x} castShadow position={[x, .32, 0]}><boxGeometry args={[.07, .42, .82]} /><primitive object={agedWoodMaterial} attach="material" /></mesh>)}
        </group> : station.kind === 'dryer' ? <group>
          {[-.38, .38].flatMap(x => [-.27, .27].map(z => <mesh key={`${x}:${z}`} castShadow position={[x, .62, z]}><boxGeometry args={[.065, 1.2, .065]} /><primitive object={agedWoodMaterial} attach="material" /></mesh>))}
          {[.28, .57, .86].map(y => <group key={y}>
            <mesh castShadow position={[0, y, -.27]}><boxGeometry args={[.9, .06, .06]} /><primitive object={agedWoodMaterial} attach="material" /></mesh>
            <mesh castShadow position={[0, y, .27]}><boxGeometry args={[.9, .06, .06]} /><primitive object={agedWoodMaterial} attach="material" /></mesh>
            <mesh castShadow position={[0, y + .07, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[.045, .045, .72, 8]} /><meshStandardMaterial color="#aa9164" roughness={.95} /></mesh>
          </group>)}
          <mesh position={[0, 1.28, 0]}><boxGeometry args={[1.0, .06, .74]} /><meshStandardMaterial color="#796147" roughness={.95} /></mesh>
        </group> : station.kind === 'breaker' ? <group>
          <mesh castShadow receiveShadow position={[0, .35, 0]}><boxGeometry args={[1.02, .58, .72]} /><meshStandardMaterial color="#67645a" metalness={.38} roughness={.58} /></mesh>
          {[-.22, .22].map(z => <mesh key={z} castShadow position={[0, .78, z]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[.19, .19, .11, 12]} /><meshStandardMaterial color="#9a9a8c" metalness={.68} roughness={.4} /></mesh>)}
          <mesh castShadow position={[.42, .54, .18]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[.25, .035, 8, 16]} /><meshStandardMaterial color="#7f765e" metalness={.6} roughness={.45} /></mesh>
          <mesh castShadow position={[-.48, .72, 0]}><boxGeometry args={[.12, .28, .18]} /><meshStandardMaterial color="#4d504a" metalness={.5} roughness={.52} /></mesh>
        </group> : station.kind === 'scutcher' ? <group>
          <mesh castShadow receiveShadow position={[0, .27, 0]}><boxGeometry args={[1.05, .42, .72]} /><meshStandardMaterial color="#6d6253" metalness={.28} roughness={.7} /></mesh>
          <mesh castShadow position={[0, .53, -.20]}><boxGeometry args={[.94, .10, .10]} /><primitive object={agedWoodMaterial} attach="material" /></mesh>
          {[-.34, -.17, 0, .17, .34].map((x, index) => <mesh key={x} castShadow position={[x, .68, .04]} rotation={[0, 0, index % 2 ? .22 : -.22]}><boxGeometry args={[.045, .34, .08]} /><meshStandardMaterial color="#8e8b7e" metalness={.58} roughness={.45} /></mesh>)}
          <mesh castShadow position={[.42, .45, .20]} rotation={[0, 0, -.24]}><boxGeometry args={[.28, .10, .22]} /><meshStandardMaterial color="#4c4941" metalness={.42} roughness={.58} /></mesh>
          <mesh castShadow position={[-.42, .49, -.22]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[.12, .12, .10, 12]} /><meshStandardMaterial color="#8f8d82" metalness={.64} roughness={.4} /></mesh>
        </group> : station.kind === 'hackler' ? <group>
          <mesh castShadow receiveShadow position={[0, .22, 0]}><boxGeometry args={[1.12, .24, .68]} /><meshStandardMaterial color="#71563a" roughness={.9} /></mesh>
          {[-.38, .38].map(x => <mesh key={x} castShadow position={[x, .48, 0]}><boxGeometry args={[.07, .48, .58]} /><primitive object={agedWoodMaterial} attach="material" /></mesh>)}
          {[-.25, -.08, .09, .26].map((z, row) => <group key={z} position={[0, .46, z]}>
            <mesh castShadow><boxGeometry args={[.74, .045, .045]} /><meshStandardMaterial color="#a7a295" metalness={.52} roughness={.42} /></mesh>
            {Array.from({ length: 9 }, (_, tooth) => <mesh key={tooth} castShadow position={[-.33 + tooth * .082, .11, 0]}><cylinderGeometry args={[.009, .014, .22, 5]} /><meshStandardMaterial color="#77766d" metalness={.62} roughness={.38} /></mesh>)}
          </group>)}
          <mesh castShadow position={[0, .78, -.31]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[.075, .075, .84, 10]} /><meshStandardMaterial color="#9a8c70" metalness={.42} roughness={.55} /></mesh>
        </group> : station.kind === 'spinner' ? <group>
          <mesh castShadow receiveShadow position={[0, .28, 0]}><boxGeometry args={[1.08, .42, .62]} /><primitive object={agedWoodMaterial} attach="material" /></mesh>
          <mesh castShadow position={[-.28, .77, -.08]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[.36, .035, 8, 28]} /><meshStandardMaterial color="#8b6847" roughness={.85} /></mesh>
          {Array.from({ length: 8 }, (_, spoke) => <mesh key={spoke} castShadow position={[-.28, .77, -.08]} rotation={[0, 0, spoke * Math.PI / 4]}><boxGeometry args={[.035, .68, .035]} /><meshStandardMaterial color="#9a774e" roughness={.88} /></mesh>)}
          <mesh castShadow position={[.28, .69, .03]} rotation={[0, 0, -.12]}><cylinderGeometry args={[.035, .05, .58, 8]} /><meshStandardMaterial color="#b0a184" metalness={.35} roughness={.6} /></mesh>
          <mesh castShadow position={[.30, .45, .16]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[.11, .11, .16, 10]} /><meshStandardMaterial color="#a88b61" roughness={.8} /></mesh>
        </group> : station.kind === 'twister' ? <group>
          <mesh castShadow receiveShadow position={[0, .27, 0]}><boxGeometry args={[1.08, .38, .68]} /><primitive object={agedWoodMaterial} attach="material" /></mesh>
          {[-.30, 0, .30].map((x, index) => <group key={x} position={[x, .67, -.04]}>
            <mesh castShadow><cylinderGeometry args={[.09, .09, .32, 10]} /><meshStandardMaterial color="#9a805b" roughness={.82} /></mesh>
            <mesh castShadow position={[0, .20, 0]}><cylinderGeometry args={[.035, .035, .10, 8]} /><meshStandardMaterial color="#6b5941" metalness={.4} /></mesh>
            {index < 2 && <mesh castShadow position={[0, -.05, .18]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[.07, .018, 6, 12]} /><meshStandardMaterial color="#c2ad84" roughness={.95} /></mesh>}
          </group>)}
          <mesh castShadow position={[.46, .52, .15]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[.22, .025, 8, 18]} /><meshStandardMaterial color="#766b5a" metalness={.55} roughness={.45} /></mesh>
          <mesh castShadow position={[0, .48, .27]}><boxGeometry args={[.72, .055, .05]} /><meshStandardMaterial color="#b7a37b" roughness={.9} /></mesh>
        </group> : station.kind === 'carder' ? <group>
          <mesh castShadow receiveShadow position={[0, .29, 0]}><boxGeometry args={[1.08, .42, .72]} /><primitive object={agedWoodMaterial} attach="material" /></mesh>
          {[-.22, .22].map((z, index) => <group key={z} position={[0, .63, z]}>
            <mesh castShadow rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[.14, .14, .16, 12]} /><meshStandardMaterial color="#73736a" metalness={.68} roughness={.42} /></mesh>
            {Array.from({ length: 12 }, (_, tooth) => <mesh key={tooth} castShadow position={[Math.cos(tooth * Math.PI / 6) * .14, Math.sin(tooth * Math.PI / 6) * .14, 0]}><boxGeometry args={[.025, .07, .19]} /><meshStandardMaterial color="#a49e88" metalness={.58} roughness={.5} /></mesh>)}
          </group>)}
          <mesh castShadow position={[0, .52, .37]}><boxGeometry args={[.86, .08, .10]} /><meshStandardMaterial color="#6c5339" roughness={.95} /></mesh>
        </group> : station.kind === 'pulp-vat' ? <group>
          <mesh castShadow receiveShadow position={[0, .32, 0]}><cylinderGeometry args={[.48, .42, .58, 14]} /><meshStandardMaterial color="#71573c" roughness={.94} /></mesh>
          <mesh castShadow position={[0, .64, 0]}><cylinderGeometry args={[.43, .43, .055, 14]} /><meshStandardMaterial color="#586c62" roughness={.38} metalness={.08} /></mesh>
          <mesh castShadow position={[0, .89, 0]}><cylinderGeometry args={[.045, .045, .62, 8]} /><meshStandardMaterial color="#92754d" roughness={.88} /></mesh>
          <mesh castShadow position={[0, .64, 0]} rotation={[0, 0, .35]}><boxGeometry args={[.58, .035, .045]} /><meshStandardMaterial color="#b89b6b" roughness={.9} /></mesh>
          {[-.36, .36].map(x => <mesh key={x} castShadow position={[x, .40, .34]}><boxGeometry args={[.12, .35, .10]} /><primitive object={agedWoodMaterial} attach="material" /></mesh>)}
        </group> : station.kind === 'paper-former' ? <group>
          <mesh castShadow receiveShadow position={[0, .25, 0]}><boxGeometry args={[1.12, .34, .78]} /><primitive object={agedWoodMaterial} attach="material" /></mesh>
          <mesh castShadow position={[0, .52, -.04]} rotation={[-.08, 0, 0]}><boxGeometry args={[.92, .045, .66]} /><meshStandardMaterial color="#76654c" roughness={.94} /></mesh>
          <mesh castShadow position={[0, .56, -.04]} rotation={[-.08, 0, 0]}><boxGeometry args={[.82, .018, .56]} /><meshStandardMaterial color="#d8cba7" roughness={.98} /></mesh>
          {[-.36, .36].map(x => <mesh key={x} castShadow position={[x, .78, -.04]}><cylinderGeometry args={[.065, .065, .44, 10]} /><meshStandardMaterial color="#8b7657" metalness={.32} roughness={.72} /></mesh>)}
          <mesh castShadow position={[0, .92, -.04]}><boxGeometry args={[.82, .08, .12]} /><meshStandardMaterial color="#a99b80" metalness={.35} roughness={.55} /></mesh>
        </group> : <>
          <mesh castShadow receiveShadow position={[0, .38, 0]}><boxGeometry args={[.82, .72, .62]} /><meshStandardMaterial color={station.tint} roughness={.82} metalness={.12} /></mesh>
          <mesh castShadow position={[0, .79, 0]}><cylinderGeometry args={[.2, .22, .16, 12]} /><meshStandardMaterial color="#4a4941" metalness={.58} roughness={.38} /></mesh>
        </>}
        <mesh castShadow position={[0, .2, .31]}><boxGeometry args={[.58, .18, .08]} /><meshStandardMaterial color="#443a2b" roughness={.9} /></mesh>
        <group position={[inputOffset[0], .18, inputOffset[2]]} userData={{ bufferId: world.workstations?.[station.id]?.inputContainerId, affordances: ['deposit', 'inspect'] }}>
          <mesh castShadow receiveShadow><boxGeometry args={[.38, .30, .40]} /><meshStandardMaterial color="#765a3d" roughness={.96} /></mesh>
          {input.map((item, index) => <group key={item.id} position={[-.12 + (index % 3) * .12, .2, -.08 + Math.floor(index / 3) * .12]} userData={{ entityId: item.id, affordances: ['pickup', 'inspect'], label: item.hempFiberProfile ? `${item.definitionId} · Grade ${item.hempFiberProfile.grade} · ${item.hempFiberProfile.meanLengthMm} mm` : item.definitionId }}>
            {item.definitionId === 'graine_chanvre_brute' || item.definitionId === 'graine_chanvre_nettoyee' || item.definitionId === 'coeur_graines_chanvre'
              ? <mesh castShadow><sphereGeometry args={[.075, 8, 6]} /><meshStandardMaterial color="#ae9667" roughness={.94} /></mesh>
              : item.definitionId === 'tige_chanvre_fraiche' || item.definitionId === HEMP_RETTED_STALK_ID || item.definitionId === HEMP_DRY_STALK_ID
                ? <group>{[-.04, 0, .04].map((z, strand) => <mesh key={strand} castShadow position={[0, .02, z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[.022, .022, .28, 6]} /><meshStandardMaterial color={item.definitionId === HEMP_DRY_STALK_ID ? '#c0a66d' : '#8e9862'} roughness={.98} /></mesh>)}</group>
                : world.definitions[item.definitionId]?.tags.includes('fiber') ? <group>{[-.045, 0, .045].map((z, strand) => <mesh key={strand} castShadow position={[0, .02, z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[.015, .015, .27, 6]} /><meshStandardMaterial color="#c7b58a" roughness={.98} /></mesh>)}</group>
                : <mesh castShadow><boxGeometry args={[.17, .12, .14]} /><meshStandardMaterial color="#9b8968" roughness={.96} /></mesh>}
          </group>)}
        </group>
        <group position={[outputOffset[0], .18, outputOffset[2]]} userData={{ bufferId: world.workstations?.[station.id]?.outputContainerId, affordances: ['pickup', 'inspect'] }}>
          <mesh castShadow receiveShadow><boxGeometry args={[.38, .30, .40]} /><meshStandardMaterial color="#6b5338" roughness={.96} /></mesh>
        </group>
        {station.kind === 'press' && <mesh castShadow position={[0, .85, .27]}><cylinderGeometry args={[.12, .12, .42, 10]} /><meshStandardMaterial color="#6b5736" metalness={.42} roughness={.5} /></mesh>}
        <mesh position={[0, 1.18, 0]}><sphereGeometry args={[.075, 8, 8]} /><meshStandardMaterial color={!active ? '#8b3434' : running ? '#e1b54d' : station.kind === 'composter' && compostQuarantined ? '#a84e40' : station.kind === 'composter' && compostMature ? '#6baf73' : station.kind === 'composter' && output.length ? '#d0a34d' : output.length ? '#6baf73' : '#73806e'} emissive={running ? '#a36b1c' : station.kind === 'composter' && compostQuarantined ? '#64251c' : '#000000'} emissiveIntensity={running || (station.kind === 'composter' && compostQuarantined) ? .5 : 0} /></mesh>
        {output.map((item, index) => {
          const tags = world.definitions[item.definitionId]?.tags ?? [];
          const isFiber = tags.includes('fiber');
          const isFine = item.definitionId.includes('dust') || item.definitionId.includes('fines');
          const isHurd = item.definitionId === HEMP_DECORTICATION_HURD_ID;
          const isTow = item.hempFiberProfile?.fiberClass === 'tow' || item.definitionId === HEMP_TOW_FIBRE_ID;
          return <group key={item.id} position={[outputOffset[0] - .12 + (index % 3) * .12, .42, outputOffset[2] - .08 + Math.floor(index / 3) * .12]}
            userData={{ entityId: item.id, affordances: ['pickup', 'inspect'], label: item.hempFiberProfile ? `${item.definitionId} · Grade ${item.hempFiberProfile.grade} · moyenne ${item.hempFiberProfile.meanLengthMm} mm · P10/P90 ${item.hempFiberProfile.lengthP10Mm}/${item.hempFiberProfile.lengthP90Mm} mm` : item.definitionId }}>
            {item.definitionId === PHYSICAL_COMPOST_ITEM_ID ? <group><mesh castShadow><boxGeometry args={[.22, .16, .17]} /><meshStandardMaterial color="#80664a" roughness={1} /></mesh><mesh position={[0, .09, .087]}><boxGeometry args={[.12, .03, .01]} /><meshStandardMaterial color="#c1b08a" /></mesh></group>
              : item.hempPulpProfile ? <mesh castShadow><cylinderGeometry args={[.09, .10, .10, 10]} /><meshStandardMaterial color="#65796a" roughness={.78} /></mesh>
                : item.hempPaperProfile || tags.includes('paper') ? <mesh castShadow><boxGeometry args={[.22, .018, .29]} /><meshStandardMaterial color="#d8cead" roughness={.96} /></mesh>
              : tags.includes('hemp-yarn') ? <group><mesh castShadow><cylinderGeometry args={[.085, .085, .16, 12]} /><meshStandardMaterial color="#8d7652" roughness={.86} /></mesh>{[-.10, -.06, -.02, .02, .06, .10].map(y => <mesh key={y} position={[0, y, 0]}><torusGeometry args={[.08, .012, 5, 14]} /><meshStandardMaterial color="#cfbd96" roughness={.95} /></mesh>)}</group>
                : tags.includes('hemp-cordage') ? <group><mesh castShadow><torusGeometry args={[.115, .035, 8, 20]} /><meshStandardMaterial color="#bda67e" roughness={.96} /></mesh><mesh castShadow rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[.075, .026, 8, 16]} /><meshStandardMaterial color="#9e895f" roughness={.94} /></mesh></group>
              : item.definitionId === HEMP_SEED_OIL_ID ? <><mesh castShadow><cylinderGeometry args={[.075, .075, .2, 10]} /><meshStandardMaterial color="#6c7a42" roughness={.38} /></mesh><mesh position={[0, .12, 0]}><cylinderGeometry args={[.035, .035, .05, 8]} /><meshStandardMaterial color="#aa9a70" /></mesh></>
                : item.definitionId === HEMP_SEED_BUTTER_ID ? <mesh castShadow><cylinderGeometry args={[.12, .1, .1, 12]} /><meshStandardMaterial color="#b89a54" roughness={.84} /></mesh>
                  : item.definitionId === HEMP_SEED_GALETTE_ID ? <mesh castShadow><cylinderGeometry args={[.13, .14, .055, 14]} /><meshStandardMaterial color="#bd9250" roughness={.92} /></mesh>
                    : isFiber && !isTow ? <group>{[-.045, 0, .045].map((z, strand) => <mesh key={strand} castShadow position={[0, .02, z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[.018, .018, item.hempFiberProfile?.meanLengthMm && item.hempFiberProfile.meanLengthMm > 300 ? .34 : .25, 6]} /><meshStandardMaterial color={item.hempFiberProfile?.grade === 'A' ? '#d8c69a' : '#c7b58a'} roughness={.98} /></mesh>)}</group>
                      : isTow ? <group>{[-.035, 0, .035].map((z, strand) => <mesh key={strand} castShadow position={[0, .015, z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[.021, .021, .15, 6]} /><meshStandardMaterial color="#b29a70" roughness={1} /></mesh>)}</group>
                        : isHurd ? <mesh castShadow><boxGeometry args={[.19, .12, .16]} /><meshStandardMaterial color="#a88a5b" roughness={1} /></mesh>
                          : isFine ? <mesh castShadow><sphereGeometry args={[.075, 8, 6]} /><meshStandardMaterial color="#89775a" roughness={1} /></mesh>
                            : <mesh castShadow><boxGeometry args={[.2, .12, .16]} /><meshStandardMaterial color={item.definitionId === HEMP_SEED_PROTEIN_FLOUR_ID ? '#b9aa83' : '#988665'} roughness={.96} /></mesh>}
          </group>;
        })}
      </group>;
    })}
    {waterSource && <group position={[waterSource.position.x, waterSource.position.y, waterSource.position.z]}
      userData={{ entityId: waterSource.id, affordances: ['draw-water', 'inspect'], label: 'Puits du compost' }}>
      <mesh castShadow receiveShadow position={[0, .21, 0]}><cylinderGeometry args={[.48, .52, .42, 12]} /><meshStandardMaterial color="#81796a" roughness={.96} /></mesh>
      {waterFraction > 0 && <mesh position={[0, .16 + waterFraction * .25, 0]} scale={[1, Math.max(.12, waterFraction), 1]}><cylinderGeometry args={[.335, .335, .07, 16]} /><meshStandardMaterial color="#384d4b" roughness={.32} metalness={.08} /></mesh>}
      <mesh castShadow position={[-.42, .75, 0]}><boxGeometry args={[.09, 1.05, .09]} /><primitive object={agedWoodMaterial} attach="material" /></mesh>
      <mesh castShadow position={[.42, .75, 0]}><boxGeometry args={[.09, 1.05, .09]} /><primitive object={agedWoodMaterial} attach="material" /></mesh>
      <mesh castShadow position={[0, 1.29, 0]}><boxGeometry args={[1.02, .09, .11]} /><primitive object={agedWoodMaterial} attach="material" /></mesh>
      <mesh castShadow position={[0, 1.05, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[.055, .055, .66, 10]} /><meshStandardMaterial color="#6f5337" roughness={.82} /></mesh>
      <mesh castShadow position={[.20, 1.02, .39]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[.035, .035, .42, 8]} /><meshStandardMaterial color="#8e8a7c" metalness={.55} roughness={.48} /></mesh>
      <mesh castShadow position={[0, .30, .59]}><cylinderGeometry args={[.14, .12, .24, 10]} /><meshStandardMaterial color="#785b3c" roughness={.96} /></mesh>
      <mesh position={[0, .44, .59]}><torusGeometry args={[.13, .018, 6, 10]} /><meshStandardMaterial color="#a28a62" roughness={.88} /></mesh>
    </group>}
    {world.containers[PHYSICAL_COMPOST_EQUIPMENT_CONTAINER_ID] && <group
      position={[PHYSICAL_COMPOST_EQUIPMENT_POSITION.x, PHYSICAL_COMPOST_EQUIPMENT_POSITION.y, PHYSICAL_COMPOST_EQUIPMENT_POSITION.z]}
      userData={{ containerId: PHYSICAL_COMPOST_EQUIPMENT_CONTAINER_ID, affordances: ['stock-equipment', 'inspect'], label: 'Râtelier communal du compost' }}>
      <mesh castShadow receiveShadow position={[0, .43, 0]}><boxGeometry args={[.92, .82, .54]} /><primitive object={agedWoodMaterial} attach="material" /></mesh>
      <mesh castShadow position={[0, .88, 0]}><boxGeometry args={[1.0, .07, .62]} /><primitive object={agedWoodMaterial} attach="material" /></mesh>
      <mesh position={[0, .56, .285]}><boxGeometry args={[.55, .3, .018]} /><meshStandardMaterial color="#5b4b34" roughness={.92} /></mesh>
      {world.containers[PHYSICAL_COMPOST_EQUIPMENT_CONTAINER_ID].itemIds.map((id, index) => {
        const item = world.items[id];
        if (!item) return null;
        const x = -.24 + index * .24;
        return <group key={id} position={[x, 1.02, .02]} userData={{ entityId: id, affordances: ['inspect'], label: item.definitionId }}>
          {item.definitionId === PHYSICAL_COMPOST_WATER_VESSEL_ID
            ? <><mesh castShadow><cylinderGeometry args={[.11, .13, .23, 10]} /><meshStandardMaterial color="#8a6945" roughness={.86} /></mesh><mesh position={[0, .14, 0]}><torusGeometry args={[.09, .016, 6, 10]} /><meshStandardMaterial color="#c5ae7e" /></mesh></>
            : <mesh castShadow rotation={[0, 0, -.5]}><boxGeometry args={[.06, .56, .07]} /><meshStandardMaterial color="#7a6246" roughness={.9} /></mesh>}
        </group>;
      })}
      <mesh position={[0, .12, .282]}><boxGeometry args={[.46, .04, .02]} /><meshStandardMaterial color="#d0b27a" roughness={.8} /></mesh>
    </group>}
  </group>;
}

/**
 * Visible pantry furniture is a projection of each household's persisted ContainerEntity.
 * Item meshes keep their physical item IDs; no render-only inventory is created.
 */
function PhysicalHouseholdPantries({ world }: { world: ReturnType<typeof useGameStore.getState>['physicalWorld'] }) {
  const households = Object.values(world.householdFood?.households ?? {});
  return <group>
    {households.map(household => {
      const layout = getPhysicalHouseholdPantryLayout(household.homeName);
      const pantry = world.containers[household.pantryContainerId];
      if (!layout || !pantry) return null;
      const { building, scale, localFurniturePosition, worldPosition } = layout;
      const items = pantry.itemIds.map(id => world.items[id]).filter(item => !!item
        && item.location.kind === 'container' && item.location.containerId === pantry.id);
      return <group key={household.id}>
        <RigidBody type="fixed" colliders={false} position={[worldPosition.x, worldPosition.y, worldPosition.z]} rotation={[0, building.yaw, 0]}>
          <CuboidCollider args={[.60 * scale, .72 * scale, .27 * scale]} />
        </RigidBody>
        <group position={[building.position[0], WORLD_SURFACE_Y, building.position[1]]}
          rotation={[0, building.yaw, 0]} scale={scale}>
        <group position={localFurniturePosition}
          userData={{ entityId: household.id, containerId: pantry.id, affordances: ['inspect', 'open'], label: `Garde-manger · ${household.homeName}` }}>
          {/* Timber carcass and shelves: one physical prop per saved household container. */}
          <mesh castShadow receiveShadow position={[0, .66, 0]}><boxGeometry args={[1.12, 1.30, .40]} /><meshStandardMaterial color="#543d29" roughness={.96} /></mesh>
          <mesh position={[0, .66, .215]}><boxGeometry args={[.98, 1.13, .035]} /><meshStandardMaterial color="#342b20" roughness={.98} /></mesh>
          {[-.50, .50].map(x => <mesh key={`post-${x}`} castShadow position={[x, .69, .03]}><boxGeometry args={[.075, 1.36, .48]} /><meshStandardMaterial color="#8a6842" roughness={.94} /></mesh>)}
          {[.16, .57, .98, 1.34].map(y => <mesh key={`shelf-${y}`} castShadow receiveShadow position={[0, y, 0]}><boxGeometry args={[1.18, .075, .52]} /><meshStandardMaterial color="#9a784f" roughness={.91} /></mesh>)}
          <mesh castShadow position={[0, 1.52, .02]}><boxGeometry args={[1.28, .12, .56]} /><meshStandardMaterial color="#493522" roughness={.95} /></mesh>
          <mesh position={[0, 1.53, .31]}><boxGeometry args={[.76, .20, .035]} /><meshStandardMaterial color="#334b32" roughness={.92} /></mesh>
          <mesh position={[0, 1.53, .333]}><boxGeometry args={[.60, .025, .012]} /><meshStandardMaterial color="#d0bb8d" roughness={.94} /></mesh>
          {items.slice(0, 16).map((item, index) => {
            const definition = world.definitions[item.definitionId];
            const tags = definition?.tags ?? [];
            const row = index % 4;
            const tier = Math.floor(index / 4);
            const x = -.37 + row * .245;
            const y = [.29, .70, 1.11, 1.44][tier] ?? 1.11;
            const z = .04;
            return <group key={item.id} position={[x, y, z]}
              userData={{ entityId: item.id, containerId: pantry.id, affordances: ['inspect'], label: item.definitionId.replaceAll('_', ' ') }}>
              {tags.includes('food') && tags.includes('meal')
                ? <mesh castShadow><cylinderGeometry args={[.085, .09, .045, 12]} /><meshStandardMaterial color="#c49a55" roughness={.92} /></mesh>
                : tags.includes('food') && (item.definitionId.includes('huile') || item.definitionId.includes('oil'))
                  ? <><mesh castShadow><cylinderGeometry args={[.055, .06, .16, 9]} /><meshStandardMaterial color="#718049" roughness={.34} /></mesh><mesh position={[0, .09, 0]}><cylinderGeometry args={[.027, .027, .035, 8]} /><meshStandardMaterial color="#bda36d" /></mesh></>
                  : tags.includes('food')
                    ? <mesh castShadow><boxGeometry args={[.14, .13, .12]} /><meshStandardMaterial color="#b2a17c" roughness={.97} /></mesh>
                    : <mesh castShadow><boxGeometry args={[.15, .12, .13]} /><meshStandardMaterial color="#8d704d" roughness={.97} /></mesh>}
            </group>;
          })}
          {items.length > 16 && <mesh position={[.36, .19, .29]}><boxGeometry args={[.16, .08, .018]} /><meshStandardMaterial color="#d8c99f" /></mesh>}
        </group>
        </group>
      </group>;
    })}
  </group>;
}

/** Visible household storage chests are a projection of their real ContainerEntity inventories. */
function PhysicalHouseholdGoodsChests({ world }: { world: ReturnType<typeof useGameStore.getState>['physicalWorld'] }) {
  return <group>
    {Object.values(world.householdGoods?.households ?? {}).map(home => {
      const chest = world.containers[home.storageContainerId];
      const position = chest?.position;
      if (!chest || !position) return null;
      const items = chest.itemIds.map(id => world.items[id]).filter((item): item is NonNullable<typeof item> => !!item
        && item.location.kind === 'container' && item.location.containerId === chest.id);
      return <group key={home.householdId} position={[position.x, WORLD_SURFACE_Y, position.z]}
        userData={{ entityId: home.householdId, containerId: chest.id, affordances: ['inspect', 'open'], label: 'Coffre des biens du foyer' }}>
        <mesh castShadow receiveShadow position={[0, .28, 0]}><boxGeometry args={[.68, .48, .48]} /><meshStandardMaterial color="#64472f" roughness={.95} /></mesh>
        <mesh castShadow position={[0, .55, -.015]} rotation={[-.035, 0, 0]}><boxGeometry args={[.72, .12, .53]} /><meshStandardMaterial color="#805c3b" roughness={.9} /></mesh>
        <mesh position={[0, .31, .245]}><boxGeometry args={[.16, .22, .018]} /><meshStandardMaterial color="#b08b4d" metalness={.42} roughness={.57} /></mesh>
        {[-.24, .24].map(x => <mesh key={x} position={[x, .29, .251]}><boxGeometry args={[.035, .42, .022]} /><meshStandardMaterial color="#a58b5d" metalness={.48} roughness={.55} /></mesh>)}
        {items.slice(0, 5).map((item, index) => {
          const tags = world.definitions[item.definitionId]?.tags ?? [];
          const x = -.23 + (index % 3) * .23;
          const z = -.16 + Math.floor(index / 3) * .27;
          return <group key={item.id} position={[x, .66, z]} userData={{ entityId: item.id, affordances: ['inspect'] }}>
            {tags.includes('tool')
              ? <><mesh castShadow rotation={[0, 0, -.2]}><boxGeometry args={[.055, .23, .055]} /><meshStandardMaterial color="#94754e" roughness={.91} /></mesh><mesh castShadow position={[.055, .10, 0]} rotation={[0, 0, -.2]}><boxGeometry args={[.17, .055, .07]} /><meshStandardMaterial color="#858b8a" metalness={.62} roughness={.46} /></mesh></>
              : tags.includes('clothing')
                ? <mesh castShadow><boxGeometry args={[.16, .075, .15]} /><meshStandardMaterial color="#72836a" roughness={.96} /></mesh>
                : tags.includes('hemp-derived')
                  ? <><mesh castShadow><cylinderGeometry args={[.045, .05, .13, 8]} /><meshStandardMaterial color="#71834b" roughness={.4} /></mesh><mesh position={[0, .075, 0]}><cylinderGeometry args={[.025, .025, .025, 8]} /><meshStandardMaterial color="#b69b6b" /></mesh></>
                  : <mesh castShadow><boxGeometry args={[.14, .10, .13]} /><meshStandardMaterial color="#b29a70" roughness={.97} /></mesh>}
          </group>;
        })}
        {items.length > 0 && <mesh position={[0, .77, .23]}><boxGeometry args={[.12, .045, .012]} /><meshStandardMaterial color="#d7c69a" roughness={.94} /></mesh>}
      </group>;
    })}
  </group>;
}

/** Visible cooperative stall backed by the persisted physical stock container. */
function PhysicalHempMarketStall({ world }: { world: ReturnType<typeof useGameStore.getState>['physicalWorld'] }) {
  const stock = world.containers[BASSE_RIVE_HEMP_MARKET_CONTAINER_ID];
  const items = (stock?.itemIds ?? []).map(id => world.items[id]).filter(Boolean);
  return <group position={[BASSE_RIVE_HEMP_MARKET_POSITION.x, WORLD_SURFACE_Y, BASSE_RIVE_HEMP_MARKET_POSITION.z]}
    userData={{ entityId: 'basse-rive-hemp-market', containerId: BASSE_RIVE_HEMP_MARKET_CONTAINER_ID, affordances: ['inspect', 'trade'], label: 'Comptoir coopératif du chanvre' }}>
    <mesh castShadow receiveShadow position={[0, .78, 0]}><boxGeometry args={[1.36, .12, .92]} /><primitive object={agedWoodMaterial} attach="material" /></mesh>
    {[-.58, .58].map(x => <mesh key={x} castShadow position={[x, .39, 0]}><boxGeometry args={[.10, .78, .10]} /><primitive object={agedWoodMaterial} attach="material" /></mesh>)}
    <mesh castShadow position={[0, 1.48, -.04]} rotation={[0, 0, -.025]}><boxGeometry args={[1.62, .12, 1.08]} /><meshStandardMaterial color="#6d7049" roughness={.92} /></mesh>
    <mesh castShadow position={[0, 1.58, -.04]}><coneGeometry args={[.88, .24, 4]} /><meshStandardMaterial color="#536b43" roughness={.98} /></mesh>
    {items.slice(0, 8).map((item, index) => <group key={item.id} position={[-.48 + (index % 4) * .32, .93, -.22 + Math.floor(index / 4) * .36]}
      userData={{ entityId: item.id, affordances: ['inspect', 'trade'] }}>
      {item.definitionId === HEMP_SEED_OIL_ID ? <mesh castShadow><cylinderGeometry args={[.065, .07, .19, 9]} /><meshStandardMaterial color="#78834d" roughness={.36} /></mesh>
        : item.definitionId === HEMP_SEED_BUTTER_ID ? <mesh castShadow><cylinderGeometry args={[.09, .10, .09, 10]} /><meshStandardMaterial color="#c1a15e" roughness={.86} /></mesh>
          : <mesh castShadow><boxGeometry args={[.16, .12, .14]} /><meshStandardMaterial color="#a98a58" roughness={.94} /></mesh>}
    </group>)}
    <mesh position={[0, 1.07, .475]}><boxGeometry args={[.92, .20, .035]} /><meshStandardMaterial color="#314c31" roughness={.9} /></mesh>
    <pointLight position={[0, 1.85, 0]} color="#d6bd82" intensity={.6} distance={4} />
  </group>;
}


/** Separate tools-and-household-goods stall backed only by its real market stock container. */
function PhysicalHouseholdGoodsMarketStall({ world }: { world: ReturnType<typeof useGameStore.getState>['physicalWorld'] }) {
  const stock = world.containers[BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_CONTAINER_ID];
  const items = (stock?.itemIds ?? []).map(id => world.items[id]).filter((item): item is NonNullable<typeof item> => !!item
    && item.location.kind === 'container' && item.location.containerId === BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_CONTAINER_ID);
  return <group position={[BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_POSITION.x, WORLD_SURFACE_Y, BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_POSITION.z]}
    userData={{ entityId: 'basse-rive-household-goods-market', containerId: BASSE_RIVE_HOUSEHOLD_GOODS_MARKET_CONTAINER_ID,
      affordances: ['inspect', 'trade'], label: 'Magasin des foyers · outils, vêtements, matériaux et dérivés du chanvre' }}>
    <mesh castShadow receiveShadow position={[0, .78, 0]}><boxGeometry args={[1.48, .13, .98]} /><primitive object={agedWoodMaterial} attach="material" /></mesh>
    {[-.64, .64].map(x => <mesh key={x} castShadow position={[x, .39, 0]}><boxGeometry args={[.11, .78, .11]} /><primitive object={agedWoodMaterial} attach="material" /></mesh>)}
    <mesh castShadow position={[0, 1.46, -.02]} rotation={[0, 0, .02]}><boxGeometry args={[1.74, .13, 1.12]} /><meshStandardMaterial color="#7b6044" roughness={.94} /></mesh>
    <mesh castShadow position={[0, 1.56, -.03]}><coneGeometry args={[.94, .25, 4]} /><meshStandardMaterial color="#806044" roughness={.98} /></mesh>
    <mesh position={[0, 1.06, .51]}><boxGeometry args={[1.04, .23, .035]} /><meshStandardMaterial color="#3d5138" roughness={.91} /></mesh>
    <mesh position={[0, 1.06, .534]}><boxGeometry args={[.82, .025, .012]} /><meshStandardMaterial color="#d1be91" roughness={.94} /></mesh>
    {items.slice(0, 8).map((item, index) => {
      const tags = world.definitions[item.definitionId]?.tags ?? [];
      return <group key={item.id} position={[-.55 + (index % 4) * .36, .94, -.25 + Math.floor(index / 4) * .38]}
        userData={{ entityId: item.id, affordances: ['inspect', 'trade'], label: item.definitionId.replaceAll('_', ' ') }}>
        {tags.includes('tool')
          ? <><mesh castShadow rotation={[0, 0, -.16]}><boxGeometry args={[.055, .28, .055]} /><meshStandardMaterial color="#98764c" roughness={.9} /></mesh><mesh castShadow position={[.06, .12, 0]} rotation={[0, 0, -.16]}><boxGeometry args={[.19, .06, .075]} /><meshStandardMaterial color="#8a9290" metalness={.68} roughness={.4} /></mesh></>
          : tags.includes('clothing')
            ? <mesh castShadow><boxGeometry args={[.20, .09, .16]} /><meshStandardMaterial color="#6e8068" roughness={.96} /></mesh>
            : tags.includes('hemp-derived')
              ? <><mesh castShadow><cylinderGeometry args={[.065, .07, .18, 9]} /><meshStandardMaterial color="#76814d" roughness={.4} /></mesh><mesh position={[0, .10, 0]}><cylinderGeometry args={[.032, .032, .03, 8]} /><meshStandardMaterial color="#c2a876" /></mesh></>
              : <mesh castShadow><boxGeometry args={[.18, .13, .15]} /><meshStandardMaterial color="#b59a6c" roughness={.97} /></mesh>}
      </group>;
    })}
    <pointLight position={[0, 1.85, 0]} color="#e0c18c" intensity={.48} distance={4.5} />
  </group>;
}


/** Quarry, kiln and lime finishing stations are visual projections of the authoritative physical containers. */
function PhysicalLimeIndustryProps({ world }: { world: ReturnType<typeof useGameStore.getState>['physicalWorld'] }) {
  const layout = PHYSICAL_LIME_INDUSTRY_LAYOUT;
  const quarry = world.limeIndustry?.quarry;
  const tools = world.containers[PHYSICAL_LIME_QUARRY_TOOLS_ID];
  const rawOutput = world.containers[PHYSICAL_LIME_QUARRY_OUTPUT_ID];
  const maintenanceStores = world.containers[PHYSICAL_LIME_MAINTENANCE_STORES_ID];
  const stationSpecs = [
    { id: PHYSICAL_LIME_CRUSHER_ID, kind: 'crusher', label: 'Concasseur et calibreur de calcaire' },
    { id: PHYSICAL_LIME_KILN_ID, kind: 'kiln', label: 'Four à chaux hydraulique' },
    { id: PHYSICAL_LIME_SLACKER_ID, kind: 'slaker', label: 'Bac d’extinction contrôlée' },
    { id: PHYSICAL_LIME_GRINDER_ID, kind: 'grinder', label: 'Broyeur et finisseur de liant' },
  ] as const;
  const itemStack = (containerId: string, offset: number, tint: string) => {
    const container = world.containers[containerId];
    return container?.itemIds.slice(0, 12).map((id, index) => {
      const item = world.items[id];
      if (!item || item.location.kind !== 'container' || item.location.containerId !== containerId) return null;
      const quarantineRecord = Object.values(world.limeIndustry?.fuelQuarantineRecords ?? {}).find(record => record.itemId === id);
      const treatment = quarantineRecord ? world.limeIndustry?.fuelTreatmentJobs?.[quarantineRecord.id] : undefined;
      const displayLabel = quarantineRecord ? `Combustible contrôlé · ${quarantineRecord.reason} · ${quarantineRecord.recommendedAction} · ${treatment?.phase ?? quarantineRecord.status}` : item.definitionId.replaceAll('_', ' ');
      return <mesh key={id} castShadow receiveShadow position={[offset + (index % 3 - 1) * .18, .30 + Math.floor(index / 3) * .12, (index % 2) * .12]}
        userData={{ entityId: id, affordances: ['inspect', 'pickup'], label: displayLabel }}>
        <boxGeometry args={[.16, .10, .14]} /><meshStandardMaterial color={tint} roughness={.96} />
      </mesh>;
    }) ?? null;
  };
  return <group>
    <group position={[layout.quarryFace.position[0], WORLD_SURFACE_Y, layout.quarryFace.position[1]]}
      userData={{ entityId: quarry?.id ?? 'basse-rive-limestone-quarry-face', affordances: ['inspect', 'work'], label: 'Front de carrière · réserve géologique' }}>
      <mesh castShadow receiveShadow position={[0,.58,0]}><dodecahedronGeometry args={[.9,1]} /><meshStandardMaterial color="#8e8b80" roughness={1} /></mesh>
      <mesh castShadow position={[-.55,.24,.18]} rotation={[.08,.34,.04]}><dodecahedronGeometry args={[.32,0]} /><meshStandardMaterial color="#a19d91" roughness={1} /></mesh>
      <mesh castShadow position={[.5,.20,-.15]} rotation={[.1,-.2,0]}><dodecahedronGeometry args={[.28,0]} /><meshStandardMaterial color="#77786f" roughness={1} /></mesh>
      <mesh position={[0,1.24,0]}><boxGeometry args={[.78,.035,.035]} /><meshStandardMaterial color="#9a7950" /></mesh>
    </group>
    {tools?.position && <group position={[tools.position.x, WORLD_SURFACE_Y, tools.position.z]}
      userData={{ containerId: tools.id, affordances: ['inspect', 'pickup'], label: 'Râtelier des outils de carrière' }}>
      <mesh castShadow receiveShadow position={[0,.48,0]}><boxGeometry args={[.66,.12,.45]} /><meshStandardMaterial color="#76583d" roughness={.95} /></mesh>
      {[-.25,.25].map(x => <mesh key={x} castShadow position={[x,.22,0]}><boxGeometry args={[.07,.44,.07]} /><meshStandardMaterial color="#75573d" /></mesh>)}
      {itemStack(tools.id, -.08, '#8e8c84')}
    </group>}
    {rawOutput?.position && <group position={[rawOutput.position.x, WORLD_SURFACE_Y, rawOutput.position.z]}
      userData={{ containerId: rawOutput.id, affordances: ['inspect', 'pickup'], label: 'Stock de pierre brute extraite' }}>
      <mesh castShadow receiveShadow position={[0,.12,0]}><boxGeometry args={[.92,.20,.72]} /><meshStandardMaterial color="#705d4c" roughness={.96} /></mesh>
      {itemStack(rawOutput.id, 0, '#98958a')}
    </group>}
    {maintenanceStores?.position && <group position={[maintenanceStores.position.x, WORLD_SURFACE_Y, maintenanceStores.position.z]}
      userData={{ containerId: PHYSICAL_LIME_MAINTENANCE_STORES_ID, affordances: ['inspect', 'pickup'],
        label: 'Magasin de maintenance industrielle · briques réfractaires, joints, pales, axes et courroies · stock initial fini' }}>
      <mesh castShadow receiveShadow position={[0,.24,0]}><boxGeometry args={[1.12,.48,.82]} /><meshStandardMaterial color="#76583d" roughness={.96} /></mesh>
      <mesh castShadow receiveShadow position={[0,.50,0]} rotation={[0,0,-.025]}><boxGeometry args={[1.18,.10,.88]} /><meshStandardMaterial color="#896b49" roughness={.94} /></mesh>
      {[-.40,-.13,.14,.41].map(x => <mesh key={x} position={[x,.25,.416]}><boxGeometry args={[.025,.30,.018]} /><meshStandardMaterial color="#4f4234" roughness={1} /></mesh>)}
      {itemStack(PHYSICAL_LIME_MAINTENANCE_STORES_ID, -.08, '#9c8b70')}
    </group>}
    {stationSpecs.map(spec => {
      const station = world.workstations[spec.id];
      const stationLayout = layout.stations.find(entry => entry.id === spec.id);
      if (!station || !stationLayout) return null;
      const input = world.containers[station.inputContainerId];
      const output = world.containers[station.outputContainerId];
      const running = Object.values(world.workOrders ?? {}).some(order => order.workstationId === spec.id && order.status === 'running');
      const incident = Object.values(world.limeIndustry?.equipmentIncidents ?? {}).find(value => value.workstationId === spec.id && value.status === 'active');
      const maintenance = Object.values(world.limeIndustry?.maintenanceJobs ?? {}).find(value => value.workstationId === spec.id && value.phase !== 'completed');
      const machineStatus = station.operationalStatus ?? 'ready';
      const statusTint = machineStatus === 'failed' ? '#bd5547' : machineStatus === 'maintenance' ? '#d5a04d' : machineStatus === 'degraded' ? '#c48d45' : '#6e9b70';
      const machineLabel = `${spec.label} · ${machineStatus} · ${station.condition.toFixed(1)}%${incident ? ` · ${incident.reason}` : ''}${maintenance ? ` · ${maintenance.procedureId ?? 'maintenance'} · ${maintenance.phase}${(maintenance.safetyTicksRemaining ?? 0) > 0 ? ` · consignation ${maintenance.safetyTicksRemaining} tick(s)` : ''}` : ''}`;
      return <group key={spec.id} position={[stationLayout.position[0], WORLD_SURFACE_Y, stationLayout.position[1]]}
        userData={{ entityId: spec.id, affordances: ['inspect', 'operate'], label: machineLabel, status: machineStatus, condition: station.condition, incidentId: incident?.id, maintenanceJobId: maintenance?.id }}>
        {spec.kind === 'crusher' ? <group>
          <mesh castShadow receiveShadow position={[0,.38,0]}><boxGeometry args={[.92,.60,.66]} /><meshStandardMaterial color="#77766e" roughness={.9} /></mesh>
          {[-.21,.21].map(x => <mesh key={x} castShadow position={[x,.76,0]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.13,.13,.72,12]} /><meshStandardMaterial color="#8b8e88" metalness={.56} roughness={.46} /></mesh>)}
        </group> : spec.kind === 'kiln' ? <group>
          <mesh castShadow receiveShadow position={[0,.54,0]}><cylinderGeometry args={[.58,.65,1.02,14]} /><meshStandardMaterial color="#77716a" roughness={.98} /></mesh>
          <mesh castShadow position={[0,1.12,0]}><cylinderGeometry args={[.18,.22,.28,10]} /><meshStandardMaterial color="#67635e" roughness={.98} /></mesh>
          <mesh position={[0,.40,.53]}><circleGeometry args={[.22,16]} /><meshStandardMaterial color={machineStatus === 'failed' ? statusTint : running ? '#f0a04d' : machineStatus === 'degraded' ? statusTint : '#453b32'} emissive={running ? '#d65b18' : machineStatus === 'failed' ? '#5b1713' : '#000000'} emissiveIntensity={running || machineStatus === 'failed' ? .8 : 0} /></mesh>
        </group> : spec.kind === 'slaker' ? <group>
          <mesh castShadow receiveShadow position={[0,.36,0]}><boxGeometry args={[.94,.58,.66]} /><meshStandardMaterial color="#7b705f" roughness={.94} /></mesh>
          <mesh position={[0,.68,0]}><boxGeometry args={[.74,.035,.48]} /><meshStandardMaterial color="#b3b6a4" roughness={.52} /></mesh>
          <mesh position={[0,.71,0]}><boxGeometry args={[.64,.02,.38]} /><meshStandardMaterial color="#b8c5bc" roughness={.42} transparent opacity={.78} /></mesh>
        </group> : <group>
          <mesh castShadow receiveShadow position={[0,.36,0]}><boxGeometry args={[.86,.56,.64]} /><meshStandardMaterial color="#756c5e" roughness={.96} /></mesh>
          <mesh castShadow position={[0,.74,.02]} rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[.30,.30,.12,16]} /><meshStandardMaterial color="#99958a" metalness={.52} roughness={.5} /></mesh>
        </group>}
        <mesh position={[0,1.26,0]}><boxGeometry args={[.48,.035,.035]} /><meshStandardMaterial color={running ? '#79ad70' : '#92754e'} emissive={running ? '#304d2d' : '#000000'} emissiveIntensity={running ? .35 : 0} /></mesh>
        {[{ container: input, offset: stationLayout.input.position, tint: '#826748' }, { container: output, offset: stationLayout.output.position, tint: '#a18c69' }].map((entry, index) => {
          if (!entry.container) return null;
          return <group key={entry.container.id} position={[entry.offset[0] - stationLayout.position[0],.10,entry.offset[1] - stationLayout.position[1]]}
            userData={{ containerId: entry.container.id, affordances: ['inspect', 'deposit', 'pickup'], label: index === 0 ? 'Intrants' : 'Produits' }}>
            <mesh castShadow receiveShadow><boxGeometry args={[.42,.20,.40]} /><meshStandardMaterial color={entry.tint} roughness={.96} /></mesh>
            {itemStack(entry.container.id, -.06, spec.kind === 'kiln' && index === 0 ? '#aaa397' : '#9b927e')}
          </group>;
        })}
      </group>;
    })}
    {world.containers[HEMP_LIME_BINDER_PALLET_ID]?.position && <group position={[world.containers[HEMP_LIME_BINDER_PALLET_ID].position!.x,WORLD_SURFACE_Y,world.containers[HEMP_LIME_BINDER_PALLET_ID].position!.z]}
      userData={{ containerId: HEMP_LIME_BINDER_PALLET_ID, affordances: ['inspect','pickup'], label: 'Palettes de chaux hydraulique produite localement' }}>
      <mesh castShadow receiveShadow position={[0,.12,0]}><boxGeometry args={[.88,.22,.70]} /><meshStandardMaterial color="#805f43" roughness={.96} /></mesh>
      {itemStack(HEMP_LIME_BINDER_PALLET_ID, -.04, '#d0c6af')}
    </group>}
    {world.containers[PHYSICAL_LIME_FUEL_QUARANTINE_ID]?.position && <group position={[world.containers[PHYSICAL_LIME_FUEL_QUARANTINE_ID].position!.x,WORLD_SURFACE_Y,world.containers[PHYSICAL_LIME_FUEL_QUARANTINE_ID].position!.z]}
      userData={{ containerId: PHYSICAL_LIME_FUEL_QUARANTINE_ID, affordances: ['inspect', 'pickup'], label: 'Quarantaine des combustibles hors spécification' }}>
      <mesh castShadow receiveShadow position={[0,.13,0]}><boxGeometry args={[.98,.24,.76]} /><meshStandardMaterial color="#59483b" roughness={.98} /></mesh>
      <mesh castShadow position={[0,.30,0]}><boxGeometry args={[.82,.10,.62]} /><meshStandardMaterial color="#a59a82" roughness={1} /></mesh>
      <mesh castShadow position={[-.22,.49,.02]} rotation={[.04,0,.05]}><boxGeometry args={[.30,.30,.30]} /><meshStandardMaterial color="#68645c" roughness={1} /></mesh>
      <mesh castShadow position={[.18,.46,-.04]} rotation={[0,.18,-.08]}><boxGeometry args={[.30,.25,.28]} /><meshStandardMaterial color="#777269" roughness={1} /></mesh>
      {itemStack(PHYSICAL_LIME_FUEL_QUARANTINE_ID, -.06, '#77736a')}
    </group>}
    {world.containers[PHYSICAL_LIME_FUEL_DRYER_ID]?.position && <group position={[world.containers[PHYSICAL_LIME_FUEL_DRYER_ID].position!.x,WORLD_SURFACE_Y,world.containers[PHYSICAL_LIME_FUEL_DRYER_ID].position!.z]}
      userData={{ containerId: PHYSICAL_LIME_FUEL_DRYER_ID, affordances: ['inspect', 'pickup'], label: 'Séchoir de reconditionnement des poussières de chanvre' }}>
      <mesh castShadow receiveShadow position={[0,.28,0]}><boxGeometry args={[1.18,.52,.82]} /><meshStandardMaterial color="#8a6948" roughness={.96} /></mesh>
      <mesh castShadow receiveShadow position={[0,.60,0]}><boxGeometry args={[1.02,.08,.72]} /><meshStandardMaterial color="#b08c5f" roughness={.92} /></mesh>
      {[-.36,-.12,.12,.36].map(x=><mesh key={x} position={[x,.48,.426]}><boxGeometry args={[.035,.30,.025]}/><meshStandardMaterial color="#514d43" metalness={.28}/></mesh>)}
      {itemStack(PHYSICAL_LIME_FUEL_DRYER_ID, -.08, '#aa8b60')}
    </group>}
    {world.containers[PHYSICAL_LIME_FUEL_REJECT_ID]?.position && <group position={[world.containers[PHYSICAL_LIME_FUEL_REJECT_ID].position!.x,WORLD_SURFACE_Y,world.containers[PHYSICAL_LIME_FUEL_REJECT_ID].position!.z]}
      userData={{ containerId: PHYSICAL_LIME_FUEL_REJECT_ID, affordances: ['inspect', 'pickup'], label: 'Bac fermé de rebut combustible non compostable' }}>
      <mesh castShadow receiveShadow position={[0,.20,0]}><boxGeometry args={[.94,.40,.72]} /><meshStandardMaterial color="#5d5148" roughness={.98} /></mesh>
      <mesh castShadow receiveShadow position={[0,.44,0]}><boxGeometry args={[.98,.08,.76]} /><meshStandardMaterial color="#73685d" roughness={.98} /></mesh>
      {itemStack(PHYSICAL_LIME_FUEL_REJECT_ID, -.06, '#655c53')}
    </group>}
  </group>;
}

function PhysicalHempConstructionProps({ world }: { world: ReturnType<typeof useGameStore.getState>['physicalWorld'] }) {
  const specs = [
    { id: HEMP_LIME_HURD_CLEANER_ID, label: 'Nettoyeur de chènevotte', kind: 'cleaner' },
    { id: HEMP_LIME_MIXER_ID, label: 'Mélangeur chanvre-chaux', kind: 'mixer' },
    { id: HEMP_LIME_PRESS_ID, label: 'Presse à blocs', kind: 'press' },
    { id: HEMP_LIME_CURING_ID, label: 'Aire de cure', kind: 'curing' },
  ] as const;
  const water = world.containers[HEMP_LIME_WATER_RESERVOIR_ID];
  const binder = world.containers[HEMP_LIME_BINDER_PALLET_ID];
  const staging = world.containers[HEMP_LIME_SITE_STAGING_ID];
  const wallSite = world.constructionSites?.[HEMP_LIME_WALL_SITE_ID];
  const waterMl = (water?.itemIds ?? []).reduce((sum, id) => sum + (world.items[id]?.definitionId === PHYSICAL_COMPOST_WATER_ITEM_ID ? world.items[id].quantity : 0), 0);
  return <group>
    {specs.map(spec => {
      const layout = HEMP_LIME_CONSTRUCTION_LAYOUT.stations.find(entry => entry.id === spec.id);
      if (!layout) return null;
      const workstation = world.workstations[spec.id];
      const input = workstation ? world.containers[workstation.inputContainerId] : undefined;
      const output = workstation ? world.containers[workstation.outputContainerId] : undefined;
      const running = Object.values(world.workOrders ?? {}).some(order => order.workstationId === spec.id && order.status === 'running');
      return <group key={spec.id} position={[layout.position[0], WORLD_SURFACE_Y, layout.position[1]]} userData={{ entityId: spec.id, affordances: ['inspect', 'operate'], label: spec.label }}>
        {spec.kind === 'cleaner' ? <group><mesh castShadow receiveShadow position={[0,.42,0]}><boxGeometry args={[.9,.72,.58]}/><meshStandardMaterial color="#776b58" roughness={.9}/></mesh><mesh castShadow position={[0,.82,0]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.14,.14,.76,12]}/><meshStandardMaterial color="#8a887c" metalness={.45} roughness={.55}/></mesh></group>
          : spec.kind === 'mixer' ? <group><mesh castShadow receiveShadow position={[0,.42,0]}><cylinderGeometry args={[.42,.36,.78,12]}/><meshStandardMaterial color="#746b5b" roughness={.88}/></mesh><mesh castShadow position={[0,.84,0]}><torusGeometry args={[.34,.045,8,16]}/><meshStandardMaterial color="#8f8b7d" metalness={.5}/></mesh><mesh position={[0,.48,0]}><cylinderGeometry args={[.26,.26,.05,12]}/><meshStandardMaterial color="#8caa9b" roughness={.55}/></mesh></group>
            : spec.kind === 'press' ? <group><mesh castShadow receiveShadow position={[0,.48,0]}><boxGeometry args={[.86,.9,.66]}/><meshStandardMaterial color="#6d6255" roughness={.88}/></mesh><mesh castShadow position={[0,.96,0]}><boxGeometry args={[.58,.12,.48]}/><meshStandardMaterial color="#8b887e" metalness={.48}/></mesh><mesh castShadow position={[0,.73,0]}><boxGeometry args={[.48,.12,.38]}/><meshStandardMaterial color="#b39a6e" roughness={.92}/></mesh></group>
              : <group>{[-.42,-.14,.14,.42].map((x,index)=><mesh key={index} castShadow receiveShadow position={[x,.12,0]}><boxGeometry args={[.22,.22,.62]}/><meshStandardMaterial color="#a78e67" roughness={.95}/></mesh>)}</group>}
        <mesh position={[0,1.08,0]}><boxGeometry args={[.48,.035,.035]}/><meshStandardMaterial color={running ? '#78a86d' : '#9a7950'}/></mesh>
        {[{ container: input, offset: layout.input.position }, { container: output, offset: layout.output.position }].map((entry, index) => {
          if (!entry.container) return null;
          return (
            <group key={index} position={[entry.offset[0] - layout.position[0], .16, entry.offset[1] - layout.position[1]]}
              userData={{ containerId: entry.container.id, affordances: ['inspect', 'deposit', 'pickup'] }}>
              <mesh castShadow receiveShadow><boxGeometry args={[.42, .28, .42]} /><meshStandardMaterial color={index === 0 ? '#806345' : '#a58b62'} roughness={.95} /></mesh>
              <mesh position={[0, .16, 0]}><boxGeometry args={[.32, .025, .32]} /><meshStandardMaterial color="#c4b18b" /></mesh>
              {entry.container.itemIds.map((itemId, itemIndex) => {
                const item = world.items[itemId];
                if (!item) return null;
                const cured = item.definitionId === HEMP_LIME_CURED_BLOCK_ID;
                const wet = item.definitionId === HEMP_LIME_WET_BLOCK_ID;
                return <mesh key={itemId} castShadow position={[(itemIndex % 2 - .5) * .13, .29 + Math.floor(itemIndex / 2) * .12, 0]}
                  userData={{ entityId: item.id, affordances: ['inspect', 'pickup'] }}>
                  <boxGeometry args={cured || wet ? [.22, .14, .16] : [.14, .10, .14]} />
                  <meshStandardMaterial color={cured ? '#c9b995' : wet ? '#8f8064' : '#aa8f68'} roughness={.96} />
                </mesh>;
              })}
            </group>
          );
        })}
      </group>;
    })}
    {staging?.position ? (
      <group position={[staging.position.x, WORLD_SURFACE_Y, staging.position.z]}
        userData={{ containerId: HEMP_LIME_SITE_STAGING_ID, affordances: ['inspect', 'pickup'], label: 'Stockage de chantier · blocs chanvre-chaux' }}>
        <mesh castShadow receiveShadow position={[0, .12, 0]}>
          <boxGeometry args={[1.05, .22, .82]} />
          <meshStandardMaterial color="#806044" roughness={.96} />
        </mesh>
        {staging.itemIds.map((id, index) => {
          const item = world.items[id];
          return item ? (
            <mesh key={id} castShadow position={[(index % 3 - .9) * .25, .34 + Math.floor(index / 3) * .18, 0]}
              userData={{ entityId: id, affordances: ['inspect', 'pickup'] }}>
              <boxGeometry args={[.30, .20, .10]} />
              <meshStandardMaterial color="#c9b995" roughness={.96} />
            </mesh>
          ) : null;
        })}
      </group>
    ) : null}
    {water?.position && <group position={[water.position.x,WORLD_SURFACE_Y,water.position.z]} userData={{containerId:water.id,affordances:['inspect','deposit'],label:`Réserve chanvre-chaux · ${waterMl} ml`}}><mesh castShadow receiveShadow position={[0,.42,0]}><cylinderGeometry args={[.34,.38,.82,12]}/><meshStandardMaterial color="#71543a" roughness={.92}/></mesh><mesh position={[0,.14,0]}><cylinderGeometry args={[.29,.29,.28,12]}/><meshStandardMaterial color="#6f9a9b" transparent opacity={.75}/></mesh></group>}
    {binder?.position && <group position={[binder.position.x,WORLD_SURFACE_Y,binder.position.z]} userData={{containerId:binder.id,affordances:['inspect','deposit'],label:`Palette de chaux · ${binder.itemIds.length} lot(s)`}}><mesh castShadow receiveShadow position={[0,.12,0]}><boxGeometry args={[.92,.2,.72]}/><meshStandardMaterial color="#806044" roughness={.96}/></mesh>{binder.itemIds.map((id,index)=><mesh key={id} castShadow position={[(index%3-.9)*.24,.34+Math.floor(index/3)*.16,0]}><boxGeometry args={[.22,.14,.28]}/><meshStandardMaterial color="#d4d0c5" roughness={.92}/></mesh>)}</group>}
    {wallSite?.placementSocketIds.flatMap(socketId => {
      const socket = world.installSockets?.[socketId];
      const item = socket?.installedItemId ? world.items[socket.installedItemId] : undefined;
      if (!socket || !item || item.location.kind !== 'installed') return [];
      return [<mesh key={item.id} castShadow receiveShadow position={[socket.position.x, socket.position.y, socket.position.z]}
        userData={{ entityId: item.id, constructionSiteId: wallSite.id, placementSlotId: socket.id, affordances: ['inspect'] }}>
        <boxGeometry args={[.20, .15, .10]} />
        <meshStandardMaterial color="#c9b995" roughness={.96} />
      </mesh>];
    })}
  </group>;
}
