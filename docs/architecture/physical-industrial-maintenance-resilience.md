# Physical industrial equipment maintenance and work-order recovery

## Scope — maintenance physique et diagnostic industriel

The Basse-Rive limestone line has four physical machines with deterministic wear: crusher, hydraulic-lime kiln, slaker and binder grinder. Wear advances only on authoritative simulation ticks while a machine has a running physical work order. The full maintenance loop covers all four machines with machine-specific physical spare parts, tools, skills, lockout/PPE and durations. The HUD and renderer remain read-only projections.

## Machine condition and incidents

`PHYSICAL_INDUSTRIAL_WEAR_PER_RUNNING_TICK` stores an independent wear rate for each machine. A preventive service recommendation is opened before the degraded band using the per-machine policies documented in [`physical-industrial-preventive-maintenance.md`](physical-industrial-preventive-maintenance.md). A machine with an active recommendation does not receive new work orders; a work order already running may complete. The degraded band remains 55 and hard failure remains 12. Degradation emits `IndustrialEquipmentDegraded` only when a machine reaches that band without an earlier active service window. A hard failure writes a persistent `PhysicalIndustrialEquipmentIncident`, sets the station to failed, emits `IndustrialEquipmentFailed`, and pauses every running work order at that machine.

`limeIndustry.lastEquipmentWearTick` makes wear idempotent for a given world tick. A repeated call in the same tick cannot apply wear or create another incident twice.

## Machine-specific service procedures

`PHYSICAL_INDUSTRIAL_MAINTENANCE_PROCEDURES` defines the required input definitions, reusable tool, proficiency, safety delay, repair duration and tool wear for each machine:

| Machine | Procedure | Required spares | Tool | Skill | Safety ticks | Repair ticks | Tool wear |
|---|---|---|---|---|---:|---:|---:|
| Crusher | `crusher-bearing-and-frame-patch` | One ferraille salvage item | Existing mechanical wrench | `mechanical` 1/5 | 1 | 3 | 5 |
| Kiln | `kiln-refractory-and-door-seal` | Refractory brick + kiln-door gasket | Refractory mallet | `refractory` 2/5 | 3 | 5 | 4 |
| Slaker | `slaker-seal-and-agitator` | Slaker seal + agitator paddle | Hydraulic spanner | `hydraulic` 2/5 | 2 | 4 | 4 |
| Grinder | `grinder-spindle-and-drive-belt` | Grinder spindle + drive belt | Belt-tension wrench | `precision` 2/5 | 1 | 4 | 4 |

All procedures additionally require the same reusable lockout/PPE kit. Mireille has the corresponding authored proficiencies; an underqualified worker cannot create a job or reserve stock. The safety delay is a persisted simulation countdown before repair work begins, not a decorative HUD timer.

## Physical stock, logistics and ownership

`basse-rive-lime-maintenance-stores` is a positioned chest with finite capacity, a clear A* access point and a visible 3D crate projection. It starts with exactly one ItemEntity per specialist spare (six in total). The four reusable maintenance tools/PPE objects are seeded once into the existing repair rack. `maintenancePartsSeeded` prevents later infrastructure hydration from recreating any lost or consumed item; there is no automatic restocking.

The authoritative supply planner requests the exact part definitions needed for the oldest active incident. The normal dispatcher assigns a resident, reserves source and destination capacity, and transports the same ItemEntity from the maintenance store to the repair-bench input. Community ownership is delegated only for items in this dedicated store and the matching repair-bench input; unrelated village containers are not opened to the mechanic.

Mireille then carries all required parts, the procedure tool and lockout/PPE kit in her own physical basket. Every spare, the tool and the safety kit has its own reservation. A failed route, unavailable item, insufficient stock or missing proficiency leaves the machine unavailable and the incident active.

## Repair transaction and order recovery

After reaching the machine, the actor enters `maintenance`, waits the procedure's safety ticks, then advances the repair countdown. At completion, each reserved spare is consumed through the ordinary physical item command on a candidate state; if any consumption fails, the transaction returns the original state rather than leaving a partial repair. The reusable procedure tool receives the configured durability loss. The mechanic physically returns the tool and PPE kit to the rack before the station is restored to at least 85 condition and marked `ready`.

Only after the reusable kit has been returned are the incident and maintenance job completed. The same paused work orders resume with the same input/tool/output reservations and original item identities; `dueTick` shifts by the exact downtime. The crusher keeps its original repair contract and scalar compatibility aliases, while `sparePartItemIds` and `sparePartReservationIds` extend jobs to multi-part procedures without breaking earlier saves.

## Atomicity, persistence and replay

