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
