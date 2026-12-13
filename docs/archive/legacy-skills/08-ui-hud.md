# SKILL 08 — UI et HUD

Interface HTML responsive au-dessus du canvas : stress, mini-carte, quête active, monnaie, dialogue, inventaire et journal. Focus visible, aria-live, Tab/Entrée/Échap. Mobile : commandes tactiles d'au moins 44 px et texte minimal 14 px.

## Acceptation
Tous panneaux utilisables au clavier; cibles tactiles ≥44 px; lisibilité mobile; dialogues annoncés aux lecteurs d'écran.


## État build 0.4.0
Inventaire consultable au clavier (`I`) et au bouton tactile, fiches d’objets et actions contextuelles. Les messages du jeu sont exposés avec `role=status` et `aria-live=polite`. Les attributs du personnage sont affichés dans le panneau. Vérification clavier/mobile et critères WCAG encore à exécuter au runtime.
