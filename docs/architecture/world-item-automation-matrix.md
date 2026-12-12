# Matrice universelle des items, interactions et automatisations de Ganja Dynasty

**Statut :** contrat de conception cible, migration progressive requise.
**Socle audité :** preview.15, `SAVE_VERSION=14`.
**But :** rendre chaque item, ressource, machine, bâtiment, travailleur, commerce et quête réellement connecté au monde.

## 1. Règle fondamentale : un monde, un seul état

Tout ce qui peut être ramassé, stocké, porté, équipé, utilisé, récolté, fabriqué, vendu, consommé, installé ou détruit existe dans le modèle métier. Son existence ne dépend pas de son mesh.

Chaque entité manipulable a :

- un ID stable (`entityId` ou `stackId`) ;
- une définition catalogue (`definitionId`) ;
- un propriétaire (ou une règle de propriété explicitement neutre) ;
- une position monde OU un parent unique (conteneur, slot/socket, personnage, machine, véhicule, étal) ;
- un état et une version ;
- une quantité positive pour une pile/lot ;
- une condition/qualité/provenance lorsque le gameplay s'en sert ;
- des affordances déclarées, un profil visuel et, si nécessaire, un profil de collision.

Un outil unique (hache, clé, marteau, équipement, relique, pièce de quête) possède une instance individuelle et sa durabilité. Une matière homogène (graines, fibres, grain, farine, poussière, compost, clous) peut former un stack/lot identifié. Une caisse de 200 unités est une seule entité de stack avec quantité, lot et localisation ; elle n'est pas 200 nombres flottants et ne nécessite pas 200 rigid-bodies.

**Optimisation permise :** une pile peut avoir un mesh groupé, une caisse, un ballot, un atlas ou une instance GPU. Plusieurs items peuvent être affichés par instancing/batching. Le mapping représentation → ID métier doit rester exact. Le renderer ne crée, ne supprime, ne consomme, ne transfère et ne vend aucun item.

## 2. Définitions et états standards

### ItemDefinition

Doit spécifier au minimum : identité stable, catégorie, unité de compte, politique d'empilement, masse/volume, tags, actions autorisées, règles de compatibilité, condition/durabilité ou péremption si pertinentes, exigences de stockage, modèle/LOD/collider, son d'interaction et catégories de recette compatibles.

### ItemEntity / StackEntity

Décrit une instance réelle : ID, définition, quantité, lot, état, propriétaire, parent/container, position si au sol, réservations, condition, date de création, tick de mise à jour et version. L'origine inconnue d'un ancien stock doit rester marquée `legacy-unknown`, jamais inventée.

### ContainerEntity

Sac, poche, coffre, étagère, panier, caisse, inventaire PNJ, buffer d'atelier, slot machine, étal, wagon, charrette, quai, dépôt, navire, conteneur de caravane. Il possède ID, propriétaire, capacité masse/volume/slots, filtres, accès, emplacement physique et contenu par IDs.

### États génériques

`world`, `contained`, `carried`, `equipped`, `reserved`, `in_transit`, `installed`, `consumed`, `destroyed`. Les transitions sont explicites, commandées et persistées. Un état terminal ne peut redevenir actif que par une commande de restauration documentée, pas par reload magique.

## 3. Cycle d'une interaction universelle

```text
Focus/raycast/proximité
  → résolution d'une entité exacte et d'une affordance disponible
  → présentation de l'action (verbe, outil, portée, durée, risque)
  → commande typée (commandId, actorId, targetId, payload, expectedVersion)
  → validation domaine (distance, accès, ligne de vue, droits, état, outil, capacité)
  → réservation éventuelle puis transaction atomique
  → reçu + événements métier ordonnés
  → projections HUD / monde / audio / quête / diagnostics
  → persistance et reprise
```

L'interface ne propose que les actions admissibles, mais le domaine revalide toujours les préconditions au moment de la commande. Refus déterministes : `OUT_OF_RANGE`, `NO_ACCESS`, `BLOCKED_LINE_OF_SIGHT`, `ITEM_NOT_OWNED`, `ITEM_ALREADY_MOVED`, `CAPACITY_EXCEEDED`, `MISSING_TOOL`, `TOOL_BROKEN`, `NO_INPUTS`, `NO_POWER`, `NO_WORKER`, `ROUTE_BLOCKED`, `DESTINATION_FULL`, `TARGET_STATE_INVALID`, `RESERVATION_CONFLICT`, `ALREADY_COMPLETED`.

## 4. Matrice d'automatisation du monde

