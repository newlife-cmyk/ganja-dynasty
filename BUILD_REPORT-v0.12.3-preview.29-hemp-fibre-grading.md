# Build report — Ganja Dynasty v0.12.3-preview.29

## Résumé

Preview.29 étend la filière des tiges de chanvre depuis les tiges récoltées réellement dans le champ jusqu'aux fractions fibreuses de teillage et de peignage. Le flux reste dans `PhysicalWorldState`, avec des `PhysicalWorkstation`, des `ContainerEntity`, des `ItemEntity`, des réservations de work orders et le dispatcher logistique A*.

## Implémentation

- Cinq recettes physiques actives : rouissage, séchage, cassage par rouleaux, scutching/teillage à lames, hackling/peignage.
- Deux nouveaux postes et leurs buffers/manutentions : teilleuse et peigne mécanique ; le poste historique `basse-rive-hemp-stalk-decorticator` reste la station des rouleaux de cassage.
- Intermédiaires de bast cassé et bast teillé, puis fibres longues peignées, étoupes et fines distinctes.
- Profil `ItemEntity.hempFiberProfile` validé et sauvegardé, avec classe long-bast/tow, grade A/B/C interne, P10/moyenne/P90, chènevotte résiduelle, fines et humidité.
- Recette preview.28 `hemp-stalk-mechanical-decortication` conservée pour compatibilité avec les ordres/reçus historiques ; la politique active sélectionne la nouvelle recette de cassage.
- Nouveaux prix du marché des biens pour les identifiants de tous les intermédiaires/fractions ; vente réelle du même `ItemEntity` de fibre grade A.
- Projections 3D des rouleaux, lames et peigne, et affichage des profils sur les objets d'atelier. Aucun gameplay n'est exécuté depuis `useFrame`.
- Version app `0.12.3-preview.29`; `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1` inchangés.

## Bilans matière du lot de référence

Pour deux tiges sèches, la recette du jeu représente 0,36 kg d'entrée aux rouleaux :

- Cassage : 0,105 kg bast cassé + 0,225 kg chènevotte + 0,030 kg poussières = 0,360 kg.
- Scutching : 0,077 kg bast teillé + 0,023 kg étoupe + 0,005 kg fines = 0,105 kg.
- Hackling : 0,060 kg fibre longue + 0,012 kg étoupe + 0,005 kg fines = 0,077 kg.
- Fractions finales : 0,360 kg au total ; les deux intermédiaires bast sont consommés par la recette aval et ne sont pas comptés deux fois.

Ces valeurs sont des paramètres de recette déterministes du gameplay, pas des rendements agronomiques ou industriels universels. Le rouissage et le séchage conservent les simplifications documentées : durées fixes et absence de modèle météo.

## Vérifications ciblées réussies

- Filière physique complète : 114 assertions ; deux lots récoltés, cinq recettes par lot, 25 transports A*, sept fractions finales par lot, intermédiaires, bilans matière, profils fibreux, provenance, invariants, recette legacy et round-trip JSON.
- Marché des biens : 50 assertions ; nouveaux IDs, prix, vente d'un item de fibre longue grade A et conservation de l'identité physique.
- Store du marché des biens : 16 assertions.
- Graines : 33 ; agriculture : 47 ; agriculture/store : 41 ; marché chanvrier : 39 ; achats autonomes des foyers : 39.
- Compost : 33 ; gestion : 26 ; eau : 22 ; travailleurs autonomes : 36.
- Noyau physique : 50 ; commandes : 142 ; scheduler transport : 11 ; ravitaillement atelier : 27 ; coursier : 62 ; flux coursier/store : 24 ; navigation piétonne : 29 ; déplacements résidents : 754.
- Achats alimentaires des foyers : 39 ; repas : 142 ; store alimentaire : 37 ; pose repas : 105.
- Rendu : intégrité 43 ; qualité graphique 22 ; adaptation 28 ; budget animation 13 ; migration PlayCanvas 42/42 ; diagnostics runtime 76 ; layout logistique 4 baies ; assets GLB/PBR validés.
- TypeScript strict des modules de simulation : réussite.
- Skills : 34 validés ; documentation : 246 liens locaux valides sur 164 fichiers Markdown ; contrat de version : 5/5 ; validation des assets GLB/PBR et textures : réussie.
- `git diff --check` : réussite.

Les suites ont été lancées via leurs scripts `node` ciblés ; elles ne sont pas un substitut à la suite Vitest globale.

## Vérification build / environnement — échec connu

- `npm test` ne démarre pas : `vitest: not found`.
- `npm run build` échoue pendant `tsc -b` : les dépendances de l'application ne sont pas installées dans l'environnement fourni, notamment `zustand`, `react`, `react/jsx-runtime`, `@react-three/fiber`, `@react-three/drei`, `@react-three/rapier`, `three`, `vite` et `@vitejs/plugin-react`. Les erreurs de types en cascade proviennent en grande partie de ces modules/types absents.
- Aucun lockfile npm/yarn/pnpm n'est présent dans l'archive de départ.
- Aucun test navigateur/WebGL ni build Netlify n'a été réalisé.

## Fichiers clés

- `src/simulation/physicalHempIndustry.ts`
- `src/simulation/physicalWorldCore.ts`
- `src/simulation/physicalWorldCommands.ts`
- `src/simulation/physicalHouseholdGoods.ts`
- `src/simulation/physicalHempIndustryLayout.ts`
- `src/world/GreenDistrict.tsx`
- `tools/verify-physical-hemp-stalk-chain.mjs`
- `tools/verify-physical-household-goods.mjs`
- `docs/architecture/physical-hemp-stalk-processing.md`

## Suite

Voir `NEXT_TASK.md` : filature grade-gated de fibres longues en fils, retordage en cordage, filière séparée pour les fibres courtes/tow, puis transformation explicite de la chènevotte et des fines.
