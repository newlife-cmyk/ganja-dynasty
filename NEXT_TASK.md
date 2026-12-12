# NEXT TASK — Ganja Dynasty

## État courant
- Version : `0.12.3-preview.40`
- Branche : `feature/playcanvas-engine-migration-preview14`
- Base Git de cette reconstruction : HEAD v40 descendant de la v39 fournie `9cc6031`.
- Saves : `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1` ; migrations additives uniquement.
- Runtime de production : Three.js/R3F/Rapier ; PlayCanvas reste opt-in/laboratoire.
- Skills : profil `lime-material-quality-resilience`, 18 skills canoniques, 22 modules sources ; pack 39/60 contrôlé par `check:skills`.

## Livré en preview.40
- Séchoir/rebut physiques finis ; transferts PNJ A* depuis la quarantaine vers séchoir/compost/rebut puis four si approuvé.
- Séchage tick-based 2 points d’humidité/tick jusqu’à 12 %, matière sèche constante, masse humide/PCI recalculés et eau évaporée auditée.
- Nouvelle mesure obligatoire ; seul profil respectant la recette du four peut être libéré.
- Compostage réel 3 poussières → 2 compost ; statut composté seulement après `RecipeCompleted` ; déchets non récupérables gardés comme objets physiques.
- État et événements persistants ; migrations v14 additives/idempotentes ; HUD et projection 3D read-only.
- Tests : traitement 60 ; quarantaine 95 ; industrie 117 ; champ→liant 81 ; champ→combustible 44 ; compost 33 ; workers 37 ; eau 22 ; TypeScript strict.

## Priorités preview.41 — résilience industrielle
1. État persistant par machine : condition/usure, état opérationnel (`ready`, `degraded`, `failed`, `maintenance`), dernier incident et cause ; usure issue des work orders réellement terminés.
2. Pannes déterministes et explicables : seuils d’usure, surcharge, manque d’intrant et sortie pleine ; les work orders en cours conservent leurs réservations et passent en pause, sans débit partiel.
3. Maintenance par PNJ avec job/route A*, kit d’outils et pièces physiques réellement réservés ; consommation atomique à la fin ; remise en service seulement après réussite.
4. Reprise automatique des ordres suspendus après maintenance/sauvegarde ; une sortie ne peut être produite deux fois et une réservation n’est jamais perdue ou recréée.
5. Tests panne pendant ordre, save/load, maintenance interrompue, matériel absent, double commande et recovery.
6. Étendre ensuite à l’allocation concurrente d’eau entre compost, papeterie, slaker, mélangeur et besoins domestiques.

## Limites connues
- Le traitement biomasse reste circonscrit à Basse-Rive et aux poussières de décortication.
- Les taux de séchage et seuils restent des paramètres de jeu, non des certifications industrielles.
- Vitest global, build Vite/Netlify et runtime navigateur/WebGL ne sont pas validés lorsque les dépendances applicatives manquent.

## Profil skills v41
Combiner le profil `lime-material-quality-resilience` avec les skills de jobs/transactions/persistance, logistique/IA PNJ, QA et économie ; charger les compétences d’UI/rendu uniquement pour les projections modifiées. Ne pas charger combat/dialogue/caméra.
