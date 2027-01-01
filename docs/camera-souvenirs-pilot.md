# Appareil photo de Blacklace — pilote Cascade du Reboot

La caméra virtuelle n'utilise ni appareil physique, ni capture d'écran du système,
ni permission. Le visiteur emprunte gratuitement un appareil au vrai comptoir de
la guérite ; la disponibilité dépend du prêt, **pas** de la présence de MJ.
Le sac conserve le prêt sur cet appareil. Le déclencheur s'affiche seulement
sur la Cascade du Reboot, puis ouvre l'album ; les autres scènes ne proposent
pas encore de capture. Le prototype n'est ni une fonction publiée ni une
promesse de couverture de toute l'île.

## Preuve de composition

Le déclencheur fige en une seule opération synchrone les images et vrais
canvases affichés (raster WebGL de la dernière projection et son temps de
shader, eau continue, poissons, particules, CSS de profondeur, teinte,
opacité/blend, gradients et pseudo-couches). Recomposition avec le moteur CSS
du navigateur, JPEG de 1280 px maximum sur le plus grand côté. Le cadre suit
le vrai viewport, portrait ou paysage, sans titres, menu ni données du
visiteur. Aucun téléchargement du master ne remplace la capture. Pas de
couche ou d'animal ajouté après le déclic ; pas de présence fictive.
Les navigateurs qui ne peuvent pas rendre le SVG autonome, les calques
non pris en charge ou les scènes non prêtes entraînent un refus explicite,
pas un faux cliché. Safari/iOS, navigateur Android physique non vérifiés.
Une action photo ne modifie ni état de marche ni moteur Aloisia.

Le test Chromium compare les JPEG à une vraie capture du navigateur au
même arrêt/cadrage (mouvement normal de l'eau et particules, pas d'image
test fabriquée), avec les vraies vues de jour et de nuit. Les états
Aloisia sont des fixtures GET du contrat existant, non des changements
en production. Le flux public d'ambiance ne fournit aucune heure précise
de Blacklace : seulement phase lumineuse et éventuellement worldCycle/sky.
Ne pas inventer l'heure ; l'heure locale du fallback est indiquée seulement
quand elle a réellement déterminé la lumière de la vue. L'ambiance
affichée est la phase effective de la couche vivante ; d'autres paramètres
ne sont pas extrapolés. Aucun EXIF, identifiant, position GPS ou jeton exporté.

## Contrat local et BNN24

Album IndexedDB local, borné à 20 clichés et 24 Mio, suppression confirmée,
vue et export volontaire d'une carte JPEG et d'un lien de retour canonique.
Le booléen `bnnDraft` signale uniquement un brouillon local de sélection ;
le retirer annule cette sélection. Aucun réseau ni soumission BNN24,
et aucun historique résident. Le futur flux éditorial devra montrer
le fichier et le lieu exacts, demander consentement explicite et séparé pour
cette photo, limiter types/tailles, valider côté serveur, produire un accusé
de réception vérifié, permettre retrait, puis modérer avant publication.
Jamais d'envoi automatique, jamais de GPS, texte privé, mail ni données PNJ
inclus par défaut. Aucun récepteur distant n'est créé dans ce lot.
