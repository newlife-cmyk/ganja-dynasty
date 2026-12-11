# SKILL 09 — Sauvegarde et transactions

## Format
- Sauvegarde JSON versionnée dans localStorage pour les données légères.
- Chaque changement de schéma est une migration ordonnée, une version à la fois.
- Clé principale, clé temporaire et copie de secours validée.
- Contrôle du contenu après écriture ; restauration de l'ancienne valeur si la validation échoue.
- Sauvegarde future ou structure invalide rejetée clairement ; les champs optionnels absents reçoivent des valeurs explicites.

## Invariants
- Position en mètres, monde `worldUnitsPerMeter: 1`.
- Inventaire borné : identifiants courts, quantités entières positives, aucun doublon d'identifiant.
- Reçus de transactions récentes persistés pour éviter les doubles achats/ventes après rejeu.
- Migrations actuelles : v1→v2→v3→v4→v5→v6→v7→v8.
- La sauvegarde de secours est lue si la principale est corrompue.

## Limite
localStorage garantit l'atomicité d'une seule écriture par clé, pas une transaction multi-clés de base de données. Le protocole temporaire / backup / validation / rollback apporte de la récupération, sans prétendre fournir une transaction SQL.

## Acceptation
- [ ] Chaque migration historique possède une fixture et un test.
- [ ] Repli sur backup après sauvegarde principale corrompue.
- [ ] Échec de commit ne détruit pas la sauvegarde précédente.
- [ ] Répéter un identifiant de transaction ne répète pas ses effets.
- [ ] Recharger conserve inventaire, reçus, économie, position et progression.
