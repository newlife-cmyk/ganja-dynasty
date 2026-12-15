---
name: hemp-value-chain
description: "À utiliser pour concevoir, auditer ou implémenter les chaînes de valeur du chanvre dans Ganja Dynasty : agronomie, fractions, lots, bilan matière, première transformation, alimentation, textile, construction, coproduits et logistique physique."
---

# Filière de valeur du chanvre

## Avant toute modification

1. Lire `../../NEXT_TASK.md`, `../../PROJECT_AUDIT.md` et `../../ARCHITECTURE.md`.
2. Lire `../../docs/architecture/hemp-industrial-value-chain.md` et `../../docs/architecture/material-lots-and-traceability.md`.
3. Inspecter `src/simulation/workshopProduction.ts`, `materialLedger.ts` et `workshopLedgerBridge.ts` ainsi que leurs tests avant de supposer comment un flux fonctionne.

## Modèle du végétal

Distinguer au minimum semences de replantation, graines brutes, graines nettoyées, cœurs, coques, huile de graines, tourteau, farines, tiges fraîches/sèches, fibres longues/courtes, chènevotte, poussières, feuilles/fleurs et résidus. Chaque fraction a sa propre qualité, humidité, capacité de stockage, durée de conservation, lot et débouchés. Ne pas agréger une fraction si cela efface une propriété utile. L'huile fixe de graines n'est jamais l'huile CBD de la branche florale.

## Bilan matière

Pour toute transformation : entrées = produits + coproduits + pertes déclarées, dans une unité physique compatible. Isoler matière sèche, eau et auxiliaires. Les pertes ont un motif et une quantité. Toute transformation doit référencer ses lots parents et créer un historique consultable.

## Réutiliser avant d'étendre

- Préserver les recettes existantes et leur comportement tant qu'un test ne justifie pas un changement.
- Le ledger actuel est un registre de stocks/emplacements et de réservations; il ne fournit pas encore une généalogie complète des lots.
- L'autorité physique atelier est partielle; contrôler précisément quelles sorties sont réellement ledger-backed.
- Ne pas créer de seconde source de vérité entre ancien stock agrégé et nouveau registre lot.

## Domaines aval

### Graines et alimentation

Appliquer le graphe réel : graines récoltées → séchage/nettoyage → graines nettoyées → réserve de semence → décorticage → cœurs + coques → pressage (huile + tourteau) OU broyage alimentaire (beurre/purée) ; tourteau → farine protéinée ; coques → farine fibreuse ; menue paille et fines vers compost/valorisation. Le beurre est une pâte à tartiner de graines décortiquées, pas du beurre laitier. Les usages huile (assaisonnement, cosmétique/soin, savon, usages techniques) exigent des recettes aval et des consommateurs réels.

Une réserve de semences est un plancher physique ou une quantité exclue par la policy ; elle doit rester un vrai stack localisé et pouvoir retourner au semis. Le planner ne doit traiter que le surplus. Le semis depuis graine propre exige que la provenance conserve le cultivar autorisé.

### Tiges et fibres

Garder distincts : tige fraîche, tige sèche, fibre longue/courte, chènevotte, poussières/fines. Les teillages créent plusieurs coproduits avec bilan matière vérifié. Le textile, la corde, le papier, la construction, la litière et le compost sont des branches différentes ; chaque sortie doit avoir un consommateur ou une règle de rebut.

### Feuilles/fleurs et conformité

Garder matière florale et cannabinoïdes séparés des graines alimentaires et de l'huile de graines. Toute production/vente botanique ou CBD dépend d'une licence, d'une analyse de lot, d'un certificat et du territoire/date d'effet. Les étapes de laboratoire restent abstraites et ne formulent pas de bénéfice médical.

Une chaîne de production doit avoir ses intrants réels, capacité, temps, personnel, énergie, maintenance, sorties, coproduits, pertes et consommateurs.

## Livraison

