# Physical industrial preventive maintenance

## Scope

The limestone production line now opens preventive maintenance windows before the existing degraded-condition band. The four machines are governed by explicit policy records in `PHYSICAL_INDUSTRIAL_PREVENTIVE_MAINTENANCE_POLICIES`:

| Machine | Condition threshold | Criticality | Priority |
|---|---:|---:|---:|
| Lime kiln | 76% | 5/5 | 95 |
| Slaker | 72% | 4/5 | 85 |
| Crusher | 68% | 3/5 | 75 |
| Binder grinder | 66% aggregate; bearing 78%; belt tension 88% | 2/5 | 65 |

The aggregate thresholds are service-planning thresholds, not sensor measurements. The grinder also has component thresholds (bearing condition at 78%, belt tension at 88%) sourced from its persisted deterministic wear model; these can open a service window before aggregate workstation condition reaches 66%. These values are not presented as direct accelerometer, laser-alignment or load-cell readings.

## Recommendation lifecycle

`advancePhysicalIndustrialEquipment` checks preventive thresholds exactly once per logical world tick, including immediately after loading an older save whose machine is already inside a service window. A recommendation writes an active `PhysicalIndustrialEquipmentIncident` with reason `preventive-maintenance` and an `IndustrialMaintenanceRecommended` event. Repeated calls in the same tick are idempotent; an active incident prevents duplicate recommendations.

A recommendation does not mark the machine failed or interrupt an already-running recipe. The current work order is attached to the incident and may finish using its existing reservations. New manual and automatic work orders are blocked while any active maintenance incident exists for that workstation (`MAINTENANCE_REQUIRED` at the command boundary). This creates a safe service window: finish the committed batch, then perform lockout and repair before restarting production.

Corrective incidents retain precedence over preventive work. The deterministic service order is hard wear failure, overload, manual diagnostic, then preventive policies by configured priority; ties use incident tick and stable ID. The existing single-mechanic and single-haul-worker constraints remain in effect.

## Readiness and real stock

`getPhysicalIndustrialMaintenanceReadiness` is a read-only projection. For each specialist part it reports the unreserved quantity physically at the repair bench, in the finite maintenance store/salvage source, or on a live inbound haul to the bench. It separately reports the required procedure skill, the mechanic's authored skill level, the exact reusable tool and lockout/PPE kit rack state, the current running work order, and an active courier assignment.

The readiness projection also lists exact triggers (`overall-condition`, `bearing-condition`, `belt-tension`) so the HUD can explain why an intervention is due. The status is one of `not-due`, `ready`, `awaiting-delivery`, `missing-parts`, `missing-tool`, `missing-safety-kit`, `worker-unqualified`, `waiting-current-order`, or `waiting-courier`. No virtual stock is added and no reservation is created by diagnostics. `getPhysicalLimeMachineDiagnostics` exposes the readiness object plus `preventive-maintenance-due` and `preventive-maintenance-blocked` findings.

The supply planner continues to use the existing physical dispatcher, item reservations, destination capacity reservations and A* navigation. The same ItemEntity travels from source to repair bench, then into the mechanic's carry basket. Repair consumes the actual spare parts and returns the reusable tool and safety kit to their rack. A missing part, invalid tool, unavailable skill or blocked path leaves the incident active and visible.

## Persistence and compatibility

The preventive incident reason and recommendation event use the already-persisted `limeIndustry.equipmentIncidents` and event journal. No new world-state root or migration is introduced. `SAVE_VERSION=14` and `physicalWorld.schemaVersion=1` remain unchanged. Legacy scalar repair-part aliases, current maintenance jobs, paused production reservations and existing corrective repair procedures remain compatible.

## Regression contract

`npm run check:physical-industrial-preventive-maintenance` verifies all four aggregate thresholds, grinder component thresholds, one-shot recommendations, readiness from finite stock and in-flight deliveries, priority ordering, current-order completion, blocking of new work, real kiln spare dispatch and physical repair, event persistence and save invariants. Existing corrective maintenance tests continue to cover the crusher failure/recovery path and the specialist kiln, slaker and grinder procedures.

CI evidence on 14 December 2026: migration run `49316008638` passed this preventive validator (76 assertions), the crusher corrective recovery validator (79 assertions), and the separate multi-part procedure validator for kiln/slaker/grinder (190 assertions). The same run also passed the full Vitest suite (60 files, 357 passed, 4 skipped), strict TypeScript and Netlify production build with HTTP/SPA smoke. This is evidence for the four authored Basse-Rive machines, not a multi-region or multi-mechanic maintenance network.

The UI is a read-only projection. It must not start jobs, reserve stock or change a workstation's condition; only the authoritative world automation and domain commands may do so.
