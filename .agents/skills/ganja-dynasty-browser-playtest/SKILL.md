---
name: ganja-dynasty-browser-playtest
description: "Use for visible gameplay/UI changes, 3D renderer work, physical interaction, browser startup, save/load, performance or release acceptance requiring the real Ganja Dynasty browser runtime."
---

# Ganja Dynasty Browser Playtest

Méthode de vérification. Elle ne garantit pas que Playwright, Chrome DevTools ou Computer Use soit disponible : découvrir l'outil réel avant de l'utiliser.

## Préconditions

- Router et charger les Skills canoniques de la tâche.
- Lire ADR, contrat d'acceptation et contrats backend/objets concernés.
- Confirmer branche, HEAD, build, route, scénario/seed de test et capacité navigateur.
- Utiliser le workflow ou harness du dépôt ; ne pas inventer de sélecteurs ni de raccourcis qui contournent l'UX.

## Séquence runtime

1. Construire l'application avec le vrai build de production.
2. Servir ce build via le serveur preview réel ; vérifier HTTP 200 et routes SPA.
3. Naviguer avec les actions d'un joueur.
4. Attendre un état renderer-ready/error explicite. Capturer backend réellement initialisé (WebGPU/WebGL2/SwiftShader), version navigateur, viewport et DPR.
5. Collecter console, erreurs JS, requêtes échouées et statuts HTTP.
6. Jouer les actions sans muter directement Zustand, React ou le DOM pour forcer le résultat.
7. Vérifier le feedback visible ET l'état autoritaire du jeu.

## Assertions gameplay

- Items physiques : ID exact, parent/localisation, quantité, état, provenance, réservation et propriétaire unique ; refus invalide non-mutant ; succès via commande métier.
- Production : réservation intrants, bilan matière, coproduits, unités, qualité, déchets et retry.
- PNJ/logistique : IDs job/acteur, chemin valide, réservation, outils/cargo, résultat, livraison et reprise.
- Monde/bâtiments : accès, navigation, colliders, portes, sol, terrain, transitions.
- Save/load : nouveau document/runtime ; même IDs, quantités, jobs, parents et version compatible.
- UI : focus clavier/souris/gamepad, navigation, accessibilité, responsive et blocages.

## Moteur et device

Tester WebGPU et WebGL2 séparément quand disponibles ; publier le backend vraiment créé. Tester refus device, fallback, perte/restauration, resize, teardown/remount, échec asset et contexte. SwiftShader n'est pas un benchmark GPU matériel.

Pour la performance, comparer même build, save/seed, scène, caméra, parcours, durée, viewport, DPR, qualité et matériel. Mesurer FPS, p50/p95 frame, CPU/GPU si disponible, draw calls, triangles, mémoire estimée et phases de startup.

## Preuves

Une preuve browser comprend commit, route, build, navigateur, backend, device, viewport, seed/save, actions, état autoritaire avant/après, console/réseau et artefacts. Une capture échouée pour timeout n'annule pas les assertions fonctionnelles indépendantes ; un build vert ne prouve pas un playtest.

Marquer PARTIAL quand navigateur, build, état autoritaire ou renderer-ready ne sont pas vérifiés.

## Références
- ai/production-control/prompts/03_PLAYTHROUGH_SCREEN_DEBUG.md
- ai/production-control/prompts/05_RENDERER_PARITY_BENCHMARK.md
- docs/quality/acceptance-matrix.md
- docs/adr/0004-playcanvas-renderer-migration.md
