# Changelog — Ganja Dynasty

## 0.12.3-preview.19 — Physical household pantry interaction

- Ajout de cinq meubles garde-manger visibles dans les cottages de Basse-Rive, chacun lié à son ContainerEntity persistant.
- Projection des mêmes ItemEntity IDs sur les étagères ; aucune quantité de denrée n'est créée par le rendu.
- Interaction `E` depuis la porte et commande store avec contrôle du foyer, du type `shelf` et de la portée ; panneau HUD d'inspection des résidents, lots, quantités, qualité, condition et fraîcheur.
- L'ouverture/fermeture reste en lecture seule ; aucun retrait de stock n'est simulé.
- Tests supplémentaires pour l'accès, la portée, l'absence de mutation des stocks et les projections 3D/HUD.
- `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` conservés.


## [0.12.3-preview.17] — 2026-12-11

- Ajout du marché physique coopératif Basse-Rive, de son registre de bourses/trésorerie et des transactions de vente/achat ItemEntity idempotentes.
- Ajout de la cuisine chanvrière : huile + farines de graines → galette + résidus, ravitaillement autonome par Mireille et production sur ticks.
- Ajout de la consommation réelle par BUD et de la satiété persistée ; synchronisation du portefeuille physique avec les récompenses/trades historiques.
- Ajout du skill `physical-hemp-food-and-market`, de la documentation et des tests headless.
