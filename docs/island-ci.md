# CI d'immersion — contrôle ciblé et visite globale

Les PR déclenchent un plan à partir du diff Git complet de la fusion candidate, sans heuristique sur le titre. Git lit les chemins avec délimiteur NUL et conserve les deux noms des renommages. Un diff indisponible, une modification non classée, un composant commun ou une modification de la CI sélectionne **tous** les secteurs. Une PR strictement documentaire ne lance pas de navigateur. Les workflows de contrôle spécialisés déjà présents (Rotas 360°, mobile, routes, Sherlock, etc.) restent inchangés.

Le socle commun (tests unitaires, contrôles des livraisons/routes, TypeScript, build) reste obligatoire sur les PR non documentaires. Les neuf secteurs de la visite sont exécutés indépendamment, par groupes de quatre maximum, sans annulation des autres secteurs en cas d'échec. Le test Max Liberty isolé garde son job et sa commande d'origine, pour les changements Max, partagés, non classés, les visites complètes et chaque parcours transversal (`journey`). Le doublon historique à la fin du parcours transversal est retiré uniquement dans la CI lorsque le contrôle isolé est planifié et obligatoire ; une exécution manuelle du script conserve le comportement initial. Le job `continuity` conserve le nom du contrôle précédent et exige la réussite de chaque job planifié ; une annulation ou un saut imprévu ne passe pas.

| Secteur | Exemples de contrôle |
| --- | --- |
| journey | Parcours transversal de l'île |
| interiors | Intérieurs sémantiques, Rotas, caméra |
| rotas | Nuit, boutique, 3D |
| coast | Raccords, inventaire côtier, Birdy, Institut |
| panoramas | Panorama SATOR et projection ; en contrôle complet, Rotas 360° et suivi facial en plus |
| grotto | Gaussian splatting |
| residents | Aloisia, dialogue, rencontres |
| max | Radio, écrans, clips |
| port | Options et visite courte |

La visite exhaustive est aussi programmée chaque jour à **03 h 17 UTC** (04 h 17 en France métropolitaine en hiver, 05 h 17 en été) et peut être lancée manuellement depuis Actions. Elle exécute les 22 scripts historiques, Max isolé, et ajoute les trois contrôles récents de Rotas 360° et du suivi facial, sans publication. Les jobs se construisent indépendamment à partir du même commit pour éviter de produire et distribuer un énorme artefact de l'île ; les diagnostics sont conservés sept jours, avec des noms distincts pour chaque tentative afin de permettre les relances ciblées. Cette architecture réduit le temps mural et le périmètre des vérifications locales, mais les builds simultanés peuvent augmenter les minutes de runners lors des visites globales. La durée réelle dépend de la disponibilité des runners et du secteur le plus lent.

Les tests du plan (`node --test scripts/island-ci-plan.test.mjs`) vérifient les secteurs ciblés, le filet de sécurité sur les chemins inconnus, les changements partagés, les renommages et l'inventaire exact des 22 commandes et les trois contrôles supplémentaires de la visite complète. Ajouter le prochain test à l'inventaire et au secteur correspondant ; tout nouveau chemin non classé déclenche la suite entière tant qu'il n'a pas été audité.
