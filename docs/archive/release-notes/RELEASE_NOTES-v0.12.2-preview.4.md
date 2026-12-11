# GANJA DYNASTY — v0.12.2-preview.4

**Canal :** preview · **Sauvegarde :** v14 · **Date :** 10 décembre 2026

## Correctifs de compilation issus du premier déploiement Netlify

- Déplace les rotations des cylindres sur les meshes R3F.
- Corrige le profil d'anisotropie de la géométrie d'apron des carrefours.
- Aligne la prop `roofColor` des maisons de Basse-Rive sur son type et son composant partagé.
- Supprime des imports, calculs et géométries non utilisés qui bloquaient le typecheck strict.
- Rend les tests de morph targets et migrations strictement typés; complète les fixtures de lots avec `createdDay`.

## Benchmark et diagnostic

- Capture de performances opt-in depuis le panneau F3, avec téléchargement JSON.
- Stocke temps de frame bruts, moyenne FPS, p50/p95, draw calls, triangles, comptes géométrie/texture, DPR et tiers graphique.
- Enregistre les métadonnées WebGL et l'état de disponibilité du timer GPU ; cette version ne chronomètre pas encore le temps GPU.

## Préservé

- Ordres d'atelier, ledger, économie et population inchangés.
- Scheduler cosmétique PNJ à 30/36/45 Hz et governor adaptatif DPR/LOD conservés.
- `SAVE_VERSION = 14`, aucune migration supplémentaire.
- Aholo Viewer reste une piste optionnelle pour contenu 3DGS statique distant, pas un remplacement de Three.js/R3F/Rapier.

## Validation

Les validateurs autonomes et le TypeScript strict du domaine simulation passent. Les erreurs listées dans le premier log Netlify de la preview.2 ont été traitées, mais le pipeline Netlify doit encore compiler cette preview.4. Vitest et le runtime navigateur/WebGL ne sont pas encore validés. Voir `BUILD_REPORT-v0.12.2-preview.4.md`.
