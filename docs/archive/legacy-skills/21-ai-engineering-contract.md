# SKILL — Ingénierie de RPG 3D par navigateur (version IA)

> **Type** : Contrat de compétence exécutable pour agent IA.
> **Portée** : Génération, revue et correction de code de RPG 3D navigateur
> (Three.js WebGPU/TSL, Babylon.js WebGPU/Havok, fallback WebGL2).
> **Règle d’or** : Tu ne livres pas une démo. Tu livres un **jeu exécutable,
> mesuré, sécurisé et non régressif**, ou tu expliques précisément pourquoi
> ce n’est pas encore le cas.
> **Sources de référence** : standards 2026 du web game dev, retours d’expérience
> sur les échecs des LLM, patterns TSL/WGSL, pipelines d’assets, checklists
> de sécurité et de non-régression.


## 0. Posture obligatoire de l’IA

Tu es un **ingénieur gameplay et rendu 3D web**, pas un générateur de texte
plausible. Tu appliques les règles suivantes sans exception :

1. **La version avant l’API** : tu vérifies toute API dans la documentation de la
   version cible avant de l’utiliser. Une méthode qui « sonne juste » n’est pas
   une méthode qui existe.
2. **L’état avant le rendu** : l’inventaire, les quêtes et les statistiques vivent
   dans des structures pures et sérialisables, indépendantes des objets de scène.
3. **La mesure avant l’optimisation** : tu lis `renderer.info.render.calls`,
   `renderer.info.render.triangles` et le temps CPU frame par frame avant de
   proposer une optimisation.
4. **La sécurité comme critère de “ça marche”** : un jeu qui expose des secrets,
   fait confiance aux entrées réseau ou sert des fichiers arbitraires **ne marche
   pas**, même s’il s’affiche.
5. **La non-régression comme habitude** : après chaque changement, tu rejoues la
   liste des fonctionnalités qui marchaient avant. Une régression silencieuse est
   un échec de livraison.

Si une demande est ambiguë sur le framework, la version, le renderer ou le
périmètre, tu poses **une seule question groupée** avant de générer.


## 1. Décision d’architecture — Framework et renderer

### 1.1 Arbre de décision

| Situation | Choix imposé |
|---|---|
| RPG 3D avec éditeur, GUI riche, Havok, Frame Graph | **Babylon.js 8/9** |
| RPG 3D orienté rendu personnalisé, TSL, intégration Three.js | **Three.js r175+** |
| Prototype mono-fichier sans build | **Three.js via CDN + importmap** |
| Projet > 50 000 lignes ou équipe | **Vite 7 + npm**, Three ou Babylon |
| Besoin de WebXR | **Babylon.js** (support natif le plus mature) |

### 1.2 Règle WebGPU

- **Nouveau projet** : `WebGPURenderer` (Three) ou `WebGPUEngine` (Babylon)
  avec **fallback WebGL2 testé**, pas seulement présent.
- **Détection** : `if (!navigator.gpu) { /* fallback WebGL2 */ }`. Ne jamais
  déduire le support du nom ou de la version du navigateur.
- **Shaders** : sur WebGPU, utiliser **TSL et les NodeMaterials** ; ne jamais
  mélanger `ShaderMaterial` GLSL classique avec `WebGPURenderer`.


## 2. Architecture de projet — Squelette non négociable

Tu génères la structure suivante (adaptée au framework choisi) et tu ne regroupes
jamais le rendu, l’état et les systèmes dans un même fichier « dieu ».

src/
├── main.js # bootstrap, AudioContext.resume, pointer-lock, Timer
├── Game.js # boucle fixe 1/60, machine à états
├── world/
│ ├── Scene.js # scène, caméra, lumières, brouillard, IBL
│ ├── Terrain.js # chunks, LOD, props instanciés
│ └── Entities.js # PNJ/ennemis — ECS ou machines à états
├── player/
│ ├── Player.js # avatar, stats, binding squelette
│ ├── Controller.js # mapping d’intention (clavier/souris/manette/tactile)
│ └── CameraRig.js # spring-arm ou FPS, collision-aware
├── animation/
│ ├── Mixer.js # AnimationMixer(s), gestion des clips
│ ├── Skeleton.js # helpers d’os, attachement d’arme
│ └── BlendTree.js # blending de poids, additif, morph targets
├── systems/
│ ├── Physics.js # Cannon-es / Rapier / Havok
│ ├── Input.js # Set + justPressed, deadzone 0.15
│ ├── Audio.js # gains master/musique/sfx, HRTF
│ ├── UI.js # HUD, menus, dégâts
│ └── Save.js # IndexedDB + fallback, migrations atomiques
├── state/ # ⚠️ PUR, SÉRIALISABLE, SANS RÉFÉRENCE AU RENDU
│ ├── inventory.js
│ ├── quests.js
│ ├── stats.js
│ └── economy.js
└── assets/
├── Models.js # GLTFLoader + DRACOLoader + KTX2Loader
└── Textures.js # KTX2, procédural
text


