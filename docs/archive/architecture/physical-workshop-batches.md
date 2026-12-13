# Lots de production physique — contrat v0.10.49.0

> **Code courant v0.12.0 :** bridge atelier et batchs transactionnels encore actifs sur un sous-ensemble de recettes; consulter `current-system-map.md` pour les sorties physiquement autoritaires.
>
> **Clarification de vocabulaire (v0.11):** dans ce document historique, « lot de production » désigne un batch transactionnel de l'atelier et ses reçus. Il ne s'agit pas encore d'un `MaterialLot` botanique avec identité et généalogie parent/enfant. Le modèle lot-level est défini séparément dans [`material-lots-and-traceability.md`](material-lots-and-traceability.md) et reste une cible tant qu'il n'est pas implémenté et testé.

## Objet

Le registre `EconomyState.logistics` matérialise les transformations sélectionnées dans la simulation; `src/simulation/workshopLedgerBridge.ts` assure la synchronisation avec les tâches PNJ. Une animation ou l'achèvement visuel d'une tâche ne crée jamais de ressource : les intrants réservés sont consommés par `completeWorkshopBatch`, puis les sorties sont déposées dans un emplacement déclaré.

## Cycle d'une transformation

1. La simulation sélectionne une recette à partir du stock agrégé compatible et des lots libres des emplacements `warehouse`/`loading_bay`; les réservations sont déduites de la disponibilité physique.
2. `workTask.inputAllocations` conserve la part agrégée et chaque source physique, avec quantités exactes et ordre déterministe.
3. Au staging, le pont réserve chaque source physique, la transfère vers l'atelier du résident avec un reçu déterministe, puis réserve l'ensemble des intrants du lot.
4. Les quatre phases de tâche (`collecting`, `hauling_in`, `operating`, `hauling_out`) gardent la réservation active. Les tâches héritées sans `inputAllocations` restent interprétées selon leur ancien chemin agrégé.
5. À l'achèvement, `completeWorkshopBatch` consomme les intrants réservés et crédite les sorties atomiquement.
6. Le pont conserve physiquement les sorties de la première chaîne textile; les autres produits sont retirés vers les agrégats historiques avec reçus idempotents pour préserver leurs consommateurs.

## Sorties physiquement autoritaires en v0.10.49.0

`isPhysicalWorkshopOutput(recipeId, material, target)` ne retourne vrai que pour `target === 'warehouse'` et les couples suivants :

| Recette | Sortie physique conservée | Suite du flux
|---|---|---|
| `hemp_breaking` | `fibre` | Expédition Val-Morne → Basse-Rive
| `spinning` | `fil` | Intrant de la recette `weaving`
| `weaving` | `toile` | Stock physique de Basse-Rive

Les coproduits `chenevotte` et `poussiere_chanvre`, ainsi que les autres sorties de recettes, suivent encore le pont agrégé de compatibilité. Les destinations `market` ne sont pas considérées comme des sorties physiques de chaîne dans cette tranche.

## Chaîne textile physique

1. Oren termine le teillage à Val-Morne; la sortie `fibre` est créditée dans `val_morne-warehouse`.
2. Le contrat de fret fibre sélectionne les unités physiques libres, enregistre `Shipment.physicalAllocations`, réserve chaque origine, puis transfère les unités dans `shipment-cargo-<id>` de type `transit`.
3. À l'arrivée de la charrette, le pont transfère le cargo vers `basse_rive-warehouse`, écrit `shipment-arrival-<id>` et marque `physicalDelivered`. Une capacité insuffisante restaure le monde et le ledger précédents; la même arrivée peut être retentée.
4. Yuna réserve la fibre reçue, termine un lot de filage et stocke `fil` physiquement. Bram peut ensuite réserver le fil et stocker `toile` physiquement.
5. La chaîne n'ajoute pas `fibre`, `fil` ou `toile` à `Settlement.stock`; les tests le vérifient pour éviter une seconde copie agrégée.

## Transactions et invariants

- Une unité appartient à un seul emplacement à la fois; la cargaison en transit n'est ni dans le dépôt source ni dans le dépôt de destination.
- Une réservation doit correspondre exactement à l'emplacement, à la matière et à la quantité consommée.
- La capacité de destination est vérifiée avant toute mutation.
- Un batch ou transfert rejoué avec le même ID/empreinte ne répète pas le débit/crédit; un ID réutilisé avec une autre commande est refusé.
- Une erreur de validation, de capacité ou de transfert ne laisse aucun débit partiel; le pont restaure `previousWorld` et `ledgerInput`.
- Les sorties ne sont créditées qu'après la fin du tick villageois et validation du lot; elles ne peuvent pas être consommées dans la même heure avant commit.
- Le contexte de sélection physique est consommé pendant le tick pour empêcher deux tâches de réclamer la même unité.
- La quantité en transit ne peut pas être simultanément considérée comme stock de départ ou stock destination.

## Sauvegarde et compatibilité

- `SAVE_VERSION = 13` reste inchangé pour cette tranche.
- `Shipment.physicalAllocations` et `Shipment.physicalDelivered` sont optionnels; les expéditions héritées restent valides.
- Les emplacements `transit` appartiennent à `EconomyState.logistics`; le scénario textile valide un aller-retour JSON de cet état pendant le transport, sans exercer la couche de sauvegarde localStorage/navigateur.
- Ne pas supprimer les migrations historiques ni convertir automatiquement les stocks agrégés en stocks physiques.

## Limites actuelles explicites

- La chaîne textile est la seule filière complète dont les sorties aval restent physiques. Les autres matières/recettes restent hybrides et les produits non migrés reviennent à l'agrégat.
- Seule l'expédition fibre Val-Morne → Basse-Rive utilise actuellement les champs de cargaison physique. Les autres contrats de fret restent sur le chemin historique/mixte.
- Les exportations régionales, les achats/ventes du joueur, besoins, construction et affichages visuels ne sont pas encore tous pilotés par le ledger.
- Les caisses, palettes et objets manipulés 3D ne sont pas encore une projection quantifiée des emplacements physiques.
- Vitest, le build Vite et le navigateur/WebGL sont des validations distinctes; les contrôles Node autonomes ne les remplacent pas.

## Vérifications autonomes

- `node tools/verify-textile-chain.mjs` : boucle de 190 ticks, cargaison en transit, aller-retour JSON du snapshot, livraison, filage, tissage, capacité destination, rollback et rejeu idempotent.
- `node tools/verify-workshop-economy.mjs` : sélection/réservation, sorties retardées, coproduits, papeterie, marché et compatibilité de sauvegarde.
- `node tools/verify-workshop-ledger-selection.mjs` : allocation agrégat/physique, plusieurs dépôts, concurrence, conservation et reprise JSON.
- `src/tests/materialLedgerProduction.test.ts` : destinations multiples et capacité multi-sortie atomique (Vitest requis).
- `src/tests/workshopLedgerBridge.test.ts` : livraison physique pleine, rollback, retry et replay (Vitest requis).
