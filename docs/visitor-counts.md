# Le compteur de la guérite
L'ardoise à l'extérieur de la guérite indique les sessions anonymes de 24 h ainsi que les entrées des 30 derniers jours. Les entrées historiques restent inchangées. Une nouvelle session est comptée une seule fois par fenêtre de 24 h dans le même profil de navigateur, à partir de l'activation du nouveau compteur ; ce n'est pas un nombre de personnes uniques. La navigation privée, plusieurs appareils ou un stockage effacé peuvent compter plusieurs sessions ; le stockage bloqué exclut cette nouvelle mesure.
Un simple horodatage local, sans identifiant, empêche une nouvelle session d'être déclarée avant 24 h. Il ne quitte jamais le navigateur. Les seuls signaux transmis sont les codes fixes `island/entry` et `island/session`, séparés. Aucun cookie, IP en clair ou hachée, appareil, trajet, texte ou identifiant utilisateur n'est stocké par l'application. GPC/DNT excluent le comptage. Le marqueur est retiré si le signal de session échoue. Il n'y a pas de rétro-estimation des sessions antérieures.
Le code `qa/probe` de vérification est exclu. Les essais publics commencent sur `/blacklace-echo/island/?qa=1` et conservent le paramètre dans le shell. Aucune visite artificielle ne doit être injectée.
D1 conserve la date UTC, le code et son compteur. La lecture publique expose uniquement deux totaux roulants. Sherlock peut consulter les agrégats journaliers privés via la console D1. Aucun chiffre n'est inventé si le service est indisponible.
```sql
SELECT event, COALESCE(SUM(n),0) AS total
FROM visitor_daily_counts
WHERE day >= date('now','-29 days') AND event IN ('island/entry','island/session')
GROUP BY event;
```
`VISITOR_COUNTS_ENABLED` coupe les entrées, les sessions et la lecture. Le taux de comptage reste une approximation, pas une identification des personnes.
