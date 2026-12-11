# Ganja Dynasty 0.12.3-preview.19 — Physical Household Pantry

## Ajouts

- Cinq garde-manger 3D visibles, un par foyer Basse-Rive, ancrés aux cottages réels. La position physique du conteneur est le meuble ; le point d’interaction/transport reste au seuil.
- Visuels de denrées projetés depuis les `ItemEntity` du `ContainerEntity`, avec IDs réels conservés dans `userData`.
- Collider fixe pour le meuble et affordance d'inspection à la porte.
- Interaction `E` ouvre un panneau HUD qui expose les habitants, les besoins et les lots réellement stockés.
- Contrôle store de l'identité du conteneur, du type `shelf` et de la portée ; ouverture/fermeture en lecture seule.
- Nouveau skill `physical-household-pantries-and-meal-service`; 32 skills canoniques.

## Compatibilité

- `SAVE_VERSION=14` conservée.
- `physicalWorld.schemaVersion=1` conservé.
- Aucun item, stock ou champ persistant créé par le meuble ou l'interface.
- Renderer production inchangé : Three.js / React Three Fiber / Rapier.

## Limites

- Les trajets visuels des résidents vers les repas/table et l'animation de consommation ne sont pas implémentés.
- Le service des foyers demeure coopératif, pas encore un achat autonome payé par portefeuille.
- Le composteur physique reste à raccorder.
- Build Vite complet, Vitest, Netlify et navigateur non validés, faute de dépendances front dans l'environnement.
