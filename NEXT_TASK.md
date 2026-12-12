# Next development task — preview.36

## Current base

- App version : `0.12.3-preview.35`.
- Branche : `feature/playcanvas-engine-migration-preview14` ; continuer depuis le HEAD Git courant de la preview.35.
- Preview.35 ajoute le gisement de calcaire fini, les mineurs physiques, quatre postes minéraux, l'extinction à l'eau réelle, le broyage du liant hydraulique grade A et la livraison A* vers la palette du mélangeur chanvre-chaux existant.
- Le gisement initial contient 24 kg. Les lots sont des `ItemEntity` de 500 g. Le mineur utilise une vraie pioche usée, puis la rapporte au râtelier.
- `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1` inchangés. Migration additive/idempotente ; aucun stock de calcaire, poussière, eau ou liant créé gratuitement.
- Le mélangeur chanvre-chaux conserve le même ID de liant. Le slaker respecte une réserve de 500 ml pour les recettes de blocs.
- Correctif transverse du dispatcher : identifiants de commandes pickup/delivery et dispatch dérivés d'un hash FNV-1a 64 bits stable ; IDs persistants de job/item non modifiés. `blockedReason` est un message borné, pas un ID.

## Priorité preview.36 — boucle d'approvisionnement entièrement autonome

1. Construire un test d'intégration monolithique champ → récolte → vraie poussière de décortication → four, sans injecter de combustible de fixture dans le buffer du four.
2. Prouver l'alimentation automatique de chaque buffer par les travailleurs A* : pierre brute, feed calibré, combustible, eau, chaux vive et chaux éteinte. Les transactions de recettes doivent s'enchaîner sur ticks logiques ; vérifier les files d'attente et les capacités.
3. Ajouter une gestion explicite du combustible : stock tampon minimal, attribution des lots, refus si poussière humide/contaminée, priorité et seuil d'arrêt du four.
4. Ajouter les réservations d'eau comme ressource partagée entre compost, papeterie, extinction et mélange chanvre-chaux ; éviter toute consommation en dessous des planchers réservés.
5. Ajouter la persistance/reprise des batches pendant la cuisson et l'extinction, avec interruption/reprise, outil manquant, four endommagé, absence du mineur et route coupée.
6. Développer un contrôle qualité produit (grade, phase hydraulique, humidité, finesse) et le rejet/quarantaine des lots hors recette ; ne pas présenter ces grades comme une certification.
7. Vérifier que la vente ou livraison du liant local ne double pas les stocks/importations et que le mélangeur accepte indifféremment un vrai lot importé ou produit localement.

## Suite bâtiment — après sécurisation de la chaîne minérale

- Étendre le chantier au-delà de la cloison 4×2 : fondation, soubassement, murs, ouvertures, poteaux, poutres, charpente, planchers et toiture.
- Ajouter dimensions/recettes de matériaux par module, sockets persistants et progression dérivée des pièces posées.
- Permettre les interruptions, pauses, réaffectation après absence/décès et récupération des matériaux lors d'une démolition.
- Développer outils de maçon, consommables, usure et animations d'ouvriers ; les animations restent des projections des jobs autoritaires.

## Contrôles obligatoires

- `npm run check:physical-lime-industry`
- `npm run check:physical-hemp-stalk-chain`
- `npm run check:physical-hemp-construction`
- `npm run check:physical-world-core`
- `npm run check:physical-world-commands`
- `npm run check:physical-hauling-scheduler`
- `npm run check:physical-workstation-supply`
- `npm run check:physical-agriculture-store`
- `npm run check:physical-household-purchases`
- `npm run check:simulation-types`
- `npm run check:version`, `npm run check:playcanvas-preview`, `npm run check:skills`, `npm run check:docs`, `npm run assets:validate`.

Vitest complet, build Vite/Netlify et navigateur/WebGL restent non validés tant que les dépendances applicatives et un lockfile reproductible ne sont pas restaurés. Ne pas présenter des checks TypeScript/headless comme un build navigateur.
