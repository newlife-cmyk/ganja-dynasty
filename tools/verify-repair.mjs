import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
let ts;
try {
  ts = require('typescript');
} catch {
  const fallback = process.env.TYPESCRIPT_PATH;
  if (!fallback) throw new Error('Installe les dépendances avec npm install avant npm run check:repair.');
  ts = require(fallback);
}
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
require.extensions['.ts'] = (module, filename) => {
  const source = fs.readFileSync(filename, 'utf8');
  const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } });
  module._compile(output.outputText, filename);
};
let count = 0;
function check(condition, message) {
  assert.ok(condition, message);
  count += 1;
}
function read(relative) { return fs.readFileSync(path.join(root, relative), 'utf8'); }
function loadPure(relative) {
  const source = read(relative);
  const output = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    reportDiagnostics: true,
  });
  const errors = (output.diagnostics ?? []).filter((d) => d.category === ts.DiagnosticCategory.Error);
  assert.equal(errors.length, 0, `${relative} must transpile without syntax errors`);
  const module = { exports: {} };
  const localRequire = createRequire(path.join(root, relative));
  new Function('exports', 'require', 'module', output.outputText)(module.exports, localRequire, module);
  return module.exports;
}

const pkg = JSON.parse(read('package.json'));
check(/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(pkg.version), 'package version is valid stable or prerelease SemVer');
check(read('src/systems/save/saveGame.ts').includes('SAVE_VERSION = 14') && read('src/systems/save/saveGame.ts').includes('migrateV11ToV12') && read('src/systems/save/saveGame.ts').includes('migrateV12ToV13') && read('src/systems/save/saveGame.ts').includes('migrateV13ToV14'), 'save schema v14 preserves prior migrations and adds persistent workshop orders');
check(pkg.scripts['check:repair'] === 'node tools/verify-repair.mjs', 'repair check script must be registered');
check(pkg.scripts['check:food-production'] === 'node tools/verify-food-production.cjs' && fs.existsSync(path.join(root, 'tools/verify-food-production.cjs')), 'integrated food-production verifier is registered and present');
const economyAudit = read('tools/audit-village-economy.cjs');
check(economyAudit.includes("require.extensions['.ts']") && economyAudit.includes("require(path.join(root, 'src/simulation/economy.ts'))"), 'long-horizon economy audit uses the integrated economy tick and resolves local TypeScript dependencies outside Vite');
const storeSource = read('src/core/store.ts');
check(storeSource.includes('reservePhysicalMaterial') && storeSource.includes('releasePhysicalMaterial') && storeSource.includes('completeWorkshopBatch'), 'the game store exposes reservation, release and atomic workshop batch commands');
check(read('docs/architecture/physical-workshop-batches.md').includes('Chaîne textile physique') && read('docs/architecture/physical-workshop-batches.md').includes('shipment-cargo-') && read('docs/architecture/physical-workshop-batches.md').includes('workshopLedgerBridge.ts'), 'the physical workshop contract documents the v0.10.49 textile and freight integration boundary');
check(pkg.scripts['check:workshop-ledger-selection'] === 'node tools/verify-workshop-ledger-selection.mjs' && fs.existsSync(path.join(root, 'tools/verify-workshop-ledger-selection.mjs')), 'the physical recipe-selection verifier is registered and present');
const workshopProduction = read('src/simulation/workshopProduction.ts');
check(workshopProduction.includes('export function workshopStockView(') && workshopProduction.includes('export function allocateWorkshopInputs('), 'recipe planning combines aggregate and physical stock with an explicit input allocation');
const economySource = read('src/simulation/economy.ts');
const ledgerSource = read('src/simulation/materialLedger.ts');
check(economySource.includes('getWorkshopPhysicalStock') && economySource.includes('workshopPhysicalStockCache') && economySource.includes("location.kind==='warehouse'||location.kind==='loading_bay'") && ledgerSource.includes('getReservedMaterialAmount') && ledgerSource.includes("reservation.status !== 'reserved'"), 'physical recipe availability uses a snapshot cache and an incremental active-reservation index');
check(read('src/simulation/villages.ts').includes('consumePhysicalWorkshopInputs') && read('src/simulation/villages.ts').includes('inputAllocations'), 'same-tick resident planning consumes physical availability and persists source allocation');
check(read('src/simulation/economy.ts').includes('syncWorkshopLedgerTransitions'), 'the hourly economy tick invokes the physical workshop bridge');
const regionalExports = read('src/simulation/regionalExports.ts');
check(regionalExports.includes('exportRegionalPhysicalSurplus') && regionalExports.includes('isRegionalPhysicalExportConsistent') && regionalExports.includes("status: 'settled'"), 'regional physical exports have durable, validated sale records and ledger receipts');
check(read('src/simulation/materialLedger.ts').includes('exportPhysicalMaterial') && read('src/simulation/materialLedger.ts').includes('regional_physical_export'), 'physical exports debit allocated warehouse stock through an idempotent ledger operation');
check(read('src/simulation/economy.ts').includes('physicalExports?: RegionalPhysicalExportRecord[]') && read('src/simulation/economy.ts').includes('exportRegionalPhysicalSurplus'), 'economy persists physical export history while keeping v12 history optional');
check(read('src/simulation/villages.ts').includes("if(id==='basse_rive'&&candidate.good==='toile')continue;"), 'legacy aggregate cloth is excluded from parallel export after the physical migration');
check(pkg.scripts['check:regional-exports'] === 'node tools/verify-regional-physical-exports.mjs' && fs.existsSync(path.join(root, 'tools/verify-regional-physical-exports.mjs')), 'the physical export regression verifier is registered and present');
check(read('src/simulation/workshopProduction.ts').includes("hemp_breaking:new Set<Material>(['fibre','poussiere_chanvre'])") && !read('src/simulation/workshopProduction.ts').includes("hemp_breaking:new Set<Material>(['fibre','chenevotte','poussiere_chanvre'])") && read('src/simulation/workshopProduction.ts').includes("spinning:new Set<Material>(['fil'])") && read('src/simulation/workshopProduction.ts').includes("weaving:new Set<Material>(['toile'])"), 'the migrated textile chain outputs stay physical while compost-dependent shives remain aggregate');
check(read('src/simulation/villages.ts').includes('physicalAllocations') && read('src/simulation/villages.ts').includes("good:'fibre',amount:2"), 'the Val-Morne to Basse-Rive fibre shipment records physical source allocations');
check(read('src/simulation/workshopLedgerBridge.ts').includes('stagePhysicalShipments') && read('src/simulation/workshopLedgerBridge.ts').includes('deliverPhysicalShipments') && read('src/simulation/workshopLedgerBridge.ts').includes("kind:'transit'"), 'physical freight reserves source stock, persists transit cargo and delivers through the ledger bridge');
check(read('tools/verify-textile-chain.mjs').includes('a JSON snapshot made while the fibre is in transit') && read('package.json').includes('check:textile-chain'), 'the physical textile chain has an autonomous JSON-snapshot/transit regression check');
const villageEngine = read('src/simulation/villages.ts');
check(villageEngine.includes('function exportSurplus(') && villageEngine.includes('w.regionalTreasury-revenue'), 'regional exports are paid from a finite reserve');
check(villageEngine.includes('function settleWeeklyPayroll(') && villageEngine.includes('resident.unpaidWages'), 'weekly payroll records unpaid wages instead of minting currency');
check(villageEngine.includes('totalInterVillageTradeValue=roundMoney') && villageEngine.includes('destination.treasury-cashPaid'), 'caravan contracts debit buyers and credit producers');
check(villageEngine.includes('tradeCredits.push(') && villageEngine.includes('function settleTradeCredits('), 'cash-limited caravan contracts create traceable credit and repayment schedules');
check(villageEngine.includes('categoriesSold<2') && villageEngine.includes('Math.min(3,surplus'), 'regional market must buy a diversified, quantity-capped export basket');
check(villageEngine.includes('Math.round(listed*0.9)') && villageEngine.includes('regionalTreasury:250000'), 'regional exports must use a documented market price and finite multi-year capital');
check(villageEngine.includes('dailyBudgets[id]=roundMoney') && villageEngine.includes('operatingReserve)*0.25'), 'debt service must have one per-village daily liquidity cap');
check(villageEngine.includes('creditLedgerValid') && villageEngine.includes('nextCreditValid'), 'trade-credit ledger and next invoice id must be validated');
check(villageEngine.includes('nextShipmentValid') && villageEngine.includes('nextEventValid'), 'shipment and event counters must stay above every persisted id');
check(villageEngine.includes('world.totalCreditIssued=roundMoney(openInvoices+world.totalCreditRepaid)'), 'legacy financial totals must reconcile exactly to open invoices and repayments');
check(villageEngine.includes('const shipmentIds=new Set<number>()') && villageEngine.includes('const eventIds=new Set<number>()'), 'normalization must discard duplicate shipment, credit and event ids');
check(read('tools/audit-village-economy.cjs').includes('Math.min(365') && read('tools/audit-village-economy.cjs').includes('totalWageArrears < 0.02'), 'economy audit must cap the long-horizon run at 365 days and assert annual solvency');
check(villageEngine.includes('treasury:settlement.treasury') && villageEngine.includes('weeklyPayroll:'), 'village metrics expose cash and payroll liabilities');
const tradeEngine = read('src/systems/economy/trade.ts');
check(tradeEngine.includes('nextTreasury + price') && tradeEngine.includes('nextTreasury < payout'), 'player market trades are settled against the village treasury');

