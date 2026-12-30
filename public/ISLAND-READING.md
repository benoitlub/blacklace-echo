# Lecture au repos sur Blacklace

The common ES module `island-reading.js` mounts one physical-looking book HUD per
scene. It is not a new walking route, scene renderer or autonomous reader.

```js
import { mountIslandReading } from '../island-reading.js';
import { chroniclesBook } from '../island-reading-book.mjs';
const reading = mountIslandReading({
  host: document.body,              // unwarped foreground
  scene: document.body,             // receives data-reading=true during reading
  controls: [document.querySelector('#read')],
  book: chroniclesBook,
  prefix: 'my-rest-stop',
  label: 'Lire au repos',
  pagesPerVisit: 2,                  // 2 or 3, or a scene callback returning either
  available: () => seated,
  showShopOnPartial: false,        // optional: offer shop only at end of excerpt
  onOpen() { /* hide scene controls, keep natural ambience */ },
  onClose() { /* restore scene controls */ }
});
 // Before leaving the resting state:
reading.close(false);
```

Include `../island-reading.css`. For a scenery-registered closed book, supply a
button containing an image; the module sets its cover and the scene determines
the physical placement. Use native scene transitions; avoid putting the reader
inside any filtered/warped landscape layer. The panel remains stable as the
hamac camera and sky move. The existing `liquid-scenery` engine targets Birdy's
panorama and Noa's image/effects canvases, never the reader.

The book descriptor includes its stable ID, cover, title, author, sequential
print pages, optional heading and chapter label, and direct in-world shop URL.
The excerpt uses 33 actual nonblank pages (print 1–5 and 7–34, prologue through
chapter 3) of Benoît's KDP interior. The shop is the existing Rotas bookshop.
Books may be added as additional descriptors without changing reader code.

Bookmarks use same-origin localStorage, keyed by book ID, and migrate the
prior Birdy prologue key. Each opening rereads the shared bookmark. Turning
forward acknowledges the current page; placing a bookmark before doing so
returns to that page. No account or personal reading telemetry. Not synchronized
across devices. Birdy offers 3 pages, Noa 2; either can be revisited.

Mounted in Birdy #baie and Noa's existing hamac state. The latter is accessible
through its existing standalone URL or island shell route; no invented
geographic junction. Additional resting places need a scene-specific adapter.

## Bibliothèque du Brumeux

Le détour secret existant depuis la Forêt suspendue est conservé. Le véritable
décor de jour restauré permet de découvrir un livre sur la table, sans ouvrir
automatiquement le lecteur. Le module commun est chargé à la demande du lieu.
Le promeneur choisit deux ou trois pages des Chroniques du Feuch de Benoît
Lubert, avec le même marque-page sur cet appareil. La librairie de Rotas reste
une option à la fin de l'extrait, jamais une étape obligatoire. Reposer le livre
ou quitter la lecture restitue la même scène et son chemin de retour. Aucun
nouvel appel Worker ou envoi de données.
