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


## Sculta — premier kit et intégration du chariot PlayCanvas

- Pipeline de contenu intégré historiquement par PR #26 : outil épinglé `sculta-3d@0.4.6`, sources `assets/sculta/models/*.sculta`, catalogue `assets/sculta/catalog.json`, Skill `.agents/skills/sculta/SKILL.md`, procédure `docs/ai/SCULTA_INTEGRATION.md`. Aucune dépendance Sculta n'est chargée dans le bundle runtime.
- Cinq modèles générés et validés en mètres (source Z-up, GLB Y-up) : charrette de coursier, pressoir à huile de graines, décortiqueuse de fibres, claie de séchage et caisse renforcée. Les rapports Sculta d'origine indiquent `WT=ok`, `NM=0`; les sources et exports versionnés restent la vérité pour une nouvelle inspection.
- PR #30 — intégration du chariot — fusionnée dans `main` le 15 décembre 2026. HEAD de PR validé `384b49e3e3ab499e61699c671df1bcac19eef670`; squash commit `49320044394b8d96ed9b5b8053d109ec4eac0f93`.
- Runtime courant : le GLB `courier-handcart` est une projection visuelle de chaque `ContainerEntity(kind=cart)` visible dans le snapshot PlayCanvas. La racine sémantique conserve son ID, propriétaire, interaction, collider et rigidbody cinématiques; les marqueurs cargo proviennent des vrais `ItemEntity`. L'offset vertical est lu dans le profil visuel. Le modèle n'ajoute ni item, ni stock, ni job, ni capacité.
- État du kit dans le runtime main : seule la charrette Sculta est actuellement chargée. Le pressoir, la décortiqueuse, la claie et la caisse existent dans le dépôt/manifeste mais ne sont pas encore reliés dans le runtime à leurs vrais postes ou conteneurs métier.
- CI sur le HEAD main `4932004`: stable/Netlify run [49614565256](https://github.com/newlife-cmyk/ganja-dynasty/actions/runs/49614565256) PASS; PlayCanvas Bud/physical-item Chromium run [49614565236](https://github.com/newlife-cmyk/ganja-dynasty/actions/runs/49614565236) PASS. Tests : 71 fichiers, 425 réussis, 4 ignorés; A* 29 assertions; géométrie routière 1 095; workforce autonome 80; commandes physiques 143; maintenance industrielle 76; audit économique/matières 120 jours PASS.
- Build Netlify main `0.12.3-preview.49`: Node 22.16.0 / npm 10.9.2, `tsc -b && vite build`, 2 143 modules transformés, smoke HTTP/SPA PASS. Le ZIP Netlify contient 94 fichiers; `unzip -t` ne détecte aucune erreur. SHA-256 du Drop `16b60d52709925dadca91c8d17c89aa485c7ad237d536c27fed0796ac70389d6`.
- Browser main : zéro console error, page error, requête échouée ou réponse HTTP en erreur; PlayCanvas/WebGL2 prêt; une charrette Mireille détectée, profil Sculta chargé et collider distinct. Le même ItemEntity `basse-rive-scrap-pile-01` (quantité 2) a été transféré sacoche → chariot → sacoche, avec deux reçus de transfert et sauvegarde/reload v14 sans copie supplémentaire. Marche Bud 0,269 m; saut +0,437 m; erreur verticale à l'atterrissage ~0,009 m.
- Limite de preuve : le workflow browser main ne met en scène qu'une charrette. Le scheduler headless valide l'embauche domaine de deux coursiers, deux acteurs/chariots distincts, dispatch sur deux workers, réservations, rejeu idempotent, capacité et fallback panier (20 assertions); il ne remplace pas encore le playtest Chromium de recrutement réel, tournée simultanée et rechargement à deux charrettes.
- Limite graphique : Chromium CI confirme WebGL2, pas un benchmark sur GPU physique. Vite émet toujours un avertissement de chunks >500 kB : vendor PlayCanvas ~2,87 MB, vendor Physics ~2,26 MB, Ammo ~1,91 MB, Three legacy ~756 kB et store ~671 kB non gzippés. Prévoir du découpage différé sans casser le rollback explicite.
- Archive certifiée main : workflow artifact [16914299485](https://github.com/newlife-cmyk/ganja-dynasty/actions/runs/49614565256/artifacts/16914299485). Preuve navigateur [16915366787](https://github.com/newlife-cmyk/ganja-dynasty/actions/runs/49614565236/artifacts/16915366787).
- Le MCP Sculta local de Proxima n'est pas déclaré installé : sa configuration Windows n'est pas accessible dans cet environnement. Le snippet stdio épinglé est dans `docs/ai/SCULTA_INTEGRATION.md`; ne pas prétendre avoir configuré le poste local.
- Sculta reste adapté aux objets hard-surface. Garder Meshy/Blender pour formes organiques, habitants, animaux, rigs/skinning et animation; PlayCanvas demeure le renderer de production et le backend TypeScript/Zustand/Command Gateway l'autorité métier.
