# Rencontres selon le lieu et la vie de l’île

## Comportement

Natasha, Marty, Slobodane et Nikolas disposent d’une rencontre accessible depuis leur présence dans la scène. Le panneau propose trois thèmes de conversation, une réponse écrite localement et une action adaptée : transmission de Natasha, Gateway Experience, sentier vers la forêt ou playlist de Nikolas. Le panneau indique que le dialogue est scénarisé. Aucune réponse de modèle ni nouvel événement de conversation Sherlock n’est inventé.

La liste Habitants de Rotas et les repères du décor ouvrent la même rencontre pour ces quatre personnages. Les anciens doubles repères de Rotas sont supprimés. Un portrait indisponible laisse le nom et la conversation utilisables ; les personnages sans portrait 2D gardent une initiale. Ce lot ne place pas leurs GLB dans les scènes.

Échap ferme la rencontre et rend le focus à son bouton. Si la présence ou sa disponibilité disparaît, le panneau se ferme avec un message neutre. Une perte réseau ne prétend pas que le personnage s’est déplacé. Les rencontres du Max Liberty restent accessibles en dehors du canevas décoratif masqué aux lecteurs d’écran. L’ouverture de Spotify utilise la pause et la reprise du conteneur immersif existant.

## Priorité des informations

1. Le lieu reste celui du monde Sherlock. La visite ne déplace jamais un habitant pour remplir une scène.
2. `available: false` et l’occupation `rest` ferment la rencontre, même avec un feuch élevé.
3. Une occupation explicite autorisée par le monde, comme `broadcast`, garde la priorité sur la routine horaire.
4. Sans occupation explicite, les règles ci-dessous proposent une disponibilité et un thème selon l’heure et le feuch.

Une transmission de Natasha n’est proposée que si son occupation reçue est `broadcast`. La disponibilité de la routine ne crée pas de faux direct.

## Réglages de simulation proposés

Ces valeurs sont des réglages de visite modifiables dans `public/resident-policy.js`, pas un calendrier canonique validé par l’auteur. Elles n’écrivent aucun déplacement dans le journal.

| Personnage | Règle sans occupation explicite | Variation avec le feuch |
| --- | --- | --- |
| Natasha | Discussion de 7 h inclus à 22 h exclu | Disponible aussi hors de ce créneau à partir du niveau 2 |
| Marty | Livraison de 6 h inclus à 21 h exclu | Gateway entre 21 h et 1 h au niveau 1 ou plus ; niveau 3 ouvre aussi les autres heures |
| Slobodane | Disponible de 6 h inclus à 19 h exclu ; méditation avant 10 h | Méditation après 19 h au niveau 1 ou plus ; niveau 3 ouvre aussi les heures avant 6 h |
| Nikolas | Travail de 10 h à 19 h ; disponible de 19 h à minuit | Disponible jusqu’à 3 h au niveau 1 ou plus ; niveau 3 ouvre aussi les autres heures. Un thème DJ exige Max Liberty, Ludmila ou Fournaise |

## Projection publique et compatibilité

Le Worker ajoute `world.hour`, `world.timeZone`, `world.feuch` et `world.cycle` au flux public, puis calcule les disponibilités avec la même politique que le navigateur. L’heure technique utilise Europe/Paris par défaut et peut être réglée par `SHERLOCK_WORLD_TIMEZONE`. Le feuch est ici un indicateur de visite dérivé de la plus forte intensité des signaux publics existants, entre 0 et 3. Aucun état caché supplémentaire n’est publié.

La liste moderne `residents`, y compris vide, prime sur les anciennes entrées. Une liste mal formée ne réactive pas des présences historiques. Les identités dupliquées ou les positions contradictoires sont écartées. Le repli ancien prend le dernier instantané de chaque habitant et rejette une position contredite par un déplacement plus récent.

Au port, le démarrage attend aussi la configuration publique différée pour éviter une absence de rencontres liée à l’ordre des scripts.

Le navigateur reste compatible avec l’ancien Worker : il applique alors les règles à partir de l’heure locale du navigateur et des signaux disponibles. Après mise en ligne du Worker, les visiteurs partagent l’heure publiée. La centralisation de toute l’horloge visuelle et de la météo de l’île reste distincte de ce lot.

La promenade côtière utilise uniquement ses correspondances déjà établies : SATOR, cascade du Reboot et Fournaise. Une présence à SATOR n’est pas copiée dans la forêt ou le refuge. Les autres lieux nécessitent l’extension explicite du registre et du graphe Sherlock.

## Essai sans modifier le monde

`/experiments/encounters/` présente une simulation locale clairement nommée. Heure, feuch et lieu sont réglables. Les positions de cet écran sont des données d’essai ; aucune écriture n’est envoyée au serveur. Cette page permet de revoir les créneaux avant leur adoption comme éventuel calendrier narratif.

## Validation et mise en ligne

Le build Vite, le contrôle TypeScript, le regroupement du Worker avec esbuild et 70 tests Vitest passent en local.

Les tests de politique couvrent les créneaux et leurs limites, les occupations prioritaires, les données invalides, les doublons, les instantanés anciens et les lieux contradictoires. Les tests de projection couvrent l’heure partagée, le repos, le niveau de signal et l’absence de modification du monde.

Le script `scripts/resident-encounters-smoke.mjs` vérifie les quatre dialogues, Échap et le focus, les changements d’heure et de feuch, les portraits manquants, les liens, Spotify, les erreurs réseau et l’ancien format du flux. Le parcours passe en formats mobile et bureau avec Chrome Headless Shell 131 et mouvement réduit, sur Rotas, Max Liberty, SATOR et le port. Les captures ont été inspectées. Il contrôle aussi la page de simulation et l’absence de déplacement implicite de SATOR vers la forêt. Les parcours de continuité et de nuit ont également été vérifiés ; le contrôle Rotas passe sur mobile, bureau et paysage. Les autres scripts conservent leurs scénarios de navigation et utilisent un flux vide déterministe ; les présences sont testées dans le script dédié.

La mise en ligne nécessite le site et le Worker. Leur compatibilité permet une transition progressive, sans migration D1 supplémentaire. Les essais Android/iOS physiques, Safari et l’appréciation des dialogues restent à faire. Les règles horaires restent proposées tant qu’elles n’ont pas été adoptées par Benoît.
