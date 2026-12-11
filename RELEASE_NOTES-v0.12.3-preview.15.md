# Ganja Dynasty 0.12.3-preview.15 — Industrial physical co-products

## Inclus

- Le registre physique atelier conserve `fibre` et `poussiere_chanvre` comme lots distincts à la sortie du teillage. La `chenevotte` reste agrégée jusqu’à la migration du compostage, qui la consomme encore directement.
- La poussière est transportée entre villages comme fret physique alloué puis réservée par la papeterie depuis le dépôt réel. La papeterie combine cette poussière physique avec la chènevotte agrégée.
- Les sorties `fil` et `toile` restent dans le chemin physique déjà existant.
- Les tests couvrent la présence du fret mixte, la quantité de poussière en transit, la livraison, la réservation d'intrants physiques par la papeterie, la persistance JSON et l'idempotence de livraison.
- Mémoire et prochaine tâche mises à jour; branche Git et historique existants préservés.

## Compatibilité et limites

- `SAVE_VERSION=14` inchangée; aucun changement de schéma de sauvegarde.
- Les sorties papier, corde, vêtements, huile et matériaux restent agrégées jusqu'à migration coordonnée de leurs consommateurs, marchés, exporteurs et contrats.
- L'export physique externe reste limité à la toile de Basse-Rive. Le commerce global multi-produits/contrats/destinations n'est pas encore implémenté.
- PlayCanvas `2.24.4` demeure un laboratoire opt-in; Three/R3F demeure le renderer par défaut.

## Validation effectuée

- Filière textile/fret/coproducts : 39 assertions; stock/réservation atelier : 47 + 52 + 12 assertions.
- Résilience économique : 120 jours, 13 320 repas, zéro pénurie; incidents de production : 69 assertions.
- Exports régionaux : 56 assertions; commerce villageois : 13 assertions.
- Workforce/emploi : 78 + 110 assertions; 40 trajets habitants vérifiés (754 assertions).
- Routes et géométrie : 296 + 900 assertions; A* piéton : 29 assertions; bâtiments/charrettes/UI : 12 contrôles.
- Réparation statique : 15 861 assertions; 155 fichiers TS/TSX parsés.
- PlayCanvas : 42/42 contrôles; préchargement, rendu, diagnostics et qualité graphique passés.
- Forêt/habillage : 769 arbres et 4 246 éléments de sol/décor validés.
- Skills : 17; liens Markdown : 73 liens locaux, 0 cassé; assets GLB/PBR validés.
- `npm run check:simulation-types` et `git diff --check`: réussis.

## Non exécuté

Aucun `node_modules` ni lockfile n'était présent dans le dépôt fourni. `npm test` et `npm run build` ont été tentés mais bloqués par les dépendances absentes (`vitest`, `zustand`, React, Three et Vite). La génération de lockfile a expiré; le build Netlify et le runtime navigateur n'ont pas été exécutés. Aucun gain de FPS ni parité graphique avec Bellwright/Medieval Dynasty n'est revendiqué.
