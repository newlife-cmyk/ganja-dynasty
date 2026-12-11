# Filière chanvre, maison à l'assiette et commerce global

## Principes de modèle

Le chanvre n'est pas une ressource unique. Une culture a une variété, une parcelle, un cycle, une qualité, un rendement, des besoins et des aléas. La récolte est fractionnée en catégories compatibles. Les conversions respectent un bilan matière : entrées = produits + coproduits + pertes documentées, dans des unités cohérentes.

## Filières principales

| Domaine | Intrants / procédés de jeu | Sorties / usages |
|---|---|---|
| Semences et agriculture | tri, sélection, stockage, semis, rotations | semences, graines, biomasse, amélioration des parcelles |
| Alimentation | décorticage, pressage alimentaire, mouture, cuisine | graines décortiquées, farine, huile, tourteaux, plats, pain, sauces |
| Textile | préparation des tiges, séparation des fibres, filature, tissage | fibres, fil, toile, vêtements, cordes |
| Papier | fibres/cellulose, chènevotte et coproduits compatibles | pâte, papier, carton, emballages |
| Construction | chènevotte, fibres, liants, bois et composants | isolants, panneaux, enduits, composites et éléments préfabriqués |
| Écologie | résidus, paillage, compost, rotation | compost, amélioration du sol et réduction des déchets |
| Recherche et bien-être commercial | lots réglementés, laboratoire autorisé, analyse abstraite | certificats simulés, produits cosmétiques ou CBD soumis à règles locales |
| Énergie et récupération | biomasse non alimentaire et rebuts autorisés | chaleur/énergie de jeu, pièces, matériaux recyclés |

Les recettes et rendements doivent s'appuyer sur des sources officielles/scientifiques à jour quand elles représentent un fait. Les valeurs de gameplay peuvent être stylisées, clairement identifiées comme équilibre ludique.

## Chaîne maison à l'assiette

Champ → récolte → nettoyage/tri → stockage → transformation alimentaire → recette de cuisine → marché, restaurant ou ménage → consommation → déchets/compost. Un habitant ne consomme que ce qui est achetable, disponible et accessible. La qualité, le prix, les préférences et la saison influencent la demande.

Les ménages ont budget, besoins, habitudes, distance au marché et substituts. Les restaurants ont menu, recettes, capacité, horaires, stock, personnel et réputation.

## Marchés et contrats internationaux

Les destinations ont demande et offre propres, règles, monnaie de compte, frais et risques. Un contrat contient produit/qualité, quantité, tolérance, prix, calendrier, dépôt, garantie, destination, propriété, pénalités, documents et conditions d'annulation.

États de cargaison : `planned` → `reserved` → `prepared` → `loading` → `in_transit` → `inspection` → `delivered` / `damaged` / `lost` / `returned` / `disputed`. Chaque transition est transactionnelle et journalisée.

Modes : portage, brouette, chariot, caravane, bateau, train récupéré et transport motorisé tardif. Chaque mode impose capacité, vitesse, coût, énergie, maintenance, opérateur, route et incidents.

## Contrôle de vérité

- Un seul registre autoritaire par matériau dans chaque tranche.
- Aucun double compte entre inventaire agrégé, ledger physique, cargo et stock de destination.
- Réserver ne détruit pas la quantité; envoyer retire du dépôt source et crée un cargo.
- Livraison = reçu de destination validé.
- Prix et contrats ne créent pas de monnaie; journal à double entrée.
- Produits périssables vieillissent pendant stockage et transport.
- Une fermeture de route affecte réellement temps, coût et disponibilité.

## CBD, THC et conformité

Les règles sont attachées à une juridiction et à une date d'effet. Distinguer chanvre agricole, fractions de la plante, cannabinoïdes, aliments, cosmétiques, produits de laboratoire et médicaments. Une licence agricole n'est pas une autorisation générale de vendre tout produit fini. Les seuils ou cadres d'un pays ne doivent pas être appliqués à un autre.

Les étapes de laboratoire sont abstraites en jeu : préparation de lot, contrôle d'identité, test simulé, certificat, statut conforme/non conforme, coût, capacité, inspection et rappel. Aucun protocole pratique d'extraction, purification, formulation, dosage ou contournement réglementaire ne fait partie du design. Le codex ne formule pas de bénéfice médical non démontré.


## Contrat universel des items et interactions

Aucun objet manipulable n'est un simple compteur ou un mesh décoratif. Chaque objet/stack a une identité métier stable, un propriétaire et un emplacement unique ; un conteneur représente physiquement sac, coffre, poste, étal, machine ou cargo. Ramasser, porter, ranger, récolter, transformer, équiper, consommer, acheter et livrer sont des transitions réelles et sauvegardées. Le rendu et le HUD ne sont que des projections.

La chaîne canonique est définie dans [`docs/architecture/physical-items-and-interactions.md`](../architecture/physical-items-and-interactions.md), le backend de commandes dans [`authoritative-gameplay-backend.md`](../architecture/authoritative-gameplay-backend.md) et les automatismes dans [`world-automation-and-job-runtime.md`](../architecture/world-automation-and-job-runtime.md). Ces documents distinguent la cible du code actuellement actif.


## Matrice d’automatisation et d’objets réels

Les workflows du domaine doivent se conformer à [`world-item-automation-matrix.md`](../architecture/world-item-automation-matrix.md) : les mêmes IDs/quantités passent du monde aux conteneurs, PNJ, machines, cargos, marchés et quêtes par des commandes transactionnelles.