const app = read('src/ui/App.tsx');
const house = read('src/world/architecture/HempHouse.tsx');
const boundary = read('src/ui/WorldSceneBoundary.tsx');
const basseRive = read('src/world/BasseRiveQuarter.tsx');
const main = read('src/main.tsx');
check(app.includes('<Suspense fallback={<>' ) && app.includes('</Suspense>'), 'Rapier initialization must have a visible non-null Suspense fallback');
check(app.indexOf('<Suspense') > app.indexOf('<WorldSceneBoundary') && app.indexOf('</Suspense>') < app.indexOf('</WorldSceneBoundary>'), 'Suspense must be scoped inside the scene boundary and only around the physics world');
check(!app.includes('fallback={null}'), 'no Suspense fallback may be null');
check(app.includes('<WorldSceneBoundary') && app.includes('</WorldSceneBoundary>'), 'scene boundary must wrap active world');
check(app.includes('renderer-fallback'), 'Canvas WebGL fallback must be visible');
check(house.includes('<Suspense fallback={fallback}>'), 'cottage GLB must have local suspense fallback');
check(/<CottageAssetBoundary\b[^>]*fallback=\{fallback\}>/.test(house), 'all architecture assets must have a local error boundary with an explicit fallback');
check(basseRive.includes("VILLAGE_BUILDINGS.filter(building => building.kind === 'home' && building.village === 'basse_rive')") && basseRive.includes('householdProps.map(({ building, variant }, index) => <HempHouse'), 'Basse-Rive cottages are generated from the canonical five-entry village building layout');
check((basseRive.match(/<HempHouse\b/g) ?? []).length === 1, 'Basse-Rive renders homes through one shared cottage component');
check(!/<HempHouse\b[^>]*\sroof=/.test(basseRive), 'town cottages must use the declared roofColor prop');
check((basseRive.match(/<HempHouse\b[^>]*\sroofColor=/g) ?? []).length === 1, 'the shared Basse-Rive cottage renderer passes roofColor to the GLB and fallback materials');
check(!house.includes('useGLTF.preload'), 'global GLB preload must not block startup');
check(house.includes('hempcreteMaterial.clone()') && house.includes('stoneMaterial.clone()') && house.includes('agedWoodMaterial.clone()'), 'fallback cottage must clone shared textured PBR materials per instance');
check(house.includes('const roof = thatchMaterial.clone()') && house.includes('roof.color.set(roofColor)'), 'fallback roof clone must preserve maps and per-village tint');
check(house.includes('villageGlassMaterial.clone()'), 'fallback windows must use an instance-owned glass material');
check(boundary.includes('scene-crash-panel') && boundary.includes('onRecover'), 'scene failures must show recovery panel');
check(main.includes('ApplicationErrorBoundary'), 'React bootstrap must have top-level error boundary');
check(fs.existsSync(path.join(root, 'LANCER-JEU.bat')), 'Windows launcher must exist');
check(read('LANCER-JEU.bat').includes('node_modules\\.bin\\vite.cmd'), 'Windows launcher checks Vite binary, not just node_modules folder');
check(read('LANCER-JEU.bat').includes('npm run dev -- --open'), 'Windows launcher opens browser through Vite');
check(read('LANCER-JEU.sh').includes('node_modules/.bin/vite'), 'Unix launcher checks Vite binary');
check(read('LANCER-JEU.sh').includes('npm run dev -- --open'), 'Unix launcher opens browser through Vite');
check(read('README.md').includes('Ne pas ouvrir `index.html` directement'), 'README warns against file:// launch');

