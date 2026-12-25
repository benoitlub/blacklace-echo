# Affichage temporaire des événements sur les écrans de Blacklace

Le module EventPoster est un lecteur d'affiches réutilisable, pas un calendrier ni un simulateur de présence. Il est raccordé au visualiseur du Max Liberty et à l'écran vidéo de la boutique Pro.hibited, sans modifier leurs médias existants.

## Ajouter une campagne
- Renseigner une entrée approuvée dans le registre d'événements (`public/blacklace-events.mjs`) avec des instants absolus en UTC, les libellés lisibles en heure de Paris et une fenêtre d'annonce explicite.
- Déposer l'affiche approuvée (SVG/PNG/JPEG/WebP) dans `public/assets/events/` et transmettre son chemin relatif `posterPath`. Le registre choisit la variante pertinente selon le créneau. Aucun chemin externe ni média audio ne passe dans le lecteur.
- `getAnnouncement(now)` renvoie `null` lorsqu'aucune programmation n'est active, ou `{title, subtitle?, dayLabel, venue, posterPath, slots, relatedEvents?}`. Un créneau contient `{id, startMs, endMs, timeLabel, label}`. L'ancien champ `carnival`, un seul créneau complémentaire, reste accepté. Le registre ne doit renvoyer que les créneaux encore pertinents.
- Le lecteur réévalue le registre aux fins de créneaux et lors du retour au premier plan. La lecture native de l'affiche est volontaire et silencieuse. Sur l'écran vidéo, le média reste en pause à la fermeture de l'affiche; le visiteur choisit lui-même de le relancer. Sur Max, le visualiseur reste disponible et retrouve immédiatement son aspect.
- Les annonces ne créent ni audience, ni présence, ni livraison fictive de Marty. Le lecteur ne diffuse rien hors de l'île. Le registre ne déduit pas d'événements non approuvés.
- Exécuter `node scripts/event-announcement-smoke.mjs` après build avec le preview Vite. Les tests actuels vérifient les deux écrans sur Chromium tactile portrait/paysage, la disparition aux limites temporelles et la reprise normale des médias.
