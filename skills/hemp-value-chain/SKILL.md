---
name: hemp-value-chain
description: "À utiliser pour concevoir, auditer ou implémenter les chaînes de valeur du chanvre dans Ganja Dynasty : agronomie, fractions, lots, bilan matière, première transformation, alimentation, textile, construction, coproduits et logistique physique."
---

# Filière de valeur du chanvre

## Avant toute modification

1. Lire `../../NEXT_TASK.md`, `../../PROJECT_AUDIT.md` et `../../ARCHITECTURE.md`.
2. Lire `../../docs/architecture/hemp-industrial-value-chain.md` et `../../docs/architecture/material-lots-and-traceability.md`.
3. Inspecter `src/simulation/workshopProduction.ts`, `materialLedger.ts` et `workshopLedgerBridge.ts` ainsi que leurs tests avant de supposer comment un flux fonctionne.

## Modèle du végétal

Distinguer au minimum semences de replantation, graines brutes, graines nettoyées, cœurs, coques, huile de graines, tourteau, farines, tiges fraîches/sèches, fibres longues/courtes, chènevotte, poussières, feuilles/fleurs et résidus. Chaque fraction a sa propre qualité, humidité, capacité de stockage, durée de conservation, lot et débouchés. Ne pas agréger une fraction si cela efface une propriété utile. L'huile fixe de graines n'est jamais l'huile CBD de la branche florale.

## Bilan matière

Pour toute transformation : entrées = produits + coproduits + pertes déclarées, dans une unité physique compatible. Isoler matière sèche, eau et auxiliaires. Les pertes ont un motif et une quantité. Toute transformation doit référencer ses lots parents et créer un historique consultable.

## Réutiliser avant d'étendre

- Préserver les recettes existantes et leur comportement tant qu'un test ne justifie pas un changement.
- Le ledger actuel est un registre de stocks/emplacements et de réservations; il ne fournit pas encore une généalogie complète des lots.
- L'autorité physique atelier est partielle; contrôler précisément quelles sorties sont réellement ledger-backed.
- Ne pas créer de seconde source de vérité entre ancien stock agrégé et nouveau registre lot.

## Domaines aval

### Graines et alimentation

Appliquer le graphe réel : graines récoltées → séchage/nettoyage → graines nettoyées → réserve de semence → décorticage → cœurs + coques → pressage (huile + tourteau) OU broyage alimentaire (beurre/purée) ; tourteau → farine protéinée ; coques → farine fibreuse ; menue paille et fines vers compost/valorisation. Le beurre est une pâte à tartiner de graines décortiquées, pas du beurre laitier. Les usages huile (assaisonnement, cosmétique/soin, savon, usages techniques) exigent des recettes aval et des consommateurs réels.

Une réserve de semences est un plancher physique ou une quantité exclue par la policy ; elle doit rester un vrai stack localisé et pouvoir retourner au semis. Le planner ne doit traiter que le surplus. Le semis depuis graine propre exige que la provenance conserve le cultivar autorisé.

### Tiges et fibres

Garder distincts : tige fraîche, tige sèche, fibre longue/courte, chènevotte, poussières/fines. Les teillages créent plusieurs coproduits avec bilan matière vérifié. Le textile, la corde, le papier, la construction, la litière et le compost sont des branches différentes ; chaque sortie doit avoir un consommateur ou une règle de rebut.

### Feuilles/fleurs et conformité

Garder matière florale et cannabinoïdes séparés des graines alimentaires et de l'huile de graines. Toute production/vente botanique ou CBD dépend d'une licence, d'une analyse de lot, d'un certificat et du territoire/date d'effet. Les étapes de laboratoire restent abstraites et ne formulent pas de bénéfice médical.

Une chaîne de production doit avoir ses intrants réels, capacité, temps, personnel, énergie, maintenance, sorties, coproduits, pertes et consommateurs.

## Livraison

Ajouter tests de conservation, split/merge, réservations, transfert, sauvegarde, migration, lot parent → lots enfants, qualité héritée, humidité, pertes motivées et réserve de semences. Pour la branche physique courante, exécuter `npm run check:physical-hemp-seed-chain` et `npm run check:physical-agriculture-store`. Lire `../../docs/quality/acceptance-matrix.md`. Un système planifié reste étiqueté CIBLE tant que les contrôles d'intégration et de persistance ne passent pas.

## Traçabilité objet/lot obligatoire

