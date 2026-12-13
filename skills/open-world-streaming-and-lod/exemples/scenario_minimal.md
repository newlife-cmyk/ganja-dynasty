# Exemple minimal — open-world-streaming-and-lod

## Entrée
Décharger une cellule qui contient le proxy visuel d’un atelier pendant un work order. Au déchargement, le mesh disparaît, mais le work order et ses ItemEntity restent persistés. À la réentrée, un seul atelier est projeté.

## Résultat attendu
- Le job reste actif pendant le déchargement.
- La réentrée ne duplique ni machine ni item.
- Le résultat reste identique avec LOD proche ou lointain.
