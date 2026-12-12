# Build report — Ganja Dynasty v0.12.3-preview.35

## Résumé livré

Preview.35 ajoute une carrière de calcaire finie et une ligne de production locale de liant hydraulique raccordée à la palette déjà utilisée par le mélangeur chanvre-chaux. La logique est autoritaire dans `PhysicalWorldState` ; les ateliers, buffers, lots, outil, réservations, jobs, événements, profils minéraux et transports sont persistants.

## Changements principaux

- Nouveau module `src/simulation/physicalLimeIndustry.ts` : définitions et profils minéraux, quatre recettes, infrastructure additive, réserve de carrière, extraction au pic, jobs de mineurs, politiques d'approvisionnement et transport final du liant.
- Nouveau layout `physicalLimeIndustryLayout.ts` : point de taille, râtelier, stockpile, quatre ateliers, buffers et palette de liant ; obstacles partagés par le pathfinding, la navigation et Rapier.
- `physicalWorldCore.ts` : profils minéraux validés, filtres de recettes partagés, champs `limeIndustry`, profils de procédé/émissions, invariants et journal des extractions.
- `physicalWorldFactory.ts` : initialisation/migration idempotente sans stock de calcaire, combustible, eau, liant ou outils supplémentaires ; `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` préservés.
- `physicalWorldAutomation.ts` : avance des mineurs sur ticks logiques, exclusion des résidents engagés et ajout du plan de livraison du liant au dispatcher.
- `physicalWorldSpatial.ts`, `physicalHaulingScheduler.ts`, `physicalWorldHauling.ts` : autorisations de propriété, sourcing par conteneur, destinations A*, commandes de transport courtes déterministes et messages de blocage bornés.
- `GreenDistrict.tsx`, `HUD.tsx`, `styles.css` : projection des machines, stocks, mineur avec outil porté, panneau de carrière/four, réserve et bilan CO₂.
- Contrat de version `0.12.3-preview.35`, skill chanvre mis à jour, `check:all` inclut `check:physical-lime-industry`.

## Résumé des recettes de jeu

- 2 × 500 g calcaire brut → 2 × 400 g calibré + 200 g fines.
- 800 g calcaire calibré + 120 g de poussières physiques de décortication → 546,56 g chaux vive + 253,44 g CO₂ journalisé + 120 g pertes de fumées.
- 546,56 g chaux vive + 78 ml d'eau réelle → 624,56 g chaux éteinte.
- 624,56 g chaux éteinte → 600 g de liant hydraulique grade A + 24,56 g fines.

La quantité de CO₂ est une donnée de procédé, pas un objet gazeux ni un modèle environnemental. Les paramètres de composition, température, durée, conversion et grade sont des paramètres déterministes de gameplay.

## Vérifications exécutées

| Contrôle | Résultat |
|---|---:|
| Carrière + four + extinction + broyage | 89 assertions — PASS |
| Construction chanvre-chaux | 27 assertions — PASS |
| Mur physique | 30 assertions — PASS |
| Ouvriers bâtisseurs | 24 assertions — PASS |
| Filière tiges → fibres → produits, papier, blocs curés | 251 assertions — PASS |
| Agriculture store (régression logistique incluse) | 41 assertions — PASS |
| Agriculture | 47 assertions — PASS |
| Noyau monde physique | 50 assertions — PASS |
| Commandes monde physique | 143 assertions — PASS |
| Dispatcher A* | 11 assertions — PASS |
| Ravitaillement des ateliers | 27 assertions — PASS |
| Achats autonomes des foyers | 39 assertions — PASS |
| Repas physiques / store | 142 + 37 assertions — PASS |
| Biens des foyers / store | 55 + 21 assertions — PASS |
| Compost / maturation / eau / travailleurs | 33 + 26 + 22 + 36 assertions — PASS |
| Coursier physique / store | 62 + 24 assertions — PASS |
| Filière graines | 33 assertions — PASS |
| Marché chanvrier | 39 assertions — PASS |
| Papeterie | 19 assertions — PASS |
| Eau compost | 22 assertions — PASS |
| Compost autonome | 36 assertions — PASS |
| TypeScript strict simulation | PASS |

Autres contrôles de la branche : PlayCanvas 42/42 ; intégrité rendu 43 ; qualité graphique 22 ; adaptation graphique 28 ; budget animations 13 ; 34 skills ; 250 liens Markdown ; assets GLB/PBR (36 textures PBR et 4 modèles GLB). Le contrôle de reconstruction `check:026-rebuild` vérifie aussi la syntaxe de tout `src/` par transpilation TypeScript/TSX : 2 173 assertions, 181 fichiers.

## Correction de régression transport

Le test magasin agricole avait révélé un dépassement de longueur dans l'ID d'événement de livraison quand une demande de ravitaillement avait un identifiant très long. Le transfert arrivait physiquement au destinataire mais son événement était refusé ; les erreurs pouvaient ensuite contaminer la validité des autres courses bloquées. Les commandes de dispatch et les transactions pickup/livraison utilisent maintenant un token FNV-1a 64 bits déterministe dérivé du job/request. Les identifiants d'objets/jobs persistants restent inchangés. Les messages de blocage sont validés comme du texte non vide borné à 512 caractères. Le test `check:physical-agriculture-store` repasse à 41 assertions.

## Limites explicites

- Vitest complet non exécuté : `vitest` n'est pas installé.
- `npm run build` non validé : l'environnement ne dispose pas de `node_modules` et les dépendances applicatives (dont Zustand, React, Three et Vite) sont absentes.
- Aucun navigateur, rendu WebGL/WebGPU ou déploiement Netlify n'a été certifié.
- Le test carrière/four (89 assertions) vérifie les recettes transactionnelles, la carrière et les transports d'entrée/sortie ; certains intrants de test sont injectés dans les buffers pour isoler ces opérations. Le flux de poussière provenant de la décortication est vérifié par le test chanvre 251 assertions distinct, pas par un scénario monolithique unique.
- Le four enregistre le CO₂ en métrique de procédé ; il n'y a pas encore de simulation d'émissions atmosphériques, énergie/température météo-dépendante, résistance structurelle ou certification de la chaux.
