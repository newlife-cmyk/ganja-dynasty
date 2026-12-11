# GANJA DYNASTY — v0.12.3-preview.1

## Journal moteur F8

- Capture locale des erreurs JavaScript, rejets de promesses, `console.error` et `console.warn`.
- Suivi des échecs/latences d'assets, tâches longues, transitions de zones et perte/restauration WebGL.
- Export JSON manuel depuis le jeu ; buffer local borné à 350 événements, masquage des secrets usuels et aucun envoi réseau automatique.

## Grange et transition

- La variante de bâtiment agricole utilise désormais une grange dédiée en PBR bois/chaume/pierre, avec un modèle de secours procédural.
- Les murs et l'ouverture de porte restent alignés sur le contrat de colliders existant.
- Les matériaux PBR sont partagés pour éviter de cloner les textures pour chaque bâtiment.
- La physique est remontée par zone ; la demande, le démarrage et la fin d'une transition sont enregistrés.

## Chargement et distribution

- Préchargement immédiat du code nécessaire à Serre 7.
- Basse-Rive et ses assets sont réchauffés après le démarrage, en arrière-plan.
- Code-splitting des dépendances React, Three, R3F/Drei, Rapier et Zustand.
- Sourcemaps désactivées en production.

## Compatibilité

- `SAVE_VERSION = 14`, sans migration.
- Aucun changement aux règles économiques ou à la simulation de population.

## Statut

Preview. Les validateurs autonomes sont passés. Le build Netlify de cette version, Vitest et la reproduction navigateur/WebGL restent à effectuer. Le dernier build Netlify confirmé est la preview.4 précédente.
