# Belvédère de Rotas : véritable nuit, mêmes couches

Une seule édition ImageGen du master exact du belvédère, et pas un filtre de luminosité.

Source canonique `master.webp` (2304 × 1296), SHA256 `5b28deceef36e98c286681003e85f946df7b3311ea7dd0ba9a94873ba9f0b61a`, blob `95d2d1c8f4dde8001e1e04b8345aaef5f64e1181`. Édition originale 1672 × 941, PNG SHA256 `469484617e7a1fc26cc968adf41de7b13cf80e8bc10e549b6126b8e65fa8ac5d`, blob `a8fcb8e5642ee16ee3b6cca7a05d099581e0f93a`. À 2304 × 1296, une comparaison locale des gradients place 38/39 points calés à ±2 pixels ; un point d'une fronde est ambigu. Correction de l'alignement global de 1 pixel, sans changer l'angle ou la composition.

Les masques alpha exacts de middle et near sont recopies bit-à-bit depuis les calques jour. Pour reconstruire les parties masquées des couches arrières, prolongation réfléchie uniquement des pixels du vrai master nocturne voisins de l'occlusion (ciel et eau sélectionnés séparément, sans faux relief). Le décontourage prémultiplié utilise l'alpha original. La recomposition neutre des WebP décodés donne une erreur moyenne absolue de 1,55/255, p99=7/255, seulement 0,20% des canaux dépassent 20/255. Neutre et extrêmes inspectés : la fine ligne d'occlusion du muret peut encore apparaître comme sur le jour ; aucun nouveau changement de relief. Les quatre calques et le masque d'eau gardent strictement les dimensions 2304 × 1296.

| WebP nocturne | Octets | SHA256 |
| --- | ---: | --- |
| master-nuit.webp | 726970 | 4547def9380de8bcb87213c8f12a02730a7a2939f2a22fa437792e00257a82e1 |
| back-nuit.webp | 357308 | 888af1c412165e2f21dba99f2e32b91bf5d3e749a5f09931d8f4ae46e3864f9d |
| middle-nuit.webp | 122508 | 9ba10c4fc04faa377f42b414b1b68f74f8a4619d217847aad04d57e9e2eb8478 |
| near-nuit.webp | 379044 | f4f26816377782c8645c0d440935e5eae0f8db1b6cf6e74ca839ab21dcfebd54 |

Total : 1 585 830 octets, contre 2 501 826 pour les quatre calques jour. Masque eau inchangé SHA256 `943d52ada5aaea8dfe9a8becda699370e0748853faadd687827b6987cf37628a`. Horaire local Europe/Paris (nuit 19h–7h). Aucune requête de l'autre phase avant la bascule ; mouvement réduit : le seul master est chargé. Les déplacements différentiels, masques météo, amplitudes, tempo et liens de trajet ne changent pas. En bascule, conserver le regard et le choix pause, et effacer le vieux canvas avant de charger le nouveau fond météo.
