# Ressources Blacklace Island

Le [relevé fichier par fichier](inventaire-fichiers.csv) couvre les images, SVG, vidéos, sons, GLB et archives versionnés. Il inclut les membres raster du ZIP côtier et indique séparément deux ressources déjà livrées sur la branche du loft. Dimensions et transparence ont été lues dans les fichiers. Un RGB ne compte pas comme un calque transparent. Les aperçus anonymes et illustrations générales ne sont pas attribués à un décor sans chemin ou référence probante.

| Décor | Ressources existantes | Dimensions, format et alpha | Master jour | Master nuit | Plans disponibles et manquants | Destination des compléments | Priorité |
|---|---|---|---|---|---|---|---|
| Max Liberty | 00_fond_complet.webp, bar-interieur.webp, bar-plage.webp, 01 à 06 et Marty | 1672 × 941 RGB / RGBA 01–06 | 00_fond_complet.webp | Absent | 5 plans RGBA utilisés (01–05), 06 en réserve. Le fond composite contient encore le mobilier. | `public/assets/rotas/max-liberty/wide/` | P1 |
| Salon de thé | tea.webp (terrasses), tea-interior.webp (nouveau salon) | 864 × 1536 RGB / 1672 × 941 RGB | tea-interior.webp | Absent | 0/5 | `public/assets/rotas/tea-interior/` | P1 |
| Maison de l’Œil | square.webp et square-depth.webp (extérieurs), eye-interior.webp (nouveau hall), trois motifs SVG dans Props | 1672 × 941 RGB pour le hall, SVG sans canal raster | eye-interior.webp | Absent | 0/5 | `public/assets/rotas/eye-interior/` | P1 |
| Balcons de Rotas | stairs.webp (escaliers et passerelles), pas de master dédié au balcon du dôme | 864 × 1536 RGB | stairs.webp (passerelles) | Absent | 0/5 | `public/assets/rotas/balcons/` | P2 |
| Descente volcanique | 02_volcan.png est un plan du panorama général, pas une vue de descente | Voir CSV pour le panorama, aucun raster dédié | Absent | Absent | 0/5 | `public/assets/coastal-walk/volcanic-descent/` | P1 |
| Plateau céleste | Emplacement et bifurcation dans la promenade, aucun décor dédié | — | Absent | Absent | 0/5 | `public/assets/coastal-walk/celestial-plateau/` | P1 |
| Observatoire | Accès depuis le Plateau céleste, pas de master | — | Absent | Absent | 0/5 | `public/assets/coastal-walk/observatory/` | P1 |
| Jardin des champignons | Cueillette et silhouettes procédurales, pas de décor rendu | — | Absent | Absent | 0/5 | `public/assets/coastal-walk/mushroom-garden/` | P1 |
| Chemin des lanternes | Lanternes SVG de Rotas et effets procéduraux, pas de vue du chemin | SVG et logique procédurale | Absent | Absent | 0/5 | `public/assets/coastal-walk/lantern-path/` | P1 |
| Fournaise du Feuch | Deux masters, far, middle, near en place | 1536 × 870 WebP, master/far RGB, middle/near RGBA | day/master.webp | night/master.webp | 3/5. Ajouter back et front; préserver far, middle, near. | `public/assets/coastal-walk/furnace/` | P2 |
| Loft de Natasha | natasha-loft.webp sur feat/max-liberty-foret-suspendue, avatar natasha.glb sur la branche auditée | 1448 × 1086 WebP RGB, GLB 2.0 | Disponible sur la branche du loft | Absent | 0/5 plats, avatar 3D séparé | `public/assets/rotas/natasha-loft/` | P2 |
| Maison bulle de Lolo | Avatars lolo.glb, lolo-past.glb et lolo-futur.glb. Aucun master dédié identifié. | GLB 2.0 | Absent | Absent | 0/5 | `public/assets/interiors/lolo-bubble/` | P3 |
| FeuchLab de Nikolas | nikolas-past.glb et visuels Feuch Institute distincts, pas de plan identifié comme laboratoire | GLB 2.0 et WebP distincts | Absent | Absent | 0/5 | `public/assets/interiors/nikolas-feuchlab/` | P2 |
| Yacht de Ludmila | Ludmilla.glb, catégorie yacht distincte; pas de décor vérifié | GLB 2.0 | Absent | Absent | 0/5 | `public/assets/interiors/ludmila-yacht/` | P3 |
| Bibliothèque du Brumeux | Passage et descriptif dans la promenade, pas de fichiers de décor | — | Absent | Absent | 0/5 | `public/assets/coastal-walk/brumeux-library/` | P1 |
| Grotte sous-marine d’Aloisia | Accès narratif, grotte cave/ existante distincte (Feuch) | — pour Aloisia | Absent | Absent | 0/5 | `public/assets/coastal-walk/underwater-cave/` | P1 |
| Forêt suspendue de Slobodane | Masters et trois plans forest/; illustration de transe distincte sur feat/max-liberty-foret-suspendue | 1536 × 870 master/far RGB, middle/near RGBA; 1448 × 1086 RGB en branche | day/master.webp | night/master.webp | 3/5. Ajouter back et front. | `public/assets/coastal-walk/forest/` | P2 |
| Port de Porsa Rotas | port-jour.webp, port-nuit.webp, portrait Marie Jeanne, couches visuelles dérivées CSS | 1536 × 864 WebP RGB, portrait RGBA | port-jour.webp | port-nuit.webp | 0/5 plans livrés avec cette perspective | `public/port/planes/` | P2 |
| Place de Rotas | square.webp, square-depth.webp, tableaux de lanternes, accessoires SVG rotas | 1536 × 1152 et 1448 × 1086 WebP RGB | square.webp | Éclairage actuellement dérivé du jour | 0/5 plans transparents alignés. square-depth.webp est RGB. | `public/assets/rotas/square-planes/` | P2 |

