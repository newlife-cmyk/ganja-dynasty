---
name: rpg-combat-and-character-progression
description: "À utiliser pour les statistiques de personnage, compétences, progression, combat, capacités et IA tactique RPG."
metadata:
  project: ganja-dynasty
  merged_sources: "combat, stats_et_progression"
---

# Combat RPG et progression du personnage

## Principe
Les attributs, compétences, effets, coûts et résultats de combat appartiennent à la simulation. La caméra, les animations et les effets visuels ne font que présenter les résultats validés.

## Procédure obligatoire
1. Définir attributs, dérivations, sources d'expérience, caps, paliers et conditions de déblocage.
2. Définir chaque capacité par un schéma data-driven : préconditions, coût, portée, cible, cooldown, effets, interruption et journalisation.
3. Séparer calcul de hit/dégâts, état de santé, armure, résistance, statut et feedback visuel.
4. Gérer l'IA tactique comme une décision déterministe avec priorités, télémétrie et garde-fous anti-boucle.
5. Tester les bornes, les cas simultanés, les interruptions, le replay, la sauvegarde et les versions de contenu.
6. Vérifier l'accessibilité et la lisibilité des informations de combat sans coupler l'UI aux mutations métier.

## Invariants
- Aucune animation ou commande d'interface ne crédite XP, dégât, ressource ou loot sans transaction métier.
- Les modificateurs sont composés dans un ordre documenté et les résultats restent reproductibles.
- La mort, l'inconscience, le respawn et les drops ont un propriétaire de données et des règles de persistance explicites.

## Tests requis
Calculs déterministes, double commande, interruption, simultanéité, changement d'équipement, sauvegarde, IA bloquée et cas de niveau minimal/maximal.

## Fusion du pack
Ce skill fusionne les compétences `combat` et `stats_et_progression`. Les contrôles caméra/locomotion restent couverts par `bud-character-art`, `npc-ai-and-navigation` et `world-rendering-and-performance`. Sources originales sous `../../references/skills-rpg-ganja-cbd/`.


## Progression RPG et dynastie — fusion du pack GPT

Définir la boucle et le rythme de progression avant d'ajouter statistiques ou monnaies. Les définitions qui seront équilibrées (items, recettes, compétences, états de quête, bâtiments déblocables, récompenses) doivent être data-driven et utiliser des IDs stables.

Séparer attributs de base, valeurs dérivées, modificateurs temporaires, effets d'équipement et statuts. Chaque quête/déblocage précise prérequis, récompense, répétabilité, échec et conditions de reprise. Relier la progression aux infrastructures, ressources, compétences et relations accessibles dans le village. Éviter les monnaies redondantes et les soft-locks causés par une ressource ou un accès absent. L'UI dérive ses états des données de gameplay autoritaires.
