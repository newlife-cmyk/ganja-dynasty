# Rapport de vérification — TÊTE DE BEUH : ORIGINES v0.10.55.0

Date : 9 décembre 2026  
Version : `0.10.55.0`  
Sauvegarde : `SAVE_VERSION = 12` (inchangé)  
Environnement : Node.js 22.16.0; TypeScript global 5.8.3; dépendances npm locales absentes.

## Synthèse

La v0.10.55.0 ajoute un planning déterministe de pannes de moulin et de four, un gel/reprise des tâches d'atelier, la suspension des chemins de production agrégés de secours pendant l'incident et un tampon de sécurité farine/pain calculé à partir de la population, des capacités de transformation et du délai de réparation. La simulation nominale, la solvabilité annuelle avec trois itinérants et les scénarios de résilience restent validés.

## Audits nominaux

| Contrôle | Résultat |
|---|---:|
| Audit J120 | 2 880 h; 13 320/13 320 repas; 0 pénurie; santé 100/100; 37/37 permanents satisfaits; 3 itinérants; économie/monde/ledger valides; monnaie conservée; 5,43 s |
| Audit J365 | 8 760 h; 40 515/40 515 repas; 0 pénurie; santé 100/100; 37/37 permanents satisfaits; 0 arriéré salarial; 0 crédit commercial ouvert; crédit émis/remboursé 143,56/143,56; salaires 4 160; écart monétaire 0; 27,21 s |

À J365, les trois itinérants totalisent 682 repas, 1 095 unités d'eau, 30 achats et 99 jetons de dons transférés. Ils ont tous une santé de 100, mais faim restante de 27 à 38/100 et vêtements à 0. L'économie produit six vêtements sur l'année, mais ces unités ne sont pas parvenues à leur être distribuées. Ce problème n'est pas considéré comme résolu.

Réserves de pain de clôture J365 : Val-Morne environ 1,68 jour; Basse-Rive 15,95 jours; Hautes-Tiges 8,50 jours. Les réserves d'eau sont environ 1,5 jour dans chaque village. Les repas distribués restent le critère principal; un stock isolé de pain ne tient pas compte des rations et transformations en cours.

## Incidents de moulin et de four

`node tools/verify-workshop-incidents.cjs` : 69 assertions réussies.

Six scénarios intégrés ont été exécutés à Basse-Rive :

| Installation | Durée de panne | Repas servis pendant panne + 5 jours de récupération | Attendu | Pénuries |
|---|---:|---:|---:|---:|
| Moulin | 3 jours | 888 | 888 | 0 |
| Moulin | 5 jours | 1 110 | 1 110 | 0 |
| Moulin | 7 jours | 1 332 | 1 332 | 0 |
| Four | 3 jours | 888 | 888 | 0 |
| Four | 5 jours | 1 110 | 1 110 | 0 |
| Four | 7 jours | 1 332 | 1 332 | 0 |

Les tâches des ouvriers concernés restent gelées avec leurs intrants réservés, les sorties physiques et agrégées de secours sont bloquées, les événements de début/réparation sont journalisés et le travail reprend à la remise en service. Les trois états économie, monde et ledger sont valides en clôture. La validation de planning rejette aussi les chevauchements d'incidents sur une même installation même lorsqu'un incident d'une autre installation est intercalé.

Le tampon est dimensionné par `calculateFoodReservePlan()`, avec une journée de marge après le délai de réparation. Pour Basse-Rive (14 habitants), la demande calculée est de 12 miches par jour; une panne de sept jours requiert 96 miches de sécurité pour le four. Le moulin nécessite 32 unités de farine ou l'équivalent de 64 unités de grain si aucun pain n'est disponible. Le compostage du pain ne prélève que le surplus au-dessus du tampon de sept jours.

## Stress logistique et agricole

`node tools/verify-village-resilience.cjs` : 120 jours / 2 880 heures. Quatre convois de pain Basse-Rive → Val-Morne retardés de 21 jours; pertes de grain pendant 90 jours à Val-Morne (107 unités) et Hautes-Tiges (299 unités), deux unités de semence conservées. Résultat : 13 320/13 320 repas, aucune pénurie, santé minimale 100, 37/37 satisfaits, zéro arriéré salarial et écart monétaire nul. Le pain de Hautes-Tiges peut toucher 0 à certains ticks, mais les repas sont couverts par les autres réserves/transformations; le stock agrégé pain seul n'est pas suffisant pour juger la disponibilité alimentaire.

## Régressions ciblées

- Mendicants : 38 assertions.
- Ledger copy-on-write : 25 assertions.
- Index de stocks physiques atelier : 12 assertions.
- Économie des ateliers : 47 assertions.
- Sélection atelier/ledger : 52 assertions.
- Chaîne textile : 33 assertions.
- Export physique régional : 56 assertions.
- Marché villageois : 13 assertions.
- Animation charrettes : 22 assertions.
- Navigation des 40 acteurs : 520 assertions.
- Routage / géométrie des routes : 247 / 796 assertions.
- Forêt / décor : 769 arbres; 2 855 herbes, 1 041 buissons, 351 pierres.
- Agent Skills : 9 fichiers `SKILL.md` valides.
- Vérification de réparation : 15 859 assertions.
- Reconstruction : 2 160 assertions; 114 fichiers TS/TSX transpilés sans erreur de syntaxe.
- Assets : GLB/PBR valide, 2 418 triangles, 8 matériaux, 24 textures décodées et raccordables.
- Environnement : Node 22.16.0; TypeScript strict ciblé réussi.

## Portée et limites

Le planning `incidents` est fourni au tick de simulation à des fins de scénario QA. Cette version ne déclenche pas encore de pannes aléatoires/planifiées pendant une partie normale et ne fournit pas d'interface de réparation. Le planning n'est pas sérialisé et ne modifie pas `SAVE_VERSION = 12`.

Vitest et `npm run build` n'ont pas été exécutés : les dépendances du projet ne sont pas présentes dans `node_modules`. Les 114 fichiers TS/TSX ont été transpilés syntaxiquement par le vérificateur de reconstruction et les modules de simulation ont passé un contrôle strict avec le TypeScript global 5.8.3, mais cela ne remplace ni les tests Vitest ni le build Vite avec TypeScript ~5.9.2. Aucun contrôle Playwright, navigateur, WebGL ou capture n'a été réalisé.

## Fichiers de preuve

- `reports/audit-village-economy-120d-v0.10.55.0.json`
- `reports/audit-village-economy-365d-v0.10.55.0.json`
- `reports/village-resilience-120d-v0.10.55.0.json`
- `reports/workshop-incidents-v0.10.55.0.json`
- `CHECKS.md` — tableau détaillé des contrôles
- `NEXT_TASK.md` — prochaine tâche unique : vêtements de seconde main/dons accessibles aux itinérants
