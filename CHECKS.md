# Historique des contrôles du socle gameplay preview.47 — statuts du checkout antérieur à l'intégration IA

## Build et cohérence

| Commande / contrôle | Résultat | Portée |
|---|---:|---|
| `check:env` | PASS | Node 22.16.0 |
| `check:dependencies` | PASS | 286 fichiers, 185 imports externes, aucun paquet non déclaré ; React plugin 5 / Vite 7 alignés |
| `check:source-imports` | PASS | 284 fichiers/configurations, 549 imports relatifs, zéro chemin non résolu sur filesystem sensible à la casse |
| `check:repo-hygiene` | PASS · 10 | Hygiène et références de version |
| `check:netlify-pipeline` | PASS · 21 | Configuration, dépendances attendues, routes SPA et headers ; ne constitue pas le build Vite |
| `check:version` | PASS · 6/6 | package, runtime, bootstrap, HUD, benchmark et titre HTML alignés |
| `check:playcanvas-preview` | PASS · 43/43 | Renderer laboratoire isolé, WebGPU/WebGL fallback, assets PBR, cycle de vie et sauvegarde |
| `check:skills` au checkpoint historique | PASS | 39 Skills canoniques avant l'ajout du skill moteur ; la nouvelle branche doit valider le registre à 40 |
| `check:docs` au checkpoint historique | PASS | 481 liens locaux valides sur 338 Markdown avant l'intégration des nouveaux liens |

## Runtime, rendu, qualité et performance

| Contrôle | Résultat |
|---|---:|
| Brand/rendering | PASS · 341 assertions |
| Régressions Netlify historiques | PASS · 11 |
| Diagnostics runtime/assets | PASS · 76 |
| Préchargement startup | PASS · 44 |
| Intégrité rendu Three.js | PASS · 43 |
| Audit rapports runtime | PASS · 14 |
| Qualité graphique | PASS · 22 |
| Graphismes adaptatifs | PASS · 28 |
| Budget animation | PASS · 13 |
| Benchmark performance | PASS · 16 |
| Audit captures performance | PASS · 21 |
| Checkpoint économie / reprise JSON | PASS · 5 |
| Runner audit annuel | PASS · 12 |
| Sécurité cycle de vie graphique | PASS · 11 |
| Validation GLB/PBR | PASS · 2 418 triangles, 8 matériaux, 24 PNG intégrés décodés, bords raccordables |

## Économie et monde

| Contrôle | Résultat |
|---|---:|
| Normalisation monétaire | PASS · 15 |
| Marché des ménages | PASS · 53 |
| Planificateur de réassort | PASS · 43 |
| Affichage du marché vivant | PASS · 23 |
| Audit de réparation statique | PASS · 15 861 |
| Régressions transverses | PASS · 2 228 assertions, 187 TS/TSX analysés |
| Routage routier | PASS · 296 |
| Géométrie routière | PASS · 1 095 ; 40 nœuds, 49 segments, zéro croisement non connecté |
| Bâtiments/charrettes/PNJ/HUD | PASS · 12 |
| Navigation piétonne | PASS · 29 |
| Forêt | PASS · 769 arbres déterministes |
| Habillage sol | PASS · 2 852 touffes, 1 041 arbustes, 350 pierres |
| Résidents / emploi | PASS · 752 navigation ; 110 recrutement et salaires |
| Main-d'œuvre autonome | PASS · 78 |
| Économie des mendiants | PASS · 39 |
| Vêtements seconde main | PASS · 30 |
| Économie ateliers | PASS · 47 |
| Production alimentaire | PASS · 15 jours, 1 665 repas, aucune pénurie |
| Index stock atelier | PASS · 12 |
| Ledger copy-on-write | PASS · 25 |
| Résilience village | PASS · 120 jours / 2 880 h, 13 320 repas, zéro pénurie, santé minimale 100 |
| Incidents ateliers | PASS · 69 |
| Chaîne textile | PASS · 39 |
| Sélection ledger atelier | PASS · 52 |
| Marché village | PASS · 13 |
| Exports physiques régionaux | PASS · 56 |
| Mouvement expéditions | PASS · 22 |

