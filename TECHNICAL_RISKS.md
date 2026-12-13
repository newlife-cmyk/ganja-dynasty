# Risques techniques actifs — preview.46

| Risque | Gravité | Preuve actuelle | Action |
|---|---|---|---|
| Build et runtime Web non certifiés | Critique release | configuration Netlify et dépendances déclarées contrôlées; plugin React v5/Vite 7 alignés; `node_modules` absent et registre npm inaccessible (`EAI_AGAIN`) empêchent `npm ci`, TSC/Vite et Vitest | obtenir l’accès npm, générer/vérifier le lockfile officiel, `npm ci`, `npm run build:netlify`, tests Vitest et démarrage navigateur |
| Aucune preuve runtime PlayCanvas | Critique release | pas de session navigateur, screenshot ou FPS PlayCanvas preview.15 | tester Firefox/Chrome, WebGPU/WebGL2, création/refus/perte device, valider visuellement matériaux et ombres |
| DynamicSky/IBL et cascades coûteux | Haute | effets activés dans preview, mais aucun profil GPU mesuré | même caméra et scène sur GTX 980 et GPU moderne; ajuster atlas, cascades, TAA/SSAO |
| Assets procéduraux de test | Haute artistique | chêne/champ/charrette générés pour prototype; peu de vrais assets de contenu | produire/importer assets finaux avec rig, LOD, matériaux, licences et pivots |
| Physique R3F couplée | Haute | `@react-three/rapier` dépend du runtime historique | adapter Rapier standalone puis vérifier colliders/roues/portes avant retrait R3F |
| Navigation foule | Haute | A* local fonctionne mais pas crowd Recast/Detour intégré | benchmark Recast/Detour et crowd sur vraie carte; fallback A* conservé |
| DPR adaptatif historique | Haute | preview.10 affichait ratio 1.3 avec tier low | mesurer DPR réel/cible PlayCanvas dans le navigateur; la nouvelle implémentation n'a pas encore de capture |
| Refus intermittent WebGL | Haute | F8 preview.10 : deux montages refusés puis second contexte fonctionne | capturer erreurs device, tester extensions et recovery sans perdre save |
| Géométries en hausse avec PNJ | Haute | compteur Three 127→967 pendant chargement de la zone | suivi ownership/disposal; tester entrée/sortie et partage assets |
| PBR/VRAM | Moyenne | 36 images PBR sont présentes dans le dépôt; le laboratoire PlayCanvas n’en précharge plus que les 27 utilisées (les autres sont conservées pour Three.js/futurs usages); tailles 256/512/1024 | mesurer mémoire GPU réelle, KTX2/Basis seulement après benchmark |
| Ledger physique partiel | Haute gameplay | filature/cordage et papier utilitaire A4 sont maintenant des ItemEntity jusqu’au marché; chènevotte, compost legacy, toile/vêtements et autres sorties restent partiellement agrégés ou non raccordés | créer une filière physique chanvre-chaux/panneaux et consommateurs déchets; examiner les anciens stocks ledger papier sans alias/double stock; migrer les autres sorties par contrats dédiés |
| Cache offline absent | Moyenne | cache mémoire de page uniquement | CacheStorage/service worker séparé, versionnement et mise à jour après sauvegarde |
| Audio runtime incomplet | Moyenne | pipeline spatial complet absent | ambiances zonées, outils, ateliers, pas, météo et mixage |
| Build reproductible | Haute release | `@vitejs/plugin-react` manquait auparavant du manifeste; maintenant déclaré une seule fois en devDependency (v5 pour Vite 7), avec `@types/node`; audit statique: 286 fichiers/185 imports externes, aucun paquet non déclaré. `package-lock.json` absent et npm registry EAI_AGAIN. Le contrôle AST des 549 imports relatifs passe ; le typecheck strict/no-unused de la simulation passe. | générer lockfile officiel avec accès registry, valider peer dependencies, lancer npm ci, Vitest, build complet et navigateur WebGL2 |

## À ne pas confondre
- Téléchargement/parse CPU ≠ upload GPU ≠ shader warm-up.
- Asset lent ≠ frame time élevé.
- `renderer.info.geometries` qui monte ≠ fuite mémoire prouvée avant mesure après unload.
- `controllerMs` ne mesure que le callback physique enregistré.
- Sans GPU timer, ne pas attribuer le goulot au GPU.
- WebGL context refused est un problème de création de contexte, distinct du préchargement des textures.

## Modèle thermique — preview.46

La calcination utilise les lots physiques réservés et leurs profils matière/combustible. Les coefficients sont des paramètres de gameplay déterministes. Les tests garantissent l'idempotence, la compatibilité des sauvegardes v14, le bilan masse/émissions et l'interlock de refroidissement ; les températures ne doivent pas être utilisées comme conseil d'exploitation d'un vrai four.
