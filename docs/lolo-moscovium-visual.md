# Lolo — effet moscovium, renderer optionnel

**Brique optique, pas une scène publique.** Aucun appel Sherlock, événement généré,
média téléchargé, lumière de fête forcée, publication, son ou personnage ajouté
dans la visite. La fixture n'existe que dans le script de test local/CI.

## Contrat et intégration future

Le Miracle est documenté (mission Metaverse Creator #83), mais le point
`ludmila` dans Echo n'est encore qu'une fiche de carte. Il ne faut pas le
confondre avec le yacht. Le premier contrat Sherlock prévu est au Max Liberty,
l'unique lieu du world-core où Lolo peut exercer l'occupation cocktails.

```js
import {mountLoloMoscoviumEffect} from './lolo-moscovium-effect.mjs';
// host: plan réel positionné du décor. actor: image transparente ou canvas 3D
// réellement rendu par le renderer de présence; jamais une silhouette fictive.
const effect = mountLoloMoscoviumEffect({
  host, actor, actorId: 'slobodane', place: 'max',
  // Éclairage déjà autorisé de la scène, sans nouvelle musique.
  readLight: () => ({intensity: lightLevel, hue: lightHueOffset})
});
// Le renderer a déjà confirmé l'identité, le lieu ET la présence visuelle :
// actual rendered actor.dataset.loloActor = 'slobodane';
// actual rendered actor.dataset.loloPlace = 'max';
// actual rendered actor.dataset.loloReady = 'true';
// Passer la projection explicite de Sherlock (pas une fixture, pas une horloge locale).
effect.setEvent(confirmedComicIncident ?? null);
// Sur départ de l'acteur, changement de décor, absence du feed : setEvent(null).
// Au démontage : effect.destroy().
```

Le contrat est exactement `{kind:'lolo-moscovium-surprise',actorId,place,startedAt,expiresAt}`
avec timestamps millisecondes entiers et fenêtre semi-ouverte
`[startedAt,expiresAt)`. Le caller doit repasser la projection lorsqu'elle est
confirmée dans sa fenêtre; le renderer ne fabrique pas un événement futur
ni ne revendique une présence qui n'a pas été confirmée. Un appel identique
ne crée ni second nuage ni seconde animation. L'acteur doit être un
`img` décodé ou `canvas` déjà rempli, connecté, avec les trois attributs
d'identité/lieu/état. Un acteur absent ou mal identifié, un host invisible,
un événement expiré ou invalide supprime immédiatement l'effet; la garde
réduite revalide toutes les 150 ms. Pas de tracking ni d'appel réseau.
L'animation additive WAAPI préserve les transforms existants et se retire
à l'expiration; aucun changement au style inline de l'acteur.

Petits nuages près des pieds, couleurs menthe/cyan, rose, ambre. La lumière
locale peut moduler leur intensité bornée (0–1) et leur teinte (-45°…45°),
lissées et plafonnées à 45 % d'opacité; pas de flash, stroboscope, plein
écran ni son. Le profil de lumière pourra suivre le cyan/violet/or du
Miracle lorsque son vrai décor / éclairage sera disponible. En mouvement
réduit, l'acteur reste immobile et les trois nuages restent statiques.
L'overlay non interactif se positionne sur le cadre de l'acteur dans le
plan du décor, et ne bloque pas les contrôles du visiteur.

## Casting et fixture privée

Slobodane est identifié dans le casting original : crâne rasé, barbe
grisonnante, toile beige/verte, pendentif rectangulaire; référence
`1000036061.png` (gros plan portrait) et `1000036062.mp4`.
Le portrait n'est ni un corps détouré ni un avatar de décor. Echo ne possède
pas encore de corps/élément visuel utilisable de Slobodane. Ne jamais emprunter
un autre personnage pour le présenter comme lui. Préparer un vrai modèle ou
sprite autorisé avant le raccord. Les photos de Marty au Max ont également
leur fond peint/photographique : ne pas faire flotter ce rectangle.

Le test optique isolé affiche le maître existant
`public/assets/rotas/max-liberty/bar-plage-owner-glow.webp`
et rend le véritable avatar public `public/avatars/martinglb.glb` dans un
canvas transparent. Ce n'est que Marty en **fixture simulée explicitement
étiquetée**, pas le personnage Slobodane, pas l'incident réel, pas une
nouvelle présence. Le contrat Slobodane est testé séparément pour produire
**zéro** animation lorsque le renderer contient Marty. Le serveur du test
écoute exclusivement sur localhost et ne fait aucun appel au monde réel.
Les screenshots de preuve restent dans l'artefact du workflow, pas dans
les assets déployés.

Exécution : `node scripts/lolo-moscovium-visual-smoke.mjs`, après les
dépendances Chromium habituelles. Portrait, paysage et mouvement réduit;
vérifie modèle 3D réellement rendu (pixels transparents et opaques), ancrage,
lumières bornées, absence d'activation, expiration, host masqué/démonté,
contrôle du décor et absence de requêtes réseau externes.