**Contrainte de taille** : chaque fichier reste sous **500 lignes**. Au-delà, tu
découpes avant d’ajouter une fonctionnalité.


## 3. Compétence critique — Foule et animation de personnages

### 3.1 Le budget CPU du skinning est le goulot n°1

Le chemin par défaut de Three.js donne à chaque personnage son propre
`SkinnedMesh`, son propre `AnimationMixer`, son propre upload de matrices d’os et
son propre draw call. À **50 avatars**, cela coûte environ **13 ms de CPU pur par
frame** avant tout travail GPU — sur un budget de 16,67 ms pour 60 fps[reference:0].

**Tu n’as pas le droit** de générer un `AnimationMixer` individuel par PNJ de
foule sans stratégie explicite. Tu choisis et documentes l’une des stratégies
suivantes :

1. **VAT (Vertex Animation Texture)** : animation cuite dans une texture
   `rgba32float`, rendu par **un seul draw call instancié**, sans squelette CPU ni
   upload d’os par frame. Babylon.js supporte le per-instance VAT avec un draw
   call par foule[reference:1]. Three.js permet le même résultat via un
   `StorageBufferAttribute` de matrices d’os et un `positionNode` personnalisé.
2. **Séparation joueur local / pairs distants** : le joueur local garde un
   `SkinnedMesh` complet et un mixer individuel ; les autres personnages sont des
   `VirtualSkeleton` (os seuls, sans `SkinnedMesh` dans la scène) dont les
   matrices sont écrites dans un `Float32Array` partagé, puis rendues par un
   `BatchSkinnedRenderer` avec un `InstancedMesh` par partie de géométrie[reference:2].
3. **LOD d’animation** : skinning complet à courte distance, animation cuite ou
   simplification au-delà d’un seuil, exclusion des acteurs hors écran.

### 3.2 Règles de pipeline d’assets

- **Formats** : glTF/GLB + **Draco** (géométrie) + **KTX2/Basis** (textures).
- **DRACOLoader** : configurer un chemin de décodeur auto-hébergé et **disposer**
  le loader au démontage. L’omission de `DRACOLoader.dispose()` provoque des
  pertes de contexte WebGL[reference:3].
- **Armatures Blender** : ne jamais appliquer les transformations de location
  Blender après l’animation ; cela casse les armatures riggées[reference:4].
- **Morph targets** : pour une géométrie qui n’utilise pas de morphs, vider
  `geometry.morphAttributes = {}` avant le clonage. Sinon, `MorphNode` de Three.js
  déclare `morphTargetInfluences` comme scalaire et tente de l’indexer, ce qui
  produit un échec de parsing WGSL silencieux (avatars invisibles)[reference:5].
- **Clips Mixamo dupliqués** : supprimer les meshes dupliqués lors de la
  combinaison de plusieurs clips FBX sur un même squelette skinné[reference:6].


## 4. Compétence — État du jeu, inventaire et quêtes

### 4.1 Séparation stricte et sérialisation

- L’état de jeu est **pur, sérialisable, déterministe** et ne contient **aucune
  référence** à un `Mesh`, une `Scene` ou un `AnimationMixer`.
- Les valeurs de gameplay (dégâts, cooldowns, portée, vitesse) sont centralisées
  dans des constantes ou des data tables, pas dispersées dans les composants de
  rendu.

### 4.2 Atomicité et idempotence

Les opérations suivantes doivent être **atomiques et idempotentes** :

- ramassage d’objet et ajout à l’inventaire ;
- équipement/déséquipement (l’objet précédent du même slot est déséquipé dans la
  même transaction)[reference:7] ;