const glb = fs.readFileSync(path.join(root, 'public/models/hemp-village-cottage.glb'));
check(glb.toString('ascii', 0, 4) === 'glTF', 'cottage asset must have GLB magic');
check(glb.readUInt32LE(4) === 2, 'cottage asset must be glTF 2.0');
check(glb.readUInt32LE(8) === glb.length, 'GLB declared length must match file length');
const jsonLength = glb.readUInt32LE(12);
check(glb.readUInt32LE(16) === 0x4e4f534a, 'first GLB chunk must be JSON');
const gltf = JSON.parse(glb.toString('utf8', 20, 20 + jsonLength));
check((gltf.scenes?.length ?? 0) > 0, 'GLB must contain a scene');
check((gltf.meshes?.length ?? 0) > 0, 'GLB must contain a mesh');
check((gltf.materials?.length ?? 0) >= 1, 'GLB must contain materials');
check((gltf.images?.length ?? 0) >= 1, 'GLB must embed image textures');
check((gltf.textures?.length ?? 0) >= 1, 'GLB must reference embedded textures');
check((gltf.materials ?? []).some((material) => material.pbrMetallicRoughness?.baseColorTexture), 'GLB must bind albedo textures to PBR materials');

const transition = loadPure('src/world/worldTransition.ts');
const gate = transition.createWorldTransitionGate();
const queue = [];
let moved = 0;
check(transition.requestWorldTransition(gate, (fn) => queue.push(fn), () => moved++), 'first transition must queue');
check(gate.pending && queue.length === 1, 'queued transition must lock gate');
check(!transition.requestWorldTransition(gate, (fn) => queue.push(fn), () => moved++), 'second transition must be rejected');
queue.shift()();
check(moved === 1 && gate.pending, 'transition runs once and remains locked until React commit');
transition.releaseWorldTransition(gate);
check(!gate.pending, 'transition gate releases after commit');

