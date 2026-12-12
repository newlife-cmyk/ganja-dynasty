# Ganja Dynasty v0.12.3-preview.40 — reconditionnement du combustible en quarantaine

- Ajout d’un séchoir et d’un bac de rebut physiques à capacité finie.
- Transport des lots par les PNJ avec A*, réservation de capacité et conservation de l’ItemEntity/provenance.
- Séchage progressif au tick : matière sèche constante, masse humide/PCI recalculés et eau évaporée auditée.
- Re-mesure obligatoire avant réadmission au four ; profils toujours hors seuils reclassés et orientés vers compost ou rebut.
- Recette réelle de compostage des poussières : 3 unités d’intrant → 2 unités de compost, statut final après fin du work order.
- Statuts, événements, mesures, jobs et migrations JSON persistés ; HUD et projections 3D ajoutés.
- Validation ciblée : traitement 60, quarantaine 95, industrie 117, champ→liant 81, champ→combustible 44, compost 33, travailleurs 37, eau 22, TypeScript strict.
- `SAVE_VERSION=14` et `physicalWorld.schemaVersion=1` conservés. Les seuils restent des paramètres de gameplay.

**Continuité Git :** cette reconstruction v40 part du commit v39 fourni `9cc6031`, et non du hash v40 de la session antérieure qui n’était pas dans l’archive v39.
