# Contrat cible — Lots, traçabilité et bilan matière

**Statut courant :** prototype de domaine isolé dans `src/simulation/materialLots.ts`; non raccordé à l'ensemble du runtime, aux recettes ni à la sauvegarde version 14.
**Priorité :** cible d'intégration ultérieure; ne pas compter le prototype comme stock actif.
**Socle réutilisable :** `materialLedger.ts`, `workshopLedgerBridge.ts`, `workshopProduction.ts`, `regionalExports.ts`.

## 1. Pourquoi cette extension

Le registre actuel sait où se trouvent des quantités de matériaux, quelles quantités sont réservées et quelles transactions ont été confirmées. Il ne peut pas encore répondre à ces questions :

- De quelle parcelle et de quelle variété vient cette fibre ?
- Quel jour ce lot a-t-il été récolté et par qui ?
- Quelle est sa masse sèche, son humidité et sa qualité ?
- Quels lots parents ont produit ce papier, ce tissu ou ce panneau ?
- Quel certificat d'analyse s'applique à la matière vendue ?
- Quel coût réel est contenu dans ce produit fini ?

Le modèle lot doit prolonger le registre, pas le remplacer en une seule fois.

## 2. Vocabulaire

- **Matériau :** type de ressource du jeu, par exemple `fibre` ou `chenevotte`.
- **Lot :** quantité homogène traçable d'un matériau, rattachée à une origine, un emplacement et un historique.
- **Emplacement :** entrepôt, atelier, marché, quai ou transit géré par le registre.
- **Réservation :** droit temporaire et exclusif d'utiliser une quantité déterminée d'un ou plusieurs lots.
- **Batch de transformation :** opération exécutée par une installation à partir d'intrants réservés.
- **Coproduit :** sortie secondaire utile issue de la même transformation.
- **Résidu / perte :** flux de sortie documenté qui n'entre pas dans le stock commercial principal.
- **Généalogie :** relation entre lots parents, batch de transformation et lots enfants.

## 3. Modèle de données cible

Les interfaces ci-dessous décrivent un contrat conceptuel. Elles ne sont pas du code actuellement présent et ne doivent pas être importées dans le jeu avant une tâche d'implémentation dédiée.

### 3.1 `MaterialLot`

```ts
interface MaterialLot {
  lotId: string;                 // stable, unique, idempotent
  schemaVersion: number;
  materialId: Material;
  quantityUnits: number;         // unités de gameplay, entières
  grossMassGrams: number;        // masse brute, entière
  dryMatterGrams: number;        // matière sèche, entière
  moisturePpm: number;           // humidité en parties par million
  quality: {
    grade: string;
    score: number;
    attributes: Record<string, number | string | boolean>;
  };
  origin: {
    villageId: VillageKey | 'external';
    plotId?: string;
    cultivarId?: string;
    harvestDay?: number;
    harvestSeason?: string;
    provenanceStatus: 'known' | 'partial' | 'legacy-unknown' | 'external';
  };
  ownerId: string;
  locationId: string;            // l'emplacement du registre reste autoritaire
  regulatoryClass: string;
  permittedDestinations: string[];
  producedAtDay: number;
  expiresAtDay?: number;
  costBasisMinor: number;        // unité monétaire mineure entière
  lineage: {
    parentLotIds: string[];
    transformationId?: string;
  };
  status: 'available' | 'reserved' | 'in_transit' | 'quarantined' | 'recalled' | 'consumed' | 'discarded';
}
```

Règles :

- `lotId` et `transformationId` sont des identifiants stables, jamais des index de tableau.
- Les unités de stock et la masse sont deux mesures différentes; ne pas supposer qu'une unité vaut un kilogramme.
- Les mesures de masse sont entières pour garantir des bilans déterministes. L'humidité utilise un entier ppm pour éviter des dérives flottantes.
- `locationId` est aligné avec `StorageLocation`. Éviter de maintenir deux localisations indépendantes.
- `ownerId` peut être une entreprise, un village, un acteur ou un propriétaire externe; les changements de propriétaire sont des événements traçables.
- Les données `legacy-unknown` n'inventent ni parcelle, ni variété, ni date. Une conversion depuis un stock v12 peut créer une enveloppe historique inconnue, mais pas une fausse provenance.

