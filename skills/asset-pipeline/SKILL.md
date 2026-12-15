---
name: asset-pipeline
description: "À utiliser pour créer, exporter, compresser, valider ou intégrer des assets 3D et textures dans GANJA DYNASTY, y compris Blender, GLB, PBR, atlases, LOD et KTX2."
---

# Pipeline d'assets

## Contrats

Lire `../../docs/architecture/visual-world-and-assets.md`, les conventions sources sous `public/` et `src/`, puis le skill `../world-rendering-and-performance/SKILL.md`.

## Processus reproductible

1. Source Blender séparée de l'export runtime.
2. Échelle en mètres, pivots, axes, UV, noms de matériaux et collision documentés.
3. Baking PBR validé; albedo/couleur en sRGB, textures data en NoColorSpace.
4. Export GLB et validation de structure, matériaux, textures intégrées, dimensions et limites.
5. Compression optionnelle uniquement si le runtime dispose du bon décodeur et qu'une comparaison visuelle/mémoire a été faite.
6. Captures de rendu sur la scène réelle et test des profils graphiques.

## Textures

KTX2/Basis Universal est une option de livraison, pas une obligation automatique. ETC1S et UASTC n'ont pas le même profil; choisir selon le contenu (couleur, normal, texture de données) et mesurer le rendu. Les atlas nécessitent UV, padding, mipmaps et politique de variation communs.

## Interdictions

Ne pas déclarer « AAA » sur la base d'un nombre de polygones, d'un rendu conceptuel ou d'un GLB valide. Ne pas créer un atlas géant sans mesure de mémoire/streaming. Ne pas libérer des ressources partagées depuis un composant qui ne les possède pas.

## Contrat runtime des assets d'objets

Chaque modèle d'objet manipulable est référencé par un `visualProfileId` lié à un `entityId` runtime. Le GLB ne porte pas la vérité d'inventaire : son collider/raycast identifie une entité et émet une commande validée. Les modèles instanciés gardent le mapping instance graphique → IDs métier. Vérifier pivots, sockets, collision, LOD et variantes de stockage/portage. Lire [physical-world-items-and-interactions](../physical-world-items-and-interactions/SKILL.md).

## Matrice universelle des items et automatisations

Consulter obligatoirement [`world-item-automation-matrix.md`](../../docs/architecture/world-item-automation-matrix.md) et appliquer le contrat backend et items physiques pour tout flux qui traverse ce domaine. Chaque asset interactif doit posséder un `visualProfileId` stable relié au `definitionId` et à l’ID runtime ; GLB/collider/pivot/sockets ne créent aucun item ni stock.


## Qualité, provenance et reproductibilité des assets — fusion du pack GPT

Conserver la source intacte et consigner son origine, sa licence et son SHA-256. Inspecter le modèle, UV, matériaux, skinning, morph targets et animations avant de le modifier. Les opérations d'optimisation sont exécutées sur une copie avec versions d'outils épinglées ; enregistrer options, extensions, dimensions, tailles avant/après et empreintes.

Utiliser glTF Transform/Khronos Validator seulement si installés et compatibles avec les assets et l'export attendu. Vérifier les extensions réellement supportées par PlayCanvas et configurer les décodeurs correspondants. Ne jamais simplifier un mesh skinné ou des morph targets sans validation de la déformation et des poses. Si l'environnement GPT/GitHub ne peut pas exécuter les outils d'assets, préparer le script/pipeline mais marquer l'inspection et la validation runtime comme non exécutées.
