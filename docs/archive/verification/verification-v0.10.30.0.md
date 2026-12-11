# Vérification — TÊTE DE BEUH : ORIGINES v0.10.30.0

Date : 7 décembre 2026

## Changements livrés

- Réimplantation de trois maisons de Basse-Rive pour éviter la chaussée est et les voies de service : Maison des Berges, Maison du Four et Chambre Haute.
- Recul de la maison du Voyageur à Val-Morne pour dégager la route du hameau.
- Déplacement des stations 6 et 9 de Val-Morne hors des volumes de la teilleuse et de l'aire de séchage.
- Activation de `br-east-residential-lane`, une rue résidentielle raccordée au graphe : 31 nœuds, 34 tronçons.
- Profil de cette voie réglé à 1,9 m pour permettre piétons et charrettes.
- Portes des habitants dérivées de `getBuildingDoorstep` et de l'orientation réelle du bâtiment, au lieu de dupliquer une formule indépendante.
- Seuils de desserte resserrés : 6,5 m pour les logements, 8 m pour les sites industriels ; contrôle de l'empreinte complète des bâtiments contre toutes les routes.
- Génération des 12 textures PBR 1024×1024 de chaussée : terre compactée, piste de service, pavés et gravier, avec albedo, normal et roughness.

## Résultats des contrôles ciblés

| Contrôle | Résultat |
|---|---:|
| `verify-road-routing.mjs` | 198 assertions réussies |
| `verify-resident-travel.mjs` | 485 assertions réussies ; 37/37 trajets domicile-travail calculables |
| `verify-026-rebuild.mjs` | 2 120 assertions réussies ; 86 fichiers TS/TSX transpilés sans erreur de syntaxe |
| `verify-repair.mjs` | 131 assertions réussies |
| Validation `hemp-village-cottage.glb` | 2 418 triangles ; 8 lots matériaux ; 24 textures PBR embarquées validées |
| Textures routes | 12 cartes PBR 1024×1024 générées |

Total arithmétique des assertions ciblées : 2 934 (certains contrôles recouvrent des invariants communs).

## Recherche de conception

- Manor Lords Official Wiki — les bâtiments s'alignent automatiquement aux routes ; les limites de parcelles flexibles peuvent suivre la courbure des voies ; les accès routiers conditionnent la vitesse des charrettes : https://wiki.hoodedhorse.com/Manor_Lords/Buildings/en
- Recast Navigation — navmesh, Detour, streaming par tuiles et évitement de foule : https://github.com/recastnavigation/recastnavigation
- Epic Games — matériaux de terrain à couches et mélanges de poids/hauteur : https://dev.epicgames.com/documentation/en-us/unreal-engine/landscape-materials-in-unreal-engine
- Epic Games — routes spline, maillages routiers et corridors de végétation : https://dev.epicgames.com/documentation/fortnite/creating-roads-and-pathways-in-unreal-editor-for-fortnite

## Limites non validées

- L'installation npm a expiré après 120 secondes. Les dépendances ne sont pas présentes : build Vite complet et Vitest non exécutés.
- Aucun navigateur ni contexte WebGL n'a été lancé. Les raccords visuels, ombres, matériaux sous éclairage réel, intersections et alignement exact des portes doivent encore être inspectés dans le jeu.
- La navigation des PNJ n'est pas un navmesh Recast/Detour complet ; le déplacement repose sur les trajets calculés et la correction locale existante.
- Les textures générées sont des textures PBR procédurales, pas des scans photogrammétriques ; elles améliorent la cohérence mais ne constituent pas seules un rendu AAA.
- Aucun audit économique long ni simulation complète n'a été lancé.

Conclusion : la v0.10.30.0 corrige des conflits réels entre maisons, routes et stations et enrichit le sol routier en PBR. La livraison est vérifiée statiquement et par tests ciblés, mais n'est pas déclarée finale AAA tant que le build applicatif et le rendu WebGL ne sont pas validés.
