---
name: global-trade-network
description: "À utiliser pour créer l'économie multi-régions, les marchés, contrats, transports, ports, douanes fictives, finance et circulation physique de marchandises."
---

# Réseau de commerce global

## Préparation

Lire `../../docs/game-design/HEMP_VALUE_CHAIN_AND_GLOBAL_TRADE.md`, `../../docs/architecture/regional-economy-and-contracts.md`, `regional-exports.md`, `skills/simulation-economy` et `persistence-and-transactions`.

## Acteurs

Marchés, ménages, producteurs, ateliers, marchands, coopératives, transporteurs, assurances, autorités locales et destinations doivent avoir identité, trésorerie, stock, capacité, règles et historique.

## Contrat commercial

Un contrat spécifie produit, qualité, quantité, tolérance, prix, devise/unité, calendrier, destination, propriété, frais, garantie, inspection, pénalité et conditions de clôture. Les étapes de réservation, chargement, transit, inspection, livraison, règlement et litige sont explicites.

## Physique et finances

Toute cargaison a cargo id, propriétaire, source, destination, allocations, capacité, poids/volume, échéance et état. Le stock est débité à l'expédition et crédité à réception. Le journal monétaire est équilibré. Les péages, taxes et frais créditent des comptes bénéficiaires. L'ETA dépend du graphe, météo, pauses, capacité et incidents.

## Simulation mondiale

Les marchés ont offre, demande, élasticité, prix, saison, substituts, qualité et délais. L'agrégation distante conserve les bilans et résultats déterministes. Les chocs sont seedés et documentés.

## Tests

Contrat partiel, annulation, double exécution, route fermée, avarie, perte, réception partielle, change de prix, insolvabilité, retour, frais, sauvegarde en transit et audit longue durée. Aucun commerce magique ou monnaie créée.

## Identité physique du fret

Le cargo transporte les mêmes IDs de stacks/lots retirés de la source. Il a son propre conteneur, masse/volume, capacité, propriétaire, route, ETA et statut. La cargaison visible sur charrette doit référencer ces IDs ; l'expédition, livraison, inspection et règlement sont des transitions distinctes, transactionnelles et idempotentes. Lire [physical-world-items-and-interactions](../physical-world-items-and-interactions/SKILL.md) et [authoritative-gameplay-backend](../authoritative-gameplay-backend/SKILL.md).

## Matrice universelle des items et automatisations

Consulter obligatoirement [`world-item-automation-matrix.md`](../../docs/architecture/world-item-automation-matrix.md) et appliquer le contrat backend et items physiques pour tout flux qui traverse ce domaine. Réserver, charger, acheminer, inspecter, livrer et régler le même cargo/lot ID ; le marché ne crée ni marchandise ni argent par simple génération d’offre.
