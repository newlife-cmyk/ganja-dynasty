---
name: gameplay-fun-and-loop-design
description: "Conçoit et audite les boucles de jeu, le rythme, les choix, la progression, la délégation et le plaisir joueur de Ganja Dynasty sans transformer la simulation en corvée."
metadata:
  project: ganja-dynasty
  skill_version: "1.0"
---

# Gameplay fun, boucles et rétention saine

## Quand activer ce skill

Toute création ou refonte de mécanique joueur, boucle de survie, agriculture, exploration, quêtes, construction, artisanat, emploi PNJ, économie, industrie, commerce, progression ou tutoriel. À charger avec le skill technique du système concerné; ne charger que le nombre minimum de skills nécessaires.

## Documents de référence obligatoires

Lire avant de concevoir :

- `../../docs/game-design/MECHANICS_REDESIGN.md` — contrat de plaisir, rythmes et anti-patterns.
- `../../docs/game-design/REFERENCE_ANALYSIS.md` — leçons abstraites et pièges des jeux de référence.
- `../../docs/game-design/PILLARS.md` et `GAMEPLAY_LOOP_AND_PROGRESSION.md` — identité et progression.
- `../../docs/game-design/ACCEPTANCE_GATES.md` — portes d'acceptation.
- Le code, les tests, les sauvegardes et les données de la mécanique réellement touchée.

## Méthode de conception

Pour chaque mécanique, répondre par écrit à ces questions avant de coder :

1. **Fantaisie joueur :** quel rôle ou fantasme cette activité sert-elle pour BUD ?
2. **Verbe joueur :** quelle action claire le joueur exécute-t-il, et avec quel feedback sensoriel ?
3. **Choix :** quelles sont au moins deux options crédibles, avec des compromis compréhensibles ?
4. **Récompense :** qu'est-ce qui change visiblement dans le personnage, un lieu, une relation ou le monde ?
5. **Connexion :** comment cette activité alimente-t-elle une autre boucle sans la rendre obligatoire à chaque session ?
6. **Maîtrise :** quelle nouvelle capacité ou décision apparaît quand le joueur apprend ?
7. **Délégation :** comment le joueur automatise, assigne ou simplifie les répétitions déjà maîtrisées ?
8. **Récupération :** que se passe-t-il en cas d'erreur, de pénurie, d'échec ou d'interruption ?

Une mécanique qui ne propose ni choix, ni découverte, ni expression, ni récompense lisible doit être simplifiée, fusionnée ou supprimée.

## Règles anti-corvée

- Ne pas faire répéter une interaction obligatoire plus de trois fois sans variation, choix, raccourci ou automatisation.
- Ne pas multiplier les ressources et sous-étapes uniquement pour allonger une chaîne.
- Réserver les opérations détaillées aux joueurs qui les choisissent; proposer des politiques simples et une délégation fiable.
- Les besoins de survie ne doivent pas se vider de façon punitive pendant les menus, dialogues ou pauses de gestion.
- Aucun trajet ne doit être long et vide par défaut : découvertes, choix de route, rencontres, raccourcis ou transport délégué.
- Chaque blocage doit expliquer sa cause et proposer une réponse réaliste, sans faire apparaître gratuitement des objets, des PNJ ou de la monnaie.
- Les notifications doivent signaler une décision, un changement important ou une opportunité, pas chaque micro-événement.

## Boucles et cadence

Concevoir à plusieurs échelles : action de quelques secondes, petite aventure de quelques minutes, résolution communautaire de 20–40 minutes, progression de session et renaissance régionale. Une session peut poursuivre l'histoire de BUD, un objectif du village ou le réseau commercial; le joueur n'est pas obligé de faire les trois à la fois.

Cible de playtest : une découverte, décision, amélioration, relation ou récompense tangible toutes les 5–10 minutes. C'est une hypothèse à tester, pas un résultat garanti.

## Délégation et autonomie

L'automatisation est une récompense de maîtrise, pas une option opaque. Le joueur découvre une tâche, la réalise ou l'apprend, puis peut former/affecter un spécialiste, définir une politique de bâtiment et enfin superviser les exceptions. L'interface doit montrer quoi, où, pourquoi, avec quels intrants, qui est responsable et ce qui bloque.

## Quêtes et choix

Une quête importante présente plusieurs approches cohérentes (compétence, exploration, commerce, diplomatie, construction ou coopération), des prérequis visibles, un coût, une récompense et des conséquences. L'échec ouvre si possible une récupération ou une conséquence intéressante plutôt qu'un mur arbitraire. Les objectifs doivent être vérifiés par des événements/états métier persistés; un texte d'objectif seul ne prouve pas une mécanique.

## Prototypage et tests

1. Décrire le scénario joueur en 5–10 étapes et la durée visée.
2. Prototyper le plus petit parcours complet, avec feedback visuel/sonore/UI.
3. Tester succès, échec, détour, répétition, délégation, sauvegarde/reprise et difficulté basse.
4. Faire jouer sans explication développeur; observer les incompréhensions et les abandons.
5. Mesurer temps jusqu'au premier succès, répétitions obligatoires, actions bloquées sans explication, fréquence des choix, usage de la délégation et moments mémorables.
6. Simplifier avant d'ajouter davantage de contenu si la boucle n'est pas agréable.

## Critère de sortie

Une mécanique est prête à être intégrée seulement si elle est compréhensible sans tableur obligatoire, propose un choix ou une expression, rend son résultat visible, se connecte à une autre boucle sans créer de grind, et conserve des états vérifiables et persistés.

## Règle de physicalité du gameplay

Toute récompense, récolte, recette, outil, objet de quête ou butin doit rejoindre un vrai conteneur ou un transform de monde, avec ID et feedback. Une quête ne crédite pas de nombres magiques. Décrire le cycle ramasser/porter/utiliser/ranger/vendre et le plaisir de chaque étape sans transformer le système en corvée. Lire [physical-world-items-and-interactions](../physical-world-items-and-interactions/SKILL.md) et [authoritative-gameplay-backend](../authoritative-gameplay-backend/SKILL.md).

## Matrice universelle des items et automatisations

Consulter obligatoirement [`world-item-automation-matrix.md`](../../docs/architecture/world-item-automation-matrix.md) et appliquer le contrat backend et items physiques pour tout flux qui traverse ce domaine. Chaque boucle doit relier action, objet réel, feedback, conséquence et récompense ; ne jamais remplacer l’action par un compteur abstrait ou une corvée répétée sans choix.
