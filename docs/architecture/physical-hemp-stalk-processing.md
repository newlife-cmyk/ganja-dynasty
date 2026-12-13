# Filière physique des tiges de chanvre — preview.30

**Statut :** chaîne physique opérationnelle de la récolte jusqu’au fil, cordage et papier utilitaire A4. Les postes de préparation des tiges alimentent le rouet, le banc de retordage et la branche tow court → pulpe → feuilles. Le tissage, les vêtements, les feutres non tissés, le papier fini et les matériaux de construction restent à développer.

## Périmètre runtime

Module métier : `src/simulation/physicalHempIndustry.ts`. Les postes et leurs aires de manutention sont déclarés dans `physicalHempIndustryLayout.ts`, ajoutés aux obstacles de navigation/physique par `villageLayout.ts`, et rendus dans `GreenDistrict.tsx`.

| Poste | Identifiant | Entrée | Sortie par lot de deux tiges sèches | Durée de recette |
|---|---|---|---|---:|
| Aire extérieure de rouissage | `basse-rive-hemp-stalk-retting` | 2 `tige_chanvre_fraiche` | 2 `tige_chanvre_rouie` | 32 ticks |
| Séchoir | `basse-rive-hemp-stalk-dryer` | 2 tiges rouies | 2 `tige_chanvre_seche` | 10 ticks |
| Rouleaux de cassage | `basse-rive-hemp-stalk-decorticator` | 2 tiges sèches | 1 fibre bast cassée + chènevotte + poussières | 7 ticks |
| Teilleuse à lames / scutching | `basse-rive-hemp-stalk-scutcher` | 1 fibre bast cassée | bast teillé + étoupe + fines | 6 ticks |
| Peigne mécanique / hackling | `basse-rive-hemp-stalk-hackler` | 1 bast teillé | fibre longue peignée + étoupe + fines | 7 ticks |
| Rouet mécanique / filature | `basse-rive-hemp-yarn-spinner` | 1 fibre longue peignée admissible (grade A ou B selon recette) | fil fin/standard + déchets de filature | 8 ticks |
| Banc de retordage | `basse-rive-hemp-cordage-twister` | 2 lots de fil du même grade/classe | cordage deux brins + déchets de torsion | 7 ticks |

Chaque poste possède un acteur machine, des buffers `ContainerEntity` réels, une politique `autoSupply`/`autoStart`, un ordre de travail et le dispatcher de transport commun. Les buffers sont vides à la création ; les capacités de tous les postes mécaniques aval sont volontairement bornées. Les `ItemEntity` sont transférés par A* entre les postes, pas copiés dans un compteur.

## Chaîne de transformation

```text
Culture récoltée
  └─ tiges fraîches (lot physique, provenance crop/cultivar)
       ↓ rouissage à la rosée — 32 ticks de jeu, abstraction temporisée
     tiges rouies
       ↓ séchage — 10 ticks
     tiges sèches : 0,36 kg par lot de deux tiges
       ↓ cassage aux rouleaux — 7 ticks
     0,105 kg bast cassé (intermédiaire)
     0,225 kg chènevotte
     0,030 kg poussières de cassage
       ↓ scutching/teillage à lames — 6 ticks
     0,077 kg bast teillé (intermédiaire)
     0,023 kg étoupe de teillage
     0,005 kg fines de teillage
       ↓ hackling/peignage — 7 ticks
     0,060 kg fibre bast longue peignée
     0,012 kg étoupe de peignage
     0,005 kg fines de peignage
       ↓ filature fine (A) ou standard (B) — 8 ticks
     0,054 kg fil + 0,006 kg déchets de filature
       ↓ retordage distinct — 7 ticks, deux lots de fil requis
     0,100 kg cordage deux brins + 0,008 kg déchets de torsion
```

Bilan total en sortie des fractions finales :

- Chènevotte : 0,225 kg
- Poussières du cassage : 0,030 kg
- Étoupe de teillage : 0,023 kg
- Fines de teillage : 0,005 kg
- Fibre longue peignée : 0,060 kg
- Étoupe de peignage : 0,012 kg
- Fines de peignage : 0,005 kg
- **Total : 0,360 kg**, soit la masse sèche d'entrée. Les intermédiaires bast cassé et bast teillé sont consommés par l'étape suivante ; ils ne sont pas comptés une deuxième fois dans le produit final.

Les masses, durées et proportions sont des paramètres de recettes déterministes du jeu, pas des rendements agricoles universels. Le séchage de deux tiges fraîches passe toujours de 0,90 kg à 0,36 kg dans ce scénario et documente une perte de 0,54 kg (eau évaporée et volatils du rouissage).

## Profil de fibre et classement

`ItemEntity.hempFiberProfile` transporte avec le même objet un profil mesuré de gameplay : `fiberClass`, grade, P10, longueur moyenne, P90, hurd résiduel, fines et humidité. Le profil est ajouté à l'objet de sortie par la recette, contrôlé par `isValidPhysicalHempFiberProfile`, puis conservé lors des transports et du round-trip JSON.