const navigation = loadPure('src/world/worldNavigation.ts');
check(navigation.crossedPortal({ x: 0, z: 9 }, navigation.WORLD_PORTALS.greenhouseExit), 'greenhouse exit portal is reachable');
check(!navigation.crossedPortal({ x: 3, z: 9 }, navigation.WORLD_PORTALS.greenhouseExit), 'portal rejects out-of-width crossing');
check(navigation.isSafeSavedPosition('zone_verte', [0, 1, 0]), 'normal town save position remains valid');
check(!navigation.isSafeSavedPosition('zone_verte', [999, 1, 0]), 'out-of-world save position is rejected');

const lod = loadPure('src/systems/diagnostics/worldLod.ts');
check(lod.isWithinWorldLod({ x: 0, z: 0 }, { x: 10, z: 0 }, 10), 'LOD boundary includes exact radius');
check(!lod.isWithinWorldLod({ x: 0, z: 0 }, { x: 10.1, z: 0 }, 10), 'LOD boundary excludes outside radius');

const houseGeo = loadPure('src/world/architecture/houseGeometry.ts');
const colliders = houseGeo.cottageWallColliders([0, 0, 0], 1, -0.08);
check(colliders.length === 5, 'cottage wall collision uses five segments');
check(houseGeo.COTTAGE_GEOMETRY.doorwayWidth === 1.2, 'cottage doorway remains 1.2m');
check(colliders.find((c) => c.id === 'front-left').halfExtents[0] * 2 + colliders.find((c) => c.id === 'front-right').halfExtents[0] * 2 < 4.8, 'front wall segments leave a central doorway');

