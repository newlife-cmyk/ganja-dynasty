# Sources 3D paramétriques Sculta

Ce dossier contient les sources de conception modifiables. Les fichiers `.sculta` définissent des objets en mètres, en coordonnées locales Z-up. Sculta convertit l'export GLB en Y-up pour PlayCanvas.

## Génération

Depuis un poste avec Node.js compatible avec le dépôt et un accès npm :

```bash
npm run check:sculta
npm run assets:sculta
npm run check:sculta-assets
```

La commande utilise `sculta-3d@0.4.6` via npm exec/npx, sans installation globale et sans dépendance de production. Elle exécute chaque source en mode strict, puis écrit les GLB runtime dans `public/models/sculta/`, les previews PNG et les plans SVG dans `artifacts/sculta/`, et un manifeste SHA-256.

## Modèles initiaux

| ID | Modèle | Intention |
|---|---|---|
| `courier-handcart` | Charrette de transport à deux roues | Logistique physique |
| `hemp-seed-oil-press` | Pressoir à vis manuel | Filière graines / huile |
| `hemp-fiber-decorticator` | Décortiqueuse à rouleaux et engrenages | Filière fibres |
| `hemp-drying-rack` | Claie de séchage modulaire | Agriculture / séchage |
| `hemp-storage-crate` | Caisse de stockage renforcée | Stockage / manutention |

Ces modèles sont des projections visuelles, pas des implémentations de gameplay. Les dimensions de collision doivent être vérifiées sur le modèle et connectées explicitement au système spatial avant usage interactif.
