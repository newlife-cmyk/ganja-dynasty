# NEXT TASK — Ganja Dynasty

## État courant

- Version : `0.12.3-preview.37`
- Branche : `feature/playcanvas-engine-migration-preview14`
- Base : reprendre le HEAD Git courant; ne pas repartir d'une archive antérieure.
- Sauvegardes : `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1` — migrations additives uniquement.
- Renderer de production : Three.js/R3F/Rapier. PlayCanvas reste opt-in/laboratoire; ne pas annoncer de build navigateur sans dépendances et session navigateur réels.
- Skills : sélectionner le profil adapté dans `skills/TASK_ROUTING.json`, lire tous les skills canoniques et modules source listés (SKILL + références + exemples), mettre à jour `skills/ACTIVE_TASK.json`; `npm run check:skills` fait partie des contrôles obligatoires.

## Livré en preview.37

1. Pack fourni ajouté sans altération dans `references/skills-rpg-ganja-cbd/`: 60 modules de skills, leurs fichiers `references.md`, exemples minimaux, manifeste et métadonnées.
2. Fusion thématique documentée dans `skills/SOURCE_SKILL_FUSION.json` et `skills/PACK_SKILL_FUSION_MAP.md`; 39 skills canoniques au total, dont cinq nouveaux bundles, sans écraser les sources originales.
3. Routeur multi-domaines avec sept profils de tâche, `skills/ACTIVE_TASK.json`, registre de sélection et contrôle `npm run check:skills`. La règle d'accueil interdit de réduire arbitrairement une tâche multi-domaines à un seul skill.
4. La récolte de chanvre produit des tiges physiques détenues par `community:basse-rive-hemp-farm`, pas par BUD personnellement. La délégation de transfert dépend de la destination : du champ vers le sac de transport appartenant au résident autorisé, puis de ce sac vers l'entrée de rouissage. Les raccourcis vers le séchoir ou d'autres conteneurs sont refusés.
5. Le contexte spatial autorise la délégation explicite des tiges récoltées et le transfert de pierre de carrière qu'un résident a réellement portée depuis son propre panier/sac vers le concasseur. Un résident ne peut pas prendre le stock privé d'un autre transporteur.
6. Nouveau test d'intégration `verify-physical-lime-field-fuel-integration.mjs`: trois cultures réelles passent par maturité/récolte, rouissage, séchage et décortication; quatre lots réels de poussières avec profil énergétique, masse et provenance sont transportés par A* à l'entrée du four. Aucun lot de poussière fixture n'est inséré (44 assertions).
7. La chaîne carrière/four et la compatibilité des anciens propriétaires lime restent testées séparément (117 assertions). `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` restent inchangés.

## Limites explicites

- Le test champ→four épuise volontairement le gisement minéral pour isoler la génération et le transport de combustible. Le test de carrière couvre extraction et recettes avec ses propres fixtures d'intrants. Il n'existe pas encore de scénario unique qui combine dans le même parcours la récolte du chanvre, extraction réelle du calcaire, eau réelle, cuisson et livraison du liant fini.
- La quarantaine des poussières humides/contaminées/sans profil et leur séchage/rebut automatique ne sont pas encore implémentés comme boucle complète.
- La réserve d'eau est protégée par les planchers déclarés, mais une simulation de concurrence complète entre compost, papeterie, extinction, mélangeur et plusieurs usagers reste à renforcer.
- Le four n'a pas encore une simulation énergétique et météo complète; les températures, pertes, compositions et PCI restent des paramètres déterministes de gameplay, pas des spécifications industrielles ou certifications.
- La carrière est actuellement authorée pour Basse-Rive. Multi-carrières, maintenance durable, pannes et pièces de rechange restent à développer.
- Vitest complet, build Vite/Netlify et navigateur/WebGL non validés tant que les dépendances applicatives et le lockfile reproductible ne sont pas restaurés.

## Priorités preview.38

1. Créer une transaction de lot de cuisson qui alloue ensemble le calcaire calibré, les quatre lots de combustible réellement livrés, l'eau réelle et le buffer de sortie. Le démarrage doit verrouiller toutes les entrées atomiquement; un intrant manquant ou de qualité insuffisante ne doit rien débiter.
2. Relier les courses d'eau et de pierre aux mêmes jobs de ravitaillement que le combustible, en respectant les réserves et les propriétaires, sans fixtures dans le scénario combiné.
3. Ajouter un scénario d'intégration complet, éventuellement par snapshots JSON partageant les mêmes ItemEntity : culture → carburant → carrière → concassage → cuisson → extinction → broyage → palette de liant. Ne revendiquer le parcours complet que si chaque transition est exécutée sans stock injecté.
4. Ajouter une quarantaine explicite des poussières non conformes (humidité, contamination, profil manquant, PCI faible), avec motif persisté, destination autorisée, et action de séchage/tri ou compost si possible. Aucun lot refusé ne doit être consommé ni ré-étiqueté silencieusement.
5. Tester arrêt/reprise du four et de l'extincteur : pénurie de combustible/eau, output plein, route bloquée, sauvegarde pendant l'ordre, rejeu d'événement, pas de double débit ni batch fantôme.
6. Étendre les chantiers modulaires : fondations, soubassement, murs, portes/fenêtres, poteaux, poutres, charpente, planchers et toiture. Socket, progression et coût doivent dériver des ItemEntity réellement posés.
7. Réparation/démolition avec récupération physique des blocs, baisse de qualité, tri et transport; pas de recréation de matériaux.

## Profils skills obligatoires

- Filière champ→combustible→liant : `lime-field-fuel-to-binder`.
- Construction autonome : `autonomous-construction`.
- Agriculture : `agriculture-and-cultivation`.
- Rendu monde ouvert : `open-world-rendering`.
- Combat/progression : `rpg-character-combat`.
- Économie/commerce : `economy-and-trade`.
- Release/outillage : `release-and-tooling`.

Ne charger que les profils nécessaires à la tâche, mais charger tous les domaines d'un profil sélectionné. Documenter les exclusions. Les compétences non pertinentes ne sont pas à charger juste pour gonfler le nombre.

## Contrôles obligatoires pour cette verticale

```bash
npm run check:skills
npm run check:physical-lime-field-fuel-integration
npm run check:physical-lime-industry
npm run check:physical-hemp-stalk-chain
npm run check:physical-hemp-construction
npm run check:physical-organic-compost-workers
npm run check:physical-organic-compost-water
npm run check:physical-agriculture-store
npm run check:physical-household-purchases
npm run check:simulation-types
npm run check:version
npm run check:026-rebuild
npm run check:playcanvas-preview
npm run check:docs
npm run assets:validate
```

Vitest complet, build Vite/Netlify et navigateur/WebGL restent non validés sans dépendances installées et exécution navigateur. Ne pas présenter TypeScript ciblé, transpilation TSX ou scripts headless comme un build de production.
