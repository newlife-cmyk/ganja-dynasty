# Prochaine tranche — Ganja Dynasty

## Base actuelle

- Version : `0.12.3-preview.43`.
- Branche : `feature/playcanvas-engine-migration-preview43`.
- Sauvegarde : `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1`; aucune migration nécessaire pour les diagnostics preview.43.
- Renderer production : Three.js/R3F/Drei/Rapier; PlayCanvas reste expérimental et opt-in.
- Mémoire technique : [`MEMORY.md`](MEMORY.md). Historique Git consolidé : [`GIT_HISTORY.md`](GIT_HISTORY.md).

## Livré en preview.43

- Diagnostic en lecture seule des quatre machines industrielles de chaux.
- Mesure des buffers réels avec réservations de production et de transport, capacité et niveaux d'alerte.
- Disponibilité de l'eau du slaker calculée à partir des ItemEntity, réservations, réserve protégée et quantité recette.
- État de condition, incidents, ordres en pause, interventions bloquées et profil thermique du dernier lot de chaux vive réellement produit.
- Affichage HUD des mesures et signalement explicite des mesures non instrumentées.
- Tests du module : 49 assertions; tests spécialisés de maintenance préexistants toujours conservés.
- Nettoyage des rapports/notes de versions redondants; historique consolidé dans `GIT_HISTORY.md`.
- Pipeline Netlify renforcé : version lue dynamiquement, Node/npm alignés, preflight, caches d'assets, revalidation HTML, fallback SPA et vérification `dist/index.html`.

## Priorités suivantes

1. Instrumenter les sous-systèmes par de vraies données métier : température et durée de chauffe du four, débit et pression du circuit du slaker, vibration/état du roulement et alignement/tension de courroie du broyeur. Chaque mesure doit provenir d'une simulation persistée et être validée par des tests; en attendant, garder les étiquettes « non instrumenté ».
2. Développer une file de maintenance multi-mécaniciens : recrutement, compétences, disponibilité/horaires, priorité selon criticité, jobs persistés, réservation exclusive des outils/pièces/EPI, transport A* et reprise idempotente.
3. Ajouter inspections et maintenance préventive déterministes basées sur usure et durée d'usage réelles; aucune création automatique de pièces ou d'outils.
4. Tester la compétition de ressources entre eau, combustible, matières, buffers et consommateurs prioritaires sur une simulation longue avec sauvegarde/reprise.
5. Continuer le développement du monde et des filières seulement après avoir validé les flux déjà connectés; ne pas sacrifier les systèmes actifs pour réduire artificiellement le nombre de fichiers.
6. Restaurer un lockfile officiel avec un registre npm accessible, exécuter `npm ci`, les tests Vitest, `npm run build:netlify`, puis un contrôle navigateur/WebGL/Netlify réel.

## Profil de skills

Commencer par `lime-industrial-maintenance-resilience`. Charger le socle backend autoritaire, items physiques, automatisation, transactions/persistance et qualité, puis les domaines logistique/A*, emploi et UI réellement touchés. Enregistrer la sélection/lecture dans `skills/ACTIVE_TASK.json` et exécuter `npm run check:skills`. Pas de skills combat/audio/caméra si les systèmes concernés ne sont pas modifiés.
