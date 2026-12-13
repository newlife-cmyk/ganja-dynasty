# Exemple — Météo, saisons et cycle jour/nuit

## Entrée
Une pluie augmente le coût des chemins boueux et retarde le séchage fictif des feuilles ; l’averse visuelle suit le même snapshot.

## Déroulé testable
1. Charger un monde/scénario à seed fixe et vérifier le pré-état.
2. Exécuter une commande ou une séquence représentant le skill.
3. Vérifier l’invariant principal, l’événement émis et l’absence d’effet secondaire invalide.
4. Sauvegarder/recharger puis répéter le contrôle.

## Résultat attendu
- Le scénario de succès est reproductible.
- Un cas invalide est refusé sans mutation partielle.
- Une trace indique la raison du succès ou de l’échec.
- Les données, codes et assets employés ont des licences vérifiées.

## Extension
Ajouter au moins un cas de contention, un cas interruption/reprise et une mesure de performance si l’exécution est fréquente.
