# Fréquentation anonyme de Blacklace
La visite ne demande ni compte ni inscription. Dans les réglages de l’entrée de l’île, la mesure est désactivée tant que la personne n’a pas coché la case. Le choix reste dans le navigateur, sans cookie ni identifiant. DNT et GPC bloquent la mesure.
Le navigateur envoie un code fixe, jamais la page précise, le parcours, le texte saisi, l’image de la caméra ou un résultat Spotify. Les trois vues sont des ouvertures sur les chemins instrumentés, pas des visiteurs uniques. Les clics radio indiquent un allumage du lecteur, pas une écoute certifiée. Les dialogues indiquent une réponse rendue, pas sa teneur. L’absence de comptage n’indique pas une absence de visiteurs.
D1 ne conserve que la date UTC, le code et son compteur. La suppression des jours hors fenêtre est faite à la prochaine écriture. La lecture reste réservée au propriétaire depuis la console Cloudflare, aucune route de lecture n’est publique.
## Vue privée
Dans **Cloudflare → Stockage et bases de données → D1 → blacklace-sherlock → Console**, exécuter :
```sql
SELECT event AS action, SUM(n) AS total
FROM visitor_daily_counts
WHERE day >= date('now', '-6 days') AND event != 'qa/probe'
GROUP BY event
ORDER BY total DESC;
```
Pour le détail quotidien, lire les trois seules colonnes de la table. Désactiver `VISITOR_COUNTS_ENABLED` coupe les écritures sans modifier le dialogue ni les autres services de Sherlock.


## Entrées et visites de test
Le clic d'entrée est compté une fois par document de visite, y compris au port incorporé.
Une personne qui choisit de participer après être entrée est comptée une seule fois.
Les essais doivent commencer sur `/blacklace-echo/island/?qa=1` : la session de cet
onglet ne participe pas aux compteurs, même si la préférence habituelle est active.
Ce drapeau est local à l'onglet, non transmis au serveur. Fermer l'onglet pour
reprendre les visites ordinaires. Aucun identifiant n'est créé.
Le code serveur `qa/probe` permet un contrôle de production distinct : ne jamais
l'inclure dans les totaux de fréquentation. Aucun visiteur réel n'émet ce code.
Les entrées sont des visites consenties, pas des personnes uniques ; les accès
directs sans choix, les refus et les visites passées ne sont pas mesurés.
