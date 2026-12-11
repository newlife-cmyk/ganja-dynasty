# Agriculture physique — pilote chanvre de Basse-Rive

**Statut :** parcelle interactive et récolte duale (tiges + graines) implémentées ; le sous-ensemble industriel de la graine est maintenant automatisé. Agriculture multi-région et chaîne complète des tiges encore en cours.
**Version applicative :** `0.12.3-preview.17` · `SAVE_VERSION=14` · `physicalWorld.schemaVersion=1`.

## 1. Source de vérité

`PhysicalWorldState.agriculture` contient les parcelles et les plantes :

- `seedSourceItemId` : référence stable vers le paquet de semences initial ; empêche le respawn silencieux ;
- `plots` : parcelles, zone, position, point d'interaction, qualité du sol, humidité et occupation ;
- `crops` : variété, semence consommée, planteur, ticks, progression, stress, maturité, qualité et deux rendements indépendants (`yieldQuantity`, `seedYieldQuantity`) ;
- `harvestedItemId` et `harvestedSeedItemId` : références aux deux lots physiques issus de la récolte.

Le paquet initial `semence_chanvre_fibre` est distinct des graines de récolte `graine_chanvre_brute`. Après nettoyage/séchage, `graine_chanvre_nettoyee` peut revenir dans le cycle agricole si sa provenance porte le cultivar autorisé.

## 2. Cycle de croissance et récolte

`src/simulation/physicalAgriculture.ts` expose :

- `plantPhysicalCrop` : valide acteur, position, ligne de vue, parcelle, état du sol, cultivar et ItemEntity semence ; consomme exactement une unité par commande atomique ;
- `advancePhysicalAgriculture` : croissance par ticks logiques, humidité consommée, transitions seedling → vegetative → flowering → mature ; stress hydrique prolongé et dépérissement après période de grâce ;
- `harvestPhysicalCrop` : refuse une récolte immature et crée deux stacks ItemEntity localisés au sol :
  - `tige_chanvre_fraiche` (matière de la branche fibre),
  - `graine_chanvre_brute` (matière de la branche graines),
  chacun avec ID, quantité, position, lot, qualité et provenance du crop, de la parcelle, du cultivar et de la semence ;
- `ensurePhysicalAgricultureInfrastructure` : migration additive des anciennes sauvegardes physiques ; les crops existants reçoivent un `seedYieldQuantity` déterministe sans respawn de récolte ou semence.

Le rendement de semences est un paramètre de gameplay du cultivar mixte pilote, pas une constante agronomique universelle. Les variétés fibre, graine et botanique devront avoir des profils et ratios distincts.

## 3. Filière physique de la graine

Le module `src/simulation/physicalHempIndustry.ts` installe six postes et leurs buffers réels :

1. nettoyeur/séchoir de graines ;
2. décortiqueuse ;
3. presse à huile ;
4. broyeur alimentaire pour beurre de graines ;
5. moulin de tourteau/protéines ;
6. moulin de coques.

Flux :

`graine_chanvre_brute → graine_chanvre_nettoyee + menue_paille_chanvre → coeur_graines_chanvre + coques_graines_chanvre`.

Les cœurs de graines partent ensuite vers deux produits concurrents :

- pressage : `huile_chanvre_physique + tourteau_chanvre` ;
- broyage alimentaire : `beurre_graines_chanvre + fines_graines_chanvre`.

Les coproduits sont également valorisés :

- tourteau → `farine_proteinee_chanvre + fines_graines_chanvre` ;
- coques → `farine_fibres_chanvre + fines_graines_chanvre` ;
- menue paille et fines restent des ItemEntity disponibles pour une future recette de compost/valorisation.

Le beurre est une pâte alimentaire de graines décortiquées, analogue à un beurre de graines/noix ; il ne s'agit pas de beurre laitier.

### Réserve de semences

La décortiqueuse conserve un plancher d'une unité de `graine_chanvre_nettoyee` parmi les sources autorisées. Le planner ne l'alloue pas à une transformation : elle reste un vrai ItemEntity dans le buffer et peut être reprise par BUD pour le prochain semis. Aucun compteur de semence abstrait ne remplace cette unité.

### Bilans et traçabilité

