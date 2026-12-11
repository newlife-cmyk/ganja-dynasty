# NEXT TASK — généraliser les items physiques et l'automatisation

## État de la première verticale

La boucle `capsule de Serre 7 / ferraille de Basse-Rive → sac BUD → établi → kit → socket du relais` est maintenant raccordée au store, aux projections du monde et à l'extension de sauvegarde `physicalWorld.schemaVersion=1`.

Preuves disponibles :
- `npm run check:physical-world-core` — 50 assertions.
- `npm run check:physical-world-commands` — 142 assertions.
- `npm run check:basse-rive-physical-loop` — 62 assertions headless ; le contrôleur de station finit automatiquement le work order sans présence de BUD et le test couvre le save/reload en cours d'ordre.
- `npm run check:simulation-types` — TypeScript strict sur la simulation.
- `store.ts` / `saveGame.ts` compilés strictement avec un stub local de type Zustand.
- Tests Vitest store/progression/save ajoutés, mais non exécutés faute de dépendances installées.

Détails exacts : [`docs/architecture/basse-rive-physical-repair-slice.md`](docs/architecture/basse-rive-physical-repair-slice.md).

## Priorité 0 — stabiliser l'intégration BUD en navigateur

1. Restaurer une installation Node reproductible et produire le build Vite/Netlify.
2. Exécuter les tests Vitest de sauvegarde, store, progression, renderer, interaction et géométrie.
3. Parcourir en navigateur Serre 7 → sortie → Basse-Rive : capsule, semis, ferraille, établi, attente de deux ticks, kit sur plateau, prise du kit, pose sur le relais.
4. Sauvegarder/recharger à chaque phase : item au sol, sac, buffer entrée, ordre en cours, buffer sortie, kit porté, kit installé. L'ordre de réparation doit se terminer automatiquement à son échéance même si BUD quitte le secteur.
5. Tester inventaire plein, cible hors de portée, ligne de vue bloquée, double E, changement de zone pendant un ordre, snapshot corrompu et récupération backup.

## Priorité 1 — catalogue unifié et Command Gateway

- Compléter `ItemDefinition` : modèle/LOD, icon, affordances, catégories, règles d'empilement/split/merge, tags d'usage, restrictions, coût/masse/volume, propriétés de lot et compatibilité.
- Construire un catalogue statique versionné, validé au build : aucune recette orpheline, aucun item sans définition, aucune sortie sans buffer, aucun interactable sans actions déclarées.
- Exposer un gateway commun pour pickup/drop/equip/use/consume/transfer/reserve/craft/install/repair/buy/sell/load/unload/deliver.
- Enlever progressivement les actions spécifiques du store : le store orchestre les agrégats et expose les projections ; le domaine valide et commit.
- Tout item migré a un seul conteneur/transform et une seule autorité de quantité. HUD et marché ne créent pas de miroir.

## Priorité 2 — migration du premier flux industriel de chanvre

`crop entity → récolte → panier → worker → chariot → aire de séchage → lot de tige → teilleuse → fibre/chènevotte/poussière → buffers → papier/textile/compost → stocks vendables`.

- Garder provenance, qualité, humidité, poids, volume, propriété et bilan matière.
- Les machines possèdent ports d'entrée/sortie, capacité, état, outil/énergie et condition.
- Les workers réservent, prélèvent le même ID/lot, suivent une route valide, portent la charge et déposent ; aucun transfert au démarrage de l'animation.
- Les outputs et coproduits possèdent de vrais buffers et peuvent bloquer une chaîne si non évacués.
- Migrer les lecteurs historiques vers des projections calculées depuis le ledger/instances, une filière à la fois.

## Priorité 3 — workforce physique et logistique

- Relier `workOrders` aux ordres villageois existants par adaptateur de job ; une seule source de vérité pour la progression d'une tâche donnée.
- Priorités bâtiment/worker/village, whitelist recette, rayon de stockage, outils, fatigue, horaire, coût de préemption, hystérésis et diagnostics.
- Transporteurs, paniers, sacs et chariots sont conteneurs physiques ; capacité, accès, route et livraison sont validés.
- Save/reload à chaque état : proposed, reserved, assigned, collecting, carrying, operating, output_ready, hauling_out, complete/blocked/cancelled.

## Priorité 4 — marchés et commerce mondial

`contrat → réservation du stock → emballage → chargement cargo → départ route → transit → réception/inspection → transfert de propriété → règlement`.

Aucun achat/vente/export ne crédite un compteur abstrait sans lots, provenance, capacité, cargo, preuve de réception et journal monétaire équilibré. Conserver les agrégats actuels tant que les consommations correspondantes n'ont pas été migrées.

## Garde-fous permanents

- `SAVE_VERSION=14` reste actif pendant cette tranche additive. Le snapshot physique possède son propre `schemaVersion`; toute rupture nécessite un ADR et des fixtures de sauvegarde.
- La simulation métier reste déterministe et découplée du render loop.
- Three/R3F/Rapier reste production ; PlayCanvas est laboratoire candidat.
- Aucun serveur cloud/ECS/worker thread n'est ajouté avant besoin et benchmark.
- Pas de prétention « tous les items sont physiques » avant migration de l'ensemble des filières et tests runtime.
- Toute livraison distingue : implémenté, test headless, testé navigateur, non vérifié.
