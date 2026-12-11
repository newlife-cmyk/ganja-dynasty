# Rapport de vérification — TÊTE DE BEUH : ORIGINES v0.10.51.0

Date : 9 décembre 2026  
Version : `0.10.51.0`  
Schéma de sauvegarde : `SAVE_VERSION = 12` (inchangé)

## Correction livrée

La v0.10.51.0 corrige la chaîne alimentaire des trois villages sans réduire les besoins ni injecter de pain ou de blé gratuitement.

- `src/simulation/workshopProduction.ts` : ajout de `food_grain_harvest`, culture vivrière indépendante de la capacité des tiges de chanvre. La recette replante une unité de blé et consomme du compost et de l'eau; le rendement dépend de la fertilité du sol. La récolte de chanvre ne produit plus de blé comme coproduit implicite. Maël est affecté à la culture vivrière de Basse-Rive dès une nouvelle partie.
- `src/simulation/villages.ts` : réserve de semence protégée du meunier; compost de secours à base de fumier lorsque la chènevotte manque; mouture et cuisson locales dans les trois villages; créneau de mouture additionnel à Basse-Rive pour sa demande supérieure.
- `src/simulation/economy.ts` : remplacement du clonage JSON complet à chaque heure par une copie ciblée des seules projections mutables. Le monde villageois et le ledger restent traités par leurs adaptateurs transactionnels.
- `tools/audit-village-economy.cjs` : l'audit exécute maintenant `advanceEconomyHour()` et donc le vrai circuit économie → monde villageois → pont atelier/ledger → fret → export. Il vérifie aussi la conservation monétaire et les reçus d'export physiques.
- `tools/verify-food-production.cjs` : nouveau contrôle intégré rapide de 15 jours.

Aucune modification de `SAVE_VERSION` n'a été nécessaire.

## Vérifications réellement exécutées

| Contrôle | Résultat observé |
|---|---:|
| `node tools/verify-food-production.cjs` | 15 jours, 1 665 repas, zéro pénurie, santé 100/100, 37/37 satisfaits |
| `ECONOMY_AUDIT_DAYS=15 node tools/audit-village-economy.cjs` | 1 665/1 665 repas, zéro pénurie, monnaie conservée (écart 0) |
| `ECONOMY_AUDIT_DAYS=40 node tools/audit-village-economy.cjs` | 4 440/4 440 repas, zéro pénurie, santé 100/100, 37/37 satisfaits, monnaie conservée (écart 0) |
| Reprise d'un checkpoint intégré de 40 jours + 20 jours | 6 660 repas cumulés, zéro pénurie, santé 100/100, 37/37 satisfaits, monnaie conservée (écart 0) |

À 40 jours, les stocks finaux observés sont :

| Village | Pain | Blé | Eau | Compost |
|---|---:|---:|---:|---:|
| Val-Morne | 8 | 11 | 38 | 9 |
| Basse-Rive | 72 | 28 | 30 | 38 |
| Hautes-Tiges | 11 | 34 | 29 | 30 |

Le checkpoint 40 jours contenait 71 emplacements ledger, 1 135 réservations (actives et clôturées) et 1 940 reçus.

## Contrôles de régression exécutés

| Contrôle | Résultat |
|---|---:|
| `tools/verify-repair.mjs` | 15 859 assertions statiques |
| `tools/verify-026-rebuild.mjs` | 2 160 assertions; 112 fichiers TS/TSX transpilés sans erreur de syntaxe |
| TypeScript strict ciblé (`src/simulation/*.ts`) | réussi |
| `tools/verify-workshop-economy.mjs` | 42 assertions |
| `tools/verify-regional-physical-exports.mjs` | 56 assertions |
| `tools/verify-textile-chain.mjs` | 33 assertions |
| `tools/verify-workshop-ledger-selection.mjs` | 52 assertions |
| `tools/verify-village-market.mjs` | 13 assertions |
| `tools/verify-shipment-motion.mjs` | 22 assertions |
| `tools/verify-road-routing.mjs` | 247 assertions |
| `tools/verify-road-geometry.mjs` | 796 assertions |
| `tools/verify-resident-travel.mjs` | 499 assertions |
| `tools/verify-world-forest.mjs` | 769 arbres déterministes |
| `tools/verify-world-dressing.mjs` | 2 855 herbes, 1 041 buissons, 351 pierres |
| Validation Agent Skills | 9 `SKILL.md` valides |
| Validation assets village | GLB/PBR, 24 textures incorporées, bords raccordables |

## Non validé / limites restantes

- **120 jours : non terminé dans l'environnement de travail.** Des exécutions longues ont atteint la limite de temps disponible. Le résultat 13 320/13 320 n'est donc pas revendiqué dans ce rapport. L'audit corrigé est prêt à être lancé localement avec `npm run audit:economy` (120 jours par défaut).
- 365 jours non exécutés; à envisager seulement après réussite des 120 jours.
- `npm test` / Vitest et `npm run build` ne sont pas déclarés réussis tant que les dépendances du projet ne sont pas installées dans `node_modules`.
- Navigateur, WebGL, Playwright et profilage CPU/GPU non exécutés.

## Critère de reprise

Exécuter `npm run audit:economy` avec les dépendances installées. En cas d'échec, utiliser le premier checkpoint à 7 h, 13 h ou 19 h pour isoler production, transformation ou livraison. Ne pas diminuer la demande, ne pas supprimer l'assertion de pénurie et ne pas créer de ressources pour faire passer l'audit.
