# Vérification — TÊTE DE BEUH : ORIGINES v0.10.39.0

## Travail réalisé

- `WorldTerrain` clone les cartes du matériau PBR de sol et les répète à l'échelle du monde (46 × 38) au lieu d'étirer une tuile unique sur le plan de 760 × 620 m. Les champs gardent leur matériau local. Les textures clonées sont libérées au démontage.
- `groundCoverLayout.ts` produit un décor déterministe : 2 855 touffes d'herbe, 1 041 buissons et 351 pierres. Les trois familles sont rendues en lots instanciés ; l'herbe réutilise le matériau PBR de chaume, les buissons le matériau PBR de feuilles et les pierres le matériau PBR de pierre.
- Le placement écarte les décorations des routes (minimum 4,1 m pour les scatter de village ; 5,2 m pour les buissons sous les arbres), des maisons, des ateliers et des parcelles cultivées. Le décor n'ajoute pas de colliders et ne bloque donc pas les PNJ ou les charrettes.
- La scène utilise une lumière hémisphérique ciel/sol, un ambiant rééquilibré et une lumière directionnelle dont la zone d'ombre passe à ±52 m.
- Le graphe commercial, les accès des bâtiments, les stocks, les trajets, les sauvegardes et les données économiques ne sont pas modifiés.

## Contrôles réellement exécutés

- `node tools/verify-world-dressing.mjs` : déterminisme et sécurité des placements ; 2 855 herbes, 1 041 buissons, 351 pierres.
- `node tools/verify-world-forest.mjs` : 769 arbres déterministes, hors routes et approches des villages.
- `node tools/verify-road-routing.mjs` : 247 assertions.
- `node tools/verify-road-geometry.mjs` : 796 assertions ; 40 nœuds, 49 tronçons connectés, 22 tabliers de jonction, zéro croisement non raccordé.
- `node tools/verify-resident-travel.mjs` : 499 assertions ; 37 trajets domicile/travail.
- `node tools/verify-workshop-economy.mjs` : 41 assertions.
- `node tools/verify-village-market.mjs` : 13 assertions.
- `node tools/verify-shipment-motion.mjs` : 22 assertions.
- `node tools/verify-repair.mjs` : 15 841 assertions statiques.
- `node tools/verify-026-rebuild.mjs` : 2 137 assertions ; 100 fichiers TypeScript/TSX transpilés sans erreur de syntaxe.
- TypeScript global 5.8.3 : compilation stricte des modules `src/simulation/*.ts` et `houseGeometry.ts` réussie.
- `python tools/validate_village_assets.py` : GLB validé, 2 418 triangles, 8 matériaux, 24 textures PBR embarquées et bords de textures raccordables.

## Limites de validation

- `npm ci` n'est pas possible sans `package-lock.json`. `npm install --no-audit --no-fund` a expiré car le registre npm n'a pas répondu ; aucun `node_modules` n'est disponible.
- Vitest complet, `tsc -b`, bundle Vite, navigateur/WebGL, performances GPU et rendu visuel final n'ont donc pas été exécutés. La passe `transpileModule` vérifie la syntaxe, pas l'intégralité des types React Three Fiber.
- Environnement de travail : Node 22.16.0, pas Node 26. Le build doit être lancé sur la machine du projet avec Node 26 et les dépendances installées.
- Les nouveaux détails sont des éléments instanciés procéduraux utilisant les matériaux PBR du projet, pas des scans photogrammétriques. Leur apparence finale, les ombres et le budget GPU doivent être confirmés en jeu.
