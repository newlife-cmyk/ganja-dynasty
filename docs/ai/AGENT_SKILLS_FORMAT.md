# Format Agent Skills — convention canonique

**État du dépôt :** index évolutif des compétences canoniques, chacune dans `skills/<nom>/SKILL.md`.

## Contrat

Chaque compétence est un dossier contenant un `SKILL.md` avec un frontmatter YAML `name` et `description`, puis un contenu opérationnel spécialisé. Le nom doit correspondre au dossier, être en minuscules/chiffres/tirets et rester dans les limites de la spécification Agent Skills. La description indique le domaine et les situations qui déclenchent son chargement.

```text
skills/
├── README.md
├── project-onboarding/SKILL.md
├── simulation-economy/SKILL.md
├── npc-ai-and-navigation/SKILL.md
├── open-world-settlement-design/SKILL.md
└── browser-startup-cache-pipeline/SKILL.md
```

Les compétences doivent être atomiques, orientées tâches, testables et assez courtes pour une divulgation progressive. Les références longues et dossiers de recherche restent dans `docs/`; les anciennes fiches à plat sont archivées sous `docs/archive/legacy-skills/` et ne sont plus canoniques.

## Workflow agent

1. Lire `MEMORY.md`, `NEXT_TASK.md`, `AGENTS.md` et exécuter `npm run context`.
2. Résoudre un identifiant exact dans `skills/TASK_ROUTING.json` et charger intégralement tous les Skills canoniques et modules source rendus par le resolver ; aucun plafond fixe de nombre de Skills métier ne s'applique.
3. Pour une tâche PlayCanvas, ajouter uniquement les Skills officiels correspondants sous `.agents/skills/`, puis choisir la référence React ou Direct Engine selon la surface réellement touchée.
4. Vérifier le code et les tests associés avant de suivre une affirmation historique ; enregistrer les lectures réellement effectuées dans `skills/ACTIVE_TASK.json`.
5. Ne modifier une dépendance qu'après revue de licence, maintenance, compatibilité Vite/Netlify, empreinte et benchmark.

## Packs Agent Skills upstream

Les Skills métier et les profils résolus par `skills/TASK_ROUTING.json` restent canoniques sous `skills/<nom>/SKILL.md`. Les packs officiels/outils destinés à la découverte native par les agents peuvent être vendus séparément sous `.agents/skills/<nom>/SKILL.md`, à condition de conserver leur structure, leur provenance et leur licence.

Le pack officiel PlayCanvas est conservé dans `.agents/skills/` et indexé par `docs/ai/PLAYCANVAS-SKILLS.md`. Il complète les compétences projet ; il n'est pas injecté automatiquement dans tous les profils de `skills/TASK_ROUTING.json` et ses sources ne sont pas dupliquées sous `skills/`. Pour une tâche moteur, l'agent charge explicitement les deux couches pertinentes : règles GANJA DYNASTY via le routeur, puis Skill PlayCanvas officielle correspondant à la surface et au changement.

Toute intégration upstream doit être épinglée à un commit, faire apparaître la licence, et faire l'objet d'une vérification de compatibilité avec la version de moteur installée. Les compétences ne constituent pas une dépendance runtime.

## Références

- [Agent Skills — specification](https://agentskills.io/specification)
- [Microsoft Skills — structure et divulgation progressive](https://github.com/microsoft/skills/blob/main/.github/docs/skills.md)

Les plugins/outils d’agents sont documentés séparément dans [`../../ai/plugins/PLUGIN_REGISTRY.md`](../../ai/plugins/PLUGIN_REGISTRY.md); ils ne sont pas des dépendances obligatoires du runtime.


## Routage et activation

Le registre canonique est `skills/TASK_ROUTING.json`. Le projet contient 41 Skills métier et 16 Skills PlayCanvas officiels épinglés dans `.agents/skills/`. Les Skills méta du projet orchestrent les sessions et le playtest, sans créer de seconde table de routage.

Après chaque sélection, renseigner `skills/ACTIVE_TASK.json` avec la liste exacte des Skills/modules choisis et réellement lus. Lancer `npm run check:skills`. Un Projet ChatGPT ne doit pas être supposé autodécouvrir ou activer automatiquement `.agents/skills/` ; lire explicitement les fichiers pertinents.
