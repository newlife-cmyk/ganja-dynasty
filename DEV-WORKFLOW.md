# Index du workflow de développement

La procédure canonique est maintenant [`AGENTS.md`](AGENTS.md) + [`ai/production-control/SESSION_PROTOCOL.md`](ai/production-control/SESSION_PROTOCOL.md). Ce fichier est conservé comme lien de compatibilité pour les anciens handoffs.

## Workflow

1. Découvrir l'environnement et les permissions réellement disponibles.
2. Lire AGENTS, MEMORY, NEXT_TASK et vérifier Git/HEAD/delta.
3. Résoudre le profil exact depuis `skills/TASK_ROUTING.json` et charger les Skills réellement concernés.
4. Définir une tranche finie, testable et réversible.
5. Reproduire le comportement, implémenter, tester et valider dans le vrai runtime selon le besoin.
6. Relire le diff, les liens, les secrets, les artefacts et l'état Git.
7. Mettre à jour CHECKS, MEMORY, NEXT_TASK et le reçu Skills ; commit atomique.

Les protocoles complets de capacité, mémoire, orchestration, sécurité et fermeture sont centralisés dans `ai/production-control/`. Aucun travail n'est promis en arrière-plan.
