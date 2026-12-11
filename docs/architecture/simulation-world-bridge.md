# Architecture — Pont entre simulation et monde 3D

**Statut courant :** contrat d'architecture conservé pour le projet v0.12.3-preview.11; ses principes sont à respecter, mais le fonctionnement complet n'est pas prouvé de bout en bout par le présent document.  
**Origine historique :** première rédaction préparatoire v0.10.39.0–v0.10.40.0.  
**État runtime actuel :** consulter `current-system-map.md` et `../../PROJECT_AUDIT.md`.

## 1. Contrat fondamental

La simulation est la source de vérité. La scène 3D en est une représentation observable et interactive ; elle ne crée ni ne corrige les faits économiques.

Tout changement de stock, de tâche, de livraison, de production ou de consommation doit provenir d'une commande métier validée. Le rendu écoute les événements et l'état résultant, puis représente ce qui s'est réellement passé.

**Aucune marchandise ne doit apparaître dans un atelier, une charrette, un entrepôt ou un étal sans mouvement de stock correspondant. Aucune animation de transport ne doit être considérée comme une livraison tant que la transaction de réception n'a pas été validée.**

## 2. Modèle en quatre couches

1. **État métier sérialisable** : ressources, quantités, qualité, propriétaires, emplacements, réservations, commandes, recettes, tâches et événements.
2. **Orchestration** : planificateurs de tâches, ordres de transport, règles de priorité, échéances et transitions d'état.
3. **Projection spatiale** : correspondance entre identifiants métier et emplacements du monde (atelier, dépôt, porte, étal, zone de chargement, route).
4. **Présentation 3D** : personnages, charrettes, caisses, machines, effets, animations et indicateurs.

Les couches 1 et 2 doivent fonctionner dans des tests sans React, Three.js, Rapier ou WebGL. La couche 4 ne doit pas être importée par les modules de simulation.

## 3. Identifiants et contrats de données

Chaque emplacement et chaque ressource doivent avoir des identifiants stables. Ne pas utiliser les références de meshes, d'objets React ou de corps physiques comme identifiants métier.

Contrats minimaux à formaliser dans les types existants avant implémentation :

- `ResourceStack`: `id`, `resourceId`, `quantity`, `unit`, `quality?`, `locationId`, `ownerId?`, `reservedQuantity`, `condition?`.
- `Location`: `id`, `kind`, `worldAnchorId`, `capacity?`, `accessNodeId?`.
- `Recipe`: `id`, `inputs[]`, `outputs[]`, `byproducts[]`, `duration`, `workstationType`, `conditions?`.
- `ProductionJob`: `id`, `recipeId`, `workshopId`, `state`, `reservedInputs[]`, `startedAt?`, `completesAt?`.
- `Shipment`: `id`, `originId`, `destinationId`, `cargo[]`, `routeId?`, `carrierId?`, `state`, `createdAt`, `updatedAt`.
- `WorldActivity`: `id`, `activityType`, `actorId?`, `locationId`, `targetId?`, `phase`, `startedAt`, `expectedEndAt?`, `eventId`.

Ces noms sont des contrats conceptuels, pas l'affirmation que ces interfaces existent déjà. À la reprise, adapter les concepts aux structures déjà présentes plutôt que créer des doublons.

## 4. Transactions et conservation des stocks

Les opérations économiques doivent être atomiques et idempotentes :

1. vérifier l'existence des stocks et la quantité disponible non réservée ;
2. réserver les intrants ;
3. valider la capacité du poste et la disponibilité de l'agent ;
4. démarrer le travail ;
5. à l'achèvement, consommer les intrants réservés et créer les extrants/sous-produits ;
6. déplacer ou libérer les réservations ;
7. émettre un événement de domaine avec un identifiant unique.

Un événement rejoué ne doit pas doubler une production, une vente ou une livraison. Une livraison est confirmée à la réception, pas au départ du véhicule.

