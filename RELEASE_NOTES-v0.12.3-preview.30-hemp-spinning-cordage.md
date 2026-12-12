# Ganja Dynasty v0.12.3-preview.30 — filature grade-aware et cordage physique

## Nouveautés

- Ajout d'un rouet mécanique et d'un banc de retordage comme ateliers physiques séparés, avec acteurs, buffers bornés, capacités finies, politiques autoSupply/autoStart et projection visuelle dans GreenDistrict.
- Deux recettes de filature : fil fin uniquement à partir d'une fibre bast longue peignée grade A, fil standard à partir d'une fibre bast longue peignée grade B. Longueur P10/moyenne, humidité, hurd résiduel et fines contraignent la recette ; grade C, tow et bast non conforme sont rejetés.
- Le filtrage des entrées est partagé entre allocation de recette, automation, planification de ravitaillement et dépôt manuel, pour éviter qu'un chemin d'approvisionnement contourne les qualités.
- Le fil produit porte `hempYarnProfile` (classe, grade source, longueur moyenne, Tex, torsion). La filature consomme 0,060 kg et produit 0,054 kg de fil et 0,006 kg de déchets.
- Le retordage est une recette distincte : il consomme deux lots de fil déjà filés, produit un cordage deux brins et des déchets de torsion. 0,108 kg en entrée deviennent 0,100 kg cordage + 0,008 kg déchets.
- Les fils, cordages et déchets de process sont des ItemEntity avec IDs distincts, provenance de lots et prix producteur/étal. Le marché reste vide à la migration ; aucun stock n'est créé par les définitions.
- Ajout de deux ateliers et de représentations 3D de rouet, banc de retordage, bobines et cordages. La logique reste pilotée par les ticks physiques, pas par le rendu.

## Validation

- Chaîne tiges/filature/cordage : 166 assertions. Deux lots de tiges sont réellement cultivés et récoltés ; 31 transports A* ; deux filatures fines grade A et un cordage fin. Une branche de fixture grade B valide fil standard et cordage standard ; une fibre grade C est refusée. Bilan matière suivi : 0,720 kg pour deux lots secs de 0,360 kg.
- Marché des biens : 52 assertions, y compris catégories et prix producteur/étal des fibres, intermédiaires, fils, cordages et déchets.
- Intégration store : 21 assertions ; workstation supply 27 ; scheduler 11 ; noyau physique 50 ; commandes 142 ; achats ménages 39 ; agriculture 47/store 41 ; chaîne graines 33.
- TypeScript strict des modules simulation et contrat de version 5/5 exécutés. Le détail des contrôles complémentaires figure dans le build report.

## Compatibilité et limites

- `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` sont inchangés. Buffers des deux ateliers vides lors de la migration ; l'ancien poste décorticator et l'ancienne recette restent compatibles.
- Les grades, Tex, torsions, masses et temps sont des paramètres de gameplay, pas des certifications ni des rendements industriels universels.
- La branche grade B du test est un fixture contrôlé, pas une récolte agricole de deuxième qualité. Le flux réel du champ produit ici du grade A.
- Le tissage, la confection, le cardage/papier des étoupes, hemp-lime, compost des fines et rouissage/séchage météo-dépendants restent à développer.
- Vitest, build complet Vite/Netlify et navigateur/WebGL restent non validés tant que les dépendances manquantes ne sont pas restaurées.
