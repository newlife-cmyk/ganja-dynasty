# Build report — Physical workstation supply

- Base archive : `ganja-dynasty-v0.12.3-preview.15-physical-npc-courier-with-git.zip`
- Parent Git : `3f317646` (`feature/playcanvas-engine-migration-preview14`)
- App version : `0.12.3-preview.15` (unchanged)
- Save version : `14` (unchanged)
- Physical world schema : `1` (unchanged, additive optional fields)

## Delivered

1. Added storage-source transport through `PhysicalHaulingJob.sourceContainerId`.
2. Added safe `interactionPosition` for ItemEntity and ContainerEntity access.
3. Added `PhysicalWorkstation.autoSupply` and the deterministic `buildPhysicalWorkstationSupplyPlan`.
4. Integrated supply planning/dispatch and automatic workstation start into the logical physical-world tick.
5. Quest-gated Basse-Rive repair bench supply policy (scrap only); capsule remains player-delivered.
6. Added additive save repair for legacy physical-world snapshots.
7. Updated skills and architecture contracts; added `check:physical-workstation-supply` to `check:all`.

## Tests executed successfully

- Workstation supply pipeline: 27 assertions.
- Multi-worker hauling scheduler: 11 assertions.
- Basse-Rive physical courier: 62 assertions.
- Store courier flow: 27 assertions.
- Physical world core: 50 assertions.
- Physical world commands: 142 assertions.
- Strict simulation TypeScript: pass.

## Not executed / not claimed

- Vitest full suite, Vite production build, Netlify build/deploy, and browser runtime were not executed in this environment.
- No claim is made that every workstation, all 40 residents, the hemp chain, markets, carts, or global trade is migrated.
- The spatial authorization context is still fixture-specific to Basse-Rive; only its repair bench has this auto-supply policy configured.

## Next

Integrate one physically conserved hemp production chain with real harvest output, worker carry containers, workstation buffers, physical co-products and save/reload tests.
