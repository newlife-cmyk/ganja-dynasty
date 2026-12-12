## Preview.41 — maintenance industrielle persistante

- `npm run check:physical-lime-machine-maintenance` : 74 assertions ; taux d'usure quatre machines, dégradation, panne, pause avec réservations intactes, maintenance réelle par Mireille, pièce/clé physiques, retour d'outil, save/load et reprise sans doublon.
- `npm run check:skills` : 39 canoniques, pack source 60/60, profil `lime-industrial-maintenance-resilience` (18 skills / 22 modules) et reçu complet.
- `npm run check:simulation-types` : TypeScript strict simulation PASS.
- `npm run check:version` : contrat package/runtime/HUD/bootstrap/benchmark 5/5.
- `npm run check:026-rebuild` : 2 205 assertions et 182 fichiers TypeScript/TSX transpilés. `check:docs` : 475 liens locaux / 400 fichiers, aucun cassé.
- Le test dédié est obligatoire dans `check:all` et `check:lime-preview41`. Non-régressions validées : chaux 117, quarantaine 95, traitement v40 60, champ→liant 81, champ→combustible 44 ; chanvre 252 ; construction/mur/maçons 27/30/24 ; compost/ouvriers/eau 33/37/22 ; agriculture/store 47/41 ; core/commands 50/143 ; scheduler/supply 11/27 ; repas/store/pose 142/37/105, achats 39, biens/store 55/21.
- `npm test` échoue (`vitest: not found`) ; `npm run build` s’arrête à `tsc -b` faute de Zustand, React, R3F/Drei, Three.js et Vite. Aucun bundling, Netlify ou navigateur/WebGL certifié.

## Preview.40 — reconditionnement de la biomasse

- `npm run check:physical-lime-fuel-treatment` : 60 assertions, séchage, re-mesure, libération au four, compost réel, rebut, capacité et save/replay.
- Non-régressions : quarantaine 95 ; industrie 117 ; champ→liant 81 ; champ→combustible 44 ; compost 33 ; travailleurs 37 ; eau 22.
- TypeScript strict simulation PASS ; `check:skills` confirme 39 skills et pack source 60/60.

## Preview.39 — quarantaine du combustible biomasse

- `npm run check:physical-lime-fuel-quarantine` : 95 assertions ; migration additive idempotente depuis une save preview.38, phases en transit/bloquée et raison bornée ; profils absents/invalides, mauvais type, humidité/contamination excessives, matière sèche/PCI insuffisants, lots conformes exclus, planification A*, même ItemEntity/provenance, events idempotents, JSON round-trip, capacité de quarantaine pleine et absence de débit partiel.
- `npm run check:026-rebuild` : 2 190 assertions ; 181 TS/TSX transpilés, incluant version preview.39, automatisation, enregistrements, HUD et projection 3D.
- Release preview.39 : carrière/four 117 ; champ→combustible 44 ; chaîne champ→liant 81 ; filière chanvre 252 ; construction 27+30+24 ; compost 33+26+22+37 ; agriculture 47/store 41 ; graines 33 ; papeterie 19 ; marché chanvrier 39 ; monde physique 50/commandes 143/scheduler 11/ravitaillement 27 ; foyers repas 142/store 37/pose 105, achats 39, biens 55/store 21.
- TypeScript strict simulation ; version 5/5 ; skills 39 canoniques + pack 60/60 et reçu actif ; PlayCanvas 42/42 ; docs 475 liens valides/395 fichiers ; assets 36 PBR + 4 GLB.
- `npm test` et build Vite non validés : Vitest et dépendances applicatives absents ; aucun navigateur/WebGL ou build Netlify revendiqué.

# Contrat — objets physiques, inventaires et interactions universelles

**Statut :** cible normative. L'inventaire joueur actuel reste `id + count` et le ledger physique demeure partiel.
**Principe joueur :** tout objet annoncé comme récupérable, utilisable, transportable, vendable, consommable ou installable existe réellement dans la simulation et possède une représentation adaptée dans le monde.

## 1. Pas de « nombre magique »

Un item affiché dans le HUD ne peut pas être un nombre indépendant du monde. Il représente :

- soit une instance unique (outil, arme, vêtement, pièce, artefact, meuble, machine portative) ;
- soit une stack/lot homogène (fibres, graines, farine, nourriture, ferraille, feuilles, compost) ;
- soit un agrégat explicitement non manipulable (population d'insectes, ressources de paysage très denses, statistiques d'un marché lointain). Un agrégat ne doit pas être présenté comme un objet que BUD peut saisir individuellement.

La quantité, l'identité, l'emplacement et le propriétaire viennent d'un seul modèle d'état. Le HUD, le mesh, l'animation et le diagnostic ne créent pas un deuxième stock.

## 2. Définition, instance et stack

### ItemDefinition — donnée de catalogue immuable

