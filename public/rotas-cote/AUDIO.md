# Ambiance des dernières maisons de Rotas

Le mix suit la distance de marche normalisée, pas l'horloge ni la présence
d'un résident. Le village est à gauche à l'aller, à droite au retour ; les
rochers et la mer sont de l'autre côté. Les gains sont linéaires et les
positions stéréo suivent le regard. Les transitions Web Audio sont lissées.

- Aller : mer 0,105 → 0,180 (coupe 650 → 860 → 600 Hz), brise 0,040 → 0,060,
  goélands 0,019 → 0,078. Les sons de cour à l'intérieur des terres
  s'éloignent (bois/céramique 0,093 → 0; eau 0,052 → 0).
- Retour : village et eau reprennent progressivement, avec la mer à gauche.
- Au belvédère, le profil existant de #222 reste 0,180 / 520 Hz. Les voix de
  la cour sont coupées ; les pas cessent.
- Les pas sur pavés sont les quatre échantillons synthétiques déjà présents
  dans `balade/son/pas0–3.mp3`. Ils restent dans le bus nature partagé et
  suivent les impulsions réelles de marche, sans seconde boucle ni
  nouveau contexte. Au calme/mouvement réduit, aucun pas artificiel.
- Mer : `public/assets/audio/ocean.ogg`, Luftrum CC BY 3.0
  (voir les crédits audio existants). Vent : boucle synthétique existante.
  Goélands : synthèse originale de #222. Cour : contacts bois/céramique
  et ruissellement originaux dans `bay-soundscape.js`, aucun enregistrement
  ou imitation de voix humaine, aucun morceau.

Les sons suggèrent un quartier sans indiquer qu'un PNJ est réellement présent
ni qu'une fontaine précise est visible. Aucun compteur de visite, aucun appel
externe supplémentaire. Les profils et tests sont dans
`bay-soundscape.js` et `scripts/rotas-overlook-audio-smoke.mjs`.
