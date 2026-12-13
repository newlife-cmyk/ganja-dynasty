#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (relative) => fs.readFileSync(path.join(root, relative), 'utf8');
const world = read('src/world/BasseRiveQuarter.tsx');
const hud = read('src/ui/HUD.tsx');
const villages = read('src/simulation/villages.ts');
const styles = read('src/ui/styles.css');
let assertions = 0;
const check = (condition, message) => { assert.ok(condition, message); assertions += 1; };
const includes = (source, pattern, message) => check(pattern.test(source), message);

// The stall is memoized and only receives primitive shelf counts, so hourly
// resident/world updates do not rebuild the decorative mesh subtree.
includes(world, /const\s+MarketCanopy\s*=\s*memo\(function\s+MarketCanopy/, 'market canopy is memoized');
includes(world, /const\s+MARKET_CANOPY_POSITION:\s*\[number,\s*number,\s*number\]/, 'market position is a stable tuple');
includes(world, /<MarketCanopy\s+position=\{MARKET_CANOPY_POSITION\}\s+breadStock=\{marketBreadStock\}\s+textileStock=\{marketTextileStock\}\s+remedyStock=\{marketRemedyStock\}/, 'live stock selectors are passed into the display');

// Visual counts are bounded and finite; shelf values remain authoritative.
includes(world, /Number\.isFinite\(breadStock\)[\s\S]{0,100}Math\.floor\(breadStock\)/, 'bread display rejects invalid telemetry');
includes(world, /Math\.min\(4,\s*Math\.max\(0,/, 'bread proxy count is capped at four');
includes(world, /Math\.min\(3,\s*Math\.max\(0,/, 'textile and remedy proxy counts are capped at three');
includes(world, /marketStock\?\.pain\s*\?\?\s*0/, 'bread count reads the real market shelf');
includes(world, /shelf\?\.toile[\s\S]*shelf\?\.vetement_occasion/, 'textile count aggregates stocked textile and used garments');
includes(world, /shelf\?\.savon[\s\S]*shelf\?\.baume/, 'remedy count aggregates stocked soap and balm');

// The display owns cloned materials and explicitly releases them. The source
// stock materials are not shared with the unmounting market component.
includes(world, /wood:\s*agedWoodMaterial\.clone\(\)/, 'market clones shared wood material');
includes(world, /crateWood:\s*CRATE_WOOD\.clone\(\)/, 'market clones shared crate material');
includes(world, /materials\.textile\.forEach\(material\s*=>\s*material\.dispose\(\)\)/, 'market disposes its locally-owned textile materials');
includes(world, /materials\.displayWood\.dispose\(\)/, 'market disposes its locally-owned display material');

// No economic write is allowed in the world presentation component.
const canopyStart = world.indexOf('const MarketCanopy = memo(');
const canopyEnd = world.indexOf('function VillageWell', canopyStart);
assert.ok(canopyStart >= 0 && canopyEnd > canopyStart, 'market canopy source region exists');
const canopy = world.slice(canopyStart, canopyEnd);
check(!/useGameStore\s*\.\s*setState|advanceVillageWorld|tradeAtVillageMarkets|marketStock\s*\[[^\]]+\]\s*=/.test(canopy), 'market mesh component is presentation-only and cannot mutate economy');

// The existing physical collider remains fixed; visual detail stays within its footprint.
includes(world, /<CuboidCollider\s+args=\{\[1\.02,\s*\.38,\s*\.48\]\}\s+position=\{\[5\.0,\s*WORLD_SURFACE_Y\s*\+\s*\.38,\s*-1\.6\]\}/, 'market collision footprint is unchanged');

// HUD exposes a short, sorted, bounded queue and keeps raw failures labelled as attempts.
includes(hud, /Object\.entries\(settlement\.marketDemand\s*\?\?\s*\{\}\)/, 'HUD reads persisted per-good demand');
includes(hud, /\.sort\(\(a,b\)=>[\s\S]{0,180}\.slice\(0,3\)/, 'HUD sorts demand and shows at most three goods');
includes(hud, /tentatives sans achat cumulées/, 'HUD labels cumulative failures as attempts, not unique customers');
includes(hud, /Commandes de réassort/, 'HUD labels actionable restock orders separately');
includes(styles, /\.market-sign\s*\{/, 'market sign has dedicated presentation styling');
includes(styles, /\.market-item-tag\s*\{/, 'live stock tags have dedicated presentation styling');

// Stockout-only demand: unaffordable / wage-arrear / queue failures are not restock orders.
includes(villages, /if\(status==='rupture'\)\{[\s\S]{0,240}marketDemand/, 'only actual stockouts build restock demand');
includes(villages, /if\(status==='budget'\|\|status==='arriere_salaire'\)/, 'unaffordable attempts remain telemetry but not restock orders');
console.log(`Live market display: ${assertions} assertions passed; memoization, stable position, live shelf counts, bounded visual proxies, material lifecycle, presentation-only invariant, collision footprint and demand HUD verified.`);
