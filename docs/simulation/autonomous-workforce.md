# Autonomous Workforce — Ganja Dynasty v0.12.3-preview.15

## Goal

A recruited worker must receive a real profession and an authored worksite, commute there through the resident navigation system, select a compatible production recipe without manual orders, reserve materials, perform the task, deliver its outputs, and report a useful state when work cannot continue. Player orders remain optional overrides rather than a prerequisite for baseline village production.

## Recruitment dispatch

`getRecruitmentRecommendation(world, village)` ranks open operational posts for the current itinerant candidate. The score combines local output-stock deficits, availability of required inputs, personality/skill fit, open capacity and weekly wage. Ties are deterministic. A post is considered operational only when its worksite has a destination in `RESIDENT_WORK_POINTS`; the hire action rejects an unmapped destination.

`hireItinerantAutomatically` applies the normal contract transaction after selecting the best ranked post. It changes the candidate into a permanent worker, stores `employmentPostId`, `profession`, `workplace`, home, priority and a commute status. It does not duplicate the resident or bypass housing, treasury, capacity or the recruitment hall. Manual job selection remains available as a player override.

## Simulation state machine

| State | Meaning | Typical cause |
|---|---|---|
| `unassigned` | No employment contract | Itinerant candidate |
| `commuting` | Contract accepted; moving to the assigned worksite | Newly hired |
| `working` | Operating a station or performing a service duty | Recipe operation / market inspection |
| `hauling` | Collecting, moving inputs or delivering outputs | Workshop task transport stages |
| `waiting_inputs` | No valid batch can start with currently available inputs | Missing inputs / failed ledger allocation |
| `waiting_order` | No eligible order or recipe at this hour | No active production demand |
| `blocked` | Worksite equipment is unavailable | Mill/bakery incident |
| `paused` | Player explicitly set work priority to zero | Employment board override |
| `recovering` | Critical health, hunger or fatigue interrupts work | Resident needs |
| `off_shift` | Outside the work schedule / on break | Shift scheduler |

The state and reason are persisted as optional resident fields. Old saves are normalized additively; `SAVE_VERSION = 14` is intentionally unchanged. The source verifier covers the current dispatch and travel contracts, but the full browser runtime and production loop have not yet been revalidated after preview.10.

## Production lifecycle

`advanceVillageWorld` remains the authoritative deterministic hourly simulation. It chooses the resident's order or profession recipe, reserves aggregate and physical inputs, debits the allocation once, advances collecting/hauling/operating/delivery phases, completes the order if present, commits outputs through the existing ledger bridge, awards profession experience, and records the resident status. It never uses the render loop for planning.

`residentTravel` maps the hired worker's `workplace` to a stable local destination. The activity string created by the work simulation directs the renderer to the work destination; the renderer samples the precomputed journey. Work status is a simulation signal, not a second pathfinding loop.

## Player-facing management

The Employment Board presents the top automatic hire recommendation with its reason and skill fit, exposes one-click hire-and-assign, and retains manual post selection. The workforce roster shows the current state and a short reason. Priority 0 pauses new work; priorities 1–3 remain deterministic arbitration weights. Existing active batches are allowed to finish under the previously documented task reservation rules.

## Inspired-by design references

The design borrows high-level patterns from colony simulations: explicit worker roles and job priorities, skill fit, building/job-site assignment, stock-aware production, hauling and delivery, worker needs, and building-specific production chains. Bellwright's player-facing job priorities, worker skill fit and delivery/storage dependencies are useful design references; ASKA's individual worker/building job assignment and job whitelisting inform the future per-building roster. No proprietary game code or assets are copied.

## Current boundary / next improvements

- Current job-site catalog is authored in `RECRUITMENT_POSTS` and `RESIDENT_WORK_POINTS`; dynamic player-built workshop registration is a future extension.
- Current task selection handles stock and orders but does not yet allocate durable tools/equipment per employee.
- Future work: building whitelists, job priority layers (village/building/worker), storage radius and hauling queues, tool durability, shift rosters, dynamic construction/unconstruction events, crowd avoidance and navmesh generation per zone.
- Full browser runtime, complete Vite build and Vitest suite still require validation in the deployment environment.
