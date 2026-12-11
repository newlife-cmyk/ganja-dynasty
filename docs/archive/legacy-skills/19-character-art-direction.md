# SKILL 19 — Direction artistique des personnages

## Bud : référence non négociable
Les références maîtres sont `references/character/bud-closeup.webp` et `references/character/bud-full-body.webp`.

Bud est une petite mascotte à tête de cannabis : sa tête est entièrement une grosse fleur compacte, texturée par des calices et des feuilles. Son visage est intégré directement dans cette fleur. Il porte un casque audio noir à emblèmes verts, un sweat noir avec logo vert, de petits membres végétalisés et des baskets noires/vertes. La tête reste nettement plus volumineuse que le corps.

Ne jamais le transformer en humain avec bonnet, masque ou tête humaine. Ne pas remplacer ses jambes par du roulis : les images montrent un petit corps bipède avec bras et jambes.

## Proportions de départ
- hauteur de référence de Bud : 1,22 m selon `systems/assets/scaleContract.ts` ;
- hauteur adulte humaine de comparaison : environ 1,75 m ;
- tête fleur + casque : élément dominant de la silhouette ;
- torse court sous la tête ;
- jambes courtes, chaussures volontairement généreuses.

Les valeurs sont des cibles de modélisation initiales et doivent être validées sur la bounding box du modèle final.

## Qualité matière
- fleur : cœur organique légèrement lobé, grappes de calices superposées, bractées, variations naturelles de verts, pistils ambrés, micro-relief et trichomes réellement posés sur les calices ;
- peau végétale : roughness élevée, variations de teinte, pas d'effet plastique ;
- feuilles : feuilles composées, folioles lancéolées dentelées, nervure centrale et nervures secondaires ;
- casque : plastique noir satiné, coussinets et pièces métalliques distinctes ;
- sweat : tissu noir mat, capuche arrière, col, poche arrondie, coutures, plis, cordons et poignets ;
- chaussures : volume arrondi, caoutchouc, empiècement de pointe, languette, lacets croisés et semelle multicouche.

## Modélisation et rig
Conserver des boucles propres pour paupières, bouche, joues, épaules, coudes, poignets, genoux et chevilles. Le mesh haute densité ne doit pas être la seule stratégie : LOD, normales et textures doivent préserver les détails à distance.

## Statut de production
La version 0.9.8 utilise une construction procédurale Three.js plus dense : 76 grappes de calices, 304 bractées, 1 520 trichomes, 228 pistils et sept feuilles composées instanciées. Les folioles et les tiges de couronne sont batchées; les textures fleur/feuille sont générées procéduralement. Ce n'est toujours pas un sculpt haute résolution, un atlas PBR scanné, un mesh retopologisé ni un fichier GLB final avec rig avancé.

## Budget et règles de rendu
- Garder les détails répétés en `InstancedMesh` : ne pas remplacer les 76 grappes, 304 bractées, trichomes, pistils ou folioles par des meshes React indépendants.
- Garder le nombre de textures et de matériaux partagé; les couleurs d'instance assurent les variations par organe.
- Les trichomes doivent se trouver sur la surface externe des grappes, pas sur le cœur sphérique caché à l'intérieur.
- Réserver le visage : les calices, pistils et trichomes ne doivent pas traverser les globes, sourcils, paupières ou bouche.
- Maintenir les fichiers sous 500 lignes; séparer distribution botanique, géométries, matériaux et assemblage du personnage.

## Limites à vérifier
- Comparer le rendu frontal et trois-quarts à `bud-closeup.webp` et `bud-full-body.webp` après lancement navigateur.
- Mesurer réellement calls/triangles/mémoire via F3; les budgets ne sont pas prouvés par le seul nombre d'instances.
- Les textures sont procédurales 256×256, pas des textures scannées; aucune validation de photoréalisme n'est revendiquée sans rendu visuel.
