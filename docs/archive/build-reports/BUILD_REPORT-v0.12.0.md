# Rapport d'audit — GANJA DYNASTY v0.12.0-preview

**Date :** 9 décembre 2026  
**Version npm :** `0.12.0` · **Sauvegarde :** `SAVE_VERSION = 13`  
**Provenance source :** base historique v0.10.61.0, mise à jour jusqu'au code courant v0.12.0  
**Verdict :** code source audité et contrôles autonomes ciblés exécutés; Vitest complet, build Vite et navigateur non validés. Cette archive reste une preview.

## 1. Objet de cette passe

Cette passe ne crée pas une nouvelle grande fonctionnalité. Elle recoupe les documents actifs avec le code, corrige les affirmations périmées, corrige des contrôles statiques qui bloquaient encore sur une ancienne version ou un ancien titre de skill, et clarifie la différence entre système actif, prototype isolé et intention de roadmap.

Les corrections les plus importantes :

- `PROJECT_AUDIT.md` est réécrit comme audit du code courant, et non comme rapport de l'archive 0.10.61.0.
- `SAVE_VERSION = 13` et les migrations v1→v13 sont décrits partout comme l'état courant.
- Le registre des skills est mis à jour à 14 skills canoniques; un validateur de liens Markdown (`npm run check:docs`) est ajouté et passe sur les 120 documents.
- Le module `materialLots.ts` est identifié comme prototype présent mais non utilisé par le runtime.
- Le panneau HUD de production est décrit comme une liste des tâches `workTask` actives, pas comme une file de commandes du joueur.
- La Maison des Métiers est décrite comme mesh 3D et système économique de recrutement, pas comme un chantier complet avec collision et porte.
- La règle de tri des travailleurs est corrigée dans la documentation : priorité puis index d'origine du tableau, et non tri universel par identifiant.
- Le vérificateur de marque ne suppose plus un titre anglais `Required validation` alors que le skill canonique est rédigé en français.
- Les gardes de version des scripts `verify-brand-rendering`, `verify-repair` et `verify-026-rebuild` sont rendus compatibles avec la version npm présente.

## 2. Inventaire courant

| Élément | Quantité / état |
|---|---:|
| Fichiers dans l'archive hors `node_modules` incomplet | 357 |
| Markdown | 120 |
| Sources `.ts` / `.tsx` | 122 |
| Suites Vitest | 43 |
| Outils autonomes verify/validate/check | 34 |
| Agent Skills canoniques | 14, validation OK |
| Dépendances locales | absentes; seulement deux fichiers de cache dans `node_modules` |
| `package-lock.json` | absent |

## 3. Fonctionnalités réellement actives

- Monde avec trois villages, habitants, itinérants, besoins, horaires, métiers, marchés, stocks et simulation horaire.
- Recettes atelier sélectionnées automatiquement selon métier, horaires et stocks.
- Ledger local avec emplacements, quantités, réservations, transferts et reçus idempotents; couverture physique partielle.
- Textile physique limité aux sorties fibre du teillage, fil du filage et toile du tissage en entrepôt.
- Fret fibre Val-Morne → Basse-Rive relié au ledger; export physique régional de toile depuis Basse-Rive.
- Recrutement v0.12 : trois bureaux, 16 profils d'offre, conversion d'un itinérant existant, lit, prime, paie hebdomadaire, priorités et XP.
- Migrations de sauvegarde jusqu'à v13, dont migration additive v12→v13.

La population initiale compte 37 permanents et 3 itinérants. La simulation n'a pas encore de système de naissance/famille.

## 4. Fonctionnalités partielles / non implémentées

- Les tâches d'atelier sont automatiques; pas d'ordres persistants du joueur avec quantité, seuil, récurrence, file ou blocage.
- Le mesh Maison des Métiers est rendu selon le niveau du bureau, mais pas de chantier alimenté par le ledger, de porte interactive ni de collider dédié dans ce composant.
- Le pressier n'a pas encore de poste complet raccordé à un lieu de travail dédié.
- Les stocks agrégés communautaires et ledger physique coexistent; seule une partie des transformations et exports a une autorité physique.
- `materialLots.ts` contient des primitives pures (validation, migration legacy, masse sèche/eau, lien parent-enfant), mais aucun import runtime ne l'utilise; pas de traçabilité individuelle en partie.
- Laboratoires CBD/THC, licences territoriales, certificats, contrôles analytiques, filières biotech et marché illicite systémique ne sont pas implémentés.

