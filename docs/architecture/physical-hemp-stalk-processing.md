# Filière physique des tiges de chanvre — preview.28

**Statut :** première verticale de préparation et de teillage intégrée au registre physique de Basse-Rive. La chaîne commence avec le lot de tiges fraîches créé par `harvestPhysicalCrop()` et se termine avec quatre lots distincts dans le buffer de la teilleuse. Les transformations aval en fil, toile, corde, papier, panneaux et isolants ne sont pas encore raccordées à ces nouvelles sorties.

## Périmètre runtime

Module métier : `src/simulation/physicalHempIndustry.ts`. Les trois installations sont déclarées dans `physicalHempIndustryLayout.ts`, reprises par les obstacles de `villageLayout.ts` et rendues par `PhysicalHempSeedIndustryProps` dans `GreenDistrict.tsx`.

| Poste | Identifiant | Entrée | Sortie | Temps de jeu |
|---|---|---|---|---:|
| Aire extérieure de rouissage | `basse-rive-hemp-stalk-retting` | 2 `tige_chanvre_fraiche` | 2 `tige_chanvre_rouie` | 32 ticks |
| Séchoir | `basse-rive-hemp-stalk-dryer` | 2 `tige_chanvre_rouie` | 2 `tige_chanvre_seche` | 10 ticks |
| Teilleuse mécanique | `basse-rive-hemp-stalk-decorticator` | 2 `tige_chanvre_seche` | 4 coproduits séparés | 8 ticks |

Chaque poste possède un acteur machine, des buffers d'entrée et de sortie réels et une politique `autoSupply`/`autoStart`. Les objets récoltés au sol sont collectés par le dispatcher physique existant. Les transferts conservent les `ItemEntity.id` ; les recettes produisent des IDs enfants, lots et provenances reliés à la récolte. Les buffers et définitions sont ajoutés par migration idempotente et restent vides au démarrage : l'ajout des machines ne crée pas de tiges, de fibres ni de stock fictif.

## Graphe et bilan matière du prototype

```text
Récolte du champ
  └─ 2 tiges fraîches : 0,90 kg (64 % d'humidité de simulation)
       ↓ rouissage (32 ticks compressés)
     2 tiges rouies : 0,90 kg
       ↓ séchage (10 ticks)
     2 tiges sèches : 0,36 kg (12 % d'humidité de simulation)
       + 0,54 kg de perte documentée : eau évaporée + volatils du rouissage
       ↓ teillage mécanique (8 ticks)
     0,075 kg fibre bast longue
     0,030 kg étoupe (fibre courte)
     0,225 kg chènevotte de teillage
     0,030 kg poussières de teillage
     Total : 0,360 kg — bilan conservé
```

Les IDs physiques de coproduits sont dédiés : `fibre_bast_longue_chanvre_physique`, `etoupe_chanvre_physique`, `chenevotte_teillage_chanvre_physique` et `poussiere_teillage_chanvre_physique`. En particulier, les deux derniers **ne réutilisent pas** les IDs legacy `chenevotte` et `poussiere_chanvre` : les anciens consommateurs et le `MaterialLedger` ne doivent pas voir une seconde autorité de stock avant migration coordonnée.

Les fractions fibreuses et minérales sont quatre `ItemEntity` séparées. Elles héritent de la qualité et de la provenance récolte/cultivar, ont des masses et volumes catalogue, et sont placées dans le vrai buffer de sortie. La fibre longue, l'étoupe, la chènevotte et la poussière portent les tags `material`/`fiber`/`hemp` (selon la fraction) et des prix unitaires dans la catégorie matériaux du magasin des biens des foyers ; la vente exige toujours de transférer le vrai lot à l'étal. Cela n'implique pas encore qu'un atelier textile, un papetier ou un chantier consomme ces IDs.

## Paramètres : simplifications explicites

- Les durées en ticks sont une **compression de temps de jeu**, pas une équivalence physique universelle. Le rouissage à la rosée est une transformation de lot temporisée pour cette verticale ; la météo, la pluie, le retournement des andains, la température, la microbiologie, la maturité et la couleur de la tige ne pilotent pas encore sa progression.
- Le séchage fixe actuellement le produit à 12 % d'humidité de simulation, proche de la plage de stockage visée par des guides de production fibre, mais il ne possède pas encore de séchoir chauffant, d'énergie, de ventilation ou de consommation d'eau.
- La distribution de masse au teillage est une recette de test déterministe. Pour deux tiges sèches de 0,36 kg, 0,105 kg de fibres bast (longue + étoupe), 0,225 kg de chènevotte et 0,030 kg de poussières sont obtenus. La part de fibres bast est d'environ 29 % de la masse sèche d'entrée dans ce scénario. C'est une cible de plausibilité, pas une garantie de rendement par cultivar ou machine.
- Le poste appelé « teilleuse mécanique » regroupe pour l'instant la séparation primaire. Le cassage, le nettoyage/scutching, le peignage/hackling, le classement de longueur et l'égrenage restent des étapes futures séparées.
- La chaîne s'appuie sur le dispatcher et les work orders génériques ; elle ne simule pas encore un métier de teilleur dédié, des compétences, des équipes, une maintenance/énergie ou des horaires spécialisés.

## Références agronomiques externes

- [Rutgers Cooperative Extension — Hemp Production for Fiber](https://extension.rutgers.edu/fs1343) : le rouissage au champ est dépendant de la rosée/pluie ; les références canadiennes données dans la fiche sont de l'ordre de 21 à 28 jours, et le stockage en balle vise une humidité sous 15 %.
- [Manitoba Agriculture — Industrial Hemp Production and Management](https://www.gov.mb.ca/agriculture/crops/crop-management/hemp-production.html) : décrit un rouissage à la rosée au champ de 4 à 6 semaines selon la météo et une humidité de balle recherchée sous 14 %.
- [BioResources — A critical review of industrial fiber hemp anatomy, agronomic practices, and valorization into sustainable bioproducts](https://bioresources.cnr.ncsu.edu/resources/a-critical-review-of-industrial-fiber-hemp-anatomy-agronomic-practices-and-valorization-into-sustainable-bioproducts/) : présente le séchage avant stockage, la séparation mécanique, la poussière comme fraction dépendante du procédé et les traitements de scutching/hackling pour préparer la fibre textile.
- [University of Vermont Extension — Field Retting Photo Guide](https://www.uvm.edu/d10-files/documents/2025-12/Field-Retting-Fact-Sheet-4.pdf) : illustre les andains de tiges au sol et souligne la dépendance du processus à l'humidité et à la température.

Ces références justifient les distinctions de procédé, mais ne valident pas numériquement les durées ou rendements du jeu. Le modèle doit évoluer vers des lots météo-dépendants et une calibration par cultivar/équipement avant d'être présenté comme une simulation agronomique complète.

## Tests d'acceptation

`node tools/verify-physical-hemp-stalk-chain.mjs` compile les modules concernés en TypeScript strict, plante et récolte le cultivar réel, laisse le dispatcher transporter les mêmes lots entre les trois postes, avance les ticks jusqu'aux quatre coproduits, vérifie le bilan du séchage et du teillage, la parenté du lot, les IDs distincts du legacy, l'intégrité du monde et le round-trip JSON.

La chaîne est considérée **opérationnelle jusqu'au teillage primaire**, pas jusqu'au textile, au papier ou à la construction. Voir `NEXT_TASK.md` pour la suite.
