# Architecture GANJA DYNASTY — index des sources canoniques

Ce fichier n'est plus une deuxième copie de l'architecture détaillée. Utiliser les contrats et ADR suivants :

- [Carte courante basée sur le code](docs/architecture/current-system-map.md)
- [ADR 0004 — migration renderer PlayCanvas](docs/adr/0004-playcanvas-renderer-migration.md)
- [ADR 0006 — backend physique autoritaire](docs/adr/0006-authoritative-physical-world-backend.md)
- [Backend gameplay autoritaire](docs/architecture/authoritative-gameplay-backend.md)
- [Items physiques et interactions](docs/architecture/physical-items-and-interactions.md)
- [Runtime des jobs et automation](docs/architecture/world-automation-and-job-runtime.md)
- [Matrice des items et automatisations](docs/architecture/world-item-automation-matrix.md)
- [Contrats de catalogue et recettes](docs/architecture/content-catalog-and-recipe-contracts.md)
- [Pont simulation/monde](docs/architecture/simulation-world-bridge.md)
- [Cycle de vie moteur et parité](skills/engine-runtime-device-and-renderer-parity/SKILL.md)

## Invariants actifs

- React possède l'UI ; TypeScript/Zustand possède le gameplay et la persistance.
- PlayCanvas 2.24.4 est le renderer par défaut. Three/R3F/Rapier n'est accessible que via `?renderer=three-legacy` comme rollback temporaire; aucune fonctionnalité nouvelle n'y est développée.
- `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` restent inchangées hors migration de sauvegarde explicite.
- Les IDs/quantités/parents des ItemEntity, les réservations, transferts et résultats de production restent autoritaires et transactionnels.
- A* reste l'oracle de navigation tant qu'un remplacement n'a pas prouvé la parité.

État exact et preuves : `MEMORY.md`, `NEXT_TASK.md`, `CHECKS.md`, `PROJECT_AUDIT.md`, Git et CI.
