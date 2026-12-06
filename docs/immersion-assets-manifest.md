# Inventaire de production — état partiel, à vérifier sur les binaires

Aucun fichier n'est déclaré absent sur la seule base de ce manifeste. Les chemins sont des destinations proposées sous public/. Les dimensions et l'alpha doivent être mesurés sur les fichiers réels.

| Décor | Destination | Jour/nuit/5 plans | Direction |
|---|---|---|---|
| Max Liberty | `assets/rotas/max-liberty/` | À contrôler | wide bar, tables, sea openings, Nikolas booth |
| Salon de thé | `assets/rotas/tea-interior/` | À contrôler | carved wood, ceramics, copper lanterns, plants, plaza windows |
| Maison de l’Œil | `assets/rotas/eye-interior/` | À contrôler | circular dome, mosaics, archives, balcony access |
| Balcons | `assets/rotas/balconies/` | À contrôler | stone balconies overlooking plaza |
| volcanic-descent | `assets/coastal-walk/volcanic-descent/` | À contrôler | volcanic-descent |
| celestial-plateau | `assets/coastal-walk/celestial-plateau/` | À contrôler | celestial-plateau |
| observatory | `assets/coastal-walk/observatory/` | À contrôler | observatory |
| mushroom-garden | `assets/coastal-walk/mushroom-garden/` | À contrôler | mushroom-garden |
| lantern-path | `assets/coastal-walk/lantern-path/` | À contrôler | lantern-path |
| furnace | `assets/coastal-walk/furnace/` | À contrôler | furnace |
| brumeux-library | `assets/coastal-walk/brumeux-library/` | À contrôler | brumeux-library |
| underwater-cave | `assets/coastal-walk/underwater-cave/` | À contrôler | underwater-cave |
| natasha-loft | `assets/rotas/natasha-loft/` | À contrôler | natasha-loft |
| lolo-bubble | `assets/rotas/lolo-bubble/` | À contrôler | lolo-bubble |
| nikolas-feuchlab | `assets/rotas/nikolas-feuchlab/` | À contrôler | nikolas-feuchlab |
| ludmila-yacht | `assets/rotas/ludmila-yacht/` | À contrôler | ludmila-yacht |

## Prompt Morphic commun
Pour chaque décor ci-dessus dont le contrôle confirme une lacune : reprendre le master existant et la direction indiquée, cadrage horizontal 1920×1088, caméra fixe, composition identique jour/nuit. Exporter day/master.png et night/master.png, puis dans chaque dossier 01-sky.png (opaque), 02-background.png, 03-middle.png, 04-near.png, 05-foreground.png (RGBA véritable, zones transparentes, sans fond damier). Compléter les zones occultées sans modifier les contours ni déplacer la caméra. Ne pas régénérer les masters utilisables.

## Audio
CREDITS.txt liste ocean, birds, space-ranger, trance-adventure, osmotic-memory et liquid-flame. Présence et qualité à vérifier. Musiques désactivées en attendant sélection. Besoins: vagues, vent, oiseaux marins, fontaine, forêt, feu, grondements, jazz lounge, downtempo acoustique, groove Moscomiul Break, ambient cosmique. Enregistrements autorisés uniquement.

## Validation
Non exécutée : build, CI, navigateur, Android, caméra, audio, fullscreen, jour/nuit, navigation, artefacts. Aucun nouvel intérieur n'est activé sans master vérifié.
