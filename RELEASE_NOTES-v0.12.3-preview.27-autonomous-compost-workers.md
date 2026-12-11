# Ganja Dynasty — 0.12.3-preview.27

## Entretien autonome du compost par les résidents

La preview.27 poursuit le compost physique des previews 25 et 26 : un villageois peut maintenant recevoir un ordre de maintenance, emprunter du matériel réellement stocké, prélever de l'eau au puits, hydrater ou retourner le lot, puis remettre l'équipement à sa place.

### Fonctionnement livré

- `physicalOrganicCompostWorkers.ts` observe les sacs réels du buffer de maturation. Un lot propre sous 52 % d'humidité demande un arrosage ; à partir d'une dette d'aération de 5, le lot demande un retournement. Les lots mûrs, contaminés/rejetés ou trop humides ne sont pas affectés.
- L'ordonnanceur affecte un résident libre, une seule tâche active à la fois. Il exclut les trajets de repas, les courses alimentaires/biens, les transports physiques, les IDs indisponibles transmis par l'appelant et les résidents avec une sacoche privée non vide.
- Le râtelier `basse-rive-compost-equipment` est un `ContainerEntity` de maintenance créé vide. Le joueur doit y transférer un vrai `outil_jardin` et, pour arroser, un vrai `seau_arrosage_compost`. Le scheduler ne fabrique ni outils, ni seaux, ni eau.
- Le villageois emprunte les mêmes IDs et les déplace à travers son vrai sac. Les trajets rack/puits/aire de manutention utilisent le pathfinding A*. Le puits est débité une fois le résident arrivé ; l'eau est un `ItemEntity` millilitré, puis sa masse est ajoutée au même sac de compost. Le retournement passe par `turnPhysicalCompostBatch` avec l'acteur résident et use l'outil.
- `maintenanceJobId` verrouille le lot pendant l'ordre. Les commandes manuelles de retournement/hydratation et l'épandage agricole concurrents sont refusés. Le matériel doit être remis au râtelier avant la clôture du job.
- Les jobs, chemins, IDs d'objets portés et avis de blocage sont persistés. Les événements d'affectation/blocage/achèvement sont audités. Les avis couvrent quarantaine, sur-humidité, manque d'outil, d'arrosoir, d'eau, ou de résident libre.
- GreenDistrict interpole le PNJ vers son acteur physique et projette l'objet réellement porté. Le HUD des villages affiche les tâches, les obstacles, le contenu du râtelier et la réserve du puits.

### Tests ciblés

`check:physical-organic-compost-workers` : 36 assertions. Les scénarios vérifient le rack vide et l'absence de stock fictif, l'affectation, le cycle d'arrosage complet, le bilan de la source avec recharge naturelle, le retour des deux objets originaux, le verrou anti-concurrence, le retournement réel et l'usure de l'outil, la quarantaine, la sur-humidité, l'absence de résident disponible, les invariants et le round-trip JSON.

Les suites de régression compost/eau/agriculture/fret/foyers, les contrôles de skills, liens docs, version, rendu et migration sont à consigner dans le rapport de build. `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` restent inchangés.

### Limites explicites

Ce lot ne fournit pas encore un système générique de carrières, compétences, horaires, interruptions, équipes multiples ou affectations réglables par le joueur. Le râtelier doit être approvisionné par BUD. Le traitement physique des contaminants et la distribution régionale des lots mûrs restent les prochaines tâches. La compilation Vite/Vitest et les tests navigateur ne sont pas revendiqués sans dépendances installées.
