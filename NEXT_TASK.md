# NEXT TASK — compléter l'économie du chanvre avec des items physiques de bout en bout

**Build de continuation courant :** `0.12.3-preview.16` (branche de travail issue de la dernière preview.15).

## Base de travail

- Reprise exacte : `ganja-dynasty-v0.12.3-preview.15-workstation-supply-with-git.zip`.
- Parent Git : `bca693eba172a868fa9ea1aea50589a6f92e521e`.
- Branche : `feature/playcanvas-engine-migration-preview14`.
- `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` ; changements de cette tranche additifs.

## Verticale déjà codée dans la tranche courante

- Une parcelle interactive plante une semence réelle, croît sur ticks logiques et peut dépérir avec la sécheresse.
- La récolte crée deux ItemEntity distincts : tige fraîche et lot de graines brutes, avec provenance, qualité, humidité, quantité et positions.
- Les graines brutes sont ramassables par BUD ou par le dispatcher ; nettoyage/séchage produit graines nettes + menue paille.
- Réserve minimum d'une graine nettoyée protégée pour replantation ; les graines nettes gardent le cultivar dans leur provenance et peuvent être semées à nouveau.
- Six stations et six recettes physiques : nettoyeur, décortiqueuse, presse à huile, broyeur beurre, moulin tourteau/protéines, moulin de coques.
- Produits actuels : cœurs, coques, huile de graines, tourteau, beurre/purée de graines, farine protéinée, farine fibreuse, menue paille et fines. Les mêmes `ItemEntity` passent entre buffers et transports Mireille.
- Qualité, humidité, lot, provenance parentale et bilan de masse sont propagés ; perte de séchage déclarée et événement journalisé.
- Dispatch par priorité et rotation selon dernier tick de ravitaillement, anti-double demande sur ItemEntity source, détection des items en transport, et demandes différées quand aucun résident n'est libre. Les corps de machines et bacs sont partagés avec les obstacles A*/Rapier via `physicalHempIndustryLayout.ts`. BUD n'est pas un worker.
- BUD peut ramasser les graines de récolte et récupérer les outputs des machines via `E` ; les proxies 3D exposent `entityId` des entités métier.

## Vérifications ciblées à rejouer

- `npm run check:physical-hemp-seed-chain` — 30 assertions de la récolte duale à l'huile/beurre/farines et replantation.
- `npm run check:physical-agriculture-store` — 25 assertions du store, ramassage graines/tiges et collecte d'un output.
- `npm run check:physical-agriculture`, `check:physical-workstation-supply`, `check:physical-hauling-scheduler`, `check:physical-courier`, `check:physical-courier-store`, `check:physical-world-core`, `check:physical-world-commands`, `check:simulation-types`.
- `npm run check:skills`, `npm run check:docs`, `npm run check:version`, puis build Vite/Netlify et tests navigateur si dépendances disponibles.

## Priorité 1 — rendre l'huile et le beurre utilisables et vendables

1. Créer la première interaction de marché physique : étal avec backroom/stock ItemEntity, demande, prix, achat/vente, transfert de propriété, paiement débité/crédité et reçu idempotent.
2. Vendre d'abord `huile_chanvre_physique` et `beurre_graines_chanvre` en conservant les IDs/lots ; aucun `stock.chanvre_graine`/`huile_chanvre` legacy ne doit être crédité silencieusement.
3. Brancher une cuisine simple : huile + farine/cœurs/beurre → plat réel, service à un ménage/restaurant, consommation et déchets/compost. Chaque étape doit consommer les intrants et produire l'output dans un vrai conteneur.
4. Migrer les usages savon/baume/soins de l'huile vers ces ItemEntity ou définir un pont transactionnel temporaire explicite ; ne pas faire coexister deux sources de vérité pour l'huile.
5. Ajouter save/reload, achat concurrent, étal vide, article réservé, monnaie insuffisante, remboursement, qualité et périmption.

## Priorité 2 — transformer toute la tige

` tige_chanvre_fraiche → séchoir/rouissage → tige_chanvre_seche → teillage → fibre_longue + fibre_courte + chènevotte + poussière/fines `.

- Construire les machines et buffers physiques ; Mireille ou un autre résident transporte les vrais ballots.
- Valoriser la fibre longue en fil/toile/corde/vêtement, la fibre courte en papier/non-tissé, la chènevotte en isolation/chaux-chanvre/panneaux/litière/substrat, les poussières en papier/compost/biomasse selon grade.
- Préserver le bilan matière, qualité, humidité et généalogie de lot.
- Auditer `hemp_breaking`, `materialLedger`, `circularCycle` et tous les consommateurs avant de retirer la sortie legacy fibre/chènevotte/poussière. Migrer les usages du compostage dans la même tranche.

## Priorité 3 — plantes, récolte et industrie généralistes

- Variétés distinctes (fibre, graine, mixte, botanique) avec profils/rendements différents ; rotation, saisons, météo, irrigation, fertilité, ravageurs, outils et compétences.
- Récolte PNJ à la demande, horaires, capacité de travail, fatigue, animation, chariots multi-load, trajets et reprise après blocage.
- Branches papier, textile, corde, construction, emballage, compost et biomasse ; toute fraction possède ses consommateurs et une règle de rejet/valorisation.
- Filière fleurs/CBD abstraite et légalement versionnée par région, avec analyses, lots, certification, rappels et aucune allégation médicale.

## Garde-fous

- Aucun stock magique, aucun téléport, aucune mutation économique dans le renderer.
- Une seule autorité par produit ; une transition de legacy vers ItemEntity se fait avec tous ses consommateurs et l'UI dans le même chantier.
- Un item vivant a un ID et une seule localisation ; une transformation consomme ses intrants et produit des lots enfants/provenance.
- Pas de recette sans bilan, outil/compétence, capacité, temps, machine et sortie réelle.
- Les demandes sans worker libre sont différées ; le joueur BUD n'est pas un worker autonome.
- Les niveaux LOD n'altèrent pas les résultats économiques, les identifiants ou les réservations.
- Distinguer toujours tests headless, tests du store, build Vite, Netlify et test navigateur réel.
