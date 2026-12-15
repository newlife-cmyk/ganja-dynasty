# Provenance — PlayCanvas Agent Skills

- Upstream: https://github.com/playcanvas/skills
- Pinned source commit: 252866cbe3b0ce5061e62f8292c84e73a17c2560
- Upstream package version at that commit: @playcanvas/skills 0.7.1
- License: MIT; exact license text is stored in PLAYCANVAS-MIT-LICENSE.txt.
- Verified on: 2026-12-15
- Vendored content: 16 official skills and 18 supporting references (34 Markdown files).
- Destination: .agents/skills/<skill-name>/, retaining upstream skill names and relative references/ paths.
- Surface used by this repository: React application + direct PlayCanvas Engine 2.24.4. The Editor and Web Components are not the production authoring surfaces.

The markdown sources were copied from the pinned commit without editorial changes. The upstream npm package was not installed: these are agent instruction files, not a game runtime dependency. The project keeps its pinned Node 22.16.0 toolchain; no Node upgrade, runtime dependency, API key, paid service or Editor integration is introduced.

Do not update these files by tracking main implicitly. A future update must pin a new upstream commit, compare the complete file tree (including additions/deletions), review API compatibility against the installed PlayCanvas Engine, preserve the upstream license notice and rerun repository validation.