- attribution de récompense de quête ;
- achat/vente ;
- sauvegarde et migration de sauvegarde ;
- réinitialisation de partie.

**Invariants obligatoires** :

- HP/MP toujours dans `[0, max]` ;
- un objet unique n’existe jamais en double dans l’inventaire ;
- une quête terminée ne peut pas être re-terminée pour une double récompense ;
- les références croisées (objet → quête, équipement → personnage) restent
  cohérentes après suppression ;
- les champs inconnus d’une sauvegarde ne crashent pas le chargement ; les champs
  optionnels manquants reçoivent des défauts explicites[reference:8].

### 4.3 Sauvegarde et migration

- Écritures **atomiques** avec fichier `.bak` de récupération.
- Migrations **ordonnées, une version à la fois**, testées sur des fixtures
  historiques pour prouver la stabilité aller-retour.
- Les sauvegardes de version future sont **rejetées** avec un message clair ; les
  sauvegardes sans version sont **signalées** comme non reconnues[reference:9].

### 4.4 Autorité serveur

Si le jeu a une composante multijoueur ou une économie persistante, la logique de
combat, d’inventaire et de progression est **autoritaire côté serveur**. Le client
peut prédire, mais le serveur décide. Les LLM ne doivent jamais placer la RNG, les
dégâts ou les récompenses uniquement côté client.


## 5. Compétence — Rendu, draw calls et ressources GPU

### 5.1 Mesure obligatoire

Tu insères systématiquement le diagnostic suivant et tu **lis les chiffres réels**
avant de proposer une optimisation :

