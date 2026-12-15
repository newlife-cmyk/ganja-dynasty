# Mémoire technique courante — GANJA DYNASTY

> Tampon opérationnel. Le graphe Git et `GIT_HISTORY.md` conservent l'historique ; cette fiche contient uniquement l'état courant, les preuves pertinentes, les limites et la tranche active.

## Tronc et architecture

- Dépôt : `newlife-cmyk/ganja-dynasty`.
- Version déclarée : `0.12.3-preview.49` ; ne pas déduire une version du nom de branche.
- `main` observé : `758bb5cb31a6a276241d81fe2e04d5e572f42bd6` (PR #24, handoff après les fusions #22/#23).
- Renderer par défaut : PlayCanvas Engine 2.24.4 ; WebGPU demandé en premier, WebGL2 fallback ; toujours rapporter le backend réellement créé.
- Three.js/R3F/Rapier : rollback explicite `?renderer=three-legacy` seulement. Aucune nouvelle feature sur cette voie ; ne pas retirer le rollback avant la parité ADR 0004.
- UI : React 19. Autorité métier : TypeScript/Zustand dans `src/simulation` et `src/core/store.ts`. Renderer = projection seule.
- Persistance : `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1`. Ne pas changer sans migration additive et tests.

## Jalons intégrés

- PR #14–#20 : projection des résidents, charrette Mireille, inventaire et transferts, E2E cart, diagnostics raycast, cadrage caméra/pickup.
- PR #21 : 16 Skills PlayCanvas officiels, 18 références, commit amont épinglé `252866cbe3b0ce5061e62f8292c84e73a17c2560`, MIT.
- PR #22 : pack GPT Skills 1.0 réconcilié ; 15 compétences métier fusionnées, adaptations projet des Skills PlayCanvas, skill shader et instructions Projet ChatGPT.
- PR #23 : deuxième résident coursier recruté via le flux normal et deuxième charrette possédée ; dispatch simultané à deux travailleurs.
- PR #24 : handoff/mémoire rafraîchis après les fusions.

## Preuves CI récentes

- PR #22, HEAD `286c96eb86a8b0822acce160d0ee5f70819d9f45` : stable `49480298670` PASS, runtime `49480298676` PASS.
- PR #23, HEAD `624975209a014813bea75b4c54fe52f70b68fdf5` : stable `49480020899` PASS, runtime `49480020903` PASS.
- Main `5bea3835` : stable `49480968404` PASS, runtime `49480968306` PASS.
- Main `758bb5cb` : stable `49482163384` PASS et runtime `49482163696` PASS.
- Ces runs prouvent uniquement les étapes exécutées sur leur SHA. Chromium CI utilise WebGL2/SwiftShader : ni preuve WebGPU matériel, ni benchmark GPU matériel, ni inspection visuelle sur la machine utilisateur.

## Skills et orchestration

- 41 Skills projet canoniques sous `skills/<nom>/SKILL.md`, sélectionnés par l'unique routeur `skills/TASK_ROUTING.json`.
- Deux Skills méta Ganja sous `.agents/skills/ganja-dynasty-*/`.
- 16 Skills PlayCanvas officiels conservés dans `.agents/skills/` avec sources, refs, commit et licence.
- Pack GPT source : 15 compétences spécifiques + 16 adaptations PlayCanvas ; les 15 compétences projet sont fusionnées, pas dupliquées. Le seul skill projet autonome ajouté est `playcanvas-shader-debugging`.
- Lire aussi `docs/ai/PLAYCANVAS_PROJECT_ADAPTATIONS.md` pour chaque Skill PlayCanvas officiel retenu.
- Les instructions Projet ChatGPT et la bibliothèque sont sous `docs/ai/`. Un Projet ChatGPT ne garantit pas l'autodécouverte d'Agent Skills : lire explicitement chaque fichier et remplir `skills/ACTIVE_TASK.json`.

## Assets et pipeline PlayCanvas

- Tranche active : `work/playcanvas-asset-pipeline`, née de `main@5bea3835`, fusionnée avec le handoff `main@758bb5cb` sans écraser son historique.
- Catalogue prévu : 42 fichiers suivis — 4 GLB, 36 PNG, 2 WebP de référence ; 3 GLB + 27 PNG chargés directement par PlayCanvas.
- Modèles runtime : cottage, chêne procédural et charrette procédurale. `hemp-field.glb` est un prototype non chargé.
- Les 2 WebP Bud sont reference-only ; source, auteur et licence non consignés. Ne pas les redistribuer sans vérification.
- Aucun modèle hero GLB/Blend de Bud trouvé dans les assets suivis. Pas de revendication AAA.
- Le sol PlayCanvas reste une surface plane ; le heightfield/relief réaliste est une dette visuelle prioritaire.
- Validateur ajouté en stdlib Python : GLB (headers/chunks/accessors/materials/images/triangles), PNG CRC/décompression/dimensions, WebP RIFF, taille/hash Git, chemins et correspondance URL avec le loader PlayCanvas. `npm run assets:validate` est désormais un gate du workflow stable.
- Ce validateur est structurel, pas un rendu navigateur ni une revue de licence. Il doit encore passer la CI sur le HEAD final de PR #25.

## Tranche active et Git

- PR #25 à ouvrir depuis `work/playcanvas-asset-pipeline` après fusion du commit handoff #24.
- Périmètre : catalogue, validateur/test stdlib, gate CI, correction des MD moteur/art, politique de branches, mémoire et tâche suivante. Aucun code gameplay/save schema ni asset externe modifié.
- Règle : une branche par tranche complète, pas par sous-tâche/document/test. Avant d'ouvrir une branche, examiner les PR ouvertes ; réutiliser celle qui porte déjà le chantier.
- Après merge et CI verte, revenir sur `main` et relire le HEAD courant. Ne supprimer aucune branche historique sans vérifier commits uniques/PR/worktrees et sans autorisation.
- `NEXT_TASK.md` contient une seule tranche suivante non commencée ; les sous-étapes de la tranche active sont dans ACTIVE_TASK/PR.

## Limites non négociables

- La double tournée deux charrettes n'a pas encore de preuve E2E navigateur complète ; PR #23 valide domaine/scheduler mais pas toute la tournée chargée.
- Parité PlayCanvas incomplète : transports multi-zones, shipments inter-villages, autres bâtiments, transitions de toutes régions, device loss/restore, animation de travail, terrain relief et benchmark matériel restent à certifier.
- Vite signale encore des chunks volumineux ; ne pas prétendre à un gain sans mesures.
- Build vert, GLB structurellement valide ou test SwiftShader ne signifient pas qualité AAA.


## Sculta — pipeline de modélisation et premier kit 3D

- PR #26 : intégration du pipeline Sculta dans `feature/sculta-model-pipeline`, rebasée sur `main@019dfcc005fe1d0ecc9cd39d68f534e507b8749f`. Head validé : `8a02fef018ac7ffaa280767b981a1d5112e73ff7`.
- Version outil : `sculta-3d@0.4.6`, CLI réellement exécutée par GitHub Actions. Aucune dépendance Sculta dans le package runtime.
- Sources textuelles : `assets/sculta/models/*.sculta`; catalogue : `assets/sculta/catalog.json`; Skill : `.agents/skills/sculta/SKILL.md`; procédure et MCP : `docs/ai/SCULTA_INTEGRATION.md`.
- Cinq modèles produits en mètres / source Z-up, GLB Y-up : charrette de coursier, pressoir à huile de graines, décortiqueuse de fibres, claie de séchage, caisse renforcée. Total contrôlé : 10 692 triangles, 43 matériaux, zéro arête non-manifold; chaque source Sculta renvoie `WT=ok`, `NM=0`.
- Exports versionnés : `public/models/sculta/*.glb` et manifeste SHA-256. Previews PNG et plans SVG fournis comme artefacts CI; l'asset pack téléchargeable provient du run Sculta `49487391092`.
- Catalogue d'assets mis à jour : 47 ressources suivies, dont 9 GLB. Les cinq modèles Sculta sont `runtime=false` : leurs URLs stables sont préparées dans `src/systems/assets/scultaModelManifest.ts`, mais elles ne sont pas encore chargées par `PlayCanvasWorldRuntime.ts`.
- CI sur le HEAD `8a02fef` : Sculta build `49487391092` PASS; runtime PlayCanvas/Ammo Chromium `49487391096` PASS; stable/Netlify `49487391105` PASS. Audit Skills, suite complète, A* et autonomie production, simulation économique/matière 120 jours, build Netlify, vérification renderer PlayCanvas par défaut et rollback Three passent.
- Limite de contrôle local : le fichier de configuration Proxima sur le poste Windows n'est pas monté ici. Ne pas prétendre avoir installé le MCP local. Snippet stdio épinglé à `sculta-3d@0.4.6` dans `docs/ai/SCULTA_INTEGRATION.md`; Proxima doit démarrer `npx -y -p sculta-3d@0.4.6 sculta-mcp`.
- Sculta cible les objets hard-surface. Garder Meshy/Blender pour l'organique, rigs/skinning et animation; PlayCanvas reste le moteur et l'autorité gameplay reste TypeScript/Zustand/Command Gateway.
