# Rapport de build — GANJA DYNASTY v0.12.2-preview.4

**Date :** 10 décembre 2026  
**Package :** `0.12.2-preview.4`  
**Sauvegarde :** `SAVE_VERSION = 14` (inchangée)  
**Canal :** preview — non stable  
**Base :** source de travail `0.12.2-preview.3`, avec correctifs issus du log Netlify fourni pour la preview.2.

## 1. Objectif de cette passe

Corriger les erreurs TypeScript vues dans le vrai pipeline Netlify de la preview.2, conserver la instrumentation de benchmark navigateur introduite dans la branche preview.3 et réaligner les métadonnées actives sur la version effectivement livrée.

Le log Netlify fourni confirme que Node 24.24.0 / npm 11.21.3 a installé 169 paquets et lancé `npm run build` (`tsc -b && vite build`). Le build a échoué pendant `tsc -b`, avant l'étape Vite. Les erreurs de compilation identifiées ont été corrigées dans le code source de cette preview :

- Propriétés `rotation` placées sur des éléments `<cylinderGeometry>` au lieu du parent `<mesh>` dans `VillagerAvatar.tsx` et `BasseRiveQuarter.tsx` : rotation déplacée sur le mesh.
- `roadAnisotropy` utilisée hors de sa portée dans `RoadJunctionAprons` : le composant calcule maintenant son propre profil à partir des capacités réelles du renderer, comme `RoadPbrSurface`.
- `roofColor` absent du type local `HempHouse` de `GreenDistrict.tsx` : l'interface locale accepte désormais `roofColor` et le transmet au composant partagé `DetailedHempHouse`.
- Import / variables TypeScript inutilisés : retrait de `isPhysicalWorkshopOutput`, `sawAvailableStock`, du calcul `WorkshopYardActivity` non consommé dans `BasseRiveQuarter`, de `isVillageWalkablePoint`, des anciennes géométries de toiture et du composant décoratif `WaterMill` jamais monté dans la scène.
- `morphAttributes.position` et `.normal` sont désormais vérifiés avant d'être indexés dans `budMouth.test.ts`.
- Les fixtures de `materialLots.test.ts` fournissent le champ requis `createdDay`.
- Les tests de migration utilisent un chaînage optionnel sur `economy`, qui est optionnel dans le type de sauvegarde.

Le contrat visuel des maisons reste `roofColor` ; le correctif n'a pas modifié les couleurs ou la géométrie des maisons. La fonction `WaterMill` retirée n'était appelée nulle part dans les scènes : aucune instance jouable ou visible n'a été supprimée.

## 2. Instrumentation de benchmark navigateur

Le F3 ouvre le panneau `PerformanceOverlay`. Une capture opt-in peut être démarrée puis arrêtée pour télécharger un fichier JSON par scène. Le module de capture est diagnostique uniquement : il n'est pas écrit dans les sauvegardes et ne change pas les réglages du rendu.

Mesures collectées :

- temps de frame et FPS, avec intervalles individuels regroupés en échantillons de 0,5 seconde ;
- médiane et p95 du temps de frame ;
- draw calls et triangles moyens par échantillon ;
- nombre de géométries et textures ;
- DPR courant, profil matériel, tier adaptatif et échelle LOD ;
- nombre d'avatars PNJ enregistrés à l'ordonnanceur ;
- coût du contrôleur physique suivi par l'instrumentation existante ;
- version, vendeur et renderer WebGL lorsque le navigateur les expose, ainsi que la disponibilité de l'extension de timer GPU.

**Limite importante :** l'extension de timer GPU est seulement détectée ; le temps GPU n'est pas chronométré par cette version. Le CPU JS complet et le coût total Rapier ne sont pas profilés. Les captures doivent être faites manuellement avec une caméra, une résolution, un parcours et une durée identiques dans Serre 7 et Basse-Rive. Aucun benchmark navigateur n'a encore été exécuté dans cette session ; aucun gain FPS chiffré n'est revendiqué.

## 3. Version, sauvegarde et architecture

- `package.json`, titre HTML, HUD et métadonnées de capture alignés sur `0.12.2-preview.4`.
- `SAVE_VERSION = 14`, inchangée ; aucune migration nécessaire.
- Governor DPR/LOD adaptatif conservé.
- `NpcAnimationSystem` conserve les poses cosmétiques PNJ plafonnées à 30/36/45 Hz par tier.
- Les déplacements, routines, économie, stocks, ordres d'atelier, Rapier, colliders et sauvegardes ne dépendent pas du scheduler graphique.
- Aholo Viewer demeure non intégré au renderer principal ; son étude recommande d'attendre un asset SOG représentatif et un benchmark comparatif avant une expérimentation optionnelle.

