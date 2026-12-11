# Végétation procédurale et textiles des habitants

- Les plants de serre utilisent un lot InstancedMesh unique pour les folioles. La capacité est exactement `plants.length * 5`, et `count` est synchronisé après génération.
- `plantGeometry.ts` produit une foliole pointue avec UV, pli médian et normales calculées ; le matériau feuille est double-face afin de rester visible depuis les deux côtés.
- Les couleurs d'instances varient de façon déterministe sans créer de matériaux par feuille. Chaque champ crée ses géométries et matériaux avec `useMemo` afin que le cycle de vie des ressources reste lié au champ et ne contamine pas les autres scènes.
- Les avatars utilisent `hempLinenMaterial` pour les étoffes. Chaque couleur de métier teinte un clone du matériau et conserve les maps albedo, roughness et bump. Les accessoires bois/cuir réutilisent les maps bois PBR.
- Mara et Ilyes partagent le même pipeline textile/procédural afin d'éviter les personnages plats et unis dans Serre 7.
- Les tests `plantGeometry.test.ts` vérifient le maillage, les bornes, UV et normales.
