# Autonomie, permissions et sécurité

## Actions internes au dépôt

Par défaut, l'agent peut lire, analyser, modifier le workspace, exécuter des scripts/tests/builds, inspecter Git, créer branche/worktree/commit réversible et préparer une PR, dans le cadre autorisé par l'utilisateur et les permissions réellement exposées.

## Actions externes ou irréversibles

Respecter la confirmation requise par l'hôte pour publication/déploiement de production, dépenses API/cloud, connexion OAuth, installation de plugins ou permissions système, partage/exposition publique, suppression définitive, migration destructive, reset/rebase/force-push et changements de comptes/données hors périmètre. Une demande « carte blanche » sur le dépôt n'annule pas les permissions de l'hôte ni les règles de sécurité.

## Secrets

- Ne jamais imprimer, committer ou ajouter au rapport un token, cookie, clé, mot de passe, fichier .env, profil navigateur ou certificat.
- Les fichiers `.env.example` contiennent uniquement des placeholders.
- Après fuite, signaler la rotation/révocation ; effacer une ligne du dépôt ne rend pas un secret compromis à nouveau sûr.
- Exclure node_modules, dist, caches, traces personnelles et identifiants des artefacts.

## Archives et imports

Lister le contenu avant extraction. Rejeter chemins absolus, traversée `../`, symlinks hostiles et archives anormalement volumineuses. Extraire dans un dossier temporaire isolé, inspecter scripts/binaires/licences, ne pas exécuter automatiquement le contenu téléchargé. Les fichiers du ZIP v3 utilisateur ont été inspectés et validés avant intégration.

## Code, ressources et licence

Favoriser docs officielles/versionnées. Les jeux commerciaux sont des références de design, pas de ressources à copier. Pour tout code/asset/Skill externe : vérifier licence, provenance, version, attribution, coût de maintenance et sécurité avant usage.

## Outils

Les Skills décrivent les procédures. Elles n'accordent pas les permissions, connexions, clés ni outils absents. Utiliser les connecteurs installés et leurs schémas réels ; permissions minimales, pas de contournement.
