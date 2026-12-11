# Ganja Dynasty v0.12.3-preview.11 — session preloaded & project memory

## Nouveau
- Sas d'entrée avant Canvas : préchargement des deux zones jouables, des 24 textures PBR externes, du cottage GLB et de ses images embarquées, du logo et des polices.
- Compilation des shaders et quatre frames réelles avant de rendre les commandes disponibles.
- Mémoire tampon `MEMORY.md`, tâche de reprise `NEXT_TASK.md` et `npm run context` pour travailler à partir du delta Git.
- 16 Agent Skills canoniques et deux nouveaux skills orientés settlement design / cache de démarrage navigateur.
- Veille et design pour la colonie, la culture du chanvre, les flux de fractions, les lots, la conformité et les bibliothèques Web.
- F3 affiche le DPR réel et sa cible adaptative ; l'outil d'audit accepte les anciennes captures sans `targetPixelRatio`.

## Corrigé / clarifié
- Demande explicite des polices Manrope et DM Mono avant la scène interactive.
- Réconciliation continue du DPR renderer / cible adaptative.
- Archives historiques conservées sous `docs/archive/` mais retirées de la séquence de reprise normale.

## Limites connues
- Le build complet, Vitest complet et le runtime navigateur preview.11 ne sont pas validés dans l'environnement de travail.
- WebGL context intermittent observé sur Firefox/Windows sur preview.10 ; non résolu par le cache.
- Le cache est celui de la session Drei/Three, pas encore un cache PWA hors-ligne.
- Les filières de culture, lots et CBD restent partielles en runtime ; le design cible est documenté, pas implémenté intégralement.
