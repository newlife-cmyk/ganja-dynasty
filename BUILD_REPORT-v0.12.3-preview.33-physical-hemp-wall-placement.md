# Build report — Ganja Dynasty v0.12.3-preview.33 — physical hemp-lime wall placement

## Base et portée

- Base réelle : archive Git de la preview.32, HEAD parent `dfef7ea9f813f4d997a4ff974f533f610d6192cc`.
- Branche : `feature/playcanvas-engine-migration-preview14`.
- Version app : `0.12.3-preview.33`.
- `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1` conservés.
- Portée : transaction de pose d’un ItemEntity de bloc curé et module mural de démonstration 4×2. La carrière et le four à chaux sont volontairement hors de cette tranche.

## Implémentation

- `physicalWorldCore.ts` : ajout de `PhysicalConstructionSite`, statuts planned/in-progress/complete, événement `ConstructionBlockPlaced`, codes d’erreur dédiés et invariants entre nombre de sockets, IDs installés, profil du bloc, conteneur de chantier et statut.
- `physicalHempConstruction.ts` : migration additive du chantier de Basse-Rive et de ses huit sockets. Le compteur est recalculé depuis les sockets occupés ; les stocks restent vides.
- `physicalHempConstructionLayout.ts` + `physicalWorldSpatial.ts` : emprise du mur intégrée au catalogue d’obstacles piétons. Le point d’accès est distinct ; la ligne de vue vers le socket ignore uniquement l’obstacle du propre module.
- `physicalWorldCommands.ts` : `executePlaceConstructionBlock` vérifie command ID/replay, version monde, site incomplet, dépôt autorisé, socket libre et déclaré, ItemEntity précis (définition, quantité, condition, tag, profil `cured`), accès, portée, ligne de vue, capacité de placement et absence de réservation. Le commit déplace le même ItemEntity du dépôt vers `location.kind='installed'`, met à jour socket/site, écrit l’événement et le reçu atomiques.
- `physicalWorldFactory.ts` : validation de la map optionnelle `constructionSites` pour les snapshots anciens.
- `core/store.ts` : action BUD qui cherche le premier socket libre et le premier bloc curé réellement présent au dépôt, puis appelle la commande autoritaire.
- `HUD.tsx` : progression 0/8, statut, compte de blocs déposés et bouton de pose, désactivé quand le dépôt est vide ou la cloison terminée.
- `GreenDistrict.tsx` : projection des blocs installés à partir de l’ItemEntity ID associé au socket ; aucune mutation métier dans le renderer.
- `tools/verify-physical-hemp-wall-construction.mjs` : nouveau test autonome headless ajouté à `check:physical-hemp-construction`.

## Validation

Dernière exécution des contrôles de version : `0.12.3-preview.33`, contrat 5/5. `check:docs` après ajout de ce rapport et des notes de version : 250 liens locaux valides sur 174 fichiers Markdown. `verify-026-rebuild` après mise à jour du contrat de version : 2,166 assertions et 178 sources TypeScript/TSX transpilées sans erreur de syntaxe.

| Contrôle | Résultat |
|---|---:|
| Contrat matériaux chanvre-chaux preview.32 | 27 assertions |
| Module mural / commande / sauvegarde | 30 assertions |
| Filière physique champ → bloc livré dépôt | 251 assertions |
| Scheduler A* transports | 11 assertions |
| Ravitaillement physique postes | 27 assertions |
| Physical World Core | 50 assertions |
| Physical World Commands | 142 assertions |
| Basse-Rive repair/physical loop | 62 assertions |
| Marché physique chanvre | 39 assertions |
| Agriculture physique | 47 assertions |
| Compost management / eau / workers | 26 / 22 / 36 assertions |
| TypeScript strict simulation | PASS |
| Contrat migration PlayCanvas | 42/42 |
| Contrat version | 5/5 après bump |
| Agent Skills | 34 fichiers validés |
| Liens Markdown | 250 liens valides / 174 fichiers Markdown |
| Transpilation syntaxique TS/TSX | 178 fichiers validés après bump de version |

Le test mural confirme huit poses avec huit IDs conservés, dépôt vidé, progression 8/8, statut complete, bloc humide et accès bloqué refusés, source étrangère rejetée, rejeu idempotent, conflit d’ID refusé, neuvième bloc refusé, A* accessible autour du mur, et round-trip JSON/migration idempotente. Les autres suites listées ont été exécutées individuellement et passent. Un lot de vérifications plus large, lancé en une seule commande de 180 secondes, a atteint le timeout pendant `check:physical-household-purchases` ; les suites ultérieures de ce lot ne sont pas revendiquées ici.

## Limites

`npm test` / Vitest et `npm run build` Vite ne peuvent pas être validés ici car `node_modules` et le lockfile ne sont pas présents. Le test 178-fichiers est une transpilation de syntaxe, pas un typecheck complet de l’application React/UI. Aucun test navigateur/WebGL n’est revendiqué. La pose par PNJ, la carrière et le four à chaux, les bâtiments multi-modules, énergie/usure des machines et validation structurelle restent hors portée.
