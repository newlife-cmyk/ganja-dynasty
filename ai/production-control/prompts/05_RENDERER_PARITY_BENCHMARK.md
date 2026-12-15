# Benchmark et parité renderer

Comparer Three/R3F et PlayCanvas sur des builds commités et des scènes équivalentes.

Fixer même seed/save, assets, résolution, viewport, DPR, caméra, itinéraire, durée, qualité et état de simulation. Identifier backend GPU réel (WebGPU/WebGL2/SwiftShader), navigateur et matériel.

Mesurer : démarrage (download/decode/GPU upload/shader warm-up), FPS, p50/p95 frame, CPU/GPU frame time disponible, draw calls, triangles, textures, mémoire/VRAM estimée, allocations, pertes/restaurations device.

Tester gameplay : Bud, caméra, collisions, PNJ/routines/animations, navigation A*, portes, items, inventaires, commandes, véhicules, UI, zones, save/load. La parité n'est PAS une simple similarité visuelle.

Aucun renderer ne devient défaut tant que toutes les gates ADR 0004 ne sont pas PASS et reproductibles. Publier les captures et le tableau de limites.
