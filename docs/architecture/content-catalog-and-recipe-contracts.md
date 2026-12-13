# Contrats du catalogue de contenu — items, recettes, bâtiments, jobs et interactions

**Statut :** schéma de conception cible. Les catalogues et actions actuels ne respectent pas encore tous ces champs.
**Référence :** `physical-items-and-interactions.md`, `world-item-automation-matrix.md`, ADR 0006.

## 1. Catalogue ≠ stock ≠ objet monde

Trois niveaux ne doivent jamais être confondus :

- **Definition** : décrit un type, ses règles et ses utilisations possibles. Elle n'ajoute rien à l'économie.
- **Instance / stack / lot** : matérialise une quantité réelle créée par une source autorisée. Elle possède un ID, une quantité, un état, une origine et un emplacement.
- **Projection** : icône HUD, carte d'inventaire, modèle GLB, compteur marché ou totaux villageois calculés depuis les conteneurs. Une projection n'a aucune autorité.

Une recette qui référence `hemp_fiber` ne crée pas automatiquement de fibre. Elle doit réserver des lots autorisés déjà présents et produire les sorties dans des conteneurs valides.

## 2. Contrat ItemDefinition

Chaque définition activée doit déclarer ou résoudre :

```ts
interface ItemDefinitionContract {
  definitionId: string;
  schemaVersion: number;
  category: 'resource' | 'tool' | 'equipment' | 'food' | 'ingredient' | 'product' | 'quest' | 'component' | 'waste';
  unitId: string;
  stackPolicy: 'unique' | 'homogeneous-lot' | 'bulk';
  maxStack: number;
  massGramsPerUnit: number;
  volumeCm3PerUnit: number;
  tags: readonly string[];
  acceptedContainerTags: readonly string[];
  allowedInteractionIds: readonly string[];
  sourceDefinitionIds: readonly string[];
  useDefinitionIds: readonly string[];
  visualProfileId: string;
  collisionProfileId?: string;
  conditionProfileId?: string;
  durabilityProfileId?: string;
  decayProfileId?: string;
  storageProfileId: string;
  provenancePolicy: 'tracked' | 'legacy-unknown' | 'not-applicable';
}
```

### Règles de contenu

1. Une définition activée doit avoir au moins une source autorisée (récolte, extraction, recette, démarrage, loot, retour, commerce, sous-produit) et un ou plusieurs usages/sorties/débouchés. Les exceptions décoratives et pièces de quête sont marquées explicitement.
2. Une ressource présente comme stock dans un écran doit référencer des instances/stack/containers ; la définition catalogue seule ne compte jamais dans le total.
3. Un item destiné au monde possède un `visualProfileId`; s'il est ciblable/physique, il possède aussi un profil de sélection/collision ou une règle de proximité explicite.
4. Un objet interactif possède une liste d'affordances. Un item non interactif (décor/visuel) est marqué comme tel et ne doit pas être proposé comme ressource ramassable.
5. Outils/équipements uniques déclarent durabilité, compatibilités et slot si ces notions affectent le gameplay. Les stacks homogènes déclarent unité, provenance et règle de merge.
6. Chaque masse et volume utilise des unités explicites. Une valeur inconnue est `unknown`, jamais zéro inventé si ce zéro a un sens gameplay.
7. L'absence d'asset n'efface pas l'item : en développement, utiliser un proxy visuel identifiable lié au même ID et signaler l'asset manquant ; en release, le validateur bloque les références essentielles non résolues.

## 3. Contrat RecipeDefinition

Une recette versionnée déclare :

- recette, version et compatibilité de sauvegarde ;
- station/building tags et emplacement d'opération ;
- intrants par définition/lot accepté, quantité et unité ;
- outils, compétence, effectif, énergie/carburant et durée ;
- capacité d'entrée/sortie, ordre de réservation et moment de consommation ;
- produits, coproduits, sous-produits, déchets et pertes documentées ;
- profil de qualité (`outputQualityMode`), humidité de sortie éventuelle (`outputMoisturePercent`), provenance parentale propagée, conditions météo/saison éventuelles ;
- bilan matière avec mode, masse déclarée et raison obligatoire pour toute perte/gain (`massBalance.reason`) ; événement `RecipeCompleted` écrit entrée, sortie, delta et motif ;
- états d'incident, annulation et remboursement/restitution ;
- jobs nécessaires au prélèvement, transport, opération et évacuation.

**Règle transactionnelle :** toutes les entrées sont réservées avant départ. La consommation se fait au point de commit prévu. Un échec avant commit libère les réservations ; un échec après commit conserve les entrées consommées et laisse les sorties intermédiaires dans le buffer/checkpoint prévu. Une commande rejouée retourne le reçu antérieur.

Un bilan matière peut utiliser masse sèche/eau, compte unitaire ou autre base adaptée. Les pertes doivent être explicites. Ne pas créer de bilan de masse si les données physiques ne sont pas connues ; utiliser le bon niveau d'exactitude et marquer l'incertitude.