| Fraction fibreuse | P10 / moyenne / P90 | Hurd résiduel | Fines | Humidité | Grade interne |
|---|---:|---:|---:|---:|---|
| Bast teillé avant peignage | 230 / 460 / 700 mm | 2,2 % | 1,5 % | 12 % | B |
| Étoupe de teillage | 50 / 125 / 240 mm | 2,4 % | 2,5 % | 12 % | C |
| Fibre bast longue peignée | 360 / 580 / 760 mm | 0,7 % | 0,8 % | 12 % | A |
| Étoupe de peignage | 30 / 85 / 180 mm | 2,0 % | 3,2 % | 12 % | C |

Les grades A/B/C et les seuils de classement sont **une règle interne au jeu**, utile pour différencier les futures recettes aval et le prix de marché. Ce n'est ni une certification ni une transposition normative. Le système valide que P10 ≤ moyenne ≤ P90 et que chaque grade correspond bien au profil publié.

## Filature et retordage — preview.30

Deux nouveaux postes physiques sont déclarés dans `physicalHempIndustryLayout.ts`, ajoutés au layout de navigation/collision et projetés dans `GreenDistrict.tsx` :

| Poste | Recette | Exigence d'entrée | Sorties | Durée |
|---|---|---|---|---:|
| Rouet mécanique (`basse-rive-hemp-yarn-spinner`) | Fil fin | 1 ItemEntity bast long peigné, grade A, P10 ≥ 300 mm, moyenne ≥ 400 mm, humidité ≤ 15 %, hurd ≤ 1,5 %, fines ≤ 1,5 % | 0,054 kg fil fin (30 Tex, 320 tours/m) + 0,006 kg déchets | 8 ticks |
| Rouet mécanique | Fil standard | 1 ItemEntity bast long peigné, grade B, P10 ≥ 150 mm, moyenne ≥ 300 mm, humidité ≤ 15 %, hurd ≤ 3 %, fines ≤ 2 % | 0,054 kg fil standard (50 Tex, 220 tours/m) + 0,006 kg déchets | 8 ticks |
| Banc de retordage (`basse-rive-hemp-cordage-twister`) | Cordage fin | 2 ItemEntity fil fin | 0,100 kg cordage deux brins + 0,008 kg déchets de torsion | 7 ticks |
| Banc de retordage | Cordage standard | 2 ItemEntity fil standard | 0,100 kg cordage deux brins + 0,008 kg déchets de torsion | 7 ticks |

Chaque opération utilise une recette réservant les ItemEntity précis dans les buffers réels ; les deux stations ont des capacités bornées et des policies `autoSupply`/`autoStart`. Le supply, le démarrage automatique, le choix de recette et le dépôt manuel appliquent le même filtre `hempFiberRequirement` : une fibre grade C ou une étoupe ne peut pas être substituée à une longue fibre admissible. Le retordage est une étape indépendante : il ne consomme que deux lots de fil déjà filés, jamais une tige ou une fibre brute.

La filature conserve la masse de 0,060 kg de la fibre d'entrée (0,054 kg fil + 0,006 kg déchets). Le retordage conserve 0,108 kg (0,100 kg cordage + 0,008 kg déchets) pour deux lots de fil de 0,054 kg. Ces nombres sont des paramètres de recette du jeu ; ils ne constituent pas des rendements industriels de référence.

Les objets de sortie reçoivent `hempYarnProfile` ou `hempCordageProfile` avec classe, grade source, longueur moyenne, titre Tex, torsion ou nombre de brins. La traçabilité et la qualité héritées passent par les événements/parents de recette. Les IDs fil, cordage et déchets ont des prix d'achat/vente dans le marché des biens, sans stock prérempli : la vente déplace le même ItemEntity.

**Couverture de validation :** le scénario principal cultive et récolte réellement deux lots de tiges, les transporte par le dispatcher A* (31 hauls au total), puis réalise deux filatures grade A et un cordage fin. Une branche de fixture ajoute des fibres grade B pour tester fil standard/cordage standard ; une fibre grade C est explicitement refusée par le planificateur. Le total matière de la ligne testée reste 0,720 kg pour deux lots de 0,360 kg. La branche grade B est un test de contrat des recettes/supply, pas une deuxième récolte réelle grade B.

## Identifiants et compatibilité sauvegarde

- `HEMP_STALK_DECORTICATOR_ID` est conservé comme identifiant historique de la station de cassage (`HEMP_STALK_BREAKER_ID` est son alias). Les tags `hemp-stalk-decortication` et `hemp-stalk-breaking` coexistent pour éviter de casser les références de station.
- La recette preview.28 `hemp-stalk-mechanical-decortication` est conservée dans `PHYSICAL_HEMP_LEGACY_STALK_RECIPE_IDS` pour qu'un ordre déjà en cours ou un reçu sauvegardé puisse encore la résoudre. La nouvelle politique de supply du poste sélectionne la recette de cassage, qui crée l'intermédiaire bast cassé et les fractions dures.
- Les nouveaux IDs intermédiaires et coproduits physiques ne remplacent pas les anciens IDs du `MaterialLedger`. En particulier, la chènevotte et les poussières physiques restent distinctes des stocks agrégés historiques.
- La fibre longue, l'étoupe et les intermédiaires fibreux sont classés dans la catégorie matériaux du marché des biens via leurs tags physiques ; cela ne crée pas une offre commerciale automatiquement. Il faut toujours déplacer le même objet vers le marché.
- `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` restent inchangés ; les nouvelles définitions et stations sont ajoutées par migration idempotente sans préremplissage.

