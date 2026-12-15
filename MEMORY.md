# Mémoire technique courante — GANJA DYNASTY

> Tampon opérationnel du dépôt au 15 décembre 2026. Le journal complet reste dans `GIT_HISTORY.md`. Cette fiche indique le vrai tronc, les preuves récentes, les limites et la tranche active.

## Tronc et architecture

- Dépôt canonique : `newlife-cmyk/ganja-dynasty`.
- Version du projet observée : `0.12.3-preview.49`.
- Dernier commit de `main` avant la tranche active : `49320044394b8d96ed9b5b8053d109ec4eac0f93` (PR #30, charrette Sculta).
- Renderer de production : PlayCanvas Engine 2.24.4 ; WebGPU tenté en premier, WebGL2 fallback. Rapporter le backend réellement créé.
- Three.js/R3F/Rapier : rollback explicite `?renderer=three-legacy` uniquement. Aucune nouvelle feature sur cette voie.
- UI : React 19. Autorité métier : TypeScript/Zustand dans `src/simulation` et `src/core/store.ts`. Le renderer reste une projection.
- Persistance : `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1`. Aucun changement de schéma dans les PR #30 et #31.
- Ne pas confondre test Chromium/SwiftShader avec benchmark matériel, WebGPU physique ou revue artistique sur la machine utilisateur.

## Jalons fusionnés

- PR #22 : pack GPT Skills 1.0 réconcilié ; 15 compétences métier fusionnées, adaptations PlayCanvas consolidées.
- PR #23 : deuxième résident coursier et deuxième charrette possédée par son résident, recrutement par la caravane.
- PR #26 : pipeline de modélisation Sculta `sculta-3d@0.4.6`, cinq sources paramétriques et cinq GLB versionnés.
- PR #30 : projection du GLB Sculta sur les charrettes physiques. La racine `ContainerEntity`, son collider/rigidbody, ses interactions et ses `ItemEntity` restent séparés du maillage visuel. Le modèle legacy reste pour les convois et le fallback. Merge squash `49320044394b8d96ed9b5b8053d109ec4eac0f93`.
- Sculta : seule la charrette de coursier est reliée au runtime. Pressoir, décortiqueuse, claie et caisse restent hors runtime tant qu'ils ne sont pas raccordés à de vrais postes/conteneurs métier.

## Tranche active — PR #31

- PR : https://github.com/newlife-cmyk/ganja-dynasty/pull/31
- Branche courte : `work/playcanvas-two-courier-save-reload`.
- Base : `main@49320044394b8d96ed9b5b8053d109ec4eac0f93`.
- Dernier commit de logique au moment de ce tampon : `3a416d21bbfb231ff0cf0d15b1c1562ee78c6349` ; dernier renforcement de test : `4466700cba7df6e08de83b8d6939f015c54335c7`.
- Ajoute une intégration qui recrute deux coursiers avec l'action publique `hireResidentForPost`, leur attribue deux charrettes possédées et envoie deux portions réservées d'une même pile physique vers le même buffer.
- Corrige l'affectation de haul : réservations multiples autorisées sur une pile fractionnable uniquement lorsque la somme réservée reste inférieure ou égale à la quantité réelle ; le verrou exclusif est conservé par worker.
- Au pickup, `executeTransferItem` garde le reliquat sur l'ItemEntity parent et donne un ID enfant déterministe à la portion transportée ; le job suit le nouvel ID. La deuxième réservation continue de viser le parent et son reliquat réel.
- Le store projette l'état de travail `hauling/blocked/off_shift` par `workerActorId` vers chaque résident coursier, et non plus seulement Mireille.
- Le test rejette une troisième demande qui dépasserait les deux unités disponibles, vérifie le transport des deux portions, les deux charrettes vides après dépôt, la conservation de masse/quantité, la transition workforce hauling → off_shift pour les deux résidents et deux cycles save/load v14 (en route puis après livraison).
- Aucune migration de sauvegarde : `SAVE_VERSION=14` inchangé.

## Validation observée sur la tranche #31

Sur le commit de logique `3a416d21bbfb231ff0cf0d15b1c1562ee78c6349` avant le dernier renforcement du test :
- Suite Vitest complète : PASS, 426 tests passés, 4 ignorés.
- TypeScript strict : PASS.
- Build production PlayCanvas : PASS.
- Run stable `49616912834` : suite complète passée ; A* / jobs autonomes encore en cours lors du dernier relevé.
- Run browser `49616912626` : installation Chromium/Playwright en cours lors du dernier relevé.
- Le renforcement `4466700cba7df6e08de83b8d6939f015c54335c7` ajoute la vérification off_shift après livraison et après hydrate ; cette assertion et les workflows doivent être relus sur le HEAD final de PR #31. Aucun PASS de la totalité Netlify/Chromium ne doit être inféré avant leur fin.

## Skills et continuité

- Skills projet canoniques sous `skills/<nom>/SKILL.md`, sélectionnés via `skills/TASK_ROUTING.json`.
- Lire `AGENTS.md`, `MEMORY.md`, `NEXT_TASK.md`, `CHECKS.md`, le skill de routage exact, puis uniquement les modules/Skills du profil actif.
- Les Skills PlayCanvas amont restent sous `.agents/skills/` avec adaptations dans `docs/ai/PLAYCANVAS_PROJECT_ADAPTATIONS.md`.
- Un Projet ChatGPT ne garantit pas l'autodécouverte des Agent Skills : lire explicitement les fichiers et remplir `skills/ACTIVE_TASK.json`.
- Une branche courte par tranche, une PR, CI sur le HEAD final, squash merge. Ne pas développer Three en parallèle.
- Ne pas prétendre supprimer une branche si l'action GitHub de suppression n'est pas disponible.

## Limites non négociables

- La PR #31 prouve la logique multi-coursiers, réservation partielle, livraison et save/load par test d'intégration TypeScript ; la tournée complète à deux coursiers n'a pas encore sa preuve E2E Chromium avec deux modèles Sculta visibles simultanément.
- Chromium CI utilise SwiftShader ; pas de benchmark GPU matériel ni de certification WebGPU.
- Vite émet encore des avertissements de chunks volumineux ; optimiser par mesure, pas par intuition.
- Terrain relief, transitions de toutes les régions, device loss/restore, animation de travail et parité de tous les bâtiments restent à certifier.
- Les quatre autres GLB Sculta ne doivent pas créer de machines, inventaires ou matière fictifs ; ils ne seront raccordés qu'à des postes métier existants.
