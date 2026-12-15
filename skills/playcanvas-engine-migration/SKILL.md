---
name: playcanvas-engine-migration
description: "À utiliser pour migrer et développer le rendu 3D GANJA DYNASTY vers PlayCanvas, WebGPU/WebGL2, PBR, lumière, ombres, batching, instancing, assets GLB et synchronisation avec les systèmes métier React/Zustand."
---

# PlayCanvas Engine Migration

## Sources à lire

- `../../docs/art-direction/visual-production-bible.md`

- `../../AGENTS.md`, `../../MEMORY.md`, `../../NEXT_TASK.md`
- `../../docs/adr/0004-playcanvas-renderer-migration.md`
- `../../docs/research/browser-engine-rendering-decision-2026-12.md`
- `../asset-pipeline/SKILL.md`
- `../world-rendering-and-performance/SKILL.md`
- `../engine-runtime-device-and-renderer-parity/SKILL.md`

## Contract migration

1. PlayCanvas 2.24.4 est pin exact pour la sandbox; toute mise à jour exige une passe release/benchmark.
2. Garder WebGPU comme tentative prioritaire et WebGL2 comme fallback. Enregistrer le backend réellement créé; ne jamais déduire le succès de WebGPU depuis le navigateur.
3. React continue à posséder l'UI. PlayCanvas possède le canvas, sa scène visuelle et le lifecycle GPU. Zustand/simulation restent sources de vérité.
4. Aucun composant renderer ne crée d'argent, de stock, de travail ou de récompense. Les mesh visibles projettent les entités simulées.
5. Un `Asset` partagé a un owner explicite. Le déchargement d'un quartier ne peut pas détruire une texture ou un GLB encore utilisé ailleurs.
6. Les transforms conservent 1 unité = 1 mètre, Y up, Z forward. Les GLB doivent garder leurs axes et pivots documentés.
7. Le plafond `GraphicsDevice.maxPixelRatio` est défini après `AppBase.init`; ensuite le canvas est redimensionné et le ratio réel est lu depuis le backbuffer, pas seulement depuis le target.
8. Les colliders et les points d'accès ne sont pas générés depuis les meshes de rendu à chaque frame. Ils ont des données explicites et restent indépendants des LOD.
9. L'ancienne scène reste disponible jusqu'à ce que le portage des zones et la matrice d'acceptation aient passé les critères de l'ADR 0004.

## Art direction et qualité

Lire la bible de production visuelle avant la création ou le remplacement d'un asset. La qualité finale dépend autant des modèles, UV, matériaux, terrain, végétation et animations que du moteur.

- Directional sun partagé, IBL/HDR, ambient fill contrôlé et fog atmosphérique.
- Garder les ombres solaires actives sur GPU compatible. Low: une cascade basse résolution; balanced: deux cascades; high: jusqu'à quatre. Pas d'ombre castée par toutes les lanternes/omnis.
- TAA/SSAO/Bloom/DoF sont pilotés par CameraFrame et activés selon le budget; pas de DOF permanent pendant le gameplay.
- PBR: base color sRGB, normal/roughness/metalness/AO en data. Mesurer la mémoire et la fidélité avant KTX2/Basis/Draco/Meshopt.
- Batching pour statiques par matériau et chunk; instancing pour plantes, arbres, outils répétés. Garder le culling spatial utile; ne pas fusionner toute la ville en un seul mesh.
- HLOD / streaming de cellules de quartier : les PNJ distants conservent leur présence simulée, même quand leur mesh est simplifié ou absent.

## Quality gates

- Vérifier GLB réel, matériaux, textures, animation, scale et pivots dans PlayCanvas.
- Tester WebGPU, WebGL2 fallback, création de device refusée, perte/restauration du contexte.
- Captures de référence sur la même caméra/scène/duration/viewport/GPU, et comparer FPS moyen, p50/p95 frame, draw calls, triangles, texture count, DPR et mémoire.
- Tests spatial pour routes, portes, collisions et charrettes restent obligatoires après migration.
- Aucune déclaration de migration complète avant build TypeScript + Vitest + Netlify + runtime browser.

## Commandes ciblées

- `node tools/verify-playcanvas-migration.mjs`
- `npm run check:skills`
- `npm run check:docs`
- `npm run build`

Le validateur migration est statique; il ne prouve ni le rendu, ni le backend GPU, ni le FPS. Les tests navigateur sont obligatoires pour la sortie renderer.

## Frontière de simulation

PlayCanvas n'est qu'un adaptateur de rendu. Aucun ECS PlayCanvas, script de mesh, component engine ou callback de frame ne devient propriétaire des inventaires, tâches, stocks, interactions ou sauvegardes. Les interactions remontent des `entityId` vers le Command Gateway partagé. Valider la parité à moteur remplacé. Lire [authoritative-gameplay-backend](../authoritative-gameplay-backend/SKILL.md).

## Matrice universelle des items et automatisations

Consulter obligatoirement [`world-item-automation-matrix.md`](../../docs/architecture/world-item-automation-matrix.md) et appliquer le contrat backend et items physiques pour tout flux qui traverse ce domaine. PlayCanvas lit des snapshots des entités métier ; `renderInstance → entityId` doit être conservé sans que le moteur devienne propriétaire des stocks/jobs.


## Cycle de vie du device et parité

Lire obligatoirement [engine-runtime-device-and-renderer-parity](../engine-runtime-device-and-renderer-parity/SKILL.md) pour toute modification du boot, device WebGPU/WebGL2, Ammo/physics backend, resize/DPR, asset upload, shaders, restore/lost context, teardown ou validation de parité. Le statut `ready` ne peut être émis avant une vraie frame stable et les dépendances requises.


## Bootstrap AppBase et assets de préchargement

- `AppOptions.batchManager` est obligatoire pour ce runtime standalone : affecter `pc.BatchManager` avant `app.init(options)`.
- Vérifier `app.batcher` avant `addGroup`; l'erreur doit identifier explicitement le gestionnaire absent.
- Chaque texture du manifeste PBR doit être décodable et versionnée dans Git. Une génération d'asset nécessaire au runtime ne peut pas rester uniquement dans le workspace CI : générer, vérifier le PNG (dimensions, mode, décodage), committer l'asset et faire échouer le smoke si les 31 ressources ne sont pas chargées.
- Le navigateur Playwright doit distinguer `ready`, `warming up` et `error`; le texte UI localisé `warming up` ne doit pas être confondu avec la phase littérale `ready`.

## Profil GPU logiciel et tronc stable — preview.48

- L'identification GPU est best-effort : SwiftShader, llvmpipe, softpipe, Microsoft Basic Render Driver et WARP déclenchent Low et DPR <= 0.60.
- Si le navigateur masque le nom GPU, deux fenêtres consécutives à FPS <= 10 et P95 >= 80 ms déclenchent Low après les images de chauffe minimales.
- Le profil logiciel réduit shadow map, IBL/haze, TAA et bloom coûteux ; les GPU matériels gardent les ombres solaires.
- Le tick, jobs, quantités, ItemEntity, réservations, monnaie, économie et A* restent autoritaires dans TypeScript/Zustand.
- `main` est le seul tronc stable ; les PR `work/*` ou `fix/*` sont courtes, après validation elles fusionnent vers `main` et ne deviennent pas des branches de preview durables.
