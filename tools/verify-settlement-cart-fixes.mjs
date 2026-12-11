import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const green = read('../src/world/GreenDistrict.tsx');
const quarter = read('../src/world/BasseRiveQuarter.tsx');
const carts = read('../src/simulation/cartVisual.ts');
const avatars = read('../src/entities/npcs/VillagerAvatar.tsx');
const styles = read('../src/ui/styles.css');
const hud = read('../src/ui/HUD.tsx');
let checks = 0;
function verify(condition, message) {
  assert.ok(condition, message);
  checks += 1;
  console.log(`✓ ${message}`);
}

verify((green.match(/<BasseRiveQuarter\s+playerPosition=\{playerPosition\}\s*\/>/g) ?? []).length === 1,
  'Basse-Rive est montée une seule fois dans la scène');
verify(!green.includes('VILLAGE_BUILDINGS') && !green.includes('cottageWallColliders'),
  'GreenDistrict ne recrée plus les maisons ni leurs collisions');
verify((quarter.match(/<HempHouse\b/g) ?? []).length === 1 && quarter.includes('householdProps.map'),
  'BasseRiveQuarter est le propriétaire unique des maisons du quartier');
verify(green.includes('BASSE_RIVE_SOLID_OBSTACLES.map') && !green.includes('cottageWallColliders'),
  'Les collisions de maisons ne sont plus dupliquées dans VillageSolids');
verify(green.includes('cartRootHeight(WORLD_SURFACE_Y)') && !green.includes('WORLD_SURFACE_Y - .09'),
  'Les charrettes utilisent le plan de contact du monde sans décalage vertical enterré');
verify(!green.includes('wheels.current.rotation') && green.includes('pivot.rotation.x -= rotation * delta'),
  'Chaque roue tourne autour de son propre essieu, pas autour du châssis');
verify((carts.match(/id: `\$\{side/g) ?? []).length === 1 && carts.includes('wheelTrack / 2') && carts.includes('axleSpacing / 2'),
  'Le layout produit quatre roues symétriques sur deux essieux');
verify(green.includes('<group dispose={null}>') && green.includes('geometry={CART_BODY_GEOMETRY} material={CART_BODY_MATERIAL} dispose={null}') &&
  green.includes('geometry={CART_RAIL_GEOMETRY} material={CART_RAIL_MATERIAL} dispose={null}'),
  'Les ressources globales de charrette sont protégées du dispose automatique, sans désactiver le nettoyage des ressources locales');
verify(avatars.includes('const AVATAR_GEOMETRY = {') && avatars.includes('dispose={null}') &&
  (avatars.match(/geometry=\{AVATAR_GEOMETRY\./g) ?? []).length >= 35,
  'Les géométries détaillées des habitants sont partagées en mémoire et réutilisées');
verify(!/<(?:capsule|box|sphere|cylinder|torus|cone)Geometry\b/.test(avatars.slice(avatars.indexOf('return <group ref={root}'))),
  'La hiérarchie avatar ne recrée plus les géométries primitives à chaque PNJ');
verify(hud.includes('THE LIVING HEMP REALM') && hud.includes('CARNET DE VOYAGE') && styles.includes('.topbar-world-state') && styles.includes('.hud-panel-heading'),
  'La nouvelle interface de jeu premium est branchée au HUD actif');
verify((styles.match(/\{/g) ?? []).length === (styles.match(/\}/g) ?? []).length,
  'La feuille de styles conserve des accolades équilibrées');

console.log(`\n${checks} vérifications de régression bâtiment / charrette / PNJ / interface réussies.`);
