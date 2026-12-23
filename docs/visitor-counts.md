# Le compteur de la guérite
L'ardoise à l'extérieur de la guérite indique les entrées des 30 derniers jours (pas des visiteurs uniques). Une entrée est comptée une seule fois par document de visite, lors du bouton d'arrivée. Aucun formulaire, cookie, stockage local, identifiant, adresse IP conservée par l'application ou suivi des lieux et dialogues. Les signaux GPC/DNT excluent le comptage. Le navigateur envoie uniquement un code fixe, sans identifiant ni référent. Les visites antérieures, les refus et les accès directs hors parcours d'entrée ne sont pas mesurés. Un rechargement suivi d'une nouvelle entrée peut être compté à nouveau.
Le code `qa/probe` de vérification est exclu. Les essais publics commencent impérativement sur `/blacklace-echo/island/?qa=1` et conservent le paramètre dans le shell ; le drapeau est lu sans stockage. Aucune visite artificielle ne doit être injectée.
D1 conserve la date UTC, le code et son compteur. La lecture publique ne contient qu'un total roulant, sans date ou ventilation ; aucun chiffre n'est inventé si le service est indisponible. Sherlock peut consulter les agrégats privés via la console D1. Les anciens compteurs d'interactions ne sont plus alimentés.
```sql
SELECT COALESCE(SUM(n),0) AS entries
FROM visitor_daily_counts
WHERE day >= date('now','-29 days') AND event = 'island/entry';
```
`VISITOR_COUNTS_ENABLED` coupe les entrées et la lecture. Le taux de comptage reste une approximation, pas une identification des personnes.
