# Playthrough et débogage navigateur

Reproduis le scénario avec navigateur/Playwright réellement disponible. Enregistre commit/branche, build, URL, navigateur, version, viewport, DPR et renderer/backend réellement utilisé.

- Partir d'une sauvegarde/seed reproductible.
- Capturer l'état initial, console, réseau et statut renderer.
- Jouer les vraies commandes du joueur, sans mutation de store ou DOM de test qui contourne l'UX.
- Vérifier le résultat visible et l'état métier autoritaire.
- Pour un flux physique : ID stable, quantité, provenance, parent unique, réservation, événement et save/reload.
- Pour PNJ : assignation → réservation → route → travail → output → cargo → destination → stock.
- Capturer screenshot/trace si possible ; un délai de capture ne doit pas effacer les assertions fonctionnelles.
- Rapporter séparément les tests navigateur et contrôle complet du bureau.