## Backend physique et industrie

| Contrôle | Résultat |
|---|---:|
| Cœur du monde physique | PASS · 50 |
| Commandes physiques | PASS · 143 |
| Réparation Basse-Rive | PASS · 62 |
| Coursier physique | PASS · 62 |
| Store coursier | PASS · 24 |
| Scheduler A* transport | PASS · 11 |
| Approvisionnement poste | PASS · 27 |
| Compost physique | PASS · 33 |
| Gestion/maturation/quarantaine compost | PASS · 26 |
| Eau de compost | PASS · 22 |
| Ouvriers compost autonomes | PASS · 37 |
| Agriculture physique | PASS · 47 |
| Store agriculture | PASS · 41 |
| Chaîne graines de chanvre | PASS · 33 |
| Chaîne tiges/fibres/cordage | PASS · 252 |
| Papier chanvre | PASS · 19 |
| Construction chanvre-chaux | PASS · 27 |
| Pose murale | PASS · 30 |
| Bâtisseurs autonomes | PASS · 24 |
| Filière chaux et bilans thermiques | PASS · 182 |
| Maintenance corrective machines | PASS · 79 |
| Procédures industrielles | PASS · 190 |
| Maintenance préventive | PASS · 76 |
| Diagnostics chaux | PASS · 54 |
| Instrumentation chaux | PASS · 30 |
| Quarantaine combustible | PASS · 95 |
| Reconditionnement combustible | PASS · 60 |
| Récolte → combustible → four | PASS · 44 |
| Carrière → chaux → liant, save/reprise | PASS · 83, 324 ticks, 30 lots de carrière observés |
| Marché chanvre physique | PASS · 39 |
| Nourriture ménages | PASS · 142 |
| Pose/animation repas PNJ | PASS · 105 |
| Stock boutique alimentaire | PASS · 37 |
| Achats ménages | PASS · 39 |
| Biens domestiques | PASS · 55 |
| Store biens domestiques | PASS · 21 |
| Types stricts simulation | PASS | `tsc --strict --noUnusedLocals --noUnusedParameters` sur `src/simulation/*.ts` et géométrie maison ; 0 diagnostic noUnused dans le dernier journal complet. Les diagnostics indépendants TS2502/TS18047/TS18048/TS2365/TS2345 ciblés ont également été corrigés ; compilation complète encore bloquée par les dépendances absentes. |

## Optimisations et cohérence ajoutées

- Les géométries et matériaux des aliments/blocs portés sont partagés entre les avatars ; aucun primitive geometry/material par PNJ.
- 22 éléments inutilisés (imports, fonctions, constantes, variables et paramètres) supprimés dans les systèmes physiques, le runtime PlayCanvas et GreenDistrict ; le contrôle strict de simulation ne signale plus de symbole mort.
- Un contrôle AST vérifie la résolution exacte des imports relatifs ; aucun chemin cassé ou mauvais casing parmi les 549 références. Le préchargement PlayCanvas ne charge plus neuf maps PBR non utilisées (verre, bois sombre, lin/argile) : 27 textures actives au lieu de 36, pour 31 ressources au lieu de 40 avec les quatre GLB.
- La fin des work orders thermiques est atomique avec l'événement `RecipeCompleted` ; la référence active est effacée avant validation des invariants.
- Le typage runtime corrige l'auto-référence du constructeur du ciel PlayCanvas, les accès potentiellement nuls du ciel et aux sous-objets facultatifs du HUD, ainsi que le paramètre rayon trop étroit de la roue.
- Les masses et profils minéraux réels sont hérités dans les recettes d'extinction et de broyage.

## Release bloquée par l'environnement — ne pas masquer