const villageLayout = loadPure('src/simulation/villageLayout.ts');
const roadNetwork = loadPure('src/simulation/roadNetwork.ts');
const roadRouting = loadPure('src/simulation/roadRouting.ts');
check(villageLayout.validateVillageLayout().length === 0, 'all static village buildings, yards, plots and resident stations meet the layout contract');
check(roadNetwork.findUnconnectedRoadIntersections().length === 0, 'no rendered road centerlines cross without a navigable graph junction');
check(roadNetwork.ROAD_JUNCTIONS.length >= 20, 'all major graph junctions are available to the 3D apron renderer');
const regionalVillageRenderer = read('src/world/RegionalVillages.tsx');
check(regionalVillageRenderer.includes('createRoadJunctionsGeometry(ROAD_JUNCTIONS, ROAD_EDGES'), 'one combined PBR junction apron is built from the authoritative road graph');
check(regionalVillageRenderer.includes('<RoadJunctionAprons />'), 'junction apron mesh is mounted in the shared village renderer');
check(regionalVillageRenderer.includes('function HempDryingYard') && /function HempDryingYard[\s\S]*?return <group[^>]*rotation=\{\[0, yaw, 0\]\}/.test(regionalVillageRenderer), 'hemp drying yard aligns the rendered rack to its calculated street frontage');
check(regionalVillageRenderer.includes('useTexture([...ROAD_TEXTURE_PATHS[textureKind]])') && regionalVillageRenderer.includes('useTexture([...ROAD_TEXTURE_PATHS.gravel])'), 'road PBR texture tuples are passed as mutable arrays to R3F');
check(villageLayout.VILLAGE_BUILDINGS.length === 17 && villageLayout.BASSE_RIVE_WORKSHOPS.length === 4, 'all 17 settlement structures and four craft workshops remain registered');
check(roadNetwork.ROAD_EDGES.length === 49 && Object.keys(roadNetwork.ROAD_NODES).length === 40, 'road access is evaluated against the current 40-node, 49-edge graph');
function distanceToLayoutRect(point, center, halfWidth, halfDepth, yaw = 0) {
  const dx = point[0] - center[0]; const dz = point[1] - center[1];
  const localX = Math.cos(yaw) * dx - Math.sin(yaw) * dz;
  const localZ = Math.sin(yaw) * dx + Math.cos(yaw) * dz;
  return Math.hypot(Math.max(0, Math.abs(localX) - halfWidth), Math.max(0, Math.abs(localZ) - halfDepth));
}
function verifyAccessPath(path, ownerId) {
  check(Boolean(path && path.from.every(Number.isFinite) && path.to.every(Number.isFinite)), `${ownerId} has finite entrance and verge points`);
  const edge = roadNetwork.ROAD_EDGES.find(candidate => candidate.id === path.roadId);
  check(Boolean(edge), `${ownerId} access resolves to an existing road edge`);
  const nearestRoadDistance = Math.min(...edge.points.slice(1).map((point, index) => roadNetwork.distancePointToSegment(path.to, edge.points[index], point)));
  const expectedVergeDistance = edge.width / 2 + roadRouting.getRoadVisualShoulder(edge) + 0.2;
  check(Math.abs(nearestRoadDistance - expectedVergeDistance) < 1e-4, `${ownerId} path stops beyond the current rendered road shoulder`);
  for (let sample = 1; sample < 32; sample += 1) {
    const t = sample / 32;
    const point = [path.from[0] + (path.to[0] - path.from[0]) * t, path.from[1] + (path.to[1] - path.from[1]) * t];
    for (const building of villageLayout.VILLAGE_BUILDINGS) {
      if (building.id === ownerId) continue;
      const [halfWidth, halfDepth] = villageLayout.getBuildingFootprintHalfExtents(building);
      check(distanceToLayoutRect(point, building.position, halfWidth + 0.39, halfDepth + 0.39, building.yaw) > 0, `${ownerId} path clears ${building.id}`);
    }
    for (const workshop of villageLayout.BASSE_RIVE_WORKSHOPS) {
      if (workshop.id === ownerId) continue;
      check(distanceToLayoutRect(point, workshop.position, workshop.halfWidth + 0.39, workshop.halfDepth + 0.39, workshop.yaw) > 0, `${ownerId} path clears ${workshop.id}`);
    }
    for (const plot of villageLayout.VILLAGE_PLOTS) {
      check(distanceToLayoutRect(point, plot.center, plot.columns * 0.82 / 2 + 0.84, plot.rows * 0.9 / 2 + 0.84) > 0, `${ownerId} path clears ${plot.id}`);
    }
  }
}
for (const building of villageLayout.VILLAGE_BUILDINGS) {
  const [halfWidth, halfDepth] = villageLayout.getBuildingFootprintHalfExtents(building);
  if (building.kind === 'home') {
    check(halfWidth === houseGeo.COTTAGE_GEOMETRY.halfWidth * building.scale && halfDepth === houseGeo.COTTAGE_GEOMETRY.halfDepth * building.scale, `${building.id} layout footprint equals its collider footprint`);
  }
  verifyAccessPath(villageLayout.getBuildingEntryPath(building), building.id);
}
for (const workshop of villageLayout.BASSE_RIVE_WORKSHOPS) verifyAccessPath(villageLayout.getWorkshopEntryPath(workshop), workshop.id);
check(read('tools/check-environment.mjs').includes('Node 26 LTS recommandé'), 'environment guidance explicitly recognizes Node 26 LTS');

