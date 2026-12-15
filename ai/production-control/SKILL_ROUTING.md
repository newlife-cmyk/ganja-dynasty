# Routage des Skills

Le routeur exécutable unique est `skills/TASK_ROUTING.json`. Ce document explique le processus ; ne crée pas une seconde table JSON ou un routeur par mots-clés.

## Procédure

1. Lire `skills/README.md`.
2. Choisir un identifiant de profil exact dans `skills/TASK_ROUTING.json`.
3. Exécuter `npm run skills:resolve -- --task=<profile> --json` (vérifier la syntaxe réelle avec le resolver si elle change).
4. Lire intégralement chaque `skills/<name>/SKILL.md` et les sources `skillPath`, `referencesPath`, `examplesPath` rendues par le resolver.
5. Ajouter les Skills de domaines réellement touchés ; ne pas sélectionner un nombre fixe arbitraire.
6. Renseigner les champs attendus de `skills/ACTIVE_TASK.json` sans changer son schéma. Ne marquer lus que les contenus effectivement lus.
7. Exécuter `npm run check:skills`.

## Socle monde physique

Pour tout item, inventaire, collecte, interaction, outil, bâtiment, machine, job, production, cargo, marché ou persistance, utiliser ensemble :
- `authoritative-gameplay-backend`
- `physical-world-items-and-interactions`
- `world-item-automation-and-simulation`
- `persistence-and-transactions`
- `quality-engineering-and-release`

Ajouter les domaines touchés : agriculture, chanvre, compost, économie, foyer, marché, métier, PNJ, logistique, construction, navigation, monde ouvert, rendu et UI. Lire également les contrats autoritaires listés dans AGENTS.

## Règles

- Un profil documente aussi pourquoi ses domaines sont inclus et, si utile, exclus.
- Le code/test prévaut sur l'index si un lien est cassé ; corriger l'index et le validateur, ne pas masquer la panne.
- Les Skills meta de `.agents/skills` orchestrent et testent. Elles ne remplacent pas le profil canonique.
- Aucun profil ne peut marquer un skill lu s'il n'a pas été chargé.


## Skills PlayCanvas officiels — couche complémentaire

Après le resolver métier, charger seulement le Skill officiel correspondant à la surface réellement touchée. La source et ses références sont sous `.agents/skills/<nom>/` ; sélectionner `references/direct-engine.md` ou `references/react.md` lorsque ces références sont présentes et pertinentes. Le projet est React UI + PlayCanvas Engine direct 2.24.4 ; les références Web Components sont conservées comme documentation amont et ne changent pas la surface.

| Travail réel | Skills officiels à charger |
|---|---|
| Bootstrap, AppBase, build ou cycle de vie | `build-app`, puis référence `direct-engine.md` ou `react.md` selon le point d'entrée |
| API, transforms, coordonnées, lifecycle ou conventions | `apply-conventions` |
| API incertaine, trouver un exemple versionné | `find-examples` |
| Réutilisation des systèmes existants | `reuse-scripts` |
| Modèle GLB, joints, matériaux, clips et dimensions | `inspect-glb` |
| Chargement, streaming, décodeur, cleanup | `load-assets` |
| Ajustement d'échelle, sol, yaw et pivot | `calibrate-model` |
| Clips, blending, transitions et morph targets | `configure-animation` |
| Hiérarchie de scène, colliders, interactions et anchors | `assemble-scene` |
| Environnement, éclairage, ombres, fog et exposition | `light-scene` |
| VFX et effets temporaires | `add-effects` |
| Captures fixes et validation visuelle | `verify-pixels` |
| Draw calls, batching, instancing et culling | `reduce-draw-calls` |
| Shader/material | `skills/playcanvas-shader-debugging/SKILL.md`, `apply-conventions`, `inspect-runtime`; ajouter `override-shader-chunks` seulement si un chunk change réellement |
| Lightmaps statiques | `bake-lighting` |
| Diagnostics de l'app en cours | `inspect-runtime` |

Ne pas charger les 16 Skills à chaque tâche. La correspondance n'implique pas que la fonctionnalité existe déjà. API, chunks et exemples sont vérifiés sur le package installé et les sources associées à PlayCanvas 2.24.4. La compilation TypeScript ou un build vert ne prouve pas une compilation shader ni un rendu correct.

Références : [inventaire amont et provenance](../../docs/ai/PLAYCANVAS-SKILLS.md), [intégration du pack GPT](../../docs/ai/GPT_SKILLS_PACK_INTEGRATION.md), [instructions du Projet ChatGPT](../../docs/ai/GPT_PROJECT_INSTRUCTIONS.md).


## Complément projet obligatoire

Pour chaque entrée de la table ci-dessus, lire le Skill officiel dans `.agents/skills/<nom>/SKILL.md` et la section portant le même nom dans [PLAYCANVAS_PROJECT_ADAPTATIONS.md](../../docs/ai/PLAYCANVAS_PROJECT_ADAPTATIONS.md). Ne charger que la section utile : la doc upstream porte l'API moteur, la section locale apporte les invariants de GANJA DYNASTY.
