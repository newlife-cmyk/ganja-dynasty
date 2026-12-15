# Audit de projet — état courant 0.12.3-preview.48

## Résumé exécutable

PlayCanvas Engine 2.24.4 est le renderer cible de migration. Le portage est plus qu'un laboratoire visuel: le monde PlayCanvas utilise déjà les layouts régionaux et snapshots métier réels, Bud est piloté par Ammo avec persistance, le picking utilise des commandes physiques autoritaires et un reçu idempotent, et le shell React HUD/dialogue/sauvegarde/voyage existe.

La migration n'est toutefois pas terminée. Les habitants autonomes/animations de tâches, charrettes et transports, colliders/portes détaillés, interactions sur toutes les machines, transitions de toutes les régions, streaming/LOD et parité runtime sur matériel doivent encore être fermés. Three/R3F/Rapier reste le chemin de production par défaut et rollback jusqu'à la matrice ADR 0004 complète.

## Tronc Git

- `main` est l'unique branche longue durée et la source commune.
- La consolidation en cours utilise un merge commit à trois parents: main, PlayCanvas migration, preview48.
- Les branches preview/migration ne doivent plus être des lignes de développement durables.

## Architecture réelle conservée

- Simulation TypeScript/Zustand: commandes, réservations, ItemEntity, ContainerEntity, jobs, A*, économie, ledger et sauvegarde.
- PlayCanvas: renderer, scène, caméra, Ammo/rigid bodies, picking et projections des snapshots.
- Three/R3F/Rapier: rollback comparatif temporaire. Pas d'autorité métier.
- Sauvegarde v14 et physicalWorld schema1 inchangés.
- PlayCanvas WebGPU first puis WebGL2 fallback, backend réel et état de warm-up exposés.

## Corrections reprises de preview48

- Sélecteurs Zustand des avatars/résidents stabilisés par useShallow pour éviter le cycle React #185.
- Profil GPU logiciel (SwiftShader, llvmpipe, WARP), plafond DPR 0.60, effets lourds adaptés et fallback Low après frames lentes lorsque le nom GPU est masqué.
- Three rollback: ciel atmosphérique, terrain PBR, brume harmonisée et canopées instanciées détaillées.
- Économie A*/hauling/production et conservation vérifiées dans la CI preview48 antérieure; à rejouer sur l'arbre unifié.

## Risques et critères

- Les performances SwiftShader ne représentent pas un GPU matériel.
- Les métriques Three/PlayCanvas ne sont pas comparables tant que la scène et la charge ne sont pas identiques.
- Ne pas retirer Three, changer le renderer par défaut ou le schéma save avant parité zones/physique/PNJ/transport/items/UI/save/context restore.
- Chaque nouvelle slice doit inclure tests headless, test navigateur quand le renderer est touché, capture runtime et mise à jour des fichiers de reprise.

---

## Audit historique des previews

# Audit complet du projet — preview.47

> **Portée historique :** les sections de base documentent l'audit preview.47. L'état PlayCanvas positif est actualisé en fin de fichier. Le kit de production IA v3 est fusionné dans `ai/production-control/` et validé par CI post-merge.

## Résumé exécutif

Base historique : `0.12.3-preview.46`, branche `feature/playcanvas-engine-migration-preview46` (base preview.45 : `f99d321`). La tranche courante `0.12.3-preview.47` isole les réparations du build Netlify. La tranche ajoute la calcination thermique déterministe du four à chaux et corrige plusieurs incohérences de compilation, d'intégration et de documentation découvertes par les vérifications croisées.

**Conclusion release preview.46 :** les contrats statiques, les types stricts de la simulation, les intégrations métier, les données, les assets GLB et les tests déterministes ciblés passent. Le build Web complet n'est pas certifié : l'archive ne contient ni `node_modules`, ni `package-lock.json`, et le registre npm renvoie `EAI_AGAIN`. La preview.47 corrige et teste le pipeline, mais le vrai build reste non certifié tant que l'installation npm n'a pas réussi.

## Défauts réellement trouvés et corrigés

