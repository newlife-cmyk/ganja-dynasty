# Ganja Dynasty 0.12.3-preview.21 — Physical Organic Compost

## Added

- Physical Basse-Rive compost yard with five alternative recipes for spoiled hemp galette, kitchen scraps, seed chaff, processing fines and hulls.
- Ordered `autoSupply.recipeIds` support for workstations sharing physical input/output buffers.
- Courier supply requests and physical transport into the compost input.
- 24-tick compost maturation producing traceable 45 g physical compost portions.
- BUD compost collection and plot fertilization; soil quality and organic matter respond to the consumed item.
- Additive `organicMatterPercent` field for old agriculture saves.
- Visible timber composter integrated into the shared industry/nav/collision layout.
- New skill `physical-organic-compost-and-soil` and `check:physical-organic-compost` test suite.

## Changed

- Pedestrian path smoothing uses 0.12 m segment validation spacing to match haul-route clearance verification.
- Hemp processing yard and store interactions include the compost station.
- Version references and runtime diagnostics updated to preview.21.

## Compatibility

`SAVE_VERSION=14` and `physicalWorld.schemaVersion=1` remain unchanged. Existing inventories and physical item IDs are preserved by additive migration.

## Validation caveat

Targeted simulation, logistics, economy, store/save, renderer-integrity, skill and documentation checks pass. The full Vite build/browser validation remains blocked in this environment by missing React, Zustand, Three.js and Vite dependencies; see the build report.
