# Intégration Sculta — GANJA DYNASTY

**Statut :** pipeline source + génération CI + manifeste d'assets ; le GLB de charrette Sculta est raccordé au visuel des charrettes physiques PlayCanvas sur la branche de travail, tandis que les quatre autres modèles restent hors runtime tant qu'ils ne sont pas reliés à de vrais postes métier.  
**Version épinglée :** `sculta-3d@0.4.6`.  
**Périmètre :** outil de conception hors runtime, export GLB pour PlayCanvas.

## Pourquoi Sculta ici

Sculta convient aux assemblages paramétriques, pièces mécaniques, charrettes, caisses, engrenages, presses, machines et modules architecturaux. Il permet de conserver des sources textuelles compactes et reproductibles, de vérifier les solides et de générer en lot les exports, aperçus et plans.

Ce n'est pas un remplacement complet de Blender. Les modèles organiques, humains/animaux, le sculpt, les rigs, le skinning, les animations, la peinture de textures et le rendu artistique avancé doivent rester dans des outils adaptés. La stratégie est hybride : Sculta pour le hard-surface paramétrique, Meshy/Blender pour l'organique et l'animation, PlayCanvas pour le runtime.

## Architecture

```
assets/sculta/models/*.sculta
        │
        ▼  sculta-3d@0.4.6 · eval --strict --scene
   public/models/sculta/*.glb ─────► PlayCanvas Asset / RenderContainer
        │
        ├──► artifacts/sculta/previews/*.png
        ├──► artifacts/sculta/blueprints/*.svg
        └──► public/models/sculta/manifest.json (SHA-256, version, coordonnées)
```

- Sources modifiables : `assets/sculta/models/`.
- Catalogue et contrats : `assets/sculta/catalog.json`.
- URLs runtime stables : `src/systems/assets/scultaModelManifest.ts`.
- Compilateur : `tools/sculta/build-assets.mjs`.
- Contrôle des sources : `npm run check:sculta`.
- Génération : `npm run assets:sculta`.
- Validation GLB et empreintes : `npm run check:sculta-assets`.
- Workflow reproductible : `.github/workflows/sculta-model-assets.yml`.

Aucune dépendance Sculta n'est ajoutée à `package.json` runtime ni au bundle navigateur. La CLI/MCP est récupérée à la demande par npm avec version stricte. Les fichiers GLB produits sont des assets de contenu. Dans le runtime, le GLB reste une projection visuelle : la charrette physique conserve sa racine d'entité, son collider cinématique et ses vrais ItemEntity cargo ; le modèle médiéval reste utilisé pour les convois scénarisés. Le chargement Sculta dispose d'un fallback vers ce modèle legacy.

## Premier kit

| Asset ID | Description | Destination |
|---|---|---|
| `courier-handcart` | Charrette à deux roues, caisse ouverte, essieu et brancards | `/models/sculta/courier-handcart.glb` |
| `hemp-seed-oil-press` | Pressoir à vis manuel, bâti, panier et plateau collecteur | `/models/sculta/hemp-seed-oil-press.glb` |
| `hemp-fiber-decorticator` | Décortiqueuse à rouleaux, engrenages et trémie | `/models/sculta/hemp-fiber-decorticator.glb` |
| `hemp-drying-rack` | Claie de séchage à trois niveaux | `/models/sculta/hemp-drying-rack.glb` |
| `hemp-storage-crate` | Caisse de manutention renforcée et empilable | `/models/sculta/hemp-storage-crate.glb` |

Les modèles sont un kit de départ et non l'intégralité de tous les bâtiments/props du jeu. Chaque entrée possède un `visualProfileId` stable. Aucun GLB ne crée un item, un stock, un emploi, une capacité ou un collider gameplay. Pour l'intégrer à une entité simulée, garder le mapping renderInstance → entityId et ajouter séparément le contrat spatial/collision/interaction.

## Coordonnées et géométrie

