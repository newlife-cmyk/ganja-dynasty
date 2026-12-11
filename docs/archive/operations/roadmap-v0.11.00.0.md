# Archive historique — feuille de route de conception v0.11.00.0

**Document historique rédigé pour la base :** v0.10.61.0. **Cette feuille de route ne décrit pas l'état courant v0.12.0 et n'est pas un journal de fonctionnalités terminées.** Pour l'état courant, consulter `../../PROJECT_AUDIT.md` et `../../NEXT_TASK.md`.

## Principe de pilotage

Développer une chaîne jouable de bout en bout à chaque phase. Préserver les systèmes validés. Pas de réécriture globale du ledger, de l'économie, de la sauvegarde ou du monde graphique pour faire entrer la nouvelle vision.

| Phase | Portée | Condition de sortie |
|---|---|---|
| 0 — socle documentaire | Cartographie, décisions, skills, risques, tests de référence | Sources de vérité cohérentes; aucune fonctionnalité planifiée présentée comme réelle |
| 1 — lots et bilan matière | Lots identifiés, provenance, transformation initiale, coproduits, pertes explicites | Récolte et séparation du chanvre traçables; masse conservée; migration ancienne sauvegarde testée |
| 2 — stockage et logistique | Entrepôts par fraction, réservation, transfert, expédition/réception, capacité | Les fibres, chènevotte, poussières et graines circulent physiquement sans double comptage |
| 3 — chaînes artisanales et alimentaires | Graines, huile, cuisine, fil, toile, vêtements, corde, papier, construction | Recettes consommant des intrants existants, sorties et coproduits audités; besoins PNJ reliés |
| 4 — contrats et marchés régionaux | Contrats, prix, spécialisation, livraisons et indicateurs village | Monnaie et matière conservées; Hautes-Tiges diagnostiqué; transport physique vérifiable |
| 5 — qualité et conformité | Échantillons, analyses, quarantaine, certificat virtuel, territoires/licences | Les lots non conformes sont bloqués ou déclassés; règles datées et sourcées |
| 6 — CBD et recherche cannabinoïde | Matière florale réglementée, profils analytiques de jeu, formulation abstraite, libération | Séparation nette du chanvre de fibre/graines, des fleurs et des produits réglementés; aucune recette réelle de synthèse |
| 7 — industrie avancée et biotech | Enzymes, fermentation, culture cellulaire abstraite, biomatériaux, automatisation | Ressources/chercheurs/énergie/budgets et validations sont simulés; résultats scientifiques présentés avec niveau de preuve |
| 8 — clandestinité abstraite et cyberpunk | Règles fictives, risques sociaux/judiciaires, bâtiments et progression avancée | Aucun guide opérationnel réel; coûts/conséquences visibles; monde 3D et économie restent cohérents |

## Phase 0 — réalisée dans cette passe documentaire

- Audit réel de l'archive v0.10.61.0, checksum, inventaire et cartographie.
- Réécriture des documents d'entrée, architecture, filières, science, risques et roadmap.
- Normalisation des statuts, mise à jour des skills et validation des liens.
- Code applicatif et package version inchangés.

## Phase 1 — tâche technique active

**Build de travail 0.11.0 :** les primitives de domaine `MaterialLot` et le bilan matière sont ajoutés dans `src/simulation/materialLots.ts`. Cette étape reste expérimentale et non intégrée au ledger, à la récolte ou au pont atelier; les tests dédiés sont écrits mais non exécutés tant que Vitest n’est pas installé.

Voir `../../NEXT_TASK.md`. Le premier vertical slice utilise les opérations existantes `hemp_harvest` et `hemp_breaking`, sans créer immédiatement un nouvel ERP général.

### Décisions de conception

- L'unité économique actuelle est conservée durant la migration; une masse canonique en grammes devient la base du bilan matière pour les nouveaux lots.
- Matière sèche et eau sont séparées dans le calcul; variation d'humidité ne doit pas apparaître comme disparition de chanvre sec.
- Les ajouts de chaux, eau et autres auxiliaires sont tracés distinctement des sorties végétales.
- Toute perte possède une cause, une quantité, une unité et un poste d'audit.
- Le lot conserve les identifiants des lots parents; un lot transformé peut être scindé ou fusionné avec un historique explicite.

## Phase 2 — extension de l'autorité physique

Élargir le ledger après le slice initial à toutes les sorties du teillage : fibre, chènevotte, poussière, ainsi qu'aux graines de récolte. Ne pas garder des sorties physiquement doublées dans le stock agrégé historique et le ledger.

## Phase 3 — gameplay d'industrie

Chaque nouvelle usine doit ajouter un choix au joueur : localisation, capacité, coût d'énergie, maintenance, personnel, qualité attendue et débouché. Commencer par la première transformation et les recettes existantes avant de multiplier les bâtiments.

Les produits alimentaires à base de graines doivent rester une chaîne à part des fleurs/cannabinoïdes. Leur nutrition et leur qualité sont des données de gameplay documentées, pas des allégations médicales.

## Phase 4 à 8 — progression scientifique

La réglementation est un système de règles versionnées par territoire et catégorie. Les procédés cannabinoïdes et biotech demeurent des simulations abstraites orientées coûts, rendement, qualité, délai et conformité. Les données analytiques fictives portent une étiquette claire indiquant qu'elles ne sont pas des résultats médicaux.

## Conditions générales de release

- Tests matière, monnaie, ledger, sauvegardes/migrations et simulation.
- Vitest complet, build production et lancement navigateur lorsque les dépendances sont installées.
- Audits économiques ciblés 120/365 jours puis 1 000 jours à un jalon stabilisé, pas à chaque compilation.
- Capture visuelle et mesures WebGL reproductibles pour chaque nouvelle famille de bâtiments/objets.
- Rapport avec les tests exécutés, non exécutés, limitations, versions et checksum.
