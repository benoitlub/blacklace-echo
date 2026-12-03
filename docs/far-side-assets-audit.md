# Audit des décors après la Fournaise

Vérification du 3 décembre 2026 dans `benoitlub/blacklace-echo`, complétée par la recherche des fichiers déjà créés. Les cinq étapes après la Fournaise sont déclarées dans le parcours, mais aucune ne possède encore de dossier de visuels intégré. Il faut récupérer les derniers rendus de Morphic avant de recréer des décors.

| Étape | Route | Jour intégré | Nuit intégrée | Cinq plans intégrés |
| --- | --- | --- | --- | --- |
| Descente volcanique | `coastal-walk/#volcanic-descent` | Non | Non | Non |
| Plateau céleste | `coastal-walk/#celestial-plateau` | Non | Non | Non |
| Observatoire | `coastal-walk/#observatory` | Non | Non | Non |
| Jardin des champignons | `coastal-walk/#mushroom-garden` | Non | Non | Non |
| Chemin des lanternes | `coastal-walk/#lantern-path` | Non | Non | Non |

Le parcours relie Fournaise → descente → plateau → jardin → lanternes → port. L’observatoire est une branche du plateau. Les dix étapes précédentes possèdent un master et trois plans `far`, `middle`, `near`, en jour et nuit. Leur lecteur charge trois plans ; il reste à séparer le ciel du fond et à étendre ce lecteur aux cinq couches demandées.

Pour les cinq étapes ci-dessus, la livraison cible représente **dix variantes et cinquante fichiers de plans**, plus les masters. Un plan sans ciel, pour une scène intérieure par exemple, peut être entièrement transparent ; il ne faut pas inventer d’ouverture.

## Fichiers déjà créés mais non intégrés

- **Bibliothèque du Brumeux :** le paquet `brumeux-parallaxe-final.zip` a été retrouvé et son contenu vérifié. Il contient `day/master.webp`, `day/far.webp`, `day/middle.webp` et `day/near.webp`, de 1672 × 941 pixels. Les deux derniers sont RGBA. Le README indique un fond reconstruit, des masques approximatifs et une amplitude relative de 5 à 10 px. Il ne contient pas la nuit, les variantes psychédéliques ni cinq plans distincts.
- **Autres détours cachés :** `underwater-cave` et `sator-hidden` sont également sans fichiers intégrés. Les images « Sanctuaire aquatique cristallin souterrain » et « Dolmen mystique sous la canopée dorée » sont retrouvées comme sources candidates ; elles ne constituent pas des jeux de plans validés.
- **Observatoire :** une image intitulée « Observatoire marin au soleil matinal » existe. Son adéquation avec l’observatoire de l’épouse du maire reste à vérifier ; elle n’est pas assimilée automatiquement au décor attendu.
- **Habitat de l’autre rive :** le nouveau lot de visite prépare le loft de Natasha, la maison bulle de Lolo et le FeuchLab. Leurs illustrations sont des propositions nouvelles ; leurs variantes nuit et leurs cinq plans restent à produire. Les nouveaux lieux ne sont pas encore des positions du moteur Sherlock.

## Demande à Morphic

Réutiliser ses derniers rendus pour les cinq étapes, garder le cadrage et la perspective, produire jour et vraie nuit, puis découper en cinq surfaces alignées : ciel, arrière-plan, intermédiaire, proche, avant-plan. Le ciel doit être absent de l’arrière-plan ; les plans proches doivent avoir une transparence réelle et les fonds cachés doivent être reconstitués. Livrer des fichiers séparés, sans damier ni légende, et un ZIP si l’export est disponible. Ne pas confondre les cartes de profondeur colorées avec les images de plans destinées à l’affichage.

## Instructions pour Claude ou Codex après réception

1. Inventorier l’export Morphic sans écraser les masters existants ; associer chaque scène à sa route et vérifier dimensions, variante et alpha.
2. Installer sous `public/assets/coastal-walk/<scene>/<day|night>/` les cinq plans `01-sky`, `02-background`, `03-middle`, `04-near`, `05-foreground`, avec extensions réelles PNG ou WebP, et le master.
3. Ajouter un manifeste explicite et un lecteur à cinq plans avec vitesses distinctes. Conserver le repli compatible avec les trois couches existantes. Éviter les essais de chemins en boucle qui masquent une erreur de nommage.
4. Contrôler les silhouettes, les trous après déplacement et les doublons, notamment ciel/reliefs, arches et branches. Réduire l’amplitude si un fond caché n’est pas suffisamment reconstitué.
5. Tester chaque route et chaque variante : réponses HTTP 200, absence de mauvais décor de repli, aller-retour, son partagé, plein écran, collection et retour au calme. Vérifier les mouvements réduits et les appareils physiques.

L’inventaire reproductible se trouve dans `docs/far-side-assets-audit.json` ; le régénérer avec `node scripts/audit-parallax-assets.mjs --write` après intégration.
