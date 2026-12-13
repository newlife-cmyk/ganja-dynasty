---
name: nom_du_skill
description: phrase courte et actionnable
domain: economie | npc | monde_ouvert | rpg | univers | production
version: 0.1
last_checked: 2026-12-12
confidence: 0-5
license_notes: Documentation et sources listées séparément dans references.md ; respecter licences, attribution, marques et droits des assets.
---

# Nom du skill

## Objectif
Décrire les capacités concrètes que l’agent doit maîtriser et le résultat vérifiable attendu.

## Quand l’utiliser
Cas de déclenchement concrets, phase de production et systèmes concernés.

## Prérequis
Moteur, outils, données, compétences, interfaces, dépendances et contraintes déjà disponibles.

## Procédure
1. Inspecter l’architecture et les contrats existants avant de modifier le projet.
2. Définir données, états, invariants, événements, erreurs et responsabilités serveur/simulation.
3. Prototyper une tranche verticale minimale et instrumentée.
4. Implémenter avec données déterministes, migrations additives et interfaces testables.
5. Ajouter tests unitaires, intégration, sauvegarde/rechargement, contention, cas limites et profilage.
6. Documenter décisions, limites, compatibilité, licences et métriques.

## Checklist
- [ ] Contrats et invariants documentés.
- [ ] Données pilotées par data, versionnées et validées.
- [ ] Tests positifs, négatifs, sauvegarde/reprise et régression ajoutés.
- [ ] Performance mesurée sur une scène représentative.
- [ ] Aucun contenu propriétaire copié ; licences et attributions contrôlées.
- [ ] Limites et `TO_VERIFY` consignés.

## Pièges fréquents
Données dupliquées, simulation couplée au rendu, état non sauvegardé, boucles non déterministes, identifiants instables, absence de tests de contention, dépendances/licences implicites et optimisation sans profilage.

## Exemples minimaux
Décrire un petit scénario reproductible avec entrée, action, sortie attendue, assertion et erreur attendue.

## Références
Consulter `references.md` pour les URL, types, licences, dates de consultation, scores de confiance et usages autorisés.

## Alternatives
Présenter au moins une option technique réaliste et les compromis associés.

## À vérifier
`TO_VERIFY` : lister explicitement version, compatibilité, performances, licence ou hypothèse à confirmer avant production.
