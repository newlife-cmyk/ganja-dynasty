# Contrôles de qualité — preview.48 (socle gameplay preview.47)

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
| `check:skills` | PASS | 39 skills canoniques, pack 60/60, profil thermique 9 skills/13 modules validé |
| `check:docs` | PASS | 481 liens locaux valides sur 338 Markdown, aucun lien cassé |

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


## Correctif PlayCanvas preview.47 — bootstrap et asset PBR

| Contrôle | Résultat | Portée |
|---|---:|---|
| Bootstrap AppBase / BatchManager | PASS | BatchManager fourni dans AppOptions avant init ; garde explicite avant addGroup ; batching statique 128 m conservé. |
| Génération gravel normal | PASS | Asset committé ; PNG décodable RGB 1024×1024 depuis gravel-color. |
| Skills et contrat PlayCanvas | PASS | check:skills ; validateur PlayCanvas 45/45. |
| Packageur comparatif | PASS · 17 | Les deux packages sont construits avec fallback SPA et assets validés. |
| Types simulation stricts | PASS | tsc --strict, noUnusedLocals/noUnusedParameters. |
| Vitest | PASS | 51 fichiers ; 317 passés, 4 ignorés. |
| Build Netlify/Vite | PASS | Lockfile npm v3 cohérent généré sur runner ; TypeScript + Vite ; dist/index.html et Vite preview root/route SPA validés. |
| Chromium PlayCanvas | PASS | WebGL 2, canvas 1440×900, 31/31 assets, aucune console error, exception, requête échouée ou HTTP 5xx. Capture au démarrage du shader warm-up (1/45), pas une certification du warm-up complet. |
| Netlify Drop PlayCanvas / Three.js | PASS | 74 fichiers chacun ; deux archives passées avec unzip -t ; SHA-256 consignés dans le fichier joint. |

Run GitHub Actions : https://github.com/newlife-cmyk/ganja-dynasty/actions/runs/49350914107
HEAD hotfix : `e76e05f1715dd16ae6fce8d5ad0e51298c375a34`.

## Preview.48 — audit multi-moteur et remise à niveau graphique (branche isolée)

| Contrôle | Premier essai CI | Suite |
|---|---|---|
| Skills, docs, imports, dépendances, validateur PlayCanvas, types simulation stricts | PASS | Passés dans run 49360481436 |
| Vitest | 51 fichiers passés / 1 nouveau fichier échoué ; 319 tests passés / 4 ignorés | Échec du fixture : items indexés par alias local au lieu de l'ID physique ; corrigé dans HEAD a93899e |
| Build Netlify/Vite | Non exécuté sur cet essai | Attendre run 49360988903 |
| Browser Three serre7 → zone_verte | Non exécuté sur cet essai | Smoke Playwright ajouté ; en attente |
| Browser PlayCanvas 31/31 + statut ready | Non exécuté sur cet essai | Le smoke attend le warm-up complet |
| React #185 | Correctif sélecteur écrit, non confirmé E2E | Ne déclarer corrigé qu'après transition navigateur |
| Atmosphère Three PBR | Code ajouté, non validé en navigateur | Captures/métriques P50/P95/VRAM à examiner |
| Benchmark moteurs scène identique | Pas encore exécuté | ADR 0005 définit le protocole |

- Run de validation courant : https://github.com/newlife-cmyk/ganja-dynasty/actions/runs/49360988903
- Head testé : a93899eb0dc4381e12982bd0fdfd3e2380ae0032.
- Ne pas confondre cette validation en cours avec la certification antérieure du hotfix PlayCanvas 49350914107 ; cette dernière ne prouve ni la parité gameplay, ni le warm-up shader 45/45, ni les performances sur GPU matériel.


## Certification de release preview.48 — 15/12/2026

- Run `49433322583` SUCCESS : la version métier était encore `.47` au moment de ce premier build certifié ; les artefacts correspondants sont archivés dans `GIT_HISTORY.md` avec SHA-256.
- Contrat de version preview.48 : `package.json`, `src/version.ts` et `index.html` synchronisés au commit `4b07682b7065d08591ed91dba6451c490d41debd`. La nouvelle CI doit régénérer les deux archives avec `BUILD_INFO.version=0.12.3-preview.48`.
- La première certification de build/runtime vérifie le renderer Three sur le parcours Serre 7 → zone verte et PlayCanvas sur sa scène de laboratoire. L'audit A* et l'économie 120 jours passe. Les valeurs SwiftShader ne constituent pas un benchmark GPU matériel.
