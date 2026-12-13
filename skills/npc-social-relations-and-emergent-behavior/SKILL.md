---
name: npc-social-relations-and-emergent-behavior
description: "À utiliser pour les relations sociales des PNJ, réputation locale, confiance, comportements émergents, diagnostic et prévention des boucles d'IA."
metadata:
  project: ganja-dynasty
  merged_sources: "relations_sociales_et_reputation_npc, emergent_behavior_et_debug"
---

# Relations sociales PNJ et comportements émergents

## Principe
Les relations sociales sont des données de simulation contextualisées et persistantes. Elles ne remplacent ni les règles d'emploi, ni les contrats, ni les permissions physiques. Les comportements émergents doivent rester observables et récupérables.

## Procédure obligatoire
1. Définir les acteurs, groupes, dimensions relationnelles, événements et durées de mémoire.
2. Distinguer relation bilatérale, réputation auprès d'un groupe, opinion contextuelle et humeur temporaire.
3. Définir la provenance des changements : interaction, événement, contrat, travail partagé ou conflit.
4. Éviter les mises à jour quadratiques inutiles ; choisir des fréquences et niveaux de détail par proximité/intérêt.
5. Ajouter des diagnostics de décision : options candidates, scores, préconditions ratées, job courant et cause de blocage.
6. Ajouter des limites anti-oscillation, cooldowns, hystérésis et stratégies de récupération.
7. Tester la sauvegarde, le replay, les événements simultanés, l'absence d'acteur et les changements de groupe.

## Invariants
- Une réputation ne confère pas automatiquement un droit d'accès à un objet ou conteneur.
- Une relation dérivée ne doit pas devenir la deuxième source de vérité d'un contrat ou d'un emploi.
- Les décisions d'IA sont traçables et un job bloqué ne tourne pas indéfiniment sans diagnostic.

## Tests requis
Événement social rejoué, relations asymétriques, changement de faction/groupe, PNJ absent, save/load, décision oscillante, invalidation de job et diagnostics déterministes.

## Fusion du pack
Fusion de `relations_sociales_et_reputation_npc` et `emergent_behavior_et_debug`. Les jobs et besoins restent dans `npc-ai-and-navigation` et `recruitment-and-village-employment`. Sources originales sous `../../references/skills-rpg-ganja-cbd/`.
