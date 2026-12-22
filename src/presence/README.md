# Pilote « Une visite ensemble »

Le port, la sortie de Rotas et le petit port sont accessibles par la coque immersive habituelle. Le bouton facultatif ouvre un groupe privé; les autres visiteurs ne sont jamais détectés ni affichés. L'invitation (256 bits) reste dans le fragment du lien, est retirée de l'adresse à l'ouverture, puis validée lors de la première trame WebSocket. Un portrait JPEG local de 96 px ou une initiale est affiché en médaillon lorsqu'un proche est au même point de passage. Aucune position GPS ni identité provenant de WhatsApp.

Le Worker **blacklace-presence**, indépendant de Sherlock, utilise un Durable Object SQLite par invitation et une expiration à 2 h. Le seul état de stockage est le hachage du secret et la date d'expiration. Les pièces jointes de sockets (nom, petit portrait, position actuelle et jeton de session) sont éphémères, non historisées; capacité maximale 8. Le serveur expire les connexions inactives en environ 75 s, limite les trames et vérifie l'origine. Pas de microphone, caméra, logs applicatifs, chat ni compte. Limitation anti-abus transitoire par adresse IP dans le proxy Cloudflare. Les quotas restent ceux du plan gratuit; aucun changement de plan ni déploiement automatique.

## Vérification locale
`node --test scripts/presence-protocol.test.mjs`, puis `npx wrangler dev --local --config wrangler.presence.toml --port 8789 --var PRESENCE_ORIGIN:http://127.0.0.1:8080`, `npm run build && npm run preview -- --host 127.0.0.1 --port 8080` et dans un autre terminal `node scripts/presence-browser.mjs` (Playwright et Chromium installés). Le test emploie qa=1; aucune visite de test ne doit compter.

Validation de la mise en ligne: vérifier que le compte Cloudflare reste sur Free, que le domaine worker correspond bien au compte, tester avec deux invités réels et déployer séparément le Worker selon le processus autorisé. En cas d'indisponibilité, la visite solo continue. Aucun secret Google requis dans ce pilote.

## Suite (non implémentée)
Une connexion Google optionnelle pourrait vérifier un ID token côté serveur (signature, issuer, audience, expiration, nonce) puis produire une session éphémère. Le prénom/portrait resteraient choisis par le visiteur, jamais importés sans accord. WhatsApp sert seulement à partager le lien. Une conversation vocale exigerait un consentement distinct de chaque participant, une étude WebRTC/TURN et du coût avant de la proposer. Basse-Cloche et les autres scènes pourront ajouter leurs points d'ancrage et identifiants à la même interface. Ne pas élargir le partage de position à toute l'île.
