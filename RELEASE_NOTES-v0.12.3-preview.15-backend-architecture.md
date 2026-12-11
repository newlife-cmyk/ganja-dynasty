# Ganja Dynasty — backend physique et automation (preview.15)

**Socle conservé :** `0.12.3-preview.15`
**Branche :** `feature/playcanvas-engine-migration-preview14`
**Nature :** recherche backend, refonte architecture/skills et noyau TypeScript exécutable isolé.

## Ajouts

- Revue de patterns : Unreal Mass Entity/Mass Gameplay, Colyseus/Nakama, PlayFab Economy, Recast/Detour, Rapier, IndexedDB et déterminisme Factorio.
- ADR 0006 : noyau gameplay local autoritaire en solo et migration verticale ; aucun serveur distant ajouté.
- Matrice de **23 domaines d'automatisation** : `docs/architecture/world-item-automation-matrix.md`.
- Contrats détaillés de backend, objets physiques, interactions, jobs, recettes, bâtiments et intégrité des catalogues.
- Trois skills backend obligatoires et extension des skills existants et des 13 prompts agents ; 28 skills canoniques au total.
- `physicalWorldCore.ts` : transferts complets/partiels, IDs, provenance, permissions, portée/visibilité, capacités, version attendue, reçu idempotent, events et invariants (**50 assertions**).
- `physicalWorldCommands.ts` : dépôt, consommation, installation, réservation/libération, démarrage/annulation/complétion work order ; garantit les réservations d'intrants/outils et la capacité de sortie, échéance tick × batch, durabilité, bilan matière et événements (**142 assertions**).
- `check:physical-world-commands` ajouté à `check:all`.

## Invariants

- Les transferts complets conservent l'ID ; les transferts partiels créent un ID enfant déterministe avec parent/provenance.
- Une réservation verrouille une quantité sans la retirer du conteneur ; une recette peut consommer uniquement les réservations de son work order et les quantités non réservées.
- Un objet/stack possède un seul emplacement ou parent à la fois.
- Les conteneurs vérifient masse, volume, slots, accès et tags.
- Une recette ne commit qu'avec work order déclaré prêt par l'ordonnanceur, intrants et outils disponibles, sortie autorisée, capacité et bilan matière valides.
- Une clé de commande déjà consommée ne peut pas être rejouée avec un autre payload.
- La spatialisation fournit elle-même ses contrôles de portée et visibilité ; pas de booléen de visibilité envoyé par le client.
- Un stack/lot peut être projeté visuellement sans créer un mesh/rigid-body par unité.

## Limites

Les modules restent **isolés** : ils ne sont pas branchés sur `store.ts`, l'inventaire BUD, les interactions React/Three, les PNJ, les ateliers legacy, le ledger, les marchés ou `SAVE_VERSION=14`. Il ne s'agit pas encore d'un `CommandGateway` universel ni de la verticale complète ferraille → kit → relais. L'architecture exige une migration coordonnée par consommateurs, sans duplication de stocks.

Three/R3F demeure le renderer actif ; PlayCanvas reste laboratoire. Aucun build Vite, test Vitest complet, déploiement Netlify, test navigateur ou benchmark moteur n'est revendiqué.
