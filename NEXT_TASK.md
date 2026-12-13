# Prochaine tranche — Ganja Dynasty

## Base actuelle

- Version livrée en préparation : `0.12.3-preview.46`.
- Branche : `feature/playcanvas-engine-migration-preview46`.
- Commit de base preview.45 : `f99d321`. Le HEAD exact de preview.46 sera inscrit dans le journal consolidé [`GIT_HISTORY.md`](GIT_HISTORY.md) après commit de release.
- Sauvegarde : `SAVE_VERSION=14`, `physicalWorld.schemaVersion=1`; les champs thermiques sont additifs et facultatifs.
- Renderer de production : Three.js/R3F/Drei/Rapier ; PlayCanvas reste expérimental et opt-in.

## Tranche livrée en préparation — preview.46 : audit build et calcination thermique

La chaîne de chaux inclut maintenant un modèle de calcination thermique déterministe : réservations réelles du calcaire et du combustible, humidité et matière sèche issues des profils ItemEntity, énergie utile, montée en température, calcination, palier, refroidissement et seuil de démarrage de l'extinction à 80 °C. Le lot quicklime hérite du bilan minéral, de la masse et des émissions calculés ; le slaker refuse de démarrer sur un lot encore trop chaud. Les transformations d’extinction et de broyage propagent les masses et profils réels au lieu d’imposer les masses nominales du catalogue. Les cycles sont persistés de manière additive et traités une seule fois par tick/événement. Ce modèle est une simulation de gameplay calibrée, pas un logiciel de conduite industrielle.

Le contrôle de packaging a corrigé un import de build manquant (`@vitejs/plugin-react` déclaré en devDependency sur la ligne compatible Vite 7), les types Node, les scripts qui figeaient d’anciennes versions et les imports morts. Un audit des dépendances externes (184 imports) et un audit AST des imports relatifs (549 chemins) passent. Le contrôle TypeScript simulation active `noUnusedLocals` et `noUnusedParameters` ; 22 éléments morts ont été retirés au total. Le laboratoire PlayCanvas ne précharge plus les neuf maps PBR inutilisées (budget ramené de 40 à 31 ressources, validateur 43/43). `SAVE_VERSION=14` demeure inchangé.

Le checkup couvre les chaînes économie, navigation, PNJ, agriculture, compost, chanvre, chaux, ménages et assets. Défauts corrigés : cycle d’import du modèle thermique, clôture non atomique de work orders, masses héritées nominales dans les transformations aval, contrat collider routier obsolète, allocations géométriques par PNJ, six diagnostics noUnused de runtime et végétation, préchargement de neuf textures PBR PlayCanvas inutilisées. Détails dans `PROJECT_AUDIT.md` et `CHECKS.md`. Le build Vite n’est pas encore certifié : le registre npm répond `EAI_AGAIN`, le lockfile et `node_modules` manquent ; aucune compilation ou session WebGL ne doit être revendiquée.

## Prochaine tranche — preview.47

1. Slaker hydraulique réel : circuit eau/pompe, débit disponible, pression et pertes uniquement avec composants, stocks, mesures et transactions persistés ; aucun faux capteur.
2. Récupération de chaleur du four : utiliser l’énergie résiduelle mesurée/calculée du cycle pour préchauffer un lot ou sécher la biomasse, avec réservation et bilan d’énergie sans double consommation.
3. Instrumentation du concasseur : surcharge et débit basés sur les véritables commandes, buffers et ItemEntity.
4. Simulation longue multi-machines avec concurrence sur eau, biomasse, calcaire, buffers et transport, puis sauvegarde/reprise.
5. Finaliser le build reproductible : avec accès au registre npm, générer et committer le lockfile officiel, exécuter `npm ci`, `npm test`, `npm run build:netlify`, puis valider le démarrage dans un navigateur sur WebGL2.

## Skills

Pour la tranche thermique, utiliser `lime-kiln-thermal-process` dans `skills/TASK_ROUTING.json`. Le contrôle de skills doit charger le profil et vérifier les modules canoniques/source sélectionnés via `npm run check:skills`. Pour la prochaine tranche, choisir un profil ciblé au domaine hydraulique, thermique ou instrumentation, sans charger des compétences non concernées.
