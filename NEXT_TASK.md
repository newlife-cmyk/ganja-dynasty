# NEXT TASK — Ganja Dynasty

## État courant

- Version : `0.12.3-preview.39`
- Branche : `feature/playcanvas-engine-migration-preview14`
- Base : reprendre le HEAD Git courant après la release preview.39.
- Sauvegardes : `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1` — migrations additives uniquement.
- Renderer production : Three.js/R3F/Rapier. PlayCanvas reste opt-in/laboratoire. Ne pas annoncer un build navigateur sans dépendances et session navigateur réels.
- Skills obligatoires : résoudre le profil à chaque tâche, charger tous les skills canoniques et modules source avec références/exemples, actualiser `skills/ACTIVE_TASK.json`, justifier les exclusions et exécuter `npm run check:skills`.

## Livré en preview.39

- Quarantaine persistante des poussières de décortication de chanvre destinées au four à chaux.
- Seuils alignés sur la recette : type `hemp-decortication-dust`, matière sèche minimale 24 g, humidité maximale 15 %, contamination maximale 5 000 ppm, PCI minimal 12 MJ/kg.
- Motifs : profil manquant/invalide, mauvais type, humidité excessive, contamination excessive, matière sèche trop faible, PCI trop bas.
- Recommandations `dry`, `reject`, `compost` persistées ; aucune correction physique n'est effectuée dans cette version.
- Buffer `basse-rive-lime-fuel-quarantine` vide à la migration, capacité 24 kg / 24 L / 48 slots ; point d'accès A* et obstacle de navigation.
- Les poussières hors spécification vues dans la sortie du décorticateur et l'entrée du four reçoivent des demandes de transport. Le même ItemEntity (ou split enfant standard de la quantité transportée) et la provenance sont préservés.
- Records persistants et événements idempotents enregistrent job, article/source, conteneurs, motif, recommandation, statut, propriétaire éventuel, ticks/version et raison de blocage bornée.
- HUD/GreenDistrict projettent le buffer et les derniers dossiers. Les mises à jour proviennent des ticks de simulation, jamais du renderer.
- `check:physical-lime-fuel-quarantine` : 95 assertions (migration v14, phases en transit/bloquée et bornage de cause inclus). Scénario complet preview.38 champ→liant local préservé : 81 assertions sans fixtures de matière première/intermédiaire.
- `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1` inchangés ; pas de miroir `MaterialLedger`.

## Validations preview.39

- Quarantaine 95 ; industrie chaux 117 ; champ→combustible 44 ; intégration totale champ→liant 81.
- Chanvre 252 ; chanvre-chaux 27 ; mur 30 ; maçons 24.
- Compost 33 ; gestion compost 26 ; eau 22 ; travailleurs compost 37.
- Agriculture 47 / store 41 ; graines 33 ; papier 19 ; marché chanvrier 39.
- Monde physique core 50 ; commandes 143 ; scheduler 11 ; workstation supply 27.
- Repas foyers 142 / store 37 ; animation pose PNJ 105 ; achats 39 ; biens/store 55+21.
- TypeScript strict ; version 5/5 ; rebuild 2 190 assertions / 181 TS/TSX transpilés ; PlayCanvas 42/42 ; 36 textures PBR + 4 GLB ; 39 skills canoniques, pack 60/60 ; 475 liens Markdown valides/395 fichiers.

## Limites explicites

- Séchage, lavage/tri, rebut et compostage des lots en quarantaine ne sont pas implémentés. Les décisions affichées sont des recommandations.
- La planification observe uniquement la sortie du décorticateur et l'entrée du four de Basse-Rive ; extension multi-village à faire.
- Le bac plein refuse un nouvel ordre et laisse l'article au stock source. Un job déjà assigné puis bloqué a un statut/raison persistés.
- Vitest global et build Vite non validés : `vitest` absent, et les paquets/types Zustand, React, Three.js, Vite et plugin React ne sont pas installés. Pas de navigateur/WebGL ni de build Netlify revendiqué.

## Priorités preview.40

1. Implémenter les traitements correctifs des lots en quarantaine : séchage, re-mesure, tri/rebut et compostage des matières compatibles ; lever la quarantaine seulement après un profil conforme et une nouvelle réservation.
2. Ajouter une résilience industrielle de bout en bout : pannes, maintenance, pièces/outils, buffers pleins, manque d'eau/combustible, route bloquée, sauvegarde/reprise et idempotence pour concasseur, four, slaker et broyeur.
3. Modéliser la compétition réelle des consommateurs d'eau (compost, papeterie, slaker, mélangeur et usages domestiques) avec allocations atomiques, planchers, priorités et diagnostics de pénurie.
4. Étendre carrière/four et workers à d'autres gisements/villages ; éviter les réserves ou productions globales infinies.
5. Étendre la construction physique au-delà du mur-échantillon : fondations, ouvertures, poteaux/poutres, charpente, planchers et toiture ; mêmes ItemEntity jusqu'à pose, réparation ou récupération.
6. Restaurer un environnement de dépendances reproductible et exécuter Vitest, build Vite/Netlify et une vraie session navigateur/WebGL.

## Profil skills de la prochaine tâche

Pour la qualité/maintenance industrielle, sélectionner le profil `lime-material-quality-resilience` ou le profil dédié de `skills/TASK_ROUTING.json` s'il évolue. Combiner les domaines réellement touchés (items physiques, automation, persistance, QA, hemp/biomass, logistique, économie, HUD/rendu si modifiés). Ne pas charger combat/dialogue/caméra sans changement réel.
