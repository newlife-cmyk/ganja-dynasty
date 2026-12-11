# Basse-Rive — première verticale physique intégrée

- **État :** intégrée dans le store, les sauvegardes et les projections du monde ; validation navigateur encore requise.
- **Version applicative :** `0.12.3-preview.15`.
- **Save version :** `14` (extension additive `physicalWorld.schemaVersion = 1`).
- **Modules :** `physicalWorldCore.ts`, `physicalWorldCommands.ts`, `physicalWorldFactory.ts`, `physicalWorldSpatial.ts`.

## Parcours joueur actuel

1. Dans Serre 7, la capsule de graines est un stack/entité `serre7-seed-capsule-01`, placé dans le monde à un transform persistant. E transfère le même ID dans `bud-backpack` si BUD est à portée.
2. Le bac de semis consomme une unité depuis le sac au moyen d'une commande `consume-item`, avec motif `planted:serre7-grow-tray`. Le flag de progression et la pousse visuelle existante sont mis à jour après succès de la commande.
3. Dans Basse-Rive, la palette de ferraille est l'entité `basse-rive-scrap-pile-01`. E la transfère vers le sac ; le stock HUD est calculé depuis le sac physique et l'inventaire legacy, sans écriture miroir pour ces IDs migrés.
4. À l'établi, BUD déplace physiquement deux ferrailles et une capsule vers le buffer d'entrée. Le work order réserve intrants, clé mécanique et place de sortie. Il attend deux ticks d'heure de simulation.
5. À chaque heure logique, le contrôleur d'automatisation de l'établi examine les work orders arrivés à échéance. Il appelle la commande autoritaire `complete-recipe`, consomme les intrants réservés, use la clé et crée le kit dans le buffer de sortie sans présence de BUD. Le kit reste visible sur le plateau jusqu'à une interaction de ramassage distincte.
6. Au relais, le même ID de kit quitte le sac et occupe le socket `basse-rive-relay-core-socket`. La projection du relais et la quête lisent l'état installé ; la récompense est attribuée après le commit de l'installation.

## Autorité des données

- État métier : `GameState.physicalWorld`.
- Sac : `bud-backpack`.
- Établi : `basse-rive-repair-bench` et ses buffers input/output/tools.
- Relais : socket `basse-rive-relay-core-socket`.
- HUD : projection du sac physique + inventaire legacy pour les matériaux non migrés. Il ne modifie pas les objets.
- Rendu : les meshes capsule, ferraille, buffer d'entrée/sortie et relais sont des projections de l'état physique.
- Temps : `advanceWorldHour()` avance le tick physique ; aucune échéance ne dépend du FPS.

## Migration de sauvegarde

L'extension est additive dans `SaveData.physicalWorld`, avec `schemaVersion: 1`; `SAVE_VERSION=14` reste inchangé. Les anciennes entrées `ferraille`, `capsule_graines`, `kit_reparation` sont transférées vers des stacks déterministes dans `bud-backpack`, avec provenance `legacy-inventory:v14` et `migration:physical-world-v1`. Les autres matériaux restent dans l'inventaire v14 jusqu'à leur migration dédiée. Les objets de quête/monde sont créés seulement si le flag legacy dit qu'ils n'ont pas déjà été collectés. Une sauvegarde contenant un snapshot physique invalide est rejetée et le mécanisme de backup existant peut être essayé.

## Tests et niveau de preuve

- `npm run check:physical-world-core` — 50 assertions.
- `npm run check:physical-world-commands` — 142 assertions.
- `npm run check:basse-rive-physical-loop` — 62 assertions headless de bout en bout incluant portée, identité, consommation, réservation, durée en ticks, fin automatique hors présence de BUD, absence de machine diagnostiquée, buffer de sortie, usure outil, socket et JSON save/reload.
- `npm run check:simulation-types` — TypeScript strict sur les modules de simulation.
- `store.ts` et `saveGame.ts` compilés en TypeScript strict avec une déclaration locale temporaire de Zustand, car les dépendances du dépôt ne sont pas installées.
- Tests Vitest ajoutés dans `src/tests/worldTransactions.test.ts`, `src/tests/progression.test.ts` et `src/tests/saveGame.test.ts`, mais non exécutés dans cette session.
- Pas de build Vite/Netlify ni de validation en navigateur exécutés : `npm install` n'a pas terminé dans l'environnement.

## Limites connues

- La migration ne concerne que `ferraille`, `capsule_graines`, `kit_reparation` et la clé d'atelier. Le reste de l'inventaire est encore legacy.
- Le contrôleur d'établi termine automatiquement cette recette de la première verticale. Il n'est pas encore raccordé au scheduler général de travailleurs : aucun PNJ ne sélectionne ni ne transporte actuellement ces intrants dans cette tranche.
- La pousse de Serre 7 est encore rendue à partir de l'ancien état de progression ; la généalogie complète `capsule → crop entity → lots récoltés` n'est pas migrée.
- Les meshes des ressources sont des représentations graphiques et non des rigid bodies individuels ; l'accès et la portée sont validés par le contexte spatial de domaine.
- La sauvegarde/reprise headless du sous-état physique est testée, mais aucun round-trip UI/navigateur n'a encore été observé.

## Prochaine tranche

Créer un `PhysicalItemCatalog` validé et un gateway de commandes commun, puis migrer une filière entière (récolte chanvre → lot → teillage → fibres/chènevotte/poussière → buffer → transport → réception) en branchant un worker autonome sur le même système de jobs. Les agrégats historiques doivent devenir des projections dérivées, pas un second stock.