const budClothing = loadPure('src/entities/player/budClothing.ts');
const sleeveDimensions = budClothing.getUpperSleeveDimensions();
const leftElbow = budClothing.getUpperArmElbowPivot(-1);
const rightElbow = budClothing.getUpperArmElbowPivot(1);
check(sleeveDimensions.diameter < 0.11, 'Bud upper sleeve remains narrow');
check(sleeveDimensions.totalLength < 0.24, 'Bud upper sleeve remains within the intended envelope');
check(Math.abs(leftElbow.x + rightElbow.x) < 1e-10, 'left/right Bud elbow pivots are mirrored');
check(Math.abs(leftElbow.y - rightElbow.y) < 1e-10, 'left/right Bud elbow pivots share the same height');
const budCharacter = read('src/entities/player/BudCharacter.tsx');
const budMouth = read('src/entities/player/budMouth.ts');
check(budCharacter.includes('<BudArm side={-1}') && budCharacter.includes('<BudArm side={1}'), 'Bud uses the shared mirrored arm component');
check(budCharacter.includes('getUpperArmElbowPivot(side)'), 'Bud elbow pivot is derived from sleeve geometry');
check(budCharacter.includes('position={[elbow.x, elbow.y, -0.01]} rotation={[0, 0, lean]}'), 'Bud forearm pivot inherits the same sleeve lean');
check(budCharacter.includes('position={[0, BUD_HOODIE_CHEST.forearmCenterY, 0]}'), 'Bud forearm centreline is buried inside the sleeve');
check(budCharacter.includes('scale={BUD_HOODIE_CHEST.forearmScale}'), 'Bud forearm narrows enough to remain hidden inside the sleeve overlap');
check(budCharacter.includes('castShadow={false}') && budCharacter.includes('receiveShadow={false}'), 'overlapping shoulder sleeve avoids shadow-map artifacts');
check(!budMouth.includes('morphAttributes.position') && budMouth.includes('getBudMouthOpeningTransform'), 'Bud jaw opening uses a morph-free anchored Object3D transform');
check(budCharacter.includes('mouthAperture.current.scale.y = mouthTransform.scaleY') && budCharacter.includes('mouthRim.current.scale.y = mouthTransform.scaleY'), 'Bud mouth aperture and lip rim receive the same transform animation');
check(budCharacter.includes('BUD_ARM_MOTION.shoulderSwing') && budCharacter.includes('BUD_ARM_MOTION.elbowFlex'), 'Bud arm motion uses the constrained shared motion envelope');
check(budClothing.getShoulderEmbedDepth() >= 0.06, 'Bud sleeve inner edge is embedded at least 6 cm into the chest');
check(budClothing.BUD_ARM_MOTION.shoulderSwing <= 0.32 && budClothing.BUD_ARM_MOTION.elbowFlex <= 0.18, 'Bud shoulder and elbow motion stay in the conservative range');
check(budCharacter.indexOf('<BudArm side={-1}') < budCharacter.indexOf('</group>\n\n      {/* Legs:'), 'Bud arms are nested inside the torso hierarchy');
const villager = read('src/entities/npcs/VillagerAvatar.tsx');
check(villager.includes('position={[side * 0.31, 0.36, 0]}'), 'villager shoulders use local torso coordinates');
check(!villager.includes('position={[side * 0.31, 1.32, 0]}'), 'villager shoulders no longer remain detached in world-local coordinates');
check(read('index.html').includes(`Build ${pkg.version}`), 'HTML title exposes the package build');
check(read('src/ui/HUD.tsx').includes("import { GAME_VERSION } from '../version'") && read('src/ui/HUD.tsx').includes('BUILD {GAME_VERSION}') && read('src/version.ts').includes(`GAME_VERSION = '${pkg.version}'`), 'HUD build label resolves the same centralized version as the package and HTML title');

const procedural = read('src/systems/assets/proceduralMaterials.ts');
check(procedural.includes('texture.repeat.set(1, 1)'), 'non-periodic procedural canvas maps must not be repeated');
check(procedural.includes("export const stoneMaterial = material('stone'"), 'fallback stone must have a procedural PBR material');