Ajouter tests de conservation, split/merge, réservations, transfert, sauvegarde, migration, lot parent → lots enfants, qualité héritée, humidité, pertes motivées et réserve de semences. Pour la branche physique courante, exécuter `npm run check:physical-hemp-seed-chain` et `npm run check:physical-agriculture-store`. Lire `../../docs/quality/acceptance-matrix.md`. Un système planifié reste étiqueté CIBLE tant que les contrôles d'intégration et de persistance ne passent pas.

## Traçabilité objet/lot obligatoire

Chaque récolte et produit transformé doit exister comme lot/stack localisé. Une recette réserve des lots parents, documente quantité, masse, qualité, pertes et coproduits, puis crée des lots enfants dans le buffer réel de la machine. Ne pas annoncer une filière complète tant que ses intrants, sorties, stocks, transporteurs, marchés, cuisines et consommateurs ne partagent pas la même autorité. Dans la verticale actuelle, les produits graines existent en ItemEntity et sont transportés entre sept machines ; le marché et une recette de cuisine utilisent maintenant le même registre. Les usages savon/baume et le service/consommation alimentaire restent à migrer. Lire [physical-world-items-and-interactions](../physical-world-items-and-interactions/SKILL.md).

## Matrice universelle des items et automatisations

Consulter obligatoirement [`world-item-automation-matrix.md`](../../docs/architecture/world-item-automation-matrix.md) et appliquer le contrat backend et items physiques pour tout flux qui traverse ce domaine. Chaque étape agricole/industrielle consomme des lots parents et génère sorties, coproduits, résidus et pertes traçables ; ne pas afficher une matière au dépôt où elle n’a pas été livrée.


### Marché physique et cuisine — preview.17

La branche graines possède désormais un comptoir coopératif physique avec caisse et bourses en unités monétaires mineures entières. Les ventes déplacent les mêmes lots dans le conteneur d'étal ; les achats les déplacent dans le sac client et transfèrent la propriété. Le retry est idempotent et une sortie de stock par transport PNJ réduit l'annonce dans la même mutation atomique. Charger aussi [physical-hemp-food-and-market](../physical-hemp-food-and-market/SKILL.md).

La cuisine chanvrière transforme huile de graines + farine protéinée + farine de coques en galette et résidus organiques. Elle peut être alimentée depuis l'étal par le dispatcher et un résident porteur. Ce n'est pas encore un service de restauration complet : demande de foyer, repas servi, consommation des habitants/joueur et péremption restent à développer.


### Marché physique et cuisine — preview.17

La branche graines possède désormais un comptoir coopératif physique avec caisse et bourses en unités monétaires mineures entières. Les ventes déplacent les mêmes lots dans le conteneur d'étal ; les achats les déplacent dans le sac client et transfèrent la propriété. Le retry est idempotent et une sortie de stock par transport PNJ réduit l'annonce dans la même mutation atomique. Charger aussi [physical-hemp-food-and-market](../physical-hemp-food-and-market/SKILL.md).

La cuisine chanvrière transforme huile de graines + farine protéinée + farine de coques en galette et résidus organiques. Elle peut être alimentée depuis l'étal par le dispatcher et un résident porteur. Ce n'est pas encore un service de restauration complet : demande de foyer, repas servi, consommation des habitants/joueur et péremption restent à développer.


### Tiges, classement fibre, filature et cordage physique — preview.30

