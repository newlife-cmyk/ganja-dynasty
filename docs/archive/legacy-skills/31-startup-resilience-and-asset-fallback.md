# Skill 31 — Démarrage résilient et fallback des assets

## Règles
- Aucun asset facultatif ne doit suspendre toute la scène jouable.
- Chaque modèle chargé par `useGLTF` doit avoir un `Suspense` local avec un placeholder immédiatement visible.
- Les erreurs de chargement doivent être interceptées par un ErrorBoundary local et laisser le placeholder en place.
- Ne pas appeler `useGLTF.preload` globalement si le chargement bloque ainsi la totalité de la zone.
- Le joueur, la physique, les commandes, la caméra et le HUD doivent rester montés pendant le chargement des bâtiments.
- Le Canvas doit afficher un message si le contexte WebGL ne peut pas être créé.
- Le README doit expliquer le lancement par Vite : `index.html` ne doit pas être ouvert directement en `file://`.

## Validation
- Supprimer temporairement le GLB : le jeu doit démarrer avec les cottages de secours.
- Restaurer le GLB : les cottages détaillés doivent remplacer les placeholders sans téléportation du joueur ni remount de Physics.
- Simuler un échec de chargement : la scène doit rester jouable et l'erreur doit être loggée.
- Tester WebGL désactivé : le message HTML de Canvas doit être visible.