## 5. Vérifications autonomes exécutées

Les contrôles ont été exécutés en série ou isolément. La liste complète, avec compte par commande et interprétation, est dans `PROJECT_AUDIT.md` et `CHECKS.md`. Principaux résultats :

| Vérificateur | Résultat |
|---|---:|
| Agent Skills | 14 valides |
| Marque et rendu statique | 227 assertions |
| Profils graphiques | 22 assertions |
| Checkpoint / reprise économique | 5 assertions |
| Runner annuel fractionné | 12 assertions |
| Sécurité cycle de vie graphique | 11 assertions |
| Normalisation monétaire | 15 assertions |
| Économie de marché des ménages | 53 assertions |
| Planificateur de réassort | 43 assertions |
| Affichage marché | 23 assertions |
| Réparation statique | 15 860 assertions |
| Continuité code | 2 160 assertions, 122 sources transpilées |
| Routage / géométrie | 247 / 796 assertions |
| Routines et trajets résidents | 520 assertions, 40 trajets routables |
| Emploi | 102 assertions, 16 salaires comparés à la paie |
| Économie mendiants / seconde main | 38 / 30 assertions |
| Ateliers / alimentation | 47 assertions / 1 665 repas en 15 jours |
| Index atelier / ledger copy-on-write | 12 / 25 assertions |
| Résilience villageoise | 120 jours, 13 320 repas servis, 0 pénurie, dette commerciale restante de 3 jetons |
| Incidents atelier | 69 assertions, six scénarios de panne |
| Chaîne textile / sélection ledger / marché | 33 / 52 / 13 assertions |
| Export physique / mouvement charrette | 56 / 22 assertions |
| GLB du village | 2 418 triangles, 8 matériaux, 24 PNG incorporés validés |
| Typecheck simulation | réussi avec TypeScript global 5.8.3 |

La commande globale `npm run check:all` a dépassé le délai de 300 secondes pendant `check:workshop-incidents`, après la validation du scénario de résilience J120. Le vérificateur d’incidents (69 assertions) et les contrôles suivants ont ensuite réussi isolément. La commande globale n’a pas terminé et n’est pas déclarée réussie.

## 6. Blocages de validation

- `npm test -- --reporter=dot` : `vitest: not found`. Les 43 suites présentes n'ont pas été lancées.
- `npm run build` : dépendances et déclarations de types absentes, notamment React, Zustand, Three.js, React Three Fiber, Vite et plugin React. Les erreurs implicites en cascade sont causées au minimum en partie par l'absence des paquets et ne permettent pas de valider l'application.
- `npm ls --depth=0` indique toutes les dépendances déclarées comme `UNMET`.
- Aucun lockfile n'est présent; aucun lockfile n'a été généré artificiellement.
- Aucun `dist/`, démarrage navigateur, test Playwright, rendu WebGL ou mesure GPU n'est revendiqué.

## 7. Fichiers documentaires mis à jour

`PROJECT_AUDIT.md`, `PRESERVED_SYSTEMS.md`, `AI_HANDOFF.md`, `ARCHITECTURE.md`, `README.md`, `AGENTS.md`, `SKILLS_REFERENCE.md`, `REBUILD_ROADMAP.md`, `BACKLOG.md`, `TECHNICAL_RISKS.md`, `NEXT_TASK.md`, `CHECKS.md`, `docs/README.md`, une carte de système courant, plusieurs contrats d'architecture et skills. L'historique des versions anciennes est conservé et étiqueté comme tel.

## 8. Tâche technique suivante

La seule tâche technique active reste la tranche **v0.12.1 — ordres de travail persistants par atelier**, définie dans `NEXT_TASK.md`. Elle doit s'appuyer sur les recettes/tâches actuelles et le bridge ledger, sans double comptage, avec objectif de quantité, seuil, file, causes de blocage, réservations, commit idempotent, migration et tests. Ne pas lancer en parallèle la refonte des lots ou la filière cannabinoïde.
