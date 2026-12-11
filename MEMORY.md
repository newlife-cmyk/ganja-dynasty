# GANJA DYNASTY — MÉMOIRE DE TRAVAIL

> Fiche tampon compacte à lire en premier. Mise à jour à chaque build. Les preuves historiques sont dans `docs/archive/`; le code et Git restent l'autorité.

## État courant
- **Version source :** `0.12.3-preview.12` (candidat; build complet non validé).
- **Stack :** React 19 + TypeScript + Vite 7 + Three.js 0.186 + React Three Fiber 9.4 + Drei 10.7 + Rapier 2.2 + Zustand 5.
- **Zones jouables :** `serre7`, `zone_verte` (Basse-Rive / monde régional). Préchargement du code des deux zones avant montage du Canvas.
- **Actif de modèle actuel :** `public/models/hemp-village-cottage.glb` (3,704,304 octets, 24 images incorporées). 24 textures PBR externes et logo SVG listés dans les manifestes.
- **Save schema :** version 14. Ne jamais modifier les migrations sans tests.
- **Skills canoniques :** 16 répertoires `skills/*/SKILL.md`.

## Systèmes réellement présents
- Joueur Bud, HUD, dialogues, quêtes, inventaire, progression, sauvegardes versionnées.
- Trois communautés (Val-Morne, Basse-Rive, Hautes-Tiges), économie régionale et caravanes.
- 40 résidents permanents/itinérants référencés par les outils de validation ; routines, trajets, recrutement, logement et emploi autonomes en cours d'intégration.
- Graphe routier audité : 40 nœuds, 49 segments, 22 tabliers de jonction fusionnés ; navigation piétonne locale A* 8 directions avec obstacles orientés, anti-coupe de coin, lissage et cache borné.
- 19 recettes/ordres d'atelier persistants. Le ledger physique est autoritaire sur certaines sorties fibre/fil/toile ; les autres stocks et `materialLots.ts` restent partiellement agrégés/prototypés.
- Filières chanvre déjà représentées : fibre, fil, toile, corde/produits textiles, papier, matériaux au chanvre, graines/huile et produits artisanaux. Pas encore de chaîne complète de laboratoires cannabinoïdes, licences et conformité réglementaire dans le runtime.

## Préchargement de session — introduit en preview.11, conservé en preview.12
1. `main.tsx` lance le préchargement avant `createRoot`.
2. Imports dynamiques des deux zones et modules joueur/PNJ/caméra.
3. Drei `useTexture.preload` charge 5 groupes correspondant exactement aux appels consommateur ; `useGLTF.preload` charge le cottage et son image buffer.
4. Logo SVG chargé/décodé ; `document.fonts.load()` demande explicitement Manrope et DM Mono, puis attend `document.fonts.ready` avec timeout.
5. Canvas seulement après réussite des pistes ; sur échec, écran bloquant avec choix explicite de mode dégradé ou rechargement.
6. `compileAsync(scene,camera)` puis quatre vraies frames avant déverrouillage des contrôles.
- **Important :** c'est le cache mémoire de la session Drei/Three, pas encore un cache hors-ligne persistant CacheStorage. Le GPU n'est pas créé avant l'ouverture du Canvas. Le préchargement ne peut pas forcer Firefox/pilote à créer un contexte WebGL valide.

