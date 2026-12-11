# Rapport de vérification — TÊTE DE BEUH : ORIGINES v0.10.53.0

Date : 9 décembre 2026  
Version déclarée : `0.10.53.0`  
Schéma de sauvegarde : `SAVE_VERSION = 12` (inchangé)

## 1. Résumé de la tranche

La v0.10.53.0 ajoute trois mendiants itinérants comme acteurs économiques et sociaux, un par village : Léon à Val-Morne, Mireille à Basse-Rive et Sacha à Hautes-Tiges.

Le modèle conserve **37 habitants permanents** et **3 acteurs itinérants** distincts. Il y a donc 40 acteurs sociaux dans `VillageWorld.residents`, mais les métriques de recensement, la paie, les besoins quotidiens des permanents et les logements permanents doivent filtrer `residentType !== 'itinerant'`.

Les mendiants ne produisent pas, n'occupent pas de poste de travail, ne touchent pas de salaire et ne créent pas de monnaie. Ils consomment réellement de l'eau et des aliments sur les stocks locaux lorsque les réserves de sécurité sont respectées. Les dons sont des transferts entre portefeuilles existants. Les achats prélèvent le stock réel d'un étal et créditent la trésorerie du village.

Une liaison oubliée a également été corrigée : `distributeCharity()` existait mais n'était pas appelée par le tick économique. Elle est désormais appelée dans le cycle d'avance du monde, avant les achats du marché.

## 2. Fonctionnalités livrées

- `Profession` accepte `mendiant`; `ResidentType` distingue `permanent` et `itinerant`.
- Un acteur itinérant est créé dans chaque village, avec bourse initiale nulle, aucun salaire impayé et aucune tâche de production.
- Les repas solidaires sont servis après les habitants permanents et seulement au-dessus du tampon alimentaire du village.
- L'eau est distribuée seulement si le stock dépasse le seuil de protection local.
- Les vêtements usagés sont donnés uniquement si le stock réel le permet.
- Les dons sont débités de la bourse d'un résident donneur et crédités à la bourse du mendiant; la monnaie totale est inchangée.
- Les achats au marché utilisent le portefeuille du mendiant, débitent le stock de l'étal et créditent la caisse du village.
- Le HUD sépare habitants permanents, itinérants, repas solidaires et dons.
- Les itinérants ont des points d'ancrage et des itinéraires de déplacement vérifiés.
- `normalizeVillageWorld()` ajoute les trois acteurs et les compteurs manquants aux anciennes sauvegardes compatibles. `SAVE_VERSION` reste 12.
- Une livraison commerciale hebdomadaire de deux miches Basse-Rive → Val-Morne permet une alimentation réelle de Léon; le départ respecte un tampon de 24 miches à Basse-Rive et l'achat est payé par la caisse de Val-Morne.

### Décision sur le fumier

Un essai d'inclusion des itinérants dans le calcul de production de fumier a été retiré. Il franchissait un seuil entier de recette à Hautes-Tiges, augmentait le compost et provoquait des importations supplémentaires de chènevotte à crédit sans chaîne sanitaire réelle. La production de fumier reste donc liée aux foyers permanents jusqu'à la création d'une véritable collecte sanitaire.

## 3. Audit intégré réel — 120 jours

Commande exécutée :

```bash
ECONOMY_AUDIT_DAYS=120 node tools/audit-village-economy.cjs
```

Résultat : **succès, code de sortie 0**, rapport brut `reports/audit-village-economy-120d-v0.10.53.0.json`.

| Indicateur | Résultat |
|---|---:|
| Durée simulée | 120 jours / 2 880 heures |
| Population permanente | 37 |
| Acteurs sociaux | 40 (37 permanents + 3 itinérants) |
| Repas dus aux permanents | 13 320 |
| Repas servis aux permanents | **13 320** |
| Pénuries | **0** |
| Santé minimale des permanents | 100/100 |
| Permanents satisfaits | 37/37 |
| Repas solidaires servis aux itinérants | 215 |
| Eau distribuée aux itinérants | 360 unités |
| Achats au marché des itinérants | 9 |
| Dons transférés | 38 jetons |
| Écart monétaire | **0** |
| Validité monde / économie / ledger | valide / valide / valide |

### Situation des itinérants à J120

| Acteur | Village | Repas reçus | Santé | Faim | Vêtements | Bourse |
|---|---|---:|---:|---:|---:|---:|
| Léon | Val-Morne | 65 | 100 | 59 | 0 | 4 |
| Mireille | Basse-Rive | 75 | 100 | 48 | 0 | 3 |
| Sacha | Hautes-Tiges | 75 | 100 | 48 | 0 | 4 |

Cette table expose une limite réelle : Léon reste plus souvent affamé et sans vêtements, même si sa santé reste à 100. Il ne faut pas masquer ce manque ni le résoudre en réduisant les repas des habitants permanents. La prochaine amélioration doit porter sur les stocks disponibles, la logistique, les dons et l'accès aux vêtements.

