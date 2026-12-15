---
name: sculta
description: "Modélisation 3D paramétrique hard-surface de GANJA DYNASTY avec Sculta-Pipe, contrôle strict, aperçus et export GLB pour PlayCanvas."
---

# Sculta — compétence projet

## Périmètre
Sculta est l'outil de conception 3D paramétrique du dépôt, exécuté hors du jeu. L'utiliser pour les objets mécaniques, équipements, charrettes, caisses, structures, machines, assemblages et modules architecturaux répétables.

Ne pas le traiter comme un remplacement universel de Blender : sculpture organique, personnage, rig/skinning, animation keyframe, peinture de textures et rendu artistique avancé restent dans les outils adaptés (Meshy/Blender). PlayCanvas reste le moteur de rendu du jeu.

## Contrat GANJA DYNASTY
- Version CLI/MCP épinglée : `sculta-3d@0.4.6`.
- Sources : `assets/sculta/models/*.sculta`; catalogue : `assets/sculta/catalog.json`.
- Sorties runtime : `public/models/sculta/*.glb`; aperçus et plans dans `artifacts/sculta/`.
- Unité : mètre. Coordonnées source internes : Z-up. L'export GLB Sculta convertit automatiquement en Y-up, utilisé par PlayCanvas.
- Origine/pivot, dimensions, orientation avant, profil visuel et collision candidate sont documentés dans le catalogue.
- Un GLB est uniquement visuel. Il ne crée ni ItemEntity, stock, marchandise, job, capacité, collision gameplay ou entité simulée. La simulation TypeScript/Zustand et le Command Gateway restent autoritaires.
- Ne pas remplacer un asset runtime tant que le modèle n'a pas passé validation GLB et playtest sur la scène PlayCanvas.

## Workflow token-économe
1. Lire ce Skill, `docs/ai/SCULTA_INTEGRATION.md`, le catalogue et les modèles voisins.
2. Concevoir une pièce ou un assemblage complet en 1-2 évaluations Sculta, pas une primitive par tour.
3. Réutiliser `def`, scalaires et list comprehensions; préfixer les aides temporaires `_`; garder des noms stables pour les pièces finales.
4. Toujours exécuter `eval --strict`. Ne jamais désactiver strict, contourner WT/NM, ni livrer une géométrie non-manifold.
5. Contrôler `WT=ok`, `NM=0`, les bounds, les pivots, le nombre de pièces, les matériaux et les contacts pertinents.
6. Prévisualiser l'assemblage entier une fois; exporter avec `--scene` pour conserver tous les objets sans fusion booléenne artificielle.
7. Vérifier le GLB, SHA-256, l'échelle et les dimensions. Inspecter le rendu PlayCanvas avant validation artistique.
8. Garder source, catalogue, export, rapport et licence/provenance alignés.

## Commandes dépôt
- `npm run check:sculta` : sources, catalogue, noms et contrats.
- `npm run assets:sculta` : exécution Sculta stricte et génération GLB/PNG/SVG.
- `npm run check:sculta-assets` : contrôle des GLB et empreintes.
- MCP Proxima : `npx -y -p sculta-3d@0.4.6 sculta-mcp`; fusionner le snippet documenté dans la configuration locale après revue.

## Sécurité et licences
Sculta est un outil de développement externe, pas une dépendance runtime. Ne pas ajouter le paquet, le moteur WASM, le binaire, ou des sources GPL dans le bundle de jeu. Le paquet upstream déclare GPL-3.0-or-later : conserver provenance/version et revoir les conditions avant toute redistribution du moteur ou de composants tiers. Traiter les modèles générés comme des assets dont la provenance doit être conservée et validée séparément.
