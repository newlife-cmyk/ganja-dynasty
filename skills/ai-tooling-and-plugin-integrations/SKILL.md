---
name: ai-tooling-and-plugin-integrations
description: "Évalue et intègre des plugins ou outils externes pour agents IA en respectant les permissions minimales, licences, secrets, auditabilité et indépendance du jeu."
---

# Outils et plugins d'agents IA

## Avant installation

Lire `../../ai/plugins/PLUGIN_REGISTRY.md` et `PLUGIN_AUTHORING.md`. Confirmer que l'intégration est disponible dans l'environnement. Rechercher la documentation officielle, licence, maintenance, permissions, quotas, coûts et dépendances. Aucun plugin proposé ne doit être décrit comme connecté tant que le test d'accès ne le confirme.

## Séparer trois catégories

1. Outils de développement de l'agent : Git, recherche, navigateur, CI, DCC et gestion de tickets.
2. Services de génération hors runtime : variantes de texte/image/son/asset, avec revue et provenance.
3. Plugins runtime du jeu : modules fonctionnels locaux qui respectent les interfaces du moteur.

Ne pas mélanger ces catégories. Les systèmes essentiels du jeu restent testables hors ligne et n'ont pas besoin de service IA.

## Permissions et secrets

Least privilege, entrées strictes, sorties non fiables, secrets hors Git, confirmation des actions destructives, logs expurgés et révocation possible.

## Livraison

Manifeste, tests d'échec, fallback, désactivation, licence et ADR si le plugin ajoute une dépendance runtime.
