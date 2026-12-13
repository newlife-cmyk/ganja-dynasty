# Prochaine tranche — Ganja Dynasty

## Base actuelle

- Version : `0.12.3-preview.45`.
- Branche de travail : `feature/playcanvas-engine-migration-preview45`.
- HEAD fonctionnel à figer : voir `git log`; historique détaillé dans [`GIT_HISTORY.md`](GIT_HISTORY.md).
- Sauvegarde : `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1`; aucune migration requise pour la tranche.
- Renderer production : Three.js/R3F/Drei/Rapier ; PlayCanvas demeure expérimental et opt-in.

## Tranche terminée — preview.45

Maintenance préventive autonome de la ligne de chaux : seuils propres au four (76 %), slaker (72 %), concasseur (68 %) et broyeur (66 %), avec en plus un déclenchement sur roulement (78 %) et tension de courroie (88 %) du modèle d’usure persisté. Les diagnostics exposent le composant déclencheur, avec criticité et priorité. Les incidents sont créés une fois par tick logique et persistés dans le journal existant. Un work order déjà engagé termine son lot ; tout nouvel ordre manuel ou automatique est bloqué jusqu'à la réparation. Le planificateur corrige d'abord les pannes, puis traite les recommandations préventives par priorité déterministe. La projection de préparation lit les pièces réellement libres au banc, en magasin ou en transport, les outils/EPI, la compétence du mécanicien et ses engagements. L'acheminement et la réparation réutilisent les ItemEntity, réservations, dispatcher, A* et procédures physiques déjà en place.

Documentation : [`docs/architecture/physical-industrial-preventive-maintenance.md`](docs/architecture/physical-industrial-preventive-maintenance.md). Régression : `npm run check:physical-industrial-preventive-maintenance` (76 assertions).

## Priorités suivantes

1. Étudier la dynamique thermique du four (montée, palier, refroidissement, combustible réellement consommé) avant d'ajouter une température instantanée ; le modèle doit produire une courbe déterministe persistée ou reconstructible depuis les événements.
2. Modéliser le circuit hydraulique du slaker (pompe, débit entrant, pertes/fuites et pression) uniquement après l'introduction de composants et transactions hydrauliques réels ; aucune pression ou fuite synthétique.
3. Étendre au concasseur une télémétrie d'usage et de surcharge basée sur les commandes, entrées et sorties réelles.
4. Tester la compétition de ressources entre eau, combustible, matières, buffers et consommateurs prioritaires sur une simulation longue avec sauvegarde/reprise.
5. Obtenir un registre npm accessible, créer un lockfile officiel via le gestionnaire du projet, exécuter `npm ci`, tous les tests Vitest, `npm run build:netlify`, puis un contrôle navigateur/WebGL/Netlify réel.

## Profil de skills

Pour cette tranche, utiliser `lime-industrial-preventive-maintenance` dans `skills/TASK_ROUTING.json`. Résoudre le profil et charger les skills canoniques ainsi que les modules source requis (avec références/exemples), enregistrer le reçu dans `skills/ACTIVE_TASK.json`, puis exécuter `npm run check:skills`. Ne charger aucun domaine non touché.
