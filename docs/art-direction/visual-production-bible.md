# Bible de production visuelle — Ganja Dynasty

**Référence moteur :** PlayCanvas Engine 2.24.4 est le renderer de production par défaut. WebGPU est tenté en premier puis WebGL2 fallback. Three.js/R3F/Rapier n'est accessible que par rollback explicite `?renderer=three-legacy`.
**Intention :** monde médiéval rural crédible, chaleureux et dense, avec une identité chanvre/CBD/fibres/graines/matériaux propre à Ganja Dynasty.

Ce document définit un langage visuel et un pipeline vérifiable. Il ne prétend pas que les assets actuels atteignent déjà la fidélité de Medieval Dynasty ou Bellwright.

## 1. Cible visuelle

- Éclairage extérieur cinématographique lisible, soleil cohérent, ombres de contact, ciel atmosphérique et rebonds IBL.
- Architecture à échelle humaine : fondations, soubassements, épaisseur de mur, encadrements, charpente, toits, gouttières, portes réellement praticables et intérieurs éclairés.
- Matériaux qui réagissent correctement à la lumière : torchis chanvre, chaux, pierre humide/sèche, bois ancien, bois noirci, chaume, fer forgé, verre irrégulier, lin, terre, gravier, pavés, feuilles et fibres.
- Paysage organisé par écologie et usage : bocage, lisières, fossés, chemins de charrette, prés, terres labourées, zones humides, haies et champs de chanvre à stades de croissance distincts.
- Personnages et animaux avec silhouettes lisibles, vêtements superposés, accessoires de métier, rig partagé et animations de locomotion/travail crédibles.
- Palette de marque : verts botaniques, terres humides, bois fumé, pierre froide, laiton usé et accents lin/chanvre. Éviter le vert néon « cannabis shop » comme langage global.

## 2. Lumière et atmosphère

- Une lumière directionnelle solaire principale avec 1/2/4 cascades selon le profil; les ombres restent actives sur tout profil compatible.
- Ciel dynamique/IBL pour la lumière ambiante; ne pas compenser un ciel absent par une forte lumière ambiante uniforme.
- Lanternes, fenêtres et foyers utilisent surtout des lumières sans ombres; réserver le shadow casting local à quelques sources proches et importantes.
- Les bâtiments statiques peuvent recevoir des lightmaps lorsqu'un pipeline de bake reproductible existe; le soleil et les personnages restent dynamiques.
- Exposition et tone mapping doivent préserver simultanément les détails du ciel, des façades et des zones d'ombre. Éviter un bloom permanent fort et une profondeur de champ permanente en gameplay.
- Tester explicitement l'aube, midi, coucher, nuit, brouillard et pluie; ne jamais conclure sur une seule capture de midi.

### Fondations atmosphériques — historique du rollback Three.js (non cible de production)

Cette passe concerne uniquement le renderer de rollback Three.js et ne décrit pas le runtime de production. Elle est conservée pour compatibilité, sans nouvel investissement fonctionnel. Le ciel PlayCanvas courant est géré par `DynamicSkyEffect` et son IBL ; toute évolution doit être mesurée et vérifiée sur le moteur réellement chargé. Ce système n'est pas, à lui seul, une météo ou un cycle jour/nuit complet.

## 3. Matériaux et textures PBR

- Base color : sRGB. Normal, roughness, metallic, AO, masks : espaces de données linéaires.
- Textures héroïques de bâtiments et personnages : résolution cible 2K lorsque la distance d'observation le justifie; modules secondaires 1K; props/éléments lointains 512 ou atlas partagé. Ces valeurs sont des budgets initiaux à confirmer par captures et VRAM, pas des minima universels.
- Chaque matériau décrit albedo, normal, roughness, metallic si nécessaire, tiling physique en mètres et variations contrôlées par instance.
- Pas de répétition visible : variation macro/micro, vertex color ou decals; garder les UV et les bords de mipmaps propres.
- KTX2/Basis, Meshopt et Draco ne sont activés qu'après validation du décodeur dans les deux backends et comparaison visuelle; conserver les sources Blender et GLB non compressées.
- Les matériaux PlayCanvas doivent respecter les conventions API exactes du pin moteur; les maps roughness importées dans le workflow specular/gloss sont inversées explicitement (`glossInvert`).

## 4. Terrain, végétation et champs

- **Limite actuelle :** le runtime PlayCanvas utilise encore une surface plane couvrant les limites authorées. La cible de production est un terrain réel tuilé : heightfield, matériaux par pente/altitude/humidité, raccords invisibles, fossés et bordures. Ne pas présenter ce chantier comme déjà livré.
- Utiliser des cellules spatiales pour culling, streaming, collisions et LOD; ne jamais fusionner toute la région en un mesh unique non cullable.
- Arbres, haies et végétation répétée : instancing par espèce/matériau, variation de scale/rotation/teinte, LOD et HLOD par distance.
- Herbe : patches et densité contrôlée; désactiver les ombres d'herbe lointaine avant de diminuer les ombres principales.
- Chanvre : plusieurs stades visuels, densités et hauteurs, animations de vent bornées par distance; le stade représenté doit refléter l'état de culture métier, jamais le remplacer.
- Les champs sont définis par parcelles spatiales et rangées, séparés du maillage décoratif; labour, semis, irrigation, rotation et récolte sont pilotés par simulation.

## 5. Bâtiments, objets et véhicules

