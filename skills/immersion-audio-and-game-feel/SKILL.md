---
name: immersion-audio-and-game-feel
description: "Guide le son spatial, la musique dynamique, les retours sensoriels, les effets visuels et la sensation de contrôle dans le RPG navigateur."
---

# Immersion audio et game feel

## Audio

Définir soundscape par biome/heure/météo, zones de transition, distance, occlusion simplifiée, priorité de voix, variation et budget simultané. Les sons des outils/ateliers correspondent à l'action réelle et ne jouent pas si la tâche n'a pas lieu. Musique adaptative par tension, exploration, fête et découverte.

## Feedback

Chaque action possède réponse visuelle/sonore/haptique optionnelle : pickup, récolte, craft, blocage, livraison, amélioration, quest step et erreur. Feedback court, non répétitif et paramétrable.

## Effets

Poussière, vent, fumée, feuilles, pluie, eau, particules et éclairages sont gradués selon le profil matériel. Le postprocessing ne doit pas dégrader la lisibilité ou saturer le GPU bas de gamme.

## Performance et droits

Assets audio compressés, chargement asynchrone, streaming si long, pas de blocage du startup. Provenance/licence documentée. Réduire les voix simultanées et libérer les ressources au changement de zone.

## Validation

Tester spatialisation, transitions, volume, répétition, mute, sous-titres quand parole, reprise après context loss et coût frame/CPU.
