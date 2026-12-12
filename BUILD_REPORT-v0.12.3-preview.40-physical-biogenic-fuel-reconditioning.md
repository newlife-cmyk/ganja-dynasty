# Build report — Ganja Dynasty v0.12.3-preview.40

## Reprise de base

L’archive disponible au début de cette session était la preview.39 (`9cc60317dced12387b75a11cf248a3a7c4dde1b0`), et ne contenait pas le commit v40 précédemment annoncé. Les changements fonctionnels v40 ont été rétablis sur cette base à partir du contrat et de l’implémentation décrits dans la session précédente ; le présent dépôt Git contient donc une nouvelle histoire v40 descendante de la v39, sans prétendre retrouver l’ancien hash v40.

## Fonction livrée

Preview.40 complète la quarantaine par un traitement physique des poussières de décortication de chanvre hors spécification. Les lots humides sont transportés par le scheduler A* vers un séchoir fini, progressent au fil des ticks, sont re-mesurés et ne sont dirigés vers le four que si le second profil satisfait tous les seuils de sa recette. Les matières impropres sont stockées au bac de rejet ; les lots à faible matière sèche/PCI rejoignent une recette de compostage réelle.

- Deux `ContainerEntity` vides et finis sont ajoutés au yard de Basse-Rive : séchoir (18 kg / 18 L / 32 slots) et rebut (18 kg / 18 L / 32 slots). Layout et obstacles piétons associés.
- Les demandes de traitement utilisent le dispatcher et ses réservations. Le même `ItemEntity` et la même provenance traversent quarantaine → séchoir → four, ou quarantaine → compost/rebut. Le dispatcher accepte explicitement les nouvelles destinations.
- Séchage : -2 points de pourcentage d’humidité par tick jusqu’à 12 %. Matière sèche conservée, masse humide par unité recalculée, PCI sur base humide ajusté à énergie sèche constante ; l’eau évaporée est cumulée dans le dossier.
- Re-mesure obligatoire avec le classificateur de la recette du four : matière sèche ≥24 g, humidité ≤15 %, contamination ≤5 000 ppm, PCI ≥12 MJ/kg, type `hemp-decortication-dust`. La libération envoie une nouvelle course vers le buffer d’entrée du four.
- Profils absents/invalides ou contaminés : bac de rejet physique. Matière sèche/PCI insuffisants : recette `organic-composting-hemp-decortication-dust`, 3 unités de poussière → 2 compost, bilan massique conservé.
- Le statut `composted` n’est validé qu’après la consommation réelle de l’item et l’événement `RecipeCompleted` de la recette dédiée.
- Jobs de traitement, étapes, re-mesures, décision four, destination, courses, pertes d’eau et événements persistés. HUD et `GreenDistrict` restent des projections read-only.
- Migration additive/idempotente ; `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1` inchangés.

## Validations exécutées

| Contrôle | Résultat |
|---|---:|
| Traitement séchage / re-mesure / compost / rebut | 60 assertions |
| Quarantaine v39 non-régression | 95 |
| Industrie carrière / four | 117 |
| Champ → liant local | 81 |
| Champ → combustible | 44 |
| Compost | 33 |
| Ouvriers compost | 37 |
| Eau compost | 22 |
| TypeScript strict simulation | PASS |
| Skills | 39 canoniques, pack source 60/60, profil 18/22 et reçu actif complet |

Les tests ci-dessus ont été exécutés individuellement. La reconstruction, les liens docs, l’assets validation et le contrat de version seront notés dans les résultats de la branche restaurée ; aucun build Vite/Vitest/WebGL n’est annoncé sans exécution et dépendances réelles.

## Limites

- Les taux de séchage, le seuil de 12 %, les seuils de recette et les conversions énergétiques sont des règles de gameplay, non des normes industrielles.
- Le traitement cible les poussières décortiquées de Basse-Rive, pas toutes les biomasses et tous les villages.
- La maintenance des machines, la reprise automatique de transports bloqués, les diagnostics d’atelier, la concurrence eau multi-consommateurs et l’extension multi-sites sont reportés en preview.41.