Chaque récolte et produit transformé doit exister comme lot/stack localisé. Une recette réserve des lots parents, documente quantité, masse, qualité, pertes et coproduits, puis crée des lots enfants dans le buffer réel de la machine. Ne pas annoncer une filière complète tant que ses intrants, sorties, stocks, transporteurs, marchés, cuisines et consommateurs ne partagent pas la même autorité. Dans la verticale actuelle, les produits graines existent en ItemEntity et sont transportés entre sept machines ; le marché et une recette de cuisine utilisent maintenant le même registre. Les usages savon/baume et le service/consommation alimentaire restent à migrer. Lire [physical-world-items-and-interactions](../physical-world-items-and-interactions/SKILL.md).

## Matrice universelle des items et automatisations

Consulter obligatoirement [`world-item-automation-matrix.md`](../../docs/architecture/world-item-automation-matrix.md) et appliquer le contrat backend et items physiques pour tout flux qui traverse ce domaine. Chaque étape agricole/industrielle consomme des lots parents et génère sorties, coproduits, résidus et pertes traçables ; ne pas afficher une matière au dépôt où elle n’a pas été livrée.


### Marché physique et cuisine — preview.17

La branche graines possède désormais un comptoir coopératif physique avec caisse et bourses en unités monétaires mineures entières. Les ventes déplacent les mêmes lots dans le conteneur d'étal ; les achats les déplacent dans le sac client et transfèrent la propriété. Le retry est idempotent et une sortie de stock par transport PNJ réduit l'annonce dans la même mutation atomique. Charger aussi [physical-hemp-food-and-market](../physical-hemp-food-and-market/SKILL.md).

La cuisine chanvrière transforme huile de graines + farine protéinée + farine de coques en galette et résidus organiques. Elle peut être alimentée depuis l'étal par le dispatcher et un résident porteur. Ce n'est pas encore un service de restauration complet : demande de foyer, repas servi, consommation des habitants/joueur et péremption restent à développer.


### Marché physique et cuisine — preview.17

La branche graines possède désormais un comptoir coopératif physique avec caisse et bourses en unités monétaires mineures entières. Les ventes déplacent les mêmes lots dans le conteneur d'étal ; les achats les déplacent dans le sac client et transfèrent la propriété. Le retry est idempotent et une sortie de stock par transport PNJ réduit l'annonce dans la même mutation atomique. Charger aussi [physical-hemp-food-and-market](../physical-hemp-food-and-market/SKILL.md).

La cuisine chanvrière transforme huile de graines + farine protéinée + farine de coques en galette et résidus organiques. Elle peut être alimentée depuis l'étal par le dispatcher et un résident porteur. Ce n'est pas encore un service de restauration complet : demande de foyer, repas servi, consommation des habitants/joueur et péremption restent à développer.


### Chaîne physique des tiges et classement primaire — preview.29

- Runtime actif : `tige_chanvre_fraiche` → rouissage → séchage → cassage aux rouleaux → scutching → hackling. Les cinq `PhysicalWorkstation` partagent le dispatcher et des buffers `ContainerEntity` vides à la migration.
- Chaque poste consomme des ItemEntity parents et produit des lots enfants/provenances reliés à la même culture. Les recettes conservent la masse de 0,36 kg après séchage : bast cassé 0,105 kg → bast teillé 0,077 kg + étoupe/fines → fibre bast longue peignée 0,060 kg + étoupe/fines. Chènevotte et poussières de cassage restent des sorties physiques distinctes. Ces masses sont des paramètres de jeu, pas des rendements universels.
- Les lots fibreux peuvent porter `hempFiberProfile` avec classe, P10/moyenne/P90, hurd résiduel, fines, humidité et grade A/B/C. Le grade est un rubric interne de gameplay, pas une certification industrielle. Les profils sont validés dans le noyau, sauvegardés sur l’ItemEntity et gardés lors des transports.
- Le marché des biens possède des prix d’achat/vente pour les nouveaux IDs (intermédiaires, fibres peignées, étoupe, fines) ; l’offre reste liée à la vente du véritable ItemEntity. Les ID de chènevotte/poussières physiques ne remplacent pas les stocks legacy `chenevotte`/`poussiere_chanvre`.
- L’ancien ID de recette `hemp-stalk-mechanical-decortication` reste enregistré pour les work orders v28 en cours ; le poste historique décorticator est réutilisé pour le cassage et sa nouvelle policy choisit la recette de breaking. Ne pas supprimer cette compatibilité sans migration dédiée.
- Les 32 ticks de rouissage et 10 ticks de séchage sont des abstractions de gameplay sans météo. Filature, cordage, tissage, papier, hemp-lime, compost des fractions et maintenance énergétique des machines restent à développer. Lire [`physical-hemp-stalk-processing.md`](../../docs/architecture/physical-hemp-stalk-processing.md) et exécuter `npm run check:physical-hemp-stalk-chain`.
