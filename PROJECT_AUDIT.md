# Audit de projet — preview.44

## Résumé

La base applicative est `0.12.3-preview.44`. La tranche ajoute une instrumentation physique persistée des cycles du four à chaux, de la consommation/débit calculé du slaker et de l’usure modélisée du roulement/courroie du broyeur. `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` restent inchangés. Le renderer de production demeure Three.js/R3F/Drei/Rapier ; PlayCanvas reste isolé en preview opt-in.

## Architecture instrumentation

`PhysicalLimeIndustryState.instrumentation` est un champ additif. L’horodatage `lastProcessedTick` protège l’update contre un double comptage dans un même tick logique. L’instrumentation observe les work orders, puis enregistre les données de procédé seulement après un événement `RecipeCompleted` réussi. Elle ne crée, ne réserve, ne déplace et ne consomme aucun item. Les données sont sauvegardées avec l’état physique et les anciennes sauvegardes sans ce champ restent valides.

- Four : l’ItemEntity de quicklime produit référence le profil thermique de lot ; la durée active du cycle est calculée depuis les ticks du work order moins les pauses. Il ne s’agit pas d’une température instantanée.
- Slaker : l’eau mesurée est la quantité des ItemEntity consommées lors de la transaction ; le débit est le quotient de cette quantité par la durée active du work order.
- Broyeur : usure séparée du roulement et perte de tension de courroie par tick opérant ; vibration RMS et désalignement sont des estimations transparentes du modèle de gameplay. La maintenance restaurée remet le sous-modèle à l’état réparé.
- Le HUD montre ces données et garde la pression, fuite, tirage, température instantanée et capteurs directs comme non instrumentés.

Contrat complet : [`docs/architecture/physical-lime-instrumentation.md`](docs/architecture/physical-lime-instrumentation.md).

## Nettoyage et conservation

La consolidation documentaire de preview.43 reste appliquée : pas de pile de rapports de release par preview ; l’historique des commits est centralisé dans `GIT_HISTORY.md`. Les architectures, ADR, skills et documents toujours référencés restent conservés. Aucun module de gameplay n’est supprimé sur la seule base d’un import statique.

## Netlify / limites build

`netlify.toml` garde Node `22.16.0`, npm `10.9.2`, publication `dist`, caches d’assets, revalidation HTML et fallback SPA. Le dépôt livré n’a pas de `package-lock.json` ni `node_modules`. Les essais précédents de restauration npm ont échoué sur `EAI_AGAIN` et le cache hors ligne était incomplet. Le build `tsc -b && vite build`, Vitest complet, navigateur/WebGL et déploiement Netlify réel restent non certifiés tant qu’une vraie installation de dépendances ne peut pas être exécutée. Ne pas déclarer ce build réussi sur la seule base des tests TypeScript simulation.

## Validation preview.44

- `npm run check:physical-lime-instrumentation` — PASS (30 assertions).
- `npm run check:physical-lime-diagnostics` — PASS (49 assertions).
- `npm run check:physical-lime-machine-maintenance` — PASS (74 assertions).
- `npm run check:physical-industrial-maintenance-procedures` — PASS (190 assertions).
- `npm run check:physical-lime-industry` — PASS (117 assertions).
- `npm run check:simulation-types` — PASS (TypeScript strict sur tous les modules simulation).
- `npm run check:physical-lime-fuel-quarantine` — PASS (95 assertions).
- `npm run check:physical-lime-field-fuel-integration` — PASS (44 assertions; 283 ticks simulés, 4 lots livrés).
- `npm run check:project-regressions` — PASS (2 219 assertions; 184 fichiers TypeScript/TSX transpiled sans erreur de syntaxe).
- `npm run check:version`, `check:skills`, `check:docs`, `check:netlify-pipeline`, `check:repo-hygiene` — PASS; 5 contrats de version, 39 skills canoniques, 479 liens locaux sans lien cassé, 17 assertions Netlify, 10 assertions d’hygiène.
- `npm run check:physical-lime-fuel-treatment` — TEST ARRÊTÉ PAR DÉPASSEMENT DE TEMPS dans la séquence combinée ; résultat non certifié.
- `npm run check:physical-lime-full-chain-integration` — DÉPASSEMENT DE TEMPS à l’exécution isolée (120 s) ; résultat non certifié.