```ts
interface ItemDefinition {
  definitionId: string;
  schemaVersion: number;
  category: 'resource' | 'tool' | 'equipment' | 'food' | 'ingredient' | 'product' | 'quest' | 'component';
  stackPolicy: 'unique' | 'homogeneous-lot' | 'bulk';
  maxStack: number;
  massGramsPerUnit: number;
  volumeCm3PerUnit: number;
  tags: string[];
  allowedActions: string[];
  visualProfileId: string;
  collisionProfileId: string;
  storageProfileId: string;
  decayProfileId?: string;
  /** Simulation ticks before the food item spoils; required for perishable food. */
  shelfLifeTicks?: number;
  /** Hunger points restored per unit by the food-consumption service. */
  nutrition?: number;
  durabilityMax?: number;
  equipmentSlot?: string;
}
```

La définition décrit ce qu'est l'objet et ses règles, pas une présence dans le monde.

### ItemEntity — l'objet possédé/placé

```ts
interface ItemEntity {
  entityId: string;                // UUID ou ID stable déterministe d'instance
  definitionId: string;
  quantity: number;                // entière, >0
  ownerId: string;
  parentContainerId: string | null;
  worldTransformId: string | null;  // référence à une transform d'entité mondiale si au sol
  state: 'world' | 'contained' | 'carried' | 'equipped' | 'reserved' | 'in_transit' | 'installed' | 'consumed' | 'destroyed';
  lotId?: string;                  // traçabilité matière si applicable
  quality?: Record<string, number | string | boolean>;
  conditionPpm?: number;
  durability?: number;
  foodFreshness?: { producedTick: number; expiresAtTick: number; spoiledAtTick?: number; originalDefinitionId?: string };
  reservedQuantity: number;
  createdAtTick: number;
  updatedAtTick: number;
  version: number;
}
```

Un outil unique a quantité 1 et son propre ID. Deux haches semblables peuvent avoir durabilité, provenance, propriétaire et histoire différentes. Une matière empilable ne crée pas 1 000 entités pour 1 000 graines : elle crée une ou plusieurs stacks homogènes avec un `entityId` de stack et un `lotId`.

## 3. Conteneur : la seule vérité d'un inventaire

Tout emplacement de possession est un conteneur métier : sac de BUD, inventaire d'un PNJ, coffre, rayon, étal, wagon, panier, buffer d'entrée/sortie d'une machine, quai ou dépôt.

```ts
interface ContainerEntity {
  containerId: string;
  ownerEntityId: string;
  kind: 'backpack' | 'npc-pack' | 'chest' | 'shelf' | 'market-stall' | 'cart' | 'basket' | 'machine-input' | 'machine-output' | 'warehouse-bin' | 'loading-bay';
  capacityMassGrams: number;
  capacityVolumeCm3: number;
  slotCapacity: number;
  acceptedTags?: string[];
  itemEntityIds: string[];
}
```

Règles :
- Un item contenu référence un seul conteneur ; un conteneur référence uniquement ses enfants.
- L'emplacement du conteneur détermine l'emplacement des contenus, sauf slot/socket explicitement spatialisé.
- Chaque conteneur a capacité, propriétaire, règles d'acceptation et accès.
- Une caisse visible doit représenter le conteneur correspondant. Son inventaire n'est jamais un autre stock.
- BUD et les PNJ ont poids, volume, emplacements et poches/equipement ; le rangement doit devenir un choix utile, pas un menu fictif.

## 4. Localisation physique et représentation

| État | Représentation monde |
|---|---|
| `world` | Mesh/instance visible au bon transform ; collider/raycast suivant l'objet ; interaction directe. |
| `contained` dans sac | Icône/HUD du sac ; modèle porté du sac ; aucun mesh libre en doublon. |
| `contained` dans coffre/rayon | Visuel de contenu/piles ou container plein, lié à l'ID des stacks. |
| `carried` par PNJ | Socket/main/épaule/panier lié à l'ItemEntity/cargo et à la phase de tâche. |
| `equipped` | Slot d'équipement du personnage et stats provenant de la même instance. |
| `in_transit` | Même cargo lié à la charrette/convoi ; statut et ETA pilotés par la simulation. |
| `installed` | Pièce liée au socket/composant du bâtiment/machine, avec état réparé/usé. |
| `consumed` / `destroyed` | Pas de mesh actif ; événement, motif et bilan conservés. |

Le nombre de meshes est optimisé par instancing, batching ou piles stylisées. La quantité d'entités métier n'est pas obligatoirement égale au nombre de meshes. La représentation ne perd jamais l'ID métier.

## 5. Déplacement, split, merge et consommation

Chaque opération utilise un `commandId`, un acteur, source, destination, quantité, version attendue et motif.

- `Move` : transfère le même item/stack ; ne copie jamais.
- `Split` : crée un nouvel ID pour une portion ; origine/lot/qualité sont conservés et les quantités s'additionnent exactement.
- `Merge` : seulement si définition, lot/provenance, qualité, état, propriétaire et contraintes de stack sont compatibles.
- `Reserve` : bloque une quantité pour une tâche, sans la retirer du conteneur. Une réservation liée à un ordre de travail actif ne peut être déplacée, déposée, consommée ou libérée par les commandes génériques ; seul le workflow du job peut la dépenser ou l'annuler.
- `Consume` : supprime la quantité après validation de la tâche ; journalise le consommateur.
- `Transform` : crée des sorties reliées aux lots parents, aux quantités consommées, aux pertes et aux coproduits.
- `Equip` / `Install` : change le parent vers un slot/socket, sans duplication.
- `Drop` : déplace du conteneur vers un transform monde ; raycast/collider et interaction sont activés.

