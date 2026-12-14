# Physical lime-kiln fuel quality, quarantine and corrective treatment

## Scope and current status

The Basse-Rive hydraulic-lime kiln applies a persistent quality gate to hemp-decortication dust. Nonconforming lots are isolated in a finite physical quarantine bay, then routed by real A* hauling to one of three implemented dispositions: drying and remeasurement, the organic-compost recipe, or a finite reject bay.

This is a Basse-Rive vertical, not a global biomass-quality service. It does not wash or generically regrade lots, and the reject bay retains rejected items rather than destroying them. The planner currently watches only the authored decorticator output and kiln input containers.

## Quality contract

The kiln recipe is the authority for acceptance:

- fuel type: `hemp-decortication-dust`;
- minimum dry matter: 24 g;
- maximum moisture: 15%;
- maximum contamination: 5,000 ppm;
- minimum lower heating value: 12 MJ/kg.

`classifyPhysicalLimeFuelForKiln` checks the persisted `biogenicFuelProfile`. A compliant profile returns no quarantine decision. Missing/invalid profiles and a foreign fuel type are rejected; excessive contamination is rejected; excess moisture recommends drying; insufficient dry matter or lower heating value recommends composting. These are game recipe parameters, not industrial certification values or operational advice.

## Physical quarantine and identity

`buildPhysicalLimeFuelQuarantinePlan` scans only:

- the physical hemp decorticator output buffer;
- the physical lime-kiln input buffer.

For each off-spec ItemEntity it requests a normal hauling job into `basse-rive-lime-fuel-quarantine`. The dispatcher reserves source quantity and destination capacity and follows the existing A* route. A compliant lot is excluded and remains available to the kiln. The quarantine ContainerEntity has finite capacity (24 kg / 24 L / 48 slots) and is authored with a physical interaction point and collision obstacle.

The full ItemEntity is preserved across transfers. A partial-stack haul follows the scheduler's ordinary child ID from an explicit split, with provenance preserved; the remainder stays at the source. No substitute fuel item or free stock is created.

## Corrective treatment lifecycle

`buildPhysicalLimeFuelTreatmentPlan` schedules the next physical move from the audit record and current item location. It uses the existing logistics dispatcher and same-item transfer rules.

| Disposition | Implemented behavior | Completion evidence |
|---|---|---|
| `dry` | The same lot is hauled to the physical dryer. On arrival, drying advances on authoritative world ticks. Moisture falls to the configured target; wet mass and lower heating value are recalculated from conserved dry matter, and evaporated water is recorded. | A fresh `BiogenicFuelRemeasured` event records the profile and whether it passes the kiln recipe. |
| Re-measured, now compliant | The same ItemEntity is hauled from the dryer to the kiln input and marked released only when the new measurement passes all kiln limits. | `BiogenicFuelReleased`; the kiln can then use that physical lot through its normal recipe input validation. |
| Re-measured, still insufficient dry matter / heating value | The same lot is routed to the real compost input container and remains there until the dedicated decortication-dust compost recipe completes. | `BiogenicFuelComposted` is emitted only after the actual `RecipeCompleted` event consumes that item; compost output is created by the normal recipe. |
| `reject` | Missing/invalid profile or contamination sends the same lot to the physical, finite reject bay. | `BiogenicFuelRejected`; the rejected ItemEntity remains stored in the isolated bay. |

A dry recommendation is therefore not merely a HUD instruction: the dryer, tick-based moisture change, remeasurement, follow-up transport and disposition are implemented. Compost is not a direct credit: it requires the real compost recipe and its input/output containers. Rejection is not silent deletion: the original item remains physically inspectable in the reject bay.

The current drying model is a deterministic gameplay process. It records the evaporated water in the job/event record and updates the item's wet mass, but it does not implement a wash plant, generic contaminant removal, or a universal material-regrading pipeline.

## Persistent audit and idempotency

`PhysicalLimeFuelQuarantineRecord` stores the hauling job and item IDs, original source item ID, source/quarantine container IDs, quality reason, recommended disposition, lifecycle status, owner, ticks, version and bounded blocked reason.

`PhysicalLimeFuelTreatmentJob` stores the same item and quarantine record IDs, current phase, physical destination, hauling job, drying ticks, initial/final moisture, evaporated water and remeasurement result. The synchronizers and treatment tick append domain events with receipts and stable command IDs. Replaying after a tick or JSON load does not create duplicate records/events.

The lifecycle is visible through the existing HUD and read-only `GreenDistrict` projection. Neither presentation layer mutates the item, the quality profile or the treatment job.

## Migration and validation

Infrastructure migration is additive and idempotent. New worlds and migrated saves receive empty quarantine, dryer and reject containers; no fuel is seeded. `SAVE_VERSION=14` and `physicalWorld.schemaVersion=1` remain unchanged.

Run:

- `npm run check:physical-lime-fuel-quarantine` — 95 assertions: quality classification, accepted-lot exclusion, finite capacity, A* route, same identity/provenance, records/events, replay and JSON round-trip.
- `npm run check:physical-lime-fuel-treatment` — 60 assertions: physical drying, conserved dry matter, remeasurement, kiln release, compost recipe completion, reject retention, event uniqueness and save/replay.
- `npm run check:physical-lime-full-chain-integration` — 85 assertions: authored field/decortication, finite quarry, crushing, kiln, real water, slaking, grinding and binder delivery without injected intermediate ItemEntity fixtures.

CI evidence on 14 December 2026: migration run `49316008638` passed all three validators alongside full Vitest (60 files, 357 passed, 4 skipped), strict TypeScript, Netlify production build and HTTP/SPA smoke. This evidence is tied to PR #7's merged base commit `bcd988434dacb660a09e5b2462b27d426447e3c7`; future code changes must rerun the checks on their own commit.

## Explicit limits — not implemented

- No washing, generic regrading, universal contaminant-removal process or quality-lab workflow.
- Quarantine source discovery is limited to the decorticator output and kiln input in Basse-Rive; other biomass containers, settlements and regions are not scanned.
- The reject bay retains rejected items; there is no destructive disposal or waste contractor.
- Drying is a deterministic tick simulation, not an energy-metered or weather-coupled dryer.
- No general purpose fuel market, multi-region fuel scheduler or global material ledger migration is implied.
- The moisture, contamination and lower-heating-value thresholds are in-game recipe constraints, not real-world fuel standards.
