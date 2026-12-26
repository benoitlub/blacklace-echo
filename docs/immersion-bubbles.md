# Bulles d'immersion

Le module réutilisable `src/lib/immersion-bubble.ts` accepte six faces distinctes par ambiance (jour et/ou nuit), des points d'intérêt locaux, une orientation initiale et une destination de retour. `mountBubble(host, scene, night)` monte la caméra dans un conteneur dimensionné ; `setLook(yaw,pitch)` permet un éventuel adaptateur externe, et `dispose()` libère les ressources. Aucun accès caméra ni capteur n'est demandé.

Pilote isolé : `metaverse/rotas-360/`, nuit uniquement. Six JPEG 448×448 fournis par Metaverse Creator (mission #65), autorisés à la publication par Benoît le 26 décembre 2026. L'ordre des faces Three.js +X,-X,+Y,-Y,+Z,-Z est east, west, ceiling, floor, north, south. Les 12 paires de bords ont été comparées ; elles sont toutes raccordées dans cet ordre. Vue initiale : fontaine. Aucun filtre de nuit, aucune autre image candidate. Le bouton de retour rejoint la place de Rotas existante. Pas de modification des itinéraires canoniques.

Le panorama propose une rotation complète et un mouvement vertical ; ce n'est pas un déplacement avec profondeur/parallaxe. Si WebGL ne fonctionne pas, la vue fixe de la fontaine reste disponible. L'intégration des gyroscopes, de l'audio spatial, des hotspots narratifs et des transitions est ultérieure.
