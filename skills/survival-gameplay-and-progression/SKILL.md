---
name: survival-gameplay-and-progression
description: "Guide les systèmes de survie, besoins de Bud, équipement, compétences, exploration, rythme et progression du joueur sans surcharge punitive."
---

# Survival et progression du joueur

## Sources

Lire `../../docs/game-design/GAMEPLAY_LOOP_AND_PROGRESSION.md`, `PILLARS.md`, les entités Bud, l'inventaire, la sauvegarde et les tests existants.

## Besoins

Les besoins doivent former un rythme : faim, hydratation, fatigue, température, charge, équipement et dangers. Chaque état possède seuils, effets lisibles, prévention, récupération et paramètres de difficulté. Éviter les dégradations invisibles, la punition en boucle et le micromanagement sans choix intéressant.

## Outils et équipement

Objets avec durabilité, poids/encombrement, fonction, réparation et compatibilité. Un outil requis doit être expliqué avant qu'une tâche soit bloquée. L'inventaire et les dépôts sont des sources distinctes; un item déposé n'est plus dans la main de Bud.

## Progression

Les compétences récompensent des actions et ouvrent des choix concrets, pas uniquement des multiplicateurs passifs. Le joueur peut spécialiser Bud sans fermer toutes les autres activités. Débloquer contenu, capacités, relations et options de résolution.

## Équilibre

Ajuster avec métriques de temps, pénuries, interruptions, morts et abandons de tâche. Ajouter difficulté configurable, tutoriel progressif et options accessibilité. Toute modification se teste sur boucle courte et longue et après sauvegarde/chargement.

## Survie et équipement tangibles

Nourriture, eau, vêtements, outils, médicaments fictifs, abri et équipement proviennent de vrais items/containers. Les consommations changent quantité/condition et publient un événement. L'équipement est une instance liée à un slot ; poids, chaleur, protection, durabilité et qualité sont dérivés de cette instance. Les besoins restent fun et tolérants, pas une punition répétitive. Lire [physical-world-items-and-interactions](../physical-world-items-and-interactions/SKILL.md).

## Matrice universelle des items et automatisations

Consulter obligatoirement [`world-item-automation-matrix.md`](../../docs/architecture/world-item-automation-matrix.md) et appliquer le contrat backend et items physiques pour tout flux qui traverse ce domaine. Les besoins consomment des aliments/eau/médicaments fictifs réellement présents dans les conteneurs et accessibles ; aucune satiété, réparation ou bonus ne vient d’un item fantôme.