Une transaction multi-objets est préparée, vérifiée, puis commise en une seule mutation. Si une seule précondition échoue, tout est annulé. Une même commande rejouée retourne son reçu antérieur sans répéter la mutation.

### Contrat de production déjà exécutable dans le noyau isolé

`start-work-order` crée un `PhysicalWorkOrder` dans le snapshot et réserve atomiquement chaque stack d'intrant, chaque outil individuel non-stackable et la masse/volume/slots de sortie attendus. La durée cible est exprimée en ticks de simulation (`durationTicks × batchCount`). Les transferts de conteneurs tiennent compte de la capacité déjà réservée ; ils ne peuvent pas remplir un buffer et bloquer une machine déjà engagée. `cancel-work-order` libère les verrous sans consommer les matières. `complete-recipe` n'est autorisée qu'à l'échéance, consomme les réservations de son propre job, use l'outil et crée les sorties/lot/provenance atomiquement.

Ce workflow est maintenant intégré comme verticale runtime dans le store, le dispatcher autonome et la sauvegarde additive v14 pour l'établi de réparation et les sept postes de graines de chanvre. Le service de repas des foyers est aussi persisté en preview.18. Cela ne constitue pas une migration universelle : chaque poste, tâche PNJ, interaction HUD et filière régionale doit encore être raccordé au même runtime/command layer avant de déclarer une couverture globale.

## 6. Interaction universelle

Un objet interactif expose un profil déclaratif :

```ts
interface InteractionProfile {
  interactionId: string;
  verb: string;
  targetTags: string[];
  maxRangeMeters: number;
  requiresLineOfSight: boolean;
  requiredToolTags?: string[];
  durationTicks: number;
  staminaCost?: number;
  preconditionIds: string[];
  resultCommandId: string;
  animationId: string;
  audioCueId: string;
  promptKey: string;
}
```

Le système de focus détecte l'entité exacte (raycast ou proximité). L'UI affiche les actions permises. Au clic/touche, elle envoie une commande. Le domaine revalide portée, vue, outil, accès, état et quantité avant de muter.

Exemples : inspecter, ramasser, ouvrir, déplacer, équiper, utiliser sur une cible, réparer, récolter, arroser, tailler, alimenter une machine, démarrer/arrêter, charger, décharger, acheter, vendre, signer, examiner un lot, parler, aider, fouiller, démonter.

Il ne doit pas exister un `onClick` qui attribue directement un item ou de la monnaie. Un composant React peut émettre l'intention, mais le Command Gateway applique la règle.

## 7. Outils et usages réels

Un outil est un item unique ou un stack durable :
- possède une durabilité, un poids, une famille d'usage et des compatibilités ;
- est équipé ou détenu par l'acteur réalisant la tâche ;
- perd de la durabilité lors d'une action validée ;
- peut être usé, cassé, réparé, prêté ou rangé ;
- bloque une tâche si absent/insuffisant, avec diagnostic.

Les PNJ utilisent les outils de leur conteneur ou un outil assigné au poste ; le système ne suppose pas qu'un outil invisible apparaît dans leurs mains.

## 8. Ressources naturelles et cultures

Une parcelle, une plante, un arbre, un gisement et une ruine sont des entités de monde avec identité, emplacement, état et possibilités d'interaction. Les plantes ont stades de croissance, besoin en eau/lumière/sol, état phytosanitaire, maturité et récolte. La récolte est un événement qui crée un lot physique à l'emplacement de coupe ou dans le panier du récolteur, puis le transport démarre réellement.

Les plantes très nombreuses peuvent être instanciées visuellement ; leur état individuel/parcel-level reste stocké dans la simulation. Ne pas représenter un champ récolté comme encore mûr après le changement de LOD.

## 9. Bâtiments et machines

Un bâtiment est une entité persistante avec empreinte, accès, propriétaire, état, maintenance et sockets. Il expose des sous-entités : stockages, postes, buffers machine, zones de travail, portes, colliders, points d'entrée et sorties de chargement.

Une machine a état d'usure, énergie/carburant si nécessaire, recette autorisée, outil/maintenance, cadence, entrée, sortie et déchets. Elle ne produit pas simplement parce que son mesh joue une animation.

## 10. Cibles UI et feedback

- L'inventaire UI est une vue paginée du conteneur réel.
- Un tooltip indique qualité, condition, masse, volume, lot et propriétaire si pertinent.
- Un panneau de stockage montre contenu et accès du coffre réel.
- La machine montre ses slots physiques, sa tâche, ses blocages et le temps restant.
- Le HUD de cargo montre les vrais objets et leur destination.
- Toute action jouée a retour visuel, audio, haptique optionnel, journal et résultat lisible.

## 11. Sauvegarde et migration

