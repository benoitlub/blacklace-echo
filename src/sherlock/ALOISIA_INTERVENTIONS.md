# Aloisia — ciel commun et interventions locales
Aloisia veille sur la nature de l'île. Après un véritable cycle Sherlock de la seule session publique, elle peut choisir une intervention ou le repos. Le moteur consulte exclusivement les signaux d'intensité et les nombres agrégés de personnages présents. Il n'envoie ni dialogue, ni données visiteurs, ni cause cachée à Octopus.

Une décision tous les quatre cycles au maximum, vérifiée par ID de mission et par l'adaptateur Qwen sélectionné. Les choix sont bornés aux zones existantes. Si Qwen est indisponible, la règle déterministe existante fournit une réponse naturelle clairement identifiée : pas de fausse autonomie, pas d'autre fournisseur. Le stockage D1 refuse les résultats de cycles plus anciens; un échec ne provoque jamais un second cycle Sherlock. Une intervention inactive depuis trois heures s'estompe côté visiteur. Aucun appel de visiteur ne peut modifier le monde.

Les phases locales ne modifient ni l'heure, ni les PNJ, ni la géographie. Feuch : pétales cyan/violet et flore plus animée. Reboot : brume douce et aurores nocturnes dans les zones de ciel vérifiées. Sator : lucioles, petits tracés lumineux, étoiles et constellations sur le ciel nocturne. Signal : retour à la nature normale. Les masques ciel/sol suivent les coordonnées et recadrages des décors vérifiés, pas un filtre couvrant la scène. Les effets respectent la réduction de mouvement et le mode calme.

Le flux public distingue source `aloisia-qwen` des réponses déterministes `aloisia-world-signals`. Vérifier une vraie décision après déploiement dans /api/aloisia/ambience; les fixtures du test navigateur ne prouvent pas la disponibilité réelle de Qwen.

## Le ciel commun

Le même appel demande aussi un choix de ciel, indépendant de la zone. La réponse validée et le cycle sont enregistrés ensemble dans D1. Le champ `sky` du flux public vaut `null` pour une ancienne décision ou après une commande manuelle. Les trois vues utilisent alors la brise habituelle. Sans réponse valide de Qwen, les signaux du monde donnent un choix déterministe et la source reste `aloisia-world-signals`.

| Ciel | Effet |
|---|---|
| `alize` | Dérive régulière vers la droite |
| `eclaircie` | Dissipation des cumulus ajoutés au décor |
| `retour` | Inversion progressive du vent |
| `cumulus` | Couverture plus épaisse et troisième banc |
| `irise` | Reflets mauves et turquoise limités aux nuages |

Les vues du belvédère, de la terrasse de Birdy et du Siestodrome consultent le ciel à l’ouverture puis toutes les 30 secondes quand elles sont visibles et animées. Le ciel revient à l’alizé après six heures sans décision fraîche ou en cas de panne. Les effets locaux gardent leur portée et leur durée de trois heures. Les images d’origine conservent leurs propres nuages. Les horloges de dérive démarrent à l’entrée dans chaque vue.

## Relais météo indépendant

La migration 0013 sépare `skyUpdatedAt` et `skySource` de la date et de la source de l'intervention locale. Un choix de cycle met à jour les deux horloges. À la minute 07, si le ciel manque ou date d'au moins quatre heures, Aloisia peut renouveler uniquement le ciel via une règle horaire commune. Ce relais déterministe utilise `aloisia-clock`, sans appeler de modèle. Il reste actif si les cycles sont suspendus. Une commande manuelle globale le suspend jusqu'à la reprise des interventions locales.

La mise à jour conditionnelle préserve une décision fraîche et ne prolonge ni les effets de zone ni leur durée de vie. Le navigateur conserve la compatibilité avec `updatedAt` pour les anciennes réponses. Vérifier en production la date du ciel séparément du dernier cycle.
