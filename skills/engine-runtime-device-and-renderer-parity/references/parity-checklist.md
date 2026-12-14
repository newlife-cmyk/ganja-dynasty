# Renderer parity acceptance checklist

## Player
- [ ] keyboard/gamepad inputs and focus
- [ ] acceleration, sprint, jump, gravity and landing
- [ ] camera follow/orbit, obstruction and reset
- [ ] floor, slope, wall, door, building and zone-edge colliders
- [ ] player state synchronized to the same persistent actor ID

## World
- [ ] same region, route, road, building, plot and obstacle data
- [ ] terrain heightfield and ground alignment
- [ ] world partition/chunks and HLOD/LOD
- [ ] vegetation/season/weather state
- [ ] interiors and access points

## NPCs and systemic simulation
- [ ] complete roster and stable NPC IDs
- [ ] homes/workstations from authoritative assignments
- [ ] A* route, schedules, jobs, reservations and interruptions
- [ ] animation state reflects authoritative job/state
- [ ] crowd avoidance and simulation/render LOD do not mutate state

## Items and interaction
- [ ] item/container IDs and locations
- [ ] picking and occlusion
- [ ] command gateway, range and line-of-sight validation
- [ ] UI feedback, inventory and save/reload
- [ ] repeated command/idempotence and no duplicate parent

## Vehicles and physics
- [ ] cart body, wheels, suspension/ground contact
- [ ] cargo IDs and capacity
- [ ] collisions/obstacles and route use
- [ ] fixed timestep and recovery

## UI, audio and persistence
- [ ] HUD, inventory, dialogue, menus and settings
- [ ] input focus when UI overlays scene
- [ ] audio and spatial audio
- [ ] zone transitions
- [ ] unchanged SAVE_VERSION or explicit migration tests
- [ ] device/context loss does not mutate or reseed gameplay truth

## Performance and reliability
- [ ] equivalent scene/save/camera/seed/duration
- [ ] same viewport/DPR/quality/device/backend
- [ ] startup download/decode/upload/warmup/first-frame breakdown
- [ ] p50/p95 frame, draw calls, triangles, assets and memory estimates
- [ ] Firefox, Chrome, WebGL2 and WebGPU where available
- [ ] GPU hardware benchmark (SwiftShader separately reported)
- [ ] failure/fallback/restore and repeated mount/unmount
- [ ] screenshots and diagnostic trace for visual changes

Each row receives PASS / PARTIAL / FAIL / NOT TESTED, an evidence link, commit and tested environment. Blank rows are never implicitly PASS.