## 4. Contrat BuildingDefinition / BuildingInstance

### Définition statique

Déclare les fonctions, capacité, empreinte, niveaux, accès, portes, zones de travail, postes, profils d'emploi, compétences, buffers, stockages, ports logistiques, sockets de modules, colliders, obstacle navigation, outils, machines, énergie, maintenance, horaires et sécurité.

### Instance persistée

Déclare `buildingId`, `definitionId`, position/orientation, propriétaire, progression construction, état, condition, workers assignés, jobs, containers, modules installés, incidents, réservations, accès actuellement ouverts/fermés et tick de mise à jour.

Un bâtiment ne devient actif qu'après construction et validation d'accès. Un mesh posé sans instance fonctionnelle n'ouvre ni poste, ni recette, ni stockage, ni rendement. Un bâtiment inaccessible ne doit pas fonctionner en arrière-plan comme si les PNJ traversaient ses murs.

## 5. Contrat JobDefinition

Une définition de job identifie :

- trigger (demande, buffer, stock minimum, commande joueur, contrat, maintenance) ;
- type d'acteur/compétences/priorités ;
- source et destination sous forme d'IDs/ports ;
- `requiredToolTags`/tool IDs ;
- `sourceReserveByDefinitionId` facultatif : plancher de stock physique qui doit rester hors des demandes d'approvisionnement (par exemple semence propre à replanter) ;
- réservations/quantités et capacité de charge ;
- sous-jobs, checkpoints et états persistés ;
- navigation target, accès de façade et interaction point ;
- durée/horaires, énergie, animation et feedback audio ;
- réussite, timeout, blocages, reprise, annulation et libération des réservations.

Un job ne peut pas commencer si source, destination, accès, outil, capacité, poste ou worker requis ne sont pas éligibles. Une tâche interrompue garde son cargo et ses réservations selon une politique déclarée.

## 6. Contrat InteractionProfile

Chaque objet du monde expose des actions déclaratives : verbe, target tags, portée, visibilité, outil requis, durée, coût, préconditions, commande résultante, animation, son, clé UI et raisons de refus. Le résolveur de focus suggère l'action ; le CommandGateway est l'autorité qui la valide une seconde fois.

La même définition peut exposer plusieurs affordances selon son état : examiner, ouvrir, prendre, déplacer, alimenter, réparer, allumer, couper, vendre, installer. Une interaction réussie doit changer une donnée métier observable ; une simple animation n'est pas un succès.

## 7. Contrat Quest / Event Definition

Les objectifs d'une quête sont des abonnements filtrés à des DomainEvents confirmés, avec acteur, entité, lot, destination, qualité, nombre, fenêtre de temps ou choix de branche. Une quête ne compte pas un événement UI anticipé. La récompense est une commande idempotente et un reçu ; l'état de quête est persisté et résiste au replay d'événement.

## 8. Validation automatique des catalogues

Un vérificateur de contenu doit détecter :

- IDs dupliqués, unités manquantes et référence inconnue ;
- ItemDefinition activée sans source, usage ou règle d'exception ;
- Item du monde sans visual/collision/affordance lorsque requis ;
- outil de recette impossible à équiper ou incompatible ;
- recette sans sortie, sans input, sans station ou avec cycle non intentionnel ;
- conteneur insuffisant, filtre contradictoire ou sortie sans capacité ;
- bâtiment sans accès, buffer, poste ou port requis par sa fonction ;
- job sans cible navigable, source/destination, outil ou stratégie de blocage ;
- quête qui écoute un événement jamais émis ou qui récompense deux fois ;
- cycle de recettes inaccessible (source inexistante) ou ressource morte sans débouché ;
- conversion d'unités absente, perte inexpliquée ou provenance perdue sans statut `unknown`.

## 9. Test de cohérence d'une feature

Pour chaque nouvelle feature, fournir au minimum :

1. l'identité de la ressource et sa source réelle ;
2. son emplacement initial et son conteneur ;
3. qui peut interagir et sous quelles conditions ;
4. les commandes et transactions ;
5. les outils, bâtiments et travailleurs impliqués ;
6. la transformation et les bilans ;
7. la destination et le prochain usage ;
8. les feedbacks visibles et les événements de quête/relations ;
9. les cas de blocage/récupération ;
10. les tests sauvegarde/reprise, double commande et conservation.

Une fiche de catalogue sans cycle de vie n'est pas une fonctionnalité livrée.

## Exemple runtime : graines de chanvre

Voir [`physical-hemp-seed-industry.md`](physical-hemp-seed-industry.md). La chaîne démontre une recette multi-sorties, un bilan de séchage avec perte d'eau déclarée, l'héritage de la qualité et de la provenance, un plancher de réserve et des buffers d'atelier réutilisés comme sources de transport.
