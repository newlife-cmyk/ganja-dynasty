# Mémoire technique courante — Ganja Dynasty

> Source unique de l'état courant. L'historique détaillé demeure dans GIT_HISTORY.md et dans le graphe Git.

## État stable cible

- Version de travail: 0.12.3-preview.49 (PlayCanvas par défaut; Three.js uniquement rollback explicite ?renderer=three-legacy).
- Tronc canonique unique: main@fa416576572ad26501163a1bea7ed381c47464cc.
- PR #16 inventaire physique du chariot, PR #17 E2E Chromium et PR #18 diagnostics pointer/raycast fusionnées.
- Renderer de production par défaut: PlayCanvas Engine 2.24.4. Three.js/R3F/Rapier est désactivé du parcours normal et conservé uniquement comme rollback explicite.
- Sauvegarde: SAVE_VERSION=14, physicalWorld.schemaVersion=1; aucune migration de schéma requise par les tranches chariot.
- Autorité: TypeScript/Zustand dans src/simulation et src/core/store.ts; transactions, stocks, ItemEntity, réservations, jobs, navigation A*, économie et sauvegardes restent indépendants du renderer.
- Installation reproductible: npm ci --include=dev; package.json, package-lock.json, src/version.ts et index.html doivent rester alignés.

## PR #16 — inventaire physique (fusionnée)

- Le conteneur mireille-push-cart appartient toujours à resident:mireille-mendiante; Bud possède une délégation explicite actorIds sans devenir propriétaire.
- Cette délégation est appliquée aux nouvelles parties et aux sauvegardes v14 par la migration additive existante.
- Root collider du chariot ciblable comme container; meshes cargo non-pickables.
- Panneau read-only alimenté par les ItemEntity exactes: ID, définition, quantités libres/réservées, condition, lot/provenance/qualité, masse/volume/slots et capacité entrante promise.
- Transferts sacoche ↔ chariot via executeTransferItem et les vérifications autoritaires existantes: worldVersion, portée, visibilité, accès, propriété, réservations, capacité et reçus idempotents.
- Fermeture à la sortie de portée, transition de zone, disparition du chariot ou perte d'accès.
- SAVE_VERSION 14 / schema 1 inchangés.

## PR #17 — preuve Chromium de l'inventaire (fusionnée)

- Le navigateur vise le point projeté du vrai root collider; aucune ouverture UI directe dans le test.
- La même ItemEntity sauvegardée basse-rive-scrap-pile-01 est transférée sacoche → chariot → sacoche, sans split ni duplicate.
- Le ledger v14 conserve l'identité, quantité, parent unique et exactement deux événements ItemTransferred dans les deux sens.
- La sortie de portée ferme le panneau.
- Runtime CI PR #17: 49465172782 PASS; preuve browser artifact 16843962848. Stable CI: 49465172796 PASS (Vitest, A*/workforce, économie/matière 120 jours, Netlify/Drop, PlayCanvas et rollback Three).

## PR #18 — diagnostic pointer/raycast (fusionnée)

- Le diagnostic post-merge avait révélé une exécution Chromium intermittente alors que le run de PR #17 passait.
- Pointerdown/up enregistrent maintenant coordonnées, surface HTML, dragging, déplacement, target et diagnostic du clic; le chemin de raycast réel reste inchangé.
- Runtime PR #18: 49466719211 PASS; l'artefact 16843669569 montre pointerdown + pointerup, shouldPick=true, surface = canvas PlayCanvas, target container:mireille-push-cart, panneau ouvert et item physique disponible.
- Stable PR #18: 49466719185 PASS après rerun.
- Les workflows post-merge lancés sur fa41657 doivent être lus indépendamment; ne pas reporter automatiquement les statuts de PR.

## Tranche active Preview.50 — deuxième coursier et deuxième chariot

- Branche courte réalignée: work/playcanvas-multi-cart-logistics, basée sur main@fa416576572ad26501163a1bea7ed381c47464cc.
- Le profil et les skills canoniques sont enregistrés dans skills/ACTIVE_TASK.json; tâche routée par skills/TASK_ROUTING.json.
- Objectif: recruter un second résident permanent via l'arrivée caravanière réelle de Basse-Rive, l'affecter au poste coursier puis lui provisionner un PhysicalActor et son propre ContainerEntity cart.
- Aucun acteur/chariot n'est créé avant l'embauche réelle; pas de résident synthétique, item fictif ni stock créé pour valider la logistique.
- Le scheduler doit donner deux demandes A* à deux workers/containers distincts avec des ItemEntity et réservations différentes; les capacités promises restent locales à chaque chariot.
- Le runtime PlayCanvas sait déjà projeter tous les containers de type cart du snapshot; l'inventaire doit garder un propriétaire dynamique et le même chemin transactionnel.

## Contrats non négociables

- Simulation/PhysicalWorld est l'unique autorité; aucun stock, transfert, travailleur, job ou réservation dans React/PlayCanvas.
- Les mutations utilisent les commandes transactionnelles existantes, un commandId, expectedWorldVersion, un reçu idempotent et un parent unique.
- Préserver ID, provenance, qualité, quantité et bilan matière de chaque ItemEntity.
- Save v14 / schema 1 inchangés sauf preuve explicite d'une nécessité; préférer migration additive idempotente.
- Pas de nouvelles fonctionnalités Three.js; ne retirer le rollback qu'après parité PlayCanvas complète.
- Une seule branche longue durée: main; branches courtes work/* / fix/*, PR vers main, CI verte puis fusion et suppression des branches fusionnées.

## Prochaines limites après Preview.50

- Envois physiques inter-villages adossés à des ItemEntity réelles, sans transformer les Shipment économiques en stocks fictifs.
- Transitions de toutes les zones, streaming/LOD, restauration device loss et benchmarks GPU matériels.
- Pas de benchmark Three vs PlayCanvas valable avant même scène, mêmes snapshots, population, tâches, caméra, qualité, résolution et matériel.
