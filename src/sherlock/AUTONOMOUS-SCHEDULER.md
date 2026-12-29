# Horloge autonome Sherlock

Le cron Cloudflare `37 * * * *` remplace le déclencheur GitHub dont plusieurs créneaux ont été perdus le 26 décembre. Le workflow GitHub conserve uniquement ses tests. Aucun cycle de rattrapage ou manuel.

- Uniquement la session publique configurée, un appel interne authentifié au chemin de décision existant, un résultat Octopus vérifié en D1, fournisseur existant Gemini uniquement, aucun repli.
- Le serveur refuse le POST de l'ancien scheduler pour la session publique quand le drapeau est actif. Les autres sessions privées restent inchangées.
- D1 conserve un intervalle minimal de 45 minutes. À la prochaine heure seulement, une nouvelle tentative est possible si la sonde de lecture a échoué temporairement, si la contre-vérification préalable a échoué ou si le service de décision a répondu 408, 429 ou 5xx avant l'écriture du cycle et que la dernière preuve est identique. Toute tentative recommence par une lecture indépendante de la preuve.
- Un changement de fournisseur, un résultat ambigu, une réponse de cycle perdue ou une vérification finale absente conservent le verrou jusqu'au lendemain UTC. Aucun déverrouillage rétroactif. Examiner l'étape et la preuve avant toute intervention.
- Le GET privé `/api/sherlock/progress` vérifie la dernière décision et ses événements. Il indique leur âge, le cycle, la dernière tentative, son étape et le verrou courant. La sonde de disponibilité Publisher reste séparée.
- Le contrôle GitHub Actions `Sherlock progress` effectue cette lecture à la minute 53. Il échoue en cas de preuve inaccessible ou invalide, de date future anormale ou après 135 minutes sans progression. Les notifications suivent les préférences GitHub Actions du dépôt. Le contrôle n'appelle aucun modèle.
- La météo possède un déclencheur distinct à la minute 07. Elle ne passe jamais dans le chemin de décision des habitants.
- À partir de quatre résidents et de 75 % de la population au même endroit, la décision peut tenir compte des sorties adjacentes peu fréquentées. Les habitants restent libres de leurs choix. Le repos, les lieux d'attache et les rassemblements en cours sont préservés.
- Avant fusion, vérifier CI exacte et absence de lancement GitHub en cours. Après déploiement, vérifier migration, configuration du cron (propagation jusqu'à 15 min), journal des déclenchements et deux progressions publiques indépendantes. Le contrôle n'injecte aucune décision.
- Retour arrière : désactiver le cron Cloudflare et vérifier l'absence de déclenchement en cours avant de désactiver le drapeau ou réactiver un autre producteur. Conserver la table et l'historique. Pas d'abonnement ni modification Octopus.
- La limite CPU du plan gratuit est 10 ms pour les Cron Triggers ; le code évite de relire l'archive pour les preuves, mais la route existante reste à mesurer en production. En cas d'échec CPU, ne pas souscrire : améliorer le coût du replay et conserver le verrou conservateur.
