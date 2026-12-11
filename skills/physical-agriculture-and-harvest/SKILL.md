---
name: physical-agriculture-and-harvest
description: "Obligatoire pour toute culture, semence, parcelle, croissance, maturité, récolte, qualité agricole et projection visuelle des cultures physiques de Ganja Dynasty."
metadata:
  project: ganja-dynasty
  skill_version: "1.0"
---

# Physical Agriculture and Harvest

## Documents normatifs

- `../../docs/architecture/physical-agriculture.md`
- `../../docs/architecture/physical-items-and-interactions.md`
- `../../docs/architecture/world-item-automation-matrix.md`
- `../../docs/architecture/authoritative-gameplay-backend.md`
- `../../docs/architecture/hemp-industrial-value-chain.md`
- `../../src/simulation/materialLedger.ts`
- `../../src/simulation/materialLots.ts`
- `../../MEMORY.md`, `../../NEXT_TASK.md`

## Contrat de domaine

- Une parcelle est une entité persistée avec ID, zone, position, point d'interaction, qualité du sol, humidité, occupation et version.
- Une plante cultivée est une `PhysicalCropEntity` persistée, distincte du simple mesh. Elle conserve parcelle, cultivar, semence consommée, planteur, tick de plantation, progression, stress, stade, qualité et rendement.
- La semence doit être un `ItemEntity` physique. Planter consomme une unité dans une commande atomique et ajoute le crop entity dans le même résultat transactionnel.
- La croissance utilise `worldTick`, jamais le nombre de frames. Les transitions de stade créent des événements métier persistants.
- Une récolte valide la maturité, la portée, la ligne de vue et l'emplacement ; elle crée deux stacks physiques distincts au sol : tiges fraîches (`tige_chanvre_fraiche`) et graines brutes (`graine_chanvre_brute`), chacun avec quantité, qualité, humidité, lot ID et provenance crop/plot/seed/cultivar. La plante persiste les IDs `harvestedItemId` et `harvestedSeedItemId`.
- Ramasser la récolte utilise le transfert d'item existant. L'ID du lot ne change pas ; seule sa localisation change.
- La sécheresse peut interrompre la croissance et faire dépérir la culture. Une plante dépérie ne crée aucun rendement.
- Le renderer projette parcelles, plantes, sacs de semences et bottes depuis les IDs métier. Le renderer ne plante, ne fait pas croître et ne récolte rien.

## Source de vérité et migration

`PhysicalWorldState.agriculture` porte les parcelles/crops du pilote. `semence_chanvre_fibre` est un paquet de semences sélectionnées pour cette verticale et est volontairement distinct de la matière legacy `chanvre_graine`. Les graines récoltées brutes et les graines nettoyées sont des ItemEntity séparés. `graine_chanvre_nettoyee` peut être replantée uniquement si sa provenance contient `cultivar:<cultivarId>` et si elle est dans un conteneur accessible. Ne jamais présenter le paquet de départ, la récolte brute et les stocks agrégés comme un même stock. Le paquet de départ est un item de quête authored (`quest-supply`), et son ID source reste référencé dans le state agricole pour empêcher tout respawn silencieux.

Les tiges récoltées sont `tige_chanvre_fraiche`, un matériau physique neuf distinct de l'agrégat legacy `tige_chanvre`. Toute migration aval vers le ledger ou les recettes historiques doit définir une frontière transactionnelle et migrer les consommateurs dans la même tranche. Ne pas recréer fibre, poussière ou chènevotte : leurs verticales existantes et leur source de vérité doivent être auditées avant connexion.

## Tests bloquants

- semence pickup → backpack → plantation → consommation d'exactement une unité ;
- retry de commande de plantation sans deuxième crop ;
- crop reste immature avant l'échéance et mûrit par tick logique ;
- humidité insuffisante bloque la croissance et la sécheresse prolongée fait dépérir la plante ;
- récolte prématurée rejetée sans mutation ;
- récolte mature crée deux lots physiques au sol, tige + graines, avec qualité/humidité/lot/provenance ;
- graine brute → transport → nettoyage/séchage → graine nettoyée et menue paille ;
- semence propre gardée en réserve et replantée sans recréer un item ;
- pickup conserve ID, quantité et lot ;
- save JSON / migration v14 / reload conserve crop et item ;
- item source absent dans un snapshot déjà migré doit être signalé comme corruption, jamais recréé ;
- représentation 3D identifiée par `entityId`, sans inventaire ou croissance locale.

## Portée réellement livrée

Le pilote Basse-Rive couvre le paquet de départ, une parcelle interactive, croissance tick-based, stress hydrique, récolte duale tiges/graines et pickup BUD. La branche graines est raccordée à six machines physiques (nettoyage, décorticage, huile, beurre, farine protéinée et farine de coques) avec transports Mireille, coproduits, réserve de semence, qualité/provenance et bilans. Les autres parcelles/cultivars, saisons/météo, irrigation/compost, récolte PNJ, séchage/teillage des tiges, marchés, cuisines et commerce global restent à développer.


## Compost et matière organique — preview.21

`PhysicalCropPlot.organicMatterPercent` est une donnée persistée optionnelle pour compatibilité puis ajoutée par migration additive à 24% sur les anciens plots. `applyPhysicalCompostToPlot` exige un vrai `compost_amendement_physique`, une source `ContainerEntity`, un acteur à portée et une commande idempotente. L'item est consommé ; `soilQuality` et la matière organique augmentent, un crop en croissance reçoit le bonus de qualité/rendement, et `CompostApplied` trace la parcelle et l'item consommé. Mature/fanée doivent être récoltées/retirées avant application; une parcelle ayant déjà été récoltée peut recevoir du compost avant le cycle suivant.