Contrôles de conservation :
- quantité disponible + quantité réservée ne dépasse jamais la quantité possédée ;
- les sorties de recette correspondent aux entrées, pertes et sous-produits explicitement définis ;
- le chargement diminue le stock d'origine et augmente la cargaison en transit ;
- le déchargement diminue la cargaison et augmente le stock de destination ;
- les annulations restituent uniquement les quantités encore détenues par l'ordre.

Les transformations peuvent inclure des pertes, de l'humidité, de la qualité ou des rendements ; ces écarts doivent être déclarés dans la recette, jamais cachés par un ajustement arbitraire.

## 5. Machine à états des activités

Utiliser des transitions explicites et contrôlées.

### Production
`idle → planned → inputs_reserved → working → output_ready → stored`

États de récupération : `blocked`, `paused`, `cancelled`, `failed`.

### Livraison
`created → reserved → assigned → loading → in_transit → unloading → delivered → closed`

États de récupération : `delayed`, `blocked`, `rerouted`, `cancelled`, `failed`.

Une transition doit préciser ses préconditions, ses effets métier, les événements émis et les compensations possibles. Ne pas permettre au rendu de faire avancer directement ces machines à états.

## 6. Projection visible en 3D

| État métier | Représentation possible | Condition de vérité |
|---|---|---|
| Récolte planifiée | Outil et PNJ se dirigeant vers la parcelle | Tâche affectée et parcelle accessible |
| Récolte active | Animation de coupe/collecte, panier ou pile qui se remplit | Quantité récoltée réellement ajoutée au stock |
| Intrants réservés | Étiquette/indicateur discret sur l'atelier | Réservation existante |
| Atelier en production | Artisan au poste, machine animée, progression | Job en état `working` |
| Production terminée | Produit visible sur zone de sortie | Extrants effectivement créés |
| Chargement | Caisses transférées vers la charrette | Stock source diminué et cargaison augmentée |
| Transport | Véhicule suivant un itinéraire du graphe routier | Shipment `in_transit` |
| Déchargement | Caisses transférées au dépôt/commerce | Stock destination crédité |
| Vente | Client prend un produit ou interaction au comptoir | Transaction de vente validée et stock débité |
| Réparation/réemploi | Artisan répare ou trie un objet | État/condition du bien réellement modifié |
| Compostage | Dépôt organique puis amendement | Matière biologique transférée et sol mis à jour |

Les animations peuvent être interrompues, accélérées ou remplacées par une représentation agrégée, mais elles ne doivent jamais inventer un résultat métier.

## 7. Synchronisation et temps

- La simulation avance sur un pas logique déterministe ou des événements datés.
- Le rendu interpole les positions entre deux états, sans modifier la logique métier.
- Les activités visuelles sont reconstruites à partir d'identifiants stables et d'événements récents.
- Les événements doivent être consommés une seule fois par leur identifiant, avec une stratégie de rattrapage si le rendu est remonté.
- Les transitions LOD ne doivent pas réinitialiser les tâches, la cargaison, la position logique ou les échéances.
- Le retour dans la zone proche reconstruit l'acteur visuel à partir de l'état courant et d'une interpolation plausible ; aucun téléport visuel gratuit.

## 8. Simulation à plusieurs échelles

### Proche du joueur — microscopique
PNJ animés, collisions utiles, gestes de travail, objets manipulés, charrettes physiques et interactions locales.

### Région visible — mésoscopique
Déplacements par segments, tâches et chargements simplifiés, animations représentatives, stocks et productions exacts.

### Région éloignée — macroscopique
Flux agrégés par intervalle : production, consommation, pertes, stocks, livraisons et événements. Les agents individuels peuvent être résumés, mais leurs identités, engagements importants et conséquences persistantes sont conservés.

Le niveau de détail dépend de la distance, de la visibilité, de l'importance narrative, des contrats du joueur et des événements critiques. Une livraison suivie par le joueur ne doit pas disparaître dans l'agrégation.

## 9. Économie circulaire rendue visible

Deux cycles doivent rester distincts :

- **Cycle biologique** : résidus végétaux et alimentaires admissibles → collecte → compostage → amendement → sol → culture.
- **Cycle technique** : entretien → réparation → réemploi → remise en état → démontage/récupération des composants → recyclage en dernier recours.

