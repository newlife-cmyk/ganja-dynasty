---
name: project-onboarding
description: "Explique comment reprendre GANJA DYNASTY, vérifier la version réelle, lire les sources de vérité, cartographier les systèmes, distinguer l'existant du prévu et choisir les skills. À utiliser au début d'une session, d'un audit ou d'un transfert à une autre IA."
---

# Reprise de projet — GANJA DYNASTY

## Séquence obligatoire

1. Lire `../../MEMORY.md`, `../../NEXT_TASK.md` et `../../AGENTS.md`.
2. Exécuter `npm run context` pour vérifier la branche, le dernier commit et le delta courant.
3. Vérifier `../../package.json`, `.nvmrc`, la configuration Vite/Netlify et le lockfile réellement présent.
4. Ouvrir uniquement les fichiers touchés par Git et leurs contrats/tests directs; ne pas relire `docs/archive/` sans demande historique précise.
5. Résoudre un profil avec `../../skills/TASK_ROUTING.json` et `../../tools/resolve-agent-skills.mjs`. Charger le socle commun et tous les domaines réellement touchés ; pour les flux multi-domaines, ne jamais limiter artificiellement le nombre de skills métier.
6. Reproduire les validateurs ciblés et noter ce qui ne peut pas être exécuté faute de dépendances ou de navigateur.
7. Consulter les ADR actifs avant toute migration de moteur, de navigation, de sauvegarde ou de cache.

## Vérités du dépôt

- Code, tests et configuration : état d'implémentation.
- Git : vérité des changements depuis le dernier checkpoint; `npm run context` expose le delta sans parcourir les archives.
- `MEMORY.md` : état condensé mis à jour à chaque tranche.
- `NEXT_TASK.md` : objectif et critères d'acceptation de la tranche active.
- `CHECKS.md` et rapports de build : preuves exécutées, avec leurs limites explicites.
- `docs/archive/` : historique de référence, non prioritaire pour une reprise normale.

## Base auditée

- Version source de travail : `0.12.3-preview.15` (candidat PlayCanvas, build complet et runtime navigateur non validés).
- Stack : React 19, TypeScript, Vite 7, Three.js 0.186, R3F 9.4, Drei 10.7, Rapier 2.2, Zustand 5.
- Sauvegarde : `SAVE_VERSION = 14`.
- Le jeu possède des chaînes chanvre fibre/textile/papier/matériaux/graines partiellement intégrées; CBD/labos/licences restent à construire.
- Le pathfinding piéton local A* et le graphe routier sont existants; navmesh/crowd avoidance restent à évaluer, pas à réécrire sans benchmark.
- Le démarrage preview.11 précharge les deux zones jouables, les assets listés dans le manifeste, le logo et les polices avant le Canvas; les shaders sont compilés et quatre frames chauffées avant déverrouillage.

## Règles

Ne pas réécrire un système validé pour convenance. Ne pas supprimer tests, migrations, assets ou rapports. Ne pas lancer de simulation lourde sans raison. Ne pas déclarer un build, une capture, un rendu WebGL ou un profilage non exécuté. Ne pas incrémenter une version applicative pour une documentation seule.

## Sélection obligatoire multi-domaines

- Exécuter `npm run skills:resolve -- --task=<profil>` au début d'une tranche.
- Lire chaque `SKILL.md`, `references.md` et exemple listé par le profil ; inscrire ces lectures dans `skills/ACTIVE_TASK.json`.
- `npm run check:skills` valide la fusion du pack source et l'exhaustivité du profil actif.
- Ne pas charger combat, caméra, dialogues, audio ou rendu sur une tranche industrielle s'ils ne sont pas touchés.

## Nouvel invariant global du projet

Avant toute tâche touchant un item, PNJ, bâtiment, atelier, stock, transport, marché, quête ou renderer, lire `docs/architecture/authoritative-gameplay-backend.md`, `physical-items-and-interactions.md` et `world-automation-and-job-runtime.md`, puis charger les skills `authoritative-gameplay-backend` et `physical-world-items-and-interactions`. Le jeu actuel reste local/solo ; la cible réseau ne doit pas être présentée comme déjà existante.

## Matrice universelle des items et automatisations

Consulter obligatoirement [`world-item-automation-matrix.md`](../../docs/architecture/world-item-automation-matrix.md) et appliquer le contrat backend et items physiques pour tout flux qui traverse ce domaine. Avant chaque tâche multi-domaines, lire la matrice universelle et classer les fonctions rencontrées ACTIF/ PARTIEL/PROTOTYPE/CIBLE ; ne pas confondre documentation et implémentation.