| Commande | Résultat réel |
|---|---|
| `npm run build:netlify` | Le contrat passe (21), puis le preflight échoue : TypeScript, Vite, `@vitejs/plugin-react`, `@types/node` ne sont pas installés dans ce workspace. |
| `npm run build` | Échec de résolution car `node_modules` est absent ; les nombreuses erreurs JSX/paramètres implicites sont une conséquence de l'absence des types React/Zustand/Three/Vite, pas une liste fiable de défauts indépendants. |
| `npm test` | Échec `vitest: not found`, dépendances absentes. |
| `npm view` / installation npm | Échec réseau `EAI_AGAIN registry.npmjs.org`; cache npm sans paquets de projet. |
| `package-lock.json` | Absent ; non fabriqué à la main. |
| Chrome/Firefox WebGL2 | Non exécuté ; le bundle n'existe pas dans cet environnement. |
| `check:all` monolithique | Dépasse le délai de session au cours des tests longs. Les commandes métier/statique listées ont été exécutées individuellement ; les suites Vitest et le vrai build restent non certifiés. |

## Conditions de certification finale

Avec accès au registre npm : `npm install` pour générer un lockfile officiel, vérifier le diff, `npm ci`, `npm test`, `npm run build:netlify`, vérifier `dist/index.html`, puis ouvrir le bundle dans Chrome/Firefox sur WebGL2 et vérifier le parcours de démarrage jusqu'au chargement de Basse-Rive.


## Preview.47 — build Netlify

| Contrôle | Résultat | Portée |
|---|---:|---|
| `node --check` scripts Netlify/lockfile/smoke | PASS | Syntaxe JavaScript valide, sans compilation TypeScript du jeu |
| `check:netlify-pipeline` | PASS · 39 assertions | Root, Node/npm, package-lock, devDependencies, timeout, fallback, sortie et smoke test |
| Fixtures lockfile npm v3 | PASS · 4 cas | Lock valide accepté ; mismatch devDependency, paquet direct manquant et preview périmée rejetés |
| `check:dependencies` | PASS | 289 fichiers, 186 imports externes, aucun paquet non déclaré |
| `check:source-imports` | PASS | 287 fichiers/configs, 551 imports relatifs résolus avec casse exacte |
| `check:version` | PASS · 6/6 | package, runtime, bootstrap, HUD, benchmark, titre HTML |
| `check:skills` | PASS | 39 skills canoniques, pack source 60/60, profil Netlify actif |
| `check:docs` | PASS | 472 liens locaux valides |
| `check:repo-hygiene` | PASS · 10 assertions | Contrat Git/README/NEXT_TASK |
| Harness synthétique de réparation | PASS | Automatisé dans `tools/test-netlify-build-wrapper.mjs` : installation, lockfile test, faux build et serveur HTTP stub ; valide l'orchestration uniquement, pas Vite réel |
| `npm ping` / installation réelle | FAIL · `EAI_AGAIN` | DNS du registre npm indisponible (`EAI_AGAIN`) et HTTPS direct vers l'IP du registre refusé ; la tentative build Netlify a déclenché le fallback mais l'installation n'a pas pu terminer ; aucun `package-lock.json` généré |
| `npm ci`, `npm test`, `tsc -b`, `vite build`, WebGL navigateur | NON EXÉCUTÉS | Dépendances absentes ; certification finale toujours requise sur environnement réseau |

### Interprétation

Le contrat et l'orchestration Netlify sont testés, mais le build du jeu n'est **pas** déclaré réussi. Le déploiement Netlify ne peut être garanti tant qu'une vraie installation npm ne génère pas le lockfile et tant que TypeScript, Vite, Vitest et le smoke test du navigateur n'ont pas passé.

## PlayCanvas production migration — CI 14 décembre 2026

Branche : `feature/playcanvas-production-migration`. Les commandes ci-dessous ont été réellement exécutées par GitHub Actions Linux.

