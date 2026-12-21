// Named destinations keep tapped replies on their authored branches, independent of free typing.
const dayTargets={
  'La semaine Manche ?':'manche','Ton encyclopédie':'book','Ta musique':'band','Et le lundi ?':'monday',
  'Ta tenue':'outfit','Biscotte':'pico','Le carnet':'@book','Et le Brumeux ?':'brumeux',
  'La feulette':'feulette','Ils ont répondu ?':'concert','Un café ?':'tea','Ton enfance':'home',
  'Ton café':'terrace','Où la trouver ?':'mangrove','Voir la baie':'@baie','Le colibri':'colibri',
  'La baie':'bay','Son chant':'@lesson','Comment tu l’as soigné ?':'hurt',
  'D’où vient ton nom ?':'name','Avec plaisir':'serve','La terrasse':'terrace','Et ensuite ?':'saved',
  'Qui donc ?':'artist','Creature-Sync':'creature','Et toi, Birdy ?':'about','Les animaux':'why',
  'Et le fil ?':'thread','Aloisia':'aloisia','Au comptoir':'@comptoir','À qui ?':'love',
  'Le sentier':'@balade','Rester un peu':'quiet','Rejouer':'@lesson'
}
export function dayChoices(line){
  return line[1].split('|').map(label=>[label,dayTargets[label]])
}
