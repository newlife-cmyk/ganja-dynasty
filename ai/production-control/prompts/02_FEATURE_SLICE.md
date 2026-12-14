# Feature slice complète

Décris le problème joueur, l'état avant, le comportement observable, les invariants, l'hors-périmètre et le rollback. Résous le profil de Skills exact et lis les modules sources.

Ordre :
1. Cartographier le flux autoritaire et les consommateurs.
2. Ajouter test RED ou scénario de reproduction.
3. Implémenter une verticale minimale cohérente.
4. Tester succès, échec, retry/double commande, conflit, interruption et save/reload lorsque pertinents.
5. Vérifier l'UI et le vrai runtime ; la représentation ne doit pas posséder les données métier.
6. Relire le diff et les risques.
7. Mettre à jour CHECKS/MEMORY/NEXT_TASK/ACTIVE_TASK et commit.

Ne démarre pas une seconde feature avant Done de cette tranche.
