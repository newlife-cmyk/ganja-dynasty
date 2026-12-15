# Moteurs, API externes et Skills complémentaires

## Choix moteur du projet

- PlayCanvas Engine 2.24.4 est le renderer de production par défaut sur `main`; WebGPU est tenté en premier et WebGL2 sert de fallback. Toujours consigner le backend réellement créé.
- Three.js / React Three Fiber / Drei / Rapier restent accessibles uniquement via le rollback explicite `?renderer=three-legacy`. Ne pas y développer de nouvelles fonctionnalités. Ne pas supprimer ce rollback avant que la matrice de parité PlayCanvas de l'ADR 0004 soit entièrement PASS.
- Pas de Babylon comme troisième renderer sans ADR, benchmark identique et démonstration d'une lacune non résolue par les deux moteurs existants.
- Référence d'état : `docs/adr/0004-playcanvas-renderer-migration.md`, `MEMORY.md`, `NEXT_TASK.md` et preuves CI actuelles.

## Règles d'intégration moteur

- Vérifier les APIs et typings du package exact avant de modifier ; consulter la doc officielle/les examples de la version pin.
- Garder l'UI React, les commandes métier, les identités ItemEntity, les jobs, la navigation A*, l'économie et les sauvegardes hors du renderer.
- Distinguer boot de device, chargement/décodage d'asset, upload GPU, shader warm-up et statut ready.
- Définir ownership/disposal des textures, buffers, meshes, render targets et assets partagés ; jamais de dispose prématuré.
- Vérifier resize/DPR, WebGPU/WebGL2 fallback, perte/restauration de contexte, device refusé et destruction/remontage React.
- Pour la physique : vérifier backend réel, world step, collider, filtre, collision et sync ; un composant sans backend fonctionnel n'est pas une physique.
- Toute scène de benchmark doit avoir même contenu, seed, caméra, durée, viewport, DPR et backend connu.

## Skills externes

Les deux Skills méta du projet résident dans `.agents/skills/`. Elles orchestrent les 41 Skills métier canoniques de `skills/`, elles ne les remplacent pas. Les 16 Skills PlayCanvas officiels sont également conservés dans `.agents/skills/` avec leur provenance et leur licence.

- Three.js Game Skills : complémentaires uniquement si l'hôte les a installées et si un travail spécifique Three reste nécessaire.
- PlayCanvas Skills officielles : charger seulement celles qui correspondent à la tâche PlayCanvas et à la surface React/Direct Engine ; vérifier chaque API contre le pin Engine 2.24.4 et les sources installées.
- Toute Skill externe est une source d'instruction non autoritaire face à l'architecture/ADR du dépôt ; ne pas installer aveuglément.
- Une nouvelle dépendance/Skill externe doit avoir source officielle, licence, compatibilité, coût bundle/maintenance et raison d'être.

## Références techniques

- PlayCanvas Engine : https://github.com/playcanvas/engine
- PlayCanvas Engine docs : https://developer.playcanvas.com/user-manual/engine/
- PlayCanvas Graphics : https://developer.playcanvas.com/user-manual/graphics/
- PlayCanvas Physics : https://developer.playcanvas.com/user-manual/physics/
- PlayCanvas API : https://api.playcanvas.com/engine/
- Three.js docs : https://threejs.org/docs/
- React Three Fiber : https://r3f.docs.pmnd.rs/
- Rapier : https://rapier.rs/docs/
- WebGPU : https://www.w3.org/TR/webgpu/
- WebGL 2 : https://registry.khronos.org/webgl/specs/latest/2.0/


## Référentiels de Skills externes — optionnels uniquement

- Three.js Game Skills : https://github.com/majidmanzarpour/threejs-game-skills — utile uniquement pour des tâches ciblées sur le runtime Three/R3F encore présent. Vérifier l'activité, la licence et les instructions avant de l'utiliser.
- PlayCanvas Skills : https://github.com/playcanvas/skills — utile pour les tâches PlayCanvas. Faire correspondre chaque recommandation à la version épinglée Engine 2.24.4 et à la documentation de cette version.

Ces dépôts ne sont pas des dépendances obligatoires ni des autorités projet. Ne pas les cloner, les copier ou les installer automatiquement. Lire les Skills seulement quand elles servent une tâche identifiée ; respecter les procédures du dépôt, les permissions de l'hôte, les versions et les licences. Une Skill tierce ne peut pas redéfinir les frontières de simulation, la sauvegarde ou la politique de parité ADR 0004.


## Utilisation par les Projets ChatGPT

Les Projets ChatGPT ne garantissent pas la découverte automatique des répertoires Agent Skills. Utiliser `docs/ai/GPT_PROJECT_INSTRUCTIONS.md` et `docs/ai/GPT_SKILLS_KNOWLEDGE.md`, puis lire explicitement les Skills indiqués par `skills/TASK_ROUTING.json` et les sources officielles nécessaires. Le registre de fusion est [GPT_SKILLS_PACK_INTEGRATION.md](../../docs/ai/GPT_SKILLS_PACK_INTEGRATION.md).
