# Ganja Dynasty v0.12.3-preview.39 — quarantaine qualité du combustible de chanvre

## Ajouts

- Ajout d'un contrôle qualité des poussières de décortication destinées au four à chaux.
- Classification des profils absents/invalides, combustible d'un autre type, humidité excessive, contamination excessive, matière sèche insuffisante et PCI trop faible.
- Ajout d'un buffer de quarantaine physique vide, fini et accessible par le réseau de navigation de Basse-Rive.
- Acheminement des lots non conformes par les demandes de transport A* existantes, avec réservation de capacité et conservation de l'identité/provenance de l'ItemEntity.
- Enregistrements persistants, événements métier idempotents et indicateurs HUD pour l'état des lots.
- Projection 3D du bac de quarantaine et de ses objets physiques.
- Ajout de `npm run check:physical-lime-fuel-quarantine` dans `check:all` et `check:lime-preview39`.
- Reconstruction ciblée mise à jour pour vérifier version, simulation, HUD, rendu et test de quarantaine.

## Validation

- Quarantaine : 95 assertions, y compris migration preview.38 idempotente, phases en-transit/bloquée et raison de blocage bornée.
- Carrière/four : 117 ; champ→combustible : 44 ; champ→liant complet : 81.
- Filière chanvre : 252 ; construction : 27 + 30 + 24.
- Skills : 39 canoniques, pack source 60/60 et reçu de lecture complet.
- TypeScript strict, contrat de version 5/5, reconstruction ciblée, PlayCanvas 42/42, assets et documentation validés.
- Les tests Vitest complets, le build Vite et le navigateur/WebGL ne sont pas revendiqués en raison des dépendances applicatives absentes.

## Compatibilité

- Migration additive et idempotente.
- `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` inchangés.
- Le buffer de quarantaine et les enregistrements initiaux sont vides sur un monde neuf ; aucun stock n'est ajouté aux anciennes sauvegardes.

## Hors périmètre

Le séchage/réparation des lots, leur rejet définitif ou leur compostage, ainsi que la généralisation aux autres villages restent à développer. Les seuils de qualité sont des paramètres de gameplay et ne constituent pas des normes industrielles.