Les items, conteneurs, relations parent-enfant, tâches et événements sont persistés par IDs stables. Un chargement vérifie unicité, absence de référence orpheline, parent unique, quantités, réservations, capacités et état autorisé.

La migration de l'inventaire v14 `id + count` ne doit pas inventer l'emplacement exact ou la provenance. Elle peut créer un conteneur de sac et des stacks de migration avec `provenanceStatus='legacy-unknown'`, tout en gardant une sauvegarde précédente. Les stocks agrégés existants reçoivent leurs IDs uniquement à la frontière de conversion, jamais en parallèle avec l'ancienne source de vérité.

## 12. Tests non négociables

- aucun item dupliqué entre sac, sol, dépôt, machine et cargo ;
- une et une seule relation de parent/emplacement pour tout item actif ;
- split/merge conserve quantité, masse, qualité et provenance ;
- capacité masse/volume/slots respectée ;
- item au sol cliquable seulement à portée/avec accès ;
- item en sac n'est pas cliquable au sol ;
- objet porté suit le bon socket et disparaît de sa source ;
- consommation/production et coproduits conservent le bilan ;
- retry de commande ne double ni item ni paiement ;
- save/reload préserve les positions, conteneurs et tâches en transit ;
- LOD proche/lointain conserve les résultats et le cargo ;
- désactivation du renderer n'affecte pas la simulation.


## Intégrité du catalogue

Chaque ItemDefinition active doit déclarer unités, politique de stack, propriétés, source(s), usage(s), profil visuel, règle de stockage et affordances si manipulable. Une définition de catalogue ne constitue pas un objet spawn ou un stock. Voir [`content-catalog-and-recipe-contracts.md`](docs/architecture/content-catalog-and-recipe-contracts.md) pour les schémas Recipe/Building/Job/Interaction/Quest et les validations de cohérence.


## État d'implémentation observé — preview.15

La première verticale Basse-Rive/Serre 7 est intégrée dans le store, le HUD, les projections 3D et le save v14 via `physicalWorld.schemaVersion=1`. Les IDs migrés (`ferraille`, `capsule_graines`, `kit_reparation`) ne doivent plus être recréés dans `inventory: id + count`. Le parcours et ses limites sont détaillés dans [`basse-rive-physical-repair-slice.md`](docs/architecture/basse-rive-physical-repair-slice.md). L'architecture universelle de cette page reste la cible pour les autres items ; ne pas confondre cette tranche avec la migration de tous les items, PNJ, stocks et contrats.


## Extension physique de la première quête — 11 décembre 2026

### Intégration runtime

- Capsule de Serre 7 et palette de ferraille Basse-Rive sont des entités physiques localisées. Le ramassage garde le même ID dans `bud-backpack`; les stacks legacy v14 migrent avec provenance explicite.
- L'inventaire HUD est une projection en lecture seule du sac physique + legacy non migré, sans miroir pour les trois définitions migrees.
- L'établi de réparation possède buffer d'entrée, sortie, outils et work order ; les intrants, clé et capacité de sortie sont réservés. La recette attend deux heures logiques, use la clé et crée le kit sur le plateau.
- Le kit est ramassé séparément puis déplacé dans le socket du relais. L'état visuel du relais et la progression de quête suivent l'installation effective.
- `SaveData.physicalWorld` est un champ additif `schemaVersion=1` ; `SAVE_VERSION=14` reste inchangée. Les anciennes sauvegardes partielles réduisent le node monde au reliquat afin de ne pas dupliquer les unités déjà dans l'inventaire.

### Contrôles

- `check:physical-world-core` : 50 assertions ; `check:physical-world-commands` : 142 ; `check:basse-rive-physical-loop` : 62 assertions headless, incluant la sauvegarde d'un work order actif, BUD éloigné et la complétion automatique de l'établi.
- `check:simulation-types` passe ; `store.ts` et `saveGame.ts` compilent strictement avec une déclaration temporaire de types Zustand.
- Tests Vitest ajoutés/actualisés dans `saveGame.test.ts`, `progression.test.ts` et `worldTransactions.test.ts`, mais non exécutés : l'installation des dépendances a expiré sans créer de `node_modules` ni de lockfile.
- Aucun build Vite/Netlify ni test navigateur de cette verticale n'est revendiqué. `SAVE_VERSION=14` et `GAME_VERSION=0.12.3-preview.15` inchangés.

### Limites de migration

Les autres IDs restent dans l'inventaire historique ; les PNJ ne prennent pas encore des items via ce noyau. Le contrôleur d'établi termine automatiquement le work order à l'échéance, même si BUD quitte le quartier ; ce contrôleur n'est pas encore un worker PNJ qui collecte, transporte et livre. Les helpers génériques `addItem/removeItem` refusent les trois IDs migrés pour empêcher leur recréation en compteur legacy. La pousse visuelle de Serre 7 dépend encore de l'ancien flag de progression. La prochaine étape est le catalogue et le gateway génériques, puis un worker autonome sur une filière industrielle complète.


## Première verticale items physiques reliée au runtime — preview.15

