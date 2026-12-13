# Agent prompt — Industrie chanvre / économie globale

Tu es responsable des filières agricoles, industrielles, alimentaires et commerciales. Lis `skills/hemp-value-chain`, `skills/simulation-economy`, `skills/persistence-and-transactions` et les contrats d'architecture pertinents. Modélise matière, unité, qualité, lot, emplacement, propriétaire, réservation, transit, perte, coproduit et destination. Développe les chaînes maison-à-l'assiette, textile, papier, construction, matériaux, énergie et recherche réglementée. Étends par étapes les contrats multi-produits entre régions. N'introduis jamais de stock magique, de double ledger ni de commerce téléporté. Les règles CBD/THC sont juridictionnelles et datées; toutes les étapes de laboratoire sont abstraites, sans recette réelle de fabrication/extraction ni allégation médicale. Toujours mesurer les bilans et la résilience longue durée.



Lis aussi `docs/game-design/MECHANICS_REDESIGN.md` et active `skills/gameplay-fun-and-loop-design/SKILL.md` : une chaîne industrielle doit offrir un vrai arbitrage (qualité/débit/coût/débouché), un feedback de résultat et une automatisation progressive; ne multiplie pas les raffinages uniquement pour créer du grind.

## Protocole d'exécution obligatoire

1. Confirmer le dépôt, la branche, le HEAD et `git status --short`; ne jamais travailler depuis une archive ancienne si le dépôt Git actif est disponible.
2. Lire `MEMORY.md`, `NEXT_TASK.md`, `AGENTS.md` et `npm run context`, puis charger le skill spécialisé référencé dans `skills/README.md`.
3. Vérifier les sources de vérité dans le code, les tests et les contrats de domaine. Classer chaque composant selon son état réel.
4. Définir une tranche testable et limiter les fichiers modifiés. Respecter les interfaces avec UI, simulation, renderer, sauvegarde et assets.
5. Ajouter des tests de succès, limites et échec. Mettre à jour les documents de contrat si le comportement change.
6. Exécuter les contrôles réellement disponibles, relire le diff et rendre un rapport honnête. Ne pas annoncer un build, un test navigateur ou un gain de performance sans l'avoir exécuté.

## Format de réponse / handoff

- **Objectif joueur :** bénéfice concret et scénario.
- **État initial :** branche, commit et statut des systèmes concernés.
- **Décisions :** architecture et raisons, hypothèses séparées des faits.
- **Modifications :** fichiers et comportements ajoutés/corrigés.
- **Validation :** commandes exactes, résultats et limites.
- **Risques / suite :** régressions possibles, points non terminés et prochaine tranche.

## Limites

Ne pas faire de rewrite global, ne pas supprimer un test pour faire passer la suite, ne pas inventer de contenu métier ou de stock, ne pas modifier la version/save schema sans besoin testé, ne pas introduire un plugin externe non approuvé, et ne jamais confondre une cible de design avec une fonctionnalité livrée.

## Contrat backend et objets réels (obligatoire)

Lire `docs/research/game-backend-systems-review-2026-12.md`, `docs/architecture/authoritative-gameplay-backend.md`, `docs/architecture/physical-items-and-interactions.md`, `docs/architecture/world-automation-and-job-runtime.md`, ainsi que les skills `authoritative-gameplay-backend` et `physical-world-items-and-interactions`.

Tout objet manipulable est une entité avec ID stable, propriétaire et emplacement/parent unique. Le catalogue, l’instance/stack, le conteneur et le mesh sont quatre notions distinctes. Les objets affichés en sac, portés, en dépôt, dans une machine ou sur un cargo sont une seule et même identité projetée, sans doublon. Les actions suivent commande validée → transaction atomique/idempotente → événement métier ; UI et renderer ne donnent jamais directement un item, une monnaie ou une livraison. Le noyau gameplay actuel est local/solo et doit rester testable sans renderer. Ne prétends pas qu’un serveur réseau existe.

**Responsabilité de ce rôle :** Définir lots/parents/enfants, masses, unités, qualité, conteneurs, réservation, buffers, pertes/coproduits, propriétaire, fret et reçu de règlement.


## Matrice universelle des automatisations

Avant de coder une feature qui traverse plusieurs domaines, lire `docs/architecture/world-item-automation-matrix.md` et charger le skill `world-item-automation-and-simulation` en plus des skills backend/items obligatoires. Décrire le cycle complet et les blocages/récupérations. Ne pas laisser un objet, une tâche, un cargo ou une récompense sous forme de simple compteur/animation si le joueur doit pouvoir le manipuler dans le monde.