L'ordre est une règle de conception : préserver d'abord la fonction et la valeur du produit. Le recyclage ne doit pas être l'option automatiquement choisie si une réparation ou un réemploi est possible.

## 10. Observabilité et outils de diagnostic

Chaque activité doit pouvoir expliquer son état avec une raison lisible :

- manque d'intrants ;
- stock réservé par une autre commande ;
- capacité de stockage atteinte ;
- poste de travail occupé ;
- agent indisponible ;
- route inaccessible ;
- véhicule inadapté ;
- livraison retardée ;
- demande inexistante ;
- prix non rentable ;
- ressource en régénération.

Prévoir des vues debug activables :
- flux de ressources entre emplacements ;
- stocks disponibles/réservés/en transit ;
- tâches et files d'attente ;
- routes et segments bloqués ;
- réservations expirées ;
- production et rendement ;
- coût CPU et fréquence de mise à jour par niveau LOD.

L'interface joueur ne doit pas être noyée d'informations : exposer d'abord les conséquences, puis les détails sur demande.

## 11. Événements émergents et gameplay RPG

Les systèmes économiques doivent créer des occasions de jeu :
- un moulin manque de blé après une mauvaise récolte ;
- un atelier peut réparer un outil au lieu d'en fabriquer un neuf ;
- un village spécialisé possède un surplus à échanger ;
- une route impraticable retarde une commande ;
- un marché attire davantage de clients si les étals sont approvisionnés ;
- un contrat urgent donne au joueur le choix d'aider, de négocier ou de détourner un convoi.

Le joueur doit pouvoir comprendre la chaîne causale et agir. Éviter les événements aléatoires sans cause visible ou les pénuries qui rendent la progression impossible.

## 12. Tests obligatoires avant intégration

1. Une production ne consomme jamais deux fois les mêmes intrants.
2. Deux ateliers ne peuvent pas réserver la même quantité.
3. Un shipment ne crédite pas le destinataire avant réception.
4. Un événement rejoué ne duplique pas une vente ou une livraison.
5. Les stocks source, cargaison et destination restent cohérents à chaque transition.
6. Une recette rend compte de ses sorties, sous-produits et pertes.
7. Une route bloquée retarde ou reroute le convoi sans supprimer sa cargaison.
8. Le LOD conserve les quantités, tâches, échéances et identifiants.
9. Le retour en LOD proche ne téléporte pas les acteurs.
10. Chaque activité affichée a un état métier correspondant.
11. Une activité bloquée expose une cause diagnostiquable.
12. Une sauvegarde/reprise pendant un transport restaure un état cohérent.

## 13. Plan d'intégration sur la base existante

Pour la v0.10.40.0, ne pas coder une deuxième économie parallèle. Commencer par :

1. cartographier les modules existants `src/simulation`, `src/systems/economy`, `src/world` et les composants d'ateliers/convois ;
2. documenter les structures réelles de stock, de recette, de shipment et d'activité ;
3. tracer un seul flux vertical existant de bout en bout (ressource → atelier → transport → marché) ;
4. identifier le point où l'état métier devient une représentation 3D ;
5. ajouter les tests de cohérence manquants ;
6. intégrer un événement de domaine et une projection visuelle à la fois ;
7. étendre ensuite aux autres filières.

La priorité est une tranche verticale vérifiable, pas une refonte théorique générale.

## 14. Critère d'acceptation

Une activité est intégrée lorsque :
- l'état métier est correct et sauvegardable ;
- ses transitions sont testées ;
- sa représentation 3D correspond à l'état réel ;
- les cas bloqués et annulés sont visibles et récupérables ;
- les transitions LOD conservent la continuité ;
- les performances sont mesurées ;
- le joueur peut comprendre son utilité et ses conséquences.


## 10. Première projection spatiale livrée en v0.10.40.0

