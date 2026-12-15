# GANJA DYNASTY — PlayCanvas Project Adaptations

Version du pack utilisateur : `GANJA_DYNASTY_GPT_SKILLS_PACK 1.0`, 15 décembre 2026.

Ce document conserve les contraintes spécifiques GANJA DYNASTY ajoutées aux 16 Skills PlayCanvas du pack utilisateur. Il **ne remplace pas** les 16 sources officielles sous `.agents/skills/` et ne modifie pas leur provenance MIT. Pour une opération moteur, lire le Skill officiel ciblé **et uniquement la section projet correspondante** ci-dessous. Les invariants métier du jeu restent portés par les Skills canoniques de `skills/`.

Surface vérifiée : React 19 + PlayCanvas Engine direct 2.24.4. WebGPU peut être demandé en premier mais le backend réellement créé doit être mesuré ; WebGL2 demeure le fallback de compatibilité. Three/R3F/Rapier ne sert que de rollback explicite `?renderer=three-legacy`.

## `build-app` — surface et bootstrap

- Commencer par `package.json`, `.nvmrc`, lockfile, entrée HTML/React, bootstrap PlayCanvas, Vite et workflows. Déduire la surface depuis les imports et l'exécution, jamais des seuls noms de dossiers.
- Respecter le Node réellement épinglé par le dépôt et par CI ; une version locale mentionnée dans un skill utilisateur ne remplace ni `.nvmrc` ni la toolchain de production.
- Ne pas inventer de scripts npm ou d'étapes d'installation. Suivre l'application depuis l'entrée jusqu'au device graphique, aux assets, systèmes, input et premier frame.
- Réparer la couche la plus petite possible. PlayCanvas reste le moteur 3D de production ; aucune nouvelle fonctionnalité Three/R3F/Rapier.

## `apply-conventions` — coordonnées, données et propriété

- Les pieds des personnages, fondations, surfaces de route et proxies de collision doivent partager une référence de sol cohérente.
- Séparer explicitement identité logique, mesh visible, collider, géométrie de navigation, ancrages d'interaction et points de travail. Ils peuvent être des objets différents avec un propriétaire clair.
- Chaque Entity, collider, matériau, mesh, texture, listener et ressource doit avoir un propriétaire d'init/update/teardown. Les données persistantes utilisent des IDs stables, jamais des références Entity.
- Ne pas corriger un problème d'axes ou de grounding avec des offsets arbitraires appliqués à chaque frame.

## `find-examples` — compatibilité versionnée

- Pour une API inconnue, chercher d'abord dans la doc API/manuelle PlayCanvas, le code moteur installé et les exemples officiels correspondant au pin 2.24.4.
- Vérifier imports, signatures, dépendances, assets et lifecycle. Examiner licence et attribution avant de copier code ou assets.
- Ne pas importer de méthodes Unity, Unreal, Godot ou Three.js, ne pas inventer de propriété ou chunk, et ne pas changer de moteur pour rendre un exemple tiers compatible.
- Documenter l'URL de référence et l'hypothèse versionnée dans le changement.

## `reuse-scripts` — pas de système parallèle

- Rechercher d'abord un système existant dans le dépôt, puis les scripts/fonctions pris en charge par la version PlayCanvas installée.
- Lire toute l'implémentation réutilisée, ses dépendances, son ordre d'update, son lifecycle et ses hypothèses asset.
- Préférer une réutilisation directe ou un adaptateur fin ; ne créer un système custom que si le système existant ne convient pas.
- Zones à vérifier avant de réécrire : caméra, input, environnement/ciel, eau, post-processing, animations, physique, chargement d'assets et effets.

## `inspect-glb` — contrôle BUD et des assets