### 3.2 `MaterialTransformationRecord`

```ts
interface MaterialTransformationRecord {
  transformationId: string;
  recipeId: string;
  recipeVersion: number;
  facilityId: string;
  villageId: VillageKey;
  startedAtTick: number;
  completedAtTick: number;
  inputAllocations: Array<{ lotId: string; quantityUnits: number; grossMassGrams: number }>;
  outputLots: string[];
  coproductLots: string[];
  residueLots: string[];
  documentedLosses: Array<{
    kind: 'moisture' | 'dust' | 'spoilage' | 'contamination' | 'process' | 'other';
    massGrams: number;
    destination: 'recovered' | 'emitted' | 'destroyed' | 'unmeasured-within-tolerance';
  }>;
  externalInputs: Array<{ materialId: string; massGrams: number }>;
  massBalance: {
    inputMassGrams: number;
    outputMassGrams: number;
    accountedLossMassGrams: number;
    toleranceGrams: number;
    deltaGrams: number;
    status: 'balanced' | 'warning' | 'rejected';
  };
  receiptId: string;
}
```

Un batch validé ne peut pas être réécrit avec un autre contenu sous le même identifiant. Un retry identique renvoie le résultat déjà confirmé; un retry différent est un conflit.

## 4. Bilan matière : règle de conservation

Le bilan ne doit pas comparer naïvement les nombres d'unités de jeu : une tige, une bobine et un panneau n'ont pas la même masse.

Formule de référence :

`masse entrante + apports externes = produits + coproduits + résidus récupérés + pertes documentées + écart de mesure`.

À contrôler séparément :

- masse brute;
- matière sèche;
- eau contenue et eau ajoutée;
- liants/minéraux et autres intrants externes;
- poussières, résidus et fractions déclassées;
- humidité évaporée ou retirée;
- émissions explicitement comptabilisées lorsqu'elles font partie du bilan du procédé.

Le delta doit rester dans une tolérance définie par recette, instrument et précision des données. Il ne peut pas être « corrigé » en ajoutant du stock. Les pertes d'humidité sont des flux d'eau, pas une disparition inexpliquée de matière sèche.

### Exemple de teillage

Le code actuel déclare `2 tige_chanvre → 2 fibre + 2 chenevotte + 1 poussiere_chanvre` en unités de stock. La future implémentation doit associer à chaque intrant un poids réel de scénario puis répartir les masses mesurées dans les sorties. Les ratios de masse sont à calibrer et versionner; ils ne se déduisent pas des quantités 2/2/1.

## 5. Cycle de vie d'un lot

1. **Création :** récolte, achat externe, import ou migration historique explicitement inconnue.
2. **Réception :** contrôle de quantité, masse, origine, propriétaire et capacité de l'emplacement.
3. **Stockage :** localisation autoritaire, durée de conservation, conditions et dégradation.
4. **Réservation :** allocation d'un volume précis dans un ou plusieurs lots.
5. **Préparation :** transfert atomique vers l'installation et changement d'état.
6. **Transformation :** consommation exacte des intrants, génération des sorties et coproduits.
7. **Contrôle :** validation de bilan, qualité et statut réglementaire.
8. **Libération :** disponibilité à la vente, livraison ou étape de production suivante.
9. **Distribution :** transport en transit, réception et changement de propriétaire si prévu.
10. **Fin de vie :** recyclage, réemploi, compostage, destruction ou perte documentée.

Une quantité ne peut exister que dans un lot et un emplacement logiques à la fois. Les vues de stocks sont des projections des lots, pas des copies autoritaires.

## 6. Scission, fusion et mélange

