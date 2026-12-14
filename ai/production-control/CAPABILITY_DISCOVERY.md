# Découverte de capacités — obligatoire à chaque hôte ou changement d'environnement

Le modèle ne détermine pas les outils. Codex CLI, Codex Desktop, ChatGPT Web/Work, IDE et autres hosts exposent des capacités différentes. **Découvrir puis tester**, ne jamais supposer.

## Statuts

- `AVAILABLE` : outil visible dans l'environnement ;
- `CONNECTED` : connecteur/app/MCP authentifié ;
- `AUTHORIZED` : action permise par l'utilisateur et l'hôte ;
- `TESTED` : test non destructif réellement exécuté avec succès ;
- `UNAVAILABLE` : absent de cet environnement ;
- `REQUIRES_USER` : connexion, consentement ou permission utilisateur nécessaire ;
- `NOT_NEEDED` : hors du périmètre courant.

Ces statuts ne sont pas synonymes : un binaire trouvé n'établit pas une authentification, et un connecteur visible n'autorise pas une écriture.

## Matrice à tenir dans le rapport de session (ne jamais committer de secrets)

| Domaine | Test minimal |
|---|---|
| Fichiers | lire le dépôt, écrire un fichier temporaire contrôlé, le supprimer |
| Shell | afficher pwd, git/node/npm versions et scripts disponibles |
| Git local | status, branche, remotes, log, diff, worktrees |
| GitHub distant | lire un dépôt autorisé et vérifier les permissions réelles ; aucune sortie de token |
| Web/recherche | ouvrir une documentation officielle/versionnée si une API dépend de la fraîcheur |
| ZIP | lister avant extraction, bloquer chemins absolus et `../`, extraire dans un répertoire temporaire |
| Navigateur | ouvrir le vrai build, inspecter DOM, console, réseau, viewport, capture/trace |
| Desktop | vérifier séparément Computer Use/contrôle écran ; Playwright n'est pas le contrôle Windows |
| Skills | lister les Skills hôte et lire les SKILL.md locaux |
| MCP/plugins | énumérer outils/schémas et états de connexion ; ne pas supposer qu'ils sont disponibles |
| Sous-agents | vérifier que le host expose réellement la délégation et ses limites |
| Worktrees | `git worktree list`, puis création d'un worktree seulement si utile et autorisé |
| Automations | vérifier l'outil de planification ; ne pas promettre de travail asynchrone |
| Python/assets | vérifier runtime, imports et outils de génération disponibles |
| Déploiement | lire workflow/config ; smoke local ≠ hébergement public |

## Outils externes

- Git, Node, npm, Vite, TypeScript, Vitest et scripts Python/Node forment le socle.
- Playwright est recommandé pour le navigateur si réellement installé ou fourni par CI.
- Computer Use, MCP, apps, plugins, sous-agents, image/audio generation, Blender et services payants sont optionnels.
- Ne jamais imprimer une variable secrète, un cookie, un token, un profil navigateur ou une clé API.
- Ne jamais installer un plugin, connecter un compte, engager une dépense ou élargir des permissions sans l'action/autorisation nécessaire.

## Fichier de rapport

Utiliser le modèle `templates/CAPABILITY_REPORT.template.md`. Enregistrer hôte, date, capacités testées, statut, preuve et blocage. Le rapport d'hôte est local/éphémère par défaut ; ne pas committer les détails d'un compte personnel ou d'un poste utilisateur.
