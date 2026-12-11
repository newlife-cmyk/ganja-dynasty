# ADR 0001 — Conserver initialement le stack navigateur historique

- **Statut :** supersédé par [ADR 0004 — Migration du runtime 3D vers PlayCanvas](0004-playcanvas-renderer-migration.md)
- **Date :** 2026-12-11

## Décision historique
Continuer provisoirement avec React 19, TypeScript, Vite, Three.js, React Three Fiber/Drei, Rapier et Zustand, le temps de consolider les systèmes de jeu existants.

## Motifs historiques
Le projet possédait déjà joueur, UI, monde R3F, physique Rapier, économie, emplois, ateliers, navigation, diagnostics, sauvegarde et tests bâtis sur ce stack. Changer de renderer sans benchmark aurait déclenché une réécriture non justifiée.

## État
Cette décision n'est plus l'orientation cible. Elle reste l'historique expliquant pourquoi la simulation et les outils de jeu ont été développés indépendamment du nouveau moteur graphique.
