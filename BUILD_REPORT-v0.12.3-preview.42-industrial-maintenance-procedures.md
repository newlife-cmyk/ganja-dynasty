# Build report — Ganja Dynasty v0.12.3-preview.42

## Objet de la tranche

Compléter la maintenance industrielle en raccordant les procédures spécifiques du four, du slaker et du broyeur au modèle physique et autoritaire introduit en preview.41.

## Implémentation livrée

- Catalogue de six pièces réelles : brique réfractaire, joint de porte du four, joint d'étanchéité et pale du slaker, axe et courroie du broyeur.
- Magasin industriel physique placé dans la layout, capacité finie, accès A*, obstacle et rendu d'une caisse projetant le même `ContainerEntity`.
- Quatre objets réutilisables ajoutés au râtelier : maillet réfractaire, clé hydraulique, tendeur de courroie et kit de consignation/EPI. La clé du concasseur est conservée.
- Procédures métier séparées, chacune configurant pièces requises, outil, compétence/niveau, ticks de sécurité, durée de réparation et usure de l'outil.
- Mireille reçoit les compétences mécaniques, réfractaires, hydrauliques, précision et consignation. Un niveau inférieur au requis empêche l'ouverture du job.
- Le planificateur choisit les vraies pièces du stock ; le dispatcher les transporte vers le banc via A*. La délégation de propriété communautaire est limitée au magasin de maintenance et à l'entrée du banc.
- Le mécanicien porte les pièces, l'outil et le kit EPI dans son panier. Chaque élément a sa réservation propre. La réparation consomme atomiquement toutes les pièces, use l'outil, puis le retourne avec le kit au râtelier avant de résoudre l'incident.
- Jobs multi-pièces compatibles avec les anciens champs scalaires preview.41. Aucun bump du schéma de sauvegarde.
- HUD affiche le niveau du stock de pièces spécialisées, la procédure, la compétence, la phase et le timer de consignation. Le monde 3D projette le magasin et enrichit les métadonnées machine.

## Contrôles observés

| Contrôle | Résultat |
|---|---:|
| Procédures four / slaker / broyeur | 190 assertions PASS |
| Maintenance concasseur et reprise d'ordre | 74 assertions PASS |
| TypeScript strict simulation | PASS |
| Contrat version package/runtime/HUD/benchmark | 5/5 PASS |
| Rebuild statique/syntaxe | 2 210 assertions ; 182 TS/TSX PASS |
| Compost eau | 22 assertions PASS |
| Chaîne chaux, industrie | 117 assertions PASS |
| Quarantaine combustible | 95 assertions PASS |
| Traitement combustible | 60 assertions PASS |
| Intégration chaîne chaux complète | 81 assertions PASS |
| Intégration combustible de terrain | 44 assertions PASS |
| Compost organique | 33 assertions PASS |
| Migration PlayCanvas (contrat statique) | 42/42 PASS |
| Validation assets GLB/PBR | PASS |
| Skills et documentation | 39 skills / 60 contrôles source ; 475 liens Markdown PASS |

La régression spécialisée inclut : stock de départ, exactitude des pièces, transport A*, réservations, compétence, save/load pendant consignation/réparation, compteurs tick-based complets, consommation item par item, usure de l'outil, retour de l'outil/EPI, résolution d'incident, inventaire non réapprovisionné et refus si la compétence est insuffisante.

## Sauvegarde et limites

- `SAVE_VERSION=14` conservé.
- `physicalWorld.schemaVersion=1` conservé.
- `maintenancePartsSeeded` rend le stock de départ non reproductible après perte/consommation.
- Le composite `npm run check:lime-preview42` a dépassé sa limite d’exécution locale pendant `check:physical-organic-compost-workers` ; cette étape n’est donc pas déclarée PASS. Les contrôles ci-dessus ont été exécutés isolément et rapportés séparément.
- Le test Vitest complet et le build Vite ne sont pas certifiés dans cet environnement sans dépendances installées. Pas de déploiement Netlify ni de validation WebGL réelle.

## Prochaine tranche suggérée

Diagnostic par sous-système et causes de panne surcharge / buffer bloqué / fuite d'eau de gameplay ; ensuite multi-mécaniciens, priorité d'intervention et conflits de réservation contrôlés.
