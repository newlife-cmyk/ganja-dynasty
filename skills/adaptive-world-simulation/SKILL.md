---
name: adaptive-world-simulation
description: "Conçoit les boucles RPG, village et région avec simulation à fidélité adaptative, autonomie des PNJ et assistance facultative sans tricher sur les ressources."
metadata:
  project: ganja-dynasty
  skill_version: "1.0"
---

# Adaptive World Simulation

## Quand activer ce skill

À utiliser pour les routines des habitants, l'économie hors caméra, les niveaux de simulation, l'automatisation, les rythmes de jeu, les tutoriels, les alertes, la difficulté ou les systèmes qui relient le joueur, le village et la région.

## Contrat de conception

1. **Proche du joueur** : conserver les agents importants individualisés, les horaires visibles, les interactions et les stocks réellement accessibles.
2. **Zone active** : agréger les tâches répétitives tout en conservant les identifiants de commandes, les trajets, les réservations et les résultats.
3. **Zone lointaine** : avancer par pas de temps déterministes, avec bilans de matière/monnaie et événements explicables; ne pas simuler des milliers d'acteurs à chaque frame.
4. Changer de niveau de fidélité ne doit ni créer ni supprimer matière, monnaie, emploi, livraison ou progression.
5. L'assistance recommande; elle ne modifie les priorités ou budgets qu'après une commande explicite ou une préférence persistante du joueur.
6. Chaque blocage expose une cause compréhensible et une solution possible : stock, capacité, personnel, route, horaire, énergie ou conformité.
7. Les besoins essentiels créent des objectifs et des tensions modérées, pas une spirale punitive irréversible.
8. Introduire les mécaniques progressivement; chaque tutoriel doit être utile, rejouable et désactivable.
9. Les animations reflètent l'état réel : pas de production visuelle si l'atelier est arrêté.
10. Les événements aléatoires doivent être reproductibles via une graine et leurs conséquences doivent être auditables.

## Procédure

1. Décrire la boucle joueur concernée et le résultat visible attendu.
2. Identifier l'autorité métier, les agents concernés et les transitions entre fidélités.
3. Définir les invariants de matière, monnaie, temps, capacité et sauvegarde.
4. Tester un même scénario en mode proche, actif et lointain; comparer les bilans finaux.
5. Tester pause, accélération, reprise, changement de région et sauvegarde/rechargement.
6. Vérifier que l'UI explique les causes sans exposer inutilement les détails experts.
7. Mesurer le coût CPU par niveau et le nombre d'agents réellement actifs.

## Tests d'acceptation

- Résultats économiques équivalents à graine et commandes identiques, quel que soit le niveau de fidélité.
- Aucun stock ou paiement fantôme lors d'un changement de niveau.
- Les commandes en cours survivent à pause, sauvegarde et reprise.
- Les personnages importants conservent identité, destination et relation.
- Les alertes sont actionnables, dédupliquées et non spammantes.
- L'assistance ne passe jamais une commande sans autorisation.

## Références du projet

- `../../docs/architecture/simulation-world-bridge.md`
- `../../docs/architecture/regional-economy-and-contracts.md`
- `../../NEXT_TASK.md` et `../../MEMORY.md`
- `../../src/simulation/`
- `../../src/core/store.ts`

## Contrat backend et objets réels

Tout changement de niveau de simulation doit préserver les `entityId`, conteneurs, lots, cargo, jobs et échéances. Les agents lointains peuvent être agrégés, jamais leurs ressources téléportées ou effacées. Valider Near → District → Region avec bilans identiques. Lire aussi [authoritative-gameplay-backend](../authoritative-gameplay-backend/SKILL.md) et [physical-world-items-and-interactions](../physical-world-items-and-interactions/SKILL.md).

## Matrice universelle des items et automatisations

Consulter obligatoirement [`world-item-automation-matrix.md`](../../docs/architecture/world-item-automation-matrix.md) et appliquer le contrat backend et items physiques pour tout flux qui traverse ce domaine. L’agrégation distante conserve identités, lots, cargo, horaires, réservations, échéances et résultats, même si les acteurs ne sont pas rendus.
