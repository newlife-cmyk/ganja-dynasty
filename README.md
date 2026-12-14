# GANJA DYNASTY

**Version :** 0.12.3-preview.47  
**Branche de migration moteur :** feature/playcanvas-production-migration  
**Renderer cible :** PlayCanvas Engine 2.24.4  
**Sauvegardes :** SAVE_VERSION=14 · physicalWorld.schemaVersion=1

Ganja Dynasty est un RPG médiéval en monde ouvert, avec construction de village, survie, agriculture, transformation du chanvre, économie locale, ateliers, logistique et simulation de communauté. Le renderer ne possède jamais l'autorité sur les stocks, jobs, transactions, ItemEntity ou sauvegardes.

## Décision moteur

PlayCanvas est maintenant la cible officielle du renderer de production. La migration complète est développée sur la branche feature/playcanvas-production-migration. Le renderer Three.js/R3F/Drei/Rapier demeure temporairement disponible dans le projet comme référence visuelle et solution de repli jusqu'à parité fonctionnelle complète.

**Le renderer par défaut de main n'est pas encore basculé.** Ne pas fusionner la migration ni retirer Three/R3F/Rapier avant que les critères de parité de docs/adr/0004-playcanvas-renderer-migration.md soient tous PASS.

## Portage actuel

La branche PlayCanvas comprend le runtime AppBase, WebGPU/WebGL2, PBR/IBL, ciel/ombres/post-effects, batching, snapshot read-only depuis Zustand/PhysicalWorld, layout régional réel (routes, bâtiments, ateliers, parcelles, forêt et obstacles), ainsi qu'un premier contrôleur Bud sous Ammo avec capsule, caméra troisième personne, clavier/gamepad, sprint et saut.

Les tests snapshot/layout/mouvement/persistance, la suite Vitest, TypeScript strict et le build Netlify réel ont passé sur la dernière exécution CI. Le test Chromium du corps Ammo (marche, saut, atterrissage) est en cours. Les silhouettes Bud/PNJ/cultures et les shells de bâtiments sont encore des proxies ; le rig complet, les animations PNJ, interactions, portes/colliders détaillés, charrettes, HUD/dialogues, transitions, streaming et save/load restent à porter.

## Sauvegardes et autorité

SAVE_VERSION=14 et physicalWorld.schemaVersion=1 restent inchangées. La simulation TypeScript/Zustand demeure l'autorité. Les snapshots PlayCanvas sont read-only, les inputs du joueur écrivent dans l'acteur persistant bud au moyen d'une action du store, et A* reste l'oracle de déplacement et de transport.

## Démarrage local

```bash
npm ci --include=dev
npm run dev
```

Pour ouvrir la scène PlayCanvas de migration, utiliser la route de preview avec le paramètre renderer=playcanvas-preview.

Validation :

```bash
npm run context
npm run check:skills
npm run check:playcanvas-world-snapshot
npm run check:playcanvas-world-layout
npm run check:playcanvas-player-movement
npm test -- --reporter=dot
npx tsc -b --pretty false
npm run build:netlify
```

Le workflow de migration est .github/workflows/playcanvas-production-migration.yml. Le test physique en Chromium est .github/workflows/playcanvas-player-runtime.yml.

## Suite de la migration

Voir NEXT_TASK.md pour la prochaine tranche de joueur, PNJ, colliders/interactions, charrettes/physique, UI, transitions, sauvegardes et critères d'acceptation. Lire AGENTS.md, MEMORY.md et les skills dans skills/TASK_ROUTING.json avant chaque tranche.