- La scission d'un lot crée des lots enfants dont la somme des masses et quantités est égale au parent, à la tolérance près uniquement pour des arrondis documentés.
- La fusion crée un lot nouveau et conserve tous les parents dans la généalogie.
- Le mélange de qualités différentes doit produire une qualité calculée par une règle documentée ou être interdit.
- Le coût est alloué selon une règle stable (masse, quantité, valeur ou coût direct), définie par recette.
- Les contrôles de destination réglementaire s'appliquent au lot résultant et à tous les parents pertinents.

## 7. Compatibilité avec le registre courant v0.12.3-preview.16

Le registre actuel garde `locations`, `reservations` et `transactionReceipts`. La trajectoire recommandée :

1. Introduire un adaptateur de projection `lot → stock par matériau` sans changer les consommateurs historiques.
2. Implémenter les lots sur le seul vertical teillage fibre/chènevotte/poussière.
3. Vérifier que la somme des lots par emplacement correspond à la projection legacy contrôlée.
4. Migrer ensuite les consommateurs de chènevotte et poussière, puis fil/toile et les autres chaînes.
5. Retirer un chemin agrégé seulement lorsqu'aucun consommateur, rapport, sauvegarde ou outil ne l'utilise.

Les réservations doivent porter sur des lots et des quantités déterminées. Un adaptateur doit faire respecter `disponible = présent − réservé` sans additionner la même matière à partir du ledger et des agrégats.

## 8. Persistance et migration

- Le modèle de lots persistant exigera une migration explicite ou une sous-version de schéma validée.
- Ne pas incrémenter `SAVE_VERSION` pour un changement purement documentaire.
- Pour une vraie migration, ajouter des fixtures v12, un round-trip JSON, un test de reprise après batch, un test d'idempotence et un test de rollback.
- Les caches de masses, réservations et agrégats restent dérivés et ne doivent pas être stockés.
- Une migration de stocks agrégés v12 ne peut pas reconstituer l'historique réel : marquer la provenance inconnue.

## 9. Tests d'acceptation

1. Aucune quantité négative ou sur-réservée.
2. Conservation des masses après scission et fusion.
3. Bilan matière exact pour batch équilibré.
4. Rejet atomique si bilan hors tolérance.
5. Lots parents conservés et chaîne de traçabilité remontable.
6. Pas de lot enfant dupliqué lors d'un retry.
7. Rollback des entrées si création d'une sortie échoue.
8. Transfert d'un lot entre emplacements sans duplication.
9. Transit et réception idempotents.
10. Qualité, expiration et quarantaine attachées aux lots.
11. Projection stock legacy égale à la somme des lots migrés.
12. Compatibilité d'une sauvegarde v12 et conservation du portefeuille.

Les tests s'exécutent sans charger React ou Three.js.


## Lots physiques tiges de chanvre — preview.28

La verticale runtime `physicalHempIndustry.ts` conserve les provenances dans les trois transformations : récolte (`crop`, parcelle, graine, cultivar, commande), tige rouie, tige sèche et quatre produits enfants du teillage. Le test `verify-physical-hemp-stalk-chain.mjs` remonte chaque coproduit à la récolte du même crop et contrôle un bilan de masse fermé. La sortie physique ne fusionne pas les identifiants historiques `chenevotte` et `poussiere_chanvre` avec les nouveaux IDs de teillage ; les projections ledger doivent donc continuer à présenter les deux familles séparément jusqu'à une migration coordonnée des consommateurs.

## État du prototype de domaine — build 0.11.0

`src/simulation/materialLots.ts` contient désormais un premier contrat pur : `MaterialLot`, origine `legacy-migration` sans parcelle/variété/propriétaire inventés, masse sèche/eau en grammes, liens parentaux, transformation et bilan explicite. `transformMaterialLots` refuse une sortie dont le bilan sec ou eau ne ferme pas.

**Limite importante :** ce module ne modifie pas `MaterialLedgerState`, les stocks agrégés, les sauvegardes ni les tâches `hemp_harvest`/`hemp_breaking`. Il s'agit d'une fondation testable, pas encore d'une traçabilité opérationnelle. Les masses inconnues des stocks historiques restent à zéro/inconnues et ne doivent pas être interprétées comme une mesure réelle.
