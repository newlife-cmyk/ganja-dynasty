# NEXT TASK — terminer l'alimentation et étendre toute la filière des tiges

**Build de continuation courant :** `0.12.3-preview.17`.

## Base exacte

- Archive parent : `ganja-dynasty-v0.12.3-preview.16-hemp-seed-industry-with-git.zip`.
- Parent Git : reprendre la HEAD de la branche `feature/playcanvas-engine-migration-preview14` incluse dans l'archive.
- `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1` ; `PhysicalWorldState.commerce` est une extension optionnelle additive.

## Verticale effectivement intégrée en preview.17

- Étal coopératif physique Basse-Rive et conteneur market réel.
- Bourses actor et trésorerie market en unités monétaires entières, transactions/fingerprints idempotents.
- Vente producteur depuis la sacoche : transfert du même lot, split si nécessaire, changement de propriété, provenance conservée, paiement prélevé sur la trésorerie et création d'annonce.
- Achat client : transfert du même lot vers son conteneur, transfert de propriété, débit/crédit et mise à jour de l'annonce.
- Tout départ d'un lot du conteneur market, y compris un pickup de transporteur pour une recette, réduit/supprime l'annonce dans le commit du transfert.
- Stand 3D, collision/navigation, affordance `trade`, interaction `E` et panneau HUD dédié affichant articles physiques/prix/bourse.
- Sept stations graines, dont cuisine chanvrière : huile + farine protéinée + farine de coques → galette chanvre + résidus organiques, bilan masse/volume conservé.
- Cuisine approvisionnée depuis le marché par le plan de supply, dispatcher et Mireille ; la machine produit automatiquement sur ticks. BUD peut ramasser la galette.
- Skill canonique ajouté : `physical-hemp-food-and-market` (31 skills).

## Tests ciblés à exécuter

- `npm run check:physical-hemp-market`
- `npm run check:physical-hemp-seed-chain`
- `npm run check:physical-agriculture-store`
- `npm run check:physical-workstation-supply`
- `npm run check:physical-hauling-scheduler`
- `npm run check:physical-world-core`
- `npm run check:physical-world-commands`
- `npm run check:simulation-types`
- `npm run check:skills`, `npm run check:docs`, `npm run check:version`

## Prochaine priorité A — services alimentaires réels

1. Ajouter demandes et réserves de consommation par ménage/restaurant sans utiliser les vieux stocks agrégés comme source parallèle.
2. Ajouter un transport du buffer cuisine vers réserve/étagère de foyer ou table de restaurant ; la livraison ne doit être validée qu'une fois le plat dans le vrai conteneur du ménage/restaurant.
3. BUD peut déjà consommer une galette physique avec événement `FoodConsumed` et satiété persistée. Étendre maintenant le même contrat de consommation aux habitants et ménages, avec un besoin de faim propre par résident.
4. Ajouter péremption/fraîcheur par tick ; les aliments expirés deviennent une matière organique avec filière compost ou rebut.
5. Brancher les produits graines aux recettes aval réelles : boulangerie, plats, boissons, huiles alimentaires, savon/baume/soin (sans fausse allégation médicale) ; chaque branche garde une définition unique et un bilan matière.
6. Ajouter une simulation de clientèle et prix dynamiques : demande, saisonnalité, qualité, pénurie, concurrence, contrats et export, sans marchandises téléportées.

## Prochaine priorité B — toute la tige

`tige_chanvre_fraiche → séchage/rouissage → tige_chanvre_seche → teillage → fibre_longue + fibre_courte + chènevotte + poussière/fines`.

- Créer les ateliers, buffers, machines, recettes et colis physiques.
- Recruter/affecter travailleurs via la même workforce autonome ; Mireille ou autre résident prend le même lot, marche, charge le chariot si utile, livre et revient.
- Valoriser fibre longue en fil/toile/corde/vêtement ; fibre courte en papier/non-tissé ; chènevotte en isolation/chaux-chanvre/panneaux/litière/substrat ; fines en papier/compost/biomasse selon qualité.
- Migrer compostage, paper mill, textile et construction sur les mêmes ItemEntity avant de retirer un stock legacy.
- Préserver masse, humidité, qualité, lot parent, pertes déclarées et coproduits.

## Garde-fous

- Pas de stock magique, de téléport, de double autorité ou de mutation économique dans le renderer.
- Distinguer système conçu, code présent, test headless, test du store, build Vite/Netlify et test navigateur.
- Toute commande sensible a un identifiant stable, un fingerprint, une mutation atomique et un retry sans effet secondaire.
- Les workers ne prennent que des ressources accessibles, non réservées, physiquement localisées et compatibles avec la capacité/chemin.
- Pas de refonte destructive du moteur ou du save format dans ce chantier ; préserver l'historique Git de la branche existante.
