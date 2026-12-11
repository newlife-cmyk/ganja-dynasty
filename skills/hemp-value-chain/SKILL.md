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

Distinguer au minimum graines, tiges, fibres, chènevotte, poussières, matières florales et résidus. Chaque fraction a sa propre qualité, sa capacité de stockage, sa durée de conservation et ses débouchés. Ne pas agréger une fraction dans une catégorie générique si cette opération efface une propriété utile.

## Bilan matière

Pour toute transformation : entrées = produits + coproduits + pertes déclarées, dans une unité physique compatible. Isoler matière sèche, eau et auxiliaires. Les pertes ont un motif et une quantité. Toute transformation doit référencer ses lots parents et créer un historique consultable.

## Réutiliser avant d'étendre

- Préserver les recettes existantes et leur comportement tant qu'un test ne justifie pas un changement.
- Le ledger actuel est un registre de stocks/emplacements et de réservations; il ne fournit pas encore une généalogie complète des lots.
- L'autorité physique atelier est partielle; contrôler précisément quelles sorties sont réellement ledger-backed.
- Ne pas créer de seconde source de vérité entre ancien stock agrégé et nouveau registre lot.

## Domaines aval

Les graines alimentaires restent séparées des fleurs/cannabinoïdes. Textile, papier, corde et construction réutilisent les fractions appropriées. Une chaîne de production doit avoir ses intrants réels, capacité, temps, personnel, énergie, maintenance, sorties et coproduits.

## Livraison

Ajouter tests de conservation, split/merge, réservations, transfert, sauvegarde et migration. Lire `../../docs/quality/acceptance-matrix.md`. Un système planifié reste étiqueté CIBLE tant que les contrôles d'intégration et de persistance ne passent pas.

## Traçabilité objet/lot obligatoire

Chaque récolte et produit transformé doit exister comme lot/stack localisé. Une recette réserve des lots parents, documente quantité, masse, qualité, pertes et coproduits, puis crée des lots enfants dans le buffer réel de la machine. Ne pas annoncer une filière complète tant que ses intrants, sorties, stocks, transporteurs, marchés et consommateurs ne partagent pas la même autorité. Lire [physical-world-items-and-interactions](../physical-world-items-and-interactions/SKILL.md).

## Matrice universelle des items et automatisations

Consulter obligatoirement [`world-item-automation-matrix.md`](../../docs/architecture/world-item-automation-matrix.md) et appliquer le contrat backend et items physiques pour tout flux qui traverse ce domaine. Chaque étape agricole/industrielle consomme des lots parents et génère sorties, coproduits, résidus et pertes traçables ; ne pas afficher une matière au dépôt où elle n’a pas été livrée.
