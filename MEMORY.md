# Mémoire technique courante — GANJA DYNASTY

> Tampon opérationnel. L'historique complet demeure dans `GIT_HISTORY.md` et dans le graphe Git ; cette fiche ne conserve que l'état courant, les preuves structurantes, les limites et la prochaine tranche.

## Tronc et architecture

- Dépôt : `newlife-cmyk/ganja-dynasty`.
- Version de travail : `0.12.3-preview.49`.
- Dernier tronc vérifié : `main@963dae09dad69cbb00b505b8921996290dd276e5` (fusion squash de la PR #21 — Skills PlayCanvas officielles).
- Renderer de production : PlayCanvas Engine 2.24.4, demandé en WebGPU puis fallback WebGL2 ; consigner le backend réellement créé.
- Three.js / R3F / Rapier : rollback explicite `?renderer=three-legacy` uniquement. Pas de nouvelle fonctionnalité sur cette voie ; ne pas la supprimer avant parité complète validée selon ADR 0004.
- UI : React 19. Autorité gameplay : TypeScript/Zustand dans `src/simulation` et `src/core/store.ts`. Stocks, ItemEntity, réservations, jobs, navigation, économie et sauvegardes ne sont jamais détenus par le renderer.
- Persistance : `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1`. Une évolution de schéma nécessite migration additive et tests dédiés.

## Jalons fusionnés sur main

- PR #14 : projection des trajets et phases de résidents dans PlayCanvas.
- PR #15 : charrette persistante de Mireille et projection de son cargo ItemEntity réel.
- PR #16 : inspection et transferts sacoche ↔ charrette autorisés, par commandes transactionnelles.
- PR #17 : E2E Chromium du root raycast, inventaire physique, transfert aller-retour, ledger v14 et fermeture hors-portée.
- PR #18 : diagnostic du root raycast de la charrette.
- PR #20 : correction caméra/visée pour le ramassage physique et cohérence de version.
- PR #21 : 16 Skills PlayCanvas officiels intégrés dans `.agents/skills/`, avec 18 références, provenance upstream épinglée et licence MIT.

## Preuves CI récentes

- PR #21, HEAD `181ca42189bcf0288b7d2d4769aa572c24920b0a` : stable `49476798707` PASS et runtime Chromium `49476798693` PASS.
- Merge sur main `963dae0` : stable/Netlify `49477521005` PASS et runtime PlayCanvas `49477521240` PASS.
- Les workflows PR #20 `49476085608` (stable) et `49476085548` (runtime) étaient PASS sur le head testé `ae25ed3c4db9e80780bed31fbf599f87accbfe2f`.
- Ces workflows prouvent uniquement les checks exécutés pour leurs SHA. Ils ne constituent pas une certification matérielle GPU ou une validation de toutes les zones et interactions non couvertes.

## État Skills et orchestration

- 41 Skills canoniques GANJA DYNASTY sous `skills/<nom>/SKILL.md`, sélectionnés par l'unique routeur `skills/TASK_ROUTING.json`.
- Deux Skills méta projet sous `.agents/skills/ganja-dynasty-*/` pour l'orchestration et les playtests.
- 16 Skills PlayCanvas upstream sous `.agents/skills/`, commit amont `252866cbe3b0ce5061e62f8292c84e73a17c2560`, version `@playcanvas/skills 0.7.1`, MIT.
- Le pack utilisateur GPT 1.0.0 contient 15 compétences spécifiques + 16 adaptations PlayCanvas. Les 15 domaines métier sont fusionnés dans les Skills canoniques ; un seul nouveau Skill dédié a été ajouté : `playcanvas-shader-debugging`. La carte de provenance est dans `docs/ai/GPT_SKILLS_PACK_INTEGRATION.md`.
- `docs/ai/GPT_SKILLS_KNOWLEDGE.md` sert de bibliothèque indexable ; `docs/ai/GPT_PROJECT_INSTRUCTIONS.md` explique le chargement explicite. Un Projet ChatGPT ne garantit pas l'autodécouverte de `.agents/skills/` : lire réellement les fichiers sélectionnés et mettre à jour `skills/ACTIVE_TASK.json`.
- PR #22 est ouverte sur `work/gpt-skills-pack-integration` pour finaliser la fusion du pack et les corrections de documentation. La CI doit réussir sur son dernier HEAD avant merge.

## Limites à ne pas masquer

- Parité PlayCanvas encore incomplète : deuxième transporteur/charrette, autres travailleurs et itinéraires physiques, shipments inter-villages, interactions d'autres bâtiments, transitions de toutes les zones, device loss/restore, rigs/animations de travail et benchmarks matériels restent à certifier.
- Les captures Chromium historiques utilisent WebGL2/SwiftShader : pas un benchmark GPU matériel et pas une preuve d'activation WebGPU.
- Vite avertit encore sur des chunks de grande taille ; le code-splitting reste un chantier d'optimisation à mesurer.
- Un build vert n'est pas une preuve de qualité visuelle. Ne pas déclarer une vérification qui n'a pas été exécutée.

## Règles Git

- `main` est la seule branche longue durée.
- Une branche courte `work/*` ou `fix/*` par tranche, PR vers main, CI verte sur le HEAD exact, merge puis nettoyage de branche seulement après intégration.
- Préserver les branches et travaux utiles ; pas de force-push, reset destructif ou suppression massive.

## Prochaine tranche gameplay

Ajouter un second résident transporteur réellement recruté et une seconde `ContainerEntity(kind=cart)` persistante. Le dispatcher doit réserver atomiquement sources, quantités et capacités des deux chariots, gérer deux jobs simultanés et les échecs récupérables, puis prouver save/load v14 et interactions Chromium. Ne pas commencer les shipments physiques inter-villages avant cette certification. Voir `NEXT_TASK.md`.
