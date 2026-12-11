# Rapport de développement et de vérification — TÊTE DE BEUH : ORIGINES v0.10.29.0

Date : 7 décembre 2026  
Base de travail : reconstruction documentée de la v0.10.26, puis continuités v0.10.27.1, v0.10.28.0 et v0.10.29.0.

> Note de provenance : l'archive source complète la plus récente récupérable dans les fichiers de projet était la v0.10.15. Les rapports v0.10.25 et v0.10.26 ont servi à reconstituer les systèmes et décisions documentés de la .26. Cette version est donc une reconstruction de continuité, pas une prétention de récupération d'un ZIP original .26 introuvable.

## Objectif de cette tranche

Faire évoluer le réseau routier d'un simple ensemble de tracés vers un système de circulation hiérarchisé, puis relier concrètement les habitants à leur domicile et à leur lieu de travail. Référence de conception : organisation des axes et corridors directionnels de X4: Foundations, logique de capacité et de desserte de Satisfactory, importance des accès aux bâtiments de Manor Lords, séparation navigation globale / évitement local inspirée de Recast & Detour.

## Réseau routier et logistique

- 30 nœuds de jonction et 33 segments routiers partagés.
- Quatre classes de voies : régionales, principales, locales et de service.
- Les profils de voie portent capacité, priorité, accès piéton/charrette, sens autorisé pour les charrettes, facteurs de vitesse et accotement.
- Les quatre feeders régionaux forment deux paires directionnelles pour le fret : Basse-Rive → Val-Morne par l'ouest, avec retour par le nord ; Basse-Rive → Hautes-Tiges par l'est, avec retour par le sud. Les piétons conservent le double sens.
- Quatre embranchements de service donnent un accès de chargement dédié aux ateliers de tissage, corderie, boulangerie et confection de Basse-Rive.
- Le routeur tient compte du coût de déplacement, de l'usure, des tronçons fermés, de la capacité et de l'occupation. Les trajets stratégiques sont calculés hors boucle de rendu.
- `beginShipmentReturn` planifie une route retour spécifique pour les charrettes vides au lieu d'inverser aveuglément le trajet aller sur des voies à sens unique.
- Les sauvegardes contenant des convois calculés sous l'ancien réseau sont normalisées : les trajets sont recalculés dans le sens légal, l'état aller/retour est conservé et la progression est reportée proportionnellement sur la nouvelle durée. Un chemin historique sert de récupération uniquement si aucun corridor de retour n'est disponible.

## Déplacements des habitants

- Nouveau module `src/simulation/residentTravel.ts` pour calculer des trajets piétons entre les portes des logements et les points de travail.
- 37 habitants disposent chacun d'un itinéraire domicile-travail calculable.
- Les portes sont placées devant les bâtiments plutôt qu'au centre de leurs volumes. Le foyer historique « Maison du Moulin », sans mesh de bâtiment distinct, est raccordé à l'entrée de la maison-jardin existante.
- Les points de départ et d'arrivée sont contrôlés contre les chaussées, maisons, ateliers et parcelles avec un dégagement piéton de 0,34 m.
- Mara et Toma disposent de postes séparés dans les Champs des Tiges.
- Le chemin est mis en cache et parcouru par interpolation ; aucun calcul de chemin n'est lancé à chaque frame. Les trajets se réinitialisent quand le foyer, le poste, l'activité pertinente ou l'étape de vie change.
- La séparation de foule existante reste une correction locale légère. Ce n'est pas encore un navmesh Recast/Detour complet ni un système ORCA multi-agent.

## Contrôles effectués

| Contrôle | Résultat |
|---|---:|
| `node tools/verify-road-routing.mjs` | 195 assertions réussies |
| `node tools/verify-resident-travel.mjs` | 485 assertions réussies ; 37/37 trajets domicile-travail calculables |
| `node tools/verify-026-rebuild.mjs` | 2 119 assertions réussies ; 83 fichiers TS/TSX analysés syntaxiquement |
| `node tools/verify-repair.mjs` | 131 assertions réussies |
| Compilation stricte TypeScript des cinq modules de simulation concernés | Réussie, sans diagnostic |
| Contrôle des six routes entre villages et des retours de charrettes vides | Inclus dans les assertions de reconstruction |

## Contrôles non effectués et limites restantes

- Aucun scénario économique long ou audit décennal n'a été relancé, conformément à la consigne de concentrer les itérations sur le développement.
- Les dépendances npm n'étaient pas présentes dans cet espace de travail : aucun `npm install`, build Vite complet ou Vitest n'a été exécuté.
- Aucun lancement de navigateur ni rendu Three.js/WebGL n'a été possible ; la position réelle des personnages et l'apparence des routes doivent encore être inspectées dans le jeu.
- Le contrôle strict TypeScript porte sur `roadNetwork.ts`, `roadRouting.ts`, `villages.ts`, `villageLayout.ts` et `residentTravel.ts`, pas sur l'intégralité de l'application React/Three.js.
- La navigation des PNJ repose encore sur des trajets piétons du graphe routier et une séparation de foule locale ; elle ne fournit pas encore la qualité complète d'un navmesh, d'un évitement réciproque avancé, de réservations de postes ou d'aires de chargement.
- La circulation directionnelle est actuellement un modèle logique appliqué aux charrettes sur les corridors régionaux existants ; elle n'implémente pas encore une infrastructure visuelle complète de voies, croisements signalés, feux, files d'attente et priorités de carrefour.

## Suite de développement recommandée

1. Ajouter des réservations de postes, quais et aires de chargement pour éviter les attroupements autour des ateliers.
2. Remplacer progressivement la correction de foule par un évitement fondé sur la vélocité et des corridors piétons locaux, sans recalcul global chaque frame.
3. Ajouter les destinations de proximité (marché, place, taverne, puits, lieux sociaux) avec horaires, besoins et motifs crédibles.
4. Ajouter un overlay de diagnostic désactivé en jeu normal : classes de route, sens des charrettes, capacité, congestion, usure, itinéraires et points de blocage.
5. Revoir visuellement les silhouettes de routes, entrées de bâtiments, rayons de giration et zones de croisement dans le navigateur avant de revendiquer la qualité visuelle finale.

La v0.10.29.0 est une tranche d'architecture et de gameplay testée au niveau des modules ciblés. Elle ne doit pas être présentée comme une version AAA achevée.
