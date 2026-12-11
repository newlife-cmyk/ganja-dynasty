# Vérification — TÊTE DE BEUH : ORIGINES v0.10.38.0

## Changements
- Lisière forestière procédurale et déterministe : 769 arbres sur le pourtour de la carte, trois espèces, tailles et orientations variées.
- Dégagement routier minimum 11,5 m ; exclusion des abords des trois villages ; espacement minimal entre arbres 5,2 m.
- Rendu de forêt instancié : un lot de troncs et trois lots de canopée, géométrie icosaédrique pour casser l'aspect de sphères uniformes.
- Conservation du réseau routier partagé entre rendu et simulation : 40 nœuds, 49 tronçons, 22 jonctions. Les trajets de marchandise, les directions de circulation, les accès des bâtiments et les voies de chargement restent basés sur ce graphe.
- Aucun changement de schéma de sauvegarde ni de logique économique.

## Contrôles réellement exécutés
- `node tools/verify-world-forest.mjs` : 769 arbres, déterminisme, dégagements et non-chevauchement validés.
- `node tools/verify-road-routing.mjs` : 247 assertions.
- `node tools/verify-road-geometry.mjs` : 796 assertions, 40 nœuds, 49 tronçons, 22 tabliers, aucun croisement non raccordé.
- `node tools/verify-resident-travel.mjs` : 499 assertions, 37 trajets domicile/travail.
- `node tools/verify-workshop-economy.mjs` : 41 assertions.
- `node tools/verify-village-market.mjs` : 13 assertions.
- `node tools/verify-shipment-motion.mjs` : 22 assertions.
- `python tools/validate_village_assets.py` : GLB, 2 418 triangles, 8 lots de matériaux et 24 textures PBR validés.

## Limites de validation
- `audit-village-economy.cjs` a échoué sur une résolution de module relative (`Cannot find module './roadNetwork'`) ; aucun résultat n'est revendiqué pour cet audit.
- Vitest complet, `tsc -b`, build Vite, navigateur/WebGL et test sur Node 26 non exécutés : les dépendances du projet ne sont pas installées dans cet environnement.
- La densité forestière est un système procédural distant, pas une forêt sculptée/photogrammétrique. Le rendu final, les ombres et le budget GPU doivent être confirmés en jeu.
