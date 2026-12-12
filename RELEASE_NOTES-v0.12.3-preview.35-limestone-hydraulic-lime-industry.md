# Ganja Dynasty v0.12.3-preview.35 — Carrière et liant hydraulique local

## Nouveautés

- Carrière de calcaire Basse-Rive avec gisement fini de 24 kg et lots physiques de 500 g.
- Travailleur mineur autonome : emprunt d'une vraie pioche, déplacement A*, extraction sur ticks logiques, usure et retour de l'outil.
- Quatre ateliers physiques : concassage/calibrage, four à chaux hydraulique, extinction contrôlée et broyage/finition.
- Combustible issu des poussières réelles de décortication du chanvre ; les rejets et le CO₂ de calcination sont déclarés dans le bilan de procédé.
- Eau réelle du réservoir chanvre-chaux, avec réserve de 500 ml protégée pour le mélangeur de blocs.
- Production du même ID de liant hydraulique grade A qu'attend déjà le mélangeur chanvre-chaux, puis livraison A* du même ItemEntity vers la palette existante.
- HUD de la carrière/four, réserves, stocks, job de mineur et CO₂ de procédé ; modèles/obstacles intégrés à Basse-Rive.
- Correction du dépassement de longueur des IDs d'événement de livraison : tokens de commandes 64 bits stables et causes de blocage texte bornées.

## Contrats préservés

- `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1`.
- Migration additive/idempotente ; les nouveaux buffers, la réserve d'eau et la palette de liant sont vides sur les sauvegardes existantes. Pas de création gratuite de calcaire, poussière combustible, eau ou liant.
- Les ItemEntity physiques ne sont pas dupliqués dans le `MaterialLedger` historique.

## Validation

Carrière/four 89 ; construction 27 ; mur 30 ; bâtisseurs 24 ; chaîne chanvre 251 ; agriculture store 41 ; monde physique 50 ; commandes 143 ; scheduler 11 ; ravitaillement 27 ; achats foyers 39 ; marché chanvrier 39 ; papeterie 19 ; compost eau 22 ; compost autonome 36 ; TypeScript strict simulation PASS ; PlayCanvas 42/42 ; 34 skills et 250 liens Markdown.

## Limites connues

Vitest complet, build Vite, Netlify et navigateur/WebGL ne sont pas validés : les dépendances applicatives ne sont pas installées dans l'environnement de travail. Les valeurs de recette et de four sont des paramètres gameplay, non des recommandations industrielles ni des certifications. Le modèle CO₂ est un enregistrement du procédé, pas une simulation environnementale complète.
