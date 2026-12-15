# NEXT TASK — props industriels Sculta et playtest réel des deux coursiers

## Base certifiée

- HEAD actuel de `main` : `49320044394b8d96ed9b5b8053d109ec4ac0f93` (PR #30 fusionnée).
- Version déclarée : `0.12.3-preview.49`.
- Renderer de production : PlayCanvas Engine 2.24.4; Three/R3F/Rapier restent un rollback explicite uniquement.
- Sauvegarde : `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1`.
- Pipeline Sculta : `sculta-3d@0.4.6`; cinq sources et cinq GLB existent déjà. Ne pas réinstaller ni régénérer sans raison.
- Déjà intégré : GLB de charrette Sculta dans le runtime PlayCanvas. Il reste visuel; l'entité conteneur, le collider, l'interaction et les ItemEntity restent autoritaires.
- Non terminé : le pressoir, la décortiqueuse, la claie et la caisse ne sont pas encore raccordés aux vrais postes/conteneurs dans le runtime. Le navigateur main ne valide encore qu'une charrette.
- Preuve domaine disponible : le scheduler headless couvre deux embauches et deux workers avec chariots distincts, capacité, réservations et fallback panier (20 assertions). Il manque le parcours navigateur complet à deux coursiers.

## Objectif

Porter proprement sur le HEAD courant les éléments Sculta manquants, puis prouver dans un navigateur réel le recrutement du second coursier, l'existence de deux charrettes physiques indépendantes, une tournée et la persistance v14. Aucun GLB ne doit créer de logique métier ou de stock.

## Sources de référence et prudence Git

- PR #30 est la base de l'intégration charrette; ne pas la réimplémenter.
- L'ancienne branche `work/playcanvas-sculta-runtime` / draft PR #28 contient des profils de calibration et des essais industriels/second coursier utiles comme référence. Elle est divergente et en conflit avec le main courant : ne pas la merger telle quelle, ne pas la traiter comme déjà intégrée. Porter seulement les changements relus et réécrits sur une branche courte créée depuis le HEAD actuel.
- Relire `MEMORY.md`, `AGENTS.md`, `CHECKS.md`, `skills/TASK_ROUTING.json`, `skills/ACTIVE_TASK.json`, `docs/ai/SCULTA_INTEGRATION.md`, le catalogue central des assets et les skills métier avant de modifier.

## Procédure

1. Créer une seule branche courte depuis le HEAD exact de `main`; vérifier les PR ouvertes afin d'éviter une branche concurrente.
2. Examiner les profils Sculta existants et mesurer les dimensions/orientations/pivots GLB. Calibrer échelle, yaw, surface du plateau et slots cargo de la charrette; garder le fallback legacy et le collider gameplay indépendant.
3. Charger les quatre autres GLB via le pipeline déjà utilisé. Rattacher le pressoir, la décortiqueuse et la claie uniquement à des `PhysicalWorkstation` existants par tags métier; rattacher les caisses seulement à des `ContainerEntity` output déjà existants. Ne créer ni atelier, ni stock, ni cargo fictif pour faire apparaître un modèle.
4. Mettre à jour les télémétries de chargement/fallback et les gates de migration. Tester GLB absent/invalide, échec de chargement, changement de snapshot et destruction de scène sans fuite ni doublon.
5. Compléter le playtest Chromium via le panneau d'emploi réel : attendre l'arrivée normale d'un itinérant, le recruter avec les fonds/postes/logements disponibles, vérifier que l'identité est convertie une seule fois et que le second acteur/chariot est provisionné avec propriétaire unique.
6. Dispatcher deux demandes simultanées depuis des sources physiques réelles sur deux workers et deux charrettes distincts. Vérifier A*, routes bloquées, réservation de masse/volume/slots, capacité pleine et fallback panier, collecte/livraison via les commandes et interfaces existantes.
7. Sauvegarder pendant le trajet puis après livraison; ouvrir un nouveau document navigateur, charger la sauvegarde v14 et vérifier résidents, IDs des deux chariots, transforms, jobs, réservations et mêmes ItemEntity/quantités sans duplication ni perte.
8. Inspecter une capture avec les deux charrettes et les quatre props visibles, la console, les requêtes HTTP, les métriques runtime et le comportement de la scène PlayCanvas. SwiftShader n'est pas une preuve de performance GPU matériel.
9. Exécuter Vitest complet, tests métier/scheduler, validation des cinq assets, TypeScript strict, build Netlify, Chromium PlayCanvas et stable CI sur le même SHA; vérifier le ZIP et son SHA-256.
10. Mettre à jour `MEMORY.md`, `CHECKS.md`, `NEXT_TASK.md`, `skills/ACTIVE_TASK.json` et la trace Git; squash-merge seulement après les gates vertes sur le HEAD exact.

## Critères d'acceptation bloquants

- Les cinq GLB se chargent sans 404/glTF error; fallback déterministe présent et testée.
- Les trois modèles machine et les caisses ne sont attachés qu'à des entités métier existantes.
- Deux coursiers recrutés par le vrai flux UI; deux résidents, acteurs et ContainerEntity chariots distincts, sauvegardés/rechargés v14.
- Deux jobs simultanés conservent worker, item, quantité, réservation, route, capacité et reçu idempotent; aucun transfert virtuel.
- Ramassage, chargement, livraison, saturation, route bloquée et fallback sont observables sans téléportation ni création de stock.
- Captures Chromium avec deux chariots et modèles Sculta visibles, zéro console/page/network/HTTP error.
- Netlify, TypeScript, tests, validation assets et workflows stable/runtime PASS sur le même SHA.
- Aucun gain de FPS ou parité GPU revendiqué sans benchmark matériel contrôlé.

## Dette technique à ne pas mélanger à cette tranche

- Optimiser le code-splitting Vite : avertissements de chunks non gzippés supérieurs à 500 kB (PlayCanvas ~2,87 MB, Physics ~2,26 MB, Ammo ~1,91 MB, Three legacy ~756 kB, store ~671 kB). Charger les modules legacy de façon différée uniquement si le rollback reste fonctionnel.
- Mesurer sur GPU matériel réel les FPS, frame time p95, draw calls, mémoire GPU et effets PBR/ombres; comparer sur scène identique et plusieurs runs.
- Continuer ensuite les props hard-surface Sculta pour métiers et industrie chanvrière; Meshy/Blender restent les outils des formes organiques et rigs.

## Git

Une branche courte par tranche complète. Toujours partir du HEAD réel de `main`; pas de merge aveugle d'une branche ancienne. Garder les branches historiques en lecture seule tant que leur contenu utile n'a pas été porté ou archivé.