- Inspecter uniquement les candidats pertinents ; relever hiérarchie, meshes, matériaux, textures, bounds, skins/joints, morph targets, animations et extensions.
- Pour les personnages skinnés/morphés, les bounds statiques ne suffisent pas : exiger une vérification des déformations et bounds dans le moteur.
- Pour BUD, vérifier séparément tête-fleur, détails du visage, bouche/yeux, hoodie, casque audio et membres. Examiner weights aux épaules, coudes, poignets, hanches, genoux et chevilles.
- Signaler excroissances vertes aux articulations, géométrie de bouche détachée, clipping, hiérarchie inattendue et bounds instables.
- Ne jamais réécrire le modèle source ; optimiser une copie et préserver l'original.

## `inspect-runtime` — preuve réelle, pas de hook supposé

- Vérifier qu'un hook de debug, inspector, stats API ou console existe réellement avant de l'utiliser ; ne jamais supposer la présence d'un objet global `window`.
- Observer scène, caméra active, Entities pertinentes, readiness des assets, composants, erreurs et temps frame sans logger chaque Entity à chaque frame.
- Reproduire avec scène, position, action et résultat attendu identifiés ; distinguer bug de code, asset manquant, cache obsolète, capacité navigateur et divergence editor/runtime.
- Sans navigateur/debugger connecté, se limiter aux sources et logs fournis et marquer le runtime comme NOT RUN.

## `load-assets` — chargement et streaming

- Examiner registre/loader, chemins et casse d'URL, règles de copie Vite/Netlify, CORS et cache avant de modifier le chargement.
- Épingler les décoders à la version et aux extensions réellement utilisées ; ne pas embarquer Draco, Meshopt, KTX2/Basis ou autre decoder s'il n'est pas nécessaire.
- États asynchrones explicites : demandé, loading, prêt, échec, annulé, libéré. Empêcher les callbacks tardifs de toucher une scène détruite et définir qui libère les ressources partagées.
- BUD et le minimum jouable du monde sont prioritaires dans le chargement initial. Charger ensuite le contenu proche ; ne streamer des villages lointains qu'avec un lifecycle de scènes/assets sûr.
- Vérifier les chemins et la casse dans le vrai dossier de production, pas seulement sur le serveur de développement.

## `calibrate-model` — grounding et pivots mesurés

- Partir du rapport d'inspection GLB ; mesurer dimensions, centre, pivot, axe avant, offset local et distance au sol.
- Stocker scale/yaw/offset/ground offset et ajustements bounds dans une configuration asset explicite, distincte de la position gameplay et de la physique.
- Vérifier contact pieds/fondations-terrain, orientation, cadrage caméra, portée d'interaction et collider dans la scène.
- Ne pas appliquer un profil commun à des modèles dont les conventions source diffèrent ; supprimer les offsets magiques par instance non expliqués.

## `configure-animation` — rigs et mouvements BUD

- Lire clips, joints, hiérarchie de squelette, morph targets et noms de cibles avant de construire les state graphs.
- Définir les états utiles : idle, locomotion, rotations, interactions, travail, réactions et actions. Blender/animation root motion ou mouvement codé doivent avoir un seul propriétaire à la fois.
- Faire correspondre blend locomotion à la vitesse/direction réelle ; éviter foot sliding, snaps et double déplacement.
- BUD : expressions, bouche et yeux restent alignés à la tête-fleur ; vérifier clipping du hoodie et du casque audio, weights et déformations de toutes les articulations sur plages de mouvement complètes.
- Référencer les clips/targets par noms quand disponibles ; gérer explicitement les clips manquants.

## `assemble-scene` — monde fonctionnel

- Séparer racine logique stable, hiérarchie visuelle, collider, physique, navigation, interaction, work anchors, storage anchors et effets temporaires.
- Le visuel, les données d'accès gameplay et les points d'interaction proviennent d'une configuration/transform autoritaire cohérente.
- Le réseau routier est une donnée topologique distincte des meshes décoratifs. Chaque bâtiment a emprise, façade, entrée, accès piéton, collider, points de travail et stockage.
- Valider portes, routes, collision, cheminement, camera clearance et nettoyage d'Entity à l'unload ; aucun bâtiment ne doit bloquer un axe majeur.

## `light-scene` — direction artistique et lisibilité

