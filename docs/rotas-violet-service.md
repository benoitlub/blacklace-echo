# Violet au salon de thé de Rotas

Violet est une **présence scénarisée locale**, choisie par Benoît, et non une affirmation de présence ou d'activité autonome Sherlock. Elle accueille le visiteur au comptoir; aucun service ne commence avant l'action explicite (dialogue ou tasse existante). Le second état montre le plateau approuvé et conserve la réponse déjà écrite. Le bouton « Voir la tasse » recadre le décor de la scène, sans nouvelle navigation. Une balise compacte permet de retrouver Violet quand le cadrage portrait ne montre pas le comptoir. Pas de nouvel horaire, requête, mémoire globale, visite, paiement, caméra native ou nouveau moteur d'animation.

## Actifs et profondeur

- `violet-welcome.png` (460×708 RGBA, SHA256 `503085ffd8da47cb7166c47dfea38482a26001624b732dfa208f11711c856c57`): détourage de l'image exacte fournie par Benoît à 0,600 s, sans génération ni modification de son visage.
- `violet-tray.png` (388×1024 RGBA, SHA256 `d42cd21759a3166cd3bc9cadc62297c9be99d672ad49fb43b960e3b9dcf48f59`): découpe intacte de la pose plateau de la planche validée. La séquence complète de déplacement n'est pas ajoutée : le changement de pose demeure au comptoir.
- Décor natif 1672×941, masque de comptoir, urne, tasse et cloches. Les calques TeaDepth et TeaReflection existants, maîtres homologues de jour/nuit, et leurs coordonnées restent inchangés. Le personnage seul reçoit un éclairage nocturne adapté.
- Le dialogue utilise les styles globaux de conversation et le cadre existant; mesure les rectangles réellement visibles (décor, tasse, flyers et sortie), protège le visage et propose un repère compact si nécessaire. Les boutons conservent une cible de 44 px. La pose ne s'anime pas automatiquement et n'introduit aucun mouvement quand les animations sont réduites.

## Vérification

Parcours navigateur du vrai Shell, Rotas → terrasses → salon, aux quatre profils portrait/paysage × jour/nuit. Vérifier les deux images décodées, l'occlusion, la position du dialogue, le service tactile/clavier, le reflet existant, le recadrage vers la tasse, le zoom et retour, sans nouvel appel réseau. Les scénarios locaux interceptent les mutations et ne comptent aucune visite réelle.
