# NEXT TASK — généraliser le transport physique et migrer les premières filières

## État runtime vérifié — preview.15

La première verticale physique est désormais reliée au vrai store, au rendu du quartier et à la sauvegarde v14 :

`Nora démarre la quête → dispatcher → Mireille → A* piéton → ferraille au sol → panier PNJ → buffer réel de l'établi → capsule portée par BUD → work order → kit sur plateau → sac de BUD → socket du relais → quête terminée`.

- Mireille utilise l'acteur `resident:mireille-mendiante` et son panier possédé `mireille-carry-basket`.
- `PhysicalHaulingJob` persiste item/stack, quantité, reservationId, worker, conteneur, destination, chemins, phase, tick et raison de blocage.
- Le prélèvement/dépôt utilise `executeTransferItem` et le même item ID ; un split crée un child ID et le job suit le stack transporté tandis que le reliquat reste à la source.
- `advancePhysicalHaulingJobs` progresse au tick de jeu, jamais dans `useFrame`. Le renderer suit l'acteur physique et projette le cargo réellement présent dans son panier.
- La capacité et les droits sont vérifiés à l'assignation et au transfert. Si une autre mutation non raccordée remplit le buffer, le job se bloque sans perdre la charge et réessaie après libération.
- L'établi termine son work order au tick d'échéance, sans présence de BUD.
- La recette accepte les ferrailles déjà livrées dans le buffer et la capsule apportée physiquement par BUD. Le kit qui est installé est le même item ID produit.
- Si le joueur avait déjà récupéré la ferraille avant d'accepter la quête, on ne crée pas un transporteur fantôme et la recette utilise ses objets existants.
- La migration des acteurs/panier/job map est additive ; `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` sont inchangés.

Référence technique détaillée : [`docs/architecture/physical-hauling-jobs.md`](docs/architecture/physical-hauling-jobs.md).

## Validations à exécuter

