# Audit du projet — preview.11

## Portée et limites
Audit du code source et des scripts disponibles dans l'arbre de travail au 11 décembre 2026. La validation navigateur reste basée sur les rapports utilisateur preview.8 et preview.10. Le build complet `.11` n'a pas été exécuté ici. Les fonctionnalités ci-dessous sont classées présentes, partielles ou absentes en fonction des modules/tests, pas d'une promesse marketing.

## Composition vérifiée
- 7 grands domaines : core, data, entities, simulation, systems, UI, world.
- 50 fichiers de test Vitest environ et de nombreux validateurs Node.
- 2 zones jouables et une base 3 communautés régionales.
- 16 skills canoniques organisés en dossiers `skills/*/SKILL.md`.
- Stack navigateur moderne React/TS/R3F/Three/Rapier/Vite ; aucune migration de moteur requise à ce stade.

## Maturité par domaine
| Domaine | État | Évidence / prochain manque |
|---|---|---|
| Joueur RPG, HUD, dialogues, quêtes | Présent | renforcer l'intégration exploration/progression et tests navigateur |
| Monde 3D, architecture, PBR | Présent mais limité | 1 GLB principal détaillé ; pas encore une grande bibliothèque modulaire de bâtiments |
| Zones / streaming | Partiel | 2 zones jouables, préchargement de session ; pas de streaming monde régional large/chunké |
| PNJ / emplois | Présent et en évolution | test couvre automatisation importante ; besoin de tests longues simulations et de cas de congestion |
| Navigation | Partiel | A* local et réseau routier validés ; pas de navmesh 3D/crowd Recast complet |
| Économie / marchés | Présent | simulation de villages et échanges ; calibrage et résilience à approfondir |
| Ateliers / commandes | Présent, partiellement physique | 19 recettes, ordre persistant ; ledger physique pas généralisé à toutes matières |
| Logistique | Partiel | expédition et manutention ; manque stockage spatialisé universel et simulation haute densité |
| Agriculture | Partiel | plantes/champs dans le monde mais pas encore suite complète à la Bellwright/Ostriv |
| Chanvre matériaux / fibres | Partiel | plusieurs recettes ; qualité et traçabilité unifiées à finaliser |
| CBD / cannabinoïdes / laboratoire | Objectif, pas runtime complet | recherche, tests, lots, certificats, règles territoriales encore à concevoir |
| Audio | Faible / absent comme système de jeu complet | pas de pipeline d'assets audio actif inventorié dans `public/` |
| Tests / diagnostics | Présent | scripts spécialisés riches ; dépendances manquantes empêchent les suites/build complets ici |
| Offline / PWA | Absent | CacheStorage/service worker non intégré |

## Mesure performance de référence
Preview.10 : 49.90 FPS moyen, médiane 19 ms, p95 21 ms au cours de 32,365 ms. Les résultats se dégradent quand les 40 PNJ et leur décor chargent. Les compteurs de géométries augmentent avec l'arrivée de contenus. DPR réellement mesuré 1.3 malgré tier low sur preview.10 ; preview.11 introduit une réconciliation et une mesure cible séparée, à confirmer en navigateur. Voir `MEMORY.md` et `TECHNICAL_RISKS.md`.

## Décisions d'architecture
- Conserver le stack ; éviter la migration de renderer.
- Terminer la couche simulation / emploi / logistique / stocks avant les effets visuels secondaires.
- Développer agriculture du chanvre comme une chaîne de systèmes interconnectés, pas comme un simple clic de récolte.
- Tester Navcat et Recast/Detour dans un petit benchmark séparé ; aucune dépendance ajoutée dans cette tranche.
- Utiliser Git pour delta d'archives et mémoire courte.
