# Mémoire technique courante — GANJA DYNASTY

> Tampon opérationnel. L'historique complet demeure dans `GIT_HISTORY.md` et dans le graphe Git ; cette fiche ne conserve que l'état courant, les preuves structurantes, les limites et la prochaine tranche.

## Tronc et architecture

- Dépôt : `newlife-cmyk/ganja-dynasty`.
- Version déclarée dans `package.json` : `0.12.3-preview.49` (ne pas déduire une nouvelle version du nom d'une branche).
- HEAD observé : `main@5bea3835efd6e9b4a85352c909630595639e771b`, après fusion de la PR #22 (skills GPT) puis de la PR #23 (deuxième coursier).
- Renderer de production : PlayCanvas Engine 2.24.4, WebGPU demandé en premier puis fallback WebGL2 ; toujours consigner le backend effectivement créé.
- Three.js / R3F / Rapier : rollback explicite `?renderer=three-legacy` uniquement. Pas de nouvelle fonctionnalité sur cette voie ; ne pas la supprimer avant parité complète validée selon ADR 0004.
- UI : React 19. Autorité gameplay : TypeScript/Zustand dans `src/simulation` et `src/core/store.ts`. Stocks, ItemEntity, réservations, jobs, navigation, économie et sauvegardes ne sont jamais détenus par le renderer.
- Persistance : `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1`. Une évolution de schéma nécessite migration additive et tests dédiés.

## Jalons fusionnés sur main

- PR #14 : projection des trajets et phases de résidents dans PlayCanvas.
- PR #15 : charrette persistante de Mireille et projection de son cargo ItemEntity réel.
- PR #16 : inspection et transferts sacoche ↔ charrette autorisés par commandes transactionnelles.
- PR #17 : E2E Chromium du root raycast, inventaire physique, transfert aller-retour, ledger v14 et fermeture hors-portée.
- PR #18 : diagnostic du root raycast de la charrette.
- PR #20 : correction caméra/visée pour le ramassage physique et cohérence de version.
- PR #21 : 16 Skills PlayCanvas officiels intégrés sous `.agents/skills/`, 18 références, provenance upstream épinglée et licence MIT.
- PR #22 : pack GPT Skills 1.0 réconcilié avec le système canonique ; 15 domaines métier fusionnés, adaptations locales des 16 skills PlayCanvas conservées, nouveau skill shader dédié, instructions Projet ChatGPT et correction de concurrence CI par PR.
- PR #23 : deuxième coursier réellement recruté et seconde charrette physique possédée par son résident ; dispatch simultané étendu à deux travailleurs.

## Skills et orchestration

- 41 Skills canoniques GANJA DYNASTY sous `skills/<nom>/SKILL.md`, sélectionnés par l'unique routeur `skills/TASK_ROUTING.json`.
- Deux Skills méta projet sous `.agents/skills/ganja-dynasty-*/` pour l'orchestration et les playtests.
- 16 Skills PlayCanvas upstream sous `.agents/skills/`, commit amont `252866cbe3b0ce5061e62f8292c84e73a17c2560`, version `@playcanvas/skills 0.7.1`, MIT.
- Le pack utilisateur GPT 1.0 contient 15 compétences spécifiques + 16 adaptations PlayCanvas. Les 15 domaines métier sont fusionnés dans les Skills canoniques ; un seul nouveau skill autonome a été ajouté : `playcanvas-shader-debugging`.
- Les compléments de projet pour les 16 skills moteur sont dans `docs/ai/PLAYCANVAS_PROJECT_ADAPTATIONS.md`. Pour une tâche moteur, lire le skill PlayCanvas upstream correspondant **et** sa section projet.
- `docs/ai/GPT_SKILLS_KNOWLEDGE.md` sert de bibliothèque indexable ; `docs/ai/GPT_PROJECT_INSTRUCTIONS.md` explique le chargement explicite. Un Projet ChatGPT ne garantit pas l'autodécouverte de `.agents/skills/` : lire réellement les fichiers sélectionnés et mettre à jour `skills/ACTIVE_TASK.json`.

## Preuves CI

- PR #22, HEAD `286c96eb86a8b0822acce160d0ee5f70819d9f45` : stable `49480298670` PASS et runtime Chromium `49480298676` PASS. Merge squash sur main `2de67906f484d48aead5f8bb2a1c4ee2a42dc91f`.
- PR #23, HEAD `624975209a014813bea75b4c54fe52f70b68fdf5` : stable `49480020899` PASS et runtime Chromium `49480020903` PASS. Merge squash sur main `5bea3835efd6e9b4a85352c909630595639e771b`.
- Sur `main@5bea383`, le runtime post-merge `49480968306` est PASS (pickup replay, mouvement/persistance, TypeScript strict, build de production, Chromium PlayCanvas Ammo, déplacement/saut/atterrissage de BUD, artefact runtime).
- Le workflow stable post-merge `49480968404` est encore en cours au moment de cette mise à jour : validate skills, Vitest, A*, workforce, audit matière 120 jours, build et packaging Netlify sont PASS ; les derniers contrôles Chromium/renderer sont en cours. Ne pas le marquer PASS avant son statut final.
- Les workflows PR certifient les SHA de PR indiqués. Chromium CI utilise WebGL2/SwiftShader ; cela ne prouve ni le fonctionnement WebGPU matériel, ni les performances GPU physiques, ni une validation visuelle sur la machine utilisateur.

## État exact du deuxième coursier

- Poste de recrutement : `br-coursier`, capacité deux. Le candidat doit réellement arriver dans le village et être promu via la commande publique de recrutement.
- Le test de domaine utilise l'itinérant `voyageur-basse_rive-8` comme fixture déterministe ; ce nom ne doit pas être codé en dur dans le comportement runtime.
- La charrette secondaire est provisionnée uniquement après l'embauche d'un résident permanent coursier ; identifiant `basse-rive-courier-cart:<residentId>`, propriétaire `resident:<residentId>`, capacité 80 kg / 160 L / 16 slots, provisionnement idempotent.
- Le validateur de scheduler prouve deux demandes actives affectées à deux travailleurs/cartes distincts, réservation de deux slots entrants, aucun job dupliqué lors d'un retry et fallback vers le panier lorsque la charrette est pleine.
- La preuve navigateur PR #23 vérifie encore le runtime de BUD et ses interactions physiques ; elle ne constitue pas un playtest E2E d'une tournée complète à deux charrettes chargées. Ce dernier point est la prochaine tranche.

## Limites à ne pas masquer

- Les deux charrettes et le dispatch multi-travailleurs existent au niveau domaine/scheduler/store/snapshot, mais une tournée complète à deux charrettes chargées n'a pas encore de preuve navigateur dédiée.
- Parité PlayCanvas encore incomplète : transports multi-zones, shipments inter-villages, interactions de toutes les machines/bâtiments, transitions de toutes les régions, device loss/restore, rigs/animations de travail et benchmarks matériels restent à certifier.
- Vite avertit encore sur des chunks de grande taille ; le code-splitting reste un chantier d'optimisation à mesurer.
- Un build vert n'est pas une preuve de qualité visuelle. Ne pas déclarer une vérification qui n'a pas été exécutée.

## Règles Git

- `main` est la seule branche longue durée.
- Une branche courte `work/*`, `fix/*` ou `docs/*` par tranche, PR vers main, CI verte sur le HEAD exact, merge puis nettoyage de branche seulement après intégration.
- Préserver les branches et travaux utiles ; pas de force-push, reset destructif ou suppression massive.

## Prochaine tranche gameplay

Voir `NEXT_TASK.md` : playtest Chromium E2E du deuxième coursier et des deux charrettes avec vrais ItemEntity, chargement, trajets concurrents, interactions, livraisons et sauvegarde v14. Ne pas commencer les shipments physiques inter-villages avant cette preuve.
