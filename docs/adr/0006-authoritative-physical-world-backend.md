# ADR 0006 — Backend métier autoritaire et objets physiques universels

- **Statut :** accepté pour migration progressive, non encore implémenté dans son intégralité.
- **Base auditée :** `0.12.3-preview.15`, commit parent `a75fc09`.
- **Date :** 11 décembre 2026.
- **Portée :** simulation solo, inventaire/items, interactions, production, PNJ, transport, économie, quêtes et sauvegardes.

## Contexte

Le jeu possède des systèmes fonctionnels d'économie, de workforce, de marchés, de routes et un ledger physique partiel. Cependant, le sac de BUD utilise encore `id + count`, certaines actions de monde appellent des mutations spécifiques dans Zustand, les stocks physiques coexistent avec des agrégats historiques et `materialLots.ts` n'est pas encore la source de vérité de toutes les filières. La sauvegarde reste `SAVE_VERSION=14` dans localStorage. Il n'existe pas de serveur de simulation distant ni de backend multijoueur.

L'objectif demandé est une continuité réelle : une récolte, un outil, une pièce, un lot, une caisse, un chariot, une machine, un étal et une vente doivent appartenir au même monde métier et être reliés par identifiants et transactions.

## Décision

Construire un **monolithe modulaire côté client, déterministe et autoritaire en mode solo**, indépendant du renderer et testable headless. Une interface `CommandGateway` sera le seul point d'entrée de mutation. Le domaine prépare et valide les opérations, les exécute atomiquement, produit un reçu idempotent et émet des événements métier. React/Zustand, Three/R3F et PlayCanvas consomment des projections en lecture seule.

Chaque item est une instance unique ou une pile/lot identifiée. Chaque conteneur a une identité et une capacité. Le même ID circule du monde au sac, d'un travailleur à un chariot, d'une machine au buffer de sortie et à l'acheteur. Un item n'est jamais recréé silencieusement à chaque frontière.

## Alternatives rejetées

- **Big-bang rewrite ECS/cloud :** rejeté car le code existant et ses sauvegardes seraient mis en risque sans bénéfice mesuré. Un ECS JS pourra être benchmarké si le profil CPU le justifie.
- **Serveur Colyseus/Nakama immédiat :** rejeté, car le jeu est actuellement solo/local. Le protocole de commande est conçu pour devenir compatible serveur, mais aucune connexion distante n'est requise pour le gameplay.
- **Un mesh/rigid-body par unité de ressource :** rejeté pour des raisons de mémoire et de draw calls. Les piles/lot ont une seule entité métier et une représentation visuelle adaptée (pile, sac, caisse, instancing).
- **Ledger physique et stocks agrégés simultanément autoritaires :** rejeté. Une verticale migrée doit choisir une seule source de vérité et migrer ses lecteurs/consommateurs avant bascule.

## Principes obligatoires

1. Une seule autorité par donnée et par item.
2. Toutes les mutations passent par commandes typées, préconditions, transactions et reçus idempotents.
3. L'identité et la localisation persistent ; la représentation visuelle n'est pas la donnée métier.
4. Temps de simulation fixe/déterministe, distinct du render loop.
5. La simulation lointaine réduit fréquence et détail visuel, jamais les résultats, stocks, IDs, propriété ou échéances.
6. La sauvegarde migre de façon additive avec export/backup, jamais par remplacement destructif.
7. L'architecture locale reste compatible avec un adaptateur serveur ultérieur, sans dépendance réseau obligatoire.

## Persistance

Conserver `SAVE_VERSION=14` pendant la phase de conception et les premières verticales. Avant la généralisation des ItemEntity et ContainerEntity, produire un schéma cible, migrateur v14, fixture de sauvegarde réelle, sauvegarde de secours, reprise après crash et validation anti-duplication. IndexedDB est la cible proposée pour l'état structuré volumineux ; ce n'est pas encore le stockage actif.

## Première verticale obligatoire

`ferraille au sol → ramassage par BUD → sac réel → réservation → établi/atelier → kit de réparation → transfert au relais → installation/consommation → événement de quête et récompense`.

Cette verticale doit prouver l'ID unique, la portée, le collider, la capacité, la transaction atomique, l'usage, la représentation, la sauvegarde/reprise et les échecs (inventaire plein, objet déjà pris, cible inaccessible, retry doublé). Un item de quête ne peut pas être accordé par une simple mutation UI.

## Critères d'acceptation avant généralisation

- deux joueurs simulés ou workers ne peuvent pas réserver la même quantité ;
- aucun item ne peut exister dans deux conteneurs/positions ;
- un transfert conserve l'ID ; un split/merge conserve quantités et provenance ;
- un craft consomme ses entrées une fois et place les sorties dans un vrai buffer ;
- une sauvegarde et un reload préservent les mêmes IDs, états et tâches ;
- la désactivation du renderer ne change aucun résultat métier ;
- les tests headless démontrent le bilan matière et les retries idempotents.

## Conséquences

La progression se fera par verticales métiers. L'ancien inventaire et les agrégats restent adaptateurs de compatibilité jusqu'à leur migration. Toute fonctionnalité non raccordée doit être étiquetée `legacy`, `partial` ou `target`, sans annoncer une physicalité complète avant les preuves correspondantes.