| Contrôle | Résultat |
|---|---|
| npm ci / lockfile v3 | PASS |
| npm audit | PASS |
| context + check:skills | PASS |
| snapshots PlayCanvas | PASS |
| layout, routes, obstacles, parcelles et placements | PASS |
| Bud mouvement/persistance (Vitest) | PASS |
| suite Vitest | PASS — 55 fichiers, 336 PASS, 4 SKIPPED |
| TypeScript strict | PASS |
| build:netlify / Vite production | PASS |
| dist/index.html et smoke HTTP/SPA | PASS |
| Chromium runtime PlayCanvas Ammo, déplacement, saut, atterrissage | NOT RUN / en cours dans le workflow dédié au moment de cette mise à jour |

### Limite de certification

À ce checkpoint historique, le run navigateur était encore en attente. Cette limite est supersédée par la section « ramassage physique positif et reprise v14 » ci-dessous, qui fournit le run et l'artefact réels. Aucun changement de renderer par défaut sur `main` avant que les fonctions essentielles soient toutes PASS et que save/load, interactions, PNJ, véhicules et GPU hardware soient couverts.

## Historique — première certification CI Bud / save-load (état supersédé par la tranche du ramassage positif ci-dessous)

Branche : `feature/playcanvas-production-migration`  
HEAD : `3c281db700afb4a5eb8c3b982aab0fc19b73057b`

| Contrôle | Résultat | Portée |
|---|---:|---|
| Workflow migration complet `49251089896` | PASS | npm/lockfile, audit, skills/router, snapshots, layout, toutes les suites Vitest, TypeScript strict, build Netlify et smoke HTTP/SPA |
| Workflow Chromium `49251089912` | PASS | WebGL2/SwiftShader, Ammo, mouvement, saut, atterrissage, transitions et save/load |
| Marche Bud | PASS · 0,3573 m | Position de l'acteur persistant écrite dans le store |
| Saut / atterrissage | PASS · +0,7327 m / erreur 0,1084 m | Impulsion Space, tampon 200 ms et corps Ammo |
| Transitions | PASS | Serre 7 ↔ Basse-Rive, même ID d'acteur `bud` |
| Save/load v14 | PASS | Retour à `(0, 0.65, 2)`, yaw dérivé 0, ItemEntity count inchangé à 3 |
| JSON sauvegardé | PASS | `version=14`, aucun champ `cameraYaw` |
| Raycast ItemEntity (premier passage) | PASS partiel à ce HEAD historique | Sac de graines détecté ; commande hors portée refusée sans mutation. Le ramassage positif est ensuite certifié dans la section datée ci-dessus |
| Console / réseau | PASS | Aucune erreur JS, requête échouée ou réponse HTTP >=400 |
| Capture screenshots | Avertissement non bloquant | Délai de chargement des polices ; ne constitue pas une preuve visuelle |
| GPU matériel / Netlify hébergé | NON CERTIFIÉ | CI SwiftShader WebGL2 + build/smoke HTTP local uniquement |

Artefact navigateur : `16732909096` (`ganja-dynasty-playcanvas-bud-runtime`).



## PlayCanvas — ramassage physique positif et reprise v14 — 14 décembre 2026

Branche : `feature/playcanvas-production-migration`  
HEAD : `5cd7e1e03cb857a9ce1c05bcbb4476f19c082d92`

