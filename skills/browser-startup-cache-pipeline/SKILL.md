---
name: browser-startup-cache-pipeline
description: Concevoir et valider le préchargement mémoire des modules, modèles, textures, interface et shaders d'un jeu Three.js navigateur avant de libérer le gameplay.
---

# Browser startup and cache pipeline

## Objectif
Ne pas faire entrer le joueur dans un monde dont les zones jouables ou les assets courants sont encore en téléchargement/décodage. Séparer cache mémoire de session, cache navigateur HTTP, CacheStorage offline, upload GPU et compilation des shaders.

## Les cinq couches
1. **Code** : importer les modules des zones et features accessibles. Conserver un manifeste clair des chunks lazy.
2. **Ressources réseau** : manifestes versionnés d'URL locales et dépendances glTF ; limiter le parallélisme si le réseau sature.
3. **Décodage/cache mémoire** : utiliser les mêmes loaders/cache keys que les composants (`useTexture.preload`, `useGLTF.preload`, `useLoader`), attendre le gestionnaire de chargement, décoder images et polices.
4. **GPU/renderer** : ne pas confondre objet en cache CPU avec texture uploadée GPU ; créer le Canvas après préparation mémoire, précompiler avec `renderer.compileAsync(scene,camera)` quand scène, lumières et environnement sont définis, effectuer quelques frames de warm-up.
5. **Offline** : CacheStorage/Workbox via service worker est une couche persistante facultative ; elle n'est pas équivalente au cache Drei. La stratégie d'update doit éviter une perte de sauvegarde ou un rechargement pendant la partie.

## Politique de manifeste
- Précharger **tout le contenu actuellement jouable**, pas tous les assets inutilisés ni le contenu futur non activé.
- Regrouper les textures exactement comme les appels `useTexture([...urls])` des composants consommateurs pour partager la même clé de cache.
- Modèles glTF : inclure les fichiers externes et images référencées ; si des images sont intégrées, vérifier leur nombre/poids dans l'audit GLB.
- Logo, icônes et polices réellement utilisées : fetch + decode ; polices distantes avec timeout/fallback.
- Le manifeste doit être central, auditable et couvrir les chemins locaux présents.

## Barrière de démarrage
`idle → loading → ready | ready-degraded`. Aucun Canvas interactif avant `ready`. En cas de fail/timeout, rester bloqué et proposer explicitement un retry ou un mode dégradé. Ne jamais prétendre que les erreurs sont « prêtes » silencieusement. La progression inclut les tracks code, assets et DOM.

## Mémoire et libération
- `useLoader`/Drei réutilisent les ressources chargées ; ne pas créer un loader indépendant pour précharger la même ressource.
- Ne pas `dispose()` une géométrie/matériau/texture partagé par le cache global tant que des composants peuvent l'utiliser.
- Attribuer une propriété claire aux ressources dynamiques propres à une zone, et disposer lors du démontage seulement les ressources owned par cette zone.
- Compter `renderer.info.memory.geometries` et `textures` avant/pendant/après transition ; comparer les valeurs stables après démontage avant de déclarer une fuite.
- Les bitmaps glTF peuvent avoir des exigences de libération spécifiques ; vérifier la documentation de Three et le loader utilisé.

## Sécurité de démarrage WebGL
Le préchargement ne crée pas ni ne garantit un contexte WebGL. Un refus de contexte (`webgl disabled`, limite de contextes ou driver) est un défaut distinct. Utiliser un fallback HTML accessible, récupérer avec un retry contrôlé, éviter de créer plusieurs Canvas et enregistrer le diagnostic sans boucler en continu.

## Validation
- Assert manifeste, chemins, ressources intégrées, progression, échecs et timeout.
- Vérifier que les chunks de chaque zone sont déjà importés avant transition.
- Vérifier que les touches de gameplay restent bloquées jusqu'après warm-up.
- F8 : aucune ressource active tardive au premier parcours, zéro erreur attendue.
- F3 : relever renderer pixel ratio réel ; comparer p50/p95 et compteurs sur parcours identique.
- Tester navigateur cache froid et cache chaud séparément.

## Piste hors-ligne
Pour une extension offline, évaluer `vite-plugin-pwa` + Workbox `injectManifest`, manifestes par version et prompt d'update. Ne pas ajouter de service worker au flux de préchargement mémoire tant que le versioning et la conservation des saves ne sont pas définis.

## À lire dans Ganja Dynasty
- `MEMORY.md`, `NEXT_TASK.md`
- `src/systems/assets/worldAssetManifest.ts`
- `src/systems/assets/preloadGameAssets.ts`, `preloadWorldModules.ts`, `preloadDomAssets.ts`, `startupPreloader.ts`
- `src/ui/App.tsx`, `src/ui/AssetLoadingScreen.tsx`
- `tools/verify-startup-preload.mjs`, `tools/verify-runtime-diagnostics.mjs`

## Matrice universelle des items et automatisations

Consulter obligatoirement [`world-item-automation-matrix.md`](../../docs/architecture/world-item-automation-matrix.md) et appliquer le contrat backend et items physiques pour tout flux qui traverse ce domaine. Les manifests préchargent les assets des items réellement présents/proches ; cache et LOD ne modifient pas l’existence, la quantité ou la localisation métier.
