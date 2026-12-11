---
name: physical-organic-compost-and-soil
description: "À utiliser pour les déchets organiques, les coproduits de graines, le compostage physique, la traçabilité des lots et l'amendement des parcelles dans Ganja Dynasty."
---

# Compost organique et fertilité physique des sols

## Sources de vérité

- `ItemEntity` est la source des déchets, intrants et sacs de compost. Une recette consomme les mêmes identités (ou les fractions enfants issues d'un split explicite) et crée des outputs avec provenance.
- `ContainerEntity` matérialise les stocks : garde-manger, sorties d'ateliers, marché, entrée du composteur et sortie du composteur.
- `PhysicalWorkstation.autoSupply.recipeIds` est une liste ordonnée d'alternatives de recette partageant les mêmes buffers. La station ne démarre qu'une recette dont tous les intrants et capacités de sortie sont disponibles.
- `physicalOrganicCompost.ts` déclare le composteur de Basse-Rive, les cinq flux entrants et les recettes de maturation.
- `physicalWorkstationSupply.ts`, `physicalHaulingScheduler.ts` et `physicalWorldAutomation.ts` font la demande, les réservations, le transport A* et le lancement automatique. Le mesh ne transporte jamais d'objet.
- `physicalAgriculture.ts` consomme un vrai sac d'amendement pour augmenter `soilQuality` et `organicMatterPercent` de la parcelle ; `CompostApplied` relie l'objet, l'acteur et la parcelle.

## Filières acceptées en preview.21

| Intrant physique | Quantité par lot | Résultat | Bilan déclaré |
|---|---:|---:|---|
| Galette de chanvre périmée | 1 | 2 portions de compost | 25 g de perte humidité/volatils |
| Résidus de cuisine | 5 | 1 portion | 5 g de perte humidité/volatils |
| Menue paille de graines | 3 | 1 portion | masse conservée |
| Fines de graines | 9 | 1 portion | masse conservée |
| Coques de graines | 1 | 1 portion | masse conservée |

Une portion `compost_amendement_physique` pèse 45 g. Les recettes de maturation durent 24 ticks de simulation. Le flux des coques est concurrentiel avec le moulin à coques : une unité déjà réservée ou livrée à ce moulin n'est pas disponible pour le composteur.

## Règles obligatoires

1. La présence d'une définition catalogue n'est pas du stock. `ensurePhysicalOrganicCompostInfrastructure` peut créer définitions, recettes, conteneurs et poste de travail vides ; il ne crée jamais de déchet, de matière organique ni de compost.
2. Toute demande doit référencer un vrai item disponible dans une source réelle. Ne jamais déduire un stock d'un compteur écologique.
3. Les transports passent par le dispatcher, réservent la source et la capacité de l'entrée. Ne pas autoriser un travailleur à transporter le joueur `bud`.
4. `recipeIds` est ordonné, non vide, sans doublon ; `recipeId` reste l'alternative primaire pour la compatibilité. Le planner calcule les besoins de toutes les alternatives mais un seul work order utilise le buffer partagé à la fois.
5. Les sorties de recette sont pesées selon la masse unitaire catalogue (`unitMassKg × quantity`). Les intrants sont pesés depuis les allocations exactes : `(item.massKgPerUnit ?? definition.unitMassKg) × quantité réservée`. Les charges, transferts et transports utilisent également `item.massKgPerUnit ?? definition.unitMassKg`, afin qu'un objet hydraté ou autrement transformé conserve sa masse réelle dans tous les domaines. Déclarer explicitement les pertes d'eau/volatils avec `massBalance: documented-loss`; ne jamais masquer un écart de bilan matière.
6. Les outputs héritent la qualité et la provenance. Un reste non suffisant reste dans le conteneur ; il n'est ni détruit ni converti silencieusement.
7. Les conteneurs d'entrée/sortie et les points d'accès (`interactionPosition`) sont distincts de la position physique de la machine. La géométrie, Rapier, A* et les affordances utilisent le layout partagé.
8. Appliquer du compost exige un vrai `compost_amendement_physique` dans le conteneur source et un acteur à portée de parcelle. La commande consomme une unité, améliore fertilité/matière organique, ajoute `CompostApplied` et supporte le rejeu idempotent.
9. L'amendement peut être appliqué sur une parcelle vide, en croissance ou après récolte ; une plante mature ou fanée doit d'abord être récoltée/retirée. Aucun effet ne se produit pendant `useFrame`.
10. Toute migration de `organicMatterPercent` est additive et idempotente. Garder `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` tant qu'une rupture de données n'est pas nécessaire.


## Maturation, qualité et opérations — preview.25 (état initial)

- `PhysicalWorldState.organicCompost.batches[itemId]` est un registre de processus, jamais un second stock. Sa clé doit correspondre au même `ItemEntity.id` présent dans le yard. L'enregistrement est déclenché par un événement `RecipeCompleted` et vérifie que l'output réel est dans le buffer de sortie du composteur.
- Les nouvelles recettes fixent `outputMoisturePercent` (50–58 % selon l'intrant). La simulation démarre au stade `active`, puis passe à `curing` à 65 % et `mature` à 100 %. Elle avance uniquement sur world ticks, tant que le même ItemEntity reste dans le buffer de maturation, que l'humidité est dans 45–65 % et que la dette d'aération ne dépasse pas le seuil. Si l'objet est déplacé, le processus se met en pause.
- `turnPhysicalCompostBatch` est une opération manuelle autoritaire : acteur à portée et ligne de vue, même sac dans le yard, stade retournable, attente suffisante, un retournement par lot/tick, véritable ItemEntity avec définition taguée `tool:garden`, conteneur d'outil accessible à l'acteur, outil non réservé et durabilité disponible. La commande écrit reçu idempotent, event `CompostBatchTurned`, augmente `turnCount`, remet la dette à zéro et use réellement l'outil `outil_jardin`.
- La provenance de l'output et des inputs est examinée. Les tags `compost-contaminant` et `compost-rejected` ainsi que les traces de provenance `contaminant:*` / `contamination:*` définissent `clean`, `trace`, `contaminated` ou `rejected`. Les grades `contaminated`/`rejected` sont mis en `quarantined` ; aucun retournement, collecte ou épandage n'est permis. La dépollution et la destruction encadrée ne sont pas encore implémentées.
- Migration de compatibilité : un ancien sac physique sans entrée de batch reçoit `legacy: true`, grade `clean` et stade `mature`. Ne jamais supprimer ni immobiliser les stocks historiques des saves v14. `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` restent inchangés.
- **Limites à la livraison preview.25 :** l'humidité était issue de la recette, sans ressource eau physique ; le lot hors 45–65 % stagnait plutôt que de recevoir de l'eau magique. Cette limite d'irrigation a été partiellement levée en preview.26 (section suivante). Le retournement reste commandé par BUD ; l'affectation autonome d'un travailleur PNJ demeure à faire.

## Eau et contrôle d'humidité — preview.26

- Le puits `basse-rive-compost-well` est un nœud de ressource environnemental fini (réserve initiale 4 000 ml sur monde neuf, capacité 12 000 ml, recharge de 125 ml par tick). Il ne s'agit pas d'un stock marchand ni d'un item caché. Une sauvegarde v14 qui possède déjà `organicCompost` reçoit un nœud vide à la migration ; elle ne reçoit pas les 4 L de départ d'un monde neuf.
- `drawPhysicalCompostWater` vérifie acteur, portée, ligne de vue, volume disponible, conteneur autorisé et capacités massique/volumique. Le débit produit un `ItemEntity` `eau_compost_physique`, quantité exprimée en ml (1 ml = 1 g et 0,001 L), avec provenance `world-node:*`; le puits est débité dans la même transaction. Rejeu idempotent, reçu et événement `CompostWaterDrawn` obligatoires.
- `hydratePhysicalCompostBatch` ne fonctionne que sur le même sac physique au buffer de maturation, au stade actif/curing, non contaminé, et avec de l'eau réellement portée dans un conteneur accessible. Le volume requis est calculé à partir des masses sèches/eau par portion pour atteindre 58 % (granularité ml entière, donc léger dépassement possible). L'eau consommée quitte son ItemEntity et augmente `massKgPerUnit` du sac de compost ; l'événement `CompostBatchHydrated` enregistre un bilan conservé. `getContainerLoad`, transfert et scheduler utilisent cette masse dynamique.
- Le réapprovisionnement naturel est déclenché sur world ticks par `advancePhysicalOrganicCompostBatches` et journalisé par `CompostWaterSourceRecharged`. Aucun stock d'eau n'est généré par `useFrame`. Le puits et son accès ont un collider partagé par Rapier, la navigation piétonne et la ligne de vue.
- Le contrôleur `E` au puits remplit 1 L ; à l'étal du composteur, `E` arrose d'abord le lot actif si une eau réelle est portée et que son humidité est inférieure à 58 %, sinon il garde l'opération de retournement existante.
- `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` restent inchangés ; le registre eau/compost est additif.

### Limites explicites après preview.26

Le puisage et l'arrosage sont opérables par BUD. Le retournement autonome par un résident, la quarantaine avec retrait/destruction contrôlée, le réseau de distribution de compost vers les trois villages et la gestion de ruissellement/évaporation restent à faire. Le puits de cette tranche est un nœud source fini avec recharge de suintement déterministe, pas encore un système hydrologique complet.

## Tests obligatoires

Exécuter `npm run check:physical-organic-compost`, `npm run check:physical-organic-compost-management`, `npm run check:physical-organic-compost-water`, `npm run check:physical-workstation-supply`, `npm run check:physical-hemp-seed-chain`, `npm run check:physical-household-food`, `npm run check:physical-household-food-store`, `npm run check:physical-agriculture`, `npm run check:physical-agriculture-store`, `npm run check:pedestrian-navigation`, `npm run check:residents`, `npm run check:simulation-types`, `npm run check:skills`, `npm run check:docs` et `npm run check:version`.

Le test compost vérifie les cinq recettes alternatives, la collecte physique multi-sources, l'identité/provenance, le bilan matière, les work orders temporisés, l'absence de failures cachées, l'application au sol, l'événement et le replay idempotent.
