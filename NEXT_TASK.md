# NEXT TASK — Ganja Dynasty

## État courant

- Version : `0.12.3-preview.38`
- Branche : `feature/playcanvas-engine-migration-preview14`
- Base : reprendre le HEAD Git courant.
- Sauvegardes : `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1` — migrations additives uniquement.
- Renderer production : Three.js/R3F/Rapier. PlayCanvas reste opt-in/laboratoire. Ne pas annoncer un build navigateur sans dépendances et session navigateur réels.
- Skills : profil `lime-field-fuel-to-binder` sélectionné pour la preview.38 ; 15 skills canoniques et 19 modules source chargés avec références/exemples. Pack de 60 sources fusionné dans 39 skills canoniques. Avant chaque tâche, résoudre son profil puis exécuter `npm run check:skills`.

## Livré en preview.38

- Scénario unique sans `ItemEntity` de matière première/intermédiaire injecté : monde authored neuf, trois cultures de chanvre, maturité, récolte, rouissage, séchage, décortication, quatre lots de poussières énergétiques, extraction réelle du calcaire fini, concassage, transport réel d'eau depuis le puits, cuisson, extinction, broyage et livraison A* du liant hydraulique grade A à la palette chanvre-chaux.
- Les mêmes IDs physiques et leurs provenances sont suivis ; le liant final est traçable aux cultures et à la carrière. L'eau d'extinction conserve la provenance du nœud naturel.
- Démarrage atomique du four : deux lots minéraux + quatre lots de combustible. Les cas combustible absent, trop humide ou buffer de sortie plein refusent sans débit partiel.
- Sauvegarde/reprise JSON du four pendant cuisson et du slaker pendant extinction ; réservations restaurées et aucun double débit.
- La palette fournit le vrai liant à la politique d'approvisionnement du mélangeur ; le profil grade A satisfait la recette existante. Le plan résout aussi deux lots de chènevotte propres et l'eau réelle du réservoir.
- Test dédié : `npm run check:physical-lime-full-chain-integration` — 81 assertions. Ajouté à `check:all` et `check:lime-preview38`.
- `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1` préservés. Aucun miroir `MaterialLedger` créé.

## Limites restantes

- Les profils énergétiques, températures, conversions et bilans d'émission restent des paramètres de gameplay, non des certifications ni des consignes de production réelles. Le CO₂ reste un enregistrement de procédé, pas un gaz physique dans le monde.
- Pas encore de quarantaine complète des poussières hors spécification avec séchage, tri, rebut ou valorisation.
- Les réserves d'eau sont protégées par des planchers, mais la concurrence globale entre tous les consommateurs (compost, papeterie, extinction, mélangeur et foyers) doit être testée sous charge.
- Le gisement authored est actuellement local à Basse-Rive. Plusieurs carrières/fours, pannes, maintenance, pièces de rechange et approvisionnement multi-villages restent à développer.
- La construction physique complète reste centrée sur le mur d'échantillon 4×2 ; fondations, ouvertures, poteaux, poutres, charpentes, planchers, toiture, réparation et démolition doivent être ajoutés par sockets et vrais ItemEntity.
- Vitest complet, build Vite/Netlify et navigateur/WebGL restent non validés si les dépendances applicatives manquent. Ne pas confondre tests headless et build de production.

## Priorités preview.39

1. Ajouter une quarantaine persistante pour poussières/biomasses sans profil, trop humides, contaminées ou à PCI trop faible. Motif, propriétaire, destination et décision séchage/rebut/compost doivent être tracés ; aucun lot refusé n'est consommé ou re-étiqueté.
2. Simuler les arrêts/reprises du concasseur, du four, du slaker et du broyeur : panne, outil/maintenance, buffer plein, manque d'eau/combustible, route bloquée, save/load et replay sans duplication.
3. Tester la concurrence des puits et réserves entre compost, papeterie, slaker, mélangeur chanvre-chaux et autres usages, avec allocations atomiques et réserves minimales.
4. Construire une vraie verticale fondations et soubassement, puis étendre les sockets de bâtiment aux ouvertures, charpente, planchers et toiture. Progression dérivée uniquement des matériaux installés.
5. Ajouter réparation/démolition avec récupération physique, baisse de qualité, tri et transport des matériaux récupérés.
6. Quand les dépendances reproductibles sont restaurées, exécuter Vitest, build Vite/Netlify et un test navigateur/WebGL réel ; ne pas masquer ces validations manquantes.

## Profils skills obligatoires

- Filière champ → combustible → liant : `lime-field-fuel-to-binder`.
- Quarantaine/qualité des matériaux : combiner le profil industriel avec économie/simulation des stocks et QA selon le routeur.
- Construction autonome : `autonomous-construction`.
- Agriculture : `agriculture-and-cultivation`.
- Rendu monde ouvert : `open-world-rendering`.
- Économie/commerce : `economy-and-trade`.
- Release/outillage : `release-and-tooling`.

Ne charger que les profils nécessaires, mais charger tous les skills et modules de chaque profil sélectionné. Justifier les exclusions.

## Contrôles obligatoires de la verticale actuelle

```bash
npm run check:skills
npm run check:physical-lime-full-chain-integration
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
