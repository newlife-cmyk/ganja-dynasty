---
name: open-world-settlement-design
description: Concevoir des villages, cultures, bâtiments et flux autonomes inspirés des city builders et colony sims, avec contraintes spatiales, saisons, travail et logistique cohérente.
---

# Open-world settlement design

## But
Construire un monde habité qui fonctionne comme un système interconnecté : terrains, champs, routes, bâtiments, habitants, stocks, ateliers, animaux, commerce et besoins doivent se contraindre mutuellement.

## Principes
1. **Les bâtiments sont des producteurs de contrats**, pas de simples modèles 3D : fonctions, postes, intrants, recettes, sorties, capacité, horaires, outils, accès piéton et aire logistique.
2. **L'espace est une ressource** : empreinte de construction, marge de sécurité, portes, zones de travail, routes, rayons de giration et accès doivent être réservés et validés avant construction.
3. **Le travail part d'une demande réelle** : les postes s'ouvrent selon la capacité et les ordres ; le planificateur considère compétences, disponibilité, trajet, outils, besoins, priorités et quotas.
4. **Les tâches sont des états explicites** : en attente, réservée, en trajet, au poste, en travail, transfert, livraison, bloquée, annulée. Chaque état possède conditions d'entrée/sortie et raison de blocage.
5. **Transport et production sont liés** : réserver les intrants avant départ, transporter, réceptionner, transformer, déposer le résultat ; ne pas téléporter la matière.
6. **Agriculture spatiale** : parcelles polygonales ou spline, rotations, familles culturales, sol, saison, météo, irrigation, outils, récolte, pertes, stockage et amendement.
7. **Simulation à plusieurs échelles** : détail près du joueur, tâches simplifiées au loin, mais mêmes règles de conservation des ressources.
8. **Navigation et bâtiment se valident ensemble** : routes traversables, portes libres, obstacle footprint, entrées connectées et liaisons de livraison.

## Boucles de référence à adapter
- ASKA : besoins, horaires, skills, rôles, postes, priorités et tâches collectives.
- Bellwright : champ libre, labour, rotations, alimentation animale, fumier, attelage, limite de stock du camp.
- Ostriv : implantation organique, familles de bâtiments, routes terreuses, saisons, rotation et commerce.
- Farmer's Dynasty : activité directe du joueur, rénovation, outils, relationnel et progression RPG.

Ne pas copier contenu, code, art ou propriété intellectuelle. Extraire uniquement des principes de simulation.

## Méthode d'implémentation
1. Définir les données pures et les invariants avant les composants R3F.
2. Écrire des tests déterministes pour affectation, réservation, route, production et transfert.
3. Construire un vertical slice : un bâtiment, un poste, un travailleur, une matière, un stock et une route complète.
4. Ajouter perturbations : absence, outil indisponible, matière insuffisante, route bloquée, capacité pleine, commande annulée.
5. Ajouter plusieurs travailleurs et congestion seulement après validation du cas simple.
6. Faire tourner des journées simulées sans renderer et inspecter les invariants de stock et temps.

## Contrats de conservation
Pour toute matière physique :
`stock source → réservation → porteur → transport → réception → transformation → lot résultat → stockage/destination`.
Chaque transition est transactionnelle et idempotente. Une tâche échouée libère ses réservations et conserve un motif explicite. Les produits virtuels/agrégés doivent être signalés comme tels.

## Tests exigés
- bâtiment accessible et sans blocage de route ;
- aucun chemin à travers bâtiment/obstacle et porte franchissable ;
- affectation du meilleur travailleur éligible sans double emploi ;
- aucune production sans intrants/outils/capacité ;
- pas de doublon après rechargement/sauvegarde ;
- route coupée, stock plein, pause, absence, mort ou départ d'un PNJ ;
- résultat identique avec la même seed et les mêmes entrées si le système prétend être déterministe.

## À lire dans Ganja Dynasty
- `MEMORY.md`, `NEXT_TASK.md`
- `src/simulation/villageEmployment.ts`, `npcRoutines.ts`, `workshopOrders.ts`, `workshopProduction.ts`, `localPedestrianNavigation.ts`, `roadRouting.ts`
- `docs/architecture/hemp-industrial-value-chain.md`
- `docs/research/open-world-settlement-and-browser-tech-review.md`

## Bâtiments comme entités fonctionnelles

Chaque bâtiment construit a identité persistée, accès, colliders, stockage, postes, buffers machine, capacité, maintenance, sockets et propriétaire. La pose réserve l'empreinte et les accès ; les workers utilisent les portes et zones de manutention ; chaque sortie est rangée ou transportée. Un mesh non connecté ne crée ni poste ni inventaire. Lire [world-automation-and-job-runtime](../../docs/architecture/world-automation-and-job-runtime.md).

## Matrice universelle des items et automatisations

Consulter obligatoirement [`world-item-automation-matrix.md`](../../docs/architecture/world-item-automation-matrix.md) et appliquer le contrat backend et items physiques pour tout flux qui traverse ce domaine. Chaque bâtiment construit expose des ports, buffers, accès, postes et conteneurs réels ; sa fonctionnalité dépend des livraisons, workers et outils, pas de la présence du mesh.


## Génération procédurale et planification du village — fusion du pack GPT

Toute génération est reproductible à partir d'une seed et d'une version de générateur. Séparer passes macro-layout, terrain, graphe routier, parcelles, bâtiments, ressources et dressing.

Ordre road-first recommandé :
1. Définir contraintes monde et destinations de gameplay.
2. Construire le terrain et relever pentes, eau, falaises et zones constructibles.
3. Tracer les axes primaires qui relient les destinations importantes.
4. Placer noyaux de village et rues secondaires.
5. Générer parcelles et emprises alignées sur routes/terrain.
6. Valider entrées, connectivité, clearance de construction et accès aux ressources.
7. Ajouter végétation/props avec densités et zones d'exclusion.
8. Produire un rapport déterministe des routes isolées, portes bloquées, empreintes superposées et ressources inaccessibles.

Le graphe routier reste indépendant des meshes décoratifs. Chaque footprint décrit entrée, façade, zone d'accès, points de travail/stockage, collision et relation à la navigation. La composition reste organique et conserve les landmarks authored. Même seed + même version doit produire le même layout et passer les validations avant exposition au joueur.
