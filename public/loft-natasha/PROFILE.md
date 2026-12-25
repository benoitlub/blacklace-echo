# Loft de Natasha — fenêtre vivante (pilote 2,5D)

**Master** : `public/loft-natasha/assets/interieur.webp`, 1672×941. Les trois PNG des poses conservent leurs coordonnées, sans détourage ni reconstruction. Pas de nouveau son, pas de nouveau master nocturne. Même image intacte pour la nuit ; le cycle réel affecte l'animation et les reflets, pas un filtre sombre sur la pièce.

## Profil de scène (réutilisable par Met’)

`loft-profile.js` est le manifeste **effectivement chargé** par le pilote. Schéma 1, dimensions natives et rectangle de fenêtre en pixels source, puis polygones de verre dégagé par profondeur : baie/montagne, ciel, eau. Ne dessiner que le verre visible ; sur l'image de référence les montants noirs, bois de l'arche, lianes, palmes, rebord et pied de micro sont des occultations soustraites de l'ouverture. Garder les pixels incertains sur le master plutôt que de découper agressivement. Ne jamais redimensionner un masque si le master a changé : recalibrer.

Exemple de profil minimal : 
```js
{schema:1,master:'room.webp',size:[1672,941],window:{x:780,y:0,w:756,h:478},plates:[
 {id:'bay',polygons:[[[950,169],[1065,162],[1065,346],[950,366]]],depth:1},
 {id:'sky',polygons:[[[953,171],[1063,165],[1063,261],[953,298]]],depth:.57},
 {id:'sea',polygons:[],depth:1.34}
],maxOffset:[11,5],protected:['frame','foreground','plants'],nightMaster:null}
```

Le calcul mesure la distance de chaque pixel de verre dégagé à l'occultation la plus proche. Un champ continu inverse prélève les pixels du master en interpolation bilinéaire ; son amplitude décroit près de l'occultation et reste en dessous de la distance disponible. Aucun pixel du meuble ou du cadre ne peut entrer dans la vitre, aucun prolongement de ligne par recopie. Les pondérations ciel et eau sont adoucies pour éviter une rupture au bord des collines. Les effets ont leurs propres horloges, la montagne est plus stable. À déplacement nul, sans animation, la couche est entièrement transparente : image native inchangée. À droite, les trois plaques bougent à gauche selon environ 6,3/11/14,7 px à amplitude maximale (échelle du master). Le même objet-fit et la même position enregistrent master, Noël, fenêtre et personnage ; pas de zoom global simulant la profondeur.

La lumière et la console ont des halos très discrets positionnés sur les lampes et touches du master, la vapeur est une animation de traits translucides ancrés à la tasse. Les nuages défilent à sens constant par deux lectures de phase fondues à la reprise de boucle. Les crêtes avancent vers le rivage, modulant les pixels de mer existants et les reflets (masque d'eau). Les vagues et nuages réutilisent la texture réelle du master et les reflets existants ; le module `watchIslandMotion('rotas')` fournit les coefficients d'Aloisia sans inventer des événements. Aucune animation en mode mouvement réduit, lorsque la page est cachée ou pendant la marche entre vues. Pas de présence synthétique : Natasha reste gérée par Sherlock et rien ne change son emploi du temps.

Pour un nouveau décor : conserver son master et ses repères, dessiner les polygones à l'échelle source, garder les occlusions en dehors de tous les polygones, ajouter seulement des effets localisés sur les pixels correspondants, vérifier portrait/paysage, mode réduit, aller-retour du regard et comportement en présence du PNJ. Une plaque nocturne ne doit être ajoutée qu'après la production et le recalage d'un vrai master nocturne. Il s’agit d’un profil manuel vérifiable, pas d’un générateur autonome de masques testé.
