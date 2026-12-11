# Ganja Dynasty

**Version source :** `0.12.3-preview.12` — corrections bâtiments/charrettes, mutualisation géométries PNJ et refonte HUD. **Aucun build de production n'est déclaré validé dans cette tranche.**

Ganja Dynasty est un RPG 3D navigateur et une simulation de communauté, d'agriculture et d'industrie articulés autour du chanvre, des fibres, des matériaux et de la filière CBD fictive. L'ambition est un monde vivant qui combine le rôle du joueur, l'autonomie des habitants, l'organisation du village, les champs, les ateliers, la logistique, le commerce et la progression.

## Démarrer en 60 secondes

```bash
npm install
npm run dev
```

Build local : `npm run build`. Préparation Netlify : `npm run build:netlify`. Contrôles de code : `npm run check:all`.

## Pour reprendre le projet sans relire tout le dépôt

1. [`MEMORY.md`](MEMORY.md) — mémoire tampon actuelle (référence d'entrée courte).
2. [`NEXT_TASK.md`](NEXT_TASK.md) — tranche suivante et critères d'acceptation.
3. `npm run context` — version, commit, delta Git et fichiers modifiés.
4. [`AGENTS.md`](AGENTS.md) — règles de travail IA.
5. Charger seulement le ou les deux Agent Skills pertinents dans `skills/*/SKILL.md`.

## Architecture technique

React 19 · TypeScript · Vite 7 · Three.js · React Three Fiber/Drei · Rapier · Zustand. Les contrats et modules actuels sont décrits dans [`ARCHITECTURE.md`](ARCHITECTURE.md) et [`docs/architecture/current-system-map.md`](docs/architecture/current-system-map.md).

## Systèmes à connaître

- Deux zones actuellement jouables : Serre 7 et Basse-Rive / monde régional.
- Un joueur RPG, des PNJ, emploi/recrutement, horaires, commandes persistantes, ateliers, stocks, routes et économie régionale.
- 40 résidents référencés par les tests de trajet et les validations de travail.
- Navigation piétonne locale A* et réseau routier régional ; navmesh foule complet encore à décider.
- Filières chanvre déjà partielles ; autorité des stocks et traçabilité à étendre.
- Préchargement preview.11 : code des zones, 24 textures PBR, GLB et images intégrées, logo et polices avant le Canvas ; compilation shaders avant déverrouillage.

## Références de conception

- ASKA : horaires, besoins, compétences, affectations et priorités d'un village vivant.
- Bellwright : champs libres, rotations, labours, alimentation animale, fumier, attelages et plafonds de stock.
- Ostriv : implantation organique, familles de bâtiments, routes, saisons, rotations et commerce.
- Farmer's Dynasty : agriculture, rénovation, exploration et progression RPG.

Les références de veille et choix de bibliothèques sont dans [`docs/research/open-world-settlement-and-browser-tech-review.md`](docs/research/open-world-settlement-and-browser-tech-review.md). Elles guident la conception sans prétendre que ces systèmes sont déjà implémentés.

## Vérification

```bash
npm run check:skills
npm run check:docs
npm run check:startup-preload
npm run check:adaptive-graphics
npm run check:runtime-diagnostics
npm test
npm run build
```

Voir [`CHECKS.md`](CHECKS.md) pour les commandes, les niveaux de preuve et les limites de l'environnement.

## Historique

Les rapports, notes de versions, anciens prompts et notes de vérification ont été déplacés sous [`docs/archive/`](docs/archive/). Leur contenu est conservé mais ils ne sont plus les instructions de démarrage. Aucun historique n'est supprimé.
