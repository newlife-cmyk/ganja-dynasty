---
name: threejs-webgl-art-direction
description: "À utiliser pour concevoir, intégrer, déboguer, profiler et optimiser le monde 3D GANJA DYNASTY avec Three.js, React Three Fiber, WebGL, PBR, éclairage, instancing, LOD et assets GLB."
---

# Direction artistique Three.js / WebGL

## Sources obligatoires

- `../world-rendering-and-performance/SKILL.md`
- `../../NEXT_TASK.md` et `../../ARCHITECTURE.md`
- `../../docs/architecture/visual-world-and-assets.md`
- `../../docs/research/RESEARCH_REFERENCES.md`

## Pipeline couleur et éclairage

### Fond atmosphérique Three.js

- Le ciel de production utilise une texture équirectangulaire native en CanvasTexture, sans ShaderMaterial personnalisé. Elle est sRGB, déterministe, mipmappée et partagée entre scene.background et scene.environment pour éclairer les matériaux PBR.
- Régler scene.environmentIntensity séparément de la lumière solaire. La direction du soleil et les ombres gardent une source directionnelle unique; le fill secondaire reste sans ombres.
- Le ciel ne doit pas ajouter un dôme géométrique supplémentaire. Vérifier les reflets sur bois, pierre, métal, torchis et sol, et comparer p95/draw calls avant/après.
- Ne pas réintroduire un shader custom de sky sans reproduction du bug WebGL historique, test de perte/restauration et profiling sur WebGL2.
- L'environnement et les effets ne possèdent pas l'heure du jeu : utiliser ultérieurement un snapshot météo/horloge déterministe pour les transitions de lumière.


Le renderer effectif détermine tone mapping et espace de sortie. Les textures albedo/couleur doivent suivre sRGB; textures normales, roughness, metalness et AO sont des données sans conversion couleur. Éviter les lumières globales dupliquées dans chaque zone. Calibrer les caméras d'ombres sur l'espace jouable et mesurer les coûts.

## Performance

Réutiliser géométries/matériaux, utiliser `InstancedMesh` ou géométrie fusionnée pour les répétitions, LOD et culling sur les scènes denses. Aucun setState React permanent dans `useFrame`; éviter allocations à chaque frame. Les profils low/balanced/high doivent préserver la simulation et les affordances du joueur.

## Assets et lifecycle

GLB avec échelle, pivot, UV, matériaux et colliders documentés. KTX2/Basis, Draco ou Meshopt seulement si le chemin de décodage est configuré et testé. Respecter la propriété des ressources; un consommateur ne dispose pas un cache partagé. Tester la perte/restauration WebGL et transitions de zone.

## Règle d'autorité

La scène est une projection de l'état simulé. Les étals, palettes, balles, caisses et textiles visibles sont bornés par des quantités réelles. Les animations de production suivent un job et ne créent pas de marchandises.

## Validation visuelle

Captures avant/après avec mêmes caméra, résolution, DPR et profil. Consigner draw calls, triangles, frame time, textures et limites appareil. Le validateur GLB ne remplace pas la capture navigateur. Si les dépendances ou GPU manquent, documenter la limite et ne pas revendiquer la performance.

## Représentation des objets

Les meshes manipulables sont des projections des entités de monde. Le raycast transmet un ID métier stable ; une mesh instanciée ne peut pas attribuer une ressource par son seul nom. Prévoir variantes au sol, en pile, en main, équipé, dans chariot et installé sans duplication. Lire [physical-world-items-and-interactions](../physical-world-items-and-interactions/SKILL.md).

## Matrice universelle des items et automatisations

Consulter obligatoirement [`world-item-automation-matrix.md`](../../docs/architecture/world-item-automation-matrix.md) et appliquer le contrat backend et items physiques pour tout flux qui traverse ce domaine. Tout mesh/instance interactif doit mapper sa sélection vers `entityId`; le rendu optimise par instancing/LOD sans déplacer ou muter l’état métier.
