# Pilote d’intérieur Gaussian : Grotte du Feuch

Le décor d’origine n’est pas remplacé. L’entrée facultative part de la grotte, avec retour direct. Spark + Three sont compilés localement, sans CDN dans le pilote. Sans WebGL2 ou en cas de perte du contexte, le retour au décor reste accessible. Le suivi partagé de l’île n’est utilisé qu’après action explicite ; accès direct : contrôle local existant, jamais au chargement, et arrêt lorsqu’on quitte. Les flèches et le toucher fonctionnent sans caméra.

`scene.mjs` pointe par défaut sur un décor **procédural d’essai**, construit avec de vraies primitives Gaussian. Il permet de prouver l’occultation, pas de valider la fidélité artistique de la grotte. Dans le futur, placer un fichier local approuvé (.spz/.ply/.splat) sous `public/grotte-splat/`, configurer son chemin dans ce fichier et recaler la caméra. Vérifier la paroi de dessin séparément : le splat n’est pas une géométrie de collision.

Production (Metaverse Creator, mission privée #53) : partir de la même salle modélisée et de vues couvrant l’alcôve et le bassin, avec poses cohérentes. Sur une machine CUDA autorisée, utiliser Splatfacto, exporter en PLY et compresser en SPZ après contrôle. Aucune reconstruction entraînée ou GPU n’a été lancée par cette intégration. Valider le rendu et la fluidité sur Android réel avant de remplacer quoi que ce soit.

Construction après installation des dépendances du site :

```sh
npm ci --prefix tools/grotte-splat
npm run build --prefix tools/grotte-splat
npm run build
npm run preview -- --host 127.0.0.1 --port 8080
# Dans un autre terminal :
node scripts/grotte-splat-smoke.mjs
```
