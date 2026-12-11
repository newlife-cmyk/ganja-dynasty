---
name: science-regulation-biotech
description: "À utiliser pour les systèmes scientifiques de Ganja Dynasty : analyses de lots, certificats, cannabinoïdes, CBD/THC, licences territoriales, recherche pharmaceutique abstraite, bioproduction et biotechnologies."
---

# Science, réglementation et biotechnologies

## Avant toute modification

- Lire `../../docs/architecture/regulatory-science-and-biotech.md` et `../../docs/research/HEMP_RESEARCH_REFERENCES.md`.
- Vérifier la règle actuelle sur le site institutionnel de la juridiction concernée; noter date, catégorie et source.
- Séparer les données scientifiques établies, hypothèses, résultats de recherche et choix de game design.

## Qualité et traçabilité

Chaque analyse cible référence un lot et un échantillon, laboratoire, méthode, date, unité, résultat, incertitude, statut et version de méthode. Un certificat de jeu n'est pas une autorisation réglementaire. Quarantaine, échec, résultat complémentaire, déclassement, libération et rappel sont des états explicites.

## Règles cannabinoïdes

- Distinguer CBD, THC, cannabinoïdes mineurs, formes acides, terpènes et flavonoïdes.
- Ne jamais attribuer d'effet médical non démontré.
- Les résultats de jeu sont clairement signalés comme simulés.
- CBD ne signifie pas automatiquement légal; les règles dépendent du pays, du produit et de l'activité.
- Le marché réglementé et le marché clandestin ont des inventaires et conséquences distincts.

## Biotechnologie

Les procédés sont représentés par des étapes économiques/scientifiques abstraites : intrants, équipe, capacité, délai, coûts, risques, qualité, validation et débouchés. Ne pas introduire de protocoles réels, recettes chimiques, paramètres d'extraction ou modes opératoires de fabrication de substances contrôlées.

## Validation

Tester les licences par territoire et période, les changements de règles, les lots non conformes, les analyses révoquées et les sauvegardes. Une hypothèse de gameplay ne doit pas être présentée comme une donnée scientifique ou une preuve clinique.

## Produits réglementés comme lots physiques

Un échantillon, matière d'analyse, produit botanique ou lot CBD simulé conserve ID, origine, qualité, statut d'inspection, propriété, emplacement et destinations autorisées. Les tests de conformité consomment/prélèvent des échantillons réels et émettent des certificats liés au lot. Ne jamais fabriquer une autorisation, un résultat ou un produit fini par simple bouton UI. Lire [physical-world-items-and-interactions](../physical-world-items-and-interactions/SKILL.md) et la politique pédagogique/réglementaire.

## Matrice universelle des items et automatisations

Consulter obligatoirement [`world-item-automation-matrix.md`](../../docs/architecture/world-item-automation-matrix.md) et appliquer le contrat backend et items physiques pour tout flux qui traverse ce domaine. Lots, origine connue/inconnue, chaîne de possession, analyses, conformité, stockage et destination restent liés ; ne pas produire de résultat analytique sans échantillon et procédure simulée.
