---
name: gameplay-ui-and-progression
description: "Guide l’évolution des quêtes, dialogues, interactions, inventaire, artisanat joueur, réputation, progression, HUD et audio. À activer pour une nouvelle boucle RPG, une interface ou une commande accessible au joueur."
metadata:
  project: ganja-dynasty
  skill_version: "1.0"
---

# Gameplay UI and Progression

## Quand activer ce skill

Toute modification de quête, dialogue, interaction joueur, inventaire, recette de craft manuelle, réputation/faction, progression, HUD, menu ou audio.

## Modules à inspecter

- `../../src/core/store.ts` : commandes et état joueur.
- `../../src/data/quests.ts`, `../../src/data/dialogues.ts` : contenus.
- `../../src/systems/inventory/inventory.ts` : piles, quantités et limites.
- `../../src/systems/inventory/workshopCrafting.ts` : artisanat joueur et reçus.
- `../../src/simulation/social.ts` : liens et choix de dialogue.
- `../../src/ui/HUD.tsx`, `Dialogue.tsx`, `styles.css` : interface.
- `../../src/systems/save/saveGame.ts` : persistance du progrès.

## Règles de gameplay

1. Une récompense ou un objet ne peut être accordé qu'une fois pour le même événement/commande.
2. Une fabrication vérifie les intrants et la capacité de sortie avant de modifier l'inventaire.
3. Les choix narratifs modifient des flags/relations/réputation explicites, pas un effet visuel isolé.
4. Les quêtes persistent via des identifiants stables et des états définis.
5. Une UI explique les causes de refus (manque d'objet, inventaire plein, prérequis absent).
6. Le HUD expose les informations utiles sans recopier une seconde source de vérité.
7. L'interface ne contourne pas les commandes métier du store.

## Procédure

1. Identifier la commande existante qui porte l'effet.
2. Séparer contenu narratif, état persistant, mutation métier et présentation.
3. Ajouter tests de préconditions, succès, refus, doublon et sauvegarde/reprise.
4. Mettre à jour le HUD/Dialogue sans y déplacer les règles métier.
5. Vérifier le rendu navigateur pour les changements UI.

## Vérifications utiles

- `npm test -- src/tests/inventory.test.ts src/tests/progression.test.ts src/tests/trade.test.ts` (Vitest requis)
- `node tools/verify-project-regressions.mjs`
- `npm run build` (dépendances requises)

## Références

- [Quêtes et réputation](../../docs/archive/legacy-skills/05-quests-reputation.md)
- [Inventaire et artisanat](../../docs/archive/legacy-skills/06-inventory-crafting.md)
- [Combat non létal](../../docs/archive/legacy-skills/07-combat-nonlethal.md)
- [UI et HUD](../../docs/archive/legacy-skills/08-ui-hud.md)
- [Audio](../../docs/archive/legacy-skills/10-audio.md)
- [Sauvegarde](../../docs/archive/legacy-skills/09-save-load.md)

## UI comme projection du backend

L'inventaire, les coffres, tableaux de travail, étals et équipements affichent des conteneurs/entités autoritaires. Les boutons émettent des commandes ; ils ne changent pas directement quantité, propriété ou progression. Présenter l'origine, la condition, le poids, la capacité et la raison d'un refus lorsque cela aide la décision. Lire [authoritative-gameplay-backend](../authoritative-gameplay-backend/SKILL.md) et [physical-world-items-and-interactions](../physical-world-items-and-interactions/SKILL.md).

## Matrice universelle des items et automatisations

Consulter obligatoirement [`world-item-automation-matrix.md`](../../docs/architecture/world-item-automation-matrix.md) et appliquer le contrat backend et items physiques pour tout flux qui traverse ce domaine. L’inventaire, la hotbar, les recettes et les tableaux sont des projections des conteneurs/états ; la UI demande une commande et affiche le reçu ou la cause du refus.
