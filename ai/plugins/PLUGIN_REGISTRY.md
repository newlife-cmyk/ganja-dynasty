# Registre des plugins IA et intégrations

## Statut initial

Aucun plugin externe n'est déclaré requis pour construire le jeu. Les outils de base du dépôt (Git, Node, Vite, TypeScript, Vitest, scripts Python/Node et navigateur de test) constituent le socle. Toute intégration externe est **OPTIONNELLE** et doit être confirmée dans l'environnement de travail réel.

| Catégorie | Usage possible | Règle d'acceptation |
|---|---|---|
| Git / forge de code | branches, PR, issues, historique | dépôt interne existant prioritaire; pas de miroir non autorisé |
| Recherche web | documentation technique, normes, science, droit | sources primaires, date, licence, preuve et provenance |
| Génération 3D / DCC | Blender, génération de variantes, baking | export GLB validé, licence claire, pivots/colliders/LOD contrôlés |
| Gestion d'assets | catalogue, stockage, conversion | hash, version, attribution, compression et droits vérifiés |
| Audio / voix | soundscape, bruitages, localisation | licence explicite, formats web adaptés, budget et consentement |
| CI / tests navigateur | Chromium/Firefox/WebKit, captures et traces | reproductions déterministes, secrets isolés, artefacts signés |
| Observabilité | logs, rapports de sessions, crash et performance | minimisation des données, opt-in, pas de télémétrie personnelle inutile |
| Documentation / tickets | synchronisation backlog et décisions | source-of-truth Git, pas de duplication divergente |

## Plugin manifest minimal

Chaque plugin ajouté doit décrire :
- nom, version, mainteneur et dépôt/source ;
- fonction et limites ;
- permissions et types de données accessibles ;
- secrets requis (jamais committés) ;
- licence, coût, quotas et disponibilité ;
- dépendances, compatibilité Node/navigateur/OS ;
- risques sécurité et confidentialité ;
- procédure de désactivation et fallback ;
- tests d'intégration et critères de retrait.

## Politique

Ne pas installer un plugin parce qu'il est populaire. Évaluer maintenance, provenance, dépendances, empreinte, licence, accès au système, surface réseau et possibilité de remplacer l'outil. Un plugin externe ne devient jamais une dépendance runtime de jeu sans ADR et benchmark. Les suggestions de services ne doivent pas être présentées comme des connexions déjà actives.


## Frontière plugin / monde du jeu

Les plugins décrits ici servent d'abord aux outils d'agent, de documentation, de CI ou d'import de données. Ils ne sont pas automatiquement des systèmes backend de Ganja Dynasty. Un connecteur Git, cloud, IA, commerce ou analytics ne peut pas écrire directement dans les stocks, inventaires, commandes, paiements, quêtes ou sauvegardes. Toute donnée externe est validée, versionnée, attribuée à sa source et intégrée par un adaptateur métier ; toute action de jeu reste un `CommandGateway` transactionnel. Aucun secret serveur ne doit être placé dans le bundle navigateur. Une fonctionnalité solo ne doit pas dépendre d'un plugin disponible seulement en ligne.


## Sculta — outil de modélisation 3D hors runtime

| Champ | Valeur |
|---|---|
| Nom / source | Sculta — https://github.com/wrong-nebula/sculta |
| Version | `sculta-3d@0.4.6` épinglée |
| Catégorie | outil d'agent / génération d'assets |
| Usage | conception paramétrique hard-surface, exports GLB/PNG/SVG |
| Hôte | MCP local via Proxima ou CLI npm exec |
| Licence moteur | GPL-3.0-or-later déclarée upstream |
| Dépendance runtime | Aucune; ne pas embarquer le moteur/WASM dans le jeu |
| Fallback | Meshy/Blender pour l'organique, rigs et animation; sources GLB existantes en cas de panne |

L'entrée MCP est documentée dans `docs/ai/SCULTA_INTEGRATION.md`. Aucune configuration Proxima locale n'est modifiée par les commits du dépôt.
