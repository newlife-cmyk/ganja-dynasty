# Règles de travail pour agents IA

## Ordre de lecture minimal
1. `MEMORY.md`
2. `NEXT_TASK.md`
3. `npm run context` et `git status --short`
4. Skill `skills/project-onboarding/SKILL.md`, puis au plus un autre skill nécessaire
5. Les modules/tests concernés seulement

Ne pas relire les documents sous `docs/archive/`, ni tout le dépôt, sans besoin précis. Git est la source du delta. Le code est l'autorité sur ce qui fonctionne réellement.

## Contrats non négociables
- Préserver les systèmes existants et la sauvegarde `SAVE_VERSION=14` ; toute évolution de format requiert migration et tests.
- Simulation/économie/IA indépendantes du framerate et du renderer. Le pathfinding ne doit jamais tourner dans un callback de rendu ni le pas physique.
- Aucun système « automatique » ne doit créer des stocks ou productions physiques fictifs : réservation, transfert, transformation, sortie et stockage doivent être transactionnels.
- Une entité de bâtiment doit réserver ses accès/piétons et garder une liaison accessible à la route ; ne jamais corriger les routes en faisant disparaître des bâtiments sans demande.
- Cache assets : même URL/clé de loader que le composant consommateur ; gérer échec, timeout, fallback et cycle de vie GPU.
- Ne pas précharger des ressources futures non jouables ; précharger l'ensemble des actifs du manifeste de session avant le Canvas.
- Pas de nouvelle bibliothèque de moteur/navigation/PWA sans benchmark, compatibilité Vite/Netlify, licence, maintenance et décision ADR.
- Tout claim de vérification doit nommer la commande réellement exécutée. Ne jamais confondre syntaxe, tests ciblés, tests complets, bundle et runtime navigateur.

## Discipline par build
1. Consulter le delta Git et les critères de `NEXT_TASK.md`.
2. Écrire un plan court pour les travaux multi-fichiers.
3. Modifier une tranche cohérente ; éviter la refonte simultanée de simulation, renderer et données.
4. Lancer validations ciblées et tests associés ; contrôler liens Markdown et Agent Skills si docs modifiées.
5. Mettre à jour `MEMORY.md`, `NEXT_TASK.md`, `BUILD_REPORT-*` et notes de version.
6. Relire le diff, vérifier les secrets/artefacts, commit avec message explicite.

## Gestion de la mémoire
- `MEMORY.md` est le tampon concis et vivant, pas un journal brut.
- `NEXT_TASK.md` ne contient que la prochaine tranche.
- `docs/archive/` reçoit les journaux historiques, anciens rapports et prompts obsolètes.
- `npm run context` affiche le commit/delta sans re-scanner les archives.
- Chaque changement livré = un commit ; chaque version testée = tag seulement après validation requise.
