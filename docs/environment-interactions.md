# Nature réactive : module local, scènes existantes
Le module browser `public/environment-interactions.mjs` est une surface commune de
petites interactions, sans état serveur ou progression de quête, sans nouvelle
présence PNJ, musique ni changement de météo. Les coordonnées sont des UV du
master photographique, pas des pourcentages arbitraires de l’écran.

## Contrat réutilisable
- `mountEnvironmentInteractions(root,{staticFrame,redraw,eventRoot,enabled})` : une
  couche d'effets sans interception du regard. `eventRoot` est le vrai propriétaire
  de la capture pointer (le stage en promenade).
- `select(scene,phase)` change les habitats et supprime les précédentes réactions.
- `staticFrame(item)` renvoie une projection UV → pixels de la scène, le véritable
  plan image (far/middle/near quand adapté), et son filtre actuel. `imageFrame` lit
  les transformations/cadrage/position réellement appliqués. Pour le quai,
  `backgroundFrame` connaît les dimensions du fond.
- Le moteur de marche appelle `projected({project,source,screen:true,filter})`
  directement après son painter, à partir de `projectScenePoint`. Le module
  utilise le tampon réel pendant sa validité. `projected(null)` revient au plan
  statique. `redraw` ne relance une peinture en pause que pour obtenir des pixels
  présents; les images ou les shaders d'origine ne sont pas modifiés.
- Une feuille se courbe par petite déformation locale de ses pixels échantillonnés,
  bord en dégradé et retour au repos. Les oiseaux sont des silhouettes originales
  de petite échelle, distinctes (goéland, oiseau du couvert, papillon nocturne).
  L'oiseau quitte la vue après le toucher, sans respawn avant la prochaine scène.
- Emplacement réel, hit target clavier 44 px, focus visible. Le toucher se fait
  sur le décor lui-même; le drag/lien/contrôle n’est pas arrêté ni synthétisé.
  Un point recadré hors écran disparaît, n'est pas déplacé artificiellement.
  Mouvement réduit : réaction statique de la feuille, départ instantané d'un
  animal, aucune animation à mouvement imposé. Effets annulés à la sortie.
- Il n'y a pas de nouveaux panneaux, de collecte, de suivi du visiteur, de POST,
  ou de donnée de présence. Le carnet et l'Œil égaré restent indépendants.

## Vues configurées
| Vues | Intervention réelle |
| --- | --- |
| Port, plage Porsa | Goélands posés, envol ; uniquement le jour. |
| Quai et rond-point de Porsa | Vigne près de la jarre, jardinière, fleurs de l'arche et pot ; coordonnées différentes visibles selon cadrage. |
| Place de Rotas, marché, terrasses du thé, passage de la côte | Lierre du dôme/feuillage bas, plantations et fleurs des véritables perspectives. |
| Sentier côtier, lisière, SATOR, forêt suspendue | Fougères, orchidées, feuilles au pied de la pierre et près du pont; goéland, oiseau du couvert et papillon nocturne selon habitat. |
| Cascade, mangrove, descente, Plateau Céleste, Fournaise, chemin des lanternes | Fleurs, feuilles suspendues, plantes et fougères sur les masters réels propres à chaque vue. |

18 vues configurées de jour, 16 de nuit (pas de goéland nocturne inventé).
Les autres scènes (intérieurs de MJ et Rotas, Max Liberty, petit port, Institut,
seuils et refuges, Gateway, grottes, jardins/terrasses Moscovium, autres routes,
observatoire, yacht etc.) ne reçoivent pas de point fictif. Le Siestodrome
`#349` conserve sa propre eau, ses oiseaux, papillons, ciel et panorama 180°,
sans seconde couche superposée. Ce sont les prochains points d’intégration
à valider à partir de leurs vrais plans, pas des vues annoncées achevées.

Les deux scripts CI contrôlent le vrai parcours `/island/` en portrait et
paysage (toucher, clavier, pan, retour, quête, pixels réellement échantillonnés),
et les dix vues côtières dans leurs vrais décors jour/nuit en station immobile.