| Contrôle | Résultat | Preuve |
|---|---:|---|
| Migration complète | PASS | GitHub Actions `49278316440` — npm ci, audit, skills, tests PlayCanvas, Vitest complet, TypeScript strict, build Netlify/Vite, smoke HTTP/SPA |
| Chromium PlayCanvas + Ammo | PASS | GitHub Actions `49278316474` — document initial et document neuf dans le même contexte navigateur |
| Approche physique de la ferraille | PASS · 3.31494 m | À l'intérieur de la portée autorisée 3.5 m ; aucune téléportation ni modification de l'objet |
| Raycast / commande métier | PASS | ID exact `basse-rive-scrap-pile-01`, acteur `bud`, message de collecte de 2 unités, nombre d'items monde 3 → 2 |
| Contenu du sac | PASS | `ferraille`, quantité 2, provenance `world-node:basse-rive-scrap-pallet` + `quest:district-relay`, condition 100, emplacement `bud-backpack`, une seule référence |
| Save/load v14 | PASS | Nouveau document PlayCanvas prêt en Serre 7, puis `CHARGER` restaure `zone_verte`, Bud à `(0, 0.65, 2)`, yaw dérivé 0 et les deux items restants au sol ; le même ItemEntity est dans le sac |
| Console / réseau | PASS | 0 erreur console/page JS, 0 requête échouée, 0 réponse HTTP >=400 |
| Artefact navigateur | PASS | `16747922506` — `ganja-dynasty-playcanvas-bud-runtime` |
| Captures d'écran | Avertissement non bloquant | Délais de rendu/chargement des polices ; aucune assertion fonctionnelle ne dépend de ces captures |
| GPU matériel / Firefox / hébergement Netlify | NON CERTIFIÉ | CI utilise Chromium WebGL2 SwiftShader ; build et smoke HTTP locaux, pas un déploiement hébergé |

La réussite de cette tranche prouve la transaction réelle et la conservation de l'ItemEntity. Elle ne prouve pas encore le rejeu explicite de la commande pour l'idempotence, la parité des autres familles d'entités, le picking occlusif, la touche E, les PNJ/animations, véhicules, GPU matériel ni la parité complète. Three/R3F reste le renderer par défaut jusqu'à satisfaction de tous les critères de l'ADR 0004.


## Intégration du système de production IA v3 — branche `chore/integrate-autonomous-ai-control-v3`

Statut de code :
- Le pack a été validé à part avant intégration (48 fichiers manifestés, frontmatter, JSON et liens internes valides).
- Les documents de contrôle, prompts, modèles et scripts sont ajoutés sous `ai/production-control/`; aucun ZIP n'est ajouté au dépôt.
- Deux Skills méta sont ajoutées sous `.agents/skills/`; elles n'entrent pas dans le registre des Skills métier.
- La Skill canonique `engine-runtime-device-and-renderer-parity` complète les 39 Skills métier existantes ; le total devient 40.
- Le routeur et le reçu actif sont mis à jour. Le jeu, les assets, le schéma de sauvegarde et les dépendances moteur ne sont pas modifiés par le pack.

| Vérification | État | Preuve |
|---|---|---|
| Validation du ZIP source | PASS | `VERIFY_PACK.py` dans le répertoire temporaire : 48 fichiers manifestés, JSON/frontmatter/liens internes valides |
| Découverte des capacités | PASS | `doctor:agent` — CI migration `49286027524` |
| Production control + audit Skills statique | PASS | `check:production-control` et `audit:agent-skills` — `49286027524` |
| Skills canoniques + routeur | PASS | `check:skills` — 40 canoniques, fusion source 60/60 — `49286027524` |
| Liens Markdown | PASS | `check:docs` — 491 liens locaux sur 371 Markdown, 0 cassé — `49286027524` |
| TypeScript/Vitest/build Netlify + HTTP/SPA smoke | PASS | Migration CI `49286027524` |
| PlayCanvas/Ammo navigateur | PASS | Browser post-merge CI `49285669344`; artefact `16750888075` |
| Ramassage réel + save/load v14 | PASS | ItemEntity exact, 2 unités, parent unique, document neuf, même entité restaurée |
| Console / réseau | PASS | 0 console/page JS errors, 0 failed requests, 0 HTTP errors |
| GPU matériel/WebGPU/Firefox/Netlify hébergé | NON CERTIFIÉ | SwiftShader WebGL2 ; build et smoke HTTP local seulement |

