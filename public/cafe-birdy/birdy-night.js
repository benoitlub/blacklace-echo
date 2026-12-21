const openingChoices = [
 ['Je te confie un secret ?', 'secret'],
 ['Et toi, Birdy ?', 'birdy'],
 ['Qu’est-ce que tu as vu dans la baie ?', 'poisson']
]

export const evening = {
 opening: {
  pose: 0,
  text: 'Les oiseaux dorment. Enfin, Biscotte fait le mort depuis qu’il a vu l’addition.\n\nAssieds-toi. Pas côté rambarde : je garde la chaise à quelqu’un.',
  choices: openingChoices
 },
 secret: {
  pose: 1,
  text: 'Attends, je rapproche mon tabouret. La mer est beaucoup trop curieuse.\n\nLes miens, je les mets au dos de l’addition. C’est le seul papier que les gens retournent sans jamais s’attendre à lire quelque chose.',
  choices: [['Tu en as écrit un ce soir ?', 'addition'], ['Et dans ton carnet ?', 'carnet-soir'], ['Et si je préfère me taire ?', 'silence']]
 },
 addition: {
  pose: 2,
  text: 'J’ai écrit : « J’aimerais bien qu’on me demande de rester. » Puis j’ai passé l’après-midi à souhaiter bonne route à tout le monde. Je suis très forte pour envoyer mes chances dans la mauvaise direction.\n\nBiscotte a essayé d’emporter le papier. Je lui ai expliqué qu’il n’avait pas l’âge de lire ça.',
  choices: [['Reste encore un peu.', 'rester'], ['Il sait lire, Biscotte ?', 'biscotte']]
 },
 biscotte: {
  pose: 2,
  text: 'Pas les mots. Les visages, oui. Quand je fais semblant de ne pas attendre quelqu’un, il va directement regarder l’escalier.\n\nC’est vexant, d’être aussi facile à lire pour quelqu’un qui a déjà confondu son reflet avec son frère.',
  choices: [['Et la chaise vide ?', 'chaise'], ['Reste encore un peu.', 'rester']]
 },
 silence: {
  pose: 1,
  text: 'Alors on se tait. Le jour je prends des notes sur tout, même sur les animaux qui ne font rien. Ce soir je pourrais essayer de ne rien noter sur toi.\n\nSi je sors mon crayon, tape une fois sur la table. Pas deux : deux fois, ici, c’est pour commander un autre café.',
  choices: [['Reste encore un peu.', 'rester'], ['Et si on écoutait le piano ?', 'piano']]
 },
 piano: {
  pose: 2,
  text: 'Pour le piano ? Ah. Et moi qui ai mis des boucles d’oreilles qui tintent en si bémol. J’aurais dû les accorder avant ton arrivée.\n\nIl y a un endroit dans le prélude où je pose toujours ma tasse. Quand elle est vide, elle répond. Pleine, elle fait la morte. Comme la feulette, mais avec moins de conviction.',
  choices: [['Tu fais ça depuis longtemps ?', 'piano-suite'], ['C’est pour ça, la tasse vide ?', 'tasse']]
 },
 'piano-suite': {
  pose: 0,
  text: 'Depuis que mon père a laissé une cuillère dedans. Le premier soir, je l’ai retirée. Le deuxième, je l’ai remise exprès.\n\nIl a cru que j’aimais Bach et m’a offert la partition. Je n’ai jamais osé lui dire que j’apprenais surtout à jouer de la vaisselle.',
  choices: [['On écoute le prochain passage ?', 'ecouter'], ['Et la chaise vide ?', 'chaise']]
 },
 tasse: {
  pose: 1,
  text: 'Celle-là, non. C’est la tasse des gens qui disent « Je ne fais que passer » et qui restent jusqu’à ce que j’empile les chaises. Je la sors d’avance. Je suis d’un optimisme épuisant.\n\nTu ne fais que passer, toi ?',
  choices: [['Reste encore un peu.', 'rester'], ['On écoute le prochain passage ?', 'ecouter']]
 },
 ecouter: {
  pose: 1,
  text: 'D’accord. Tu me fais signe si tu entends la tasse. Si tu n’entends rien, fais-moi signe quand même : je n’ai pas envie de passer toute la soirée à regarder ma vaisselle.',
  choices: [['Et toi, Birdy ?', 'birdy'], ['Revenir au début', 'opening']]
 },
 birdy: {
  pose: 0,
  text: 'Moi ? Aujourd’hui, j’ai pris trois pages de notes sur une tortue qui essayait de sortir la tête de l’eau sans la mouiller. Je crois qu’on a des projets assez semblables, elle et moi.\n\nJe dis que je monterai un jour à bord d’un bateau qui quitte l’île. J’ai même choisi une robe pour le départ. La valise, par contre, me sert de caisse à pourboires.',
  choices: [['Qu’est-ce qui te retient ?', 'depart'], ['Pourquoi tu aides les oiseaux ?', 'nid'], ['Pour qui est la chaise ?', 'chaise']]
 },
 depart: {
  pose: 1,
  text: 'Il y a toujours un animal que j’ai promis de revoir demain. Ou quelqu’un à qui j’ai dit « à dimanche ». Et avec la semaine Manche, je me suis fabriqué un calendrier qui n’aide pas du tout à partir.\n\nMais j’ai mis une étiquette à la valise. « Birdy, Rotas. Si trouvée, ne pas rapporter tout de suite. »',
  choices: [['Pour qui est la chaise ?', 'chaise'], ['Dimanche, lequel ?', 'manche-soir'], ['Reste encore un peu.', 'rester']]
 },
 chaise: {
  pose: 0,
  text: 'Pour moi, plus tard. Au milieu des tables, je vois toujours ce qui manque : de l’eau, une soucoupe, quelqu’un pour écouter. De là-bas, je ne vois que la baie.\n\nJe la réserve depuis trois ans. Chaque soir il y a une bonne raison de ne pas m’asseoir. Ce soir, j’en ai moins envie que d’habitude, des bonnes raisons.',
  choices: [['Assieds-toi.', 'rester'], ['Et si on écoutait le piano ?', 'piano']]
 },

 nid: {
  pose: 0,
  text: 'J’ai des bras, des seins et des oreilles qui dépassent. Aucun oiseau que je connais n’a tout ça à la fois. Je me suis dit que je devais pouvoir leur rendre service.\n\nLes bras, j’ai trouvé tout de suite : ils remettent les nids en place. Les oreilles, ça m’a pris plus de temps. Elles servent à attendre qu’on me demande de l’aide.',
  choices: [['Tu t’es déjà trompée ?', 'poisson'], ['Tu connais ceux de Rotas ?', 'mouette']]
 },
 poisson: {
  pose: 0,
  text: 'J’ai soulevé un poisson pour lui montrer un bateau. Il le voyait déjà : pour lui, c’était un avion.\n\nJe l’ai remis à l’eau. J’étais quand même en train d’interrompre son contrôle aérien.',
  choices: [['Et tes seins, alors ?', 'attention'], ['Les poissons ont un aéroport ?', 'douane'], ['Pourquoi tu aides les oiseaux ?', 'nid']]
 },
 attention: {
  pose: 2,
  text: 'Ils servent surtout à savoir quand tu n’écoutes plus.\n\nLe bateau, c’était quoi, pour le poisson ?',
  choices: [['Un avion.', 'bien-ecoute'], ['Un bateau, quand même.', 'encore-ecoute']]
 },
 'bien-ecoute': {
  pose: 1,
  text: 'Bon. Tu peux rester.',
  choices: [['Les poissons ont un aéroport ?', 'douane'], ['Reste encore un peu.', 'rester']]
 },
 'encore-ecoute': {
  pose: 2,
  text: 'Ça, c’est ta réponse à toi. Le poisson n’a pas les pieds sur le quai. Essaie encore. Je vais mettre mes boucles d’oreilles sur la table, au cas où ce serait elles qui te distraient.',
  choices: [['Un avion.', 'bien-ecoute'], ['Raconte-moi le début.', 'poisson']]
 },
 douane: {
  pose: 0,
  text: 'J’ai mis un bateau en retard pour voir si les poissons allaient râler. Rien du tout.\n\nC’est très mal organisé, leur aéroport.\n\nMarty a fait tomber son reçu à l’eau. Je lui ai dit de garder le double pour la douane. Il en a jeté un deuxième.',
  choices: [['Tu connais ceux de Rotas ?', 'mouette'], ['Et Ludmila ?', 'ludmila'], ['Reste encore un peu.', 'rester']]
 },
 mouette: {
  pose: 1,
  text: 'Une mouette imite la sonnette de Marie-Jeanne. J’allais la dénoncer.\n\nPuis Marie-Jeanne a sorti deux tasses. Je ne sais toujours pas laquelle des deux a dressé l’autre.',
  choices: [['Elle boit du café, la mouette ?', 'tasse-mouette'], ['Tu en as écrit un ce soir ?', 'addition']]
 },
 'tasse-mouette': {
  pose: 2,
  text: 'Non, la tasse est vide. En revanche, quand le vent s’engouffre dedans, elle fait exactement le même bruit que la sonnette.\n\nC’est pour ça que Marie-Jeanne réclame qu’on frappe à la porte les jours de grand vent. Elle est fatiguée de recevoir la météo.',
  choices: [['Et si on écoutait le piano ?', 'piano'], ['Et Pépin, tu le connais ?', 'pepin-soir'], ['Reste encore un peu.', 'rester']]
 },
 ludmila: {
  pose: 2,
  text: 'Ludmila dit que, sur son yacht, tout est à sa place. Une fois j’ai ouvert un tiroir : il y avait un citron, une boussole et une chaussure.\n\nJe lui ai demandé où était l’autre. « Au bon endroit », qu’elle m’a dit. J’ai jamais su laquelle de nous deux avait posé une question idiote.',
  choices: [['Tu connais ceux de Rotas ?', 'mouette'], ['Qu’est-ce qui te retient ?', 'depart']]
 },
 'carnet-soir': {
  pose: 0,
  text: 'Le Brumeux m’a dit de ne pas confondre ce que je vois avec ce que j’espère. Depuis, j’ai deux carnets.\n\nJe les ai inversés hier. C’est la première fois qu’il me demande la suite.',
  choices: [['Qu’est-ce que tu as vu dans la baie ?', 'poisson'], ['Tu en as écrit un ce soir ?', 'addition']]
 },
 'manche-soir': {
  pose: 2,
  text: 'J’ai invité les Naive New Beaters à jouer dimanche. Ils ont demandé lequel. J’ai dit : « Celui qui vous arrange. »\n\nÀ Rotas, c’est précis. En tournée, apparemment, moins.',
  choices: [['Et si on écoutait le piano ?', 'piano'], ['Pour qui est la chaise ?', 'chaise']]
 },
 'pepin-soir': {
  pose: 2,
  text: 'Pépin appelle ses habitués « son public ». Il a voulu que je lui prête Biscotte pour réchauffer la salle.\n\nBiscotte a demandé à être payé en miettes. C’est le seul, dans cette histoire, qui a préparé un devis.',
  choices: [['Tu connais ceux de Rotas ?', 'mouette'], ['Reste encore un peu.', 'rester']]
 },
 rester: {
  pose: 1,
  text: 'D’accord. Si quelqu’un demande, je suis partie depuis dix minutes.\n\nJ’essaie de me surprendre en train de ne pas travailler.',
  choices: [['Et si on écoutait le piano ?', 'piano'], ['Revenir au début', 'opening']]
 }
}

