# Revue des architectures backend de jeux — décembre 2026

**Projet :** Ganja Dynasty
**Date de recherche :** 11 décembre 2026
**Objet :** concevoir un backend métier de RPG open-world navigateur où chaque objet, matière, outil, bâtiment, travail, transport et vente possède une existence et un cycle de vie cohérents.

> Cette étude distingue les mécanismes observés dans des documentations publiques des choix recommandés pour Ganja Dynasty. Elle ne prétend pas connaître le code propriétaire des jeux commerciaux.

## 1. Résumé exécutif

Les jeux à monde persistant ne reposent pas sur un grand composant React ou sur un moteur graphique qui décide de tout. Ils séparent généralement :

1. les définitions de contenu (catalogues, recettes, métiers, bâtiments, comportements) ;
2. l'état runtime (entités, inventaires, tâches, économie, position, santé) ;
3. les règles qui transforment cet état (systèmes/simulation) ;
4. les commandes et transactions (actions validées, atomiques et rejouables sans duplication) ;
5. les représentations (rendu, animation, HUD, audio) ;
6. la persistance, le journal des événements et les migrations ;
7. l'autorité locale ou serveur qui décide quelles modifications sont permises.

La leçon la plus importante pour Ganja Dynasty : **le rendu ne doit jamais être la vérité du jeu**. Un objet visible est la représentation d'une entité de simulation, et non une entité créée par un mesh. Un chiffre dans l'inventaire est une vue d'un conteneur réel. Une animation de charrette est une vue d'un cargo qui existe déjà dans le domaine logistique.

## 2. Modèles étudiés

### Unreal Mass Entity et Mass Gameplay

Mass Entity représente les entités par composition de fragments de données, regroupe les entités de même composition en archétypes/chunks et exécute des processeurs sans état sur des requêtes. Mass Gameplay sépare aussi les niveaux de représentation, de simulation et de réplication : un acteur détaillé proche, une représentation instanciée ou aucune représentation lointaine ; les fréquences de simulation peuvent être adaptées et les représentations recyclées.

**À reprendre :** séparation données/logique, systèmes en lots, LOD de simulation distinct du LOD visuel, pooling des représentations.
**À ne pas copier aveuglément :** Unreal Mass est un framework natif C++; il ne faut pas l'importer tel quel dans le navigateur. Un ECS JavaScript (par ex. bitECS) reste un candidat à benchmarker, pas une dépendance obligatoire.

