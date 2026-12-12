---
name: weather-biomes-and-ecosystems
description: "À utiliser pour la météo, les saisons, les biomes, le terrain procédural, la végétation, l'écologie et les effets environnementaux simulés."
metadata:
  project: ganja-dynasty
  merged_sources: "meteo_cycle_jour_nuit, biomes_et_terrain_procedural, vegetation_et_ecosystemes, ecology_durabilite_et_ethique"
---

# Météo, biomes et écosystèmes

## Principe
Le climat et l'écologie sont des systèmes déterministes et persistants à l'échelle du monde. Ils influencent des domaines gameplay par des contrats explicites ; ils ne doivent pas être codés dans le renderer ni modifier arbitrairement les stocks.

## Procédure obligatoire
1. Définir les variables de l'environnement, leurs unités de jeu, cadence, bornes et sources.
2. Séparer météo observée, prévision, climat régional, saison et états locaux (sol, eau, végétation).
3. Définir les règles de transition et les effets sur parcelles, croissance, sécheresse, routes, travail et stockage.
4. Utiliser des seeds et générateurs stables ; persister les événements significatifs, pas chaque particule visuelle.
5. Séparer le terrain procédural de la navigation et des points d'accès des machines/bâtiments.
6. Tester les extrêmes, les transitions saisonnières, le replay, le LOD et le retour après sauvegarde.
7. Documenter les simplifications de gameplay ; ne pas présenter les paramètres fictifs comme des données agronomiques réelles.

## Invariants
- Aucun effet environnemental ne crée ou ne détruit silencieusement un `ItemEntity`.
- Les changements de sol/eau passent par des transactions appartenant au domaine concerné.
- Les seeds, réserves et résultats restent cohérents entre LOD et chargement de cellule.
- Les risques écologiques et les effets secondaires doivent être visibles et testables.

## Tests requis
Cycles météo reproductibles, parcelle au seuil, surcharge hydrique, sécheresse, sauvegarde, transition de région, déchargement visuel et absence de duplication d'entités.

## Fusion du pack
Ce skill fusionne `meteo_cycle_jour_nuit`, `biomes_et_terrain_procedural`, `vegetation_et_ecosystemes` et les principes écologiques de `ecology_durabilite_et_ethique`. Les sources originales sont conservées sous `../../references/skills-rpg-ganja-cbd/`.
