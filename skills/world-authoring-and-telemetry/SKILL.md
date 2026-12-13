---
name: world-authoring-and-telemetry
description: "À utiliser pour les outils d'édition du monde, inspection des états spatiaux, validation de contenu, métriques de simulation et télémétrie de débogage."
metadata:
  project: ganja-dynasty
  merged_sources: "world_tools_et_telemetrie, outils_editeur"
---

# Outils d'authoring du monde et télémétrie

## Principe
Les outils d'éditeur et de diagnostic facilitent la création et l'observation ; ils n'ont pas d'autorité gameplay. Les commandes d'édition doivent être versionnées, validées et séparées des actions du joueur.

## Procédure obligatoire
1. Définir les rôles (authoring, debug, test, runtime) et les permissions de chaque outil.
2. Valider les données d'entrée : IDs, références, bounds, colliders, points d'accès, navigation, sockets, LOD et assets.
3. Prévoir undo/redo ou journal de changements pour les modifications d'authoring.
4. Enregistrer la télémétrie utile : latence, jobs, retries, blocages, réservations, inventaires, coûts mémoire et anomalies.
5. Préserver la confidentialité : éviter les données personnelles inutiles et expurger les exports de test.
6. Rendre les captures/reports reproductibles avec version, seed, scénario, configuration et matériel.

## Invariants
- Un outil debug ne contourne pas les commandes métier dans une build normale.
- Les métriques sont des observations, pas des compteurs autoritaires.
- Les exports et dumps sont explicitement expurgés et n'incluent pas secrets ni données utilisateur.

## Tests requis
Validation de références invalides, permission refusée, undo/replay, export expurgé, métriques agrégées et absence d'effet de bord sur la simulation.

## Fusion du pack
Fusion de `world_tools_et_telemetrie` et `outils_editeur`. Les pipelines de modèles et textures restent dans `asset-pipeline`. Sources originales sous `../../references/skills-rpg-ganja-cbd/`.
