# Ganja Dynasty v0.12.3-preview.42 — procédures industrielles spécialisées

## Nouveautés

- Four à chaux : remplacement par une vraie brique réfractaire et un joint de porte ; maillet réfractaire, compétence `refractory` 2/5, 3 ticks de consignation/refroidissement, 5 ticks de réparation.
- Slaker : joint d'étanchéité et pale d'agitateur réels ; clé hydraulique, compétence `hydraulic` 2/5, 2 ticks de sécurité, 4 ticks de réparation.
- Broyeur : axe et courroie de transmission réels ; tendeur/clé de courroie, compétence `precision` 2/5, 1 tick de sécurité, 4 ticks de réparation.
- Chaque intervention requiert aussi le kit de consignation/EPI réutilisable. La procédure concasseur preview.41 continue d'employer la ferraille et la clé mécanique.
- Ajoute un magasin physique fini, un transport A* via le dispatcher et des réservations séparées par pièce, outil et kit. Les mêmes ItemEntity sont transportées jusqu'au banc et au mécanicien.
- Consommation atomique de toutes les pièces ; usure/retour de l'outil spécialisé et retour du kit avant résolution de l'incident et retour de la machine à `ready`.
- HUD : stock de pièces, procédure, compétence, consignation, phase et raisons de blocage. Monde : caisse du magasin et étiquette de maintenance sur les machines.
- Migration additive `maintenancePartsSeeded` ; aucune pièce perdue/consommée n'est réapparue au rechargement.

## Vérification exécutée

- `npm run check:physical-industrial-maintenance-procedures` — 190 assertions (four, slaker, broyeur, compétences, sécurité, durées, save/load, retour, inventaire fini).
- `npm run check:physical-lime-machine-maintenance` — 74 assertions (concasseur, work order mis en pause et repris).
- `npm run check:simulation-types` — TypeScript strict simulation PASS.
- `npm run check:version` — 5/5.
- `npm run check:026-rebuild` — 2 210 assertions ; 182 fichiers TS/TSX transpile syntaxiquement.

`npm test` et `npm run build` ne sont pas déclarés passés : Vitest et les dépendances React/Zustand/Three/R3F/Vite ne sont pas installés dans l'environnement. Aucun build Netlify ni rendu navigateur/WebGL certifié.

## Compatibilité

`SAVE_VERSION=14`, `physicalWorld.schemaVersion=1` et les anciens alias scalar de pièces preview.41 conservés. Les champs multi-pièces/procédure/sécurité sont additifs.

## Hors scope restant

Diagnostic des sous-systèmes, nouvelles causes de panne, maintenance préventive, mécaniciens multiples et file de priorité sont encore à développer.
