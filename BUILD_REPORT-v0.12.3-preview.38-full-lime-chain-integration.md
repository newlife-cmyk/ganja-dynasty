# Build report — Ganja Dynasty v0.12.3-preview.38

## Résumé

Preview.38 ferme le parcours monolithique qui manquait à la preview.37 : des matières réellement créées dans un monde neuf traversent la culture du chanvre, la génération de combustible, l'extraction du calcaire, la cuisson, l'extinction, le broyage et la livraison du liant grade A à la palette du mélangeur chanvre-chaux. Le scénario n'injecte aucun `ItemEntity` de matière première ni intermédiaire.

- Branche : `feature/playcanvas-engine-migration-preview14`.
- Parent : preview.37, commit `822545c4a8b1e40f184e10a1ae0e2170176e43e3`.
- `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1` conservés.
- Profil de skills obligatoire : `lime-field-fuel-to-binder` ; 15 skills canoniques et 19 modules source chargés avec références et exemples. Le pack reste à 60 modules fusionnés en 39 skills canoniques. `npm run check:skills` passe et demeure obligatoire via `check:all`.

## Scénario livré

Le test `tools/verify-physical-lime-full-chain-integration.mjs` crée un monde authored neuf, utilise la semence de départ, fait pousser trois cultures par ticks logiques, récolte les vraies tiges, les fait rouir/sécher/décortiquer, puis achemine quatre vrais lots de poussières énergétiques par A*. En parallèle, le mineur prélève le gisement de calcaire fini avec la pioche physique ; la pierre est acheminée au concasseur et les lots calibrés alimentent le four. Un résident prélève de l'eau au puits avec le seau réel et ravitaille le réservoir. Le four réserve atomiquement deux lots minéraux et quatre lots de combustible, puis le flux continue par extinction, broyage et livraison A* du liant hydraulique grade A vers la palette de la manufacture chanvre-chaux.

Les mêmes `ItemEntity` sont suivis par ID et provenance. La provenance finale du liant inclut des `crop:` et `quarry:`. L'eau utilisée par le slaker conserve la provenance du même nœud de source naturel. Les réserves de source et les 500 ml du mélangeur sont préservés. Une planification de l'atelier confirme que le liant exact, les chènevottes propres et l'eau réelle sont éligibles pour la recette déjà existante du mélangeur.

## Atomicité, qualité, persistance

- Four : six réservations atomiques dans une seule commande, deux minerais calibrés et quatre combustibles.
- Le test retire un des quatre combustibles réels dans une copie de test : démarrage refusé, aucun débit, aucun ordre ou réservation partielle.
- Un lot réel modifié pour être trop humide est refusé sans mutation.
- Une sortie saturée bloque le démarrage sans débiter les intrants.
- Sauvegarde JSON et reprise du four pendant la cuisson, puis de l'extincteur pendant sa commande ; les mêmes réservations persistent et chaque lot n'est consommé qu'une fois.
- La palette reçoit le même `ItemEntity` produit par le broyeur ; aucun crédit `MaterialLedger` parallèle.
- La recette du mélangeur reconnaît le liant local via son profil grade A et son identifiant de définition existant.

## Vérifications réellement exécutées

| Contrôle | Résultat |
|---|---:|
| Chaîne intégrale champ → liant | 81 assertions |
| Champ → combustible (test ciblé) | 44 |
| Carrière / ligne de chaux | 117 |
| Chanvre : tiges, fibres, filature, cordage, papier et sorties | 252 |
| Manufacture chanvre-chaux | 27 |
| Mur de démonstration 4×2 | 30 |
| Ouvriers bâtisseurs | 24 |
| Compost | 33 |
| Maturation et quarantaine du compost | 26 |
| Eau compost | 22 |
| Travailleurs compost | 37 |
| Agriculture | 47 |
| Agriculture / magasin | 41 |
| Graines de chanvre | 33 |
| Papeterie | 19 |
| Marché chanvrier | 39 |
| Achats autonomes des foyers | 39 |
| Biens des foyers / store | 55 + 21 |
| Repas des foyers / store | 142 + 37 |
| Pose assise des résidents | 105 |
| Noyau monde physique / commandes | 50 + 143 |
| Scheduler de transport / ravitaillement atelier | 11 + 27 |
| TypeScript strict simulation | PASS |
| Reconstruction / transpilation | 2 183 assertions / 181 fichiers TS/TSX |
| Contrat de version | 5/5 |
| Skills | 39 canoniques / 60 sources |
| Documentation | 475 liens locaux sur 392 Markdown, aucun cassé |
| PlayCanvas contract | 42/42 |
| Assets | 36 maps PBR + 4 GLB validés structurellement |

Les suites `physical-hemp-stalk-chain` et `physical-household-food-store` ont expiré lorsqu'elles étaient enchaînées avec d'autres processus dans la limite du runner, puis ont été exécutées individuellement avec succès (252 et 37 assertions). Il en a été de même pour `physical-agriculture-store` (41), qui passe individuellement. Les assertions reportées ci-dessus viennent de commandes isolées lorsqu'une commande groupée expirait.

`npm test` a été tenté mais s'arrête avec `vitest: not found`. `npm run build` a été tenté : `tsc -b` ne peut résoudre `zustand`, `react`, `three`, `vite`, `@vitejs/plugin-react` et leurs types ; les erreurs implicites consécutives sont un effet de ces dépendances absentes. Le bundling Vite n'a donc pas été atteint. Aucun test navigateur/WebGL n'a été exécuté. `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` restent inchangés.

## Limites honnêtes

- Les paramètres de température, durée, conversion, PCI et bilans d'émission restent des paramètres déterministes de gameplay, pas des garanties de procédé ni des certifications de liant.
- Le CO₂ demeure un registre scalaire de procédé, pas un `ItemEntity` gazeux ni une simulation atmosphérique.
- La quarantaine/séchage/rebut automatique des poussières hors spécification, la concurrence multi-utilisateurs sur l'ensemble des réserves, les pannes/maintenance multi-fours et les bâtiments au-delà de la cloison d'échantillon restent à développer.
- `npm test`, le build Vite/Netlify et le navigateur/WebGL ne sont pas revendiqués lorsque les dépendances ne sont pas installées dans l'environnement. Les validations headless et le TypeScript strict de simulation ne remplacent pas un build de production.