1. **Dépendances de build.** `vite.config.ts` importe `@vitejs/plugin-react`, mais le plugin n'était pas déclaré correctement dans le manifeste. Il est maintenant déclaré une seule fois en `devDependencies` (`5.2.0`), aligné avec Vite 7. `@types/node` reste déclaré pour le projet de configuration et est lui aussi épinglé exactement. Le contrat Netlify force l'installation des `devDependencies` avec `NPM_FLAGS=--package-lock=true --include=dev`.
2. **Validation de version obsolète.** Plusieurs contrôles de préchargement, d'hygiène et de régression figeaient les numéros de previews 31 ou 45. Ils comparent désormais les sources à la version courante au lieu de bloquer le prochain incrément.
3. **Cycles d'import dans la filière chaux.** Les identifiants de machines et d'items partagés ont été déplacés dans des modules feuilles (`physicalLimeKilnIds.ts`, `physicalWorldItemIds.ts`). Le module thermique ne dépend plus des catalogues qui revenaient le charger par le monde et l'automation.
4. **Transaction de fin de recette.** Le cycle d'instrumentation pouvait conserver le `currentWorkOrderId` après que la transaction de recette avait marqué le work order `completed`. Le validateur rejetait alors l'état et interrompait les étapes suivantes. L'enregistrement du cycle est désormais exécuté comme finaliseur de la même transaction métier avant validation des invariants ; l'appel ultérieur reste idempotent.
5. **Bilan matière incomplet.** L'extinction et le broyage utilisaient des masses nominales alors que le lot de chaux vive avait une masse calculée variable. Les transformations propagent maintenant la masse et le profil minéral réels des ItemEntity ; le bilan et les émissions sont testés de bout en bout.
6. **Contrats de tests anciens.** Le contrôle routier attendait exactement 12 colliders d'une ancienne scène alors que le monde actif en contient 109. Le test vérifie désormais la couverture attendue et la présence des machines actives, sans réduire le niveau de contrôle géométrique.
7. **Nettoyage de code.** Suppression de 16 imports, fonctions, constantes, variables et paramètres inutilisés dans les modules de commerce chanvre, construction, nourriture, biens ménagers, maintenance, calcul thermique et compost. Les tests de modules affectés ont été relancés.
8. **Optimisation PNJ.** Les géométries et matériaux des objets portés (galette et bloc chanvre-chaux) sont partagés au lieu d'être recréés pour chaque avatar. Un import inutilisé de bâtiments a aussi été retiré de `GreenDistrict`. Six symboles supplémentaires détectés par le diagnostic global `noUnused` ont été corrigés dans le runtime PlayCanvas et `GreenDistrict`, soit 22 éléments morts supprimés au total.
9. **Optimisation du préchargement PlayCanvas.** Neuf maps PBR non utilisées par les matériaux du laboratoire (verre, bois sombre, lin/argile) ne sont plus chargées. Le manifest passe de 36 à 27 textures actives, et le budget de 40 à 30 ressources GPU en comptant quatre GLB ; les fichiers source restent dans le projet pour le renderer historique et de futurs usages. Le validateur passe 43/43.
10. **Sécurité de typage du runtime.** Le constructeur `DynamicSkyEffect` n'auto-référençait plus son propre type ; son paramètre utilise désormais `AppBase['graphicsDevice']`. L'instance locale du ciel est explicitement non nulle pendant sa construction, tout en gardant un handle nullable pour le cycle de vie. Le rayon de roue est typé `number` (et non le littéral `0.18`), et le HUD protège les sous-objets facultatifs du monde ainsi que les montants issus de `Object.entries`. Les diagnostics TS2502/TS18047/TS18048/TS2365 et les deux erreurs TS2345 des tests de roue ne réapparaissent plus dans le dernier journal.
11. **Documentation et démarrage.** Le README, le titre de page et les contrôles actifs de la base preview.46 étaient alignés sur cette version ; les documents courants sont maintenant alignés sur `preview.47`. La consigne d'ouverture de l'application précise d'utiliser Vite plutôt que `file://`.

## Build Netlify