| Domaine | Déclencheur | Cycle automatique et flux d'items | Sortie métier vérifiable | Blocages/récupération |
|---|---|---|---|---|
| Ramassage monde | BUD/PNJ valide `TakeWorldItem` | item au sol → réservation → conteneur acteur → même ID attaché main/sac | reçu `ItemPickedUp`, position source libérée, contenu sac accru | déjà pris, hors portée, accès/capacité ; aucun crédit partiel |
| Inventaire BUD | ramassage, rangement, équipement, utilisation | mêmes ContainerEntity et ItemEntity ; filtres, poids, volume, slots et hotbar sont des vues | charge réelle, objet équipé relié au socket et à ses stats | sac plein, incompatibilité, objet réservé |
| Loot et fouille | coffre/corps/ruine inspecté | conteneur monde avec propriétaire, verrou, état et contenu ID ; ouverture puis transferts individuels | conteneur vidé seulement après transferts validés | clé absente, verrou, faction hostile, contenu déjà pris |
| Outils/équipement | équiper ou démarrer une tâche | outil unique du conteneur acteur → slot d'équipement/poste → durabilité décrémentée lors action réussie | mêmes propriétés/ID, feedback visuel, outil usé/cassé réellement inutilisable | mauvais tag, état cassé, outil assigné ailleurs |
| Ressource naturelle | extraction/minage/coupe/fouille | node monde avec réserves, état, outil, durée et régénération éventuelle ; crée un lot au point de collecte | quantité retirée du node et lot placé dans panier/sol | node vide, outil absent, parcelle interdite |
| Semis/agriculture | calendrier, commande parcelle, worker affecté | graine issue d'un conteneur → slot de parcelle → instance crop/stade ; eau/amendement/outils consommés réellement | crop entity pousse avec stade, qualité, santé et jour de récolte | saison/sol/eau/météo/outil ; reste bloqué avec cause |
| Récolte | maturité et créneau disponible | crop entity → outil + animation action → lot récolté placé dans panier/sol → job hauling | bilan de parcelle et lot de récolte avec provenance connue | pluie, maturité, capacité panier, worker absent |
| Stockage | arrivée d'une livraison/collecte | cargo/acteur → point d'accès → filtre/capacité du conteneur → dépôt | stockage contient mêmes IDs, reçu de dépôt, buffer libéré | accès fermé, mauvais filtre, coffre plein, qualité non permise |
| Besoins ménages (Basse-Rive, preview.19 partiel) | tick de consommation ou demande | demande de repas/vêtements/chauffage → commande de réapprovisionnement → réservation → transport → consommation réelle du lot | stocks et bien-être ménages évoluent avec reçu de consommation | trésorerie, manque, route, qualité, quota ; substitution explicite |
| Atelier/machine | ordre joueur, job, seuil stock ou contrat | réservation des intrants → prélèvement/portage → buffer entrée → outil/machine/énergie → recette → outputs/coproduits/pertes → buffer sortie | transformation traçable, bilan matière, durée, état machine et reçus | input/tool/energy/space/staff/access absent ; rollback ou job bloqué |
| Construction | plan de bâtiment validé | plan/blueprint → commandes de matériaux → livraison réelle → buffer chantier → workers/outils/progression → building entity active | bâtiment devient fonctionnel seulement à 100 % et accès valide | empreinte/route/porte/matériaux/worker manquant ; chantier reste incomplet |
| Réparation/maintenance | condition/durabilité sous seuil ou commande | pièce/kit/outil depuis conteneur → poste/réparation → composant installé ou condition modifiée | équipement/bâtiment retrouve condition, événement `BuildingRepaired` | mauvaise pièce, zone inaccessible, machine non arrêtée |
| Job PNJ | besoin bâtiment, ordre, stock minimum ou demande contrat | planner sélectionne un job existant → réserve inputs/outil/poste → assigne worker → collecte → trajet → opération → dépôt | task complete avec reçus, cargo vide et sortie au bon buffer | fatigue, absence, route bloquée, tool manquant, interruption ; checkpoint/replan |
| Logistique village | buffers débordent ou destination sous seuil | planner crée hauling job → sélection transporteur → charge → route → décharge → réception | même cargo ID et quantités du dépôt source à destination | capacité, accès, véhicule, congestion, destination pleine |
| Chariot/attelage | demande de transport | chariot entity + état roues/charge/harnais ; charge depuis un conteneur ; masse et centre de gravité influencent contrôle | même cargo visible sur plateforme, inventaire cargo exact, ETA | surcharge, roue/harnais cassé, terrain/route, obstacle ; arrêt/dételage/récupération |
| Marché local | demande ménage, vendeur ou joueur | stock du backroom → réassort étal → vitrine → achat → paiement → transfert de propriété et du même lot | reçu, caisse équilibrée, stock vendeur/acheteur mis à jour | stock réservé, fonds insuffisants, horaires, qualité, prix refusé |
| Contrat régional/global | offres/demandes et négociation | contrat → réservation → emballage → chargement → transit cargo → inspection → réception → transfert propriété → règlement | contrat `settled` avec quantités livrées, compte et taxes équilibrés | route/temps/avarie/douane/insolvabilité/litige ; claim et règlement partiel |
| Quêtes | écoute d'événements métier | conditions typées sur vrais événements (`ItemDelivered`, `BuildingRepaired`, `ContractSettled`) → choix/branches → commande de récompense définie | étape/conséquence relation/faction persistée ; aucune récompense sans transaction | ordre d'événements, condition manquante, événement rejoué ; idempotence |
| Relations/factions | dialogue, contrat, aide, vol, dommage, livraison | événement lié aux acteur/cible/provenance et région → règles relationnelles/faction → seuil et conséquences | réputation, accès, prix, dialogues et réactions persistés | éviter doublons/replays et farm d'influence par action répétée |
| Cuisine/restauration (galette → foyer Basse-Rive, backend + meuble inspectable preview.19) | commande repas ou demande ménage | ingrédients issus des stocks → recette/cuisine → portion lot → service → consommation par ménage/PNJ | plat réel sur table/étal et besoin alimentaire réduit par consommation réelle | ingrédients/pouvoir/cuisine/heure/stockage manquant |
| Recyclage/compost | déchets/retours/résidus | résidu lotisé → zone compost/recyclage → opération/temps → amendement/matériau secondaire | résultat attaché aux lots parents, perte documentée et dépôt | contamination, capacité, météo, outil, recette interdite |
| Chanvre — graines | récolte duale au champ | graine brute → nettoyage/séchage → graine propre → décorticage → cœurs/coques → huile + tourteau OU beurre → farines/coproduits | lots ItemEntity, réserve minimum de semence, bilans de recette et provenance parentale ; huile/beurre/tourteau/farines dans les buffers physiques | réserve de semences, humidité, machine, buffer plein, qualité, absence de transporteur ; demande différée sans inventer de stock |
| Chanvre — tiges/fibres/papier (preview.31) | récolte au champ | tige fraîche → rouissage/séchage → cassage/scutching/hackling → fibre longue peignée → fil grade A/B → cordage deux brins ; tow scutch/hackling → cardage C → pulpage eau réelle → feuilles A4 + chutes ; chènevotte/fines restent des lots distincts | onze postes physiques partagent work orders/auto-haul ; profils fibre, fil, cordage, pâte humide et papier ; réservoir eau 12 L vide approvisionné par vrai ItemEntity du puits ; bilans matières et pertes déclarées ; prix de marché sans création d’items | météo/retournement d’andains, tissage/confection, feutres, hemp-lime/panneaux, compost des fines et compétences/maintenance machines restent à réaliser |
| Chanvre — botanique/CBD | cultivar/fraction florale réglementée | lot séparé → contrôle qualité abstrait → analyse/certificat → conditionnement → vente autorisée selon territoire | statut de conformité versionné, lot et documents reliés au produit livré | licence, jurisdiction, test non conforme, rappel, période d'effet ; aucune règle universelle |
| Péremption/usure | tick et conditions stockage | état se dégrade selon profil de produit, humidité, température, équipement et entretien | qualité/durabilité changent sur l'instance ou lot réel | stockage adapté suspend/ralentit seulement selon règle explicite |
| Événements météo/saison | horloge/calendrier et seed | pluie, vent, chaleur, gel et saison modifient cultures, trajets, production et demande | effets datés, localisés et testables | ne jamais créer/détruire quantité sans bilan et événement |
| Simulation régionale | zone non active et tick macro | agrégation des mêmes ordres, lots, cargo/ETA, budgets et besoins à fréquence réduite | résultats identiques à la simulation détaillée selon tolérance contractuelle | sauvegarde/reprise, changement LOD et échéance ne doivent pas altérer le bilan |