- `npm run check:physical-world-core` : 50 assertions.
- `npm run check:physical-world-commands` : 142 assertions.
- `npm run check:basse-rive-physical-loop` : 62 assertions de bout en bout, dont la fin automatique du work order à l'échéance lorsque BUD est hors secteur, save/reload pendant l'ordre et diagnostic si le contrôleur machine est absent.
- `npm run check:simulation-types` : TypeScript strict sur les modules simulation.
- `tsc` strict ciblé sur `src/core/store.ts`, `src/systems/save/saveGame.ts` et `src/core/types.ts` via `/tmp/ganja-zustand-stub.d.ts` : passé.
- `src/tests/saveGame.test.ts`, `progression.test.ts`, `worldTransactions.test.ts` étendus ; Vitest non exécuté, dépendances absentes.
- `npm install --no-audit --no-fund` tenté avec timeout 120s : installation incomplète, aucun lockfile/node_modules utile généré.
- Pas de `npm run build`, build Netlify ou validation navigateur réalisée dans cette session.
- État runtime réel et limites : `docs/architecture/basse-rive-physical-repair-slice.md`.


## Extension automatique des work orders physiques — 11 décembre 2026

- `physicalWorldAutomation.ts` avance le tick logique et termine les work orders arrivés à échéance en appelant la même commande autoritaire `complete-recipe` via un contrôleur `automation:<workstationId>` autorisé et persisté.
- Basse-Rive : l'établi termine le kit sans présence de BUD ; le kit apparaît dans son buffer. Un contrôleur absent laisse le travail actif et signale `AUTOMATION_ACTOR_MISSING`.
- La projection de la clé et l'animation d'activité lisent l'item/réservation/work order ; elles ne déclenchent aucune transaction.
- `check:basse-rive-physical-loop` : 62 assertions, dont save/reload d'un work order actif, BUD éloigné, échéance automatique, sortie physique et chemin d'échec.
- Rapport : [`BUILD_REPORT-PHYSICAL-AUTOMATION.md`](BUILD_REPORT-PHYSICAL-AUTOMATION.md).
- Vitest non exécuté (`vitest` absent) ; build Vite non validé faute de dépendances React/Zustand/Three/Vite ; pas de navigateur/Netlify.

## PNJ transporteur physique — preview.15

- `npm run check:physical-courier` : 62 assertions headless. Affectation dispatcher, A*, réserve, save/reload au milieu du trajet, pickup même ItemEntity, panier possédé, buffer plein / blocage / retry, livraison même ID, consommation downstream après preuve de livraison, stack partiel / child ID / reliquat source, migration additive.
- `npm run check:physical-courier-store` : 23 assertions headless du store compilé TypeScript avec stub Zustand. Capsule Serre 7, début de quête, Mireille qui livre, recette qui prend les intrants répartis sac/buffer, work order auto, kit, installation physique et quête complete.
- `npm run check:simulation-types` et tsc strict ciblé `store.ts` / `saveGame.ts` avec stub Zustand : passent.
- Les commandes et régressions workspace ont été rejouées ; détails dans `BUILD_REPORT-PHYSICAL-COURIER.md`.
- Limite : ces contrôles ne sont pas Vitest, ne produisent pas un bundle Vite et ne remplacent pas un vrai parcours navigateur. Dépendances UI/Vite/Vitest absentes dans l'environnement.


## Preview.17 — commerce physique et cuisine chanvrière

- `npm run check:physical-hemp-market` : vente/achat partiel, paiements entiers, idempotence, provenance, transport PNJ depuis l’étal, cuisine auto-ravitaillée, galette, résidu de cuisine, consommation physique et round-trip JSON.
- `npm run check:physical-hemp-seed-chain` : régression de la filière graines avec les sept postes, dont la cuisine ; vérifier que la cuisine ne bloque pas les flux internes huile/protéines.
- `npm run check:simulation-types` : compilation stricte des modules de simulation.


## Implémentation active preview.18 — portée et limites

La cible ci-dessus reste normative. Le code n'en réalise qu'une partie, avec les verticales suivantes :

| Verticale | État livré | Limite à garder visible |
|---|---|---|
| Repair bench / relais | ferraille, capsule, kit, outil, socket, tâche Mireille, transfert, work order, reçu et sauvegarde physique | interactions historiques et inventaire générique encore hybrides |
| Agriculture chanvre | graine brute, semence protégée, parcelle, crop, récolte duale tige/graines et lots | autres cultures et parcelles/régions non migrées |
| Graines | nettoyage/séchage, décorticage, cœurs, coques, huile, beurre, tourteau, farines et fines | débouchés commerciaux/cuisine encore partiels et certaines pertes spécifiques à enrichir |
| Cuisine/commerce | marché local physique, vente/achat de lots, cuisine de galette, coproduit et achat/consommation BUD | pas de clientèle complète, restauration publique et commerce global multi-régions |
| Foyers Basse-Rive | garde-manger 3D interactif, faim/santé/repas persistés, livraison Mireille, journeys A*, plateaux physiques, assise et consommation PNJ, fraîcheur/péremption, wallets et achats payés | achats autonomes encore limités aux denrées ; pas encore de catalogue ménage complet pour outils, vêtements, matériaux et biens chanvriers ; pas de commerce non-alimentaire multi-villages |
| Automatisation | un dispatcher partagé pour les transports ateliers et repas ; capacité source/destination réservée | pool de travailleurs, horaires, outils et charrettes à généraliser à toute la population/industrie |

