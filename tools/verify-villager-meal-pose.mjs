import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

const project = fileURLToPath(new URL('../', import.meta.url));
const buildDir = await mkdtemp(join(tmpdir(), 'ganja-villager-meal-pose-'));
try {
  const compile = spawnSync('tsc', ['--strict', '--target', 'ES2022', '--module', 'CommonJS', '--moduleResolution', 'Node', '--skipLibCheck', '--outDir', buildDir,
    'src/entities/npcs/villagerMealPose.ts', 'src/simulation/physicalHouseholdDiningLayout.ts'], { cwd: project, encoding: 'utf8' });
  if (compile.status !== 0) throw new Error(`meal pose TypeScript compile failed:\n${compile.stdout}\n${compile.stderr}`);
  await writeFile(join(buildDir, 'package.json'), '{"type":"commonjs"}');
  const require = createRequire(import.meta.url);
  const pose = require(join(buildDir, 'entities/npcs/villagerMealPose.js'));
  const dining = require(join(buildDir, 'simulation/physicalHouseholdDiningLayout.js'));
  let assertions = 0;
  const check = (condition, message) => { assert.ok(condition, message); assertions += 1; };
  const standing = pose.sampleVillagerMealPose(0, 0.75);
  const half = pose.sampleVillagerMealPose(0.5, 0.75);
  const seated = pose.sampleVillagerMealPose(1, 0.75);
  check(Object.values(standing).every(value => value === 0), 'standing pose returns a neutral transform');
  check(Math.abs(half.rootForwardOffset - seated.rootForwardOffset / 2) < 1e-9, 'seated translation blends linearly without a positional snap');
  check(Math.abs(half.rootYOffset - seated.rootYOffset / 2) < 1e-9, 'seat height blends linearly');
  check(half.hipPitch < 0 && half.kneePitch > 0 && half.elbowPitch > 0, 'intermediate pose bends hips, knees and elbows in the seated direction');
  check(pose.sampleVillagerMealPose(2, 0.75).rootForwardOffset === seated.rootForwardOffset, 'pose blend is clamped at the seated endpoint');
  check(pose.sampleVillagerMealPose(-1, 0.75).rootForwardOffset === 0, 'pose blend is clamped at the standing endpoint');
  check(Object.values(pose.sampleVillagerMealPose(Number.NaN, Number.NaN)).every(value => value === 0), 'non-finite blend and offset values fail closed to a neutral pose');

  for (const seat of dining.PHYSICAL_HOUSEHOLD_DINING_SEATS) {
    const bench = dining.PHYSICAL_HOUSEHOLD_DINING_BENCHES.find(candidate => candidate.id.endsWith(seat.side));
    const projected = dining.getPhysicalHouseholdDiningSeatedPosition(seat);
    const rigPose = pose.sampleVillagerMealPose(1, seat.sittingForwardOffset);
    const rigProjected = {
      x: seat.position.x + Math.sin(seat.heading) * rigPose.rootForwardOffset,
      z: seat.position.z + Math.cos(seat.heading) * rigPose.rootForwardOffset,
    };
    check(!!bench, `${seat.id} references an authored ${seat.side} bench`);
    check(Math.abs(projected.z - bench.position.z) < 1e-6 && Math.abs(projected.x - seat.position.x) < 1e-6
      && Math.abs(projected.x - bench.position.x) <= bench.halfWidth,
      `${seat.id} visually settles on its bench at its reserved longitudinal slot, not at the A* approach point`);
    check(Math.abs(rigProjected.z - projected.z) < 1e-6 && Math.abs(rigProjected.x - projected.x) < 1e-6,
      `${seat.id} avatar rig pose resolves to the same bench transform as the shared dining layout`);
    check(seat.side === 'north' ? Math.abs(seat.heading - Math.PI) < 1e-6 : Math.abs(seat.heading) < 1e-6,
      `${seat.id} faces inward toward the shared table`);
    check(seat.plateOffset.y > 0.9 && Math.abs(seat.plateOffset.z) + 0.2 <= dining.PHYSICAL_HOUSEHOLD_DINING_TABLE_BOUNDS.halfDepth,
      `${seat.id} has a plate projection on the tabletop footprint`);
    check(dining.getPhysicalHouseholdDiningSeat(seat.id) === seat, `${seat.id} resolves through the shared seat registry`);
  }
  check(dining.PHYSICAL_HOUSEHOLD_DINING_SEATS.length === 16, 'all sixteen authored meal seats remain available');
  check(dining.getPhysicalHouseholdDiningSeat('unknown-seat') === undefined, 'unknown seat IDs do not receive a fallback transform');
  console.log(`Villager meal pose: ${assertions}/${assertions} assertions passed.`);
} finally {
  await rm(buildDir, { recursive: true, force: true });
}
