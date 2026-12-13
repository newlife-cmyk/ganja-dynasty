# Audit projet — architecture backend et état courant preview.42

## État actuel — preview.42

La v42 étend la maintenance physique spécialisée au four, au slaker et au broyeur. Les pièces de rechange sont des ItemEntity réelles du magasin fini ; chaque procédure utilise son outil, les compétences requises et un cycle de consignation/EPI. Le dispatcher les livre par A*, Mireille réserve et transporte les pièces, les consomme atomiquement puis restitue outil et kit. La résilience des quatre machines et la réparation du concasseur introduites en v41 restent préservées.

La base release courante est `0.12.3-preview.42`, sur la branche de travail dédiée à cette reprise. Le stock de maintenance est provisionné une seule fois ; aucune migration ne recrée les pièces consommées ou perdues. `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` restent inchangés. PlayCanvas demeure une route de laboratoire ; le renderer de production reste Three.js/R3F.

Les tests dédiés de maintenance passent (74 assertions concasseur, 190 procédures spécialisées), ainsi que la reconstruction ciblée et TypeScript strict simulation. Vitest complet, build Vite et navigateur/WebGL ne sont pas certifiés dans cet environnement faute de dépendances applicatives. Voir `BUILD_REPORT-v0.12.3-preview.42-industrial-maintenance-procedures.md`.

## Portée et base

Audit source mis à jour sur `0.12.3-preview.15`, branche `feature/playcanvas-engine-migration-preview14`, après intégration de la première verticale physique. Le noyau `physicalWorld` est désormais branché au store, aux projections capsule/ferraille/établi/relais et au sous-schéma de sauvegarde v14. Cette intégration n'est pas une migration universelle : inventaire legacy, PNJ, autres ateliers, marchés et filières restent à raccorder. Aucun remplacement du renderer ni backend serveur distant n'a été exécuté.

## Stack actuelle

- React 19, TypeScript, Vite 7, Zustand 5.
- Jeu principal : Three.js 0.186, React Three Fiber 9.4, Drei 10.7, Rapier 2.2.
- Candidat renderer : PlayCanvas Engine 2.24.4 derrière `?renderer=playcanvas-preview`; prototype isolé.
- Simulation métier : modules TypeScript dans `src/simulation/`, actions globales dans `src/core/store.ts`.
- Sauvegarde locale : `SAVE_VERSION=14`, `localStorage` et migrations successives.
- Backend distant/multijoueur : absent ; le jeu reste solo/local.

## Maturité des systèmes

| Domaine | État observé | Manque principal |
|---|---|---|
| RPG/HUD/dialogues/quêtes | Actif partiel | quête générique à branches et objectifs d'interaction typés à construire. |
| Monde 3D historique | Actif | profondeur et cohérence visuelle/physique à développer ; renderer principal Three/R3F. |
| PlayCanvas | Prototype/laboratoire | monde gameplay, physics, colliders, PNJ, UI et mêmes tests que runtime historique non portés. |
| Inventaire BUD | Actif hybride / migration partielle | Les IDs ferraille/capsule/kit sont dans `physicalWorld` et `bud-backpack`; le HUD les projette. Les autres items restent `InventoryStack { id, count }`. |
| Ledger matière | Actif partiel | quantités par dépôt et réservations pour certains matériaux ; ne gère pas tout item/outil/objet du monde. |
| Lots/provenance | Prototype pur | `materialLots.ts` valide les lots/transfos mais n'est pas l'autorité de toutes recettes, sauvegardes et chaînes logistiques. |
| Interactions | Actif partiel | Capsule/ferraille/établi/relais passent par des commandes physiques typées et validations spatiales dédiées. Les autres interactions restent spécifiques au store ; pas encore de gateway/registre d'affordances universel. |
| Store global | Actif | Zustand rassemble projections, états et actions métier spécifiques ; séparation domaine/commande à renforcer. |
| Workforce/routines | Actif partiel | recrutement, postes, horaires, tâches et trajets sont présents ; capacité cargo, outils portés et transfert d'IDs ne sont pas universels sur tous les jobs. |
| Bâtiments/ateliers | Actif partiel | bâtiments, recettes, commandes et quelques buffers existent ; définition de fonction/ports/sockets et cycle complet de tout objet non généralisés. |
| Économie/marchés | Actif partiel | agrégats historiques et ledger physique coexistent ; une filière doit migrer avec tous ses lecteurs pour garder une seule autorité. |
| Transport | Actif partiel | certaines exportations et mouvements de chariots sont transactionnels ; cargos ne couvrent pas encore tous les items et contrats. |
| Persistance | Actif local v14 + snapshot physique v1 | `SaveData.physicalWorld` est sérialisé/migré et validé pour la verticale ; les autres tâches/cargos ne sont pas encore tous représentés par ce schéma. |
| Serveur authoritative | Absent | aucune room/instance de simulation distante ; ne pas confondre noyau autoritaire local et serveur réseau. |