const plantField = read('src/world/PlantField.tsx');
const plantGeometry = read('src/world/plantGeometry.ts');
check(plantField.includes('args={[leafGeometry, foliageMaterial, Math.max(1, leafCount)]}'), 'all foliage instances fit one correctly sized leaf batch');
check(plantField.includes('leafBatch.setMatrixAt(leafIndex, transform.matrix)'), 'foliage transforms are written to the single leaf batch');
check(plantField.includes('leafBatch.setColorAt(leafIndex, leafColor)'), 'foliage instances receive deterministic colour variation');
check(plantField.includes('const foliageMaterial = useMemo(() => {') && plantField.includes('cannabisLeafMaterial.clone()'), 'each foliage field owns a lifecycle-safe copy of the shared leaf material');
check(plantField.includes('useMemo(() => createLeafletGeometry(), [])') && plantField.includes(`new THREE.MeshStandardMaterial({ color: '#536d3c'`), 'each foliage field owns its leaflet geometry and uses a separate plain stem material');
check(plantField.includes('useMemo(() => new THREE.CylinderGeometry'), 'stem geometry lifetime follows its scene instance');
check(plantField.includes("material.color.set('#ffffff')") && plantField.includes('const lightness = 0.86'), 'instance tints preserve the dark-green source texture instead of multiplying it too dark');
const leafMeshDeclaration = plantField.split('\n').find(line => line.includes('ref={leaves}')) ?? '';
check(leafMeshDeclaration.includes('castShadow') && !leafMeshDeclaration.includes('receiveShadow'), 'thin leaf surfaces cast but do not receive unstable self-shadows');
check(plantField.includes('leafBatch.count = leafIndex') && plantField.includes('stemBatch.count = plants.length'), 'instance counts are synchronized to actual placed geometry');
check(plantField.includes('useLayoutEffect') && !plantField.includes('useEffect('), 'plant matrices are ready before the first rendered frame');
check(plantField.includes('stemBatch.count = plants.length'), 'stem instancing is resized to the current plant count');
check(!plantField.includes('leavesDark') && !plantField.includes('leavesLight'), 'foliage no longer uses asymmetrically sized split batches');
check(plantGeometry.includes("geometry.setAttribute('uv'") && plantGeometry.includes('geometry.computeVertexNormals()'), 'leaflet geometry has UVs and computed normals');
check(plantGeometry.includes('const halfWidth = 0.17 * envelope') && plantGeometry.includes('const ridge ='), 'leaflet geometry has pointed ends and a raised midrib');
const villagerAvatar = read('src/entities/npcs/VillagerAvatar.tsx');
check(villagerAvatar.includes('hempLinenMaterial.clone()') && villagerAvatar.includes('agedWoodMaterial.clone()'), 'villager garments and props use textured procedural materials');
check(villagerAvatar.includes('material.color.set(color)'), 'villager profession colours tint rather than discard fabric maps');
const botanist = read('src/entities/npcs/Botanist.tsx');
const scavenger = read('src/entities/npcs/Scavenger.tsx');
check(botanist.includes('hempLinenMaterial.clone()') && botanist.includes('botanistHat.color.set'), 'Mara tunic and headwear have procedural textile maps');
check(botanist.includes(`new THREE.MeshStandardMaterial({ color: '#c69b78'`), 'Mara skin remains a skin material, not a fabric map');
check(scavenger.includes('hempLinenMaterial.clone()') && scavenger.includes('agedWoodMaterial.clone()'), 'Ilyes has procedural fabric and leather/wood maps');
check(scavenger.includes(`new THREE.MeshStandardMaterial({ color: '#b98562'`), 'Ilyes skin remains a skin material, not a fabric map');
check(procedural.includes("'hemp-linen':") && procedural.includes('export const hempLinenMaterial'), 'the procedural textile pipeline provides a hemp-linen material');
check(procedural.includes('cannabisLeafMaterial.side = THREE.DoubleSide'), 'thin leaf materials render from both sides');
check(read('src/world/Greenhouse.tsx').includes('geometry={questLeafGeometry} material={cannabisLeafMaterial}'), 'quest plant shares the greenhouse procedural leaf appearance');
check(read('src/tests/plantGeometry.test.ts').includes('normales finies'), 'leaf geometry has dedicated regression tests');
const assetBuilder = read('tools/build_village_assets.py');
check(assetBuilder.includes('def make_tileable(') && assetBuilder.includes('img = make_tileable(img, band=56)'), 'cottage albedo textures must be made tileable');
check(assetBuilder.includes('normal = make_tileable(normal, band=24)') && assetBuilder.includes('rough = make_tileable(rough, band=24)'), 'cottage normal and roughness maps must share tileable borders');
const assetValidator = read('tools/validate_village_assets.py');
check(assetValidator.includes('visible UV repeat seam') && assetValidator.includes('maxBorderChannelDelta'), 'asset validator must reject embedded textures with mismatched edges');
check(app.includes('new THREE.WebGLRenderer({') && app.includes('...defaults') && app.includes('dpr={adaptiveDpr}') && app.includes('initialAdaptivePixelRatio(graphicsProfile)') && app.includes('setAdaptiveDpr'), 'renderer factory returns WebGLRenderer and applies the runtime-bounded adaptive DPR controller');
check(read('src/world/WorldLightingRig.tsx').includes('shadow-normalBias={0.028}') && read('src/world/WorldLightingRig.tsx').includes('shadow-camera-left={-38}'), 'shared world directional shadows use bounded camera coverage and normal bias');
check(read('src/world/Greenhouse.tsx').includes('depthWrite={false}'), 'transparent greenhouse geometry must not write opaque depth');
check(read('src/world/RegionalVillages.tsx').includes('depthWrite: false'), 'water material must not occlude transparent layers through depth writes');


