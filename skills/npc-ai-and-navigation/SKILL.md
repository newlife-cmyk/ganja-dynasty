---
name: npc-ai-and-navigation
description: "Guide les comportements des habitants, métiers, horaires, interactions, affectation des postes, routes, accès de bâtiments, trajets piétons et charrettes. À activer pour les PNJ, leurs activités visibles, la navigation et la morphologie spatiale des villages."
metadata:
  project: ganja-dynasty
  skill_version: "1.1"
---

# NPC AI and Navigation

## Quand activer ce skill

Toute modification de résident, métier, planning, tâche, animation de travail, trajet logement/travail, route, accès façade, carrefour, charrette, foule ou transition de région.

## Sources spatiales à préserver

- `src/simulation/roadNetwork.ts` : graphe partagé, nœuds, edges, carrefours, longueurs et chemins.
- `src/simulation/roadRouting.ts` : profils, directions, modes piéton/charrette et routage.
- `src/simulation/residentTravel.ts` : positions logement/travail, affectations de postes et trajectoires.
- `src/simulation/buildingRoadAccess.ts` : accès réels aux façades.
- `src/simulation/villages.ts` : habitants, besoins, métiers, tâches et routines.
- `src/simulation/npcRoutines.ts`, `npcWorkMotion.ts`, `shipmentMotion.ts` : décisions et mouvement associé.
- `src/world/worldNavigation.ts`, `travelRoutes.ts`, `roadGeometry.ts` : portails et projection géométrique.

Le contrôle v0.10.47.0 observe 40 nœuds et 49 segments routiers, 22 tabliers de jonction fusionnés, aucun croisement déconnecté et 37 liens domicile/travail routables. Ce sont des valeurs de référence à revalider si la topologie change.

## Invariants de navigation

1. Une route visible doit représenter le graphe réel; les intersections ont des nœuds communs.
2. Les entrées de bâtiments possèdent un accès praticable raccordé à la route.
3. Les places de travail et de manutention doivent avoir des positions réservées et accessibles.
4. Les trajets à long rayon suivent la topologie; l'évitement local ne doit pas contredire durablement le côté choisi par le plan global.
5. Un chemin bloqué déclenche une récupération observable, pas une téléportation silencieuse.
6. Les PNJ éloignés peuvent être agrégés par LOD, mais gardent identité, tâche, cargo et échéance.
7. Les activités visuelles suivent les états réels de tâches.
8. Ne pas réinitialiser une tâche, un trajet ou un objet en transit lors d'un changement de LOD.

## Tâches d'atelier

Les quatre phases persistées actuelles sont : `collecting`, `hauling_in`, `operating`, `hauling_out`. Préserver leurs transitions et l'identité stable de la tâche. Les réservations de postes restent à construire. Une exception de transport physique existe maintenant pour la route fibre Val-Morne → Basse-Rive : ses champs `physicalAllocations` suivent les stocks du dépôt source vers un cargo `transit` puis le dépôt destination. Les autres routes ne sont pas toutes ledger-backed; conserver cette distinction dans les routines et tests.

## Procédure de modification de route

1. Inspecter le graphe, les profils et les nœuds impliqués.
2. Vérifier toutes les façades, voies de desserte et emprises des bâtiments/parcelles.
3. Adapter simultanément les tests topologiques et, si nécessaire, la géométrie de jonction.
4. Rejouer les contrôles de routage, géométrie et trajets résidents.
5. Inspecter la scène dans le navigateur si le runtime est disponible.

## Vérifications utiles

- `node tools/verify-road-routing.mjs`
- `node tools/verify-road-geometry.mjs`
- `node tools/verify-resident-travel.mjs`
- `npm run check:npc` (Vitest requis)
- `npm run check:shipments`

## Références

- [IA et vie villageoise](../../docs/archive/legacy-skills/04-npc-ai-dialogues.md)
- [Personnalité des PNJ](../../docs/archive/legacy-skills/16-npc-personality.md)
- [Vie du village](../../docs/archive/legacy-skills/18-village-life.md)
- [World AI et navigation](../../docs/archive/legacy-skills/world-ai-and-settlement.md)
- [Contrat d'architecture](../../docs/archive/legacy-skills/22-village-architecture.md)

## Portage réel des objets et outils

Un travailleur ne téléporte pas les matières entre bâtiments. Le job réserve les IDs/quantités, vérifie outil et capacité, amène le PNJ à l'accès, déplace les items vers son sac/panier/chariot, met à jour le visuel porté puis dépose dans le vrai buffer. Un blocage de route, outil absent ou capacité pleine conserve les items et indique une raison. Lire [world-automation-and-job-runtime](../../docs/architecture/world-automation-and-job-runtime.md) et [physical-world-items-and-interactions](../physical-world-items-and-interactions/SKILL.md).

## Matrice universelle des items et automatisations

Consulter obligatoirement [`world-item-automation-matrix.md`](../../docs/architecture/world-item-automation-matrix.md) et appliquer le contrat backend et items physiques pour tout flux qui traverse ce domaine. Les jobs doivent transporter les mêmes IDs dans des conteneurs et via les accès physiques ; route/worker/capacité bloqués produisent un état récupérable et lisible.


## Transport physique réellement raccordé — Basse-Rive v1

Mireille (`mireille-mendiante`) est le premier résident relié à un `PhysicalHaulingJob`. Son acteur de simulation est `resident:mireille-mendiante`, son panier est un conteneur dont elle est propriétaire. Le dispatcher lui confie l'item de ferraille présent au sol, réserve la quantité, planifie les corridors avec `findPedestrianPath`, puis valide chaque segment avec `isPedestrianSegmentClear`. `advancePhysicalHaulingJobs` fait avancer l'acteur et change l'emplacement de l'item uniquement via les commandes physiques. La scène interpole cet acteur et montre le contenu réel de son panier.

La tâche est déclenchée par la quête `district_relay`. Les autres 39 résidents et les autres commandes de production n'utilisent pas encore ce transport physique ; leur ancien runtime demeure actif. Ne remplace pas leur pathfinding ou leurs `workTask` par ce prototype. La course n'a pas encore de planning quotidien multi-courses, capacité concurrente de destination, retour domicile ou replanification dynamique.

À chaque modification, exécuter `npm run check:physical-courier`, `npm run check:physical-courier-store`, `npm run check:residents`, `npm run check:autonomous-workforce`, `npm run check:pedestrian-navigation` et les validations géométriques/routières si la topologie change.
