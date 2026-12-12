# Build report — Ganja Dynasty v0.12.3-preview.41

## Résumé

Preview.41 ajoute la première verticale de résilience industrielle à la filière calcaire de Basse-Rive : usure déterministe, état dégradé, panne, pause des work orders avec leurs réservations, maintenance physique par Mireille, retour de l'outil et reprise du même ordre de production. La preuve complète est portée sur le concasseur ; les quatre machines de chaux ont chacune leur taux d'usure et les statuts sont visibles dans HUD/monde. Le scénario de maintenance isole volontairement cette verticale avec deux `ItemEntity` de pierre calcaire de profil valide déjà placés dans le buffer du concasseur ; la ferraille et la clé sont les objets physiques authored réels du monde, pas des kits virtuels.

## Implémentation

- Nouveau module `src/simulation/physicalIndustrialMaintenance.ts`.
- Taux d'usure déterministes par tick pour concasseur, four, slaker et broyeur. L'usure ne s'applique que si un work order réel tourne. Le seuil `degraded` est 55, le seuil `failed` 12.
- `lastEquipmentWearTick` empêche qu'un tick ou un snapshot rejoué applique deux fois l'usure.
- Une panne produit un incident persisté et événementiel, place la station à `failed` et passe tous les work orders actifs sur cette station en `paused`.
- La pause conserve toutes les réservations intrants/outils/capacité de sortie, stocke les ticks restants, le tick de pause, la raison et le total de downtime.
- Le scheduler de maintenance attend une pièce physique de ferraille dans le banc et la clé mécanique existante au râtelier. La logistique amène la ferraille du monde au banc par dispatcher A*.
- Mireille se rend au banc, transporte la pièce et la clé dans son panier, réserve les deux objets séparément, marche jusqu'à la machine, répare pendant trois ticks, consomme une pièce de ferraille et réduit la condition de la clé de cinq points.
- La clé retourne physiquement au râtelier. Seulement après le retour réussi, l'incident passe résolu, la machine retrouve au moins 85 de condition et le même work order reprend. Le `dueTick` est prolongé exactement par le downtime ; ses IDs/réservations d'intrants sont inchangés.
- Les commandes, l'auto-supply et les manufactures suspendent les nouvelles exécutions sur les ateliers `failed` ou `maintenance`.
- Le HUD carrière/four montre condition/statut, incidents actifs et phase du mécanicien. `GreenDistrict` projette ces états en read-only sur les quatre machines.
- Nouvel état optionnel `equipmentIncidents`, `maintenanceJobs`, `lastEquipmentWearTick`, validé et sérialisé. Migration additive ; sauvegarde v14 et sous-schéma v1 inchangés.

## Validation exécutée

| Contrôle | Résultat |
|---|---:|
| Maintenance industrielle panne → pause → réparation → reprise | 74 assertions |
| Skills | 39 skills canoniques, pack source 60/60, reçu profil 18/22 complet |
| TypeScript strict simulation | PASS |
| Contrat version | 5/5 |
| Reconstruction | 2 205 assertions ; 182 fichiers TS/TSX transpilés |
| Quarantaine biomasse | 95 assertions |
| Traitement correctif v40 | 60 assertions |
| Industrie chaux | 117 assertions |
| Champ → combustible | 44 assertions |
| Intégration champ → liant | 81 assertions |
| Filière tiges chanvre | 252 assertions |
| Construction / mur / maçons | 27 / 30 / 24 assertions |
| Compost / travailleurs / eau | 33 / 37 / 22 assertions |
| Agriculture / magasin agricole | 47 / 41 assertions |
| Monde physique / commandes | 50 / 143 assertions |
| Scheduler / ravitaillement atelier | 11 / 27 assertions |
| Nourriture foyers / magasin | 142 / 37 assertions |
| Pose repas PNJ / achats foyers | 105 / 39 assertions |
| Biens foyers / magasin | 55 / 21 assertions |
| PlayCanvas / rendu / qualité / adaptatif / animation | 42/42 / 43 / 22 / 28 / 13 |
| Documentation | 475 liens locaux / 400 fichiers Markdown, aucun cassé |
| Assets | GLB/PBR/PNG : validation structurelle PASS |

La régression 74 assertions couvre le taux d'usure des quatre machines, la distinction dégradé/panne, l'idempotence d'un tick, les deux réservations de pierre conservées, la sauvegarde pendant pause et réparation, la livraison de vraie ferraille, la clé mécanique physique, la consommation d'une pièce unique, le retour d'outil, le retour à `ready`, la reprise du même ordre, le décalage exact du `dueTick`, la sortie unique et le rejeu du reçu. Elle vérifie également l'absence de maintenance quand aucune pièce n'existe.

## Limites explicites

- La boucle complète de réparation est actuellement prouvée sur le concasseur. Les quatre machines ont usure/statut et affichage, mais les pièces/réparations spécifiques au four, slaker et broyeur restent à développer.
- Le kit actuel est une pièce de ferraille et une clé mécanique ; les catalogues de pièces spécialisées, le diagnostic des sous-systèmes et la maintenance préventive/calendrier restent à faire.
- Un seul mécanicien est affecté à la fois ; la concurrence et la priorisation de plusieurs pannes nécessitent une tranche ultérieure.
- `npm test` a été essayé : échec immédiat `vitest: not found` (Vitest n'est pas installé).
- `npm run build` a été essayé : `tsc -b` s'arrête sur des dépendances/types applicatifs manquants (`zustand`, `react`, `@react-three/drei`, `@react-three/fiber`, `three`, `vite`, `@vitejs/plugin-react`). Les erreurs de types implicites qui suivent sont liées à ces modules non résolus ; Vite n'a donc pas atteint l'étape de bundling.
- Aucun build Netlify, session navigateur ou rendu WebGL réel n'est revendiqué. Les validations TS strict de simulation et la transpilation syntaxique TS/TSX du rebuild ne remplacent pas ces étapes.

## Compatibilité

- Version package/runtime `0.12.3-preview.41`.
- `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` préservés.
- Les incidents/jobs sont des champs additifs optionnels de la sauvegarde existante.
