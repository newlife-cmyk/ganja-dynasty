# Rapport de refonte documentaire — GANJA DYNASTY

> **Archive historique :** ce rapport décrit la refonte documentaire de la base v0.10.61.0 vers la cible v0.11.00.0. Il ne décrit pas le dépôt courant v0.12.0. Pour l’état actuel, consulter `PROJECT_AUDIT.md`, `ARCHITECTURE.md`, `docs/architecture/current-system-map.md` et `CHECKS.md`.

**Date :** 9 décembre 2026  
**Archive source :** `ganja-dynasty-v0.10.61.0-ai-handoff.zip`  
**Version code maintenue :** `0.10.61.0`  
**Version de sauvegarde maintenue :** `12`  
**Cible produit :** `0.11.00.0` (roadmap, pas une release de code)

## 1. Résultat

La documentation d'entrée, les contrats d'architecture, la feuille de route, le registre des risques, les compétences IA et les critères de validation ont été harmonisés à partir de l'archive réelle v0.10.61.0.

Le travail est documentaire. Aucun système de jeu, asset runtime, dépendance, configuration, version de code ou schéma de sauvegarde n'a été changé intentionnellement.

## 2. Audit de départ

- Archive source de 14 089 364 octets.
- SHA-256 vérifié : `8281e01c636ba985e9bb9dca222532aad193f7d8df3f6f21e2034d7e1c79c0fd`.
- Inventaire source extrait : 329 fichiers et 99 fichiers Markdown.
- Stack déclarée : React 19, Three.js 0.186, React Three Fiber 9, Rapier 2.2, Zustand 5, Vite 7, TypeScript 5.9, Vitest 3.
- Sauvegardes v1→v12, `SAVE_VERSION = 12`.
- Le jeu possède déjà une filière artisanale chanvre. Le registre matière est principalement agrégé par emplacement; le batch d'atelier existant n'est pas une généalogie botanique universelle.
- Les sorties physiques autoritaires sont partielles : fibre, fil et toile dans des recettes ciblées; coproduits chènevotte/poussière et autres sorties restent encore bridgés vers les agrégats.
- Aucune filière d'analyse qualité, de CBD/THC réglementée ou de biotechnologie avancée n'a été considérée comme implémentée.

## 3. Documents créés ou refondus

### Entrées et pilotage

- `README.md`, `AGENTS.md`, `AI_HANDOFF.md`, `MASTERPROMPT.md`, `ARCHITECTURE.md`, `PROJECT_AUDIT.md`.
- `NEXT_TASK.md` recentré sur un unique vertical slice lots/récolte/teillage.
- `BACKLOG.md`, `PRESERVED_SYSTEMS.md`, `TECHNICAL_RISKS.md`, `SKILLS_REFERENCE.md`.
- `CHECKS.md` et `DEVLOG.md` enrichis d'un relevé documentaire daté.
- `REBUILD_ROADMAP.md` marqué comme historique et renvoyé vers la roadmap active.

### Architecture et exigences

- `docs/README.md` : index des sources de vérité et statuts.
- `docs/architecture/regional-economy-and-contracts.md`.
- `docs/architecture/visual-world-and-assets.md`.
- `docs/roadmap/v0.11.00.0.md`.
- `docs/quality/acceptance-matrix.md`.
- `docs/research/HEMP_RESEARCH_REFERENCES.md`.
- `docs/architecture/physical-workshop-batches.md` clarifié pour distinguer batch transactionnel et lot botanique.

### Agent Skills

- Deux skills ajoutés : `hemp-value-chain` et `science-regulation-biotech`.
- Six skills transversaux actualisés : onboarding, économie, persistance, pipeline d'assets, QA/release et art direction Three.js.
- Registre `skills/README.md` harmonisé : 12 skills canoniques.
- Notes plates historiques préservées et marquées comme références, pas comme source d'état actuel.

## 4. Direction du jeu maintenant unifiée

La stratégie est progressive et dépendante :

1. Lots, provenance, bilan matière et coproduits physiques.
2. Stocks/entrepôts, contrats, transferts et logistique.
3. Alimentaire graines, textile, construction, papier, corde, réemploi.
4. Analyses, qualité, conformité et réglementation par territoire.
5. CBD/recherche moléculaire, puis biotech et automatisation abstraites.
6. Marché clandestin fictif abstrait et monde cyber-botanique.

La direction artistique médiévale → industrielle → scientifique → cyberpunk s'appuie sur un seul socle simulation/rendu. Les marchandises 3D doivent rester une projection bornée de stocks/jobs réels.

## 5. Vérifications

Contrôles exécutés pendant cette refonte :

- SHA-256 de l'archive source correspond au sidecar.
- Node.js 22.16.0 confirmé.
- 12 Agent Skills validés.
- 85 liens Markdown locaux vérifiés dans 46 fichiers actifs, aucun lien cassé.
- Chaîne textile : 33 assertions.
- Index stock atelier : 12 assertions.
- Ledger copy-on-write : 25 assertions.
- Exports physiques régionaux : 56 assertions.
- Sélection ledger atelier : 52 assertions.
- TypeScript strict ciblé simulation : exit 0.
- GLB : 2 418 triangles, 8 matériaux, 24 textures intégrées; validation structurelle réussie.

Non exécutés : Vitest complet, build Vite, navigateur/console/réseau, rendu WebGL, profilage GPU, audits économiques J120/J365 rejoués. `node_modules/` et `package-lock.json` ne sont pas présents dans l'archive auditée.

## 6. Prochaine tâche

Lire `NEXT_TASK.md`. La première implémentation doit suivre la récolte et le teillage avec lots identifiés et bilan matière, sans faire coexister deux autorités de stock. Les fonctionnalités CBD/THC/biotech attendront les couches de matière, stockage et qualité.
