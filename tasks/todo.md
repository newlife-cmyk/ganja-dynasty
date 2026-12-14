# Migration PlayCanvas — suivi

> Branche active : `feature/playcanvas-production-migration`.
> Cible : PlayCanvas 2.24.4. Renderer principal de `main` conservé jusqu'au gate de parité.
> Save : v14 inchangée.

## Phase A — Bootstrap / Bud
- [ ] A1 Corriger la validation CI skills et fiabiliser le test navigateur (capture non bloquante, preuve JSON toujours écrite).
- [ ] A2 Valider fallback WebGL2 logiciel ; WebGPU matériel reste séparé.
- [ ] A3 Valider déplacement, sprint, saut, atterrissage, caméra, collisions et persistance.
- [ ] A4 Porter le rig final Bud (géométrie, expression, vêtements, sockets).
- [ ] A5 Porter les animations Bud (idle/marche/course/saut/outils).

## Phase B — PNJ et animation
- [ ] B1 Projeter le roster complet et les IDs.
- [ ] B2 Porter avatars et variantes.
- [ ] B3 Porter animation de locomotion, travail et conversation.
- [ ] B4 Interpoler les trajectoires A* existantes.
- [ ] B5 LOD/crowd/pooling sans mutation métier.

## Phase C — Monde et physique
- [ ] C1 Terrain heightfield/chunks.
- [ ] C2 Bâtiments finaux et intérieurs.
- [ ] C3 Colliders, portes, routes et accès.
- [ ] C4 Végétation/forêt/cultures instanciées + LOD.
- [ ] C5 Ateliers, machines et équipements complets.

## Phase D — Interactions
- [ ] D1 Picking/raycast avec entityId.
- [ ] D2 Items, conteneurs, postes, portes et PNJ ciblables.
- [ ] D3 Commandes métier pour toutes les actions.
- [ ] D4 Affordances/feedback/refus.
- [ ] D5 Instancing mapping vers IDs métier.

## Phase E — UI et persistance
- [ ] E1 HUD, inventaire, dialogues, quêtes, craft, marché et menus.
- [ ] E2 UI read-only et mises à jour snapshots.
- [ ] E3 Transitions et portails de toutes les zones.
- [ ] E4 Save/load/reprise de tous les états v14.
- [ ] E5 Device loss/recovery sans perte de partie.

## Phase F — Open world / audio / visuels
- [ ] F1 Streaming régional + HLOD.
- [ ] F2 Intérieurs/cutaways/meubles.
- [ ] F3 Jour/nuit/météo/eau/vent/VFX.
- [ ] F4 Audio spatial relié aux eventId.
- [ ] F5 Optimisation/compression assets mesurée.

## Phase G — Switch
- [ ] G1 Matrice de parité complète PASS.
- [ ] G2 Comparaison Three/PlayCanvas sur scénarios identiques.
- [ ] G3 Profilage matériel WebGPU/WebGL2.
- [ ] G4 Rollback documenté et testé.
- [ ] G5 Switch PlayCanvas par défaut sur branche release.
- [ ] G6 Retrait Three/R3F/Rapier seulement si aucun consumer restant.

## Checkpoint courant
- [x] Branche migration dédiée existante et descendante de l'audit v0.12.3-preview.47.
- [x] Snapshot read-only, layout régional, forest layout, proxies ItemEntity/ContainerEntity/workstations/crops/residents.
- [x] Bud Ammo capsule + contrôles clavier/gamepad + synchronisation du même actorId `bud` dans le store.
- [ ] A1/A2/A3 pas encore certifiés dans le dernier run (skills router désynchronisé ; browser smoke échoue au screenshot après les assertions de marche/saut/atterrissage).
- [ ] Parité complète non atteinte ; pas de switch du renderer par défaut.

