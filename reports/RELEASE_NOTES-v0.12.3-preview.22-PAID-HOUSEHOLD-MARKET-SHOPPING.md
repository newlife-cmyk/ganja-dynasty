# Ganja Dynasty v0.12.3-preview.22

## Paid household market shopping

Five Basse-Rive households now have persisted shared wallets. Opening funds are transferred from the cooperative market treasury once, not created for free. Hungry households can send an available resident to the market; the resident walks to the stall, buys an actual listed food item, pays from the household wallet, then carries the same item home and deposits it into the pantry.

The market transaction records the physical shopper separately from the shared wallet. It debits/credits exact integer minor units, adjusts the listing and item ownership, and is idempotent. Another household member can take and consume the purchased meal. A resident cannot spend another family's wallet.

The pantry panel displays the purse and offers paid-market or cooperative-ration mode. Cooperative fallback is permitted only from real unlisted cooperative stock and can be disabled per household. Listed market goods are never silently given away as free rations.

## Persistence and automation

- Outbound and return journeys are saved with their A* paths and tray/item references.
- On-shift, commuting, hauling, blocked, paused, recovering, waiting and child residents are excluded from household shopping assignment.
- The purchase journey can resume after a save/load. A blocked pantry transfer keeps the item in the tray and retries rather than losing it.
- `SAVE_VERSION=14` and `physicalWorld.schemaVersion=1` are unchanged.

## Validation

38 dedicated purchase assertions, 37 household store/UI/save assertions, 124 household-food assertions, 39 market assertions and the existing agriculture, logistics, workforce, compost, renderer, diagnostics, skills, documentation and version regressions pass. See `BUILD_REPORT-v0.12.3-preview.22-PAID-HOUSEHOLD-MARKET-SHOPPING.md` for the full matrix.

The Vite application build remains unverified because React/Zustand/Three/Vite dependencies are not installed in the environment. No browser/WebGL deployment validation is claimed.