- `netlify.toml` épingle Node `22.16.0`, npm `10.9.2`, lance `npm run build:netlify` et publie `dist`.
- Le wrapper `scripts/netlify-build.mjs` vérifie le lockfile npm v3 contre le manifeste, chaque dépendance directe installée et les versions Node/npm ; il utilise `npm ci` si le lockfile est bon et `npm install` pour le créer/réparer s’il est absent ou périmé. Il exécute `npm run build` (`tsc -b && vite build`), exige `dist/index.html` et lance un smoke test du vrai serveur Vite preview. Un rapport JSON et un log détaillé sont écrits sous `reports/`.
- `@vitejs/plugin-react` 5 est compatible avec la ligne Vite 7. La configuration exclut les dépendances runtime du bundle de production et conserve les dépendances de compilation installées.
- L'audit statique de la preview.46 couvrait 286 fichiers/185 imports externes et ne trouve aucun paquet importé non déclaré.
- Un contrôle AST distinct valide les chemins relatifs avec la casse exacte du système de fichiers : 284 fichiers/configurations, 549 références, zéro chemin non résolu.
- **Limite :** `package-lock.json` n'a pas pu être créé. Le registre npm renvoie `EAI_AGAIN registry.npmjs.org`. `npm run build:netlify` s'arrête donc au preflight local, car TypeScript, Vite, le plugin React et les types Node ne sont pas installés. `npm run build` ne peut pas résoudre les modules (4010 TS7026, 154 TS2307 et autres diagnostics en cascade de l'absence de React/Three/Vite et de leurs types). Le dernier journal ne contient plus les six diagnostics noUnused ni les diagnostics indépendants TS2502/TS18047/TS18048/TS2365/TS2345 corrigés. `npm test` ne trouve pas Vitest. La création du lockfile et l'exécution de `npm ci`, du vrai build et du navigateur restent obligatoires sur une machine/Netlify avec accès au registre.

## Systèmes préservés

- Renderer de production : Three.js / React Three Fiber / Drei / Rapier. PlayCanvas demeure expérimental et opt-in ; aucun basculement implicite.
- Items physiques, identité unique, réservations, ownership, commandes métier et transport A*.
- Agriculture, chaîne complète des graines et tiges de chanvre, papier, fibres et cordages, compost/eau, marchés et achats des ménages, emploi et routines autonomes des PNJ.
- Carrière, combustible biomasse qualifié, four, slaker, broyeur, instrumentation, maintenance corrective et préventive, blocs chanvre-chaux et construction.
- Sauvegarde : `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1`. Les champs thermiques sont additifs/facultatifs ; aucun stock ou capteur fictif n'est injecté lors de la migration.

## Portée de la validation

Les contrôles listés dans `CHECKS.md` ont été exécutés individuellement lorsque la commande globale dépassait la limite de session. Les scénarios métier, les tests d'intégration et les contrôles statiques sont verts sur les résultats indiqués. `npm test`, `tsc -b && vite build`, un déploiement Netlify et un démarrage réel WebGL n'ont pas été certifiés.

## Priorités résiduelles

1. Avec accès au registre : générer `package-lock.json` par npm, vérifier peer dependencies, exécuter `npm ci`, `npm test`, `npm run build:netlify` et inspecter `dist/index.html`.
2. Déployer une preview Netlify puis ouvrir le jeu dans Chrome et Firefox sur WebGL2 ; vérifier console, assets, sauvegarde, HUD, navigation et chargement des quartiers.
3. Poursuivre la filière chaux : circuit hydraulique du slaker et récupération de chaleur du four, avec stocks/réservations/bilan d'énergie persistés.
4. Compléter les mesures du concasseur, puis conduire une longue simulation concurrente multi-machines avec sauvegarde/reprise.


## Tranche courante — fiabilisation Netlify preview.47

- Base du build fixée explicitement à la racine (`base = "."`) ; sortie `dist`, commande `npm run build:netlify` et fallback SPA préservés.
- Node `22.16.0` / npm `10.9.2` alignés ; toutes les dépendances directes sont épinglées. `NPM_FLAGS` inclut `--package-lock=true` et `--include=dev`, complété par `NPM_CONFIG_INCLUDE=dev` et `NPM_CONFIG_PACKAGE_LOCK=true`.
- Le wrapper vérifie tous les paquets directs déclarés, le lock npm v3 et son identité avec le manifeste ; en cas d'absence du lock ou des paquets sur Netlify, il tente `npm ci --include=dev` avec un lock valide, ou `npm install --include=dev --package-lock=true` si le lock manque, avec un délai de 180 secondes. Il exige ensuite `dist/index.html` et un smoke test du vrai serveur `vite preview` avec bundles et route SPA.
- `scripts/netlify-lockfile.mjs` sépare correctement runtime/dev/optional dependencies et rejette les lockfiles incomplets, les packages directs manquants ou les versions de manifeste périmées.
- Contrats ciblés : pipeline Netlify 39 assertions, avec harness d’intégration synthétique, audit dépendances 289 fichiers / 186 imports, imports relatifs 551 références sur 287 fichiers/configurations, version 6/6, skills 39 canoniques/60 modules.
- Le parcours complet du wrapper et du smoke test a aussi été exercé avec un harness synthétique (fausse installation, faux build, serveur local stub). Cela teste l'orchestration mais **ne prouve pas** la compilation réelle du projet.
- Limite réseau reproduite : `npm ping` et `npm install` échouent sur `EAI_AGAIN registry.npmjs.org`. Aucun lockfile factice n'est conservé ; le vrai `npm ci`, `tsc -b`, `vite build`, Vitest et navigateur restent à exécuter sur Netlify ou une machine connectée.

## Migration de production vers PlayCanvas — exécution CI 14 décembre 2026

Branche testée : `feature/playcanvas-production-migration`. Le renderer par défaut de `main` reste Three.js/R3F : aucune bascule publique n'a été effectuée.

### Résultats réels déjà obtenus

| Contrôle | Résultat | Preuve |
|---|---|---|
| `npm ci --include=dev` | PASS | workflow `playcanvas-production-migration` |
| `npm audit --audit-level=low` | PASS | workflow migration |
| `npm run context` et `npm run check:skills` | PASS | workflow migration |
| tests snapshot PlayCanvas | PASS | workflow migration |
| parité layout régional et obstacles | PASS | workflow migration |
| contrôleur Bud, sprint, saut, diagonale | PASS | workflow migration |
| écriture de position sur l'acteur physique bud sans mutation stock/jobs | PASS | workflow migration |
| Vitest | PASS — 55 fichiers, 336 tests réussis, 4 ignorés (340 au total) | sortie Vitest dans le job migration |
| TypeScript strict `npx tsc -b --pretty false` | PASS | workflow migration |
| `npm run build:netlify` | PASS | workflow migration |
| Vite production | PASS — 2 131 modules transformés | build Netlify |
| `dist/index.html`, bundles et smoke HTTP/SPA | PASS | rapport JSON/log du wrapper Netlify |
| Chromium PlayCanvas avec Ammo : démarrage, marche, saut, atterrissage, synchronisation Zustand | BLOCKED / en attente de verdict du workflow runtime | `.github/workflows/playcanvas-player-runtime.yml` |

### Interprétation

Le code du portage compile et la suite métier passe. Le backend Ammo, la capsule Bud et la scène PlayCanvas nécessitent encore un verdict d'exécution réel dans Chromium. La compilation et le smoke HTTP ne prouvent pas qu'un rigidbody se comporte comme prévu.

Le portage reste partiel : proxies de Bud/PNJ/cultures/workstations, colliders détaillés des bâtiments/portes, rig/animations, picking/interactions, HUD/dialogues, charrettes/cargo, transitions, save/load, terrain/chunks/HLOD, GPU hardware et benchmarks restent à traiter.

La décision moteur est maintenant PlayCanvas cible; l'acceptation de production et le switch par défaut restent conditionnés par les critères de l'ADR 0004.

## Historique — première exécution Bud et sauvegarde v14 (statut supersédé par l'audit actuel ci-dessous)

HEAD certifié CI : `3c281db700afb4a5eb8c3b982aab0fc19b73057b` sur `feature/playcanvas-production-migration`.

Le pipeline de migration `49251089896` et le navigateur `49251089912` ont tous deux terminé avec succès. La suite complète Vitest, le TypeScript strict, le build `build:netlify`, le smoke HTTP/SPA, et le test navigateur PlayCanvas/Ammo sont verts.

La scène WebGL2 SwiftShader a confirmé :
- le runtime PlayCanvas `ready` et le même acteur persistant `bud` ;
- une marche de 0,3573 m synchronisée à la position autoritaire ;
- un saut avec montée de 0,7327 m et atterrissage à 0,1084 m de l'altitude initiale ;
- les transitions Serre 7 ↔ Basse-Rive ;
- le vrai cycle sauvegarder/quitter/recharger v14, restaurant Bud à `(0, 0.65, 2)`, yaw caméra dérivé à 0 et le nombre d'ItemEntity inchangé à 3 ;
- l'absence de propriété caméra dans le JSON v14.

À ce premier HEAD, seul le refus du sac de graines hors portée était prouvé. Cet état est historique et est remplacé par l'audit actualisé en fin de fichier, qui certifie le ramassage positif réel de la palette de ferraille sans modifier sa position.

Aucune erreur JavaScript, requête réseau échouée ou réponse HTTP >=400 n'a été capturée. Les captures d'écran ont seulement rencontré un timeout de chargement des polices. Cette preuve ne couvre pas de GPU matériel ni un déploiement Netlify hébergé. Three/R3F demeure le renderer par défaut ; la migration PlayCanvas est encore partielle et non certifiée pour bascule publique.



## Audit actualisé — transaction ItemEntity PlayCanvas et sauvegarde v14 — 14 décembre 2026

Cette section remplace les statuts antérieurs de ce document qui indiquaient que le ramassage positif était encore à faire ou que les workflows navigateur étaient en attente. État du HEAD `5cd7e1e03cb857a9ce1c05bcbb4476f19c082d92`, branche `feature/playcanvas-production-migration`.

HEAD certifié : `5cd7e1e03cb857a9ce1c05bcbb4476f19c082d92`.
- CI migration `49278316440` : PASS — `npm ci --include=dev`, audit, validation skills, tests snapshots/layout, Vitest complet, TypeScript strict, `npm run build:netlify`, build Vite et smoke HTTP/SPA.
- CI navigateur `49278316474` : PASS — PlayCanvas/Ammo dans Chromium WebGL2 SwiftShader, mouvement physique, raycast de ramassage positif et nouveau document dans le même contexte navigateur.
- Bud atteint la palette sans téléportation à `3.31494 m` (portée autorisée 3.5 m) ; cible raycast exacte `basse-rive-scrap-pile-01`. La commande métier confirme `Objet récupéré · 2 unité(s) de ferraille dans la sacoche.`; le compteur monde passe de 3 à 2 et l'acteur reste `bud`.
- Sauvegarde v14 puis document neuf et rechargement : même ID/definition `ferraille`, quantité 2, provenance `world-node:basse-rive-scrap-pallet` + `quest:district-relay`, condition 100, localisation `bud-backpack`, une seule référence. Bud revient à `(0, 0.65, 2)`, yaw dérivé 0, deux ItemEntity au sol après reprise ; aucun champ caméra ajouté au JSON.
- Aucune erreur console/page JavaScript, requête échouée ou réponse HTTP >=400. Artefact navigateur : `16747922506` (`ganja-dynasty-playcanvas-bud-runtime`). Captures d'écran non obtenues à cause des délais de rendu/chargement des polices ; non bloquant pour les assertions fonctionnelles.
- Limite : Chromium utilise SwiftShader/WebGL2. GPU matériel, Firefox, WebGPU matériel et déploiement Netlify hébergé ne sont pas certifiés. Cette réussite ne signifie pas que la migration entière est finie : Three/R3F reste le renderer par défaut tant que la parité complète n'est pas atteinte.

La transaction testée conserve le backend métier comme seule autorité : PlayCanvas effectue le picking et transmet l'identifiant ; le store exécute le transfert. Le renderer ne crée ni ItemEntity, ni stock, ni résultat métier. La migration globale reste partielle : aucun changement du renderer par défaut sur `main`, aucune suppression Three/R3F. Les points de parité restants sont détaillés dans `NEXT_TASK.md` et l'ADR 0004.


## Audit de l'outillage de production IA intégré — 14 décembre 2026

PR #5 (`chore/integrate-autonomous-ai-control-v3` → `feature/playcanvas-production-migration`) fusionnée en `f4b8f4482d4b4b3afca02e3209a215624024660c`, sur la branche de migration.

- Le kit v3 est traité comme procédure interne et intégré à `ai/production-control/`; il n'est pas conservé comme ZIP dans le Git.
- Deux Skills méta structurent les sessions et les playtests sous `.agents/skills/`; la logique métier demeure dans les Skills canoniques de `skills/`.
- Une 40e Skill métier couvre le lifecycle device, les défaillances GPU, fallbacks, recovery et parité renderer ; elle est reliée aux profils PlayCanvas/renderer.
- `skills/TASK_ROUTING.json` reste le routeur unique ; `skills/ACTIVE_TASK.json` reste le reçu unique ; `MEMORY.md` et `NEXT_TASK.md` gardent leurs rôles uniques.
- Les scripts `doctor_agent_env.mjs`, `audit_project_skills.mjs` et `verify-production-control.mjs` sont statiques/non destructifs ; ils ne confèrent aucun accès ni permission.
- Les anciens fichiers racine AI/architecture/workflow/skills deviennent des index de compatibilité ; les contrats gameplay et les systèmes actifs ne sont pas supprimés.
- Les anciens états de preview dans certains Skills de reprise/QA sont remplacés par une référence dynamique à MEMORY/CHECKS.

**Aucun comportement gameplay, renderer par défaut, dépendance ou format de sauvegarde n'est changé par cette tranche.** L'état PlayCanvas reste partiel et la preuve positive de ramassage/reprise demeure celle du commit/runs cités dans MEMORY et CHECKS. Validation effective : PR HEAD `249037fd812460a46c565198ece18fa594ab4a49` (migration `49284604476` PASS, browser `49284604663` PASS), puis post-merge migration `49286027524` PASS sur `a911faaee00db1c5ea4bacaa490bc9632bd6c5db` et browser `49285669344` PASS sur `f4b8f4482d4b4b3afca02e3209a215624024660c` (artefact `16750888075`). Le doctor, audit Skills, check Skills et check docs passent ; `check:docs` signale 491 liens locaux sur 371 Markdown, zéro cassé. Les mesures 3D utilisent SwiftShader WebGL2, pas GPU matériel.


## CI post-fusion — vérification de la clôture documentaire

- Merge : `f4b8f4482d4b4b3afca02e3209a215624024660c` (PR #5).
- Les deux jobs PR ont passé sur `249037fd812460a46c565198ece18fa594ab4a49` : migration `49284604476`, navigateur `49284604663` et artefact `16750782120`.
- Le workflow migration a été renforcé pour lancer `doctor:agent` et `check:docs`, en plus de `check:production-control`, `audit:agent-skills` et `check:skills`. La validation de ces ajouts est déclenchée par le commit final de mise à jour du reçu ci-dessous.


### Preuve runtime post-merge vérifiée

Artefact navigateur `16750888075` : PlayCanvas ready, WebGL2 SwiftShader et Ammo ; Bud marche (0.357 m), saute (+0.552 m), atterrit (erreur verticale 0.107 m), atteint la palette à 3.258 m, ramasse 2 unités (monde 3 → 2), sauvegarde v14 et restaure le même ItemEntity après ouverture d'un document neuf. Sac : ID `basse-rive-scrap-pile-01`, quantité 2, provenance conservée, condition 100, localisation `bud-backpack`, une seule référence. Zéro erreur console/page, réseau ou HTTP. Captures d'écran absentes à cause d'un timeout fonts/render ; les assertions fonctionnelles sont PASS.