- `npm run check:physical-world-core` — 50 assertions.
- `npm run check:physical-world-commands` — 142 assertions.
- `npm run check:basse-rive-physical-loop` — 62 assertions.
- `npm run check:physical-courier` — 62 assertions (A*, réservation, reprise JSON en transit, capacité pleine, retry, split stack, même item jusqu'à destination).
- `npm run check:physical-courier-store` — 23 assertions (store réel avec stub Zustand : quête, capsule, Mireille, production, kit, socket et save JSON).
- `npm run check:simulation-types` — TypeScript strict simulation.
- `store.ts` / `saveGame.ts` : TypeScript strict ciblé avec types Zustand temporaires.
- Régressions : routes, 40 trajets, workforce, marchés, export régional, ateliers, géométrie, renderer et version.

## Priorité 0 — restaurer l'environnement runtime

1. Restaurer une installation Node reproductible (lockfile volontairement non généré dans cette tranche ; npm install a précédemment expiré).
2. Exécuter Vitest réel et build Vite/Netlify.
3. Parcourir en navigateur la verticale complète et contrôler la projection de Mireille, son sac, la ferraille, les slots de l'établi et la balise.
4. Sauvegarder/recharger à chaque phase : assignée, en route source, cargo panier, en route atelier, bloquée, livrée, capsule dans sac, work order actif, kit output, kit porté, kit installé.
5. Tester double E, chargement de zone, perte/reprise de focus, restauration de backup et snapshot ancien v14.

## Priorité 1 — scheduler de hauling multi-workers

- `physicalHaulingScheduler.ts` fournit maintenant un dispatch déterministe multi-workers ; `getReservedHaulCapacity` et les commandes protègent les slots/masse/volume réservés.
- Il reste à alimenter automatiquement la file d'ordres par les besoins des bâtiments, stockages et work orders, puis à appeler le dispatcher depuis le tick/store du village.
- Étendre les réservations de capacité aux flux de marché, livraison régionale et chargement de charrette.
- Ajouter annulation/réaffectation avec libération atomique des réservations.
- Ajouter retour au domicile/post, horaires, pause, fatigue, priorité bâtiment/worker/village et plusieurs courses ordonnées.
- Replanifier une route avec A* si une route/porte/obstacle dynamique devient bloqué ; ne jamais téléporter acteur ou charge.
- Connecter les items portés au sac, aux mains, paniers et chariots avec LOD stable.
- Adapter les `workTask` existants au même `PhysicalHaulingJob`/WorkOrder sans double scheduler ni double commit.

## Priorité 2 — catalogue unifié et Command Gateway

- Compléter `ItemDefinition` : modèle/LOD, icône, affordances, catégories, règles d'empilement/split/merge, tags, coût, masse/volume, propriétés de lot et compatibilités.
- Construire un catalogue statique versionné validé au build : aucune recette orpheline, sortie sans buffer, action sans préconditions.
- Exposer un gateway commun pour pickup/drop/equip/use/consume/transfer/reserve/craft/install/repair/buy/sell/load/unload/deliver.
- Retirer progressivement les actions spécifiques du store ; aucune deuxième autorité pour les matériaux migrés.

## Priorité 3 — première chaîne industrielle complète du chanvre

`culture → récolte → panier → worker → charrette → aire de séchage → lot de tige → teilleuse → fibre/chènevotte/poussière → buffers → papier/textile/compost → stockage vendable`.

- Provenance, qualité, humidité, masse, volume, propriété et bilan matière.
- Machines dotées de ports, capacité, maintenance, outil/énergie, recette et état.
- Outputs/coproducts avec véritables buffers ; un buffer plein bloque la production.
- Transport par worker et/ou chariot, même ItemEntity/lot ID, réception réelle.
- Migrer le compostage avant la chènevotte, car le cycle historique l'utilise encore comme stock agrégé.

## Priorité 4 — marchés et commerce global

`contrat → réservation du stock → emballage → chargement cargo → départ route → transit → réception/inspection → transfert propriété → règlement`.

Aucun contrat ne crédite un stock abstrait sans item/lot, capacité cargo, itinéraire, événement de réception et journal monétaire équilibré.

## État ajouté dans cette continuation

- `physicalHaulingScheduler.ts` trie les demandes par priorité/tick/ID, sélectionne les résidents libres avec conteneur possédé, calcule les corridors A* et appelle `assign-haul-job`.
- Les jobs réservent la capacité entrante de destination (masse, volume, slots) dès l'affectation. Les autres jobs et transferts ne peuvent plus consommer cette capacité ; le job livreur exclut uniquement sa propre réservation au moment du dépôt.
- Le contexte spatial de la fixture Basse-Rive autorise plusieurs résidents, mais reste limité au dispatcher et au buffer de réparation de cette fixture. Le scheduler n'est pas encore connecté au store/tick général.
- `npm run check:physical-hauling-scheduler` valide priorité, deux workers, réservations concurrentes, buffer à un slot et idempotence.

## Limites à ne pas masquer

- Une seule course PNJ authored (Mireille → établi) est branchée ; les autres 40 résidents gardent le workforce runtime historique.
- Le système ne possède pas encore de capacité de destination réservée de manière concurrente entre plusieurs transporteurs.
- Les routes de la verticale sont persistées et sûres à l'assignation mais ne sont pas recalculées automatiquement pour obstacle dynamique.
- La course se termine à la livraison ; retour et planning multi-courses restent à bâtir.
- Les autres items, inventaires, ateliers, cultures, marché et commerce ne sont pas tous migrés.
- La capacité de la simulation distante, les commandes globales et les LOD par région restent des cibles.
- Pas de build navigateur validé dans cette tranche.

## Garde-fous

- `SAVE_VERSION=14` reste actif ; l'extension physique garde son propre `schemaVersion`.
- Simulation métier déterministe et séparée du render loop.
- Three/R3F/Rapier restent en production ; PlayCanvas reste candidat laboratoire.
- Aucun backend cloud/ECS/worker thread ajouté avant besoin mesuré.
- Ne jamais affirmer que tous les items sont physiques avant migration de toutes les filières et tests navigateur.
- Toute livraison distingue code intégré, tests headless, tests Vitest, build et runtime browser.
