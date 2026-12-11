# Vérification — TÊTE DE BEUH : ORIGINES v0.10.35.0

Date : 7 décembre 2026

## Provenance de la branche

Le ZIP de code source réellement disponible dans cette session était `tete-de-beuh-origines-v0.10.31.0.zip`. Les sources complètes .32, .33 et .34 n'étaient pas présentes sous forme d'archives projet. Le présent build .35 est donc une continuation reconstruite sur la source .31, en réintégrant les fonctions .32-.34 documentées dans les rapports associés, puis en ajoutant la boucle d'atelier et de marché décrite ci-dessous. Il ne faut pas le présenter comme une extraction directe d'un ZIP .34.

## Évolutions .35 livrées

### Commandes de production et intrants réservés

- Nouveau `src/simulation/workshopProduction.ts` : recettes et sélection selon profession, village, horaire et niveau de réserve. Métiers couverts : culture, herboristerie, presse à huile, teillage, papeterie, meunerie, boulangerie, filature, tissage, corderie, confection, carrière/chaux, maçonnerie, assemblage et commerce.
- `Resident.workTask` conserve l'identifiant de commande, la recette, l'étape, les intrants, les produits attendus, la destination et le jour/heure de démarrage.
- Quatre étapes persistées : `collecting`, `hauling_in`, `operating`, `hauling_out`. Les intrants sont débités une seule fois à l'ouverture de l'ordre. Les sorties ne sont ajoutées au stock qu'au terme de la livraison.
- Les matières expédiées mais pas encore arrivées sont prises en compte par les décisions de production et de réapprovisionnement pour réduire les départs redondants.
- La récolte ne démarre pas lorsque le stock de tiges est déjà au plafond : elle ne consomme alors ni graine, ni compost, ni eau sans valeur ajoutée.

### Travail visuel et lien au rig

- Les activités du résident sont synchronisées avec l'étape économique : collecte, transport d'intrants, fonctionnement de machine et livraison.
- Le point de manutention est choisi dans un rayon pouvant aller jusqu'à 1,8 m du poste. Les segments de marche sont échantillonnés tous les 0,18 m et vérifiés contre les obstacles statiques ; les ateliers trop serrés utilisent un repli plus proche et validé.
- Un chronomètre visuel propre à l'identifiant/étape de la commande est relancé au changement d'étape. La progression du PNJ ne dépend plus d'un simple modulo de l'horloge globale, ce qui évite de rater l'arrivée lorsque le tick économique et le frame de rendu sont désynchronisés.
- Le rig prend une posture de portage en collecte/livraison et exécute le profil métier pendant l'opération.
- `WorkshopOrdersBoard` expose dans le panneau Villages les commandes en cours, le résident, l'atelier, les intrants réservés, l'étape et la destination prévue.

### Chaîne industrielle et transport inter-villages

- Le teillage à Val-Morne produit réellement fibre, chènevotte et poussière de chanvre.
- Les contrats de chènevotte et de poussière partent après la livraison de ces coproduits ; ils ne sont plus dispatchés avant leur disponibilité.
- Basse-Rive utilise ces matières pour fabriquer trois feuilles de papier. Deux sont expédiées vers Hautes-Tiges ; une reste dans le stock local.
- Les transports utilisent les routes et les charrettes du système de fret existant. L'état économique reste horaire et le rendu des charrettes reste interpolé entre les ticks.

### Marché joueur et marché des habitants unifiés

- `Settlement.marketStock` sépare l'étal du stock de réserve.
- Le marchand réserve une quantité dans la réserve, passe par son ordre de réassort et crédite l'étal à la fin de la livraison.
- Les habitants achètent sur `marketStock` à l'heure du marché. Le joueur achète sur exactement le même stock ; une étagère vide bloque la transaction même si la réserve contient encore la marchandise.
- Les ventes du joueur déposent le produit en réserve, pas directement en rayon. Le marchand doit ensuite le réassortir.
- Les mouvements d'argent entre joueur et caisse du village sont réciproques. Une revente nécessite une caisse suffisante ; aucune monnaie n'est créée.
- Les anciennes sauvegardes sans `marketStock` reçoivent des étals vides. Les anciennes sauvegardes sans `workTask` restent valides ; les commandes actives et les intrants réservés sont conservés dans les nouvelles sauvegardes. Aucun numéro de schéma global n'a été changé.

## Contrôles réellement exécutés

| Contrôle | Résultat |
|---|---:|
| `node tools/check-environment.mjs` | OK, Node 22.16.0 dans le conteneur |
| `node tools/verify-road-routing.mjs` | 198 assertions ; 94 fichiers TS/TSX analysés |
| `node tools/verify-resident-travel.mjs` | 499 assertions ; 37 trajets domicile-travail et collecte/portage validés |
| `node tools/verify-shipment-motion.mjs` | 22 assertions |
| `node tools/verify-workshop-economy.mjs` | 41 assertions ; séquence ciblée de six jours / 102 pas horaires |
| `node tools/verify-village-market.mjs` | 13 assertions |
| `node tools/verify-repair.mjs` | 15 835 assertions statiques |
| `node tools/verify-026-rebuild.mjs` | 2 120 assertions ; 94 fichiers TS/TSX transpilés sans erreur de syntaxe |
| TypeScript strict sur les modules de simulation | Réussi |
| TypeScript strict sur `trade.ts` et `houseGeometry.ts` | Réussi |
| Vérification des types des tests dédiés avec déclarations temporaires Vitest | Réussie ; contrôle de type seulement, pas exécution Vitest |
| Validation GLB/PBR | 2 418 triangles ; 8 lots de matériaux ; 24 textures PBR embarquées validées |

Le test de production parcourt six jours ciblés, pas une simulation de vingt ou cent vingt jours. Aucun audit économique longue durée n'a été exécuté.

## Limites non validées

- Aucun `node_modules` dans le conteneur. Vitest réel, y compris les nouveaux fichiers `.test.ts`, n'a pas été exécuté.
- `npm run build` Vite n'a pas été exécuté ; les contrôles syntaxiques de 94 TS/TSX et TypeScript strict des modules ciblés ne remplacent pas le build applicatif complet.
- Aucun lancement du jeu dans un navigateur et aucune inspection réelle WebGL des gestes de collecte, des machines ou du rayon de chargement.
- L'environnement de travail est Node 22.16.0, pas Node 26.13.1. Le poste Windows du développeur signale `node-gyp` dans `mdns2@2.1.4` qui ne trouve pas Python ; la commande `npm install -force -install-scripts 1` fournie dans son journal n'est pas une syntaxe npm valide et `mdns2` n'est pas déclaré directement dans le `package.json` de ce projet. Son paquet parent local doit être identifié avant de modifier les dépendances natives.
- Le point de manutention est un apron local validé jusqu’à 1,8 m du poste (repli plus proche dans les ateliers serrés), pas encore une grande cour logistique ou un réseau de stockyards distincts. Les étapes visuelles sont synchronisées au changement d’état de tâche. La prochaine évolution doit connecter ces points à des zones de stockage dédiées et à des chemins de service complets.

Conclusion : la v0.10.35.0 crée une première chaîne économique cohérente, traçable et persistée : intrants réservés → collecte → atelier → coproduits → fret → transformation suivante → réassort du marché → achats des habitants et du joueur. Les validations ciblées et le TypeScript strict passent ; Vitest complet, le build Vite et le rendu en jeu doivent encore être confirmés sous Windows/Node 26.
