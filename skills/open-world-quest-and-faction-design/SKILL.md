---
name: open-world-quest-and-faction-design
description: "Conçoit les régions, les lieux, les quêtes systémiques, les factions, les relations et les événements qui relient exploration, village et économie dans Ganja Dynasty."
---

# Open-world, quêtes et factions

## Préparation

Lire `../../docs/game-design/WORLD_AND_FACTIONS.md`, `GAMEPLAY_LOOP_AND_PROGRESSION.md`, `SYSTEM_CATALOG_AND_CONTRACTS.md` et l'état des zones/quests dans le code. Vérifier les identifiants persistés et les systèmes de dialogue existants avant d'ajouter un modèle.

## Contrat d'une région

Chaque région a biome, climat, ressources, population, spécialités, histoire, factions, routes, lieux, danger, règles territoriales et économie. Tout lieu doit servir exploration, récit, ressources, production, commerce ou navigation. Les distances et coûts logistiques doivent avoir un impact mesurable.

## Contrat de quête

Les objectifs sont des conditions typées sur des entités/événements réels, pas des compteurs décoratifs. Versionner le graphe, gérer prérequis, branches, échec, récupération, récompenses, conséquences, journal et reprise de sauvegarde. Les dialogues ne sont pas l'autorité d'un objectif.

## Factions et mémoire

Relations par acteur, confiance, réputation, dette, promesse et événements historiques. Les factions ont des intérêts partiels qui peuvent se contredire sans être caricaturaux. Les choix du joueur doivent être réversibles quand c'est narrativement possible, mais avoir des coûts visibles.

## Événements

Les événements mondiaux modifient simulation, routes, prix, besoins et quêtes. Les systèmes distants sont agrégés mais déterministes et persistés.

## Validation

Tester chaîne de quête complète, objectifs invalides, échec, choix alternatifs, sauvegarde à chaque étape, changements de région, dialogue sans état et conséquences économiques. Ne jamais copier textes, lieux ou structures de quête de jeux référents.
