# Build report — automatisation physique de Basse-Rive

- **Date :** 11 décembre 2026
- **Version applicative :** `0.12.3-preview.15` (inchangée)
- **Save version :** `14` (snapshot physique additif `schemaVersion=1`)
- **Branche :** `feature/playcanvas-engine-migration-preview14`
- **Base de travail :** `526f27efaa5b1dccea8b28b52e9a4c89f5848170`
- **Nature :** extension runtime de la première verticale Basse-Rive/Serre 7.

## Résumé

La première quête physique n'exige plus que BUD revienne à l'établi pour valider la recette. Un ordonnanceur du domaine avance le tick physique puis les stations autorisées essaient de terminer leurs ordres arrivés à échéance. La station de réparation utilise un acteur système `automation:basse-rive-repair-bench`, déclaré dans le snapshot physique. Il n'est ni un PNJ, ni un objet rendu, ni une règle du render loop.

Le commit automatique utilise la commande `complete-recipe` existante : il consomme les mêmes identifiants d'intrants, applique l'usure de la clé, libère les réservations, crée un item kit dans le buffer et publie le reçu/l'événement métier. Si l'acteur d'automatisation manque, le job reste `running` et le diagnostic `AUTOMATION_ACTOR_MISSING` est rapporté ; aucun objet de sortie n'est créé.

Le visuel de l'établi lit le statut du work order, montre la clé du conteneur d'outils et anime cette représentation pendant la production. La sortie représente seulement les items réellement présents dans le buffer. Le renderer n'effectue aucun commit.

## Fichiers principaux

- `src/simulation/physicalWorldAutomation.ts` : tick déterministe et commit automatique des jobs arrivés à échéance, ordre stable par `dueTick` puis `id`.
- `src/simulation/physicalWorldFactory.ts` : acteur contrôleur persistant à la position de l'établi.
- `src/simulation/physicalWorldSpatial.ts` : autorisation explicite du contrôleur pour cette station ; accès outil/intrants borné au buffer d'entrée de la machine.
- `src/simulation/physicalWorldCommands.ts` : le commit accepte soit le propriétaire du work order soit un responsable explicitement autorisé par le contexte.
- `src/core/store.ts` : `advanceWorldHour()` utilise le scheduler ; `addItem/removeItem` refusent de recréer les trois définitions migrées (`ferraille`, `capsule_graines`, `kit_reparation`) dans l'inventaire `id + count`.
- `src/world/GreenDistrict.tsx` : projection de la clé et activité visuelle de l'établi depuis les items/réservations/work orders réels.
- `tools/verify-basse-rive-physical-loop.mjs` : test headless qui couvre la chaîne complète, la sauvegarde d'un job actif, BUD éloigné, auto-complétion, sortie, socket et cas d'acteur machine absent.

## Contrôles exécutés

| Contrôle | Résultat |
|---|---:|
| `check:basse-rive-physical-loop` | 62 assertions |
| `check:physical-world-core` | 50 assertions |
| `check:physical-world-commands` | 142 assertions |
| `check:simulation-types` | TypeScript strict OK |
| TypeScript strict ciblé store/save avec stub Zustand | OK |
| Helpers legacy `addItem/removeItem` bloqués pour les définitions migrées | test Vitest ajouté ; non exécuté (Vitest absent) |
| `check:skills` | 28 skills valides |
| `check:docs` | 226 liens locaux, 118 fichiers Markdown, 0 cassé |
| Routes / géométrie | 296 / 900 assertions |
| Trajets résidents | 754 assertions, 40 trajets |
| Emploi / workforce autonome | 110 / 78 assertions |
| Ateliers / marché / shipments / export régional | 47 / 13 / 22 / 56 assertions |
| Food production | 15 jours, 1 665 repas, 0 pénurie |
| Textile chain | 39 assertions |
| Resilience | 120 jours, 13 320 repas, 0 pénurie |
| Workshop incidents | 69 assertions |
| Renderer integrity / version / PlayCanvas preview | 43 / 5 / 42 assertions |

## Blocages et limites

- `npm test` n'a pas démarré : `vitest: not found`.
- `npm run build` n'est pas validé : les dépendances React, Zustand, Three, Vite et leurs types ne sont pas installées. Les erreurs de typage induites par modules absents ne sont pas interprétées comme des régressions de la feature.
- `npm install --no-audit --no-fund` a expiré après 120 secondes lors de cette session ; aucun lockfile reproductible n'a été créé.
- Aucun build Netlify ni test navigateur n'a été exécuté. La compilation headless et les validateurs statiques ne prouvent pas le runtime WebGL.
- Le contrôleur de station ne remplace pas un PNJ : collecte, transport des items par un travailleur, affectation et hauling out restent à raccorder au workforce scheduler. Les helpers historiques d'inventaire ne peuvent plus créditer/débiter les trois définitions migrées ; les autres définitions restent sur le système legacy jusqu'à migration.
- Seuls les IDs `ferraille`, `capsule_graines` et `kit_reparation` sont migrés dans cette verticale ; l'inventaire des autres objets reste hybride/legacy.

## Suite

1. Restaurer les dépendances ; exécuter Vitest et Vite.
2. Valider navigateur le parcours, les sauvegardes et l'auto-complétion lorsque BUD quitte la zone.
3. Ajouter un catalogue d'items versionné et un Command Gateway commun.
4. Raccorder un PNJ au même work order : prise de matières réservées, portage des mêmes IDs, route, accès au poste et dépôt de l'output. Aucun second scheduler ni téléportation.
