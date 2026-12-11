import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
let assertions = 0;
const check = (condition, message) => { assert.ok(condition, message); assertions += 1; };

const avatar = read('src/entities/npcs/VillagerAvatar.tsx');
const quarter = read('src/world/BasseRiveQuarter.tsx');
const regional = read('src/world/RegionalVillages.tsx');
const district = read('src/world/GreenDistrict.tsx');
const villages = read('src/simulation/villages.ts');
const mouth = read('src/tests/budMouth.test.ts');
const lots = read('src/tests/materialLots.test.ts');
const progression = read('src/tests/progression.test.ts');
const save = read('src/tests/saveGame.test.ts');

check(!/<cylinderGeometry\b[^>]*\brotation=/.test(avatar), 'avatar cylinder rotation is owned by the mesh');
check(!/<cylinderGeometry\b[^>]*\brotation=/.test(quarter), 'Basse-Rive cylinder rotations are owned by meshes');
check((regional.match(/const roadAnisotropy = roadProfile\.anisotropy;/g) ?? []).length === 2, 'road surfaces and junction aprons each define their anisotropy profile');
check(regional.includes('function RoadJunctionAprons()') && regional.slice(regional.indexOf('function RoadJunctionAprons()')).includes('const renderer = useThree(state => state.gl)'), 'junction apron reads its own renderer capabilities');
check(district.includes('roofColor?: string') && /<HempHouse\b[^>]*\sroofColor=/.test(district), 'Basse-Rive HempHouse wrapper declares and receives roofColor');
check(!villages.includes('isPhysicalWorkshopOutput') && !villages.includes('sawAvailableStock'), 'unused simulation symbols reported by Netlify are removed');
check(!quarter.includes('WorkshopYardActivity') && !quarter.includes('deriveWorkshopYardActivities') && !/function WorkshopLoadingBayProp\([^)]*activity/.test(quarter), 'unused loading-bay activity prop and derived state are removed');
check(!regional.includes('isVillageWalkablePoint') && !regional.includes('const timberPost') && !regional.includes('function WaterMill('), 'unused RegionalVillages symbols reported by Netlify are removed');
check(mouth.includes('Object.keys(geometry.morphAttributes)).toHaveLength(0') && mouth.includes('getBudMouthOpeningTransform'), 'Bud mouth regression tests enforce morph-free geometry and bounded transforms');
check((lots.match(/createdDay: 13/g) ?? []).length >= 4, 'material lot fixtures satisfy required createdDay field');
check(!progression.includes('migrated?.economy.community') && !save.includes('migrated?.economy.community'), 'migration tests safely narrow optional economy');

console.log(`Netlify TypeScript regression scan: ${assertions} assertions passed; all reported preview.2 source patterns are corrected.`);
