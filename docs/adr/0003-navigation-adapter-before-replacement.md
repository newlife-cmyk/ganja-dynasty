# ADR 0003 — Benchmarker les navmeshes avant le remplacement A*

- **Statut :** accepté
- **Date :** 2026-12-11

## Décision
Conserver le réseau routier et l'A* piéton local comme référence fonctionnelle. Évaluer Navcat et Recast Navigation JS/Detour dans une sandbox avec adaptateur ; aucun remplacement ni nouvelle dépendance n'est autorisé avant résultat.

## Critères
Génération ou import de navmesh, temps de build, temps de requête, mémoire, taille WASM/bundle, startup Vite/Netlify, foule/évitemment, liens de portes, obstacles dynamiques, sérialisation et qualité de debug. L'A* existant sert de fallback pendant les expérimentations.
