# Ganja Dynasty — physical hauling scheduler

Internal continuation of `0.12.3-preview.15`.

### Added
- Deterministic priority dispatcher for physical haul requests.
- Multi-worker selection with owned carry containers and A* route checks.
- Atomic destination capacity reservations (mass, volume, slots).
- Protection against other deliveries/transfers overbooking reserved capacity.
- Basse-Rive repair quest now delegates its courier assignment to the generic dispatcher.
- New `autonomous-physical-logistics` agent skill.

### Compatibility
- `SAVE_VERSION=14` unchanged.
- `physicalWorld.schemaVersion=1` unchanged; reservation fields are additive and optional for old jobs.
- Three/R3F/Rapier remain production renderer/physics stack; PlayCanvas remains experimental.

### Known gaps
- Building demand generation, global store dispatch, dynamic route replanning, return trips, carts and non-Basse-Rive districts remain future work.
- Browser production build not verified in this delivery.
