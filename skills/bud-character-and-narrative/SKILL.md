---
name: bud-character-and-narrative
description: "Définit la personnalité, le dialogue, les expressions, les arcs et l'incarnation de Bud tout en préservant ses assets et son identité visuelle existants."
---

# Bud — personnage et narration

## Préserver l'existant

Auditer `src/entities`, les rigs, morph targets, vêtements, animations, expressions et skills `bud-character-art`. Le personnage canonique et ses assets priment sur toute invention documentaire.

## Identité narrative

Bud doit être identifiable par sa voix, son humour, ses valeurs et sa manière de réagir. L'écriture peut être drôle, tendre, curieuse et parfois insolente; elle respecte les habitants et évite le cliché sur le chanvre.

## Dialogues

Branches contextuelles fondées sur relations, compétences, réputation, quête, heure, lieu et événements. Les répliques générées ne modifient pas seules l'état métier. Les options révèlent des conséquences connues ou une incertitude compréhensible.

## Incarnation

Expressions, regard, posture et animation réagissent au contexte et aux émotions. La locomotion ne doit pas interrompre de manière erratique les gestes métier. Bud reste lisible sur petits écrans et à distance.

## Livraison

Tout nouvel arc a un résumé, des étapes, une carte de voix, des lignes localisées, un set d'animations requis et des tests de progression/sauvegarde. Assets et textes doivent être originaux.

## Interaction narrative avec le monde réel

Les choix de BUD peuvent inspecter, ramasser, utiliser, installer ou livrer des `entityId` existants. Une réplique ne doit jamais accorder directement un objet ; les récompenses passent par une transaction et un conteneur. Les conséquences de dialogue sont liées aux événements et relations persistés. Lire [physical-world-items-and-interactions](../physical-world-items-and-interactions/SKILL.md).

## Matrice universelle des items et automatisations

Consulter obligatoirement [`world-item-automation-matrix.md`](../../docs/architecture/world-item-automation-matrix.md) et appliquer le contrat backend et items physiques pour tout flux qui traverse ce domaine. Quêtes, dialogues et récompenses écoutent les événements métier confirmés ; toute récompense item/argent est une commande idempotente et un reçu.