- Direction GANJA DYNASTY : monde rural médiéval avec accents cyberpunk discrets, rendu cinématique mais lisible.
- Équilibrer matériaux sombres et éclairages pratiques chauds ; accents verts maîtrisés. Éviter enseignes excessives, hautes lumières brûlées, matériaux plastiques et éclairage ambiant plat.
- Prioriser la lisibilité du joueur, des chemins, entrées de bâtiments, objets interactifs et postes de travail.
- Tester variantes jour/nuit et météo séparément, sans flashes d'exposition ; comparer captures fixes et coût des ombres.

## `add-effects` — effets bornés et liés au gameplay

- Chaque effet doit avoir une raison gameplay, durée, fréquence d'émission, espace local/monde et maximum d'instances simultanées.
- Usages pertinents : poussière de pas/travail, mouvement de feuillage, feedback de récolte/construction, étincelles, particules ambiantes et touches comiques discrètes.
- Réutiliser et pooler les objets seulement lorsque le profilage le justifie ; borner la quantité, ne pas masquer UI, silhouettes, routes ou accès.
- Arrêter les émetteurs et libérer les ressources à la fin de l'effet/unload ; contrôler alpha, depth, tri et fill-rate.

## `verify-pixels` — captures reproductibles

- Fixer caméra, viewport, qualité, état de scène et éclairage/heure avant une comparaison ; capturer une baseline avant changement.
- Examiner silhouette, grounding, clipping, matériaux, ombres, couleur, lisibilité et composition, sur plusieurs poses/distances pour les personnages.
- Ne pas promettre identité pixel parfaite entre GPUs différents ; utiliser une tolérance documentée pour antialiasing et contenu dynamique.
- N'enregistrer que des captures issues d'un navigateur/runtime réellement exécuté ou fournies par l'utilisateur. Sans accès, déclarer NOT RUN.

## `reduce-draw-calls` — coût mesuré

- Baseline : draw calls, triangles, mesh instances actives, matériaux, mémoire texture, temps frame CPU/GPU et nombre d'objets visibles, quand disponibles.
- Trouver le bottleneck avant d'optimiser. Instancing, regroupement de géométrie, réutilisation matériaux, LOD et suppression de passes ne s'appliquent que si la scène le permet.
- Garder des objets séparés quand interaction, culling, animation, matériau ou collision l'exige ; ne pas fusionner tout un village en un mesh non cullable.
- Comparer même scène/caméra/état. Sans métriques, appeler le changement une hypothèse, pas un gain mesuré.

## `override-shader-chunks` — contrat GPU

- Vérifier chunk names, signatures, uniforms, varyings, defines et pipeline matériau dans la version Engine installée.
- Préférer paramètres matériau ou API custom supportée aux overrides internes ; isoler, versionner et rendre désactivable tout override, avec fallback documenté.
- Compiler et rendre dans un navigateur sur le backend cible ; contrôler color space, précision, alpha, depth, normales, éclairage et ombres.
- Revalider après chaque mise à jour PlayCanvas. Aucun nom de chunk deviné ni succès annoncé sans compilation/rendu réel.

## `bake-lighting` — uniquement ce qui est statique

- Vérifier d'abord que le projet et son pipeline asset supportent le lightmapping envisagé.
- Séparer environnement réellement statique, personnages dynamiques, props mobiles et bâtiments repositionnables. Ne pas baker les objets dont placement ou éclairage change en jeu, sauf workflow explicitement compatible.
- Contrôler UV/lightmap channels, texel density, seams, overlaps, padding, résolution, mémoire et chemins de chargement en production.
- Garder la source et une procédure de rebake, comparer depuis des caméras fixes et vérifier streaming sans light leaks ni contraste incohérent sur les personnages mobiles.

## Règle de combinaison

Ces sections sont des compléments de projet, pas un second moteur ni un second routeur. Le Skills officiel de même nom reste la référence API PlayCanvas ; la section locale ajoute seulement les contraintes propres au jeu. Les Skills métier canoniques gardent la priorité pour économie, IA, navigation, persistance et ownership des données.
