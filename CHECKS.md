# CHECKS — Ganja Dynasty 0.12.3-preview.49

## État de migration

| Vérification | Dernière preuve disponible | Statut |
|---|---|---|
| PlayCanvas production migration / build Netlify | GitHub Actions `49325805325`, branche migration PlayCanvas | SUCCESS historique |
| Bud Ammo / mouvement / pickup / save-load | inclus dans les workflows PlayCanvas; artifact de runtime inspecté sur runs précédents | PASS historique, à rejouer sur main intégré |
| React #185 / transition Three Serre7 → zone verte | run preview48 `49434033657` | SUCCESS historique |
| Suite tests preview48 | 355 passed, 4 skipped, 55 fichiers | PASS historique |
| A* / workforce / hauling / chaîne physique | run preview48 `49434033657` | PASS historique |
| Audit économique autoritaire 120 jours | run preview48 `49434033657` | PASS historique |
| Profil GPU logiciel / warm-up PlayCanvas | SwiftShader CI uniquement | démarrage vérifié, pas benchmark hardware |
| Arbre commun PlayCanvas + preview48 | branche integration/playcanvas-stable | EN ATTENTE de CI |
| Netlify packages v0.12.3-preview.49 après intégration | workflow stable-quality-and-netlify | EN ATTENTE de CI |

## Critères de release

- `npm ci --include=dev`, `npm audit --audit-level=low`, doctor/context/skills/docs.
- `npm run check:simulation-types`, migration, snapshot/layout/player tests, test de ramassage idempotent.
- Vitest complet et build strict TypeScript.
- `npm run audit:economy` sur 120 jours, checks A*/workforce/physical chains.
- `npm run build:netlify`, smoke HTTP/SPA, deux Netlify Drops et `unzip -t`.
- Chromium runtime: WebGPU/WebGL2 backend explicit, Ammo, mouvement, interactions/ItemEntity, save/load, transitions; no page/console/network/HTTP errors.
- Les preuves sont liées au SHA exact de la branche; les historiques pré-merge ne suffisent pas à certifier le nouvel arbre.

## Limites benchmark

Aucun chiffre SwiftShader ne doit être présenté comme performance matérielle. Comparaison moteur seulement sur même scène/snapshot/caméra/résolution/DPR/qualité, 10s warmup, 60s mesure, cinq runs par renderer sur même GPU physique.


## Cutover renderer preview.49

- PlayCanvas est le renderer par défaut sur `/`; le runtime Three.js est uniquement disponible par `?renderer=three-legacy` pour rollback/diagnostic.
- Le smoke Chromium vérifie d'abord PlayCanvas sur la route normale et conserve un test explicite du rollback legacy.
- Le build livré reste à certifier par le workflow main sur le SHA de cutover.

## Certification main — 15 décembre 2026 — commit `eae80835d54c4783234312ac790f6d6bf622f907`

| Vérification | Dernière preuve | Statut |
|---|---|---|
| PR #14 résidents PlayCanvas, merge squash | `eae8083` | MERGED |
| Suite Vitest complète | 66 fichiers, 405 passés, 4 ignorés | PASS |
| Navigation piétonne A* | 29 assertions; détours autour des obstacles et accès tavernier | PASS |
| Géométrie routière | 1 095 assertions; 40 nœuds, 49 segments connectés, 0 croisement non connecté | PASS |
| Workforce autonome | 78 assertions; recrutement, routes domicile-travail, démarrage de tâche, hauling, attente, pauses et récupération | PASS |
| Commandes Physical World | 143 assertions | PASS |
| Maintenance industrielle | 76 assertions | PASS |
| Audit économie/matières 120 jours | workflow stable `49451323447` | PASS |
| Build Netlify + wrapper synthétique | workflow stable `49451323447`; TypeScript, Vite, `dist/index.html`, SPA root/nested | PASS |
| Netlify Drop PlayCanvas | 78 fichiers; ZIP 16 835 776 octets; `unzip -t` sans erreur | PASS |
| Runtime Chromium PlayCanvas par défaut | workflow stable `49451323447` | PASS |
| Rollback explicite Three.js | workflow stable `49451323447`; route `?renderer=three-legacy` | PASS |
| Résidents PlayCanvas | 40 projetés; 19 bloqués, 18 repos, 3 idle dans le snapshot de preuve | PASS |
| Bud déplacement/saut/atterrissage | runtime `49451323445`; marche 0,263 m, saut +0,437 m, erreur d'atterrissage 0,109 m | PASS |
| Ramassage ItemEntity et rejeu | ferraille `basse-rive-scrap-pile-01`; delta monde -1; replay sans transfert supplémentaire | PASS |
| Erreurs navigateur/réseau | 0 console, 0 pageerror, 0 requête échouée, 0 réponse HTTP en erreur | PASS |

### Artefacts et empreintes

