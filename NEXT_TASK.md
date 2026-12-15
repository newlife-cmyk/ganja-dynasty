# NEXT TASK — Preview.50 · deuxième coursier et deuxième charrette persistante

## Base

- Branche canonique: main@fa416576572ad26501163a1bea7ed381c47464cc.
- Branche courte dédiée et réalignée: work/playcanvas-multi-cart-logistics.
- PR #16 inventaire du chariot, PR #17 E2E Chromium et PR #18 diagnostic pointer/raycast sont fusionnées.
- PlayCanvas Engine 2.24.4 reste le renderer de production; Three.js seulement rollback explicite.
- Save: SAVE_VERSION 14 / physicalWorld.schemaVersion 1 inchangés.

## Objectif fonctionnel

Recruter un second coursier permanent par le système réel de caravane et d'embauche de Basse-Rive, puis lui attribuer son propre acteur physique et son propre chariot.

1. Lire et respecter RECRUITMENT_POSTS, capacité/postes, arrivée caravanière et commandes de recrutement existantes. Conserver Mireille comme premier coursier; ne pas la remplacer ni créer un résident fictif.
2. Étendre le poste logistique/coursier à deux permanents si la définition actuelle ne le permet pas. Le second candidat doit entrer par advanceRecruitmentArrivals et être embauché via hireItinerantForPost/l'action store publique.
3. À l'embauche seulement, provisionner idempotemment un PhysicalActor ID dérivé du vrai residentId et un ContainerEntity(kind='cart') propre à ce résident. Owner = acteur résident; actorIds: [bud] pour l'accès Bud; capacités configurées; position et interactionPosition dérivées des données réelles de résident/logement/travail.
4. Ne jamais provisionner un salarié de démonstration sur une nouvelle partie ou une ancienne sauvegarde v14: seules les personnes réellement embauchées peuvent avoir un acteur/chariot supplémentaire. La création répétée et l'hydratation doivent être idempotentes.
5. Le dispatcher/scheduler doit attribuer deux demandes distinctes à deux coursiers distincts: workerActorId, workerContainerId, itemId, reservationId, jobId et destination doivent rester cohérents. Aucun item, acteur, réservation ou emplacement ne peut être assigné deux fois.
6. La capacité entrante promise est calculée séparément pour chaque cart. Les transferts joueurs ne peuvent pas voler les items réservés ni la capacité promises aux emplois en cours.
7. Le snapshot PlayCanvas doit projeter les deux actors/chariots; chaque chariot suit son propriétaire, cargo dérivé des ItemEntity réelles, root collider ciblable et cargo non-pickable. L'inventaire reste générique et indique dynamiquement le propriétaire du chariot.
8. Save/load v14 conserve résidents, owner IDs, actors, chariots, positions, jobs, réservations, ItemEntity et reçus sans duplication.

## Tests bloquants

- Caravan arrival: candidat réel non dupliqué, bon village, poste/capacité encore libre.
- Embauche: second résident obtient son actor/cart exactement une fois; refus/échec n'a aucune mutation partielle.
- Pas de second actor/cart avant embauche, même après seed/reload d'une ancienne save v14.
- Deux demandes concurrentes: deux workers, deux containers, deux ItemEntity et réservations disjointes; capacité libre/protégée isolée par chariot.
- Chaque chariot suit son propriétaire réel; aucun autre résident ne tire ce cart.
- UI: owner dynamiquement affiché, accès Bud autorisé seulement si délégué, transferts transactionnels aller/retour.
- Persistence: reload v14 préserve IDs, positions, jobs, réservations, items, reçus et parent unique; ensure répété est strictement idempotent.
- PlayCanvas Chromium: deux carts visibles, root raycast ouvre le bon inventaire, cargo exact, aucune erreur console/page/réseau/HTTP.
- Vitest complet, TS strict, skills, A*, workforce, audit économie/matières 120 jours, npm audit, Netlify build/smoke/Drop, renderer PlayCanvas par défaut et rollback Three verts.

## Contrats non négociables

- Simulation/PhysicalWorld et Zustand sont l'unique autorité; aucun actor, chariot, stock, job ou transfert dans le renderer.
- Utiliser le cycle caravane/recrutement public réel; pas de salarié synthétique, faux stock, fake ItemEntity ni Shipment transformé en cargo fictif.
- Les ItemEntity gardent identité, provenance, quantité, qualité, parent unique et bilan matière.
- Mutations transactionnelles via commandes existantes, commandId, expectedWorldVersion, réservations et reçus idempotents.
- SAVE_VERSION 14 / schema 1; pas de changement de schéma non justifié.
- Pas de nouveau développement Three.js; garder le rollback.
- Une seule branche courte, PR vers main, deux workflows verts sur le HEAD exact puis fusion.

## Après cette tranche

1. Relier les allocations économiques de shipments à de véritables ItemEntity physiques sans créer de stock.
2. Tester les envois physiques inter-villages, plusieurs chariots et reprises de tournée.
3. Compléter toutes les zones, streaming/LOD, device loss/restore et benchmarks GPU matériels avant de retirer le rollback Three.
