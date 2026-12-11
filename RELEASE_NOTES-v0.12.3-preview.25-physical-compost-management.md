# Ganja Dynasty — v0.12.3-preview.25

## Maturation et gestion physique du compost

La preview.25 prolonge la filière organique déjà présente à Basse-Rive. Le compost n'est plus immédiatement assimilé à un produit prêt à l'épandage à la fin de la recette : chaque sac physique reçu du work order est suivi comme un lot de maturation lié à son `ItemEntity.id` exact.

### Cycle de lot

- Sortie de recette : stade `active`, humidité issue de la recette (50 à 58 % selon l'intrant), température de départ et maturité 0 %.
- Fermentation : la simulation avance la maturité à chaque tick, seulement si le lot reste dans le buffer physique du composteur, si son humidité reste entre 45 et 65 % et si l'aération est entretenue.
- Retournement : à partir d'une dette d'aération suffisante, BUD peut retourner le lot depuis l'interaction `E`. Il faut un véritable `outil_jardin` dans la sacoche, accessible, non réservé et encore utilisable. Chaque action use l'outil, réinitialise la dette, incrémente le compteur, ajoute un événement et un reçu idempotent. Un seul retournement par lot et par tick.
- Maturation : à 65 %, le lot passe en `curing`; à 100 %, il atteint `mature` et refroidit. Il peut alors être collecté et épandu. Un lot déplacé hors du composteur ne progresse plus tant qu'il n'y revient pas.

### Qualité et compatibilité

La provenance du lot et de ses intrants est examinée. Les traces de contaminants et les tags `compost-contaminant` / `compost-rejected` donnent un grade `trace`, `contaminated` ou `rejected`. Les lots contaminés/rejetés sont en quarantaine, restent physiques et traçables, et ne peuvent pas être retournés, collectés ou épandus.

Les anciennes sauvegardes v14 qui contiennent déjà des sacs de compost mais pas encore de sous-état de maturation migrent ces objets en lots `legacy` mûrs. Aucun ID n'est remplacé, aucune quantité n'est créée et le contrat de sauvegarde reste `SAVE_VERSION=14` / `physicalWorld.schemaVersion=1`.

### Limites connues

L'humidité est pour l'instant une métadonnée réelle du lot alimentée par la recette. Le projet n'a pas encore d'inventaire physique d'eau, de seau/arrosoir, ni de commande d'arrosage : une humidité hors plage bloque la maturation, aucun volume d'eau n'est créé. Le retournement est une action physique du joueur BUD ; l'affectation d'un travailleur PNJ, le traitement des lots contaminés et la distribution multi-région restent à développer.

### Correctif logistique découvert pendant la régression

Le conteneur porté par un résident suivait auparavant son propriétaire logique mais conservait sa position de départ pendant le trajet. Il est maintenant déplacé sur les mêmes ticks que le transporteur, afin que le transfert depuis son panier reste à portée au point de livraison. Le test du courrier vérifie l’alignement panier/acteur après dépôt.

### Vérification

- `check:physical-organic-compost` : 33 assertions du cycle complet déchets → compost mûr → sol.
- `check:physical-organic-compost-management` : 26 assertions sur les seuils d'humidité, la pause hors yard, la traçabilité/quarantaine, les outils et permissions, l'usure, les événements, les rejouages et la migration legacy.
- `check:physical-courier-store` : 24 assertions, dont le suivi physique du sac de transport par son porteur.
- `check:simulation-types` : TypeScript strict sur les modules de simulation.
- Vite/Vitest/Netlify et le runtime navigateur ne sont pas déclarés validés tant que les dépendances ne sont pas installées et qu'une session navigateur n'a pas été exécutée.
