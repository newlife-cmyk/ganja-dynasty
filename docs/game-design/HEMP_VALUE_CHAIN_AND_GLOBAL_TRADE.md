# Filière chanvre, maison à l'assiette et commerce global

## Principes de modèle

Le chanvre n'est pas une ressource unique. Une culture a une variété, une parcelle, un cycle, une qualité, un rendement, des besoins et des aléas. La récolte est fractionnée en tiges et graines physiques distinctes ; chaque fraction est ensuite séparée en sous-produits compatibles. Les conversions respectent un bilan matière : entrées = produits + coproduits + pertes documentées, dans des unités cohérentes.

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

---

## 12. Branche graines : une économie alimentaire et industrielle à choix

Le rendement de la graine devient une décision de gestion. Au moment de récolter, Bud et ses cultivateurs séparent les tiges et les graines. Le lot de graines doit être séché, nettoyé et classé avant d'être stocké. Une réserve de semences germinatives est protégée ; seul le surplus peut entrer dans la transformation. Le joueur fixe un quota de replantation, un stock de sécurité et une priorité de production, plutôt que de surveiller chaque graine.

### Arbre de matières

```text
Graine récoltée
  → séchage/nettoyage
  → graine nettoyée ──→ réserve semences / replantation
      → décorticage
          → cœurs de graines
              ├─ consommés entiers (snacks, garnitures, mélanges)
              ├─ broyage → beurre/purée de graines
              └─ pressage → huile + tourteau
                                └─ mouture → farine protéinée
          → coques → farine fibreuse / substrat / compost
  → menue paille et fines → compost / matériaux de faible grade / récupération
```

### Choix du joueur

Un même lot ne peut pas tout produire à la fois : le pressage consomme les cœurs destinés au beurre ou aux graines entières. L'huile peut se vendre plus cher sur le marché culinaire ou alimenter les ateliers de savon, baume, soin ou produits techniques. Le tourteau peut devenir farine protéinée et enrichir les recettes. La purée de graines devient un ingrédient premium, utilisable sur tartines, pains, sauces et plats de restauration. Les coques et les fines ont un débouché séparé.

**Beurre de chanvre** signifie ici une pâte à tartiner issue des cœurs de graines, comparable à un beurre d'oléagineux ; ce n'est pas du beurre laitier. L'huile de graines est une huile alimentaire fixe, distincte d'une huile CBD issue d'une filière botanique réglementée.

### Boucle ludique

BUD découvre ou répare un ancien atelier de graines, choisit une commande de marché, négocie un contrat d'approvisionnement, puis décide de l'allocation d'un lot rare. Les premières productions se font à la main/avec une machine rudimentaire ; un villageois qualifié automatise ensuite le nettoyage, la décortication, le pressage et la mouture. Les pannes, l'humidité, les buffers pleins, le manque de transporteur et la qualité des semences donnent des problèmes intéressants à résoudre sans transformer le jeu en microgestion.

## 13. La plante complète : cinq grandes économies qui se répondent

| Branche | Intrants et transformation | Marchandises/consommateurs | Décisions fun |
|---|---|---|---|
| Graines et alimentation | récolte grain, séchage, décorticage, pressage, mouture | cœurs, huile, beurre, tourteau, farine, cuisines, ménages | réserver semences ou vendre, huile ou beurre, qualité culinaire |
| Fibres et textile | tige, séchage/rouissage, teillage, peignage, filage, tissage | fibre, fil, toile, vêtements, corde, sacs, bâches, filets | investir dans qualité/longueur, commande urgente, réparation textile |
| Chènevotte et construction | cœur ligneux, calibration, mélange liants, pressage/panneaux | litière, isolants, chaux-chanvre, blocs, enduits, panneaux, emballage | construire plus vite ou mieux isoler, choisir les grades |
| Papier et récupération | fibres courtes, poussières, coques/fines propres, pulpage abstrait | papier, carton, emballage, pâte, compost et biomasse | récupérer un rebut ou payer une élimination, répondre à pénurie papier |
| Botanique et CBD réglementé | variété dédiée, parcelle et lot séparés, analyses de conformité abstraites | produits de botanique/bien-être autorisés, recherche, certificats | licence par région, qualité, analyse, rappel, réputation, conformité |

Les racines, feuilles, fleurs, menue paille et poussières ne doivent pas disparaître dans un seul champ « déchets ». Leur présence dans un lot, leur état sanitaire et leur destination déterminent s'ils peuvent servir à la recherche, au paillage, au compost, à un produit autorisé ou s'ils doivent être mis en quarantaine.

## 14. Interactivité et autonomie obligatoires

- Un sac de graines, un ballot, une bouteille d'huile, un pot de beurre, un sac de farine, une caisse de bouteilles, une bobine, une planche composite et un bloc de construction ont un `ItemEntity`/stack ID et un parent unique.
- Chaque machine a un buffer d'entrée/sortie ; l'entrée reçoit les mêmes items convoyés par BUD, panier ou charrette ; les produits apparaissent après l'échéance du WorkOrder et restent dans le buffer.
- Les PNJ récoltent, transportent, approvisionnent, démarrent les machines, récupèrent les coproduits et livrent les commandes sur la base de besoins publiés par les bâtiments.
- Les magasins et marchés ne vendent que les lots réellement présents ; une vente transfère l'item et règle les comptes dans la même transaction métier.
- Le joueur règle des politiques : quotas, priorités, stock minimum, qualité visée, poste assigné, horaires et mode de transport. Les ordres bloqués exposent le manque exact.
- Chaque fraction est utile ou coûte à éliminer : un coproduit sans débouché peut saturer un buffer et bloquer la machine ; l'industrie circulaire est une optimisation de gameplay, pas un bonus gratuit.

## 15. Réalité documentée vs équilibre du jeu

Les sources Purdue, USDA, UF/IFAS et les travaux de revue confirment les familles de procédés et de produits : nettoyage/séchage de graines, décorticage, huile, tourteau, farine/protéines, cœurs, fibres bast, chènevotte, poussières et produits papier/construction. Les valeurs de rendement, prix, durée, main-d'œuvre et ratios de recette du jeu sont des paramètres d'équilibrage stylisés, jamais des garanties agronomiques ou des conseils de fabrication. Voir [`docs/research/HEMP_RESEARCH_REFERENCES.md`](../research/HEMP_RESEARCH_REFERENCES.md).
