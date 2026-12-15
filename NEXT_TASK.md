# NEXT TASK — prouver en Chromium une tournée physique à deux coursiers

## Base

- Attendre la fusion de la PR #31 et relire le HEAD réel de `main` avant de créer la prochaine branche.
- Version déclarée observée : `0.12.3-preview.49`.
- Renderer de production : PlayCanvas Engine 2.24.4 ; Three legacy uniquement pour rollback explicite.
- Persistance : `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1`.
- La charrette Sculta est maintenant le visuel runtime des `ContainerEntity(kind=cart)` physiques ; root, collider, rigidbody, owner, interaction et cargo `ItemEntity` restent autoritaires.
- La PR #31 couvre en domaine/scheduler une réservation partielle concurrente, le dispatch de deux travailleurs, la livraison et la reprise v14. Elle ne constitue pas encore une preuve navigateur multi-coursiers.

## Objectif

Construire un scénario Playwright/Chromium qui utilise le flux public de recrutement et la simulation physique pour faire circuler deux coursiers, deux charrettes Sculta distinctes et deux `ItemEntity` différentes, avec sauvegarde pendant le trajet et reprise après rechargement du document navigateur.

## Procédure

1. Lire `MEMORY.md`, `CHECKS.md`, `skills/ACTIVE_TASK.json`, `skills/TASK_ROUTING.json` et le skill méta navigateur ; charger les Skills emploi/recrutement, logistique physique, persistance, renderer PlayCanvas et release.
2. Partir du HEAD réel de `main`; inspecter les hooks E2E existants dans `PlayCanvasMigrationPreview.tsx` et `.github/workflows/playcanvas-player-runtime.yml`.
3. Préparer l'office de recrutement et l'arrivée de la caravane par les commandes/actions publiques ; recruter deux coursiers par `hireResidentForPost`. Éviter les injections Zustand directes qui sautent les invariants de gameplay.
4. Déclencher le dispatcher officiel sur des matières réellement présentes ; contrôler les deux réservations, les deux workers et les deux conteneurs possédés. Un troisième ordre doit être rejeté si la quantité source est déjà réservée.
5. Vérifier en Chromium les deux racines de charrette Sculta, les IDs uniques, le propriétaire de chaque charrette, le collider gameplay indépendant et les deux cargaisons visuelles référencées par les mêmes IDs métier.
6. Sauvegarder au moment où les deux charrettes transportent leur portion ; recharger une nouvelle page/document et reprendre la simulation depuis le JSON v14. Les réservations, jobs, transforms, owners, quantités et IDs doivent rester identiques.
7. Terminer les trajets ; vérifier que les deux portions sont déposées une fois, que les deux charrettes sont vides, que les réservations disparaissent et que la quantité totale est conservée.
8. Inspecter captures et diagnostics ; zéro 404/glTF, console/page/network errors, collision en double ou interaction perdue. SwiftShader n'est pas une validation GPU matériel.
9. Lancer tests ciblés, suite complète, TS strict, A*, économie/matières 120 jours, build Netlify, smoke PlayCanvas/Ammo, et stable/runtime workflows sur le même SHA.
10. Mettre à jour mémoire, tâche suivante et trace Git ; ouvrir une seule PR, attendre les deux workflows verts sur le HEAD exact, squash-merge puis confirmer le nouveau HEAD.

## Critères d'acceptation bloquants

- Deux coursiers recrutés par le flux normal et deux charrettes possédées distinctes.
- Deux réservations partielles sur la même pile fractionnable, sans dépassement de quantité ; un ordre excédentaire est rejeté.
- Deux `ItemEntity` transportés et visibles par ID exact ; aucune duplication, téléportation ou perte.
- Même save v14 restauré après un rechargement complet de page ; jobs, réservations, owners, cargo et itinéraires cohérents.
- Livraison idempotente et bilan quantité/matière exact.
- PlayCanvas/Ammo Chromium, Netlify, tests et TS PASS sur le même SHA ; limites SwiftShader clairement indiquées.

## Périmètre ultérieur

Après cette preuve browser, raccorder les quatre autres modèles Sculta (pressoir, décortiqueuse, claie, caisse) aux vrais postes/conteneurs productifs déjà définis. Ne créer aucune station, recette, capacité ou ressource artificielle pour faire apparaître un modèle.