La PR #5 (head `249037fd812460a46c565198ece18fa594ab4a49`) a été fusionnée par squash dans `f4b8f4482d4b4b3afca02e3209a215624024660c`. CI post-merge : migration `49286027524` PASS sur `a911faaee00db1c5ea4bacaa490bc9632bd6c5db`; navigateur `49285669344` PASS sur le merge commit, artefact `16750888075`. Le workflow exécute maintenant explicitement doctor, audit Skills, check Skills et liens docs.


## Portée actuelle de ce fichier

Les tableaux de début décrivent le dernier audit du socle preview.47 **avant** l'intégration du système IA et ne doivent pas être lus comme une validation des nouveaux fichiers. Les résultats de l'intégration sont listés dans la section datée « Intégration du système de production IA v3 ». La migration CI exécute maintenant `doctor:agent`, `check:production-control`, `check:skills` et `check:docs` avant la suite gameplay.


## PlayCanvas — rejeu idempotent du ramassage et restauration v14 — 14 décembre 2026

Branche : `fix/playcanvas-pickup-command-replay` → `feature/playcanvas-production-migration`  
Merge commit : `7e5ca3ade4389aa2ddf70400a5b8945d8c4f1b15`  

| Contrôle | Résultat | Preuve |
|---|---:|---|
| Test ciblé `playCanvasWorldInteraction.test.ts` | PASS · 4/4 | Même commandId, événement unique, parent unique, JSON round-trip, rejeu mauvais objet refusé |
| CI migration | PASS | Run `49290393471` — audit, Skills/router, Vitest complet, TypeScript strict, Netlify build et smoke HTTP/SPA |
| Runtime PlayCanvas/Ammo | PASS | Chromium WebGL2 SwiftShader, Bud marche 0.3574 m, saut 0.4373 m, atterrissage 0.0113 m erreur |
| Ramassage réel | PASS | `basse-rive-scrap-pile-01`, portée observée 3.2037 m, 2 unités, items monde 3 → 2 |
| Rejeu du même commandId | PASS · no-op | Même reçu; aucun changement de world item count ni de worldVersion; un événement `ItemPickedUp` |
| Save/reload v14 | PASS | Nouveau document, même ItemEntity, même provenance/quantité/condition, un parent dans `bud-backpack`; second rejeu no-op |
| Console / réseau | PASS | 0 console errors, 0 page errors, 0 failed requests, 0 HTTP errors |
| Artefact | PASS | `16753588403` (`browser-evidence.json`) inspecté |
| GPU matériel / Firefox / WebGPU matériel / Netlify hébergé | NON CERTIFIÉ | CI utilise SwiftShader; build et smoke HTTP locaux seulement |

La clé de rejeu n'ajoute pas de second ledger : elle réutilise `PhysicalWorldState.receipts` et l'événement du domaine, et refuse une clé qui ne correspond pas à la cible ramassée. `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1` et renderer par défaut inchangés.


## Eau partagée, traitement du combustible et maintenance physique Basse-Rive — 14 décembre 2026

PR #7 fusionnée dans `feature/playcanvas-production-migration` : `bcd988434dacb660a09e5b2462b27d426447e3c7`. Validation CI du commit de la PR `0ad1db5a0ca040cd4db5294b8eebed3aab50f3c5`, run migration `49316008638` : **success**.

| Domaine / commande | Assertions | Résultat |
|---|---:|---|
| `check:physical-organic-compost-water` | 30 | PASS — plancher 1 500 ml, bypass à 0 refusé, exact boundary, plus stricte réserve caller, atomicité, provenance/receipt/replay, save JSON |
| `check:physical-lime-full-chain-integration` | 85 | PASS — carrière finie, concassage, combustible réel profilé, four, eau, slaker, broyeur, livraison liant |
| `check:physical-hemp-paper` | 19 | PASS |
| `check:physical-hemp-construction` — nettoyage/mixer | 27 | PASS |
| `check:physical-hemp-construction` — mur | 30 | PASS |
| `check:physical-hemp-construction` — bâtisseurs | 24 | PASS |
| `check:physical-workstation-supply` | 27 | PASS |
| `check:physical-lime-fuel-quarantine` | 95 | PASS — classification, dispatch, identity/provenance, capacité finie, records/events, JSON round-trip |
| `check:physical-lime-fuel-treatment` | 60 | PASS — séchage tick, re-mesure, kiln release, compost via recette, reject bay physique, event replay/save |
| `check:physical-lime-machine-maintenance` | 79 | PASS — incident concasseur, pause/reprise de work order |
| `check:physical-industrial-maintenance-procedures` | 190 | PASS — procédures multipièces four/slaker/broyeur, outils/EPI, transport, save/load, consommations et reprise |
| `check:physical-industrial-preventive-maintenance` | 76 | PASS — seuils des quatre machines, priorité, safe window, readiness, réparation physique du four |
| **Total validateurs ciblés** | **742** | **PASS** |

