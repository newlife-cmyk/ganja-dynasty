# NEXT TASK — Ganja Dynasty

## État courant

- Version : `0.12.3-preview.41`
- Branche : `feature/playcanvas-engine-migration-preview14`
- Base : reprendre le HEAD Git de la release preview.41.
- Sauvegardes : `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1` — migrations additives uniquement.
- Renderer production : Three.js/R3F/Rapier. PlayCanvas reste opt-in/laboratoire. Ne pas annoncer un build navigateur sans dépendances et session navigateur réels.
- Skills obligatoires : résoudre le profil pour chaque tâche, lire tous les skills/modules avec références et exemples, actualiser `skills/ACTIVE_TASK.json`, justifier les exclusions et exécuter `npm run check:skills`.

## Livré en preview.41

- Usure indépendante par tick de work order pour concasseur, four, slaker et broyeur.
- États opérationnels `ready`, `degraded`, `failed`, `maintenance`; seuil dégradé 55, panne 12.
- `lastEquipmentWearTick` garantit qu'un rejeu du même tick n'applique pas deux fois l'usure.
- En cas de panne, création d'un incident persistant ; tous les work orders actifs de la machine passent en `paused`, avec leurs réservations d'intrants/outils/output intactes, nombre de ticks restants, raison et date de pause.
- Mireille est le mécanicien de la première verticale. La ferraille récupérée dans le monde est acheminée par le dispatcher au banc de réparation ; la clé mécanique existante est prise au râtelier. Les deux items sont transportés dans le panier et réservés séparément.
- Réparation pendant trois ticks ; une pièce réelle consommée, clé physique usée de cinq points et rendue au râtelier ; la machine revient à au moins 85 ; seul après le retour de la clé l'incident est résolu et les work orders d'origine redémarrent.
- Le dueTick du work order est décalé du temps d'arrêt exact. Les mêmes IDs/réservations de pierre sont conservés jusqu'à consommation unique après reprise.
- État incident/job, route, mécanicien, panier, IDs d'items, réservations, phase et événements persistent dans JSON. Répétition du même tick et replay de commande idempotents.
- HUD et projections 3D montrent condition, statut, incident et phase de réparation pour les quatre machines.
- Test dédié : 74 assertions. Régressions ciblées : chaux 117/quarantaine 95/traitement 60/chaîne complète 81 ; filière chanvre 252 ; construction 27/30/24 ; compost 33/37/22 ; agriculture 47/41 ; core/commands 50/143 ; scheduler/supply 11/27 ; foyers 142/37/105/39/55/21. TypeScript strict, version 5/5, rebuild 2 205/182, docs 475 liens/400 fichiers, PlayCanvas 42/42, skills 39/60 et profil 18/22 validés.
- `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1` inchangés.

## Limites explicites

- La boucle de réparation complète est prouvée sur le concasseur. Four/slaker/broyeur partagent l'usure et les statuts mais n'ont pas encore leurs pièces, diagnostics et procédures spécifiques.
- La réparation consomme actuellement de la ferraille réelle et utilise la clé mécanique déjà présente ; pas de catalogue de pièces spécialisées ni de maintenance préventive planifiée.
- Une seule intervention est prise en charge à la fois via Mireille. Priorité concurrente des pannes et plusieurs mécaniciens à faire.
- `npm test` échoue (`vitest: not found`) ; `npm run build` est bloqué par les modules/types Zustand, React, R3F/Drei, Three.js et Vite non installés. Pas de bundling Netlify ni de navigateur/WebGL certifié.

## Priorités preview.42

1. Décliner des procédures et pièces spécifiques sur le four, le slaker et le broyeur (joints, briques/réfractaire, axe, pales, courroie), avec vrais items, outils, compétences d'ouvrier, durées et conditions de sécurité de jeu.
2. Ajouter diagnostic par sous-système, pannes autres que l'usure (surcharge, buffer bloqué, fuite d'eau fictive de gameplay), et une UI d'incident avec cause et demande de pièces.
3. Ajouter plusieurs mécaniciens, file de priorité, jobs de maintenance persistants et conflits de réservation contrôlés.
4. Tester la concurrence entre les réserves d'eau : compost, papeterie, slaker, mélangeur et foyers ; allocations atomiques, planchers, priorités et diagnostic des pénuries.
5. Étendre carrière/four à plusieurs sites et villages, avec outils, matériaux, transports et capacités finis.
6. Étendre la construction complète : fondations, ouvertures, poteaux/poutres, planchers, charpente et toiture ; objets physiques du stock à l'installation.
7. Restaurer les dépendances verrouillées pour exécuter Vitest, build Vite/Netlify et une session navigateur/WebGL réelle.

## Profil skills de la prochaine tâche

Commencer avec `lime-industrial-maintenance-resilience`. Ajouter stocks/réservations/transactions et les compétences propres aux machines effectivement modifiées ; charger UI/rendu uniquement si les surfaces évoluent. Pour l'eau, sélectionner explicitement les consommateurs (compost, papier, slaker, mélangeur, foyers) et les systèmes d'allocation atomique. Ne pas charger combat/dialogue/caméra sans changement réel.