Sources : [Mass Entity](https://dev.epicgames.com/documentation/en-us/unreal-engine/overview-of-mass-entity-in-unreal-engine), [Mass Gameplay](https://dev.epicgames.com/documentation/en-us/unreal-engine/overview-of-mass-gameplay-in-unreal-engine), [bitECS](https://bitECS.dev/docs/introduction).

### Colyseus et Nakama — autorité serveur

Colyseus documente un modèle où le serveur modifie l'état de Room ; les clients envoient des messages/commandes et observent les changements synchronisés. Les changements de propriétés peuvent être transmis en delta. Les Rooms possèdent leur cycle de vie et une boucle à pas fixe pour les simulations prédictives. Nakama documente un mode autoritaire dans lequel le serveur valide les échanges et diffuse les modifications selon un tick.

**À reprendre :** séparation commande/état, validation au point d'autorité, messages typés, synchronisation des changements, tick serveur fixe si mode en ligne.
**Décision projet :** Ganja Dynasty est actuellement solo/local. Il n'y a pas de serveur de simulation distant à ce stade. Le noyau métier local sera autoritaire et exposera une interface `CommandGateway` ; Colyseus ou Nakama ne seront évalués qu'en cas de fonctionnalité en ligne réelle. Aucun service cloud n'est requis pour le gameplay solo.

Sources : [Colyseus state synchronization](https://docs.colyseus.io/state), [Colyseus rooms](https://docs.colyseus.io/room), [Nakama authoritative multiplayer](https://heroiclabs.com/docs/nakama/concepts/multiplayer/authoritative/).

### PlayFab Economy — identité de stacks et transactions

Les documents PlayFab distinguent catalogue, inventaires/collections et stacks. Des stacks distincts du même produit peuvent porter des propriétés différentes. Les opérations d'inventaire peuvent être regroupées, annulées en bloc en cas d'échec et protégées contre les répétitions avec un identifiant d'idempotence.

**À reprendre :** séparer ItemDefinition et ItemInstance/Stack, préserver les lots/propriétés, transférer plutôt que recréer, opérations atomiques, historiques et clés idempotentes.
**Limite :** PlayFab est un service d'économie backend ; ce n'est pas le moteur à adopter pour notre simulation locale. Ses patterns sont des références de conception.

Sources : [Items and Inventory](https://learn.microsoft.com/en-us/gaming/playfab/economy-monetization/economy-v2/inventory/items-and-inventory-overview), [Inventory APIs](https://learn.microsoft.com/en-us/gaming/playfab/economy-monetization/economy-v2/inventory/), [Stacks](https://learn.microsoft.com/en-us/gaming/playfab/economy-monetization/economy-v2/inventory/stacks).

### Recast/Detour et recast-navigation-js

Recast construit un navmesh ; Detour effectue les requêtes de navigation runtime ; TileCache permet le streaming/recalcul de tuiles ; DetourCrowd apporte mouvement de foule et évitement. `recast-navigation-js` expose un port WebAssembly de Recast/Detour avec génération, requêtes et simulation de foule.

**À reprendre :** navmesh par tuiles/cellules, requêtes de chemin, crowd séparée du rendu, outils de debug.
**Décision projet :** conserver A* local et graphe routier comme autorités et fallback tant que le navmesh n'a pas passé une scène de référence avec piétons, chariots, portes, chantiers, obstacles dynamiques et transitions de région.

Sources : [Recast Navigation](https://github.com/recastnavigation/recastnavigation), [Recast integration](https://github.com/recastnavigation/recastnavigation/blob/main/Docs/_2_BuildingAndIntegrating.md), [recast-navigation-js](https://docs.recast-navigation-js.isaacmason.com/).

### Rapier — physique à pas fixe et contrôleurs

Rapier fournit corps rigides, colliders, joints, contrôleur de personnage et contrôleur de véhicule à roues raycastées. Sa documentation recommande un pas de simulation fixe et décrit les compromis entre précision et performance.

**À reprendre :** pas fixe, séparation rigid-body/collider, contrôleur véhicule adapté au gameplay, collisions et CCD pour les cas nécessaires.
**Décision projet :** conserver Rapier déjà présent ; ne pas réimplémenter la physique dans PlayCanvas ni faire de chaque marchandise un rigid-body actif. Seuls les objets mobiles proches ont une physique détaillée ; objets stockés et piles sont ancrés à leur conteneur.

Sources : [Rapier rigid bodies](https://rapier.rs/docs/user_guides/javascript/rigid_bodies/), [Rapier controllers](https://rapier.rs/docs/user_guides/javascript/character_controller/), [Rapier integration parameters](https://rapier.rs/docs/user_guides/javascript/integration_parameters/).

### IndexedDB — persistance navigateur

IndexedDB est une base structurée asynchrone disponible dans le navigateur, utilisable hors ligne, avec des transactions. Elle est mieux adaptée que Web Storage au volume de données structuré d'un monde persistant.

**À reprendre :** snapshots versionnés, journal de mutations, transactions atomiques et index par région/entité.
**Décision projet :** `localStorage` reste un mécanisme historique de sauvegarde v14 et un stockage approprié pour de petits réglages ; la future persistance détaillée du monde doit migrer vers IndexedDB avec sauvegarde de secours/export. Ne pas changer le format en bloc avant un plan de migration testé.

Sources : [MDN IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API), [Using IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB).

### Simulation déterministe — Factorio

La documentation de Factorio explique son lockstep déterministe : les clients exécutent la même simulation et les commandes/entrées sont propagées ; une divergence de calcul provoque un désync. Cela souligne la valeur des transitions reproductibles et du diagnostic par tick.

**À reprendre :** simulation à temps fixe, commandes ordonnées, graine explicite, traces de tick et tests de replay.
**À ne pas reprendre automatiquement :** le lockstep réseau complet n'est pas requis pour un jeu solo navigateur.

Source : [Factorio multiplayer and lockstep overview](https://wiki.factorio.com/Multiplayer).

## 3. Ce que l'audit du dépôt montre

État observé à `a75fc09` (`0.12.3-preview.15`) :

| Domaine | État observé | Limite principale |
|---|---|---|
| UI/commandes | Zustand `src/core/store.ts` | Le store mélange état, règles et actions spécifiques. |
| Inventaire joueur | `src/systems/inventory/inventory.ts` | `id + count`, sans identité d'instance ni emplacement physique. |
| Stocks locaux | `src/simulation/materialLedger.ts` | Matériau/quantité par dépôt ; pas une identité d'objet universelle. |
| Lots | `src/simulation/materialLots.ts` | Prototype isolé, non raccordé à toutes recettes/sauvegardes. |
| Économie | `src/simulation/economy.ts`, `villages.ts` | Coexistence d'agrégats historiques et du ledger partiel. |
| Interactions | `src/world/*`, `store.ts` | Actions souvent spécialisées par objet/scénario, pas encore un registre générique. |
| PNJ | routines, workforce, travel | Bons fondements, mais transport d'outils/objets, capacité portée et liens d'items pas généralisés. |
| Sauvegarde | `src/systems/save/saveGame.ts` | `SAVE_VERSION=14`, localStorage, migrations existantes. |
| Renderer | Three/R3F par défaut ; PlayCanvas lab | La simulation métier doit rester moteur-indépendante. |
| Serveur distant | absent | Le jeu fonctionne en solo/local ; ne pas inventer un backend hébergé. |

## 4. Architecture recommandée pour Ganja Dynasty

Adopter un **monolithe modulaire côté client** pour le jeu solo : un noyau de simulation indépendant du navigateur graphique, organisé par domaines, avec commandes validées, transactions et projections. Le même noyau doit pouvoir être exécuté plus tard côté serveur si un mode partagé est réellement conçu.

```text
INPUT / UI / RAYCAST
        │ intents / commands typés
        ▼
COMMAND GATEWAY ── validation acteur, portée, accès, préconditions
        ▼
DOMAIN SERVICES ── objets, conteneurs, jobs, production, contrats, quêtes
        ▼
TRANSACTION / EVENT JOURNAL ── atomique, idempotent, traçable
        ▼
AUTHORITATIVE WORLD STATE
        ├── simulation & planning PNJ
        ├── économie / lots / propriété
        ├── spatial / navigation / physique
        └── quête / relation / événement
        ▼
PROJECTIONS (lecture seule)
        ├── Three/R3F ou PlayCanvas
        ├── HUD / inventaire / tableaux
        ├── audio / feedback / diagnostics
        └── sauvegarde / export / futur réseau
```

Le renderer ne crée jamais une ressource, ne décide jamais qu'un PNJ travaille et ne déplace jamais un cargo de manière autoritaire. Zustand peut rester le magasin des projections UI et des sélections, mais les mutations métier passent progressivement par les commandes du noyau.

## 5. Règle de physicalité

Chaque chose manipulable possède une identité runtime stable et un unique état de possession/emplacement. Les ressources très nombreuses sont représentées par des stacks/ lots homogènes plutôt que par une entité coûteuse par graine, poussière ou grain. Un objet unique (outil, pièce, équipement, artefact) conserve son identité, état, durabilité et historique individuel.

Un stack de fibres visible sur une charrette, dans un hangar ou dans le buffer d'un atelier est **le même stack** référencé par la simulation, avec quantité, lot, propriétaire, destination et état. Le mesh est sa projection. Le HUD interroge le conteneur du joueur et ne crée pas un deuxième stock.

## 6. Principes non négociables

- Une autorité par ressource/donnée ; aucun stock dupliqué entre agrégat et ledger.
- Les commandes expriment une intention ; le domaine décide si elle est permise.
- Toute opération multi-ressources est atomique ou échoue sans effet partiel.
- Les identifiants de commande rendent les retries idempotents.
- Les événements de domaine sont append-only ; les projections peuvent être reconstruites.
- L'économie est déterministe, seedée et testable hors renderer.
- Les objets portés ont poids/volume/capacité ; les travailleurs utilisent des outils réels.
- Les transports ont un cargo ID et déplacent une quantité depuis une source ; réception et paiement sont distincts.
- Le LOD simplifie le calcul, pas la conservation de matière, l'identité, les échéances ou les résultats.
- Pas d'ECS ou de backend cloud ajouté sans benchmark/besoin mesurable.
- Les anciennes sauvegardes sont migrées sans créer d'objets ou provenance inventés.

## 7. Ordre de migration

Voir `../architecture/authoritative-gameplay-backend.md`, `../architecture/physical-items-and-interactions.md` et `../architecture/world-automation-and-job-runtime.md`. La première tranche doit porter un objet existant et visible de bout en bout (ramassage → sac/conteneur → poste de réparation → consommation/installation → quête), sauvegardes incluses. Aucun big-bang rewrite.