## 4. Vérifications exécutées dans cette session

| Contrôle | Résultat |
|---|---:|
| `node tools/verify-brand-rendering.mjs` | 247 assertions |
| `node tools/verify-netlify-build-fixes.mjs` | 11 assertions; toutes les familles d’erreurs du log Netlify preview.2 sont contrôlées |
| `npm run check:simulation-types` | TypeScript strict simulation réussi |
| `node tools/verify-performance-benchmark.cjs` | 16 assertions |
| `node tools/verify-visual-animation-budget.cjs` | 13 assertions |
| `node tools/verify-adaptive-graphics.cjs` | 15 assertions |
| `node tools/validate-agent-skills.mjs` | 14 skills valides |
| `node tools/validate-markdown-links.mjs` | 107 liens vérifiés dans 129 documents, après création de ce rapport |
| `node tools/verify-repair.mjs` | 15 860 assertions |
| `node tools/verify-026-rebuild.mjs` | 2 160 assertions, 134 sources TS/TSX transpilées |
| `node tools/verify-graphics-quality.cjs` | 22 assertions |
| `node tools/verify-graphics-safety.mjs` | 11 assertions |
| `node tools/verify-world-forest.mjs` | 769 placements déterministes |
| `node tools/verify-world-dressing.mjs` | 2 855 touffes, 1 041 arbustes, 351 pierres |
| `node tools/verify-resident-travel.mjs` | 520 assertions, 40 trajets routables |
| `node tools/verify-road-routing.mjs` | 247 assertions |
| `node tools/verify-road-geometry.mjs` | 796 assertions |
| `node tools/verify-village-employment.mjs` | 102 assertions |
| `node tools/verify-workshop-economy.mjs` | 47 assertions |
| `node tools/verify-workshop-ledger-selection.mjs` | 52 assertions |
| `node tools/verify-ledger-copy-on-write.cjs` | 25 assertions |
| `node tools/verify-workshop-incidents.cjs` | 69 assertions, scénarios de panne moulin/boulangerie |
| `node tools/verify-textile-chain.mjs` | 33 assertions |
| `node tools/verify-regional-physical-exports.mjs` | 56 assertions |
| `node tools/verify-shipment-motion.mjs` | 22 assertions |

Le validateur de réparation a d'abord rejeté un correctif trop large de la prop `roofColor`; l'interface locale de `HempHouse` a été corrigée pour conserver le contrat attendu. La validation est ensuite passée.

## 5. Vérifications non exécutées / limites

- `npm install` local : échec par indisponibilité DNS du registre npm (`EAI_AGAIN`), sans `package-lock.json` produit.
- `npm test` / Vitest : non exécuté localement, car les dépendances ne sont pas installées.
- `npm run build` complet après correctifs : non exécuté localement pour la même raison. Le log Netlify de la preview.2 a permis d'identifier les erreurs ; **le build corrigé de la preview.4 doit encore être relancé sur Netlify**.
- Le TypeScript global local est 5.8.3, alors que le projet déclare `~5.9.2`; seuls les fichiers du domaine simulation et des sources sélectionnées sont vérifiés par les validateurs disponibles.
- Chromium/Firefox, Playwright, WebGL runtime, perte/restauration de contexte et contrôles visuels : non exécutés.
- Capture de performances, timer GPU, profilage CPU JS complet, Rapier et comparaison GPU intégré/dédié : non exécutés.

## 6. Statut de livraison

**Preview uniquement.** Les erreurs TypeScript explicitement présentes dans le log Netlify de la preview.2 ont été corrigées dans le code source preview.4, et les validateurs ciblés listés ci-dessus passent. Il n'est pas honnête de déclarer cette version compilée tant que le pipeline Netlify n'a pas relancé `npm run build` sur cette archive. Vitest et le navigateur restent également à valider.

## 7. Tâche suivante unique

Déployer cette archive sur Netlify et obtenir un `npm run build` sans erreur, puis exécuter `npm test`. Corriger toute nouvelle erreur réelle révélée par ces étapes avant de reprendre les captures de benchmark sur Serre 7 et Basse-Rive.
