# Papeterie physique à base de fibres courtes de chanvre — preview.31

**Statut runtime :** la ligne physique Basse-Rive transforme désormais les étoupes de teillage et de peignage en tow cardé, puis en pâte humide et en feuilles A4 utilitaires. Les quatre recettes, trois ateliers, réservoir d'eau, buffers, ordres automatisés, transport A*, profils papier et prix de marché sont intégrés. Le carton/panneau chanvre-chaux, les feutres non tissés, le blanchiment, l'impression, le couchage et le façonnage avancé ne sont pas inclus.

## Périmètre et identité physique

Module métier : `src/simulation/physicalHempIndustry.ts`. Profils et filtre recette : `src/simulation/physicalWorldCore.ts`. Stockage d'eau dans le monde : `HEMP_PAPER_WATER_RESERVOIR_ID`. Interaction de dépôt de BUD : `stockPhysicalPaperWaterReservoir` dans `src/core/store.ts`. Projection 3D et interaction E : `src/world/GreenDistrict.tsx`.

| Atelier / station | ID runtime | Entrée | Sortie | Durée |
|---|---|---|---|---:|
| Cardeuse de tow | `basse-rive-hemp-tow-carder` | étoupe de teillage OU étoupe de peignage, uniquement grade C admissible | tow court cardé + fines de cardage | 5 ticks |
| Cuve à pâte | `basse-rive-hemp-paper-pulp-vat` | tow cardé grade C + 150 ml d'eau physique | 160 g de pâte humide par lot (10 g sec + 150 g eau) | 7 ticks |
| Formeuse / presse / séchoir à feuilles | `basse-rive-hemp-paper-former` | pâte humide dans la plage d'humidité/contamination | trois feuilles A4 individuelles + une chute de bord | 9 ticks |

Les trois postes possèdent des `PhysicalWorkstation`, des buffers `ContainerEntity` bornés et vides à la migration, des acteurs machine et `autoSupply`/`autoStart`. Le dispatcher A* transporte les mêmes `ItemEntity` ; aucune quantité n'est ajoutée dans un compteur de marché.

## Flux matière

```text
Récolte physique des tiges
  └─ rouissage → séchage → cassage → scutching → hackling
       ├─ étoupe de teillage (grade C)
       └─ étoupe de peignage (grade C)
             ↓ cardage (recettes séparées, même cardeuse)
       tow court cardé + fines de cardage
             ↓ cuve à pâte
       10 g de matière sèche + 150 ml d'eau réelle
             ↓ pâte humide : 160 g, humidité 93,75 %
       formeuse / égouttage / pressage / séchage
             ├─ 3 feuilles A4 individuelles, 3 g de fibre sèche chacune
             └─ 1 chute de bord, 1 g de fibre sèche
```

Un scénario complet de deux lots de récolte active quatre cardages : deux étoupes de teillage et deux étoupes de peignage. Il produit quatre pâtes humides et consomme 600 ml d'eau réellement puisée. La formeuse produit 12 feuilles A4 et 4 chutes de bord.

### Masses et profils

- Cardage scutch tow : 23 g d'étoupe → 10 g de tow cardé + 13 g de fines. Cardage hackling tow : 12 g → 10 g de tow cardé + 2 g de fines. Les fines sont des `ItemEntity` séparés ; elles ne sont pas ajoutées à la pâte.
- Pulpage : 10 g de matière végétale sèche + 150 ml d'eau = 160 g de pâte humide ; le profil `hempPulpProfile` mémorise la matière sèche, les ml ajoutés, la contamination, l'humidité calculée (93,75 %) et le grade C d'origine.
- Formage : chaque feuille A4 possède un profil `hempPaperProfile` (210 × 297 mm, 48,1000481 g/m², 3 g de matière sèche, humidité finale 4 %). La chute (70 × 297 mm) contient 1 g de matière sèche. Trois feuilles + une chute représentent 10 g de matière végétale sèche, conservée.
- Égouttage et séchage enlèvent explicitement 149,583333 g par lot de pâte. Le `massBalance` est `documented-loss` avec motif `paper-press-drainage-and-drying-water-loss`; ce n'est pas une disparition silencieuse de la matière sèche.

