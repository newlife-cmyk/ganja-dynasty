# Ganja Dynasty v0.12.3-preview.29 — cassage, teillage et peignage du chanvre

## Nouveautés

- Extension de la ligne physique des tiges après le rouissage et le séchage : cassage par rouleaux, scutching/teillage à lames et hackling/peignage mécanique.
- Intermédiaires physiques distincts : bast cassé et bast teillé.
- Coproduits `ItemEntity` séparés : chènevotte, poussières de cassage, étoupe de teillage, fines de teillage, étoupe de peignage et fines de peignage.
- Profils fibreux persistants sur les objets : type de fibre, grade A/B/C de gameplay, P10/moyenne/P90, chènevotte résiduelle, fines et humidité.
- Classification et qualité affichées par les projections d'atelier ; elles sont dérivées de données métier autoritaires, jamais recalculées par le rendu.
- Prix d'achat/vente ajoutés pour les nouveaux intermédiaires et coproduits au marché des biens. Le marché ne crée aucun objet : le même item physique doit être livré au comptoir.
- Vérification de la ligne complète depuis une vraie récolte, avec 25 transports physiques pour deux lots et bilans de masse par étape.

## Compatibilité

- Identifiant historique du poste de décortication conservé pour les rouleaux de cassage.
- Ancienne recette preview.28 conservée dans le registre pour la résolution des ordres en cours et du rejeu.
- IDs physiques des nouveaux co-produits séparés des IDs du `MaterialLedger` historique.
- `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` conservés. Infrastructure ajoutée de manière idempotente, sans pré-remplir de stock.

## Périmètre non livré

Cette version s'arrête au classement primaire des fibres. La filature, le retordage de cordage, le cardage/feutrage, le tissage, le papier, les matériaux chanvre-chaux et les recettes de compost à partir des poussières restent des travaux futurs. Le rouissage et le séchage sont encore des recettes temporisées déterministes, sans météo.
