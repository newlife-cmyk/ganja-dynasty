# Rapport de vérification — Ganja Dynasty v0.10.59.0

Date : 9 décembre 2026  
Version : `0.10.59.0`  
Sauvegarde : `SAVE_VERSION = 12` (inchangée)  
Nom de paquet : `ganja-dynasty`

## 1. Portée de cette livraison

Cette version consolide le renommage et la première passe de rendu WebGL introduits en v0.10.58.0, puis ajoute un runner d'audit économique annuel reprenable. Le runner découpe la simulation en processus successifs sans modifier le tick horaire, sauvegarde un état JSON versionné entre les chunks et écrit le rapport final seulement après les assertions de clôture. Le checkpoint est écrit dans un fichier temporaire du même dossier puis renommé; il est supprimé à la fin uniquement si le rapport est valide.

Cette livraison ne revendique pas une qualité AAA certifiée ni l'absence de bugs graphiques : les contrôles de rendu sont statiques et aucun navigateur WebGL n'a été exécuté dans cet environnement.

## 2. Corrections et amélioration du projet

### Identité et démarrage

- Identité active `Ganja Dynasty`, nom npm `ganja-dynasty`, titre HTML et HUD synchronisés sur `0.10.59.0`.
- L'ancien nom est conservé dans les rapports historiques pour ne pas réécrire l'historique du dépôt.
- `App.tsx` importe le hook `useMemo` utilisé par le composant.
- La factory `Canvas gl` retourne maintenant une véritable instance `THREE.WebGLRenderer`, et non l'objet de paramètres reçu par la factory.

### Rendu WebGL et ressources

- Profils graphiques `low`, `balanced` et `high` avec limites de DPR, résolution des ombres et anisotropie.
- L'anisotropie est plafonnée par `renderer.capabilities.getMaxAnisotropy()`.
- Pipeline colorimétrique sRGB + ACES; les textures d'albedo sont sRGB, les maps normal/roughness/height restent des maps de données en `NoColorSpace`.
- Éclairage global et ciel partagés pour éviter les lumières de zone redondantes.
- Cultures répétées de Basse-Rive regroupées en instances plutôt qu'en trois meshes indépendants par plante.
- Overlay F3 enrichi des métriques de qualité GPU / DPR / capacité anisotrope.
- Le monitor de contexte WebGL gère perte et restauration, retire ses listeners au démontage, et les textures procédurales ont un fallback `DataTexture` sans Canvas 2D.

Le pipeline reste à inspecter visuellement : la cadence de rafraîchissement des shadow maps et les ombres des PNJ mobiles doivent être vérifiées sur navigateur réel.

### Audit économique reprenable

- Nouveau `tools/run-annual-economy-audit.cjs`.
- Commande officielle : `npm run audit:economy:annual`.
- Valeur par défaut : 365 jours en chunks de 90 jours; surcharge possible avec `ECONOMY_AUDIT_CHUNK_DAYS`.
- Checkpoints versionnés par version et durée, reprise automatique si le précédent processus a été interrompu.
- `ECONOMY_AUDIT_RESET_CHECKPOINT=1` permet de recommencer un audit depuis le jour 1.
- `ECONOMY_AUDIT_REPORT_PATH` et `ECONOMY_AUDIT_CHECKPOINT_PATH` permettent de définir les chemins de rapport et de reprise.
- `tools/verify-annual-audit-runner.cjs` exécute un audit de 120 jours en deux processus indépendants et vérifie la sortie, les repas, les validations de schéma et le nettoyage des fichiers temporaires.
- `tools/verify-economy-checkpoint.cjs` compare un run continu à un run arrêté, sérialisé en JSON puis repris; les états finaux sont strictement identiques sur 96 ticks.

## 3. Résultats des audits économiques v0.10.59.0

### Scénario de 120 jours

Source : `reports/audit-village-economy-120d-v0.10.59.0.json`

| Indicateur | Résultat |
|---|---:|
| Heures simulées | 2 880 |
| Habitants permanents | 37 |
| Acteurs sociaux | 40 (37 + 3 itinérants) |
| Repas servis | **13 320 / 13 320** |
| Pénuries | **0** |
| Santé minimale | 100 / 100 |
| Habitants permanents satisfaits | 37 / 37 |
| Achats au marché | 15 |
| Clients uniques | 6 |
| Recettes marchandes | 41 jetons |
| Tentatives sans achat | 1 347 (1 243 ruptures, 104 refus budget) |
| Écart monétaire | 0 |
| États monde / économie / ledger | valides |

### Scénario de 365 jours

Source : `reports/audit-village-economy-365d-v0.10.59.0.json`

| Indicateur | Résultat |
|---|---:|
| Heures simulées | 8 760 |
| Chunks cumulés | 10 (trois invocations, deux reprises après interruption) |
| Habitants permanents | 37 |
| Acteurs sociaux | 40 (37 + 3 itinérants) |
| Repas servis | **40 515 / 40 515** |
| Pénuries | **0** |
| Santé minimale | 100 / 100 |
| Habitants permanents satisfaits | 37 / 37 |
| Salaires payés | 4 160 jetons |
| Crédits commerciaux émis | 141,56 jetons |
| Crédits remboursés | 141,56 jetons |
| Crédit restant | 0 |
| Arriérés de salaires | 0 |
| Écart monétaire | 0 |
| États monde / économie / ledger | valides |

