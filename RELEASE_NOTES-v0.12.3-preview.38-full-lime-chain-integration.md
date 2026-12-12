# Ganja Dynasty v0.12.3-preview.38 — chaîne intégrale champ → liant hydraulique local

## Nouveautés

- Ajout d'un test d'intégration monolithique sans matières injectées : monde authored neuf, trois cultures de chanvre, récolte réelle, rouissage/séchage/décortication, quatre lots de poussières profilées acheminés au four, extraction réelle du calcaire, concassage, eau du puits transportée par un résident, cuisson, extinction, broyage et livraison du liant grade A à la palette du mélangeur.
- Le four alloue atomiquement deux lots minéraux et quatre lots de combustible. Un manque d'intrant, un combustible trop humide ou une sortie saturée refuse le démarrage sans débit partiel.
- Sauvegarde/reprise JSON pendant la cuisson et l'extinction ; réservations, IDs, provenance et buffers persistent.
- Le liant fini garde le même `ItemEntity` du broyeur à la palette et satisfait le filtre de la recette existante du mélangeur chanvre-chaux. La planification confirme aussi les chènevottes propres et l'eau réelle disponibles.
- Le profil obligatoire `lime-field-fuel-to-binder` sélectionne 15 skills canoniques et 19 modules source. Le check des 39 skills canoniques et du pack fusionné de 60 modules reste obligatoire dans `check:all`.

## Vérification dédiée

`npm run check:physical-lime-full-chain-integration` — 81 assertions réussies.

`SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` restent inchangés. Contrôles de régression ciblés : chanvre 252, chaux 117, construction 27/30/24, compost 33/26/22/37, agriculture 47/41, graines 33, papier 19, marché chanvrier 39, foyers 55+21 biens, 142+37 repas et 105 poses assises ; noyau/commandes 50/143 et scheduler/ravitaillement 11/27. TypeScript strict, reconstruction 2 183 assertions/181 TSX, skills 39/60, docs 475 liens/392 fichiers, PlayCanvas 42/42 et assets 36 PBR + 4 GLB validés.

Vitest n’a pas démarré (`vitest: not found`). Le build Vite s’arrête à `tsc -b` faute de Zustand, React, Three.js, Vite, plugin React et types ; aucun bundling ou navigateur/WebGL n’est certifié.
