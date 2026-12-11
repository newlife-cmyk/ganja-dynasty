# Contrat — automatisation complète des métiers, bâtiments et flux du monde

**Statut :** spécification cible. Les tâches d'atelier, les routines et quelques transports existent, mais le modèle universel ci-dessous n'est pas encore implémenté.

## 1. Principe

L'automatisation ne consiste pas à jouer une animation de villageois. C'est une chaîne de responsabilités et de matière :

`besoin/demande → ordre → réservation → personne/machine → outil → prélèvement → portage → accès → opération → résultat → transport → stockage/livraison → événement/rapport`.

Chaque étape a un ID, une condition d'entrée/sortie, une source d'autorité, un timeout et un motif de blocage. L'animation affiche la phase courante.

## 2. Bâtiment productif

Tout bâtiment possède une fiche de fonction et une instance monde.

**Définition :** catégories, recettes, capacité, postes de travail, points de stockage, outils nécessaires, énergie, accès, nav blockers, points de chargement, maintenance, horaires et sécurité.
**Instance :** `buildingId`, position/orientation, propriétaire, construction, condition, modules, workers, conteneurs, commandes et incidents.

Un bâtiment non construit n'ouvre aucun poste. Un bâtiment inaccessible ne produit pas. Un atelier sans intrants/outils/personnel ou capacité ne fait pas semblant de tourner.

## 3. Contrat de travail (JobOrder)

```ts
interface JobOrder {
  jobId: string;
  definitionId: string;
  sourceEntityId: string;
  targetEntityId: string;
  buildingId: string;
  priority: number;
  requiredSkills: Record<string, number>;
  requiredToolTags: string[];
  inputReservations: string[];
  outputContainerId: string;
  assignedWorkerIds: string[];
  navigationTargetId: string;
  state: JobState;
  blockedReason?: string;
  deadlineTick?: number;
  createdTick: number;
  updatedTick: number;
  version: number;
}
```

États : `draft → queued → eligible → reserved → assigned → collecting → carrying → operating → output_ready → delivering → complete`. Issues possibles : `blocked`, `paused`, `cancelled`, `failed`, `expired`. Chaque transition possède une précondition et un événement.

## 4. Automatisation des PNJ

Les PNJ ont identité persistante, domicile, travail, horaires, besoins, compétences, personnalité, relations, équipement, conteneurs, tâche courante et destination. Le planificateur évalue des tâches valides par compétence, priorité, distance, fatigue, horaire, outil, capacité, urgence, promesse et adéquation au poste.

Approche recommandée :
- Utility scoring pour choisir une intention parmi des jobs existants ;
- state machine/StateTree pour exécuter une tâche déterminée et récupérer d'un blocage ;
- HTN/decomposition légère pour détailler les tâches complexes (ramasser → porter → déposer) ;
- A*/graphe routier aujourd'hui, navmesh candidat ensuite ;
- aucun PNJ n'invente une ressource ou ne crée un outil manquant.

Éviter le changement permanent de tâche : engagement minimal, hysteresis, coût d'abandon, priorité claire. Un worker assigné peut choisir un autre job seulement selon une règle définie (besoin urgent, blocage durable, priorité supérieure).

## 5. Collecte et transport automatisés

1. Le job réserve une quantité dans un vrai conteneur.
2. Le worker vérifie qu'il a une capacité libre et qu'il possède l'outil requis.
3. Il navigue vers la façade/zone de chargement, pas le centre du bâtiment.
4. Il prélève l'ItemEntity/stack réservé et le place dans son sac, panier ou chariot.
5. Son cargo visible référence le même ID ; le stock source baisse en même temps que le contenu porté augmente.
6. Il suit une route et un ETA valides ; route bloquée = détour, attente ou échec avec raison, jamais téléportation silencieuse.
7. À l'arrivée, l'accès et la capacité destination sont validés.
8. Le cargo est transféré au conteneur destination et le reçu est émis.
9. Le job peut commencer sa phase d'opération.

Pour une cargaison lourde, un ou plusieurs porteurs, animaux de bât ou charrettes sont requis. Mass/volume et slots comptent. Les objets précieux, périssables ou dangereux peuvent avoir des restrictions de transport et de destination.

