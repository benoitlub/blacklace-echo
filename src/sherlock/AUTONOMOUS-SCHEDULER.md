# Horloge autonome Sherlock

Le cron Cloudflare `37 * * * *` remplace le déclencheur GitHub dont plusieurs créneaux ont été perdus le 26 décembre. Le workflow GitHub conserve uniquement ses tests. Aucun cycle de rattrapage ou manuel.

- Uniquement la session publique configurée, un appel interne authentifié au chemin de décision existant, un résultat Octopus vérifié en D1, fournisseur existant Gemini uniquement, aucun repli.
- Le serveur refuse le POST de l'ancien scheduler pour la session publique quand le drapeau est actif. Les autres sessions privées restent inchangées.
- D1 conserve un intervalle minimal de 45 minutes. À la prochaine heure seulement, une nouvelle tentative est possible si la sonde de lecture a échoué temporairement, si la contre-vérification préalable a échoué ou si la préparation du cycle a échoué avant la barrière d'écriture (transport, réponse invalide, lecture ou validation) et que la dernière preuve est identique. Un propriétaire interrompu en préflight peut être remplacé après 45 minutes : le jeton D1 est revérifié immédiatement avant appendCycle. L'ancien propriétaire ne peut plus écrire. Toute tentative recommence par une lecture indépendante de la preuve. L'étape cycle commence au passage de cette barrière, non à l'appel du modèle.
- Un changement de fournisseur, un résultat ambigu, une réponse de cycle perdue ou une vérification finale absente conservent le verrou jusqu'au lendemain UTC. Aucun déverrouillage rétroactif des anciens verrous cycle, proof ou unclassified. Les enrichissements Aloisia et dialogues ne commencent qu'après confirmation et libération du verrou du cycle public. Examiner l'étape et la preuve avant toute intervention.
- Le GET privé `/api/sherlock/progress` vérifie la dernière décision et ses événements. Il indique leur âge, le cycle, la dernière tentative, son étape et le verrou courant. La sonde de disponibilité Publisher reste séparée.
- Le contrôle GitHub Actions `Sherlock progress` effectue cette lecture à la minute 53. Il échoue en cas de preuve inaccessible ou invalide, de date future anormale ou après 135 minutes sans progression. Les notifications suivent les préférences GitHub Actions du dépôt. Le contrôle n'appelle aucun modèle.
- La météo possède un déclencheur distinct à la minute 07. Elle ne passe jamais dans le chemin de décision des habitants.
- À partir de quatre résidents et de 75 % de la population au même endroit, la décision peut tenir compte des sorties adjacentes peu fréquentées. Les habitants restent libres de leurs choix. Le repos, les lieux d'attache et les rassemblements en cours sont préservés.
- Avant fusion, vérifier CI exacte et absence de lancement GitHub en cours. Après déploiement, vérifier migration, configuration du cron (propagation jusqu'à 15 min), journal des déclenchements et deux progressions publiques indépendantes. Le contrôle n'injecte aucune décision.
- Retour arrière : désactiver le cron Cloudflare et vérifier l'absence de déclenchement en cours avant de désactiver le drapeau ou réactiver un autre producteur. Conserver la table et l'historique. Pas d'abonnement ni modification Octopus.
- La limite CPU du plan gratuit est 10 ms pour les Cron Triggers ; le code évite de relire l'archive pour les preuves, mais la route existante reste à mesurer en production. En cas d'échec CPU, ne pas souscrire : améliorer le coût du replay et conserver le verrou conservateur.

## Audit du 30 décembre 2026 — cycle 97

Heures Europe/Paris, preuves GitHub consultées avant tout changement :

| Exécution Sherlock progress | Heure | Dernier cycle | Âge (min) | Étape | Verrou |
| --- | --- | ---: | ---: | --- | --- |
| [52626919447](https://github.com/benoitlub/blacklace-echo/actions/runs/52626919447) | 29/12 23:24 | 97 | 4187 | cycle | true |
| [52668328991](https://github.com/benoitlub/blacklace-echo/actions/runs/52668328991) | 30/12 04:07 | 97 | 4470 | cycle | true |
| [52740020658](https://github.com/benoitlub/blacklace-echo/actions/runs/52740020658) | 30/12 12:25 | 97 | 4967 | cycle | true |

[Déploiement 52738771688](https://github.com/benoitlub/blacklace-echo/actions/runs/52738771688) : la sonde de lecture Publisher est prête à 12:18 ; les deux crons sont configurés. [D1 52738953603](https://github.com/benoitlub/blacklace-echo/actions/runs/52738953603) : la provenance historique correspond à un événement D1, sans nouveau cycle. Les PR 331 et 332 ont déjà réduit les lectures/replays, sans progression observée par le dernier contrôle.

Cause certaine de la persistance du blocage : l'ancien marquage cycle précède toute la préparation et transforme les erreurs de transport, de JSON, de validation non classées et les interruptions en blocages journaliers ambigus, même sans append. Le test d'intégration échoue sur le code antérieur avec « Cycle response unsuccessful; held until tomorrow UTC ». Une interruption après append mais avant la preuve peut aussi bloquer. Le journal de surveillance GitHub ne contient pas l'exception initiale du cron Cloudflare ; il ne permet donc pas de désigner comme responsable un modèle, une limite CPU, D1 ou une autre cause initiale. La sonde approuvée concerne Gemini via Publisher, pas Qwen. Qwen intervient en complément d'ambiance et ne doit pas conditionner la progression.

Le correctif n'ajoute ni migration ni déclencheur et n'efface aucun verrou ambigu existant. Au prochain créneau UTC autorisé après un éventuel déploiement approuvé, la preuve sera revérifiée. Si une panne dure, les tentatives sûres restent limitées à l'intervalle de 45 minutes ; aucun événement fictif ni action de repli n'est créé. Les tests de reprise utilisent SQLite isolé et réponses simulées, pas le monde de production. Une validation en production naturelle reste nécessaire ; aucune garantie de résolution d'une éventuelle limite CPU.
