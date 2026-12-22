# Le Seuil — ressources et réalisation

L'entrée est désormais compilée par Vite depuis `port/index.html` et
`src/port/arrival.ts`. Ne pas recréer `public/port/index.html` : il écraserait
l'entrée compilée. L'URL publiée reste `/blacklace-echo/port/`.

Ressources vérifiées et conservées :
- `public/port/port-jour.webp` : panorama auteur 1536 × 864.
- `public/port/port-nuit.webp` : panorama auteur 1536 × 864, même géographie.
- `public/port/marie-jeanne.webp` : portrait indépendant avec transparence.
- `public/port/title-font.json` : Helvetiker Bold depuis Three.js ; licence
  MAGENTA incluse dans les métadonnées du fichier.

Le titre utilise TextGeometry et des matériaux de face/tranche. La caméra
traverse son plan, de z=20 à z=-4, en 6,7 s, puis la révélation dure 1,3 s.
Les images restent des plans 2,5D dérivés du même panorama, avec masques
progressifs ; ce ne sont pas des bâtiments reconstruits ou des calques détourés.
Le mode sans WebGL ou avec mouvement réduit ouvre directement le dialogue.

Les trois répliques viennent de `src/sherlock/arrival.ts`. Les lieux, le portail
plein écran, Rotas, les salles Feuch, HoloMap et les conversations vérifiées
existantes sont conservés. Les étiquettes de présence utilisent le flux public
Sherlock configuré par `VITE_SHERLOCK_PUBLIC_FEED_URL`, sans simulation locale.
Sans flux, aucune présence n'est inventée. Les déplacements détaillés restent
rendus dans Rotas et HoloMap par leurs composants existants.

Le son est une ambiance de mer synthétisée localement après un clic explicite,
muette par défaut. Aucun serveur ou abonnement ajouté. Webcam inutilisée ;
le capteur d'orientation existant reste facultatif et demande une permission
uniquement après un clic explicite.

Validation et limites : voir `docs/LE-SEUIL-VALIDATION.md`.

## Raccord guérite
- Candidat extérieur canonique de Metaverse Creator #60 : `public/assets/port/guerite-mj-exterieur-jour.png` (PNG 1024 × 576, SHA256 8445728da5c413f133e5aee1beb0b37ee00510deba08ef86f3d2d017b5fa95c2).
- Posture originale transparente Marie-Jeanne (PNG 1672 × 941, SHA256 637ec1996ae953a33177efa1fb83a88ff3cae191dcd33d976c7586631a57c535), séparée du décor.
- Le visiteur débarque, marche, découvre le seuil extérieur, puis entre volontairement. Le seuil nocturne utilise le véritable rendu Klein de cette même architecture, issu de la mission #60 : `public/assets/port/guerite-mj-exterieur-nuit.png` (1024 × 576, SHA256 20761b6799bc0e6a7ccfb6ee0c82d81ece6a8e8d615d5e0d058b4b7cfb903320). Si son chargement échoue, le véritable panorama de nuit du port et l’accès en pied de scène restent disponibles ; aucun filtre ni image diurne la nuit.
- Marie-Jeanne est affichée uniquement lorsque le flux public Sherlock confirme le lieu, la scène de guérite, l'activité accueil et la disponibilité. Sans confirmation, le comptoir est vide et la conversation indisponible. Le joueur peut demeurer en attente, sortir ou explorer.
