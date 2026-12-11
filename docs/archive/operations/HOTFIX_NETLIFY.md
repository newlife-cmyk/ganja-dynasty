# GANJA DYNASTY — Hotfix Netlify preview.2

## Correction

`RenderIntegrityMonitor.tsx` utilisait à tort le paramètre `group` de `Object3D.onBeforeRender` comme une entrée de `BufferGeometry.groups`. Dans Three.js r186, ce paramètre est un `THREE.Group`. Le snapshot conserve donc son identité (`name`, `type`, `uuid`), tandis que les groupes de géométrie sont lus séparément depuis `geometry.groups`.

Le paramètre `zone` inutilisé a été retiré de `installRenderSnapshot`. Le suivi de zone dans le moniteur reste inchangé.

## Vérifications

- `node tools/verify-render-integrity.mjs` — 35 assertions PASS
- `node tools/verify-runtime-diagnostics.mjs` — 66 assertions PASS
- `node tools/verify-netlify-build-fixes.mjs` — 11 assertions PASS

Le build complet `npm run build` n'a pas pu être exécuté localement : l'installation npm a expiré et les dépendances ne sont pas présentes dans l'environnement. Le déploiement Netlify doit confirmer la compilation finale.

Aucun changement de sauvegarde, de simulation, d'économie ou de gameplay. `SAVE_VERSION` reste 14.
