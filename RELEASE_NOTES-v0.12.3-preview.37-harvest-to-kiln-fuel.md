# Ganja Dynasty v0.12.3-preview.37 — récolte réelle jusqu'au combustible du four

## Nouveautés

- Intégration sans lot de combustible fixture entre des cultures de chanvre réelles, leur récolte, la transformation en poussières de décortication et leur livraison A* à l'entrée du four.
- Propriété communautaire explicite des tiges récoltées (`community:basse-rive-hemp-farm`).
- Autorisations de transfert sensibles à la destination : sac personnel du résident puis entrée de rouissage; les contournements et accès au sac d'un autre résident sont rejetés. BUD conserve sa collecte de récolte dans son sac canonique.
- Transfert contrôlé de pierre de carrière depuis le sac du résident vers le concasseur.
- Pack de 60 skills importé, fusion thématique en 39 skills canoniques, sept profils de tâche et sélection multi-domaines avec contrôle de lecture.
- `check:physical-lime-field-fuel-integration` ajouté à `check:all`.

## Compatibilité

- `SAVE_VERSION=14` conservé.
- `physicalWorld.schemaVersion=1` conservé.
- Propriété et permissions compatibles avec les anciennes clés de propriétaire de la cour à chaux.

## Tests ciblés

- Champ → quatre poussières énergétiques livrées au four, sans fixture combustible : 44 assertions.
- Industrie de chaux : 117 assertions.
- Chaîne tiges/chanvre : 252 assertions.
- Skills : 39 canoniques, 60 modules source fusionnés; profil actif contrôlé.
- Reconstruction : 2 180 assertions et 181 fichiers TypeScript/TSX transpilés.
- Agriculture-store : 41; nourriture physique : 142; store repas : 37.
- TypeScript strict simulation, contrat version 5/5, documentation 475 liens / 390 fichiers, rendu, PlayCanvas et assets contrôlés.

## Limites connues

Le scénario de champ→four isole volontairement la partie minérale. La combinaison dans un unique parcours réel de la culture, l'extraction du calcaire, l'eau, la cuisson et le liant fini reste à faire. Vitest complet, production Vite/Netlify et navigateur/WebGL ne sont pas certifiés dans cet environnement sans dépendances installées.
