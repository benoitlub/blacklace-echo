# Les rues nocturnes de Rotas

## Rendu

Les six illustrations existantes restent les fonds de la place, du salon de thé, du marché, des escaliers, de la côte et des boutiques. Leurs fichiers, leurs proportions et leurs points de passage restent identiques de jour comme de nuit.

La nuit associe une base froide à des éclairages chauds positionnés sur les lanternes peintes. Un second rendu de la même illustration, masqué autour de ces lanternes, révèle le verre, le cuivre et la pierre éclairée. Le masque suit le canevas pendant le déplacement et le zoom ; les halos ne reçoivent aucun clic. Le rayon des sources latérales du salon de thé tient compte du recadrage sur téléphone.

Le petit accessoire SVG de lanterne ajouté par-dessus les vues du thé et des boutiques est remplacé par cet éclairage des lanternes présentes dans l’image. Les repères et les interactions restent au premier plan.

Les halos peuvent varier légèrement avec les graves de la musique interne analysée par le moteur existant. Le mouvement réduit conserve un éclairage fixe et supprime les fondus. Aucune capture de Spotify n’est ajoutée.

## Une même information pour la lumière et le son

`public/island-ambience.js` résout l’ambiance : jour local de 7 h à 19 h, nuit le reste du temps ; une phase connue de Feuch, Reboot ou SATOR peut imposer une autre lumière. Un signal neutre, une phase inconnue ou une valeur nuit mal formée conserve le repli local.

Le moteur Aloisia publie le même état aux effets visuels et à l’habillage React. Rotas ne lance plus son propre second sondage réseau. Ce lot ne centralise pas encore toute l’horloge, la météo et les présences de l’île.

## Vérifications

Le build Vite, TypeScript et 56 tests Vitest sont vérifiés. Les quatre nouveaux tests couvrent les limites de jour/nuit et le traitement des événements distants.

Le script `scripts/rotas-night-smoke.mjs` fixe le temps et la réponse d’ambiance pour comparer les six scènes. Il vérifie les illustrations d’origine, les masques, le changement jour/nuit commun au son et au décor, le repli sur l’heure locale, les interactions et le retour au port. Les captures permettent de contrôler la lisibilité aux formats mobile et bureau. Les captures ont été inspectées en format mobile. Le parcours de continuité passe également sur bureau et mobile ; le contrôle Rotas existant passe sur mobile, bureau et paysage. Les essais utilisent Chrome Headless Shell 131, en mouvement réduit sur mobile et sans réduction de mouvement pour les captures nocturnes de bureau.

## Limites de validation

Il s’agit d’un éclairage composé dans le navigateur, sans nouvelle peinture nocturne ni géométrie 3D. Les emplacements suivent les lanternes de chaque illustration. Safari/iOS et les performances sur téléphone physique restent à contrôler, ainsi que l’appréciation du rendu par Benoît. Le calendrier et les apparitions de Natasha, Marty, Slobodane et Nikolas constituent le lot suivant.
