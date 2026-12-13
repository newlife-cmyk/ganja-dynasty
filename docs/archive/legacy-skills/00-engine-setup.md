# SKILL 00 — Setup moteur web 3D

## Stack
Vite, TypeScript, React 19, Three.js r186+, React Three Fiber 9+, Drei, Rapier, Zustand et Vitest. Prévoir WebGPU avec fallback WebGL2 après validation réelle de compatibilité.

## Architecture
`core/` simulation et état sérialisable; `systems/` règles métier; `entities/` acteurs; `world/` zones; `data/` contenus; `ui/` interface HTML; `tests/` tests. Aucun fichier de système au-delà de 300 lignes.

## Règles
Pas d'allocation répétée dans `useFrame`; refs et objets temporaires mémorisés; un AnimationMixer par acteur; libérer les ressources à leur démontage; ne pas piloter le 60 FPS par l'état React.

## Acceptation
`npm run build` et `npm test` passent; démarrage Vite documenté; fallback graphique testé avant d'être déclaré opérationnel.