## 5. Automatisation des PNJ : ne jamais simuler une tâche en une seule téléportation

Toute tâche suit une machine d'état :

`proposed → eligible → reserved → assigned → travelling_to_source → collecting → carrying_to_destination → delivering → operating → output_ready → hauling_out → complete`.

États de reprise : `blocked`, `paused`, `off_shift`, `recovering`, `cancelled`, `failed`, `expired`. Chaque état a entrée/sortie, événement, timeout, réservations à garder/libérer et motif lisible.

Le planner évalue les candidats par compétence, priorité, distance, fatigue, horaire, besoin urgent, outil, capacité libre, trajet, état du poste et coût d'abandon. Un engagement minimal et une hystérésis préviennent les oscillations de jobs. Une tâche ne peut pas réclamer un même item/outil qu'une autre tâche sans partage explicitement autorisé.

Le worker prend un item réservé dans un vrai storage slot, le porte dans son conteneur personnel ou celui du véhicule, se déplace vers un point d'accès réservé, puis dépose le même ID. Ses mains/outils/sac/chariot sont des projections de ces mêmes identifiants. Le trajet logique est calculé par simulation ; le renderer interpole seulement la position.

## 6. Bâtiments et machines sont des acteurs de simulation

Une définition de bâtiment déclare les fonctions disponibles, postes, compétences, recettes, capacités, conteneurs, ports d'entrée/sortie, accès, sockets, colliders, zone de manutention, énergie, maintenance, horaires et sécurité. Une instance a ID, placement, orientation, propriétaire, état de construction/condition et liens vers ses workers/containers/jobs.

