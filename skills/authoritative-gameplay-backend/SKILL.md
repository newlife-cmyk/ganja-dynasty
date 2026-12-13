---
name: authoritative-gameplay-backend
description: "À utiliser pour l'architecture métier, les commandes, les transactions, la simulation déterministe, les événements, les sauvegardes et les frontières UI/renderer de Ganja Dynasty."
metadata:
  project: ganja-dynasty
  skill_version: "1.1"
---

# Authoritative Gameplay Backend

## Quand charger ce skill

Toute modification touchant au state global, au store, à l'horloge, à l'économie, aux métiers, aux quêtes, aux commandes, à la persistance, au réseau futur ou à l'intégration de plusieurs systèmes. Le charger en priorité pour les changements cross-domain.

## Documents normatifs

- `../../docs/research/game-backend-systems-review-2026-12.md`
- `../../docs/architecture/authoritative-gameplay-backend.md`
- `../../docs/architecture/physical-items-and-interactions.md`
- `../../docs/architecture/world-automation-and-job-runtime.md`
- `../../MEMORY.md`, `../../NEXT_TASK.md`, `../../AGENTS.md`

- `../../docs/architecture/content-catalog-and-recipe-contracts.md`

## Architecture cible

Ganja Dynasty est aujourd'hui un jeu solo navigateur. Son backend de gameplay est un noyau métier local autoritaire, pas un service serveur distant. Il doit rester testable sans React, Three, R3F, PlayCanvas ou WebGL. Préserver les systèmes purs déjà présents et migrer les actions progressivement.

Le flux obligatoire est :

`UI/input/raycast/PNJ → commande typée → validation → transaction atomique → événement métier → projections UI/rendu/audio/quête/persistance`.

Zustand peut transporter les projections et sélections UI ; il ne doit pas devenir le propriétaire des règles, ni permettre qu'une action React crédite arbitrairement un item, une monnaie ou une production.

## Première brique de code disponible

`src/simulation/physicalWorldCore.ts` et `physicalWorldCommands.ts` fournissent commandes et invariants purs. La verticale capsule/ferraille → sac → établi → kit → relais est reliée au store et au save v14 via `physicalWorld.schemaVersion=1`; utiliser `docs/architecture/basse-rive-physical-repair-slice.md` comme état observé. Ce n'est pas encore un gateway universel : les autres ressources, PNJ, ateliers historiques et transactions de marché restent progressivement migrés.

## Commandes

Toute action métier est une commande explicite avec identifiant idempotent, acteur, cible, payload, tick et version attendue lorsque nécessaire. Exemples : ramasser, déplacer, équiper, utiliser sur une cible, réserver, affecter un job, démarrer une production, charger, livrer, acheter, vendre, signer, réparer.

Le validateur vérifie autorité, distance, ligne de vue, droits, état, outil, capacité, horaires, route, stock libre, réservations et version. Une commande rejetée ne laisse aucun effet partiel et retourne une cause déterministe.

## Transactions et journal

- Préparer toutes les mutations puis les commettre ensemble.
- Les opérations multi-conteneurs/acteurs sont atomiques ou annulées intégralement.
- Une réservation ne vaut ni consommation, ni transfert, ni livraison.
- Toute commande ayant un effet rejouable porte un `commandId` ; un retry retourne le reçu antérieur.
- Les événements de domaine sont append-only ; les projections sont dérivables et reconstructibles.
- Le journal relie `commandId`, `eventId`, `worldTick`, acteur, entités et cause.
- Matière, masse, monnaie, propriété et capacités sont auditées après chaque chaîne critique.

## Temps et déterminisme

- Render loop libre ; simulation indépendante du framerate.
- Physique Rapier à pas fixe pour les éléments proches qui en ont réellement besoin.
- Les systèmes de gameplay ont des cadences propres et explicites ; ne pas faire tourner l'économie ou tous les PNJ à chaque frame.
- Ordre de commande stable, graine explicite, tick monotone, événements auditables.
- Tester le replay à graine et entrées identiques.
- Le niveau de simulation change la fréquence et le détail, pas les identifiants, inventaires, commandes, quantités, échéances ou résultats.

## Autorité et frontières

- Un domaine possède chaque donnée une seule fois.
- Le renderer lit des snapshots ; il n'invente aucune ressource, commande, position métier ou résultat.
- Les composants UI émettent des commandes ; ils n'écrivent pas directement dans les agrégats.
- La physique ne possède pas l'économie ; une collision peut déclencher un événement de dommage validé, pas détruire arbitrairement une quantité.
- Le réseau n'est pas obligatoire en mode solo. Garder un `CommandGateway` remplaçable pour un futur serveur autoritaire, sans installer Colyseus/Nakama prématurément.

## Persistance

L'état sauvegardé contient les IDs, propriétaires, conteneurs, tâches, réservations, commandes idempotentes, lots, cargos et versions nécessaires pour reprendre. `SAVE_VERSION=14` reste le format courant jusqu'à une tâche de migration dédiée. Le passage futur vers IndexedDB exige export/backup, migration v14, fixtures, récupération et tests multi-navigateurs.

## Procédure

1. Vérifier branche, commit et arbre de travail.
2. Lire l'architecture courante et les tests liés ; ne pas supposer que la cible est déjà codée.
3. Identifier une seule source de vérité pour chaque donnée.
4. Concevoir commande, préconditions, transaction, événements, persistance et projections.
5. Ajouter des tests de réussite, échec, double commande, sauvegarde et replay.
6. Intégrer d'abord une verticale complète, pas un bus générique vide ni une réécriture globale.
7. Mesurer CPU/allocations et prouver le gain avant un ECS externe ou un Worker.

## Tests bloquants

- renderer arrêté/remplacé sans effet métier ;
- action double-cliquée/rejouée sans double mutation ;
- transaction échouée sans état intermédiaire ;
- replay identique avec la même seed/commandes ;
- sauvegarde pendant une tâche et reprise sans duplication ;
- niveaux de simulation différents avec résultats métier conservés ;
- aucune donnée métier créée directement dans `requestAnimationFrame` ou React `onClick`.

## Matrice universelle des items et automatisations

Consulter obligatoirement [`world-item-automation-matrix.md`](../../docs/architecture/world-item-automation-matrix.md) et appliquer le contrat backend et items physiques pour tout flux qui traverse ce domaine. Toute représentation ou action liée au monde se raccorde à un item/container/job ID réel ; les effets métier passent par commande validée, transaction et événement, jamais par animation seule.


## Commits automatiques de work orders

Une machine peut valider un ordre arrivé à échéance via un acteur d'automation identifié et autorisé (`automation:<workstationId>`). Le commit appelle la même commande `complete-recipe` que l'action manuelle : aucune voie parallèle de consommation/création. L'acteur système doit être déclaré dans l'état sauvegardable et autorisé explicitement dans le contexte spatial ; il ne doit jamais être créé depuis le renderer. Les ordres dont la machine manque restent non terminés avec diagnostic.


## Dispatch et capacités logistiques

Le dispatch multi-workers est un planificateur pur qui soumet chaque affectation à la commande autoritaire `assign-haul-job`. Les capacités de destination réservées par les transports doivent être incluses dans les validations de toutes les autres commandes entrantes, exactement comme les sorties réservées des work orders. Voir [`physical-hauling-scheduler.md`](../../docs/architecture/physical-hauling-scheduler.md) et le skill `autonomous-physical-logistics`.