- nettoyage : 4 graines brutes (0,200 kg) → 4 graines nettoyées (0,180 kg) + menue paille (0,015 kg) ; 0,005 kg de perte documentée pour évaporation d'eau ; la sortie est réglée à 9 % d'humidité dans le modèle de jeu ;
- décorticage, pressage, broyage du beurre et moutures aval déclarent des bilans conservés dans les unités de contenu du prototype ;
- chaque recette consomme les lots parents et crée des lots enfants, avec qualité pondérée héritée et provenance parentale ;
- les deltas documentés sont écrits dans l'événement `RecipeCompleted` (`inputMassKg`, `outputMassKg`, `deltaKg`, raison).

Les unités et rendements ci-dessus sont des valeurs de simulation stylisées pour la verticale, pas un guide de procédé ni une promesse de rendement agricole réel.

## 4. Automation et interactions

Voir [`physical-hemp-seed-industry.md`](physical-hemp-seed-industry.md) pour les identifiants, recettes, ratios, bilans et tests exacts.

Les stations utilisent le même `PhysicalWorkstation.autoSupply`, `PhysicalHaulingJob`, `PhysicalWorkOrder` et `advancePhysicalWorldWithAutomation` que l'établi de réparation :

- les postes publient leurs manques d'intrants ;
- le planner ne choisit que des ItemEntity existants au sol, dans les coffres ou dans les buffers de sortie ;
- Mireille est choisie comme travailleuse résidente lorsqu'elle est libre ; son panier contient les véritables lots ;
- une tâche sans travailleur libre est différée et retentée au tick suivant, pas transformée en erreur métier ni en stock ;
- la planification réserve une pile source au plus une fois par passe et trie d'abord par priorité ; le joueur BUD n'est jamais candidat au dispatch autonome ;
- les postes sont des acteurs machine `automation:<workstationId>` pour l'exécution des recettes, distincts des PNJ.

Dans `GreenDistrict`, les machines et leurs bacs sont visibles, solides et intégrés aux obstacles de navigation A*/Rapier. BUD peut ramasser les graines brutes et utiliser `E` sur les machines : si un produit fini existe, il le récupère ; sinon, il dépose une matière compatible depuis son sac dans le buffer d'entrée. Les piles d'entrée et de sortie sont projetées visuellement avec leur `entityId`. Les meshes des graines et produits affichés sont des projections avec `entityId` ; le transfert demeure une commande physique.

## 5. Limites d'autorité à ne pas masquer

- Les sorties de graines restent dans les buffers physiques ou le sac de BUD. Elles ne sont pas encore vendues au marché ni converties automatiquement en stock legacy `huile_chanvre`.
- Les recettes historiques `oil_press`, savon et baume restent dans le système économique legacy. Elles ne doivent pas être confondues avec cette nouvelle filière ItemEntity ; leur migration aval/commerce doit être réalisée dans une tranche dédiée avant de déclarer une source de vérité globale.
- La tige fraîche est produite physiquement, mais le séchage/rouissage et le fractionnement physique en fibre, chènevotte et poussière ne sont pas encore raccordés à cette parcelle pilote.
- Le rendu ne transforme aucune matière. Les sorties de production sont les ItemEntity des buffers ; les représentations 3D sont des projections.

## 6. Vérification

- `npm run check:physical-agriculture` : growth, stress, maturité et récolte ;
- `npm run check:physical-agriculture-store` : vrais appels Zustand, ramassage tiges/graines et collecte d'un output machine ;
- `npm run check:physical-hemp-seed-chain` : culture, double récolte, 6 machines, transports, huile, beurre, tourteau, farines, coproduits, réserve replantable, qualité/provenance, bilan de perte et round-trip JSON ;
- `npm run check:simulation-types` : TypeScript strict du domaine simulation.

Build Vite, Vitest complet, Netlify et test navigateur sont des validations distinctes et ne sont pas présumés réussis.

## 7. Prochaine verticale

Développer le flux des tiges avec le même niveau de physicalité : botte fraîche → séchoir/rouissage → botte sèche → teillage/décortication → fibre longue/courte + chènevotte + poussière/fines, puis transporter chaque coproduit vers ses consommateurs. Avant de remplacer les sorties legacy `hemp_breaking`, migrer le compostage et tous les consommateurs de chènevotte afin de ne pas créer une seconde autorité.


## Aval graines — preview.17
Les produits récoltés rejoignent maintenant un marché physique et une cuisine chanvrière : cœurs, coques, huile, beurre, tourteau, farines et repas restent des `ItemEntity` issus des mêmes lots. Les transferts sont liés à la caisse, la bourse, l annonce et la supply des postes. Voir `physical-hemp-market-and-food.md` et `../../skills/physical-hemp-food-and-market/SKILL.md`.
