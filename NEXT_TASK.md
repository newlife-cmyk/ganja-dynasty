# NEXT TASK — première verticale d'objets physiques réellement interactifs

## Priorité 0 — `ferraille → kit de réparation → relais`

La recherche backend et l'audit du code imposent de commencer par une verticale courte, visible et vérifiable. Elle prouve les contrats du futur backend sans big-bang rewrite.

### Résultat joueur attendu

BUD découvre des pièces de ferraille dans Basse-Rive. Il les ramasse physiquement, les transporte dans son sac, les apporte à un établi, fabrique un kit de réparation, puis installe ce kit sur un relais endommagé. Le kit quitte son conteneur et devient le composant installé du relais. Le monde change visuellement, la quête reçoit un événement métier et une récompense validée. Chaque étape survit à la sauvegarde et au rechargement.

### Ce qui est déjà codé (base isolée)

- `src/simulation/physicalWorldCore.ts` : définitions d'items, entités, conteneurs, acteurs, transfert complet/partiel, reçu/événement, validation de portée/accès/capacité y compris la capacité sortie promise aux travaux, split/ID et invariants (50 assertions).
- `src/simulation/physicalWorldCommands.ts` : commandes dépôt au sol, consommation, installation, réservations, work orders `start/cancel/complete`, outils/durabilité, échéance tick × batch, capacité de sortie réservée, bilan matière, provenance et idempotence (142 assertions). Un item verrouillé par un job ne peut pas être déplacé via une commande générique. Le check est `npm run check:physical-world-commands` et il est inclus dans `check:all`.
- `npm run check:physical-world-core` : test headless autonome.
- Ce noyau n'est pas branché au store, HUD, PNJ ni sauvegardes ; il doit être adapté/intégré dans la verticale ci-dessous sans inventaire parallèle.

### Étapes techniques

1. Auditer les affordances et coordonnées actuelles dans `src/world/GreenDistrict.tsx`, les actions `collectDistrictScrap`, `craftRepairKit`, `repairRelay` dans `src/core/store.ts`, le catalogue de ressources et les fixtures de sauvegarde. Identifier les actions legacy à adapter, pas à dupliquer.
2. Compléter le catalogue runtime réel : définitions items, usages/sources, profils visuels et interactions, recettes, slots d'atelier, bâtiments et jobs. Ajouter un validateur de contenu qui rejette les définitions orphelines, recipes incomplètes ou outputs sans destination. Les types de base ItemDefinition/ItemEntity/ContainerEntity sont déjà amorcés dans `physicalWorldCore.ts`.
3. Étendre le transfert isolé vers un `CommandGateway` de domaine : `pickup`, `move/transfer`, `craft/transform`, `install/repair`, avec validation centrale. Préconditions : ID cible, portée, visibilité/accès, propriétaire, quantité libre, capacité, outils, état de cible, version attendue et `commandId` idempotent.
4. Remplacer le ramassage scripté par un item/stack de ferraille placé dans le monde avec identifiant persistant et interaction. Au ramassage, déplacer le même ID (ou split identifié) vers le conteneur réel du sac ; aucun ajout arbitraire à `inventory`.
5. Créer un buffer d'entrée/sortie d'établi. La recette réserve les intrants, consomme selon un contrat atomique et crée le kit de réparation comme sortie. Un échec ne doit rien consommer.
6. Le kit est déplacé dans le même ID vers le relais, puis installé dans son slot ; le relais garde l'ID du composant consommable/installed record, la durabilité/état et les événements de réparation.
7. React/HUD/raycast émettent uniquement une intention. Le domaine revalide portée et préconditions. Le mesh de ferraille, le sac, l'établi et le relais sont projections des IDs métier.
8. Ajouter migration de sauvegarde additive (v15 seulement si nécessaire) avec backup/export, fixture v14, reprise et preuve qu'aucun item/provenance inconnu n'est inventé. Ne jamais augmenter `SAVE_VERSION` avant tests de migration et de downgrade/backup.
9. Ajouter tests d'invariants : unicité parent/enfant, capacité, split/merge, conservation quantité/matière, interaction hors portée, item déjà pris, cible bloquée, double commande, retry, save/reload à chaque phase et renderer désactivé.
10. Faire la même boucle en test headless puis dans navigateur avec BUD et objets visibles, et vérifier que l'écho UI/audio correspond au reçu métier. Inclure `npm run check:physical-world-core` dans les contrôles obligatoires.

### Skills obligatoires

- `authoritative-gameplay-backend`
- `physical-world-items-and-interactions`
- `gameplay-fun-and-loop-design`
- et, selon les mutations, `persistence-and-transactions`, `open-world-quest-and-faction-design`, `world-rendering-and-performance`.

### Documents normatifs

- `docs/adr/0006-authoritative-physical-world-backend.md`
- `docs/architecture/authoritative-gameplay-backend.md`
- `docs/architecture/physical-items-and-interactions.md`
- `docs/architecture/world-automation-and-job-runtime.md`
- `docs/research/game-backend-systems-review-2026-12.md`

## Priorité 1 — généraliser les objets et conteneurs

Après acceptation de la verticale : inventaire de BUD/PNJ, coffres, étagères, outils équipés, caisses, paniers, chariots, buffers d'ateliers, étals, quais et cargos deviennent des conteneurs unifiés. Les matériaux existants migrent par filière et par consommateur avec bilan matière. Les agrégats historiques restent affichés uniquement comme projections calculées d'une source unique.

## Priorité 2 — automatisation universelle

Généraliser le planificateur de jobs : besoin/demande → ordre → réservation → worker/outils → collecte → trajet → opération → buffer de sortie → transport → stockage/livraison → événement. Chaque blocage doit avoir une cause, un owner, un délai et une procédure de reprise. Les 40 résidents ne doivent pas être simulés à fréquence maximale à distance ; leurs cargos, tâches, délais et résultats restent cependant exacts.

## Priorité 3 — commerce physique et contrats

Généraliser les échanges multi-produits uniquement après migration des conteneurs et lots. Vente = réservation → préparation → chargement → transit → réception/inspection → transfert de propriété → règlement. La livraison et le paiement ne sont pas simultanés par magie. Tester stock insuffisant, délai, qualité, capacité, litiges et retries.

## Garde-fous permanents

- Le jeu reste solo/local ; aucun serveur cloud ou multijoueur n'est ajouté avant un besoin produit réel. `CommandGateway` reste compatible avec un adaptateur serveur futur.
- `SAVE_VERSION=14` reste actif tant que le migrateur et les fixtures ne sont pas prêts.
- Three/R3F/Rapier reste le renderer/physics runtime par défaut ; PlayCanvas reste laboratoire.
- Ne pas installer un ECS externe avant benchmark ; commencer par des systèmes TS purs et mesurer.
- Pas de stock, item, outil, argent, tâche ou trajet créé par le renderer ou par une simple animation.
- Tout livrable distingue code actif, prototype, cible documentaire et tests réellement exécutés.
