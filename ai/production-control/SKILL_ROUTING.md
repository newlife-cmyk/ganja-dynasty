# Routage des Skills

Le routeur exécutable unique est `skills/TASK_ROUTING.json`. Ce document explique le processus ; ne crée pas une seconde table JSON ou un routeur par mots-clés.

## Procédure

1. Lire `skills/README.md`.
2. Choisir un identifiant de profil exact dans `skills/TASK_ROUTING.json`.
3. Exécuter `npm run skills:resolve -- --task=<profile> --json` (vérifier la syntaxe réelle avec le resolver si elle change).
4. Lire intégralement chaque `skills/<name>/SKILL.md` et les sources `skillPath`, `referencesPath`, `examplesPath` rendues par le resolver.
5. Ajouter les Skills de domaines réellement touchés ; ne pas sélectionner un nombre fixe arbitraire.
6. Renseigner les champs attendus de `skills/ACTIVE_TASK.json` sans changer son schéma. Ne marquer lus que les contenus effectivement lus.
7. Exécuter `npm run check:skills`.

## Socle monde physique

Pour tout item, inventaire, collecte, interaction, outil, bâtiment, machine, job, production, cargo, marché ou persistance, utiliser ensemble :
- `authoritative-gameplay-backend`
- `physical-world-items-and-interactions`
- `world-item-automation-and-simulation`
- `persistence-and-transactions`
- `quality-engineering-and-release`

Ajouter les domaines touchés : agriculture, chanvre, compost, économie, foyer, marché, métier, PNJ, logistique, construction, navigation, monde ouvert, rendu et UI. Lire également les contrats autoritaires listés dans AGENTS.

## Règles

- Un profil documente aussi pourquoi ses domaines sont inclus et, si utile, exclus.
- Le code/test prévaut sur l'index si un lien est cassé ; corriger l'index et le validateur, ne pas masquer la panne.
- Les Skills meta de `.agents/skills` orchestrent et testent. Elles ne remplacent pas le profil canonique.
- Aucun profil ne peut marquer un skill lu s'il n'a pas été chargé.
