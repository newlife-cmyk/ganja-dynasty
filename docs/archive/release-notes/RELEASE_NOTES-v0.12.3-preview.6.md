# Release notes — Ganja Dynasty v0.12.3-preview.6

## Routes, bâtiments et navigation piétonne

- L'accotement de gravier visible est maintenant pris en compte par les contrôles d'empiètement des bâtiments.
- Les implantations, parcelles et points de travail qui mordaient dans les accotements ont été repositionnés.
- La bretelle de service de la papeterie contourne désormais l'empreinte du bâtiment.
- Les maisons de Basse-Rive et leurs colliders Rapier utilisent la même orientation.
- Un A* piéton local évite les empreintes de maisons, ateliers, parcelles et colliders fixes; les trajets longue distance restent choisis par le graphe régional.
- Chaque segment des trajets résidentiels est validé; A* ne recalcule que les tronçons obstrués, et tout le trajet est préparé hors render tick.
- Les 12 colliders fixes du quartier de Basse-Rive partagent désormais leurs empreintes avec la navigation. Les rouleaux de chanvre et les points de travail qui empiétaient sur des corridors ont été déplacés.
- Les accès maison/atelier du seuil à la route et le passage de la porte de la taverne sont testés.
- Ajout de validations automatiques pour les routes bloquées par bâtiments, cache de chemins et accès des 40 habitants/itinérants.

## Compatibilité et limites

- `SAVE_VERSION = 14`; aucune migration de sauvegarde nécessaire.
- Aucun nouveau package WASM installé.
- Build complet, Vitest et test navigateur/WebGL restent requis avant de déclarer la preview prête.
