# Skills PlayCanvas officielles — GANJA DYNASTY

## Source et intégrité

Le pack officiel est intégré sous .agents/skills/ depuis https://github.com/playcanvas/skills, commit 252866cbe3b0ce5061e62f8292c84e73a17c2560, package upstream @playcanvas/skills 0.7.1, licence MIT.

La provenance et l'avis de licence sont conservés dans le même dépôt :
- .agents/skills/PLAYCANVAS-OFFICIAL-PROVENANCE.md
- .agents/skills/PLAYCANVAS-MIT-LICENSE.txt

Les 16 SKILL.md et leurs 18 références spécialisées (34 fichiers au total) sont copiés sans réécriture, dans leurs répertoires d'origine. Le commit upstream est épinglé : ne pas remplacer les sources par une branche flottante.

## Inventaire

- .agents/skills/add-effects/SKILL.md
- .agents/skills/apply-conventions/SKILL.md
- .agents/skills/assemble-scene/SKILL.md
- .agents/skills/bake-lighting/SKILL.md
- .agents/skills/build-app/SKILL.md
- .agents/skills/calibrate-model/SKILL.md
- .agents/skills/configure-animation/SKILL.md
- .agents/skills/find-examples/SKILL.md
- .agents/skills/inspect-glb/SKILL.md
- .agents/skills/inspect-runtime/SKILL.md
- .agents/skills/light-scene/SKILL.md
- .agents/skills/load-assets/SKILL.md
- .agents/skills/override-shader-chunks/SKILL.md
- .agents/skills/reduce-draw-calls/SKILL.md
- .agents/skills/reuse-scripts/SKILL.md
- .agents/skills/verify-pixels/SKILL.md

Les skills assemble-scene, build-app, calibrate-model, configure-animation, find-examples et reuse-scripts incluent aussi les références dans leur sous-répertoire references/.

## Sélection adaptée au dépôt

GANJA DYNASTY utilise React pour l'UI et PlayCanvas Engine direct 2.24.4 pour le moteur. Charger d'abord les skills projet/métier existants sous skills/ selon skills/TASK_ROUTING.json, puis le skill PlayCanvas officiel correspondant à la tâche. Pour le runtime courant, les plus pertinents sont build-app, apply-conventions, assemble-scene, load-assets, inspect-runtime, configure-animation, light-scene, reduce-draw-calls et verify-pixels.

Les références React et Direct Engine sont conservées et doivent être choisies selon le point d'intégration. Les fiches Web Components sont conservées pour provenance et réutilisation future, mais ne doivent pas conduire à convertir le projet vers cette surface.

## Garde-fous

- Les skills officiels complètent les règles du jeu; ils ne les remplacent pas.
- Les signatures API et exemples doivent être vérifiés contre playcanvas@2.24.4, le lockfile et les sources installées.
- L'état économique, les items, les commandes, les réservations, la navigation et la sauvegarde restent autoritaires dans la simulation/TypeScript. Le renderer PlayCanvas ne fait que projeter ces données.
- Respecter l'ADR 0004 et le fallback explicite Three tant que la matrice de parité n'est pas entièrement verte.
- Le dépôt conserve son Node 22.16.0. Aucun package npm @playcanvas/skills n'est installé : l'intégration porte sur les documents Markdown, pas sur un plugin ou un runtime.

## Activation ciblée dans GANJA DYNASTY

Le routeur métier reste `skills/TASK_ROUTING.json`. Résoudre et lire d'abord le profil GANJA DYNASTY, puis ajouter les Skills PlayCanvas officiels nécessaires à l'action. Le mapping par opération se trouve dans [SKILL_ROUTING.md](../../ai/production-control/SKILL_ROUTING.md).

Les erreurs shader ont en plus un Skill propre au projet : [playcanvas-shader-debugging](../../skills/playcanvas-shader-debugging/SKILL.md). Il exige le pin exact 2.24.4, la sortie de compilation réelle, une reproduction minimale et un rendu browser prouvé ou un statut explicitement NOT RUN.

### Limite d'autodécouverte

Le dépôt versionne ces Skills, mais un Projet ChatGPT ne garantit pas de les charger automatiquement. Utiliser [GPT_PROJECT_INSTRUCTIONS.md](./GPT_PROJECT_INSTRUCTIONS.md) et [GPT_SKILLS_KNOWLEDGE.md](./GPT_SKILLS_KNOWLEDGE.md) comme sources de contexte ; lire explicitement les chemins du profil et les Skills officiels retenus.


## Adaptations spécifiques GANJA DYNASTY

Les 16 règles projet issues du pack utilisateur sont conservées séparément des sources upstream dans [PLAYCANVAS_PROJECT_ADAPTATIONS.md](./PLAYCANVAS_PROJECT_ADAPTATIONS.md). Lire la section correspondant au Skill officiel sélectionné pour appliquer les contraintes de BUD, grounding, assets, scène, éclairage, effets, mesures et validation, sans modifier la source PlayCanvas.