Maintenance jobs persist worker identity, physical basket, incident/station/procedure IDs, all spare/tool/safety IDs and reservations, skill requirement, safety/repair countdowns, A* path and progress, timestamps, version and bounded blocked reason. Transfer, reservation and consumption use the existing domain commands and receipts. Same-tick advancement is idempotent.

The specialized maintenance regression runs kiln, slaker and grinder through physical stock delivery, reservation, basket transport, save/load during safety and repair, per-tick countdown, part consumption, tool wear/return, PPE return and incident resolution. It also verifies underqualified-worker refusal, stock exhaustion persistence and no magical replenishment. The crusher has a separate failure/pause/resume regression. These are distinct test slices; do not interpret the procedure test as covering the same multi-part spare procedure for the crusher.

## Presentation

`LimestoneQuarryBoard` lists each machine's condition/status, active incident and mechanic phase; when a job exists it also reports the dedicated procedure, proficiency requirement, blocked reason and lockout countdown. The HUD reports remaining specialist stock. `PhysicalLimeIndustryProps` projects the maintenance store as a physical crate and adds procedure/phase/safety information to machine `userData`. Neither component mutates simulation state.

## Preventive windows and readiness

The preventive scheduler checks condition once per logical tick and opens a persisted `preventive-maintenance` incident. It prioritizes hard failures and corrective incidents above configured preventive priorities. The current recipe is allowed to finish; new manual and automatic work orders are blocked. The readiness projection exposes actual spare stock at the store/bench/inbound jobs, reusable tools, PPE, mechanic skill, current work order and courier availability. It does not reserve stock or mutate the world. Details and exact priorities are specified in [`physical-industrial-preventive-maintenance.md`](physical-industrial-preventive-maintenance.md).

## Read-only industrial diagnostics

`getPhysicalLimeMachineDiagnostics` builds a deterministic projection from the current physical-world snapshot. It reports each machine condition/status, actual input/output buffer load, output-production reservations, hauling reservations, incidents, paused work orders and blocked maintenance jobs. Slaker water availability is calculated from the real water ItemEntities after item reservations and the protected shared-process reserve, then compared with the live recipe quantity. Kiln thermal history is read from the profile on the latest actually completed quicklime lot and compared with the downstream recipe requirement.

This is not live telemetry. Instantaneous kiln temperature, heat duration/draft, slaker leakage/pressure, bearing vibration and direct belt-tension/alignment sensors remain uninstrumented; the grinder only exposes a deterministic component-wear estimate from operating ticks, not live sensor readings. The HUD must not invent sensor values or mutate the physical world. Regression: `npm run check:physical-lime-diagnostics` (49 assertions).

## Migration and tests

The specialist inventory, skills and procedure fields are additive under the existing `PhysicalLimeIndustryState` / `PhysicalIndustrialMaintenanceJob`. Older scalar spare fields remain supported. One-time authored starter contents are guarded by `maintenancePartsSeeded`; a consumed/lost part is not recreated. `SAVE_VERSION=14` and `physicalWorld.schemaVersion=1` remain unchanged.

Run:

- `npm run check:physical-lime-machine-maintenance` — crusher failure/recovery contract (79 assertions).
- `npm run check:physical-industrial-maintenance-procedures` — kiln/slaker/grinder procedures (190 assertions).
- `npm run check:physical-lime-diagnostics` — read-only industrial diagnostics, readiness and real measurements (49 assertions).
- `npm run check:physical-industrial-preventive-maintenance` — four preventive policies, grinder bearing/belt thresholds, priority, safe production window, readiness and physical kiln repair (76 assertions).

CI certification on 14 December 2026 (PR #7 migration run `49316008638`, PASS): crusher recovery 79 assertions; kiln/slaker/grinder specialist procedures 190; four-machine preventive maintenance 76; full Vitest 60 files / 357 passed / 4 skipped; strict TypeScript; Netlify production build and HTTP/SPA smoke. These are Basse-Rive simulations using one mechanic (Mireille) and a finite authored parts store, not a global mechanic workforce.

## Remaining scope

True live measurements for leaks, pressure, vibration, belt alignment, and instantaneous kiln operation still need dedicated simulation state. Multiple concurrent mechanics and multi-worker service queues remain follow-up tasks; preview.45 implements deterministic priority scheduling with the existing single mechanic/dispatcher. Multi-worker mechanics, automatic restocking, multi-region maintenance dispatch and live sensor models remain out of scope. The PR #7 CI run also passed the full Vitest suite, strict TypeScript, Netlify production build and HTTP/SPA smoke; it did not certify a hosted deployment or hardware-GPU/browser visual session.