- Unité unique : 1 unité = 1 mètre.
- Source Sculta : repère droitier Z-up.
- Export glTF/GLB : conversion automatique Y-up pour PlayCanvas.
- Pivot, axe avant, dimensions de cible et proposition de collider sont dans le catalogue. Les dimensions restent des cibles de modélisation jusqu'à inspection réelle du GLB.
- Chaque source est évaluée en strict. La génération échoue si Sculta signale `WT!=ok`, `NM>0`, ou si GLB/PNG/SVG sont absents.
- `--scene` préserve les pièces nommées d'un assemblage; ne pas fusionner des parties par booléen uniquement pour l'export.
- Les aperçus sont des contrôles de fabrication, pas une preuve de qualité finale dans le runtime.

## Installer et piloter depuis Proxima

Node.js 20.19+ ou 22.12+ (aligné avec le moteur de dépôt) et npm sont nécessaires sur le poste qui exécute le serveur. Dans Proxima, ajouter le serveur MCP local ci-dessous à la configuration existante. Fusionner seulement l'entrée `sculta` dans le bloc `mcpServers` existant; ne pas écraser les autres serveurs.

### Proxima / JSON MCP

```json
{
  "mcpServers": {
    "sculta": {
      "command": "npx",
      "args": ["-y", "-p", "sculta-3d@0.4.6", "sculta-mcp"]
    }
  }
}
```

### Codex config.toml (si ce client est utilisé)

```toml
[mcp_servers.sculta]
command = "npx"
args = ["-y", "-p", "sculta-3d@0.4.6", "sculta-mcp"]
```

Après modification volontaire du fichier de configuration local, redémarrer/recharger Proxima puis vérifier la présence des quatre outils `eval`, `inspect`, `tx` et `export`. Je n'ai pas modifié le fichier de configuration Windows/Proxima de l'utilisateur : il n'est pas monté dans le dépôt Git.

### Exécution CLI sans MCP

```bash
npx -y -p sculta-3d@0.4.6 sculta --version
npm run check:sculta
npm run assets:sculta
npm run check:sculta-assets
```

## Minimiser les tokens avec Proxima

1. Charger une fois `.agents/skills/sculta/SKILL.md` et ce document.
2. Faire une demande structurée avec cible, dimensions en mètres, fonction, matériaux, style, orientation et contraintes d'interface.
3. Envoyer un seul script complet dans `eval`, plutôt qu'un appel par cube/cylindre.
4. Regrouper les variantes avec `def` et list comprehensions; utiliser des variables temporaires `_`.
5. Vérifier le diff delta-first; ne pas redemander les parties inchangées.
6. Faire un aperçu global `scene: true`, corriger en un lot, exporter GLB/PNG/SVG ensemble.
7. Réserver `inspect(topic=...)` aux extensions avancées nécessaires.

Prompt type :

> Modélise un [objet] à l'échelle réelle en mètres, Z-up, style médiéval/proto-industriel GANJA DYNASTY. Voici les dimensions fonctionnelles, le pivot, l'axe d'entrée/sortie, les zones d'accès et les pièces mobiles. Conserve les pièces finales nommées, sépare les matériaux PBR, exécute strict, exporte la scène GLB, une preview PNG et un plan SVG. Ne crée aucune logique gameplay.

## Licence, sécurité et provenance

Le paquet Sculta upstream déclare **GPL-3.0-or-later**. Cette intégration utilise la CLI/MCP comme outil de développement externe, épinglé à `0.4.6`; elle ne copie pas son moteur, son WASM ou ses binaires dans le bundle du jeu. Conserver l'URL amont, la version, les sources paramétriques et les empreintes des modèles. Vérifier séparément les droits et conditions de redistribution des assets générés avant une publication commerciale; ce document ne donne pas d'avis juridique.

Les scripts n'installent pas Node/Rust, ne modifient pas de profil shell et n'éditent pas les fichiers MCP personnels. Le workflow GitHub Actions utilise npm dans son runner isolé. Aucun secret ni token GitHub/Proxima n'est requis par Sculta.