const canon=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
export function eveningBrain(){
 let key='opening'
 let unknown=0
 const go=next=>(key=next,evening[key])
 return {
  get key(){return key},
  choose(target){
   if(!evening[key].choices.some(([,next])=>next===target))return null
   return go(target)
  },
  reply(input){
   const q=canon(input)
   if(key==='attention'||key==='encore-ecoute'){
    if(/\b(avion|aeroplane|hydravion)\b/.test(q))return go('bien-ecoute')
    if(/\b(bateau|navire|voilier|sais pas|oublie)\b/.test(q))return go('encore-ecoute')
   }
   if(key==='piano'&&/\b(et alors|et ensuite|raconte|quoi|ah bon|ah oui|depuis quand)\b/.test(q))return go('piano-suite')
   const direct=evening[key].choices.find(([label])=>canon(label)===q)
   if(direct)return go(direct[1])
   if(/\b(et alors|et ensuite|et apres|continue|raconte|ah bon|ah oui|puis)\b/.test(q)&&q.length<20){
    const follow={opening:'birdy',poisson:'douane',nid:'poisson',chaise:'rester',mouette:'tasse-mouette',secret:'addition',depart:'chaise',addition:'biscotte'}[key]
    if(follow)return go(follow)
   }
   const topics=[
    [/seins?|poitrine|decollete|tu n ecoutes/, 'attention'],
    [/faut partir|otage|emmen|voyag|t enfuir|te retient|depart|valise|ailleurs/, 'depart'],
    [/aeroport|douane|mart(y|i)|tortue/, 'douane'],
    [/ludmila|yacht|yatch|club rouge/, 'ludmila'],
    [/brumeux|encyclop|carnet|biblio|dessin/, 'carnet-soir'],
    [/mouette|sonnette|marie jeanne|rotas|rumeurs?/, 'mouette'],
    [/naive new|new beat|semaine manche|dimanche/, 'manche-soir'],
    [/pepin|boutique/, 'pepin-soir'],
    [/secrets?|confie|confidence/, 'secret'],
    [/addition|ecrit|papier/, 'addition'],
    [/piano|bach|musique|tint|boucles?/, 'piano'],
    [/tasse|cafe|boire/, key==='mouette'?'tasse-mouette':'tasse'],
    [/biscotte|siffleur/, 'biscotte'],
    [/nid|aide|bras|oreilles|oiseaux?/, 'nid'],
    [/poissons?|bateaux?|voiliers?|baie|avion|\bmer\b/, 'poisson'],
    [/chaise|ta table|rambarde/, 'chaise'],
    [/tais|taire|silence|sans parler/, 'silence'],
    [/reste|restons|assieds|tu peux rester/, 'rester'],
    [/toi|ta vie|ton histoire|birdy|reves?/, 'birdy'],
    [/\b(bonsoir|coucou|salut|bonjour)\b/, 'opening']
   ]
   const found=topics.find(([re])=>re.test(q))
   if(found)return go(found[1])
   return {pose:1,choices:evening[key].choices,text:[
    'Je ne sais pas te répondre là-dessus. Mais si c’est au sujet de la chaise vide, j’ai une explication. Une mauvaise, mais elle est de moi.',
    'Attends, je réfléchis. C’est souvent le moment où Biscotte parle à ma place. Tu veux que je te raconte ce qu’il fait quand il m’entend mentir ?'
   ][unknown++%2]}
  }
 }
}
