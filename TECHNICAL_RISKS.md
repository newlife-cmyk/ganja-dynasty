# Risques techniques actifs — preview.15

| Risque | Gravité | Preuve actuelle | Action |
|---|---|---|---|
| Migration PlayCanvas non compilée | Critique release | code et audits statiques ajoutés; `vitest` absent et TSC résout `zustand` comme module manquant faute de dépendances locales | `npm ci`, TSC/Vite, Vitest, correction des erreurs TS/API avant déploiement |
| Aucune preuve runtime PlayCanvas | Critique release | pas de session navigateur, screenshot ou FPS PlayCanvas preview.15 | tester Firefox/Chrome, WebGPU/WebGL2, création/refus/perte device, valider visuellement matériaux et ombres |
| DynamicSky/IBL et cascades coûteux | Haute | effets activés dans preview, mais aucun profil GPU mesuré | même caméra et scène sur GTX 980 et GPU moderne; ajuster atlas, cascades, TAA/SSAO |
| Assets procéduraux de test | Haute artistique | chêne/champ/charrette générés pour prototype; peu de vrais assets de contenu | produire/importer assets finaux avec rig, LOD, matériaux, licences et pivots |
| Physique R3F couplée | Haute | `@react-three/rapier` dépend du runtime historique | adapter Rapier standalone puis vérifier colliders/roues/portes avant retrait R3F |
| Navigation foule | Haute | A* local fonctionne mais pas crowd Recast/Detour intégré | benchmark Recast/Detour et crowd sur vraie carte; fallback A* conservé |
| DPR adaptatif historique | Haute | preview.10 affichait ratio 1.3 avec tier low | mesurer DPR réel/cible PlayCanvas dans le navigateur; la nouvelle implémentation n'a pas encore de capture |
| Refus intermittent WebGL | Haute | F8 preview.10 : deux montages refusés puis second contexte fonctionne | capturer erreurs device, tester extensions et recovery sans perdre save |
| Géométries en hausse avec PNJ | Haute | compteur Three 127→967 pendant chargement de la zone | suivi ownership/disposal; tester entrée/sortie et partage assets |
| PBR/VRAM | Moyenne | 36 images PBR locales; tailles 256/512/1024; preview charge tous les maps | mesurer mémoire GPU réelle, KTX2/Basis seulement après benchmark |
| Ledger physique partiel | Haute gameplay | filature/cordage et papier utilitaire A4 sont maintenant des ItemEntity jusqu’au marché; chènevotte, compost legacy, toile/vêtements et autres sorties restent partiellement agrégés ou non raccordés | créer une filière physique chanvre-chaux/panneaux et consommateurs déchets; examiner les anciens stocks ledger papier sans alias/double stock; migrer les autres sorties par contrats dédiés |
| Cache offline absent | Moyenne | cache mémoire de page uniquement | CacheStorage/service worker séparé, versionnement et mise à jour après sauvegarde |
| Audio runtime incomplet | Moyenne | pipeline spatial complet absent | ambiances zonées, outils, ateliers, pas, météo et mixage |
| Build reproductible | Haute release | `package-lock.json` absent; npm install a expiré/EAI_AGAIN | générer lockfile avec versions exactes, utiliser npm ci |

## À ne pas confondre
- Téléchargement/parse CPU ≠ upload GPU ≠ shader warm-up.
- Asset lent ≠ frame time élevé.
- `renderer.info.geometries` qui monte ≠ fuite mémoire prouvée avant mesure après unload.
- `controllerMs` ne mesure que le callback physique enregistré.
- Sans GPU timer, ne pas attribuer le goulot au GPU.
- WebGL context refused est un problème de création de contexte, distinct du préchargement des textures.