Pas de bâtiment fonctionnel avant construction validée. Pas de production sans intrants, outil, personnel/machine, énergie si nécessaire, place de sortie et accès. Les sorties atterrissent dans un vrai buffer ; les travailleurs ou convoyeurs les déplacent ensuite.

## 7. Objets visuels, interactions et physique

Chaque renderable porte un `entityId` explicite. Le raycast résout l'entité du monde, puis l'affordance autorisée. Un sac porté par un PNJ affiche ce que son ContainerEntity possède ; une caisse ouverte affiche les stacks de ce ContainerEntity ; un objet sur une table appartient à son slot/container ; une cargaison de chariot suit le même cargo. Les meshes, VFX, sons, prompts et HUD sont tous des projections.

La physique détaillée est réservée aux objets proches pour lesquels elle apporte du gameplay (BUD, chariots, portes, objets lancés, pièces en déplacement). Les stocks rangés sont ancrés à leur conteneur et ne deviennent pas 5 000 rigid-bodies. Le déplacement d'un item entre deux parents est validé par commande, pas par simple collision graphique.

## 8. Économie et transformations

Une recette versionnée déclare unités, matières, lots admissibles, quantité consommée, durée, compétence, machine, outil, énergie, produits, coproduits, sous-produits, pertes et qualité. Le calcul du bilan est pur et testable ; le commit de la matière est atomique. Un produit n'apparaît qu'à la fin du stade de transformation contractuel. Les pertes sont explicites, les conversions masse/volume utilisent des unités connues, et les matières CBD/THC restent traçables et soumises aux juridictions simulées.

Les stocks affichés par l'UI sont des projections dérivées des conteneurs autoritaires. Les totaux régionaux calculent la somme des conteneurs sans créer un autre stock.

## 9. Persistance/reprise

Snapshots versionnés + journal de commandes/événements nécessaires au débogage/reprise. Sauvegarder au minimum IDs, owners, parents/positions, conteneurs, réservations, jobs, état de craft, cargaisons en transit, contrats, comptes, lots/provenance, relations et RNG/tick. IndexedDB est la cible proposée si le volume monde l'exige ; localStorage v14 reste historique jusqu'au migrateur et à l'export/backup. À la restauration : valider référentiels, unicité des parents, absence de référence orpheline, capacités, comptes, réservations et idempotence.

## 10. Tests de conformité universels

- **Identité :** pas de doublon d'ID, un seul parent/position, pas d'orphelin.
- **Conservation :** transfert ne change pas quantité ; split/merge conservent quantité/qualité/provenance ; transformation équilibre entrées, sorties, coproduits et pertes.
- **Capacité :** poids, volume, slots, véhicule, buffer et bâtiment respectés.
- **Interaction :** portée, ligne de vue, accès, outil, propriété et état validés côté domaine.
- **Transaction :** échec sans mutation partielle ; retry même reçu ; commandes concurrentes sans double réservation.
- **Automation :** job sauvegardé/repris ; worker ne téléporte aucun cargo ; pannes libèrent ou gardent les réservations selon règle.
- **Quête :** événements réels et récompenses idempotentes ; une action de rendu ne termine pas une quête.
- **LOD :** résultats et identités identiques en near/district/region ; seul le détail/fréquence diffère.
- **Rendu :** sans renderer, simulation et tests économiques donnent le même état.
- **Persistance :** save/reload/crash-recovery n'invente, ne perd et ne duplique aucun item.

## 11. Ordre de mise en oeuvre

1. Démontrer la verticale ferraille → sac → établi → kit → relais.
2. Généraliser sacs, outils, coffres, étagères, conteneurs, buffers et cargo.
3. Migrer une chaîne matière entière (agriculture → récolte → atelier → marché) et son bilan.
4. Généraliser les JobOrders et la manutention PNJ avec les mêmes IDs.
5. Relier ménages, étals et contrats régionaux à ces conteneurs.
6. Persister le monde détaillé avec migration v14, export/backup et test reprise.
7. Introduire LOD de simulation, profiling et navmesh/foule quand les mesures le justifient.
8. Ajouter backend serveur uniquement si une fonction online réelle est approuvée.
''')