- Assets modulaires, variantes de toits/façades et pièces de construction; pivots au sol, axes documentés, unités en mètres.
- Mesh de rendu, collider, nav blocker, points d'entrée et zones de travail sont des données séparées, liées par des identifiants stables.
- Les charrettes ont quatre roues sur pivots d'essieu, centre de masse cohérent, suspension et colliders dédiés. Aucun mouvement visuel ne doit modifier la physique ou le stock transporté.
- Préférer des lots de batching par matériau et cellule; ne pas batcher un véhicule, une porte animée ou un objet interactif.
- Pour chaque GLB livré : contrôle d'échelle, hiérarchie, matériaux, UV, textures incorporées, pivots, collision, triangle count, LOD et capture dans les 3 profils.

## 6. Personnages, animation et foule

- Un rig commun par famille corporelle, skeleton/animations partagés autant que possible; variations de vêtements/accessoires par atlas et pièces interchangeables.
- LOD proche : modèle complet et animation travail. LOD moyen : rig et matériaux simplifiés. LOD lointain : impostor/silhouette ou absence de mesh, mais agent toujours présent dans la simulation.
- Fréquence d'animation cosmétique adaptative; déplacements, décisions, horaires, besoins, tâches et physique ne sont jamais ralentis par le LOD graphique.
- Les outils de métier, gestes, prises et points d'interaction doivent être alignés à la tâche réellement exécutée.
- La foule évite les collisions localement, mais A* et graphe routier actuels restent l'oracle jusqu'à validation d'un navmesh/crowd solver.

## 7. Rendu et budgets adaptatifs

Profils de départ, à mesurer sur scène identique :

| Profil | DPR max | Ombres soleil | Post-traitement | Usage |
|---|---:|---|---|---|
| Low | 1.0 | 1 cascade / 1024 | TAA, SSAO off, bloom discret | GTX 980 et GPU modestes |
| Balanced | 1.15 | 2 cascades / 2048 | TAA, SSAO modéré, bloom discret | réglage par défaut à valider |
| High | 1.5 | 4 cascades / 2048 | TAA, SSAO, bloom mesuré | GPU moderne et test visuel |

- La résolution de post-traitement peut être réduite indépendamment du backbuffer; publier DPR réel, DPR cible et scale de render target.
- Surveiller CPU frame, GPU frame si timer disponible, p50/p95/p99, draw calls, primitives, VRAM textures/total, asset count, PNJ animés et cellules visibles.
- Profilage identique : même caméra, même parcours, mêmes PNJ, durée, navigateur, résolution, backend et température/état de la machine.
- Ne pas optimiser en supprimant arbitrairement des ombres, détails de gameplay, collision ou PNJ; réduire les casters distants, la densité décorative, le scale de rendu ou le LOD visuel en priorité.

## 8. Pipeline de fabrication

1. Brief visuel et référence photographique/artistique; définir l'échelle et la distance de caméra.
2. Blockout géométrique dans Blender; vérifier volume, accès, silhouette et raccord au terrain.
3. Modélisation, UV, baking, matériaux PBR et textures source.
4. Export GLB avec hiérarchie, pivots et métadonnées; ajouter les LODs et collisions dans des assets distincts.
5. Validation automatisée : signature GLB, images, matériaux, UV, échelle, triangle count, pivots, bounding box, noms et absence de ressource manquante.
6. Import PlayCanvas; tester lumière, ombre, sRGB, normal, roughness, mipmaps, transparence, batching et instancing.
7. Captures comparatives Low/Balanced/High; contrôler visuellement et mesurer VRAM/temps.
8. Ajouter la source, le manifeste et les tests au dépôt; mettre à jour MEMORY/NEXT_TASK après l'intégration.

## 9. Priorités de production

1. **World foundation :** terrain réel, routes au sol, collisions et limites de parcelle cohérentes.
2. **Architecture :** cottage, grange, atelier de transformation chanvre, marché, stockage et bâtiments de services avec vrais accès.
3. **Végétation :** arbres, haies, herbe, cultures de chanvre par stade et vent.
4. **Personnages :** joueur, Bud, villageois, animaux, animations de travail et silhouettes lointaines.
5. **Atmosphère :** cycle jour/nuit, nuages, météo, eau, sons spatiaux, VFX saisonniers.
6. **Production :** filière fibres/graines/huile/papier/matériaux/CBD avec états visuels connectés aux lots métier et à la conformité territoriale.

## 10. État réel du runtime PlayCanvas et dette visuelle

- PlayCanvas est le renderer de production par défaut depuis le cutover intégré sur `main`. La scène `PlayCanvasWorldRuntime` projette le monde régional et ses snapshots autoritaires ; ce n'est plus un laboratoire isolé.
- Le runtime charge le GLB cottage, le chêne procédural et la charrette procédurale, ainsi que 27 textures PBR externes. Le GLB de champ de chanvre reste un prototype non chargé.
- Le terrain rendu est encore un plan plat : le heightfield/relief reste une priorité de production.
- Le cottage est le seul bâtiment GLB du catalogue actuel. Les autres volumes sont majoritairement procéduraux ; la variété architecturale et l'usure nécessitent encore une vraie passe d'assets.
- Les deux images Bud actuellement suivies sont des références WebP sans source/licence renseignée ; aucun GLB/Blend hero Bud n'a été trouvé dans le dépôt. Ne pas les redistribuer comme assets runtime avant clarification des droits.
- Les tests et builds GitHub attestent les étapes exécutées sur leur SHA, pas la qualité artistique. Chromium CI utilise WebGL2/SwiftShader ; pas de benchmark matériel ni de preuve d'activation WebGPU.
- Aucune équivalence visuelle ou de performance avec Medieval Dynasty/Bellwright n'est revendiquée. Une telle conclusion exige de vrais assets, captures déterministes et mesures comparables.