## Limites et recherches

Les sources techniques décrivent la séquence typique après rouissage : les rouleaux de cassage fragmentent la partie ligneuse, le scutching enlève les particules de chènevotte et fibres courtes, puis le hackling aligne et affine les faisceaux de fibres. Elles distinguent la filière de fibre longue peignée de la filière fibres courtes/tow, qui peut aller vers cardage ou produits non tissés. Voir notamment [Springer — Industrial hemp fibre processing review](https://link.springer.com/article/10.1007/s10570-020-03459-3), [MDPI — Hemp fibre processing and applications](https://www.mdpi.com/2073-4360/13/23/4191) et [BioResources — Critical review of industrial fiber hemp](https://bioresources.cnr.ncsu.edu/resources/a-critical-review-of-industrial-fiber-hemp-anatomy-agronomic-practices-and-valorization-into-sustainable-bioproducts/).

Simplifications toujours présentes :

- Le rouissage reste une durée de jeu fixe, non pilotée par rosée, pluie, température, humidité, microbiologie ou retournement d'andains.
- Le séchage fixe l'humidité de simulation à 12 % sans ventilation, énergie, risque d'incendie ou contrôle de séchage.
- Les propriétés de longueur et de propreté sont déterministes par recette ; elles ne varient pas encore selon cultivar, météo, maturité, état de tige, usure de machine ou compétence opérateur.
- Le temps de recette, les masses et les grades sont des paramètres gameplay à calibrer, pas des mesures industrielles garanties.
- Les machines ont des capacités et buffers réels, mais la maintenance, la puissance, les vitesses variables et les profils de métier restent à créer.
- Le fil est disponible pour les futurs métiers, mais aucun métier à tisser, tricoteur ou atelier de confection n’en fait encore une toile ou un vêtement. Les étoupes et les fines ne sont pas encore consommées par cardage/papier ; la chènevotte n’a pas encore de recette béton de chanvre/panneau/compost.

## Vérification d'acceptation

`node tools/verify-physical-hemp-stalk-chain.mjs` compile les modules de simulation en TypeScript strict, sème et récolte une vraie parcelle, laisse le dispatcher transporter les lots à travers les sept postes, contrôle les work orders, buffers bornés, sorties et masses par recette, profils de fibre/fil/cordage, classement A/B/C, recettes grade-aware, fil/cordage, provenance, prix, séparation d’IDs legacy, invariants et round-trip JSON. Ce test ne remplace pas un build Vite ni un test navigateur/WebGL.

## Papeterie à partir des étoupes — preview.31

La filière secondaire utilise les étoupes de teillage et de peignage, toutes deux de classe tow/grade C. Une cardeuse commune dispose de deux recettes et produit 10 g de tow court cardé plus des fines distinctes. La cuve à pâte consomme 10 g de matière sèche et 150 ml d'eau physique issue du réservoir de la papeterie. Le profil de pâte mémorise matière sèche, eau ajoutée, humidité, contamination et origine grade C. La formeuse-presse-séchoir fabrique trois feuilles A4 individuelles et une chute de bord par lot ; l'eau égouttée/évaporée est déclarée comme perte de processus, sans perte de matière végétale sèche.

Le réservoir de 12 L est une `ContainerEntity` vide, whitelistée `paper-pulp-water`. BUD doit y déposer un véritable `ItemEntity` obtenu au puits fini ; le dispatcher prélève ensuite l'eau, la transporte et la dépose à la cuve. L'ownership `community:basse-rive-paper-mill` est autorisé au résident pour le retrait, à sa sacoche privée pour la restitution et à l'automation uniquement depuis son entrée de cuve. Les nouveaux profils pâte/papier sont validés au cœur physique et le même `matchesPhysicalRecipeInput` filtre recette, auto-supply et dépôt manuel.

Détails des recettes, bilans, profils, stockage, limites et tests : [`physical-hemp-paper-processing.md`](physical-hemp-paper-processing.md). Le scénario bout en bout est intégré à `node tools/verify-physical-hemp-stalk-chain.mjs` (232 assertions) ; le contrat isolé est `node tools/verify-physical-hemp-paper-contract.mjs` (19 assertions). Le marché des biens reconnaît les nouveaux IDs et la vente d'une feuille A4 est couverte (55 assertions). Les feuilles sont une catégorie utilitaire de gameplay, pas une certification. Le feutre, le papier recyclé, les additifs, l'impression et le hemp-lime restent à développer.
