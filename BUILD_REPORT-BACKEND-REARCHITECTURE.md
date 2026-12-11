# Rapport — recherche et refonte du backend gameplay de Ganja Dynasty

**Socle conservé :** `0.12.3-preview.15`
**Branche :** `feature/playcanvas-engine-migration-preview14`
**Portée :** recherche backend, architecture/skills, matrice des automatisations et premier noyau physique TypeScript headless.

## Résumé

L'audit identifie un écart entre les systèmes déjà présents et l'objectif d'un monde où chaque objet est identifié, localisé, manipulable, transporté, transformé et consommé. La base conserve des stocks agrégés, un ledger partiel, des lots partiellement raccordés, des routines/job et des actions monde spécifiques. Cette livraison définit les contrats cibles et ajoute deux modules TypeScript purs testés. Elle ne prétend pas avoir déjà remplacé le runtime historique ou achevé la verticale jouable.

## Recherche utilisée

- **Unreal Mass Entity / Mass Gameplay** : composants/fragments de données, archétypes/chunks, processeurs sans état, représentation multi-échelle et simulation LOD.
- **Colyseus / Nakama** : commandes client, état autoritaire, tick, synchronisation des changements et séparation du serveur multijoueur.
- **PlayFab Economy** : catalogue, stacks, propriété des items, transferts et opérations d'économie transactionnelles.
- **Recast / Detour** : navmesh, tuiles, path query et crowd.
- **Rapier** : corps rigides, colliders, contrôleurs et pas fixe.
- **IndexedDB** : transactions locales asynchrones/offline et stockage navigateur structuré.
- **Factorio** : ordre stable des commandes, déterminisme et replay/diagnostic par tick.

Les liens officiels et les leçons tirées sont référencés dans `docs/research/game-backend-systems-review-2026-12.md`.

## Décisions d'architecture

- Jeu solo : monolithe modulaire TypeScript autoritaire côté navigateur ; pas de serveur distant ajouté avant une vraie exigence online.
- Une commande validée est l'unique mutation : acteur/cible, portée, visibilité spatiale, droits, capacité, outils, préconditions, version et clé idempotente.
- Transaction atomique → reçu → événement métier ; UI, HUD, renderer, audio et quêtes observent des projections.
- Les items uniques gardent leur identité ; les matières en vrac sont des stacks/lots identifiés, localisés et traçables. Un stack peut être une seule projection visuelle instanciée, pas un mesh par unité.
- PNJ, machines, stockage, charrettes et marchés doivent déplacer les mêmes IDs et quantités ; les animations ne créent ni item ni stock.
- Simulation multi-échelle : zone proche détaillée, village intermédiaire, régions lointaines à cadence faible, sans modifier les résultats économiques.
- IndexedDB et adaptateur serveur restent des évolutions futures. `SAVE_VERSION=14` n'est pas changé.

## Audit courant

Voir `PROJECT_AUDIT.md` et `docs/architecture/current-system-map.md`. Principaux faits : inventaire BUD `id + count`; ledger par matériaux/emplacements et partiellement branché; module de lots isolé; store Zustand qui mêle projections et actions; quelques interactions hardcodées; aucune autorité réseau distante.

## Modules exécutables ajoutés

### `src/simulation/physicalWorldCore.ts`

Transfert complet/partiel d'items vers un conteneur, capacité masse/volume/slots, filtres, propriétaire, accès, portée/visibilité injectée, version attendue, reçu idempotent, event et invariants. Un transfert complet conserve l'ID ; un transfert partiel crée un ID enfant déterministe avec parent et provenance.

`npm run check:physical-world-core` : **50 assertions**.

### `src/simulation/physicalWorldCommands.ts`

Commandes typées isolées :
- dépôt au sol avec placement, portée et ligne de vue ;
- consommation avec motif et transition terminale ;
- installation du même ID dans un socket réel ;
- réservation et libération avec contrôle d'autorisation ;
- `start-work-order` : réservation atomique des intrants et outils individuels, et de la capacité de sortie ;
- `cancel-work-order` : annulation par le propriétaire ou un responsable autorisé, libération des réservations sans détruire les matières ;
- `complete-recipe` : buffers distincts, intrants physiques, outils/durabilité, provenance, sorties/capacité et bilan matière.

Le work order a un ID stable, un statut, un acteur, un poste, une recette, un nombre de lots, une échéance gameplay et les références aux réservations. L'échéance est `durationTicks × batchCount`, jamais liée aux frames. Un item réservé par un ordre actif ne peut pas être déplacé, déposé ou consommé par une commande générique ; un buffer de sortie ne peut pas voir sa capacité promise volée par un transfert manuel. La complétion relâche les réservations et convertit les intrants en sorties physiques de manière atomique. Les outils sont des instances uniques non-stackables pour que la durabilité s'applique à la bonne instance. Le callback `canCommitWorkOrder` demeure une validation métier additionnelle facultative ; l'échéance et le statut du work order sont déjà validés dans le noyau.

`npm run check:physical-world-commands` : **142 assertions**. Ce check est inclus dans `npm run check:all`.

## Première verticale complète exigée

Ferraille de Basse-Rive → interaction pickup → sac ContainerEntity → réservation → poste/atelier → kit physique → transfert au relais → installation → événement quête/reçu. Tests de double clic/retry, portée, accès, capacité, réservation concurrente, conservation, save/reload, état visuel et renderer off.

## Validations exécutées

- `npm run check:physical-world-core` : **50 assertions**.
- `npm run check:physical-world-commands` : **142 assertions**.
- `npm run check:simulation-types` : TypeScript strict ciblé sur `src/simulation/*.ts` et `houseGeometry.ts`, passé.
- `npm run check:skills` : **28 skills** valides.
- `npm run check:docs` : **218 liens locaux sur 116 fichiers Markdown**, zéro lien cassé.
- Régressions vérifiées sur cette branche de travail : réparation 15 861 ; routage 296 ; géométrie route 900 ; trajets résidents 754 (40/40 routables) ; emploi 110 ; workforce 78 ; ateliers 47 ; production alimentaire 15 jours / 1 665 repas / zéro pénurie ; expéditions 22 ; marché 13 ; sélection du ledger atelier 52 ; filière textile 39 ; exports régionaux 56 ; contrat version 5/5 ; PlayCanvas preview 42/42.
- `git diff --check` : propre après normalisation.

## Limites / non exécuté

- Ces modules restent isolés : pas de raccordement au store, inventaire BUD, HUD, renderer, PNJ, ateliers legacy, ledger, marchés ou sauvegarde.
- Ils ne sont pas un `CommandGateway` universel et ne constituent pas encore la verticale complète ferraille → kit → relais.
- `SAVE_VERSION=14` et `GAME_VERSION=0.12.3-preview.15` restent inchangés.
- L'audit économique annuel précédent a atteint J180/365 avant dépassement du délai ; il est **incomplet**.
- Vitest complet, build Vite, build Netlify, test navigateur, benchmark renderer et vérification visuelle n'ont pas été exécutés faute d'installation complète des dépendances/outils locaux dans cet environnement.
- Aucun backend réseau, multijoueur, IndexedDB, ECS externe ou nouvelle migration du renderer n'est revendiqué.