## 6. Chaîne d'atelier

### Prototype exécutable : `PhysicalWorkOrder`

Le noyau `src/simulation/physicalWorldCommands.ts` implémente maintenant le premier cycle fermé d'un ordre : `start-work-order → running → (cancel-work-order | complete-recipe)`. Au démarrage, les intrants et outils sont réservés, ainsi que la capacité exacte du buffer de sortie. L'échéance est calculée sur le tick de simulation et la quantité de lots ; le renderer ne contrôle pas la fin. Un transfert manuel ne peut pas voler les items verrouillés ni les emplacements de sortie déjà promis. L'annulation libère les réservations ; la complétion crée les sorties avec bilan matière/provenance et libère les capacités.

Ce prototype n'est pas encore lié au planner NPC, aux vrais JobOrder des bâtiments ni à la sauvegarde. Les étapes de collecte, portage, transport et livraison décrites ci-dessous restent les contrats cibles de l'automatisation globale.

1. L'ordre est créé par un acteur : joueur, demande de marché, stock minimum ou plan de village.
2. L'atelier vérifie recette/version, commande, personnel, machine et accès.
3. Les intrants sont réservés par lot et emplacement.
4. Les travailleurs déplacent les intrants vers le buffer d'entrée.
5. L'outil et la machine sont vérifiés ; la transformation démarre.
6. Les intrants sont consommés exactement au moment de démarrage défini par le contrat ; interruption et remboursement suivent une règle documentée.
7. Le travail progresse selon durée, compétence, machine, énergie et incidents.
8. La fin génère produits, coproduits, sous-produits, pertes et résidus dans un bilan traçable.
9. Le buffer de sortie contient réellement les lots ; le produit n'est pas instantanément téléporté au marché.
10. Un job de transport évacue le buffer vers les stockages/marchés/destinations.

## 7. Agriculture et élevage

Chaque parcelle a sol, hydrologie, rotation, semis, stade de croissance, saison, météo, santé et production attendue. La semence est retirée d'un conteneur et placée dans le slot/état de parcelle. La plante créée est une entité de monde. L'eau/amendement utilise des stocks réels. Les outils sont requis. La récolte transforme les plants en lots dans un panier ou sur le sol, puis lance la collecte.

Animaux (futur) : identité, besoins, enclos, alimentation, santé, reproduction, production, fumier et interactions. Les sous-produits rejoignent le réseau matière ; aucun lait/œuf/laine magique.

## 8. Automatisation du marché

- Les étals ont propriétaire, caisse, prix/qualité, vitrine et arrière-stock.
- Un vendeur a une routine ; les clients sont des ménages/demande réelle.
- Le réapprovisionnement est une commande de collecte/livraison qui respecte la capacité et les heures.
- Achat : vérification fonds/stock/propriété, débit/credit équilibré, transfert du même item ou lot du vendeur à l'acheteur, reçu.
- Une commande/contrat externe spécifie qualité, quantité, prix, échéance, destination et inspection.
- La réservation réduit le stock disponible ; elle ne le supprime pas.
- L'expédition change l'état vers transit et change la localisation/propriété selon l'incoterm/règle interne.
- Livraison, inspection, règlement et litige sont des étapes distinctes.

## 9. Automatisation du village

Le planificateur peut proposer : réapprovisionnement des repas, matériaux de construction, outils de travail, maintenance, compost, chauffage, soins, vêtements et commandes de marché. Les commandes de stock minimum sont configurables et désactivables. Les priorités de village, bâtiment et travailleur se résolvent par une règle documentée. Le joueur peut donner des instructions globales sans attribuer chaque unité.

Les ménages consomment des repas préparés avec les aliments réellement livrés à leur lieu ; la population et les stocks ne doivent pas être mélangés avec une autre simulation agrégée.

## 10. Agriculture/industrie/commerce du chanvre

Une même matière suit les étapes de la graine à la parcelle, récolte, séchage, décorticage, fibre, fil, toile, vêtement, papier, matériaux, aliments/graines, coproduits et résidus. Chaque conversion conserve masses/quantités/unités et généalogie de lot. Les sous-produits ont leurs propres usages (compost, panneaux, litière, matériaux) et coûts logistiques. La filière CBD est un domaine éducatif, juridictionnel et traçable, sans recettes opérationnelles de fabrication ou dosage.

