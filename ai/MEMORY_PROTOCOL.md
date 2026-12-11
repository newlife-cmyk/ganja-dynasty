# Protocole mémoire — continuité des agents

## Quatre couches de mémoire

1. **Git et le code** : vérité historique et état implémenté. Le commit, les tests et les assets font foi.
2. **`MEMORY.md`** : tampon de reprise court. Ne conserver que versions, branche, systèmes vérifiés, risques, preuves et chemins de documents.
3. **`NEXT_TASK.md`** : une seule tranche prioritaire, ses objectifs, fichiers probables, dépendances et critères de sortie.
4. **Docs/skills/prompts** : connaissance durable, contrats, règles de domaine, vision cible et procédures spécialisées.

## Ce qui doit être mémorisé

- branche et commit de référence ;
- version de l'application et version de sauvegarde ;
- moteur rendu actif et prototypes isolés ;
- systèmes métier actifs / partiels / prototypes / non implémentés ;
- tests récemment passés, environnement et limites ;
- décisions ADR et risques ouverts ;
- prochaine tranche utile et liens vers les skills nécessaires.

## Ce qui ne doit pas encombrer MEMORY

- journaux complets de commandes ;
- anciens rapports déjà archivés ;
- longues listes de recettes ou assets ;
- hypothèses non confirmées ;
- promesses de fonctionnalités futures présentées comme existantes.

## Clôture de chaque tâche

1. Vérifier `git status`, `git diff --check`, diff stat et commit.
2. Lancer les validations ciblées et noter les commandes exactes.
3. Mettre à jour `MEMORY.md` sans dépasser la taille utile.
4. Remplacer `NEXT_TASK.md` par la prochaine tranche seulement après avoir clos la précédente.
5. Ajouter un rapport versionné si le changement touche gameplay, architecture, build ou qualité.
6. Ajouter les docs de conception lorsque la décision a une portée durable.

## Conflit de mémoire

Priorité : code/tests/config de la branche active → résultat des commandes de la session → ADR et NEXT_TASK → MEMORY et architecture → prompts et roadmaps → notes historiques. En cas de divergence, signaler la divergence et corriger le document; ne pas forcer le code à correspondre à un document obsolète.