`check:physical-household-food` valide maintenant les 16 places, les 80 corridors A*, le pickup et le retour, le plateau physique posé sur le couvert, le point d'interaction accessible et la consommation du même `ItemEntity`. `check:physical-household-food-store` compile store/save avec un stub Zustand et couvre `advanceWorldHour`, la consommation, la projection des besoins et l'absence du double service agrégé pour Basse-Rive. Ces tests headless ne remplacent pas un test de navigation/animation navigateur.

Tout objet physique contenant de la nourriture doit déclarer les tags `food` et `perishable`, un `shelfLifeTicks` et une `nutrition` cohérents. L'item créé reçoit `foodFreshness`; l'expiration ne supprime pas l'ItemEntity : elle le transforme en définition organique de même masse/volume et supprime dans la même mutation son annonce de marché si elle existe. Le composteur aval doit réserver et consommer ces déchets, jamais les supprimer silencieusement.


## Preview.23 — assise et présentation du repas des résidents

- `npm run check:physical-household-food` : 142 assertions ; garde-manger/repas A*, arrivée, plateau physique posé sur la table avec interaction depuis le siège, consommation et retour.
- `npm run check:physical-household-food-store` : 37 assertions ; ouverture, portée, projection et absence de mutation de stock par l'inspection.
- `npm run check:physical-household-purchases` : 39 assertions ; comptes partagés, checkout physique, item porté, dépôt garde-manger et ration fallback.
- `npm run check:villager-meal-pose` : 105 assertions ; blend debout/assis, hanches/genoux/coudes, 16 placements de banc, caps et positions d'assiettes.
- `npm run check:physical-hemp-market` : 39 assertions ; transactions et transferts du marché/cuisine.
- `npm run check:physical-hauling-scheduler` : 11 assertions ; worker, réservation de capacité et concurrence.
- `npm run check:simulation-types`, `check:version`, `check:skills` et `check:docs` passent.
- Le build Vite, Vitest complet et le rendu en navigateur ne sont pas certifiés : `node_modules/` demeure absent de l'archive de départ.

## Preview.24 — commerce physique des biens des foyers

- `node tools/verify-physical-household-goods.mjs` : 45 assertions ; calendrier saisonnier, arrondis entiers, coefficients qualité/saison, classification des objets réels (dont huile pressée), catalogue sans fabrication de stock, infrastructures cinq foyers/sacs, financement depuis la trésorerie existante, ventes producteur et snapshot d'audit, demande par taille de foyer, wallet partagé, checkout après arrivée A*, trajet retour, conservation de l'ItemEntity, dépôt coffre, sauvegarde JSON et idempotence.
- `node tools/verify-physical-household-goods-store.mjs` : 16 assertions ; compilation stricte store/save, démarrage avec étal vide, conteneurs et paniers, action BUD vers le bon marché, projection de l'étal/coffres, interaction `E`, terminal HUD et historique.
- `node tools/verify-physical-agriculture-store.mjs` : 41 assertions ; culture, récolte, huile réelle de presse, vente de la même instance au magasin des foyers, portefeuille et sauvegarde.
- Régressions ciblées passées : achats foyer 39, repas 142, store repas 37, marché chanvrier 39, scheduler transport 11, compost 29, agriculture 47, filière graines 33, pose repas 105.
- TypeScript strict des modules simulation ; transpilation/syntaxe TSX `HUD.tsx` et `GreenDistrict.tsx` ; contrat version 5/5 ; 34 skills valides ; 243 liens Markdown valides sur 157 fichiers ; intégrité Three.js 43 ; adaptation graphique 28 ; budget animations 13 ; migration PlayCanvas 42/42.
- Un test agricole-store a d'abord révélé une attente obsolète (ancienne destination du produit huile) : elle a été mise à jour pour refléter explicitement le nouveau marché biens, puis ses 41 assertions ont passé.
- Limites : `node_modules/` absent. Le test Vitest complet, le build Vite/Netlify et le parcours réel navigateur ne sont pas déclarés validés. Les catégories cataloguées n'ont pas toutes leurs chaînes de production ; aucun article n'est injecté pour combler ce manque.


## Preview.26 — eau physique et hydratation du compost