## Correctifs preview.12 — état source actuel
- Basse-Rive : `BasseRiveQuarter` est désormais l’unique propriétaire de ses maisons et coques Rapier ; `GreenDistrict` ne redessine plus une seconde série de cottages ni leurs colliders.
- Charrettes : racine sur le plan de contact de la route (plus de décalage vertical -0,09 m ni bobbing artificiel) ; quatre roues sur pivots indépendants et vitesse invalide neutralisée ; layout/dimensions dans `src/simulation/cartVisual.ts`.
- PNJ : 41 géométries primitives de détails sont mutualisées au niveau module au lieu d’en créer pour chaque avatar. L’économie, les professions, animations et trajets restent inchangés. Mesurer en navigateur l’effet réel sur les géométries GPU.
- HUD : barre de territoire/horloge/actions, panneaux statut/carnet, thème forêt-laiton-parchemin et règles responsive ; actions et systèmes existants conservés.
- Tests statiques ciblés bâtiments/charrettes/PNJ : 12 assertions ; routes 296 ; géométrie route 900 ; pathfinding 29 ; trajets résidents 754 ; emploi autonome 78 ; asset GLB 24 images PBR décodées, 8 matériaux, 2 418 triangles.
- `npm install --ignore-scripts --no-audit --no-fund` a expiré après 180 s ; aucun lockfile ni build complet obtenu. `npm run build` ne peut pas résoudre React/Three/Zustand sans dépendances. Ne pas annoncer de build ou runtime validé.

## Dernier benchmark utilisateur (preview.10)
- Scène Serre 7, Firefox 162, Windows, GTX 980 annoncée par ANGLE, viewport 1356×727.
- Capture F3 : moyenne **49,90 FPS**, médiane **19 ms**, p95 **21 ms**, p95 appels de rendu **542,88**, p95 triangles **551 210**.
- `adaptiveTier=low`, `worldLodScale=0.68`, mais `renderer.getPixelRatio()` observé **1.3** : preview.11 ajoute une réconciliation renderer↔cible et `targetPixelRatio` dans F3, mais le résultat n’est pas encore mesuré en navigateur.
- 40 PNJ animés ; environ 486k–551k triangles lors des fenêtres chargées.
- Géométries mesurées 127→967 pendant chargement/transition ; indice à investiguer (clones/instanciation/libération), pas preuve suffisante d'une fuite mémoire.
- Le premier montage peut échouer avec `WebGL is currently disabled`, tandis qu'un second démarrage fonctionne. Défaut intermittent de création de contexte, indépendant du cache d'assets.

## Règles de vérité
- Un test statique n'est pas un build TypeScript complet ; un build n'est pas un test navigateur ; un rapport F3 isolé n'est pas une preuve comparative sans parcours identique.
- Ne pas déclarer un système « complet » si seuls les types/UI sont présents ou si les sorties ne sont pas physiquement autoritaires.
- Ne pas ajouter de dépendance de navigation, PWA, BVH ou ECS sans benchmark ciblé, revue licence/maintenance et plan de migration.

## Workflow incrémental — ne pas relire toute l'archive
1. Lire `MEMORY.md`, `NEXT_TASK.md`, `git status --short`, puis `npm run context`.
2. `git log -5 --oneline` et `git diff --stat HEAD`; ouvrir uniquement les fichiers touchés plus les contrats/tests liés.
3. Avant de coder : sélectionner au plus 2 skills canoniques pertinents.
4. Un build = une tranche de changement cohérente, tests ciblés, mise à jour mémoire/notes, rapport de vérification, commit Git.
5. Lancer `npm run check:all` seulement quand les dépendances sont installées ; sinon exécuter les validateurs ciblés disponibles et dire explicitement ce qui n'a pas été testé.
6. `npm run context` produit l'état courant sans parcourir le dépôt entier. Les gros historiques restent archivés ; Git fournit le delta.

## Priorités suivantes
1. Corriger/mesurer le DPR : l'engine doit reporter exactement le ratio adaptatif réellement appliqué.
2. Profiling GPU/CPU et audit des géométries à l'arrivée des 40 PNJ ; instancing/batching pour répétitions, partage de géométries/matériaux, disposal des zones sortantes.
3. Audit WebGL contexte intermittent et écran de récupération sans crash React.
4. Chaîne physique matières/qualités/lots/réservations/logistique pour toutes les filières chanvre.
5. Agriculture spatiale : parcelles dessinables, rotations, sol, saison, météo, irrigation, récolte, compost/fumier.
6. Bench comparatif Navcat vs Recast/Detour avant choix d'un navmesh/crowd ; conserver A* existant en fallback.
7. Outils de conversion glTF/texture sur copies non destructives ; cache hors-ligne PWA dans une tranche distincte.