const villages = loadPure('src/simulation/villages.ts');
const villageWorld = villages.initialVillageWorld();
check(villageWorld.residents.filter(r => r.residentType !== 'itinerant').length === 37 && villageWorld.residents.filter(r => r.residentType === 'itinerant').length === 3, 'canonical world has 37 permanent residents plus three itinerants');
check(villageWorld.nextShipmentId===1 && villageWorld.nextCreditId===1 && villageWorld.nextEventId===1, 'new village simulation initializes all monotonic shipment, credit and event ids');
const corruptedLedger = JSON.parse(JSON.stringify(villageWorld));
corruptedLedger.tradeCredits = [{id:7,creditor:'val_morne',debtor:'basse_rive',amount:12.5,createdDay:3}];
corruptedLedger.totalCreditIssued = 999; corruptedLedger.totalCreditRepaid = 5; corruptedLedger.nextCreditId = 2;
corruptedLedger.shipments = [{id:9,from:'val_morne',to:'basse_rive',good:'ble',amount:2,progress:0,duration:3}]; corruptedLedger.nextShipmentId = 1;
corruptedLedger.events = [{id:11,day:1,hour:8,text:'ancienne livraison',kind:'trade'}]; corruptedLedger.nextEventId = 1;
const repairedLedger = villages.normalizeVillageWorld(corruptedLedger);
check(repairedLedger.totalCreditIssued === 17.5, 'legacy credit totals reconcile to open invoices plus prior repayments');
check(repairedLedger.nextCreditId === 8 && repairedLedger.nextShipmentId === 10 && repairedLedger.nextEventId === 12, 'normalization advances every next-id counter above persisted records');
check(villages.isVillageWorld(repairedLedger), 'corrupted ledger normalizes into a valid economic world');
const duplicateLedger = JSON.parse(JSON.stringify(corruptedLedger));
duplicateLedger.tradeCredits.push({...duplicateLedger.tradeCredits[0]});
duplicateLedger.shipments.push({...duplicateLedger.shipments[0]});
duplicateLedger.events.push({...duplicateLedger.events[0]});
const deduplicatedLedger = villages.normalizeVillageWorld(duplicateLedger);
check(deduplicatedLedger.tradeCredits.length === 1 && deduplicatedLedger.shipments.length === 1 && deduplicatedLedger.events.length === 1, 'normalization removes duplicate persistent ids from all three ledgers');
check(villageWorld.settlements.val_morne.stock.pierre_calcaire === 0 && villageWorld.totalLime === 0, 'new limestone and lime ledger fields initialize safely');
check(['val_morne','basse_rive','hautes_tiges'].every(id => villageWorld.residents.filter(r=>r.village===id&&r.residentType!=='itinerant').length===villageWorld.settlements[id].population), 'each permanent settlement headcount matches its permanent residents, excluding itinerants');
check(villages.getVillageEconomyMetrics(villageWorld,'hautes_tiges').population===11, 'economy metrics report the correct High-Tiges population');
check(villages.getVillageEconomyMetrics(villageWorld,'hautes_tiges').apprentices===2, 'demographic metrics count apprentices separately');
check(villages.getVillageEconomyMetrics(villageWorld,'hautes_tiges').waterReserveDays>=1.4, 'water coverage metric includes the next scheduled aquifer pumping cycle');
const marketState = villageWorld.settlements.basse_rive;
villages.updateMarketPrices(marketState); const firstMarketPrices = {...marketState.prices};
villages.updateMarketPrices(marketState);
check(JSON.stringify(marketState.prices)===JSON.stringify(firstMarketPrices), 'daily market price update is based on stable base prices, not compounding');
check(villages.isVillageWorld(villageWorld), 'the canonical economic save satisfies its persisted-world invariants');
check(villageEngine.includes('poussiere_chanvre') && villageEngine.includes('beginShipmentReturn'), 'hemp co-products and empty return journeys are part of the production/logistics code');
check(villageEngine.includes('returnWear=0.0007'), 'empty carts contribute a lower, explicit road-wear factor');
check(villageEngine.includes("resident('oren','Oren','val_morne','teilleur'") && villageEngine.includes("resident('june','June','basse_rive','papetier'"), 'dedicated hemp-processing and paper-making professions exist');
// Long economy runs live in the explicit audit command, never in every code repair build.

console.log(`Contrôle de réparation statique réussi : ${count} assertions. Aucun scénario économique long n'a été lancé.`);
