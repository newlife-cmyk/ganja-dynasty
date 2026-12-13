# Mémoire technique courante — Ganja Dynasty

> Cette mémoire décrit uniquement l’état courant. L’historique détaillé des changements est consolidé dans [`GIT_HISTORY.md`](GIT_HISTORY.md) et dans les objets Git de `.git`. Ne pas empiler ici des notes de versions.

## État du dépôt

- Application : `0.12.3-preview.46`.
- Branche de travail : `feature/playcanvas-engine-migration-preview46`; commit de release à retrouver dans `GIT_HISTORY.md`.
- Sauvegarde : `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1`; champ instrumentation additif, absent des anciennes parties sans migration ni données rétroactives inventées.
- Renderer production : Three.js / React Three Fiber / Drei / Rapier. PlayCanvas reste isolé en preview opt-in ; aucune bascule du renderer principal sans satisfaire l’ADR 0004 et les tests réels.
- Simulation : modules TypeScript sous `src/simulation`; les transactions et commandes métier restent autoritaires. HUD et renderer sont des projections read-only. Tick déterministe indépendant de la fréquence de rendu.
- A* et le graphe de routes restent l’oracle de déplacement et le fallback des jobs physiques.

## Systèmes majeurs à préserver

Agriculture et récolte, filière chanvre graines/huile/beurre/farine, tiges/fibres/fil/cordage/papier, compost et eau, achats et besoins des foyers, marchés, emplois et horaires PNJ, production d’atelier, transport A*, construction chanvre-chaux, carrière et ligne de liant hydraulique, qualité/reconditionnement du combustible, maintenance et télémétrie industrielle. Ne pas supprimer un système sur la seule base d’un graphe d’import statique : tests, sauvegardes, scripts et points d’entrée dynamiques peuvent l’utiliser.

## Diagnostic et instrumentation industrielle

- Preview.43 : projection read-only des quatre machines, buffers réels, réservations de production/transport, disponibilité réelle d’eau du slaker, incidents et maintenance.
- Preview.44 : `src/simulation/physicalLimeInstrumentation.ts` met à jour une mesure par tick logique, idempotente via `lastProcessedTick`. Les compteurs d’usage et cycles actifs sont persistés dans `PhysicalLimeIndustryState.instrumentation`.
- Four : durée active du cycle (ticks de pause retirés) et profil thermique du vrai lot quicklime référencé par `ItemEntity`; la température du profil est une valeur de lot, pas une sonde instantanée.
- Slaker : consommation d’eau et débit moyen calculé depuis la quantité d’ItemEntity réellement consommée par `RecipeCompleted` divisée par la durée active du work order. Les réservations et stocks n’en sont pas modifiés.
- Broyeur : état roulement/courroie avec usure déterministe indépendante ; vibration et désalignement sont des estimations du modèle de jeu, pas des capteurs physiques. La maintenance spécialisée restaure le modèle.
- Pression, fuite, tirage, température instantanée et capteurs directs vibration/tension restent non instrumentés.
- Contrat : [`docs/architecture/physical-lime-instrumentation.md`](docs/architecture/physical-lime-instrumentation.md). Test dédié : `npm run check:physical-lime-instrumentation` — 30 assertions, y compris une ancienne sauvegarde v14 sans historique instrumenté.

## Maintenance industrielle préventive — preview.45

- `PHYSICAL_INDUSTRIAL_PREVENTIVE_MAINTENANCE_POLICIES` configure seuils, criticité et priorité du four, slaker, concasseur et broyeur.
- `advancePhysicalIndustrialEquipment` ouvre les incidents `preventive-maintenance` sur les ticks autoritaires, y compris inspection d'une ancienne sauvegarde ; `IndustrialMaintenanceRecommended` est journalisé et le traitement est idempotent.
- Un work order déjà en cours termine son batch réservé ; aucun nouvel ordre manuel ou automatique ne démarre sur une machine avec incident actif.
- Le scheduler traite les pannes/overloads/diagnostics correctifs avant l'entretien préventif, puis trie par priorité et tick déterministes.
- `getPhysicalIndustrialMaintenanceReadiness` lit les stocks physiques au banc/magasin/en transport, réservations, outillage, EPI, niveau de compétence, ordre courant et charge du mécanicien. Les diagnostics restent read-only.
- Le planificateur réutilise dispatcher, A*, mêmes ItemEntitys, réservations, panier, consignation et procédures existants. Aucun stock magique.
- Test dédié `check:physical-industrial-preventive-maintenance` : 76 assertions validées, incluant les quatre politiques, seuils composant du broyeur, disponibilité, tri, fenêtre sûre, réparation physique du four et sauvegarde.
- Architecture : [`docs/architecture/physical-industrial-preventive-maintenance.md`](docs/architecture/physical-industrial-preventive-maintenance.md).

## Netlify et build

- `netlify.toml` utilise Node `22.16.0` et npm `10.9.2`, lance `npm run build:netlify` et publie `dist`.
- Le préflight vérifie version, fichiers, dépendances installées et contrat SPA/caches ; le wrapper exécute `tsc -b && vite build` et exige `dist/index.html`.
- Le ZIP de base ne fournit pas de `package-lock.json` ni `node_modules`. La restauration npm précédente a échoué sur `EAI_AGAIN` au registre npm; pas de lockfile artificiel. Le build Netlify complet reste non certifié tant que le registre et une installation reproductible ne sont pas disponibles.


