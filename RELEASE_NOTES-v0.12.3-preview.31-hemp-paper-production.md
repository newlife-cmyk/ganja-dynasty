# Ganja Dynasty v0.12.3-preview.31 — papeterie physique à base de tow de chanvre

## Nouveautés

- Une cardeuse transforme séparément l'étoupe de teillage et l'étoupe de peignage (tow grade C) en tow court cardé et fines de cardage. La fibre bast longue grade A/B n'est pas acceptée par la filière papier.
- Une cuve prépare une pâte humide depuis 10 g de matière sèche et 150 ml d'eau réellement puisée. Le profil conserve matière sèche, eau ajoutée, humidité, contamination et origine tow grade C.
- Un réservoir communautaire de 12 L démarre vide et n'accepte que l'eau de procédé. BUD doit y déposer le même `ItemEntity` prélevé au puits ; le dispatcher le transporte ensuite vers la cuve.
- Une formeuse/presse/séchoir produit trois feuilles A4 séparées et une chute de bord par lot. Le profil papier stocke dimensions, grammage, matière sèche et humidité ; l'eau égouttée/séchée est déclarée comme perte.
- Le filtre de qualité partagé s'applique à la sélection de recette, à l'auto-supply et au dépôt manuel. Le marché des biens ajoute les prix pour tow, fines, pâte, feuilles et chutes, sans créer de stock.

## Données de gameplay

Les recettes utilisent les masses 23 g → 10 g + 13 g (étoupe de teillage) et 12 g → 10 g + 2 g (étoupe de peignage). Un lot de pâte contient 10 g de matière végétale sèche et 150 ml d'eau (160 g au total). Le formage rend trois feuilles A4 de 3 g secs et une chute de 1 g sec, avec 4 % d'humidité finale. La perte massique de 149,583333 g par lot correspond à l'égouttage et au séchage. Les nombres sont des paramètres du jeu, pas des spécifications commerciales certifiées.

## Validation

- Chaîne physique complète : 232 assertions ; papeterie contractuelle : 19 ; marché des biens : 55 ; intégration boutique : 21.
- TypeScript strict simulation ; version 5/5 ; préchargement 43 ; skills 34 ; documentation 248 liens/169 fichiers ; validation GLB/PBR : passés.
- Régressions ciblées passées : achats autonomes 39 ; repas 142 + store 37 + pose 105 ; agriculture 47 + store 41 ; graines 33 ; marché chanvrier 39 ; compost 33 + 26 + eau 22 + workers 36 ; noyau physique 50 ; commandes 142 ; scheduler 11 ; ravitaillement atelier 27 ; coursiers 62 + store 24 ; déplacements résidents 754 ; intégrité rendu 43 ; qualité graphique 22 ; adaptation 28 ; animation 13 ; PlayCanvas 42/42 ; diagnostics 76.
- `npm test` non exécutable : `vitest` absent. `npm run build` non validé : dépendances applicatives absentes (`zustand`, React, Three.js, Vite, plugin React et paquets R3F/Drei). Aucun test navigateur/WebGL ou Netlify n'est revendiqué.

## Limites connues

Feutre non tissé, recyclage des chutes, pâte recyclée, additifs, blanchiment, couchage, impression, finition, panneaux/chanvre-chaux et consommateurs de fines de cardage restent à développer. Les IDs papier physiques restent séparés des stocks ledger historiques.

Sauvegardes inchangées : `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1`.
