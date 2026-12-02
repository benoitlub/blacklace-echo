# Continuité immersive du parcours pilote

## Changement

L’entrée principale et l’URL directe du port utilisent désormais le conteneur `/island/`. Ce conteneur existait mais n’était pas l’entrée principale. Il conserve le document en plein écran et les deux moteurs audio pendant les changements de scène. Les illustrations et les interactions restent dans leurs scènes actuelles, chargées dans un cadre de même origine. Ce lot ne convertit pas toutes les scènes HTML en composants React.

Le port délègue toutes ses destinations au conteneur, y compris Max Liberty et SATOR. Les liens internes, les fragments de la promenade et les changements d’URL React restent associés à l’adresse de visite. Le retour au port conserve l’état d’arrivée en session et évite de rejouer l’introduction.

`island-session.js` détient la préférence audio. Les scènes empruntent le même flux ; leur démontage ne ferme plus le moteur partagé. Elles ne peuvent pas annuler une coupure globale du son ou reprendre celui-ci pendant une pause Spotify. Les effets musicaux temporaires sont réinitialisés au départ d’une scène.

Le lien Spotify suspend musique et ambiances. Le retour présente une commande explicite de reprise. Blacklace ne capture et n’analyse pas le son Spotify externe. Les commandes globales de son et de plein écran restent accessibles ; les commandes locales correspondantes sont masquées dans le conteneur. Dans Rotas, le réglage compact est repositionné pour ne plus recouvrir le lien de retour au port.

Trois fichiers référencés mais absents ont été récupérés depuis les sources déjà consignées dans `public/assets/audio/CREDITS.txt` et le workflow d’import : Space Ranger, Osmotic Memory et Liquid Flame. Ils ont été réencodés en Ogg Vorbis qualité 4 et contrôlés avec ffprobe, sans ajout de dépendance à un service musical.

## Vérifications du 2 décembre 2026

- Build Vite et contrôle TypeScript réussis.
- 52 tests Vitest réussis, dont six pour le partage du flux, le mute, la pause Spotify, les erreurs de démarrage et les destinations autorisées.
- `scripts/island-immersion-smoke.mjs` exécuté sur le build avec Chrome Headless Shell 131, aux dimensions 1440 × 900 et 393 × 851, mouvement réduit activé. Parcours vérifié : port, Max Liberty, plage/comptoir, sentier, retour, Rotas. Le même document parent et ses deux contextes audio subsistent ; mute et plein écran persistent. La sortie volontaire du plein écran est respectée. Aucun fichier musical en 404 ni erreur JavaScript pendant ce parcours.
- Le contrôle Rotas existant passe aussi sur les formats mobile, bureau et paysage : images, parcours, interactions, zoom clavier, gestes, habitants et retour au port. Les anciennes interactions avec des commandes maintenant masquées ont été remplacées par les commandes clavier disponibles, et le scénario de bascule manuelle nuit retiré puisque cette commande n’est plus exposée.
- Spotify simulé comme destination externe pour vérifier pause et reprise ; aucune connexion à un compte Spotify n’est nécessaire au test.
- Captures de Max Liberty vérifiées visuellement au format mobile. Le workflow `Island immersion` reproduit le parcours sur une PR et conserve ses captures.

## Validation restant nécessaire

Android et iOS physiques, Safari, ouverture réelle de l’application Spotify et retour, écoute des raccords musicaux, suivi facial et navigation sans mouvement réduit. Le succès des contextes audio et le décodage des fichiers ne prouvent pas la qualité audible des raccords. L’horloge, la météo et les règles de feuch ne sont pas encore centralisées par ce lot. Les rues nocturnes et la programmation des habitants restent les prochaines étapes de la feuille de route.

## Exécution locale

Installer les dépendances avec `npm install`, puis exécuter `npm run build`, `npm test` et `npx tsc --noEmit -p tsconfig.app.json`. Le lockfile fourni en amont n’est pas synchronisé avec deux dépendances de développement ; `npm ci` échoue avant ces changements.

Pour le parcours navigateur, lancer `npm run preview -- --host 127.0.0.1 --port 8080` et `node scripts/island-immersion-smoke.mjs`. Le script utilise Playwright ; `CHROMIUM_PATH` permet de sélectionner un navigateur installé. `ISLAND_URL` permet de modifier l’URL racine.

Cette modification est préparée pour revue. Elle n’effectue ni fusion ni déploiement.
