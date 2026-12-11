# Ganja Dynasty — 0.12.3-preview.26

## Eau physique et hydratation du compost

La preview.26 prolonge la gestion des lots de compost livrée en preview.25 avec une première ressource hydrique réellement prélevée et transportée.

### Source d'eau

- Un puits environnemental `basse-rive-compost-well` est installé près du composteur.
- Un monde neuf commence avec une réserve de 4 000 ml ; le puits peut contenir au maximum 12 000 ml et récupère 125 ml par tick logique.
- Une sauvegarde v14 existante qui possède déjà l'état `organicCompost` reçoit le nouveau nœud avec une réserve nulle. La migration n'accorde pas 4 L d'eau gratuits.
- L'interaction `E` prélève jusqu'à 1 000 ml après validation de la portée, de la ligne de vue, du stock et des capacités du conteneur destinataire.
- Le puisage crée un véritable `ItemEntity` `eau_compost_physique`, exprimé en millilitres, avec sa provenance ; le même événement débite la source.

### Hydratation du lot

- BUD peut transporter l'eau dans sa sacoche et interagir avec le composteur.
- `hydratePhysicalCompostBatch` n'accepte que le même sac `ItemEntity` présent dans le buffer de maturation, au stade `active` ou `curing`, non contaminé et non réservé.
- Le volume nécessaire est calculé depuis les masses sèches et humides du lot pour viser 58 %. La granularité du millilitre entier peut entraîner un léger dépassement de la cible.
- L'eau réellement consommée est retirée de son ItemEntity et transférée dans la masse du sac de compost ; l'identifiant du sac reste inchangé. L'événement porte un bilan matière conservé.
- `massKgPerUnit` est pris en compte pour les charges de conteneur, les transferts, les réservations de transport et les bilans massiques des intrants de work orders.
- Le niveau d'eau rendu dans le puits reflète uniquement la réserve persistée. Le rendu ne réalise aucun prélèvement ou tick.

### Commandes et contrôles

- `npm run check:physical-organic-compost-water` — 22 assertions.
- `npm run check:physical-organic-compost` — 33 assertions.
- `npm run check:physical-organic-compost-management` — 26 assertions.
- `npm run check:simulation-types` — compilation stricte des modules de simulation.
- Régressions ciblées des commandes physiques, du transport, des chaînes graines/agriculture et des foyers : voir le rapport de build.

### Sauvegarde et limites

`SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` sont conservés. Le nouveau nœud et la composition hydrique des lots sont des ajouts facultatifs sérialisables.

Cette tranche ne livre pas encore : l'affectation d'un résident autonome au retournement et à l'arrosage, le retrait/destruction encadrés des contaminants, la distribution vers les autres villages, l'évaporation, le ruissellement ou un système complet de météo/hydrologie. Le puits utilise une recharge de suintement déterministe par tick.
