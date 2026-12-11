# Monde ouvert, régions et factions

## Structure macro

Créer un archipel de bassins écologiques reliés : plaines fertiles, collines boisées, marais, vallée fluviale, plateau venteux, zone industrielle en ruine, enclave de serres et ancien corridor urbain néon. La carte doit présenter des distances utiles au gameplay, pas une surface gigantesque vide.

Chaque région expose un profil de données : climat, saisons, eau, sol, ressources, menaces, peuplement, niveau de technologie, routes, capacité commerciale, spécialités, prix de référence, règles locales et événements.

## Identités culturelles

Le monde est composé de communautés et factions avec des objectifs compréhensibles :
- **Les Jardiniers de la Source :** coopératives de semences, diversité cultivée et partage des savoirs.
- **Les Ateliers de la Frange :** artisans, mécaniciens, transformateurs et syndicats de métiers.
- **Les Comptoirs de Verre :** négociants, transporteurs, courtiers et assureurs de caravanes.
- **Les Gardiens du Sol :** écologie, eau, rotation, restauration des terres et arbitrage des usages.
- **Les Archivistes du Réseau :** mémoire technique, capteurs, cartes, anciens systèmes et données.
- **Les Ligues de Ferraille :** récupérateurs, réparateurs, ferrailleurs et communautés autonomes.

Ces noms sont des propositions de conception; vérifier les personnages et contenus déjà existants avant de les intégrer au canon. Aucune faction ne doit être réduite à une caricature morale.

## Relations et réputation

Réputation multidimensionnelle : confiance, fiabilité commerciale, connaissance, solidarité, respect des règles locales et impact environnemental. Une faction peut apprécier une réussite économique et critiquer la pollution ou l'exclusivité d'un contrat.

Relations persistées par acteur : affinité, confiance, dettes, promesses, événements mémorisés et limites. Les PNJ ne doivent pas oublier une trahison dès que le joueur change de zone.

## Événements systémiques

Sécheresse, récolte exceptionnelle, panne de relais, route effondrée, grève d'atelier, fête des semences, foire régionale, maladie des cultures, incendie, pénurie de pièces, caravane retardée, découverte d'une variété ou changement réglementaire. Les événements modifient des variables de simulation et produisent des quêtes, pas uniquement une notification.

## Carte et navigation

Carte diégétique et stratégique avec niveaux : local, région, réseau commercial. Montrer routes réelles, danger, temps estimé, météo, péages, points de repos, capacités de dépôt, destinations et état des contrats. Un trajet calculé doit utiliser le graphe existant ou une source validée; ne pas inventer d'ETA.


## Contrat universel des items et interactions

Aucun objet manipulable n'est un simple compteur ou un mesh décoratif. Chaque objet/stack a une identité métier stable, un propriétaire et un emplacement unique ; un conteneur représente physiquement sac, coffre, poste, étal, machine ou cargo. Ramasser, porter, ranger, récolter, transformer, équiper, consommer, acheter et livrer sont des transitions réelles et sauvegardées. Le rendu et le HUD ne sont que des projections.

La chaîne canonique est définie dans [`docs/architecture/physical-items-and-interactions.md`](../architecture/physical-items-and-interactions.md), le backend de commandes dans [`authoritative-gameplay-backend.md`](../architecture/authoritative-gameplay-backend.md) et les automatismes dans [`world-automation-and-job-runtime.md`](../architecture/world-automation-and-job-runtime.md). Ces documents distinguent la cible du code actuellement actif.


## Matrice d’automatisation et d’objets réels

Les workflows du domaine doivent se conformer à [`world-item-automation-matrix.md`](../architecture/world-item-automation-matrix.md) : les mêmes IDs/quantités passent du monde aux conteneurs, PNJ, machines, cargos, marchés et quêtes par des commandes transactionnelles.
