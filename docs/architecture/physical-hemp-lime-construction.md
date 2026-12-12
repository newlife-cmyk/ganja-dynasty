# Physical hemp-lime construction line

Preview.32 introduces a separate physical ItemEntity branch for hurd-based building blocks. It must not be aliased to legacy `MaterialLedger` entries.

## Physical items and profiles

- Raw hurd: `chenevotte_teillage_chanvre_physique`, produced by the physical stalk decortication line. `hempHurdProfile.stage=raw` records dry matter, moisture, fines, contamination and mean particle length.
- Clean hurd: `chenevotte_propre_chanvre_physique`; cleaning fines remain a separate coproduct.
- Hydraulic lime binder: `liant_chaux_hydraulique_chanvre_physique`, a real imported input with a grade/moisture profile. The pallet is empty on new worlds and migration. No lime is manufactured by this preview.
- Process water: existing `eau_compost_physique` ItemEntity, physically drawn and transferred to the dedicated empty 12 L reservoir.
- Wet mix, wet block and cured block each have a `hempLimeProductProfile`; cured mass is derived from dry hurd + dry binder + retained water.

## Stations and recipes

Four independent persistent Basse-Rive workstations use finite empty buffers and the existing A* dispatcher:

1. Hurd cleaner: one raw 225 g hurd lot → 195 g clean hurd + 30 g cleaning fines. Rejects moisture >20%, fines >12% or contamination >25,000 ppm.
2. Mixer: two 195 g clean hurd lots + one 600 g grade-A hydraulic-lime lot + 500 ml real water → 1,490 g wet mix. Clean hurd must be ≤15% moisture, ≤2% fines, ≤1,000 ppm contamination and ≥12 mm mean length.
3. Mould press: 1,490 g wet mix → one dimensioned 200×150×100 mm wet block.
4. Curing yard: 1,490 g wet block → 1,093.2 g cured block retaining 150 ml water after 28 logical ticks. The recipe explicitly documents 396.8 g water loss.

Cleaning, mixing and pressing use conserved mass. Curing uses a documented water-loss balance. Recipe filters are part of shared `matchesPhysicalRecipeInput`, so planning, supply, execution and manual deposits share the same gates. `sourceContainerIdsByDefinitionId` additionally binds water and binder requirements to their own physical stores; this prevents the papermill and lime mixer from consuming each other’s water.

## Logistics, ownership and destination

- Water and binder are stocked by BUD from physical backpack objects into the dedicated community containers. The same item IDs are retained and a domain event records the transfer.
- Residents may pick up those community-owned objects from the two authorized containers; automation may consume them only after delivery to its own workstation input.
- Hauling destinations include the water reservoir, binder pallet, all workstation inputs and the Basse-Rive construction-material staging stockpile.
- The staging stockpile accepts only `hemp-lime-construction-ready` blocks. Automation creates a dedicated delivery request for each cured block, so the same ItemEntity is carried from the curing output to the site stockpile. Per-input source-container allowlists keep lime water and binder reserved for the lime mixer and paper water reserved for the paper vat. It is a physical receiving point, not yet a wall-placement transaction. No legacy ledger count is mirrored.
- The hemp market has integer buy/sell quotes for binder and cured blocks but starts with no stock.

## Persistence and limitations

Migration is additive and idempotent; `SAVE_VERSION=14` and `physicalWorld.schemaVersion=1` are preserved. Work orders and cure duration use logical ticks. Current recipes model low-energy/manual mixing and pressing; no fuel input is declared. Weather-dependent cure, strength testing, insulation certification, lime quarry/kiln, machine energy/wear and actual wall construction remain future work.

Run `npm run check:physical-hemp-construction` and `npm run check:simulation-types`.