- Runtime actif : `tige_chanvre_fraiche` → rouissage → séchage → cassage aux rouleaux → scutching → hackling → filature grade A/B → retordage distinct. Sept `PhysicalWorkstation` partagent le dispatcher A* et des buffers `ContainerEntity` vides à la migration.
- Chaque poste consomme des ItemEntity parents et produit des lots enfants/provenances liés à la même culture. La ligne conserve 0,36 kg de matière sèche par lot de deux tiges ; les intermédiaires bast cassé/teillé sont consommés par la prochaine opération, les coproduits physiques gardent chacun un ID. Les masses de recette sont des paramètres de jeu, pas des rendements universels.
- `hempFiberProfile` contient classe, grade A/B/C, P10/moyenne/P90, hurd résiduel, fines et humidité. Les grades sont une règle interne au jeu, pas une certification. Les recettes de filature définissent `hempFiberRequirement` ; le choix de recette, le planificateur, l'approvisionnement automatique et le dépôt manuel doivent appliquer le même filtre. Fil fin = grade A, longueur/propreté plus exigeantes ; fil standard = grade B ; grade C et tow sont rejetés pour cette filature.
- Une filature consomme 0,060 kg de fibre longue et produit 0,054 kg de fil + 0,006 kg de déchets. Le retordage consomme deux lots de fil (0,108 kg) et produit 0,100 kg de cordage deux brins + 0,008 kg de déchets. `hempYarnProfile` et `hempCordageProfile` conservent classe et paramètres de fabrication.
- Le marché des biens price fibres, intermédiaires, fils, cordages et déchets ; il ne crée aucun stock. Les sorties gardent le même ItemEntity jusqu'à leur vente. Les IDs physiques de chènevotte/poussière ne remplacent pas les stocks legacy `chenevotte`/`poussiere_chanvre`.
- L'ancien ID `hemp-stalk-mechanical-decortication` reste enregistré pour les work orders historiques. `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` restent inchangés.
- Les 32 ticks de rouissage et 10 ticks de séchage restent des abstractions sans météo. Tissage, confection, cardage/papier de tow, hemp-lime, compost des fines, énergie réelle et compétences de métier restent à développer. La maintenance de la ligne à chaux existe maintenant à Basse-Rive, sans constituer un système de maintenance multi-région. Lire [`physical-hemp-stalk-processing.md`](../../docs/architecture/physical-hemp-stalk-processing.md) et exécuter `npm run check:physical-hemp-stalk-chain`.


### Papeterie physique tow → pâte humide → feuilles — preview.31

- Les fractions courtes sont deux sources distinctes : étoupe de teillage et étoupe de peignage. Elles alimentent la cardeuse avec des recettes propres, classe `tow`, grade C uniquement. Ne jamais dérouter le bast long A/B vers la filière papier.
- La cardeuse sort un vrai `ItemEntity` de tow cardé et un lot distinct de fines. Les fines ne sont pas automatiquement incorporées dans la pâte et n'ont pas encore de consommateur compost physique.
- L'eau doit provenir du puits fini et du même `ItemEntity` d'eau : BUD la dépose dans `basse-rive-hemp-paper-water-reservoir` (12 L max, départ vide), puis le dispatcher la transporte à la cuve. La propriété communauté `community:basse-rive-paper-mill` est autorisée uniquement au retrait du réservoir, dans la sacoche du résident affecté et par l'automation de la cuve depuis son propre buffer. Ne contourner jamais cette autorisation en copiant le stock ou en générant de l'eau au work order.
- La pâte enregistre `dryPlantMatterGrams`, `addedWaterMillilitres`, `contaminationPpm`, `moisturePercent` et `sourceTowGrade`. La recette de formage filtre 10 g sec min, contamination ≤1000 ppm et 90–96 % d'humidité. Les sorties feuille/chute portent `hempPaperProfile` (dimensions, g/m², matière sèche et humidité) validé au cœur.
- `matchesPhysicalRecipeInput` est le matcher commun pour allocation, auto-supply, recette, dépôt manuel. Toute nouvelle propriété requise doit aller dans ce contrat partagé, pas dans un seul chemin UI.
- Chaque opération déclare bilan sec/eau/perte. Le lot de pâte 10 g +150 ml devient 3 feuilles A4 + une chute (10 g sec au total) ; l'égouttage/séchage retire 149,583333 g par lot en masse de process explicitement perdue. Ces masses sont des paramètres de jeu, pas des rendements industriels garantis.
- Migrations additives v14 : ajouter les postes, buffers, recettes et réservoir vide. Les marchés ajoutent les prix seulement ; le stock initial reste vide. Pas d'alias vers le ledger papier historique.
- Exécuter `node tools/verify-physical-hemp-stalk-chain.mjs`, `node tools/verify-physical-hemp-paper-contract.mjs`, `node tools/verify-physical-household-goods.mjs` et `npm run check:simulation-types`. Lire [`physical-hemp-paper-processing.md`](../../docs/architecture/physical-hemp-paper-processing.md).


