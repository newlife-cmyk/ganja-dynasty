# NEXT TASK — Ganja Dynasty

## État courant

- Version : `0.12.3-preview.42`
- Branche : `feature/playcanvas-engine-migration-preview42`
- Base : HEAD Git de la release preview.42.
- Sauvegardes : `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1` — migrations additives uniquement.
- Renderer production : Three.js/R3F/Rapier. PlayCanvas reste opt-in/laboratoire. Ne pas annoncer un build navigateur sans dépendances et session navigateur réels.
- Skills obligatoires : résoudre le profil pour chaque tâche, lire tous les skills/modules avec références et exemples, actualiser `skills/ACTIVE_TASK.json`, justifier les exclusions et exécuter `npm run check:skills`.

## Livré en preview.42

- Garde la résilience preview.41 : usure indépendante des quatre machines de chaux, seuils `degraded`/`failed`, incidents persistants, pause des work orders avec réservations conservées, réparation physique du concasseur et reprise du même ordre après retour de l'outil. Test dédié : 74 assertions.
- Ajoute un magasin physique fini `basse-rive-lime-maintenance-stores`, avec caisse dans le monde, capacité, point d'interaction A* et six ItemEntity de pièces de rechange. Le stock est initialisé une fois par `maintenancePartsSeeded` et n'est jamais réapprovisionné par une migration ultérieure.
- Four : brique réfractaire + joint de porte ; maillet dédié ; compétence `refractory` 2/5 ; 3 ticks de consignation/refroidissement ; 5 ticks de réparation ; usure d'outil 4.
- Slaker : joint hydraulique + pale d'agitateur ; clé hydraulique ; compétence `hydraulic` 2/5 ; 2 ticks de sécurité ; 4 ticks de réparation ; usure 4.
- Broyeur : axe + courroie de transmission ; tendeur/clé de courroie ; compétence `precision` 2/5 ; 1 tick de sécurité ; 4 ticks de réparation ; usure 4.
- Chaque intervention utilise aussi un kit réutilisable de consignation/EPI. Les outils sont physiques et stockés au râtelier ; les pièces, outils et EPI reçoivent des réservations indépendantes.
- Le planificateur choisit les exacts ItemEntity de pièces du magasin ; le dispatcher les transporte en A* vers le banc. Mireille prend les éléments dans son panier, attend la procédure de sécurité, répare, consomme atomiquement toutes les pièces, use puis retourne l'outil et le kit avant que l'incident soit résolu.
- Le niveau de compétence insuffisant bloque l'ouverture du job. La délégation communautaire est restreinte au magasin de maintenance et au banc de réparation.
- Les jobs sont rétrocompatibles avec les champs scalaires de pièce preview.41 ; les tableaux de pièces et réservations sont additifs. Aucun changement de `SAVE_VERSION` ni de sous-schéma.
- HUD : inventaire de pièces, procédure, compétence, phase, blocage et décompte consignation ; 3D : caisse de maintenance et métadonnées d'intervention sur les machines.
- QA : procédures spécialisées 190 assertions ; maintenance concasseur 74 ; TypeScript strict simulation PASS ; version contract 5/5 ; rebuild 2 210 assertions / 182 TS/TSX syntaxiquement valides ; skills 39 canoniques / source 60/60, profil actif 18 skills / 22 modules.

## Limites explicites

- Le modèle de diagnostic ne détaille pas encore les sous-systèmes précis (brûleur, réfractaire dégradé, fuite slaker, roulement, courroie, surcharge ou buffers pleins). Les causes actuelles restent usure, surcharge et diagnostic manuel au niveau incident.
- Pas encore de maintenance préventive planifiée, de consommables de calibration, de pannes dues aux buffers ou de pénuries concurrentes.
- Une seule intervention active à la fois via Mireille ; pas encore de plusieurs mécaniciens, file de priorité, spécialisation par résident recruté ni résolution de conflits de réservation entre mécaniciens.
- `npm test` et `npm run build` ne sont pas passés : Vitest, React/Zustand, R3F/Drei, Three.js et Vite ne sont pas présents dans l'environnement. Pas de build Netlify, navigateur ou WebGL certifié.

## Priorités preview.43

1. Ajouter un vrai diagnostic par sous-système et des causes distinctes : surcharge, entrée/sortie saturée, fuite d'eau de gameplay au slaker, joint usé, température/horaire du four, roulement et courroie du broyeur. Les diagnostics doivent s'appuyer sur des mesures d'état réelles, pas sur des labels fictifs.
2. Construire une file d'interventions avec plusieurs mécaniciens : compétences recrutables, disponibilité/horaires, priorité selon criticité/production, affectation de jobs persistés, réservations exclusives et replanification A*.
3. Ajouter une maintenance préventive déterministe (seuils, calendrier/compteurs d'usage, inspections) sans créer de stock ; les inspections et consommables doivent être physiques et traçables.
4. Mesurer les interactions entre eau, combustible, matières, buffers et lignes de production ; tester les pénuries et la priorité des consommateurs.
5. Continuer l'extension multi-sites et la construction modulaire uniquement après validation des flux existants.
6. Restaurer les dépendances verrouillées pour exécuter Vitest, build Vite/Netlify et session navigateur/WebGL réelle.

## Profil skills de la prochaine tâche

Commencer avec `lime-industrial-maintenance-resilience`; garder le socle backend autoritaire, physical items, logistique, A*, persistance et QA. Ajouter explicitement diagnostic/monitoring, emploi/skills et économie uniquement selon les systèmes réellement touchés. Ne pas charger combat/dialogue/caméra/audio sans changement effectif.
