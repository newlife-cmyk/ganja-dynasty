# Cible de qualité — feuille de route réaliste

Le terme « AAA navigateur » décrit une ambition qualitative, pas une garantie. Les incréments doivent améliorer la cohérence du monde, le contenu, le rendu et la fiabilité sans rendre les systèmes ingérables.

## Pilier A — monde et immersion
- Régions avec biome, saisons, météo, points d'intérêt, routes et distances cohérentes.
- Bâtiments modulaires avec matériaux, état, réparabilité, fonctions, entrées et volumes anti-chevauchement.
- Végétation et parcelles instanciées ; assets glTF compressés, LODs, occlusion et streaming.
- Ambiances sonores localisées, sons de gestes/travail, spatialisation et mixage.

## Pilier B — communauté autonome
- PNJ identifiables, besoins, compétences, humeur, relations, horaires et routines.
- Bâtiments publiant des postes et ordres ; planificateur affecte, réserve, planifie, déplace, fabrique, stocke et livre.
- Chemins garantis praticables, portes réservées, congestion gérée, priorités et évitement local.
- Simulation low-frequency hors écran, détails complets près du joueur.

## Pilier C — agriculture et chanvre
- Parcelles libres, rotation, semences, sol, météo, travail, récolte, qualité et rendements.
- Filières complètes : fibre, textile, corde, chènevotte, matériaux, graines, huile, biomasse, compost, produits CBD fictifs.
- Lots traçables et physiques, contrôle qualité, laboratoire fictif, licences/conformité variable par territoire et contrats.
- Boucles économiques crédibles entre travail, outil, stockage, transport, besoin et marché.

## Pilier D — joueur et progression
- RPG vivant, tâches de métier accessibles au joueur, relations, quêtes, exploration, construction, commerce.
- Outils et animations contextuelles, retours audio/visuels, progression de compétences et déblocages.
- Interface de gestion lisible : travailleurs, flux, lots, budgets, priorités, ordres et alertes.

## Pilier E — qualité technique
- Dépenses GPU et CPU instrumentées, tests déterministes et benchmark de scènes.
- Préchargement des contenus jouables avant entrée, warm-up, cache hors-ligne versionné, recovery WebGL.
- Pipeline source → optimisation → validation d'assets ; build Netlify reproductible.
- Git/ADR/skills/mémoire concise ; pas de dépendance non mesurée.

Ordre conseillé : fiabilité et performance → systèmes autonomes/physiques cohérents → agriculture et filières → contenu/visuels/audio → offline et polish final.
