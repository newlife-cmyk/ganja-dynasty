# Roadmap — tranches verticales vers le RPG open-world complet

Cette roadmap transforme la vision en parcours d'intégration testables. Les étapes peuvent se chevaucher pour le contenu et l'outillage, mais chaque système doit être relié au jeu avant d'élargir la carte ou le catalogue.

## Phase 0 — base reproductible

- verrouiller Node et les dépendances avec un lockfile validé ;
- build Vite, tests et déploiement preview reproductibles ;
- logging, rapports runtime, récupération GPU et profils de performance ;
- inventaire des assets, provenance et pipeline de validation.

**Sortie :** installation propre depuis clone Git, suite de tests et build confirmés.

## Phase 1 — verticale jouable « Bud, ferme, atelier, village »

Une zone compacte où Bud peut vivre une journée complète :
- se déplacer, interagir, récolter et stocker ;
- engager un PNJ, lui attribuer un emploi, voir son trajet et son travail ;
- produire un bien dans un atelier avec intrants réservés ;
- livrer le produit à un marché et enregistrer une vente ;
- réaliser une quête dont l'objectif observe la livraison réelle ;
- sauvegarder/recharger en cours de tâche.

**Sortie :** boucle jouable bout en bout avec zéro ressource magique, un PNJ réel, un atelier réel, un cargo traçable et une quête persistée.

## Phase 2 — chaîne industrielle complète et économie physique

- migrer progressivement les sorties encore agrégées vers le ledger ;
- intégrer coproduits, pertes, stockage, durée de vie et qualité ;
- raccorder tous les consommateurs avant d'activer une nouvelle autorité physique ;
- étendre les rôles PNJ et les postes atelier ;
- équilibrer production, consommation, salaires et trésorerie sur des simulations longues.

**Sortie :** filières maison-à-l'assiette, textile, papier, matériaux, compost et huiles avec bilans cohérents et audits de résilience.

## Phase 3 — commerce régional puis global

- déclarer destinations, acteurs, marchés et spécialités ;
- formaliser contrats, réservations, acomptes, livraison, inspection et règlement ;
- intégrer plusieurs modes de transport et leurs capacités ;
- ajouter risques, assurance, tarifs, monnaies de compte et règles territoriales ;
- tester retards, avaries, fermeture de route, défaut, insolvabilité et litiges.

**Sortie :** commerce multi-produits interrégional sans téléportation de stock ni création d'argent.

## Phase 4 — RPG, survie et campagnes

- finaliser les besoins de Bud, inventaire et équipement ;
- construire les graphes de quêtes, relations et réputation ;
- créer arcs habitants et événements systémiques ;
- relier exploration, codex, recettes et savoirs ;
- valider choix, conséquences différées et reprise de sauvegarde.

**Sortie :** campagne jouable avec plusieurs méthodes de résolution et des conséquences durables.

## Phase 5 — monde ouvert multi-régions

- ajouter biomes et régions à partir de données, pas de meshes isolés ;
- streamer cellules, bâtiments, végétation, audio et NPC simulation ;
- développer infrastructures et routes longues ;
- agréger agents lointains sans perdre tâches, inventaire et échéances ;
- intégrer météo, saisons, écologie simplifiée et événements régionaux.

**Sortie :** voyage interrégional avec transitions invisibles ou explicites robustes et simulation persistante.

## Phase 6 — migration renderer et fidélité artistique

- comparer Three/R3F et PlayCanvas sur les mêmes parcours et machines ;
- porter un vrai quartier complet : terrain, bâtiments, collisions, accès, Bud, PNJ, chariots, UI et effets ;
- séparer Rapier du couplage R3F avant décision ;
- passer la matrice WebGPU/WebGL2 et recovery GPU ;
- capturer les profils Low/Balanced/High sur matériel cible.

**Sortie :** parité gameplay et sauvegardes, stabilité et gains mesurés. Aucun cutover avant validation complète.

## Phase 7 — finition et production de contenu

- art final, animations, expressions Bud, faune, VFX, sons, musique ;
- UI intégrée, localisation, accessibilité et tutoriel ;
- tests de durée, profils de performance et instrumentation ;
- documentation de release, sauvegardes et récupération.

**Sortie :** build preview stable et expérience cohérente, soutenue par des captures et rapports mesurés.

## Règle de planning

Ne pas traiter la roadmap comme des promesses ou un calendrier. Une phase ne passe à l'étape suivante que lorsque ses critères sont validés dans le code actif. Les correctifs de bugs critiques peuvent revenir en priorité quel que soit le numéro de phase.
