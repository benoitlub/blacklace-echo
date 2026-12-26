# Routines quotidiennes — pilote privé du 26/12

Décision de Benoît : ne plus demander une décision complexe à un modèle pour chaque geste ordinaire. Une couche locale peut proposer des habitudes, et l'habitant délibère avec Sherlock pour les situations significatives, en particulier le courrier réel, un rendez-vous, une rencontre, un changement de projets.

Le moteur pur retourne soit une action déjà autorisée par le graphe (source **routine**, jamais **octopus**), soit la nécessité d'une délibération. Exemple testable : Natasha au Max le matin, trajet adjacent vers Rotas, puis studio-session. La présence/activité n'est réelle que si la décision est enregistrée ; aucune lettre ouverte ou lue n'est supposée. Les habitudes ne doivent pas se transformer en horaires imposés ni en longues siestes forcées. Lieux/persos non raccordés : délibération, pas d'invention.

## Raccord suivant, pas activé aujourd'hui

- Après reprise autonome réelle : préparer migration de la preuve D1, actuellement contrainte à source=octopus. Préserver toutes décisions et clés étrangères narratives. Introduire source=routine distincte et validation de l'action/événement; narration et réponse aux contrats exigent toujours une décision Octopus.
- Router les actions ordinaires validées au moteur local, réserver Octopus aux arbitrages significatifs. Mesurer part de cycles locaux, progression et durée du courrier, respect de la liberté. Ne pas augmenter le nombre d'appels de modèle.
- Maintenir les garde-fous du scheduler : hold UTC en cours, une écriture atomique, aucune réinitialisation. Réfléchir séparément à la cadence des gestes locaux et aux fenêtres de fête ; ne pas confondre présence à proximité et participation.
- Tester la journée hors production puis un pilote borné avant activation. Cette branche ne déclenche aucun cycle live, aucun paiement, aucun message ni notification.

## Étape suivante — lots de routine privés
Les 11 résidents de la branche #255 sont admis dans les fixtures; Birdy et Pépin ont désormais des profils de travail à leurs lieux existants. Ten-Net reste en délibération tant que son atelier physique n'est pas raccordé. Le planificateur reçoit une seule vue de l'état, préserve la décision indépendante de Sherlock, exige des faits significatifs vérifiés pour chaque habitant, n'écrit pas deux fois la même occupation. Le budget peut limiter les deltas de routine sans couper les capacités; la priorité tourne avec le cycle. Aucun effet de bord, aucun modèle appelé; ne jamais activer sans preuve transactionnelle/analyse du budget réel.

## Preuve distincte, préparation de migration (privé, inactif)
La table 0012_routine_decisions ne remplace ni ne modifie la preuve Octopus existante. Une routine est une ligne séparée par cycle/habitant, dans la même transaction que les événements réels et une unique décision Octopus. Un lot ne doit pas accompagner un choix narratif dans ce pilote. L'accès de la projection publique et de la preuve narrative aux activités physiques locales reste à câbler : **aucune activation** avant d'en avoir vérifié l'intégrité, le compteur D1 compte, le nombre réel de lignes lues/écrites et la reprise autonome. Le vérificateur de budget refuse une métrique compte absente, périmée ou dépassée et ne déduit jamais des résultats retournés le nombre de lignes lues. Plafond incrémental conservateur 50 000 lectures et 2 000 écritures par jour UTC, adaptable seulement selon preuve compte et marge réelle. Le module n'ajoute aucun déclencheur et aucun appel. Les tests SQLite mesurent le fonctionnement, pas le compteur Cloudflare.
