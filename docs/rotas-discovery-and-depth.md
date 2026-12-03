# Rencontres et promenade de Rotas

## Rencontrer et comprendre

Le conteneur conserve un bouton « Habitants et récits » accessible pendant la visite. La liste s’appuie sur la projection Sherlock : « Rejoindre » mène au lieu déclaré et ouvre la rencontre si la personne est encore disponible. Aucune personne au repos, absente, déplacée ou non confirmée n’est inventée. Le Club Rouge ne propose pas de faux accès tant qu’une scène dédiée n’existe pas. Au port, la rencontre attend que l’exploration soit visible.

Marty, Natasha, Slobodane et Nikolas ont chacun deux récits publics supplémentaires. Ils présentent Rotas, les rôles des personnages, les anomalies, la forêt SATOR, le refuge et la musique/Fournaise. Les éléments privés ou encore à l’état de brouillon du lore ne sont pas révélés. Après écoute, le récit est conservé dans `blacklace.stories.v1` sous un identifiant connu, sans stocker de texte arbitraire. Le carnet reste lisible hors ligne. Les premiers repères sont disponibles sans attendre une présence.

## Nouveaux pôles

La place ouvre la Maison de l’Œil ; les terrasses ouvrent l’intérieur du salon de thé ; les escaliers montent aux balcons. Chaque intérieur a des observations et un retour vers la rue. Les nouvelles observations sont conservées dans `blacklace.rotas.observations.v1`. Les décors intérieurs sont des propositions visuelles nouvelles, cohérentes avec la pierre dorée, le turquoise, les spirales et les lanternes du village.

La place et les balcons donnent accès à la promenade vers l’autre rive, puis au loft de Natasha, à la maison bulle de Lolo et au FeuchLab de Nikolas. Ce dernier rejoint la Fournaise, qui dispose du lien inverse. Le chemin de l’autre rive rejoint directement le port et Rotas. Ces visites n’attribuent pas de nouvelle position aux personnages : les trois habitations ne sont pas encore des lieux du moteur Sherlock.

## Nuit et cinq plans

Les six vues extérieures de Rotas disposent d’illustrations nocturnes dédiées, créées à partir des sources existantes : lanternes et fenêtres éclairées, suppression de la lumière du jour, mer et reliefs nocturnes. Le filtre nocturne global est retiré de ces nouvelles images. Les six sources diurnes restent disponibles.

`RotasParallaxLayers.tsx` affiche cinq surfaces :

1. Ciel indépendant, sans architecture ni relief peints dans ce plan.
2. Paysage côtier lointain, avec alpha transparent au-dessus des reliefs, en deux variantes jour/nuit. Ce fond est recomposé depuis la place et partagé entre les vues.
3. Architecture, isolée par une matte sémantique alignée sur chaque vue.
4. Rues et terrasses, avec des masques distincts suivant le sol.
5. Bordures végétales et objets proches.

Les vitesses de déplacement diffèrent et reprennent le mouvement de souris et le suivi facial existants. Le mouvement réduit désactive ces transformations. Les mattes à cinq classes sont créées depuis les illustrations nocturnes ; le navigateur en tire quatre surfaces RGBA et le ciel indépendant. Les traits sombres des mattes héritent des classes voisines afin de ne pas créer de trous dans les façades. Une marge de couleurs des plans inférieurs est prolongée uniquement sous les silhouettes plus proches pour éviter les liserés du fond lors des petits mouvements. Les raccords lors du mouvement restent à examiner sur appareils physiques. L’image complète reste le repli tant que les surfaces ne sont pas chargées. Le fond lointain ne contient pas les grands bâtiments du premier plan, ce qui évite de les répéter derrière leur découpe.

Les nouveaux intérieurs et les habitations utilisent leurs propres illustrations ; ils ne sont pas annoncés comme des scènes extérieures à cinq plans. Leurs variantes nocturnes dédiées et leur découpage restent un lot distinct.

## Contrôles

- Voyage vers un habitant, ouverture automatique, récit ajouté au carnet, lecture hors ligne, respect du repos, focus et absence de fausse présence.
- Aller-retour dans les trois pôles de Rotas, puis dans les trois habitations et entre FeuchLab et Fournaise ; continuité du conteneur et retour au port.
- Six vues nocturnes réellement différentes des vues de jour ; cinq plans présents ; ciel sans image de bâtiment ; fond distinct jour/nuit ; mouvements réduits et cycle Aloisia.
- `npm test`, `npx tsc --noEmit -p tsconfig.app.json`, build de production et scénarios Chromium mobile/bureau (`scripts/island-discovery-smoke.mjs`, `scripts/rotas-night-smoke.mjs`, tests de continuité et rencontres existants).

La fluidité sur Android/iOS physiques, Safari, et l’approbation artistique des nouveaux lieux restent à vérifier.