### Chanvre-chaux physique — preview.32

- La chènevotte teillage physique ne doit pas être aliasée au stock legacy `chenevotte`. Le nettoyeur transforme un lot brut profilé en chènevotte propre + fines et rejette humidité/fines/contamination hors seuil.
- Le mélangeur exige quatre lots propres, un vrai ItemEntity de chaux hydraulique grade A et 500 ml d'eau réelle ; les conteneurs eau/liant sont vides à la migration. La chaux reste un intrant importé : aucune carrière/cuisson de chaux n'est livrée.
- Presse et cure sont des postes distincts. Le bloc n'est construction-ready qu'après 28 ticks logiques ; la cure déclare explicitement la perte d'eau. Les profils conservent masse sèche, humidité, dimensions et contamination.
- Le stockpile chantier reçoit des ItemEntity réels, mais la pose dans un mur et l'intégration ledger ne sont pas encore livrées. Ne jamais dupliquer le bloc dans `MaterialLedger`. Lire [`physical-hemp-lime-construction.md`](../../docs/architecture/physical-hemp-lime-construction.md).


### Construction chanvre-chaux et ouvriers bâtisseurs — preview.34

- Le liant hydraulique reste un vrai intrant externe. Aucun stock n'est créé au chargement d'une sauvegarde ; la carrière et le four à chaux sont encore à développer.
- Un bloc curé doit rester un `ItemEntity` distinct : dépôt de chantier → sacoche physique du résident → socket de construction. La même identité suit toutes les étapes.
- `PhysicalConstructionWorkerJob` réserve ensemble un seul bloc et un socket libre ; ne pas calculer le progrès depuis un compteur abstrait. Le progrès est dérivé des `PhysicalInstallSocket` réellement occupés.
- L'affectation doit respecter l'exclusion avec courses, repas, compost et hauling. Déplacement autoritaire sur ticks logiques via A* ; la projection 3D ne fait qu'interpoler l'acteur et présenter l'item porté.
- Une obstruction ne doit ni téléporter le résident ni supprimer le bloc/réservation. Persister le chemin, l'index et la cause de blocage, puis replanifier depuis la position réelle.
- La pose utilise `executePlaceConstructionBlock` et libère la réservation dans la transaction. Conserver le fingerprint historique des transferts ordinaires afin que les reçus des anciennes saves restent rejouables.
- Exécuter `npm run check:physical-hemp-construction`, `npm run check:physical-world-commands` et `npm run check:simulation-types`. Les tests ciblés ne remplacent pas Vitest, le build Vite ni une validation navigateur.


### Carrière et production locale de liant hydraulique — preview.35

- La carrière Basse-Rive est un gisement fini de 24 kg ; chaque extraction est un lot `ItemEntity` de 500 g, avec provenance de front de taille. Le mineur doit emprunter une pioche réelle au râtelier, la faire user de 2 points par extraction puis rapporter le même outil. Un stock de sortie plein bloque l'extraction sans débiter la réserve ni créer de pierre fantôme.
- La ligne comporte quatre `PhysicalWorkstation` persistants et buffers vides à migration : concassage/calibrage, four hydraulique, extinction contrôlée et broyage/finition. Les recettes possèdent des filtres minéraux communs via `matchesPhysicalRecipeInput`; contaminants, grade ou humidité hors enveloppe sont refusés aussi bien à l'approvisionnement qu'à l'exécution.
- Le four consomme du calcaire calibré et quatre `ItemEntity` de poussières issues de la décortication des tiges de chanvre. Le bilan de recette distingue la perte de fumées du CO₂ de calcination ; le CO₂ est enregistré dans `massBalance.processEmissions`, sans prétendre à une capture ni à un bilan de cycle de vie certifié.
- L'extinction consomme 78 ml d'eau réelle provenant du réservoir chanvre-chaux existant. Sa politique d'approvisionnement conserve 500 ml pour le mélangeur chanvre-chaux : ne jamais laisser l'atelier de chaux siphonner le lot d'eau réservé à une recette de blocs.
- Le broyage produit l'identifiant de liant hydraulique déjà attendu par le mélangeur chanvre-chaux. La livraison vers la palette existante est un plan de transport A* du même `ItemEntity`; aucune matière n'est injectée dans le ledger historique.
- Valeurs de températures, temps, compositions, pertes et grades sont des paramètres déterministes de jeu, non une spécification de fabrication ni une certification d'usage structurel. Il manque encore les essais de résistance, la modélisation énergétique/météo, la gestion du CO₂ hors registre et la validation navigateur/WebGL.
- Exécuter `npm run check:physical-lime-industry`, `npm run check:physical-hemp-stalk-chain`, `npm run check:physical-hemp-construction`, `npm run check:physical-world-commands`, `npm run check:physical-hauling-scheduler` et `npm run check:simulation-types`. La passe d'intégration teste la préservation des 500 ml pour le mélangeur et les routes A* vers les étapes du four.