### Stocks et réserves au dernier checkpoint

| Village | Pain | Eau | Blé | Compost | Réserve de pain |
|---|---:|---:|---:|---:|---:|
| Val-Morne | 10 | 39 | 30 | 9 | 1,16 jour |
| Basse-Rive | 74 | 32 | 16 | 98 | 6,93 jours |
| Hautes-Tiges | 11 | 28 | 31 | 67 | 1,44 jour |

Les réserves de Val-Morne et Hautes-Tiges restent modestes et doivent être testées lors de retards de convoi, de récolte ou de four.

### Flux économiques à J120

- Chanvre : 360 unités; fibres : 240; toile : 6; vêtements : 6.
- Blocs : 108; manches d'outils : 72; chaux : 120.
- Exportations : 556 unités; recettes d'export : 3 604 jetons.
- Salaires permanents payés : 1 360 jetons.
- Commerce inter-villages : 2 630 jetons.
- Crédit commercial émis : 126,38; remboursé : 82,38; restant : 44,00 jetons.
- Conservation monétaire : écart 0.

Le crédit ouvert de 44 jetons à J120 est un solde à rembourser, pas une dette effacée. Sa résolution annuelle sur la version v0.10.53.0 n'est pas encore démontrée.

## 4. Tests ciblés exécutés

| Commande / contrôle | Résultat enregistré |
|---|---:|
| `node tools/verify-mendicant-economy.cjs` | 38 assertions réussies |
| `node tools/verify-resident-travel.mjs` | 520 assertions; 40 acteurs routables |
| `node tools/verify-food-production.cjs` | 15 jours; 1 665 repas; zéro pénurie |
| `node tools/verify-repair.mjs` | 15 859 assertions |
| `node tools/verify-026-rebuild.mjs` | 2 160 assertions; 112 fichiers TS/TSX transpilés sans erreur de syntaxe |
| `node tools/verify-workshop-physical-stock-index.cjs` | 12 assertions |
| `node tools/verify-workshop-economy.mjs` | 47 assertions |
| `node tools/verify-workshop-ledger-selection.mjs` | 52 assertions |
| `node tools/verify-textile-chain.mjs` | 33 assertions |
| `node tools/verify-regional-physical-exports.mjs` | 56 assertions |
| `node tools/verify-village-market.mjs` | 13 assertions |
| `node tools/verify-shipment-motion.mjs` | 22 assertions |
| `node tools/verify-road-routing.mjs` | 247 assertions |
| `node tools/verify-road-geometry.mjs` | 796 assertions |
| `node tools/verify-world-forest.mjs` | 769 arbres déterministes |
| `node tools/verify-world-dressing.mjs` | 2 855 herbes, 1 041 buissons, 351 pierres |
| `node tools/validate-agent-skills.mjs` | 9 Skills valides |
| `python tools/validate_village_assets.py` | GLB validé; 2 418 triangles, 8 matériaux, 24 textures PNG décodées |

Ces résultats sont des vérifications autonomes ciblées; les assertions de transpilation ne remplacent pas un build Vite.

## 5. Audit annuel 365 jours — non validé

Plusieurs tentatives de simulation intégrée de 365 jours avec les trois itinérants ont dépassé la fenêtre d'exécution disponible. Une tentative a produit un fichier JSON vide, qui a été supprimé. **Aucun résultat J365 n'est revendiqué pour v0.10.53.0.**

L'audit annuel de v0.10.52.0 (40 515 repas, zéro arriéré salarial, crédits soldés) reste un résultat historique de la version sans les trois itinérants. Il ne prouve pas la solvabilité annuelle de la nouvelle demande sociale.

La prochaine tâche consiste à profiler la croissance des réservations et des reçus du ledger, puis à rendre l'audit annuel exécutable sans modifier les ticks économiques, tronquer le scénario ni supprimer les assertions. Les gardes-fous finaux doivent conserver : 40 515 repas permanents, zéro pénurie, arriérés salariaux inférieurs à 0,02, crédits ouverts inférieurs à 0,02 et écart monétaire inférieur à 0,02.

## 6. Contrôles non exécutés / non validés

- `npm test` / Vitest : non exécuté, dépendances locales absentes.
- `npm run build` : non validé, dépendances React/Three/Vite non installées dans cet environnement.
- Navigateur, Playwright, WebGL, capture, interaction réelle et profilage CPU/GPU : non exécutés.
- Reprise d'une sauvegarde réelle dans un navigateur : non exécutée; la migration est couverte par un test de normalisation en mémoire.

## 7. Sauvegardes et version

`SAVE_VERSION` reste 12. Les nouveaux compteurs sont normalisés à zéro et les trois acteurs itinérants sont ajoutés lors de la normalisation d'un ancien `VillageWorld`. Aucune migration destructive ni incrément du schéma n'a été introduit.
