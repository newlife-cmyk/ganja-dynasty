# SKILL 14 — QA, tests et non-régression

## Règle de livraison
Une tranche ne peut être marquée « terminée » que si son code, ses tests et sa preuve de fonctionnement sont disponibles. Distinguer syntaxe, typecheck, tests unitaires, build et runtime navigateur.

## Tests unitaires
- Mouvement : axes physiques, caméra relative, diagonale et angles.
- Entrées : front montant, release, perte de focus, deadzone manette.
- Inventaire : ajout/retrait tout ou rien et limites.
- Économie : recettes sans création de ressources, transactions atomiques et idempotentes.
- Sauvegarde : fixtures historiques, migration, corruption, backup, rollback.
- Échelle : bounding boxes, points de contact et collider.

## Tests d'intégration / manuels
- Parcours : réveil → déplacement → interaction → quête → récolte/craft → commerce → sauvegarde → rechargement.
- Scènes : sol, murs, marches, caméra, ouvertures et portes aux bonnes dimensions.
- Compatibilité : Chrome/Firefox desktop et navigateur mobile.
- Mesurer draw calls, triangles, géométries, textures, FPS et CPU du contrôleur.

## Rapport
Noter date, version navigateur, appareil, commandes exécutées, résultat, anomalies et limites. Ne jamais présenter un parse syntaxique comme un build, ni des tests écrits comme des tests exécutés.
