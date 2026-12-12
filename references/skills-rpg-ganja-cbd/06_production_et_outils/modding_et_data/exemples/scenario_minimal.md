# Exemple — Modding, données et extensions sûres

## Entrée
Mod ajoute une variété fictive par JSON déclaratif, mais ne peut pas exécuter DLL ni modifier les fichiers du joueur.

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
