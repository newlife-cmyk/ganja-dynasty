# Lacunes de recherche et points `TO_VERIFY`

Date de revue : 2026-12-12. Cette liste sert de registre de travaux, pas d’affirmation que les questions sont résolues.

1. **PEGI — représentation de cannabis/CBD et de consommation.** Le texte exact des critères et des descripteurs PEGI doit être récupéré sur le site officiel et revalidé avant submission. Les sources actuelles ESRB et Steam ne remplacent pas PEGI.
2. **Politiques consoles et storefronts.** Rechercher les politiques PlayStation, Xbox, Nintendo, Epic et règles publicitaires pour références/usage de drogues, CBD et produits fictifs. Les critères Steam doivent être relus dans le questionnaire de la version publiée.
3. **Droit CBD par territoire.** Les sources FDA/EFSA/Commission/OMS sont contextuelles et datées. Faire vérifier par juriste les pays de vente et la date de sortie ; aucun skill ne doit fournir de conseil légal, médical ou industriel.
4. **Licences des wikis et guides de jeux.** Les conditions précises de RimWorld Wiki, Dwarf Fortress Wiki, Workers & Resources, Bellwright Fandom, Bellwright.cc et des guides Medieval Dynasty doivent être confirmées. À défaut, usage mécanique/citation limitée uniquement.
5. **Licences d’assets et Unity samples.** Unity Companion License, fichiers de démonstration, modèles, textures, audio, polices et datasets peuvent avoir des licences différentes du code. Auditer les fichiers au commit précis.
6. **Version moteur finale.** Le projet doit choisir officiellement Unreal, Unity, Godot, Bevy ou moteur custom. Les compétences listent des alternatives ; les APIs, plugins et benchmarks doivent ensuite être épinglés à une version unique.
7. **Benchmarks monde ouvert.** Pas de benchmark spécifique au hardware cible n’a été collecté ici. Il reste à définir CPU/GPU/RAM, framerate, distance de streaming, nombre de PNJ, densité de végétation et temps de chargement.
8. **Économie de long terme.** Les jeux X4/Ostriv/ASKA/Bellwright illustrent des mécaniques, mais leurs données exactes ne sont pas publiques ou ne doivent pas être copiées. Les paramètres de prix, pénuries, consommation et production doivent être calibrés par simulation du jeu propre.
9. **CBD et rating narratif.** La distinction ESRB entre référence, usage/consommation et représentation visuelle doit être évaluée sur les dialogues, interfaces, scènes, marketing et gameplay réels. Ne pas présumer qu’une fiction ou une divulgation garantit un rating donné.
10. **Modding et sandbox.** La compatibilité des formats, politiques de load order, scripts et Workshop varie par jeu/moteur. Définir une API data-only et threat model avant d’autoriser code tiers ; valider les dépendances et licences.
11. **GDC Vault.** Certaines vidéos/slides sont payantes ou protégées. Les sources identifient les sessions, mais la consultation intégrale et la disponibilité peuvent nécessiter un compte ou achat. Ne pas redistribuer les supports.
12. **Sélection variétale/cultivation fictive.** Les systèmes doivent rester inventés et non transposables. Ne pas prendre des paramètres botaniques réels de cannabis pour les transformer en instructions de culture ou de traitement.
13. **Production/extraction fictive.** Les skills imposent des recettes abstraites, des unités de jeu et du vocabulaire inventé. Aucun ratio, solvant, température, pression, matériel ou procédure réelle ne doit être ajouté.
14. **Accessibilité.** WCAG/Xbox Guidelines donnent des principes ; la conformité dépend du contexte, des plateformes et de tests avec des personnes concernées. Ne pas annoncer une certification sans audit.
15. **Open source et licences des dépendances.** Les licences des dépôts sont indicatives. Pour toute intégration, vérifier le fichier LICENSE du tag/commit, dépendances transitives, exceptions, assets et conditions de distribution.

## Blocage de release

Une feature de l’univers ganja/CBD ne doit pas être publiée si la classification visée, le contenu de la build ou le questionnaire de store sont incohérents, ou si le statut juridique/publicitaire des territoires visés reste incertain. Escalader à une revue humaine spécialisée.