## Calcination thermique de la chaux — preview.46

- `src/simulation/physicalLimeKilnThermalProcess.ts` calcule l'énergie utile à partir des ItemEntity de calcaire et de combustible réservées, de leur masse physique, humidité, matière sèche et pouvoir calorifique. Le modèle est déterministe et calibré pour le gameplay.
- Le cycle conserve phase, température courante/cible/pic, exposition thermique et état actif dans `limeIndustry.kilnThermal`; champs optionnels/additifs, `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` inchangés. Les anciens saves v14 sans ce bloc restent valides.
- `RecipeCompleted` matérialise une fois le profil et la masse calculés du lot de chaux vive, ainsi que les émissions et pertes du bilan. Le work order d'extinction ne peut pas démarrer tant que le lot dépasse 80 °C.
- Slaking et grinding consomment les quantités réservées et propagent masse réelle et profils minéraux ; aucun ratio nominal ne remplace la conservation du lot réel.
- Le HUD expose cycle actif et refroidissement ; le diagnostic reste read-only. Les mesures du modèle ne sont pas des capteurs industriels ni des conseils d'exploitation réels.
- Contrat : [`docs/architecture/physical-lime-kiln-thermal-process.md`](docs/architecture/physical-lime-kiln-thermal-process.md). Vérification intégrée : `npm run check:physical-lime-kiln-thermal-process`.

## Build Netlify — état preview.46

- Le plugin `@vitejs/plugin-react` est déclaré une seule fois en `devDependencies`, v5 pour rester compatible Vite 7 ; `@types/node` est aussi déclaré. `npm run check:dependencies` scanne imports statiques src/scripts/tools et configs pour repérer les paquets non déclarés.
- `.nvmrc`, `netlify.toml`, engines et packageManager alignent Node 22.16.0 et npm 10.9.2 ; Netlify force l'inclusion des devDependencies nécessaires à la compilation.
- Le vrai build Vite reste non certifié tant que le registre npm échoue `EAI_AGAIN`, qu'un lockfile officiel n'est pas créé et que `npm ci`, `tsc -b`, `vite build`, Vitest et un démarrage navigateur n'ont pas réussi. Ne jamais fabriquer un lockfile à la main.

## Règles de reprise

Avant chaque tranche : lire `NEXT_TASK.md` et `AGENTS.md`, vérifier Git, résoudre et charger tous les skills canoniques/modules source pertinents, mettre à jour `skills/ACTIVE_TASK.json`, exécuter `npm run check:skills`. Garder le dépôt propre, le journal Git unique, SAVE_VERSION=14 et les invariants : ItemEntity à identité unique, aucun stock magique, réservation avant transport/production, commandes métier autoritaires, A* pour déplacements, sauvegardes additives, HUD read-only et tests positifs/négatifs.

- Preview.45 : le broyeur peut déclencher une maintenance préventive sur seuils du roulement (78 %) et de la tension de courroie (88 %), issus du modèle d’usure persisté, même si l’état global reste supérieur à 66 %. Le diagnostic expose les déclencheurs.


## Checkup complet et nettoyage preview.46

- `tools/verify-package-dependencies.mjs` contrôle 286 fichiers et 185 imports externes ; aucun paquet non déclaré. `tools/verify-source-imports.mjs` utilise l’AST TypeScript et valide 549 imports relatifs sur 284 fichiers/configurations, sensibilité à la casse incluse.
- `check:simulation-types` active maintenant `--noUnusedLocals --noUnusedParameters` et passe ; 22 éléments morts (16 dans la simulation, 6 dans le runtime PlayCanvas/GreenDistrict) ont été supprimés. Le laboratoire PlayCanvas a réduit son préchargement de 40 à 31 ressources (27 maps PBR utiles et quatre GLB).
- Nettoyage PNJ : géométries et matériaux des objets portés partagés à l’échelle des avatars. Contrat d’import cycle thermique corrigé ; fermeture du work order thermique intégrée dans la transaction `RecipeCompleted`, et masses/profils réels hérités par l’extinction et le broyage.
- Corrections typées supplémentaires : constructeur DynamicSkyEffect sans type auto-référencé, ciel initialisé par variable locale non nulle, HUD robuste aux sous-objets optionnels, rayon de roue explicitement `number` et montants de `Object.entries` convertis avant comparaison. Le dernier journal complet de TSC n'affiche plus les diagnostics indépendants détectés avant ces fixes ni de diagnostic noUnused.
- Audit de release et preuves détaillés dans `PROJECT_AUDIT.md` et `CHECKS.md`.
- Limite actuelle : aucun `package-lock.json` ou `node_modules`; registre npm inaccessible (`EAI_AGAIN`). `build:netlify` préflight, TSC/Vite complet, Vitest et navigateur WebGL restent non certifiés. Ne jamais présenter le contrat Netlify (21 assertions) comme une compilation réussie.
