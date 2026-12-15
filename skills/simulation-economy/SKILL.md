---
name: simulation-economy
description: "À utiliser pour les recettes, métiers, stocks, marchés, salaires, prix, transport, contrats et simulation économique de GANJA DYNASTY."
---

# Simulation économique

## Sources à inspecter

- `../../src/simulation/economy.ts`, `villages.ts` et les systèmes spécifiques à la tâche.
- `../../src/simulation/materialLedger.ts`, `workshopLedgerBridge.ts` et `regionalExports.ts` pour les flux physiques.
- `../../CHECKS.md`, `../../PROJECT_AUDIT.md` et `../../NEXT_TASK.md` pour l'état et les preuves.
- `../../docs/architecture/regional-economy-and-contracts.md` pour la cible contractuelle.

## Invariants

- Une transaction monétaire débite et crédite des comptes explicites; frais/taxes ont un bénéficiaire.
- Une vente débite le stock réel du vendeur et crédite celui de l'acheteur.
- Une livraison ne vaut pas automatiquement une vente; propriété, lieu et état en transit sont distincts.
- Les réservations réduisent le disponible sans détruire le stock.
- Le prix ne crée ni argent ni ressource.
- Le déterminisme est requis pour les audits; toute source pseudo-aléatoire est seedée et explicable.
- Ne pas convertir des tentatives infructueuses en clients uniques.

## Référence historique v0.10.61.0

Cette section conserve les repères du scénario historique. Pour les états actifs et les contrôles courants, se reporter à `../../PROJECT_AUDIT.md`.

Rapport J365 livré : 40 515/40 515 repas servis, 52 ventes, 9 clients uniques, 157 jetons de recettes, zéro pénurie, zéro arriéré salarial final, zéro crédit ouvert et écart monétaire nul. Répartition : Val-Morne 23 ventes/74 jetons, Basse-Rive 28/79, Hautes-Tiges 1/4. Ces résultats sont le rapport livré, pas une promesse de reproductibilité après changement.

## Développement

Diagnostiquer le goulot avant de rééquilibrer. Éviter les subventions cachées, stocks gratuits, téléportation de marchandises et multiplicateurs qui masquent les causes. Tester les limites de trésorerie, ruptures, délais, stocks excédentaires, insolvabilité, reprise de sauvegarde et conservation monnaie/matière.

## Une seule autorité sur les stocks et comptes

Distinguer définitivement les stocks agrégés historiques, le ledger par emplacement et les ItemEntity/lots. Toute matière migrée doit quitter l'ancien propriétaire au même commit ; aucune double lecture ne peut additionner deux autorités. Transactions multi-matières et monnaie sont atomiques, équilibrées et idempotentes. Lire [authoritative-gameplay-backend](../authoritative-gameplay-backend/SKILL.md).

## Matrice universelle des items et automatisations

Consulter obligatoirement [`world-item-automation-matrix.md`](../../docs/architecture/world-item-automation-matrix.md) et appliquer le contrat backend et items physiques pour tout flux qui traverse ce domaine. Les totaux affichés sont dérivés des conteneurs d’une seule source autoritaire ; ventes, salaires, taxes, matières et pertes laissent des reçus équilibrés.


## Modèle recettes, transactions et logistique — fusion du pack GPT

Les ressources ont des IDs stables, unités, catégories et règles de stockage explicites. Une recette décrit intrants/sorties, coproduits, durée, compétence, main-d'œuvre, poste, capacité et préconditions.

1. Réserver les intrants avant le départ d'un ordre.
2. Réserver capacité du poste et affectation du travailleur.
3. Avancer le travail au tick logique de simulation, non au delta de rendu.
4. Consommer les quantités réservées et créer les sorties exactement une fois au commit.
5. En annulation/échec, libérer ce qui doit l'être selon une règle explicite de refund/consommation.
6. Chaque mouvement de stock possède source, destination, quantité, command/event ID et reçu.
7. La livraison suit une charge et une capacité réelles ; la réservation de stock n'est ni consommation ni vente.

Les villages exposent besoins, production, stocks, offre/demande, prix et routes de commerce. Les villages éloignés peuvent être agrégés, mais leurs résultats restent déterministes et explicables. Les prix réagissent progressivement à la rareté et au surplus ; ils ne créent ni monnaie ni marchandise.

Pour le contenu chanvre fictif du jeu, garder les filières reliées par des recettes : graines, huile, fibres, fil, cordage, textile, papier, livres, emballages, matériaux, artisanat, compost et coproduits. Les résultats restent des abstractions de gameplay ; ne pas en faire des instructions industrielles réelles.

Tests ciblés : conservation matière/monnaie, réservation concurrente, retry de completion, interruption, transport en échec, capacité pleine, débit de poste et réponse du marché.
