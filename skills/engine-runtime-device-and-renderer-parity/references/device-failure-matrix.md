# Device and lifecycle failure matrix

| Scenario | Expected behavior | Required evidence |
|---|---|---|
| WebGPU supported/device created | actual backend is WebGPU | device info + browser test |
| WebGPU unavailable | WebGL2 fallback | backend reported WebGL2 |
| WebGPU request rejected | recover and attempt WebGL2 | rejection + fallback |
| WebGL2 unavailable/context refused | actionable error/retry | no false ready state |
| Physics backend absent | fail initialization | explicit missing physics world |
| Required asset 404/decode error | bounded retry/fallback | failed request + UI state |
| Shader/pipeline compile failure | fail or downgrade visibly | compiler/pipeline log |
| Device/context lost | pause rendering, preserve gameplay, recover | loss/restoration events |
| Device restore | rebuild renderer-only resources from snapshots | restored IDs/counts/save state |
| React StrictMode remount | no duplicate application/listeners/loops | lifecycle count/leak test |
| Zone load/unload | reference-safe assets, no gameplay reseed | resource and state test |
| Resize/DPR change | backbuffer matches applied DPR | viewport/backbuffer metrics |
| Tab hidden/resumed | no giant simulation delta | deterministic tick test |
| Repeated mount/unmount | no retained GPU resources/listeners | resource census/heap trend |

Exact VRAM may not be exposed. Report estimates and method; never claim driver-reported VRAM without evidence.
