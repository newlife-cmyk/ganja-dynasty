# Ganja Dynasty 0.12.3-preview.20 — Physical Resident Meals

## Added

- Real resident meal journeys from pantry pickup to communal table and back.
- Resident-owned physical meal trays carrying the actual food ItemEntity.
- A shared 16-seat cooperative dining table with two benches, rendered and registered in navigation/collision.
- Simultaneous physical meal service for all 15 Basse-Rive residents, with unique seats and split-safe real food stacks.
- Resident meal start/arrival/missed events and invariants for unique seats and reserved food quantities.
- Procedural eating gesture and renderer following of authoritative physical resident actor positions.
- Scheduler protection preventing active diners from receiving haul jobs.

## Fixed

- Basse-Rive resident work slot `br-station-4` overlapped the hemp protein mill; it is now at a clear, validated position.
- The version contract and household food skills now describe the physical resident meal journey instead of immediate pantry consumption.

## Unchanged

- `SAVE_VERSION=14`
- `physicalWorld.schemaVersion=1`
- Git branch `feature/playcanvas-engine-migration-preview14`

## Not yet complete

- Fully seated eating animation.
- Autonomous household wallets and paid purchases.
- Physical compost collection/processing.
- Complete physical hemp stalk/fibre chain.
- Vite/browser production build validation.
