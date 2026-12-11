# ADR 0001 — Conserver le stack navigateur actuel

- **Statut :** accepté
- **Date :** 2026-12-11

## Décision
Continuer avec React 19, TypeScript, Vite, Three.js, React Three Fiber/Drei, Rapier et Zustand. Ne pas migrer vers Babylon, PlayCanvas ou un autre moteur durant les prochaines tranches.

## Motifs
Le projet a déjà joueur, UI, monde R3F, physique Rapier, économie, emplois, ateliers, navigation, diagnostics, sauvegarde et tests bâtis sur ce stack. Changer de renderer déclencherait une réécriture sans répondre directement aux manques d'autonomie, de simulation et de pipeline de contenu.

## Conséquences
Optimiser instancing/batching, cycle de vie assets, simulation hors écran et navigation dans l'architecture existante. Réexaminer seulement si un benchmark reproduisible montre que le stack ne peut pas satisfaire le budget navigateur.
