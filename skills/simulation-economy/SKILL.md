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
