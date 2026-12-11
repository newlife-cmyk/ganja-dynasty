# Ganja Dynasty v0.12.3-preview.23 — resident meal seating

## Gameplay / simulation

- No gameplay-state or save-schema change. `SAVE_VERSION=14` and `physicalWorld.schemaVersion=1` are unchanged.
- Persisted meal phases, A* corridors, seat reservations, tray ownership, food consumption and return journeys remain authoritative and unchanged.

## Resident presentation

- Added deterministic seated-pose targets for the shared villager rig and an eased transition between standing and seated poses.
- Residents align to the authored bench slot and face inward toward the communal table.
- On arrival, the simulation tick sets the resident-owned tray `ContainerEntity.position` at the assigned tabletop cover. Its `interactionPosition` remains at the resident's safe A* seat approach so the tabletop does not block the consume command's line-of-sight check. The same `ItemEntity` remains in that real tray; the renderer reads the tray transform and projects its plate/food mesh there. The carried mesh is hidden during eating; the table projection disappears after the authoritative consumption command.
- The renderer still does not move simulation actors or consume/transfer items.

## Verification

- Household meal domain: 142 assertions (including physical tray placement and accessible interaction point).
- Household pantry store: 37 assertions.
- Household purchases: 39 assertions.
- Villager meal pose / seating layout: 105 assertions.
- Physical hemp market: 39 assertions.
- Physical hauling scheduler: 11 assertions.
- Simulation TypeScript, version contract, skill validation and Markdown links passed.
- Full Vite/Vitest/browser validation was not run because project dependencies are not installed in the supplied archive.
