# Vérification — TÊTE DE BEUH : ORIGINES v0.10.44.0

Date : 8 décembre 2026  
Base : `tete-de-beuh-origines-v0.10.43.0.zip`

## Changement livré

- Le registre physique est désormais un membre persistant de `EconomyState`.
- Le schéma de sauvegarde passe de v11 à v12.
- La migration v11 → v12 crée les emplacements physiques manquants sans copier les stocks communaux existants.
- Emplacements vides par village : entrepôt (500 unités), aire de chargement (120), réserve de marché (180). Basse-Rive dispose en plus de quatre emplacements d'atelier (100 unités chacun).
- `depositVillageStock` déplace une quantité du stock communal vers un emplacement physique.
- `withdrawVillageStock` effectue le déplacement inverse.
- Les opérations contrôlent le village propriétaire, les quantités, la capacité et les reçus idempotents.
- Les stocks de départ du registre sont vides afin de conserver une seule quantité totale de chaque matière. Aucun stock historique n'est dupliqué.

## Contrôles exécutés

- Intégrité de l'archive source : `ZipFile.testzip()` sans erreur.
- `tools/verify-repair.mjs` : 15 841 assertions réussies.
- `tools/verify-026-rebuild.mjs` : 2 137 assertions ; 107 fichiers TypeScript/TSX transpilés sans erreur de syntaxe.
- TypeScript strict ciblé sur `src/simulation/*.ts` et la géométrie des maisons : réussi avec TypeScript global 5.8.3.
- Vérification TypeScript stricte de `src/core/store.ts` et `src/systems/save/saveGame.ts` : réussie avec une déclaration temporaire minimale du contrat Zustand, car les dépendances du projet ne sont pas installées.
- Routage : 247 assertions.
- Géométrie routière : 796 assertions.
- Déplacements résidents : 499 assertions.
- Économie des ateliers : 41 assertions.
- Marché : 13 assertions.
- Mouvement des convois : 22 assertions.
- Aires logistiques : 4 zones sûres et états d'activité vérifiés.
- Forêt : 769 arbres déterministes, aucun conflit avec les voies commerciales et accès de village.
- Décor : 2 855 touffes d'herbe, 1 041 buissons, 351 pierres ; placement déterministe.
- Banc Node du registre : dépôt, rejeu idempotent, retrait et disponibilité vérifiés.
- Banc d'intégration du store (adaptateur Zustand mémoire) : dépôt, conservation des quantités, rejeu sans double débit, retrait et refus inter-village ; 5 contrôles réussis.
- Banc Node de migration : migration v11→v12, migration séquentielle v10→v12, conservation du stock communal et absence de duplication vérifiés.

## Tests ajoutés mais non exécutés ici

- `src/tests/materialLedgerIntegration.test.ts`
- Extension de `src/tests/saveGame.test.ts`
- `npm run check:ledger` inclut les tests du registre et de son intégration au store.

## Limites explicites

- `node_modules` absent et aucun `package-lock.json` dans l'archive : Vitest complet et build Vite n'ont pas été exécutés.
- L'environnement de vérification est Node 22.16.0, pas Node 26.
- Aucun test navigateur/WebGL ni inspection visuelle n'a été effectué.
- Les `workTask`, les recettes d'atelier et les convois ne consomment pas encore le registre.
- Les caisses et étals 3D ne reflètent pas encore les quantités du registre.

La version applicative est identifiée 0.10.44.0, mais la validation Vite/Vitest complète reste à effectuer dans l'environnement de développement de l'utilisateur.
