# Route de l’Institut du Feuch
This route is intentionally dormant. Leave `public/route-institut/ready.json` false until all six masters are approved and the route was tested with those exact masters. The hall and port shortcut are unchanged.

- Start: upper Rotas stairs, `map?place=rotas&room=hauteurs`.
- Outdoors, in order: top stair landing / lisière → left-flank bend → parvis. Hall is offered only from the parvis; going back returns to the same Rotas stair scene.
- Paths: `public/route-institut/assets/{lisiere,virage,parvis}-{jour,nuit}.webp`. 1536×864 WebP, no baked text or overlays; identical day/night camera and framing. Foreground trail and parvis door readable in the middle 30–70% of the frame. Never replace a missing night shot with dimmed day artwork.
- Use `public/assets/rotas/stairs.webp` (near handrail/masonry), `public/assets/blacklace/04_feuch_institut.png` (eye, turquoise domes), and `public/port/port-{jour,nuit}.webp` (façade reference at a distance) as reference, not to fake a ground-level parvis. The actual southwest flank angles are new.
- Before enabling, add `route-institut` to the same-origin list in `public/island-session.js` and bump the relevant shell import and HTML version together. No second camera or Options panel. The page itself is same-origin and can always be used outside the island shell.
- Validate `node --test scripts/route-institut.test.mjs`, build, and real portrait/landscape (including sideways touch without teleport, pause, night lighting, reduced-motion links, door, and full round-trip). No assets or public enabling in the scaffolding commit.


Les six plans 1536 × 864 sont inclus avec ce brouillon. Le verrou est ouvert **sur la branche de validation uniquement**. Le retour depuis le hall fonctionne uniquement lorsque le visiteur est entré depuis le parvis.
