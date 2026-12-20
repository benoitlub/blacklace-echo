# Atelier des traces

Prototype accessible par `/blacklace-echo/atelier-traces/` après intégration. Le clic « Dessiner » arme une surface ; quitter, annuler ou effacer restent dans la page. Ni caméra, ni publication, ni stockage : la session garde trois canvases séparés jusqu’à fermeture de la page.

## Monter sur un décor

Importer `public/surface-drawing.mjs`, puis appeler
`mountSurfaceDrawing({ surface, material: "rock", announce })`.
Le moteur du décor fournit un SVG local (repère 0–1000 dans les deux axes), attaché au plan visuel du décor. Appeler `setActive(true)` depuis la zone d’interaction générique, puis `setActive(false)` pour rendre la main à la navigation et `destroy()` au démontage. Exposer les commandes d’annulation/effacement dans l’interface hôte. Appliquer `touch-action: none` seulement pour l’état actif de la surface. Les matières acceptées : `rock`, `sand`, `wall`. Tester en tactile et au clavier : flèches/espacement.

Le prototype utilise des fonds SVG de test, pas les décors de production. Il ne contient pas encore le registre qui commandera également la borne FRBS (#79). Le suivi de tête et la projection 3D de la grotte Meta #53 demanderont le raccord à la surface de collision du rendu 3D ; l’exemple SVG ne simule pas ce résultat.

Test navigateur : servir la version construite, puis lancer `node scripts/atelier-traces-smoke.mjs` avec `TRACES_URL` vers la page et éventuellement `CHROMIUM_PATH`. Le script couvre tactile portrait/paysage, matières indépendantes, vague, annulation et clavier.