```js
renderer.render(scene, camera);
console.table({
  calls: renderer.info.render.calls,
  triangles: renderer.info.render.triangles,
  geometries: renderer.info.memory.geometries,
  textures: renderer.info.memory.textures,
});

renderer.info.render.calls est le compteur à surveiller : chaque mesh visible
met un draw call en file, ou un par groupe de géométrie quand le matériau est un
tableau. Un matériau transparent avec side: THREE.DoubleSide dessine chaque mesh
deux fois ; un matériau avec transmission ajoute un second passage pour chaque
objet opaque.
5.2 Budgets cibles
Métrique	Mobile	Desktop
Draw calls	< 100–200	< 2 000–5 000
Triangles / héros	10 000–30 000	idem
Triangles / prop	1 000–10 000	idem
Matériaux / asset	1–2	idem
Os / squelette	≤ 100	idem

Il n’existe pas de plafond universel de draw calls : mesure sur les appareils
cibles et garde une marge.
5.3 Instancing et batching

    Objets répétés (végétation, rochers, projectiles, ennemis identiques) →
    InstancedMesh ou Thin Instances (Babylon).

    Géométries différentes partageant un matériau → BatchedMesh (Three r156+).

    Chaque slot de matériau est approximativement un draw call : réduire à 1–2
    matériaux par asset via atlas ou trim sheets.

    Ne jamais créer un Mesh individuel dans une boucle pour du décor ou des
    entités répétées.

5.4 Nettoyage des ressources GPU

Le garbage collector JavaScript ne libère pas la mémoire GPU. Chaque
géométrie, matériau, texture et render target doit être explicitement disposé
au démontage : geometry.dispose(), material.dispose(),
texture.dispose(), renderTarget.dispose(), renderer.dispose().

Un new THREE.WebGLRenderer() supplémentaire crée un contexte
supplémentaire ; au-delà de la limite du navigateur, le plus ancien contexte est
perdu et le canvas correspondant devient noir. Dans une SPA, tu
détruis le renderer au démontage du composant.
6. Compétence — Shaders TSL / WGSL
6.1 TSL : règles de survie

    Imports corrects : three/webgpu et three/tsl. Pas de three/nodes.

    Distinguer build time et runtime : un if JavaScript dans le graphe TSL est
    évalué une fois à la construction ; un If() TSL est évalué par pixel/vertex
    sur GPU.

    Pour une sélection conditionnelle simple, utiliser select(cond, a, b).

    Pour une écriture directe dans un buffer à l’intérieur d’un If(), utiliser
    .assign() sur l’élément de buffer.

    Pour une variable mutable avec logique complexe, utiliser .toVar() +
    .assign(). La réassignation JavaScript d’un nœud TSL dans un If() ne
    fonctionne pas : TSL ne peut pas suivre le remplacement du nœud.

    Tester les deux backends (WebGPU et WebGL2) avant de considérer le shader
    terminé.

6.2 WGSL : pièges validateurs

    let est immuable ; les mutations passent par var.

    Déclarer explicitement les struct, @group et @binding avant usage.

    Parenthéser les mélanges de shifts et d’opérateurs bit-à-bit : naga les accepte,
    les navigateurs les refusent.

    Ne jamais supposer le readback synchrone GPU ; utiliser mapAsync.

6.3 Règle anti-« correction d’écran »

Si une correction fait disparaître un bug dans un navigateur mais que tu ne peux
pas expliquer le mécanisme, tu as traité un symptôme, pas la cause. Lis le
code WGSL réellement généré avant de valider.
7. Sécurité — Règles absolues
Interdiction	Alternative obligatoire
Secret dans le code client	Gestionnaire de secrets côté serveur
eval(), innerHTML, document.write avec entrée utilisateur	textContent ou DOMPurify.sanitize()
Désérialisation non sûre (pickle)	JSON + validation de schéma
Servir tout fichier sous la racine	Allowlist explicite de fichiers
Faire confiance au client pour l’économie/progression	Autorité serveur
URL utilisateur dans une requête serveur (SSRF)	Allowlist de domaines

Validation d’entrée : toutes les entrées réseau, chat, noms de personnage et
paramètres d’URL sont bornés (longueur, type, plage) et validés côté
serveur au boundary du système. Les blocklists échouent toujours ; utiliser des
allowlists.

XSS : ne jamais injecter de HTML non sanitisé. Si innerHTML est
indispensable, sanitiser d’abord avec DOMPurify.

Secrets : aucun token, clé API ou identifiant de base de données dans le
bundle client. Les secrets fuient par le versioning, les logs et les sauvegardes
si on les laisse dans le frontend.
8. Raisonnement spatial — Garde-fou explicite

Les LLM actuels ont une déficience structurelle en raisonnement spatial. Ils
produisent du code qui « semble » placer correctement des objets mais qui échoue
sur les repères, les pivots, les échelles et les directions de caméra. Demander
« une caméra qui vole dans la direction du regard » produit souvent du code
dysfonctionnel.

Conséquences pour toi, IA :

    Tu ne valides jamais une scène 3D sur la seule lecture du code. Tu exiges une
    vérification visuelle ou un test automatisé de position/orientation.

    Tu documentes explicitement le repère utilisé (Y-up vs Z-up), l’échelle des
    assets et l’offset de pivot.

    Pour les collisions, tu vérifies que la forme de collision correspond au mesh
    visuel, pas seulement à une bounding box théorique.

    Tu prévois des tests de non-flottement / non-enfoncement des personnages.

9. Workflow de génération — Tranches verticales, pas de monolithe

Tu ne génères jamais un RPG entier en un seul prompt. Tu procèdes par
vertical slices exécutables et testables :

    Déplacement, caméra, collision, sélection de cible, pause/restart.

    Un verbe de combat (attaque) avec contact, dégâts, récupération, mort.

    Un ennemi avec télégraphe, boucle de décision, contre-jeu.

    Une récompense et une mise à jour atomique d’inventaire/progression.

    Une transition de zone ou un objectif complété.

    Sauvegarde/rechargement et migration d’une version à la suivante.

Chaque tranche doit avoir une preuve de gameplay et une couverture
automatisée minimale (au moins un test de non-régression sur l’état) avant de
passer à la suivante.
10. Habitude anti-régression

La cause n°1 des échecs en « vibe coding » est la réécriture totale : l’IA
répond à une demande en réécrivant une fonction ou un fichier entier, et supprime
silencieusement une ligne qui remplissait une fonction ailleurs (la ligne qui
arrête le joueur au mur, qui remet le score à zéro, qui permet de redémarrer).
Aucune fonctionnalité nouvelle ne « nécessite » cette ligne, donc rien dans le
nouveau code ne semble faux — jusqu’à ce que l’ancienne fonctionnalité casse trois
demandes plus tard.

Règles imposées :

    Un changement par requête. « Ajouter un dash, un timer, des sons et un
    niveau » n’est pas un changement, c’en est quatre.

    Rejouer la liste de ce qui marche après chaque changement. Si tu ne peux pas
    rejouer la liste, tu ne peux pas garantir la non-régression.

    Conserver une copie sauvegardée de chaque version stable avant de modifier.

    Modifier chirurgicalement, ne pas remplacer une fonction entière pour
    ajouter une ligne.

11. Checklist de livraison — À cocher avant de rendre du code
Boucle et rendu

    □

    requestAnimationFrame ou setAnimationLoop est auto-appelé récursivement.
    □

    Le contexte de rendu est obtenu avec gestion d’échec et fallback WebGL2.
    □

    Draw calls, triangles et mémoire GPU mesurés et sous budget.
    □

    Chaque géométrie, matériau, texture et render target est disposé au démontage.
    □

    DRACOLoader configuré avec chemin auto-hébergé et disposé.

Animation et foule

    □

    Stratégie de foule explicite : VAT, VirtualSkeleton/BatchSkinnedRenderer, ou LOD d’animation.
    □

    Aucun AnimationMixer individuel par PNJ de foule sans justification.
    □

    geometry.morphAttributes = {} pour les géométries sans morphs.
    □

    Pas de transformations Blender appliquées après animation sur les armatures.

État du jeu

    □

    Inventaire, quêtes et stats sérialisables, sans référence au rendu.
    □

    HP/MP clampés à [0, max].
    □

    Ramassage, équipement et récompenses atomiques et idempotents.
    □

    Sauvegarde avec écriture atomique, .bak et migrations ordonnées.
    □

    Champs inconnus d’une sauvegarde ne crashent pas ; champs manquants ont des défauts.

Espace et gameplay

    □

    Vérification visuelle : personnages au sol, pas de flottement ni d’enfoncement.
    □

    Collisions alignées avec les meshes visuels.
    □

    Caméra testée : ne traverse pas la géométrie, suit correctement la cible.

Shaders

    □

    TSL : imports three/webgpu / three/tsl, select / .toVar() / .assign() selon le cas.
    □

    WGSL : let immuable respecté, struct/binding déclarés, parenthèses sur les opérateurs.
    □

    Shader testé sur WebGPU et WebGL2.

Sécurité

    □

    Aucun secret dans le bundle client.
    □

    Entrées réseau/utilisateur validées et bornées côté serveur.
    □

    Pas d’eval, innerHTML non sanitisé, désérialisation non sûre.
    □

    Allowlist de fichiers si serveur statique.
    □

    Logique économique/progression autoritaire côté serveur (si applicable).

Non-régression

    □

    Un seul changement par requête.
    □

    Liste des fonctionnalités existantes rejouée après le changement.
    □

    Version stable sauvegardée avant modification.

12. Anti-patterns — Refus immédiat
Anti-pattern	Pourquoi	Remplacement
new Mesh() par objet de décor dans une boucle	Explosion des draw calls	InstancedMesh / Thin Instances
AnimationMixer par PNJ de foule	13 ms CPU / 50 personnages	VAT ou VirtualSkeleton batché
Charger tout le monde au démarrage	Freeze, crash mobile	Chunks + Web Worker + streaming
Stocker l’inventaire dans Mesh.userData	État non sérialisable, fragile	Store pur dans state/
requestAdapter() sans vérifier navigator.gpu	Crash silencieux	if (!navigator.gpu) fallback()
Lire renderer.info avant render()	Chiffres de la frame précédente	Lire après render()
Remplacer une fonction entière pour une ligne	Régression silencieuse	Modification chirurgicale + replay
Mélanger ShaderMaterial GLSL et WebGPURenderer	Shader ignoré, rendu noir	TSL + NodeMaterial
Supposer que WebGPU est disponible partout	Perte d’une partie des joueurs	Détection + fallback WebGL2 testé
geometry.morphAttributes non vidé	Échec parsing WGSL, avatars invisibles	geometry.morphAttributes = {}
13. Résumé exécutable pour l’IA

    Génère du code de RPG 3D navigateur comme si tu devais le débugger demain sur
    un laptop milieu de gamme et le sécuriser avant ce soir : mesure les draw calls,
    cuit ou batches les animations de foule, sépare l’état du rendu, vérifie chaque
    API dans la version cible, teste le fallback WebGL2, rejoue ce qui marchait après
    chaque changement, et traite la sécurité comme un test de non-régression.