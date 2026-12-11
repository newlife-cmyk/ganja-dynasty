# MEMORY — tampon technique Ganja Dynasty

> Contexte vivant et concis. Pour l'historique détaillé, utiliser Git et `docs/archive/`; ne pas recopier tous les anciens rapports ici.

## État de reprise

- Version source : `0.12.3-preview.14`.
- Branche : `feature/playcanvas-engine-migration-preview14`.
- Base Git : `14185e3` (`preview.12`), socle PlayCanvas preview.14 en cours avant validation navigateur/build.
- Sauvegarde : `SAVE_VERSION=14`, à préserver.
- Renderer de production actuel : Three.js 0.186 + R3F 9.4 + Drei 10.7 + Rapier 2.2.
- Candidat moteur : PlayCanvas Engine `2.24.4`, uniquement derrière `?renderer=playcanvas-preview`.
- Le jeu historique reste le défaut. La migration n'est pas déclarée terminée.

## Objectif artistique

Monde médiéval rural dense et immersif, inspiré par la lisibilité et la richesse d'ASKA/Bellwright/Medieval Dynasty/Ostriv, mais avec identité originale chanvre/CBD/fibres/graines/matériaux. Priorités visuelles : terrain crédible, bâtiments modulaires avec ouvertures, PBR cohérent, soleil + ombres, ciel/IBL, végétation, météo, animation PNJ, charrettes, lumière intérieure et UI intégrée.

## Architecture de migration

- React reste propriétaire de l'interface; simulation/Zustand restent propriétaires des règles métier et sauvegardes.
- PlayCanvas possède uniquement le canvas, la scène de rendu et les ressources GPU.
- WebGPU est essayé avant WebGL2; afficher l'API réellement créée.
- DynamicSkyEffect est requis pour la preview : ciel atmosphérique, direction/couleur du soleil, environnement IBL, haze. Pas de fallback silencieux qui annoncerait un ciel complet absent.
- CameraFrame utilise AGX, TAA, SSAO conditionnel, bloom mesuré, vignette discrète.
- Ombres solaires conservées dans les trois profils : Low 1 cascade/1024, Balanced 2/2048, High 4/2048. PNJ/lanternes ne doivent pas tous caster sur toute la région.
- PBR custom utilise albedo sRGB + normal + roughness data; PlayCanvas `glossMap` avec `glossInvert=true` interprète la texture roughness comme rugosité.
- Manifeste du prototype : 36 cartes PBR + 4 GLB (cottage existant + chêne, parcelle chanvre, charrette de présentation générés pour le test).
- La scène de migration est un laboratoire graphique, pas encore le monde complet avec colliders, IA et navigation.

## Systèmes gameplay à préserver

Deux zones jouables (Serre 7 et Basse-Rive/zone verte); React HUD; sauvegardes; économie; ménages/marchés; bâtiments/ateliers; commandes/recettes; emploi et horaires PNJ; routes, A* piéton, transport/convois; filières partiellement présentes (fibres, textile, papier, matériaux, graines/huiles). Ledger physique et traçabilité restent partiels. Ne jamais fabriquer une production/transaction depuis l'animation.

## Observations runtime historiques

- Preview.10, Firefox 162 / Windows / GTX 980 ANGLE, viewport 1356x727 : capture 32 s, 49.90 FPS moyen, médiane 19 ms, p95 21 ms, 40 PNJ, DPR observé 1.3 malgré tier low. La scène/route diffère de la capture preview.8; ne pas en déduire un gain comparatif direct.
- Création WebGL refusée au premier montage puis deuxième session réussie : problème de contexte distinct des performances.
- Géométries Three observées augmenter à l'arrivée des 40 PNJ; preview.12 mutualise les géométries PNJ dans le renderer historique.
- Aucun benchmark PlayCanvas en navigateur n'a été exécuté. La prévisualisation affiche draw calls, CPU render, GPU frame time quand disponible, VRAM estimée, DPR réel/cible et frame p95.

## État des preuves

- Le validateur PlayCanvas ciblé passe 42/42 assertions statiques : fallback WebGPU/WebGL2, découpage de bundles, DPR après AppBase.init, `frameend`, batching spatial, télémétrie et récupération device. Il ne prouve pas le comportement GPU.
- Build TypeScript/Vite, Vitest complet, Netlify et runtime navigateur preview.14 non validés à ce stade. `npm test` échoue car `vitest` est absent; `npm run build` s’arrête car `zustand` et les autres dépendances ne sont pas installées.
- Dépendances locales non installées; les essais d'installation npm précédents ont expiré / échoué EAI_AGAIN. Aucun `package-lock.json` validé, donc rendre les dépendances reproductibles reste un ticket.

## Reprise minimale

1. `git status --short` et `npm run context`.
2. Lire `NEXT_TASK.md`.
3. Pour le moteur : `skills/playcanvas-engine-migration/SKILL.md`, plus `asset-pipeline` ou `world-rendering-and-performance` selon la tâche.
4. Lancer `node tools/verify-playcanvas-migration.mjs`, skills et liens docs.
5. Ne pas remplacer le renderer historique tant que tests, assets, physique, UI, navigation, sauvegardes et mêmes parcours benchmark ne passent pas.
