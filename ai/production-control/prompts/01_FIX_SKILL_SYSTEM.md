# Audit et réparation du système Skills

Lis le resolver, le validateur, SOURCE_SKILL_FUSION, TASK_ROUTING, ACTIVE_TASK et tous les Skills liés à la tâche. Compare les liens avec les fichiers réels.

- Ne duplique pas les Skills métier.
- Distingue Skills canoniques de skills méta de l'hôte.
- Vérifie frontmatter, noms/dossiers, liens, profils et modules fusionnés.
- Toute lacune doit être résolue dans l'index, le routeur, le profil et le validateur de façon cohérente.
- Ajoute un skill seulement s'il décrit un domaine/procédure réutilisable qui ne se réduit pas à un paragraphe d'un skill existant.
- Mets à jour ACTIVE_TASK avec les contenus réellement lus ; lance check:skills.
- Garde une route par domaine et une seule source de vérité. Ne contourne jamais un validateur pour faire passer le build.
