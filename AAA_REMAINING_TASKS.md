# Cible de qualité — feuille de route réaliste

Le terme « AAA navigateur » décrit une ambition qualitative, pas une garantie. L'architecture, le contenu artistique, les animations, la lumière, la physique, le son et les tests doivent progresser ensemble.

## Pilier A — moteur et monde
- Renderer PlayCanvas à valider contre le runtime historique; WebGPU/WebGL2, PBR, IBL, soleil, ombres, TAA/SSAO, batching/instancing.
- Terrain heightfield détaillé, zones en chunks, biomes, saisons, météo, points d'intérêt et distances cohérentes.
- Bâtiments modulaires avec ouvertures, fonctions, portes, fondations, collisions explicites, variantes et LOD.
- Végétation, champs, parcelles et routes; streaming GPU/CPU, culling et HLOD.
- Ambiances localisées, sons de gestes/travail et spatialisation.

## Pilier B — communauté autonome
- PNJ identifiables, besoins, compétences, humeur, relations, horaires et routines.
- Bâtiments publiant postes et ordres; planificateur affecte, réserve, planifie, déplace, fabrique, stocke et livre.
- [x] Portefeuilles partagés et achats autonomes nourriture/biens par PNJ, marché physique, prix qualité/saison, transport A* et coffre foyer.
- [ ] Chaînes de production physiques pour l’ensemble du catalogue outils/vêtements/matériaux ; besoins de remplacement et gestion des budgets multi-foyers.
- Chemins garantis praticables, portes réservées, congestion gérée, priorités et évitement local.
- Simulation basse fréquence hors écran; détails complets près du joueur.

## Pilier C — agriculture et chanvre
- Parcelles libres, rotation, semences, sol, météo, travail, récolte, qualité et rendements.
- Filières fibre, fil, cordage, papeterie A4, chènevotte, matériaux, graines, huile, biomasse, compost et produits CBD fictifs ; le textile et les matériaux chanvre-chaux restent des branches aval.
- Lots traçables et physiques, contrôle qualité, laboratoire fictif, licences/conformité variable par territoire.
- Boucles économiques crédibles entre travail, outil, stockage, transport, besoin et marché.

## Pilier D — joueur et progression
- RPG vivant, tâches de métier accessibles au joueur, relations, quêtes, exploration, construction et commerce.
- Outils et animations contextuelles, retours audio/visuels, progression de compétences et déblocages.
- Interface de gestion lisible : travailleurs, flux, lots, budgets, priorités, ordres et alertes.

## Pilier E — qualité de production
- Dépenses GPU/CPU instrumentées, tests déterministes et benchmark de scènes.
- Préchargement jouable avant entrée, warm-up, cache offline versionné, recovery WebGL/WebGPU.
- Pipeline source → optimisation → validation; build Netlify reproductible.
- Git/ADR/skills/mémoire concise, aucune dépendance non mesurée.

Ordre recommandé : vérifier le moteur et la robustesse → portage monde/physique/navigation → systèmes autonomes et agriculture → assets finaux/animations/son → polish et contenu.

## Continuation after preview.26 — compost
- [x] Batch de maturation lié au même `ItemEntity`, humidité de recette, température, progression, étapes active/curing/mature/quarantined, dette d'aération et historique de retournements.
- [x] Retournement manuel BUD avec outil physique accessible, durabilité, réservation, portée/visibilité, reçu et événement idempotents.
- [x] Grades contamination issus des provenance/tags, quarantaine, blocage collecte/épandage, pause hors yard et migration mature des anciens lots.
- [x] Eau physique (puits à réserve finie, débit réel en ml, ItemEntity transportable, recharge par tick, hydratation pesée du sac et bilan matière conservé) — preview.26.
- [ ] Modéliser évaporation/ruissellement, météo/hydrologie, puis contenants d'arrosage spécialisés si nécessaires.
- [x] Travailleur PNJ au compost : ordonnanceur sur ticks, affectation d’un résident libre, A*, vrai outil/récipient du râtelier, arrosage/retournement du lot verrouillé, retour du matériel et avis persistants — preview.27. (Les compétences, horaires, équipes multiples et interruptions générales restent à développer.)
- [ ] Opérations de dépollution/tri ou rebut irréversible pour lots contaminants, avec traçabilité et bilan matière.
- [ ] Distribution du compost et du fumier vers des parcelles/régions supplémentaires par transport et stocks réels.