## Audio livré et écarts

Le dépôt contient les prises de son `ocean.ogg` et `birds.ogg`, ainsi que `space-ranger.ogg`, `osmotic-memory.ogg`, `liquid-flame.ogg` et `trance-adventure.ogg`. Voir les [crédits existants](../../public/assets/audio/CREDITS.txt). La piste Liquid Flame est un choix provisoire au Max Liberty. Osmotic Memory est un lit provisoire dans certaines scènes contemplatives. Le port joue l’océan et des oiseaux en journée. Les textures non livrées, dont le vent, le jazz du salon et le grondement volcanique, ne sont pas simulées.

## Réception

- Déposer les fichiers au chemin exact du manifeste et joindre leurs crédits et droits de diffusion. Conserver les anciens fichiers en cas de comparaison visuelle.
- Pour la promenade, enregistrer uniquement les fichiers réellement livrés dans `public/coastal-assets.js`. Les cinq clés sont `far`, `back`, `middle`, `front`, `near`. Une scène sans décor conserve sa navigation et son état explicite.
- Dans Rotas et Max Liberty, conserver les masters actifs tant qu’un jeu de remplacement n’est pas entièrement contrôlé. Vérifier la superposition sans mouvement, la géométrie des points interactifs, jour/nuit et le cadrage portrait. Ajouter ensuite les nouveaux chemins et contrôles au parcours Playwright.
- Aucun fond des aperçus non identifiés, fichier audio imaginaire ou lien prématuré n’est utilisé pour combler les manques.

### Cadrage portrait du Max Liberty

Le master paysage s’affiche en entier, avec des marges sur un téléphone en portrait. Pour une vue enveloppante au même champ, livrer une composition native 1080 × 1920 en reculant du comptoir. Placer l’ouverture sur la mer dans le tiers supérieur, le bar et Nikolas dans le tiers médian et les tables dans le tiers inférieur. Reprendre le style, les accessoires et le mobilier des références actuelles. La version portrait forme un jeu distinct de la version paysage. Les cinq plans du même jeu restent parfaitement alignés.

### Références de conception identifiées dans les aperçus

La planche de contact de `public/assets/img/` montre des pistes utiles à réemployer. `preview (10).webp` et `preview (9).webp` montrent le sol spiralé de Rotas et des motifs ornementaux, `preview (11).webp` et `preview (12).webp` donnent des formes architecturales, et `preview (8).webp` montre un intérieur emblématique doré à œil. Ce dernier reste une référence visuelle sans chemin qui l’attribue formellement au hall visitable. Les PNG anonymes d’édifices à dôme ou d’auvents ont été décodés en RGB. Le fond à damier visible dans certains aperçus est donc déjà incorporé aux pixels.
