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
