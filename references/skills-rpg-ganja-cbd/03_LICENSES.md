# Licences, droits et politique de réutilisation

Date de revue : **2026-12-12**. Ce document est une politique d’ingénierie, pas un avis juridique. Les droits portent séparément sur code, documentation, modèles, textures, audio, polices, datasets, marques et dépendances transitives.

## Catégories de licences observées

| Licence/condition | Usage pratique | Risque/obligation | Action agent |
|---|---|---|---|
| MIT | Réutilisation commerciale/modification/distribution permise | Conserver copyright et texte licence | Stocker `LICENSE`, ajouter notices, scanner dépendances |
| Apache-2.0 | Réutilisation commerciale/modification | Notices, licence, changements ; clauses brevets | Conserver `NOTICE` si fourni et déclarer modifications |
| BSD-3-Clause | Réutilisation sous conditions de notices et non-endorsement | Notices copyright/disclaimer | Ajouter attribution et garder conditions |
| Zlib | Licence permissive courte | Notice et mention de modifications | Conserver notices du code Recast/Detour |
| MPL-2.0 | Copyleft au niveau fichiers couverts | Modifications de fichiers MPL publiées sous MPL selon cas | Isoler les fichiers et faire valider la distribution |
| GPL-2.0-or-later | Copyleft fort si code lié/distribué | Peut être incompatible avec un jeu propriétaire fermé | Étudier uniquement les concepts ou obtenir avis juridique avant intégration |
| CC-BY / CC-BY-SA | Contenu documentaire/créatif | Attribution, partage à l’identique selon version | Vérifier si usage commercial, adaptation et combinaison autorisés |
| CC-BY-NC | Non commercial | Ne pas utiliser pour un jeu commercial sans permission distincte | Référence théorique uniquement |
| Domaine public (SQLite) | Code placé dans le domaine public selon projet | Vérifier wrapper et modifications tierces | Conserver provenance et versions |
| Documentation propriétaire / GDC / jeux commerciaux | Consultation/citation | Pas de droit de copier code, assets, captures, textes ou branding | Étude de cas uniquement, liens et paraphrase originale |
| Réglementation/autorité publique | Source officielle | Juridiction et actualité limitées | Citer, vérifier date/pays, demander une revue juridique |
| Licence inconnue / TO_VERIFY | Statut incertain | Risque élevé | Ne pas incorporer avant examen du fichier LICENSE et des assets |

## Contrôles obligatoires avant intégration

1. Vérifier le `LICENSE` du commit/tag exact, y compris sous-modules et fichiers d’assets.
2. Vérifier provenance des images, sons, polices, modèles 3D et datasets séparément du code.
3. Enregistrer URL, commit, version, licence, auteur, date de consultation et changements.
4. Produire un SBOM/manifest des dépendances ; scanner vulnérabilités et transitive licenses.
5. Ajouter notices dans `ThirdPartyNotices` et les crédits du jeu lorsque requis.
6. Ne pas reprendre noms, UI, lore, modèles ou musiques de X4, RimWorld, Medieval Dynasty, Bellwright, Aska ou autres références.
7. Refuser intégration si licence absente/ambiguë ; poser `TO_VERIFY` et demander une validation dédiée.

## Risques notables dans ce dossier

- OpenTTD : GPL-2.0-or-later pour le code du projet ; les pages de wiki ne doivent pas être supposées sous la même licence. Les skills l’utilisent comme étude de mécanique, pas pour copier le code.
- GDC Vault / slides : copyright et accès parfois payant. Les références identifient une conférence ; aucun support n’est redistribué.
- Wiki de jeux commerciaux et guides Medieval Dynasty : droits de texte et d’images à vérifier ; ne pas extraire de contenu substantiel.
- Unity samples : code d’exemple, Unity Companion License et assets séparés peuvent coexister. Vérifier chaque fichier avant réutilisation.
- Godot docs : licence documentaire distincte de la licence du moteur et des assets dans les projets de démonstration.
- glTF/Khronos : standard et extensions ont leurs propres conditions ; un modèle glTF n’est pas automatiquement libre.

## TO_VERIFY juridique

- Conditions courantes des contenus Steam Workshop et droits des contributions communautaires.
- Licences exactes des wikis RimWorld, Dwarf Fortress et Workers & Resources.
- Conditions Unity Companion License de chaque sample/asset choisi.
- Licences exactes des extensions glTF et des datasets/heightmaps.
- Politique PEGI actuelle relative aux représentations de drogues : rechercher le texte officiel avant soumission.
- Législation et règles store par territoire à la date réelle de release.
