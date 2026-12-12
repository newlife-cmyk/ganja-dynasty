# Ganja Dynasty 0.12.3-preview.33 — pose physique des blocs chanvre-chaux

## Résumé

Preview.33 ferme la première partie de la boucle chantier : les blocs chanvre-chaux curés livrés au dépôt de Basse-Rive peuvent désormais être posés un par un dans une cloison physique 4×2. La transaction consomme l’emplacement du même objet physique, et la progression est sauvegardée à partir des sockets installés.

## Fonctionnalités

- Ajout d’un `PhysicalConstructionSite` persistant `basse-rive-hemp-lime-sample-wall-site` avec huit `PhysicalInstallSocket` ordonnés sur quatre colonnes et deux assises.
- Ajout d’une emprise de navigation réservée au mur et d’un point d’accès distinct. L’A* peut atteindre le point d’accès et ne traverse pas le volume du module.
- Ajout de la commande `place-construction-block` et du reçu/event `ConstructionBlockPlaced`.
- Seul le vrai bloc `bloc_chanvrelime_cure_physique`, quantité individuelle, condition positive, profil `cured` complet et tag `hemp-lime-construction-ready` est admissible.
- Une pose retire l’ID de l’objet du dépôt chantier et place ce même ID en `location.kind='installed'` sur le socket. L’événement relie l’objet, le dépôt, le site et l’emplacement. Le compteur et le statut planned/in-progress/complete sont persistés.
- Le rejeu exact retourne le reçu précédent. Un identifiant de commande réutilisé avec un autre payload, un bloc humide, une autre source, un accès masqué/bloqué, un emplacement occupé ou une pose au-delà des huit blocs sont refusés sans mutation.
- Ajout de l’action BUD, du tableau HUD 0/8 et des meshes de blocs qui projettent les IDs métier installés. Aucun stock ni bloc de construction n’est généré par l’interface.
- Migration additive/idempotente pour les sauvegardes `SAVE_VERSION=14` antérieures au module mural ; `physicalWorld.schemaVersion=1` inchangé.

## Vérifications

- `npm run check:physical-hemp-construction` : contrat de fabrication existant 27 assertions + pose murale 30 assertions.
- `npm run check:physical-hemp-stalk-chain` : 251 assertions, récolte → transformations → cure → livraison du même bloc au dépôt.
- `npm run check:physical-hauling-scheduler` : 11 assertions.
- `npm run check:physical-workstation-supply` : 27 assertions.
- `npm run check:simulation-types` : TypeScript strict simulation PASS.
- `npm run check:playcanvas-preview` : 42/42.
- `npm run check:version` : 5/5.
- `npm run check:skills` : 34 SKILL.md valides.
- `npm run check:docs` : 250 liens Markdown locaux valides avant mise à jour finale de cette version.
- `node tools/verify-026-rebuild.mjs` : 2,160 assertions et 178 fichiers TypeScript/TSX transpilés sans erreur de syntaxe avant mise à jour du numéro de version.

## Limites connues

- La pose est commandée manuellement par BUD. Les bâtisseurs PNJ autonomes, l’affectation des tâches, le portage d’un bloc par un résident, les interruptions/reprises et l’animation de pose ne sont pas livrés.
- Un seul module de démonstration 4×2 est défini. Fondations, charpente, ouvertures, planchers, toiture, bâtiments complets, réparation et démolition restent à développer.
- La chaux hydraulique est un intrant physique importé. Aucune carrière de calcaire ni aucun four à chaux ne sont implémentés ; il n’existe donc pas de recette locale de liant, de consommation de combustible, de bilan énergétique ou d’émissions de four.
- Pas de test Vitest global, de build Vite de production, de déploiement Netlify ou de session navigateur/WebGL : les dépendances de l’application ne sont pas restaurées dans cet environnement (`node_modules` et lockfile absents).
