# GANJA DYNASTY — v0.12.2-preview.2

## Fluidité et charge CPU

- Centralisation des poses cosmétiques des villageois dans un ordonnanceur R3F unique.
- Cadence visuelle 30 Hz (low), 36 Hz (balanced), 45 Hz (high).
- Enregistrement/désenregistrement propre des avatars; les avatars masqués ne calculent pas leurs poses.
- Le scheduler ignore les pauses d'onglet et ne déclenche pas de rafale de rattrapage.

## Budget GPU

- Le tier adaptatif low désactive le shadow mapping directionnel, même sur un matériel capable qui a dû rétrograder.
- Les ombres supportées sont restaurées avec une actualisation au retour à balanced/high.
- F3 affiche le nombre d'avatars enregistrés dans le scheduler.

## Compatibilité et limites

- `SAVE_VERSION = 14`, inchangée; aucune migration requise.
- Aucun changement de simulation, déplacement, contrôleur physique, collisions, économie, stocks ou sauvegarde.
- Aucun package runtime ajouté; Aholo Viewer n'est pas intégré.
- Pas de gain FPS chiffré revendiqué : le benchmark réel et le build Vite/Vitest restent à faire.
- Statut : **preview**, pas stable.

Voir `BUILD_REPORT-v0.12.2-preview.2.md` et `NEXT_TASK.md`.
