# Build report — Ganja Dynasty v0.12.3-preview.37

## Résumé

Preview.37 merge le pack de skills fourni et ajoute un vrai parcours d'intégration du champ de chanvre jusqu'au buffer d'entrée du four à chaux. Le scénario ne fournit aucun lot de poussière en fixture : les tiges sont issues de cultures semées, mûries et récoltées par les commandes de simulation, transformées par les ateliers actifs, puis transportées par le dispatcher A*.

La transaction d'autorisation est resserrée : les tiges fraîches sont propriété de la ferme communautaire. Un résident peut les prendre uniquement dans son propre sac/panier/chariot, puis les déposer seulement dans l'entrée du rouissage. Le transfert direct vers un poste aval est refusé. Une autorisation similaire permet de transférer au concasseur la pierre de carrière que le résident a effectivement transportée dans son propre sac; l'accès au sac d'un autre résident est refusé.

## Skills fournis et mécanisme obligatoire

- Le ZIP source utilisateur est archivé byte-for-byte sous `references/skills-rpg-ganja-cbd-original.zip`, avec empreinte SHA-256 adjacente. Le dossier `references/skills-rpg-ganja-cbd/` contient son extraction lisible (seul l’espace blanc final de l’index a été normalisé pour le lint Git).
- Le pack contient 60 modules `SKILL.md`, 60 fichiers `references.md` et 60 dossiers d'exemples minimaux. Le manifeste d'origine est conservé.
- `skills/SOURCE_SKILL_FUSION.json` lie les 60 modules à 39 skills canoniques; `skills/PACK_SKILL_FUSION_MAP.md` détaille la fusion et les recouvrements. Cinq nouveaux skills canoniques complètent les 34 existants.
- Sept profils de tâche sont définis dans `skills/TASK_ROUTING.json`. Le profil `lime-field-fuel-to-binder` sélectionne 15 skills canoniques et 19 modules source pour la présente tranche.
- `AGENTS.md`, l'onboarding et `skills/README.md` exigent une sélection multi-domaines selon le profil, le chargement des références et exemples, la justification des exclusions et un reçu dans `skills/ACTIVE_TASK.json`.
- `npm run check:skills` valide les skills canoniques, le mapping du pack, les chemins de références/exemples, le routeur et le reçu actif. Ce contrôle reste obligatoire dans `check:all`.

## Changements de simulation

- `physicalAgriculture.ts` définit `PHYSICAL_HEMP_FARM_OWNER` et marque le lot de tiges récoltées avec cette propriété communautaire.
- `physicalWorldCore.ts` passe la destination du transfert au contrôle `canTransferOwnedItem`, ce qui permet des délégations de propriété bornées au conteneur cible.
- `physicalWorldCommands.ts` expose la signature destination-aware au contexte de domaine.
- `physicalWorldSpatial.ts` n'autorise la délégation fraîche que vers le sac personnel du résident autorisé, puis du même sac vers `HEMP_STALK_RETTING_INPUT_ID`. Les permissions spécifiques de carrière et les propriétaires lime legacy restent supportés.
- Le parcours de test cultive trois parcelles/lots, attend la maturité par ticks, récolte les ItemEntity physiques, produit la poussière au fil de rouissage/séchage/décortication, et transporte quatre lots admissibles par A* vers `PHYSICAL_LIME_KILN_INPUT_ID`.
- Le test valide les identifiants, quantités, profil combustible, provenance des cultures/récoltes, reçus de transport, absence de refus `NO_ACCESS`, absence de requête dupliquée, invariants et round-trip JSON.
- `package.json` expose `check:physical-lime-field-fuel-integration`; le script est intégré à `check:all` et à la commande ciblée `check:lime-preview37`.
- Version de l'application mise à jour en `0.12.3-preview.37`. `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` restent inchangés.

## Validation exécutée

| Contrôle | Résultat |
|---|---:|
| Champ réel → poussières → buffer du four, sans fixture combustible | 44 assertions |
| Carrière, four, extinction, broyeur, délégation et livraison | 117 assertions |
| Chaîne tiges/chanvre | 252 assertions |
| Vérification reconstruction TypeScript/TSX | 2 180 assertions / 181 fichiers transpilés |
| Noyau monde physique / commandes | 50 / 143 |
| Scheduler A* / ravitaillement atelier | 11 / 27 |
| Construction chanvre-chaux / mur / ouvriers | 27 / 30 / 24 |
| Agriculture / magasin agricole | 47 / 41 |
| Graines / marché chanvrier / papeterie | 33 / 39 / 19 |
| Compost / gestion / eau / travailleurs | 33 / 26 / 22 / 37 |
| Achats foyers / biens / store biens | 39 / 55 / 21 |
| Repas physiques / store repas / pose PNJ | 142 / 37 / 105 |
| TypeScript strict simulation | PASS |
| Contrat de version | 5/5 |
| Skills canoniques / modules source | 39 / 60 fusionnés |
| Liens Markdown locaux | 475 / 390 fichiers, zéro cassé |
| Migration PlayCanvas / intégrité rendu | 42/42 / 43 |
| Qualité / adaptatif / budget animation | 22 / 28 / 13 |
| Assets PBR / GLB | validation locale passée (36 maps PBR, 4 GLB) |

Les commandes ont été exécutées comme suites ciblées indépendantes; les totaux ne doivent pas être interprétés comme un unique passage global de Vitest.

## Limites explicites

- Le test champ→four utilise un gisement minéral épuisé pour isoler la production et la livraison réelle du combustible. La carrière et les recettes minérales sont vérifiées dans `verify-physical-lime-industry.mjs` à part. Un unique parcours sans fixtures réunissant culture, extraction de calcaire, eau, cuisson, extinction, broyage et livraison du liant n'est pas encore livré.
- La quarantaine automatique des poussières non conformes, leur séchage/rebut et l'arbitrage simultané de toutes les réserves d'eau restent des travaux futurs.
- Les propriétés thermiques et minérales sont des profils de gameplay. Pas de validation industrielle ni certification de liant.
- Vitest complet, build Vite/Netlify et navigateur/WebGL n'ont pas été exécutés avec succès dans cet environnement : `node_modules` et les dépendances applicatives (React, Zustand, Three.js, Vite, Vitest) sont absents. Aucun build navigateur n'est revendiqué.