- `npm run check:physical-organic-compost-water` : **22 assertions** — source finie/recharge, absence de stock magique, portée, puisage idempotent, ItemEntity transportable, hydratation du lot réel, masse transférée, bilan conservé en aval, refus atomique si l'eau manque, migration save v14 sans réserve gratuite et round-trip JSON.
- `npm run check:physical-organic-compost` : 33 ; `check:physical-organic-compost-management` : 26 ; `check:simulation-types` : TypeScript strict simulation.
- Régressions ciblées : core 50, commandes 142, boucle Basse-Rive 62, coursier 62/store 24, scheduler 11, workstation supply 27, navigation 29, agriculture 47/store 41, graines 33, marché chanvrier 39, achats foyer 39, nourriture foyer 142/store 37, biens foyer 45/store 21, pose repas 105, résidents 754.
- Contrôles transversaux : skills 34, docs 245 liens valides/157 fichiers Markdown, version 5/5, render integrity 43, adaptive graphics 28, animation budget 13, PlayCanvas 42/42, runtime diagnostics 76 ; parsing syntaxique TS/TSX passé sur les neuf fichiers source modifiés ; store/save strict ciblé avec stub de type Zustand.
- `npm test` ne démarre pas : `vitest: not found`. `npm run build` échoue à l'étape `tsc -b` faute de paquets/types (`zustand`, React, Three.js, Vite, plugin React) ; les erreurs d'inférence JSX/store suivent les types manquants. `node_modules/` ne contient que des fichiers `.tmp` tsbuildinfo (20 Ko) et aucun `package-lock.json`. Pas de build Vite/Netlify, navigateur ou WebGL validé.
- `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` restent inchangés.


## Preview.27 — travailleurs autonomes du compost

- `node tools/verify-physical-organic-compost-workers.mjs` / `npm run check:physical-organic-compost-workers` : 36 assertions ; compile TypeScript strict de `src/simulation/*.ts`, absence de stock de matériel à la migration, ordres d'hydratation/retournement, emprunt/retour des mêmes ID, usure, réserve du puits et recharge, verrou de lot, quarantaine, sur-humidité, exclusion des résidents, avis et round-trip JSON.
- `src/world/GreenDistrict.tsx` et `src/ui/HUD.tsx` : transpilation TSX syntaxique vérifiée ; le build applicatif complet reste séparé et dépend des modules installés.
- Le puisage exactement consommé conserve l'ItemEntity à l'état `consumed` avec sa quantité historique (contrat commun des commandes physiques) ; aucune quantité nulle ne reste dans le registre.


## Preview.28 — première chaîne physique des tiges de chanvre

- `node tools/verify-physical-hemp-stalk-chain.mjs` : 41 assertions ; récolte réelle, 15 transports, trois recettes (rouissage/séchage/teillage), 4 coproduits physiques, masse 0.36 kg conservée au teillage, 0.54 kg perte de séchage explicite, provenance et sauvegarde JSON.
- `node tools/verify-physical-household-goods.mjs` : 49 assertions ; chaque coproduit reçoit des prix matériaux et la fibre longue réelle est vendue au marché sans recréation de l'item. Store : 16 assertions.
- Régressions passées : graines 33, agriculture 47/store 41, workstation supply 27, marché chanvrier 39, achats foyer 39, compost 33/26/22/36, noyau physique 50/commandes 142, navigation 29, résidents 754, nourriture foyer 142/store 37.
- Contrôles : TypeScript strict simulation, version 5/5, skills 34, docs 252 liens/162 fichiers, layout logistique, rendu 43, graphismes adaptatifs 28, animation 13, PlayCanvas 42/42.
- `npm test` non exécutable (`vitest: not found`). `npm run build` bloqué en `tsc -b` par les dépendances/types absents (`zustand`, React, Three.js, Vite). Aucun build ou test navigateur/WebGL revendiqué.


## Preview.29 — cassage, scutching, hackling et profils fibre

- `node tools/verify-physical-hemp-stalk-chain.mjs` : 114 assertions ; vraie culture et récolte de deux lots, cinq recettes physiques par lot, 25 hauls, buffers bornés, recipe legacy retenue, intermédiaires bast consommés par les étapes suivantes, sept fractions finales, bilan massique par étape, profils fibres P10/moyenne/P90 et classement A/B/C, marché, invariants et round-trip JSON.
- `node tools/verify-physical-household-goods.mjs` étendu pour les IDs cassage/scutching/hackling, les prix du marché et la vente du même ItemEntity de fibre longue grade A.
- `npm run check:simulation-types`, version (5/5), skills (34), docs (246/164), rendu (43), graphismes (22), adaptation (28), animation (13), PlayCanvas (42/42), nourriture (142/store 37) et pose repas (105) passent. `npm test` reste bloqué (`vitest: not found`), `npm run build` bloque sur les dépendances/types d’app manquants ; aucun test navigateur/WebGL.


## Preview.30 — filature et cordage physiques