## Défauts architecturaux à résoudre

1. **Identité objet insuffisante :** l'inventaire `id + count` ne distingue pas deux outils, qualités, usures, lots ou propriétaires différents.
2. **Localisation non universelle :** une quantité dans un ledger n'est pas nécessairement reliée à l'objet/stack que BUD ou un PNJ peut ramasser et transporter.
3. **Mutations spécifiques :** la nouvelle verticale passe par des commandes physiques, mais ses interactions restent orchestrées par des actions store dédiées ; le gateway/catalogue d'affordances générique manque.
4. **Sources d'autorité mixtes :** économie agrégée, ledger et prototype de lots coexistent ; migration doit être faite domaine par domaine, jamais en double écriture.
5. **Automation incomplète :** le worker choisit et exécute certains jobs, mais la prise réelle d'intrants, les outils, les conteneurs, la capacité de charge, les buffers et la livraison ne sont pas une règle générique unique.
6. **Persistance locale historique :** localStorage v14 ne suffit pas à lui seul au modèle monde détaillé visé ; IndexedDB est une cible, non une technologie active aujourd'hui.

## Architecture retenue

- Monolithe modulaire TypeScript côté navigateur, noyau métier local autoritaire en solo et testable hors React/renderer.
- `CommandGateway` : commande typée, validation, transaction atomique, reçu idempotent, événements métier.
- `ItemDefinition`, `ItemEntity`/stack, `ContainerEntity`, emplacement monde unique, lots et provenance ; mêmes IDs aux frontières du monde, sac, PNJ, machine, cargo et marché.
- Scheduler déterministe indépendant de RAF ; les systèmes ont des cadences propres et simulation multi-échelle. LOD change la fréquence/présentation, pas les résultats économiques.
- UI, HUD, audio et renderer sont des projections ; aucun clic ou mesh ne crée un item.
- IndexedDB sera étudiée pour le monde persistant, après migration additive v14 et backup. Aucun serveur Colyseus/Nakama n'est requis en mode solo.
- Ne pas ajouter bitECS avant benchmark et besoin démontré ; architecture data-oriented sans couplage prématuré.

## Renderer et performance

Three/R3F reste le renderer principal; PlayCanvas est le candidat de migration. La capture preview.10 (~49.9 FPS moyens dans une configuration déterminée) a montré un pic de coût à l'apparition de 40 PNJ ; elle ne sert pas de benchmark comparatif entre moteurs. Toute décision doit utiliser même scène, caméra, viewport, durée, nombre d'IA et machine. WebGL2 reste le fallback matériel de référence.

## Matrice des automatisations cible

`docs/architecture/world-item-automation-matrix.md` détaille, pour chaque domaine (ramassage, inventaire, loot, outils, récolte, agriculture, stockage, ateliers, construction, jobs PNJ, transport, marché, contrats, quêtes, ménages, recyclage, météo, simulation régionale), le déclencheur, les entités/IDs, les réservations, les flux physiques, les événements et les blocages/récupérations. La matrice est un contrat cible ; le code doit migrer domaine par domaine.

## Données de contenu et intégrité des catalogues

`docs/architecture/content-catalog-and-recipe-contracts.md` définit les contrats cibles `ItemDefinition`, `RecipeDefinition`, `BuildingDefinition/Instance`, `JobDefinition`, `InteractionProfile` et `Quest/Event`. Les définitions de catalogue ne créent pas de stock ; les items actifs ont une source, un usage/débouché explicite et une instance localisée. Les validations de catalogue correspondantes restent à implémenter.

## Première verticale de migration

`ferraille visible → pickup → sac ContainerEntity → réservation → craft au poste → kit physique → transfert → installation au relais → événement de quête/récompense`. Cette verticale doit prouver identité unique, portée/accès, capacité, transaction, idempotence, save/reload et rendu read-only avant de généraliser aux milliers de matériaux et aux jobs autonomes.

## Preuves et limites

- `npm run check:skills` : valide le frontmatter et les chemins des 28 skills canoniques après mise à jour.
- Les validations docs, TypeScript strict simulation, tests ciblés, Vitest, build Vite, Netlify et navigateur doivent être listés séparément dans `CHECKS.md` après exécution réelle.
- Les documents d'architecture, prompts et skills définissent une cible. Ils ne signifient pas que `ItemEntity`, `CommandGateway`, `IndexedDB` ou le serveur réseau sont déjà implémentés.

### Première tranche exécutable ajoutée

`src/simulation/physicalWorldCore.ts` et `src/simulation/physicalWorldCommands.ts` forment les premiers modules purs testés. Le noyau couvre les transferts et la protection de capacité de sortie (50 assertions) ; les commandes couvrent dépôt/consommation/installation, réservations, démarrage/annulation/complétion des work orders, outillage/durabilité, bilan matière et provenance (142 assertions). Ils ne remplacent pas l’inventaire BUD, le ledger ou le store et ne sont pas encore visibles dans le runtime du jeu.


