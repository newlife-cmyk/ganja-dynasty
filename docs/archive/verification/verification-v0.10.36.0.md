# Vérification — TÊTE DE BEUH : ORIGINES v0.10.36.0

Date : 7 décembre 2026  
Base de code : continuation directe de la source v0.10.35.0 présente dans la session.

## Résumé des changements

### Topologie routière

L'audit géométrique compare désormais les lignes centrales de chaque paire de segments et vérifie que tout croisement non terminal est représenté par un nœud partagé. L'ancien graphe était connecté en théorie, mais sept croisements des rubans visuels n'étaient pas des jonctions du graphe. Ce défaut empêchait les piétons/charrettes de tourner à un croisement que le rendu montrait comme ouvert.

- Les routes sont découpées aux points d'intersection exacts, contrôlés à moins de 3,5 cm de la polyligne d'origine.
- Le graphe passe de 31 nœuds / 34 segments à **40 nœuds / 49 segments** et reste connexe.
- `ROAD_JUNCTIONS` expose 22 nœuds d'au moins trois branches.
- Le contrôle géométrique final retourne **zéro croisement de chaussées non raccordé**.
- Les tronçons obtenus héritent de la largeur, surface, vitesse et profil de l'edge source. Les deux segments du corridor sud vers Hautes-Tiges restent régionaux et gardent le sens retour `reverse`.
- Le réseau conserve les niveaux `regional`, `main`, `local` et `service` ; la congestion piétonne peut toujours choisir un itinéraire parallèle.

### Placement des bâtiments et accès

- Le contrôle du four à chaux de Basse-Rive a détecté un embranchement de marché qui traversait l'emprise réelle du bâtiment. Ce chemin est détourné autour du bâtiment.
- La voie résidentielle de l'est est conservée sur son alignement sûr afin que la porte de Sana ne soit pas rapprochée de la chaussée. Le point de jonction de la voie de service est partagé avec la voie résidentielle sans décaler le seuil.
- Tous les 17 bâtiments ont une façade routière réelle, un yaw fini et un chemin de porte relié au même tronçon de route. Les quatre ateliers de Basse-Rive possèdent aussi leurs tabliers de chargement.
- `HempDryingYard` reçoit désormais le yaw au niveau de son groupe de rendu : ses claies, auvent et zone de travail font face à la même voie que l'accès calculé.
- `validateVillageLayout()` retourne une liste vide. Les 37 accès domicile-travail sont revalidés ; le seuil de Sana avait révélé l'effet de bord après le premier reroutage et le tracé résidentiel a été corrigé plutôt que de supprimer l'assertion.

### Jonctions 3D et optimisation du rendu

- Nouveau `src/simulation/roadJunctionGeometry.ts`, sans dépendance Three.js. Il calcule les contours d'accotement, enveloppes convexes, UVs monde et triangles.
- Les triangles sont vérifiés comme non dégénérés et orientés vers le haut (`+Y`). Les indices sont bornés et les UV/positions sont finis.
- `src/world/roadGeometry.ts` convertit les buffers purs en `THREE.BufferGeometry`.
- `RegionalVillages.tsx` rend les 22 tabliers dans un seul mesh PBR gravier. Le rendu ne crée pas un draw call séparé pour chaque junction.
- Les routes et tabliers emploient un UV monde cohérent et réutilisent les textures PBR albedo/normal/roughness existantes ; les tuples readonly sont passés au loader sous forme de tableaux mutables.

### Références de conception étudiées

- **X4: Foundations** : le manuel Egosoft explique que production, stockage et habitation sont des modules connectés et que les modules de production/stockage déconnectés ne transfèrent pas les marchandises. Le projet applique le même principe au graphe : toute liaison visible ou logistique doit exister dans la topologie.
- **Hiérarchie des rues** : le National Model Design Code distingue les voies principales, secondaires, locales, lanes rurales, back streets et accès de service. Le graphe du jeu conserve des profils différents, plutôt qu'une route générique unique.
- **Morphologie historique** : l'étude Cambridge sur les burgage plots décrit l'influence des limites de parcelles, de l'alignement des rues et des passages secondaires sur l'implantation et les façades.
- **Génération procédurale** : un article 2024 sur les villages traditionnels traite l'optimisation des intersections (rayons de virage, suppression d'excès, fusion de jonctions proches). L'étude Springer 2026 décrit un flux routes connectées → blocs/ lots → géométrie des bâtiments, avec mesures de connectivité et de cohérence des parcelles.

