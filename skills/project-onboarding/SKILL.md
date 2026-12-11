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
5. Charger au plus deux skills spécialisés depuis `../README.md`.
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
