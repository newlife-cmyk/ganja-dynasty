# Ganja Dynasty 0.12.3-preview.16 — Physical Hemp Seed Industry

## Added

- Dual crop harvest: real stalk lot + real raw-seed lot.
- Six physical seed-processing stations and automatic upstream buffer supply.
- Cleaned seed, hearts, hulls, oil, seed butter/spread, press cake, protein flour, hull flour, chaff and fines as real item stacks.
- Cleaned-seed reserve for replanting and cultivar-aware provenance.
- Weighted output quality, moisture and documented drying mass loss.
- Fair supply rotation between oil press and seed-butter mill.
- Resident-only courier assignment and deferred requests while the resident is busy.
- Shared machine/buffer layout for visuals, A* navigation and Rapier solids.
- BUD can collect harvested seeds, deposit matching ingredients into machine inputs, collect physical outputs and replant from cleaned seed.

## Changed

- `PhysicalWorkstation` persists `lastSupplyRequestedTick` for fair scheduling.
- `PhysicalWorldAutomationTickResult` exposes `deferredHaulRequestIds`.
- The workstation supply planner prevents duplicate requests for the same physical source stack in one pass and does not reuse items already in active transport.
- Runtime version advances to `0.12.3-preview.16`; save version remains 14.

## Not yet included

- Physical market sales/payments and cooking/household use of the seed products.
- Complete stalk drying/decortication and fibre/hurd/dust item chain.
- Full migration of legacy oil/soap/balm recipes to the physical-item authority.
- Browser/WebGPU/WebGL benchmark or Netlify production build.
