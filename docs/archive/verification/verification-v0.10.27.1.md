# Vérification — TÊTE DE BEUH : ORIGINES v0.10.27.1

Date : 7 décembre 2026  
Base : continuation de `0.10.26-rebuild.1`, elle-même reconstruite à partir de la dernière archive source complète disponible et du rapport `v0.10.26`.

## Travail de cette version

- Animation de la mâchoire par morph targets sur l'ouverture et le contour des lèvres. Les sommets animés sont reprojetés sur le relief floral lobé ; la langue accompagne légèrement l'ouverture.
- Ajout d'une vérification de marchabilité utilisant les mêmes emprises que le plan des villages : voies routières, maisons, ateliers, sites industriels et cultures.
- Projection des routines de travail vers des points dégagés. Trois stations de Val-Morne ont été déplacées hors des volumes du séchoir et de la teilleuse ; les espacements entre stations restent valides.
- Évitement réciproque local entre PNJ actifs dans les trois villages, avec nettoyage des acteurs sortis du LOD et revalidation des corrections contre les emprises statiques.
- Ajout des tests `budMouth.test.ts` et `npcRoutines.test.ts`.

## Contrôles effectivement exécutés

| Contrôle | Résultat |
|---|---:|
| `node tools/verify-repair.mjs` | 131 assertions réussies |
| `node tools/verify-026-rebuild.mjs` | 2 102 assertions réussies |
| Transpilation syntaxique TS/TSX dans le contrôle de continuation | 79 fichiers, 0 erreur de syntaxe |
| Routines des 37 habitants | échantillonnées de 0 à 48 secondes, points dégagés |
| Contrat des 37 stations | espacement et emprises contrôlés |
| Évitement d'une paire de PNJ superposés | séparation déterministe contrôlée |

## Contrôles non exécutés

- `npm test`, `npm run check:mouth` et `npm run check:npc` : Vitest n'est pas installé dans cet environnement (pas de `node_modules`). Les tests correspondants sont présents dans le projet mais n'ont pas été présentés comme exécutés.
- `npm run build` : build Vite/TypeScript complet non vérifié faute de dépendances locales.
- Aucun lancement navigateur/WebGL : le rendu visuel réel de la bouche et des déplacements PNJ reste à inspecter.
- Aucun audit économique long n'a été relancé : les changements de cette tranche sont visuels/spatiaux et ne modifient pas les recettes, les stocks, les échanges ou les sauvegardes.

## Limites restantes

- L'évitement ajouté est local et réciproque ; il ne remplace pas un navmesh global Recast/Detour ni des trajets domicile-travail complets.
- Les routines demeurent attachées à des postes de travail. La prochaine évolution peut introduire des points de passage entre domicile, atelier, champs et espaces communs.
- Le résultat de la morphologie faciale doit être observé dans le navigateur pour régler finement l'amplitude et l'intégration des lèvres.

Cette archive est une continuation versionnée `0.10.27.1`. Elle ne prétend pas être l'archive source originale `0.10.26`, qui n'a pas été retrouvée dans la bibliothèque.