- Netlify Drop: [workflow artifact](https://github.com/newlife-cmyk/ganja-dynasty/actions/runs/49451323447/artifacts/16839600115)
- Preuve runtime Bud/résidents: [workflow artifact](https://github.com/newlife-cmyk/ganja-dynasty/actions/runs/49451323445/artifacts/16838262023)
- Preuve moteur PlayCanvas par défaut + rollback Three: [workflow artifact](https://github.com/newlife-cmyk/ganja-dynasty/actions/runs/49451323447/artifacts/16838003609)
- SHA-256 du ZIP Netlify Drop: `5cf76d8ce52008e2dc5aa9c273d9770215d1ff727c13b9d685f793cf057d23e7`.

### Réserves mesurées

- Les runs Chromium utilisent WebGL2/SwiftShader; aucune mesure ne doit être présentée comme benchmark GPU matériel ou preuve de WebGPU.
- Vite émet encore un avertissement de chunks >500 kB: vendor PlayCanvas ~2,87 MB, Ammo ~1,91 MB et vendor physics ~2,26 MB non gzippés. Le build fonctionne; le découpage différé reste un chantier d'optimisation.
- La preuve résidents observe 40 acteurs projetés, mais l'échantillon instantané ne contient pas de résident en marche/travail/portage; les transitions visuelles sont couvertes par les tests unitaires. Les tâches réellement autonomes sont couvertes par les assertions workforce dédiées.


## PR #15 — charrette physique Mireille — 15 décembre 2026

**Statut: MERGED et PR CI PASS.** PR #15 squash-mergée sur `main` au commit `c68ed1d739d74f679a8bade7e454c4ef7f8cfb27`. Branche source `work/playcanvas-cart-cargo`, head testé `2f8b4146497c43360fd295fbe73cf71880364af8`.

| Vérification PR #15 | Preuve | Statut |
|---|---|---|
| Installation Node/npm pinned + audit npm | workflow browser `49459028053`, stable `49459028073` | PASS |
| Contrats dépôt / skills / docs / imports | workflow stable `49459028073` | PASS |
| Vitest complet | workflow stable `49459028073` | PASS |
| TypeScript strict | workflow browser `49459028053` | PASS |
| Pickup / receipt / replay Physical World | browser `49459028053` | PASS |
| Mouvement, saut et atterrissage Bud | browser: marche 0,322 m; saut +0,650 m; erreur atterrissage 0,012 m | PASS |
| Navigation piétonne A* / workforce autonome | stable `49459028073` | PASS |
| Audit économie/matières 120 jours | stable `49459028073` | PASS |
| Build Netlify + wrapper + smoke SPA | stable `49459028073` | PASS |
| Paquet Netlify Drop + ZIP integrity | stable `49459028073`; manifeste de build 78 fichiers | PASS |
| PlayCanvas par défaut + rollback Three explicite | stable `49459028073` / Chromium | PASS |
| Cargo réel: projection cart vide, collider cinématique | browser runtime: 1 cart, 1 collider, cargo 0 sans fabrication de stock | PASS |
| Ramassage ferraille exact + idempotence | même ID `basse-rive-scrap-pile-01`; world item count delta -1; retry no-op; save v14 avec parent unique/reçu/événement | PASS |
| Erreurs navigateur/réseau | 0 consoleErrors, 0 pageErrors, 0 failedRequests, 0 responseErrors | PASS |

### Artefacts et empreintes PR

- Netlify Drop package: [workflow artifact 16842108203](https://github.com/newlife-cmyk/ganja-dynasty/actions/runs/49459028073/artifacts/16842108203)
- Preuve stable/runtime renderer: [workflow artifact 16842476745](https://github.com/newlife-cmyk/ganja-dynasty/actions/runs/49459028073/artifacts/16842476745)
- Preuve navigateur Bud/item/cart: [workflow artifact 16840673714](https://github.com/newlife-cmyk/ganja-dynasty/actions/runs/49459028053/artifacts/16840673714)
- SHA-256 payload `GANJA_DYNASTY_PLAYCANVAS_NETLIFY.zip`: `93f48fdfc6e84b6139e8aea12bc7c2d966f06ab7b853a4bebeace312389c30de`.

### Post-merge main

Les push workflows sur le squash main `c68ed1d` ont été créés:
- Stable `49459494549`: queued au dernier contrôle.
- Browser `49459494521`: queued au dernier contrôle.

Ils restent à observer; les PASS ci-dessus sont les vérifications PR sur l'arbre de fusion équivalent, pas un statut supposé des jobs push main.

### Réserves techniques

- Chromium CI utilise WebGL2/SwiftShader; aucune mesure ne doit être présentée comme benchmark GPU matériel ni preuve de WebGPU.
- Vite avertit encore sur plusieurs chunks >500 kB (store, Three rollback, Ammo, physics et PlayCanvas); le build passe mais code-splitting différé reste un chantier.
- Le browser PR vérifie une charrette vide et son collider, pas une tournée complète chargée affichée visuellement durant une course. Le contenu exact, le transport, le blocage/reprise, le split, la livraison et la capacité sont couverts par tests backend/snapshot; ne pas prétendre à un test navigateur de tournée cargo non effectué.



## Certification du main après intégration des Skills PlayCanvas — 15 décembre 2026

**Commit certifié :** `963dae09dad69cbb00b505b8921996290dd276e5` (fusion de la PR #21).

| Workflow | Run | Job | Résultat |
|---|---:|---|---|
| Stable gameplay, migration moteur et release Netlify | [49477521005](https://github.com/newlife-cmyk/ganja-dynasty/actions/runs/49477521005) | `build-and-browser-verify` | PASS |
| PlayCanvas Bud et runtime items physiques | [49477521240](https://github.com/newlife-cmyk/ganja-dynasty/actions/runs/49477521240) | `browser-runtime` | PASS |

Le workflow stable a réussi l'installation Node/npm épinglée, l'audit npm, les contrats Skills/repository, les suites unitaires/régression, A* et jobs de production autonomes, l'audit économique/matières sur 120 jours, le build et smoke test Netlify, le packaging Netlify Drop, puis la vérification PlayCanvas par défaut et le rollback explicite. Les artefacts de livraison et d'évidence ont été téléversés.

Le workflow runtime a réussi le rejeu de commande pickup, les tests mouvement/persistance joueur, le TypeScript strict, le build de production, l'installation Chromium/Playwright et le test navigateur PlayCanvas Ammo, déplacement, saut et atterrissage. L'artefact de runtime a été téléversé.

Ces preuves certifient le SHA `963dae0`, pas les modifications de la PR #22. La PR #22 doit repasser ses deux workflows sur son HEAD final avant merge. Chromium/CI reste une preuve WebGL2/SwiftShader et ne remplace ni un benchmark GPU matériel, ni une validation visuelle sur la machine utilisateur.


## PR #22 — intégration du pack GPT Skills 1.0 — 15 décembre 2026

**Statut : MERGED** par squash dans `main` au commit `2de67906f484d48aead5f8bb2a1c4ee2a42dc91f`. HEAD testé de la PR : `286c96eb86a8b0822acce160d0ee5f70819d9f45`.

| Workflow | Run | Résultat |
|---|---:|---|
| Stable gameplay / Netlify | [49480298670](https://github.com/newlife-cmyk/ganja-dynasty/actions/runs/49480298670) | PASS |
| PlayCanvas runtime / Chromium | [49480298676](https://github.com/newlife-cmyk/ganja-dynasty/actions/runs/49480298676) | PASS |

Le stable a passé les contrôles skills/docs, Vitest, A*, workforce, audit matière 120 jours, build/smoke Netlify, packaging Netlify Drop, smoke renderer par défaut et rollback explicite. Le runtime a passé pickup replay, mouvement/persistance, TypeScript strict, build PlayCanvas et test Chromium Ammo/BUD. Ces résultats portent sur le HEAD PR indiqué, pas sur un GPU matériel.

## PR #23 — deuxième coursier et deuxième charrette — 15 décembre 2026

**Statut : MERGED** par squash dans `main` au commit `5bea3835efd6e9b4a85352c909630595639e771b`. HEAD testé de la PR : `624975209a014813bea75b4c54fe52f70b68fdf5`.

| Workflow | Run | Résultat |
|---|---:|---|
| Stable gameplay / Netlify | [49480020899](https://github.com/newlife-cmyk/ganja-dynasty/actions/runs/49480020899) | PASS |
| PlayCanvas runtime / Chromium | [49480020903](https://github.com/newlife-cmyk/ganja-dynasty/actions/runs/49480020903) | PASS |

Le stable a passé tests complets, contrôles A*/production autonome, audit matière 120 jours, build Netlify, packaging et vérification renderer/rollback. Le runtime a passé pickup replay, mouvement/persistance, TypeScript strict, build et test Chromium PlayCanvas Ammo/BUD.

La PR ajoute le poste `br-coursier` (deux places), recrute le véritable résident arrivant, provisionne sa charrette possédée après embauche et teste deux demandes simultanées sur deux travailleurs/chariots, capacité entrante, retry idempotent et fallback panier. Le validateur du scheduler expose 20 assertions. La preuve navigateur de cette PR valide encore BUD/physique ; le playtest visuel d'une tournée complète avec deux charrettes chargées reste à faire.

## Post-merge courant — main@5bea383

- Stable run [49480968404](https://github.com/newlife-cmyk/ganja-dynasty/actions/runs/49480968404) : en cours à cette mise à jour. Validateur skills/docs, Vitest complet, A*, jobs de production, audit matière 120 jours, build Netlify et packaging sont PASS ; installation Chromium puis smoke PlayCanvas/rollback restent à finir.
- Runtime run [49480968306](https://github.com/newlife-cmyk/ganja-dynasty/actions/runs/49480968306) : PASS (rejeu pickup, mouvement/persistance, TypeScript strict, build, Chromium Ammo/BUD et artefact runtime).
- Le stable push run [49480879885](https://github.com/newlife-cmyk/ganja-dynasty/actions/runs/49480879885) sur le commit intermédiaire `2de6790` a été annulé parce que la PR #23 a immédiatement fait avancer main à `5bea383`. Il ne s'agit pas d'un échec de tests ; les deux workflows PR #22 sont PASS sur leur HEAD exact.