Sources :
- Egosoft, X4 Station Building and Management : https://wiki.egosoft.com/X4%20Foundations%20Wiki/Manual%20and%20Guides/X4%3A%20Foundations%20Manual/Station%20Building%20And%20Management/
- Egosoft, X4 Stations Basics : https://wiki.egosoft.com/X4%20Foundations%20Wiki/Manual%20and%20Guides/X4%3A%20Foundations%20Manual/Stations%20Basics/
- GOV.UK, National Model Design Code part 2 : https://www.gov.uk/government/publications/national-model-design-code/national-model-design-code-part-2-guidance-notes-html-accessible-version
- Cambridge, burgage plots and street lines : https://www.cambridge.org/core/journals/urban-history/article/framework-and-form-burgage-plots-street-lines-and-domestic-architecture-in-early-urban-scotland/4FC18665945BC7A9144C4C9165838A5A
- Traditional village road intersection optimization (2024) : https://doi.org/10.1080/13467581.2024.2397117
- Procedural city representation (2026) : https://link.springer.com/article/10.1007/s43762-026-00263-8

## Contrôles réellement exécutés dans cet environnement

| Contrôle | Résultat |
|---|---:|
| `node tools/check-environment.mjs` | OK, Node 22.16.0 dans le conteneur |
| `node tools/verify-road-routing.mjs` | **247 assertions** ; 96 fichiers TS/TSX analysés |
| `node tools/verify-road-geometry.mjs` | **796 assertions** ; 40 nœuds, 49 segments, 22 tabliers, zéro croisement non raccordé |
| `node tools/verify-resident-travel.mjs` | **499 assertions** ; 37 portes et trajets domicile-travail |
| `node tools/verify-workshop-economy.mjs` | 41 assertions ; test ciblé des ordres et de leurs étapes |
| `node tools/verify-village-market.mjs` | 13 assertions ; étal partagé joueur/habitants |
| `node tools/verify-shipment-motion.mjs` | 22 assertions ; progression et changements de sens des convois |
| `node tools/verify-026-rebuild.mjs` | **2 137 assertions** ; 96 fichiers TS/TSX transpilés sans erreur de syntaxe |
| `node tools/verify-repair.mjs` | **15 841 assertions** statiques réussies |
| `npm run check:simulation-types` | TypeScript strict sur les modules simulation et le contrat de collision maison |
| `python tools/validate_village_assets.py` | GLB valide : 2 418 triangles, 8 lots matériaux, 24 textures PBR intégrées et bords raccordables |

## Limites non validées

- Aucun `node_modules` n'est présent dans le conteneur. Vitest complet, donc aussi l'exécution réelle de `roadGeometry.test.ts`, n'a pas été lancé ; le vérificateur autonome teste les mêmes données pures de géométrie.
- Le build Vite/TypeScript applicatif complet n'a pas été exécuté. Le TypeScript strict est limité aux modules de simulation et au contrat de géométrie maison ; les 96 fichiers TS/TSX sont vérifiés en transpilation syntaxique.
- Aucun lancement de scène dans un navigateur et aucun rendu WebGL réel : les changements de hauteur, le raccord visuel des tabliers PBR, l'orientation de façade et le LOD doivent être inspectés sur Windows/Node 26.
- Aucun benchmark FPS ou GPU n'est revendiqué. La fusion des tabliers évite structurellement un mesh par carrefour, mais le coût réel de rendu doit être mesuré en jeu.
- La simulation de production de six jours du build .35 a été rejouée via ses 41 assertions ciblées ; aucune simulation économique longue de 20/120 jours ou 10 ans n'a été lancée, car le changement .36 porte sur le réseau et la géométrie.
- L'environnement de vérification est Node 22.16.0. Le Node 26.13.1 Windows communiqué par le développeur n'est pas installé dans ce conteneur ; aucun build Node 26 n'est revendiqué.

Conclusion : la v0.10.36.0 ferme les principaux défauts topologiques détectés dans l'agencement routier et raccorde les carrefours au rendu 3D. Le graphe est connecté, il n'existe plus de croisement sans jonction, les bâtiments et les ateliers ont des accès valides, et les 37 trajets des résidents passent. La validation en jeu et le build complet restent à effectuer sur le poste Windows/Node 26.
