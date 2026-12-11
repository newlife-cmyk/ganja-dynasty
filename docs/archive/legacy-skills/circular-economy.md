# Économie circulaire — cadre de conception

> **État observé dans le code courant v0.12.0 : partiel.** Le jeu possède des indicateurs environnementaux et quelques flux de compost/récupération, mais pas encore un bilan environnemental complet par lot et par cycle de vie.

## Indicateurs à faire évoluer

- Eau, énergie et matière sèche.
- Fertilité, matière organique, érosion et biodiversité.
- Déchets, pertes de procédé, émissions et transport.
- Durée de vie, réparation, réemploi et recyclage.

## Règles de simulation

1. Une ressource n'est valorisée que si une recette, une installation, une capacité et une demande existent.
2. Un coproduit possède un coût de collecte/tri/stockage et peut devenir un déchet si aucun débouché n'est rentable.
3. Le bilan dépend de la source d'énergie, de l'eau, du liant, de la distance, de la durée de vie et de la fin de vie.
4. Ne jamais attribuer automatiquement un bilan carbone négatif à tout produit de chanvre.
5. Un traitement, compostage ou recyclage transforme ou déplace de la matière; il ne la fait pas disparaître.

## Sources de vérité actuelles

- [`../docs/architecture/hemp-industrial-value-chain.md`](../docs/architecture/hemp-industrial-value-chain.md)
- [`../docs/architecture/material-lots-and-traceability.md`](../docs/architecture/material-lots-and-traceability.md)
- [`../docs/quality/acceptance-matrix.md`](../docs/quality/acceptance-matrix.md)
- [`../BACKLOG.md`](../BACKLOG.md)
