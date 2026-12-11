# Export régional physique — contrat, origine v0.10.50.0

**Statut courant v0.12.3-preview.12 :** implémentation active mais limitée à la toile de Basse-Rive. Ce document historique décrit le cas migré; il ne prouve pas une couverture multi-matières. Référence : `current-system-map.md` et `../../PROJECT_AUDIT.md`.

## Portée implémentée

Une seule combinaison est migrée : `basse_rive` / `toile`. L'export s'exécute à l'heure 18 du tick économique, après la synchronisation des transitions d'ateliers. Il ne concerne que les emplacements `warehouse` et `loading_bay` du village et ne réutilise pas `Shipment`, qui reste le contrat des transports inter-villages.

Paramètres actuels :

- tampon conservé : 4 unités libres;
- plafond vendu : 3 unités par jour;
- prix unitaire : 90 % du prix affiché, arrondi à l'unité;
- financement : `regionalTreasury` uniquement, sans création de monnaie;
- déclenchement : heure 18, une fois par jour et par matière grâce à l'identifiant `regional-export-<day>-basse_rive-toile`.

## Transaction

1. Énumérer les lieux admissibles par ID déterministe.
2. Lire `availableMaterial()` pour déduire les réservations actives.
3. Calculer le surplus après tampon et la quantité finançable.
4. Créer une allocation exacte sur un ou plusieurs dépôts.
5. Appeler `exportPhysicalMaterial()` qui valide l'ensemble avant de cloner le ledger, débite les dépôts, crée des réservations consommées et écrit le reçu idempotent.
6. Après succès uniquement, cloner `VillageWorld`, transférer l'argent de la caisse régionale vers Basse-Rive, actualiser les métriques et l'événement, puis ajouter `RegionalPhysicalExportRecord` avec `status: 'settled'`.

Toute précondition invalide ou insuffisance de stock laisse monde et ledger inchangés. Un reçu déjà présent ne crédite jamais une seconde fois. L'état `EconomyState.physicalExports` est optionnel pour accepter les sauvegardes v12 existantes; le validateur croise le record, la signature du reçu et les allocations consommées.

## Compatibilité et limites

`exportSurplus()` dans `villages.ts` ignore explicitement la toile de Basse-Rive, afin qu'une unité ne puisse pas être exportée depuis le stock agrégé et le ledger. Les quantités de toile issues d'anciennes sauvegardes qui restent uniquement dans `Settlement.stock` ne sont pas migrées automatiquement et ne seront donc pas exportées par le chemin historique. Cette limitation est volontaire : la migration exige une preuve d'origine avant de matérialiser une unité physique. Les autres produits continuent d'utiliser le panier agrégé existant.

## Vérifications

- `node tools/verify-regional-physical-exports.mjs` : 56 assertions autonomes.
- `src/tests/regionalExports.test.ts` : tests Vitest ajoutés, mais Vitest n'a pas été exécuté dans l'environnement sans `node_modules`.
- `npm run check:simulation-types` : TypeScript strict ciblé réussi avec TypeScript global 5.8.3.
- Le round-trip JSON couvre le snapshot économique, pas l'écriture réelle dans localStorage ni le navigateur.