### Limites de l'économie observées à J365

- Marché : 29 achats/ventes, 6 clients distincts et 83 jetons de recettes.
- 4 431 tentatives d'achat infructueuses : 4 299 ruptures et 132 refus pour budget insuffisant. Ce compteur mesure des tentatives, pas des personnes distinctes ni des commandes en attente.
- Textile : 6 vêtements neufs produits, 10 vêtements récupérés, 2 dons, 8 ventes d'occasion et 10 pièces éliminées en fin de vie. Le delta de conservation est nul, mais la production demeure trop faible pour vêtir durablement les itinérants.
- Ces limites ne sont pas masquées par une création artificielle de stock ou de monnaie. Le réassort solvable des marchés et la capacité textile restent les priorités économiques.

## 4. Tests effectivement exécutés

| Contrôle | Résultat |
|---|---:|
| `validate-agent-skills.mjs` | 10 Agent Skills valides |
| `verify-annual-audit-runner.cjs` | 7 assertions; audit J120 en 2 processus |
| `verify-economy-checkpoint.cjs` | 5 assertions; égalité stricte après JSON reprise |
| `verify-graphics-quality.cjs` | 22 assertions |
| `verify-brand-rendering.mjs` | 206 assertions |
| `verify-graphics-safety.mjs` | 11 assertions |
| `verify-money-normalization.cjs` | 15 assertions |
| `verify-household-market-economy.cjs` | 53 assertions |
| `verify-repair.mjs` | 15 860 assertions |
| `verify-026-rebuild.mjs` | 2 160 assertions; 117 TS/TSX analysés par transpilation syntaxique |
| Routage / géométrie / navigation | 247 / 796 / 520 assertions |
| Forêt / décor | 769 arbres; 2 855 herbes, 1 041 buissons, 351 pierres |
| Ateliers / seconde main / itinérants / incidents | 47 / 30 / 38 / 69 assertions |
| Production alimentaire | 15 jours; 1 665 repas; zéro pénurie |
| Index physique / copy-on-write / sélection ledger | 12 / 25 / 52 assertions |
| Résilience | 120 jours; quatre convois de pain retardés de 21 jours et pertes de grain sur 90 jours dans deux villages; 13 320 repas; zéro pénurie |
| Textile / marché / export / charrettes | 33 / 13 / 56 / 22 assertions |
| `npm run check:simulation-types` | réussite, exit 0 |
| `npm run check:env` | Node.js 22.16.0 valide |
| `python tools/validate_village_assets.py` | GLB/PBR validé : 2 418 triangles, 8 matériaux, 24 PNG décodés; bords raccordables |

Les contrôles ci-dessus sont des commandes séparées. Un lot séquentiel global de plus de cinq minutes a été interrompu au cours du contrôle atelier; le contrôle atelier et les commandes suivantes ont ensuite été rejoués isolément et ont réussi.

## 5. Contrôles non validés / environnement indisponible

| Contrôle | Résultat |
|---|---|
| `npm test` | non exécuté : `vitest: not found` |
| `npm run build` | échec environnemental : React, Three.js, Vite, plugin Vite et types associés absents de `node_modules`; les erreurs TSX en cascade ne sont pas un diagnostic complet avec dépendances installées |
| `npm install` / lockfile | le registre npm n'était pas accessible dans la session; aucun `package-lock.json` n'a été généré |
| Navigateur / Playwright / WebGL / GPU | non exécutés; aucune capture réelle ni profilage GPU |
| Test réel perte/restauration WebGL | uniquement contrôlé statiquement; le comportement doit être exercé dans le navigateur |
| Comparaison visuelle low/balanced/high | non exécutée |

`node_modules` ne contient que le répertoire `.tmp`. Ne pas considérer la transpilation syntaxique comme un remplacement de `npm run build`, Vitest ou d'une validation navigateur.

## 6. Reproduction

Depuis la racine du projet :

```bash
npm install
npm run check:annual-audit-runner
npm run check:audit-checkpoint
npm run check:simulation-types
ECONOMY_AUDIT_RESET_CHECKPOINT=1 npm run audit:economy:annual
npm run build
npm test
npm run dev
```

Sur Windows PowerShell, définir les variables d'environnement avec `$env:ECONOMY_AUDIT_RESET_CHECKPOINT='1'` avant `npm run audit:economy:annual`.

## 7. Références techniques utilisées

- React Three Fiber Canvas : https://r3f.docs.pmnd.rs/api/canvas — la factory `gl` doit retourner un renderer réel et la configuration DPR fait partie des options Canvas.
- React Three Fiber performance : https://r3f.docs.pmnd.rs/advanced/scaling-performance — instancing, partage de géométries/matériaux et adaptation de la qualité.
- Three.js color management : https://threejs.org/manual/pages/color-management.html — color maps sRGB et maps de données en espace non colorimétrique.
- MDN WebGL best practices : https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices — gestion mémoire GPU, dimensions textures, draw calls et perte de contexte.

## Décision

La v0.10.59.0 est une livraison de consolidation du code, des audits et du pipeline de rendu. L'économie annuelle est validée; la compilation complète et le rendu navigateur restent des portes de validation obligatoires avant toute release candidate jouable.
