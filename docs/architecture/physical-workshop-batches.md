# Contrat des batchs d'atelier physiques

**Statut :** intégration partielle active en `0.12.3-preview.17`. Le ledger est autoritaire uniquement pour les matières explicitement migrées; les autres restent dans les stocks agrégés du village.

## Chaîne textile physique

La première chaîne physique relie les ateliers de Val-Morne et de Basse-Rive sans créer de seconde copie des stocks :

- `hemp_breaking` garde `fibre` et `poussiere_chanvre` dans le ledger physique;
- `spinning` conserve `fil` physiquement;
- `weaving` conserve `toile` physiquement;
- la sortie `chenevotte` du teillage reste dans `Settlement.stock` tant que le cycle écologique de compostage n'est pas migré vers le ledger.

Cette dernière frontière est intentionnelle. `circularCycle` consomme encore directement la chènevotte agrégée pour convertir fumier et résidu en compost. La retirer du stock agrégé réduit le compost produit et fait échouer l'audit économique long terme (pénuries de repas). La papeterie consomme donc actuellement une chènevotte agrégée et une poussière physique. La chènevotte ne pourra devenir un lot physique qu'après portage transactionnel du compostage, de ses réserves et de son bilan matière.

## Réservation et exécution d'un batch

`workshopProduction.ts` fournit `workshopStockView` pour une vue de planification qui additionne stocks agrégés et quantités physiques disponibles après réservations. `allocateWorkshopInputs` désigne explicitement la part agrégée et les sources physiques. Le planificateur retire ces quantités de sa vue du tick afin d'éviter une double allocation par deux résidents.

`workshopLedgerBridge.ts` met en place la tâche, transfère les quantités physiques vers l'emplacement atelier et réserve tous les intrants avant l'exécution. À la fin du batch, `completeWorkshopBatch` débite les intrants et crédite la destination une seule fois grâce à un reçu idempotent. Les sorties qui ne sont pas déclarées physiques sont bridgées dans `Settlement.stock`; les sorties migrées ne sont pas dupliquées dans cet agrégat.

## Fret physique

Une expédition qui contient des lots physiques porte des `physicalAllocations` avec identifiants de dépôts et quantités. Au départ, le bridge transfère ces lots vers un emplacement `shipment-cargo-<id>` de type `transit`; le stock n'est plus disponible à la source. À l'arrivée, `deliverPhysicalShipments` crédite le dépôt de destination par une transaction idempotente et vide l'emplacement de transit. Les marchandises agrégées continuent d'être créditées par le système de village existant et ne doivent pas être marquées comme fret physique.

## Persistance et invariants

- `SAVE_VERSION = 14` reste inchangée pour cette tranche; les champs de fret physique sont facultatifs pour les anciennes sauvegardes.
- Chaque matière possède une seule représentation autoritaire au cours d'une opération : agrégée ou physique.
- Les réservations sont retirées du disponible; les stocks en transit ne restent pas au dépôt source.
- Capacité insuffisante, intrant absent ou reçu déjà exécuté ne doit ni perdre ni dupliquer la matière.
- La simulation horaire reste autoritaire et indépendante du framerate et du renderer.

## Validation

`tools/verify-textile-chain.mjs` exécute la séquence réelle teillage → fret → papeterie / filage / tissage, contrôle le JSON en transit, les lots réservés, l'arrivée et l'idempotence. `tools/verify-annual-audit-runner.cjs` exécute l'économie sur 120 jours : 13 320 repas doivent être servis, sans pénurie. Ce test protège notamment la dépendance historique du compostage à la chènevotte agrégée.
