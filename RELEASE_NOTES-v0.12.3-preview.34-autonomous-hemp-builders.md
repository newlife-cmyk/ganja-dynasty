# Ganja Dynasty v0.12.3-preview.34 — ouvriers bâtisseurs autonomes

## Nouveautés

- Les résidents disponibles peuvent recevoir automatiquement un chantier de pose de blocs chanvre-chaux.
- Chaque ordre réserve un seul bloc curé réel et un emplacement libre du mur. Deux ouvriers ne peuvent pas réclamer le même bloc ou le même socket.
- Le résident suit un trajet piéton A*, prend le bloc du dépôt dans sa véritable sacoche de foyer, puis rejoint l'accès du chantier.
- La pose utilise la transaction physique existante : le même `ItemEntity` quitte la sacoche et devient l'élément installé dans le mur. La réservation est consommée en même temps.
- Les ordres, chemins, index de progression, réservations et blocages survivent à la sauvegarde JSON. Un chemin bloqué conserve le bloc où il se trouve et demande un recalcul ; il n'y a ni téléportation ni création d'objet.
- Les ouvriers bâtisseurs sont exclus des autres emplois autonomes pendant le tick, y compris s'ils finissent leur pose pendant ce tick.
- Le HUD expose les ouvriers, les blocs transportés, leurs destinations et les routes bloquées. Le rendu montre un bloc porté uniquement quand le même objet est réellement dans leur sacoche.
- Les empreintes des commandes ordinaires de transfert conservent leur format antérieur pour permettre le rejeu des reçus présents dans les anciennes sauvegardes.

## Vérifications ciblées

- Ouvriers bâtisseurs : 24 assertions.
- Chanvre-chaux : 27 assertions.
- Mur physique : 30 assertions.
- Commandes monde physique : 143 assertions.
- Chaîne de production des tiges jusqu'au bloc curé livré : 251 assertions.
- TypeScript strict simulation : PASS.
- Contrat de version : 5/5.
- Reconstruction ciblée : 2 169 assertions, 179 fichiers TypeScript/TSX transpilés ; PlayCanvas 42/42 ; 34 skills et 250 liens Markdown valides ; 36 textures PBR et 4 GLB validés.
- Régressions en complément : compost autonomes 36, achats foyers 39, repas 142, biens foyers 55, papeterie 19, marché chanvrier 39, noyau physique 50, scheduler 11 et ravitaillement atelier 27.

## Compatibilité et limites

- `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` sont conservés ; la migration des ordres bâtisseurs est additive et idempotente.
- La carrière de calcaire et le four à chaux ne sont pas encore implémentés. Le liant hydraulique reste un intrant physique importé ; aucun stock gratuit n'est créé.
- `npm test` échoue immédiatement car `vitest` est absent. `npm run build` s'arrête faute de `zustand`, `react`, `three`, `vite`, `@vitejs/plugin-react` et types associés ; aucun build navigateur/WebGL n'a été fait et aucun lockfile reproductible n'est présent.
