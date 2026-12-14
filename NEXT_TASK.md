# NEXT TASK — Dispatch physique des lots de compost contaminés vers la quarantaine

## Décision actuelle
- Projet : `0.12.3-preview.47`.
- Branche de production : `feature/playcanvas-production-migration`.
- Branche de travail prévue : `fix/physical-compost-quarantine-dispatch`.
- Renderer par défaut : Three.js/R3F/Drei/Rapier ; PlayCanvas reste en migration.
- Sauvegarde : `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1`.

## État observé
- `registerPhysicalCompostBatchesFromEvents` crée un registre de lots à partir des vrais événements `RecipeCompleted`.
- Les grades contaminés/non conformes sont marqués `stage='quarantined'` et `advancePhysicalOrganicCompostWorkers` refuse déjà de leur affecter un ordre de retournement/hydratation.
- L'ItemEntity reste néanmoins dans le buffer de sortie du composteur `PHYSICAL_COMPOST_OUTPUT_ID`. Il n'existe pas de conteneur physique dédié qui l'isole du stock amendement.
- Le dispatcher physique/A* et ses reçus, réservations, capacité et save/load existent déjà. Il faut les réutiliser, pas créer un second système de transport.

## Objectif de la tranche
Déplacer les lots dont le batch est `quarantined` vers un bac dédié, visible et de capacité finie, par le même système de hauling que les autres stocks de Basse-Rive.

1. Ajouter l'infrastructure additive d'un bac de quarantaine compost **vide** sur monde neuf et en migration v14; ne jamais y générer de déchet.
2. Construire des demandes de hauling déterministes depuis le buffer compost vers ce bac, seulement pour les ItemEntity dont le batch persistant est `quarantined`.
3. Dispatch via `HEMP_LOGISTICS_DISPATCHER_ID`, route A*, réservation de la quantité et de la capacité; pas de téléportation.
4. Transférer le même ItemEntity (ID, lot, provenance, quantité, humidité/masse, condition/owner) sans le détruire, consommer, composter ou recréer.
5. Ne jamais créer une demande si le lot est déjà dans le bac ou si un job existe déjà. Si le bac est plein ou le chemin bloqué, conserver l'item à sa source avec un diagnostic et permettre la reprise après libération de capacité/route.
6. Les ouvriers de compost continuent à refuser les lots quarantined même lorsqu'ils sont rangés dans le bac.

## Skills et sources
Résoudre `physical-compost-quarantine-dispatch` via `npm run skills:resolve -- --task=physical-compost-quarantine-dispatch`. Lire chaque Skill/module listé dans `skills/TASK_ROUTING.json` et enregistrer le reçu complet dans `skills/ACTIVE_TASK.json`.

## Invariants / hors périmètre
- Aucun item ni stock de rebut gratuit; aucun effacement d'ItemEntity.
- Pas de mélange avec le compost conforme ni de consommation par une recette.
- Pas de ledger parallèle, ni registre de quarantaine redondant si les lots, jobs et reçus existants suffisent.
- Pas de changement des recettes, grades, règles de maturation ou traitement du combustible du four (filière distincte).
- Aucun changement de `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1`, dépendances ou renderer par défaut.
- Portée Basse-Rive seulement; pas de dispatch global multi-région.

## Validation / Done
- Test d'un lot quarantined réel généré par une recette : demande stable, job A*, transfert du même ItemEntity vers le bac.
- Test du bac plein : aucune perte/consommation; la demande reste diagnostiquée/différée.
- Test de reprise après espace libéré et après JSON save/load, sans second transfert ni événement double.
- Test qu'un batch quarantined reste exclu des workers et des recettes compost même après déplacement au bac.
- `check:physical-organic-compost-management`, `check:physical-organic-compost-workers`, `check:physical-organic-compost`, tests A*/hauling, `check:skills`, `check:docs`, Vitest complet, TypeScript strict, Netlify build/HTTP smoke et CI navigateur si les fichiers PlayCanvas sont touchés.
