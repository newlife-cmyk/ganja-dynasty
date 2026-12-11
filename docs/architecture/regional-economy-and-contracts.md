# Architecture — Économie régionale, marchés et contrats

**Référence historique :** scénario économique v0.10.61.0 · **Code courant :** v0.12.3-preview.11 · **Statut :** systèmes de marché, ledger et export présents; contractualisation complète et économie régionale étendue en cible.

## 1. Objectifs et invariants

Le marché doit être la conséquence d'une économie simulée, pas un tableau de prix indépendant. Tout achat, vente, transfert, salaire, remboursement, réassort ou livraison doit produire une écriture cohérente dans les comptes et les stocks.

Invariants absolus :

1. La monnaie est conservée dans chaque transaction : débit = crédit, hors frais/taxes explicitement versés à un compte identifié.
2. Une quantité vendue est retirée du stock détenu par le vendeur avant d'être ajoutée à celui de l'acheteur.
3. Une livraison n'est pas une vente : la propriété et le lieu de stockage sont explicités séparément.
4. Une réservation diminue le disponible, pas la quantité physique totale.
5. Une commande n'est ni une livraison, ni une recette, ni un stock.
6. Les prix ne créent pas la richesse; ils décrivent l'échange entre agents solvables.
7. Un événement économique doit pouvoir être expliqué par son état, ses causes et ses écritures.

## 2. Socle observé

- Économie villageoise dans `src/simulation/economy.ts` et `villages.ts`.
- Registre de matière par emplacements, réservations et reçus dans `materialLedger.ts`.
- Pont batch atelier/ledger dans `workshopLedgerBridge.ts`.
- Marchés, besoins, achats ménagers et réassort via les modules de simulation dédiés.
- Export régional physique ciblé dans `regionalExports.ts`; l'état audité porte notamment sur la toile de Basse-Rive.
- Réseaux routiers et déplacements de résidents/caravanes distincts du moteur économique.

Limites : le ledger actuel suit majoritairement des quantités agrégées par matériau et emplacement. Les contrats à échéance, pénalités, qualité minimale, indexation tarifaire et grands flux multivillages sont des extensions, pas des capacités à supposer acquises.

## 3. Modèle de contrat cible

Un contrat commercial doit être une entité persistante dotée d'un identifiant stable :

- parties : acheteur, vendeur, éventuel transporteur et garant;
- lignes : type de ressource, quantité totale, unité, tolérance de quantité, qualité minimale;
- prix : fixe ou indexé, monnaie, échéancier et frais identifiés;
- calendrier : création, échéance, fenêtre de livraison, durée, renouvellement;
- logistique : origine, destination, mode, capacité et coût;
- garantie : acompte éventuel, dépôt, limite d'exposition;
- statut : brouillon, proposé, signé, approvisionnement, expédié, livré partiel, livré, en litige, annulé, terminé;
- historique immuable des changements et événements.

Les avenants créent une nouvelle version du contrat. Ne pas écraser rétroactivement une livraison ou un prix exécuté.

## 4. Exécution d'une livraison

Pipeline cible :

1. Vérifier la validité temporelle et juridique du contrat.
2. Vérifier que le stock disponible appartient au vendeur et n'est pas déjà réservé.
3. Réserver les quantités; enregistrer les lots si le modèle lot-level est actif.
4. Affecter une capacité de transport disponible.
5. Débiter le stock du lieu d'origine à l'expédition et créer un chargement en transit, ou utiliser explicitement un état de réservation en transit; une même unité ne peut jamais exister deux fois.
6. À l'arrivée, vérifier quantité, qualité, scellés et destination.
7. Accepter, accepter partiellement, mettre en quarantaine ou rejeter la livraison.
8. Créditer le lieu de destination uniquement avec les quantités acceptées.
9. Régler paiement, taxe, pénalité et frais sur des comptes explicites.
10. Produire un reçu reliant contrat, transport, stocks et lots.

Une livraison perdue ou endommagée doit avoir un événement documenté et un responsable économique. Les pertes ne disparaissent pas silencieusement.

## 5. Prix déterministes et auditables

Le prix de référence d'une ressource peut intégrer : offre disponible, demande non satisfaite, coûts réellement payés, qualité, saison, concurrence, distance, énergie, taxes, contrats déjà signés et risque de rupture.

Le calcul doit rester déterministe à état et graine identiques. Toute variabilité pseudo-aléatoire doit utiliser un générateur seedé, isolé et versionné; les décisions importantes doivent conserver leurs facteurs explicatifs. Les prix contractuels déjà exécutés ne changent pas lorsqu'un indice de marché varie.

Ne pas employer un coefficient universel pour tous les produits. Une denrée périssable, une fibre stockable, un vêtement d'occasion et un lot analytique doivent avoir des modèles de conservation et de demande distincts.

## 6. Spécialisation des villages

La spécialisation doit émerger des ressources, métiers, capacités, routes, coûts et débouchés. Ne pas attribuer une usine à un village par simple effet de décor si les matières et le personnel n'y arrivent pas.

Le monde actuel contient Val-Morne, Basse-Rive et Hautes-Tiges. L'audit économique J365 v0.10.61.0 montre 23 ventes / 74 jetons à Val-Morne, 28 / 79 à Basse-Rive, mais seulement 1 / 4 à Hautes-Tiges. C'est un problème d'équilibrage à investiguer, pas une justification pour injecter du stock ou de la monnaie.

Un village industriel dépendant d'un autre doit afficher ses besoins d'approvisionnement, délais, capacités de transport et risques de blocage. L'interdépendance est visible sur la carte logistique et dans les rapports d'entreprise.

## 7. Faillite, investissement et gouvernance

Une entreprise ne peut faire faillite qu'après application explicite des salaires, dettes, créances, actifs, stocks, contrats et coûts de fermeture. Une faillite ne doit pas supprimer arbitrairement des passifs ou des stocks : prévoir une procédure de liquidation et une destination des actifs.

Les investissements débitent le compte du financeur et créditent un compte de projet/fournisseur. Les subventions sont des transferts depuis un compte public explicite avec budget borné, jamais une injection cachée.

## 8. Tests obligatoires

- Conservation monétaire sur achat, taxe, frais, acompte, remboursement et défaut.
- Conservation de matière sur expédition, perte documentée, réception partielle et retour.
- Idempotence d'une livraison rejouée.
- Double réservation impossible.
- Contrat expiré ou annulé non exécutable.
- Déterminisme des prix à état identique.
- Sauvegarde/reprise de contrats et transports en cours.
- Scénarios de surproduction, rupture, retard, concurrence et insolvabilité.

Voir [`../quality/acceptance-matrix.md`](../quality/acceptance-matrix.md).
