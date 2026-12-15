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

**Statut : EN ATTENTE — non certifiée, non fusionnée.** La dernière PR ouverte est https://github.com/newlife-cmyk/ganja-dynasty/pull/15 sur `work/playcanvas-cart-cargo`.

- Les workflows `Stable gameplay, engine migration and Netlify release` et `PlayCanvas Bud and physical-item browser runtime` ont été signalés `pending`; la récupération des jobs ne renvoyait pas encore de job exécuté au dernier contrôle.
- Les scripts métier et Vitest ont été étendus pour cart-first/fallback, réservation de capacité, livraison, blocage/reprise, sauvegarde JSON, split d'ItemEntity, snapshot propriétaire/heading/provenance/réservations et absence de duplication.
- Le runtime browser vérifie la présence de la charrette physique et la cohérence des compteurs cargo; le transport chargé et le blocage/reprise sont vérifiés dans les tests backend/snapshot.
- Aucune ligne PASS, mesure de build, Netlify Drop ou preuve Chromium ne doit être ajoutée pour PR #15 avant réception d'un run terminé sur son HEAD.
- La certification précédente de PR #14 ci-dessus demeure la dernière release verte.