Le module `src/simulation/logisticsYardLayout.ts` expose quatre aires de chargement pour les ateliers de Basse-Rive. Les positions sont contrôlées contre les empreintes des routes, bâtiments et parcelles, puis rendues par `src/world/BasseRiveQuarter.tsx` avec des plateformes, caisses et palettes soumises au LOD.

Cette première étape est volontairement une projection spatiale statique. Elle ne constitue pas encore un entrepôt économique autonome : les props ne représentent pas un stock quantifié et ne doivent jamais être interprétés comme une livraison. La prochaine évolution devra connecter les étapes des `WorkshopTask` aux trajets et aux états de stock sans casser la continuité des PNJ.


## Registre physique introduit en v0.10.42.0

`src/simulation/materialLedger.ts` introduit le noyau métier des emplacements de stockage. Il gère les capacités, les quantités localisées, les réservations et les transferts atomiques avec reçus idempotents. Il reste volontairement isolé du `VillageWorld` tant qu'une migration de sauvegarde versionnée et le branchement des tâches/convois ne sont pas prêts. Les éléments 3D ne doivent pas lire un stock global en prétendant représenter un emplacement précis : ils devront lire ce registre une fois son intégration terminée.


## 12. État effectivement implémenté — v0.10.50.0

Les sections précédentes décrivent le contrat d'architecture cible; elles ne signifient pas que chaque transport ou objet visuel est déjà raccordé au registre. L'implémentation réelle au build 0.10.50.0 est limitée comme suit :

- Les tâches de production sont synchronisées par `syncWorkshopLedgerTransitions()` après le tick communautaire. Une sortie n'est pas ajoutée à `Settlement.stock` pendant le tick avant que le batch soit validé.
- Les recettes `hemp_breaking`, `spinning` et `weaving` conservent respectivement `fibre`, `fil` et `toile` dans les entrepôts physiques lorsque la cible est `warehouse`. Les autres sorties sont encore dispatchées vers les agrégats par compatibilité.
- Une seule route de fret, `fibre` de Val-Morne vers Basse-Rive, transporte une part physique. Les quantités sont déplacées de leurs entrepôts vers `shipment-cargo-<id>` (`kind: transit`) puis vers `basse_rive-warehouse` à l'arrivée. Les reçus `shipment-source-*` et `shipment-arrival-*` rendent les mouvements rejouables sans duplication.
- La simulation conserve `Shipment.amount` et l'arrivée agrégée pour la partie legacy du contrat. Si un contrat combine unités physiques et agrégées, seule la partie physique passe par le registre.
- Les scénarios autonomes vérifient un aller-retour JSON du snapshot en transit (sans test localStorage/navigateur), capacité destination, rollback, retry, reçu unique et enchaînement réel teillage → filage → tissage.
- La vente régionale de toile à Basse-Rive est ledger-backed depuis v0.10.50.0; les autres ventes/export régionaux, les échanges du joueur, la majorité des flux inter-villages et la projection 3D des stocks ne sont pas encore intégralement ledger-backed.

Toute extension doit migrer un consommateur ou un flux à la fois, tracer l'emplacement propriétaire de chaque unité et conserver une stratégie de compatibilité explicite jusqu'à preuve de non-usage des agrégats.


## 13. Vente régionale physique — v0.10.50.0

Une seule matière est migrée pour Basse-Rive : `toile`. Le pont horaire exécute la vente après validation des transitions d'ateliers. `regionalExports.ts` agrège uniquement les unités disponibles du ledger dans les emplacements de type `warehouse` et `loading_bay`; les réservations existantes sont exclues par `availableMaterial()`. Le seuil de conservation est de 4 unités, le plafond est de 3 unités par jour, et la caisse régionale doit financer chaque unité au prix de 90 % du prix affiché.

Le retrait physique et le reçu sont atomiques dans `materialLedger.ts`; le paiement et les métriques sont appliqués au monde cloné après succès du débit. Le record `physicalExports` stocke les allocations par dépôt et est validé avec le reçu consommé. Ce flux est une vente à un acheteur externe, pas un transfert `Shipment`. L'export agrégé legacy saute la toile de Basse-Rive; les unités agrégées historiques ne sont pas réimportées automatiquement.
