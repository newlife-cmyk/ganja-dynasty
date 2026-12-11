# Audit projet — preview.14

## Portée
Audit source et documentation de l’arbre de travail au 11 décembre 2026. Le laboratoire PlayCanvas 2.24.4 et la route d’entrée séparée ont été ajoutés, mais aucun build TSC/Vite ni runtime navigateur preview.14 n’a été exécuté dans cet environnement. Les états ci-dessous reflètent le code inspecté et les validateurs disponibles, pas une certification complète du jeu.

## Composition
- React 19, TypeScript, Vite 7, Zustand 5.
- Runtime principal historique : Three.js/R3F/Drei/Rapier.
- Moteur candidat : PlayCanvas 2.24.4 derrière `?renderer=playcanvas-preview`.
- Deux zones de jeu historiques : Serre 7 et Basse-Rive/zone verte.
- Sauvegarde v14; A* et graphe routier conservés.
- Index skills au moment de cet audit preview.14 : 17 compétences spécialisées. Le pack IA 1.0 a porté le registre à 24 skills; la revue mécanique de décembre 2026 ajoute `gameplay-fun-and-loop-design`, soit 25 skills canoniques actifs.

## Maturité par domaine

| Domaine | État observé | Manque principal |
|---|---|---|
| RPG/HUD/dialogues/quêtes | Présent | progression, intégration et QA navigateur |
| Monde 3D historique | Présent mais limité | modularité, terrain, assets et qualité constante |
| PlayCanvas | Laboratoire de migration | runtime, shader, build, physique, UI, benchmark et test navigateur |
| PBR | Sources PBR existantes + nouveau manifeste de 36 cartes | valider visuellement les cartes et leurs valeurs dans le moteur candidat |
| Lumière/ombres | DynamicSky + IBL + CameraFrame dans le prototype | test visuel, shadow acne/peter-panning, coût cascades et cycle jour/nuit |
| Zones/streaming | 2 zones jouables, preload session | world streaming/chunk HLOD à grande échelle |
| PNJ/emplois | Systèmes présents et contrôles ciblés | simulation longue, crowd avoidance, rig/animation migration |
| Navigation | réseau routier et A* local | navmesh/crowd Recast/Detour non intégré |
| Economie/marchés | Simulation présente | calibrage et simulation distante à approfondir |
| Ateliers/ordres | Commandes/recettes présentes | ledger physique et réservations pas généralisés |
| Agriculture | Partielle | parcelles, rotations, sol, saison, météo, irrigation, récolte de qualité |
| Filières chanvre | Plusieurs recettes fibre/textile/papier/matériaux/graines/huile | lots, coproducts, traçabilité globale et chaîne lab CBD |
| Audio | Incomplet | pipeline spatial, soundscape, VFX/son travail |
| Offline/PWA | Absent | CacheStorage/service worker versionné |

## Diagnostic moteur

Le routeur `src/main.tsx` sélectionne le renderer avant de charger le jeu : `?renderer=playcanvas-preview` évite les imports Three/R3F/Rapier et l’ancien App sur la route PlayCanvas. Le jeu par défaut n’a pas encore basculé.

Preview.10 historique : 49.90 FPS moyen, médiane 19 ms, p95 21 ms sur 32.365 s; 40 PNJ; DPR mesuré 1.3 malgré tier low. La scène/route diffère de la capture preview.8, donc pas de gain comparatif direct. Le refus intermittent de création WebGL reste un problème séparé. Aucun benchmark PlayCanvas n'est encore disponible.

## Architecture retenue

- PlayCanvas est le candidat moteur de rendu, avec WebGPU → WebGL2; Three/R3F/Rapier demeure le moteur principal jusqu'à acceptation.
- React UI, simulation, emplois, économie, ledger, A*, transactions et sauvegarde v14 restent indépendants du renderer.
- `DynamicSkyEffect` est requis par la scène pilote; 36 textures PNG PBR + 4 GLB sont préchargés; AGX/TAA/SSAO/bloom et ombres 1/2/4 cascades sont configurés.
- Les assets procedural tree/hemp-field/cart sont des placeholders de démonstration; ils ne constituent pas les assets artistiques finaux.

## Validation ciblée preview.14

- PlayCanvas 42/42; contrat de version 5/5; 17 Agent Skills valides au snapshot preview.14; le registre actif actuel compte 25 skills. Les validations documentaires courantes sont consignées dans `CHECKS.md` et les rapports de tranche.
- Préchargement 43; diagnostics 76; sécurité graphique 11; adaptation 28; budget animation 13.
- Routage 296; géométrie des routes 900; trajets résidents 754; emploi 110; workforce autonome 78; correctifs bâtiment/charrette/PNJ/UI 12.
- Audit capture F3 21; audit rapport runtime 14; 155 fichiers TS/TSX syntaxiquement transpilés avec 2160 vérifications.
- Modèle cottage GLB : 8 matériaux, 24 PNG décodés (8 albedo, 8 normal, 8 roughness), 2418 triangles.

## Limites de validation

Un audit statique du moteur ne prouve ni le rendu, ni la prise du backend WebGPU, ni les FPS, ni la mémoire. Il faut `npm ci`, build, tests Vitest, Netlify, navigateur Firefox/Chrome et captures comparables sur matériel cible. Voir `MEMORY.md`, `NEXT_TASK.md` et `TECHNICAL_RISKS.md`.
