---
name: open-world-streaming-and-lod
description: "À utiliser pour le découpage du monde ouvert, le streaming de cellules, les transitions de régions, les proxies HLOD et les niveaux de simulation/visibilité à distance."
metadata:
  project: ganja-dynasty
  merged_sources: "streaming_monde, world_partition_lod, simulation_lod_npc"
---

# Streaming du monde ouvert et LOD

## Principe
Le streaming est une projection de disponibilité et de coût, pas une autorité gameplay. Décharger une cellule visuelle ne doit ni supprimer un item, ni annuler une tâche, ni réinitialiser un stock, un PNJ ou un résultat économique.

## Procédure obligatoire
1. Définir les cellules, coordonnées, voisinages, limites, dépendances et états de chargement.
2. Séparer `authoring data`, état runtime de cellule, état gameplay persistant et caches GPU.
3. Garder les identifiants stables pour acteurs, items, containers, jobs et bâtiments, quel que soit le LOD.
4. Définir les transitions `unloaded → data-ready → visual-ready → active` et le chemin inverse, y compris annulation et erreur.
5. Définir des budgets mémoire/CPU/GPU et des priorités fondées sur distance, visibilité, intérêt gameplay et urgence.
6. Pour les entités lointaines, réduire la fréquence de simulation sans modifier les quantités, commandes, échéances, réservations ni résultats finaux.
7. Tester les frontières de cellule, téléportation, déplacement rapide, sauvegarde en transition, réentrée et entités persistantes.

## Invariants
- Une seule autorité pour l'état du monde ; un proxy HLOD ne devient jamais un bâtiment physique parallèle.
- Pas de double activation d'un même actor/item après streaming.
- Les jobs, réservations et transports survivent au déchargement de leur représentation.
- Les transitions sont idempotentes et libèrent les ressources GPU sans libérer prématurément les assets partagés.

## Tests requis
Tester chargement/déchargement répété, frontières, sauvegarde au milieu d'une transition, références croisées et mêmes résultats gameplay à LOD proche/lointain. Mesurer le coût avec une capture reproductible.

## Fusion du pack
Ce skill fusionne `streaming_monde`, `world_partition_lod` et les aspects de simulation distante de `simulation_lod_npc`. Les sources originales sont conservées sous `../../references/skills-rpg-ganja-cbd/`.
