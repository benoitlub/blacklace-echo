# Routines quotidiennes — pilote privé du 26/12

Décision de Benoît : ne plus demander une décision complexe à un modèle pour chaque geste ordinaire. Une couche locale peut proposer des habitudes, et l'habitant délibère avec Sherlock pour les situations significatives, en particulier le courrier réel, un rendez-vous, une rencontre, un changement de projets.

Le moteur pur retourne soit une action déjà autorisée par le graphe (source **routine**, jamais **octopus**), soit la nécessité d'une délibération. Exemple testable : Natasha au Max le matin, trajet adjacent vers Rotas, puis studio-session. La présence/activité n'est réelle que si la décision est enregistrée ; aucune lettre ouverte ou lue n'est supposée. Les habitudes ne doivent pas se transformer en horaires imposés ni en longues siestes forcées. Lieux/persos non raccordés : délibération, pas d'invention.

## Raccord suivant, pas activé aujourd'hui

- Après reprise autonome réelle : préparer migration de la preuve D1, actuellement contrainte à source=octopus. Préserver toutes décisions et clés étrangères narratives. Introduire source=routine distincte et validation de l'action/événement; narration et réponse aux contrats exigent toujours une décision Octopus.
- Router les actions ordinaires validées au moteur local, réserver Octopus aux arbitrages significatifs. Mesurer part de cycles locaux, progression et durée du courrier, respect de la liberté. Ne pas augmenter le nombre d'appels de modèle.
- Maintenir les garde-fous du scheduler : hold UTC en cours, une écriture atomique, aucune réinitialisation. Réfléchir séparément à la cadence des gestes locaux et aux fenêtres de fête ; ne pas confondre présence à proximité et participation.
- Tester la journée hors production puis un pilote borné avant activation. Cette branche ne déclenche aucun cycle live, aucun paiement, aucun message ni notification.
