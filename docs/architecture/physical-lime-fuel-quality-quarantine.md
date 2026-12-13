# Physical lime-kiln fuel quality and quarantine

## Scope

The lime fuel quality workflow adds a persistent quality gate for hemp-decortication dust offered to the Basse-Rive hydraulic-lime kiln. The quarantine system does not repair, relabel, dry, compost, or destroy an item. It records a recommended next action and physically isolates a nonconforming lot.

## Quality contract

The kiln fuel recipe remains the authority for acceptance limits:

- fuel type: `hemp-decortication-dust`;
- minimum dry matter: 24 g;
- maximum moisture: 15%;
- maximum contamination: 5,000 ppm;
- minimum lower heating value: 12 MJ/kg.

`classifyPhysicalLimeFuelForKiln` returns no quarantine decision for a compliant measured profile. It classifies missing/invalid profiles, a foreign fuel type, excess moisture, excess contamination, insufficient dry matter, or low heating value. Recommended dispositions are `dry`, `reject`, or `compost`; they are recommendations only in this release.

## Physical routing and identity

`buildPhysicalLimeFuelQuarantinePlan` considers off-spec dust in the physical decorticator output and kiln input containers. It creates normal physical-hauling requests to `basse-rive-lime-fuel-quarantine`, using the existing logistics dispatcher and destination capacity reservations. It does not create a replacement item or alter the item's fuel profile.

The quarantine buffer is an empty, finite `ContainerEntity` (24 kg / 24 L / 48 slots) authored in the lime-industry yard. `physicalLimeIndustryLayout.ts` supplies its interaction point and collision obstacle. The same `ItemEntity` (or the ordinary scheduler-created split child when a partial stack is hauled) and its provenance are preserved by hauling.

## Persistent audit records

`PhysicalLimeFuelQuarantineRecord` stores:

- hauling job and item IDs, original source item ID, source and quarantine container IDs;
- quality reason and recommended action;
- status (`reserved`, `in-transit`, `quarantined`, `blocked`, or `cancelled`);
- optional owner, detected/updated ticks, record version and a bounded blocked reason.

The authoritative automation tick synchronizes records from hauling-job state. Registration, successful quarantine delivery and blocked transitions emit idempotent domain events. Replaying the synchronizer or loading a JSON save does not create duplicate records/events.

## UI and world projection

The HUD reports the quarantined/departing lot counts and recent quality reason, recommendation, status, item and source. `GreenDistrict` projects the quarantine container as a physical yard buffer and decorates its stored item stack from persisted quarantine records. These are read-only projections; they do not mutate simulation state.

## Migration and validation

The migration is additive. New worlds start with an empty quarantine container and an empty record map. Existing worlds retain their `SAVE_VERSION=14` and `physicalWorld.schemaVersion=1`; infrastructure creation is idempotent.

Run:

```bash
npm run check:physical-lime-fuel-quarantine
npm run check:project-regressions
npm run check:skills
```

The quarantine contract covers A* routing, off-spec classification, accepted-lot exclusion, identity/provenance, finite destination capacity, event idempotency, JSON round-trip and world invariants.

## Explicit limitations

- Drying, washing, regrading, rejection, composting and reintroduction workflows are not implemented; the displayed disposition is guidance only.
- The current planner watches the authored decorticator-output and kiln-input containers, not every biomass container in every village.
- A full bay refuses new reservations and leaves the source item untouched; blocked haul records apply when an assigned haul later becomes blocked.
- Moisture, contamination and heating-value thresholds are gameplay recipe parameters, not industrial certification or operational instructions.