## 11. Simulation à distance

Un village lointain n'a pas besoin de 40 personnages animés sur chaque frame. Il conserve : identifiants des tâches, stocks, lots, résidents, compétences, horaires, cargaisons, échéances, comptes et événements. Les mouvements intermédiaires peuvent être calculés comme un trajet logique avec ETA ; à l'approche du joueur, on matérialise les acteurs et objets concernés sans changer le résultat.

## 12. Pannes et récupération

Les conditions de blocage comprennent : manque d'intrants, manque d'outil, outil cassé, absent, malade/fatigué, poste occupé, porte fermée, route bloquée, stockage saturé, machine en panne, énergie absente, conformité/destination interdite, contractuel insolvable.

La récupération doit préciser : cause, propriétaire du problème, conséquence, action possible, délai et réservation à libérer/conserver. Une interruption au milieu d'un travail ne fait pas disparaître le cargo ni l'outil.

## 13. Critères d'acceptation

- Une matière ne change de conteneur qu'avec un transfert validé.
- Un travailleur porte une charge correspondant aux IDs qu'il possède.
- Un bâtiment ne travaille que si ses contraintes sont réunies.
- Une récolte, transformation, consommation, vente et livraison laisse un bilan vérifiable.
- Les tâches survivent à sauvegarde/reprise et changement de LOD.
- Deux workers ne réservent pas le même outil ou la même quantité.
- Un route block ou un coffre plein produit un état de blocage clair.
- La même seed/commande produit le même résultat en simulation headless.


## Première automatisation de station raccordée au runtime — Basse-Rive v1

`advanceWorldHour()` appelle maintenant `advancePhysicalWorldWithAutomation()`. Le contrôleur persistant `automation:<workstationId>` permet à une machine enregistrée d'achever un work order à son échéance sans présence du joueur. Il utilise `complete-recipe`, donc les réservations, outils, buffers, reçus et événements ne sont pas dupliqués dans un scheduler parallèle. Basse-Rive est l'unique station autorisée pour cette première tranche. Ce mécanisme n'est pas l'autonomie PNJ : les tâches worker collect/haul/operate/deliver doivent encore être raccordées au même work order.


## État runtime ajouté — demande de matière des stations (preview.15)

Le premier pont entre demande de bâtiment et dispatcher existe désormais : une `PhysicalWorkstation` peut déclarer une policy `autoSupply`. Le planificateur lit la recette et son buffer, retranche les quantités qui sont déjà en route vers cette destination, puis émet des demandes ciblées vers des ItemEntity au sol ou rangés dans des coffres/étagères/stockages configurés. Le dispatcher affecte le worker, réserve source + destination et exécute le transfert physique. Après dépôt, le contrôleur peut auto-démarrer le work order dès que les intrants et outils sont réels.

La policy peut être activée par une quête ; le tick du store passe les IDs des quêtes actives. L'établi de Basse-Rive utilise actuellement cette policy pour la ferraille uniquement. La capsule reste une action joueur. Le test `check:physical-workstation-supply` suit le lot depuis un coffre jusqu'au buffer, puis vérifie l'auto-start et la production.

Cette implémentation est une verticale, pas une automatisation globale : les autres ateliers, cultures, postes, marchés, ménages et tournées de transport ne sont pas encore migrés, et le contexte spatial reste local à Basse-Rive.


## Alternatives de recettes sur un même atelier — preview.21

`PhysicalWorkstation.autoSupply.recipeIds` permet de définir une liste ordonnée et non vide de recettes alternatives partageant les mêmes buffers physiques. `recipeId` reste l'alternative primaire pour compatibilité avec les stations existantes. Le planner demande les intrants manquants de chacune des recettes, en évitant les doubles réservations d'un même `ItemEntity`; `startAutomaticWorkOrders` ne lance qu'une recette à la fois, la première dont les intrants, outils et sorties sont réellement disponibles. Utilisé par le composteur organique de Basse-Rive pour les déchets de cuisine, aliments périmés et coproduits chanvre. Les tests `check:physical-organic-compost` vérifient l'arbitrage avec le moulin à coques et la conservation des lots excédentaires.
