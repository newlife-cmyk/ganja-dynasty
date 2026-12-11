# Ganja Dynasty — v0.12.3-preview.24

## Commerce physique des biens des foyers

La preview.24 ajoute un second comptoir physique au village de Basse-Rive. Il est séparé du comptoir coopératif/chanvrier et prend en charge les biens non alimentaires des foyers : outils, vêtements, matériaux et dérivés du chanvre.

### Fonctionnalités

- Marché `household-goods` dédié, avec un `ContainerEntity` de stock indépendant et une trésorerie distincte. Le magasin commence vide.
- Catalogue et prix d'achat/vente configurés par catégorie. Le prix final est un montant entier en unités monétaires mineures, ajusté par la qualité et la saison sur un cycle de 120 jours (quatre saisons de 30 jours). Les coefficients de base, qualité et saison sont figés dans l'annonce et les transactions.
- Cinq coffres de foyer et paniers de transport privés des résidents, construits comme conteneurs physiques réels.
- Les besoins sont calculés en fonction de la taille du foyer. Un résident disponible est affecté, suit un trajet A*, paie après arrivée au marché, transporte l'objet et le dépose dans le coffre domestique. La livraison n'est confirmée qu'après le vrai transfert.
- Les achats de biens ne peuvent pas occuper un résident déjà pris par les repas, les courses alimentaires ou un transport de travail.
- L'action de vente de BUD route les objets vers le bon comptoir selon leur catégorie. L'huile issue de la presse physique de graines (`huile_chanvre_physique`) est reconnue comme dérivé du chanvre et peut être vendue sans copie ni nouvel objet.
- HUD dédié avec offres, estimations, inventaire de l'étal, historique des huit dernières transactions et état des coffres/courses. Le nouvel étal et les coffres sont projetés dans la scène à partir des seuls items/conteneurs existants ; `E` ouvre le terminal du magasin.

### Intégrité métier

Aucun compteur de stock n'est transformé en marchandise. Les définitions de catalogue ne créent pas d'`ItemEntity`. Chaque offre nécessite un objet physique existant dans un vrai conteneur. Le checkout réutilise les transactions idempotentes, le portefeuille partagé du foyer et la même instance d'objet. Les achats ne sont pas exécutés à l'émission de la demande, mais à l'arrivée du résident.

Le catalogue couvre plusieurs types de biens, mais toutes les chaînes de fabrication ne sont pas encore livrées. En particulier, les work orders pour la production de tous les outils, vêtements, textiles et matériaux restent à développer. En l'absence de lots produits ou apportés, le magasin conserve des rayons vides.

### Persistance et compatibilité

- `SAVE_VERSION=14` conservée.
- `physicalWorld.schemaVersion=1` conservée.
- `householdGoods` est un sous-état optionnel, hydraté de façon additive et idempotente.
- La branche `feature/playcanvas-engine-migration-preview14` et l'historique Git sont préservés.

### Vérifications ciblées

- Biens foyer : 45 assertions.
- Intégration store/save/scene : 16 assertions.
- Agriculture-store, dont vente de l'huile pressée au nouveau marché : 41 assertions.
- Régressions : achats foyer 39 ; repas 142 ; store repas 37 ; marché chanvrier 39 ; scheduler 11 ; compost 29 ; agriculture 47 ; filière graines 33 ; pose repas 105.
- Simulation TypeScript strict ; transpilation TSX HUD et monde ; version 5/5 ; skills 34 ; liens Markdown 243 ; intégrité rendu 43 ; adaptation graphique 28 ; animation 13 ; migration PlayCanvas 42/42.

Le build Vite, Vitest complet, Netlify et le test navigateur ne sont pas certifiés dans cet environnement : `node_modules/` n'est pas installé.
