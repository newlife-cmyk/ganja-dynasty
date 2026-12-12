# Physical industrial equipment maintenance and work-order recovery

## Scope — preview.41

The Basse-Rive limestone line has four physical machines with deterministic wear: crusher, hydraulic-lime kiln, slaker and binder grinder. Wear is advanced only by the authoritative simulation tick while the machine has at least one running physical work order. The renderer and HUD are read-only projections.

## Machine condition and incidents

`PHYSICAL_INDUSTRIAL_WEAR_PER_RUNNING_TICK` stores a per-machine wear rate. A station becomes `degraded` when condition crosses 55 and `failed` when it crosses 12. Degradation emits `IndustrialEquipmentDegraded`. A hard failure writes a persistent `PhysicalIndustrialEquipmentIncident`, sets the station to failed, emits `IndustrialEquipmentFailed`, and pauses every running work order at that machine.

`limeIndustry.lastEquipmentWearTick` makes wear idempotent for a given world tick. A repeated call in the same tick returns the same state; it cannot apply the wear or create another incident twice.

## Paused work orders and reservations

A failed station pauses its running work orders. The pause record keeps the original input/tool/output reservations, `remainingTicks`, `pausedAtTick`, `pauseReason` and accumulated `pausedTicks`. Paused work orders retain reservation ownership and continue to occupy output capacity. On repair, the same work order is resumed and `dueTick` is shifted by exactly the duration of the outage. No input is re-created and no reservation is reallocated.

Recipe start/completion and automatic workshop supply skip stations in `failed` or `maintenance` state. A degraded machine can continue the current work order until the hard failure threshold.

## Physical maintenance job

`PhysicalIndustrialMaintenanceJob` persists the worker identity, physical basket, incident/station IDs, spare/tool IDs, separate reservation IDs, A* path and progress, repair ticks, phase, timestamps, version and bounded blocked reason. The current authored maintenance worker is Mireille (`BASSE_RIVE_COURIER_ACTOR_ID`).

The mechanic uses the ordinary logistics dispatcher to bring an actual `ferraille` spare to the repair bench. Mireille physically carries that spare and the existing reusable mechanical wrench from the repair rack in her basket to the failed machine. Both objects are separately reserved by the maintenance job. The mechanic consumes one spare through the ordinary physical item command, wears the same wrench by five condition points and returns that wrench to its rack before the incident can be resolved.

A missing spare, unavailable wrench, invalid route, or blocked courier leaves the station unavailable and the work order paused. The workflow does not conjure a replacement part or automatically resume production before the repair and tool-return step is complete.

## Atomicity and replay

Wear, path progress and repair ticks are keyed to logical world ticks. Maintenance item acquisition uses stable command/receipt IDs and resumes from items already carried or reservations already acquired. Spare consumption has an idempotent command receipt. The maintenance job is completed only after the wrench transfer succeeds; the incident is then resolved, the station condition is restored to at least 85, and the same work orders are resumed.

The current regression saves and reloads while the work order is paused and while the mechanic is repairing. It asserts same-tick replay idempotency, exact reservation retention, one spare consumed, one wrench returned with reduced condition, one completion/resume event, exact downtime extension and one recipe output after replay.

## Presentation

`LimestoneQuarryBoard` lists each machine's condition/status, active incident and worker's maintenance phase. `PhysicalLimeIndustryProps` exposes the same information in `userData` and visual status indicators. Neither component mutates simulation state.

## Migration and tests

The new incident/maintenance state is optional and additive under existing `PhysicalLimeIndustryState`. Existing workstations hydrate their operational status from condition. `SAVE_VERSION=14` and `physicalWorld.schemaVersion=1` remain unchanged.

Run `npm run check:physical-lime-machine-maintenance`. The preview.41 test covers all four wear-rate definitions and the complete failure/repair/resume vertical on the crusher, including a no-spare case (74 assertions).

## Limits

The complete repair cycle is demonstrated on the crusher. The four lime machines have wear rates, status gates and HUD/world status, but station-specific service recipes, failure modes, spare-part catalogues and repair validation for kiln/slaker/grinder remain for a later tranche. Only the authored salvage ferraille and existing mechanical wrench are currently used as the maintenance kit. Multiple simultaneous repairs are serialized through one mechanic.