### Combustible de chanvre et carrière à chaux — preview.37

- La poussière de décortication physique peut servir de combustible de procédé, mais seulement si l'ItemEntity porte `biogenicFuelProfile` valide : type, matière sèche, humidité, contamination et PCI. Ne jamais considérer l'ancien stock agrégé `poussiere_chanvre` comme un combustible automatiquement admissible.
- Le four utilise `biogenicFuelRequirement` via `matchesPhysicalRecipeInput`, afin que le planning, l'auto-supply, les work orders et les dépôts manuels appliquent les mêmes seuils. Le four rejette les lots sans profil, trop humides, contaminés ou de PCI insuffisant. Les valeurs 24 g, 15 %, 5 000 ppm et 12 MJ/kg sont des paramètres du jeu, pas une norme.
- L'auto-supply cible le buffer de sortie du décorticateur et le dispatcher transporte le même ItemEntity. La validation champ prouve séparément l'attribution du profil à la vraie poussière de récolte; ne prétendre à un parcours end-to-end champ→four sans fixture que si un test de chaîne continue l'a exécuté.
- L'eau de la carrière/du four reste un ItemEntity tiré du puits partagé. Le worker `advancePhysicalLimeWaterWorkers` transporte le même récipient et le même lot d'eau. Le puisage source impose un plancher commun non négociable de 1 500 ml, qu'il soit manuel ou automatique. Le slaker conserve en plus 500 ml dans le réservoir aval pour le mélangeur chanvre-chaux; ce tampon est distinct du plancher du puits. Voir [`physical-water-resource-allocation.md`](../../docs/architecture/physical-water-resource-allocation.md).
- Quarantaine et traitement correctif du combustible du four sont maintenant implémentés pour les buffers authorés de Basse-Rive : isolation A*, séchage au tick, re-mesure, remise au four si conforme, compost via la recette réelle ou stockage dans un bac de rebut fini. Vérifier `npm run check:physical-lime-fuel-quarantine` (95 assertions) et `npm run check:physical-lime-fuel-treatment` (60). Pas de lavage/regrading générique, de découverte multi-région ni de destruction physique du rebut. Le stock tampon bas/haut et la politique globale de demande/arrêt restent à développer.

### Chaîne intégrale champ → liant local — preview.38

- Le contrat complet est `npm run check:physical-lime-full-chain-integration` (81 assertions). Il part du monde authored neuf et n'injecte aucun ItemEntity de matière première/intermédiaire : cultures, récolte, rouissage, séchage, décortication, quatre poussières réelles, carrière finie, concassage, eau réelle, four, extinction, broyage et palette du mélangeur.
- Le four réserve ensemble deux lots minéraux calibrés et quatre lots de biomasse ; un intrant absent, trop humide ou un output saturé doit refuser sans débit partiel.
- Sauvegarde/reprise au milieu du four et du slaker ; préserver les mêmes ItemEntity IDs, réservations, profils et provenance. Le liant fini doit remonter à `crop:` et `quarry:` et garder la définition grade A attendue par le mélangeur.
- Le CO2, la température, les temps et les rendements restent des variables de simulation de jeu, jamais des certifications ou consignes industrielles.
