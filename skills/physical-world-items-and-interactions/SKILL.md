---
name: physical-world-items-and-interactions
description: "Obligatoire pour tout objet, item, inventaire, ressource, outil, récolte, coffre, machine, cargo, interaction et affichage d'objet physique dans Ganja Dynasty."
metadata:
  project: ganja-dynasty
  skill_version: "1.0"
---

# Physical World Items and Interactions

## Objectif

Chaque item récupérable, utilisable, transportable, vendable, consommable ou installable existe dans la simulation. Son mesh, son icône, son animation et sa carte d'inventaire sont plusieurs représentations du même état autoritaire. Aucun stock fantôme, item dupliqué ou objet visuel sans identité métier.

## Lire avant de coder

- `../../docs/architecture/physical-items-and-interactions.md`
- `../../docs/architecture/authoritative-gameplay-backend.md`
- `../../docs/architecture/world-automation-and-job-runtime.md`
- `../../src/systems/inventory/inventory.ts`
- `../../src/simulation/materialLedger.ts`
- `../../src/simulation/materialLots.ts`
- `../../src/systems/save/saveGame.ts`
- `../../MEMORY.md`, `../../NEXT_TASK.md`

## Point d'entrée de code disponible

Les modules purs initiaux sont `../../src/simulation/physicalWorldCore.ts` et `../../src/simulation/physicalWorldCommands.ts`, testés par `../../tools/verify-physical-world-core.mjs` et `../../tools/verify-physical-world-commands.mjs`. Ils couvrent transfert complet/partiel, dépôt au sol, consommation, installation sur socket, réservation/libération, commit de recette, ID/provenance, accès, portée, visibilité fournie par le spatial runtime, capacités, bilan matière, outils/durabilité, version attendue, retry idempotent et invariants. Ils restent isolés de l'inventaire legacy et des sauvegardes ; ne pas les présenter comme la migration complète.

## Distinguer quatre notions

1. `ItemDefinition` : catalogue immuable (type, masse, volume, tags, actions, modèle, règles d'empilement).
2. `ItemEntity` : identité runtime unique d'un objet/stack, quantité, condition, propriétaire, parent et état.
3. `ContainerEntity` : emplacement autoritaire (sac, poche PNJ, coffre, étagère, panier, chariot, slot de machine, étal, dépôt, quai).
4. `ItemVisual` : projection graphique de l'EntityId, jamais une autre source de vérité.

Les outils, pièces rares et objets de quête sont des instances uniques. Les matériaux homogènes sont des stacks/lots avec ID propre, quantité entière et provenance. Ne pas créer un Entity par grain/graines si une pile/lot suffit, mais conserver le lot et sa quantité exacte.

## Invariants d'identité

- Chaque item actif possède un ID stable.
- Chaque item a un unique propriétaire et un unique parent/emplacement, ou un transform monde lorsqu'il est au sol.
- Un item contenu dans un sac n'existe pas simultanément au sol.
- Le même item chargé dans une charrette garde son ID et son cargo ; il ne reste pas dans le dépôt source.
- Le HUD lit le conteneur, il ne crée pas d'inventaire parallèle.
- Split crée un ID distinct et conserve origine/provenance ; merge n'est permis qu'entre stacks compatibles.
- Les outils conservent durabilité, qualité, compatibilité, propriétaire et historique.
- Une définition catalogue ne signifie pas que son objet a été spawn dans le monde.

## Interaction

Tout objet interactif doit posséder : ID, transform/parent, profil visuel, collider ou méthode de ciblage, affordances/verb, préconditions, portée, visibilité, outil requis, durée, coût, commande résultat, feedback et état persisté.

Le raycast identifie une entité. La UI propose une action. Le Command Gateway valide et change l'état. Un `onClick` ou un listener clavier n'ajoute jamais directement une quantité ou une récompense.

## Flux normalisés

- ramasser : `world → backpack/container` ;
- ranger : `container A → container B` ;
- équiper : `container → equipment slot` ;
- porter : `container worker → socket/hand/basket` ;
- charger : `container source → cargo/cart transit` ;
- alimenter machine : `container worker/cargo → input buffer` ;
- produire : réserver, consommer selon le contrat, créer les lots de sortie/coproduits et pertes ;
- sortie : `output buffer → worker/cart/storage/market` ;
- installer : `container → building/module socket` ;
- consommer/détruire : transition terminale avec événement et motif.

Chaque étape est transactionnelle et idempotente. Capacité masse, volume, slots, accès, propriété et réglementation sont validés.

## Affichage et performance

Un item au sol est ciblable et rendu ; un item en main suit le socket ; une pile rangée est représentée dans son coffre/étagère ; un outil équipé suit le personnage ; une cargaison suit le chariot. Utiliser instancing/batching pour réduire les draw calls, mais conserver le mapping `renderInstance → entityId`. Ne pas donner un rigid-body coûteux à chaque item stocké : seuls les objets mobiles proches ont physique détaillée.

## Automatisation PNJ

Un worker ne prend pas un item dans l'interface d'un stockage. Il réserve l'ID/quantité, se rend à l'accès, prélève, porte une charge, suit la route et dépose dans le vrai buffer. Ses mains/outils/cargo visuels montrent les items qu'il possède. Une capacité pleine, un outil absent ou une porte bloquée stoppe le job avec une raison.

## Migration legacy

L'inventaire v14 `id + count` est historique et doit être converti par un adaptateur/migration dédiée. Les instances legacy sont identifiées comme provenance inconnue ; ne pas inventer où ni comment elles furent trouvées. Ne jamais activer deux autorités de stock pour le même matériau.

## Tests exigés

- unicité d'ID et parent unique ;
- transfert, split, merge et consommation avec bilan ;
- capacity mass/volume/slots ;
- portée et ligne de vue d'interaction ;
- pas de clone visuel ou stock fantôme ;
- tool durability / repair / ownership ;
- save/reload au sol, dans sac, porté, stocké, installé et en transit ;
- LOD proche/lointain préserve l'identité ;
- transaction retry ne crée pas un doublon.

## Matrice universelle des items et automatisations

Consulter obligatoirement [`world-item-automation-matrix.md`](../../docs/architecture/world-item-automation-matrix.md) et appliquer le contrat backend et items physiques pour tout flux qui traverse ce domaine. Toute représentation ou action liée au monde se raccorde à un item/container/job ID réel ; les effets métier passent par commande validée, transaction et événement, jamais par animation seule.
