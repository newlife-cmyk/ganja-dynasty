# Ganja Dynasty 0.12.3-preview.18 — Physical Household Food

## Added

- Five physical household pantries for Basse-Rive; resident food needs persist in `PhysicalWorldState.householdFood`.
- Real meal deliveries from kitchen/market stocks through the existing autonomous courier scheduler.
- Resident meals consume actual `ItemEntity` objects via the physical command layer.
- Perishable-food shelf life and nutrition metadata; expired foods become compostable organic material with a `FoodSpoiled` event.
- Expired market foods are unlisted atomically.
- Basse-Rive legacy aggregate meal service is disabled when physical household service is active; resident hunger/health/meal count are projected from the physical state.
- Additive v14 save migration retained.

## Fixed

- System food-spoilage events now have a registered automation actor.
- Destination household pantries are included in spatial hauling validation.
- A market listing cannot remain available after its food item expires.

## Not yet implemented

- Visible/interactable 3D pantry furniture and stock UI.
- Resident pathing/animations to meal locations.
- Paid autonomous household purchases.
- Compost workstation consumption of expired-food waste.
- Full Vite/Netlify/browser validation (local dependencies are not installed).