- `node tools/verify-physical-hemp-stalk-chain.mjs` : 166 assertions ; deux lots de récolte réels ; 31 transports A* ; filature grade A et cordage fin ; fixture grade B pour fil standard/cordage standard ; grade C refusé ; profils, provenance, événements et bilan matière 0,720 kg contrôlés.
- `node tools/verify-physical-household-goods.mjs` : 52 assertions ; prix producteur/étal et catégories pour fibres, intermédiaires, fils, cordages et déchets.
- `node tools/verify-physical-household-goods-store.mjs` : 21 assertions ; dépôt/retrait du vrai ItemEntity, dépôt manuel grade B accepté et grade C refusé sans déplacement de l'objet.
- Régressions ciblées passées : workstation supply 27 ; hauling scheduler 11 ; physical core 50 ; world commands 142 ; household purchases 39 ; agriculture 47 / store 41 ; hemp seed 33 ; marché chanvrier 39 ; repas 142 / store 37 ; compost workers 36 / eau 22 ; coursier 62 / store-flow 24 ; pose repas 105.
- Contrôles transversaux passés : TypeScript strict simulation ; version 5/5 ; skills 34 ; docs 246 liens / 166 fichiers Markdown ; assets GLB/PBR/PNG ; preload 43 ; PlayCanvas 42/42 ; intégrité rendu 43 ; qualité graphique 22 ; adaptation 28 ; animation 13 ; diagnostics runtime 76.
- `npm test` reste non exécutable (`vitest: not found`). `npm run build` échoue à `tsc -b` car les dépendances/types d'application sont absents (`zustand`, React, Three/R3F, Vite, plugin React) ; aucun build Netlify ni test navigateur/WebGL n'est revendiqué.
- `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` inchangés ; magasin et nouveaux buffers ne sont pas préremplis ; le tissage, la confection, le cardage/papier des étoupes et les recettes de construction restent à développer.


## Preview.31 — cardage tow, pulpage et papier utilitaire physique

- `node tools/verify-physical-hemp-stalk-chain.mjs` : 232 assertions ; deux récoltes réelles, fibre/fil/cordage historiques de la verticale, cardage des deux sources d'étoupe, 600 ml d'eau physique puisée et déposée au réservoir, quatre lots de pâte, quatre opérations de formage, 12 feuilles A4 et quatre chutes, 32 transports cumulés, provenance, bilan, profils, invariants et round-trip JSON.
- `node tools/verify-physical-hemp-paper-contract.mjs` : 19 assertions isolées ; trois postes et buffers vides, quatre recettes, tow grade C accepté, fibre bast grade A rejetée, filtres pâte contamination/humidité, profil A4, réservoir et délégations d'eau communautaire.
- `node tools/verify-physical-household-goods.mjs` : 55 assertions ; prix achat/vente et catégorie matériaux pour tow cardé, fines, pâte, feuilles et chutes ; vente d'une feuille A4 au rayon matériaux en conservant le même ItemEntity et son profil. `verify-physical-household-goods-store.mjs` reste séparé.
- `npm run check:simulation-types` passe. Vitest global et build Vite doivent être rapportés séparément selon les dépendances installées ; pas de test navigateur/WebGL revendiqué.
- `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1` inchangés ; réservoir, stations et buffers partent vides. Les masses/grammages sont des paramètres gameplay, pas certifications ou rendements industriels. Le feutre, le papier recyclé, l'impression, le couchage, les additifs et la construction chanvre-chaux restent à développer.

## Preview.32 — chanvre-chaux

- `node tools/verify-physical-hemp-stalk-chain.mjs` — 251 assertions; real field crop → hurd cleaning → external binder + real water → mix → press → 28-tick cure → A* site delivery, save/load and mass balance.
- `node tools/verify-physical-hemp-construction.mjs` — 27 assertions: empty stations/reservoir/pallet/site staging, raw and clean hurd filters, contamination and binder grade rejection, real water quantity, wet/pressed/cured profiles, dimensions, curing loss and mass balance, market quotes, hauling destinations, resident ownership permissions, invariants, JSON round-trip and idempotent migration.
- `npm run check:simulation-types` — passed.
- `npm run check:version` — 5/5 passed.
- `node tools/verify-026-rebuild.mjs` — 2,160 assertions; 178 TS/TSX files transpiled without syntax errors.
- Targeted regressions: workstation supply 27; hemp market 39; household goods 55 + store 21; purchases 39; meals 142 + store 37; agriculture 47 + store 41; compost 33 + management 26 + water 22 + workers 36; physical core 50 + commands 142; render integrity 43, graphics 22, adaptive 28, animation 13 and PlayCanvas 42/42.
- `npm test` and `npm run build` not validated: missing local dependencies/lockfile; no browser/WebGL run.


## Preview.34 — ouvriers bâtisseurs autonomes

- `npm run check:physical-hemp-construction-workers` — 24 assertions : affectation de deux résidents disponibles, exclusion d'un résident indisponible, réservations d'un bloc/socket, A* depuis les positions résidentes, sauvegarde au milieu du trajet, transfert du même ItemEntity vers le panier, pose sur le socket réservé, rejeu idempotent, contention à un bloc, route bloquée sans perte de réservation, intégration avec l'orchestrateur.
- `npm run check:physical-hemp-construction` inclut désormais les tests matériaux (27), mur (30) et ouvriers bâtisseurs (24).
- `npm run check:physical-world-commands` — 143 assertions, dont rejeu d'un transfert avec l'empreinte historique pré-preview.34.


## Preview.38 — intégration champ → liant local

- `npm run check:physical-lime-full-chain-integration` : scénario authored neuf sans injection de matières premières/intermédiaires, cultures → combustible → carrière → concassage → eau réelle → four → slaking → broyage → palette. Vérifie atomicité et save/resume.
- `npm run check:skills` : profil `lime-field-fuel-to-binder`, 39 skills canoniques, pack source 60/60 et reçu de lecture actif.
