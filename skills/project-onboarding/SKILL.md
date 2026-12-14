---
name: project-onboarding
description: "Explique comment reprendre GANJA DYNASTY, vérifier la version réelle, lire les sources de vérité, cartographier les systèmes, distinguer l'existant du prévu et choisir les skills. À utiliser au début d'une session, d'un audit ou d'un transfert à une autre IA."
---

# Reprise de projet — GANJA DYNASTY

## Séquence obligatoire

1. Charger `../../.agents/skills/ganja-dynasty-production-orchestrator/SKILL.md`, puis lire `../../AGENTS.md`, `../../MEMORY.md` et `../../NEXT_TASK.md`.
2. Exécuter `npm run context` pour vérifier la branche, le dernier commit et le delta courant.
3. Vérifier `../../package.json`, `.nvmrc`, la configuration Vite/Netlify et le lockfile réellement présent.
4. Ouvrir uniquement les fichiers touchés par Git et leurs contrats/tests directs; ne pas relire `docs/archive/` sans demande historique précise.
5. Résoudre un profil avec `../../skills/TASK_ROUTING.json` et `../../tools/resolve-agent-skills.mjs`. Charger le socle commun et tous les domaines réellement touchés ; pour les flux multi-domaines, ne jamais limiter artificiellement le nombre de skills métier.
6. Reproduire les validateurs ciblés et noter ce qui ne peut pas être exécuté faute de dépendances ou de navigateur.
7. Consulter les ADR actifs avant toute migration de moteur, de navigation, de sauvegarde ou de cache. Pour un test navigateur, charger `../../.agents/skills/ganja-dynasty-browser-playtest/SKILL.md`.

## Vérités du dépôt

- Code, tests et configuration : état d'implémentation.
- Git : vérité des changements depuis le dernier checkpoint; `npm run context` expose le delta sans parcourir les archives.
- `MEMORY.md` : état condensé mis à jour à chaque tranche.
- `NEXT_TASK.md` : objectif et critères d'acceptation de la tranche active.
- `CHECKS.md` et rapports de build : preuves exécutées, avec leurs limites explicites.
- `docs/archive/` : historique de référence, non prioritaire pour une reprise normale.

## État courant

Ne pas figer un numéro de preview, des versions de dépendance ou un statut de feature dans ce Skill. Les sources d'état qui font foi sont :
- `package.json`, `.nvmrc`, `package-lock.json`, configuration Vite/Netlify ;
- `MEMORY.md`, `NEXT_TASK.md`, `CHECKS.md`, `PROJECT_AUDIT.md` ;
- `docs/adr/`, `docs/architecture/` et le code/tests réellement présents ;
- `git status`, `git log`, CI du commit exact et runtime navigateur quand nécessaire.

Tout résultat historique est marqué par le commit et la date. Si la branche ou HEAD a changé, réévaluer les preuves avant de les réutiliser.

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
