# Évaluation technique — Aholo Viewer et fluidité de Ganja Dynasty

**Date de recherche :** 10 décembre 2026  
**Build étudiée :** `0.12.1-preview.1`  
**Décision :** adopter certains principes de gestion du budget de rendu; ne pas remplacer le moteur actif.

## 1. Projet étudié

Dépôt : <https://github.com/manycoretech/aholo-viewer>  
Documentation : <https://aholojs.dev/>  
Licence annoncée par le dépôt : MIT.  
Version du package renderer repérée dans les releases au moment de cette étude : `@manycore/aholo-viewer 1.16.0`.

Aholo Viewer est un renderer navigateur spécialisé dans le **3D Gaussian Splatting (3DGS)** et les meshes. Le dépôt le présente comme un renderer à streaming LOD par chunks pour grandes scènes. Il ne constitue pas un moteur de jeu complet ni un remplacement de la simulation, des collisions ou du système de sauvegarde.

Points techniques pertinents observés dans le dépôt et sa documentation :

- streaming/LOD par chunks pour distribuer le détail des scènes volumineuses;
- allocation du détail selon la surface projetée et un budget de splats;
- priorité à une couverture grossière avant le chargement de détails plus fins;
- tri 3DGS parallélisé par WebAssembly SIMD et workers dans la release 1.16.0, avec buffers partagés sur pages cross-origin-isolated et transferts de buffers sinon;
- gestion explicite du cycle de vie GPU : libération GPU pour les objets réutilisables, destruction uniquement après retrait de la scène et arrêt des callbacks;
- possibilité de scènes hybrides splats + meshes.

## 2. Compatibilité avec Ganja Dynasty

Le jeu utilise actuellement React 19, Three.js 0.186, React Three Fiber 9, Rapier 2.2 et Zustand 5. Le monde est composé de meshes interactifs, géométries procédurales, bâtiments, personnages animés et colliders physiques. Les diagnostics existants exposent FPS, temps d'image, draw calls, triangles, géométries et textures.

Aholo peut techniquement afficher des splats et des meshes, mais il possède son propre `Viewer`, sa propre scène, sa caméra et sa boucle de rendu. L'intégration documentée demande un conteneur DOM stable, une configuration de pipeline, un rendu explicite et un nettoyage des ressources. Ce n'est pas un composant à imbriquer directement dans le même arbre R3F en supposant que les objets et ressources sont interchangeables.

**Décision pour cette livraison :** ne pas ajouter `@manycore/aholo-viewer` comme dépendance runtime. Le dépôt actuel ne fournit pas de scène `.sog` 3DGS testée; convertir le village jouable en splats supprimerait ou compliquerait les interactions fines, la physique Rapier et les objets dynamiques. Une intégration non mesurée ajouterait un second contexte/budget GPU et pourrait détériorer la fluidité au lieu de l'améliorer.

## 3. Principes repris dans la build

La v0.12.2-preview.1 implémente une première gouvernance adaptative côté R3F :

1. mesure d'un temps d'image lissé à partir de `useFrame`;
2. baisse graduelle du profil lorsque la charge reste élevée;
3. remontée plus lente après une période stable pour éviter les oscillations;
4. plafonnement du DPR par les capacités matérielles détectées;
5. réduction de la portée des LOD purement visuels lorsque la qualité baisse;
6. cadence d'actualisation des ombres adaptée au profil courant;
7. télémétrie F3 du profil matériel, profil automatique, DPR et échelle LOD.

Les adaptations ne changent pas la simulation, le nombre d'habitants sauvegardés, les stocks, les tâches, les collisions ni l'autorité du ledger. Les objets redeviennent visibles lorsque le profil revient au niveau supérieur.

## 4. Intégration Aholo envisagée — non réalisée

Une future intégration peut être évaluée pour les **décors statiques éloignés** ou une scène scannée de présentation, derrière la zone de jeu interactive :

- conserver les meshes actifs, bâtiments interactifs, PNJ proches, caméra joueur et Rapier dans Three.js/R3F;
- employer Aholo uniquement pour une scène 3DGS distante et statique, chargée à la demande;
- limiter le flux à un budget mémoire/GPU mesuré et annuler les téléchargements devenus inutiles;
- définir précisément le repère, l'échelle, l'orientation, la lumière et la transition de profondeur avec le monde R3F;
- prévoir un fallback Three.js si WebGL2, workers, cross-origin isolation ou mémoire sont indisponibles;
- vérifier le nettoyage complet lors des transitions de zone et de la perte/restauration du contexte WebGL.

Cette option ne doit commencer qu'après production d'un vrai asset SOG représentatif, mesure sur plusieurs GPU et validation visuelle de l'absence de couture entre le décor splat et le monde actif.

## 5. Limites de validation

Les tests Node déterministes valident les règles du governor, ses seuils de dégradation/récupération, le plafond matériel et le LOD de rendu. Ils ne prouvent pas un gain FPS sur un GPU réel. La livraison requiert encore un build Vite complet, Vitest, un parcours navigateur/WebGL et des captures comparables avant/après à caméra, résolution et scène identiques.

## 6. Sources primaires consultées

- <https://github.com/manycoretech/aholo-viewer> — README, architecture et structure du dépôt.
- <https://github.com/manycoretech/aholo-viewer/releases> — release `aholo-viewer 1.16.0` et notes sur le tri WebAssembly SIMD/workers.
- <https://github.com/manycoretech/aholo-viewer/blob/master/packages/renderer/README.md> — package renderer et usages navigateur.
- <https://github.com/manycoretech/aholo-viewer/blob/master/docs/ai/skills/use-aholo-viewer/SKILL.md> — intégration, boucle de rendu et cycle de vie des ressources.
- <https://aholojs.dev/llms.txt> — corpus de documentation technique destiné aux outils d'assistance.
