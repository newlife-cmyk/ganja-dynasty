# Industrie physique des graines de chanvre — pilote Basse-Rive

**Runtime :** première chaîne opérationnelle dans `0.12.3-preview.17` (préparation du build de continuation). `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1` ; migration additive uniquement.

## Système de vérité

`PhysicalWorldState.definitions/items/containers/workstations/recipes/workOrders/haulingJobs/reservations/events` est l'autorité. L'ancienne économie `VillageWorld` et son `MaterialLedger` restent distincts tant qu'une transaction de pont n'a pas été conçue et testée. Ne jamais recopier un total ou renommer une définition pour prétendre que deux stocks sont unifiés.

## Machines persistées

| Station | Input | Output | Recette | Automation |
|---|---|---|---|---|
| `basse-rive-hemp-seed-cleaner` | `graine_chanvre_brute` | `graine_chanvre_nettoyee`, `menue_paille_chanvre` | `hemp-seed-cleaning-drying` | active, priorité 94 |
| `basse-rive-hemp-seed-dehuller` | `graine_chanvre_nettoyee` | `coeur_graines_chanvre`, `coques_graines_chanvre` | `hemp-seed-dehulling` | active, priorité 88, réserve d'une graine nettoyée |
| `basse-rive-hemp-seed-oil-press` | `coeur_graines_chanvre` | `huile_chanvre_physique`, `tourteau_chanvre` | `hemp-seed-cold-press` | active, priorité 82 |
| `basse-rive-hemp-seed-butter-mill` | `coeur_graines_chanvre` | `beurre_graines_chanvre`, fines | `hemp-seed-butter-grinding` | active, priorité 80 |
| `basse-rive-hemp-seed-protein-mill` | `tourteau_chanvre` | `farine_proteinee_chanvre`, fines | `hemp-seed-cake-milling` | active, priorité 72 |
| `basse-rive-hemp-seed-hull-mill` | `coques_graines_chanvre` | `farine_fibres_chanvre`, fines | `hemp-seed-hull-milling` | active, priorité 70 |

Chaque station possède un conteneur `workbench-input`, un `workbench-output`, un acteur `automation:<workstationId>` et une position/approche de manutention. Les buffers `workbench-output` sont des sources autorisées pour les étapes suivantes. Les positions de machines, d'aprons d'entrée et de sortie sont déclarées une seule fois dans `physicalHempIndustryLayout.ts`, puis réutilisées par les meshes 3D, les solides Rapier et les obstacles A*. Les recettes consomment les instances d'entrée et créent des ItemEntity enfant, jamais un nombre de sortie dans un autre ledger.

## Identité, qualité et généalogie

`executeCompleteRecipe` hérite la qualité (moyenne pondérée par défaut, mode configurable) et la provenance des intrants. La sortie contient `recipe:<id>`, `input:<itemId>` et les ancêtres de provenance. `lotId` est déterministe par commande et index de sortie. `outputMoisturePercent` fixe une humidité de process telle que les graines propres à 9 %.

Les états terminaux des intrants sont `consumed`; ils ne sont pas effacés du journal d'audit. Les nouveaux lots portent leur propre ID. Toute commande rejouée retourne son reçu sans recréer de produit.

## Bilans

- Nettoyage/séchage : 4 × 0,050 kg de graines brutes = 0,200 kg ; sorties 4 × 0,045 kg de graines nettoyées + 0,015 kg de menue paille = 0,195 kg ; perte déclarée de 0,005 kg motivée `drying-evaporation`.
- Décorticage : 3 × 0,045 kg graines propres → 3 × 0,030 kg cœurs + 1 × 0,045 kg coques.
- Pressage : 3 × 0,030 kg cœurs → 0,035 kg huile + 0,055 kg tourteau.
- Broyeur beurre : 3 × 0,030 kg cœurs → 0,085 kg beurre/purée + 0,005 kg fines.
- Tourteau → 0,050 kg farine protéinée + 0,005 kg fines.
- Coques → 0,040 kg farine fibreuse + 0,005 kg fines.

Ces unités représentent le contenu stylisé du prototype et ne sont pas un procédé de fabrication réel. Les pertes sont explicites : les futures recettes qui détruisent de la masse devront ajouter `massBalance.reason` et sont inscrites dans l'événement `RecipeCompleted` avec entrée, sortie, delta et raison.

## Réserve de replantation

La policy du décortiqueur déclare `sourceReserveByDefinitionId[graine_chanvre_nettoyee] = 1`. Le supply planner calcule un plancher sur les sources admises avant de demander un transport. La graine reste dans un conteneur physique et peut être transférée dans la sacoche de BUD, puis semée si sa provenance conserve le bon cultivar. Ce plancher n'est pas une réservation qui peut s'évaporer ; c'est une quantité que les demandes de process ne sont pas autorisées à consommer.

## Ordonnancement

`buildPhysicalWorkstationSupplyPlan` trie les postes par priorité décroissante, puis par dernier tick d'approvisionnement (rotation équitable), puis ID stable. Une ItemEntity source ne peut figurer que dans une demande de cette passe ; un item déjà en transport est exclu. `dispatchPhysicalHaulingRequests` choisit les habitants résidents libres équipés d'un conteneur possédé ; BUD n'est pas un worker autonome. Le tick de dernière attribution est enregistré dans `PhysicalWorkstation.lastSupplyRequestedTick` pour éviter qu'une priorité statique affame le broyeur beurre ou la presse à huile. S'il n'y a aucun résident libre, la demande est exposée via `deferredHaulRequestIds` puis recalculée au tick suivant ; ce n'est pas un `failure` et aucun objet n'est créé.

## Interaction

Les graines brutes au sol sont ramassables avec `E` ; BUD peut aussi interagir avec les buffers de sortie des machines pour déplacer un produit dans son sac. Une représentation de graine, bouteille d'huile, pot de beurre ou sac de farine porte le `entityId` correspondant. Cliquer/voir un mesh ne change jamais l'emplacement ni la quantité.

## Validation et limites

`npm run check:physical-hemp-seed-chain` vérifie le champ → deux fractions → six machines → transports → cinq produits/coproduits → réserve → replantation → provenance/qualité → save/reload. `npm run check:physical-agriculture-store` vérifie les actions store et collecte de produit. Aucun build navigateur n'est prouvé par ces tests.

Non encore raccordés : vente au marché, paiement, cuisine/restaurant, recettes aval d'huile (savon/baume), consommateur ménage, transport inter-région et bridge vers `MaterialLedger`. Ne pas afficher la filière comme « bout en bout jusqu'au commerce » avant cette migration.


## Preview.17 — étal et cuisine

La filière contient désormais sept postes avec la cuisine chanvrière. L étal coopératif et sa bourse utilisent le même registre ItemEntity : vente producteur, annonce de lot, achat client et pickup courier atomiquement lié. La cuisine transforme huile + farine protéinée + farine de coques en galette et résidus organiques ; elle est auto-ravitaillée depuis l étal par le dispatcher. BUD peut récupérer la galette et la consommer : objet terminal `consumed`, événement `FoodConsumed` et satiété persistée. Les ménages/clients PNJ, la péremption et la cuisine/restaurant multi-recettes restent à faire. Voir `physical-hemp-market-and-food.md`.
