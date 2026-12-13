# Mémoire technique courante — Ganja Dynasty

> Cette mémoire ne contient que l'état courant. L'historique des changements est dans [`GIT_HISTORY.md`](GIT_HISTORY.md) et dans les objets Git de `.git`. Ne pas empiler ici les notes de chaque ancienne preview.

## État du dépôt

- Application : `0.12.3-preview.43`.
- Branche attendue : `feature/playcanvas-engine-migration-preview43`.
- `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1` : conserver sans changement de schéma non planifié.
- Renderer par défaut : Three.js / React Three Fiber / Drei / Rapier. PlayCanvas est isolé en preview opt-in; ne pas changer le renderer principal sans satisfaire l'ADR 0004 et les tests réels.
- Simulation : modules TypeScript sous `src/simulation`; Zustand possède l'état. Le HUD et le monde 3D sont des projections, jamais l'autorité d'une transaction.
- A* et le graphe de routes restent l'oracle de déplacement et le fallback.

## Systèmes majeurs à préserver

Le dépôt contient plusieurs systèmes encore actifs et partiellement legacy : agriculture et récolte, filière physique graines/huile/beurre/farine, tiges/fibres/fil/cordage/papier, compost et eau, achats et besoins des foyers, marchés, emplois et horaires PNJ, production d'atelier, transport A*, construction chanvre-chaux, carrière et ligne locale de liant hydraulique, qualité et reconditionnement du combustible, maintenance industrielle. Ils ne doivent pas être supprimés sur la seule base d'un graphe d'import statique : les outils, tests, contrats de sauvegarde ou points d'entrée dynamiques peuvent encore les utiliser.

## Preview.43 — diagnostic industriel

- `src/simulation/physicalLimeDiagnostics.ts` calcule une projection déterministe et non mutante depuis `PhysicalWorldState`.
- Quatre machines : concasseur, four, slaker et broyeur. Les buffers affichent charge réelle, réservations de production et de transport, capacité et niveau d'alerte.
- Le slaker affiche l'eau présente, les réservations sur les lots, la réserve protégée d'autres ateliers et le besoin réel de la recette pour le prochain batch.
- Le four expose le dernier profil thermique réellement persisté sur un lot de chaux vive et le compare aux exigences de la recette d'extinction. Il ne s'agit pas d'une température instantanée.
- Les incidents, conditions machine, ordres en pause et maintenances bloquées sont projetés sans mutation de la simulation.
- Les mesures absentes (température instantanée, heures de chauffe, tirage, fuite/pression, vibration/tension) sont explicitement notées comme non instrumentées. Ne pas inventer de capteur ou de télémétrie.
- Test de projection : `npm run check:physical-lime-diagnostics` — 49 assertions.

## Netlify et build

- `netlify.toml` utilise Node `22.16.0` et npm `10.9.2`, lance `npm run build:netlify` et publie `dist`.
- Le préflight vérifie version, fichiers, dépendances installées et contrat SPA/caches; le wrapper exécute `tsc -b && vite build` et exige `dist/index.html`.
- Les rapports/logs du wrapper sont générés dans `reports/` et ignorés par Git.
- Le dépôt de base ne fournit pas de `package-lock.json`. Une tentative de restauration a échoué sur `EAI_AGAIN` (DNS du registre npm), puis l'installation hors ligne a échoué car le cache n'avait pas les paquets. Aucun lockfile artificiel n'est créé.
- Exécution `npm run build:netlify` : contrat statique PASS, préflight FAIL (code 2) car TypeScript/Vite/plugin React ne sont pas installés dans `node_modules`; `tsc`/Vite n'ont pas démarré. Le build navigateur/Netlify complet et le runtime WebGL restent non certifiés tant qu'un vrai build avec dépendances résolues n'a pas réussi.

## Qualité et reprise

Avant chaque tranche : lire `NEXT_TASK.md` et `AGENTS.md`, consulter le contexte Git, résoudre et charger tous les skills canoniques et modules source nécessaires, puis `npm run check:skills`.

Préserver les invariants suivants : item physique à identité unique; aucun stock magique; commandes/transactions autoritaires; réservation avant transport/production; dispatcher et A* pour les déplacements; sauvegardes additives; HUD/renderer read-only; tests ciblés des scénarios positifs et négatifs.
