# Ganja Dynasty 0.12.3-preview.17 — marché physique et cuisine chanvrière

## Nouveautés

- Comptoir coopératif de Basse-Rive avec étal 3D, stock physique, caisse, bourse BUD et tarifs de rachat/vente.
- Vente/achat de vrais lots `ItemEntity`, transferts partiels, conservation de lot/provenance, changement de propriétaire, paiements idempotents et annonces mises à jour atomiquement.
- Nouvelle cuisine chanvrière : huile + farine protéinée + farine de coques → galette + résidus organiques.
- Mireille ravitaille la cuisine depuis le marché avec les mêmes objets physiques ; la machine produit sur ticks.
- BUD peut collecter puis manger la galette ; la satiété est sauvegardée et évolue avec le temps simulé.
- Rotation équitable des demandes de ravitaillement ; placement du marché/cuisine ajusté pour préserver les trajets existants.
- Nouveau skill `physical-hemp-food-and-market` ; total 31 skills.

## Compatibilité

- `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` conservés.
- Migration additive : nouveau ledger commercial et satiété optionnelle sur les anciennes données.
- Version applicative : `0.12.3-preview.17`.

## Validation

Les validations headless spécialisées et les contrôles de documentation/skills/version passent. Vite/Vitest/Netlify et le navigateur ne sont pas certifiés, faute de dépendances installables dans cet environnement.
