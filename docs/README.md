# Documentation — GANJA DYNASTY

## Reprise rapide
1. [`../MEMORY.md`](../MEMORY.md) — tampon mémoire court, état et décisions actives.
2. [`../NEXT_TASK.md`](../NEXT_TASK.md) — prochain chantier et critères d'acceptation.
3. [`../AGENTS.md`](../AGENTS.md) — règles de collaboration et sécurité technique.
4. `npm run context` — commits, branche et différences depuis le dernier commit.

## Système de production IA
- [Manuel opératoire intégré](../ai/production-control/README.md) — prompts, capacités, session, sécurité, orchestration, memory/next task et scripts.
- [Intégration Archify](ai/ARCHIFY_INTEGRATION.md) — analyse statique locale déclenchée par « utilise Archify ».
- [ADR moteur PlayCanvas](adr/0004-playcanvas-renderer-migration.md) — cible et parité avant bascule.
- [Skill cycle de vie moteur](../skills/engine-runtime-device-and-renderer-parity/SKILL.md) — device, fallback, lifecycle, recovery, bench et matrice de parité.

## Architecture et conception
- [`architecture/current-system-map.md`](architecture/current-system-map.md) — cartographie basée sur le code actuel.
- [`architecture/hemp-industrial-value-chain.md`](architecture/hemp-industrial-value-chain.md) — contrat des filières industrielles.
- [`design/hemp-value-chain-and-farming-gameplay.md`](design/hemp-value-chain-and-farming-gameplay.md) — conception culture, récolte, fractions et transformations.
- [`architecture/regulatory-science-and-biotech.md`](architecture/regulatory-science-and-biotech.md) — conformité territoriale, analyse qualité et biotech abstraite.
- [`architecture/regional-economy-and-contracts.md`](architecture/regional-economy-and-contracts.md) — marchés, contrats et transferts.
- [`architecture/material-lots-and-traceability.md`](architecture/material-lots-and-traceability.md) — cible de lots, ledger et traçabilité.
- [`architecture/physical-water-resource-allocation.md`](architecture/physical-water-resource-allocation.md) — source finie, plancher de 1,5 L et réserves aval de la chaux.
- [`architecture/regional-exports.md`](architecture/regional-exports.md) — portée réelle des exports physiques actuels.
- [`architecture/visual-world-and-assets.md`](architecture/visual-world-and-assets.md) — rendu, bâtiments, PBR et ressources.
- [`architecture/simulation-world-bridge.md`](architecture/simulation-world-bridge.md) — frontière simulation / projection 3D.
- [`simulation/autonomous-workforce.md`](simulation/autonomous-workforce.md) — emploi et travail autonome.

## Recherche et références
- [`research/open-world-settlement-and-browser-tech-review.md`](research/open-world-settlement-and-browser-tech-review.md) — revue historique des jeux de colonie et du navigateur.
- [`research/browser-open-world-engine-review-2026-12.md`](research/browser-open-world-engine-review-2026-12.md) — moteurs web 3D, projets open world et benchmark comparatif actualisé.
- [`research/HEMP_RESEARCH_REFERENCES.md`](research/HEMP_RESEARCH_REFERENCES.md) — chanvre, cannabinoïdes, science et sources réglementaires officielles.
- [`research/RESEARCH_REFERENCES.md`](research/RESEARCH_REFERENCES.md) — veille technique consolidée.

## Qualité et décisions
- [`quality/acceptance-matrix.md`](quality/acceptance-matrix.md) — critères de preuve par domaine.
- [`adr/`](adr/) — décisions architecturales adoptées et décisions en attente.
- [`ai/AGENT_SKILLS_FORMAT.md`](ai/AGENT_SKILLS_FORMAT.md) — format des compétences agents.
- [`../skills/README.md`](../skills/README.md) — index des skills canoniques (voir `skills/README.md`).
- [`../CHECKS.md`](../CHECKS.md), [`../TECHNICAL_RISKS.md`](../TECHNICAL_RISKS.md), [`../BACKLOG.md`](../BACKLOG.md) — vérification, risques et tâches.

## Historique
`archive/` contient les anciens builds, rapports, prompts, journaux et notes historiques. Ils sont conservés comme preuve, mais ne sont pas des instructions actives. En cas de divergence, suivre le code courant, Git, `MEMORY.md` et les ADR actifs.

## Pack de conception
- [`../AI_PRODUCTION_PACK.md`](../AI_PRODUCTION_PACK.md) — index maître du pack IA.
- [`game-design/VISION.md`](game-design/VISION.md) — pitch, promesse et univers.
- [`game-design/PILLARS.md`](game-design/PILLARS.md) — piliers et critères de design.
- [`game-design/GAMEPLAY_LOOP_AND_PROGRESSION.md`](game-design/GAMEPLAY_LOOP_AND_PROGRESSION.md) — boucles et progression.
- [`game-design/MECHANICS_REDESIGN.md`](game-design/MECHANICS_REDESIGN.md) — refonte détaillée du plaisir joueur, de la survie, du village, des PNJ, de l’industrie et du commerce.
- [`game-design/REFERENCE_ANALYSIS.md`](game-design/REFERENCE_ANALYSIS.md) — analyse des mécaniques des jeux de référence et projets browser.
- [`game-design/HEMP_VALUE_CHAIN_AND_GLOBAL_TRADE.md`](game-design/HEMP_VALUE_CHAIN_AND_GLOBAL_TRADE.md) — maison à l'assiette et commerce global.
- [`game-design/EDUCATIONAL_DESIGN.md`](game-design/EDUCATIONAL_DESIGN.md) — pédagogie et conformité.
- [`../prompts/MASTER_PROMPT_GANJA_DYNASTY.md`](../prompts/MASTER_PROMPT_GANJA_DYNASTY.md) — prompt maître.
- [`../ai/AGENT_WORKFLOW.md`](../ai/AGENT_WORKFLOW.md) — orchestration multi-agents.

- [`game-design/CONTENT_BLUEPRINT.md`](game-design/CONTENT_BLUEPRINT.md) — catalogue des bâtiments, métiers, ressources et contenus.
- [`../ai/MEMORY_PROTOCOL.md`](../ai/MEMORY_PROTOCOL.md) — protocole de continuité des agents.
- [`../prompts/README.md`](../prompts/README.md) — index des prompts spécialisés.
- [`game-design/ROADMAP_VERTICAL_SLICES.md`](game-design/ROADMAP_VERTICAL_SLICES.md) — ordre de réalisation avec sorties testables.
