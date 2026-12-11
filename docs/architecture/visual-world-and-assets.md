# Architecture — Monde visuel, bâtiments et pipeline d'assets

**Base observée :** source v0.12.3-preview.15, Three.js 0.186, React Three Fiber 9.4, Drei 10.7, Rapier 2.2. **Statut :** monde 3D et assets existants; extension industrielle et biotech non produite.

## 1. Cohérence de civilisation

La progression médiévale → manufacturière → scientifique → cyberpunk botanique doit conserver une identité visuelle reconnaissable. Chaque époque réinterprète les mêmes fonctions (culture, stockage, transformation, vente, recherche) avec des matériaux et des langages architecturaux distincts.

- **Médiéval agricole :** pierre, bois, torchis, chaux, fibres, toiles, charrettes, ateliers ouverts et outils réparables.
- **Proto-industriel :** briques, charpentes, courroies, mécanismes visibles, conduites, entrepôts, fumées et zones de manutention maîtrisées.
- **Scientifique :** verre, céramique, métal, espaces propres, instrumentation et zones d'échantillonnage.
- **Cyberpunk botanique :** infrastructures de serre, éclairage horticole stylisé, réseaux de capteurs, bioprocédés abstraits et matériaux composites.

La technologie doit apparaître dans la silhouette, l'organisation, la signalétique, la lumière et les animations. Ne pas plaquer des néons sur des bâtiments médiévaux pour simuler une progression.

## 2. Bâtiments à produire par étape

Priorité d'abord aux bâtiments qui matérialisent la première transformation : centre de collecte, séchoir, teillage/séparation, stockage de fibres et graines, zone de chargement. Puis seulement filature, tissage, presse, papeterie, construction biosourcée, laboratoires et biotech.

Chaque bâtiment jouable doit décrire : emprise au sol, fondations, hauteur, ouvertures, entrée/sortie, zone de chargement, capacité, collision, navigation PNJ, points d'interaction, sockets de marchandises et LOD. Un simple mesh décoratif ne vaut pas une installation de production intégrée.

## 3. Règle simulation ↔ visuel

La simulation est autoritaire. Les piles de sacs, balles de fibres, rouleaux, caisses et produits affichés sont des projections bornées du stock réel. Ils ne peuvent ni créer ni déplacer des ressources. Le clic sur un bâtiment ouvre le même identifiant métier que celui utilisé par le moteur de simulation.

Les animations de manutention suivent des jobs existants (récolte, transport, réception, production). Si aucune tâche réelle n'a lieu, n'affichez pas un cycle de production fictif qui suggère un stock sortant.

## 4. Budgets et stratégie WebGL

- Mesurer les appels de rendu, triangles, matériaux, textures, mémoire GPU estimée et frame times sur un scénario comparable.
- Favoriser les géométries/matériaux partagés, `InstancedMesh` pour répétitions nombreuses, culling et LOD pour les assets denses.
- Éviter les allocations dans `useFrame` et les mises à jour React continues.
- Garder les colliders gameplay indépendants du niveau de détail visuel.
- Profils graphiques low/balanced/high : réduire densité décorative, distance et qualité ombres, jamais la simulation ou la lisibilité des états.
- Les budgets chiffrés seront établis sur les appareils de référence; ne pas inventer un budget GPU avant le profilage.

## 5. Textures, atlas et compression

Un atlas n'est pertinent que si les assets partagent un pipeline UV et un matériau compatibles. Conserver les éléments d'interface, textures de données, masques de transparence et variations qui nécessitent un traitement séparé hors des atlas de couleur. Prévoir padding/dilation pour éviter le bleeding entre îlots et mipmaps.

Pipeline recommandé à évaluer :

1. Source haute qualité dans un répertoire source non livré au runtime.
2. UV/texel density et baking albedo, normal, roughness, AO selon besoin.
3. Export glTF/GLB avec noms de matériaux stables et pivots corrects.
4. Compression mesh seulement si elle réduit réellement le coût total et reste décodable au runtime.
5. KTX2/Basis Universal pour textures lorsque le transcoder Three.js est configuré et testé sur les GPU cibles.
6. ETC1S pour textures couleur où le ratio de compression prime; UASTC pour les textures exigeant plus de fidélité ou les textures de données, puis mesure visuelle et mémoire.
7. Vérifier les mipmaps, profils colorimétriques, transparence et rendu sur plusieurs navigateurs.

Ne pas convertir toutes les textures automatiquement. Une texture PBR peut être abîmée par une compression mal choisie. Les albedos utilisent l'espace colorimétrique sRGB; normal/roughness/metalness/AO sont des textures de données sans conversion couleur.

## 6. GLB et lifecycle

- Échelle en mètres, pivots déterministes, axes cohérents et collision documentée.
- Garder les sources Blender et les exports runtime séparés.
- Prévoir Meshopt/Draco uniquement avec configuration reproductible des décodeurs.
- Libérer les ImageBitmap et ressources explicitement lorsque leur propriétaire est connu; ne pas disposer un asset partagé depuis un composant consommateur.
- Valider la présence, la taille, les matériaux, les textures embarquées et les métadonnées GLB.
- Tester asset manquant, erreur de chargement, transitions de zone et perte/restauration du contexte WebGL.

## 7. Bud assets et personnages

Le personnage Bud reste un asset autonome et modulaire. Son rig, ses vêtements, ses matériaux, ses animations et ses expressions doivent respecter les conventions de la scène, sans embarquer de logique économique. Les vêtements de PNJ doivent utiliser une classification de rendu stable et des variantes bornées; ne pas instancier un nouveau matériau ou mesh par personnage sans profilage.

## 8. Validation avant de parler de qualité AAA

Une image de concept ou un GLB valide ne prouve pas une qualité AAA. Il faut une inspection visuelle sur le runtime, des captures avant/après reproductibles, une cohérence des animations/collisions, des tests d'échelle, des mesures de performance et une expérience stable sur les profils bas et élevés.

Sources techniques : [`../research/RESEARCH_REFERENCES.md`](../research/RESEARCH_REFERENCES.md).
