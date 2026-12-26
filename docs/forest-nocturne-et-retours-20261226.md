# Forêt, nocturnes et demi-tours — état 26 décembre 2026

Retour utilisateur à 20h26 : « La forêt présente aussi quelques vues qui ne passent pas en nocturne et ne permettent pas le demi tour. »

## Images nocturnes

Les trois scènes de l'itinéraire côtier ci-dessous n'avaient pas de véritable master nocturne au commit 9748bcab7556d36fe83db4c4cb96f196012d1387. Edition ImageGen ciblée à partir des masters exacts (pas de filtre assombrissant ni de substitution de lieu). Les variantes ont été vues et comparées à leurs sources : tracés, racines, rochers, dolmen, deux piliers spiralés, port et lanternes à leurs places ; quelques différences de végétation et d'effet de lumière n'altèrent pas le chemin. Les variantes sont remises à la taille du master 1536×870 (génération 1666×944) et encodées WebP qualité 91, sans changement de point de vue.

| Scène | SHA256 jour original | SHA256 nuit livrée |
|---|---|---|
| mangrove-inner | 092991ba330d50402a0f22d87a1607635df48687d9eb16a5b019b976189e0f9b | 1eecc1f56da02521dc0b604b6aba4c034d4ba28239c49d4a986d8e7b3748c48f |
| sator-hidden | 97165479b8c961ebcb48eb1d8308a9f043dbc0a096bf8e170973d277bd9e351f | 97059628afd7025ef30224d5c2313c77fb6c6dc1ceee37e7c5915197ded3b421 |
| lantern-return | 121c8e830ef6af71bbbb376a6c5d5d295e42365a1ce2a35a2291711c18e413a8 | f01cd7caa716031c9a1aa4e1dd3a7e943b7489c696e52625d6f96b6360fd4ccf |

Le retour des lanternes de nuit utilisait à tort un autre point de vue, le quai de Rotas. Il utilise désormais son propre escalier en nocturne (page sentier et balade), avec le même trajet local calibré que le master jour. Les liens, ambiance, artefacts, seuils et révélations existants restent inchangés.

## Audit de direction, indépendamment de la lumière

Ne pas confondre un lien de retour à une scène avec une caméra orientée vers le chemin du retour. Le moteur marche 2.5D se déplace uniquement dans le master existant ; inverser son animation ou refléter le panorama ne constitue pas un demi-tour. Le sentier demeure accessible par les liens existants et certains raccords vers la descente sont explicitement nommés « Vue ». Pas d'invention de relief, ni d'ajout de destinations.

| Vue / liaison actuelle | Demi-tour réel aujourd'hui | Maître manquant avant correction |
|---|---|---|
| Entrée de la forêt / premier cercle SATOR → forêt suspendue | Non : scènes avant uniques, retour par lien | contrechamp vers SATOR puis lisière, sur la même passerelle, 180° depuis le jalon stable |
| Forêt suspendue → seuil refuge | Non : entrée en regard vers refuge ; retour forest réutilise vue avant | contrechamp depuis le raccord du refuge regardant la passerelle forestière vers SATOR ; retour en marche avant |
| Refuge de Slobodane (intérieur) → seuil | Non : vue intérieure et vue de seuil frontale ; le `back.webp` existant est une couche de parallaxe, pas une caméra à 180° | intérieur regardant sa vraie sortie + seuil sortant avec marche jusqu'au jalon forestier |
| Passerelle Gateway → intérieur / Cascade | Non : entrée et seuil avant ; le `back.webp` existant est une couche de parallaxe | caméra intérieure vers sortie, contrechamp depuis seuil vers refuge ; côté cascade véritable approche/retour de passerelle |
| Cascade → mangrove (contournement) | Non : vues avant, retour par lien | contrechamp depuis mangrove vers passerelle et cascade, mêmes deux paliers/racines ; ne pas inventer le tour du bassin (#112) |
| Mangrove → sous les palétuviers → second cercle → SATOR | Non : embranchement accessible dans les deux sens, mais animation en regard avant propre à chaque scène | vue retournée depuis l'embranchement et regard tourné vers les racines depuis le second cercle, chemins sur les mêmes rives/ouvrages |
| Mangrove → descente volcanique → plateau → Fournaise | Non : vues avant et segments locaux ; raccords affichés « Vue » | vrais contrechamps et chemins correspondants, pas de fausse continuité, coordonnées/relief à valider |
| Chemin des lanternes ↔ retour vers Rotas | Deux masters déjà distincts, vrais sens de déplacement ; le retour de nuit utilisait précédemment la mauvaise photographie | livré ici : master nocturne propre de l'escalier vers Rotas. Raccords géographiques au port restent ceux existants. |

Observatoire et bibliothèque du Brumeux ne sont pas recalibrés ici. La bibliothèque est un passage secret et ne possède pas un ensemble complet de décors visité ; ne pas inventer une version nocturne de l'observatoire ou du passage, ni désactiver son verrou.

## Mission de production suivante (sans lancement ni dépense)

Pour les contrechamps forestiers (Met’ #117), conserver les maîtres originaux et leurs SHA, repérer la position physique du seuil et les hauteurs, prendre la vue dans les mêmes coordonnées et direction opposée d'une maquette de géométrie de référence, par paire jour/nuit. Valider continuité des passerelles, rives, tronc/racines et rochers, position des seuils, hauteur des yeux. Une scène de sortie doit faire progresser le visiteur vers l'avant dans la direction du retour, jamais exécuter le plan avant à l'envers. Aucun retour sans référence physique suffisante ne peut être considéré comme livré.

Les tests vérifient les trois maîtres jour/nuit, deux sens des liens existants, le chargeur de balade, le canevas sans filtre nocturne, portrait et paysage en émulation Chrome. Pas de nouvelle requête D1, de modèle Cloudflare, d'ajout de PNJ, de changement Octopus ou de publication automatique.
