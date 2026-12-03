# Manger les champignons et faire couler les décors

Le sac existant `blacklace.finds.v1` est repris sans effacement. Depuis le conteneur `/island/`, le bouton Sac est disponible sur tout le parcours. La promenade ouverte directement dispose aussi du même sac.

- **Manger** retire un champignon des objets disponibles. `consumedAt` conserve sa découverte et empêche son retour au sol. Une seconde activation du même champignon est refusée.
- **Activer** un artefact/prisme ne le consomme pas.
- Trois familles : Feuch (respiration), Belette (courants plus lents), SATOR (courants croisés). Deux familles peuvent se combiner ; une troisième remplace la plus ancienne.
- Une activation dure 90 secondes : montée de 2,8 secondes, descente sur les 12 dernières secondes. Une combinaison conserve l’amplitude déjà atteinte pour éviter une coupure.
- Intensité réglable de 0 à 100 %, retour au calme visible sans ouvrir le sac. Les effets ne redémarrent pas après rechargement complet.
- Le conteneur conserve la session visuelle entre les lieux, sans remplacer le propriétaire audio, modifier le choix muet ou reprendre Spotify automatiquement.

## Déformation réelle de l’image

`liquid-scenery.js` déplace les pixels des surfaces décoratives avec `feDisplacementMap`. Un champ de bruit cohérent (`feTurbulence`) est déplacé lentement par `feOffset`, avec respiration de l’amplitude et déphasage selon la profondeur. Il ne s’agit pas d’une simple rotation du décor ni d’une teinte colorée. Les transformations de caméra restent intactes. Les images jour/nuit d’origine sont conservées.

Surfaces : les trois plans du parcours côtier, les plans du port, les images de Rotas, le Max Liberty, les arrière-plans et meubles de l’Institut. Les textes, boutons, portraits, zones d’interaction et fenêtres de dialogue ne reçoivent aucun déplacement.

Le calcul est suspendu quand le document est caché, quand aucun effet n’est actif et avec `prefers-reduced-motion`. Les contrôles et les données de collection restent disponibles. Pas de flash ni de changement aléatoire du champ à chaque image. La mise à jour du champ est plafonnée à environ 30 Hz.

## Validation

1. Reprendre un ancien sac : mêmes objets, sans perte ni nouvel inventaire vide.
2. Manger un champignon : disparition du stock disponible, message, montée visible, impossibilité de le manger deux fois. Le retrouver au même endroit ne le recrée pas.
3. Activer deux fois un prisme : disponible les deux fois. Combiner deux familles : déformations et état cohérents.
4. Se déplacer du sentier au Max Liberty puis à Rotas : session encore active et surfaces déformées ; commandes et texte restent stables.
5. Retour au calme : amplitude nulle ; intensité réglable et extinction automatique à 90 secondes.
6. Mouvement réduit : zéro déplacement, information dans le sac. Escape ferme le sac et rend le focus au bouton.
7. Échec d’écriture du stockage : champignon conservé et message d’erreur ; aucun effet lancé.

Tests : `npm test`, `npm run build`, `npx tsc --noEmit` et `CHROMIUM_PATH=/chemin/chromium node scripts/liquid-collection-smoke.mjs`. Le smoke lance son serveur local si `ISLAND_URL` est absent. Les scénarios navigateur utilisent un sac de test et un flux Sherlock simulé ; aucun objet d’un utilisateur réel n’est consommé.

## Limites à vérifier en conditions réelles

Fluidité sur Android/iOS et Safari, coût des filtres SVG sur les appareils peu puissants, raccords aux bords d’image à l’intensité maximale. Les images sont déjà plus larges que le cadre dans plusieurs décors ; une adaptation du budget de déplacement peut être nécessaire sur les autres. Aucun ajout de texture ni de GLB requis.
