---
name: engine-runtime-device-and-renderer-parity
description: "À utiliser pour le cycle de vie du moteur, la création de device WebGPU/WebGL, la physique, les ressources GPU, le démarrage, la restauration de contexte, les fallbacks, l'intégration React et les tests de parité Three/PlayCanvas."
metadata:
  project: ganja-dynasty
  skill_version: "1.0"
---

# Engine Runtime, Device Lifecycle and Renderer Parity

## Mission

Garantir que le moteur 3D fonctionne dans un vrai navigateur, démarre proprement, gère ses ressources et se comporte comme le renderer de référence. Le nom du moteur ou la présence d'une dépendance ne prouve pas l'exécution effective.

## Sources obligatoires

- AGENTS.md, MEMORY.md, NEXT_TASK.md
- docs/adr/0004-playcanvas-renderer-migration.md
- docs/quality/acceptance-matrix.md
- docs/research/browser-engine-rendering-decision-2026-12.md
- playcanvas-engine-migration/SKILL.md
- world-rendering-and-performance/SKILL.md
- [Device lifecycle matrix](references/device-failure-matrix.md)
- [Parity acceptance checklist](references/parity-checklist.md)

## Ownership and architecture

- React owns UI lifecycle and overlays; engine runtime owns canvas/device/scene lifecycle only.
- Simulation/Zustand/TypeScript owns gameplay state, commands, jobs, item identity, navigation, economy and saves.
- Renderer snapshots are read-only. Engine callbacks never create/destroy gameplay truth.
- Exactly one runtime instance owns a canvas at a time. Initialization, cancellation and teardown are idempotent.
- GPU resources have explicit owners. Shared assets use reference-safe ownership; scene unload cannot dispose resources still used elsewhere.
- Collision geometry, access points, wheel pivots and interaction volumes are independent of render meshes and LOD.
- Preserve the fallback renderer and rollback route until ADR 0004 gates are complete.

## Lifecycle state machine

Use explicit states such as:
uninitialized → initializing → assets-loading → device-ready → scene-ready → running → stopping → stopped.
Failure branches remain observable and recoverable; add failed, device-lost and recovering states where useful. Never expose ready until:
1. graphics device and actual backend are known;
2. required physics systems/backend are initialized;
3. required assets are loaded/decoded/uploaded;
4. required shaders/materials are warmed;
5. valid render frames have completed;
6. the world snapshot is bound without mutating authoritative state.

Distinguish network/download, CPU decode, GPU upload, shader compilation/warm-up and first stable frame.

## Device and backend policy

- Attempt WebGPU only after explicit feature/device checks; report the backend actually created.
- Fall back to WebGL2 when WebGPU is unavailable or creation fails.
- WebGPU failure followed by successful WebGL2 is a successful fallback, not a WebGPU pass.
- If neither backend initializes, fail closed with actionable recovery; never show a fake ready screen.
- Validate WebGL extensions/limits and WebGPU feature/limit requirements before selecting quality tiers.
- Physics components without a live physics world are a hard failure, not valid simulation.

## Frame loop and simulation boundary

- Simulation ticks, NPC schedules, economic production and A* remain independent of framerate.
- Render interpolation may smooth authoritative positions but never writes world positions, routes, reservations, inventories or production.
- Keep path planning/world jobs out of render callbacks.
- Define a single clock contract for fixed physics timestep, interpolation and player input.
- Avoid a useFrame loop per NPC; use centralized animation/update registries.

## GPU resources and resilience

For textures, buffers, meshes, render targets, pipelines, shaders and environment maps:
- define owner and release condition;
- dispose exactly once;
- protect cross-scene shared resources;
- handle asset failure/cancellation;
- track memory estimates/high-water marks;
- test repeated mount/unmount and zone load/unload for leaks.

Test context/device loss and restoration, tab visibility, resize/DPR, memory pressure and fallback. Recovery reconstructs renderer-only state from snapshots and save; it never reseeds consumed/lost items.

## Renderer parity

Parity is functional and visual, not just screenshot resemblance. Use the checklist and ADR 0004. Test player, camera, collision, NPCs, jobs, navigation, buildings/doors/terrain, items/containers/picking/command gateway, vehicles/cargo, UI/audio/transitions/save-load/device recovery.

Benchmark identical world seed/save, content, camera, route, viewport, DPR, quality, duration, browser and GPU. Record actual backend. Report FPS plus p50/p95 frame, draw calls, triangles, resources, memory estimates, startup phases and CPU/GPU timing where available.

A SwiftShader CI pass does not prove hardware GPU, WebGPU hardware, Firefox, hosted deployment or full parity. No default renderer switch or dependency removal until ADR 0004 is fully accepted.

## Validation

Revalidate scripts in package.json, then run as relevant:
- npm run check:playcanvas-preview
- npm run check:playcanvas-world-snapshot
- npm run check:playcanvas-world-layout
- npm run check:playcanvas-player-movement
- npm test
- npx tsc -b --pretty false
- npm run build:netlify
- browser runtime and hardware tests when available

## References

- [PlayCanvas Engine Migration](../playcanvas-engine-migration/SKILL.md)
- [World Rendering and Performance](../world-rendering-and-performance/SKILL.md)
- [ADR 0004](../../docs/adr/0004-playcanvas-renderer-migration.md)