## Première verticale physique runtime — état courant

Consulter `docs/architecture/basse-rive-physical-repair-slice.md` pour le parcours exact. Résumé :

- Capsule de Serre 7 et ferraille de Basse-Rive sont des ItemEntity localisées ; ramassage vers `bud-backpack` conserve l'ID.
- Le HUD additionne le sac physique et l'inventaire historique sans écrire un second stock pour les IDs migrés.
- L'établi possède buffers d'entrée/sortie/outils ; le work order réserve les matières, la clé et la capacité de sortie ; deux ticks logiques sont requis ; le kit existe dans le buffer jusqu'à ramassage.
- L'installation déplace le même kit dans le socket du relais ; la quête/récompense est appliquée après succès.
- Save v14 est étendu de manière additive via `physicalWorld.schemaVersion=1`; migration legacy partial stack évite de re-spawn le même reliquat dans le monde.
- Limites : le contrôleur automatique de station n'est pas un PNJ qui collecte ou transporte les intrants ; pas encore de job worker autonome relié à ce noyau ; la pousse Serre 7 reste une projection de flag ; aucune validation navigateur.

## Transporteur physique PNJ — nouvel état de l'audit

La première course PNJ physique est maintenant intégrée, sans remplacer le workforce général : `startQuest('district_relay')` peut affecter Mireille au pallet de ferraille, elle suit un trajet A* persisté, prélève l'ItemEntity réservé dans son panier, puis le dépose dans le buffer de réparation. Le store reflète son état de travail et `VillagerAvatar` affiche un cargo dérivé du même itemId. `advanceWorldHour` orchestre la progression sur tick logique ; la scène n'est qu'une interpolation.

Le flux de quête est maintenant raccordé à sa vraie recette : Mireille livre les pièces ; BUD doit apporter une capsule réelle de Serre 7 ; l'établi démarre un work order, consomme ses réservations à l'échéance, produit un kit sur le plateau ; BUD transporte ce même kit dans son sac et l'installe dans le socket. La quête n'est complète qu'après installation.

Tests headless supplémentaires : `check:physical-courier` (62), `check:physical-courier-store` (23). Les deux couvrent route/transaction/save JSON, cargo, capacité bloquée/retry, split stack, même item jusqu'à livraison, recette et socket. Le code accepte les stacks partiels : le worker suit le child stack et le reliquat reste à la source. L'invariant completed vérifie l'événement de livraison historique pour autoriser consommation/vente ultérieure de l'item.

État non implémenté : scheduler générique branché à tous les `workTask`/40 résidents, réservations de capacité concurrente des destinations, replanification obstacle dynamique, retour et planification multi-courses, tous les autres items physicalisés. Vite/Vitest/Netlify/browser pas validés dans cet environnement.


## Mise à jour de reprise — preview.18 (service alimentaire physique)

La dernière tranche ajoute `src/simulation/physicalHouseholdFood.ts` et branche des garde-manger ContainerEntity pour les foyers Basse-Rive. Le planificateur émet des demandes depuis les seuls stocks ItemEntity de la cuisine/étal ; le dispatcher transporte l'identité réelle ; à l'heure de repas, `executeConsumeItem` retire le lot du garde-manger et écrit `FoodConsumed`. Basse-Rive est exclue du vieux service agrégé pain/rations en parallèle. Les résidents physiques deviennent la source de vérité pour faim/santé/repas projetés dans la communauté.

Les aliments produits peuvent déclarer `shelfLifeTicks` et `nutrition`; une galette expirée est transformée, sans supprimer son ID, en intrant organique compostable avec événement `FoodSpoiled`. La sauvegarde reste additive v14 / physicalWorld v1. Validations dédiées `check:physical-household-food` (26 assertions) et `check:physical-household-food-store` (13 assertions) couvre pantries, demande, transport, dépôt, consommation, péremption et invariants.

**Limites actuelles :** garde-manger backend non encore représenté par des meshes interactifs ; position d'acteur résident au domicile est une ancre logique de ce prototype, pas encore synchronisée avec ses déplacements visuels ; aucun mouvement/animation repas ; ration coopérative non facturée au ménage ; déchet alimentaire non encore pris par le composteur. La clientèle autonome et le marché dynamique ne sont pas implémentés.

**Preuves exécutées pendant la reprise :** `check:simulation-types`; `check:physical-household-food` 23; `check:physical-world-core` 50; `check:physical-world-commands` 142; `check:physical-hauling-scheduler` 11; `check:physical-workstation-supply` 27; `check:physical-hemp-seed-chain` 33; `check:physical-hemp-market` 38; `check:physical-agriculture` 47; `check:physical-agriculture-store` 41; `check:skills` 31 skills; `check:docs` initial 240 liens; `check:version` 5/5. `check:skills` a expiré lors d'une chaîne longue, puis est repassé isolément. Aucun Vite/Vitest/Netlify/navigateur n'a été validé.