La même migration CI a passé `npm test -- --reporter=dot` : 60 fichiers Vitest, 357 tests réussis, 4 ignorés (361 au total), puis `npx tsc -b --pretty false`, build de production Netlify et smoke HTTP/SPA. Audit npm : 0 vulnérabilités; Skills : 40 canoniques et routeur actif complet; documentation sur le commit PR #7 : 495 liens locaux sur 372 fichiers Markdown, 0 cassé.

**Portée et limites :** le plancher de 1 500 ml s'applique au puits physique de la verticale Basse-Rive; les 500 ml réservés au mélangeur sont un tampon aval distinct. Le séchage, la re-mesure, le compostage et le rejet physique du combustible sont implémentés pour les deux buffers source authorés; aucun lavage/regrading générique n'est fourni. Les procédures de maintenance corrective testées couvrent le concasseur d'une part, four/slaker/broyeur d'autre part; le préventif couvre les quatre machines. Un mécanicien et un stock fini seulement. Aucun planificateur multi-région, circuit fermé d'eau, GPU matériel, Firefox ou déploiement Netlify hébergé n'est certifié par ce run.

La PR documentaire #8 (commit `80cdee61e6e892133d2f20649d45e13ca0c664fb`) est fusionnée. CI migration run `49318628716` PASS : Skills 40 canoniques, documentation 496 liens locaux sur 372 fichiers Markdown sans lien cassé, validateurs industriels, Vitest complet, TypeScript strict et Netlify build/smoke.


## Concurrence déterministe du puits physique partagé — PR #9 — 14 décembre 2026

PR #9 fusionnée vers `feature/playcanvas-production-migration` : `951b4bd0530a0e58c4909668be1fed23dd725236`. Branche de travail `fix/shared-water-source-contention`; tête validée `7276186d4b45106f31ff7ba4fd3fed77200ef704`.

| Contrôle | Résultat | Preuve |
|---|---:|---|
| `npm run check:physical-water-contention` | PASS · 48 assertions | BUD 1 000 ml, stale version refusée, nouvel intent refusé au plancher, worker bloque avec seau, snapshot JSON, seep +125 ml, retry du même job, livraison du même ItemEntity, retour du seau, IDs/receipts/events uniques |
| `check:physical-organic-compost-water` | PASS | Plancher source 1 500 ml, bypass zéro impossible, atomique, provenance et replay |
| `check:physical-lime-full-chain-integration` | PASS | Chaîne minérale complète et tampon aval 500 ml distinct |
| Vitest complet | PASS | 60 fichiers, 357 réussis, 4 ignorés |
| TypeScript strict | PASS | `npx tsc -b --pretty false` |
| Netlify production build + HTTP/SPA smoke | PASS | Workflow migration run `49322525565` |
| Skills / documentation | PASS | 40 skills canoniques, profil actif complet, 496 liens / 372 Markdown / 0 cassé |
| Browser PlayCanvas/Ammo | PASS | Chromium WebGL2 SwiftShader, runtime prêt; artefact `16773293135` inspecté |
| Marche / saut / atterrissage | PASS | 0.4094 m marche, 0.3751 m hausse de saut, 0.0108 m erreur verticale d'atterrissage |
| Pickup / rejeu / reload v14 | PASS | Palette ferraille 2 unités transférées, 1 reçu et 1 événement, même commandId rejoué avant/après page neuve, parent sac unique, zéro erreur JS/réseau/HTTP |

