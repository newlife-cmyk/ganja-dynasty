# Prochaine tranche — Ganja Dynasty

## Base actuelle

- Version : `0.12.3-preview.44`.
- Branche cible : `feature/playcanvas-engine-migration-preview44` (renommage/commit final dans Git).
- Sauvegarde : `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1`; instrumentation additive, facultative et rétrocompatible.
- Renderer production : Three.js/R3F/Drei/Rapier ; PlayCanvas demeure expérimental et opt-in.
- Mémoire : [`MEMORY.md`](MEMORY.md). Historique Git consolidé : [`GIT_HISTORY.md`](GIT_HISTORY.md).

## Tranche preview.44

- Cycle instrumentation exécutée dans le tick logique, une seule fois par tick.
- Four : profil thermique du vrai lot de chaux vive, temps de résidence et durée active du work order pauses exclues. Pas de prétention de capteur thermique instantané.
- Slaker : quantité d’eau effectivement consommée et débit calculé par cycle et en moyenne, issu des ItemEntity et de l’événement métier `RecipeCompleted`.
- Broyeur : condition séparée roulement/courroie, estimations vibration/désalignement dérivées d’un modèle d’usure, réinitialisé par la maintenance physique spécialisée.
- HUD : compteurs de fonctionnement, cycle courant, dernier cycle, profil lot, débit calculé et estimations explicitement marquées comme modélisées.
- Test dédié `check:physical-lime-instrumentation`; invariants et compatibilité SAVE_VERSION=14 sans migration.
- Documentation technique dédiée dans `docs/architecture/physical-lime-instrumentation.md`; registre skills actif limité au domaine réellement touché.

## Priorités suivantes

1. Développer l’inspection et la maintenance préventive autonome à partir des compteurs d’usage, condition de machine, usure roulement/courroie, criticité et disponibilité réelle des pièces/outils/EPI. Les jobs restent réservés et transportés par les systèmes physiques existants.
2. Étudier la dynamique thermique du four (montée, palier, refroidissement, combustible réellement consommé) avant d’ajouter une température instantanée ; le modèle doit générer une courbe déterministe persistée ou reconstructible à partir des événements.
3. Modéliser le circuit hydraulique du slaker (pompe, débit entrant, pertes/fuites et pression) uniquement après l’introduction de composants et transactions hydrauliques réels ; aucune pression ou fuite synthétique.
4. Étendre au concasseur une télémétrie d’usage et de surcharge basée sur les commandes, entrées et sorties réelles.
5. Tester la compétition de ressources entre eau, combustible, matières, buffers et consommateurs prioritaires sur une simulation longue avec sauvegarde/reprise.
6. Obtenir un registre npm accessible, créer un lockfile officiel via le gestionnaire du projet, exécuter `npm ci`, tous les tests Vitest, `npm run build:netlify`, puis un contrôle navigateur/WebGL/Netlify réel.

## Profil de skills

Commencer par `lime-industrial-instrumentation` pour cette tranche et résoudre un profil dédié pour chaque nouveau sous-système. Charger le backend autoritaire, objets physiques, automatisation, transactions/persistance et qualité. Enregistrer le reçu dans `skills/ACTIVE_TASK.json`; exécuter `npm run check:skills`. Ne pas charger des domaines non touchés.
