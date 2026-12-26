# Natasha · présence et nouvelles du loft

Le loft est une sous-scène de Rotas, non un nouveau saut dans le graphe. Sherlock
peut proposer `studio-session` seulement à Natasha quand elle est à Rotas.
Le flux public ajoute `scene: "natasha-loft"` après une décision effectivement
persistée. Une diffusion générique, un ancien événement "presence", l'heure et
un décor visible ne prouvent pas qu'elle est au loft. Un départ efface
l'occupation et le marqueur. L'apparition du studio dans les choix n'oblige
pas l'agent à s'y rendre.

L'entrée technique est `/loft-natasha/`. Elle lit le flux public à l'ouverture,
au retour sur l'onglet et toutes les 15 secondes tant qu'il est visible.
Pas d'identifiant ni stockage de visiteur, aucun message saisi par le visiteur.
La mini-conversation se débloque uniquement quand la présence et la
disponibilité concordent. Les nouvelles reprennent un déplacement ou une
rencontre publics récents entre habitants connus. Le dialogue de la rencontre,
les intentions, les signaux cachés et les lieux privés ne sont pas repris.

Accès depuis le petit quai de Rotas ou directement via `/loft-natasha/`.
Les trois vues validées avancent par étapes (approche, seuil, intérieur).
Les trois calques PNG partagent exactement le cadrage de l’intérieur ; la
scène sans Natasha conserve le décor d’origine. Aucun média BNN24 privé
n’est inclus. Le signal de présence reste indisponible sur un ancien Worker.