**Séquence hydrique mesurée :** source à 2 500 ml; prélèvement manuel de 1 000 ml par BUD → 1 500 ml; second intent basé sur l'ancienne version → `STALE_WORLD_VERSION`; intent revalidé mais dépassant le plancher → refus sans mutation; worker au puits → blocage avec même job et même récipient, aucun ItemEntity d'eau créé pour l'échec; après sérialisation et un tick complet (+125 ml), le même worker tire exactement 125 ml, les livre au réservoir de chaux et retourne le seau au rack. La source finit à 1 750 ml après le seep naturel pendant les ticks de livraison, sans jamais passer sous les 1 500 ml.

Les limites de certification restent : CI WebGL2 SwiftShader seulement, pas de GPU matériel, WebGPU matériel, Firefox ou Netlify hébergé. `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1` et le renderer par défaut inchangés.


## Concurrence déterministe du puits physique partagé — PR #9 — 14 décembre 2026

PR #9 fusionnée vers `feature/playcanvas-production-migration` : `951b4bd0530a0e58c4909668be1fed23dd725236`. Branche de travail `fix/shared-water-source-contention`; tête validée `7276186d4b45106f31ff7ba4fd3fed77200ef704`.

| Contrôle | Résultat | Preuve |
|---|---:|---|
| `npm run check:physical-water-contention` | PASS · 48 assertions | BUD 1 000 ml, stale version refusée, nouvel intent refusé au plancher, worker bloque avec seau, snapshot JSON, seep +125 ml, retry du même job, livraison du même ItemEntity, retour du seau, IDs/receipts/events uniques |
| `check:physical-organic-compost-water` | PASS | Plancher source 1 500 ml, bypass zéro impossible, atomique, provenance et replay |
| `check:physical-lime-full-chain-integration` | PASS | Chaîne minérale complète et tampon aval 500 ml distinct |
| Vitest complet | PASS | 60 fichiers, 357 réussis, 4 ignorés |
| TypeScript strict | PASS | `npx tsc -b --pretty false` |
| Netlify production build + HTTP/SPA smoke | PASS | Workflow migration run `49322525565` |
| Skills / documentation | PASS | 40 skills canoniques, profil actif complet, 496 liens / 372 Markdown / 0 cassé |
| Browser PlayCanvas/Ammo | PASS | Chromium WebGL2 SwiftShader, runtime prêt; artefact `16773293135` inspecté |
| Marche / saut / atterrissage | PASS | 0.4094 m marche, 0.3751 m hausse de saut, 0.0108 m erreur verticale d'atterrissage |
| Pickup / rejeu / reload v14 | PASS | Palette ferraille 2 unités transférées, 1 reçu et 1 événement, même commandId rejoué avant/après page neuve, parent sac unique, zéro erreur JS/réseau/HTTP |

**Séquence hydrique mesurée :** source à 2 500 ml; prélèvement manuel de 1 000 ml par BUD → 1 500 ml; second intent basé sur l'ancienne version → `STALE_WORLD_VERSION`; intent revalidé mais dépassant le plancher → refus sans mutation; worker au puits → blocage avec même job et même récipient, aucun ItemEntity d'eau créé pour l'échec; après sérialisation et un tick complet (+125 ml), le même worker tire exactement 125 ml, les livre au réservoir de chaux et retourne le seau au rack. La source finit à 1 750 ml après le seep naturel pendant les ticks de livraison, sans jamais passer sous les 1 500 ml.

Les limites de certification restent : CI WebGL2 SwiftShader seulement, pas de GPU matériel, WebGPU matériel, Firefox ou Netlify hébergé. `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1` et le renderer par défaut inchangés.
