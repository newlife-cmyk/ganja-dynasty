# Matrice d'acceptation — GANJA DYNASTY

**Base documentaire :** `0.12.3-preview.28` (candidat source; build complet et runtime navigateur non validés dans l'environnement de travail). Une preuve statique ou un test ciblé ne vaut pas validation intégrale.

| Domaine | État observé dans le code | Critère pour déclarer terminé | Preuve minimale attendue |
|---|---|---|---|
| Recrutement / emploi | 3 bureaux, profils de métiers, conversion itinérant, logement, paie, priorités et XP; dispatch automatique | Affectation valide, aucun doublon, bureau/maison/capacité cohérents, sauvegarde/reprise | `verify-village-employment.mjs`, `verify-autonomous-workforce.mjs`, Vitest et runtime |
| Production autonome | Sélection de recette, réservation d'intrants, collecte/transport/opération/livraison pour les systèmes raccordés | Tous les ateliers dynamiques enregistrés; quotas, priorités, outils, blocages et retours stock atomiques | Tests domaine + intégration ledger + simulation plusieurs jours |
| Bâtiments | Points de travail et structures visuelles présents; postes dynamiques de constructions joueur limités | Entrée, zone de manutention, collider, nav, capacités, inventaire et événements de cycle de vie | Tests géométrie/navigation + scène browser |
| Agriculture | Socle chanvre/artisanat partiel; champs spatiaux, rotations et cycles de sol encore cibles | Parcelles dessinables, saison/sol/eau, rotation, semences, récolte et compost liés au ledger | Tests de simulation multi-saison et parcours interactif |
| Matière / ledger | Ledger physique et réservations actifs sur des filières ciblées; sorties agrégées ailleurs | Entrées = produits + coproduits + pertes sur unités cohérentes | Tests matière, intégration et audit par lot |
| Lots / traçabilité | `materialLots.ts` reste un prototype isolé, mais les récoltes/recettes ItemEntity conservent déjà lot, provenance parentale, qualité et bilans sur les filières physiques ciblées | ID stable, origine, propriétaires, qualité, split/merge, parenté et historique | Round-trip, migration, audit de lot et tests idempotents |
| Filières chanvre | Graines/huile/beurre/farines physiques ; tiges fraîches → rouissage → séchage → teillage primaire et quatre coproduits physiques (preview.28). Fil/toile, papier, corde et matériaux aval restent partiellement legacy | Chaque fraction a recette, bâtiment, travail, transport, stock et consommateur physique ; pas de doublon avec le ledger | `verify-physical-hemp-seed-chain.mjs`, `verify-physical-hemp-stalk-chain.mjs`, tests aval et runtime |
| CBD / cannabinoïdes | Pas de chaîne complète de laboratoire, licences ou conformité runtime | Règles territoire × date × produit × activité, laboratoire abstrait, quarantaine, certificats et marché | Tests de dates/juridictions/états; aucune allégation médicale trompeuse |
| Économie / commerce | Marchés, ménage, ledger monétaire, contrats/exports ciblés | Commande, propriété, livraison, réception et paiement distincts et idempotents | Tests de transactions, insolvabilité, retards et pertes |
| Navigation | A* piéton 8 directions, obstacles orientés, anti-coupe de coin, lissage et cache; graphe routier audité | Bâtiments/voies sans obstruction, portes atteignables, foule sans blocage, routes réactives aux changements | Tests navigation + stress crowd + parcours runtime |
| Monde 3D / assets | R3F/Drei, GLB cottage, textures PBR, clone/LOD, diagnostic render | Ressources partagées, instances/batches, culling, transitions et disposal exacts | Audit mémoire avant/après transitions + captures visuelles |
| Préchargement | Barrière de session avant Canvas : deux zones, assets manifestés, logo, polices, compilation shaders et 4 frames | Tous les assets *réellement utilisés* listés; zéro chargement tardif pendant parcours couvert; mode dégradé explicite | Audit manifeste + F8 + réseau + runtime browser |
| Performance | Capture preview.10 utilisateur : 49,90 FPS moyen, médiane 19 ms, p95 21 ms; DPR observé 1,3 malgré tier low | DPR réel = cible, budget stable avec 40 PNJ, mémoire/géométries bornées | Même scène/caméra/durée/navigateur; captures F3, F8, mémoire et GPU si mesurable |
| Démarrage WebGL | Échec de contexte intermittent puis reprise au rechargement observés dans Firefox | Écran de récupération, pas de crash de l'application; cause reproduite ou documentée comme dépendance pilote/navigateur | Tests contexte simulé + runtime Firefox/Chrome |
| Release | ZIPs et validateurs ciblés disponibles; pas de build complet garanti dans le poste de travail | `npm ci`, `npm test`, `npm run build`, Netlify et archive propres | Journaux réels, rapport, `unzip -t`, SHA-256 et test navigateur |

## Unités et matière

- Masses en unités canoniques entières, ou conversion décimale déterministe documentée.
- Toute perte doit être explicitement attribuée (humidité, poussière, rebuts, arrondi); jamais absorbée silencieusement.
- Volume d'huile, nombre de graines, masse sèche et eau de procédé ne sont pas interchangeables.

## Niveaux de preuve

1. **Static** — structure, liens, analyse syntaxique.
2. **Unit** — fonction isolée testée.
3. **Integration** — plusieurs modules, registre et persistance reliés.
4. **Simulation** — tick/économie sur une durée significative.
5. **Runtime** — démarrage et parcours navigateur réels.
6. **Visual/performance** — captures matérielles comparables, mémoire et qualité visuelle.

Ne jamais utiliser un niveau inférieur comme preuve d'un niveau supérieur.
