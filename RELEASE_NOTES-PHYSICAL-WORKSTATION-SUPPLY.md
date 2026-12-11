# Release notes — Physical workstation supply

- A physical haul can now retrieve an item from a real storage container as well as from the ground.
- Workstations can derive material requests from recipe deficits, count cargo already incoming and dispatch only the remaining need.
- A configured station can auto-start its existing physical work order when real materials and tools are present.
- The Basse-Rive repair bench is the first configured consumer; only scrap is automatically supplied, while Bud still brings the seed capsule.
- Legacy physical save repair is additive; application version 0.12.3-preview.15 and SAVE_VERSION=14 are unchanged.
- Headless pipeline and regression checks pass; full Vite/Vitest/browser validation is not claimed.
