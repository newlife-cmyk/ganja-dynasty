# Build report — Ganja Dynasty v0.12.3-preview.42

**Scope:** extension de la maintenance industrielle à procédures spécialisées du four, du slaker et du broyeur, en conservant la résilience et la réparation du concasseur livrées en preview.41.

## Implémentation

- Magasin physique fini de maintenance, initialisé une seule fois avec six pièces de rechange réelles.
- Pièces dédiées par équipement : réfractaire et joint de porte ; joint hydraulique et pale d'agitateur ; axe et courroie de transmission.
- Outils dédiés, compétence minimale, consignation et kit EPI réutilisable avec délais tick-based.
- Dispatcher de livraison par A*, réservations indépendantes, panier physique du mécanicien, consommation atomique et restitution de l'outil/kit.
- HUD et projections 3D du magasin, du stock et des phases d'intervention.
- Persistance additive ; aucune augmentation de `SAVE_VERSION` ni du sous-schéma `physicalWorld`.

## Validation rapportée

- `tools/verify-physical-lime-machine-maintenance.mjs`: 74 assertions.
- `tools/verify-physical-industrial-maintenance-procedures.mjs`: 190 assertions.
- Contrat de version : 5/5.
- Reconstruction ciblée : 2 210 assertions ; 182 fichiers TS/TSX contrôlés.
- TypeScript strict simulation : PASS.
- Les tests Vitest complets, le build Vite/Netlify et l'exécution navigateur/WebGL ne sont pas certifiés dans l'environnement faute de dépendances installées/runtime disponible.

## Note de version

La version de l'application est `0.12.3-preview.42`. `SAVE_VERSION=14` est le numéro de schéma de sauvegarde, pas le numéro de release. Les anciens fichiers `RELEASE_NOTES-v0.12.3-preview.14.md` et les rapports de laboratoire renderer preview.14 sont des archives historiques, non la version courante.
