# Ganja Dynasty v0.12.3-preview.41 — résilience des machines industrielles

## Nouveautés

- Usure déterministe du concasseur, du four à chaux, du slaker et du broyeur lorsque de vrais work orders tournent.
- Statuts `ready`, `degraded`, `failed`, `maintenance`; incident persistant et pause automatique des commandes en panne.
- Conservation des réservations d'intrants, d'outils et de capacité de sortie pendant la panne.
- Première maintenance PNJ complète sur le concasseur : Mireille apporte une pièce physique en ferraille depuis le monde, prend la clé mécanique du râtelier, transporte/réserve les deux objets, répare la machine, consomme la pièce et restitue la clé usée.
- Reprise du work order original après retour de la clé ; exact même IDs de réservations et même ItemEntity d'intrant, durée prolongée du seul temps d'arrêt.
- Save/load pendant pause et réparation, idempotence au tick, événements incident/pause/maintenance/reprise/recette sans doublon.
- HUD et projections 3D affichent condition, panne, incident et progression du mécanicien.

## Vérification

`npm run check:physical-lime-machine-maintenance` — 74 assertions.

Non-régressions ciblées : quarantaine 95 ; reconditionnement combustible 60 ; carrière/four 117 ; champ→combustible 44 ; champ→liant 81 ; filière chanvre 252 ; construction/mur/maçons 27/30/24 ; compost/ouvriers/eau 33/37/22 ; agriculture/store 47/41 ; core/commands 50/143 ; scheduler/supply 11/27 ; foyers repas/store 142/37 ; pose repas 105 ; achats 39 ; biens/store 55/21.

TypeScript strict simulation, version 5/5, reconstruction 2 205 assertions et 182 fichiers TS/TSX sans erreur de syntaxe. Skills 39 canoniques + pack source 60/60, profil actif 18 skills/22 modules. Documentation 475 liens / 400 fichiers, PlayCanvas 42/42, intégrité du rendu 43, qualité 22, adaptation 28, animations 13 et validation structurelle des assets PASS.

## Compatibilité et limites

`SAVE_VERSION=14`, `physicalWorld.schemaVersion=1` préservés. Le cycle de réparation complet est prouvé sur le concasseur ; les autres machines possèdent le modèle d'usure et les statuts, mais nécessitent encore des pièces et procédures dédiées. `npm test` échoue avec `vitest: not found`. `npm run build` s'arrête à `tsc -b` faute de Zustand, React, React Three Fiber/Drei, Three.js, Vite et plugin React ; aucun bundling Vite, Netlify ni navigateur/WebGL n'est certifié.
