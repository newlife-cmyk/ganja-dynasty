# Ganja Dynasty v0.12.3-preview.36 — combustible chanvre qualifié et eau de chaux ravitaillée par PNJ

## Points principaux

- Les poussières physiques du décorticateur reçoivent désormais un profil de combustible persistant : type de biomasse, matière sèche, humidité, contamination et pouvoir calorifique inférieur (PCI).
- Le moteur vérifie la cohérence entre matière sèche, humidité et masse unitaire de l'ItemEntity. Un objet poussière sans profil n'est pas assimilé à du combustible admissible.
- Le four à chaux exige quatre lots conformes : au moins 24 g de matière sèche par unité, au plus 15 % d'humidité, au plus 5 000 ppm de contamination et au moins 12 MJ/kg de PCI.
- Le planificateur de ravitaillement sélectionne les vrais ItemEntity de poussière dans la sortie du décorticateur. Les coursiers A* les transportent vers l'entrée du four en conservant leurs identifiants.
- Un worker résident prend un seau physique au râtelier, prélève l'eau du puits dans un ItemEntity, livre ce lot au réservoir chanvre-chaux et retourne le même seau. Les phases, routes et IDs sont persistés.
- Les puisages partagent les réserves minimales : 500 ml pour le compost et 1 500 ml pour le ravitaillement du yard calcaire. Le slaker garde 500 ml du réservoir chanvre-chaux pour le mélangeur des blocs.
- Le panneau HUD carrière affiche les ordres de puisage, l'eau stockée, la réserve naturelle et les lots de combustible conformes disponibles au décorticateur et au four.
- Préservation de `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1`; aucun stock de combustible ou d'eau de procédé n'est créé par la migration.

## Validation ciblée

- Filière carrière/four : 109 assertions.
- Filière tiges depuis le champ : 252 assertions (dont profil énergétique et provenance des poussières issues de la récolte).
- Travailleurs compost : 37; eau/compost : 22; production de compost : 33; maturation/quarantaine compost : 26.
- Noyau monde physique : 50; commandes physiques : 143; scheduler de transport : 11; ravitaillement atelier : 27.
- Chanvre-chaux : 27; agriculture : 47; magasin agricole : 41; graines : 33; papeterie : 19; marché chanvrier : 39.
- Achats autonomes des foyers : 39; biens foyers : 55; store biens : 21; store repas : 37; pose/animation repas PNJ : 105.
- TypeScript strict simulation : PASS; contrat de version : 5/5; reconstruction/transpilation : 2 173 assertions et 181 fichiers TS/TSX.
- PlayCanvas migration : 42/42; intégrité rendu : 43; qualité graphique : 22; adaptation : 28; budget animation : 13; 34 skills valides; 252 liens Markdown; assets GLB/PBR validés.

## Limites connues

- La vraie chaîne agricole vérifie séparément la poussière issue du champ et son profil. Le test industriel exerce auto-supply, transfert A* et cuisson avec des lots profilés de fixture. Il n'existe pas encore de scénario monolithique complet champ → récolte → décortication → transport → four, sans fixtures.
- Les lots de combustible hors seuil sont refusés par la recette, mais une filière de quarantaine/réparation/rebut de ces lots reste à développer.
- Le tampon minimal et la reprise des batches du four après panne ou interruption demandent encore des contrats spécifiques.
- Le scénario long `verify-physical-household-food.mjs` a dépassé la fenêtre d'exécution dans cette passe. Les tests autonomes liés aux repas (store 37 et pose PNJ 105) ont été exécutés séparément.
- Vitest global, build Vite/Netlify et navigateur/WebGL ne sont pas validés : l'environnement source ne possède pas `node_modules` ni un lockfile reproductible. La transpilation TS/TSX et les validations headless ne constituent pas un build navigateur.

## Compatibilité

- Branche : `feature/playcanvas-engine-migration-preview14`.
- Parent : preview.35 (`fef53aa1490ec05c1eeb88f57d5f7bafa42e763f`).
- Le schéma physique reste `1`; la migration est additive et ne recrée pas un seau de yard perdu grâce au marqueur `waterVesselSeeded`.
