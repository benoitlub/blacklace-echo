# Horloge autonome Sherlock

Le cron Cloudflare `37 * * * *` remplace le déclencheur GitHub dont plusieurs créneaux ont été perdus le 26 décembre. Le workflow GitHub conserve uniquement ses tests. Aucun cycle de rattrapage ou manuel.

- Uniquement la session publique configurée, un appel interne authentifié au chemin de décision existant, un résultat Octopus vérifié en D1, fournisseur existant Gemini uniquement, aucun repli.
- Le serveur refuse le POST de l'ancien scheduler pour la session publique quand le drapeau est actif. Les autres sessions privées restent inchangées.
- La table de migration 0009 est un verrou transactionnel pessimiste : tentative toutes les 45 min au minimum, aucun nouvel appel après échec jusqu'au prochain jour UTC. Si la réponse est perdue après mutation, ne jamais réessayer.
- Avant fusion, vérifier CI exacte et absence de lancement GitHub en cours. Après déploiement, vérifier migration, configuration du cron (propagation jusqu'à 15 min), journal des déclenchements et deux progressions publiques indépendantes. Le contrôle n'injecte aucune décision.
- Retour arrière : désactiver le cron Cloudflare et vérifier l'absence de déclenchement en cours avant de désactiver le drapeau ou réactiver un autre producteur. Conserver la table et l'historique. Pas d'abonnement ni modification Octopus.
- La limite CPU du plan gratuit est 10 ms pour les Cron Triggers ; le code évite de relire l'archive pour les preuves, mais la route existante reste à mesurer en production. En cas d'échec CPU, ne pas souscrire : améliorer le coût du replay et conserver le verrou conservateur.
