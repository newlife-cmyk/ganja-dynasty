# Filière physique des tiges de chanvre — preview.29

**Statut :** chaîne physique opérationnelle de la récolte au classement primaire des fibres longues et courtes. Le flux passe maintenant par cinq postes automatisés : rouissage, séchage, cassage, scutching/teillage à lames et hackling/peignage. Les fils, cordages, toiles, papiers et matériaux de construction ne sont pas encore fabriqués par cette verticale.

## Périmètre runtime

Module métier : `src/simulation/physicalHempIndustry.ts`. Les postes et leurs aires de manutention sont déclarés dans `physicalHempIndustryLayout.ts`, ajoutés aux obstacles de navigation/physique par `villageLayout.ts`, et rendus dans `GreenDistrict.tsx`.

| Poste | Identifiant | Entrée | Sortie par lot de deux tiges sèches | Durée de recette |
|---|---|---|---|---:|
| Aire extérieure de rouissage | `basse-rive-hemp-stalk-retting` | 2 `tige_chanvre_fraiche` | 2 `tige_chanvre_rouie` | 32 ticks |
| Séchoir | `basse-rive-hemp-stalk-dryer` | 2 tiges rouies | 2 `tige_chanvre_seche` | 10 ticks |
| Rouleaux de cassage | `basse-rive-hemp-stalk-decorticator` | 2 tiges sèches | 1 fibre bast cassée + chènevotte + poussières | 7 ticks |
| Teilleuse à lames / scutching | `basse-rive-hemp-stalk-scutcher` | 1 fibre bast cassée | bast teillé + étoupe + fines | 6 ticks |
| Peigne mécanique / hackling | `basse-rive-hemp-stalk-hackler` | 1 bast teillé | fibre longue peignée + étoupe + fines | 7 ticks |

Chaque poste possède un acteur machine, des buffers `ContainerEntity` réels, une politique `autoSupply`/`autoStart`, un ordre de travail et le dispatcher de transport commun. Les buffers sont vides à la création ; la capacité des trois postes mécaniques est volontairement bornée. Les `ItemEntity` sont transférés par A* entre les postes, pas copiés dans un compteur.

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
- Les fibres ne sont pas encore consommées par une filature, un retordeur, un métier à tisser ou un papetier. La chènevotte et les fines ne sont pas encore raccordées à des recettes explicites de béton de chanvre/papier/compost.

## Vérification d'acceptation

`node tools/verify-physical-hemp-stalk-chain.mjs` compile les modules de simulation en TypeScript strict, sème et récolte une vraie parcelle, laisse le dispatcher transporter deux lots récoltés à travers les cinq postes, contrôle le nombre de work orders, les buffers bornés, les sorties et masses par recette, les quatre profils de fibre, le classement A/B/C, la provenance, la séparation d'IDs legacy, les invariants et le round-trip JSON. Ce test ne remplace pas un build Vite ni un test navigateur/WebGL.