Ces masses, taux et dimensions de fabrication sont des paramètres de recette de gameplay, pas des garanties industrielles. La catégorie A4 utilitaire et le basis weight sont un modèle interne de qualité, pas une certification ou une norme de papier commercial.

## Eau physique et propriété

Le réservoir de papeterie est une `ContainerEntity` de 12 L, autorisée uniquement au tag `paper-pulp-water`, et démarre vide. BUD doit d'abord puiser l'eau dans le puits fini du compost, qui crée un véritable `ItemEntity` `eau_compost_physique` avec provenance et reçu ; il dépose ensuite cet objet dans le réservoir via l'interaction E. L'action `PaperMillWaterStocked` transfère la propriété à `community:basse-rive-paper-mill` sans changer l'identité de l'objet.

Le dispatcher peut ensuite prendre l'eau du réservoir, la transporter dans le sac du résident et la déposer dans l'entrée de la cuve. Les permissions distinguent le retrait du réservoir, la restitution du lot porté et la consommation par l'acteur automation du seul input de la cuve à pâte. Le reste de la réserve du puits demeure géré par le système d'eau existant ; la cuve et la recette ne créent jamais de liquide.

Le puisage manuel de BUD est soumis au plancher source commun de 1 500 ml, même si la commande n'envoie pas explicitement de minimum. Ce plancher préserve le réapprovisionnement de la cour de chaux ; il est distinct des réserves appliquées ensuite dans le réservoir de chaux. Voir [l'allocation partagée de l'eau](physical-water-resource-allocation.md).

## Contrats de qualité et accès

`PhysicalHempFiberProfile`/`hempFiberRequirement` restent la source commune de vérité pour le cardage et le pulpage : classe `tow`, grade C et seuils de longueur/humidité/impuretés. Les fibres longues grade A/B ne peuvent pas entrer dans les recettes de papier. `PhysicalHempPulpProfile` et `hempPulpRequirement` filtrent au formage la matière sèche minimale, la contamination maximale (1 000 ppm) et une plage d'humidité de 90–96 %. Le matcher `matchesPhysicalRecipeInput` est partagé par le planificateur de recette, l'auto-supply, le choix automatique et le dépôt manuel dans le store.

Le profile papier vérifie la cohérence surface × grammage et masse sèche ; chaque feuille et chute a son identité, son lot et sa provenance récolte. Les entrées cardées, pâte humide, feuilles et chutes reçoivent un prix producteur et étal dans le marché des biens, sans stock initial. La vente conserve le même `ItemEntity`.

## Sauvegarde et limites

La migration est additive et idempotente : elle ajoute les définitions, recettes, postes, buffers et réservoir vide. `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` sont conservés. Le réservoir peut être vide après consommation complète ; ses ItemEntity d'eau terminés gardent leur quantité historique selon le contrat de transaction physique.

Non inclus : préparation de pâte chimique ou mécanique approfondie, blanchiment, additifs/encollage, couchage, impression, découpe commerciale au-delà des chutes, papier recyclé, carton/panneau, feutre non tissé, énergie réelle, eau de procédé en circuit fermé et maintenance spécialisée. Les fines de cardage restent des coproduits stockables/valorisables au marché mais ne sont pas encore consommées par une recette physique compost/papier.

## Validation

- `node tools/verify-physical-hemp-stalk-chain.mjs` : 232 assertions de bout en bout sur deux lots récoltés, les opérations fibre, filature/cordage, les deux filières de cardage, le stockage/transport de 600 ml d'eau, quatre pulpages, quatre formages, 12 feuilles, quatre chutes, bilans, provenance, invariants et sauvegarde JSON.
- `node tools/verify-physical-hemp-paper-contract.mjs` : 19 assertions isolées sur les trois postes, buffers vides, filtrage grade C/tow, refus grade A, profil pâte contaminé, profil A4, eau communautaire et permissions de transport.
- `node tools/verify-physical-household-goods.mjs` : 55 assertions, prix et catégories papier/coproducts ainsi que vente d'une feuille A4 physique au rayon matériaux.
- TypeScript strict de la simulation, checks skills/docs/version et audits de rendu sont exécutés séparément. Ce test ne remplace pas Vitest complet, build Vite, Netlify ou test navigateur/WebGL.
